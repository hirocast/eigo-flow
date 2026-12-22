#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(process.cwd());
const afSrc = fs.readFileSync(path.join(root, 'js/core/answer-feedback.js'), 'utf8');
const runSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');

const ctx = { window: {}, console };
vm.runInNewContext(afSrc, ctx);
const api = ctx.window.EigoFlowAnswerFeedback;

// 1. Multi-word chip "every day." stays 1 unit even when passed as flat string
const eo5_3 = {
  _part: 'order',
  chunks: ['Ken', 'studies', 'science', 'hard', 'every day.'],
  ans: 'Ken studies science hard every day.',
  exp: '主語(Ken)＋動詞(studies)＋目的語(science)＋副詞(hard＝熱心に)＋時(every day＝毎日)。'
};
const diffFlat = api.computeOrderWordDiff('Ken science studies hard every day', eo5_3.ans, eo5_3.chunks);
assert.equal(diffFlat.userTokens.length, 5, 'every day must stay 1 chip token, not split into 2');
assert.equal(diffFlat.expectedTokens.length, 5, 'expectedTokens must have 5 chips');
assert.equal(diffFlat.userTokens[4], 'every day', '5th user chip must be "every day"');
assert.deepEqual(Array.from(diffFlat.diffs, d => d.pos), [2, 3], 'Only positions 2 and 3 differ; matching pos 5 must NOT be in diffs');

// 2. Multi-word chips via explicit userChips array
const diffChips = api.computeOrderWordDiff(
  'It is for us important to practice English every day.',
  'It is important for us to practice English every day.',
  ['It is', 'important', 'for us', 'to practice', 'English every day.'],
  ['It is', 'for us', 'important', 'to practice', 'English every day']
);
assert.equal(diffChips.userTokens.length, 5, '5 multi-word chips preserved');
assert.deepEqual(Array.from(diffChips.diffs, d => d.pos), [2, 3], 'Only swapped chips 2 and 3 flagged; matching multi-word chips excluded');

// 3. Grammar glossary includes 原形 when present in explanation
const genkeiNotes = api.extractGrammarGlossaryNotes('It is + 形容詞 + for 人 + to 動詞の原形。', 3);
assert.ok(genkeiNotes.some(g => g.term === '原形'), '原形 must be explained in 1-line grammar glossary');

// 4. app-eiken-run.js skips legacy p243-order-diff when unified buildOrderDiffAndGlossaryBox is available (no duplicate diff)
assert.ok(runSrc.includes('hasUnifiedDiff665'), 'app-eiken-run.js must deduplicate legacy p243-order-diff when unified diff box is active');
assert.ok(runSrc.includes('_p665PickedChips'), 'app-eiken-run.js must pass picked chip boundaries to answer recorder');
assert.ok(Buffer.byteLength(runSrc, 'utf8') < 81920, 'app-eiken-run.js stays under 80 KiB');

console.log('PASS phase-665-order-diff-chip-unit-dedupe');
