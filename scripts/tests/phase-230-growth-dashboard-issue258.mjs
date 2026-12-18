import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const htmlSrc = fs.readFileSync('index.html', 'utf8');
const growthSrc = (fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8') + '\n' + fs.readFileSync('js/fluency/fluency-weak-box.js', 'utf8'));
const rallySrc = fs.readFileSync('js/fluency/app-fluency-rally.js', 'utf8');
const writingSrc = fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');
const diagSrc = fs.readFileSync('js/kumon/app-diag-clinic.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Load pure helpers from js/fluency/app-fluency-growth.js
const sb = { window: {} };
sb.globalThis = sb;
vm.runInNewContext(growthSrc, sb);
const FG = sb.window.EigoFlowFluencyGrowth;
assert.ok(FG && typeof FG.computeGrowthWeakSummary === 'function', 'computeGrowthWeakSummary must be exported');
assert.ok(typeof FG.buildGrowthChartSvg === 'function', 'buildGrowthChartSvg must be exported');

// 2. Fixture test matching Issue #258: 11 mistakeLogs (4 unique) + 4 eiken weak items
const fixtureKs = {
  targetGrade: '3',
  mistakeLogs: [
    { target: 'went', ja: '行った' },
    { target: 'went', ja: '行った' },
    { target: 'spoken', ja: '話された' },
    { target: 'although', ja: '〜だけれども' },
    { target: 'interested', ja: '興味がある' },
    { target: 'spoken', ja: '話された' },
    { target: 'went', ja: '行った' },
    { target: 'interested', ja: '興味がある' },
    { target: 'although', ja: '〜だけれども' },
    { target: 'went', ja: '行った' },
    { target: 'spoken', ja: '話された' }
  ]
};
const fixtureWm = { ev3_1: 2, ev3_2: 1, eo3_1: 1, er3_1: 1, ev5_1: 3 };
const weakSum = FG.computeGrowthWeakSummary(fixtureKs, fixtureWm);
assert.equal(weakSum.mistakeLogTotal, 11, 'mistakeLogTotal must equal 11');
assert.equal(weakSum.revengeUniqueCount, 4, 'revengeUniqueCount must deduplicate to 4');
assert.equal(weakSum.ekWeakCount, 4, 'ekWeakCount for grade 3 must be 4');

// 3. 7-day SVG chart must never clip top value label even at val=74
const svg74 = FG.buildGrowthChartSvg([
  { lbl: '12/10', val: 0 },
  { lbl: '12/11', val: 5 },
  { lbl: '12/12', val: 10 },
  { lbl: '12/13', val: 0 },
  { lbl: '12/14', val: 12 },
  { lbl: '12/15', val: 20 },
  { lbl: '12/16', val: 74 }
]);
assert.ok(svg74.includes('viewBox="0 0 360 116"'), '7-day SVG must have headroom viewBox 0 0 360 116');
const yMatch = svg74.match(/<text[^>]*y="(\d+)"[^>]*>74<\/text>/);
assert.ok(yMatch && Number(yMatch[1]) >= 20, `Top label y must be >= 20 so 74 never clips (got ${yMatch && yMatch[1]})`);

// 4. Growth Hub headings, primary CTA restraint, and bottom return bar in index.html
const ghStart = htmlSrc.indexOf('id="viewGrowthHub"');
const ghEnd = htmlSrc.indexOf('</section>', ghStart);
assert.ok(ghStart > 0 && ghEnd > ghStart, 'viewGrowthHub section must exist');
const ghSection = htmlSrc.slice(ghStart, ghEnd);
assert.ok(!ghSection.includes('CEFR A1 → C1'), 'Growth Hub heading must not claim A1 -> C1 when 5-3 grades only');
assert.ok(ghSection.includes('英検5級〜3級'), 'Growth Hub heading must match actual 5-3 grade scope');
assert.ok(ghSection.includes('id="btnGrowthBackBottom"'), 'Growth Hub must include bottom return button');
const primaryBtnsInHtml = (ghSection.match(/class="[^"]*\bprimary\b[^"]*"/g) || []).length;
assert.equal(primaryBtnsInHtml, 0, 'Static Growth Hub HTML must not compete with dynamic primary revenge CTA');

// 5. Primary progress consistency, grade-labeled 次を埋める, no 0往復/英語脳 jargon, non-zero fluency reflection
assert.ok(growthSrc.includes('全体の進捗（復習の予測込み）'), 'Growth Hub top card must use canonical 全体の進捗（復習の予測込み）');
assert.ok(growthSrc.includes('間違いノート重複除外${uniqueMisses.length}問'), 'Revenge box must state exact relationship to 間違いノート全◯件');
assert.ok(growthSrc.includes('btnGrowthBackBottom'), 'bindPhase5Events must wire bottom return button');
assert.ok(rallySrc.includes('まだ計測前') && !rallySrc.includes('0.5秒英語脳'), 'Pinnacle card must use まだ計測前 and avoid 英語脳 jargon');
assert.ok(rallySrc.includes('flTotalSolved'), 'Pinnacle card must reflect fluencySolved count');
assert.ok(writingSrc.includes('${gd.g}級の次を埋める：'), 'Mastery board buttons must include grade name');
const p39Slice = writingSrc.slice(writingSrc.indexOf('p39MasteryBoard'), writingSrc.indexOf('PHASE 40'));
assert.ok(!p39Slice.includes('primary'), 'Mastery board buttons must be demoted to soft');
assert.ok(!diagSrc.includes('英語脳 最速即答'), 'Diag clinic stat label must avoid 英語脳 jargon');

// 6. Version parity (>= v183)
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && Number(swM[1]) >= 183 && swM[1] === appM[1], 'sw.js and js/app.js version must match and be >= v183');

console.log('PASS: phase-230-growth-dashboard-issue258');
