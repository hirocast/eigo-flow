// Phase 258 (v206) regression guard: #308 Japanese/incomplete template validation, unified English word count, and opinion topic check
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('js/core/grading.js', 'utf8'), sandbox);
const G = sandbox.EigoFlowGrading;

// Dynamic version parity >= 206
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && appVer && swVer === appVer && Number(swVer) >= 206, `Expected >= v206, got sw=${swVer}, app=${appVer}`);

// 1. validateWritingInput blocks empty, incomplete '...' template, and Japanese-only input
assert.equal(G.validateWritingInput('').ok, false);
const tplRes = G.validateWritingInput('I think ... . I have two reasons. First, it is ... because ... .');
assert.equal(tplRes.ok, false);
assert.equal(tplRes.reason, 'template_incomplete');

const jaRes = G.validateWritingInput('私は英語の勉強が好きです。');
assert.equal(jaRes.ok, false);
assert.equal(jaRes.reason, 'not_english');

const okRes = G.validateWritingInput('I think studying English is very useful. First, I can talk with many people.');
assert.equal(okRes.ok, true);

// 2. evaluateWritingWordCount ignores '...' and Japanese tokens
const wcJa = G.evaluateWritingWordCount('日本語だけの文です', false);
assert.equal(wcJa.countForEval, 0, 'Japanese text must count as 0 English words');
const wcTpl = G.evaluateWritingWordCount('I think ... . I have two reasons.', false);
assert.equal(wcTpl.countForEval, 6, 'Ellipsis and period must not be counted as words');

// 3. ZkaiChecklist opinion topic check does not pass off-topic or short text
const zkaiOff = G.evaluateWritingZkaiChecklist('I like apples and bananas very much. They are sweet.', false, { prompt: 'Do you think students should use smartphones at school?' });
const topicChk = zkaiOff.checks.find(c => c.id === 'email_q');
assert.equal(topicChk.ok, false, 'Off-topic opinion must not pass topic check');

// 4. Wiring guards in output, accent, and coach
const outJs = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
const accJs = fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');
const coachJs = fs.readFileSync('js/eiken/writing-coach.js', 'utf8');
assert.ok(outJs.includes('validateWritingInput'), 'app-eiken-output.js must validate before grading');
assert.ok(accJs.includes('validateWritingInput'), 'app-writing-accent.js must validate before rubric grading');
assert.ok(coachJs.includes('validateWritingInput'), 'writing-coach.js must validate before unified grading');
assert.ok(coachJs.includes('まずは英語の文を完成させてから採点しよう'), 'buildWritingGrowthLine must not praise incomplete/non-English input');

console.log('phase-258-writing-validation-wc-sync: PASS');
