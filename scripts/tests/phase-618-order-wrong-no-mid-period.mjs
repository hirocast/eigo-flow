import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 555, `version must be >= 555 (got ${swVer})`);

// 1. Behavioral test of EigoFlowGrading.formatOrderSentence
const gradingSrc = fs.readFileSync('js/core/grading.js', 'utf8');
const ctx = { window: {}, globalThis: {} };
vm.createContext(ctx);
vm.runInContext(gradingSrc, ctx);
const G = ctx.window.EigoFlowGrading;

assert.equal(typeof G.formatOrderSentence, 'function', 'formatOrderSentence must be exported');

assert.equal(
  G.formatOrderSentence(['Ken', 'every day.', 'studies', 'science', 'hard'], 'Ken studies science hard every day.'),
  'Ken every day studies science hard.',
  'wrong word order must not insert a mid-sentence period after every day'
);

assert.equal(
  G.formatOrderSentence(['every day.', 'Ken', 'studies', 'science', 'hard'], 'Ken studies science hard every day.'),
  'Every day Ken studies science hard.',
  'leading chunk with trailing period must be capitalized and stripped of mid-sentence period'
);

assert.equal(
  G.formatOrderSentence(['Ken', 'studies', 'science', 'hard', 'every day.'], 'Ken studies science hard every day.'),
  'Ken studies science hard every day.',
  'correct word order must match target sentence with single trailing period'
);

assert.equal(
  G.formatOrderSentence(['you?', 'are', 'How', 'old'], 'How old are you?'),
  'You are how old?',
  'question mark must appear only at sentence end, never mid-sentence'
);

assert.equal(G.formatOrderSentence([], 'Ken studies science hard every day.'), '', 'empty chunks return empty string');

// 2. Wiring verification in app-eiken-run.js and app-eiken-study.js
const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
assert.ok(runSrc.includes('og.formatOrderSentence(pickedTexts, it.ans)'), 'app-eiken-run.js must format order sentences via formatOrderSentence');
assert.ok(runSrc.includes('app.recordEikenAnswer(it, isOk, `正解：${it.ans}（${it.exp}）`, builtDisp);'), 'recordEikenAnswer must receive builtDisp without mid-sentence period');
assert.ok(runSrc.includes('const isOk = built.trim() === it.ans.trim();'), 'exact grading check must remain intact');

const studySrc = fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8');
assert.ok(studySrc.includes('og389.formatOrderSentence(d.pickedIdx.map(idx => it.chunks[idx]), it.ans)'), 'mock review summary must format picked chunks via formatOrderSentence');

console.log('phase-618-order-wrong-no-mid-period: ALL PASS');
