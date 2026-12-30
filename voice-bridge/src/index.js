const ORIGIN = "https://iiman777.github.io";
const MAX_TEXT = 2400;
const MAX_CONTEXT = 2400;
const MAX_AUDIO_BYTES = 1024 * 1024;
const JOB_TTL = 60 * 60;
const LEASE_SECONDS = 420;
const MAX_ATTEMPTS = 3;

function json(data, status = 200, origin = ORIGIN) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization",
      "vary": "Origin"
    }
  });
}

function cors(request) {
  const origin = request.headers.get("Origin") || "";
  if (origin !== ORIGIN) return null;
  return origin;
}

function bearer(request, env) {
  const expected = env.TORA_VOICE_AGENT_TOKEN || "";
  const supplied = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!expected || supplied.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ supplied.charCodeAt(i);
  return diff === 0;
}

async function hash(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join("");
}

async function enqueue(request, env, origin) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400, origin); }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const context = typeof body.context === "string" ? body.context.trim().slice(0, MAX_CONTEXT) : "";
  if (!text || text.length > MAX_TEXT) return json({ error: "invalid_text" }, 400, origin);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const requester = await hash(ip);
  const now = Math.floor(Date.now() / 1000);

  await env.TORA_DB.prepare("DELETE FROM tora_voice_jobs WHERE expires_at < ?").bind(now).run();
  const recent = await env.TORA_DB.prepare(
    "SELECT COUNT(*) AS n FROM tora_voice_jobs WHERE requester_hash = ? AND created_at > ?"
  ).bind(requester, now - 600).first();
  if ((recent?.n || 0) >= 8) return json({ error: "rate_limited" }, 429, origin);

  const active = await env.TORA_DB.prepare(
    "SELECT COUNT(*) AS n FROM tora_voice_jobs WHERE status IN ('queued','processing')"
  ).first();
  if ((active?.n || 0) >= 12) return json({ error: "queue_busy" }, 503, origin);

  const id = crypto.randomUUID();
  await env.TORA_DB.prepare(
    "INSERT INTO tora_voice_jobs (id, requester_hash, text, context, status, created_at, updated_at, expires_at) VALUES (?, ?, ?, ?, 'queued', ?, ?, ?)"
  ).bind(id, requester, text, context, now, now, now + JOB_TTL).run();
  return json({ id, status: "queued" }, 202, origin);
}

async function status(request, env, origin) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "invalid_id" }, 400, origin);
  const row = await env.TORA_DB.prepare(
    "SELECT status, expires_at FROM tora_voice_jobs WHERE id = ?"
  ).bind(id).first();
  if (!row || row.expires_at < Math.floor(Date.now() / 1000)) return json({ status: "expired" }, 404, origin);
  return json({ status: row.status }, 200, origin);
}

async function audio(request, env, origin) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "invalid_id" }, 400, origin);
  const row = await env.TORA_DB.prepare(
    "SELECT audio, mime, expires_at FROM tora_voice_jobs WHERE id = ? AND status = 'ready'"
  ).bind(id).first();
  if (!row || !row.audio || row.expires_at < Math.floor(Date.now() / 1000)) return json({ error: "not_ready" }, 404, origin);
  return new Response(row.audio, {
    headers: {
      "content-type": row.mime || "audio/mpeg",
      "content-length": String(row.audio.byteLength),
      "cache-control": "private, no-store",
      "access-control-allow-origin": origin,
      "vary": "Origin"
    }
  });
}

async function nextJob(request, env) {
  if (!bearer(request, env)) return json({ error: "unauthorized" }, 401, "*");
  const now = Math.floor(Date.now() / 1000);
  await env.TORA_DB.prepare(
    "UPDATE tora_voice_jobs SET status = 'queued', lease_until = NULL, updated_at = ? WHERE status = 'processing' AND lease_until < ? AND attempts < ? AND expires_at > ?"
  ).bind(now, now, MAX_ATTEMPTS, now).run();

  const row = await env.TORA_DB.prepare(
    "UPDATE tora_voice_jobs SET status = 'processing', lease_until = ?, attempts = attempts + 1, updated_at = ? WHERE id = (SELECT id FROM tora_voice_jobs WHERE status = 'queued' AND expires_at > ? AND attempts < ? ORDER BY created_at LIMIT 1) AND status = 'queued' RETURNING id, text, context, attempts"
  ).bind(now + LEASE_SECONDS, now, now, MAX_ATTEMPTS).first();

  return json(row ? { job: row } : { job: null }, 200, "*");
}

async function complete(request, env) {
  if (!bearer(request, env)) return json({ error: "unauthorized" }, 401, "*");
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "invalid_id" }, 400, "*");
  const mime = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mime !== "audio/mpeg") return json({ error: "invalid_mime" }, 415, "*");
  const buffer = await request.arrayBuffer();
  if (!buffer.byteLength || buffer.byteLength > MAX_AUDIO_BYTES) return json({ error: "audio_size" }, 413, "*");
  const now = Math.floor(Date.now() / 1000);
  const result = await env.TORA_DB.prepare(
    "UPDATE tora_voice_jobs SET status = 'ready', audio = ?, mime = 'audio/mpeg', lease_until = NULL, updated_at = ? WHERE id = ? AND status = 'processing' AND lease_until >= ? AND expires_at > ?"
  ).bind(new Uint8Array(buffer), now, id, now, now).run();
  if (!result.meta?.changes) return json({ error: "job_not_leased" }, 409, "*");
  return json({ ok: true }, 200, "*");
}

async function fail(request, env) {
  if (!bearer(request, env)) return json({ error: "unauthorized" }, 401, "*");
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400, "*"); }
  const id = typeof body.id === "string" ? body.id : "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "invalid_id" }, 400, "*");
  const now = Math.floor(Date.now() / 1000);
  const row = await env.TORA_DB.prepare(
    "SELECT attempts FROM tora_voice_jobs WHERE id = ? AND status = 'processing' AND lease_until >= ?"
  ).bind(id, now).first();
  if (!row) return json({ error: "job_not_leased" }, 409, "*");
  const status = row.attempts < MAX_ATTEMPTS ? "queued" : "failed";
  await env.TORA_DB.prepare(
    "UPDATE tora_voice_jobs SET status = ?, error_code = ?, lease_until = NULL, updated_at = ? WHERE id = ? AND status = 'processing'"
  ).bind(status, "synthesis_failed", now, id).run();
  return json({ ok: true, status }, 200, "*");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isAgent = url.pathname.startsWith("/agent/");
    const origin = isAgent ? "*" : cors(request);
    if (!isAgent && !origin) return new Response("Forbidden", { status: 403 });
    if (request.method === "OPTIONS" && !isAgent) return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "Content-Type, Authorization",
        "access-control-max-age": "86400",
        "vary": "Origin"
      }
    });

    try {
      if (url.pathname === "/voice/enqueue" && request.method === "POST") return await enqueue(request, env, origin);
      if (url.pathname === "/voice/status" && request.method === "GET") return await status(request, env, origin);
      if (url.pathname === "/voice/audio" && request.method === "GET") return await audio(request, env, origin);
      if (url.pathname === "/agent/next" && request.method === "GET") return await nextJob(request, env);
      if (url.pathname === "/agent/complete" && request.method === "POST") return await complete(request, env);
      if (url.pathname === "/agent/fail" && request.method === "POST") return await fail(request, env);
      return json({ error: "not_found" }, 404, origin || "*");
    } catch {
      return json({ error: "voice_service_unavailable" }, 503, origin || "*");
    }
  }
};
