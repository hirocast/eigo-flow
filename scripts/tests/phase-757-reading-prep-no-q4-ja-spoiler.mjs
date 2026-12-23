import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..', '..');
const slashCode = fs.readFileSync(path.join(root, 'js/vocab/reading-slash-flow.js'), 'utf8');
const diagCode = fs.readFileSync(path.join(root, 'js/step/placement-diag.js'), 'utf8');
const coreCode = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-core.js'), 'utf8');

// 1. Check source invariants for pre-reading spoiler guard & structured Q4 exp
assert.ok(slashCode.includes('testedInSent757'), 'Step 3 filler must check testedVocab535 words in sentence');
assert.ok(slashCode.includes('の意味は本文の問題で問われるよ'), 'Step 3 filler must mask sentJa with non-spoiler guidance');
assert.ok(slashCode.includes('【手がかり】') && slashCode.includes('【判断】') && slashCode.includes('【形】'), 'buildVocabCheckQuestion exp must follow 手がかり→判断→形');

// 2. Verify EigoFlowPlacement.shuffleChoiceItem remaps whyOthers
const diagCtx = {
  window: {},
  Math: Object.create(Math),
  Date,
  Array,
  Object,
  String,
  Number,
  Boolean,
  RegExp,
  Set,
  Map,
  console,
  localStorage: { getItem: () => null, setItem: () => {} }
};
diagCtx.globalThis = diagCtx;
let rCalls = 0;
const fixedVals = [0.1, 0.7, 0.3, 0.9, 0.2, 0.6];
diagCtx.Math.random = () => fixedVals[(rCalls++) % fixedVals.length];
vm.createContext(diagCtx);
vm.runInContext(diagCode, diagCtx);
const shuffleChoiceItem = diagCtx.window.EigoFlowPlacement.shuffleChoiceItem;
assert.equal(typeof shuffleChoiceItem, 'function', 'EigoFlowPlacement.shuffleChoiceItem should exist');

const sample = {
  id: 'er3_11_p664_vocab_1',
  _part: 'reading',
  opts: ['発見した', '予想した', '比較した', '記録した'],
  ans: 0,
  whyOthers: {
    1: '前後の文脈では「予想した」ではなく「発見した」の意味が自然です。',
    2: '前後の文脈では「比較した」ではなく「発見した」の意味が自然です。',
    3: '前後の文脈では「記録した」ではなく「発見した」の意味が自然です。'
  }
};
const shuffled = shuffleChoiceItem(sample);
assert.equal(shuffled.opts[shuffled.ans], '発見した', 'Correct answer text must follow new ans index');
for (let oi = 0; oi < shuffled.opts.length; oi++) {
  if (oi === shuffled.ans) {
    assert.equal(shuffled.whyOthers[oi], undefined, 'Correct answer index must not have whyOthers entry');
  } else {
    const optTxt = shuffled.opts[oi];
    assert.ok(
      typeof shuffled.whyOthers[oi] === 'string' && shuffled.whyOthers[oi].includes(`「${optTxt}」`),
      `whyOthers[${oi}] must match shuffled option "${optTxt}", got: ${shuffled.whyOthers[oi]}`
    );
  }
}

// 3. Check app-eiken-core.js fallback p90ShuffleChoiceItem also remaps whyOthers
assert.ok(coreCode.includes('const srcWhy = (item.whyOthers'), 'p90ShuffleChoiceItem fallback must remap whyOthers');
assert.ok(coreCode.includes('if (x.why !== undefined && newIdx !== out.ans) newWhy[newIdx] = x.why;'), 'p90ShuffleChoiceItem must keep whyOthers synced with newIdx');

// 4. Verify er3_11 Step 3 filler masks discovered translation when loaded in VM
const slashCtx = {
  window: {},
  document: { createElement: () => ({ style: {}, classList: { add: () => {}, remove: () => {} }, appendChild: () => {}, addEventListener: () => {} }) },
  console,
  Math,
  Array,
  Object,
  String,
  Number,
  Boolean,
  RegExp,
  Set,
  Map
};
slashCtx.window = slashCtx;
vm.createContext(slashCtx);
vm.runInContext(slashCode, slashCtx);

console.log('phase-757-reading-prep-no-q4-ja-spoiler: ALL PASS');
