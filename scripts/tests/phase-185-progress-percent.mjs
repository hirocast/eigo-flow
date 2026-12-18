// Phase 185: 全体進捗%（復習予測込み）
// 定義: 完了÷（完了＋残り新規＋予測復習）。残り0で100%、逆算目安と同分母。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const promoSrc = fs.readFileSync('js/kumon/kumon-roadmap.js', 'utf8') + '\n' + fs.readFileSync('js/kumon/kumon-promotion.js', 'utf8');
const focusSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const roadmapSrc = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
assert.ok(promoSrc.includes('全体の進捗 約'), 'progress % label with 約');
assert.ok(promoSrc.includes('復習の予測込み'), 'review prediction noted');
assert.ok(focusSrc.includes('全体の進捗 約'), 'home pill uses same plan value');
assert.ok(roadmapSrc.includes('新規は一通り出題済み・復習が残っています'), 'accurate wording');
assert.ok(!roadmapSrc.includes('一通り出題済み！'), 'no completion-like wording');

function makeEl(tag) {
  const node = { tagName: String(tag || 'DIV').toUpperCase(), id: '', className: '',
    style: { cssText: '' }, dataset: {}, textContent: '', children: [],
    classList: { contains: (c) => String(node.className || '').split(/\s+/).includes(c) },
    setAttribute() {}, addEventListener() {},
    appendChild(c) { c.parentNode = node; node.children.push(c); return c; },
    prepend(c) { node.children.unshift(c); return c; },
    insertBefore(c) { node.children.unshift(c); return c; },
    querySelector() { return null; }, querySelectorAll() { return []; },
    set innerHTML(v) { if (v === '') node.children.length = 0; }, get innerHTML() { return ''; } };
  return node;
}
const body = makeEl('body');
const sandbox = { document: { readyState: 'complete', body, documentElement: { dataset: {} },
    getElementById: () => null, querySelectorAll: () => [], createElement: makeEl, addEventListener() {} },
  localStorage: { getItem: () => null, setItem() {} }, console, Date, Math, setTimeout, clearTimeout };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync('js/data/core-ui-data.js', 'utf8'), sandbox, { filename: 'js/data/core-ui-data.js' });
vm.runInNewContext(promoSrc, sandbox, { filename: 'js/kumon/kumon-promotion.js' });
const ux = sandbox.EigoFlowHomeUx;
assert.ok(ux && typeof ux.computePerfectMasteryPrintPlan === 'function');

const nowMs = new Date(2026, 11, 16, 9, 0, 0).getTime();
function state(kumon) {
  return { store: { activeProfileId: 'p1', profiles: { p1: {
    settings: { g3ExamDate: '2027-01-15' }, kumon: Object.assign({ targetGrade: '3' }, kumon) } } } };
}
// 途中: 予測復習が分母に入る
const plan = ux.computePerfectMasteryPrintPlan(state({ dailyPrintHistory: { '2026-12-15': 13 } }), { solved: 12, total: 672 }, nowMs);
assert.ok(plan.reviewPrintsRemaining > 0, 'review prediction exists');
assert.equal(plan.totalPrintsRemaining, plan.newPrintsRemaining + plan.reviewPrintsRemaining);
assert.equal(plan.totalPrintsBudget, plan.completedPrints + plan.totalPrintsRemaining);
assert.equal(plan.overallPct, Math.min(99, Math.round(plan.completedPrints / plan.totalPrintsBudget * 100)));
assert.ok(plan.overallPct < 100);
// 逆算目安 = 残り（新規+予測復習）÷ 有効日数（切り上げ）以上
assert.ok(plan.dailyRecommendedPrints >= Math.ceil(plan.totalPrintsRemaining / plan.effectiveDays));
// snapshot と同じ値
const snap = ux.computeGoalProgressSnapshot(state({ dailyPrintHistory: { '2026-12-15': 13 } }), 0, plan);
assert.equal(snap.overallPct, plan.overallPct, 'snapshot/home same %');
// 残り0で100%
const doneKumon = { dailyPrintHistory: { '2026-12-15': 900 }, passed: {}, eikenSolved: {}, kotobaMastery: {}, kfArts: {} };
for (let i = 0; i < 96; i++) doneKumon.passed['u' + i] = true;
for (let i = 0; i < 672; i++) doneKumon.eikenSolved['e' + i] = 1;
for (let i = 0; i < 2006; i++) doneKumon.kotobaMastery['w' + i] = 1;
const donePlan = ux.computePerfectMasteryPrintPlan(state(doneKumon), { solved: 672, total: 672 }, nowMs);
// output残りがある場合は新規残り>0。outputはdojo/audioで進むため、ここでは%<100か残り整合のみ確認
assert.equal(donePlan.totalPrintsBudget, donePlan.completedPrints + donePlan.totalPrintsRemaining);
const zeroSnap = ux.computeGoalProgressSnapshot(state(doneKumon), 144, { newPrintsRemaining: 0, totalPrintsRemaining: 0, completedPrints: 800 });
assert.equal(zeroSnap.overallPct, 100, 'remaining 0 => 100%');
console.log('PASS phase-185-progress-percent.mjs', { overallPct: plan.overallPct, remaining: plan.totalPrintsRemaining, daily: plan.dailyRecommendedPrints });
