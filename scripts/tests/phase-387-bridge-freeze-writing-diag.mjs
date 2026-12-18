import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const studyVocabSrc = fs.readFileSync('js/vocab/study-vocab.js', 'utf8');
const gradingSrc = fs.readFileSync('js/core/grading.js', 'utf8');
const audioSpeechSrc = fs.readFileSync('js/core/app-audio-speech.js', 'utf8');
const placementSrc = fs.readFileSync('js/kumon/placement-diag.js', 'utf8');

// --- #669: Linked reading Step 1 clear must not infinite-loop MutationObserver ---
{
  let msgSetCount = 0;
  let observerCb = null;
  let msgVal = '初回 6/6問正解（100%）！';
  const makeBtn = (id) => ({
    id,
    hidden: false,
    className: 'btn soft',
    style: { cssText: '' },
    textContent: '',
    addEventListener: () => {},
  });
  const btnNextLevel = makeBtn('btnKfNextLevel');
  const btnBridge = makeBtn('btnKfBridgeContinue');
  const children = [btnNextLevel, btnBridge];
  const btnRow = {
    get firstElementChild() { return children[0] || null; },
    prepend(node) {
      const i = children.indexOf(node);
      if (i >= 0) children.splice(i, 1);
      children.unshift(node);
    },
    appendChild(node) {
      if (!children.includes(node)) children.push(node);
    },
  };
  btnNextLevel.parentElement = btnRow;
  const kfClear = { hidden: false, dataset: {}, querySelector: () => btnRow };
  const kfPlay = { hidden: true };
  const kfClearMsg = {
    get textContent() { return msgVal; },
    set textContent(v) {
      msgVal = String(v);
      msgSetCount++;
      assert.ok(msgSetCount <= 5, `#669: Infinite MutationObserver loop detected on kfClearMsg (set ${msgSetCount} times)`);
      // Simulate real browser MutationObserver firing after textContent assignment
      if (observerCb) observerCb();
    },
  };
  const created = {};
  const els = {
    kfClear,
    kfPlay,
    kfClearMsg,
    btnKfNextLevel: btnNextLevel,
    btnKfBridgeContinue: btnBridge,
  };
  const doc = {
    readyState: 'complete',
    documentElement: { dataset: {} },
    getElementById: (id) => els[id] || created[id] || null,
    createElement: (tag) => {
      const n = makeBtn('');
      return new Proxy(n, {
        set(target, prop, val) {
          target[prop] = val;
          if (prop === 'id' && val) created[val] = target;
          return true;
        },
      });
    },
    addEventListener: () => {},
  };
  class FakeMutationObserver {
    constructor(cb) { observerCb = cb; }
    observe() {}
  }
  const sb = {
    window: {},
    document: doc,
    MutationObserver: FakeMutationObserver,
    localStorage: { getItem: () => null, setItem: () => {} },
    setTimeout,
    clearTimeout,
    console,
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(studyVocabSrc, sb);
  // Trigger a second observer pass as if DOM settled
  if (observerCb) observerCb();
  assert.equal(msgSetCount, 1, `#669: kfClearMsg.textContent should only be mutated once, got ${msgSetCount}`);
  assert.ok(msgVal.includes('連動長文 Step 1 クリア'), `#669: expected Step 1 clear message, got ${msgVal}`);
  assert.equal(btnBridge.className, 'btn primary', '#669: Step 2 bridge button should be primary');
  assert.equal(btnRow.firstElementChild, btnBridge, '#669: Step 2 bridge button should be first in row');
}

// --- #670: Writing 4 spelling mistakes must report 4 traps / 4 remaining consistently ---
{
  const sb = { window: {}, globalThis: {} };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(gradingSrc, sb);
  const G = sb.window.EigoFlowGrading;
  const essay4 = 'I want to visit foriegn countries. First, I can learn diffrent cultures and eat delicius food. Second, I can meet many kind peple there.';
  const traps = G.evaluateWritingGrammarTraps(essay4);
  assert.equal(traps.trapCount, 4, `#670: expected 4 spelling traps, got ${traps.trapCount}: ${traps.issues.join(' | ')}`);
  const zkai = G.evaluateWritingZkaiChecklist(essay4, false, { q: 'Do you want to visit foreign countries?' });
  const zeroTrapChk = zkai.checks.find(c => c.id === 'zero_traps');
  assert.ok(zeroTrapChk && !zeroTrapChk.ok && zeroTrapChk.label.includes('4件検出'), `#670: zero_traps label mismatch: ${zeroTrapChk?.label}`);
  const cmp = G.compareWritingRevision({ score: 10, checklist: zkai }, { score: 10, checklist: zkai });
  assert.equal(cmp.remainingTraps.length, 4, `#670: remainingTraps should be 4, got ${cmp.remainingTraps.length}`);
  assert.ok(cmp.summary.includes('まだ4件'), `#670: summary should say まだ4件, got ${cmp.summary}`);

  // Also verify dynamic sync with __eigoFlowLocalPrecCheck for non-hardcoded typos
  sb.globalThis.__eigoFlowLocalPrecCheck = () => ['🔤 スペル確認「studnt」：もしかして「student」？'];
  const trapsPlus = G.evaluateWritingGrammarTraps(essay4 + ' I am a studnt.');
  assert.equal(trapsPlus.trapCount, 5, `#670: dynamic local spell check sync should yield 5 traps, got ${trapsPlus.trapCount}`);
  assert.ok(audioSpeechSrc.includes('window.__eigoFlowLocalPrecCheck = runLocalPrecisionCheck'), '#670: app-audio-speech.js must expose __eigoFlowLocalPrecCheck');
}

// --- #671: Placement diagnostic 12/12 all-correct must not recommend Grade 3 present perfect ---
{
  const sb = { window: {}, globalThis: {} };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(placementSrc, sb);
  const P = sb.window.EigoFlowPlacement;
  const allCorrectHistory = [
    { grade: '4', skill: 'grammar', unitSlot: 'g4_past', ok: true, dontKnow: false },
    { grade: '3', skill: 'grammar', unitSlot: 'g3_passive', ok: true, dontKnow: false },
    { grade: '3', skill: 'grammar', unitSlot: 'g3_perf', ok: true, dontKnow: false },
    { grade: '2p', skill: 'grammar', unitSlot: 'g2p_g1', ok: true, dontKnow: false },
    { grade: '2p', skill: 'grammar', unitSlot: 'g2p_g2', ok: true, dontKnow: false },
    { grade: '2p', skill: 'vocab', unitSlot: 'g2p_v1', ok: true, dontKnow: false },
    { grade: '2p', skill: 'vocab', unitSlot: 'g2p_v2', ok: true, dontKnow: false },
    { grade: '2p', skill: 'reading', unitSlot: 'g2p_r1', ok: true, dontKnow: false },
    { grade: '2p', skill: 'reading', unitSlot: 'g2p_r2', ok: true, dontKnow: false },
    { grade: '2p', skill: 'conversation', unitSlot: 'g2p_c1', ok: true, dontKnow: false },
    { grade: '2p', skill: 'conversation', unitSlot: 'g2p_c2', ok: true, dontKnow: false },
    { grade: '2p', skill: 'grammar', unitSlot: 'g2p_g3', ok: true, dontKnow: false },
  ];
  const res = P.evaluateResult(allCorrectHistory);
  assert.equal(res.reachedPre2, true, '#671: should reach Pre-2');
  assert.equal(res.recGrade, '3', '#671: recGrade stays 3 for exam scope');
  assert.ok(res.reasonLine.includes('本番目標') && res.reasonLine.includes('3級'), `#671: reasonLine must explain why recGrade=3 despite Pre-2, got: ${res.reasonLine}`);
  assert.equal(res.easyStart.allCorrect, true, '#671: easyStart.allCorrect should be true');
  assert.equal(res.easyStart.startUnitId, 'k3_8', `#671: all-correct should start at capstone k3_8, not ${res.easyStart.startUnitId} (${res.easyStart.startUnitTitle})`);
  assert.ok(!res.easyStart.startUnitTitle.includes('現在完了'), `#671: must not recommend 現在完了 on all-correct, got ${res.easyStart.startUnitTitle}`);
  assert.ok(res.advice.includes('全問正解のため、基礎単元のやり直しは不要です'), `#671: advice should confirm no basic unit redo needed, got: ${res.advice}`);
}

console.log('PASS phase-387-bridge-freeze-writing-diag (#669, #670, #671 verified)');
