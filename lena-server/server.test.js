import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./server.js";

async function withServer(env, run) {
  const server = createApp(env);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try { await run("http://127.0.0.1:" + address.port); }
  finally { await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}

test("health exposes configuration state without leaking secrets", async () => {
  await withServer({
    ALLOWED_ORIGIN: "https://lena.example",
    NEON_AUTH_JWKS_URL: "https://auth.example/jwks",
    NEON_AUTH_ISSUER: "https://auth.example",
    DATABASE_URL: "postgresql://private-secret",
    AI_BASE_URL: "https://ai.example/v1",
    AI_API_KEY: "private-ai-secret",
    AI_MODEL: "test-model"
  }, async base => {
    const response = await fetch(base + "/health");
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.deepEqual(body, {
      service: "lena-private-api",
      runtime: "node",
      authConfigured: true,
      databaseConfigured: true,
      modelConfigured: true
    });
    assert.equal(JSON.stringify(body).includes("private-secret"), false);
  });
});

test("private API rejects requests without a verified bearer token", async () => {
  await withServer({ ALLOWED_ORIGIN: "https://lena.example" }, async base => {
    const response = await fetch(base + "/api/conversations", {
      headers: { origin: "https://lena.example" }
    });
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "unauthorized" });
  });
});

test("API rejects browser requests from an unapproved origin", async () => {
  await withServer({ ALLOWED_ORIGIN: "https://lena.example" }, async base => {
    const response = await fetch(base + "/api/conversations", {
      headers: { origin: "https://attacker.example" }
    });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { error: "origin_not_allowed" });
  });
});

test("preflight returns only the configured origin", async () => {
  await withServer({ ALLOWED_ORIGIN: "https://lena.example" }, async base => {
    const response = await fetch(base + "/api/chat", {
      method: "OPTIONS",
      headers: { origin: "https://lena.example", "access-control-request-method": "POST" }
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), "https://lena.example");
  });
});
