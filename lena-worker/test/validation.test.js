import test from "node:test";
import assert from "node:assert/strict";
import worker, { parseSearchResults } from "../src/index.js";

const env = { ALLOWED_ORIGIN: "https://lena.example" };
function req(path, method = "GET", origin = "https://lena.example", headers = {}) {
  return new Request("https://api.example" + path, { method, headers: { Origin: origin, ...headers } });
}

test("health reports public access and remains origin restricted", async () => {
  const response = await worker.fetch(req("/health"), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { service: "lena-private-api", publicAccess: true, databaseConfigured: false });
  const denied = await worker.fetch(req("/health", "GET", "https://attacker.example"), env);
  assert.equal(denied.status, 403);
});

test("conversation API no longer requires a bearer session", async () => {
  const response = await worker.fetch(req("/api/conversations"), env);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "service_unavailable", diagnostic: "database_not_configured" });
});

test("preflight is restricted to the configured origin", async () => {
  const response = await worker.fetch(req("/api/chat", "OPTIONS"), env);
  assert.equal(response.status, 204);
  const denied = await worker.fetch(req("/api/chat", "OPTIONS", "https://attacker.example"), env);
  assert.equal(denied.status, 403);
});

test("legacy invitation endpoint is removed", async () => {
  const response = await worker.fetch(new Request("https://api.example/api/access/redeem", {
    method: "POST",
    headers: { Origin: "https://lena.example", "Content-Type": "application/json" },
    body: JSON.stringify({ invite: "not-a-valid-invite" })
  }), env);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "not_found" });
});

test("web search parser extracts safe result titles, URLs, and snippets", () => {
  const html = `
    <div class="result">
      <a class="result__a" href="https://example.com/article?a=1&amp;b=2">Example &amp; News</a>
      <a class="result__snippet">Fresh <b>information</b> &#8212; updated today.</a>
    </div>`;
  assert.deepEqual(parseSearchResults(html), [{
    title: "Example & News",
    url: "https://example.com/article?a=1&b=2",
    snippet: "Fresh information &#8212; updated today."
  }]);
});

test("web search parser ignores non-http destinations", () => {
  const html = '<a class="result__a" href="javascript:alert(1)">Unsafe</a>';
  assert.deepEqual(parseSearchResults(html), []);
});
