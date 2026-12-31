import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const env = { ALLOWED_ORIGIN: "https://lena.example" };
function req(path, method = "GET", origin = "https://lena.example", headers = {}) {
  return new Request("https://api.example" + path, { method, headers: { Origin: origin, ...headers } });
}

test("health exposes configuration flags only and is origin restricted", async () => {
  const response = await worker.fetch(req("/health"), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { service: "lena-private-api", accessConfigured: false, databaseConfigured: false });
  const denied = await worker.fetch(req("/health", "GET", "https://attacker.example"), env);
  assert.equal(denied.status, 403);
});

test("private API rejects requests without a bearer session", async () => {
  const response = await worker.fetch(req("/api/conversations"), env);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "unauthorized" });
});

test("preflight is restricted to the configured origin", async () => {
  const response = await worker.fetch(req("/api/chat", "OPTIONS"), env);
  assert.equal(response.status, 204);
  const denied = await worker.fetch(req("/api/chat", "OPTIONS", "https://attacker.example"), env);
  assert.equal(denied.status, 403);
});

test("private invitation endpoint rejects malformed tokens without exposing data", async () => {
  const response = await worker.fetch(new Request("https://api.example/api/access/redeem", {
    method: "POST",
    headers: { Origin: "https://lena.example", "Content-Type": "application/json" },
    body: JSON.stringify({ invite: "not-a-valid-invite" })
  }), env);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "invite_invalid" });
});
