import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

// 1. Dynamic version parity check (>= v177)
const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 177, `Expected sw.js version >= 177, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) must match`);

// 2. CSS check: --border defined in :root / dark / cud, .ek-choice has explicit border + min-height >= 44px + disabled dimming
const css = read('css/styles.css');
assert.ok(css.includes('--border: #cfdcd2;'), ':root must define --border');
assert.ok(css.includes('--border: #2e4a46;'), 'dark mode must define --border');
assert.ok(css.includes('--border: #64748b;'), 'cud mode must define --border');
assert.ok(css.includes('.ek-choice {') && css.includes('min-height: 48px'), '.ek-choice must have >=44px tap height (48px)');
assert.ok(css.includes('.ek-choice:disabled:not(.ok):not(.ng)'), '.ek-choice must visually dim unselected disabled choices after grading');

// 3. Runtime VM test: recordEikenAnswerBase on wrong answer with linkedUnitTitle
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
      contains: (c) => classes.has(c),
    },
    get className() { return [...classes].join(' '); },
    set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach(x => classes.add(x)); },
    setAttribute(k, v) { attrMap[k] = String(v); },
    getAttribute(k) { return attrMap[k] ?? null; },
    appendChild(c) {
      if (c == null) return c;
      if (typeof c === 'string' || typeof c === 'number') this.textContent += String(c);
      else this.children.push(c);
      return c;
    },
    append(...xs) { xs.forEach(x => this.appendChild(x)); },
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.forEach(x => this.appendChild(x)); },
    addEventListener() {},
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const ch of (n.children || [])) {
          if ((sel.startsWith('.') && ch.classList.contains(sel.slice(1))) || ch.tagName.toLowerCase() === sel.toLowerCase()) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'style') node.style.cssText = v;
      else if (k === 'hidden') node.hidden = Boolean(v);
      else if (k === 'disabled') node.disabled = Boolean(v);
      else node.setAttribute(k, v);
    }
  }
  children.flat().forEach(c => { if (c != null) node.appendChild(c); });
  return node;
}

const dom = {
  ekOkCnt: makeEl('span'),
  ekNgCnt: makeEl('span'),
  ekExplainBox: makeEl('div'),
  btnEkNext: makeEl('button', { hidden: true }),
  ekNextStickyBar: makeEl('div', { hidden: true }),
};

const sandbox = { window: {}, document: { getElementById: (id) => dom[id] || null }, console, Date, Math, Set, Array, Object, String, Number, JSON };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext((read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js')), sandbox);

const kmStore = { targetGrade: '3', weak: {}, passed: {}, provisional: {}, scanned: {}, mistakeLogs: [], readingReadAloudDone: {}, eikenSolved: {}, slowMasterMap: {} };
const app = {
  EK: { kind: 'part', grade: '3', partKey: 'careless', title: 'ケアレスミス撲滅ドリル', queue: [{ id: 'c1' }, { id: 'c2' }], idx: 0, ok: 0, ng: 0, missed: [], answered: false },
  DATA: { settings: { silentMode: true }, eikenWeak: {} },
  $: (id) => dom[id] || null,
  el: makeEl,
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  soundAllowed: () => false,
  speakNow: () => {},
  saveData: () => {},
  applySettingsUI: () => {},
  renderHome: () => {},
  kmState: () => kmStore,
  kmRecordMistakeLog: () => {},
  kmRecordSrs: () => {},
  recordStudyActivity: () => {},
  p104RecordFsrs: () => ({ badge: '' }),
  p106BuildLeechRescueBox: () => null,
  p108BuildHiddenCoreBox: () => null,
  p98GetStdTimeMs: () => 15000,
  p90ShuffleChoiceQueue: (q) => q,
  ekWeakMap: () => app.DATA.eikenWeak,
  updateEikenHomeBadge: () => {},
  stopEikenTimer: () => {},
  getLocalDateStr: () => '2026-12-16',
  KUMON_UNITS: [
    { id: 'u3_5', grade: '3', title: 'Unit 3-5：間接疑問文・so〜that・重要熟語', grammar: [['good at', 'My father is good at playing tennis.', '得意']] }
  ],
};

const studyMod = sandbox.window.EigoFlowEikenStudy.create(app);
const item = {
  id: 'ec3_2',
  _part: 'vocab',
  q: 'My father is good (   ) playing tennis.',
  opts: ['in', 'at', 'on', 'for'],
  ans: 1,
  full: 'My father is good at playing tennis.',
  exp: 'be good at 〜ing で「〜が得意だ」。'
};

studyMod.recordEikenAnswerBase(item, false, item.exp, 'in');

function collectText(node) {
  let t = node.textContent || '';
  for (const ch of (node.children || [])) t += ' ' + collectText(ch);
  return t;
}
const explainText = collectText(dom.ekExplainBox);
assert.ok(!explainText.includes('公文ロード'), `Must not leak 公文ロード jargon: ${explainText}`);
assert.ok(!explainText.includes('Unit 3-5'), `Must not leak internal Unit ID: ${explainText}`);
assert.ok(!explainText.includes('自動連動'), `Must not leak 自動連動 jargon: ${explainText}`);
assert.ok(explainText.includes('間接疑問文・so〜that・重要熟語') && explainText.includes('次のおすすめ復習に追加しました'), `Expected learner-friendly review notice, got: ${explainText}`);

const lockinInput = dom.ekExplainBox.querySelector('.ek-lockin-input');
assert.ok(lockinInput, 'Lock-in typing input must still exist');
const ph = lockinInput.getAttribute('placeholder') || '';
assert.ok(!ph.includes('My father is good at playing tennis'), `Placeholder must NOT reveal full answer: ${ph}`);

console.log('PASS: phase-222-careless-drill-issue223');
