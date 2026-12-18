// Regression test: after answering a 短文・会話4択 question, the full
// Japanese translation of the sentence must be shown in the explain box
// (user request 2026-12-15). The question banks have no translation field
// (225 vocab items measured, all with `full`, none with ja/trans), so
// js/core/answer-translation.js carries the translations keyed by normalized
// question text. This test pins the wiring, the coverage count, and the
// insertion position (right after the one-line explanation).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/data/answer-translation-data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/core/answer-translation.js'), 'utf8');
const guardSrc = fs.readFileSync(path.join(repoRoot, 'scripts/audit-guard.mjs'), 'utf8');
const checkSrc = fs.readFileSync(path.join(repoRoot, 'scripts/check.mjs'), 'utf8');
const indexSrc = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

for (const sym of [
  'ANSWER_TRANSLATIONS',
  'normalizeQuestionText',
  'lookupAnswerTranslation',
  'applyAnswerTranslation',
  'answer-translation-line',
  'ekExplainBox',
  'ek-q-box',
]) {
  assert.ok(src.includes(sym), `answer-translation.js contains ${sym}`);
}
assert.ok(indexSrc.includes('./js/core/answer-translation.js'), 'index.html loads answer-translation.js');
assert.ok(swSrc.includes('./js/core/answer-translation.js'), 'sw.js precaches answer-translation.js');
assert.ok(guardSrc.includes('[ANSWER-TRANSLATION]'), 'audit-guard has answer-translation guard');
assert.ok(
  checkSrc.includes('answer-translation-guard|badge-print-num-guard'),
  'check.mjs runner executes this guard test'
);
assert.ok(
  guardSrc.includes('answer-translation-guard|badge-print-num-guard'),
  'audit-guard runner rule in sync with check.mjs'
);
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, 'answer-translation.js under 100KB');

// --- load the plugin in a sandbox (no document -> install is skipped) ---
const sandbox = { console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const api = sandbox.EigoFlowAnswerTranslation;
assert.ok(api, 'plugin exposes EigoFlowAnswerTranslation');

// Coverage: 225 vocab items, 219 unique normalized question texts
// (5 duplicate questions share one translation, ev5_30 = ev5_35).
const entryCount = Object.keys(api.ANSWER_TRANSLATIONS).length;
assert.ok(entryCount >= 219, `translation coverage ${entryCount} >= 219`);

// The screenshot question must translate to the full sentence.
assert.equal(
  api.lookupAnswerTranslation('(   ) it was raining, many people came to the festival.'),
  '雨が降っていたけれども、多くの人がお祭りに来ました。'
);
// Blank width and newlines normalize away.
assert.equal(
  api.lookupAnswerTranslation('A: (     ) is your birthday?\nB: It is on May 5th.'),
  'A：あなたの誕生日はいつですか？ B：5月5日です。'
);
assert.equal(api.lookupAnswerTranslation('No such question (   ).'), '');

// --- fake DOM: insertion right after the one-line explanation ---
class FakeEl {
  constructor(tag) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.className = '';
    this.dataset = {};
    this.style = {};
    this.hidden = false;
    this._attrs = {};
    this._text = '';
  }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this._text = String(v == null ? '' : v);
    this.children = [];
  }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return this.parentNode.children[i + 1] || null;
  }
  getAttribute(name) {
    return this._attrs[name] || null;
  }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  insertBefore(child, ref) {
    child.parentNode = this;
    const i = this.children.indexOf(ref);
    if (i === -1) this.children.push(child);
    else this.children.splice(i, 0, child);
    return child;
  }
  querySelector(sel) {
    const cls = sel.replace(/^\./, '');
    for (const c of this.children) {
      if (String(c.className).split(/\s+/).includes(cls)) return c;
      const hit = c.querySelector(sel);
      if (hit) return hit;
    }
    return null;
  }
}

function buildDoc(questionText) {
  const box = new FakeEl('div');
  const heading = new FakeEl('div');
  heading._attrs.style = 'font-weight:800;';
  heading.textContent = '⭕ 正解！';
  const speed = new FakeEl('div');
  speed._attrs.style = 'font-size:0.78rem;';
  speed.textContent = '⚡ 13.6秒';
  const explain = new FakeEl('div');
  explain.textContent = '「雨だったけれども」＝譲歩の接続詞 Though。';
  const more = new FakeEl('details');
  more.className = 'p141-explain-more';
  box.appendChild(heading);
  box.appendChild(speed);
  box.appendChild(explain);
  box.appendChild(more);
  const qBox = new FakeEl('div');
  qBox.className = 'ek-q-box';
  qBox.textContent = questionText;
  return {
    box,
    doc: {
      getElementById: (id) => (id === 'ekExplainBox' ? box : null),
      querySelector: (sel) => (sel.includes('ek-q-box') ? qBox : null),
      createElement: (tag) => new FakeEl(tag),
    },
  };
}

const { box, doc } = buildDoc('(   ) it was raining, many people came to the festival.');
assert.equal(api.applyAnswerTranslation(doc), true, 'translation inserted');
assert.equal(box.children.length, 5, 'one line added, nothing else');
assert.equal(box.children[3].className, 'answer-translation-line', 'right after the explanation');
assert.equal(
  box.children[3].textContent,
  '🇯🇵 雨が降っていたけれども、多くの人がお祭りに来ました。'
);
assert.equal(api.applyAnswerTranslation(doc), false, 'no duplicate on re-apply');
assert.equal(box.children.length, 5, 'still one translation line');

// Unknown question (e.g. reading/listening) -> nothing inserted.
const other = buildDoc('When is Midori Library closed?');
assert.equal(api.applyAnswerTranslation(other.doc), false, 'unknown question untouched');
assert.equal(other.box.children.length, 4, 'explain box unchanged');

console.log(`PASS: [ANSWER-TRANSLATION] ${entryCount} translations, inserted after explanation, no duplicates`);
