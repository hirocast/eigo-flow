#!/usr/bin/env node
// Stage 2 regression test: Gen 2 legacy home UI, zero-ref JS/data/CSS cleanup & HOLD invariants
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = process.cwd();
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

const indexHtml = read('index.html');
const appSrc = read('js/app.js');
const appBundleSrc = [
  appSrc,
  ...(function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(path.join(repoRoot, 'js')).filter((n) => /^app-.*\.js$/.test(path.basename(n))).sort().map((n) => read(`js/${n}`))
].join('\n');
const fluencyDataSrc = read('js/data/fluency-lessons.js');
const stylesCss = read('css/styles.css');
const swJs = read('sw.js');

// 1. Deleted Gen 2 Home UI blocks must stay absent from index.html
for (const marker of [
  'id="simpleHeroCard"',
  'id="ultraSubLinks"',
  'class="simple-tile-grid"',
  'class="simple-quickbar"',
  'id="simpleMoreDrawer"',
  'id="btnHdrHistory"'
]) {
  assert.ok(!indexHtml.includes(marker), `index.html still contains deleted Gen 2 element: ${marker}`);
}

// Focus Home shell and ?dev=1 classic fallback must stay present
assert.ok(indexHtml.includes('id="simpleHomeShell"'), 'index.html must preserve #simpleHomeShell');
assert.ok(indexHtml.includes('id="p50SprintCard"'), 'index.html must preserve #p50SprintCard');
assert.ok(indexHtml.includes('id="legacyHomeStack"'), 'index.html must preserve #legacyHomeStack for ?dev=1 / HOLD items');

// 2. Deleted dead JS symbols must stay absent from js/app.js and js/data/fluency-lessons.js
for (const sym of [
  'KF_PIXEL_ARTS',
  'syncKmFlowEnterBtn',
  'setKmFlowShift',
  'syncSimpleHomeUI',
  'syncNorthStarMotiUI',
  'syncP7CourseBar',
  'p22SyncHomeEnhancements',
  'p35StartOneMinWarmup',
  'p36OpenGrammarHandbook'
]) {
  const re = new RegExp(`(?<![A-Za-z0-9_$])${sym}(?![A-Za-z0-9_$])`);
  assert.equal(re.test(appBundleSrc), false, `app bundle still references deleted symbol: ${sym}`);
}
for (const dataSym of ['P36_GRAMMAR_RULES', 'P36_PRONOUNS']) {
  const re = new RegExp(`(?<![A-Za-z0-9_$])${dataSym}(?![A-Za-z0-9_$])`);
  assert.equal(re.test(fluencyDataSrc), false, `js/data/fluency-lessons.js still contains deleted data: ${dataSym}`);
}

// 3. js/app.js must not reference deleted Gen 2 DOM IDs
for (const deadId of [
  'simpleHeroCard',
  'ultraSubLinks',
  'simpleMoreDrawer',
  'btnSimpleHeroStart',
  'btnTileVocab',
  'btnTileSpeak',
  'btnTileExam',
  'btnTileSpeed',
  'btnUltraTense',
  'btnUltraFluency',
  'btnUltraGallery',
  'btnQuickGallery',
  'btnQuickAi',
  'btnQuickLog',
  'btnMoreSettings',
  'btnOpenGrowthHub',
  'btnSwitchToClassic',
  'btnHdrHistory',
  'nsTodayPill',
  'p7Step1',
  'p14NextNudge',
  'p22DailyGoalBar'
]) {
  const re = new RegExp(`(?<![A-Za-z0-9_-])${deadId}(?![A-Za-z0-9_-])`);
  assert.equal(re.test(appBundleSrc), false, `app bundle still references deleted DOM id: ${deadId}`);
}

// 4. Direct navigation helpers & streak shield sync must be cleanly wired across js/app.js & app-*.js
for (const helper of [
  'function openSpeakModeForTargetGrade(',
  'function openEikenMenuForTargetGrade(',
  'function openSpeedChallengeForTargetGrade(',
  'function openPixelArtGallery(',
  'function openMistakeLogDialog(',
  'function openGrowthHubView(',
  'function p35SyncStreakShield('
]) {
  assert.ok(appSrc.includes(helper), `js/app.js missing required helper: ${helper}`);
}
assert.ok(appBundleSrc.includes('onclick: openSpeakModeForTargetGrade'), 'P85 drawer must wire openSpeakModeForTargetGrade');
assert.ok(appBundleSrc.includes('onclick: openSpeedChallengeForTargetGrade'), 'P85 drawer must wire openSpeedChallengeForTargetGrade');
assert.ok(
  appBundleSrc.includes('onclick: openPixelArtGallery') || appBundleSrc.includes('openGallery: openPixelArtGallery'),
  'openPixelArtGallery must remain wired via P85 drawer or EntryHubs'
);
assert.ok(appBundleSrc.includes('onclick: openMistakeLogDialog'), 'P85 drawer must wire openMistakeLogDialog');
assert.ok(appBundleSrc.includes('onclick: openGrowthHubView'), 'P85 drawer must wire openGrowthHubView');

// 5. Deleted CSS selectors must be absent and brace balance intact
for (const sel of [
  '\\.simple-hero\\b',
  '\\.simple-tile-grid\\b',
  '\\.simple-quickbar\\b',
  '\\.simple-more-drawer\\b',
  '\\.ultra-sub-links\\b',
  '\\.p7-course-bar\\b',
  '\\.p14-next-nudge\\b',
  '\\.p22-goal-bar\\b',
  '\\.p36-hb-card\\b',
  '\\.delivery-strip\\b',
  '\\.sprint-row\\b',
  '\\.p70-mode-banner\\b',
  '\\.p50-sprint-head\\b',
  '\\.p85-alt-label\\b',
  '#kmGoalPill\\b'
]) {
  assert.equal(new RegExp(sel).test(stylesCss), false, `css/styles.css still contains deleted selector: ${sel}`);
}
assert.ok(stylesCss.includes('.simple-home'), 'css/styles.css must preserve .simple-home layout rules');
assert.ok(stylesCss.includes('.p35-modal-card'), 'css/styles.css must preserve .p35-modal-card modal styles');
const openBraces = (stylesCss.match(/\{/g) || []).length;
const closeBraces = (stylesCss.match(/\}/g) || []).length;
assert.equal(openBraces, closeBraces, `css/styles.css brace mismatch: ${openBraces} vs ${closeBraces}`);

// 6. All HOLD items must remain intact
for (const holdId of ['btnDailyFive', 'btnHomeDojoSmart', 'navAlbum', 'btnOpenAiMcp']) {
  assert.ok(indexHtml.includes(`id="${holdId}"`), `HOLD element missing from index.html: ${holdId}`);
}
for (const holdFile of ['js/data/grade-2p.js', 'js/core/cloud-sync.js', 'js/core/firebase-sync.js', 'js/core/ask-chatgpt.js']) {
  assert.ok(fs.existsSync(path.join(repoRoot, holdFile)), `HOLD file missing: ${holdFile}`);
  assert.ok(indexHtml.includes(`./${holdFile}`), `HOLD file missing from index.html: ${holdFile}`);
}

// 7. SW version parity
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
assert.ok(swVer, 'sw.js CACHE_NAME version present');
assert.ok(appSrc.includes(`EIGO_FLOW_VERSION = '${swVer}'`), `js/app.js EIGO_FLOW_VERSION must match sw.js (${swVer})`);

console.log('PASS: stage2-legacy-ui-cleanup-guard (Gen 2 HTML/JS/data/CSS cleaned, P85 wired, HOLD items intact)');
