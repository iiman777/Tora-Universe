import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const game = await readFile(new URL('../preview/rpg-game.js', import.meta.url), 'utf8');
const productionGame = await readFile(new URL('../rpg-game.js', import.meta.url), 'utf8');
const campaign = await readFile(new URL('../docs/MAIN-STORY-CAMPAIGN.md', import.meta.url), 'utf8');
const review = await readFile(new URL('../docs/CAMPAIGN-DESIGN-REVIEW.md', import.meta.url), 'utf8');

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


test('Shore choices describe actions without labeling risk, safety, or rescue outcomes', () => {
  assert.match(game, /Поднять маяк до предела/);
  assert.match(game, /Погасить огни и остаться у обломков/);
  assert.match(game, /Разобрать обшивку там, откуда доносится стук/);
  assert.doesNotMatch(game, /Открытый сигнал — рискнуть ради дальнего ответа/);
  assert.doesNotMatch(game, /Тихий маяк — действовать осторожно/);
  assert.match(game, /Сигнал дрожит\. В нём есть пауза/);
});

test('Severin passive waits for the first strong attack, not only turn one', () => {
  assert.match(game, /id==='severin'&&b\?\.intent==='surge'&&!b\.severinForecastUsed/);
  assert.doesNotMatch(game, /id==='severin'&&b\?\.turn===1/);
});

test('campaign review defines 18 chapters, optional star gates, opaque choices and local expertise', () => {
  assert.match(review, /18 сюжетных глав/);
  assert.match(review, /Ворота Отголосков — 18 ⭐/);
  assert.match(review, /Приливные ворота — 32 ⭐/);
  assert.match(review, /Астральные ворота — 48 ⭐/);
  assert.match(review, /Никакого всезнающего системного текста/);
  assert.match(review, /личную линию/);
});


test('published RPG entrypoint contains the complete combat and companion systems', () => {
  assert.doesNotThrow(() => new Function(productionGame));
  assert.match(productionGame, /window\.openToraRpgTab=/);
  assert.match(productionGame, /function startShoreBattle\(\)/);
  assert.match(productionGame, /function useCompanionSkill\(\)/);
  assert.match(productionGame, /function relationshipLocked\(id\)/);
  assert.match(productionGame, /Задания и история/);
});
