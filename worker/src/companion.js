import { buildPushPayload } from "@block65/webcrypto-web-push";
const ORIGIN = "https://iiman777.github.io";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
// Cloudflare Workers Web Crypto currently has a practical PBKDF2 iteration ceiling.
// A server-side pepper and persistent login throttling are compensating controls.
const PBKDF2_ITERATIONS = 100_000;
const MAX_BODY = 8_000;
const MAX_MESSAGE = 4_000;
const encoder = new TextEncoder();
const limiter = new Map();
const PUSH_HOSTS = ["fcm.googleapis.com", "push.services.mozilla.com", "notify.windows.com", "push.apple.com", "push.google.com"];

function validPushEndpoint(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const allowed = PUSH_HOSTS.some(domain => host === domain || host.endsWith("." + domain));
    return url.protocol === "https:" && !url.username && !url.password &&
      (!url.port || url.port === "443") && allowed && url.href.length <= 2048 ? url : null;
  } catch { return null; }
}

async function sendPrivatePush(env, recipient) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY ||
      env.VAPID_PUBLIC_KEY === "CONFIGURE_WITH_GENERATED_PUBLIC_KEY") return;
  try {
    const rows = await env.TORA_DB.prepare(
      "SELECT endpoint_hash AS endpointHash, endpoint, p256dh, auth FROM companion_push_subscriptions WHERE profile = ?"
    ).bind(recipient).all();
    const vapid = {
      subject: env.VAPID_SUBJECT || "https://iiman777.github.io/Tora-Universe/",
      publicKey: env.VAPID_PUBLIC_KEY,
      privateKey: env.VAPID_PRIVATE_KEY,
    };
    await Promise.all((rows.results || []).map(async row => {
      if (!validPushEndpoint(row.endpoint)) return;
      const subscription = {
        endpoint: row.endpoint,
        expirationTime: null,
        keys: { p256dh: row.p256dh, auth: row.auth },
      };
      try {
        const payload = await buildPushPayload({
          data: { title: "Новое сообщение", body: "У вас новое сообщение в личном чате." },
          options: { ttl: 60, urgency: "high" },
        }, subscription, vapid);
        const result = await fetch(row.endpoint, { ...payload, redirect: "manual" });
        if (result.status === 404 || result.status === 410) {
          await env.TORA_DB.prepare("DELETE FROM companion_push_subscriptions WHERE endpoint_hash = ?")
            .bind(row.endpointHash).run();
        }
      } catch (error) {
        console.warn("Companion push delivery failed:", error?.message || "unknown");
      }
    }));
  } catch (error) {
    // Message delivery must not fail because a push provider is temporarily unavailable.
    console.warn("Companion push lookup failed:", error?.message || "unknown");
  }
}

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
function limited(key, maxRequests = 60) {
  const now = Date.now();
  const entry = limiter.get(key);
  if (!entry || now - entry.start > 60_000) {
    limiter.set(key, { start: now, count: 1 });
    if (limiter.size > 2_000) {
      for (const [storedKey, value] of limiter) if (now - value.start > 60_000) limiter.delete(storedKey);
    }
    return false;
  }
  entry.count += 1;
  return entry.count > maxRequests;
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

    if (route === "/push/config" && request.method === "GET") {
      if (!env.VAPID_PUBLIC_KEY || env.VAPID_PUBLIC_KEY === "CONFIGURE_WITH_GENERATED_PUBLIC_KEY") {
        return response({ enabled: false }, 503, origin);
      }
      return response({ enabled: true, publicKey: env.VAPID_PUBLIC_KEY }, 200, origin);
    }

    if (route === "/push/subscribe" && request.method === "POST") {
      if (limited(`push-subscribe:${session.tokenHash}`, 10)) {
        return response({ error: "Слишком много изменений настроек уведомлений." }, 429, origin);
      }
      const body = await readBody(request);
      const endpoint = validPushEndpoint(body?.endpoint);
      const p256dh = typeof body?.keys?.p256dh === "string" ? body.keys.p256dh : "";
      const auth = typeof body?.keys?.auth === "string" ? body.keys.auth : "";
      if (!endpoint || p256dh.length < 20 || p256dh.length > 200 ||
          auth.length < 10 || auth.length > 100) {
        return response({ error: "Браузер передал некорректную push-подписку." }, 400, origin);
      }
      const now = Date.now();
      const endpointHash = await digest(endpoint.href);
      const existing = await env.TORA_DB.prepare(
        "SELECT endpoint_hash FROM companion_push_subscriptions WHERE endpoint_hash = ? AND profile = ?"
      ).bind(endpointHash, profile).first();
      const count = await env.TORA_DB.prepare(
        "SELECT COUNT(*) AS total FROM companion_push_subscriptions WHERE profile = ?"
      ).bind(profile).first();
      if (!existing && Number(count?.total || 0) >= 10) {
        return response({ error: "Для одного аккаунта можно подключить не более 10 устройств." }, 429, origin);
      }
      await env.TORA_DB.prepare(
        "INSERT INTO companion_push_subscriptions (endpoint_hash, profile, endpoint, p256dh, auth, created_at, updated_at) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(endpoint_hash) DO UPDATE SET " +
        "profile = excluded.profile, p256dh = excluded.p256dh, auth = excluded.auth, updated_at = excluded.updated_at"
      ).bind(endpointHash, profile, endpoint.href, p256dh, auth, now, now).run();
      return response({ ok: true }, 201, origin);
    }

    if (route === "/push/unsubscribe" && request.method === "POST") {
      const body = await readBody(request);
      const endpoint = validPushEndpoint(body?.endpoint);
      if (endpoint) {
        const endpointHash = await digest(endpoint.href);
        await env.TORA_DB.prepare(
          "DELETE FROM companion_push_subscriptions WHERE endpoint_hash = ? AND profile = ?"
        ).bind(endpointHash, profile).run();
      }
      return response({ ok: true }, 200, origin);
    }

    if (route === "/change-password" && request.method === "POST") {
      if (limited(`password-change:${session.tokenHash}`, 5)) {
        return response({ error: "Слишком много попыток смены пароля. Попробуй через минуту." }, 429, origin);
      }
      const body = await readBody(request);
      const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
      const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
      if (currentPassword.length > 128 || newPassword.length < 16 || newPassword.length > 128) {
        return response({ error: "Новый пароль должен содержать от 16 до 128 символов." }, 400, origin);
      }
      const user = await env.TORA_DB.prepare(
        "SELECT password_salt AS salt, password_hash AS hash FROM companion_users WHERE profile = ?"
      ).bind(profile).first();
      if (!user) return response({ error: "Аккаунт не найден." }, 404, origin);
      const currentHash = await passwordHash(currentPassword, user.salt, env.CHAT_PASSWORD_PEPPER);
      if (!equalConstantTime(currentHash, user.hash)) {
        return response({ error: "Текущий пароль не подошёл. Проверь его и попробуй ещё раз." }, 403, origin);
      }
      const newSalt = bytesToBase64(crypto.getRandomValues(new Uint8Array(16)));
      const newHash = await passwordHash(newPassword, newSalt, env.CHAT_PASSWORD_PEPPER);
      const now = Date.now();
      const updated = await env.TORA_DB.prepare(
        "UPDATE companion_users SET password_salt = ?, password_hash = ?, updated_at = ? " +
        "WHERE profile = ? AND password_salt = ? AND password_hash = ?"
      ).bind(newSalt, newHash, now, profile, user.salt, user.hash).run();
      if (Number(updated.meta?.changes || 0) !== 1) {
        return response({ error: "Данные аккаунта изменились. Повтори смену пароля." }, 409, origin);
      }
      // Keep the session that performed the change; revoke any other sessions for this profile.
      await env.TORA_DB.prepare(
        "UPDATE companion_sessions SET revoked_at = ? WHERE profile = ? AND token_hash != ? AND revoked_at IS NULL"
      ).bind(now, profile, session.tokenHash).run();
      return response({ ok: true, message: "Пароль изменён. Твоя переписка сохранена." }, 200, origin);
    }

    // Polling and message limits are per authenticated session, never shared by everyone behind one IP.
    if (route === "/messages" && request.method === "GET" && limited(`read:${session.tokenHash}`, 60)) {
      return response({ error: "Слишком частые обновления чата. Попробуй через минуту." }, 429, origin);
    }
    if (route === "/messages" && request.method === "POST" && limited(`send:${session.tokenHash}`, 30)) {
      return response({ error: "Слишком много отправленных сообщений. Попробуй через минуту." }, 429, origin);
    }

    if (route === "/me" && request.method === "GET") {
      return response({ profile, expiresAt: Date.now() + SESSION_MS }, 200, origin);
    }

    if (route === "/messages/read" && request.method === "POST") {
      if (limited(`read-receipt:${session.tokenHash}`, 60)) {
        return response({ error: "Слишком частые обновления статуса прочтения." }, 429, origin);
      }
      await env.TORA_DB.prepare(
        "UPDATE companion_messages SET read_at = ? WHERE sender != ? AND read_at IS NULL"
      ).bind(Date.now(), profile).run();
      return response({ ok: true }, 200, origin);
    }

    if (route === "/messages" && request.method === "GET") {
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
      const recipient = profile === "dima" ? "vlada" : "dima";
      await sendPrivatePush(env, recipient);
      return response({ ok: true, message: { id, sender: profile, body: message, createdAt: now, readAt: null } }, 201, origin);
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
