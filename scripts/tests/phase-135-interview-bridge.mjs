// ============================================================================
// Eigo Flow — Phase 135 Modular Regression Tests
// Verifies:
// 1. EigoFlowStudySuite.VERSION === '1.5.0' & INTERVIEW_BRIDGE_ITEMS (10 templates: 5 picture + 5 personal)
// 2. Template parsing & answer evaluation across all 10 interview bridge items
// 3. pickInterviewBridgeSet balanced & filtered selection
// 4. Auto-nav Grade 3 Hook 3.5 (voice early warm-up & silent fallback), Slot 1 & Slot 4 silent integration
// 5. Modal UX: auto-audio on correct (respecting silent mode) & single primary CTA on completion
// ============================================================================
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function createStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); }
  };
}

function loadScripts(relPaths) {
  const storage = createStorage();
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    localStorage: storage
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  for (const rel of relPaths) {
    const full = path.join(rootDir, rel);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  }
  return sandbox;
}

const sb = loadScripts([
  'js/fluency/study-suite.js',
  'js/core/study-bridge.js',
  'js/vocab/study-vocab.js',
  'js/home/auto-nav-plugins.js'
]);

const suite = sb.EigoFlowStudySuite;
assert.ok(suite, 'EigoFlowStudySuite must exist');
assert.equal(suite.VERSION, '1.5.0', 'VERSION should be 1.5.0');
assert.ok(Array.isArray(suite.INTERVIEW_BRIDGE_ITEMS), 'INTERVIEW_BRIDGE_ITEMS must be an array');
assert.equal(suite.INTERVIEW_BRIDGE_ITEMS.length, 10, 'Must include 10 templates (5 picture + 5 personal)');

const pics = suite.INTERVIEW_BRIDGE_ITEMS.filter((x) => x.type === 'picture');
const pers = suite.INTERVIEW_BRIDGE_ITEMS.filter((x) => x.type === 'personal');
assert.equal(pics.length, 5, 'Must include 5 picture templates');
assert.equal(pers.length, 5, 'Must include 5 personal templates');

// 1) Parse & evaluate all 10 templates
for (const item of suite.INTERVIEW_BRIDGE_ITEMS) {
  const segs = suite.parseWritingBridgeTemplate(item.template);
  const blanks = segs.filter((s) => s.type === 'blank');
  assert.ok(blanks.length >= 2, `${item.id} must have >= 2 blanks`);
  assert.ok(item.ja && item.tip, `${item.id} must have ja and tip`);

  const okInputs = blanks.map((b) => ' ' + b.answer.toUpperCase() + ' ');
  const evOk = suite.evaluateWritingBridgeAnswers(item, okInputs);
  assert.equal(evOk.allCorrect, true, `${item.id} should pass with case-insensitive trimmed answers`);

  const badInputs = blanks.map((b, i) => (i === 0 ? 'wrong' : b.answer));
  const evBad = suite.evaluateWritingBridgeAnswers(item, badInputs);
  assert.equal(evBad.allCorrect, false, `${item.id} should fail when first blank is wrong`);
}

// 2) Balanced & filtered set selection
const mixed = suite.pickInterviewBridgeSet('all', 4);
assert.equal(mixed.length, 4);
assert.equal(mixed.filter((x) => x.type === 'picture').length, 2);
assert.equal(mixed.filter((x) => x.type === 'personal').length, 2);
assert.equal(suite.pickInterviewBridgeSet('picture', 3).every((x) => x.type === 'picture'), true);
assert.equal(suite.pickInterviewBridgeSet('personal', 3).every((x) => x.type === 'personal'), true);

// 3) Auto-nav integration (Hook 3.5 voice early warm-up & silent fallback + Slot 1)
const opened = [];
suite.openInterviewBridgeModal = (_ctx, type) => { opened.push(type); };
suite.openWritingBridgeModal = () => {};
suite.openMikanTimeAttackModal = () => {};
suite.openRapidVocabModal = () => {};

const hooks = sb.EigoFlowAutoNavHooks;
const baseActions = {
  writingAuto: () => {},
  interviewAuto: () => {},
  openStoryLibrary: () => {},
  openPronLab: () => {}
};

// Voice mode, dayIndex even (preferInterview), writing already >=3, interview <3 -> interview_bridge_g3 (priority 63)
const voiceEarly = hooks.evaluate({
  tg: '3',
  todayPrintDone: 2,
  silent: false,
  dayIndex: 0,
  g3Breakdown: { domains: [{ id: 'writing', done: 5, total: 30 }, { id: 'interview', done: 1, total: 10 }] },
  actions: baseActions
});
assert.equal(voiceEarly[0].id, 'interview_bridge_g3');
assert.equal(voiceEarly[0].priority, 63);
voiceEarly[0].run();
assert.deepEqual(opened, ['all']);

// Anti-stuck: next call advances to eiken3_interview_auto
const afterBridge = hooks.evaluate({
  tg: '3',
  todayPrintDone: 2,
  silent: false,
  dayIndex: 0,
  g3Breakdown: { domains: [{ id: 'writing', done: 5, total: 30 }, { id: 'interview', done: 1, total: 10 }] },
  actions: baseActions
});
assert.equal(afterBridge[0].id, 'eiken3_interview_auto');

// Silent mode Slot 1 (Grade 3, dayIndex 3 hits interview_bridge_g3)
sb.localStorage.clear();
const slot1Silent = hooks.evaluate({
  tg: '3',
  todayPrintDone: 1,
  silent: true,
  dayIndex: 3,
  actions: baseActions
});
assert.ok(slot1Silent.some((c) => c.id === 'interview_bridge_g3'), 'Slot 1 silent for Grade 3 must include interview_bridge_g3');

// Silent mode Hook 3.5 when writing is 100% done -> falls back to interview_bridge_g3
sb.localStorage.clear();
const silentFallback = hooks.evaluate({
  tg: '3',
  todayPrintDone: 2,
  silent: true,
  dayIndex: 0,
  g3Breakdown: { domains: [{ id: 'writing', done: 30, total: 30 }, { id: 'interview', done: 2, total: 10 }] },
  actions: baseActions
});
assert.equal(silentFallback[0].id, 'interview_bridge_g3');

// 4) Modal UX behavioral tests: auto-audio on correct (respecting silent mode) + single primary CTA on completion
function createMockDom() {
  const byId = new Map();
  function makeNode(tag, attrs, ...children) {
    const node = {
      tag: String(tag || '').toLowerCase(),
      attrs: attrs || {},
      children: [],
      listeners: {},
      style: {},
      value: '',
      textContent: '',
      open: false,
      showModal() { this.open = true; },
      close() { this.open = false; },
      addEventListener(ev, fn) {
        if (!this.listeners[ev]) this.listeners[ev] = [];
        this.listeners[ev].push(fn);
      },
      dispatch(ev) {
        (this.listeners[ev] || []).forEach((fn) => fn({ target: this }));
      },
      appendChild(ch) {
        if (ch == null || ch === false) return ch;
        this.children.push(ch);
        return ch;
      },
      set innerHTML(_v) { this.children = []; }
    };
    if (attrs && attrs.id) byId.set(attrs.id, node);
    if (attrs && typeof attrs.onclick === 'function') node.onclick = attrs.onclick;
    for (const c of children) {
      if (c == null || c === false) continue;
      if (typeof c === 'string') node.textContent += c;
      else node.children.push(c);
    }
    return node;
  }
  function findAll(root, pred, out = []) {
    if (!root || typeof root !== 'object') return out;
    if (pred(root)) out.push(root);
    for (const c of (root.children || [])) findAll(c, pred, out);
    return out;
  }
  const body = makeNode('body', {});
  return {
    el: makeNode,
    $: (id) => byId.get(id) || null,
    document: { body },
    findAll
  };
}

{
  const sbModal = loadScripts(['js/fluency/study-suite.js', 'js/core/study-bridge.js']);
  const dom = createMockDom();
  sbModal.document = dom.document;
  let nextPrintCalled = 0;
  sbModal.p116RunNextPrint = () => { nextPrintCalled++; };

  const spoken = [];
  const ctxVoice = {
    el: dom.el,
    $: dom.$,
    sfx: { tap() {}, ok() {} },
    toast() {},
    soundAllowed: () => true,
    speakNow: (txt, rate) => { spoken.push({ txt, rate }); },
    saveData() {},
    p104RecordFsrs() {},
    actions: { interviewAuto: () => {} }
  };
  sbModal.EigoFlowStudySuite.openInterviewBridgeModal(ctxVoice, 'all');
  const dlg = dom.$('p135InterviewBridgeDlg');
  assert.ok(dlg && dlg.open, 'Interview bridge dialog must open');

  for (let step = 0; step < 4; step++) {
    const inputs = dom.findAll(dlg, (n) => n.tag === 'input');
    const titleDiv = dom.findAll(dlg, (n) => n.tag === 'div' && n.textContent && sbModal.EigoFlowStudySuite.INTERVIEW_BRIDGE_ITEMS.some((it) => it.title === n.textContent))[0];
    assert.ok(titleDiv, 'Must render interview item title');
    const item = sbModal.EigoFlowStudySuite.INTERVIEW_BRIDGE_ITEMS.find((it) => it.title === titleDiv.textContent);
    const blanks = sbModal.EigoFlowStudySuite.parseWritingBridgeTemplate(item.template).filter((s) => s.type === 'blank');
    const beforeSpoken = spoken.length;
    inputs.forEach((inp, idx) => {
      inp.value = blanks[idx].answer;
      inp.dispatch('input');
    });
    assert.equal(spoken.length, beforeSpoken + 1, 'Voice mode must auto-speak interview model sentence once on allCorrect');
    assert.equal(spoken[spoken.length - 1].txt, item.template.replace(/\{\{([^}]+)\}\}/g, '$1'));
    const nextBtn = dom.findAll(dlg, (n) => n.tag === 'button' && (n.textContent.includes('次の型へ') || n.textContent.includes('結果を見る')))[0];
    nextBtn.onclick();
  }

  const doneButtons = dom.findAll(dlg, (n) => n.tag === 'button');
  const primaryBtns = doneButtons.filter((b) => String(b.attrs.class || '').includes('primary'));
  assert.equal(primaryBtns.length, 1, 'Interview completion modal must have exactly 1 primary CTA');
  assert.equal(primaryBtns[0].textContent, '▶ 次のプリントへ進む');
  assert.equal(doneButtons.length, 2, 'Interview completion modal must only have 1 primary CTA + 1 subtle close link');
  primaryBtns[0].onclick();
  assert.equal(nextPrintCalled, 1, 'Primary CTA must advance to next print');

  // Silent mode check
  const silentSpoken = [];
  const ctxSilent = {
    ...ctxVoice,
    soundAllowed: () => false,
    speakNow: (txt) => { silentSpoken.push(txt); }
  };
  sbModal.EigoFlowStudySuite.openInterviewBridgeModal(ctxSilent, 'picture');
  const inputsS = dom.findAll(dlg, (n) => n.tag === 'input');
  const titleDivS = dom.findAll(dlg, (n) => n.tag === 'div' && n.textContent && sbModal.EigoFlowStudySuite.INTERVIEW_BRIDGE_ITEMS.some((it) => it.title === n.textContent))[0];
  const itemS = sbModal.EigoFlowStudySuite.INTERVIEW_BRIDGE_ITEMS.find((it) => it.title === titleDivS.textContent);
  const blanksS = sbModal.EigoFlowStudySuite.parseWritingBridgeTemplate(itemS.template).filter((s) => s.type === 'blank');
  inputsS.forEach((inp, idx) => { inp.value = blanksS[idx].answer; inp.dispatch('input'); });
  assert.equal(silentSpoken.length, 0, 'Silent mode must never auto-speak in interview bridge');
}

console.log(`PASS phase-135-interview-bridge.mjs (VERSION=${suite.VERSION}, ${suite.INTERVIEW_BRIDGE_ITEMS.length} templates verified)`);
