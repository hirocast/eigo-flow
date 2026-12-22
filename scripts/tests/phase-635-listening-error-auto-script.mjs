import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swM = swSrc.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 570, `sw/app must match and be >= v570 (sw=${swM && swM[1]}, app=${appM && appM[1]})`);

function runListening(it) {
  const els = {};
  const allNodes = [];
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
      appendChild(c) {
        if (c && typeof c === 'object') { this.children.push(c); if (c.id) els[c.id] = c; }
        else if (typeof c === 'string') this.textContent += c;
        return c;
      },
      replaceChildren(...cs) { this.children = []; cs.forEach(c => this.appendChild(c)); },
      querySelector(sel) {
        if (sel === '.p728-script-box') return allNodes.find(x => String(x.className || '').includes('p728-script-box')) || null;
        return null;
      },
      querySelectorAll: () => []
    };
    for (const c of children.flat()) n.appendChild(c);
    if (n.id) els[n.id] = n;
    allNodes.push(n);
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
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(runSrc, sandbox);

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
    EK: { grade: '3', kind: 'part', partKey: 'listening', idx: 0, ok: 0, ng: 0, missed: [], answered: false, queue: [it] }
  };
  const mod = sandbox.EigoFlowEikenRun.create(app);
  mod.loadEikenQuestionBase();

  const scriptBox = els.ekPlayBody.querySelector('.p728-script-box');
  const playBtn = allNodes.find(n => n.tagName === 'BUTTON' && String(n.textContent).includes('音声を聞く'));
  return { els, app, scriptBox, playBtn, fire: (msg) => lastCb && lastCb(msg) };
}

// 1. With script: initial autoplay fail keeps script hidden; manual play fail auto-reveals script & marks script-assisted honestly
{
  const it = { id: 'el3_222', _part: 'listening', part: '第2部：会話', script: 'A: How will you go?\nB: I will take the bus.', audio: [{ text: 'How will you go?' }], opts: ['He will take the bus.', 'He will walk.'], ans: 0 };
  const s = runListening(it);
  assert.equal(s.scriptBox.hidden, true, 'script must start hidden');
  s.fire('⚠ 音声を再生できませんでした');
  assert.equal(s.scriptBox.hidden, true, 'initial autoplay block must keep script hidden');
  s.playBtn.onclick();
  s.fire('⚠ 音声を再生できませんでした');
  assert.equal(s.scriptBox.hidden, false, 'manual audio error must auto-reveal scriptBox so learner is never stuck');
  assert.equal(it._p617ViewedScriptBeforeAnswer, true, 'auto-revealed script must preserve honest script-assisted flag');
  assert.equal(s.app.EK._p620UsedScript, true, 'auto-revealed script must set _p620UsedScript');
  assert.ok(s.els.ekSpkLive.textContent.includes('下に「📄 文字で見る（スクリプト）」を表示した'), 'status message must match visible script');
}

// 2. Without script: manual play fail must NOT tell learner to read a non-existent script; guides to 分からない instead
{
  const it = { id: 'el3_222_empty', _part: 'listening', part: '第2部：会話', script: '', audio: [{ text: 'How will you go?' }], opts: ['He will take the bus.', 'He will walk.'], ans: 0 };
  const s = runListening(it);
  s.playBtn.onclick();
  s.fire('⚠ 音声を再生できませんでした');
  assert.equal(s.scriptBox.hidden, true, 'empty script must stay hidden');
  assert.ok(s.els.ekSpkLive.textContent.includes('分からない'), 'when no script exists, message must guide to 分からない');
  assert.ok(!s.els.ekSpkLive.textContent.includes('スクリプト'), 'when no script exists, message must not mention non-existent script');
}

console.log('phase-635-listening-error-auto-script: ALL PASS');
