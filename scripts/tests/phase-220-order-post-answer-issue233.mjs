import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

// 1. Dynamic version parity check (>= v176)
const swSrc = read('sw.js');
const appSrc = read('js/app.js');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 176, `Expected sw.js version >= 176, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) must match`);

// 2. Static HTML & CSS checks for sticky full-width >=56px next button & locked chip styling
const html = read('index.html');
const css = read('css/styles.css');
assert.ok(html.includes('id="ekNextStickyBar"'), 'index.html must wrap #btnEkNext in #ekNextStickyBar');
assert.ok(html.includes('id="btnEkNext"'), 'index.html must keep #btnEkNext');
assert.ok(css.includes('.ek-next-sticky-bar') && css.includes('position: sticky') && css.includes('bottom: 0'), 'CSS must make .ek-next-sticky-bar sticky at bottom');
assert.ok(css.includes('min-height: 56px') && css.includes('width: 100%'), 'CSS must make #btnEkNext full-width and >=56px tall');
assert.ok(css.includes('.ek-order-locked .ek-chip') && css.includes('.ek-graded-done'), 'CSS must visually dim locked order chips and graded buttons');

// 3. Runtime VM test: loadEikenQuestion (order) + recordEikenAnswer + fluency wrapper + p108BuildHiddenCoreBox
function makeEl(tag, attrs, ...children) {
  const classes = new Set();
  const attrMap = {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    children: [],
    hidden: false,
    disabled: false,
    dataset: {},
    style: {},
    textContent: '',
    classList: {
      add: (...cs) => cs.forEach(c => String(c).split(/\s+/).filter(Boolean).forEach(x => classes.add(x))),
      remove: (...cs) => cs.forEach(c => classes.delete(c)),
      toggle: (c, force) => { if (force === undefined) { classes.has(c) ? classes.delete(c) : classes.add(c); } else if (force) classes.add(c); else classes.delete(c); },
      contains: (c) => classes.has(c),
    },
    get className() { return [...classes].join(' '); },
    set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach(x => classes.add(x)); },
    setAttribute(k, v) {
      attrMap[k] = String(v);
      if (k === 'class') this.className = v;
      if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())] = String(v);
    },
    getAttribute(k) { return attrMap[k] ?? null; },
    appendChild(c) {
      if (c == null) return c;
      if (typeof c === 'string' || typeof c === 'number') {
        this.textContent += String(c);
      } else {
        this.children.push(c);
      }
      return c;
    },
    append(...xs) { xs.forEach(x => this.appendChild(x)); },
    insertBefore(c, ref) {
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, c);
      else this.children.push(c);
      return c;
    },
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.forEach(x => this.appendChild(x)); },
    addEventListener(ev, fn) { if (ev === 'click') this.onclick = fn; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const ch of (n.children || [])) {
          if (matches(ch, sel)) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    scrollIntoView() {},
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'onclick') node.onclick = v;
      else if (k === 'disabled') node.disabled = Boolean(v);
      else if (k === 'hidden') node.hidden = Boolean(v);
      else if (k === 'style') node.style.cssText = v;
      else node.setAttribute(k, v);
    }
  }
  children.flat().forEach(c => { if (c != null) node.appendChild(c); });
  return node;
}

function matches(node, selector) {
  return selector.split(',').map(s => s.trim()).some(part => {
    if (part.startsWith('.')) return node.classList.contains(part.slice(1));
    if (part.startsWith('[') && part.endsWith(']')) {
      const attr = part.slice(1, -1);
      return node.getAttribute(attr) !== null;
    }
    return node.tagName.toLowerCase() === part.toLowerCase();
  });
}

const domIds = [
  'ekStageWrap', 'ekPartBadge', 'ekProgBadge', 'ekTimerBadge',
  'ekOkCnt', 'ekNgCnt', 'ekPlayBody', 'ekExplainBox', 'btnEkNext', 'ekNextStickyBar',
  'btnEkBackMenu'
];
const dom = Object.fromEntries(domIds.map(id => [id, makeEl('div', { id })]));
dom.btnEkNext = makeEl('button', { id: 'btnEkNext', hidden: true });
dom.ekNextStickyBar = makeEl('div', { id: 'ekNextStickyBar', hidden: true }, dom.btnEkNext);

const sandbox = {
  window: {},
  document: {
    getElementById: (id) => dom[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: (tag) => makeEl(tag),
  },
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout: (fn) => { fn(); return 0; },
  clearTimeout: () => {},
  console,
  Math,
  Date,
  Set,
  Map,
  Array,
  Object,
  String,
  Number,
  JSON,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.window.EIGO_FLOW_CORE_LOGIC = {
  findCoreByText: () => ({ grammar: ['indirect_q'], preps: ['in'], verbs: ['know'] }),
  GRAMMAR_CORES: [{ id: 'indirect_q', title: '間接疑問文', core: '疑問詞 + S + V' }],
  PREPOSITION_CORES: [{ p: 'in', core: '枠の中' }],
  VERB_CHARACTERS: [{ v: 'know', core: '頭にある' }],
  findWordEpisode: () => [{ w: 'know', root: '知る', collocations: [{ en: 'know where' }] }],
  compareWrongVsRight: () => null,
};
vm.createContext(sandbox);
vm.runInContext((read('js/home/app-core-modals.js') + '\n' + read('js/home/core-logic-modal.js')), sandbox);
vm.runInContext((read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js')), sandbox);
vm.runInContext(read('js/eiken/app-eiken-run.js'), sandbox);
vm.runInContext(read('js/fluency/app-fluency-growth.js'), sandbox);

const kmStore = { targetGrade: '3', weak: {}, passed: {}, provisional: {}, scanned: {}, mistakeLogs: [], readingReadAloudDone: {}, overcomeCount: 0, eikenSolved: {}, slowMasterMap: {} };
let soundOn = true;
const app = {
  EK: null,
  ekGrade: '3',
  DATA: { settings: { silentMode: false }, eikenWeak: {}, eikenSolved: {}, eiken: { solved: {}, weak: {} } },
  wrapFn(name, factory) {
    if (typeof this[name] === 'function') this[name] = factory(this[name]);
  },
};

const commonDeps = {
  app,
  $: (id) => dom[id] || null,
  el: makeEl,
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  soundAllowed: () => soundOn,
  speakNow: () => {},
  speakDialogue: () => {},
  saveData: () => {},
  applySettingsUI: () => {},
  renderHome: () => {},
  kmState: () => kmStore,
  kmRecordMistakeLog: () => {},
  kmRecordSrs: () => {},
  recordStudyActivity: () => {},
  p104RecordFsrs: () => ({ badge: '' }),
  p106BuildLeechRescueBox: () => null,
  p98GetStdTimeMs: () => 15000,
  p90ShuffleChoiceQueue: (q) => q,
  ekWeakMap: () => app.DATA.eikenWeak,
  updateEikenHomeBadge: () => {},
  stopEikenTimer: () => {},
  getLocalDateStr: () => '2026-12-16',
  KUMON_UNITS: [],
  toast: () => {},
  nsSpeakSlow: () => {},
};

Object.assign(app, commonDeps, {
  ekPartLabel: () => '② 語順整序',
  svgEl: makeEl,
  getTodayStr: () => '2026-12-16',
  pickEnVoice: () => null,
  evaluatePronunciation: () => ({}),
  startMicCapture: () => {},
  showView: () => {},
  kmGoalProgress: () => ({}),
  kmIsUnitMastered: () => false,
  kmGetDueItems: () => [],
  startPlay: () => {},
  openKotobaFlow: () => {},
  openTenseMaster: () => {},
  openEikenMenuForTargetGrade: () => {},
  SpeechRecAPI: null,
});
const coreMod = sandbox.window.EigoFlowCoreModals.create(app);
app.p108BuildHiddenCoreBox = coreMod.p108BuildHiddenCoreBox;

const studyMod = sandbox.window.EigoFlowEikenStudy.create(app);
app.recordEikenAnswer = studyMod.recordEikenAnswerBase;

const runMod = sandbox.window.EigoFlowEikenRun.create(app);

// Apply fluency-growth wrapper (which previously appended duplicate ゆっくり聞く)
sandbox.window.EigoFlowFluencyGrowth.create(app);

const orderItem = {
  id: 'eo3_1',
  _part: 'order',
  ja: '彼がどこに住んでいるか知っていますか？',
  chunks: ['Do you', 'know', 'where', 'he', 'lives?'],
  ans: 'Do you know where he lives?',
  exp: '間接疑問文：where + 主語(he) + 動詞(lives)。',
};

app.EK = {
  kind: 'part',
  grade: '3',
  partKey: 'g3_weak_revenge',
  title: '🔥 英検3級 苦手リベンジ（4問）',
  queue: [orderItem, { ...orderItem, id: 'eo3_2' }],
  idx: 0,
  ok: 0,
  ng: 0,
  missed: [],
  answered: false,
};

runMod.loadEikenQuestionBase();

assert.equal(dom.ekNextStickyBar.hidden, true, 'Sticky next bar must be hidden before grading');
assert.equal(dom.btnEkNext.hidden, true, 'Next button must be hidden before grading');

const slots = dom.ekPlayBody.querySelector('.ek-order-slots');
const poolChips = dom.ekPlayBody.querySelectorAll('.ek-chip');
const actionRow = dom.ekPlayBody.querySelector('.ek-order-actions');
assert.ok(slots && poolChips.length === 5 && actionRow, 'Order UI elements must exist');
const [btnCheck, btnReset] = actionRow.children;
assert.equal(btnCheck.disabled, false);
assert.equal(btnReset.disabled, false);

// Pick all 5 chunks in correct order
const targetOrder = ['Do you', 'know', 'where', 'he', 'lives?'];
for (const word of targetOrder) {
  const chip = poolChips.find(c => c.textContent === word);
  assert.ok(chip, `Chip ${word} must exist`);
  chip.onclick();
}

// Grade
btnCheck.onclick();

assert.equal(app.EK.answered, true, 'Question must be marked answered');
assert.equal(slots.classList.contains('ek-order-locked'), true, 'Slots must get ek-order-locked class');
assert.equal(actionRow.classList.contains('ek-order-locked'), true, 'Action row must get ek-order-locked class');
assert.equal(btnCheck.disabled, true, 'Check button must be disabled after grading');
assert.equal(btnCheck.textContent, '✓ 採点済み', 'Check button must clearly indicate graded state');
assert.equal(btnCheck.classList.contains('ek-graded-done'), true);
assert.equal(btnReset.disabled, true, 'Reset button must be disabled after grading');
assert.equal(btnReset.classList.contains('ek-graded-done'), true);

for (const c of slots.children) {
  assert.equal(c.disabled, true, 'All picked chips in slots must be disabled after grading');
}
for (const c of poolChips) {
  assert.equal(c.disabled, true, 'All pool chips must be disabled after grading');
}

// Sticky next bar & button visible
assert.equal(dom.ekNextStickyBar.hidden, false, 'Sticky next bar must be visible after grading');
assert.equal(dom.btnEkNext.hidden, false, 'Next button must be visible after grading');

// Exactly 1 audio button & at most 1 diagram button in #ekExplainBox
const audioBtns = dom.ekExplainBox.querySelectorAll('[data-ek-audio-btn]');
const diagramBtns = dom.ekExplainBox.querySelectorAll('[data-ek-diagram-btn]');
const allSlowBtns = dom.ekExplainBox.querySelectorAll('button').filter(b => b.textContent.includes('ゆっくり聞く'));
assert.equal(audioBtns.length, 1, `Expected exactly 1 audio button in #ekExplainBox, got ${audioBtns.length}`);
assert.equal(allSlowBtns.length, 0, 'Duplicate ゆっくり聞く button must not be appended');
assert.equal(diagramBtns.length, 1, `Expected at most 1 diagram button in #ekExplainBox, got ${diagramBtns.length}`);

// Silent mode check: 0 audio buttons
soundOn = false;
app.EK.answered = false;
app.EK.idx = 1;
runMod.loadEikenQuestionBase();
const actionRow2 = dom.ekPlayBody.querySelector('.ek-order-actions');
const poolChips2 = dom.ekPlayBody.querySelectorAll('.ek-chip');
poolChips2.forEach(c => c.onclick());
actionRow2.children[0].onclick();
assert.equal(dom.ekExplainBox.querySelectorAll('[data-ek-audio-btn]').length, 0, 'Silent mode must render 0 audio buttons');

console.log('PASS: phase-220-order-post-answer-issue233');
