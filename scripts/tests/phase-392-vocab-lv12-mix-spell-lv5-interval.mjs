// Phase 392 regression tests for #638, #644, #646, #665:
// - #638: Spell Dojo unified with Vocab 5-stage framework (Stage 5 = no-hint spelling)
// - #644: Level mix profile prioritizes Lv.1-2 (75%) before pass line, shifts to Lv.3-5 (60%) after
// - #646: Picture-reveal word quiz (絵あわせ単語) expands round size from 8 -> 12 words
// - #665: Return-to-vocab trigger fires after 5-10 min non-vocab study or 2+ consecutive non-vocab sheets
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const vrSrc = fs.readFileSync('js/vocab/vocab-revenge-stages.js', 'utf8');
const kfSrc = fs.readFileSync('js/vocab/app-kotoba-flow.js', 'utf8');
const waSrc = fs.readFileSync('js/eiken/writing-spell-dojo.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');

const sb = { console, Date, Math, Array, Object, String, Number, Boolean, RegExp };
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(vrSrc, sb, { filename: 'js/vocab/vocab-revenge-stages.js' });
const vr = sb.EigoFlowVocabRevenge;

// #638: SPELL_DOJO_STAGE === 5 + Spell Dojo records hit/miss into VocabRevenge
assert.equal(vr.SPELL_DOJO_STAGE, 5, '#638: Spell Dojo must map to Vocab Stage 5');
assert.ok(waSrc.includes('EigoFlowVocabRevenge.recordVocabHit') && waSrc.includes('level: 5'), '#638: Spell Dojo hit must sync to Stage 5');
assert.ok(waSrc.includes('EigoFlowVocabRevenge.recordVocabMiss'), '#638: Spell Dojo miss must sync to Stage 5');
assert.ok(waSrc.includes('スペル道場・Lv.5統合'), '#638: Spell Dojo header must clearly state Lv.5 integration');

// #644: computeLevelMixProfile before vs after pass line (65%)
const prePass = vr.computeLevelMixProfile(40);
assert.equal(prePass.phase, 'pass_fast');
assert.equal(prePass.lv12Ratio, 0.75, '#644: Pre-pass mode must allocate 75% to Lv.1-2');
assert.equal(prePass.lv35Ratio, 0.25);

const postPass = vr.computeLevelMixProfile(70);
assert.equal(postPass.phase, 'mastery');
assert.equal(postPass.lv12Ratio, 0.40, '#644: Post-pass mode must shift to Lv.3-5 (60%)');
assert.equal(postPass.lv35Ratio, 0.60);

assert.ok(kfSrc.includes('computeLevelMixProfile'), '#644: Kotoba Flow lobby must show current level-mix focus');

// #646: Picture-reveal word quiz round expanded to 12 words
assert.ok(kfSrc.includes('Math.min(12, orderedPool.length)'), '#646: 絵あわせ単語 round must support 12 words');

// #665: shouldReturnToVocab behavior
assert.equal(vr.shouldReturnToVocab(3, 1).returnToVocab, false, '#665: 3 min / 1 sheet should continue non-vocab');
assert.equal(vr.shouldReturnToVocab(5, 1).returnToVocab, true, '#665: 5 min non-vocab must return to vocab');
assert.equal(vr.shouldReturnToVocab(10, 0).reason, 'time_max', '#665: 10 min non-vocab must trigger time_max return');
assert.equal(vr.shouldReturnToVocab(2, 2).returnToVocab, true, '#665: 2 consecutive non-vocab sheets must return to vocab');

console.log('PASS phase-392-vocab-lv12-mix-spell-lv5-interval (#638/#644/#646/#665 verified)');
