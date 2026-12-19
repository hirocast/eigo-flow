import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const coreSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-core.js'), 'utf8');

// 1. HTML structure: top recommendation box + collapsed <details> around #ekPartGrid
assert.ok(indexHtml.includes('id="ekTodayRecBox"'), 'index.html has #ekTodayRecBox');
assert.ok(
  indexHtml.includes('<details class="p555-ek-accordion" id="ekPartAccordion">') &&
  indexHtml.includes('📂 形式を選んで練習'),
  'index.html wraps #ekPartGrid inside collapsed <details id="ekPartAccordion">'
);
assert.ok(
  indexHtml.indexOf('id="ekTodayRecBox"') < indexHtml.indexOf('id="ekPartAccordion"') &&
  indexHtml.indexOf('id="ekPartAccordion"') < indexHtml.indexOf('id="ekPartGrid"') &&
  indexHtml.indexOf('id="ekPartGrid"') < indexHtml.indexOf('id="ekMockCard"'),
  'ordering is ekTodayRecBox -> ekPartAccordion(ekPartGrid) -> ekMockCard'
);

// 2. Runtime behavior in VM: single primary CTA at top, mock exam demoted to soft
function makeNode(tag, attrs) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    attrs: Object.assign({}, attrs || {}),
    children: [],
    className: (attrs && attrs.class) || '',
    id: (attrs && attrs.id) || '',
    hidden: false,
    dataset: {},
    classList: {
      toggle() {},
      add() {},
      remove() {}
    },
    get textContent() {
      return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
    },
    set textContent(v) {
      this.children = [String(v)];
    },
    replaceChildren(...items) {
      this.children = [];
      for (const it of items) {
        if (it === null || it === undefined || it === false) continue;
        this.children.push(it);
      }
    },
    appendChild(it) {
      if (it !== null && it !== undefined && it !== false) this.children.push(it);
      return it;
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

function runMenuScenario({ weakIds = [], passed = {} } = {}) {
  const byId = {
    ekMenuWrap: makeNode('DIV', { id: 'ekMenuWrap' }),
    ekStageWrap: makeNode('DIV', { id: 'ekStageWrap' }),
    ekResultWrap: makeNode('DIV', { id: 'ekResultWrap' }),
    btnEkWeakDrill: makeNode('BUTTON', { id: 'btnEkWeakDrill' }),
    ekTodayRecBox: makeNode('DIV', { id: 'ekTodayRecBox' }),
    ekPartGrid: makeNode('DIV', { id: 'ekPartGrid' }),
    ekMockCard: makeNode('DIV', { id: 'ekMockCard' })
  };
  const el = (tag, attrs, ...children) => {
    const n = makeNode(tag, attrs);
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) continue;
      n.appendChild(typeof c === 'object' ? c : String(c));
    }
    return n;
  };
  const sandbox = {
    window: null,
    document: {
      querySelectorAll: () => [],
      getElementById: (id) => byId[id] || null
    },
    localStorage: { getItem: () => null, setItem: () => {} },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(coreSrc, sandbox);

  const weakMap = {};
  for (const id of weakIds) weakMap[id] = 1;
  const kmObj = { eikenWeak: weakMap, eikenPassed: passed, eikenSolved: {}, mockBest: {} };
  const sampleExam = {
    vocab: [{ id: 'v1', q: 'I ___ a pen.', c: ['have', 'has', 'am', 'is'], a: 0 }],
    order: [{ id: 'o1', jp: 'test', words: ['I', 'am'], ans: 'I am' }],
    reading: [{ id: 'r1', title: 'P1', passage: 'Hello.', questions: [{ id: 'rq1', q: 'Q?', c: ['A', 'B'], a: 0 }] }],
    listening: [{ id: 'l1', script: 'Hi', q: 'Q?', c: ['A', 'B'], a: 0 }],
    speaking: [{ id: 's1', q: 'How are you?' }]
  };

  let started = null;
  const appObj = {
    $: (id) => byId[id] || null,
    el,
    ekGrade: '5',
    EIKEN_EXAM_DATA: { '5': sampleExam },
    startEikenSpeaking: () => { started = 'speaking'; },
    renderEikenMenu: () => {},
    sfx: { tap() {} },
    kmState: () => kmObj,
    showView: () => {},
    renderEikenStage: () => { started = 'stage'; }
  };
  const core = sandbox.EigoFlowEikenCore.create({
    ...appObj,
    app: appObj
  });

  core.renderEikenMenuBase();
  return { byId, getStarted: () => started };
}

// Case A: no weak items -> recommends first unpassed part with single primary button, mock button is soft
{
  const { byId } = runMenuScenario({ weakIds: [], passed: { '5_vocab': true } });
  const recBtns = byId.ekTodayRecBox.findAll((n) => n.tagName === 'BUTTON');
  assert.equal(recBtns.length, 1, 'ekTodayRecBox has exactly 1 CTA button');
  assert.ok(recBtns[0].className.includes('primary'), 'top CTA button is primary');
  assert.ok(recBtns[0].textContent.includes('▶ 今日の次はこれ：5級 語順整序'), 'recommends first unpassed part (order)');

  const mockPrimaryBtns = byId.ekMockCard.findAll((n) => n.tagName === 'BUTTON' && n.className.includes('primary'));
  assert.equal(mockPrimaryBtns.length, 0, 'mock exam card has 0 primary buttons when not paused');
  const mockSoftBtns = byId.ekMockCard.findAll((n) => n.tagName === 'BUTTON' && n.textContent.includes('通し模擬試験を開始'));
  assert.equal(mockSoftBtns.length, 1, 'mock exam start button still exists');
  assert.ok(mockSoftBtns[0].className.includes('soft'), 'mock exam start button is demoted to soft');
}

// Case B: weak items exist -> top CTA recommends 苦手リベンジ
{
  const { byId } = runMenuScenario({ weakIds: ['v1'], passed: {} });
  const recBtn = byId.ekTodayRecBox.findAll((n) => n.tagName === 'BUTTON')[0];
  assert.ok(recBtn.textContent.includes('▶ 今日の次はこれ：苦手リベンジ'), 'prioritizes weak revenge when weak items exist');
}

console.log('PASS phase-555-fix-72-eiken-menu-primary-cta-collapse');
