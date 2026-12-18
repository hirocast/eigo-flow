import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Load js/home/app-focus-home.js helper exports in isolated VM
const homeSrc = read('js/home/app-focus-home.js');
assert.ok(homeSrc.includes('normalizeExamDateStr'), 'js/home/app-focus-home.js must define normalizeExamDateStr');
assert.ok(homeSrc.includes('computeExamCountdown'), 'js/home/app-focus-home.js must define computeExamCountdown');

const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(homeSrc, sandbox, { filename: 'js/home/app-focus-home.js' });

const api = sandbox.EigoFlowExamDate;
assert.ok(api && typeof api.normalizeExamDateStr === 'function', 'window.EigoFlowExamDate.normalizeExamDateStr must be exported');
assert.ok(typeof api.computeExamCountdown === 'function', 'window.EigoFlowExamDate.computeExamCountdown must be exported');

// 2. Issue #206 exact boundary tests (local Date constructor: new Date(y, m-1, d, 12, 0, 0))
const dDec16 = new Date(2026, 11, 16, 12, 0, 0);
const r1 = api.computeExamCountdown('2027-01-15', dDec16);
assert.equal(r1.examDateStr, '2027-01-15');
assert.equal(r1.daysLeft, 30);
assert.equal(r1.daysLabel, 'あと 30日');
assert.equal(r1.badgeText, '📅 01/15 まで あと 30日');
assert.ok(!r1.badgeText.includes('受験お疲れさま'), 'Future exam date must never show 受験お疲れさま');

// Year-crossing boundary: 2026-12-31 -> 2027-01-15
const dDec31 = new Date(2026, 11, 31, 12, 0, 0);
const r2 = api.computeExamCountdown('2027-01-15', dDec31);
assert.equal(r2.daysLeft, 15);
assert.equal(r2.daysLabel, 'あと 15日');

// Exam day: 2027-01-15
const dExamDay = new Date(2027, 0, 15, 12, 0, 0);
const r3 = api.computeExamCountdown('2027-01-15', dExamDay);
assert.equal(r3.daysLeft, 0);
assert.equal(r3.daysLabel, '🔥 試験当日！');

// Day after exam: 2027-01-16
const dDayAfter = new Date(2027, 0, 16, 12, 0, 0);
const r4 = api.computeExamCountdown('2027-01-15', dDayAfter);
assert.equal(r4.daysLeft, -1);
assert.equal(r4.daysLabel, '受験お疲れさま！');

// Legacy year-less localStorage values ('01-15', '01/15', '1/15') on 2026-12-16 -> next year 2027-01-15
for (const legacy of ['01-15', '01/15', '1/15']) {
  const rl = api.computeExamCountdown(legacy, dDec16);
  assert.equal(rl.examDateStr, '2027-01-15', `legacy "${legacy}" should resolve to 2027-01-15`);
  assert.equal(rl.daysLeft, 30);
  assert.equal(rl.daysLabel, 'あと 30日');
}

// Year-less future date in same year ('12/20' on 2026-12-16 -> 2026-12-20)
const rSameYear = api.computeExamCountdown('12/20', dDec16);
assert.equal(rSameYear.examDateStr, '2026-12-20');
assert.equal(rSameYear.daysLeft, 4);

// Malformed / invalid values fall back safely to 2027-01-15 (never NaN -> 受験お疲れさま)
for (const bad of ['', null, undefined, 'invalid', '2027-02-30', '99-99']) {
  const rb = api.computeExamCountdown(bad, dDec16);
  assert.equal(rb.examDateStr, '2027-01-15', `invalid "${bad}" must fall back to 2027-01-15`);
  assert.equal(rb.daysLeft, 30);
  assert.ok(!rb.daysLabel.includes('受験お疲れさま'));
}

// 3. Cross-module alignment: js/eiken/app-eiken-core.js reads g3ExamDate consistently
const eikenCoreSrc = read('js/eiken/app-eiken-core.js');
assert.ok(eikenCoreSrc.includes('g3ExamDate'), 'js/eiken/app-eiken-core.js must read settings.g3ExamDate consistently');

// 4. Version sync (>= v170) & split JS < 100 KiB guard
const swSrc = read('sw.js');
const appSrc = read('js/app.js');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 170, `sw.js version must be >= v170 (got v${swVer})`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) must match`);

const jsDir = path.join(root, 'js');
for (const f of fs.readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  const sz = fs.statSync(path.join(jsDir, f)).size;
  assert.ok(sz < 102400, `js/${f} exceeds 100 KiB (${sz} bytes)`);
}

console.log('PASS phase-211-exam-countdown-issue206 (v' + swVer + ', all boundaries & legacy formats verified)');
