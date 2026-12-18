// Phase 265 (v212) regression guard (#274): Kotoba Flow Lv.1 distractor exclusion (recent 2 + max 1 reuse) & "分からない" button
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const kfJs = fs.readFileSync('js/vocab/app-kotoba-flow.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// 1. Static checks
assert.ok(html.includes('id="btnKfIdk"') && html.includes('分からない'), 'btnKfIdk must exist in index.html');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 212, `Version mismatch or < v212: sw=${swVer} app=${appVer}`);

// 2. Runtime VM test for p265PickKfDistractors + btnKfIdk requeue
function makeMockEl(tag, attrs = {}, text = '') {
  return {
    tagName: String(tag).toUpperCase(),
    className: attrs.class || '',
    type: attrs.type || '',
    hidden: false,
    disabled: false,
    style: {},
    children: [],
    listeners: {},
    classList: {
      set: new Set(),
      add(c) { this.set.add(c); },
      contains(c) { return this.set.has(c); }
    },
    textContent: text,
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    appendChild(c) { this.children.push(c); return c; },
    replaceChildren(...items) { this.children = [...items]; },
    focus() {}
  };
}

const dom = {};
const ids = [
  'kfLobby', 'kfClear', 'kfPlay', 'kfPlayLevelBadge', 'kfArtCanvas', 'kfArtTitle',
  'kfProgText', 'kfComboBadge', 'kfLiveCombo', 'kfFeedback', 'btnKfNext',
  'kfChoiceGrid', 'btnKfIdk', 'kfTileWrap', 'kfTypeWrap', 'kfPromptLabel',
  'kfPromptMain', 'kfSyllableHint', 'kfMiniKb', 'kfTypeInput', 'btnKfTypeSubmit'
];
for (const id of ids) dom[id] = makeMockEl('div', {});
dom.kfArtCanvas.getContext = () => ({ clearRect() {}, fillRect() {} });

const sandbox = {
  KF_RASTER: { total: 1, list: [{ id: 'duck', name: 'あひる', artId: 'duck' }], getArt: () => null },
  window: { EIGO_FLOW_PIXEL_ART: { total: 1, list: [{ id: 'duck', name: 'あひる', artId: 'duck' }], getArt: () => null } },
  document: {},
  setTimeout: (fn) => 0,
  clearTimeout: () => {},
  Date,
  Math,
  Set,
  Object,
  Array
};
vm.createContext(sandbox);
vm.runInContext(kfJs, sandbox);

const pool34 = Array.from({ length: 34 }, (_, i) => ({
  en: `word${i + 1}`,
  ja: `意味${i + 1}`,
  grade: '5',
  ex: `This is word${i + 1}.`
}));

const appMock = {
  $: id => dom[id] || null,
  el: (tag, attrs, text) => makeMockEl(tag, attrs, text),
  saveData: () => {},
  sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
  requestSpeak: () => {},
  kmState: () => ({ g5VocabDone: {}, kfCleared: {}, kfArts: {} }),
  p104RecordFsrs: () => {},
  recordStudyActivity: () => {},
  kmRecordMistakeLog: () => {},
  kmAnalyzeAnswerDiff: () => '',
  kmNormalizeForEval: s => s.toLowerCase(),
  kmSyllabifyWord: w => w,
  p109RenderKfStockTip: () => {},
  kfGetCategories: () => [{ id: 'g5_cat1', grade: '5', title: '5級①', items: pool34 }],
  KF_RASTER: { total: 1, list: [{ id: 'duck', name: 'あひる', artId: 'duck' }], getArt: () => null },
  KF_LEVELS: [
    { lv: 1, name: 'Lv.1 英→日 4択' },
    { lv: 2, name: 'Lv.2 日→英 4択' },
    { lv: 3, name: 'Lv.3 タイル' },
    { lv: 4, name: 'Lv.4 ヒント' },
    { lv: 5, name: 'Lv.5 ノーヒント' }
  ]
};

const mod = sandbox.window.EigoFlowKotobaFlow.create(appMock);

// Test A: Over 10 consecutive questions, never include any of the previous 2 correct answers in distractors, and cap reuse <= 1
const kfState = {
  recentCorrectValues: [],
  seenCorrectSet: new Set(),
  distractorUseCount: Object.create(null),
  sessionTargetSet: new Set(pool34.slice(0, 10).map(w => w.ja))
};
for (let i = 0; i < 10; i++) {
  const q = pool34[i];
  const dist = mod.p265PickKfDistractors(pool34, q, 'ja', kfState);
  assert.equal(dist.length, 3, `Expected 3 distractors at step ${i}`);
  const recent2 = kfState.recentCorrectValues.slice(-2);
  for (const d of dist) {
    assert.ok(!recent2.includes(d.ja), `Distractor "${d.ja}" must not repeat recent 2 answers (${recent2.join(', ')})`);
    assert.ok((kfState.distractorUseCount[d.ja] || 0) <= 1, `Distractor "${d.ja}" exceeded max 1 reuse in set`);
  }
  kfState.recentCorrectValues.push(q.ja);
  kfState.seenCorrectSet.add(q.ja);
}

// Test B: Start Lv.1 stage and click "分からない" -> shows meaning+example+requeue message, reveals next button, marks retry
mod.startKotobaFlowStage({ id: 'g5_cat1', grade: '5', title: '5級①', items: pool34 }, 1);
assert.equal(dom.btnKfIdk.hidden, false, 'btnKfIdk must be visible on Lv.1');
assert.equal(dom.kfChoiceGrid.children.length, 4, 'Lv.1 must render 4 choices');
dom.btnKfIdk.onclick();
assert.ok(dom.kfFeedback.textContent.includes('＝') && dom.kfFeedback.textContent.includes('例:') && dom.kfFeedback.textContent.includes('もう一度出るよ'), `Unexpected idk feedback: ${dom.kfFeedback.textContent}`);
assert.equal(dom.btnKfNext.hidden, false, 'btnKfNext must be visible after clicking 分からない');

console.log('PASS: phase-265-kotoba-lv1-distractors (#274, v' + swVer + ', 10-step recent-2 exclusion, max-1 reuse, btnKfIdk OK)');
