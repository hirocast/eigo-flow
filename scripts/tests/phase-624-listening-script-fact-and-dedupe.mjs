#!/usr/bin/env node
// Phase 624 regression test: Listening script-assisted praise/result factual wording & single script button
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const finSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v560
const swM = swSrc.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 560, `sw/app must match and be >= v560 (got sw=${swM && swM[1]}, app=${appM && appM[1]})`);

// 2. Behavioral VM test on app-eiken-run.js: btnLisHelp & p132ScriptRescueBtn both mark _p617ViewedScriptBeforeAnswer and never duplicate visible script buttons
function runListeningScenario(mode) {
  const els = {};
  const allBtns = [];
  function mkEl(tag, attrs = {}, ...children) {
    const n = {
      tagName: String(tag || 'div').toUpperCase(),
      id: attrs.id || '',
      className: attrs.class || '',
      textContent: '',
      hidden: !!attrs.hidden,
      disabled: !!attrs.disabled,
      style: { cssText: attrs.style || '' },
      dataset: {},
      children: [],
      onclick: attrs.onclick || null,
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      setAttribute() {},
      addEventListener() {},
      click() { if (!this.disabled && typeof this.onclick === 'function') this.onclick(); },
      appendChild(c) {
        if (c && typeof c === 'object') {
          this.children.push(c);
          if (c.id) els[c.id] = c;
        } else if (typeof c === 'string') {
          this.textContent += c;
        }
        return c;
      },
      replaceChildren(...cs) { this.children = []; cs.forEach(c => this.appendChild(c)); },
      querySelectorAll: () => []
    };
    for (const c of children.flat()) n.appendChild(c);
    if (n.id) els[n.id] = n;
    if (n.tagName === 'BUTTON') allBtns.push(n);
    return n;
  }
  for (const id of ['ekPlayBody', 'ekExplainBox', 'btnEkNext', 'ekProg', 'ekScoreBadge', 'ekTimerBadge', 'ekPartBadge', 'ekProgBar', 'ekPlayWrap', 'ekResultWrap', 'ekMenuWrap']) mkEl('div', { id });

  let lastCb = null;
  const sandbox = {
    window: null,
    globalThis: null,
    document: { getElementById: (id) => els[id] || null, createElement: (t) => mkEl(t), querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem: () => {} },
    speechSynthesis: { cancel() {} },
    setTimeout: () => 1,
    clearTimeout() {},
    setInterval: () => 1,
    clearInterval() {},
    Date: { now: () => 100000 },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(runSrc, sandbox);

  const it = {
    id: 'el5_213',
    _part: 'listening',
    part: '第1部：応答',
    script: "A: Excuse me. How much is this bag?\nB: It's two hundred yen.",
    scriptJa: 'すみません、このバッグはいくらですか？ 200円です。',
    audio: [{ text: 'Excuse me. How much is this bag?' }],
    opts: ['200円', '100円', '300円'],
    ans: 0
  };
  const app = {
    DATA: { settings: { silentMode: false } },
    $: (id) => els[id] || mkEl('div', { id }),
    el: (tag, attrs, ...cs) => mkEl(tag, attrs || {}, ...cs),
    sfx: { tap() {}, ok() {}, ng() {} },
    soundAllowed: () => true,
    speakDialogue: (_src, cb) => { lastCb = cb; },
    speakNow() {},
    stopSpeech() {},
    toast() {},
    saveData() {},
    p90PrepareQuestion: (x) => x,
    p98GetStdTimeMs: () => 15000,
    recordEikenAnswerBase() {},
    finishEiken() {},
    kmState: () => ({}),
    ekWeakMap: () => ({}),
    renderHome() {},
    showView() {},
    EK: { grade: '5', kind: 'part', partKey: 'listening', idx: 0, ok: 0, ng: 0, missed: [], answered: false, queue: [it], _p249QuestionShownAt: 0 }
  };
  const mod = sandbox.EigoFlowEikenRun.create(app);
  mod.loadEikenQuestionBase();

  const rescueBtn = els['p132ScriptRescueBtn'];
  const helpBtn = allBtns.find(b => b !== rescueBtn && (b.textContent.includes('聞き取れないとき') || b.textContent.includes('文字で見る（スクリプト）')));
  assert.ok(rescueBtn && helpBtn, 'Both rescueBtn and helpBtn must exist');

  if (mode === 'helpBtn') {
    // Simulate manual playback error revealing rescueBtn
    if (lastCb) lastCb('再生できませんでした');
    // Step 1 click on helpBtn -> changes to 文字で見る（スクリプト） and must hide rescueBtn so no 2 duplicate buttons appear
    app.EK._p249QuestionShownAt = 0;
    helpBtn.click();
    const visibleScriptBtns = [helpBtn, rescueBtn].filter(b => !b.hidden && b.textContent.includes('スクリプト'));
    assert.equal(visibleScriptBtns.length, 1, `Must show at most 1 visible script button (got ${visibleScriptBtns.length})`);
    // Step 2 click on helpBtn -> reveals script & sets _p617ViewedScriptBeforeAnswer + _p620UsedScript
    helpBtn.click();
    assert.equal(it._p617ViewedScriptBeforeAnswer, true, 'btnLisHelp revealing script must set _p617ViewedScriptBeforeAnswer');
    assert.equal(app.EK._p620UsedScript, true, 'btnLisHelp revealing script must set _p620UsedScript');
    assert.equal(rescueBtn.hidden, true, 'rescueBtn must remain hidden once script is open');
  } else {
    rescueBtn.hidden = false;
    rescueBtn.click();
    assert.equal(it._p617ViewedScriptBeforeAnswer, true, 'p132ScriptRescueBtn must set _p617ViewedScriptBeforeAnswer');
    assert.equal(app.EK._p620UsedScript, true, 'p132ScriptRescueBtn must set _p620UsedScript');
    assert.equal(rescueBtn.hidden, true, 'p132ScriptRescueBtn must hide after opening script');
  }
}

runListeningScenario('helpBtn');
runListeningScenario('rescueBtn');

// 3. Behavioral VM test on eiken-answer-recorder + app-eiken-finish: _p620UsedScript alone prevents audio-mastery praise/highlight
const recSlice = recSrc.slice(
  recSrc.indexOf('const p617ScriptAssisted ='),
  recSrc.indexOf('const p586OkSavedNotice =')
);
const finSlice = finSrc.slice(
  finSrc.indexOf('const gHighlights = [];'),
  finSrc.indexOf('if (gHighlights.length > 0)')
);
const sb2 = {
  isOk: true,
  conqueredNowTotal: 0,
  isPerfect: false,
  isRo743: false,
  score: 50,
  gInfo: { prevScore: null, diff: null, isNewBest: false, conquered: 0 },
  app: {
    DATA: { settings: { silentMode: false } },
    EK: { reviewMode: false, grade: '5', ok: 1, _p586OkStreak: 1, _p586MasteredPoints: [], _p617ScriptAssistedOk: 0, _p620UsedScript: true }
  },
  item: { id: 'el5_213', _part: 'listening', opts: ['200円'], ans: 0, _p617ViewedScriptBeforeAnswer: false },
  ekFindRelatedUnit: null
};
vm.runInNewContext(
  `${recSlice}\n${finSlice}\nthis._out = { praise: p586PraiseText, mastered: app.EK._p586MasteredPoints, scriptCnt: app.EK._p617ScriptAssistedOk, highlights: gHighlights };`,
  sb2
);
assert.equal(sb2._out.scriptCnt, 1, '_p620UsedScript must increment _p617ScriptAssistedOk');
assert.ok(!sb2._out.praise.includes('リスニング聞き取り'), `Praise must not claim listening mastery: ${sb2._out.praise}`);
assert.ok(sb2._out.praise.includes('スクリプトを見て正解'), `Praise must state script-assisted fact: ${sb2._out.praise}`);
assert.ok(!sb2._out.highlights.join('\n').includes('リスニング聞き取り'), `Highlights must not claim listening mastery: ${sb2._out.highlights.join(' | ')}`);
assert.ok(sb2._out.highlights.join('\n').includes('スクリプトを見て正解'), `Highlights must state script-assisted fact: ${sb2._out.highlights.join(' | ')}`);

console.log('phase-624-listening-script-fact-and-dedupe: ALL PASS');
