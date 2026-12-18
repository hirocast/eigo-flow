// ============================================================================
// Eigo Flow — Phase 133 Modular Regression Tests
// Verifies:
// 1. WRITING_BRIDGE_ITEMS (12 exam-authentic templates: 6 email + 6 opinion)
// 2. parseWritingBridgeTemplate & evaluateWritingBridgeAnswers
// 3. pickWritingBridgeSet balanced/filtered selection
// 4. Auto-nav Grade 3 early warm-up (Hook 3.5), Slot 1 & Slot 4 silent integration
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
assert.ok(Array.isArray(suite.WRITING_BRIDGE_ITEMS), 'WRITING_BRIDGE_ITEMS must be an array');
assert.equal(suite.WRITING_BRIDGE_ITEMS.length, 12, 'Must include 12 templates (6 email + 6 opinion)');

const emails = suite.WRITING_BRIDGE_ITEMS.filter((x) => x.type === 'email');
const opinions = suite.WRITING_BRIDGE_ITEMS.filter((x) => x.type === 'opinion');
assert.equal(emails.length, 6, 'Must include 6 E-mail templates');
assert.equal(opinions.length, 6, 'Must include 6 Opinion templates');

// 1) Parse & evaluate checks for every item
for (const item of suite.WRITING_BRIDGE_ITEMS) {
  const segs = suite.parseWritingBridgeTemplate(item.template);
  const blanks = segs.filter((s) => s.type === 'blank');
  assert.ok(blanks.length >= 2, `${item.id} must have >= 2 blanks`);
  assert.ok(item.ja && item.tip, `${item.id} must have ja and tip`);

  // Exact + case-insensitive + trimmed punctuation pass
  const inputs = blanks.map((b) => '  ' + b.answer.toUpperCase() + '. ');
  const evOk = suite.evaluateWritingBridgeAnswers(item, inputs);
  assert.equal(evOk.allCorrect, true, `${item.id} should pass with case-insensitive trimmed answers`);
  assert.equal(evOk.correct, blanks.length);

  // Wrong answer fails
  const wrongInputs = blanks.map((b, i) => (i === 0 ? 'wrongword' : b.answer));
  const evFail = suite.evaluateWritingBridgeAnswers(item, wrongInputs);
  assert.equal(evFail.allCorrect, false, `${item.id} should fail when first blank is wrong`);
  assert.equal(evFail.results[0].ok, false);
}

// 2) Balanced & filtered set selection
const mixedSet = suite.pickWritingBridgeSet('all', 4);
assert.equal(mixedSet.length, 4);
assert.equal(mixedSet.filter((x) => x.type === 'email').length, 2);
assert.equal(mixedSet.filter((x) => x.type === 'opinion').length, 2);
assert.equal(suite.pickWritingBridgeSet('email', 3).every((x) => x.type === 'email'), true);
assert.equal(suite.pickWritingBridgeSet('opinion', 3).every((x) => x.type === 'opinion'), true);

// 3) Auto-nav Grade 3 early warm-up (Hook 3.5) + anti-stuck + Phase 128 preservation
const opened = [];
suite.openWritingBridgeModal = (_ctx, type) => { opened.push(type); };
suite.openMikanTimeAttackModal = () => {};
suite.openRapidVocabModal = () => {};

const hooks = sb.EigoFlowAutoNavHooks;
const baseActions = {
  writingAuto: () => {},
  interviewAuto: () => {},
  openStoryLibrary: () => {},
  openPronLab: () => {}
};

// Early learner (writing.done = 1 < 3) gets writing_bridge_g3 (priority 63) first
const earlyCards = hooks.evaluate({
  tg: '3',
  todayPrintDone: 2,
  silent: true,
  dayIndex: 0,
  g3Breakdown: { domains: [{ id: 'writing', done: 1, total: 30 }, { id: 'interview', done: 0, total: 10 }] },
  actions: baseActions
});
assert.equal(earlyCards[0].id, 'writing_bridge_g3');
assert.equal(earlyCards[0].priority, 63);
earlyCards[0].run();
assert.deepEqual(opened, ['all']);

// After running once today, Hook 3.5 advances to eiken3_writing_auto
const afterBridge = hooks.evaluate({
  tg: '3',
  todayPrintDone: 2,
  silent: true,
  dayIndex: 0,
  g3Breakdown: { domains: [{ id: 'writing', done: 1, total: 30 }, { id: 'interview', done: 0, total: 10 }] },
  actions: baseActions
});
assert.equal(afterBridge[0].id, 'eiken3_writing_auto');

// Experienced learner (writing.done = 5 >= 3) keeps Phase 128 eiken3_writing_auto directly
sb.localStorage.clear();
const expCards = hooks.evaluate({
  tg: '3',
  todayPrintDone: 4,
  silent: true,
  dayIndex: 0,
  g3Breakdown: { domains: [{ id: 'writing', done: 5, total: 30 }, { id: 'interview', done: 2, total: 10 }] },
  actions: baseActions
});
assert.equal(expCards[0].id, 'eiken3_writing_auto');

// Slot 1 silent rotation for Grade 3 (dayIndex 2 hits writing_bridge_g3)
sb.localStorage.clear();
const slot1G3 = hooks.evaluate({
  tg: '3',
  todayPrintDone: 1,
  silent: true,
  dayIndex: 2,
  actions: baseActions
});
assert.ok(slot1G3.some((c) => c.id === 'writing_bridge_g3'), 'Slot 1 silent for Grade 3 must include writing_bridge_g3');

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
  let writingAutoCalled = 0;
  sbModal.p116RunNextPrint = () => { nextPrintCalled++; };

  // (a) Voice mode: auto-speaks model sentence once on allCorrect, and completion has 1 primary CTA -> Production Grade 3 Writing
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
    actions: { writingAuto: () => { writingAutoCalled++; } }
  };
  sbModal.EigoFlowStudySuite.openWritingBridgeModal(ctxVoice, 'all');
  const dlg = dom.$('p133WritingBridgeDlg');
  assert.ok(dlg && dlg.open, 'Writing bridge dialog must open');

  for (let step = 0; step < 4; step++) {
    const inputs = dom.findAll(dlg, (n) => n.tag === 'input');
    assert.ok(inputs.length >= 2, 'Each template must render >= 2 inputs');
    const titleDiv = dom.findAll(dlg, (n) => n.tag === 'div' && n.textContent && sbModal.EigoFlowStudySuite.WRITING_BRIDGE_ITEMS.some((it) => it.title === n.textContent))[0];
    assert.ok(titleDiv, 'Must render item title');
    const item = sbModal.EigoFlowStudySuite.WRITING_BRIDGE_ITEMS.find((it) => it.title === titleDiv.textContent);
    const blanks = sbModal.EigoFlowStudySuite.parseWritingBridgeTemplate(item.template).filter((s) => s.type === 'blank');
    const beforeSpoken = spoken.length;
    inputs.forEach((inp, idx) => {
      inp.value = blanks[idx].answer;
      inp.dispatch('input');
    });
    assert.equal(spoken.length, beforeSpoken + 1, 'Voice mode must auto-speak model sentence once upon completing all blanks');
    assert.equal(spoken[spoken.length - 1].txt, item.template.replace(/\{\{([^}]+)\}\}/g, '$1'));
    inputs[0].dispatch('input');
    assert.equal(spoken.length, beforeSpoken + 1, 'Must not repeat auto-speech after already passed');
    const nextBtn = dom.findAll(dlg, (n) => n.tag === 'button' && (n.textContent.includes('次の型へ') || n.textContent.includes('結果を見る')))[0];
    assert.ok(nextBtn, 'Next button must exist');
    nextBtn.onclick();
  }

  // Completion modal assertions
  const doneButtons = dom.findAll(dlg, (n) => n.tag === 'button');
  const primaryBtns = doneButtons.filter((b) => String(b.attrs.class || '').includes('primary'));
  assert.equal(primaryBtns.length, 1, 'Completion modal must have exactly 1 primary CTA');
  assert.equal(primaryBtns[0].textContent, '✍️ この型で本番3級英作文へ！');
  assert.equal(doneButtons.length, 2, 'Completion modal must only have 1 primary CTA + 1 subtle close link');
  primaryBtns[0].onclick();
  assert.equal(writingAutoCalled, 1, 'Primary CTA must launch Grade 3 production writing');
  assert.equal(nextPrintCalled, 0);

  // (b) Silent mode: must NOT auto-speak on allCorrect
  const silentSpoken = [];
  const ctxSilent = {
    ...ctxVoice,
    soundAllowed: () => false,
    speakNow: (txt) => { silentSpoken.push(txt); }
  };
  sbModal.EigoFlowStudySuite.openWritingBridgeModal(ctxSilent, 'email');
  const inputsS = dom.findAll(dlg, (n) => n.tag === 'input');
  const titleDivS = dom.findAll(dlg, (n) => n.tag === 'div' && n.textContent && sbModal.EigoFlowStudySuite.WRITING_BRIDGE_ITEMS.some((it) => it.title === n.textContent))[0];
  const itemS = sbModal.EigoFlowStudySuite.WRITING_BRIDGE_ITEMS.find((it) => it.title === titleDivS.textContent);
  const blanksS = sbModal.EigoFlowStudySuite.parseWritingBridgeTemplate(itemS.template).filter((s) => s.type === 'blank');
  inputsS.forEach((inp, idx) => { inp.value = blanksS[idx].answer; inp.dispatch('input'); });
  assert.equal(silentSpoken.length, 0, 'Silent mode must never auto-speak on answer completion');
}

console.log(`PASS phase-133-writing-bridge.mjs (${suite.WRITING_BRIDGE_ITEMS.length} templates verified)`);
