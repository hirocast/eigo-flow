import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const html = read('index.html');
const typingUi = read('js/core/app-typing-ui.js');
const focusHome = read('js/home/app-focus-home.js') + '\n' + read('js/home/app-focus-home-cards.js');
const diagClinicSrc = read('js/kumon/diag-runner.js') + '\n' + read('js/kumon/app-diag-clinic.js');
const placementSrc = read('js/kumon/placement-diag.js');
const coreBanksSrc = read('js/data/core-banks.js');
const eikenExtraSrc = read('js/data/eiken-extra.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// 1. Static wiring & version sync checks
assert.ok(html.includes('id="viewPlacementDiag"') && html.includes('id="p214DiagRoot"'), 'Full-screen viewPlacementDiag must exist in index.html');
assert.ok(typingUi.includes("'viewPlacementDiag'"), 'showView in js/core/app-typing-ui.js must include viewPlacementDiag');
assert.ok(!focusHome.includes("$('p9WelcomeBar').hidden = false"), 'Home menu diagnostic button must not rely on #p9WelcomeBar.hidden = false race');
assert.ok(focusHome.includes('診断を読み込めませんでした。もう一度お試しください'), 'Home menu diagnostic button must include error fallback message');
const swVer214 = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer214 = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1];
assert.ok(swVer214 && swVer214 === appVer214 && Number(swVer214) >= 172, `sw.js/app.js version parity >= v172 failed (sw=${swVer214}, app=${appVer214})`);

// 2. Minimal DOM mock for runtime simulation
class MockEl {
  constructor(tag, attrs = {}) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.attrs = {};
    this.children = [];
    this.hidden = false;
    this.disabled = false;
    this.id = '';
    this.className = '';
    this._text = '';
    this.listeners = {};
    this.classList = {
      _set: new Set(),
      add: (...cs) => cs.forEach((c) => this.classList._set.add(c)),
      toggle: (c, f) => (f === undefined ? (this.classList._set.has(c) ? this.classList._set.delete(c) : this.classList._set.add(c)) : (f ? this.classList._set.add(c) : this.classList._set.delete(c))),
      contains: (c) => this.classList._set.has(c)
    };
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'id') this.id = v;
      else if (k === 'class') { this.className = v; String(v).split(/\s+/).filter(Boolean).forEach((c) => this.classList.add(c)); }
      else if (k === 'onclick') this.onclick = v;
      else if (k === 'hidden') this.hidden = !!v;
      else this.attrs[k] = v;
    }
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  appendChild(ch) { if (ch != null) this.children.push(ch); return ch; }
  replaceChildren(...nodes) { this.children = nodes.filter((n) => n != null); }
  focus() {}
  click() {
    if (typeof this.onclick === 'function') this.onclick();
    (this.listeners.click || []).forEach((fn) => fn());
  }
  get textContent() {
    if (this.children.length === 0) return this._text;
    return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join(' ');
  }
  set textContent(v) { this._text = String(v ?? ''); this.children = []; }
}

function findAll(node, pred, out = []) {
  if (!node || typeof node === 'string') return out;
  if (pred(node)) out.push(node);
  for (const ch of node.children || []) findAll(ch, pred, out);
  return out;
}

const el = (tag, attrs, ...kids) => {
  const node = new MockEl(tag, attrs);
  for (const k of kids.flat()) {
    if (k == null || k === false) continue;
    if (typeof k === 'string' || typeof k === 'number') {
      if (node.children.length === 0 && !node._text) node._text = String(k);
      else node.appendChild(String(k));
    } else {
      node.appendChild(k);
    }
  }
  return node;
};

const storage = new Map();
const localStorageMock = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k)
};

const viewHome = new MockEl('section', { id: 'viewHome' });
const viewPlacementDiag = new MockEl('section', { id: 'viewPlacementDiag', hidden: true });
const p214DiagRoot = new MockEl('div', { id: 'p214DiagRoot' });
const p9WelcomeBar = new MockEl('div', { id: 'p9WelcomeBar', hidden: true });
const byId = { viewHome, viewPlacementDiag, p214DiagRoot, p9WelcomeBar };
const toasts = [];
let activeView = 'viewHome';

const sandbox = {
  EIGO_FLOW_FLUENCY_DATA: { P11_LISTEN: { '5': [], '4': [], '3': [] }, P11_EXTRA_EIKEN: { '5': [], '4': [], '3': [] }, P11_EXTRA_READING: { '5': [], '4': [], '3': [] }, P11_EXTRA_WRITING: [] },
  EIGO_FLOW_EIKEN_EXTRA: { p11Listen: { '5': [], '4': [], '3': [] }, p11Writing3: [] },
  window: {},
  globalThis: {},
  localStorage: localStorageMock,
  setTimeout: (fn) => fn(),
  console,
  Date,
  Math,
  Number,
  String,
  Array,
  Object,
  JSON,
  Set
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(coreBanksSrc, sandbox);
vm.runInContext(eikenExtraSrc, sandbox);
vm.runInContext(placementSrc, sandbox);
vm.runInContext(diagClinicSrc, sandbox);

const ks = { targetGrade: '5', p89DiagRecentIds: [] };
const appMock = {
  $: (id) => byId[id] || null,
  el,
  getLocalDateStr: () => '2026-12-16',
  todayKey: () => '2026-12-16',
  getTodayStr: () => '2026-12-16',
  sfx: { tap() {}, ok() {}, nudge() {} },
  saveData: () => {},
  toast: (m) => toasts.push(m),
  showView: (v) => {
    activeView = v;
    viewHome.hidden = v !== 'viewHome';
    viewPlacementDiag.hidden = v !== 'viewPlacementDiag';
  },
  kmState: () => ks,
  kmGoalProgress: () => ({ totalPct: 0 }),
  ekWeakMap: () => ({}),
  updateTodayBestCard: () => {},
  renderHome: () => {},
  renderGrade3SprintCard: () => {},
  wrapFn: () => {},
  DATA: { settings: {} },
  EIKEN_EXAM_DATA: sandbox.EIGO_FLOW_EIKEN_DATA
};

const mod = sandbox.EigoFlowDiagClinic.create(appMock);

// 3. Launch -> pre-start screen in full-screen view
mod.p9LaunchDiag(p214DiagRoot);
assert.equal(activeView, 'viewPlacementDiag', 'Launching diagnostic must switch to full-screen viewPlacementDiag');
assert.equal(viewPlacementDiag.hidden, false, 'viewPlacementDiag must be visible');
assert.ok(p214DiagRoot.textContent.includes('精密レベル診断（12問・約3分）'), 'Pre-start screen must show title and duration');
assert.ok(p214DiagRoot.textContent.includes('診断をはじめる ▶'), 'Pre-start screen must show single primary CTA');
assert.ok(p214DiagRoot.textContent.includes('あとで'), 'Pre-start screen must show secondary later button');

// 4. Start -> answer 3 questions -> pause -> verify draft saved
const startBtn = findAll(p214DiagRoot, (n) => n.id === 'btnDiagStartNow')[0];
assert.ok(startBtn, 'Start button must exist');
startBtn.click();

for (let i = 0; i < 3; i++) {
  assert.ok(p214DiagRoot.textContent.includes(`${i + 1}/12`), `Progress ${i + 1}/12 must be shown`);
  const optWrap = findAll(p214DiagRoot, (n) => n.classList.contains('p9-diag-opts'))[0];
  optWrap.children[0].click();
  const nextBtn = findAll(p214DiagRoot, (n) => n.classList.contains('p88-next-btn'))[0];
  assert.ok(nextBtn, 'Next button must appear after answering');
  nextBtn.click();
}

const pauseBtn = findAll(p214DiagRoot, (n) => n.id === 'btnDiagPauseHome')[0];
assert.ok(pauseBtn, 'Pause button must be visible during diagnostic');
pauseBtn.click();
assert.equal(activeView, 'viewHome', 'Pausing must return to viewHome');

const draftSummary = sandbox.EigoFlowDiagClinic.getDiagDraftSummary();
assert.equal(draftSummary && draftSummary.answered, 3, 'Draft summary must record 3 answered');
assert.equal(draftSummary && draftSummary.totalQ, 12, 'Draft summary must record totalQ 12');

// 5. Re-open -> shows resume CTA -> finish remaining 9 -> result screen + draft cleared
mod.p9LaunchDiag(p214DiagRoot);
assert.ok(p214DiagRoot.textContent.includes('続きから再開（4問目から') && p214DiagRoot.textContent.includes('3/12回答済'), 'Re-opening after pause must offer resume from question 4 (3/12 answered)');
findAll(p214DiagRoot, (n) => n.id === 'btnDiagStartNow')[0].click();

for (let i = 3; i < 12; i++) {
  const optWrap = findAll(p214DiagRoot, (n) => n.classList.contains('p9-diag-opts'))[0];
  optWrap.children[0].click();
  const nextBtn = findAll(p214DiagRoot, (n) => n.classList.contains('p88-next-btn'))[0];
  nextBtn.click();
}

assert.ok(p214DiagRoot.textContent.includes('おすすめに反映しました:'), 'Result screen must clearly state what was applied to recommendations');
assert.ok(p214DiagRoot.textContent.includes('おすすめの練習をはじめる ▶'), 'Result screen must provide single primary CTA');
assert.equal(sandbox.EigoFlowDiagClinic.getDiagDraftSummary(), null, 'Completed diagnostic must clear saved draft');

// 6. Error fallback when placement engine is missing
const savedEngine = sandbox.EigoFlowPlacement;
sandbox.EigoFlowPlacement = null;
mod.p9LaunchDiag(p214DiagRoot);
assert.ok(p214DiagRoot.textContent.includes('診断を読み込めませんでした。もう一度お試しください'), 'Missing engine must render explicit error message');
assert.ok(toasts.some((t) => t.includes('診断を読み込めませんでした')), 'Missing engine must also notify via toast');
sandbox.EigoFlowPlacement = savedEngine;

console.log('PASS: Phase 214 full-screen placement diagnostic, pause/resume, recommendation summary & error fallback (Issue #217) verified');
