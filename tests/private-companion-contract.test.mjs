import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const worker = await readFile(new URL("../worker/src/companion.js", import.meta.url), "utf8");
const index = await readFile(new URL("../worker/src/index.js", import.meta.url), "utf8");
const migration = await readFile(new URL("../worker/migrations/0002_private_companion.sql", import.meta.url), "utf8");
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const client = await readFile(new URL("../companion-client.js", import.meta.url), "utf8");
const deployWorkflow = await readFile(new URL("../.github/workflows/deploy-worker.yml", import.meta.url), "utf8");
const setupScript = await readFile(new URL("../tools/setup-private-chat-secrets.ps1", import.meta.url), "utf8");

test("private chat rate limits are scoped per authenticated session, not shared by IP", () => {
  assert.match(worker, /function limited\(key, maxRequests = 60\)/);
  assert.doesNotMatch(worker, /if \(limited\(ip\)\)/);
  assert.match(worker, /limited\(`read:\$\{session\.tokenHash\}`, 60\)/);
  assert.match(worker, /limited\(`send:\$\{session\.tokenHash\}`, 30\)/);
  assert.match(worker, /authRateLimited\(env, ip\)/);
});

test("private API is mounted before the public Tora AI routes", () => {
  assert.match(index, /handleCompanionRequest\(request, env\)/);
  assert.match(index, /if \(companionResponse\) return companionResponse/);
  assert.match(index, /env\.AI\.run\(MODEL/);
});

test("private API requires a bearer session for every private resource", () => {
  assert.match(worker, /Authorization/);
  assert.match(worker, /async function authenticate/);
  assert.match(worker, /if \(!session\) return response/);
});

test("two accounts use distinct setup secrets and salted password hashing", () => {
  assert.match(worker, /CHAT_SETUP_TOKEN_DIMA/);
  assert.match(worker, /CHAT_SETUP_TOKEN_VLADA/);
  assert.match(worker, /PBKDF2_ITERATIONS = 100_000/);
  assert.match(worker, /password_salt/);
  assert.match(worker, /password_hash/);
  assert.match(worker, /bytesToBase64\(crypto\.getRandomValues\(new Uint8Array\(16\)\)\)/);
});

test("private messages use dedicated storage and never enter Tora memory or AI prompts", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS companion_messages/);
  assert.match(worker, /FROM companion_messages/);
  assert.match(worker, /INTO companion_messages/);
  assert.doesNotMatch(migration, /companion_sos|resend|telegram/i);
  assert.doesNotMatch(worker, /companion_sos|RESEND_API_KEY|SOS_TO_EMAIL|api\.resend\.com|telegram/i);
  assert.doesNotMatch(index, /companion_messages/);
  assert.doesNotMatch(worker, /tora_memories/);
});

test("chat is mounted directly after Tora chat and has no SOS controls", () => {
  const toraChatEnd = html.indexOf('id="toraChat"');
  const companion = html.indexOf('id="companionChannel"');
  assert.ok(toraChatEnd >= 0 && companion > toraChatEnd);
  assert.match(html, /companion-client\.js/);
  assert.doesNotMatch(html, /companionSos|Я в беде|Сигналы от Влады/);
  assert.doesNotMatch(client, /companionSos|companionAlerts|\/sos|window\.confirm/);
  assert.match(client, /body\.textContent = item\.body/);
  assert.match(client, /meta\.textContent =/);
  assert.match(client, /setInterval\(loadMessages, 20000\)/);
});

test("Tora AI continues to use its existing Workers AI and memory routes", () => {
  assert.match(index, /env\.AI\.run\(MODEL/);
  assert.match(index, /url\.pathname === "\/memory"/);
});

test("Worker CORS is restricted to the published Pages origin", () => {
  assert.match(worker, /https:\/\/iiman777\.github\.io/);
  assert.match(worker, /origin !== ORIGIN/);
});

test("Worker deployment applies D1 migrations before publishing and setup helper provisions only required secrets", () => {
  const migrationStep = deployWorkflow.indexOf("command: d1 migrations apply tora-universe-memory --remote");
  const deployStep = deployWorkflow.indexOf("command: deploy");
  assert.ok(migrationStep >= 0 && deployStep > migrationStep);
  assert.match(deployWorkflow, /CLOUDFLARE_API_TOKEN/);
  assert.match(setupScript, /CHAT_SETUP_TOKEN_DIMA/);
  assert.match(setupScript, /CHAT_SETUP_TOKEN_VLADA/);
  assert.match(setupScript, /CHAT_PASSWORD_PEPPER/);
  assert.match(setupScript, /0365c74e09a22ac19a034ee14ed4192b/);
});


test("Web Push is authenticated, device-scoped, encrypted, and keeps message text private", async () => {
  const pushMigration = await readFile(new URL("../worker/migrations/0003_companion_push_subscriptions.sql", import.meta.url), "utf8");
  const serviceWorker = await readFile(new URL("../service-worker.js", import.meta.url), "utf8");
  const packageJson = JSON.parse(await readFile(new URL("../worker/package.json", import.meta.url), "utf8"));
  assert.match(pushMigration, /CREATE TABLE IF NOT EXISTS companion_push_subscriptions/);
  assert.match(worker, /route === "\/push\/subscribe"/);
  assert.match(worker, /route === "\/push\/unsubscribe"/);
  assert.match(worker, /route === "\/push\/config"/);
  assert.match(worker, /Authorization/);
  assert.match(worker, /PUSH_HOSTS/);
  assert.match(worker, /status === 404 \|\| result\.status === 410/);
  assert.match(worker, /buildPushPayload/);
  assert.match(worker, /У вас новое сообщение в личном чате/);
  assert.doesNotMatch(worker, /data:\s*\{\s*title:[^}]*message/);
  assert.match(serviceWorker, /addEventListener\("push"/);
  assert.match(serviceWorker, /У вас новое сообщение в личном чате/);
  assert.doesNotMatch(serviceWorker, /event\.data\.json\(\).*body/);
  assert.equal(packageJson.dependencies["@block65/webcrypto-web-push"], "2.0.0");
  assert.match(client, /pushManager\.subscribe/);
  assert.match(client, /pushSubscription\.toJSON/);
  assert.match(client, /Включить уведомления/);
});

 
test("read receipts are only written through the explicit visible-chat endpoint", () => {
  const readRoute = worker.indexOf('route === "/messages/read" && request.method === "POST"');
  const listRoute = worker.indexOf('route === "/messages" && request.method === "GET"', readRoute);
  assert.ok(readRoute >= 0 && listRoute > readRoute);
  const listHandler = worker.slice(listRoute, worker.indexOf('route === "/messages" && request.method === "POST"', listRoute));
  assert.doesNotMatch(listHandler, /UPDATE companion_messages SET read_at/);
  assert.match(client, /channelIsActuallyVisible\(\)/);
  assert.match(client, /request\("\/messages\/read"/);
});
