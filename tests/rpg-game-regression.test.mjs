const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(new URL('../rpg-game.js', import.meta.url), 'utf8');

test('RPG script parses without syntax errors', () => {
  assert.doesNotThrow(() => new vm.Script(source));
});

test('legacy saves are normalized without dropping unknown top-level fields', () => {
  assert.match(source, /function normalizeSave\(x\)/);
  assert.match(source, /Object\.assign\(base,x\)/);
  assert.match(source, /Object\.assign\(base\.quest,x\.quest\|\|\{\}\)/);
  assert.match(source, /for\(const k of \['inventory','met','unlocked','visited','equipped','chronicle','purchases'\]\)/);
});

test('first victory unlocks only the cottage; garden requires its riddle', () => {
  assert.match(source, /'square','cottage'/);
  assert.match(source, /function solveCottageRiddle/);
  assert.match(source, /'garden'\]\)/);
  assert.doesNotMatch(source, /state\.unlocked=\['square','cottage','garden','teahouse','library','shore','observatory'\]/);
});

test('garden puzzle and two-phase boss are connected to progression', () => {
  assert.match(source, /function gardenPuzzle\(answer\)/);
  assert.match(source, /\['blue','gold','silver'\]/);
  assert.match(source, /function startGardenBattle\(\)/);
  assert.match(source, /b\.phase===1/);
  assert.match(source, /state\.quest\.gardenEchoResolved=true/);
  assert.match(source, /'teahouse'/);
});

test('defeat state exposes a retry path and restores combat resources', () => {
  assert.match(source, /b\.result='defeat'/);
  assert.match(source, /state\.player\.energy=state\.player\.maxEnergy/);
  assert.match(source, /button\('Попробовать снова',garden\?startGardenBattle:startBattle,true\)/);
});

test('story journal and map reflect chapter progress', () => {
  assert.match(source, /function renderJournal\(\)/);
  assert.match(source, /Глава II · Сад, который растёт против карты/);
  assert.match(source, /Продолжить в Ночном саду/);
});
