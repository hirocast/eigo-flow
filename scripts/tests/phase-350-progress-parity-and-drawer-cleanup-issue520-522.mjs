import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const focusSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const cardsSrc = fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const growthSrc = (fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8') + '\n' + fs.readFileSync('js/fluency/fluency-weak-box.js', 'utf8'));
const dialogsSrc = fs.readFileSync('js/home/app-dialogs.js', 'utf8');
const unifySrc = fs.readFileSync('js/home/numeric-display-unify.js', 'utf8');
const htmlSrc = fs.readFileSync('index.html', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v297
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 297, 'sw.js & js/app.js must match and be >= v297');

// 2. #520: Grade 3 exam-date chip includes 試験日 explicitly
assert.ok(
  focusSrc.includes('📅 試験日 ${examCountdown.mmdd} まで ${examCountdown.daysLabel}'),
  '#520: Grade 3 exam-date chip must include 試験日'
);

// 3. #520: Growth dashboard revenge batch never exceeds remaining weak total
assert.ok(
  growthSrc.includes('const batchCnt = ekWeakCnt > 0 ? Math.min(5, ekWeakCnt, uniqueMisses.length) : Math.min(5, uniqueMisses.length);'),
  '#520: Growth dashboard revenge batchCnt must be capped by ekWeakCnt'
);

// 4. #520: Progress % & cumulative count scope definitions clearly labeled across screens
assert.ok(growthSrc.includes('累計 ${tot272.cumulativeTotal}問（全級合計）'), '#520/#539: Growth chart clarifies 全級合計');
assert.ok(growthSrc.includes('出題カバー率 ${altPct}%'), '#520/#539: Growth CEFR ladder labels 出題カバー率 %');
assert.ok(dialogsSrc.includes('本番形式クリア（全級・重複除く）'), '#520: History modal clarifies unique cleared scope');
assert.ok(dialogsSrc.includes('※本番出題済み率／本番クリア累計（重複除く）'), '#520: Save-slot table labels progress/count definition');
assert.ok(htmlSrc.includes('本番出題済み率') && htmlSrc.includes('全解答数'), '#520: Save-slot scope note explains metric definitions');

// 5. #522: Other-grade menus folded into <details> when tg !== '3', no duplicate mock or diag, exam date folded
assert.ok(focusSrc.includes("id: 'p522OtherGradeDetails'"), '#522: Other-grade menus folded in details when on Grade 5/4');
assert.ok(cardsSrc.includes("id: 'p522ExamDateSettings'"), '#522: Exam date input folded inside settings details in drawer');
assert.ok(focusSrc.includes("const det = document.getElementById('p522ExamDateSettings');"), '#522: Top exam-date chip opens folded settings details on tap');
assert.ok(!cardsSrc.includes("tg === '3' ? (s.silentMode ? '🏆 3級 筆記65分模試' : '🏆 3級 本番完全模試') : `🏆 ${tg}級 本番フル模試`"), '#522: g3SubTools must not duplicate active grade 本番フル模試');

// 6. Functional test for numeric-display-unify (#522 diag dedupe & #520 全級合計 scope)
const sandbox = { window: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(unifySrc, sandbox);
const api = sandbox.window.EigoFlowNumericDisplayUnify;
const fakeDupDiag = { hidden: false, style: { display: '' } };
const fakeSaveLeaf = { children: [], textContent: '💾 自動保存済み（最終 19:20 ｜ 累計 455件の記録）' };
const fakeDoc = {
  getElementById: (id) => (id === 'btnHomePlacementDiag' ? { id } : null),
  querySelector: () => null,
  querySelectorAll: (sel) => {
    if (sel === '.p138-reopen-diag') return [fakeDupDiag];
    if (sel.includes('.p166-goal-progress-card')) return [{ querySelectorAll: () => [fakeSaveLeaf] }];
    return [];
  }
};
api.dedupeHomeProgressAndGoal(fakeDoc, null);
assert.equal(fakeDupDiag.hidden, true, '#522: duplicate .p138-reopen-diag must be hidden when #btnHomePlacementDiag exists');
assert.equal(fakeDupDiag.style.display, 'none');
assert.ok(fakeSaveLeaf.textContent.includes('累計 455問（全級合計）'), '#520/#539: auto-save record count unifies unit to 問（全級合計）');

console.log('PASS: phase-350-progress-parity-and-drawer-cleanup-issue520-522');
