import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const cssSrc = fs.readFileSync('css/styles.css', 'utf8');
const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(swVer >= 592, `expected version >= 592, got ${swVer}`);

// 1. CSS guarantees bottom padding >= 100px and scroll-margin-top on .ek-explain
assert.match(cssSrc, /\.ek-explain\s*\{[^}]*padding:\s*12px 14px 108px/, '.ek-explain must reserve 108px bottom padding above sticky next bar');
assert.match(cssSrc, /\.ek-explain\s*\{[^}]*scroll-margin-top:\s*72px/, '.ek-explain must set scroll-margin-top for sticky header clearance');

// 2. Runtime behavior: answering a normal vocab wrong answer scrolls #ekExplainBox into view (block: 'start') and applies clearance styles
const scrollCalls = [];
const focusCalls = [];
const makeNode = (id) => ({
  id: id || '',
  hidden: true,
  disabled: false,
  textContent: '',
  style: {},
  dataset: {},
  children: [],
  classList: { add() {}, remove() {}, toggle() {} },
  replaceChildren(...args) { this.children = args.filter(Boolean); },
  appendChild(c) { if (c) this.children.push(c); },
  append(...args) { this.children.push(...args.filter(Boolean)); },
  querySelector() { return null; },
  scrollIntoView(opts) { scrollCalls.push({ id: this.id, opts }); },
  focus(opts) { focusCalls.push({ id: this.id, opts }); }
});

const nodes = {
  ekExplainBox: makeNode('ekExplainBox'),
  ekStageWrap: makeNode('ekStageWrap'),
  btnEkNext: makeNode('btnEkNext'),
  ekNextStickyBar: makeNode('ekNextStickyBar')
};
const scheduled = [];
const sandbox = {
  window: {},
  globalThis: {},
  document: { getElementById: (id) => nodes[id] || null },
  setTimeout: (fn) => { scheduled.push(fn); return 1; },
  clearTimeout: () => {}
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(recSrc, sandbox);

const appObj = {
  $: (id) => (nodes[id] ||= makeNode(id)),
  el: (tag, attrs, ...ch) => ({ tag, attrs: attrs || {}, style: {}, children: ch.filter(Boolean), addEventListener() {}, append(...a) { this.children.push(...a); }, appendChild(c) { this.children.push(c); }, classList: { add() {}, remove() {} } }),
  EK: { grade: '4', queue: [{ id: 'v1', _part: 'vocab', q: 'I enjoy ___ pictures.', opts: ['paint', 'painting', 'painted', 'paints'], ans: 1, exp: 'enjoyの後ろは動名詞。' }], idx: 0, ok: 0, answered: false, wrong: [], missed: [], log: [] },
  getLocalDateStr: () => '2026-12-23',
  KUMON_UNITS: [],
  saveData: () => {},
  sfx: { ok() {}, ng() {}, tap() {}, nudge() {} },
  soundAllowed: () => false,
  speakNow: () => {},
  applySettingsUI: () => {},
  renderHome: () => {},
  kmState: () => ({ targetGrade: '4', eikenMistakes: [], eikenDone: {} }),
  kmRecordMistakeLog: () => {},
  recordStudyActivity: () => {},
  p104RecordFsrs: () => null,
  p106BuildLeechRescueBox: () => null,
  kmRecordSrs: () => {},
  p108BuildHiddenCoreBox: () => null,
  stopEikenTimer: () => {},
  ekWeakMap: () => ({}),
  updateEikenHomeBadge: () => {},
  p98GetStdTimeMs: () => 10000
};
const depsObj = {
  buildEikenMistakeLogEntry: () => ({}),
  countGradeEikenWeak: () => 1,
  buildPostAnswerSpeakLines: () => [],
  ekFindRelatedUnit: () => null,
  p67LaunchConfetti: () => {},
  p67RecordConquered: () => 0,
  p315BuildListeningQuestionBanner: () => null
};
const recorder = sandbox.EigoFlowEikenAnswerRecorder.create(appObj, depsObj);

recorder.recordEikenAnswerBase(
  { id: 'v1', _part: 'vocab', q: 'I enjoy ___ pictures.', opts: ['paint', 'painting', 'painted', 'paints'], ans: 1, exp: 'enjoyの後ろは動名詞。' },
  false,
  'enjoyの後ろは動名詞（-ing）を使います。',
  'paint'
);

assert.equal(nodes.ekExplainBox.hidden, false, '#ekExplainBox should be visible');
assert.match(cssSrc, /\.ek-explain\.ek-explain-inplace\s*\{[^}]*padding-bottom:\s*calc\(108px/, '.ek-explain.ek-explain-inplace must enforce 108px+ bottom clearance');
assert.equal(nodes.ekExplainBox.style.scrollMarginTop, '72px', '#ekExplainBox should have 72px top scroll margin');
scheduled.forEach(fn => fn());
assert.ok(scrollCalls.some(c => c.id === 'ekExplainBox' && c.opts && c.opts.block === 'start'), 'normal vocab wrong answer must scroll #ekExplainBox to start');
assert.ok(focusCalls.some(c => c.id === 'btnEkNext' && c.opts && c.opts.preventScroll === true), 'focusing #btnEkNext must preserve scroll position with preventScroll');

console.log('PASS phase-660-explain-sticky-clearance-scroll');
