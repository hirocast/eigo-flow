// Phase 732 regression test:
// Grade 4 (and other >10-item grades) listening format menu must default to 10-question batches
// and expose full-length practice (通し80問) as a separate explicit button.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const coreJs = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 657, 'sw/app versions must match and be >= v657');
assert.ok(Buffer.byteLength(coreJs, 'utf8') < 81920, 'js/eiken/app-eiken-core.js must stay < 80KiB');

function makeNode(tag, attrs = {}) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    attrs: { ...attrs },
    id: attrs.id || '',
    className: attrs.class || '',
    hidden: false,
    open: false,
    children: [],
    parentNode: null,
    style: {},
    dataset: {},
    _text: '',
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this._text + this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) {
      this._text = String(v ?? '');
      this.children = [];
    },
    appendChild(c) {
      if (c === null || c === undefined || c === false) return c;
      if (typeof c === 'object') c.parentNode = this;
      this.children.push(c);
      return c;
    },
    insertBefore(c, ref) {
      if (!c) return c;
      if (typeof c === 'object') c.parentNode = this;
      const i = this.children.indexOf(ref);
      if (i >= 0) this.children.splice(i, 0, c);
      else this.children.push(c);
      return c;
    },
    replaceChildren(...items) {
      this.children = [];
      this._text = '';
      for (const it of items) {
        if (it === null || it === undefined || it === false) continue;
        this.appendChild(it);
      }
    },
    remove() {
      if (this.parentNode) {
        const i = this.parentNode.children.indexOf(this);
        if (i >= 0) this.parentNode.children.splice(i, 1);
      }
    },
    click() {
      if (typeof this.attrs.onclick === 'function') this.attrs.onclick();
    }
  };
  return node;
}

const accordion = makeNode('DETAILS', { id: 'ekPartAccordion' });
const ekPartGrid = makeNode('DIV', { id: 'ekPartGrid' });
accordion.appendChild(ekPartGrid);

const byId = {
  ekMenuWrap: makeNode('DIV', { id: 'ekMenuWrap' }),
  ekStageWrap: makeNode('DIV', { id: 'ekStageWrap' }),
  ekResultWrap: makeNode('DIV', { id: 'ekResultWrap' }),
  btnEkWeakDrill: makeNode('BUTTON', { id: 'btnEkWeakDrill' }),
  ekTodayRecBox: makeNode('DIV', { id: 'ekTodayRecBox' }),
  ekPartGrid,
  ekMockCard: makeNode('DIV', { id: 'ekMockCard' })
};
const el = (tag, attrs, ...children) => {
  const n = makeNode(tag, attrs || {});
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    n.appendChild(typeof c === 'object' ? c : String(c));
  }
  return n;
};

const listening80 = Array.from({ length: 80 }, (_, i) => ({
  id: `el4_${i + 1}`,
  script: `Dialogue ${i + 1}`,
  q: `Question ${i + 1}?`,
  opts: ['A', 'B', 'C', 'D'],
  ans: 0
}));

const store = {};
const sandbox = {
  window: null,
  document: {
    querySelectorAll: () => [],
    getElementById: (id) => byId[id] || null
  },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  console, Date, Math, Set, Map, Array, Object, String, Number, Boolean
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(coreJs, sandbox);

const app = {
  ekGrade: '4',
  EK: null,
  DATA: { settings: { sound: true, g3ExamDate: '2027-01-15' } },
  EIKEN_EXAM_DATA: {
    '4': {
      vocab: [{ id: 'ev4_1', q: 'q1', opts: ['a', 'b', 'c', 'd'], ans: 0 }],
      order: [{ id: 'eo4_1', q: 'q1', words: ['a', 'b'], ans: 'a b' }],
      reading: [{ id: 'er4_1', passage: 'Hello world.', questions: [{ id: 'er4_1_1', q: 'q', opts: ['a', 'b'], ans: 0 }] }],
      listening: listening80,
      speaking: [{ id: 'es4_1', q: 'Hi?' }]
    }
  },
  renderEikenQuestion() {},
  startEikenSpeaking() {}
};

let startedEk = null;
const appArg = {
  ...app,
  $: (id) => byId[id] || null,
  el,
  sfx: { tap() {}, ok() {}, ng() {} },
  toast() {},
  kmState: () => ({ eikenPartMaster: {}, eikenSolved: {}, eikenWeak: {}, mockBest: {} }),
  saveData() {},
  soundAllowed: () => true,
  fmtMmSs: (s) => `${Math.floor(s / 60)}:00`,
  startEikenMock() {},
  showView() {},
  openEikenStage() { startedEk = appArg.EK; },
  renderEikenStage() {},
  loadEikenQuestion() {},
  stopEikenTimer() {}
};
const mod = sandbox.EigoFlowEikenCore.create(appArg);

mod.renderEikenMenuBase();

const btns = ekPartGrid.children.filter(c => c && c.tagName === 'BUTTON');
const defaultLisBtn = btns.find(b => b.textContent.includes('リスニングQ&A'));
const fullLisBtn = btns.find(b => b.textContent.includes('リスニング通し（全80問）'));

assert.ok(defaultLisBtn, 'Default listening button must be rendered');
assert.ok(defaultLisBtn.textContent.includes('1回10問'), 'Default listening button must show 1回10問 granularity');
assert.ok(!defaultLisBtn.textContent.includes('約32分'), 'Default listening button must not show 32-minute full-set duration');
assert.ok(fullLisBtn, 'Explicit full-set listening button (通し全80問) must be rendered separately');
assert.ok(fullLisBtn.textContent.includes('約32分'), 'Full-set listening button must display full duration 約32分');

// Clicking default listening button launches a 10-question session
defaultLisBtn.click();
assert.ok(startedEk && Array.isArray(startedEk.queue), 'Clicking default listening starts an Eiken session');
assert.equal(startedEk.partKey, 'listening', 'partKey must be listening');
assert.equal(startedEk.queue.length, 10, 'Default Grade 4 listening session must be 10 questions (not 80)');
assert.ok(startedEk.title.includes('今回10問'), 'Session title should clearly show 今回10問');

// Clicking explicit full-set button launches all 80 questions
fullLisBtn.click();
assert.equal(startedEk.partKey, 'listening', 'Full-set partKey must be listening');
assert.equal(startedEk.queue.length, 80, 'Explicit full-set listening button must launch all 80 questions');

console.log('PASS: phase-732-listening-10q-default');
