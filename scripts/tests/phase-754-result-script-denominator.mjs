// Phase 754 behavior regression test:
// When a session mixes wrong answers and script-assisted listening answers,
// the result screen must show the total question count with separated labels
// (regular correct / script-assisted correct / wrong) and never display
// contradictory "正解 0" and "正解 1" labels on the same screen.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const finSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const studySrc = fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 681, 'expected version >= 681, got v' + swVer);

function makeNode(tag, attrs, ...children) {
  const classes = new Set();
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: (attrs && attrs.id) || '',
    className: (attrs && attrs.class) || '',
    textContent: '',
    hidden: false,
    attrs: {},
    children: [],
    classList: {
      toggle(c, f) { if (f) classes.add(c); else classes.delete(c); },
      contains(c) { return classes.has(c); }
    },
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) { if (c) this.children.push(c); return c; },
    prepend(c) { if (c) this.children.unshift(c); return c; },
    replaceChildren(...cs) { this.children = cs.flat().filter(Boolean); },
    querySelector() { return null; }
  };
  const flat = children.flat().filter((c) => c != null);
  if (flat.length === 1 && typeof flat[0] === 'string') node.textContent = flat[0];
  else {
    for (const c of flat) {
      if (typeof c === 'string') node.children.push({ textContent: c, children: [] });
      else node.children.push(c);
    }
  }
  return node;
}

function collectText(node) {
  if (!node) return '';
  return [node.textContent || '', ...(node.children || []).map(collectText)].join('\n');
}

const dom = {};
for (const id of ['ekStageWrap', 'ekNextStickyBar', 'ekResultWrap', 'ekResHero', 'ekResScore', 'ekResBadge', 'ekResMsg', 'ekResBreakdown', 'ekResActions', 'ekResMissed']) {
  dom[id] = makeNode('div', { id });
}
const sb = {
  window: {},
  document: { getElementById: (id) => dom[id] || null },
  setTimeout: () => {},
  console
};
sb.window = sb;
sb.globalThis = sb;
sb.window.__EIGO_FLOW_READONLY__ = true;
vm.runInNewContext(finSrc, sb);
vm.runInNewContext(studySrc, sb);

const ekState = {
  kind: 'part',
  partKey: 'order',
  grade: '5',
  title: 'おすすめ2問',
  queue: [
    { id: 'o1', _part: 'order', q: 'order q', ans: 'A B' },
    { id: 'l1', _part: 'listening', q: 'listen q', script: 'Hi!' }
  ],
  ok: 1,
  missed: [{ id: 'o1', _part: 'order', q: 'order q', ans: 'A B' }],
  _p107MissLog: [{ id: 'o1', qNum: 1, part: 'order', prompt: 'order q', chosen: 'B A', correct: 'A B', exp: 'exp' }],
  _p617ScriptAssistedOk: 1
};

const app = {
  EK: ekState,
  DATA: { settings: { sound: true, silentMode: false } },
  getLocalDateStr: () => '2026-12-23',
  $: (id) => dom[id] || null,
  el: makeNode,
  saveData: () => {},
  sfx: { ok: () => {}, fanfare: () => {}, nudge: () => {} },
  soundAllowed: () => false,
  speakNow: () => {},
  speakDialogue: () => {},
  toast: () => {},
  showView: () => {},
  renderHome: () => {},
  kmState: () => ({ eikenSolved: {}, eikenWeak: {} }),
  kmGetCurrentGrade: () => '5',
  p116GetDailyPrintStats: () => ({ todayDone: 0, goal: 3 }),
  p116RecordDailyPrintDone: () => {},
  p116BuildPrintStackBar: () => makeNode('div'),
  p116EvaluateKumonGrade: () => ({ bg: '#fff', border: '#ccc', color: '#111', badge: 'OK', desc: '' }),
  p116QueueRepeatSet: () => {},
  stopEikenTimer: () => {},
  ekPassedMap: () => ({}),
  startEikenGlobalWeakDrill: () => {},
  p68StartMasteryGapScan: () => {},
  p90ShuffleChoiceQueue: () => {},
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  k13RecordReadingAction: () => {},
  k13EvaluateReadingClear: () => ({ masterStamped: true, canClear: true }),
  k13BuildStepBadgeRow: () => makeNode('div'),
  p99BuildEPencilPanel: () => makeNode('div'),
  openEikenStage: () => {},
  p67LaunchConfetti: () => {},
  p67ComputeGrowthStats: () => ({}),
  p65IsDraftAnswered: () => false,
  p65OpenMockReviewModal: () => {},
  p92BuildReadingBridgePanel: () => makeNode('div'),
  nsSpeakSlow: () => {},
  p20BuildWrongExplain: () => '',
  p41ScoreOfficial16: () => ({ total: 0 })
};

const fin = sb.EigoFlowEikenFinish.create(app);
fin.finishEikenSessionBase();
const bdText = collectText(dom.ekResBreakdown);

// Hero & breakdown must show total 2 questions and separate regular vs script-assisted
assert.ok(dom.ekResScore.textContent.includes('全2問中'), `Hero score must mention total count: ${dom.ekResScore.textContent}`);
assert.ok(bdText.includes('全2問：通常正解 0・誤答 1・スクリプト参考 1'), `Breakdown must show total=2 with clear parts: ${bdText}`);
assert.ok(!bdText.includes('今回クリア：1問'), `Highlights must not use ambiguous 今回クリア：1問: ${bdText}`);
assert.ok(bdText.includes('スクリプトを見て正解：1問'), `Highlights must separate script-assisted correct: ${bdText}`);

// Study miss-review summary must NOT say "正解 1" alongside "通常正解 0"
const missReviewFnMatch = studySrc.match(/function buildP310MissReviewBox\b/);
assert.ok(missReviewFnMatch || studySrc.includes('スクリプト確認で正解 ${scriptAssistedOk754}'), 'app-eiken-study.js must separate スクリプト確認で正解 in miss review summary');
assert.ok(studySrc.includes('通常正解 ${regOkCnt754}・スクリプト確認で正解 ${scriptAssistedOk754}'), 'app-eiken-study.js must label 通常正解 separately');

console.log('PASS: phase-754-result-script-denominator verified');
