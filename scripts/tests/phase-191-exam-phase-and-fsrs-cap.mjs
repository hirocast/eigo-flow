// Phase 191 Regression Test & PDCA/CI Guard (Issue #145):
// Verifies 30-min adaptive sheet sizing, 5/4/3 grade allocation (20/25/55% -> 3級 convergence),
// primary_build -> final_review (after 2027-01-08) -> secondary_focus (from 2027-01-16, ~6w),
// interview card auto-nav exclusion until 2027-01-15 with Read & Look Up 3x/week in slot ⑤,
// FSRS exam-date half-remaining-days cap, and plugin registration / version parity.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function createMockLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); }
  };
}

const ls = createMockLocalStorage();
const registeredHooks = [];
const sandbox = {
  console,
  localStorage: ls,
  EigoFlowAutoNavHooks: { register: (fn) => registeredHooks.push(fn) }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);

vm.runInContext(readText('js/kumon/fsrs.js'), sandbox, { filename: 'js/kumon/fsrs.js' });
vm.runInContext(readText('js/kumon/mastery-ledger.js'), sandbox, { filename: 'js/kumon/mastery-ledger.js' });
vm.runInContext(readText('js/eiken/exam-phase-controller.js'), sandbox, { filename: 'js/eiken/exam-phase-controller.js' });

const epc = sandbox.EigoFlowExamPhase;
const fsrs = sandbox.EigoFlowFSRS;
assert.ok(epc, 'EigoFlowExamPhase must be exported');
assert.ok(fsrs, 'EigoFlowFSRS must be exported');
assert.equal(registeredHooks.length, 1, 'exam-phase-controller.js must register 1 auto-nav hook');

// 1. Exam phase transitions (cutoff 2027-01-08, primary 2027-01-15, secondary 2027-01-16+)
const pBuild = epc.getStudyPhase('2026-12-16', '2027-01-15');
assert.equal(pBuild.phase, 'primary_build');
assert.equal(pBuild.allowNewItems, true);
assert.equal(pBuild.excludeInterviewCards, true);

const pCutoffDay = epc.getStudyPhase('2027-01-08', '2027-01-15');
assert.equal(pCutoffDay.phase, 'primary_build');

const pFinal = epc.getStudyPhase('2027-01-09', '2027-01-15');
assert.equal(pFinal.phase, 'final_review');
assert.equal(pFinal.allowNewItems, false);
assert.equal(pFinal.excludeInterviewCards, true);

const pSec = epc.getStudyPhase('2027-01-16', '2027-01-15');
assert.equal(pSec.phase, 'secondary_focus');
assert.equal(pSec.isSecondaryMode, true);
assert.equal(pSec.excludeInterviewCards, false);
assert.equal(pSec.secondaryEstDate, '2027-02-26');

// 2. Interview cards excluded until 2027-01-15; Read & Look Up kept only in slot ⑤ on Mon/Wed/Fri
const sampleCards = [
  { id: 'eiken3_interview_auto', priority: 70 },
  { id: 'interview_bridge_g3', priority: 63 },
  { id: 'g3_speaking_finish', priority: 60 },
  { id: 's9_read_lookup', priority: 58 },
  { id: 'p189_daily_writing', priority: 72 }
];
// 2026-12-16 is Wednesday (day 3 -> Read & Look Up allowed in slot 4)
const wedSlot4 = epc.filterAutoNavCandidates(sampleCards, { todayStr: '2026-12-16', examDateStr: '2027-01-15', todayPrintDone: 4 });
assert.deepEqual(wedSlot4.map((c) => c.id), ['s9_read_lookup', 'p189_daily_writing']);

// 2026-12-15 is Tuesday (day 2 -> Read & Look Up excluded)
const tueSlot4 = epc.filterAutoNavCandidates(sampleCards, { todayStr: '2026-12-15', examDateStr: '2027-01-15', todayPrintDone: 4 });
assert.deepEqual(tueSlot4.map((c) => c.id), ['p189_daily_writing']);

// 2027-01-16 (secondary_focus -> interview cards allowed again)
const secAllowed = epc.filterAutoNavCandidates(sampleCards, { todayStr: '2027-01-16', examDateStr: '2027-01-15', todayPrintDone: 3 });
assert.equal(secAllowed.length, sampleCards.length);

// Secondary focus buildCard emits Priority 80 card
let ivOpened = 0;
const secCard = epc.buildCard({
  tg: '3',
  todayStr: '2027-01-16',
  examDateStr: '2027-01-15',
  todayPrintDone: 0,
  getKmState: () => ({}),
  actions: { interviewAuto: () => { ivOpened++; } }
});
assert.equal(secCard.id, 'p191_secondary_focus');
assert.equal(secCard.priority, 80);
secCard.run();
assert.equal(ivOpened, 1);

// 3. Final review queue filter (after 2027-01-08 -> review/weak only, no brand-new items)
const pool = [{ id: 'ev3_1' }, { id: 'ev3_2' }, { id: 'ev3_3' }];
const ksFinal = { eikenSolved: { ev3_1: 2 }, eikenWeak: { ev3_2: 1 } };
const filteredFinal = epc.filterQueueForFinalReview(pool, ksFinal, '2027-01-10', '2027-01-15');
assert.deepEqual(filteredFinal.map((x) => x.id), ['ev3_1', 'ev3_2']);

// 4. 30-min adaptive sheet batch size based on measured real duration
const ksFast = {};
epc.recordSheetDuration(ksFast, 240, 10, '2026-12-16'); // 24s/Q -> 360/24 = 15
assert.equal(epc.computeAdaptiveBatchSize(ksFast, 10, { part: 'vocab' }), 15);

const ksSlow = {};
epc.recordSheetDuration(ksSlow, 720, 10, '2026-12-16'); // 72s/Q -> 360/72 = 5
assert.equal(epc.computeAdaptiveBatchSize(ksSlow, 10, { part: 'vocab' }), 5);
assert.equal(epc.computeAdaptiveBatchSize(ksSlow, 6, { part: 'reading' }), 5);

// 5. Grade allocation (initial 20/25/55% -> converges to 0/0/100% when 5/4 confirmed)
const allocInit = epc.computeGradeAllocation({});
assert.deepEqual({ ...allocInit }, { g5: 20, g4: 25, g3: 55 });

const ksMastered54 = { eikenSolved: {}, fsrsMap: {} };
for (let i = 1; i <= 185; i++) {
  ksMastered54.eikenSolved[`ev5_${i}`] = 2;
  ksMastered54.fsrsMap[`ek:ev5_${i}`] = { reps: 2, lapses: 0, lastGrade: 3, intervalDays: 3, s: 5 };
}
for (let i = 1; i <= 220; i++) {
  ksMastered54.eikenSolved[`ev4_${i}`] = 2;
  ksMastered54.fsrsMap[`ek:ev4_${i}`] = { reps: 2, lapses: 0, lastGrade: 3, intervalDays: 3, s: 5 };
}
const allocDone = epc.computeGradeAllocation(ksMastered54);
assert.deepEqual({ ...allocDone }, { g5: 0, g4: 0, g3: 100 });

// 6. FSRS exam-date cap (remaining days / 2)
const nowMs = new Date(2026, 11, 26, 9, 0, 0).getTime(); // 20 days before 2027-01-15
const prevStrong = { d: 3.0, s: 40.0, reps: 4, lapses: 0, lastAt: nowMs - 10 * 86400000 };
const resCapped = fsrs.review(prevStrong, 4, nowMs, { examDateStr: '2027-01-15', fuzz: false });
assert.equal(resCapped.examCapped, true, 'High-stability card must be exam-date capped');
assert.ok(resCapped.intervalDays <= 10.01, `Interval (${resCapped.intervalDays}d) must be capped to <= daysLeft/2 (10d)`);

// 7. PDCA/CI real guard: registration, version parity, size & safety invariants
const swText = readText('sw.js');
const appText = readText('js/app.js');
const indexText = readText('index.html');
const epcText = readText('js/eiken/exam-phase-controller.js');

const swVer = /const\s+CACHE_NAME\s*=\s*['"]eigo-flow-(v\d+)['"]/.exec(swText);
const appVer = /window\.EIGO_FLOW_VERSION\s*=\s*['"](v\d+)['"]/.exec(appText);
assert.ok(swVer && appVer, 'Version declarations required in sw.js and js/app.js');
assert.equal(swVer[1], appVer[1], `sw.js (${swVer[1]}) and js/app.js (${appVer[1]}) versions must match`);
assert.ok(indexText.includes('./js/eiken/exam-phase-controller.js'), 'index.html must load ./js/eiken/exam-phase-controller.js');
assert.ok(swText.includes('./js/eiken/exam-phase-controller.js'), 'sw.js ASSETS must cache ./js/eiken/exam-phase-controller.js');
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(epcText), 'confirm()/alert() forbidden');
assert.ok(!/toISOString\(\)\.slice\(0,\s*10\)/.test(epcText), 'UTC date slice forbidden');
assert.ok(Buffer.byteLength(epcText, 'utf8') < 100 * 1024, 'js/eiken/exam-phase-controller.js must stay < 100KB');

console.log(`[phase-191-exam-phase] PASS — phases, interview filter, adaptive 30m, 20/25/55->100, FSRS half-cap=${resCapped.intervalDays}d, ${swVer[1]} parity ok`);
