import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. #564: Weak revenge count unified onto canonical p308BuildWeakRevengeQueue across Eiken menu, home badge, post-answer notice & Growth Hub
const coreSrc = (loadSrc('js/eiken/app-eiken-core.js') + '\n' + loadSrc('js/eiken/eiken-svg-scenes.js'));
assert.ok(coreSrc.includes('function p564CountActiveWeak(grade)'), '#564: app-eiken-core.js must define p564CountActiveWeak using p308BuildWeakRevengeQueue');
assert.ok(coreSrc.includes('function p564CountAllGradesActiveWeak()'), '#564: app-eiken-core.js must define p564CountAllGradesActiveWeak');
assert.ok(
  coreSrc.includes('function p641BuildGlobalWeakQueue(preferGrade)') &&
  coreSrc.includes('p641FormatWeakBtnLabel(gLbl, gInfoMenu)'),
  '#564/#641: Eiken menu weak button must show canonical launch count and grade breakdown'
);

const studySrc = (loadSrc('js/eiken/app-eiken-study.js') + '\n' + loadSrc('js/eiken/eiken-answer-recorder.js'));
assert.ok(
  studySrc.includes('window._p259.buildWeakRevengeQueue(g217)') &&
  studySrc.includes('pv217.totalWeak'),
  '#564: post-answer saved notice must query canonical buildWeakRevengeQueue(g217).totalWeak'
);

const growthSrc = (loadSrc('js/fluency/app-fluency-growth.js') + '\n' + loadSrc('js/fluency/fluency-weak-box.js'));
assert.ok(
  (growthSrc.includes('別集計・内訳：間違いノート履歴') || growthSrc.includes('内訳：いま残る本番苦手')),
  '#564: Growth Hub must clearly label 間違いノート履歴 as a separate metric from active weak revenge count'
);

// 2. #565: Completed 3-sec 4-choice session ALWAYS clears resume snapshot + toast clears on showView
const suiteSrc = loadSrc('js/fluency/study-suite.js');
const doneIdx = suiteSrc.indexOf('session.done = true;');
assert.ok(doneIdx > 0, '#565: study-suite.js must set session.done = true');
const doneBlock = suiteSrc.slice(doneIdx, doneIdx + 320);
assert.ok(doneBlock.includes('clearMikanResume();'), '#565: study-suite.js must call clearMikanResume() on completion');
assert.ok(!doneBlock.includes('if (session.missed.length === 0)'), '#565: clearMikanResume() must NOT be gated on missed.length === 0');
assert.ok(!suiteSrc.includes('if (zeroMiss) clearMikanResume()'), '#565: home-back button must unconditionally clear resume on completed session');

const typingSrc = loadSrc('js/core/app-typing-ui.js');
assert.ok(typingSrc.includes('function hideToast()'), '#565: app-typing-ui.js must define hideToast()');
const showViewIdx = typingSrc.indexOf('function showView(id)');
assert.ok(showViewIdx > 0 && typingSrc.slice(showViewIdx, showViewIdx + 80).includes('hideToast();'), '#565: showView() must immediately hide active toast');

// 3. #567: Spell dojo shows complete Japanese translation (no （　）) and does NOT spoil cur.ja as title above example
const writingSrc = loadSrc('js/eiken/writing-spell-dojo.js') + '\n' + loadSrc('js/eiken/app-writing-accent.js');
const arrMatch = writingSrc.match(/const P66_WRITING_SPELLING_50 = (\[[\s\S]*?\]);/);
assert.ok(arrMatch, '#567: P66_WRITING_SPELLING_50 must exist');
const spellList = vm.runInNewContext(arrMatch[1]);
assert.equal(spellList.length, 50, '#567: 50 spell items');
for (const item of spellList) {
  assert.ok(!item.hintJa.includes('（　）'), `#567: ${item.w} hintJa must not contain （　） blank`);
}
const boxIdx = writingSrc.indexOf("class: 'p66-spell-box'");
assert.ok(boxIdx > 0, '#567: .p66-spell-box must exist');
const boxSlice = writingSrc.slice(boxIdx, boxIdx + 420);
assert.ok(!boxSlice.includes(', cur.ja)'), '#567: .p66-spell-box must not display cur.ja as a spoiler title before answering');
assert.ok(boxSlice.includes('例文：${cur.hint}') && boxSlice.includes('和訳：${cur.hintJa}'), '#567: .p66-spell-box must show example + full Japanese translation');

console.log('phase-363-weak-parity-resume-toast-spell-issue564-565-567: OK');
