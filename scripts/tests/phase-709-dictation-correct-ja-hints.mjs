import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swVer = Number((fs.readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.equal(swVer, appVer, 'sw/app version mismatch');
assert.ok(swVer >= 636, `expected >= v636, got v${swVer}`);

function mkNode(tag, attrs = {}, children = []) {
  const listeners = {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: attrs.class || '',
    id: attrs.id || '',
    style: {},
    value: '',
    textContent: '',
    children: [],
    set innerHTML(v) { if (v === "") this.children = []; },
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    replaceChildren(...items) { this.children = items.filter((x) => x != null); },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    dispatch(ev) { (listeners[ev] || []).forEach((fn) => fn({ target: this })); },
    click() { if (typeof attrs.onclick === 'function') attrs.onclick(); },
  };
  if (typeof attrs.onclick === 'function') node.onclick = attrs.onclick;
  const flat = [];
  const pushChild = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(pushChild);
    else if (typeof c === 'string' || typeof c === 'number') flat.push(String(c));
    else flat.push(c);
  };
  children.forEach(pushChild);
  if (flat.every((x) => typeof x === 'string')) node.textContent = flat.join('');
  else flat.forEach((x) => node.children.push(typeof x === 'string' ? { tagName: '#TEXT', textContent: x, children: [] } : x));
  return node;
}
function collect(n, pred, out = []) {
  if (!n || typeof n !== 'object') return out;
  if (pred(n)) out.push(n);
  (n.children || []).forEach((c) => collect(c, pred, out));
  return out;
}
function textOf(n) {
  if (!n) return '';
  if (typeof n === 'string') return n;
  return (n.textContent || '') + (n.children || []).map(textOf).join('\n');
}

const dlg = mkNode('dialog', { id: 'p111DictationDlg' });
const domMap = { p111DictationDlg: dlg };
const sandbox = {
  window: {},
  document: {
    getElementById: (id) => domMap[id] || null,
    createElement: (tag) => {
      const n = mkNode(tag);
      return n;
    },
    body: { appendChild(n) { if (n.id) domMap[n.id] = n; return n; } },
  },
  setTimeout: () => 0,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.EIGO_FLOW_STORY_READERS = {
  STORIES: [{
    sentences: [
      { en: 'Tom visited his grandmother in Kyoto last weekend.', ja: 'トムは先週末、京都のおばあちゃんを訪ねました。' }
    ]
  }]
};
sandbox.EIGO_FLOW_EIKEN_DATA = {
  '5': {
    listening: [{
      id: 'el5_1',
      script: 'A: What time do you eat dinner, Ken?\nB: I usually eat dinner at seven.',
      scriptJa: 'A：ケン、何時に夕食を食べますか？ / B：たいてい7時に食べます。'
    }]
  }
};

vm.runInNewContext(fs.readFileSync('js/fluency/study-suite-rlu-dictation.js', 'utf8'), sandbox);
const el = (tag, attrs, ...children) => mkNode(tag, attrs || {}, children);
const ctx = {
  el,
  $: (id) => domMap[id] || null,
  sfx: { tap() {}, ok() {}, ng() {} },
  toast() {},
  soundAllowed: () => false,
  speakNow() {},
  kmState: () => ({}),
  saveData() {},
  p102DetectConnectedSpeech: () => ({ items: [{ label: 'visited + his → 音がなめらかにつながる' }] }),
  EIKEN_EXAM_DATA: sandbox.EIGO_FLOW_EIKEN_DATA,
};

// Case 1: Story sentence typed correctly -> JA + listening point + connected speech immediately visible
sandbox.EigoFlowStudySuite.openSentenceDictationModal(ctx, 'Tom visited his grandmother in Kyoto last weekend.', 'Story Test');
const inputs1 = collect(dlg, (n) => n.tagName === 'INPUT');
assert.ok(inputs1.length >= 1, 'should have at least one blank input');
const line1Tokens = 'Tom visited his grandmother in Kyoto last weekend.'.split(' ');
// Fill each input by matching placeholder initial letter against tokens
inputs1.forEach((inp) => {
  // Find target word from original sentence using placeholder length/first char
  const match = line1Tokens.map((t) => t.replace(/[^A-Za-z]/g, '')).find((w) => w.length >= 4 && !/^(this|that|with|from|have|were|been|very|into|over|also|just|more|than|them|they|their|there|when|what|which|where|will|would|could|should|about|after|before|under|above|again|every|other|some|many|much|your|ours|mine)$/i.test(w) && w[0] === 'v' || w === 'visited' || w === 'grandmother' || w === 'weekend');
  void match;
});
// Directly read exact targets by inspecting blankMap via typing known cloze words
const targets1 = ['visited', 'grandmother', 'weekend'];
// Better: fill from exact sentence cloze candidates
const cands1 = ['visited', 'grandmother', 'Kyoto', 'last', 'weekend'];
// Use placeholder? Wait: mkNode didn't store attrs.placeholder! Let's check with exact words for both cases:
// For 'Tom visited his grandmother in Kyoto last weekend.' (8 tokens -> pickCount = 2, proper nouns Tom/Kyoto excluded -> candIdxs = [1(visited), 3(grandmother), 6(last), 7(weekend)] -> picked indices 0->visited, 2->last)
assert.equal(inputs1.length, 2, 'expected 2 blanks for 8-token sentence');
inputs1[0].value = 'visited';
inputs1[0].dispatch('input');
inputs1[1].value = 'last';
inputs1[1].dispatch('input');

const text1 = textOf(dlg);
assert.ok(text1.includes('🎉 完璧！'), 'should show success banner');
assert.ok(text1.includes('🇯🇵 日本語訳：トムは先週末、京都のおばあちゃんを訪ねました。'), 'correct sentence must show JA translation');
assert.ok(text1.includes('🔗 音声変化：visited + his'), 'correct sentence must show connected speech note');
assert.ok(text1.includes('🎧 聞き取りポイント：') && text1.includes('visited：'), 'correct sentence must show word-specific listening point');

// Case 2: Listening-derived sentence (not in STORY_READERS) typed correctly -> resolves JA from EIKEN_EXAM_DATA.listening.scriptJa
sandbox.EigoFlowStudySuite.openSentenceDictationModal(ctx, 'I usually eat dinner at seven.', 'Listening Test');
const inputs2 = collect(dlg, (n) => n.tagName === 'INPUT');
assert.equal(inputs2.length, 1, 'expected 1 blank for 6-token sentence');
inputs2[0].value = 'usually';
inputs2[0].dispatch('input');
const text2 = textOf(dlg);
assert.ok(text2.includes('🇯🇵 日本語訳：たいてい7時に食べます。'), 'listening sentence must resolve JA from scriptJa');
assert.ok(text2.includes('🎧 聞き取りポイント：usually：'), 'listening sentence must show word-specific listening point');

console.log('PASS: phase-709-dictation-correct-ja-hints');
