import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 494, `Version parity >= 494 required (sw=${swVer}, app=${appVer})`);

const slashBytes = fs.statSync(path.join(root, 'js/vocab/reading-slash-flow.js')).size;
const spellBytes = fs.statSync(path.join(root, 'js/eiken/writing-spell-dojo.js')).size;
assert.ok(slashBytes < 81920, `reading-slash-flow.js must be < 81920B (got ${slashBytes}B)`);
assert.ok(spellBytes < 81920, `writing-spell-dojo.js must be < 81920B (got ${spellBytes}B)`);

// 1. Behavioral VM test for reading-slash-flow.js
function makeNode(tag, attrs = {}, ...children) {
  const n = {
    tagName: String(tag).toUpperCase(),
    className: attrs.class || '',
    attrs: { ...attrs },
    styleText: String(attrs.style || ''),
    style: {},
    children: [],
    disabled: Boolean(attrs.disabled),
    onclick: attrs.onclick || null,
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    click() { if (typeof this.onclick === 'function') this.onclick({ target: this }); }
  };
  let _text = null;
  Object.defineProperty(n, 'textContent', {
    get() {
      if (_text !== null) return _text;
      const walk = (x) => (typeof x === 'string' || typeof x === 'number') ? String(x) : (x && x.children ? x.children.map(walk).join('') : '');
      return walk(this);
    },
    set(v) { _text = String(v); }
  });
  for (const ch of children.flat()) if (ch != null && ch !== false) n.appendChild(ch);
  return n;
}
function findAll(node, pred, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (pred(node)) out.push(node);
  for (const c of (node.children || [])) findAll(c, pred, out);
  return out;
}

const ks = { readingSlashChecks: {}, readingSlashDone: {}, readingPrepWordDone: {}, readingPrepGrammarDone: {} };
const sandbox = { Date, Math, Array, Object, String, Number, Boolean, Set, Map, RegExp, JSON };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('js/vocab/reading-slash-flow.js'), sandbox);

const panels = sandbox.EigoFlowReadingSlashFlow.buildReadingFlowPanels(
  {
    passageId: 'g5_p1',
    passage: 'I go to school every day. My sister plays tennis after school.',
    passageJa: '私は毎日学校へ行きます。姉は放課後にテニスをします。',
    bridgeWords: []
  },
  makeNode('div'),
  {
    el: (tag, attrs, ...ch) => makeNode(tag, attrs || {}, ...ch),
    kmState: () => ks,
    saveData: () => {},
    soundAllowed: () => true,
    speakNow: () => {},
    grade: '5',
    queueLen: 3
  }
);

assert.ok(panels && panels.flowBar, 'flowBar must be built');
const summaries = findAll(panels.flowBar, (n) => n.tagName === 'SUMMARY');
assert.ok(summaries.length >= 1 && summaries[0].styleText.includes('min-height:44px'), 'summary must have min-height:44px');

const jaBtns = findAll(panels.flowBar, (n) => n.tagName === 'BUTTON' && n.className.includes('p724-chunk-ja-btn'));
const spkBtns = findAll(panels.flowBar, (n) => n.tagName === 'BUTTON' && n.textContent === '🔊');
const chkBtns = findAll(panels.flowBar, (n) => n.tagName === 'BUTTON' && n.className.includes('p553-slash-check-btn'));
const undoBtns = findAll(panels.flowBar, (n) => n.tagName === 'BUTTON' && n.className.includes('p553-slash-undo-btn'));
assert.ok(jaBtns.length >= 1 && jaBtns[0].styleText.includes('min-height:44px'), 'chunk-ja button must have min-height:44px');
assert.ok(spkBtns.length >= 1 && spkBtns[0].styleText.includes('min-height:44px'), 'speak button must have min-height:44px');
assert.ok(chkBtns.length >= 1 && chkBtns[0].styleText.includes('min-height:44px'), 'check button must have min-height:44px');
assert.ok(undoBtns.length >= 1 && undoBtns[0].styleText.includes('min-height:44px'), 'undo button must have min-height:44px');

// Check ON -> undo button appears -> clicking undo restores unchecked state
const btn0 = chkBtns[0];
const undo0 = undoBtns[0];
assert.equal(btn0.disabled, false, 'check button starts enabled');
btn0.click();
assert.equal(btn0.disabled, true, 'check button becomes disabled once checked');
assert.equal(undo0.style.display, 'inline-flex', 'undo button becomes visible after check');
assert.equal(ks.readingSlashChecks.g5_p1[0], true, 'checking must persist in readingSlashChecks');

undo0.click();
assert.equal(btn0.disabled, false, 'undo must re-enable check button');
assert.equal(btn0.textContent, '✔ 前から訳せた', 'undo must restore label');
assert.equal(undo0.style.display, 'none', 'undo button hides after undo');
assert.equal(ks.readingSlashChecks.g5_p1[0], undefined, 'undo must remove check from readingSlashChecks');

// 2. Spell Dojo touch target & learner-friendly heading check
const spellSrc = read('js/eiken/writing-spell-dojo.js');
assert.ok(spellSrc.includes('✍️ 聞いてスペル道場（'), 'Spell Dojo heading must use learner-friendly wording');
assert.ok(spellSrc.includes('p553-spell-speak-btn') && spellSrc.includes("min-height:44px;padding:6px 14px;font-weight:800;"), 'Spell Dojo speak button must have min-height:44px');

console.log(`PASS: phase-553-fix-148-slash-spell-touch-target-undo (v${swVer}, slash=${slashBytes}B, spell=${spellBytes}B, 44px targets + undo toggle OK)`);
