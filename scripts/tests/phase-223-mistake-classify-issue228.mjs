import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

// 1. Dynamic version parity check (>= v178)
const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 178, `Expected sw.js version >= 178, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) must match`);

function makeEl(tag, attrs, ...children) {
  const classes = new Set();
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    children: [],
    hidden: false,
    dataset: {},
    style: {},
    textContent: '',
    classList: {
      add: (...cs) => cs.forEach(c => String(c).split(/\s+/).filter(Boolean).forEach(x => classes.add(x))),
      toggle: (c, f) => { if (f) classes.add(c); else classes.delete(c); },
      contains: (c) => classes.has(c),
    },
    get className() { return [...classes].join(' '); },
    set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach(x => classes.add(x)); },
    appendChild(c) {
      if (c == null) return c;
      if (typeof c === 'string' || typeof c === 'number') this.textContent += String(c);
      else this.children.push(c);
      return c;
    },
    append(...xs) { xs.forEach(x => this.appendChild(x)); },
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.forEach(x => this.appendChild(x)); },
    addEventListener() {},
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'style') node.style.cssText = v;
      else if (k === 'hidden') node.hidden = Boolean(v);
      else node[k] = v;
    }
  }
  children.flat().forEach(c => { if (c != null) node.appendChild(c); });
  return node;
}

function collectText(node) {
  let t = node.textContent || '';
  for (const ch of (node.children || [])) t += ' ' + collectText(ch);
  return t;
}

const dom = {
  histSummaryGrid: makeEl('div'),
  histMistakeBanner: makeEl('div'),
  histTblHead: makeEl('tr'),
  histTblBody: makeEl('tbody'),
  p8DiagWrap: makeEl('div'),
};

const sandbox = {
  window: {},
  document: { getElementById: (id) => dom[id] || null, querySelectorAll: () => [] },
  console, Date, Math, Set, Array, Object, String, Number, JSON,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('js/kumon/app-kumon-core.js'), sandbox);
vm.runInContext(read('js/fluency/app-fluency-growth.js'), sandbox);

const kmStore = {
  targetGrade: '3',
  scanned: {},
  weak: {},
  passed: {},
  eikenSolved: {},
  mistakeStats: { major: 6, typo: 1 },
  mistakeLogs: [
    // Legacy localStorage records mislabeled as 'major'
    { at: Date.now(), mode: 'kotoba', grade: '5', ja: '考える', target: 'think', userAns: '(未入力（時間切れ）)', kind: 'major', label: '語順・語彙ミス' },
    { at: Date.now(), mode: 'kotoba', grade: '5', ja: '走る', target: 'run', userAns: '(未入力)', kind: 'major', label: '語順・語彙ミス' },
    { at: Date.now(), mode: 'kotoba', grade: '5', ja: '泳ぐ', target: 'swim', userAns: '', kind: 'major', label: '語順・語彙ミス' },
    { at: Date.now(), mode: 'kotoba', grade: '5', ja: '読む', target: 'read', userAns: '時間切れ', kind: 'major', label: '語順・語彙ミス' },
    { at: Date.now(), mode: 'kotoba', grade: '5', ja: '書く', target: 'write', userAns: '(未入力（時間切れ）)', kind: 'major', label: '語順・語彙ミス' },
    { at: Date.now(), mode: 'kotoba', grade: '5', ja: '女性', target: 'woman', userAns: 'womam', kind: 'major', label: '語順・語彙ミス' },
    { at: Date.now(), mode: 'kotoba', grade: '3', ja: '知られた', target: 'known', userAns: 'knwon', kind: 'typo', label: '1文字スペルミス' },
  ],
};

const app = {
  DATA: { kumon: kmStore, settings: {} },
  $: (id) => dom[id] || null,
  el: makeEl,
  svgEl: makeEl,
  cleanEn: (s) => String(s || '').trim(),
  kmNormalizeForEval: (s) => String(s || '').toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim(),
  kmState: () => kmStore,
  getLocalDateStr: () => '2026-12-16',
  getTodayStr: () => '2026-12-16',
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  saveData: () => {},
  soundAllowed: () => false,
  speakNow: () => {},
  pickEnVoice: () => null,
  evaluatePronunciation: () => ({}),
  startMicCapture: () => {},
  toast: () => {},
  showView: () => {},
  kmGoalProgress: () => ({}),
  kmIsUnitMastered: () => false,
  kmGetDueItems: () => [],
  KUMON_UNITS: [],
  ekWeakMap: () => ({}),
  startPlay: () => {},
  openKotobaFlow: () => {},
  openTenseMaster: () => {},
  openEikenMenuForTargetGrade: () => {},
  SpeechRecAPI: null,
  renderGrowthHub: () => {},
  wrapFn(name, factory) {
    if (typeof this[name] === 'function') this[name] = factory(this[name]);
  },
};

const coreMod = sandbox.window.EigoFlowKumonCore.create(app);
app.kmClassifyMistakeEntry = coreMod.kmClassifyMistakeEntry;
app.kmAnalyzeAnswerDiff = coreMod.kmAnalyzeAnswerDiff;
app.KM_MISTAKE_META = sandbox.window.EigoFlowKumonCore.KM_MISTAKE_META;

// Case A: timeout / unanswered must classify as 'timeout', never 'major'
const cTimeout = coreMod.kmClassifyMistakeEntry({ target: 'think', userAns: '(未入力（時間切れ）)', kind: 'major' });
assert.equal(cTimeout.kind, 'timeout', `Expected timeout, got ${cTimeout.kind}`);
assert.equal(coreMod.kmClassifyMistakeEntry({ target: 'think', userAns: '' }).kind, 'timeout');

// Case B: single-word 1-char substitution (woman -> womam) & transposition (known -> knwon) -> 'typo'
const cWoman = coreMod.kmClassifyMistakeEntry({ target: 'woman', userAns: 'womam', kind: 'major' });
assert.equal(cWoman.kind, 'typo', `Expected typo for woman->womam, got ${cWoman.kind}`);
const cKnown = coreMod.kmClassifyMistakeEntry({ target: 'known', userAns: 'knwon', kind: 'major' });
assert.equal(cKnown.kind, 'typo', `Expected typo for known->knwon, got ${cKnown.kind}`);

// Case C: word order error -> 'major'
const cOrder = coreMod.kmClassifyMistakeEntry({ target: 'Do you know where he lives', userAns: 'Do you know where does he live' });
assert.equal(cOrder.kind, 'major', `Expected major for word order error, got ${cOrder.kind}`);

// Case D: Diagnosis card (Growth Hub) reclassifies legacy logs accurately -> timeout 5, spell 2, NO grammar/語順整序 misdirection
sandbox.window.EigoFlowFluencyGrowth.create(app);
app.renderGrowthHub();
const diagTxt = collectText(dom.p8DiagWrap);
assert.ok(diagTxt.includes('未回答（時間切れ）（5件）'), `Expected timeout 5 in diagnosis card: ${diagTxt}`);
assert.ok(diagTxt.includes('スペル・つづり（1文字スペルミス）（2件）'), `Expected spell 2 in diagnosis card: ${diagTxt}`);
assert.ok(!diagTxt.includes('語順整序（④）'), `Must NOT misdirect to 語順整序（④） when 0 order errors: ${diagTxt}`);
assert.ok(diagTxt.includes('まずは制限時間を気にせず正確に'), `Expected timeout-specific advice: ${diagTxt}`);
assert.ok(diagTxt.includes('スペル道場で間違えた語を書いて覚えよう'), `Expected spell-specific advice: ${diagTxt}`);

// Existing localStorage records must remain intact (backward compatibility)
assert.equal(kmStore.mistakeLogs.length, 7, 'Must not delete legacy mistakeLogs');

console.log('PASS: phase-223-mistake-classify-issue228');
