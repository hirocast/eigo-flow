import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = process.cwd();
const coreSrc = fs.readFileSync(`${root}/js/eiken/app-eiken-core.js`, 'utf8');
const planSrc = fs.readFileSync(`${root}/js/home/focus-home-plan.js`, 'utf8');
const swSrc = fs.readFileSync(`${root}/sw.js`, 'utf8');
const appSrc = fs.readFileSync(`${root}/js/app.js`, 'utf8');

function mkNode(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: attrs && attrs.id ? attrs.id : '',
    className: attrs && attrs.class ? attrs.class : '',
    hidden: false,
    dataset: {},
    style: {},
    children: [],
    parentNode: null,
    classList: { toggle() {}, add() {}, remove() {} },
    appendChild(c) {
      if (c == null) return c;
      if (typeof c === 'string') {
        this.children.push({ textContent: c });
      } else {
        c.parentNode = this;
        this.children.push(c);
      }
      return c;
    },
    replaceChildren(...args) {
      this.children = [];
      for (const a of args) {
        if (a == null) continue;
        this.appendChild(a);
      }
    },
    remove() {},
    querySelectorAll() { return []; },
    get textContent() {
      if (this._text !== undefined) return this._text;
      return this.children.map(c => c.textContent || '').join('');
    },
    set textContent(v) {
      this._text = String(v);
      this.children = [];
    }
  };
  for (const c of children) {
    if (c != null) node.appendChild(c);
  }
  return node;
}

// 1. Behavioral test for app-eiken-core.js renderEikenMenuBase across grades 5, 4, 3
const ids = {};
const getEl = (id) => {
  if (!ids[id]) ids[id] = mkNode('div', { id });
  return ids[id];
};
const sandbox1 = {
  window: { __EIGO_FLOW_READONLY__: true },
  document: {
    querySelectorAll: () => [],
    getElementById: getEl
  },
  console,
  setTimeout,
  clearTimeout,
  Date,
  Math,
  Number,
  Array,
  Object,
  Set,
  Map,
  RegExp,
  JSON,
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} }
};
sandbox1.globalThis = sandbox1;
vm.runInNewContext(coreSrc, sandbox1);

const weakMap = { ev5_1: 2, ev4_1: 1, ev3_1: 3 };
const mockApp = {
  ekGrade: '3',
  EIKEN_EXAM_DATA: {
    '5': { vocab: [{ id: 'ev5_1' }], order: [], reading: [], listening: [], speaking: [] },
    '4': { vocab: [{ id: 'ev4_1' }], order: [], reading: [], listening: [], speaking: [] },
    '3': { vocab: [{ id: 'ev3_1' }], order: [], reading: [], listening: [], writing: [{ id: 'ew3_1' }] }
  },
  DATA: { settings: {} },
  $: getEl,
  el: mkNode,
  sfx: { tap() {} },
  toast() {},
  saveData() {},
  showView() {},
  kmState: () => ({ targetGrade: '3', eikenWeak: weakMap, eikenPassed: {}, eikenSolved: {}, mockBest: {} }),
  getLocalDateStr: () => '2026-12-22',
  openEikenStage() {},
  startEikenWritingInterview() {},
  startEikenSpeaking() {}
};

const coreApi = sandbox1.window.EigoFlowEikenCore.create(mockApp);
for (const g of ['5', '4', '3']) {
  mockApp.ekGrade = g;
  coreApi.renderEikenMenuBase();
  const recText = getEl('ekTodayRecBox').textContent;
  const weakBtnText = getEl('btnEkWeakDrill').textContent;
  assert.ok(!/undefined|NaN|null|\[object Object\]/.test(recText), `grade ${g} recBox leaked: ${recText}`);
  assert.ok(!/undefined|NaN|null|\[object Object\]/.test(weakBtnText), `grade ${g} weakBtn leaked: ${weakBtnText}`);
  assert.match(recText, /苦手リベンジ（3問）/, `grade ${g} recBox should show real count 3問: ${recText}`);
  assert.match(weakBtnText, /苦手リベンジ（3問/, `grade ${g} weakBtn should show real count: ${weakBtnText}`);
}

// 2. Behavioral test for focus-home-plan.js when total/done/sheetCount are missing or undefined
const sandbox2 = {
  window: {
    _p259: { buildWeakRevengeQueue: () => ({ queue: [{ id: 'ev4_1' }] }) },
    EigoFlowCoreUiData: {
      FOCUS_META_G_TPL: {
        vocab: { title: '{tg}級 単語（{n}問）', desc: '説明', cta: '開始' }
      }
    }
  },
  console,
  Math,
  Number,
  Array,
  Object,
  String
};
sandbox2.globalThis = sandbox2;
vm.runInNewContext(planSrc, sandbox2);
const planApi = sandbox2.window.EigoFlowFocusHomePlan.create({
  kmState: () => ({ targetGrade: '4' })
});

const planWithUndef = planApi.p85ComputeFocusPlan({
  tg: '4',
  silent: false,
  todayPrintDone: 0,
  g54Breakdown: {
    domains: [{ id: 'vocab', label: '短文・会話4択', done: undefined, total: undefined, unit: '問' }],
    completedDomains: 0,
    totalDomains: 5,
    weakCount: 0
  },
  pm: {},
  actions: { gPartBatch() {}, gWeakRevenge() {}, gMock() {}, gVocabAuto() {} }
});
const serialized = JSON.stringify(planWithUndef);
assert.ok(!/undefined|NaN|null/.test(serialized), `focus-home-plan leaked non-finite text: ${serialized}`);

// 3. Version sync check (sw.js & js/app.js >= v549)
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 549 && swVer === appVer, `version mismatch: sw=v${swVer}, app=v${appVer}`);

console.log('phase-611-fix-186-194-197-no-undefined-counts: OK');
