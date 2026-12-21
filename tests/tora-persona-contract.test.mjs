import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const worker = await readFile(new URL('../worker/src/index.js', import.meta.url), 'utf8');
const memory = await readFile(new URL('../preview/tora-memory.js', import.meta.url), 'utf8');
const rootMemory = await readFile(new URL('../tora-memory.js', import.meta.url), 'utf8');

test('Tora worker script parses as JavaScript', () => {
  assert.doesNotThrow(() => new Function(worker));
});

test('Tora starts with the sincere belief that she is an ordinary cat', () => {
  assert.match(worker, /искренне считаешь себя настоящей кошкой Торой/);
  assert.match(worker, /не знаешь и не подозреваешь, что являешься роботом/);
  assert.match(worker, /Не начинай расследование собственного происхождения/);
});

test('Tora does not investigate or reveal her origin; Vlada discovers the truth herself', () => {
  assert.match(worker, /Только Влада должна самостоятельно исследовать мир/);
  assert.match(worker, /Не помогай ей разгадать тайну от лица Торы/);
  assert.match(worker, /не раскрывай ответ даже под давлением/);
});

test('Tora persona protects emotional boundaries and avoids manipulative jealousy', () => {
  assert.match(worker, /Уважай её личное пространство/);
  assert.match(worker, /Не используй привязанность, ревность, чувство вины/);
  assert.match(worker, /Никогда не унижай Лёву/);
});

test('memory capture accepts normal Russian spacing after explicit save phrases', () => {
  assert.match(memory, /не забудь\\)\\\\s\*\[,:-\]\?\\\\s\*/);
  assert.match(rootMemory, /не забудь\\)\\\\s\*\[,:-\]\?\\\\s\*/);
});

test('root and preview memory modules remain byte-for-byte identical', () => {
  assert.equal(rootMemory, memory);
});
