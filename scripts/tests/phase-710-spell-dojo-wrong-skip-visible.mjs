import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swVer = Number((fs.readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.equal(swVer, appVer, 'sw/app version mismatch');
assert.ok(swVer >= 637, `expected >= v637, got v${swVer}`);

const css = fs.readFileSync('css/ux-polish.css', 'utf8');
assert.ok(css.includes('.p710-spell-acts') && css.includes('display: flex'), 'CSS must define flex .p710-spell-acts row');

function mkNode(tag, attrs = {}, children = []) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: attrs.class || '',
    id: attrs.id || '',
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    value: '',
    placeholder: '',
    style: {},
    textContent: '',
    children: [],
    append(...xs) { xs.filter((x) => x != null && x !== false).forEach((x) => this.children.push(x)); },
    appendChild(x) { if (x != null) this.children.push(x); return x; },
    replaceChildren(...xs) { this.children = xs.filter((x) => x != null && x !== false); },
    remove() {},
    focus() {},
    addEventListener() {},
    querySelector(sel) {
      const hit = this._find(sel);
      return hit[0] || null;
    },
    _find(sel, out = []) {
      const match = sel.startsWith('#')
        ? this.id === sel.slice(1)
        : sel.startsWith('.')
          ? (' ' + this.className + ' ').includes(' ' + sel.slice(1) + ' ')
          : this.tagName === sel.toUpperCase();
      if (match) out.push(this);
      this.children.forEach((c) => { if (c && typeof c._find === 'function') c._find(sel, out); });
      return out;
    },
  };
  if (typeof attrs.onclick === 'function') node.onclick = attrs.onclick;
  const flat = [];
  const push = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(push);
    else flat.push(c);
  };
  children.forEach(push);
  if (flat.length && flat.every((x) => typeof x === 'string' || typeof x === 'number')) {
    node.textContent = flat.join('');
  } else {
    flat.forEach((x) => node.children.push(typeof x === 'string' || typeof x === 'number' ? mkNode('#text', {}, [String(x)]) : x));
  }
  return node;
}

const bodyChildren = [];
const sandbox = {
  window: {},
  document: {
    body: { appendChild(n) { bodyChildren.push(n); return n; } },
    addEventListener() {},
    removeEventListener() {},
  },
  localStorage: { getItem: () => null, setItem() {} },
  Date,
  Math,
  setTimeout: () => 0,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.EigoFlowBuildSpellMemoryTip = (w) => `💡 覚え方ヒント（${w}）`;

vm.runInNewContext(fs.readFileSync('js/eiken/writing-spell-dojo.js', 'utf8'), sandbox);
const el = (tag, attrs, ...children) => mkNode(tag, attrs || {}, children);
const mod = sandbox.EigoFlowWritingSpellDojo.create({
  DATA: { settings: { silentMode: true } },
  $: () => null,
  el,
  sfx: { tap() {}, ok() {}, nudge() {} },
  toast() {},
  soundAllowed: () => false,
  speakNow() {},
  kmState: () => ({ targetGrade: '5' }),
  saveData() {},
  p16AllVocabFlat: () => [],
  p67RecordConquered: () => 0,
  p67LaunchConfetti() {},
}, {
  P66_WRITING_SPELLING_50: [
    { w: 'baby', ja: '赤ちゃん', hint: 'The ___ is sleeping.', hintJa: 'その赤ちゃんは眠っています。', grade: '5', hasExample: true },
    { w: 'book', ja: '本', hint: 'I read a ___.', hintJa: '私は本を読みます。', grade: '5', hasExample: true },
  ],
});

mod.p66StartWritingSpellDojo();
const modal = bodyChildren[bodyChildren.length - 1];
assert.ok(modal, 'spell dojo modal should mount');
const card = modal.children[0];
const inp = modal.querySelector('input');
const btnCheck = modal.querySelector('.p602-spell-check-btn');
const btnSkip = modal.querySelector('#btnSpellSkipNext');
const actRow = modal.querySelector('.p710-spell-acts');
const kbd = modal.querySelector('.p582-spell-kbd');

assert.ok(actRow && kbd && btnSkip && btnCheck, 'actRow, kbd, btnSkip, and btnCheck must exist');
const actIdx = card.children.indexOf(actRow);
const kbdIdx = card.children.indexOf(kbd);
assert.ok(actIdx >= 0 && kbdIdx > actIdx, `action row (${actIdx}) must render BEFORE keyboard (${kbdIdx}) so skip button never clips`);

// Submit wrong answer
inp.value = 'babi';
btnCheck.onclick();

assert.equal(btnSkip.hidden, false, 'Skip button must be visible immediately after wrong answer');
assert.equal(btnCheck.hidden, false, 'Retry check button must remain visible after wrong answer');
assert.ok(actRow.children.includes(btnSkip) && actRow.children.includes(btnCheck), 'both buttons must sit inside .p710-spell-acts above keyboard');

console.log('PASS: phase-710-spell-dojo-wrong-skip-visible');
