// Regression test: the explain box must say why the other choices do not
// fit, briefly and factually. The one-line explanation (exp) only justified
// the correct answer ("複数名詞 times の前に置ける『いくつかの・数回の』は
// several。"), so why "every" was wrong never reached the learner.
// Question data has no per-distractor notes (measured 0), so
// js/core/distractor-why.js adds short usage notes for frequent closed-class
// distractors and nothing at all for unknown choices -- no templates.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/core/distractor-why.js'), 'utf8');
const guardSrc = fs.readFileSync(path.join(repoRoot, 'scripts/audit-guard.mjs'), 'utf8');
const checkSrc = fs.readFileSync(path.join(repoRoot, 'scripts/check.mjs'), 'utf8');
const indexSrc = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

for (const sym of ['DISTRACTOR_NOTES', 'buildDistractorWhyLines', 'refineDistractorWhy', 'distractor-why-line']) {
  assert.ok(src.includes(sym), `distractor-why.js contains ${sym}`);
}
assert.ok(guardSrc.includes('[DISTRACTOR-WHY]'), 'audit-guard has distractor-why guard');
assert.ok(checkSrc.includes('distractor-why-guard'), 'check.mjs runner executes this guard test');
assert.ok(guardSrc.includes('distractor-why-guard'), 'audit-guard runner rule in sync with check.mjs');
assert.ok(indexSrc.includes('./js/core/distractor-why.js'), 'index.html loads distractor-why.js');
assert.ok(swSrc.includes('./js/core/distractor-why.js'), 'sw.js precaches distractor-why.js');
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, 'distractor-why.js under 100KB');
for (const template of ['文法ルール・文脈には', '文脈や文法の形と合いません', '自然な表現になります', '当てはまりません']) {
  assert.ok(!src.includes(template), `no meaningless template in distractor-why.js: ${template}`);
}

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
  insertBefore(node, ref) {
    if (node.parentNode) node.parentNode.removeChild(node);
    const i = this.children.indexOf(ref);
    node.parentNode = this;
    if (i >= 0) this.children.splice(i, 0, node);
    else this.children.push(node);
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
function div(text, cls) {
  const el = new FakeEl('div');
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

function loadPlugin(box, choiceNodes) {
  const sandbox = {
    console,
    setTimeout,
    document: {
      body: new FakeEl('body'),
      documentElement: new FakeEl('html'),
      getElementById: (id) => (id === 'ekExplainBox' ? box : null),
      querySelectorAll: (sel) => (sel.includes('.ek-choice') ? choiceNodes : []),
      createElement: (tag) => new FakeEl(tag),
    },
    MutationObserver: class { observe() {} },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return sandbox.EigoFlowDistractorWhy;
}

function choiceNodes(choices, correct, chosen) {
  return choices.map((c, i) => {
    const el = new FakeEl('button');
    el.textContent = `${i + 1}. ${c}`;
    el.className = 'ek-choice' + (c === correct ? ' ok' : c === chosen ? ' ng' : '');
    return el;
  });
}

const SCREENSHOT = ['much', 'every', 'several', 'little'];

// Pure builder: screenshot case, correct answer.
{
  const api = loadPlugin(div(''), []);
  const lines = api.buildDistractorWhyLines({ choices: SCREENSHOT, correct: 'several' });
  assert.equal(JSON.stringify(lines), JSON.stringify([
    '✕ much：名詞の前では不可算用（How much・比較級も）',
    '✕ every：単数名詞の前（every time）',
    '✕ little：数えられない名詞用',
  ]));
  // Wrong answer: chosen choice first.
  const wrong = api.buildDistractorWhyLines({ choices: SCREENSHOT, correct: 'several', chosen: 'every' });
  assert.equal(wrong[0], '✕ every：単数名詞の前（every time）');
  // Already explained by the existing compare card: not repeated.
  const dedup = api.buildDistractorWhyLines({
    choices: SCREENSHOT, correct: 'several', chosen: 'much', alreadyExplained: ['much'],
  });
  assert.ok(!dedup.join('\n').includes('much'), 'already-explained choice not repeated');
  // Unknown choices: no note, no template.
  assert.equal(
    JSON.stringify(api.buildDistractorWhyLines({ choices: ['At a pet shop', 'At a training center', 'At a city park', 'At school'], correct: 'At a training center' })),
    '[]',
  );
  assert.equal(api.distractorNote('happily'), null);
  for (const line of lines) assert.ok(line.length <= 40, `line stays short: ${line}`);
}

// DOM: correct answer shows grouped notes under the explanation.
{
  const box = new FakeEl('div');
  box.appendChild(div('⭕ 正解！'));
  box.appendChild(div('複数名詞 times の前に置ける「いくつかの・数回の」は several。'));
  box.hidden = true;
  const api = loadPlugin(box, choiceNodes(SCREENSHOT, 'several', 'several'));
  box.hidden = false;
  assert.equal(api.refineDistractorWhy(), true);
  const text = box.textContent;
  assert.ok(text.includes('✕ every：単数名詞の前（every time）'), text);
  assert.ok(text.includes('✕ much：名詞の前では不可算用（How much・比較級も）'), text);
  assert.ok(text.includes('✕ little：数えられない名詞用'), text);
  assert.equal(api.refineDistractorWhy(), false, 'idempotent');
  assert.equal(box.children.filter((c) => c.className === 'distractor-why-line').length, 1);
}

// DOM: wrong answer puts the chosen choice first, before the fold.
{
  const box = new FakeEl('div');
  box.appendChild(div('❌ おしい！'));
  box.appendChild(div('複数名詞 times の前に置ける「いくつかの・数回の」は several。'));
  const more = div('📖 もっとくわしい解説・補足を見る', 'p141-explain-more');
  box.appendChild(more);
  box.hidden = true;
  const api = loadPlugin(box, choiceNodes(SCREENSHOT, 'several', 'every'));
  box.hidden = false;
  assert.equal(api.refineDistractorWhy(), true);
  const note = box.querySelector('.distractor-why-line');
  assert.ok(note, 'note inserted');
  assert.ok(note.textContent.startsWith('✕ every：'), note.textContent);
  assert.ok(box.children.indexOf(note) < box.children.indexOf(more), 'note stays in front of the fold');
}

// DOM: existing specific wrong-reason card is not duplicated.
{
  const box = new FakeEl('div');
  box.appendChild(div('❌ おしい！'));
  box.appendChild(div('❌「much」が間違いの理由：「much」は水やお金など数えられない名詞専用です。'));
  box.appendChild(div('複数名詞 times の前に置ける「いくつかの・数回の」は several。'));
  box.hidden = true;
  const api = loadPlugin(box, choiceNodes(SCREENSHOT, 'several', 'much'));
  box.hidden = false;
  assert.equal(api.refineDistractorWhy(), true);
  const note = box.querySelector('.distractor-why-line');
  assert.ok(note && !note.textContent.includes('much'), note && note.textContent);
  assert.ok(note.textContent.includes('every'), note.textContent);
}

console.log('PASS: distractor-why-guard (every/much/little explained briefly, chosen first, no templates)');
