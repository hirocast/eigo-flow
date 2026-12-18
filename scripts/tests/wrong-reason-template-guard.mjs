// Regression test: a meaningless template sentence must never be shown as
// the reason for a wrong answer, and the heading / answer time / one-line
// explanation (exp) must stay visible for correct and wrong answers alike.
// Before this fix, refineExplainBox folded every explain-box child from the
// third onward into <details>, hiding the real exp behind a template card
// ("この文の文法ルール・文脈には『happily』ではなく『happy』が当てはまります。").
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/kumon/kumon-promotion.js'), 'utf8');
const guardSrc = fs.readFileSync(path.join(repoRoot, 'scripts/audit-guard.mjs'), 'utf8');
const checkSrc = fs.readFileSync(path.join(repoRoot, 'scripts/check.mjs'), 'utf8');

// --- source wiring + safety invariants ---
for (const sym of [
  'stripMeaninglessWrongReason',
  'isMeaninglessWrongReasonText',
  'buildPartOfSpeechContrast',
  'isExplainSupplementNode',
  'p108-hidden-core-box',
  'p106-leech-box',
]) {
  assert.ok(src.includes(sym), `kumon-promotion.js contains ${sym}`);
}
assert.ok(
  !/for\s*\(\s*var\s+i\s*=\s*2\s*;\s*i\s*<\s*kids\.length/.test(src),
  'old fold-from-third-child pattern is gone'
);
assert.ok(guardSrc.includes('[WRONG-REASON-TEMPLATE]'), 'audit-guard has wrong-reason guard');
assert.ok(
  checkSrc.includes('badge-print-num-guard|word-episode-inflection-guard|wrong-reason-template-guard|fsrs-display-guard|phase-(1[6-9]'),
  'check.mjs runner executes this guard test'
);
assert.ok(
  guardSrc.includes('badge-print-num-guard|word-episode-inflection-guard|wrong-reason-template-guard|fsrs-display-guard|phase-(1[6-9]'),
  'audit-guard runner rule in sync with check.mjs'
);
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, 'kumon-promotion.js under 100KB');

// --- minimal fake DOM ---
class FakeEl {
  constructor(tag) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.className = '';
    this.dataset = {};
    this.style = {};
    this.hidden = false;
    this._text = '';
  }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this._text = String(v == null ? '' : v);
    this.children = [];
  }
  appendChild(node) {
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    this.children.push(node);
    return node;
  }
  removeChild(node) {
    const i = this.children.indexOf(node);
    if (i >= 0) this.children.splice(i, 1);
    node.parentNode = null;
    return node;
  }
  querySelector(sel) {
    const cls = sel.replace(/^\./, '');
    for (const c of this.children) {
      if (String(c.className || '').split(/\s+/).includes(cls)) return c;
      const hit = c.querySelector(sel);
      if (hit) return hit;
    }
    return null;
  }
}

function el(tag, className, text) {
  const n = new FakeEl(tag);
  if (className) n.className = className;
  if (text) n._text = text;
  return n;
}

let currentBox = null;
const sandbox = { console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.document = {
  createElement: (tag) => new FakeEl(tag),
  getElementById: (id) => (id === 'ekExplainBox' ? currentBox : null),
};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const api = sandbox.EigoFlowHomeUx;
assert.ok(api, 'exports EigoFlowHomeUx');
for (const fn of ['refineExplainBox', 'stripMeaninglessWrongReason', 'isMeaninglessWrongReasonText', 'buildPartOfSpeechContrast']) {
  assert.equal(typeof api[fn], 'function', `${fn} exported`);
}

// --- template detection ---
assert.equal(api.isMeaninglessWrongReasonText('この文の文法ルール・文脈には「happily」ではなく「happy」が当てはまります。'), true);
assert.equal(api.isMeaninglessWrongReasonText('❌ 選んだ答え：「happily」 → 文脈や文法の形と合いません。'), true);
assert.equal(api.isMeaninglessWrongReasonText('⭕ 正解：「happy」 が自然な表現になります。'), true);
assert.equal(api.isMeaninglessWrongReasonText('「at」は時刻やピンポイントの場所に使う前置詞です。 ここでは「on」がぴったりです。'), false);

// --- part-of-speech contrast ---
assert.equal(
  api.buildPartOfSpeechContrast('happily', 'happy'),
  '「happily」は副詞（動作の様子を表す形）、正解の「happy」は形容詞（状態・性質を表す形）です。ここでは形容詞の形が必要です。'
);
assert.equal(
  api.buildPartOfSpeechContrast('happiness', 'happy'),
  '「happiness」は名詞（もの・状態の名前）、正解の「happy」は形容詞（状態・性質を表す形）です。ここでは形容詞の形が必要です。'
);
assert.equal(api.buildPartOfSpeechContrast('at', 'on'), '', 'different roots: no contrast');
assert.equal(api.buildPartOfSpeechContrast('happy', 'happy'), '', 'same word: no contrast');

// --- screenshot example: happily / happy, wrong answer ---
function buildWrongBox() {
  const box = el('div');
  box.appendChild(el('div', '', '❌ おしい！（このあと即リベンジ＆苦手リストに登録）'));
  const card = el('div', 'ek-compare-card');
  card.appendChild(el('div', '', '❌「happily」が間違いの理由：この文の文法ルール・文脈には「happily」ではなく「happy」が当てはまります。'));
  card.appendChild(el('div', '', '⭕ 正解：「happy」'));
  box.appendChild(card);
  box.appendChild(el('div', '', '⏱️ 解答時間 12.7秒（目標12秒以内 → ⚡スピード仕上げ候補に記録）'));
  box.appendChild(el('div', '', 'make + O + 形容詞（happy）。'));
  box.appendChild(el('div', 'p108-hidden-core-box', '✨ ついでに回収！隠れポイント'));
  box.appendChild(el('div', 'p106-leech-box', '🧠 忘却曲線で定着：次回 23時間後'));
  box.appendChild(el('button', 'btn sm', '🔊 英語を聞く'));
  return box;
}

currentBox = buildWrongBox();
api.refineExplainBox();
{
  const visibleText = currentBox.children
    .filter((c) => !String(c.className).includes('p141-explain-more'))
    .map((c) => c.textContent)
    .join('\n');
  assert.ok(!visibleText.includes('当てはまります'), 'template sentence removed');
  assert.ok(visibleText.includes('❌ 選んだ答え：「happily」'), 'chosen fact kept');
  assert.ok(visibleText.includes('⭕ 正解：「happy」'), 'correct fact kept');
  assert.ok(visibleText.includes('「happily」は副詞'), 'part-of-speech contrast added');
  assert.ok(visibleText.includes('❌ おしい！'), 'wrong heading visible');
  assert.ok(visibleText.includes('解答時間 12.7秒'), 'answer time visible');
  assert.ok(visibleText.includes('make + O + 形容詞（happy）。'), 'one-line explanation visible');
  const more = currentBox.querySelector('.p141-explain-more');
  assert.ok(more, 'supplements folded into details');
  const foldedText = more.textContent;
  assert.ok(foldedText.includes('隠れポイント'), 'hidden-point box folded');
  assert.ok(foldedText.includes('忘却曲線'), 'forgetting-curve box folded');
  assert.ok(foldedText.includes('英語を聞く'), 'audio button folded');
  assert.ok(!foldedText.includes('make + O'), 'exp not folded');
  // idempotent: a second pass changes nothing
  const before = currentBox.textContent;
  api.refineExplainBox();
  assert.equal(currentBox.textContent, before, 'refineExplainBox idempotent');
  assert.equal(api.stripMeaninglessWrongReason(currentBox), false, 'strip idempotent');
}

// --- screenshot example: so + adjective + that, correct answer ---
function buildCorrectBox() {
  const box = el('div');
  box.appendChild(el('div', '', '⭕ 正解！'));
  box.appendChild(el('div', '', '⏱️ 解答時間 12.7秒（目標12秒以内 → ⚡スピード仕上げ候補に記録）'));
  box.appendChild(el('div', 'p106-leech-box', '🧠 忘却曲線で定着（じっくり定着）：次回 23時間後 / 安定度 1.2日'));
  box.appendChild(el('div', '', 'so + 形容詞 + that 〜「とても〜なので…」。'));
  box.appendChild(el('div', 'p108-hidden-core-box', '✨ ついでに回収！隠れポイント（1問で2倍定着）'));
  box.appendChild(el('button', 'btn sm', '🔊 英語を聞く'));
  box.appendChild(el('button', 'btn sm', '🐢 ゆっくり聞く'));
  return box;
}

currentBox = buildCorrectBox();
api.refineExplainBox();
{
  const visibleText = currentBox.children
    .filter((c) => !String(c.className).includes('p141-explain-more'))
    .map((c) => c.textContent)
    .join('\n');
  assert.ok(visibleText.includes('⭕ 正解！'), 'correct heading visible');
  assert.ok(visibleText.includes('解答時間 12.7秒'), 'answer time visible on correct');
  assert.ok(visibleText.includes('so + 形容詞 + that'), 'one-line explanation visible on correct');
  const more = currentBox.querySelector('.p141-explain-more');
  assert.ok(more, 'supplements folded on correct');
  assert.ok(more.textContent.includes('忘却曲線'), 'forgetting-curve folded on correct');
  assert.ok(more.textContent.includes('隠れポイント'), 'hidden-point folded on correct');
  assert.ok(!more.textContent.includes('so + 形容詞'), 'exp not folded on correct');
}

// --- concrete reasons are kept untouched ---
{
  const box = el('div');
  box.appendChild(el('div', '', '❌ おしい！'));
  const card = el('div', 'ek-compare-card');
  card.appendChild(el('div', '', '❌「at」が間違いの理由：「at」は時刻やピンポイントの場所に使う前置詞です。 ここでは「on」がぴったりです。'));
  card.appendChild(el('div', '', '⭕ 正解：「on」'));
  box.appendChild(card);
  assert.equal(api.stripMeaninglessWrongReason(box), false, 'concrete reason not stripped');
  assert.ok(box.textContent.includes('ピンポイントの場所'), 'concrete reason kept');
}

console.log('PASS: wrong-reason template removal + always-visible heading/time/exp guard');
