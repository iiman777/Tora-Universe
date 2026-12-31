import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const worker = await readFile(new URL('../worker/src/index.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const client = await readFile(new URL('../leva-chat.js', import.meta.url), 'utf8');

test('Leva is a distinct persona on the existing GLM model', () => {
  assert.match(worker, /const MODEL = "@cf\/zai-org\/glm-4\.7-flash"/);
  assert.match(worker, /const LEVA_SYSTEM_PROMPT/);
  assert.match(worker, /persona === "leva" \? LEVA_SYSTEM_PROMPT : SYSTEM_PROMPT/);
  assert.match(worker, /temperature: persona === "leva" \? 0\.75 : 0\.65/);
});

test('Leva persona preserves the configured family roles and individual behavior', () => {
  for (const phrase of ['Ты — Лёва, молодой рыжий кот', 'Влада — твоя мама', 'Дима — твой папа', 'Тора — твоя мама и близкий наставник', 'пытаешься открыть двери', 'можешь обидеться и уйти']) {
    assert.ok(worker.includes(phrase), 'Missing persona contract: ' + phrase);
  }
  assert.match(worker, /Личные разговоры Влады и Димы друг с другом/);
});

test('Leva receives only shared cloud memory and a separate local memory payload', () => {
  assert.match(worker, /const profile = persona === "leva" \? "shared"/);
  assert.match(worker, /profile IN \(\?, 'shared'\)/);
  assert.match(client, /memory: findRelevant\(message\)/);
  assert.match(client, /leva-universe-memory-v1/);
});

test('the public landing page keeps the three chats and original family photo only', () => {
  assert.match(html, /id="toraChat"/);
  assert.match(html, /assets\/avatars\/couple-original\.webp/);
  assert.match(html, /id="companionChannel"/);
  assert.match(html, /id="levaChat"/);
  assert.match(html, /family-chat-interface/);
  assert.match(html, /header\.top,\.holiday-banner,#profilePanel,\.hero,#planets,#first-meeting,#quiz,footer/);
});

test('Leva chat has an independent client history and explicit memory capture', () => {
  assert.match(client, /persona: "leva"/);
  assert.match(client, /запомни/);
  assert.match(client, /const history = \[\]/);
  assert.match(client, /leva-universe-history-v1/);
  assert.match(client, /persistHistory\(\)/);
  assert.match(client, /levaHistoryClear/);
  assert.doesNotMatch(client, /ToraVoice/);
});
