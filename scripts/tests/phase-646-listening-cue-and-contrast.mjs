import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('js/step/app-diag-clinic.js', 'utf8');
const fnStart = src.indexOf('function p13SpecificWrongReason(');
const fnEnd = src.indexOf('// Upgrade Phase 1', fnStart);
assert.ok(fnStart >= 0 && fnEnd > fnStart, 'p13SpecificWrongReason must exist in app-diag-clinic.js');
const fnCode = src.slice(fnStart, fnEnd);

const ctx = { window: {}, console };
vm.createContext(ctx);
vm.runInContext(fnCode, ctx);
const fn = ctx.p13SpecificWrongReason;

// 1. el5_2: post office (right vs left) must cite B's line, NOT A's question
const el5_2 = {
  id: 'el5_2',
  _part: 'listening',
  script: 'A: Excuse me, where is the post office?\nB: Go straight and turn left at the bank.\nQ: How does the person get to the post office?',
  exp: 'turn left at the bank（銀行で左に曲がる）です。'
};
const r1 = fn('Turn right at the bank.', 'Turn left at the bank.', el5_2);
assert.ok(r1.includes('Go straight and turn left at the bank.'), `Must cite B's evidence line, got: ${r1}`);
assert.ok(!r1.includes('Excuse me, where is the post office?'), `Must NOT cite A's question, got: ${r1}`);
assert.ok(r1.includes('right') && r1.includes('left'), `Must contrast right vs left, got: ${r1}`);
assert.ok(!r1.includes('内容が合いません'), `Must avoid vague template wording, got: ${r1}`);

// 2. Question line (Q:) must never be selected as evidence
const elQ = {
  id: 'el_test_q',
  _part: 'listening',
  script: 'A: Do you want tea or coffee?\nB: I prefer hot tea today.\nQ: What does the speaker want?',
  exp: 'hot tea と言っています。'
};
const r2 = fn('Cold coffee', 'Hot tea', elQ);
assert.ok(r2.includes('I prefer hot tea today.'), `Must cite B's answer line, got: ${r2}`);
assert.ok(!r2.includes('What does the speaker want?'), `Must skip Q: line, got: ${r2}`);

console.log('PASS phase-646-listening-cue-and-contrast');
