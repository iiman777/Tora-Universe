import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const game = await readFile(new URL('../preview/rpg-game.js', import.meta.url), 'utf8');
const campaign = await readFile(new URL('../docs/MAIN-STORY-CAMPAIGN.md', import.meta.url), 'utf8');

test('RPG script parses after companion-system changes', () => {
  assert.doesNotThrow(() => new Function(game));
});

test('legacy saves receive relationship and choice-ledger defaults without schema reset', () => {
  assert.match(game, /state\.relationships=state\.relationships&&typeof state\.relationships==='object'\?state\.relationships:\{\}/);
  assert.match(game, /state\.quest\.choiceLedger=Array\.isArray\(state\.quest\.choiceLedger\)\?state\.quest\.choiceLedger:\[\]/);
  assert.match(game, /out\.schemaVersion=1/);
});

test('companion selection is gated by relationship trust', () => {
  assert.match(game, /function relationshipLocked\(id\)/);
  assert.match(game, /!state\.met\.includes\(id\)\|\|relationshipLocked\(id\)/);
  assert.match(game, /Персонаж пока не готов идти с Владой/);
});

test('active companion passive bonuses are wired into combat', () => {
  assert.match(game, /function companionDamageBonus\(b\)/);
  assert.match(game, /function companionDefenseBonus\(b\)/);
  assert.match(game, /rawDamage-gearBonus\('defense'\)-passive/);
  assert.match(game, /gearBonus\('attack'\)\+companionDamageBonus\(b\)/);
  assert.match(game, /state\.player\.companion==='sana'/);
});

test('story choices are recorded once and relationship recovery has an explicit API', () => {
  assert.match(game, /function recordStoryChoice\(id,value,chapter\)/);
  assert.match(game, /function declineCompanion\(id,choiceId\)/);
  assert.match(game, /function completeRelationshipRepair\(id\)/);
  assert.match(game, /window\.ToraRpgStory=/);
});

test('campaign plan has fourteen chapters and persistent branching consequences', () => {
  assert.match(campaign, /Глава XIII — За горизонтом событий/);
  assert.match(campaign, /quest\.choiceLedger/);
  assert.match(campaign, /Отложенный:/);
  assert.match(campaign, /Финальный:/);
});

test('shoreline chapter offers three distinct persistent choices and gates the next location', () => {
  assert.match(game, /chooseShoreRoute\('open_signal'\)/);
  assert.match(game, /chooseShoreRoute\('quiet_beacon'\)/);
  assert.match(game, /chooseShoreRoute\('rescue_capsule'\)/);
  assert.match(game, /recordStoryChoice\('chapter-v-shore-route',choice,5\)/);
  assert.match(game, /shoreClueFound/);
  assert.match(game, /'observatory'/);
  assert.match(game, /function startShoreBattle\(\)/);
  assert.match(game, /function resolveShoreRelationship\(id,answer\)/);
  assert.match(game, /completeRelationshipRepair\(id\)/);
  assert.match(game, /shore\?startShoreBattle:startBattle/);
});
