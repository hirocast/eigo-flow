// Phase 751 behavior regression test:
// Script-assisted listening answers must be separated from regular listening accuracy/mastery:
// 1. Script box explicitly displays a 1-line policy notice when opened.
// 2. recordEikenAnswerBase excludes script-assisted answers from eikenSolved, FSRS, partStats,
//    keeps/adds them to eikenWeak for audio-only revenge, separates live ekOkCnt display,
//    and displays accurate saved/readonly notice instead of claiming regular mastery.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 678, `expected version >= 678, got v${swVer}`);
assert.ok(fs.statSync('js/eiken/app-eiken-run.js').size < 80 * 1024, 'app-eiken-run.js must stay < 80KiB');
assert.ok(fs.statSync('js/eiken/eiken-answer-recorder.js').size < 80 * 1024, 'eiken-answer-recorder.js must stay < 80KiB');

// Static check: 1-line policy notice inside scriptBox
assert.ok(
  runSrc.includes('p751-script-policy-note') && runSrc.includes('読解で確認') && runSrc.includes('通常のリスニング正解率・定着記録には数えません'),
  'app-eiken-run.js must include 1-line policy notice inside scriptBox'
);

function makeNode(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: (attrs && attrs.id) || '',
    className: (attrs && attrs.class) || '',
    textContent: '',
    innerHTML: '',
    hidden: false,
    disabled: false,
    dataset: {},
    style: {},
    children: [],
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    setAttribute() {},
    appendChild(c) { if (c) this.children.push(c); return c; },
    prepend(c) { if (c) this.children.unshift(c); return c; },
    replaceChildren(...cs) { this.children = cs.flat().filter(Boolean); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    scrollIntoView() {},
    remove() {}
  };
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    if (typeof c === 'string' || typeof c === 'number') {
      node.children.push({ textContent: String(c), children: [] });
    } else {
      node.children.push(c);
    }
  }
  return node;
}

function collectText(node) {
  if (!node) return '';
  return [node.textContent || '', node.innerHTML || '', ...(node.children || []).map(collectText)].join('\n');
}

function runRecorderCase({ viewedScript, readonly }) {
  const dom = {};
  for (const id of ['ekOkCnt', 'ekNgCnt', 'ekExplainBox', 'btnEkNext', 'ekNextStickyBar', 'ekStageWrap', 'ekPlayBody']) {
    dom[id] = makeNode('div', { id });
  }
  const solved = {};
  const weak = {};
  let fsrsCalls = 0;

  const sb = {
    window: {},
    document: {
      getElementById: (id) => dom[id] || null,
      querySelectorAll: () => [],
      createElement: (t) => makeNode(t)
    },
    setTimeout: () => {},
    clearTimeout: () => {},
    console
  };
  sb.window = sb;
  sb.globalThis = sb;
  sb.window.__EIGO_FLOW_READONLY__ = !!readonly;
  vm.runInNewContext(recSrc, sb);

  const app = {
    DATA: { settings: { sound: true, silentMode: false } },
    EK: {
      kind: 'part',
      partKey: 'listening',
      grade: '3',
      title: '3級リスニング',
      reviewMode: false,
      idx: 0,
      ok: 0,
      ng: 0,
      missed: [],
      partStats: { listening: { tot: 0, ok: 0 } },
      queue: [{ id: 'el3_1', _part: 'listening', opts: ['A', 'B'], ans: 0, _p617ViewedScriptBeforeAnswer: !!viewedScript }],
      _p617ScriptAssistedOk: 0,
      _p620UsedScript: !!viewedScript
    },
    getLocalDateStr: () => '2026-12-23',
    KUMON_UNITS: [],
    $: (id) => dom[id] || null,
    el: makeNode,
    saveData: () => {},
    sfx: { ok: () => {}, nudge: () => {} },
    soundAllowed: () => true,
    speakNow: () => {},
    applySettingsUI: () => {},
    renderHome: () => {},
    kmState: () => ({ targetGrade: '3', eikenSolved: solved, eikenWeak: weak, slowMasterMap: {}, fsrs: {} }),
    kmRecordMistakeLog: () => {},
    recordStudyActivity: () => {},
    p104RecordFsrs: () => { fsrsCalls++; return { badge: '' }; },
    p116VerifyReadAloudMatch: () => false,
    p106BuildLeechRescueBox: () => null,
    kmRecordSrs: () => {},
    p111OpenReadAndLookUpModal: () => {},
    p111OpenSentenceDictationModal: () => {},
    p108BuildHiddenCoreBox: () => null,
    stopEikenTimer: () => {},
    ekWeakMap: () => weak,
    updateEikenHomeBadge: () => {},
    p90ShuffleChoiceQueue: (q) => q,
    p98GetStdTimeMs: () => 15000,
    p102OpenPronLabModal: () => {},
    p101CalcReadLimitSec: () => 20,
    p101StopOverlap: () => {},
    p101PlayOverlapSequence: () => {},
    k13RecordReadingAction: () => {},
    k13EvaluateReadingClear: () => ({ masterStamped: false, canClear: true }),
    k13BuildStepBadgeRow: () => makeNode('div'),
    loadEikenQuestion: () => {},
    finishEikenSession: () => {},
    p41ScoreOfficial16: () => ({ total: 0 })
  };

  const deps = {
    buildEikenMistakeLogEntry: () => ({}),
    countGradeEikenWeak: (w) => Object.keys(w).length,
    buildPostAnswerSpeakLines: () => [],
    ekFindRelatedUnit: () => null,
    p67LaunchConfetti: () => {},
    p67RecordConquered: () => 0,
    p315BuildListeningQuestionBanner: () => null
  };

  const mod = sb.EigoFlowEikenAnswerRecorder.create(app, deps);
  mod.recordEikenAnswerBase(app.EK.queue[0], true, '<div>解説</div>', 'A');
  return { app, dom, solved, weak, fsrsCalls, expText: collectText(dom.ekExplainBox) };
}

// Case 1: Script-assisted listening (normal mode)
const c1 = runRecorderCase({ viewedScript: true, readonly: false });
assert.equal(c1.solved.el3_1, undefined, 'Script-assisted listening must NOT be added to eikenSolved');
assert.ok(c1.weak.el3_1 >= 1, 'Script-assisted listening must remain/be added to eikenWeak for audio revenge');
assert.equal(c1.fsrsCalls, 0, 'Script-assisted listening must NOT record positive FSRS mastery');
assert.equal(c1.app.EK.partStats.listening.ok, 0, 'Script-assisted listening must NOT increment partStats.listening.ok');
assert.equal(c1.dom.ekOkCnt.textContent, '0（読解確認 1）', `ekOkCnt must separate regular vs script-assisted: ${c1.dom.ekOkCnt.textContent}`);
assert.ok(c1.expText.includes('読解で確認') && !c1.expText.includes('💾 正解を記録しました'), `Saved notice must reflect script-assisted policy: ${c1.expText}`);

// Case 2: Script-assisted listening (readonly mode)
const c2 = runRecorderCase({ viewedScript: true, readonly: true });
assert.equal(c2.dom.ekOkCnt.textContent, '0（読解確認 1）', `Readonly ekOkCnt must still separate regular vs script-assisted: ${c2.dom.ekOkCnt.textContent}`);
assert.ok(
  c2.expText.includes('読解で確認') && !c2.expText.includes('通常なら正解が記録されます'),
  `Readonly notice must NOT claim regular mastery would be saved: ${c2.expText}`
);

// Case 3: Audio-only listening (normal mode) -> normal mastery recording preserved
const c3 = runRecorderCase({ viewedScript: false, readonly: false });
assert.equal(c3.solved.el3_1, 1, 'Audio-only listening must still record eikenSolved');
assert.equal(c3.fsrsCalls, 1, 'Audio-only listening must still record FSRS');
assert.equal(c3.app.EK.partStats.listening.ok, 1, 'Audio-only listening must still increment partStats.listening.ok');
assert.equal(c3.dom.ekOkCnt.textContent, '1', `Audio-only ekOkCnt must show 1: ${c3.dom.ekOkCnt.textContent}`);
assert.ok(c3.expText.includes('💾 正解を記録しました'), `Audio-only saved notice must remain intact: ${c3.expText}`);

console.log('PASS: phase-751-listening-script-record-policy verified');
