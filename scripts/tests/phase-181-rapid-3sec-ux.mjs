// Phase 181 regression test: 3-second 4-choice UX.
// Before this phase the quiz started with no explanation, wrong-answer
// feedback flashed for 950ms, the result never listed the missed words,
// learner wording said FSRS, and closing the result left the home print
// count stale (the "close returns to 0/5" report). Phase 181 adds an
// intro line, readable feedback timing, a missed-word list, learner
// wording and a home refresh on result close.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');
const suiteSrc = read('js/data/core-ui-data.js') + '\n' + read('js/fluency/study-suite.js');
const autoNavSrc = read('js/home/auto-nav-plugins.js');
const studyOrderSrc = read('js/vocab/study-order.js');
const swJs = read('sw.js');

// --- wiring + safety invariants ---
for (const sym of ['MIKAN_INTRO_TEXT', 'p181-mikan-intro', 'mikanFeedbackDelayMs',
  'summarizeMikanMissed', 'p181-mikan-missed', 'mikanPickPillText',
  'refreshHomeAfterMikan', 'btnBrandHome', '間違えた単語',
  '★ おすすめ本線 ▶ スタート（全10語）']) {
  assert.ok(suiteSrc.includes(sym), `study-suite contains ${sym}`);
}
assert.ok(!/ev\.passed \? 420 : 950/.test(suiteSrc), 'old 420/950ms feedback flash is gone');
assert.ok(!suiteSrc.includes('FSRS最適化'), 'no FSRS jargon in the pick pill');
assert.ok(!suiteSrc.includes('FSRS忘却曲線'), 'no FSRS jargon in the result');
assert.ok(!autoNavSrc.includes('FSRSへ自動記録'), 'no FSRS jargon on auto-nav cards');
assert.ok(!autoNavSrc.includes('FSRS連動'), 'no FSRS jargon in card titles');
assert.ok(studyOrderSrc.includes('英単語を見て3秒以内に正しい意味を4択で即答（全10語・声なしOK）'),
  'warmup card explains the quiz before it starts');
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(suiteSrc), 'no confirm()/alert()');
assert.ok(!/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(suiteSrc), 'no UTC date slice');
assert.ok(Buffer.byteLength(suiteSrc, 'utf8') < 100 * 1024, 'split JS under 100KB');

// --- version sync (sw.js <-> app.js), version-agnostic ---
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
assert.ok(swVer, 'sw.js cache version present');
assert.ok(read('js/app.js').includes(`EIGO_FLOW_VERSION = '${swVer}'`), 'app.js version matches sw.js');

// --- pure helpers ---
const sandbox = { console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(suiteSrc, sandbox);
const suite = sandbox.EigoFlowStudySuite;
assert.ok(suite, 'exports EigoFlowStudySuite');
assert.ok(suite.MIKAN_INTRO_TEXT.includes('3秒以内'), 'intro states the time limit');
assert.ok(suite.MIKAN_INTRO_TEXT.includes('声なしでもOK'), 'intro covers silent mode');
assert.ok(suite.MIKAN_INTRO_TEXT.includes('間違えた語だけ'), 'intro explains the retry loop');
assert.equal(suite.mikanFeedbackDelayMs(true), 900, 'correct feedback is readable');
assert.equal(suite.mikanFeedbackDelayMs(false), 2400, 'wrong feedback stays long enough to read en = ja');
assert.ok(suite.mikanFeedbackDelayMs(false) > suite.mikanFeedbackDelayMs(true),
  'wrong answers get more reading time than correct ones');

const missed = suite.summarizeMikanMissed([
  { en: 'apple', ja: 'りんご' },
  { en: 'Apple', ja: 'りんご' },
  { en: 'run', ja: '走る' },
  { en: '', ja: 'x' },
  null,
]);
// vm-realm objects fail deepStrictEqual prototype checks; compare as JSON.
assert.equal(JSON.stringify(missed), JSON.stringify([
  { en: 'apple', ja: 'りんご' },
  { en: 'run', ja: '走る' },
]), 'missed list dedupes by word and drops blanks');
assert.equal(JSON.stringify(suite.summarizeMikanMissed([])), '[]', 'zero-miss has an empty list');
assert.equal(JSON.stringify(suite.summarizeMikanMissed(null)), '[]', 'null-safe');

assert.equal(
  suite.mikanPickPillText({ weakCount: 3, unseenCount: 4, reviewCount: 3 }),
  '今日の10語：🔥 苦手・復習 3語 ／ 🆕 初めて 4語 ／ 🔄 定着確認 3語',
  'pick pill uses learner wording, no FSRS'
);
assert.equal(suite.mikanPickPillText(null), '', 'no stats, no pill');
assert.equal(suite.mikanPickPillText({}), '', 'empty stats, no pill');

// --- [MIKAN-3SEC-UX] guard fires on regressions ---
const guard = await import(path.join(repoRoot, 'scripts/audit-guard.mjs'));
const current = guard.checkMikan3SecUxWiring([
  { name: 'study-suite.js', content: suiteSrc },
  { name: 'auto-nav-plugins.js', content: autoNavSrc },
]);
assert.equal(current.errors.length, 0, 'current UX passes: ' + current.errors.join(' | '));
assert.equal(current.jargonCount, 0, 'no learner FSRS jargon');
const regressed = guard.checkMikan3SecUxWiring([
  { name: 'study-suite.js', content: "setTimeout(next, ev.passed ? 420 : 950); pill = 'FSRS最適化：弱点';" },
  { name: 'auto-nav-plugins.js', content: "desc: 'FSRSへ自動記録します';" },
]);
assert.equal(regressed.wired, false, 'pre-181 UX is rejected');
assert.ok(regressed.errors.some((e) => e.includes('[MIKAN-3SEC-UX]')), 'tagged [MIKAN-3SEC-UX]');
assert.ok(regressed.jargonCount >= 2, 'jargon counted across both files');

console.log('PASS: Phase 181 mikan 3-second 4-choice UX (intro, readable feedback, missed list, learner wording, home refresh)');
