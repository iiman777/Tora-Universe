import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../rpg-game.js', import.meta.url), 'utf8');

test('RPG script parses without syntax errors', () => {
  assert.doesNotThrow(() => new vm.Script(source));
});

test('legacy saves are normalized without dropping unknown top-level fields', () => {
  assert.match(source, /function normalizeSave\(x\)/);
  assert.match(source, /Object\.assign\(base,x\)/);
  assert.match(source, /Object\.assign\(base\.quest,x\.quest\|\|\{\}\)/);
  assert.match(source, /out\.equipment=Object\.assign\(\{outfit:null,cloak:null,gloves:null,boots:null\},x\.equipment\|\|\{\}\)/);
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
  assert.match(source, /button\('Попробовать снова',garden\?startGardenBattle:archive\?startArchiveBattle:startBattle,true\)/);
});

test('story journal and map reflect chapter progress', () => {
  assert.match(source, /function renderJournal\(\)/);
  assert.match(source, /Глава II · Сад, который растёт против карты/);
  assert.match(source, /ТВОЙ СЛЕДУЮЩИЙ ШАГ/);
  assert.match(source, /missionAction=\(\)=>visit\(places\.find\(p=>p\.id==='garden'\)\)/);
});

test('prologue battle screen has an explicit start action after speaking to Miron', () => {
  assert.match(source, /state\.quest\.firstEcho==='investigate'\)[\s\S]*?button\('⚔ Начать испытание',startBattle,true\)/);
  assert.match(source, /function talkToMiron\(\)/);
  assert.match(source, /function startBattle\(\)/);
});

test('combat can recover energy when attacks and peaceful resolution are unavailable', () => {
  assert.match(source, /function recoverEnergy\(\)/);
  assert.match(source, /button\('✨ Собрать свет · \+2 энергии',\(\)=>recoverEnergy\(\)/);
});

test('shop sells multiple clothing slots and equipment changes combat stats', () => {
  for (const id of ['harbor_robe', 'cloud_cape', 'starlight_gloves', 'night_boots']) {
    assert.match(source, new RegExp("id:'" + id + "'"));
  }
  assert.match(source, /Одежда и экипировка/);
  assert.match(source, /function toggleEquipment\(it\)/);
  assert.match(source, /rawDamage-gearBonus\('defense'\)/);
  assert.match(source, /18\)\+gearBonus\('attack'\)/);
});

test('teahouse chapter advances the story without revealing the central twist early', () => {
  assert.match(source, /function solveTeaRecipe\(answer\)/);
  assert.match(source, /\['mint','berry','honey'\]/);
  assert.match(source, /function openTeaLetter\(\)/);
  assert.match(source, /state\.quest\.teaLetterFound=true/);
  assert.match(source, /Глава IV · Архив невозможных воспоминаний/);
  assert.match(source, /Полное объяснение происхождения Торы пока скрыто/);
});

test('chapter IV connects the archive riddle, guardian encounter and log to the next location', () => {
  assert.match(source, /function solveArchiveRiddle\(answer\)/);
  assert.match(source, /\['low','high','high','low'\]/);
  assert.match(source, /function startArchiveBattle\(\)/);
  assert.match(source, /kind:'archive'/);
  assert.match(source, /state\.quest\.archiveGuardianResolved=true/);
  assert.match(source, /function openArchiveLog\(\)/);
  assert.match(source, /state\.quest\.archiveLogFound=true/);
  assert.match(source, /'shore'\]\)/);
  assert.match(source, /id:'elian',place:'library'/);
  assert.match(source, /archive\?startArchiveBattle/);
});
