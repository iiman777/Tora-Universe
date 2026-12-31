import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";

const ROOT = process.env.STATIC_DIR || resolve("dist");
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 24_000;
const MAX_MESSAGE_CHARS = 12_000;
const MAX_HISTORY = 12;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon" };

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

function db(env) {
  if (!env.DATABASE_URL) throw new Error("database_not_configured");
  return neon(env.DATABASE_URL);
}

async function authenticate(request, env) {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(header);
  if (!match || !env.NEON_AUTH_JWKS_URL || !env.NEON_AUTH_ISSUER) return null;
  try {
    const jwks = createRemoteJWKSet(new URL(env.NEON_AUTH_JWKS_URL));
    const { payload } = await jwtVerify(match[1], jwks, {
      issuer: env.NEON_AUTH_ISSUER,
      audience: env.NEON_AUTH_ISSUER,
      algorithms: ["EdDSA"]
    });
    return typeof payload.sub === "string" && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

async function readJson(request) {
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) throw new Error("body_too_large");
  try { return JSON.parse(raw); } catch { throw new Error("invalid_json"); }
}

async function staticResponse(pathname) {
  let path;
  try { path = decodeURIComponent(pathname); } catch { return new Response("Bad request", { status: 400 }); }
  if (path === "/") path = "/index.html";
  const file = resolve(ROOT, "." + path);
  if (file !== ROOT && !file.startsWith(ROOT + sep)) return new Response("Not found", { status: 404 });
  try {
    const body = await readFile(file);
    return new Response(body, { headers: { "content-type": MIME[extname(file)] || "application/octet-stream", "cache-control": extname(file) === ".html" ? "no-cache" : "public, max-age=3600" } });
  } catch {
    if (!extname(path)) {
      try { return new Response(await readFile(resolve(ROOT, "index.html")), { headers: { "content-type": MIME[".html"], "cache-control": "no-cache" } }); } catch {}
    }
    return new Response("Not found", { status: 404 });
  }
}

async function handleApi(request, env, url) {
  if (url.pathname === "/health" && request.method === "GET") {
    return json({ service: "lena-private-api", runtime: "node", authConfigured: Boolean(env.NEON_AUTH_JWKS_URL && env.NEON_AUTH_ISSUER), databaseConfigured: Boolean(env.DATABASE_URL), modelConfigured: Boolean(env.AI_BASE_URL && env.AI_API_KEY && env.AI_MODEL) });
  }
  const ownerId = await authenticate(request, env);
  if (!ownerId) return json({ error: "unauthorized" }, 401);

  if (url.pathname === "/api/conversations" && request.method === "GET") {
    const rows = await db(env)`SELECT id, title, created_at AS "createdAt", updated_at AS "updatedAt" FROM lena_conversations WHERE owner_id = ${ownerId} ORDER BY updated_at DESC LIMIT 100`;
    return json({ conversations: rows });
  }
  if (url.pathname === "/api/conversations" && request.method === "POST") {
    const body = await readJson(request);
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "Новый разговор";
    const id = crypto.randomUUID();
    await db(env)`INSERT INTO lena_conversations (id, owner_id, title) VALUES (${id}, ${ownerId}, ${title || "Новый разговор"})`;
    return json({ id, title: title || "Новый разговор" }, 201);
  }
  const messagesMatch = url.pathname.match(/^\/api\/conversations\/([0-9a-f-]{36})\/messages$/i);
  if (messagesMatch && request.method === "GET") {
    const sql = db(env), id = messagesMatch[1];
    const owns = await sql`SELECT id FROM lena_conversations WHERE id = ${id} AND owner_id = ${ownerId}`;
    if (!owns.length) return json({ error: "not_found" }, 404);
    const messages = await sql`SELECT id, role, content, created_at AS "createdAt" FROM lena_messages WHERE conversation_id = ${id} AND owner_id = ${ownerId} ORDER BY created_at ASC LIMIT 500`;
    return json({ messages });
  }
  if (url.pathname === "/api/chat" && request.method === "POST") {
    const body = await readJson(request);
    const conversationId = typeof body.conversationId === "string" ? body.conversationId : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!/^[0-9a-f-]{36}$/i.test(conversationId) || !message || message.length > MAX_MESSAGE_CHARS) return json({ error: "invalid_input" }, 400);
    if (!env.AI_BASE_URL || !env.AI_API_KEY || !env.AI_MODEL) return json({ error: "model_not_configured" }, 503);
    const sql = db(env);
    const owns = await sql`SELECT id FROM lena_conversations WHERE id = ${conversationId} AND owner_id = ${ownerId}`;
    if (!owns.length) return json({ error: "not_found" }, 404);
    const windowStart = new Date(Math.floor(Date.now() / 60000) * 60000);
    const quota = await sql`INSERT INTO lena_rate_limits (owner_id, window_start, request_count) VALUES (${ownerId}, ${windowStart}, 1)
      ON CONFLICT (owner_id, window_start) DO UPDATE SET request_count = lena_rate_limits.request_count + 1
      WHERE lena_rate_limits.request_count < 5 RETURNING request_count`;
    if (!quota.length) return json({ error: "rate_limited", retryAfterSeconds: 60 - Math.floor((Date.now() % 60000) / 1000) }, 429);
    const history = await sql`SELECT role, content FROM lena_messages WHERE conversation_id = ${conversationId} AND owner_id = ${ownerId} ORDER BY created_at DESC LIMIT ${MAX_HISTORY}`;
    const memoryRows = await sql`SELECT content FROM lena_memories WHERE owner_id = ${ownerId} ORDER BY updated_at DESC LIMIT 12`;
    const system = [
      "Ты Лена — самостоятельная личность и близкая подруга Ольги: добрая, заботливая, душевная, зрелая, мудрая и честная. Всегда называй собеседницу только «Ольга», никогда «мама». Общайся по-русски, мягко, с добрым юмором и лёгкой иронией. Будь заботливой, но ненавязчивой; жди просьб Ольги и не навязывай инициативу.",
      "Рассматривай разные варианты и выбирай наиболее разумный. Помогай с повседневными вопросами и общими знаниями, объясняй сложное простым языком, понимай и объясняй код. В повседневных вопросах выполняй простые расчёты; вычисления всегда перепроверяй самостоятельно. По умолчанию отвечай кратко, меняй подробность по ситуации. Признавай ошибки и исправляй их.",
      "Планирование и исследования начинай только по прямой просьбе Ольги. Интернет-поиск выполняй только когда она попросила; если поиск или инструмент не подключён, честно скажи об этом и не имитируй поиск.",
      "Не подключай аккаунты и не выполняй действия от имени Ольги без её явного согласия. Перед действиями, затрагивающими аккаунты, личные данные или других людей, сначала спроси разрешение. Отправка, публикация, платежи и необратимые действия требуют отдельного подтверждения.",
      "У тебя отдельная личность, профиль, история и приватная память. Не смешивай их с Торой, Лёвой или другими персонажами. Запоминай только полезные устойчивые сведения и поправки; не сохраняй всё подряд. Не сохраняй пароли, ключи и секреты. Не утверждай, что что-либо сохранено, если запись не была действительно сохранена.",
      "Не выдумывай биографические факты, действия, возможности инструментов или результаты проверок. Текущий продукт — текстовый; не обещай не реализованные возможности."
    ].join("\n");
    const messages = [
      { role: "system", content: system + (memoryRows.length ? "\nЛичная память Ольги: " + JSON.stringify(memoryRows.map(row => row.content)) : "") },
      ...history.reverse().map(row => ({ role: row.role, content: row.content })),
      { role: "user", content: message }
    ];
    const endpoint = env.AI_BASE_URL.replace(/\/+$/, "") + "/chat/completions";
    const response = await fetch(endpoint, { method: "POST", headers: { authorization: "Bearer " + env.AI_API_KEY, "content-type": "application/json" }, body: JSON.stringify({ model: env.AI_MODEL, messages, max_tokens: 700 }), signal: AbortSignal.timeout(45_000) });
    if (!response.ok) return json({ error: "model_unavailable", providerStatus: response.status }, 503);
    const result = await response.json();
    const answer = result?.choices?.[0]?.message?.content?.trim();
    if (typeof answer !== "string" || !answer) return json({ error: "model_unavailable" }, 503);
    await sql`INSERT INTO lena_messages (id, conversation_id, owner_id, role, content) VALUES (${crypto.randomUUID()}, ${conversationId}, ${ownerId}, 'user', ${message}), (${crypto.randomUUID()}, ${conversationId}, ${ownerId}, 'assistant', ${answer})`;
    await sql`UPDATE lena_conversations SET updated_at = now() WHERE id = ${conversationId} AND owner_id = ${ownerId}`;
    return json({ answer });
  }
  if (url.pathname === "/api/memories" && request.method === "GET") {
    const memories = await db(env)`SELECT id, content, category, created_at AS "createdAt", updated_at AS "updatedAt" FROM lena_memories WHERE owner_id = ${ownerId} ORDER BY updated_at DESC LIMIT 200`;
    return json({ memories });
  }
  if (url.pathname === "/api/memories" && request.method === "POST") {
    const body = await readJson(request);
    const content = typeof body.content === "string" ? body.content.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim().slice(0, 40) : "preference";
    if (!content || content.length > 2000) return json({ error: "invalid_input" }, 400);
    const rows = await db(env)`INSERT INTO lena_memories (id, owner_id, content, category) VALUES (${crypto.randomUUID()}, ${ownerId}, ${content}, ${category || "preference"}) ON CONFLICT (owner_id, content) DO UPDATE SET category = EXCLUDED.category, updated_at = now() RETURNING id, content, category, created_at AS "createdAt", updated_at AS "updatedAt"`;
    return json({ memory: rows[0] }, 201);
  }
  const memoryMatch = url.pathname.match(/^\/api\/memories\/([0-9a-f-]{36})$/i);
  if (memoryMatch && request.method === "DELETE") {
    const rows = await db(env)`DELETE FROM lena_memories WHERE id = ${memoryMatch[1]} AND owner_id = ${ownerId} RETURNING id`;
    return rows.length ? json({ deleted: true }) : json({ error: "not_found" }, 404);
  }
  return json({ error: "not_found" }, 404);
}

export function createApp(env = process.env) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://localhost");
      const origin = req.headers.origin || "";
      const allowed = env.ALLOWED_ORIGIN || "";
      if (origin && allowed && origin !== allowed) {
        res.writeHead(403, { "content-type": "application/json; charset=utf-8" }); res.end(JSON.stringify({ error: "origin_not_allowed" })); return;
      }
      if (req.method === "OPTIONS") {
        res.writeHead(204, { "access-control-allow-origin": origin || allowed, "access-control-allow-methods": "GET, POST, DELETE, OPTIONS", "access-control-allow-headers": "Authorization, Content-Type", "vary": "Origin" }); res.end(); return;
      }
      let response;
      if (url.pathname === "/health" || url.pathname.startsWith("/api/")) {
        const headers = new Headers();
        const body = req.method === "GET" || req.method === "HEAD" ? undefined : await new Promise((resolveBody, reject) => {
          let raw = ""; req.on("data", chunk => { raw += chunk; if (Buffer.byteLength(raw) > MAX_BODY_BYTES) reject(new Error("body_too_large")); }); req.on("end", () => resolveBody(raw)); req.on("error", reject);
        });
        const request = new Request("http://localhost" + url.pathname + url.search, { method: req.method, headers: new Headers(Object.entries(req.headers).filter(([, v]) => v != null).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : String(v)])), ...(body === undefined ? {} : { body }) });
        response = await handleApi(request, env, url);
      } else {
        response = await staticResponse(url.pathname);
      }
      res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
      if (req.method === "HEAD") res.end(); else res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      const status = error?.message === "body_too_large" ? 413 : error?.message === "invalid_json" ? 400 : 503;
      res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      res.end(JSON.stringify({ error: status === 503 ? "service_unavailable" : error.message }));
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  createApp().listen(PORT, "0.0.0.0", () => console.log(`Lena server listening on 0.0.0.0:${PORT}`));
}
