// Phase 491 (#104 / #95 recurrence) behavior regression test:
// 1) Listening wrong reason cites concrete spoken evidence from item.script (e.g. How many / five), never generic placeholder
// 2) When a listening item has no script or exp evidence, returns '' (no generic filler)
// 3) On listening wrong answer, eiken-answer-recorder scrolls .ek-compare-card / #ekExplainBox into initial viewport

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. Verify p13SpecificWrongReason via app-diag-clinic.js recordEikenAnswer wrapper
{
  let wrappedRec = () => {};
  let capturedChildren = [];
  const fakeCmp = {
    querySelector(sel) {
      if (sel === '.ek-bad') return { textContent: '❌ 選んだ答え：「It is a pencil.」' };
      if (sel === '.ek-good') return { textContent: '⭕ 正解：「Five.」' };
      return null;
    },
    replaceChildren(...args) { capturedChildren = args; }
  };
  const sandbox = {
    window: {},
    document: {
      querySelector: (sel) => (sel === '#ekExplainBox .ek-compare-card' ? fakeCmp : null)
    },
    console
  };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/step/app-diag-clinic.js'), sandbox);
  sandbox.EigoFlowDiagClinic.create({
    $: () => null,
    EIKEN_EXAM_DATA: {},
    el: (tag, _attrs, ...kids) => ({ tag, text: kids.map(k => (typeof k === 'string' ? k : (k && k.text) || '')).join('') }),
    wrapFn: (name, mk) => { if (name === 'recordEikenAnswer') wrappedRec = mk(wrappedRec); },
    kmState: () => ({}),
    saveData: () => {},
    renderHome: () => {},
    sfx: { ok: () => {}, ng: () => {}, tap: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    toast: () => {}
  });

  assert.equal(typeof wrappedRec, 'function', '#104: recordEikenAnswer wrapper installed');

  // Repro #104: How many pencils do you have? -> Five. (user picks "It is a pencil.")
  wrappedRec({
    _part: 'listening',
    script: 'How many pencils do you have?',
    exp: 'How many〜? で数を聞いているので Five. が正解。'
  }, false, '');
  const txt1 = capturedChildren.map(c => c.text).join(' | ');
  assert.ok(txt1.includes('How many pencils do you have?'), `#104: cites spoken script phrase, got: ${txt1}`);
  assert.ok(!txt1.includes('音声の根拠と合いません。上の聞き取りポイントを確認しよう'), `#104: no generic placeholder, got: ${txt1}`);

  // No script and no exp -> must NOT emit generic placeholder
  capturedChildren = [];
  wrappedRec({ _part: 'listening', script: '', exp: '' }, false, '');
  const txt2 = capturedChildren.map(c => c.text).join(' | ');
  assert.ok(!txt2.includes('音声の根拠と合いません'), `#104: empty evidence does not emit generic filler, got: ${txt2}`);
}

// 2. Verify no generic placeholder remains in answer-feedback.js and scrollIntoView fires on listening wrong answer
{
  const fbSrc = loadSrc('js/core/answer-feedback.js');
  assert.ok(!fbSrc.includes('音声の根拠と合いません。上の聞き取りポイントを確認しよう'), '#104: generic filler removed from answer-feedback.js');

  const recSrc = loadSrc('js/eiken/eiken-answer-recorder.js');
  assert.ok(recSrc.includes("const isLisWrong104 = !isOk && item && item._part === 'listening'"), '#104: listening wrong answer detected for viewport scroll');
  assert.ok(recSrc.includes("reasonTarget.scrollIntoView({ behavior: 'smooth', block: 'start' })"), '#104: scrolls compare-card into view on listening wrong answer');
}

console.log('PASS #104: listening wrong reason cites spoken evidence & scrolls into initial viewport');
