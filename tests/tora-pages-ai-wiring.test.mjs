import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const worker = (await readFile(new URL('../worker/src/index.js', import.meta.url), 'utf8')).replace(/^import \{ handleCompanionRequest \} from \"\.\/companion\.js\";\s*/m, '');

test('GitHub Pages project URL loads Tora memory script relatively', () => {
  assert.match(page, /<script src="tora-memory\.js\?v=1"><\/script>/);
  assert.doesNotMatch(page, /<script src="\/tora-memory\.js/);
  assert.match(page, /window\.ToraMemory\.open\(\)/);
});

test('the chat sends messages to the configured Worker endpoint', () => {
  assert.match(page, /name="tora-api-endpoint" content="https:\/\/tora-universe-ai\.dvorcoveduard8\.workers\.dev\//);
  assert.match(page, /fetch\(TORA_API_ENDPOINT/);
  assert.match(page, /const payload=/);
  assert.match(page, /payload\.documentText=documentPayload\.text/);
  assert.match(page, /id="toraDocumentInput"/);
});

test('Worker root POST invokes Workers AI and returns a reply', async () => {
  const workerModule = new Function('handleCompanionRequest', worker.replace('export default {', 'return {'))(async () => null);
  let calledModel = '';
  let calledMessages = [];
  const env = {
    TORA_DB: {
      prepare() {
        return { bind() { return { all: async () => ({ results: [] }) }; } };
      },
    },
    AI: {
      run: async (model, input) => {
        calledModel = model;
        calledMessages = input.messages;
        return { choices: [{ message: { content: 'Мур, я тебя слушаю.' }, finish_reason: 'stop' }] };
      },
    },
  };
  const origin = 'https://iiman777.github.io';
  const response = await workerModule.fetch(new Request('https://worker.test/', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Привет, Тора!' }], memory: [] }),
  }), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.equal(calledModel, '@cf/zai-org/glm-4.7-flash');
  assert.ok(calledMessages.some(item => item.role === 'user' && item.content === 'Привет, Тора!'));
  assert.equal((await response.json()).reply, 'Мур, я тебя слушаю.');
});

test('Worker rejects chat requests from untrusted origins', async () => {
  const workerModule = new Function('handleCompanionRequest', worker.replace('export default {', 'return {'))(async () => null);
  const response = await workerModule.fetch(new Request('https://worker.test/', {
    method: 'POST',
    headers: { Origin: 'https://example.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'test' }] }),
  }), { AI: { run: async () => { throw new Error('must not run'); } } });
  assert.equal(response.status, 403);
});

test('all inline scripts on the full Moon Harbor page parse', () => {
  const scripts = [...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).filter(source => source.trim());
  assert.ok(scripts.length > 0);
  for (const source of scripts) assert.doesNotThrow(() => new Function(source));
});


test('mobile chat and adventure layouts prevent text overlap and use the available viewport', async () => {
  const rpgCss = await readFile(new URL('../rpg-game.css', import.meta.url), 'utf8');
  assert.match(page, /<style id="mobile-chat-adventure-ux">/);
  assert.match(page, /\.tora-chat-log\{[^}]*max-height:min\(56dvh,560px\)/);
  assert.match(page, /\.tora-message\{[^}]*overflow-wrap:anywhere/);
  assert.match(page, /\.game-shell\{[^}]*max-height:calc\(100dvh/);
  assert.match(page, /\.game-choice\{[^}]*min-height:48px/);
  assert.match(rpgCss, /#tora-rpg-root\{height:100dvh/);
  assert.match(rpgCss, /#tora-rpg-root \.rpg-panel\{[^}]*overflow-wrap:anywhere/);
  assert.match(rpgCss, /@media\(max-width:600px\)/);
});


test('production page exposes Vlada profile and loads the shared RPG engine in order', async () => {
  const game = await readFile(new URL('../rpg-game.js', import.meta.url), 'utf8');
  const progression = await readFile(new URL('../shared-progression.js', import.meta.url), 'utf8');
  assert.match(page, /Профиль Владочки/);
  assert.match(page, /id="profileGameplay"/);
  assert.doesNotMatch(page, /id="profileButton"[^>]*>Летопись/);
  assert.match(page, /ToraProgression\.award\('harbor-choice:/);
  assert.match(page, /tora:progression-change/);
  assert.ok(page.indexOf('shared-progression.js?v=1') < page.indexOf('rpg-game.js?v=7'));
  assert.match(game, /function renderBattle\(\)/);
  assert.match(game, /function useCompanionSkill\(\)/);
  assert.match(progression, /window\.ToraProgression=/);
});


test('winter visual polish keeps Tora and chat readable while adding a light festive layer', () => {
  assert.match(page, /<style id="winter-visual-polish-2027">/);
  assert.match(page, /\.holiday-snow:before,\.holiday-snow:after/);
  assert.match(page, /max-height:min\(39dvh,420px\)/);
  assert.match(page, /#companionChannel \.companion-shell\{max-width:760px/);
  assert.match(page, /grid-template-columns:minmax\(140px,190px\) minmax\(0,1fr\)/);
  assert.match(page, /fill="#f6dfa7"/);
  assert.match(page, /@media\(prefers-reduced-motion:reduce\)/);
});


test('the published first screen contains a visible New Year greeting and animated snow', () => {
  assert.match(page, /class="holiday-banner"/);
  assert.match(page, /С наступающим Новым годом!/);
  assert.match(page, /class="holiday-tree-art"/);
  assert.match(page, /class="holiday-snow"[^>]*>[\\s\\S]*?<i style="--x:/);
  assert.match(page, /@keyframes holidayFall/);
  assert.match(page, /Интернет-поиск выполнен, но источники не получены/);
  assert.match(worker, /sourceCount: webSources.length/);
});

test('Tora and the private companion chat are the first page sections before the game entry', () => {
  const tora = page.indexOf('<section class="section" id="tora">');
  const companion = page.indexOf('<section class="section" id="companionChannel"');
  const welcome = page.indexOf('<section class="hero" id="home">');
  const gameMap = page.indexOf('<section class="section universe-section" id="planets">');
  assert.ok(tora >= 0 && companion > tora && welcome > companion && gameMap > welcome);
});


test('winter theme v2 visibly replaces the original purple palette with glacier-blue surfaces', () => {
  assert.match(page, /<style id="winter-theme-v2">/);
  assert.match(page, /linear-gradient\(155deg,#071525 0%,#102b49 43%,#171d3d 74%,#091827 100%\)!important/);
  assert.match(page, /\.section\{[^}]*rgba\(22,57,83,\.93\)/);
  assert.match(page, /\.tora-chat\{[^}]*rgba\(7,28,49,\.97\)/);
  assert.match(page, /\.primary\{[^}]*#bcecf0 0%,#b8d7ff 52%,#d7c6f7 100%/);
});


test('Tora chat accepts bounded text attachments without storing their contents in chat memory', () => {
  assert.match(page, /accept="\.csv,\.tsv,\.txt,\.md/);
  assert.match(page, /file\.size>12000/);
  assert.match(page, /text\.length>8000/);
  assert.match(page, /captureExplicit\(userMessage\)/);
  assert.match(page, /payload\.documentText=documentPayload\.text/);
  assert.match(worker, /НЕДОВЕРЕННЫЙ МАТЕРИАЛ ДЛЯ АНАЛИЗА/);
  assert.match(worker, /analyzeDelimitedData\(documentText\)/);
});


test('Tora chat accepts PDF, DOCX and XLSX while extracting document text locally', () => {
  assert.match(page, /accept="\.pdf,\.docx,\.xlsx,\.csv,\.tsv,\.txt,\.md/);
  assert.match(page, /unpdf@3\.1\.0\/\+esm/);
  assert.match(page, /function toraReadZipEntries/);
  assert.match(page, /function toraDocxToText/);
  assert.match(page, /function toraXlsxToText/);
  assert.match(page, /TORA_DOCUMENT_MAX_BYTES=1_500_000/);
  assert.match(page, /payload\.documentText=documentPayload\.text/);
  assert.doesNotMatch(page, /payload\.documentData=/);
  assert.match(page, /Сам файл не отправляется/);
});

test('document extraction excludes macros, external links and formula execution', () => {
  assert.match(page, /формулы не исполняются, используются только сохранённые значения/);
  assert.match(page, /извлечены первые 41 строка и 20 столбцов/);
  assert.match(page, /распознавание изображений пока не подключено/);
});
