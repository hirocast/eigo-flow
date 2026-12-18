import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const eikenRunSrc = read('js/eiken/app-eiken-finish.js') + '\n' + read('js/eiken/app-eiken-run.js');
const eikenStudySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
const kumonCoreSrc = read('js/kumon/app-kumon-core.js');
const instantSpkSrc = read('js/fluency/instant-speaking.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// 1. Dynamic version parity >= v175
const swVer = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 175, `Version parity >= v175 failed (sw=${swVer}, app=${appVer})`);

// 2. Static checks for CSE guard, instant-speaking skip on ekResultWrap, and live revenge counter update
assert.ok(eikenRunSrc.includes("app.EK.grade === '3' && total >= 10"), 'Tiny sets (<10Q) must not display CSE score');
assert.ok(instantSpkSrc.includes("skipInstantSpeaking: targets[i].id === 'ekResultWrap'"), 'ekResultWrap must skip unrelated instant-speaking count');
assert.ok(eikenStudySrc.includes("if ($('ekOkCnt')) $('ekOkCnt').textContent"), 'Revenge answer must update header ok/ng counts immediately');

// 3. Minimal DOM mock for VM runtime verification of EikenRun
class MockEl {
  constructor(tag, attrs = {}) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.children = [];
    this.hidden = false;
    this.attrs = {};
    this._text = '';
    this.classList = {
      _set: new Set(),
      add: (...cs) => cs.forEach((c) => this.classList._set.add(c)),
      toggle: (c, f) => (f === undefined ? (this.classList._set.has(c) ? this.classList._set.delete(c) : this.classList._set.add(c)) : (f ? this.classList._set.add(c) : this.classList._set.delete(c))),
      contains: (c) => this.classList._set.has(c)
    };
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') String(v).split(/\s+/).filter(Boolean).forEach((c) => this.classList.add(c));
      else if (k === 'hidden') this.hidden = !!v;
      else this.attrs[k] = v;
    }
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  appendChild(ch) { if (ch != null) this.children.push(ch); return ch; }
  prepend(ch) { if (ch != null) this.children.unshift(ch); return ch; }
  replaceChildren(...nodes) { this.children = nodes.filter((n) => n != null); }
  get textContent() {
    if (this.children.length === 0) return this._text;
    return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(' ');
  }
  set textContent(v) { this._text = String(v ?? ''); this.children = []; }
}

const el = (tag, attrs, ...kids) => {
  const n = new MockEl(tag, attrs);
  for (const k of kids.flat()) {
    if (k == null || k === false) continue;
    if (typeof k === 'string' || typeof k === 'number') {
      if (n.children.length === 0 && !n._text) n._text = String(k);
      else n.appendChild(String(k));
    } else n.appendChild(k);
  }
  return n;
};

const ids = [
  'ekPlayCard', 'ekResultWrap', 'ekResHero', 'ekResScore', 'ekResBadge',
  'ekResMsg', 'ekResBreakdown', 'ekResActions', 'ekProgBadge', 'ekOkCnt',
  'ekNgCnt', 'ekExplainBox', 'btnEkNext', 'ekPlayBody'
];
const dom = {};
ids.forEach((id) => { dom[id] = new MockEl('div'); });

const sandbox = { window: {}, globalThis: {}, console, Date, Math, Number, String, Array, Object, JSON, Set };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(eikenRunSrc, sandbox);

let evaluatedGradeScore = null;
const appMock = {
  $: (id) => (dom[id] ||= new MockEl('div')),
  el,
  getLocalDateStr: () => '2026-12-16',
  saveData: () => {},
  sfx: { tap() {}, ok() {}, nudge() {} },
  soundAllowed: () => false,
  speakNow: () => {},
  speakDialogue: () => {},
  toast: () => {},
  showView: () => {},
  renderHome: () => {},
  renderEikenMenu: () => {},
  kmState: () => ({ audioModeSessions: [], dailySilentHistory: {} }),
  kmGetCurrentGrade: () => '5',
  p116GetDailyPrintStats: () => ({ done: 9, goal: 3, completed: true, nextNum: 10 }),
  p116RecordDailyPrintDone: () => {},
  p116BuildPrintStackBar: (st) => el('div', null, `今日の目標 ${st.goal}枚クリア！（追加 +${st.done - st.goal}枚・計${st.done}枚）`),
  p116EvaluateKumonGrade: (sc) => {
    evaluatedGradeScore = sc;
    return sc >= 100
      ? { grade: 'A', badge: '💮 A評価（100点）', desc: '完璧！', color: '#065f46', bg: '#ecfdf5', border: '#6ee7b7' }
      : { grade: 'D', badge: '📐 公文式評価：D評価（80%未満）', desc: 'やり直そう', color: '#991b1b', bg: '#fef2f2', border: '#fca5a5' };
  },
  p116QueueRepeatSet: () => { throw new Error('Should not queue repeatSet when instant revenge cleared to 100pt'); },
  stopEikenTimer: () => {},
  ekPassedMap: () => ({}),
  startEikenGlobalWeakDrill: () => {},
  p68StartMasteryGapScan: () => {},
  p90ShuffleChoiceQueue: (q) => q,
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  k13RecordReadingAction: () => {},
  k13EvaluateReadingClear: () => ({ masterStamped: true, canClear: true }),
  k13BuildStepBadgeRow: () => el('div'),
  p99BuildEPencilPanel: () => el('div'),
  openEikenStage: () => {},
  p67LaunchConfetti: () => {},
  p67ComputeGrowthStats: () => ({ gradeStats: {} }),
  p65IsDraftAnswered: () => false,
  p65OpenMockReviewModal: () => {},
  p92BuildReadingBridgePanel: () => el('div'),
  nsSpeakSlow: () => {},
  p20BuildWrongExplain: () => '',
  p41ScoreOfficial16: () => ({ total: 0 }),
  finishEikenSession: () => {},
  DATA: { settings: { silentMode: true, sound: false } },
  EK: null
};

const runMod = sandbox.EigoFlowEikenRun.create(appMock);

// 4. Test revenge progress display (2/2 + リベンジ 1/1) & clear quit label
appMock.EK = {
  kind: 'weak',
  grade: '5',
  partKey: 'listening',
  title: '苦手リベンジ',
  queue: [
    { id: 'q1', _part: 'listening', q: 'Q1', opts: ['A', 'B'], ans: 0 },
    { id: 'q2', _part: 'listening', q: 'Q2', opts: ['A', 'B'], ans: 0 },
    { id: 'q2', _part: 'listening', q: 'Q2', opts: ['A', 'B'], ans: 0 }
  ],
  _p97BaseTotal: 2,
  _p97InRevenge: true,
  _p97FixedIds: { q2: true },
  idx: 2,
  ok: 1,
  ng: 1,
  missed: [{ id: 'q2', _part: 'listening' }]
};
runMod.loadEikenQuestionBase();
assert.equal(dom.ekProgBadge.textContent, '🔁 リベンジ 1/1問', 'Revenge progress must separate base and revenge counts');
assert.equal(dom.ekOkCnt.textContent, '2', 'Header ok count must include fixed revenge answers');
assert.equal(dom.ekNgCnt.textContent, '0', 'Header ng count must subtract fixed revenge answers');
assert.ok(dom.ekPlayBody.textContent.includes('リベンジをやめて結果へ'), 'Quit revenge link must be explicitly labeled');

// 5. Test result screen after instant revenge success (1/2 -> fixed 1 -> 100pt)
runMod.finishEikenSessionBase();
assert.equal(dom.ekResScore.textContent, '100点！', 'Primary score must be 100点！ (no 50点！ conflict)');
assert.ok(dom.ekResMsg.textContent.includes('初回 1/2問（50点）'), 'Initial score must appear subordinately in ekResMsg');
assert.equal(evaluatedGradeScore, 100, 'Kumon grade must evaluate 100pt on instant revenge clear, never D-grade');
assert.ok(!dom.ekResBreakdown.textContent.includes('D評価'), 'Breakdown must not contain D評価 when 100pt achieved');
assert.ok(!dom.ekResActions.textContent.includes('ミスした1問だけリベンジ'), 'Completed revenge button must not be re-shown');

// 6. Test result screen on 100% first-try perfect (no revenge button)
appMock.EK = {
  kind: 'weak',
  grade: '5',
  partKey: 'listening',
  title: '苦手リベンジ',
  queue: [{ id: 'q1', _part: 'listening' }, { id: 'q2', _part: 'listening' }],
  _p97BaseTotal: 2,
  _p97InRevenge: false,
  _p97FixedIds: {},
  idx: 2,
  ok: 2,
  ng: 0,
  missed: []
};
runMod.finishEikenSessionBase();
assert.equal(dom.ekResScore.textContent, '100点！', 'Full-correct score must be 100点！');
assert.ok(!dom.ekResActions.textContent.includes('ミスした'), 'Full-correct result must not show missed-revenge button');

// 7. Verify print stack bar extra-stamp alignment in js/kumon/app-kumon-core.js
assert.ok(kumonCoreSrc.includes('追加 +${st.done - st.goal}枚'), 'Print stack bar must show extra count badge when done > goal');

console.log('PASS: Phase 219 instant-revenge result consistency & single CTA (Issue #220, v175) verified');
