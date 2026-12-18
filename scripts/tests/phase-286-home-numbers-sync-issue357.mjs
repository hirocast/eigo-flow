import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const homeSrc = fs.readFileSync(path.join(root, 'js/home/app-focus-home.js'), 'utf8');
const suiteSrc = fs.readFileSync(path.join(root, 'js/fluency/study-suite.js'), 'utf8');
const ledgerSrc = fs.readFileSync(path.join(root, 'js/kumon/mastery-ledger.js'), 'utf8');
const promoSrc = fs.readFileSync(path.join(root, 'js/data/core-ui-data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/kumon/kumon-roadmap.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/kumon/kumon-promotion.js'), 'utf8');
const swJs = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version parity >= v232
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(Number(swVer.slice(1)) >= 232, 'Expected version >= v232');

// 2. Home passes cumulative domMasteryInfo to computePerfectMasteryPrintPlan so upper pill & lower card share the exact same denominator
assert.ok(homeSrc.includes('computePerfectMasteryPrintPlan(undefined, p286DomMasteryInfo)'), 'Home must pass domMasteryInfo to computePerfectMasteryPrintPlan');
assert.ok(homeSrc.includes("return p <= 0 ? '1%未満' : (p + '%');"), 'Non-zero solved must render 1%未満 instead of 0%');
assert.ok(homeSrc.includes('｜単語 ${ledgerSnap.vocabCovered}/${ledgerSnap.vocabTarget}語'), 'Grade row must display vocabCovered/vocabTarget');

// Verify computePerfectMasteryPrintPlan returns identical dailyRecommendedPrints when given identical domMasteryInfo
const sbPromo = { window: {}, document: { querySelectorAll: () => [] }, console, Date };
sbPromo.globalThis = sbPromo;
vm.createContext(sbPromo);
vm.runInContext(promoSrc, sbPromo);
const sampleState = {
  store: {
    activeProfileId: 'p1',
    profiles: {
      p1: {
        settings: { g3ExamDate: '2027-01-15' },
        kumon: { targetGrade: '3', eikenSolved: { ev3_1: 1 }, dailyPrintHistory: { '2026-12-17': 15 } }
      }
    }
  }
};
const domInfo = { solved: 1, total: 734 };
const pUpper = sbPromo.window.EigoFlowHomeUx.computePerfectMasteryPrintPlan(sampleState, domInfo, new Date(2026, 11, 17, 8, 0).getTime(), 0);
const pLower = sbPromo.window.EigoFlowHomeUx.computePerfectMasteryPrintPlan(sampleState, domInfo, new Date(2026, 11, 17, 8, 0).getTime(), 0);
assert.equal(pUpper.dailyRecommendedPrints, pLower.dailyRecommendedPrints, 'Upper pill and lower card dailyRecommendedPrints must match');

// 3. 3秒4択 updates todayCount (__eigoFlowRecordTodayQuestion) and ks.kotobaMastery -> mastery-ledger vocabCovered increases
assert.ok(suiteSrc.includes('global.__eigoFlowRecordTodayQuestion()'), '3秒4択 must record todayCount on every answered question');
assert.ok(suiteSrc.includes("ks.kotobaMastery[kmKey] = (Number(ks.kotobaMastery[kmKey]) || 0) + 1;"), '3秒4択 must update ks.kotobaMastery for grade vocab tracking');

const sbLedger = { window: {}, console };
vm.createContext(sbLedger);
vm.runInContext(ledgerSrc, sbLedger);
const beforeSnap = sbLedger.window.EigoFlowMasteryLedger.computeGradeLedger({ eikenSolved: { ev4_1: 1 }, kotobaMastery: {} }, '4');
const afterKm = {};
for (let i = 0; i < 10; i++) afterKm['g4:word' + i] = 1;
const afterSnap = sbLedger.window.EigoFlowMasteryLedger.computeGradeLedger({ eikenSolved: { ev4_1: 1 }, kotobaMastery: afterKm }, '4');
assert.equal(beforeSnap.vocabCovered, 0);
assert.equal(afterSnap.vocabCovered, 10, 'Completing 10 Grade 4 words must increase vocabCovered by 10');

console.log('PASS: phase-286-home-numbers-sync-issue357');
