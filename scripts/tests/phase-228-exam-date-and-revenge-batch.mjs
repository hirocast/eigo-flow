import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const focusSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const kumonCoreSrc = fs.readFileSync('js/kumon/app-kumon-core.js', 'utf8');
const roadmapSrc = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const coreModalsSrc = fs.readFileSync('js/home/app-core-modals.js', 'utf8');
const eikenRunSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// Load window.EigoFlowExamDate in an isolated VM
const sandbox = { window: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(focusSrc, sandbox);
const api = sandbox.window.EigoFlowExamDate;

assert.ok(api && typeof api.healExamDateSettings === 'function', 'EigoFlowExamDate.healExamDateSettings must be exported');

const dDec16 = new Date(2026, 11, 16, 12, 0, 0);

// 1. Corrupt '0002-01-15' (Issue #257) self-heals to 2027-01-15
const corruptSettings = { g3ExamDate: '0002-01-15', examDate: '0002-01-15' };
const healed = api.healExamDateSettings(corruptSettings, dDec16);
assert.equal(healed.changed, true, 'corrupt 0002-01-15 must trigger heal');
assert.equal(healed.examDateStr, '2027-01-15', 'corrupt 0002-01-15 must heal to 2027-01-15');
assert.equal(corruptSettings.g3ExamDate, '2027-01-15');
assert.equal(corruptSettings.examDate, '2027-01-15');

// 2. Valid date stays unchanged
const validSettings = { g3ExamDate: '2027-01-15', examDate: '2027-01-15' };
const kept = api.healExamDateSettings(validSettings, dDec16);
assert.equal(kept.changed, false, 'valid date should not rewrite');
assert.equal(kept.examDateStr, '2027-01-15');

// 3. Unset date heals cleanly to default
const emptySettings = {};
const healedEmpty = api.healExamDateSettings(emptySettings, dDec16);
assert.equal(healedEmpty.changed, true);
assert.equal(emptySettings.g3ExamDate, '2027-01-15');

// 4. Past date sets isPast=true and prompts check while preserving daysLabel compatibility
const pastRes = api.computeExamCountdown('2026-10-01', dDec16);
assert.equal(pastRes.isPast, true, 'past date must set isPast=true');
assert.equal(pastRes.daysLabel, '受験お疲れさま！');
assert.ok(pastRes.badgeText.includes('試験日を確認'), 'past date badge must prompt user to check exam date');

// 5. Future date shows countdown normally
const futRes = api.computeExamCountdown('2027-01-15', dDec16);
assert.equal(futRes.isPast, false);
assert.equal(futRes.daysLeft, 30);
assert.equal(futRes.badgeText, '📅 01/15 まで あと 30日');

// 6. Self-heal runs before p167 reverse plan, absurd daily print counts are guarded, and reset button exists
assert.ok(focusSrc.includes('const healedExam = healExamDateSettings(s);'), 'renderGrade3SprintCard must self-heal g3ExamDate');
assert.ok(focusSrc.includes('reversePlan.dailyRecommendedPrints <= 60'), 'reverseActive must guard absurd daily print counts like 620');
assert.ok(focusSrc.includes('btnP228ResetExamDate'), 'reset-to-default exam date button must exist');
assert.ok(focusSrc.includes('p228ExamDateInput'), 'exam date input must have id for badge jump');

// 7. Other callers normalize g3ExamDate via EigoFlowExamDate
assert.ok(kumonCoreSrc.includes('EigoFlowExamDate.normalizeExamDateStr'), 'app-kumon-core.js must normalize g3ExamDate');
assert.ok(roadmapSrc.includes('EigoFlowExamDate.normalizeExamDateStr'), 'app-story-roadmap.js must normalize g3ExamDate');
assert.ok(coreModalsSrc.includes('EigoFlowExamDate.normalizeExamDateStr'), 'app-core-modals.js must normalize g3ExamDate');

// 8. Issue #234: vocab 4-choice / fill-in-the-blank shows clear instruction line
assert.ok(eikenRunSrc.includes('p228-vocab-guide'), 'app-eiken-run.js must render p228-vocab-guide');
assert.ok(eikenRunSrc.includes('（　）に入る正しい語を1つ選ぼう：'), 'fill-in-the-blank prompt must be present');

// Version parity (>= v181)
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && Number(swM[1]) >= 181 && swM[1] === appM[1], 'sw.js and js/app.js version must match and be >= v181');

console.log('PASS: phase-228-exam-date-and-revenge-batch');
