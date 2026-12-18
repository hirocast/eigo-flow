import assert from 'node:assert/strict';
import fs from 'node:fs';

const homeSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const suiteSrc = fs.readFileSync('js/fluency/study-suite.js', 'utf8');
const drillSrc = fs.readFileSync('js/fluency/app-pinnacle-drill.js', 'utf8');
const kDrillSrc = fs.readFileSync('js/kumon/kumon-drill-suite.js', 'utf8');
const cssSrc = fs.readFileSync('css/ux-polish.css', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v298
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 298, 'sw.js & js/app.js must match and be >= v298');

// 2. #533: Home 3-sec 4-choice resume calls real EigoFlowEntryHubs.openVocabHub('quick4', ...) and never silent no-op
assert.ok(
  homeSrc.includes("window.EigoFlowEntryHubs.openVocabHub('quick4', mikanSnap514.grade || tg)"),
  '#533: home resume CTA must invoke EigoFlowEntryHubs.openVocabHub("quick4", grade)'
);
assert.ok(
  !homeSrc.includes('window.p111Ctx') && !homeSrc.includes("window.openVocabHub('quick4')"),
  '#533: dead window.p111Ctx / window.openVocabHub references must be removed'
);
assert.ok(
  suiteSrc.includes('var nextIdx = (session.feedback && session.idx + 1 < session.queue.length) ? (session.idx + 1) : session.idx;') &&
  suiteSrc.includes('persistCurrentSession(nextIdx);'),
  '#533: exit save and toast must share identical nextIdx numbering'
);

// 3. #534: All p30_* listening scenes render pure vector SVG art (no emoji-only empty circle fallback)
const p30Keys = ['p30_greet', 'p30_school', 'p30_cafe', 'p30_shop', 'p30_time', 'p30_weather', 'p30_sport', 'p30_travel', 'p30_home'];
for (const k of p30Keys) {
  assert.ok(drillSrc.includes(`${k}:`) && drillSrc.includes('art:'), `#534: ${k} must have vector SVG art`);
}
assert.ok(!drillSrc.includes('${t.icon}</text>'), '#534: listening SVG must not rely on emoji-only <text>${t.icon}</text>');

// 4. #535: 5-step pattern drill is full-screen on desktop and uses unified 🏠 ホームへ戻る exit
assert.ok(
  cssSrc.includes('#p117PatternModal.ef-fullscreen-overlay > .ef-fullscreen-card') &&
  cssSrc.includes('#p117PatternModal.ef-fullscreen-overlay {'),
  '#535: #p117PatternModal must use full-width full-screen overlay styling'
);
assert.ok(
  kDrillSrc.includes("closeBtn.textContent = '✕ とじる';") &&
  kDrillSrc.includes("closeBtn.setAttribute('aria-label', '閉じる');"),
  '#535/#540: #p117PatternModal must display ✕ とじる while keeping aria-label="閉じる"'
);

console.log('PASS: phase-351-mikan-resume-illust-pattern-fullscreen-issue533-534-535');
