// Phase 748 behavior regression test:
// Listening questions answered via audio-failure / script fallback must be excluded from
// regular listening accuracy denominator/numerator and must NOT trigger 100% perfect praise.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const finSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 674, 'expected version >= 674, got v' + swVer);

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

function runFinishScenario(ekState) {
  const dom = {};
  for (const id of ['ekStageWrap', 'ekNextStickyBar', 'ekResultWrap', 'ekResHero', 'ekResScore', 'ekResBadge', 'ekResMsg', 'ekResBreakdown', 'ekResActions', 'ekResMissed']) {
    dom[id] = makeNode('div', { id });
  }
  const passed = {};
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
    ekPassedMap: () => passed,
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

  const mod = sb.EigoFlowEikenFinish.create(app);
  mod.finishEikenSessionBase();
  return { dom, passed, bdText: collectText(dom.ekResBreakdown) };
}

// Scenario 1: 2-question set (1 vocab correct + 1 listening answered via script fallback)
const s1 = runFinishScenario({
  kind: 'part',
  partKey: 'listening',
  grade: '5',
  title: '5級の基本を固める',
  queue: [{ id: 'v1', _part: 'vocab' }, { id: 'l1', _part: 'listening' }],
  ok: 2,
  missed: [],
  _p617ScriptAssistedOk: 1
});
assert.ok(!s1.dom.ekResScore.textContent.includes('100点'), `Score must NOT claim 100点 when script fallback used: ${s1.dom.ekResScore.textContent}`);
assert.ok(s1.dom.ekResScore.textContent.includes('1 / 1') && s1.dom.ekResScore.textContent.includes('スクリプト参考 1問'), `Score must separate regular vs script-assisted: ${s1.dom.ekResScore.textContent}`);
assert.ok(s1.dom.ekResBadge.textContent.includes('集計対象外'), `Badge must state excluded from listening score: ${s1.dom.ekResBadge.textContent}`);
assert.ok(!s1.bdText.includes('100点満点'), `Highlights must NOT claim 100点満点: ${s1.bdText}`);
assert.ok(s1.bdText.includes('スクリプト参考 1問は集計対象外'), `Breakdown must state script-assisted excluded: ${s1.bdText}`);

// Scenario 2: All 2 listening questions answered via script fallback
const s2 = runFinishScenario({
  kind: 'part',
  partKey: 'listening',
  grade: '5',
  title: '5級リスニング',
  queue: [{ id: 'l1', _part: 'listening' }, { id: 'l2', _part: 'listening' }],
  ok: 2,
  missed: [],
  _p617ScriptAssistedOk: 2
});
assert.ok(s2.dom.ekResScore.textContent.includes('聞き取り集計対象外'), `All-script score must state 聞き取り集計対象外: ${s2.dom.ekResScore.textContent}`);
assert.ok(!s2.bdText.includes('100%'), `All-script breakdown must NOT show 100%: ${s2.bdText}`);

// Scenario 3: Normal audio-only 2/2 listening -> still awards 100点!
const s3 = runFinishScenario({
  kind: 'part',
  partKey: 'listening',
  grade: '5',
  title: '5級リスニング',
  queue: [{ id: 'l1', _part: 'listening' }, { id: 'l2', _part: 'listening' }],
  ok: 2,
  missed: [],
  _p617ScriptAssistedOk: 0
});
assert.equal(s3.dom.ekResScore.textContent, '100点！', 'Audio-only 2/2 listening must still award 100点！');

console.log('PASS: phase-748-listening-script-exclude-score verified');
