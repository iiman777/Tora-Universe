import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../preview/shared-progression.js', import.meta.url), 'utf8');
const productionSource = await readFile(new URL('../shared-progression.js', import.meta.url), 'utf8');
function boot(seed = {}) {
  const values = new Map(Object.entries(seed).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const localStorage = { getItem: k => values.has(k) ? values.get(k) : null, setItem: (k, v) => values.set(k, String(v)) };
  const window = { dispatchEvent() {} };
  class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  vm.runInNewContext(source, { window, localStorage, CustomEvent });
  return { api: window.ToraProgression, values };
}
test('migration combines the old story and RPG wallets without losing either', () => {
  const { api } = boot({ toraStars: '7', 'tora-rpg-save-v1': { player: { xp: 15, level: 2 }, currency: { stars: 12 } } });
  assert.deepEqual(JSON.parse(JSON.stringify(api.snapshot())), { xp: 15, level: 2, stars: 19, nextLevel: 80, events: 0, unlocked: ['square'], visited: [] });
});
test('a story reward is idempotent and levels up the shared hero', () => {
  const { api, values } = boot({ toraStars: '2', 'tora-rpg-save-v1': { player: { xp: 35, level: 1, hp: 70, maxHp: 100, energy: 2, maxEnergy: 5 }, currency: { stars: 0 } } });
  api.award('harbor-choice:square:0', 5, 1);
  api.award('harbor-choice:square:0', 5, 1);
  const snapshot = api.snapshot();
  assert.equal(snapshot.level, 2);
  assert.equal(snapshot.xp, 0);
  assert.equal(snapshot.stars, 3);
  assert.equal(snapshot.events, 1);
  const save = JSON.parse(values.get('tora-rpg-save-v1'));
  assert.equal(save.player.maxHp, 110);
  assert.equal(save.player.maxEnergy, 6);
});
test('shared purchases update both wallets and reject overspending', () => {
  const { api, values } = boot({ toraStars: '4', 'tora-rpg-save-v1': { player: { xp: 0, level: 1 }, currency: { stars: 6 } } });
  assert.equal(api.spend(8), true);
  assert.equal(api.spend(3), false);
  assert.equal(api.snapshot().stars, 2);
  assert.equal(values.get('toraStars'), '2');
  assert.equal(JSON.parse(values.get('tora-rpg-save-v1')).currency.stars, 2);
});
test('legacy save key is included in migration', () => {
  const { api } = boot({ toraStars: '3', 'tora-rpg-save': { player: { xp: 0, level: 1 }, currency: { stars: 5 } } });
  assert.equal(api.snapshot().stars, 8);
});

test('migration grants one-time XP for existing story choices and explored locations', () => {
  const choices = [
    { story: 'place', place: 'square', episode: 0, mini: false },
    { story: 'place', place: 'square', episode: 0, mini: false },
    { story: 'place', place: 'cottage', episode: 1, mini: true }
  ];
  const { api, values } = boot({
    toraStars: '4',
    toraHarborChoices: choices,
    toraHarborVisits: { square: 3, cottage: 1 },
    'tora-rpg-save-v1': { player: { xp: 35, level: 1, maxHp: 100, hp: 80, maxEnergy: 5, energy: 3 }, currency: { stars: 2 } }
  });
  const state = api.snapshot();
  assert.equal(state.level, 2);
  assert.equal(state.xp, 15);
  assert.equal(state.stars, 6);
  assert.equal(state.events, 4);
  api.award('harbor-choice:place:square:0:main', 5, 1);
  api.visitLocation('cottage');
  assert.equal(api.snapshot().xp, 15);
  assert.equal(api.snapshot().stars, 6);
  const save = JSON.parse(values.get('tora-rpg-save-v1'));
  assert.equal(save.player.maxHp, 110);
  assert.equal(save.player.maxEnergy, 6);
});
test('first visits award XP once and mirror locations and unlocks to RPG', () => {
  const { api } = boot();
  assert.equal(api.visitLocation('cottage'), true);
  assert.equal(api.visitLocation('cottage'), false);
  assert.equal(api.snapshot().xp, 5);
  api.syncWorld(['garden'], ['cottage', 'garden']);
  const state = { player: { xp: 0, level: 1, maxHp: 100, hp: 80, maxEnergy: 5, energy: 3 }, currency: { stars: 0 }, visited: ['square'], unlocked: ['square'] };
  api.apply(state);
  assert.ok(state.visited.includes('cottage'));
  assert.ok(state.visited.includes('garden'));
  assert.ok(state.unlocked.includes('garden'));
});


test('published shared progression is identical to the tested preview service', () => {
  assert.equal(productionSource, source);
});
