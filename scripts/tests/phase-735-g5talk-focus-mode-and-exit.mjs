// Phase 735 regression test:
// Starting Basic Conversation Q&A must collapse & hide the related speaking menu/tabs and order hint,
// reveal a labeled exit button (#btnG5QaExit) inside the play card that stops mic & returns home,
// and present keyboard input + submit alongside mic with balanced emphasis.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const g5Js = fs.readFileSync('js/fluency/app-g5-talk.js', 'utf8');
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');

const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 660, 'sw/app versions must match and be >= v660');
assert.ok(Buffer.byteLength(g5Js, 'utf8') < 81920, 'js/fluency/app-g5-talk.js must stay < 80KiB');

// 1. HTML structure: labeled exit button & equal-weight answer controls
assert.ok(html.includes('id="btnG5QaExit">⏹ やめる（ホームへ）</button>'), 'Play card must contain labeled exit button #btnG5QaExit');
assert.ok(html.includes('class="p735-g5-answer-controls"') && html.includes('class="km-answer-row p735-g5-answer-row"'), 'Answer controls must use compact balanced row');
assert.ok(html.includes('id="btnG5QaMic"') && !html.includes('class="sh-mic-btn" id="btnG5QaMic"'), 'Mic button should not dominate as oversized sh-mic-btn banner above keyboard input');
assert.ok(uxCss.includes('.p735-g5-answer-row'), 'CSS must define .p735-g5-answer-row');

// 2. Behavioral VM execution: start Q&A collapses/hides expanded menu & hint; exit button stops mic & returns home
function makeEl(id = '') {
  const listeners = {};
  return {
    id,
    hidden: false,
    open: false,
    value: '',
    textContent: '',
    innerHTML: '',
    dataset: {},
    style: {},
    classList: { toggle() {}, add() {}, remove() {} },
    children: [],
    addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
    click() { (listeners.click || []).forEach(fn => fn()); },
    append(...kids) { this.children.push(...kids); },
    appendChild(c) { this.children.push(c); return c; },
    replaceChildren(...kids) { this.children = [...kids]; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    focus() {}
  };
}

const nodes = {};
const getEl = (id) => (nodes[id] ||= makeEl(id));
const swDet = getEl('g5TalkSwitchDetails');
const orderHint = getEl('g5TalkOrderHint');
const intro = getEl('p528G5TalkIntro');
const playCard = getEl('g5QaPlayCard');
swDet.open = true; // Simulate user expanding the 5-menu + 4-tabs details before pressing start
swDet.hidden = false;
orderHint.hidden = false;
intro.hidden = false;
playCard.hidden = true;

let micStopped = 0;
let lastView = '';
let homeRendered = 0;

const sb = {
  window: null,
  document: { getElementById: getEl, querySelectorAll: () => [] },
  console, Date, Math, Object, Array, String, Number, Boolean, setTimeout, clearTimeout
};
sb.window = sb;
vm.createContext(sb);
vm.runInContext(g5Js, sb);

const appArg = {
  $: getEl,
  $$: () => [],
  el: (tag, attrs, ...kids) => { const n = makeEl((attrs && attrs.id) || ''); n.textContent = kids.filter(k => typeof k === 'string').join(''); return n; },
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  toast() {},
  showView(v) { lastView = v; },
  renderHome() { homeRendered++; },
  renderG5VocabBank() {},
  soundAllowed: () => false,
  speakNow() {},
  requestSpeak() {},
  stopMicRec() { micStopped++; },
  kmState: () => ({ g5QaDone: {}, g5RpDone: {}, g5VocabDone: {} }),
  saveData() {},
  kmNormalizeForEval: (s) => String(s || '').trim().toLowerCase(),
  G5_RAPID_QA: [{ id: 'q1', en: "What's your name?", ja: 'お名前は？', helpers: [['名前', 'My name is Ken.']], reply: 'Nice to meet you!' }],
  G5_ROLEPLAY_SCENES: [],
  G5_PALETTE_DATA: [],
  EIKEN5_FULL_VOCAB: [], EIKEN4_FULL_VOCAB: [], EIKEN3_FULL_VOCAB: []
};
const mod = sb.EigoFlowG5Talk.create(appArg);
mod.bindG5TalkEvents();

// Click Start Q&A
getEl('btnP528StartG5Qa').click();
assert.equal(swDet.open, false, 'Starting Q&A must collapse #g5TalkSwitchDetails');
assert.equal(swDet.hidden, true, 'Starting Q&A must hide #g5TalkSwitchDetails');
assert.equal(orderHint.hidden, true, 'Starting Q&A must hide #g5TalkOrderHint');
assert.equal(intro.hidden, true, 'Starting Q&A must hide intro card');
assert.equal(playCard.hidden, false, 'Starting Q&A must reveal play card');

// Click Exit inside play card
getEl('btnG5QaExit').click();
assert.equal(micStopped, 1, 'Exit button must stop mic recording');
assert.equal(lastView, 'viewHome', 'Exit button must navigate back to viewHome');
assert.equal(homeRendered, 1, 'Exit button must renderHome');

// Re-entering tab restores menu visibility (collapsed)
mod.switchG5Tab('qa');
assert.equal(swDet.hidden, false, 'Returning to qa tab restores #g5TalkSwitchDetails');
assert.equal(swDet.open, false, 'Returning to qa tab keeps #g5TalkSwitchDetails collapsed');
assert.equal(orderHint.hidden, false, 'Returning to qa tab restores #g5TalkOrderHint');

console.log('PASS: phase-735-g5talk-focus-mode-and-exit');
