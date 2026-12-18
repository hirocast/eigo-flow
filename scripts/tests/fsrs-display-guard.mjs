// Regression test: the internal FSRS badge ("🧠 忘却曲線で定着
// （即答マスター）: 次回 6日後 / 安定度 7日") must never sit at the front
// of the explain box, and the front stays simple: heading + one short
// answer-time line + the one-line explanation (exp). Before this fix a
// fast first-time correct answer showed only internal metrics, because
// app.js shows the answer-time line only when slower than standard (or
// previously slow).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/core/answer-feedback.js'), 'utf8');
const guardSrc = fs.readFileSync(path.join(repoRoot, 'scripts/audit-guard.mjs'), 'utf8');
const checkSrc = fs.readFileSync(path.join(repoRoot, 'scripts/check.mjs'), 'utf8');
const indexSrc = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

for (const sym of ['isFsrsBadgeText', 'buildAnswerFeedbackText', 'refineAnswerFeedback', 'answer-feedback-line']) {
  assert.ok(src.includes(sym), `answer-feedback.js contains ${sym}`);
}
assert.ok(guardSrc.includes('[FSRS-DISPLAY]'), 'audit-guard has fsrs-display guard');
assert.ok(checkSrc.includes('fsrs-display-guard'), 'check.mjs runner executes this guard test');
assert.ok(guardSrc.includes('fsrs-display-guard'), 'audit-guard runner rule in sync with check.mjs');
assert.ok(indexSrc.includes('./js/core/answer-feedback.js'), 'index.html loads answer-feedback.js');
assert.ok(swSrc.includes('./js/core/answer-feedback.js'), 'sw.js precaches answer-feedback.js');
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, 'answer-feedback.js under 100KB');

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
}
function div(text, cls) {
  const el = new FakeEl('div');
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

const BADGE = '🧠 忘却曲線で定着（即答マスター）: 次回 6日後 / 安定度 7日';
const EXP = '「佐藤さんによって書かれた本」＝過去分詞 written の後置修飾。';

function loadPlugin(box, play) {
  const sandbox = {
    console,
    setTimeout,
    document: {
      body: new FakeEl('body'),
      documentElement: new FakeEl('html'),
      getElementById: (id) => (id === 'ekExplainBox' ? box : id === 'ekPlayBody' ? play : null),
      createElement: (tag) => new FakeEl(tag),
    },
    MutationObserver: class { observe() {} },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return sandbox.EigoFlowAnswerFeedback;
}

// Pure text builder: short, fact-based, no internal metrics.
{
  const api = loadPlugin(div(''), div(''));
  assert.equal(api.isFsrsBadgeText(BADGE), true);
  assert.equal(api.isFsrsBadgeText(EXP), false);
  assert.equal(api.buildAnswerFeedbackText({ isOk: true, elapsedMs: 3200 }), '⚡ 3.2秒で即答！');
  assert.equal(api.buildAnswerFeedbackText({ isOk: true, elapsedMs: 12700 }), '⏱️ 12.7秒で正解！');
  assert.equal(api.buildAnswerFeedbackText({ isOk: false, elapsedMs: 8400 }), '⏱️ 8.4秒で回答。次で取り返そう！');
  assert.equal(api.buildAnswerFeedbackText({ isOk: true, elapsedMs: 3200, hasSpeedLine: true }), '');
  assert.equal(api.buildAnswerFeedbackText({ isOk: true, elapsedMs: 0 }), '');
  for (const line of ['⚡ 3.2秒で即答！', '⏱️ 12.7秒で正解！']) {
    assert.ok(!/安定度|即答マスター|次回|忘却曲線/.test(line), 'no internal metrics in front line');
    assert.ok(line.length <= 20, 'front line stays short');
  }
}

// Screenshot case: fast correct, no answer-time line from app.js.
{
  const play = div('The book ( ) by Mr. Sato became very famous. 1. write 2. writing 3. written 4. wrote');
  const box = new FakeEl('div');
  box.hidden = true;
  const api = loadPlugin(box, play);
  play.textContent += ' ';
  const t0 = Date.now();
  api.refineAnswerFeedback(t0); // question shown, timer starts
  box.hidden = false;
  box.appendChild(div('⭕ 正解！'));
  box.appendChild(div(BADGE));
  box.appendChild(div(EXP));
  assert.equal(api.refineAnswerFeedback(t0 + 3200), true);
  const front = box.children.map((c) => c.textContent).join('\n');
  assert.ok(front.includes('⚡ 3.2秒で即答！'), `short answer-time line shown: ${front}`);
  assert.ok(!/安定度|即答マスター|次回 6日後|忘却曲線で定着/.test(front), 'internal metrics gone from front');
  assert.ok(front.includes(EXP), 'one-line explanation stays visible');
  assert.equal(api.refineAnswerFeedback(t0 + 3300), false, 'idempotent');
}

// Slow correct with app.js answer-time line: badge removed entirely.
{
  const play = div('He was ( ) tired that he fell asleep at eight.');
  const box = new FakeEl('div');
  box.hidden = true;
  const api = loadPlugin(box, play);
  play.textContent += ' ';
  const t0 = Date.now();
  api.refineAnswerFeedback(t0);
  box.hidden = false;
  box.appendChild(div('⭕ 正解！'));
  box.appendChild(div('⏱️ 解答時間 12.7秒（目標12秒以内 → ⚡スピード仕上げ候補に記録）'));
  const badge = div(BADGE);
  box.appendChild(badge);
  box.appendChild(div('so + 形容詞 + that 〜「とても〜なので…」。'));
  assert.equal(api.refineAnswerFeedback(t0 + 12700), true);
  assert.equal(badge.hidden, true, 'badge hidden when answer-time line exists');
  assert.equal(badge.textContent, '');
  const front = box.children.filter((c) => !c.hidden).map((c) => c.textContent).join('\n');
  assert.ok(!/安定度|即答マスター/.test(front), 'no internal metrics at front');
}

// Wrong answer: short line only, exp stays.
{
  const play = div('The news made everyone in the room ( ).');
  const box = new FakeEl('div');
  box.hidden = true;
  const api = loadPlugin(box, play);
  play.textContent += ' ';
  const t0 = Date.now();
  api.refineAnswerFeedback(t0);
  box.hidden = false;
  box.appendChild(div('❌ おしい！（このあと即リベンジ＆苦手リストに登録）'));
  box.appendChild(div('🧠 忘却曲線で定着（再強化）: 次回 10分後 / 安定度 0.5日'));
  box.appendChild(div('make + O + 形容詞（happy）。'));
  assert.equal(api.refineAnswerFeedback(t0 + 8400), true);
  const front = box.children.map((c) => c.textContent).join('\n');
  assert.ok(front.includes('⏱️ 8.4秒で回答。次で取り返そう！'), front);
  assert.ok(!/安定度|再強化|次回/.test(front), 'no internal metrics at front');
  assert.ok(front.includes('make + O + 形容詞（happy）。'), 'exp stays visible');
}

console.log('PASS: fsrs-display-guard (internal badge removed from front, short answer-time line, exp stays)');
