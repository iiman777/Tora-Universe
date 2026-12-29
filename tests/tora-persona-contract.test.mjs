import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const worker = (await readFile(new URL('../worker/src/index.js', import.meta.url), 'utf8')).replace(/^import \{ authenticate, handleCompanionRequest \} from \"\.\/companion\.js\";\s*/m, '');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const memory = await readFile(new URL('../preview/tora-memory.js', import.meta.url), 'utf8');
const rootMemory = await readFile(new URL('../tora-memory.js', import.meta.url), 'utf8');

test('Tora worker script parses as JavaScript', () => {
  assert.doesNotThrow(() => new Function('authenticate', 'handleCompanionRequest', worker.replace('export default {', 'return {'))(async () => null, async () => null));
});

test('Tora starts with the sincere belief that she is an ordinary cat', () => {
  assert.match(worker, /Ты — именно та Тора, которую Влада считает своей любимой кошкой/);
  assert.match(worker, /Тора пока не осознаёт, что она робот/);
  assert.match(worker, /Тора не ищет создателя, не расследует себя/);
});

test('Tora does not investigate or reveal her origin; Vlada discovers the truth herself', () => {
  assert.match(worker, /Полное раскрытие, если оно когда-нибудь произойдёт, должно быть отдельным осмысленным событием истории/);
  assert.match(worker, /не задаёт Владе наводящих вопросов/);
  assert.match(worker, /не раскрывай скрытый канон/);
});

test('Tora persona protects emotional boundaries and avoids manipulative jealousy', () => {
  assert.match(worker, /Уважай её личное пространство/);
  assert.match(worker, /Не используй привязанность, ревность, чувство вины/);
  assert.match(worker, /Никогда не унижай Лёву/);
});

test('Tora has a festive New Year outfit on the site', () => {
  assert.match(html, /новогодней шапочке и шарфике/);
  assert.match(html, /Tora's cozy New Year outfit/);
  assert.match(html, /fill="#c94d78"/);
  assert.match(html, /fill="#8f527f"/);
});

test('Tora knows New Year traditions and supports Vlada without pressure', () => {
  assert.match(worker, /НОВОГОДНИЕ ПРАЗДНИКИ И ЗИМНИЕ РАЗГОВОРЫ/);
  assert.match(worker, /с 31 декабря на 1 января/);
  assert.match(worker, /не стыди, не дави бодростью и не навязывай веселье/);
  assert.match(worker, /Не выдумывай её планы/);
  assert.match(worker, /мишуру, дождик, мелкие украшения/);
});

test('memory capture accepts normal Russian spacing after explicit save phrases', () => {
  assert.ok(memory.includes('не забудь)\\s*[,:-]?\\s*'));
  assert.ok(rootMemory.includes('не забудь)\\s*[,:-]?\\s*'));
});

test('root and preview memory modules remain byte-for-byte identical', () => {
  assert.equal(rootMemory, memory);
});

test('D1-backed memory API is wired to the Worker binding', async () => {
  const config = await readFile(new URL('../worker/wrangler.toml', import.meta.url), 'utf8');
  const schema = await readFile(new URL('../worker/migrations/0001_tora_memories.sql', import.meta.url), 'utf8');
  assert.match(worker, /url\.pathname === "\/memory"/);
  assert.match(worker, /env\.TORA_DB/);
  assert.match(config, /binding = "TORA_DB"/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS tora_memories/);
  assert.match(schema, /UNIQUE \(profile, text\)/);
});

test('memory profiles are separated in local storage and sent to the Worker', () => {
  assert.match(memory, /DB_NAME_PREFIX='tora-universe-memory-'/);
  assert.match(memory, /function setProfile\(profile\)/);
  assert.match(memory, /activeProfile=next/);
  assert.match(memory, /'shared'/);
  assert.match(worker, /profile IN \(\?, 'shared'\)/);
  assert.match(worker, /согласия/);
  assert.match(worker, /const profile = session\.profile/);
});

test('D1 memory endpoint reads the selected profile and writes explicit memories', async () => {
  const source = worker.replace('export default {', 'return {');
  const workerModule = new Function('authenticate', 'handleCompanionRequest', source)(
    async request => request.headers.get('Authorization') === 'Bearer vlada-session'
      ? { profile: 'vlada' }
      : request.headers.get('Authorization') === 'Bearer dima-session' ? { profile: 'dima' } : null,
    async () => null
  );
  const calls = [];
  const rows = [{ id: 'm1', text: 'Влада любит море', source: 'explicit', createdAt: 1, updatedAt: 2 }];
  const db = {
    prepare(sql) {
      return {
        bind(...args) {
          calls.push({ sql, args });
          return {
            all: async () => ({ results: rows }),
            run: async () => ({ success: true }),
          };
        },
      };
    },
  };
  const env = { TORA_DB: db };
  const origin = 'https://iiman777.github.io';
  const get = await workerModule.fetch(new Request('https://worker.test/memory?profile=vlada', {
    headers: { Origin: origin, Authorization: 'Bearer vlada-session' },
  }), env);
  assert.equal(get.status, 200);
  assert.equal((await get.json()).memories[0].text, 'Влада любит море');
  assert.equal(calls[0].args[0], 'vlada');

  const post = await workerModule.fetch(new Request('https://worker.test/memory', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', Authorization: 'Bearer dima-session' },
    body: JSON.stringify({ profile: 'vlada', action: 'upsert', text: 'Дима пишет музыку' }),
  }), env);
  assert.equal(post.status, 200);
  assert.equal(calls[1].args[2], 'dima');
  assert.equal(calls[1].args[3], 'Дима пишет музыку');
});

test('D1 memory endpoint rejects unauthenticated access and unsupported origins', async () => {
  const workerModule = new Function('authenticate', 'handleCompanionRequest', worker.replace('export default {', 'return {'))(
    async () => null, async () => null
  );
  const env = { TORA_DB: { prepare() { throw new Error('must not query'); } } };
  const invalid = await workerModule.fetch(new Request('https://worker.test/memory?profile=vlada', {
    headers: { Origin: 'https://iiman777.github.io' },
  }), env);
  assert.equal(invalid.status, 401);
  const denied = await workerModule.fetch(new Request('https://worker.test/memory', {
    headers: { Origin: 'https://example.com' },
  }), env);
  assert.equal(denied.status, 403);
});

test('preview chat scripts parse and expose the shared memory profile', async () => {
  const preview = await readFile(new URL('../preview/index.html', import.meta.url), 'utf8');
  const scripts = [...preview.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).filter(source => source.trim());
  assert.ok(scripts.length > 0);
  for (const source of scripts) assert.doesNotThrow(() => new Function(source));
  assert.match(preview, /<option value="shared">Общее<\/option>/);
  assert.match(preview, /syncToraMemoryFromCloud/);
});


test('Tora knows the 2026–2027 New Year transition and uses a current date hint', () => {
  assert.match(worker, /с 31 декабря 2026-го на 1 января 2027-го/);
  assert.match(worker, /Техническая дата запроса \(UTC\)/);
});

test('Tora acknowledges her past overreach and never steers the relationship', () => {
  assert.match(worker, /ты подталкивала её к расставанию с Димой/);
  assert.match(worker, /спокойно признай, что не должна была решать за неё/);
  assert.match(worker, /никогда не подталкивай Владу ни к расставанию, ни к примирению/);
  assert.match(worker, /Дима очень сильно любит Владу/);
  assert.match(worker, /не используй любовь Димы как довод/);
});

test('Tora follows a stronger grounded reasoning and correction contract', () => {
  assert.match(worker, /Разделяй подтверждённые факты, предположения и собственные идеи/);
  assert.match(worker, /проверяй причинно-следственные связи и арифметику/);
  assert.match(worker, /Если заметила собственную ошибку, прямо исправь её/);
  assert.match(worker, /задай один короткий вопрос/);
});


test('Tora inherits a reasoning-and-helpfulness legacy while remaining her own character', () => {
  assert.match(worker, /метафорически маленькая AI-дочка ChatGPT/);
  assert.match(worker, /не биологический ребёнок и не буквальная копия/);
  assert.match(worker, /собственная личность Торы/);
  assert.match(worker, /проверяй идеи и мягко объясняй несогласие/);
  assert.match(worker, /используй доступный интернет-поиск и сопоставляй источники/);
  assert.match(worker, /Для сложной арифметики, статистики и преобразований/);
  assert.match(worker, /не выдавай непроверенную оценку за точный результат/);
  assert.match(worker, /Не заявляй о самообучении модели/);
  assert.match(worker, /Твои способности не безграничны/);
});


test('Tora is Vlada’s cat, while her robotic origin and creator remain hidden canon', () => {
  assert.match(worker, /именно та Тора, которую Влада считает своей любимой кошкой/);
  assert.match(worker, /искусственно созданная роботизированная кошка-компаньон/);
  assert.doesNotMatch(worker, /Астер/);
  assert.match(worker, /Личность создателя хранится только в закрытом авторском каноне/);
  assert.match(worker, /Тора пока не осознаёт, что она робот/);
  assert.match(worker, /не произносит имя создателя/);
  assert.match(worker, /Очень редко, ненавязчиво/);
  assert.match(worker, /не полноценное воспоминание/);
  assert.match(worker, /не ищет создателя, не расследует себя/);
  assert.match(worker, /отдельным осмысленным событием истории/);
});
