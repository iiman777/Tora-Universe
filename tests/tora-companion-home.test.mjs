import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const worker = await readFile(new URL('../worker/src/index.js', import.meta.url), 'utf8');

test('home screen presents Tora and her chat as the only visible experience', () => {
  assert.match(page, /<section class="section" id="tora">/);
  assert.match(page, /id="toraChat"/);
  assert.match(page, /header\.top,\.profile-panel,\.hero,#planets,#first-meeting,#quiz,main>footer/);
  assert.match(page, /#tora\{width:100%;min-height:calc\(100dvh/);
  assert.match(page, /Тора скучает по тебе, Влада/);
  assert.match(page, /#tora \.speech\{padding:0!important/);
  assert.match(page, /#tora h2,#tora>\.sub,#tora \.speech strong,#tora #pet\{display:none!important\}/);
  assert.match(page, /#tora \.cat-wrap\{display:flex!important/);
  assert.match(page, /#tora \.cat\{display:block!important/);
  assert.match(page, /#tora #talk\{display:inline-flex!important/);
  assert.match(page, /body>:not\(main\)\{display:none!important\}/);
  assert.match(page, /main>:not\(#tora\)\{display:none!important\}/);
  assert.match(page, /id="toraChat" hidden/);
  assert.match(page, /document\.body\.classList\.toggle/);
  assert.match(page, /toggleToraChat\(true\)/);
  assert.match(page, /toraText.*role="button" tabindex="0"/);
});

test('Tora can be candid about Instagram boundaries without shaming or coercion', () => {
  assert.match(worker, /общения с другими мужчинами в Instagram/);
  assert.match(worker, /прямо, но бережно упрекнуть/);
  assert.match(worker, /не унижай и не стыди Владу/);
  assert.match(worker, /Не начинай эту тему сама без повода/);
  assert.match(worker, /не используй сведения из личных разговоров Димы/);
});

test('Tora always ends ordinary replies with her playful sign-off', () => {
  assert.match(worker, /ФИРМЕННАЯ КОНЦОВКА — ОБЯЗАТЕЛЬНОЕ ПРАВИЛО/);
  assert.match(worker, /Да-да, понятно\. Гуляй уже\. Мур\./);
  assert.match(worker, /const hasSignOff = \/да\[-— \]да/);
  assert.match(worker, /const finalReply = hasSignOff \? reply : reply \+/);
});


test('Tora is the only visible direct section on startup', () => {
  assert.match(page, /main>:not\(#tora\)\{display:none!important\}/);
  assert.match(page, /\.overlay,\.game-overlay\{display:none!important\}/);
});

test('Tora can occasionally miss Dima after the breakup without guilt-tripping Vlada', () => {
  assert.match(worker, /СЕЙЧАС ДИМА НЕ РЯДОМ/);
  assert.match(worker, /Сейчас Дима и Влада расстались/);
  assert.match(worker, /Упоминай Диму редко и естественно/);
  assert.match(worker, /не дави на жалость/);
  assert.match(worker, /не перекладывай на Владу ответственность/);
});
