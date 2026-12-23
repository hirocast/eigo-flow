import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 649, `version must be >= 649 (got ${swVer})`);

const whySrc = fs.readFileSync(path.join(root, 'js/core/distractor-why.js'), 'utf8');
assert.ok(Buffer.byteLength(whySrc, 'utf8') < 81920, 'distractor-why.js must stay < 80 KiB');

function makeEl(tag, cls, text) {
  return {
    tagName: String(tag || 'DIV').toUpperCase(),
    className: cls || '',
    hidden: false,
    open: false,
    dataset: {},
    style: {},
    children: [],
    parentNode: null,
    _text: text || '',
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this.children.map((c) => c.textContent).join('');
    },
    set textContent(v) {
      this.children = [];
      this._text = String(v);
    },
    appendChild(ch) {
      ch.parentNode = this;
      this.children.push(ch);
      return ch;
    },
    insertBefore(ch, ref) {
      ch.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, ch);
      else this.children.push(ch);
      return ch;
    },
    removeChild(ch) {
      this.children = this.children.filter((c) => c !== ch);
      ch.parentNode = null;
      return ch;
    },
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (cls && String(c.className || '').split(/\s+/).includes(cls)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
  };
}

// Simulate color question where user chose "food" and:
// (a) .ek-compare-card's wrong-reason child was hidden by dedupe
// (b) .p141-explain-more (closed <details>) contains "なぜ「food」はNG"
const box = makeEl('DIV', '', '');
const heading = makeEl('DIV', 'p268-result-heading', '❌ おしい！正解は 1番「color」だよ');
const cmp = makeEl('DIV', 'ek-compare-card', '');
const cmpGood = makeEl('DIV', '', '⭕ 正解：「color」');
cmpGood.hidden = true;
const cmpBad = makeEl('DIV', '', '❌「food」が間違いの理由：blue は色なので color。');
cmpBad.hidden = true;
cmp.appendChild(cmpGood);
cmp.appendChild(cmpBad);

const more = makeEl('DETAILS', 'p141-explain-more', '');
more.open = false;
const moreBody = makeEl('DIV', 'p141-explain-more-body', '');
moreBody.appendChild(makeEl('DIV', 'p108-hidden-core-box', 'なぜ「food」はNG：food は食べ物'));
more.appendChild(moreBody);

box.appendChild(heading);
box.appendChild(cmp);
box.appendChild(more);

const choiceBtns = [
  makeEl('BUTTON', 'ek-choice ok', '1. color'),
  makeEl('BUTTON', 'ek-choice ng', '2. food'),
  makeEl('BUTTON', 'ek-choice', '3. sport'),
  makeEl('BUTTON', 'ek-choice', '4. subject')
];
const qBox = makeEl('DIV', 'ek-q-box', 'A: What ( ) do you like?\nB: I like blue.');

const sandbox = {
  EIGO_FLOW_CORE_LOGIC: {
    WORD_EPISODES: [
      { w: 'color', ja: '色' },
      { w: 'food', ja: '食べ物' },
      { w: 'sport', ja: 'スポーツ' },
      { w: 'subject', ja: '教科' }
    ]
  },
  document: {
    getElementById: (id) => (id === 'ekExplainBox' ? box : null),
    querySelector: (sel) => (sel.includes('ek-q-box') ? qBox : null),
    querySelectorAll: (sel) => (sel.includes('ek-choice') ? choiceBtns : []),
    createElement: (tag) => makeEl(tag, '', '')
  },
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(whySrc, sandbox);

sandbox.EigoFlowDistractorWhy.refineDistractorWhy();

// Verify .distractor-why-line is placed OUTSIDE collapsed .p141-explain-more and starts with chosen "food"
const topWhy = box.children.find((c) => String(c.className || '').includes('distractor-why-line'));
assert.ok(topWhy, 'distractor-why-line must be visible at top level (not inside collapsed details)');
const firstLine = topWhy.textContent.split('\n')[0] || '';
assert.ok(firstLine.includes('food'), `first visible distractor line must explain chosen wrong option "food" (got: ${firstLine})`);
assert.ok(firstLine.includes('食べ物') && firstLine.includes('色（color）'), `reason must state meaning and context fit (got: ${firstLine})`);

// Verify re-running when a hidden compare-card child becomes visible refreshes signature
cmpBad.hidden = false;
const updated2 = sandbox.EigoFlowDistractorWhy.refineDistractorWhy();
assert.equal(updated2, true, 'signature must refresh when visible wrong-reason state changes');
const topWhy2 = box.children.find((c) => String(c.className || '').includes('distractor-why-line'));
assert.ok(topWhy2 && !topWhy2.textContent.includes('food'), 'when food reason is already visible in compare-card, do not duplicate food');

// Verify hiding compare-card child again restores food to visible distractor-why-line
cmpBad.hidden = true;
const updated3 = sandbox.EigoFlowDistractorWhy.refineDistractorWhy();
assert.equal(updated3, true, 'signature must refresh when compare-card child becomes hidden');
const topWhy3 = box.children.find((c) => String(c.className || '').includes('distractor-why-line'));
assert.ok(topWhy3 && topWhy3.textContent.split('\n')[0].includes('food'), 'food must return as first visible line when compare-card child is hidden');

console.log('phase-723-chosen-wrong-reason-visible: PASS');
