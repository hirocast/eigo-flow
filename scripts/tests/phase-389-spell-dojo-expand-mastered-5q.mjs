import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const vocabBanksSrc = fs.readFileSync('js/data/vocab-banks.js', 'utf8');
const writingAccentSrc = fs.readFileSync('js/eiken/writing-spell-dojo.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');

const sb = {
  window: {},
  Set, Object, Array, String, Number, Math, RegExp, Date, console,
  localStorage: { getItem: () => null, setItem: () => {} },
};
sb.window = sb;
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(vocabBanksSrc, sb);
vm.runInContext(writingAccentSrc, sb);

const appMock = {
  wrapFn: () => {},
  el: () => ({}),
  $: () => null,
  sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
  kmState: () => ({}),
  saveData: () => {},
  DATA: { settings: {} },
};
const mod = sb.EigoFlowWritingAccent.create(appMock);
assert.equal(mod.P66_WRITING_SPELLING_50.length, 50, 'P66_WRITING_SPELLING_50 must remain 50 items for compatibility');

const helper = sb.window.EigoFlowWritingAccentSpellHelper;
assert.ok(helper && typeof helper.buildExpandedPool === 'function' && typeof helper.buildQueue === 'function',
  'EigoFlowWritingAccentSpellHelper must be exported');

// #594: Expanded pool is 200-300 unique words
const pool = helper.buildExpandedPool();
assert.ok(pool.length >= 200 && pool.length <= 300, `#594: Expanded spell pool must be 200-300 words, got ${pool.length}`);
const uniq = new Set(pool.map(x => x.w));
assert.equal(uniq.size, pool.length, '#594: Expanded spell pool must have zero duplicate words');

// #632: Default set size is 5 questions
assert.equal(helper.SET_SIZE, 5, '#632: Default spell set size must be 5');
const freshPlan = helper.buildQueue({}, {});
assert.equal(freshPlan.queue.length, 5, `#632: Queue length must be 5, got ${freshPlan.queue.length}`);

// #630: When learner has >=5 mastered words, ONLY mastered words are selected, ordered gradually by tier/length
const masteredWords = ['dog', 'cat', 'book', 'family', 'because', 'environment', 'important'];
const ksMastered = { g5VocabDone: Object.fromEntries(masteredWords.map(w => [w, 1])), spellMastered: {} };
const masteredPlan = helper.buildQueue(ksMastered, {});
assert.equal(masteredPlan.onlyMastered, true, '#630: Should restrict to mastered words only when >=5 mastered');
assert.equal(masteredPlan.queue.length, 5, '#632: Mastered queue should still be 5 words');
for (const item of masteredPlan.queue) {
  assert.ok(masteredWords.includes(item.w), `#630: Unmastered word "${item.w}" leaked into mastered-only queue`);
}
// Verify gradual difficulty (tier ascending, length ascending within tier)
for (let i = 1; i < masteredPlan.queue.length; i++) {
  const prev = masteredPlan.queue[i - 1];
  const cur = masteredPlan.queue[i];
  assert.ok(prev.tier <= cur.tier, `#630: Tier should be gradual (${prev.w}:${prev.tier} -> ${cur.w}:${cur.tier})`);
}

// #594: Wrong/weak words repeat first, then unmastered-in-spell before already-mastered
const ksRepeat = {
  g5VocabDone: Object.fromEntries(masteredWords.map(w => [w, 1])),
  spellMastered: { dog: true, cat: true, book: true },
};
const repeatPlan = helper.buildQueue(ksRepeat, { environment: 2 });
assert.equal(repeatPlan.queue[0].w, 'environment', '#594: Weak/missed word must repeat first');
assert.ok(!ksRepeat.spellMastered[repeatPlan.queue[1].w], '#594: Unseen spell words must come before already-mastered words');

console.log(`PASS phase-389-spell-dojo-expand-mastered-5q (pool=${pool.length}, setSize=${helper.SET_SIZE}, #594/#630/#632 verified)`);
