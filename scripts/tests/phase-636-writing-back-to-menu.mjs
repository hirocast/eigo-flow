import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const outSrc = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
const finSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swM = swSrc.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 571, `sw/app must match and be >= v571 (sw=${swM && swM[1]}, app=${appM && appM[1]})`);

// Behavioral VM test: after a completed 2-question Eiken session, opening Writing clears stale app.EK
// and clicking #btnEkBackMenu returns to renderEikenMenu() instead of re-opening finishEikenSession().
const els = {};
const listeners = {};
function mkEl(tag, attrs = {}, ...children) {
  const n = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    value: '',
    hidden: !!attrs.hidden,
    disabled: !!attrs.disabled,
    style: { cssText: attrs.style || '' },
    dataset: {},
    children: [],
    parentElement: null,
    onclick: attrs.onclick || null,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    addEventListener(ev, fn) { (listeners[this.id + ':' + ev] ||= []).push(fn); },
    appendChild(c) {
      if (c && typeof c === 'object') { c.parentElement = this; this.children.push(c); if (c.id) els[c.id] = c; }
      else if (typeof c === 'string') this.textContent += c;
      return c;
    },
    append(...cs) { cs.flat().forEach(c => this.appendChild(c)); },
    replaceChildren(...cs) { this.children = []; cs.flat().forEach(c => this.appendChild(c)); },
    querySelector: () => null,
    querySelectorAll: () => []
  };
  for (const c of children.flat()) n.appendChild(c);
  if (n.id) els[n.id] = n;
  return n;
}
for (const id of [
  'ekMenuWrap', 'ekStageWrap', 'ekResultWrap', 'ekPartBadge', 'ekProgBadge',
  'ekOkCnt', 'ekNgCnt', 'ekNextStickyBar', 'ekExplainBox', 'btnEkNext',
  'ekPlayBody', 'btnEkBackMenu', 'btnEkWeakDrill', 'viewEiken'
]) mkEl('div', { id });

const sandbox = {
  window: null,
  globalThis: null,
  document: {
    getElementById: (id) => els[id] || null,
    createElement: (t) => mkEl(t),
    addEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => []
  },
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout: () => 1,
  clearTimeout() {},
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(outSrc, sandbox);
vm.runInContext(finSrc, sandbox);

let menuCalls = 0;
let finishCalls = 0;
const app = {
  $: (id) => els[id] || mkEl('div', { id }),
  el: (t, a, ...cs) => mkEl(t, a || {}, ...cs),
  saveData() {},
  sfx: { tap() {}, ok() {}, ng() {} },
  soundAllowed: () => false,
  speakNow() {},
  speakDialogue() {},
  evaluatePronunciation: () => ({}),
  startMicCapture() {},
  runLocalPrecisionCheck: () => ({}),
  runOnlineLanguageToolCheck: async () => ({}),
  runGeminiWritingGrader: async () => ({}),
  toast() {},
  showView() {},
  renderHome() {},
  stopEikenTimer() {},
  ekPassedMap: () => ({}),
  ekGradeLabel: (g) => `${g}級`,
  kmState: () => ({ writingMastered: {} }),
  kmGetCurrentGrade: () => '3',
  nsSpeakSlow() {},
  p32AnalyzeWriting: () => ({}),
  startEikenGlobalWeakDrill() {},
  renderEikenMenu() { menuCalls++; },
  finishEikenSession() { finishCalls++; },
  EIKEN_EXAM_DATA: {
    '3': {
      speaking: [{ q: 'Do you like music?', tip: 'Yes/No', model: 'Yes, I do.' }],
      writing: [{ id: 'w3_1', type: 'opinion', title: 'Test', prompt: 'Do you like books?', model: 'I like books.' }],
      interview: []
    }
  },
  // Stale completed 2-question session from mainline run
  EK: { grade: '3', kind: 'part', partKey: 'listening', idx: 1, ok: 0, ng: 2, answered: true, reviewMode: false, queue: [{ id: 'q1' }, { id: 'q2' }] }
};

const outMod = sandbox.EigoFlowEikenOutput.create(app);
const finMod = sandbox.EigoFlowEikenFinish.create(app);
finMod.bindEikenEvents();

// 1. Opening Writing must clear stale app.EK
outMod.startEikenWritingInterviewBase('3', 'writing', {});
assert.equal(app.EK, null, 'startEikenWritingInterviewBase must clear stale app.EK');

// 2. Clicking #btnEkBackMenu must return to renderEikenMenu(), NOT finishEikenSession()
const backHandlers = listeners['btnEkBackMenu:click'] || [];
assert.ok(backHandlers.length > 0, 'btnEkBackMenu click handler must be bound');
backHandlers.forEach(fn => fn());
assert.equal(menuCalls, 1, 'btnEkBackMenu from writing must call renderEikenMenu()');
assert.equal(finishCalls, 0, 'btnEkBackMenu from writing must NOT call finishEikenSession()');

// 3. Even if app.EK is marked _p636Finished, btnEkBackMenu must go to renderEikenMenu()
app.EK = { grade: '3', kind: 'part', idx: 1, answered: true, reviewMode: false, _p636Finished: true, queue: [{ id: 'q1' }, { id: 'q2' }] };
backHandlers.forEach(fn => fn());
assert.equal(menuCalls, 2, 'btnEkBackMenu with _p636Finished must call renderEikenMenu()');
assert.equal(finishCalls, 0, 'btnEkBackMenu with _p636Finished must NOT re-open finishEikenSession()');

console.log('phase-636-writing-back-to-menu: ALL PASS');
