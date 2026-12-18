// Phase 398 (#699, #700, #701) behavior regression test:
// - #699: Spell Dojo result list never repeats bare word as "例: word", retry button matches queue.length, Lv.4 shows context example when available
// - #700: Home initial display & Settings show 1-line study priority policy, Spell Dojo question screen shows Lv.5 label
// - #701: Listening「分からない」keeps primary next button enabled (no locked big button / no skip button) and scrolls explanation into view

import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');

// 1. #699: Spell Dojo result list + retry button count + Lv.4 context example
{
  const wa = read('js/eiken/writing-spell-dojo.js') + '\n' + read('js/eiken/app-writing-accent.js');
  assert.ok(!wa.includes("'🔁 もう10語チャレンジ'"), 'hardcoded 10-word retry label must be removed');
  assert.ok(wa.includes('`🔁 もう${queue.length}語チャレンジ`'), 'retry button must match executed queue.length');
  assert.ok(
    wa.includes('const isValidEx = Boolean(sent && sent.toLowerCase() !== String(item.w || \'\').toLowerCase())'),
    'spell review list must never emit bare word as example'
  );
  assert.ok(wa.includes('p700-spell-lv-label') && wa.includes('Lv.5：聞いてスペルを打とう！'), 'Spell Dojo must show Lv.5 label on question screen');

  const kf = read('js/vocab/app-kotoba-flow.js');
  assert.ok(kf.includes('let lv4CtxLine = ctxPrompt470'), 'Lv.4 must render context blank example when available');
  assert.ok(kf.includes('例文（対応語）と頭文字ヒントで入力'), 'Lv.4 level description must match actual behavior');
  console.log('PASS #699: Spell Dojo examples/retry count & Lv.4 context example verified');
}

// 2. #700: Home initial display & Settings study priority policy
{
  const cards = read('js/home/app-focus-home-cards.js');
  assert.ok(cards.includes('p700HomeStudyPolicy'), 'Home initial display must mount #p700HomeStudyPolicy');
  assert.ok(cards.includes('まず合格点を最速で→届いたら満点仕上げ'), 'Home policy must explain pass-fast then full-score order');

  const html = read('index.html');
  assert.ok(html.includes('id="p700SettingsStudyPolicy"'), 'Settings dialog must show #p700SettingsStudyPolicy');
  assert.ok(html.includes('まず合格点を最速で'), 'Settings policy must explain pass-fast then full-score order');
  console.log('PASS #700: Home & Settings study policy + Spell Dojo Lv.5 label verified');
}

// 3. #701: Listening「分からない」keeps primary next button enabled & scrolls explanation into view
{
  const runJs = read('js/eiken/app-eiken-run.js');
  const idkBlockIdx = runJs.indexOf('btnLisIdk = el(');
  assert.ok(idkBlockIdx > 0, 'btnLisIdk must exist in app-eiken-run.js');
  const idkSlice = runJs.slice(idkBlockIdx, idkBlockIdx + 650);
  assert.ok(idkSlice.includes('app.EK._p654NeedFix = false;'), 'listening idk must not lock next button');
  assert.ok(!idkSlice.includes('app.EK._p654NeedFix = true;'), 'listening idk must clear _p654NeedFix');

  const studyJs = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
  assert.ok(studyJs.includes('const isIdk701 ='), 'finishEikenQ must detect idk answers');
  assert.ok(studyJs.includes('if (app.EK) app.EK._p654NeedFix = false;') && !studyJs.includes('スキップして次へ'), '#129: btnEkNext is never locked behind needFix654 (including idk answers)');
  assert.ok(studyJs.includes('if (isIdk701 && ex && !ex.hidden && typeof ex.scrollIntoView === \'function\')'), 'idk must scroll explanation into view');
  console.log('PASS #701: Listening idk immediate next button & explanation scroll verified');
}
