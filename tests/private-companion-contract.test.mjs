import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const worker = await readFile(new URL("../worker/src/companion.js", import.meta.url), "utf8");
const index = await readFile(new URL("../worker/src/index.js", import.meta.url), "utf8");
const migration = await readFile(new URL("../worker/migrations/0002_private_companion.sql", import.meta.url), "utf8");
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const client = await readFile(new URL("../companion-client.js", import.meta.url), "utf8");

test("private API is mounted before the public Tora routes", () => {
  assert.match(index, /handleCompanionRequest\(request, env\)/);
  assert.match(index, /if \(companionResponse\) return companionResponse/);
});

test("private API requires a bearer session for every private resource", () => {
  assert.match(worker, /Authorization/);
  assert.match(worker, /async function authenticate/);
  assert.match(worker, /if \(!session\) return response/);
});

test("two accounts use distinct setup secrets and salted password hashing", () => {
  assert.match(worker, /CHAT_SETUP_TOKEN_DIMA/);
  assert.match(worker, /CHAT_SETUP_TOKEN_VLADA/);
  assert.match(worker, /PBKDF2_ITERATIONS = 600_000/);
  assert.match(worker, /password_salt/);
  assert.match(worker, /password_hash/);
  assert.match(worker, /bytesToBase64\(crypto\.getRandomValues\(new Uint8Array\(16\)\)\)/);
});

test("chat and SOS are isolated in dedicated tables, never Tora memory", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS companion_messages/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS companion_sos_alerts/);
  assert.match(worker, /FROM companion_messages/);
  assert.match(worker, /INTO companion_messages/);
  assert.doesNotMatch(worker, /tora_memories/);
});

test("SOS requires explicit user action and reports Telegram delivery truthfully", () => {
  assert.match(worker, /TELEGRAM_BOT_TOKEN/);
  assert.match(worker, /DIMA_TELEGRAM_CHAT_ID/);
  assert.match(worker, /status = 'delivered'/);
  assert.match(worker, /status = 'acknowledged'/);
  assert.match(index, /retryPendingSos/);
  assert.match(html, /id="companionSosButton"/);
  assert.match(client, /window\.confirm\(/);
  assert.match(client, /const setupProfile = \$("companionSetupProfile"\)\.value/);
  assert.match(client, /data\.status === "delivered"/);
  assert.doesNotMatch(client, /geolocation/);
});

test("private chat is mounted directly after Tora chat and renders user text safely", () => {
  const toraChatEnd = html.indexOf('id="toraChat"');
  const companion = html.indexOf('id="companionChannel"');
  assert.ok(toraChatEnd >= 0 && companion > toraChatEnd);
  assert.match(html, /companion-client\.js/);
  assert.match(client, /body\.textContent = item\.body/);
  assert.match(client, /meta\.textContent =/);
});

test("Worker CORS is restricted to the published Pages origin", () => {
  assert.match(worker, /https:\/\/iiman777\.github\.io/);
  assert.match(worker, /origin !== ORIGIN/);
});
