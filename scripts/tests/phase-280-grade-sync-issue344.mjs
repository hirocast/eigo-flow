import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const focusSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8') + '\n' + fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const examUiSrc = fs.readFileSync('js/eiken/exam-date-ui.js', 'utf8');
const dialogsSrc = fs.readFileSync('js/home/app-dialogs.js', 'utf8');
const htmlSrc = fs.readFileSync('index.html', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Exam-date chip stays visible and explained on Grade 5/4 (no silent disappearance)
assert.ok(focusSrc.includes("id: 'p280ExamDateChip'"), 'top strip must render p280ExamDateChip for all grades');
assert.ok(focusSrc.includes("data-exam-chip-mode': tg === '3' ? 'g3-active' : 'g3-ref'"), 'chip must distinguish g3-active vs g3-ref');
assert.ok(focusSrc.includes('📅 試験日は3級で設定中（${examCountdown.mmdd}・${examCountdown.daysLabel}）'), 'Grade 5/4 chip must explain exam date is set on Grade 3');
assert.ok(examUiSrc.includes("targetGrade && targetGrade !== '3' ? '3級試験日:' : '試験日:'"), 'exam-date control label must clarify 3級試験日 when on Grade 5/4');

// 2. Bottom drawer headings & items reflect active grade (tg) and clearly mark 3級-only section
assert.ok(focusSrc.includes("id: 'p280DrawerPartTitle'"), 'drawer section 1 heading must have p280DrawerPartTitle');
assert.ok(focusSrc.includes('🎯 英検${tg}級 パート別メニュー（いまは${tg}級）'), 'drawer heading must switch to active grade on 5/4');
assert.ok(focusSrc.includes("id: 'p280ActiveGradePartBar'"), 'active grade quick bar must render when tg !== 3');
assert.ok(focusSrc.includes("id: 'p280G3OnlyNotice'") && focusSrc.includes('以下は3級の特訓メニュー（いまは${tg}級を選択中）'), '3級-only sub-block must be explicitly labeled when on 5/4');
assert.ok(focusSrc.includes('技能別（単語・会話・読解・文法）・${tg}級パート別・設定 ▼'), 'moreToggle subtitle must reflect active grade');

// 3. Settings save-slot list distinguishes per-grade progress % and clarifies shared counts
assert.ok(htmlSrc.includes('id="p280SaveSlotScopeNote"'), 'index.html must include save-slot scope explanation');
assert.ok(htmlSrc.includes('<th>級別進捗 / 共通記録</th>'), 'save-slot table must include per-grade progress column');

const sandbox = { window: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(dialogsSrc, sandbox);
const api = sandbox.window.EigoFlowDialogs;
assert.ok(api && typeof api.formatProfileProgressSummary === 'function', 'formatProfileProgressSummary must be exported');

const fakeLedger = {
  computeGradeLedger: (km, g) => {
    const map = { '5': { eikenCovered: 30, eikenTotal: 100 }, '4': { eikenCovered: 15, eikenTotal: 100 }, '3': { eikenCovered: 5, eikenTotal: 100 } };
    return map[g];
  }
};
const sum5 = api.formatProfileProgressSummary({
  kumon: {
    targetGrade: '5',
    dailyPrintHistory: { '2026-12-17': 3 },
    eikenSolved: { q1: 1, q2: 2, q3: 1 }
  }
}, '2026-12-17', fakeLedger);

assert.equal(sum5.activeGrade, '5');
assert.equal(sum5.gradePctLine, '▶5級 30% / 4級 15% / 3級 5%');
assert.equal(sum5.sharedCountsLine, '今日3枚・累計3問（全級共通）');

// Switching active grade to 3 updates marker cleanly
const sum3 = api.formatProfileProgressSummary({
  kumon: {
    targetGrade: '3',
    dailyPrintHistory: { '2026-12-17': 3 },
    eikenSolved: { q1: 1, q2: 2, q3: 1 }
  }
}, '2026-12-17', fakeLedger);
assert.equal(sum3.activeGrade, '3');
assert.equal(sum3.gradePctLine, '5級 30% / 4級 15% / ▶3級 5%');

// 4. Size cap & version parity (>= v226)
assert.ok(fs.statSync('js/home/app-focus-home.js').size < 81920, 'js/home/app-focus-home.js must stay below 80KB');
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && Number(swM[1]) >= 226 && swM[1] === appM[1], 'sw.js and js/app.js must match and be >= v226');

console.log('PASS: phase-280-grade-sync-issue344');
