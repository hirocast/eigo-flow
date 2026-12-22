import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const swJs = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const swVer = Number((swJs.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/['"]v(\d{3,})['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 562, `version must be >= 562 (got v${swVer})`);

function makeNode(tag, attrs = {}, children = []) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    hidden: false,
    open: false,
    value: '',
    onclick: attrs.onclick || null,
    children: [],
    dataset: {},
    classList: { toggle() {} },
    replaceChildren(...items) {
      this.children = items.map(x => (typeof x === 'string' ? { textContent: x, children: [] } : x));
    },
    appendChild(x) { this.children.push(x); },
    scrollIntoView() {},
    addEventListener() {},
    querySelector() { return null; }
  };
  if (children.length) node.replaceChildren(...children);
  return node;
}

function collectText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  let out = node.textContent || '';
  if (Array.isArray(node.children)) {
    for (const ch of node.children) out += ' ' + collectText(ch);
  }
  return out;
}

function findById(node, id) {
  if (!node || typeof node !== 'object') return null;
  if (node.id === id) return node;
  if (Array.isArray(node.children)) {
    for (const ch of node.children) {
      const hit = findById(ch, id);
      if (hit) return hit;
    }
  }
  return null;
}

const els = {};
for (const id of [
  'g5QaProg', 'g5QaEn', 'g5QaJa', 'g5QaInput', 'g5QaFeedback',
  'g5QaAnswerControls', 'g5QaHelpDetails', 'g5QaHelpers',
  'g5HomeProgBadge', 'g5MasterSummary'
]) {
  els[id] = makeNode('div', { id });
}

const sandbox = { window: {}, console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js/data/vocab-banks.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js/fluency/app-g5-talk.js'), 'utf8'), sandbox);

const ks = { g5QaDone: {}, g5RoleplayDone: {}, g5VocabDone: {} };
const spoken = [];
const app = {
  $: (id) => els[id] || null,
  $$: () => [],
  cleanEn: (s) => String(s || '').trim(),
  el: (tag, attrs = {}, ...kids) => makeNode(tag, attrs, kids),
  saveData() {},
  sfx: { ok() {}, nudge() {} },
  soundAllowed: () => false,
  speakNow(t) { spoken.push(t); },
  requestSpeak(t) { spoken.push(t); },
  stopMicRec() {},
  evaluatePronunciation() {},
  startMicCapture() {},
  toast() {},
  showView() {},
  renderHome() {},
  kmNormalizeForEval: (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(),
  kmState: () => ks,
  kmSyllabifyWord: (w) => w,
  G5_RAPID_QA: sandbox.EIGO_FLOW_VOCAB_BANKS.G5_RAPID_QA,
  EIKEN5_FULL_VOCAB: sandbox.EIGO_FLOW_VOCAB_BANKS.EIKEN5_FULL_VOCAB
};

const mod = sandbox.EigoFlowG5Talk.create(app);

// 1. Q1: "What's your name?" + "I am fine." must NOT pass
mod.renderG5Qa();
assert.equal(els.g5QaEn.textContent, "What's your name?");
mod.submitG5Qa('I am fine.', false);
assert.ok(!ks.g5QaDone.gq1, 'I am fine. must NOT pass What is your name?');
assert.equal(els.g5QaHelpDetails.open, true, 'help details should open on mismatch');
const fb1 = collectText(els.g5QaFeedback);
assert.ok(fb1.includes('合っていない') && fb1.includes('名前を聞かれている') && fb1.includes('My name is Ken.'), `mismatch feedback must explain intent and model, got: ${fb1}`);

// Retry Q1 with valid name after seeing feedback -> passes as assisted
mod.submitG5Qa('My name is Ken.', false);
assert.equal(ks.g5QaDone.gq1, true, 'My name is Ken. must pass');
assert.equal(ks.g5QaAssisted.gq1, true, 'answering after seeing model must be recorded as assisted');
assert.ok(collectText(els.g5QaFeedback).includes('模範を見て'), 'assisted pass must use factual wording');

// Move to Q2 ("How are you today?")
const nextBtn1 = els.g5QaFeedback.children[2].children[1];
nextBtn1.onclick();
assert.equal(els.g5QaEn.textContent, 'How are you today?');

// 2. Q2: "banana" must NOT pass and must explicitly say it does not match
mod.submitG5Qa('banana', false);
assert.ok(!ks.g5QaDone.gq2, 'banana must NOT pass How are you today?');
const fb2 = collectText(els.g5QaFeedback);
assert.ok(fb2.includes('banana') && fb2.includes('合っていない') && fb2.includes("I'm fine, thank you."), `must explicitly flag banana and show model, got: ${fb2}`);

// Fresh Q2 pass without hint -> independent pass
mod.renderG5Qa();
mod.submitG5Qa("I'm fine, thank you.", false);
assert.equal(ks.g5QaDone.gq2, true, 'valid answer passes Q2');
assert.ok(!ks.g5QaAssisted.gq2, 'independent pass should not be marked assisted');
assert.ok(collectText(els.g5QaFeedback).includes('通じたよ'), 'independent pass should show normal praise');

// Advance to Q3 -> Q4 ("Where are you from?")
els.g5QaFeedback.children[2].children[1].onclick(); // Q3
mod.submitG5Qa('I am fine.', false);
assert.ok(!ks.g5QaDone.gq3, 'I am fine. must NOT pass How old are you?');
els.g5QaFeedback.children[2].children[1].onclick(); // Q4
assert.equal(els.g5QaEn.textContent, 'Where are you from?');

// 3. Staged hints on Q4: Stage 0 -> 1 (Ja) -> 2 (First word) -> 3 (Full model)
assert.ok(!findById(els.g5QaHelpers, 'g5HintJaText'), 'stage 0 hides Japanese hint');
assert.ok(!findById(els.g5QaHelpers, 'g5HintFirstWord'), 'stage 0 hides first word');
assert.ok(!findById(els.g5QaHelpers, 'g5HintModelList'), 'stage 0 hides full model');

findById(els.g5QaHelpers, 'btnG5HintStep1').onclick();
assert.ok(collectText(findById(els.g5QaHelpers, 'g5HintJaText')).includes('どこ出身ですか？'), 'stage 1 reveals Japanese meaning');
assert.ok(!findById(els.g5QaHelpers, 'g5HintFirstWord'), 'stage 1 still hides first word');

findById(els.g5QaHelpers, 'btnG5HintStep2').onclick();
assert.ok(collectText(findById(els.g5QaHelpers, 'g5HintFirstWord')).includes("I'm from ..."), 'stage 2 reveals first words');
assert.ok(!findById(els.g5QaHelpers, 'g5HintModelList'), 'stage 2 still hides full model');

findById(els.g5QaHelpers, 'btnG5HintStep3').onclick();
assert.ok(collectText(findById(els.g5QaHelpers, 'g5HintModelList')).includes("I'm from Japan."), 'stage 3 reveals full model');

mod.submitG5Qa("I'm from Japan.", false);
assert.equal(ks.g5QaDone.gq4, true, 'valid Q4 answer passes');
assert.equal(ks.g5QaAssisted.gq4, true, 'Q4 after stage 3 full model is marked assisted');
assert.ok(collectText(els.g5QaFeedback).includes('模範を見て'), 'Q4 assisted pass uses factual wording');

console.log('phase-626-g5-talk-eval-hints: ALL PASS');
