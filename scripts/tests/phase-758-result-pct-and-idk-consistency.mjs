import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..', '..');
const finishCode = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');

function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    className: attrs.class || attrs.className || '',
    id: attrs.id || '',
    hidden: false,
    style: {},
    dataset: {},
    attributes: {},
    children: [],
    _text: '',
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) {
      this._text = String(v == null ? '' : v);
      this.children = [];
    },
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    replaceChildren(...cs) { this.children = cs.filter(c => c != null); },
    setAttribute(k, v) { this.attributes[k] = String(v); },
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => []
  };
  for (const c of children) {
    if (c == null || c === false) continue;
    node.children.push(typeof c === 'object' ? c : String(c));
  }
  return node;
}

function runScenario({ total, ok, scriptAssisted, idkCount }) {
  const dom = {
    ekStageWrap: makeEl('div'),
    ekNextStickyBar: makeEl('div'),
    ekResultWrap: makeEl('div'),
    ekResHero: makeEl('div'),
    ekResScore: makeEl('div'),
    ekResBadge: makeEl('div'),
    ekResMsg: makeEl('div'),
    ekResBreakdown: makeEl('div'),
    ekResActions: makeEl('div'),
    ekPrintNumBadge: makeEl('div')
  };
  const missed = [];
  for (let i = 0; i < Math.max(0, total - ok); i++) missed.push({ id: `m${i}` });
  const app = {
    getLocalDateStr: () => '2026-12-23',
    $: (id) => dom[id] || null,
    el: makeEl,
    saveData: () => {},
    sfx: { ok: () => {}, nudge: () => {}, fanfare: () => {} },
    soundAllowed: () => true,
    speakNow: () => {},
    speakDialogue: () => {},
    toast: () => {},
    showView: () => {},
    renderHome: () => {},
    kmState: () => ({ audioModeSessions: [], dailySilentHistory: {}, readingReadAloudDone: {} }),
    kmGetCurrentGrade: () => '5',
    p116GetDailyPrintStats: () => ({ done: 1, target: 5 }),
    p116RecordDailyPrintDone: () => {},
    p116BuildPrintStackBar: () => makeEl('div'),
    p116EvaluateKumonGrade: () => ({ badge: 'テスト', desc: '', bg: '#fff', border: '#ccc', color: '#000' }),
    p116QueueRepeatSet: () => {},
    stopEikenTimer: () => {},
    ekPassedMap: () => ({}),
    startEikenGlobalWeakDrill: () => {},
    p68StartMasteryGapScan: () => {},
    p90ShuffleChoiceQueue: (q) => q,
    p101StopOverlap: () => {},
    p101PlayOverlapSequence: () => {},
    k13RecordReadingAction: () => {},
    k13EvaluateReadingClear: () => ({ masterStamped: false, canClear: false }),
    k13BuildStepBadgeRow: () => makeEl('div'),
    p99BuildEPencilPanel: () => makeEl('div'),
    openEikenStage: () => {},
    p67LaunchConfetti: () => {},
    p67ComputeGrowthStats: () => ({}),
    p65IsDraftAnswered: () => false,
    p65OpenMockReviewModal: () => {},
    p92BuildReadingBridgePanel: () => null,
    nsSpeakSlow: () => {},
    p20BuildWrongExplain: () => '',
    p41ScoreOfficial16: () => ({}),
    DATA: { settings: { silentMode: false, sound: true } },
    EK: {
      kind: 'part',
      partKey: 'listening',
      grade: '5',
      title: '5級リスニング',
      queue: Array.from({ length: total }, (_, i) => ({ id: `q${i}`, _part: 'listening' })),
      _p97BaseTotal: total,
      ok,
      ng: total - ok,
      idkCount,
      missed,
      _p617ScriptAssistedOk: scriptAssisted,
      _p116ElapsedList: []
    }
  };
  const ctx = {
    window: { __EIGO_FLOW_READONLY__: true },
    document: { getElementById: (id) => dom[id] || null, createElement: makeEl, addEventListener: () => {}, querySelector: () => null },
    Date, Math, Array, Object, String, Number, Boolean, Set, Map, JSON, console
  };
  ctx.globalThis = ctx;
  ctx.window.EigoFlowApp = app;
  vm.createContext(ctx);
  vm.runInContext(finishCode, ctx);
  const api = ctx.window.EigoFlowEikenFinish.create(app);
  api.finishEikenSessionBase();
  return {
    scoreText: dom.ekResScore.textContent,
    bdText: dom.ekResBreakdown.textContent,
    msgText: dom.ekResMsg.textContent
  };
}

// Scenario A: exact #337 case (total=5, ok=1, scriptAssisted=1, idk=4 -> 0/4 = 0%, wrong=0, idk=4)
const a = runScenario({ total: 5, ok: 1, scriptAssisted: 1, idkCount: 4 });
assert.ok(a.scoreText.includes('0 / 4 問正解'), `Expected 0 / 4 in ekResScore, got: ${a.scoreText}`);
assert.ok(a.bdText.includes('正答率 0%') && !a.bdText.includes('正答率 20%'), `Expected 正答率 0% (not 20%), got: ${a.bdText}`);
assert.ok(a.bdText.includes('誤答 0・分からない 4'), `Expected 誤答 0・分からない 4, got: ${a.bdText}`);

// Scenario B: no script assist, 1 ok + 4 idk -> 1/5 = 20%, wrong=0, idk=4
const b = runScenario({ total: 5, ok: 1, scriptAssisted: 0, idkCount: 4 });
assert.ok(b.bdText.includes('誤答 0・分からない 4・正答率 20%'), `Expected separated idk in regular result, got: ${b.bdText}`);

// Scenario C: script assist with 0 idk -> preserves compact format without 分からない
const c = runScenario({ total: 2, ok: 1, scriptAssisted: 1, idkCount: 0 });
assert.ok(c.bdText.includes('全2問：通常正解 0・誤答 1・スクリプト参考 1（正答率 0%'), `Expected unchanged format when idk=0, got: ${c.bdText}`);

console.log('phase-758-result-pct-and-idk-consistency: ALL PASS');
