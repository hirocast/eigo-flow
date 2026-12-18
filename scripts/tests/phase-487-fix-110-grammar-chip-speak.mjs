// Phase 487 (#110) behavior regression test:
// Step 2/3 Key Grammar 1-tap word-order mini-quiz pronounces each word chip on tap when sound is allowed.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

function makeFakeEl(tag, attrs, ...children) {
  const node = {
    tag,
    attrs: attrs || {},
    children: [],
    style: { cssText: '' },
    textContent: '',
    disabled: !!(attrs && attrs.disabled),
    onclick: attrs && attrs.onclick,
    append(...items) {
      for (const it of items) {
        if (it == null) continue;
        if (typeof it === 'string') node.textContent += it;
        else node.children.push(it);
      }
    },
    appendChild(it) { if (it) node.children.push(it); },
    remove() {},
    set innerHTML(_v) { node.children = []; node.textContent = ''; }
  };
  for (const ch of children) {
    if (ch == null) continue;
    if (typeof ch === 'string') node.textContent += ch;
    else node.children.push(ch);
  }
  return node;
}

function findButtons(root, pred, out = []) {
  if (!root || typeof root !== 'object') return out;
  if (root.tag === 'button' && pred(root)) out.push(root);
  for (const ch of root.children || []) findButtons(ch, pred, out);
  return out;
}

const spoken = [];
let allowSound = true;
const appended = [];

const sandbox = {
  window: {},
  document: {
    body: { appendChild(n) { appended.push(n); } }
  },
  console,
  KUMON_UNITS: [{ id: 'k3_4', title: 'Unit 3-4', grammar: [['k3_4_g1', 'This is the book I bought.', 'これが私の買った本です。', '関係代名詞']] }],
  EIGO_FLOW_READING_VOCAB_BRIDGE: {
    getBridgeWords: () => [],
    getBridgeGrammar: () => ({ unitId: 'k3_4', label: '関係代名詞', example: 'This is the book I bought.', tip: '後ろから名詞を説明' })
  }
};
sandbox.window = sandbox;

vm.runInNewContext(loadSrc('js/eiken/app-eiken-aux.js'), sandbox);
const aux = sandbox.EigoFlowEikenAux.create(
  {
    $: () => null,
    el: makeFakeEl,
    kmState: () => ({}),
    saveData: () => {},
    sfx: { ok: () => {}, ng: () => {}, tap: () => {} },
    soundAllowed: () => allowSound,
    speakNow: (txt) => spoken.push(txt),
    renderHome: () => {}
  },
  {
    p96BuildGrammarMiniQuiz: () => [{
      id: 'k3_4_g1',
      en: 'This is the book I bought.',
      ja: 'これが私の買った本です。',
      hint: '関係代名詞',
      endPunct: '.',
      answer: ['This', 'is', 'the', 'book', 'I', 'bought'],
      shuffled: ['book', 'This', 'is', 'the', 'bought', 'I']
    }]
  }
);

aux.p94OpenGrammarBridge('er3_1', () => {});
assert.equal(appended.length, 1, '#110: grammar modal rendered');

const thisBtn = findButtons(appended[0], (b) => b.textContent === 'This')[0];
assert.ok(thisBtn && typeof thisBtn.onclick === 'function', '#110: "This" word chip button exists');
thisBtn.onclick();
assert.deepEqual(spoken, ['This'], '#110: tapping "This" chip calls speakNow("This") when sound is allowed');

// When sound is muted, tapping another chip must not call speakNow
allowSound = false;
const isBtn = findButtons(appended[0], (b) => b.textContent === 'is')[0];
assert.ok(isBtn && typeof isBtn.onclick === 'function', '#110: "is" word chip button exists after re-render');
isBtn.onclick();
assert.deepEqual(spoken, ['This'], '#110: tapping chip when muted does not call speakNow');

console.log('PASS #110: Step 2/3 grammar 1-tap word-order chip speaks word on tap');
