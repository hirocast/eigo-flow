import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const diagJs = fs.readFileSync('js/kumon/app-diag-clinic.js', 'utf8');
const growthJs = fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8');
const homeBindJs = fs.readFileSync('js/home/app-home-bind.js', 'utf8');

// 1. Version parity >= v218
const swVer = swJs.match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appVer = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.equal(swVer, appVer, `Version mismatch: sw=v${swVer} vs app=v${appVer}`);
assert.ok(Number(swVer) >= 218, `Expected version >= v218, got v${swVer}`);

// 2. Source-level wiring checks
assert.ok(diagJs.includes('app.DATA.stats.todayCount = Math.max(Number(app.DATA.stats.todayCount) || 0, ks.dailyHistory[dk]);'), 'p15BumpDailyHistory must keep DATA.stats.todayCount synced with ks.dailyHistory');
assert.ok(growthJs.includes('global.EigoFlowQuestionTotals = { compute: p272ComputeQuestionTotals, syncHomeRecordCounts: p272SyncHomeRecordCounts };'), 'app-fluency-growth.js must export EigoFlowQuestionTotals');
assert.ok(homeBindJs.includes('window.EigoFlowQuestionTotals.compute(app.DATA, (app.DATA && app.DATA.kumon), getTodayStr())'), 'renderHome must sync canonical today count before rendering');
assert.ok(homeBindJs.includes('window.EigoFlowQuestionTotals.syncHomeRecordCounts(app.DATA, (app.DATA && app.DATA.kumon), getTodayStr())'), 'renderHome must sync cumulative record count on Home card');

// 3. Functional test reproducing Issue #332 exact numbers (today 144 vs 151, 7-day 6+75+151=232 vs cumulative 171)
const fakeSaveNode = { children: [], textContent: '💾 自動保存済み（最終 05:48 ｜ 累計 171件の記録）' };
const fakeCard = { querySelectorAll: () => [fakeSaveNode] };
const sandbox = {
  window: {},
  document: { querySelectorAll: (sel) => (sel === '.p166-goal-progress-card' ? [fakeCard] : []) },
  Date,
  Math,
  Object,
  Number,
  String,
  Array
};
sandbox.window = sandbox;
vm.runInNewContext(growthJs, sandbox);
const getLocalDateStr = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
sandbox.EigoFlowFluencyGrowth.create({
  DATA: { stats: { todayDate: '2026-12-17', todayCount: 144 } },
  getLocalDateStr,
  getTodayStr: () => '2026-12-17',
  $: () => null,
  el: () => ({}),
  saveData: () => {},
  sfx: { tap() {}, ok() {}, ng() {} },
  soundAllowed: () => false,
  speakNow: () => {},
  toast: () => {},
  showView: () => {},
  renderHome: () => {},
  kmState: () => ({ dailyHistory: {} }),
  kmGoalProgress: () => ({ totalPct: 0 }),
  ekWeakMap: () => ({}),
  EIKEN_EXAM_DATA: {},
  wrapFn: () => {}
});

const data = { stats: { todayDate: '2026-12-17', todayCount: 144 } };
const ks = { dailyHistory: { '2026-12-15': 6, '2026-12-16': 75, '2026-12-17': 151 } };
const tot = sandbox.EigoFlowQuestionTotals.syncHomeRecordCounts(data, ks, '2026-12-17');

assert.equal(tot.todayQuestions, 151, 'Today questions must unify to 151');
assert.equal(data.stats.todayCount, 151, 'Home stats.todayCount must sync to 151 (exact parity with Growth Hub)');
assert.equal(ks.dailyHistory['2026-12-17'], 151, 'dailyHistory[today] must remain 151');
assert.equal(tot.sevenDayTotal, 232, '7-day total must be 6+75+151=232');
assert.ok(tot.cumulativeTotal >= tot.sevenDayTotal, `Cumulative (${tot.cumulativeTotal}) must be >= 7-day total (${tot.sevenDayTotal})`);
assert.equal(tot.cumulativeTotal, 232, 'Cumulative total must be 232');
assert.ok(fakeSaveNode.textContent.includes('累計 232問（全級合計）'), `Home cumulative label must sync to canonical total, got: ${fakeSaveNode.textContent}`);

console.log(`PASS: phase-272-question-counts-parity-issue332 (v${swVer}, today=${tot.todayQuestions}, 7d=${tot.sevenDayTotal}, cum=${tot.cumulativeTotal} OK)`);
