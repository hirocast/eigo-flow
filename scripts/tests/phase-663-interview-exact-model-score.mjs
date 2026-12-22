#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(process.cwd());
const gradingSrc = fs.readFileSync(path.join(root, 'js/core/grading.js'), 'utf8');
const rehearsalSrc = fs.readFileSync(path.join(root, 'js/eiken/app-exam-rehearsal.js'), 'utf8');

const ctx = { window: {}, console };
vm.runInNewContext(gradingSrc, ctx);
const { evaluateInterviewResponse } = ctx.window.EigoFlowGrading;
assert.equal(typeof evaluateInterviewResponse, 'function', 'evaluateInterviewResponse must be exported');

// 1. Exact model answer on Q3 non-progressive ("They are under the table.") -> 5/5, no ~ing advice
const q3Exact = evaluateInterviewResponse(
  2,
  'Where are the shoes?',
  'They are under the table.',
  'They are under the table.',
  100
);
assert.equal(q3Exact.pts, 5, 'Exact model answer must score 5/5');
assert.ok(!/ing|going to/i.test(q3Exact.reason), 'Exact non-progressive model answer must not mention ~ing/going to');

// 2. Contraction / punctuation variant of exact model answer -> 5/5
const q3Contracted = evaluateInterviewResponse(
  2,
  'Where are the shoes?',
  'They are under the table.',
  "They're under the table",
  80
);
assert.equal(q3Contracted.pts, 5, 'Normalized contraction variant of model answer must score 5/5');

// 3. Slash-separated alternative model answer -> 5/5
const q2Alt = evaluateInterviewResponse(
  1,
  'What is the boy going to do?',
  'He is going to play tennis. / He is going to play soccer.',
  'He is going to play soccer.',
  95
);
assert.equal(q2Alt.pts, 5, 'Second slash-separated model alternative must score 5/5');

// 4. Non-progressive Q3 partial/alternative answer -> state/location feedback, NOT ~ing advice
const q3Partial = evaluateInterviewResponse(
  2,
  'Where are the shoes?',
  'They are under the table.',
  'Under the table',
  60
);
assert.equal(q3Partial.pts, 3, 'Short phrase on non-progressive Q3 should get 3/5');
assert.ok(!/ing|going to/i.test(q3Partial.reason), 'Non-progressive Q3 feedback must not suggest ~ing/going to');

// 5. Non-progressive Q3 full state sentence -> 5/5
const q3AltFull = evaluateInterviewResponse(
  2,
  'Where are the shoes?',
  'They are under the table.',
  'The shoes are under the table.',
  70
);
assert.equal(q3AltFull.pts, 5, 'Valid state/location full sentence on non-progressive Q3 must score 5/5');

// 6. Progressive Q2 without ~ing still advises is/are ~ing
const q2NoProg = evaluateInterviewResponse(
  1,
  'What is the woman doing?',
  'She is reading a book.',
  'She read a book yesterday.',
  50
);
assert.equal(q2NoProg.pts, 4, 'Progressive Q2 without ~ing should score 4/5');
assert.ok(/is\/are ~ing/.test(q2NoProg.reason), 'Progressive Q2 should still advise is/are ~ing');

// 7. Result card clarifies self-check reading score, attitude basis, and CSE explanation
assert.ok(rehearsalSrc.includes('readViaMic'), 'rehearsal tracks mic vs self-check reading score');
assert.ok(rehearsalSrc.includes('（自己採点）'), 'result card labels self-checked reading score');
assert.ok(rehearsalSrc.includes('アティチュード＝音読＋Q&A回答数で算出'), 'result card explains attitude calculation');
assert.ok(rehearsalSrc.includes('CSE＝英検共通スコア'), 'result card explains CSE score');
assert.ok(Buffer.byteLength(rehearsalSrc, 'utf8') < 81920, 'app-exam-rehearsal.js stays under 80 KiB');

console.log('PASS phase-663-interview-exact-model-score');
