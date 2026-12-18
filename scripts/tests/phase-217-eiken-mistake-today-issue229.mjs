// Phase 217 regression test for Issue #229:
// - Eiken part practice misses (①〜⑤) must be recorded into ks.mistakeLogs so
//   「🔍 間違いの記録」「🩺 AI弱点カルテ」「🔥 あなた専用・弱点ゼロ復習テスト」all reflect them.
// - Mis-answer feedback must show a 1-line destination notice matching the grade's weak count.
// - Eiken part answers must increment todayCount via recordStudyActivity without double-counting dailyHistory.
// - Growth Hub revenge card iterates newest-first and explains the active Eiken weak count alongside mistakeLogs.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Version parity >= v174 & split JS < 100 KiB guard
const swSrc = read('sw.js');
const appSrc = read('js/app.js');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer && swVer === appVer && swVer >= 174, `sw.js/app.js version parity >= v174 failed (sw=${swVer}, app=${appVer})`);

const jsFiles = fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js'));
for (const f of jsFiles) {
  const bytes = fs.statSync(path.join(root, 'js', f)).size;
  assert.ok(bytes < 100 * 1024, `js/${f} exceeds 100 KiB (${bytes} bytes)`);
}

// 2. Load js/eiken/app-eiken-study.js in VM and verify buildEikenMistakeLogEntry + countGradeEikenWeak + recordEikenAnswerBase
const eikenStudySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(eikenStudySrc, sandbox, { filename: 'js/eiken/app-eiken-study.js' });

const mod = sandbox.EigoFlowEikenStudy;
assert.ok(mod && typeof mod.buildEikenMistakeLogEntry === 'function', 'buildEikenMistakeLogEntry must be exported');
assert.ok(typeof mod.countGradeEikenWeak === 'function', 'countGradeEikenWeak must be exported');

const vocabItem = {
  id: 'ev3_2',
  _part: 'vocab',
  q: 'She ( ) in Tokyo since 2020.',
  opts: ['went', 'has lived', 'lives', 'will live'],
  ans: 1,
  full: 'She has lived in Tokyo since 2020.',
  exp: 'since＋過去の時点→現在完了（継続）has lived'
};
const entry = mod.buildEikenMistakeLogEntry(vocabItem, '3', 'went');
assert.equal(entry.mode, 'eiken_vocab');
assert.equal(entry.unitId, 'ev3_2');
assert.equal(entry.grade, '3');
assert.equal(entry.target, 'She has lived in Tokyo since 2020.');
assert.equal(entry.userAns, 'went');
assert.ok(entry.ja.length > 0, 'ja must be populated so growth hub custom weak test includes it');
assert.equal(entry.analysis.kind, 'major');
assert.equal(entry.analysis.label, '短文・会話4択');

assert.equal(mod.countGradeEikenWeak({ ev3_1: 1, ev3_2: 1, cd3_4: 2, ev5_1: 1, ev3_9: 0 }, '3'), 3);
assert.equal(mod.countGradeEikenWeak({ ev5_1: 1, eo5_2: 1, ev3_1: 1 }, '5'), 2);

// 3. Simulate solving 3 questions in ① 短文・会話4択 (OK -> NG -> OK)
const recordedMistakes = [];
let todayCount = 13;
const wm = { ev3_10: 1, ev3_11: 1, ev3_12: 1 }; // 3 existing weak items
const ks = { targetGrade: '3', eikenSolved: {}, weak: {}, scanned: {}, passed: {}, provisional: {}, slowMasterMap: {} };
const domNodes = {};
const makeEl = (tag, attrs, ...children) => ({
  tag,
  attrs: attrs || {},
  children: children.flat().filter((c) => c != null),
  hidden: false,
  textContent: '',
  replaceChildren(...kids) { this.children = kids.flat().filter((c) => c != null); },
  appendChild(k) { if (k) this.children.push(k); },
  append(...ks2) { this.children.push(...ks2.filter(Boolean)); },
  addEventListener() {},
  classList: { add() {}, remove() {}, toggle() {} }
});
const $ = (id) => {
  if (!domNodes[id]) domNodes[id] = makeEl('div', { id });
  return domNodes[id];
};

const fakeApp = {
  EK: {
    kind: 'part',
    grade: '3',
    partKey: 'vocab',
    queue: [
      { id: 'ev3_1', _part: 'vocab', q: 'This bridge ( ) in 1990.', opts: ['built', 'was built'], ans: 1, full: 'This bridge was built in 1990.', exp: '受動態' },
      vocabItem,
      { id: 'ev3_3', _part: 'vocab', q: "I don't know ( ) to use this machine.", opts: ['how', 'what'], ans: 0, full: "I don't know how to use this machine.", exp: 'how to' }
    ],
    idx: 0,
    ok: 0,
    ng: 0,
    missed: [],
    answered: false,
    reviewMode: false
  },
  getLocalDateStr: () => '2026-12-16',
  KUMON_UNITS: [],
  $,
  el: makeEl,
  saveData: () => {},
  sfx: { ok: () => {}, nudge: () => {} },
  soundAllowed: () => false,
  speakNow: () => {},
  applySettingsUI: () => {},
  renderHome: () => {},
  kmState: () => ks,
  kmRecordMistakeLog: (rec) => { recordedMistakes.push(rec); },
  recordStudyActivity: () => { todayCount++; },
  p104RecordFsrs: () => ({}),
  ekWeakMap: () => wm,
  updateEikenHomeBadge: () => {},
  p90ShuffleChoiceQueue: (arr) => arr,
  p98GetStdTimeMs: () => 15000,
  kmRecordSrs: () => {}
};

const studyApi = mod.create(fakeApp);
studyApi.recordEikenAnswerBase(fakeApp.EK.queue[0], true, '受動態', 'was built');
fakeApp.EK.idx = 1;
studyApi.recordEikenAnswerBase(fakeApp.EK.queue[1], false, '現在完了', 'went');
const explainAfterMiss = JSON.stringify(domNodes.ekExplainBox.children);
fakeApp.EK.idx = 2;
studyApi.recordEikenAnswerBase(fakeApp.EK.queue[2], true, 'how to', 'how');

assert.equal(todayCount, 16, 'Solving 3 Eiken part questions must increase todayCount from 13 to 16');
assert.equal(recordedMistakes.length, 1, 'Missed Eiken part question must be logged to mistakeLogs');
assert.equal(recordedMistakes[0].target, 'She has lived in Tokyo since 2020.');
assert.equal(wm.ev3_2, 1, 'Missed item must be added to ekWeakMap');
assert.ok(explainAfterMiss.includes('p217-saved-notice'), 'Explain box must include 1-line saved notice');
assert.ok(explainAfterMiss.includes('あと4問') && explainAfterMiss.includes('間違いの記録'), 'Saved notice must show updated grade weak count (あと4問) and 間違いの記録');

// 4. Verify app-diag-clinic.js avoids double-counting dailyHistory, app-fluency-growth.js reads newest-first + shows ekWeakCnt, app-dialogs.js maps mode labels, index.html adds unit
const diagSrc = read('js/kumon/app-diag-clinic.js');
assert.ok(diagSrc.includes('const skippedActivity = !!(app.EK && (app.EK.reviewMode || app.EK._p97InRevenge))'), 'app-diag-clinic.js must skip duplicate dailyHistory bump when recordStudyActivity ran');

const growthSrc = (read('js/fluency/app-fluency-growth.js') + '\n' + read('js/fluency/fluency-weak-box.js'));
assert.ok(growthSrc.includes('for (let i = 0; i < logs.length; i++)'), 'p6RenderCustomWeakBox must iterate newest-first');
assert.ok(growthSrc.includes('苦手の残り全体は${ekWeakCnt}問') || growthSrc.includes('いま残る本番苦手 ${ekWeakCnt}問'), 'Growth Hub must explain active Eiken weak count alongside mistakeLogs count');

const dialogsSrc = read('js/home/app-dialogs.js');
assert.ok(dialogsSrc.includes("eiken_vocab: '短文・会話4択'"), 'app-dialogs.js must format eiken_vocab to learner-friendly Japanese');

const htmlSrc = read('index.html');
assert.ok(htmlSrc.includes('直近7日間の学習ペース（単位：問）'), 'index.html must clarify unit (問) on 7-day pace chart');

console.log('PASS: Phase 217 Eiken mistake log, saved notice, Growth Hub parity & todayCount sync (Issue #229, v174) verified');
