import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const homeSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const growthSrc = fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8');
const unifySrc = fs.readFileSync('js/home/numeric-display-unify.js', 'utf8');
const speakSrc = fs.readFileSync('js/fluency/instant-speaking.js', 'utf8');
const eikenCoreSrc = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v302
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 302, 'sw.js & js/app.js must match and be >= v302');

// 2. #539: Progress % vs Coverage % names are cleanly separated (never both called 進捗)
assert.ok(
  homeSrc.includes('級別の出題カバー率・定着率を見る') &&
  !homeSrc.includes('くわしい級別進捗を見る'),
  '#539: Home grade detail fold must say 出題カバー率・定着率, not 進捗'
);
assert.ok(
  growthSrc.includes('出題カバー率 ${altPct}%') &&
  (growthSrc.includes('間違いログ累計（全級・過去履歴含む）') || growthSrc.includes('これまでの間違い記録（全級・解決済み含む）')),
  '#539: Growth screen separates 出題カバー率 and historical 間違いログ累計'
);

// 3. #539: Cumulative count & unit unified to 問（全級合計）even when auto-save count > canonical total (517 vs 481)
const fakeLeaf = { children: [], textContent: '💾 自動保存済み（最終 20:48 ｜ 累計 517件の記録）' };
const fakeCard = { querySelectorAll: () => [fakeLeaf] };
const sb = {
  console,
  document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [fakeCard] },
  EigoFlowQuestionTotals: { compute: () => ({ cumulativeTotal: 481 }) },
  EigoFlowApp: { DATA: { kumon: {} } }
};
sb.window = sb;
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(unifySrc, sb);
sb.EigoFlowNumericDisplayUnify.dedupeHomeProgressAndGoal(sb.document, null);
assert.ok(
  fakeLeaf.textContent.includes('累計 481問（全級合計）') && !fakeLeaf.textContent.includes('517'),
  `#539: Home auto-save count must sync bidirectionally to canonical 481問, got: ${fakeLeaf.textContent}`
);

// 4. #539: Growth weak summary delegates to canonical _p259.buildWeakRevengeQueue(tg).totalWeak
const sbG = {
  console,
  _p259: { buildWeakRevengeQueue: () => ({ queue: [1, 2, 3, 4, 5], totalWeak: 7, sheetCount: 5 }) }
};
sbG.window = sbG;
sbG.globalThis = sbG;
vm.createContext(sbG);
vm.runInContext(growthSrc, sbG);
const ws = sbG.EigoFlowFluencyGrowth.computeGrowthWeakSummary(
  { targetGrade: '3', mistakeLogs: [] },
  { ev3_1: 1, ev3_2: 1, ev3_3: 1, ev3_4: 1, ev3_5: 1, ev3_6: 1, ev3_7: 1, ev3_8: 1 }
);
assert.equal(ws.ekWeakCount, 7, '#539: Growth ekWeakCount must match canonical buildWeakRevengeQueue().totalWeak (7, not raw 8)');

// 5. #539: Result detail uses canonical daily print count (今日 N枚完了) matching Home
assert.ok(
  speakSrc.includes("parts.push('✅ 今日 ' + todayPrints539 + '枚完了');") &&
  !speakSrc.includes('今日のクリア実績'),
  '#539: Result growth delta must use canonical 今日 N枚完了 instead of mismatched 今日のクリア実績 N件'
);

// 6. #539: Part resume freezes savedRemaining and scopes Home snapshot to active grade tg
assert.ok(
  eikenCoreSrc.includes('const savedRemaining = Math.max(1, queueIds.length - doneIdx);') &&
  eikenCoreSrc.includes('function p261GetPartResumeSnapshot(targetGrade)') &&
  homeSrc.includes('window._p259.getResumeSnapshot(tg)'),
  '#539: Part resume must freeze savedRemaining and scope Home lookup to active grade tg'
);

console.log('PASS: phase-355-metrics-parity-and-resume-stability-issue539');
