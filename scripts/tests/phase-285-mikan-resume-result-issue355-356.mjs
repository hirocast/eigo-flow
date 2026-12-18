import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const suiteSrc = fs.readFileSync(path.join(root, 'js/fluency/study-suite.js'), 'utf8');
const homeSrc = fs.readFileSync(path.join(root, 'js/home/app-focus-home.js'), 'utf8');
const swJs = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version parity >= v231
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(Number(swVer.slice(1)) >= 231, 'Expected version >= v231');

// 2. Load study-suite in VM with mock localStorage
const lsStore = new Map();
const mockLS = {
  getItem: (k) => (lsStore.has(k) ? lsStore.get(k) : null),
  setItem: (k, v) => lsStore.set(k, String(v)),
  removeItem: (k) => lsStore.delete(k)
};
const sandbox = { window: {}, localStorage: mockLS, console, Date };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(suiteSrc, sandbox);
const S = sandbox.window.EigoFlowStudySuite;

// 3. Issue #355: save/get/clear Mikan resume state preserving unanswered item at 2/10 (idx=1)
assert.equal(S.getMikanResume('4'), null, 'Empty storage returns null safely');
const sampleQueue = [
  { en: 'simple', ja: '簡単な', ex: '', grade: '4', _p278NeedsPreview: false, _p278UntimedFirst: false },
  { en: 'leave', ja: '出発する', ex: '', grade: '4', _p278NeedsPreview: false, _p278UntimedFirst: false },
  { en: 'quiet', ja: '静かな', ex: '', grade: '4', _p278NeedsPreview: true, _p278UntimedFirst: true }
];
S.saveMikanResume({
  grade: '4',
  round: 1,
  idx: 1,
  okCnt: 0,
  missed: [sampleQueue[0]],
  queue: sampleQueue,
  startedAt: Date.now() - 12000,
  initialTotal: 3,
  initialOkCnt: null,
  initialMissedCount: 0,
  totalMissedCount: 1,
  hadUntimedFirst: true,
  hadTimeout: false
});
const restored4 = S.getMikanResume('4');
assert.ok(restored4, 'Grade 4 resume snapshot must be restored');
assert.equal(restored4.idx, 1, 'Resumes at 2nd item (idx=1)');
assert.equal(restored4.queue[1].en, 'leave', 'Unanswered item leave is preserved');
assert.equal(restored4.total, 3);
assert.equal(S.getMikanResume('3'), null, 'Grade filter prevents cross-grade mismatch');

// Clear removes resume state so completed/discarded sheet does not linger on Home
S.clearMikanResume();
assert.equal(S.getMikanResume('4'), null, 'Cleared resume returns null');

// 4. Issue #355 UI wiring: labeled leave button, in-app confirmation sheet (no confirm/alert), Home "続きから" & "最初から"
assert.ok(suiteSrc.includes("'✕ やめる'"), 'Leave button must have clear text label');
assert.ok(suiteSrc.includes('続きは保存されます。ホームに戻りますか？'), 'In-app leave confirmation message required');
assert.ok(!suiteSrc.includes('window.confirm(') && !suiteSrc.includes('window.alert('), 'No browser confirm/alert');
assert.ok(homeSrc.includes('続きから（${mikanResHome.idx + 1}/${mikanResHome.total}問目）'), 'Home CTA must show resume position');
assert.ok(homeSrc.includes("'最初から'"), 'Home must offer a small restart button when resuming');

// 5. Issue #356: Result copy strictly reflects actual attempts (no false "0ミス" or "3秒以内で全問即答")
// Case A: Retry after 1 timeout/miss (9/10 initial, 1 retry, Round 2 clear)
const resRetry = S.buildMikanFinalResultCopy({
  round: 2,
  queue: [{ en: 'simple', ja: '簡単な' }],
  okCnt: 1,
  missed: [],
  initialTotal: 10,
  initialOkCnt: 9,
  initialMissedCount: 1,
  totalMissedCount: 1,
  hadUntimedFirst: true,
  hadTimeout: true
}, 110);
assert.equal(resRetry.isTrueZeroMiss, false);
assert.equal(resRetry.isAllWithin3Sec, false);
assert.ok(!resRetry.title.includes('0ミス'), 'Retry run must NOT claim 0ミス');
assert.ok(!resRetry.desc.includes('3秒以内で全問即答'), 'Retry run must NOT claim 3秒以内で全問即答');
assert.ok(resRetry.title.includes('リトライで全問クリア'), 'Retry title reflects retry clear');
assert.ok(resRetry.statsLine.includes('正解 9/10問') && resRetry.statsLine.includes('リトライ 1語') && resRetry.statsLine.includes('110秒'), 'Stats line includes ok/total, retry count, and seconds');

// Case B: Round 1 zero misses, but contained first-time untimed words -> must NOT claim "3秒以内で全問即答"
const resUntimed = S.buildMikanFinalResultCopy({
  round: 1,
  queue: sampleQueue,
  okCnt: 10,
  missed: [],
  initialTotal: 10,
  initialOkCnt: 10,
  initialMissedCount: 0,
  totalMissedCount: 0,
  hadUntimedFirst: true,
  hadTimeout: false
}, 45);
assert.equal(resUntimed.isTrueZeroMiss, true);
assert.equal(resUntimed.isAllWithin3Sec, false);
assert.ok(!resUntimed.desc.includes('3秒以内で全問即答'), 'Untimed first-word run must NOT claim 3秒以内で全問即答');

// Case C: True Round 1 zero misses AND all timed within 3s -> allowed to show both
const resPerfect3s = S.buildMikanFinalResultCopy({
  round: 1,
  queue: sampleQueue,
  okCnt: 10,
  missed: [],
  initialTotal: 10,
  initialOkCnt: 10,
  initialMissedCount: 0,
  totalMissedCount: 0,
  hadUntimedFirst: false,
  hadTimeout: false
}, 24);
assert.equal(resPerfect3s.isTrueZeroMiss, true);
assert.equal(resPerfect3s.isAllWithin3Sec, true);
assert.ok(resPerfect3s.title.includes('0ミス完全突破'));
assert.ok(resPerfect3s.desc.includes('3秒以内で全問即答'));

// Case D: Result button labels clearly state destinations (no vague "閉じる")
assert.ok(suiteSrc.includes('次のおすすめへ進む'), 'Primary result CTA says 次のおすすめへ進む');
assert.ok(suiteSrc.includes('もう10語やる'), 'Secondary result button says もう10語やる');
assert.ok(suiteSrc.includes('ホームへ戻る'), 'Tertiary result button says ホームへ戻る');

console.log('PASS: phase-285-mikan-resume-result-issue355-356');
