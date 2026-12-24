import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const worker = await readFile(new URL("../worker/src/companion.js", import.meta.url), "utf8");
const index = await readFile(new URL("../worker/src/index.js", import.meta.url), "utf8");
const migration = await readFile(new URL("../worker/migrations/0002_private_companion.sql", import.meta.url), "utf8");
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const client = await readFile(new URL("../companion-client.js", import.meta.url), "utf8");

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
  assert.doesNotMatch(index, /companion_messages|tora_memories/);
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
