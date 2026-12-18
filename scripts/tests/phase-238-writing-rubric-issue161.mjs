import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (p) => fs.readFileSync(p, 'utf8');

// 1. Version parity (>= v190)
const sw = read('sw.js');
const app = read('js/app.js');
const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = app.match(/['"]v(\d+)['"]/);
assert.ok(swM && appM, 'sw.js and js/app.js version tags must exist');
assert.equal(swM[1], appM[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swM[1]) >= 190, 'version must be >= 190');

// 2. Load writing-coach.js in VM & verify Repro A and Repro B from #161
const ctx = { window: {}, document: {}, localStorage: { getItem: () => null, setItem: () => {} }, console };
ctx.window = ctx;
vm.runInNewContext(read('js/data/writing-coach-data.js'), ctx);
vm.runInNewContext(read('js/eiken/writing-coach.js'), ctx);
const wc = ctx.EigoFlowWritingCoach;

const reproA = 'Yes, I like to travel to foreign countries. First, I can learn about different cultures and meet many people. Second, traveling is fun and gives me good memories.';
const resA = wc.mergeAndCorrectEssay(reproA, [], false);
assert.equal(resA.issues.length, 0, 'Repro A should have 0 writing-coach issues');
assert.equal(resA.changed, false, 'Repro A should not be rewritten');

const reproB = 'i like travel. because fun';
const resB = wc.mergeAndCorrectEssay(reproB, [], false);
assert.ok(resB.issues.length >= 3, 'Repro B should flag multiple real grammar/structure issues');
assert.ok(!/\bBecause fun\b/.test(resB.correctedText), 'Repro B correctedText must not output broken "Because fun."');
assert.ok(/like to travel/i.test(resB.correctedText), 'Repro B must suggest "like to travel"');
assert.ok(/it is fun/i.test(resB.correctedText), 'Repro B must fix "because fun" fragment with subject+verb');

// 3. Verify js/core/app-audio-speech.js inflection matching (gives -> give must NOT flag)
const audioSrc = read('js/core/app-audio-speech.js');
assert.ok(audioSrc.includes('inDictWithInflection'), 'runLocalPrecisionCheck must use inDictWithInflection');
assert.ok(audioSrc.includes("word.endsWith('s')"), 'inflection matcher must strip trailing -s before -es');

// 4. Verify js/eiken/app-writing-accent.js rubric structure & non-contradictory advice
const accentSrc = read('js/eiken/app-writing-accent.js');
assert.ok(accentSrc.includes('hasFirstMarker && hasSecondMarker && sents.length >= 3'), 'First+Second+3 sents must earn structure 4/4');
assert.ok(accentSrc.includes('!hasFirstMarker || !hasSecondMarker'), 'First/Second advice must only trigger when missing');
assert.ok(accentSrc.includes('hasCapOrPunctErr'), 'Capitalization/period advice must only trigger when actually broken');

// 5. Verify js/eiken/app-eiken-output.js score hierarchy label
const outSrc = read('js/eiken/app-eiken-output.js');
assert.ok(outSrc.includes('基本チェック達成度'), 'Instant check must clarify hierarchy vs official 16-point score');

console.log('PASS: phase-238-writing-rubric-issue161.mjs');
