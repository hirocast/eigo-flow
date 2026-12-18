import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const css = fs.readFileSync('css/styles.css', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const eikenCore = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');
const dialogs = fs.readFileSync('js/home/app-dialogs.js', 'utf8');
const growthSrc = (fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8') + '\n' + fs.readFileSync('js/fluency/fluency-weak-box.js', 'utf8'));
const entrySrc = fs.readFileSync('js/home/entry-hubs.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// Version parity >= v367
const swV = swSrc.match(/eigo-flow-v(\d+)/);
const appV = appSrc.match(/eigo-flow-v(\d+)|APP_VER\s*=\s*['"]v(\d+)['"]|['"]v(\d+)['"]/);
assert.ok(swV && appV && swV[1] === (appV[1] || appV[2] || appV[3]) && Number(swV[1]) >= 367, `version parity >= v367 (sw=${swV?.[1]}, app=${appV?.[1]})`);

// #762: Phrase wrapping on format selection, history modal, growth hub + nowrap units & mode cells
assert.ok(css.includes('#viewEiken .eiken-part-btn') && css.includes('#dlgHistory .ek-bd-card'), '#762: auto-phrase covers format selection and history modal');
assert.ok(css.includes('.nw-unit') && css.includes('white-space: nowrap'), '#762: .nw-unit keeps number+unit intact');
assert.ok(css.includes('#dlgHistory td.p762-hist-mode-cell'), '#762: history mode cell prevents mid-word grade/mode wrap');
assert.ok(eikenCore.includes("class: 'nw-unit'"), '#762: format selection descriptions wrap numeric+unit tokens');
assert.ok(dialogs.includes('p762-hist-mode-cell'), '#762: history table applies p762-hist-mode-cell');

// Minimal DOM helper for behavioral tests
function mkEl(tag) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: '',
    className: '',
    style: {},
    attrs: {},
    children: [],
    parentNode: null,
    _text: '',
    listeners: {},
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k === 'id') this.id = String(v);
      if (k === 'class') this.className = String(v);
    },
    getAttribute(k) { return this.attrs[k] ?? null; },
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this._text + this.children.map(c => c.textContent).join('');
    },
    set textContent(v) { this._text = String(v); this.children = []; },
    appendChild(c) {
      if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); }
      return c;
    },
    insertBefore(c, ref) {
      if (!c) return c;
      c.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, c);
      else this.children.push(c);
      return c;
    },
    removeChild(c) {
      const idx = this.children.indexOf(c);
      if (idx >= 0) this.children.splice(idx, 1);
      return c;
    },
    replaceChildren(...args) {
      this.children = [];
      this._text = '';
      for (const a of args) {
        if (a == null || a === false) continue;
        if (typeof a === 'string' || typeof a === 'number') this.children.push({ tagName: '#TEXT', textContent: String(a), children: [] });
        else this.appendChild(a);
      }
    },
    get firstChild() { return this.children[0] || null; },
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    querySelector(sel) {
      const all = [];
      const walk = (n) => {
        for (const ch of (n.children || [])) {
          all.push(ch);
          walk(ch);
        }
      };
      walk(this);
      if (sel.includes('data-entry-hub="vocab-bank"')) return all.find(n => n.attrs && n.attrs['data-entry-hub'] === 'vocab-bank') || null;
      if (sel.includes('data-entry-hub="vocab"')) return all.find(n => n.attrs && n.attrs['data-entry-hub'] === 'vocab') || null;
      if (sel.includes('.p639-vocab-role-guide')) return all.find(n => String(n.className || '').includes('p639-vocab-role-guide')) || null;
      return null;
    }
  };
  return node;
}

function elHelper(tag, attrs, ...children) {
  const n = mkEl(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'onclick' && typeof v === 'function') n.addEventListener('click', v);
      else if (k === 'class') n.className = String(v);
      else if (k === 'style') n.attrs.style = String(v);
      else n.setAttribute(k, v);
    }
  }
  for (const c of children) {
    if (c == null || c === false) continue;
    if (typeof c === 'string' || typeof c === 'number') n.children.push({ tagName: '#TEXT', textContent: String(c), children: [] });
    else n.appendChild(c);
  }
  return n;
}

function findAll(root, pred, out = []) {
  if (!root) return out;
  if (pred(root)) out.push(root);
  for (const ch of (root.children || [])) findAll(ch, pred, out);
  return out;
}

// #763: Growth Dashboard behavioral checks
assert.ok(!html.includes('id="p5CefrNowBadge">現在：CEFR'), '#763: Growth Hub header badge removes CEFR jargon');
assert.ok(!growthSrc.includes('別集計・内訳'), '#763: Growth Hub revenge card avoids 別集計 jargon');

const nodes = {
  p5CefrNowBadge: mkEl('span'),
  p5StatGrid: mkEl('div'),
  p5ChartBox: mkEl('div'),
  p5CefrList: mkEl('div'),
  p5AdvDrillBox: mkEl('div'),
  p6CustomWrap: mkEl('div'),
  p8DiagWrap: mkEl('div')
};

const todayStr = '2026-12-18';
const ks = {
  targetGrade: '5',
  fluencySolved: { f1: true },
  tenseSolved: { t1: true },
  weak: { w1: 1, w2: 2, w3: 1 },
  dailyHistory: { [todayStr]: 20 },
  dailyPrintHistory: { [todayStr]: 5 },
  mistakeLogs: [
    { unitId: 'ev5_1', grade: '5', target: 'apple', ja: 'りんご', at: 1 },
    { unitId: 'ev5_2', grade: '5', target: 'book', ja: '本', at: 2 },
    { unitId: 'ev5_3', grade: '5', target: 'cat', ja: '猫', at: 3 },
    { unitId: 'ev5_1', grade: '5', target: 'apple', ja: 'りんご', at: 4 }
  ]
};
let dailyDone = 5;
const sandbox = {
  window: {},
  document: { getElementById: (id) => nodes[id] || null, createElement: mkEl, createTextNode: (t) => ({ tagName: '#TEXT', textContent: String(t), children: [] }) },
  location: { search: '' },
  Date, Math, Object, Array, Number, String, Set, Map, RegExp, JSON,
  setTimeout: () => 0, clearTimeout: () => {}
};
sandbox.window = sandbox;
sandbox.window.EigoFlowMasteryLedger = {
  computeGradeLedger: (_k, g) => ({ eikenCoveragePct: g === '3' ? 54 : (g === '4' ? 2 : 27) })
};
sandbox.window.EigoFlowHomeUx = { computePerfectMasteryPrintPlan: () => ({ overallPct: 27 }) };
vm.runInNewContext(growthSrc, sandbox);

const wraps = {};
const appMock = {
  $: (id) => nodes[id] || null,
  el: elHelper,
  DATA: { stats: { todayCount: 20, totalAnswered: 100 } },
  data: { settings: { dailyPrintGoal: 5 }, stats: { todayCount: 20, totalAnswered: 100 } },
  EIKEN_EXAM_DATA: { '5': { vocab: [], order: [], listening: [], reading: [] } },
  FL_FLASH_ITEMS: [], FL_SHADOW_ITEMS: [], FL_CONV_ITEMS: [], P5_ROLEPLAY_SCENARIOS: [],
  kmState: () => ks,
  kmGoalProgress: (g) => ({ totalPct: g === '3' ? 54 : (g === '4' ? 2 : 27) }),
  ekWeakMap: () => ({ ev5_1: 1, ev5_2: 1, ev5_3: 1 }),
  getTodayStr: () => todayStr, getLocalDateStr: (d) => d.toISOString().slice(0, 10),
  p116GetDailyPrintStats: () => ({ done: dailyDone, goal: 5 }),
  sfx: { tap() {}, ok() {}, ng() {} },
  saveData: () => {},
  showView: () => {},
  renderHome: () => {},
  wrapFn: (name, fn) => {
    const prev = wraps[name] || (() => {});
    wraps[name] = fn(prev);
  }
};
const fg = sandbox.window.EigoFlowFluencyGrowth.create(appMock);
appMock.renderGrowthHub = () => { fg.renderGrowthHubBase(); if (wraps.renderGrowthHub) wraps.renderGrowthHub(); };
appMock.renderGrowthHub();

assert.equal(nodes.p5CefrNowBadge.textContent, '現在：英検5級に挑戦中', '#763: badge shows active grade cleanly');
assert.ok(nodes.p5StatGrid.textContent.includes('英語で即答できた数') && !nodes.p5StatGrid.textContent.includes('ペラペラ習得'), '#763: stat card avoids ペラペラ習得 jargon');
const otherDet = findAll(nodes.p5CefrList, n => n.id === 'p763OtherGradesDetails')[0];
assert.ok(otherDet && otherDet.tagName === 'DETAILS', '#763: non-active grades are folded into #p763OtherGradesDetails');
assert.ok(otherDet.textContent.includes('以前ほかの級（3級など）を先に解いた履歴があると'), '#763: folded details explains grade coverage reversal');

// Goal-met state: revenge button demoted to soft + 任意, duplicate 3問 collapsed, full breakdown shown
const customTxt = nodes.p6CustomWrap.textContent;
assert.ok(customTxt.includes('今日のリベンジ 3問') && !customTxt.includes('3問（苦手の残り全体 3問）'), `#763: collapses duplicate 3問 count: ${customTxt}`);
assert.ok(customTxt.includes('いま残る本番苦手 3問') && customTxt.includes('過去の間違い記録 4件') && customTxt.includes('基礎カードの要復習 3問'), `#763: shows clear 1-line breakdown: ${customTxt}`);
const goalMetBtn = findAll(nodes.p6CustomWrap, n => n.tagName === 'BUTTON' && n.textContent.includes('リベンジ開始'))[0];
assert.ok(goalMetBtn && goalMetBtn.className.includes('soft') && goalMetBtn.textContent.includes('任意'), '#763: goal-met revenge CTA is demoted to soft + 任意');

// Goal-not-met state: revenge button stays primary
dailyDone = 2;
appMock.renderGrowthHub();
const activeBtn = findAll(nodes.p6CustomWrap, n => n.tagName === 'BUTTON' && n.textContent.includes('リベンジ開始'))[0];
assert.ok(activeBtn && activeBtn.className.includes('primary') && !activeBtn.textContent.includes('任意'), '#763: goal-not-met revenge CTA stays primary');

// #764: Full vocab bank top menu wraps identically to vocab training bar (all 8 items visible without horizontal scroll)
const kfLobby = mkEl('div'); kfLobby.id = 'kfLobby';
const g5TabVocab = mkEl('div'); g5TabVocab.id = 'g5TabVocab';
const entrySandbox = {
  window: {},
  document: {
    getElementById: (id) => (id === 'kfLobby' ? kfLobby : (id === 'g5TabVocab' ? g5TabVocab : null)),
    createElement: mkEl,
    createTextNode: (t) => ({ tagName: "#TEXT", textContent: String(t), children: [] })
  },
  history: { replaceState() {} },
  location: { pathname: '/', search: '' }
};
entrySandbox.window = entrySandbox;
vm.runInNewContext(entrySrc, entrySandbox);
entrySandbox.window.EigoFlowEntryHubs.renderHubBars({ vocab: 'stages' });

const vocabBar = kfLobby.querySelector('.entry-hub-bar[data-entry-hub="vocab"]');
const bankBar = g5TabVocab.querySelector('.entry-hub-bar[data-entry-hub="vocab-bank"]');
assert.ok(vocabBar && bankBar, '#764: both vocab bars render');
assert.notEqual(bankBar.style.flexWrap, 'nowrap', '#764: vocab-bank bar must not force nowrap');
assert.notEqual(bankBar.style.overflowX, 'auto', '#764: vocab-bank bar must not hide items behind horizontal scroll');
assert.equal(bankBar.style.flexWrap, 'wrap', '#764: vocab-bank bar explicitly wraps');
assert.ok(bankBar.textContent.includes('絵を見て英単語') && bankBar.textContent.includes('ごほうび図鑑'), '#764: vocab-bank bar exposes picture vocab and reward gallery');

console.log('phase-422-ux-polish-issue762-763-764 PASS');
