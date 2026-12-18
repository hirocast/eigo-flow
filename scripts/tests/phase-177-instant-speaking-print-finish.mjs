// Phase 177 regression test: finishing an instant-speaking session must
// advance today's print count exactly once (voice or silent mode) and the
// result screen must show that fact. Before this phase the result screen
// showed cleared/mastered counts only, so the auto-nav bundle kept the
// same print count after completion (Phase 176 strict audit).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/fluency/instant-speaking.js'), 'utf8');

// --- source wiring + safety invariants ---
for (const sym of [
  'recordInstantSpeakingPrintOnce',
  'createInstantSpeakingPrintSession',
  '__eigoFlowRecordDailyPrintDone',
  '今日のプリントは',
  '枚完了しました',
  'p177-print-line',
  '次のプリントへ進む',
  'min-height:44px',
]) {
  assert.ok(src.includes(sym), `instant-speaking.js contains ${sym}`);
}
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(!/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(src), 'no UTC date slice');
assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, 'split JS under 100KB');

// --- load module in a fake window (no document: DOM code stays dormant) ---
const sandbox = { console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const api = sandbox.EigoFlowPhase148;
assert.ok(api, 'exports EigoFlowPhase148');
assert.equal(typeof api.createInstantSpeakingPrintSession, 'function', 'exports session factory');
assert.equal(typeof api.recordInstantSpeakingPrintOnce, 'function', 'exports once-only recorder');

// --- completion records the print exactly once, count returned as fact ---
const s1 = api.createInstantSpeakingPrintSession();
let recordCalls = 0;
const done1 = api.recordInstantSpeakingPrintOnce(s1, () => { recordCalls++; return 4; });
assert.equal(done1.already, false, 'first completion records');
assert.equal(done1.printCount, 4, "today's print count returned by recorder");
assert.equal(recordCalls, 1, 'print recorded exactly once');
const again = api.recordInstantSpeakingPrintOnce(s1, () => { recordCalls++; return 5; });
assert.equal(again.already, true, 'second completion is a no-op');
assert.equal(again.printCount, 4, 'print count unchanged on repeat');
assert.equal(recordCalls, 1, 'recorder not called again (no double count)');

// --- missing recorder: completion stays honest (printCount null) ---
const s2 = api.createInstantSpeakingPrintSession();
const done2 = api.recordInstantSpeakingPrintOnce(s2, null);
assert.equal(done2.already, false, 'completion works without recorder');
assert.equal(done2.printCount, null, 'printCount null when recorder unavailable');
assert.equal(api.recordInstantSpeakingPrintOnce(s2, () => 9).already, true, 'no late double record');

// --- throwing / non-numeric recorder never breaks the result screen ---
const s3 = api.createInstantSpeakingPrintSession();
const done3 = api.recordInstantSpeakingPrintOnce(s3, () => { throw new Error('boom'); });
assert.equal(done3.printCount, null, 'throwing recorder yields null count');
const s4 = api.createInstantSpeakingPrintSession();
assert.equal(api.recordInstantSpeakingPrintOnce(s4, () => 'x').printCount, null, 'non-numeric count rejected');
assert.equal(api.recordInstantSpeakingPrintOnce(null, () => 1).printCount, null, 'null session is safe');

// --- audit-guard PDCA improvement: finish-wiring guard actually fires ---
const guard = await import(path.join(repoRoot, 'scripts/audit-guard.mjs'));
assert.equal(typeof guard.checkInstantSpeakingFinishWiring, 'function', 'audit-guard exports checkInstantSpeakingFinishWiring');
const missing = guard.checkInstantSpeakingFinishWiring([{ name: 'study-suite.js', content: '' }]);
assert.equal(missing.wired, false, 'missing module is rejected');
assert.ok(missing.errors.some((e) => e.includes('[INSTANT-SPEAKING-FINISH]')), 'error tagged [INSTANT-SPEAKING-FINISH]');
const gutted = guard.checkInstantSpeakingFinishWiring([{ name: 'instant-speaking.js', content: 'var x = 1;' }]);
assert.equal(gutted.wired, false, 'gutted module is rejected');
const real = guard.checkInstantSpeakingFinishWiring([{ name: 'instant-speaking.js', content: src }]);
assert.equal(real.errors.length, 0, 'current module passes the guard: ' + real.errors.join(' | '));
assert.equal(real.wired, true, 'current wiring reported as wired');

console.log('PASS: Phase 177 instant speaking finish (print +1 once, fact display, guard)');
