import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const clData = fs.readFileSync('js/data/core-logic-data.js', 'utf8');
const clLogic = fs.readFileSync('js/vocab/core-logic.js', 'utf8');
const epG5a = fs.readFileSync('js/data/word-episodes-g5-a.js', 'utf8');
const afJs = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const spellJs = fs.readFileSync('js/eiken/writing-spell-dojo.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((appSrc.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 633 && swV === appV, `sw/app mismatch: sw=${swV} app=${appV}`);

function makeEl(tag, attrs, ...children) {
  attrs = attrs || {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    value: attrs.value || '',
    hidden: !!attrs.hidden,
    disabled: !!attrs.disabled,
    textContent: '',
    style: { cssText: attrs.style || '', color: '' },
    children: [],
    onclick: attrs.onclick || null,
    append(...args) { args.flat().forEach(c => { if (c != null) node.children.push(c); }); },
    appendChild(c) { if (c != null) node.children.push(c); return c; },
    replaceChildren(...args) { node.children = []; node.textContent = ''; node.append(...args); },
    remove() {},
    addEventListener() {},
    removeEventListener() {},
    click() { if (typeof node.onclick === 'function') node.onclick(); },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (typeof c === 'string') continue;
          if (cls && String(c.className || '').split(/\s+/).includes(cls)) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    }
  };
  for (const ch of children.flat()) {
    if (ch == null) continue;
    if (typeof ch === 'string' || typeof ch === 'number') node.textContent += String(ch);
    else node.children.push(ch);
  }
  return node;
}

const bodyEl = makeEl('body');
const box = {
  window: {},
  globalThis: {},
  document: {
    body: bodyEl,
    getElementById: () => null,
    addEventListener() {},
    removeEventListener() {}
  },
  localStorage: { getItem: () => null, setItem() {} },
  Date, Math, Array, Object, String, Number, Boolean, RegExp, console
};
box.window = box;
box.globalThis = box;
vm.runInNewContext(clData + '\n' + clLogic + '\n' + epG5a + '\n' + afJs + '\n' + spellJs, box);

const app = {
  $: () => null,
  el: makeEl,
  sfx: { tap() {}, ok() {}, nudge() {} },
  toast() {},
  soundAllowed: () => false,
  speakNow() {},
  saveData() {},
  kmState: () => ({ targetGrade: '5', spellMastered: {} }),
  p67RecordConquered: () => 0,
  p67LaunchConfetti() {},
  DATA: { settings: { silentMode: true, sound: false } },
  P66_WRITING_SPELLING_50: [
    { w: 'baby', ja: 'あかちゃん', hint: 'The _____ is sleeping.', hintJa: 'あかちゃんが眠っています。', grade: '5' },
    { w: 'cousin', ja: 'いとこ', hint: 'My _____ lives in Osaka.', hintJa: 'いとこは大阪に住んでいます。', grade: '5' }
  ]
};

const mod = box.EigoFlowWritingSpellDojo.create(app, { P66_WRITING_SPELLING_50: app.P66_WRITING_SPELLING_50 });

// 1. Word-specific memory tips (WORD_EPISODES + structural fallbacks)
const babyTip = box.EigoFlowBuildSpellMemoryTip('baby');
const cousinTip = box.EigoFlowBuildSpellMemoryTip('cousin');
assert.ok(babyTip.includes('💡 覚え方：') && babyTip.includes('ba-ba'), `baby tip must use episode root, got: ${babyTip}`);
assert.ok(cousinTip.includes('💡 覚え方：') && cousinTip.includes('co-'), `cousin tip must use episode root, got: ${cousinTip}`);
assert.ok(box.EigoFlowBuildSpellMemoryTip('qqqzz').includes('zz'), 'fallback detects double letters');
assert.ok(box.EigoFlowBuildSpellMemoryTip('wryly').includes('黙字'), 'fallback detects silent letters');

// 2. End-to-end UI state: wrong attempt keeps keyboard & shows tip; correct attempt hides keyboard & shows next button + tip
mod.p66StartWritingSpellDojo();
const modal = bodyEl.children[bodyEl.children.length - 1];
const inp = modal.querySelector('.p66-spell-inp');
const kbd = modal.querySelector('.p582-spell-kbd');
const tip = modal.querySelector('.p705-spell-tip');
const btnCheck = modal.querySelector('.p602-spell-check-btn');
const btnNext = modal.querySelector('.p602-spell-next-btn');

assert.equal(kbd.hidden, false, 'keyboard visible before grading');
assert.equal(tip.hidden, true, 'tip hidden before grading');
assert.equal(btnNext.hidden, true, 'next button hidden before grading');

// Wrong attempt
inp.value = 'wrong';
btnCheck.click();
assert.equal(tip.hidden, false, 'tip shown after wrong attempt');
assert.ok(tip.textContent.includes('💡 覚え方：'), 'tip has 覚え方 label on wrong attempt');
assert.equal(kbd.hidden, false, 'keyboard stays visible for rewrite after wrong attempt');

// Correct attempt (find which word was drawn first)
const targetWord = tip.textContent.includes('ba-ba') ? 'baby' : 'cousin';
inp.value = targetWord;
btnCheck.click();
assert.equal(kbd.hidden, true, 'keyboard MUST hide after solved so 次の単語へ fits without scrolling');
assert.equal(btnNext.hidden, false, 'next button visible after solved');
assert.equal(tip.hidden, false, 'tip stays visible after solved');

console.log('PASS: phase-705-spell-dojo-next-visibility-and-tip');
