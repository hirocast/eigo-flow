// Phase 174 regression test: S10 dictation must finish on a result screen
// (accuracy + missed sentences + next-print CTA) instead of silently looping
// from the last sentence back to sentence 1, and completion must advance
// today's print count exactly once via dailyPrintHistory.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/fluency/study-suite-rlu-dictation.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/fluency/study-suite.js'), 'utf8');
const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

// --- source wiring: no modulo loop, finish path present, safety invariants ---
assert.ok(!/\(lineIdx\s*\+\s*1\)\s*%\s*lines\.length/.test(src), 'no silent modulo loop back to sentence 1');
for (const sym of ['結果を見る', '間違えた文', '正答率', 'summarizeDictationResults', 'recordDailyPrintOnce', 'dailyPrintHistory', '次のプリントへ進む']) {
  assert.ok(src.includes(sym), `study-suite.js contains ${sym}`);
}
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(!/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(src), 'no UTC date slice');
assert.ok(/eigo-flow-v\d+/.test(swJs), 'sw.js cache version present');
assert.ok(swJs.includes("'./js/fluency/study-suite.js'"), 'sw.js precaches study-suite.js');

// --- load module in a fake window ---
const sandbox = { console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const api = sandbox.EigoFlowStudySuite;
assert.ok(api, 'exports EigoFlowStudySuite');
assert.equal(typeof api.summarizeDictationResults, 'function', 'exports summarizeDictationResults');
assert.equal(typeof api.recordDailyPrintOnce, 'function', 'exports recordDailyPrintOnce');

// --- summary: accuracy, missed lines only, revealed flag preserved ---
const sum = api.summarizeDictationResults([
  { line: 'I went to school yesterday.', total: 2, correct: 2, missedWords: [], revealed: false },
  { line: 'She reads books every day.', total: 3, correct: 1, missedWords: ['reads', 'every'], revealed: true },
  null,
]);
assert.equal(sum.total, 5, 'total blanks summed');
assert.equal(sum.correct, 3, 'correct blanks summed');
assert.equal(sum.rate, 60, 'rate is percent');
assert.equal(sum.lineCount, 2, 'null results ignored');
assert.equal(sum.missedLines.length, 1, 'only missed lines listed');
assert.equal(sum.missedLines[0].missedWords.join(','), 'reads,every', 'missed words preserved');
assert.equal(sum.missedLines[0].revealed, true, 'revealed flag preserved');
assert.equal(api.summarizeDictationResults([]).rate, 0, 'empty session rate is 0, not NaN');

// --- print count: increments dailyPrintHistory for the local date key ---
const ks = {};
assert.equal(api.recordDailyPrintOnce(ks, '2026-12-15'), 1, 'first completion counts 1 print');
assert.equal(ks.dailyPrintHistory['2026-12-15'], 1, 'history stored under date key');
assert.equal(api.recordDailyPrintOnce(ks, '2026-12-15'), 2, 'a second distinct session counts another');
assert.equal(api.recordDailyPrintOnce(null, '2026-12-15'), null, 'missing state returns null, no crash');
assert.equal(api.dictationLocalDateKey(new Date(2026, 0, 5)), '2026-01-05', 'local date key is zero-padded YYYY-MM-DD');

// --- audit-guard PDCA improvement: silent-loop guard actually fires ---
const guard = await import(path.join(repoRoot, 'scripts/audit-guard.mjs'));
assert.equal(typeof guard.checkDictationFinishWiring, 'function', 'audit-guard exports checkDictationFinishWiring');
const looping = guard.checkDictationFinishWiring([
  { name: 'study-suite.js', content: 'lineIdx = (lineIdx + 1) % lines.length; render();' },
]);
assert.equal(looping.wired, false, 'looping dictation is rejected');
assert.ok(looping.errors.some((e) => e.includes('[DICTATION-FINISH]')), 'error is tagged [DICTATION-FINISH]');
const real = guard.checkDictationFinishWiring([{ name: 'study-suite.js', content: src }]);
assert.equal(real.errors.length, 0, 'current study-suite.js passes the finish guard: ' + real.errors.join(' | '));
assert.equal(real.wired, true, 'current wiring reported as wired');

console.log('PASS: Phase 174 dictation finish (result screen, missed lines, print count, no silent loop)');
