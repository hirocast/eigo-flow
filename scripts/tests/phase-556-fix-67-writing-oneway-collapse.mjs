import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

const outSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-output.js'), 'utf8');

function makeNode(tag, attrs) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    attrs: Object.assign({}, attrs || {}),
    children: [],
    className: (attrs && attrs.class) || '',
    id: (attrs && attrs.id) || '',
    hidden: !!(attrs && attrs.hidden),
    value: '',
    listeners: {},
    parentNode: null,
    classList: { toggle() {}, add() {}, remove() {} },
    get textContent() {
      return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) {
      this.children = [String(v)];
    },
    append(...items) {
      for (const it of items.flat()) {
        if (it === null || it === undefined || it === false) continue;
        if (typeof it === 'object') it.parentNode = this;
        this.children.push(it);
      }
    },
    appendChild(it) {
      this.append(it);
      return it;
    },
    replaceChildren(...items) {
      this.children = [];
      this.append(...items);
    },
    addEventListener(type, fn) {
      this.listeners[type] = this.listeners[type] || [];
      this.listeners[type].push(fn);
    },
    dispatchEvent(ev) {
      for (const fn of this.listeners[ev.type] || []) fn(ev);
    },
    click() {
      if (this.attrs.onclick) this.attrs.onclick();
    },
    findAll(pred) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (pred(n)) out.push(n);
        for (const c of n.children || []) walk(c);
      };
      walk(this);
      return out;
    }
  };
  return node;
}

const byId = {
  ekMenuWrap: makeNode('DIV', { id: 'ekMenuWrap' }),
  ekStageWrap: makeNode('DIV', { id: 'ekStageWrap' }),
  ekResultWrap: makeNode('DIV', { id: 'ekResultWrap' }),
  ekPartBadge: makeNode('SPAN', { id: 'ekPartBadge' }),
  ekProgBadge: makeNode('SPAN', { id: 'ekProgBadge' }),
  ekExplainBox: makeNode('DIV', { id: 'ekExplainBox' }),
  btnEkNext: makeNode('BUTTON', { id: 'btnEkNext' }),
  ekPlayBody: makeNode('DIV', { id: 'ekPlayBody' })
};

const el = (tag, attrs, ...children) => {
  const n = makeNode(tag, attrs);
  n.append(...children);
  return n;
};

const sandbox = {
  window: null,
  document: { getElementById: (id) => byId[id] || null },
  localStorage: { getItem: () => null, setItem: () => {} },
  Event: function (type) { this.type = type; },
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(outSrc, sandbox);

const kmObj = { writingMastered: { w1: true } };
const appObj = {
  $: (id) => byId[id] || null,
  el,
  EIKEN_EXAM_DATA: {
    '3': {
      writing: [
        { id: 'w1', type: 'opinion', prompt: 'Do you like summer?', keywords: ['first', 'second'] },
        { id: 'w2', type: 'email', prompt: 'Reply to Tom.', emailFrom: 'Tom', emailSubject: 'Hi', emailBody: 'How are you?', keywords: ['thank', 'soon'] }
      ],
      interviewCards: [{ shortTitle: 'Card1', passage: 'Hello.' }]
    }
  },
  saveData: () => {},
  sfx: { tap() {}, ok() {}, ng() {} },
  soundAllowed: () => false,
  speakNow: () => {},
  evaluatePronunciation: () => ({ pct: 100, hit: 1, total: 1, details: [] }),
  startMicCapture: () => {},
  runLocalPrecisionCheck: () => [],
  runOnlineLanguageToolCheck: async () => ({ matches: [] }),
  runGeminiWritingGrader: async () => '',
  toast: () => {},
  kmState: () => kmObj,
  ekPassedMap: () => ({}),
  ekGradeLabel: (g) => `${g}級`,
  nsSpeakSlow: () => {},
  p32AnalyzeWriting: () => ({ issues: [] })
};

const api = sandbox.EigoFlowEikenOutput.create(appObj);
api.startEikenWritingInterviewBase('3', 'writing', {});

const body = byId.ekPlayBody;
// 1. Auto-selects first unmastered prompt (w2) as today's 1 prompt
assert.equal(sandbox.window._p60CurrentWritingItem.id, 'w2', 'auto-selects unmastered prompt w2');

// 2. Options (tabs, filters, problem list, exam mode) are collapsed inside #p556WritingOptionsAccordion
const optDetails = body.findAll((n) => n.id === 'p556WritingOptionsAccordion')[0];
assert.ok(optDetails && optDetails.tagName === 'DETAILS', '#p556WritingOptionsAccordion is a <details>');
assert.ok(!optDetails.attrs.open, '#p556WritingOptionsAccordion is collapsed by default');
assert.ok(optDetails.textContent.includes('二次面接シミュレーター'), 'tab switcher lives inside collapsed options');
assert.ok(optDetails.textContent.includes('意見論述') && optDetails.textContent.includes('Eメール'), 'filter buttons live inside collapsed options');
assert.ok(optDetails.textContent.includes('本番モード'), 'exam mode toggle lives inside collapsed options');

// 3. Direct top-level children follow prompt -> hint -> input -> grade -> collapsed options (no top-level tab/filter/toolbar)
const topIds = body.children.map((c) => c.id || c.className || c.tagName);
const promptIdx = body.children.findIndex((c) => String(c.className || '').includes('ek-q-box'));
const hintIdx = body.children.findIndex((c) => String(c.className || '').includes('p309-writing-hint'));
const inputIdx = body.children.findIndex((c) => c.tagName === 'TEXTAREA' || String(c.className || '').includes('p65-email-frame'));
const optIdx = body.children.findIndex((c) => c.id === 'p556WritingOptionsAccordion');
assert.ok(promptIdx >= 0 && hintIdx > promptIdx && inputIdx > hintIdx && optIdx > inputIdx, `expected prompt < hint < input < options, got: ${JSON.stringify(topIds)}`);

// 4. Template insertion button exists in only 1 place (no duplicate 満点テンプレートを挿入)
const tplBtns = body.findAll((n) => n.tagName === 'BUTTON' && (n.textContent.includes('テンプレートを挿入') || n.textContent.includes('この型を入力欄に入れる')));
assert.equal(tplBtns.length, 1, 'template insertion button is deduplicated to 1 place');

console.log('PASS phase-556-fix-67-writing-oneway-collapse');
