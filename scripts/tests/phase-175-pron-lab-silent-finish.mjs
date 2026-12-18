// Phase 175 regression test: the pronunciation lab must be finishable
// without a microphone (silent 3-step route) and after a mic diagnosis,
// advancing today's print count exactly once per modal session. Before
// this phase the modal had no completion state at all, so mic-less
// learners stalled on the auto-nav cooldown print.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/fluency/pron-lab-finish.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

// --- source wiring + safety invariants ---
for (const sym of ['p102PronModal', '声なしで完了', '次のプリントへ進む', 'canComplete', 'completeSession', '__eigoFlowRecordDailyPrintDone', 'k14_pron_lab']) {
  assert.ok(src.includes(sym), `pron-lab-finish.js contains ${sym}`);
}
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(!/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(src), 'no UTC date slice');
assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, 'split JS under 100KB');
assert.ok(indexHtml.includes('./js/fluency/pron-lab-finish.js'), 'index.html loads pron-lab-finish.js');
assert.ok(swJs.includes("'./js/fluency/pron-lab-finish.js'"), 'sw.js precaches pron-lab-finish.js');
assert.ok(
  indexHtml.indexOf('pron-lab-finish.js') < indexHtml.indexOf('./js/app.js'),
  'plugin loads before app.js so the modal observer is armed first'
);

// --- load module in a fake window with fake localStorage ---
const store = {};
const sandbox = {
  console,
  localStorage: {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const api = sandbox.EigoFlowPronLabFinish;
assert.ok(api, 'exports EigoFlowPronLabFinish');
assert.equal(api.SILENT_STEPS.length, 3, 'silent route has 3 steps');

// --- silent route: blocked until all 3 steps, then completes once ---
const s1 = api.createSession();
assert.equal(api.canComplete(s1, false), false, 'no steps -> cannot complete');
let recordCalls = 0;
const blocked = api.completeSession(s1, { hasDiagnosis: false, recordPrint: () => { recordCalls++; return 5; } });
assert.equal(blocked.blocked, true, 'completion blocked before steps done');
assert.equal(recordCalls, 0, 'print not recorded while blocked');
api.toggleStep(s1, 0);
api.toggleStep(s1, 1);
assert.equal(api.stepsDoneCount(s1), 2, 'two steps checked');
assert.equal(api.canComplete(s1, false), false, '2/3 steps still cannot complete');
api.toggleStep(s1, 2);
assert.equal(api.canComplete(s1, false), true, '3/3 steps can complete silently');
const done1 = api.completeSession(s1, { hasDiagnosis: false, recordPrint: () => { recordCalls++; return 5; } });
assert.equal(done1.blocked, false, 'silent completion succeeds');
assert.equal(done1.mode, 'silent', 'mode recorded as silent');
assert.equal(done1.printCount, 5, 'today print count returned by recorder');
assert.equal(recordCalls, 1, 'print recorded exactly once');
const again = api.completeSession(s1, { hasDiagnosis: false, recordPrint: () => { recordCalls++; return 6; } });
assert.equal(again.already, true, 'second completion is a no-op');
assert.equal(again.printCount, 5, 'print count unchanged on repeat');
assert.equal(recordCalls, 1, 'recorder not called again (no double count)');

// --- mic route: diagnosis on screen completes without silent steps ---
const s2 = api.createSession();
assert.equal(api.canComplete(s2, true), true, 'diagnosis alone can complete');
const done2 = api.completeSession(s2, { hasDiagnosis: true, recordPrint: () => 3 });
assert.equal(done2.mode, 'mic', 'mode recorded as mic');
assert.equal(done2.printCount, 3, 'mic completion advances print count');

// --- missing recorder: completion still honest (printCount null) ---
const s3 = api.createSession();
[0, 1, 2].forEach((i) => api.toggleStep(s3, i));
const done3 = api.completeSession(s3, { hasDiagnosis: false });
assert.equal(done3.blocked, false, 'completion works without recorder');
assert.equal(done3.printCount, null, 'printCount null when recorder unavailable');

// --- ledger + daily-done card marking ---
const led = api.recordLedgerFinish('silent', '2026-12-15');
assert.equal(led.total, 1, 'ledger counts first finish');
assert.equal(api.recordLedgerFinish('mic', '2026-12-15').total, 2, 'ledger accumulates');
assert.equal(api.loadLedger().lastMode, 'mic', 'ledger keeps last mode');
assert.equal(api.markCardDoneToday(sandbox.localStorage, 'k14_pron_lab', '2026-12-15'), true, 'card marked done');
const daily = JSON.parse(store['eigo_flow_autonav_done_v1']);
assert.equal(daily.date, '2026-12-15', 'daily ledger date key');
assert.ok(daily.doneIds.includes('k14_pron_lab'), 'k14 card in doneIds');
api.markCardDoneToday(sandbox.localStorage, 'k14_pron_lab', '2026-12-15');
assert.equal(JSON.parse(store['eigo_flow_autonav_done_v1']).doneIds.filter((x) => x === 'k14_pron_lab').length, 1, 'no duplicate done id');
assert.equal(api.localDateKey(new Date(2026, 0, 5)), '2026-01-05', 'local date key zero-padded');

// --- audit-guard PDCA improvement: finish-wiring guard actually fires ---
const guard = await import(path.join(repoRoot, 'scripts/audit-guard.mjs'));
assert.equal(typeof guard.checkPronLabFinishWiring, 'function', 'audit-guard exports checkPronLabFinishWiring');
const missing = guard.checkPronLabFinishWiring([{ name: 'study-suite.js', content: '' }]);
assert.equal(missing.wired, false, 'missing plugin is rejected');
assert.ok(missing.errors.some((e) => e.includes('[PRON-LAB-FINISH]')), 'error tagged [PRON-LAB-FINISH]');
const gutted = guard.checkPronLabFinishWiring([{ name: 'pron-lab-finish.js', content: 'var x = 1;' }]);
assert.equal(gutted.wired, false, 'gutted plugin is rejected');
const real = guard.checkPronLabFinishWiring([{ name: 'pron-lab-finish.js', content: src }]);
assert.equal(real.errors.length, 0, 'current plugin passes the guard: ' + real.errors.join(' | '));
assert.equal(real.wired, true, 'current wiring reported as wired');

console.log('PASS: Phase 175 pron lab silent/mic finish (3-step route, print +1 once, card done, guard)');
