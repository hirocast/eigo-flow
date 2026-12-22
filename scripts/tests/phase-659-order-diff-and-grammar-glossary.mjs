import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const fbSrc = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(swVer >= 591, `expected version >= 591, got ${swVer}`);

const sandbox = { window: {}, globalThis: {}, setTimeout, clearTimeout };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fbSrc, sandbox);
const api = sandbox.EigoFlowAnswerFeedback;
assert.ok(api, 'EigoFlowAnswerFeedback should be exported');

// 1. computeOrderWordDiff: blank / idk
const dBlank = api.computeOrderWordDiff('（分からない）', 'I will visit Kyoto tomorrow.', ['I', 'will', 'visit', 'Kyoto', 'tomorrow.']);
assert.equal(dBlank.isBlank, true, 'IDK should be marked blank');
assert.equal(dBlank.expectedTokens.length, 5, 'expected tokens should use chunks');

// 2. computeOrderWordDiff: wrong order highlights exact diff positions
const dWrong = api.computeOrderWordDiff('I visit will Kyoto tomorrow.', 'I will visit Kyoto tomorrow.', ['I', 'will', 'visit', 'Kyoto', 'tomorrow.']);
assert.equal(dWrong.isBlank, false);
assert.equal(dWrong.diffs.length, 2, 'should detect 2 swapped positions');
assert.equal(dWrong.diffs[0].pos, 2);
assert.equal(dWrong.diffs[0].user, 'visit');
assert.equal(dWrong.diffs[0].expected, 'will');
assert.equal(dWrong.diffs[1].pos, 3);

// 3. extractGrammarGlossaryNotes: explains 原形 & 助動詞, skips already-explained terms
const notes = api.extractGrammarGlossaryNotes('助動詞 will の後ろは動詞の原形を置きます。', 3);
assert.ok(notes.some(n => n.term === '原形' && /辞書/.test(n.note)), 'should explain 原形');
assert.ok(notes.some(n => n.term === '助動詞'), 'should explain 助動詞');
const skipped = api.extractGrammarGlossaryNotes('原形＝辞書の形を使います。', 3);
assert.equal(skipped.length, 0, 'should not duplicate already-explained inline terms');

// 4. buildOrderDiffAndGlossaryBox DOM rendering for both IDK and wrong order
const makeEl = (tag, attrs, ...children) => ({
  tag,
  className: (attrs && attrs.class) || '',
  attrs: attrs || {},
  children: children.flat().filter(Boolean)
});
const flattenText = (node) => {
  if (!node) return '';
  if (typeof node === 'string') return node;
  return (node.children || []).map(flattenText).join('');
};

const orderItem = {
  _part: 'order',
  ans: 'I will visit Kyoto tomorrow.',
  chunks: ['I', 'will', 'visit', 'Kyoto', 'tomorrow.'],
  exp: '助動詞 will＋動詞の原形で未来の予定を表します。'
};

const boxIdk = api.buildOrderDiffAndGlossaryBox(makeEl, orderItem, false, '（分からない）', orderItem.exp);
assert.ok(boxIdk, 'should build box for order IDK');
const idkText = flattenText(boxIdk);
assert.ok(idkText.includes('分からない／未並べ'), 'IDK box should indicate blank user order');
assert.ok(idkText.includes('正解の並び'), 'IDK box should show expected order');
assert.ok(idkText.includes('用語の1行メモ') && idkText.includes('原形＝'), 'IDK box should include 1-line glossary for 原形');

const boxWrong = api.buildOrderDiffAndGlossaryBox(makeEl, orderItem, false, 'I visit will Kyoto tomorrow.', orderItem.exp);
const wrongText = flattenText(boxWrong);
assert.ok(wrongText.includes('違う位置') && wrongText.includes('2番目「visit」→「will」'), 'wrong box should highlight diff positions');
assert.equal(api.buildOrderDiffAndGlossaryBox(makeEl, orderItem, true, 'I will visit Kyoto tomorrow.', orderItem.exp), null, 'correct answer should return null');

// 5. Wiring check in eiken-answer-recorder.js
assert.ok(recSrc.includes('buildOrderDiffAndGlossaryBox'), 'eiken-answer-recorder.js must call buildOrderDiffAndGlossaryBox');

console.log('PASS phase-659-order-diff-and-grammar-glossary');
