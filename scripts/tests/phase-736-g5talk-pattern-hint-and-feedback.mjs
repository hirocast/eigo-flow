// Phase 736 regression test:
// Basic Conversation Q&A must show a non-spoiler pre-answer pattern frame (#g5QaPatternHint),
// concrete post-answer praise specifying what the learner accomplished, and an explicit note
// explaining contraction / valid wording differences (e.g. "I am" vs "I'm").
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const g5Js = fs.readFileSync('js/fluency/app-g5-talk.js', 'utf8');

const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 661, 'sw/app versions must match and be >= v661');
assert.ok(Buffer.byteLength(g5Js, 'utf8') < 81920, 'js/fluency/app-g5-talk.js must stay < 80KiB');
assert.ok(html.includes('id="g5QaPatternHint"'), 'index.html must include #g5QaPatternHint');

function makeEl(id = '', cls = '') {
  return {
    id,
    className: cls,
    hidden: false,
    open: false,
    value: '',
    textContent: '',
    innerHTML: '',
    dataset: {},
    style: {},
    classList: { toggle() {}, add() {}, remove() {} },
    children: [],
    addEventListener() {},
    append(...kids) { this.children.push(...kids.filter(Boolean)); },
    appendChild(c) { if (c) this.children.push(c); return c; },
    replaceChildren(...kids) { this.children = kids.filter(Boolean); },
    getFullText() {
      return this.textContent + ' ' + this.children.map(c => (c && c.getFullText ? c.getFullText() : String(c || ''))).join(' ');
    }
  };
}

const nodes = {};
const getEl = (id) => (nodes[id] ||= makeEl(id));
const sb = {
  window: null,
  document: { getElementById: getEl, querySelectorAll: () => [] },
  console, Date, Math, Object, Array, String, Number, Boolean, setTimeout, clearTimeout
};
sb.window = sb;
vm.createContext(sb);
vm.runInContext(g5Js, sb);

const qaList = [
  { id: 'gq1', en: "What's your name?", ja: 'お名前は何ですか？', helpers: [['名前を言う', 'My name is Ken.']], react: 'Nice to meet you!' },
  { id: 'gq3', en: 'How old are you?', ja: '何歳ですか？', helpers: [['年齢を言う', "I'm ten years old."]], react: 'Cool!' }
];

const mod = sb.EigoFlowG5Talk.create({
  $: getEl,
  $$: () => [],
  el: (tag, attrs, ...kids) => {
    const n = makeEl((attrs && attrs.id) || '', (attrs && attrs.class) || '');
    n.textContent = kids.filter(k => typeof k === 'string').join('');
    n.children = kids.filter(k => k && typeof k === 'object');
    return n;
  },
  sfx: { tap() {}, ok() {}, ng() {}, nudge() {} },
  toast() {},
  showView() {},
  renderHome() {},
  renderG5VocabBank() {},
  soundAllowed: () => false,
  speakNow() {},
  requestSpeak() {},
  stopMicRec() {},
  cleanEn: (s) => String(s || '').trim(),
  kmState: () => ({ g5QaDone: {}, g5RpDone: {}, g5VocabDone: {} }),
  saveData() {},
  kmNormalizeForEval: (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim(),
  G5_RAPID_QA: qaList,
  G5_ROLEPLAY_SCENES: [],
  G5_PALETTE_DATA: [],
  EIKEN5_FULL_VOCAB: [], EIKEN4_FULL_VOCAB: [], EIKEN3_FULL_VOCAB: []
});

// 1. Pre-answer pattern frame helper checks (non-spoiler)
assert.equal(mod.g5PatternFrame('My name is Ken.'), 'My name is ___.', 'Name frame must mask sample name');
assert.equal(mod.g5PatternFrame("I'm ten years old."), "I'm ___ years old.", 'Age frame must mask sample number');

// 2. Variant diff helper checks
const cDiff = mod.g5ExplainVariantDiff('I am ten years old.', "I'm ten years old.");
assert.ok(cDiff.includes('短縮形') && cDiff.includes('どちらも正しい'), `Contraction diff must explain both are correct: ${cDiff}`);
const altDiff = mod.g5ExplainVariantDiff('My name is Taro.', 'My name is Ken.');
assert.ok(altDiff.includes('自然な正解'), `Alternative wording must reassure learner: ${altDiff}`);
assert.equal(mod.g5ExplainVariantDiff("I'm ten years old.", "I'm ten years old."), '', 'Exact match needs no diff note');

// 3. DOM renderG5Qa + submitG5Qa flow
mod.renderG5Qa();
const hintTxt = getEl('g5QaPatternHint').textContent;
assert.ok(hintTxt.includes('答え方の型') && hintTxt.includes('My name is ___.') && !hintTxt.includes('Ken'), `Pre-answer hint must show pattern without spoiling Ken: ${hintTxt}`);

mod.submitG5Qa('My name is Taro.', false);
const fbText = getEl('g5QaFeedback').getFullText();
assert.ok(fbText.includes('できたこと') && fbText.includes('My name is ___.'), `Feedback must include concrete praise with pattern: ${fbText}`);
assert.ok(fbText.includes('自然な正解'), `Feedback must include valid-variant reassurance: ${fbText}`);

console.log('PASS: phase-736-g5talk-pattern-hint-and-feedback');
