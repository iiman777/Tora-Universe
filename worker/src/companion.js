const ORIGIN = "https://iiman777.github.io";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
// Cloudflare Workers Web Crypto currently has a practical PBKDF2 iteration ceiling.
// A server-side pepper and persistent login throttling are compensating controls.
const PBKDF2_ITERATIONS = 100_000;
const MAX_BODY = 8_000;
const MAX_MESSAGE = 4_000;
const encoder = new TextEncoder();
const limiter = new Map();

function response(data, status = 200, origin = "") {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "vary": "Origin",
  };
  if (origin === ORIGIN) {
    headers["access-control-allow-origin"] = ORIGIN;
    headers["access-control-allow-methods"] = "GET, POST, OPTIONS";
    headers["access-control-allow-headers"] = "Content-Type, Authorization";
    headers["access-control-max-age"] = "86400";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function base64ToBytes(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}
function randomToken(size = 32) {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function digest(value) {
  return bytesToBase64(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}
async function passwordHash(password, salt, pepper) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password + "\u0000" + pepper), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: base64ToBytes(salt), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToBase64(new Uint8Array(bits));
}
function equalConstantTime(a, b) {
  const left = encoder.encode(String(a));
  const right = encoder.encode(String(b));
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}
function limited(ip) {
  const now = Date.now();
  const entry = limiter.get(ip);
  if (!entry || now - entry.start > 60_000) {
    limiter.set(ip, { start: now, count: 1 });
    if (limiter.size > 2_000) {
      for (const [key, value] of limiter) if (now - value.start > 60_000) limiter.delete(key);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > 12;
}
async function readBody(request) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY) throw new Error("body_too_large");
  const raw = await request.text();
  if (encoder.encode(raw).byteLength > MAX_BODY) throw new Error("body_too_large");
  try { return JSON.parse(raw); } catch { throw new Error("invalid_json"); }
}
async function authRateLimited(env, ip) {
  const now = Date.now();
  const windowStart = now - 60_000;
  const ipHash = await digest(ip + "\\0" + env.CHAT_PASSWORD_PEPPER);
  await env.TORA_DB.prepare(
    "INSERT INTO companion_auth_limits (ip_hash, window_start, attempts) VALUES (?, ?, 1) " +
    "ON CONFLICT(ip_hash) DO UPDATE SET " +
    "attempts = CASE WHEN companion_auth_limits.window_start <= ? THEN 1 ELSE companion_auth_limits.attempts + 1 END, " +
    "window_start = CASE WHEN companion_auth_limits.window_start <= ? THEN excluded.window_start ELSE companion_auth_limits.window_start END"
  ).bind(ipHash, now, windowStart, windowStart).run();
  const row = await env.TORA_DB.prepare(
    "SELECT attempts FROM companion_auth_limits WHERE ip_hash = ?"
  ).bind(ipHash).first();
  return Number(row?.attempts || 0) > 8;
}
async function authenticate(request, db) {
  const header = request.headers.get("Authorization") || "";
  const match = header.match(/^Bearer ([A-Za-z0-9_-]{30,80})$/);
  if (!match) return null;
  const tokenHash = await digest(match[1]);
  const now = Date.now();
  const row = await db.prepare(
    "SELECT s.profile, s.expires_at AS expiresAt FROM companion_sessions s WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ? LIMIT 1"
  ).bind(tokenHash, now).first();
  return row ? { profile: row.profile, tokenHash } : null;
}
async function sendSosEmail(env, alert) {
  if (!env.RESEND_API_KEY || !env.SOS_TO_EMAIL || !env.SOS_FROM_EMAIL) {
    return { ok: false, error: "email_notification_not_configured" };
  }
  try {
    const timestamp = new Date(alert.created_at).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" });
    const text = [
      "СИГНАЛ ПОМОЩИ — Вселенная Торы",
      "",
      "Влада нажала кнопку «Я в беде».",
      alert.message ? "Сообщение: " + alert.message : "Дополнительного сообщения нет.",
      "Время: " + timestamp,
      "",
      "Открой личный чат на сайте и подтверди, что увидел сигнал:",
      "https://iiman777.github.io/Tora-Universe/",
      "",
      "Письмо отправлено автоматически. Доставка письма не подтверждает, что получатель его прочитал.",
    ].join("\n");
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "authorization": "Bearer " + env.RESEND_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: env.SOS_FROM_EMAIL,
        to: [env.SOS_TO_EMAIL],
        subject: "🆘 Сигнал помощи от Влады",
        text,
      }),
    });
    const data = await result.json().catch(() => ({}));
    if (!result.ok || !data.id) return { ok: false, error: "email_delivery_failed" };
    return { ok: true, providerId: data.id };
  } catch {
    return { ok: false, error: "email_provider_unreachable" };
  }
}
async function attemptSosDelivery(env, alert) {
  const result = await sendSosEmail(env, alert);
  const attempts = Number(alert.delivery_attempts || 0) + 1;
  if (result.ok) {
    await env.TORA_DB.prepare(
      "UPDATE companion_sos_alerts SET status = 'delivered', delivery_attempts = ?, delivered_at = ?, last_error = NULL WHERE id = ? AND status = 'pending'"
    ).bind(attempts, Date.now(), alert.id).run();
    return true;
  }
  const delay = Math.min(60 * 60_000, 30_000 * (2 ** Math.min(attempts - 1, 7)));
  await env.TORA_DB.prepare(
    "UPDATE companion_sos_alerts SET delivery_attempts = ?, next_attempt_at = ?, last_error = ? WHERE id = ? AND status = 'pending'"
  ).bind(attempts, Date.now() + delay, result.error, alert.id).run();
  return false;
}

export async function retryPendingSos(env) {
  if (!env.TORA_DB || !env.RESEND_API_KEY || !env.SOS_TO_EMAIL || !env.SOS_FROM_EMAIL) return;
  const now = Date.now();
  const rows = await env.TORA_DB.prepare(
    "SELECT id, sender, message, created_at, delivery_attempts FROM companion_sos_alerts WHERE status = 'pending' AND next_attempt_at <= ? AND sender = 'vlada' ORDER BY created_at ASC LIMIT 10"
  ).bind(now).all();
  for (const alert of rows.results || []) await attemptSosDelivery(env, alert);
}

export async function handleCompanionRequest(request, env) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/companion/")) return null;
  const origin = request.headers.get("Origin") || "";
  if (request.method === "OPTIONS") {
    if (origin !== ORIGIN) return response({ error: "Origin is not allowed." }, 403);
    return new Response(null, { status: 204, headers: {
      "access-control-allow-origin": ORIGIN,
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Content-Type, Authorization",
      "access-control-max-age": "86400",
      "vary": "Origin",
    } });
  }
  if (origin !== ORIGIN) return response({ error: "Origin is not allowed." }, 403);
  if (request.method === "POST" && !request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return response({ error: "Content-Type must be application/json." }, 415, origin);
  }
  if (!env.TORA_DB) return response({ error: "Private channel storage is not configured." }, 503, origin);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (limited(ip)) return response({ error: "Слишком много запросов. Попробуй позже." }, 429, origin);

  const route = url.pathname.slice("/companion".length);
  try {
    if ((route === "/setup" || route === "/login") && request.method === "POST") {
      if (!env.CHAT_PASSWORD_PEPPER || env.CHAT_PASSWORD_PEPPER.length < 32) {
        return response({ error: "Авторизация ещё не настроена." }, 503, origin);
      }
      if (await authRateLimited(env, ip)) return response({ error: "Слишком много попыток входа. Подожди минуту." }, 429, origin);
    }
    if (route === "/setup" && request.method === "POST") {
      const body = await readBody(request);
      const profile = body?.profile;
      const password = typeof body?.password === "string" ? body.password : "";
      if (!["dima", "vlada"].includes(profile)) return response({ error: "Неизвестный профиль." }, 400, origin);
      const setupSecret = profile === "dima" ? env.CHAT_SETUP_TOKEN_DIMA : env.CHAT_SETUP_TOKEN_VLADA;
      if (!setupSecret || !equalConstantTime(body?.setupToken, setupSecret)) {
        return response({ error: "Код подключения не принят." }, 403, origin);
      }
      if (password.length < 16 || password.length > 128) {
        return response({ error: "Пароль должен содержать от 16 до 128 символов." }, 400, origin);
      }
      const existing = await env.TORA_DB.prepare("SELECT profile FROM companion_users WHERE profile = ?").bind(profile).first();
      if (existing) return response({ error: "Этот аккаунт уже создан. Используй вход." }, 409, origin);
      const salt = bytesToBase64(crypto.getRandomValues(new Uint8Array(16)));
      const hash = await passwordHash(password, salt, env.CHAT_PASSWORD_PEPPER);
      const now = Date.now();
      await env.TORA_DB.prepare(
        "INSERT INTO companion_users (profile, password_salt, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
      ).bind(profile, salt, hash, now, now).run();
      return response({ ok: true, message: "Аккаунт создан. Теперь войди в личный чат." }, 201, origin);
    }

    if (route === "/login" && request.method === "POST") {
      const body = await readBody(request);
      const profile = body?.profile;
      const password = typeof body?.password === "string" ? body.password : "";
      if (!["dima", "vlada"].includes(profile) || password.length > 128) {
        return response({ error: "Неверный профиль или пароль." }, 400, origin);
      }
      const user = await env.TORA_DB.prepare(
        "SELECT password_salt AS salt, password_hash AS hash FROM companion_users WHERE profile = ?"
      ).bind(profile).first();
      if (!user) return response({ error: "Неверный профиль или пароль." }, 401, origin);
      const candidate = await passwordHash(password, user.salt, env.CHAT_PASSWORD_PEPPER);
      if (!equalConstantTime(candidate, user.hash)) return response({ error: "Неверный профиль или пароль." }, 401, origin);
      const token = randomToken(32);
      const now = Date.now();
      await env.TORA_DB.prepare(
        "INSERT INTO companion_sessions (token_hash, profile, created_at, expires_at) VALUES (?, ?, ?, ?)"
      ).bind(await digest(token), profile, now, now + SESSION_MS).run();
      return response({ ok: true, token, profile, expiresAt: now + SESSION_MS }, 200, origin);
    }

    if (route === "/logout" && request.method === "POST") {
      const session = await authenticate(request, env.TORA_DB);
      if (session) await env.TORA_DB.prepare("UPDATE companion_sessions SET revoked_at = ? WHERE token_hash = ?")
        .bind(Date.now(), session.tokenHash).run();
      return response({ ok: true }, 200, origin);
    }

    const session = await authenticate(request, env.TORA_DB);
    if (!session) return response({ error: "Сначала войди в личный чат." }, 401, origin);
    const profile = session.profile;

    if (route === "/me" && request.method === "GET") {
      return response({ profile, expiresAt: Date.now() + SESSION_MS }, 200, origin);
    }

    if (route === "/messages" && request.method === "GET") {
      await env.TORA_DB.prepare(
        "UPDATE companion_messages SET read_at = ? WHERE sender != ? AND read_at IS NULL"
      ).bind(Date.now(), profile).run();
      const result = await env.TORA_DB.prepare(
        "SELECT id, sender, body, created_at AS createdAt, read_at AS readAt FROM companion_messages ORDER BY created_at DESC LIMIT 100"
      ).all();
      return response({ messages: (result.results || []).reverse() }, 200, origin);
    }

    if (route === "/messages" && request.method === "POST") {
      const body = await readBody(request);
      const message = typeof body?.message === "string" ? body.message.trim() : "";
      if (!message || message.length > MAX_MESSAGE) return response({ error: "Сообщение должно содержать от 1 до 4000 символов." }, 400, origin);
      const id = crypto.randomUUID();
      const now = Date.now();
      await env.TORA_DB.prepare(
        "INSERT INTO companion_messages (id, sender, body, created_at) VALUES (?, ?, ?, ?)"
      ).bind(id, profile, message, now).run();
      return response({ ok: true, message: { id, sender: profile, body: message, createdAt: now, readAt: null } }, 201, origin);
    }

    if (route === "/sos" && request.method === "POST") {
      const body = await readBody(request);
      const note = typeof body?.message === "string" ? body.message.trim().slice(0, 1000) : "";
      const id = crypto.randomUUID();
      const now = Date.now();
      await env.TORA_DB.prepare(
        "INSERT INTO companion_sos_alerts (id, sender, message, status, next_attempt_at, created_at) VALUES (?, ?, ?, 'pending', ?, ?)"
      ).bind(id, profile, note, now, now).run();
      const alert = { id, sender: profile, message: note, created_at: now, delivery_attempts: 0 };
      if (profile === "vlada") await attemptSosDelivery(env, alert);
      const saved = await env.TORA_DB.prepare(
        "SELECT status, delivery_attempts AS deliveryAttempts, last_error AS lastError FROM companion_sos_alerts WHERE id = ?"
      ).bind(id).first();
      return response({
        ok: true,
        id,
        status: saved?.status || "pending",
        deliveryConfigured: Boolean(env.RESEND_API_KEY && env.SOS_TO_EMAIL && env.SOS_FROM_EMAIL),
        message: saved?.status === "delivered"
          ? "Сигнал отправлен. Это ещё не означает, что Дима его прочитал."
          : "Сигнал сохранён, но внешняя доставка пока не подтверждена.",
      }, 201, origin);
    }

    if (route === "/sos" && request.method === "GET") {
      const result = await env.TORA_DB.prepare(
        "SELECT id, sender, message, status, delivery_attempts AS deliveryAttempts, delivered_at AS deliveredAt, created_at AS createdAt, acknowledged_at AS acknowledgedAt FROM companion_sos_alerts ORDER BY created_at DESC LIMIT 30"
      ).all();
      return response({ alerts: result.results || [], profile }, 200, origin);
    }

    if (route === "/sos/ack" && request.method === "POST") {
      const body = await readBody(request);
      const id = typeof body?.id === "string" ? body.id : "";
      const alert = await env.TORA_DB.prepare(
        "SELECT sender FROM companion_sos_alerts WHERE id = ?"
      ).bind(id).first();
      if (!alert || alert.sender === profile) return response({ error: "Сигнал не найден." }, 404, origin);
      const now = Date.now();
      await env.TORA_DB.prepare(
        "UPDATE companion_sos_alerts SET status = 'acknowledged', acknowledged_at = ? WHERE id = ? AND status IN ('pending', 'delivered')"
      ).bind(now, id).run();
      return response({ ok: true, acknowledgedAt: now }, 200, origin);
    }

    return response({ error: "Маршрут не найден." }, 404, origin);
  } catch (error) {
    const message = error?.message === "body_too_large" ? "Запрос слишком большой."
      : error?.message === "invalid_json" ? "Некорректный формат данных."
      : "Личный канал временно недоступен. Попробуй позже.";
    const status = error?.message === "body_too_large" ? 413 : error?.message === "invalid_json" ? 400 : 503;
    return response({ error: message }, status, origin);
  }
}
