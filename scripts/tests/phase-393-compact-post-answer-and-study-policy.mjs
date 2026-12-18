// Phase 393 regression tests for #684 & #645:
// - #684: Post-answer compact layout (2-col compact choices, tighter padding) + duplicate explanation removal
// - #645: Study priority policy (pass-fast -> full-score mastery) 5-step ordering & active step switching
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const cssSrc = fs.readFileSync('css/styles.css', 'utf8');
const afSrc = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const vrSrc = fs.readFileSync('js/vocab/vocab-revenge-stages.js', 'utf8');

// #684: CSS compact layout rules after grading
assert.ok(cssSrc.includes('#ekStageWrap:has(#ekExplainBox:not([hidden])) .ek-choices'), '#684: graded choices must compact into 2-col grid');
assert.ok(cssSrc.includes('grid-template-columns: 1fr 1fr'), '#684: compact grid rule required');
assert.ok(cssSrc.includes('min-height: 36px'), '#684: compact choice min-height required');

// #684: VM test for dedupeExplanationLines
const sbAf = { console, Array, Object, String, Number, Boolean, RegExp, Date };
sbAf.window = sbAf;
sbAf.globalThis = sbAf;
vm.runInNewContext(afSrc, sbAf, { filename: 'js/core/answer-feedback.js' });
const af = sbAf.EigoFlowAnswerFeedback;
assert.equal(typeof af.dedupeExplanationLines, 'function', '#684: dedupeExplanationLines must be exported');

const mockBox = {
  children: [
    { className: 'p268-explain-body', textContent: 'instead of は「〜の代わりに」という意味です。', hidden: false },
    { className: 'distractor-why-line', textContent: 'instead of は「〜の代わりに」という意味です。', hidden: false },
    { className: 'distractor-why-line', textContent: 'across from は「〜の向かいに」という意味です。', hidden: false }
  ]
};
const deduped = af.dedupeExplanationLines(mockBox);
assert.equal(deduped, 1, '#684: duplicate explanation line must be hidden');
assert.equal(mockBox.children[0].hidden, false);
assert.equal(mockBox.children[1].hidden, true);
assert.equal(mockBox.children[2].hidden, false);

// #645: VM test for STUDY_PRIORITY_POLICY & getStudyPrioritySteps
const sbVr = { console, Date, Math, Array, Object, String, Number, Boolean, RegExp };
sbVr.window = sbVr;
sbVr.globalThis = sbVr;
vm.runInNewContext(vrSrc, sbVr, { filename: 'js/vocab/vocab-revenge-stages.js' });
const vr = sbVr.EigoFlowVocabRevenge;

assert.ok(vr.STUDY_PRIORITY_POLICY && Array.isArray(vr.STUDY_PRIORITY_POLICY.steps) && vr.STUDY_PRIORITY_POLICY.steps.length === 5, '#645: 5-step study policy required');
const pre = vr.getStudyPrioritySteps(35);
assert.equal(pre.phase, 'pass_fast');
assert.equal(pre.activeStep, 1, '#645: pre-pass active step must be 1 (Lv.1-2 vocab)');
assert.equal(pre.steps[0].isCurrent, true);

const post = vr.getStudyPrioritySteps(80);
assert.equal(post.phase, 'mastery');
assert.equal(post.activeStep, 5, '#645: post-pass active step must be 5 (spelling/writing mastery)');
assert.equal(post.steps[4].isCurrent, true);

console.log('PASS phase-393-compact-post-answer-and-study-policy (#684/#645 verified)');
