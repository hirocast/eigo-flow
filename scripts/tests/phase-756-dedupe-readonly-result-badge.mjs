// Phase 756 behavior regression test:
// In readonly mode, the session result screen must hide #ekPrintNumBadge
// ("🔒 確認モード（枚数は増えません）") so the global readonly banner
// ("🔒 確認モード（記録は保存されません）。通常モードへ") is shown only once.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const finSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 683, 'expected version >= 683, got v' + swVer);

function makeNode(tag, attrs, ...children) {
  const classes = new Set();
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: (attrs && attrs.id) || '',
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
  return node;
}

const dom = {};
for (const id of ['ekStageWrap', 'ekNextStickyBar', 'ekResultWrap', 'ekResHero', 'ekResScore', 'ekResBadge', 'ekResMsg', 'ekResBreakdown', 'ekResActions', 'ekResMissed', 'ekPrintNumBadge']) {
  dom[id] = makeNode('div', { id });
}
dom.ekPrintNumBadge.textContent = '🔒 確認モード（枚数は増えません）';
dom.ekPrintNumBadge.hidden = false;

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

const app = {
  EK: { kind: 'part', partKey: 'reading', grade: '3', title: 'How Music Helps Our Brains Learn', queue: [{ id: 'er3_11a', _part: 'reading' }], ok: 1, missed: [] },
  DATA: { settings: { sound: false, silentMode: true } },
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
  kmGetCurrentGrade: () => '3',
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

assert.equal(dom.ekPrintNumBadge.hidden, true, '#ekPrintNumBadge must be hidden on result screen in readonly mode to prevent duplicate notices');

console.log('PASS: phase-756-dedupe-readonly-result-badge verified');
