import assert from 'node:assert/strict';
import fs from 'node:fs';

const stylesCss = fs.readFileSync('css/styles.css', 'utf8');
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');
const suiteSrc = fs.readFileSync('js/fluency/study-suite.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// Version sync >= v601
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/['"]v(\d{3,})['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 601, `version must be >= 601, got ${swVer}`);

// 1. KotobaFlow #kfPromptMain must NOT shrink when #kfPlay gets .kf-answered
assert.ok(
  !/#kfPlay\.kf-answered\s+#kfPromptMain\s*\{[^}]*font-size:\s*1\.24rem/s.test(stylesCss),
  '#kfPlay.kf-answered #kfPromptMain must not shrink to 1.24rem after answering'
);
assert.ok(
  !/#kfPlay\.kf-answered\s+#kfPromptLabel\s*\{[^}]*font-size:/s.test(stylesCss),
  '#kfPlay.kf-answered #kfPromptLabel must not shift heading vertically'
);

// 2. Unified heading rule covers preview, pre-answer, post-answer, and rapid 4-choice
assert.match(
  uxCss,
  /#kfPlay\s+#kfPromptMain,\s*#kfPlay\.kf-answered\s+#kfPromptMain,\s*\.p669-vocab-word-head\s*\{[^}]*font-size:\s*clamp\(1\.38rem,\s*4\.2vw,\s*1\.7rem\)\s*!important;[^}]*line-height:\s*1\.25\s*!important;[^}]*overflow-wrap:\s*anywhere;/s,
  'unified CSS rule must keep heading font-size, line-height and wrap identical across stages'
);

// 3. Rapid 4-choice preview and quiz screens both use .p669-vocab-word-head with identical 1.7rem size (no 1.8rem mismatch)
const matches = suiteSrc.match(/p669-vocab-word-head/g) || [];
assert.equal(matches.length, 2, 'both preview and 4-choice word headings in study-suite.js must share p669-vocab-word-head');
assert.ok(!suiteSrc.includes('font-size:1.8rem;font-weight:900;color:#0f172a'), 'preview word heading must not differ at 1.8rem');

console.log('PASS phase-669-vocab-heading-consistent-size');
