import assert from 'node:assert/strict';
import fs from 'node:fs';

const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');
const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 603, `version must be >= 603, got ${swVer}`);

// 1. #ekExplainBox overrides inline 72px scrollMarginTop with >=140px !important clearance below sticky top bars
const m = uxCss.match(/#ekExplainBox\.ek-explain,\s*#ekStageWrap\s+#ekExplainBox\s*\{[^}]*scroll-margin-top:\s*(\d+)px\s*!important;/s);
assert.ok(m, '#ekExplainBox must set scroll-margin-top with !important in ux-polish.css');
assert.ok(Number(m[1]) >= 140, `scroll-margin-top must be >= 140px to clear sticky top bars, got ${m[1]}px`);

// 2. Reading stage clears min-height and prevents #ekPlayBody flex stretch whitespace below choices
assert.match(
  uxCss,
  /#ekStageWrap\[data-part="reading"\]\s*\{[^}]*min-height:\s*0\s*!important;/s,
  'reading #ekStageWrap must clear min-height: 0'
);
assert.match(
  uxCss,
  /#ekStageWrap\[data-part="reading"\]\s+#ekPlayBody\s*\{[^}]*flex:\s*0\s+0\s+auto\s*!important;/s,
  'reading #ekPlayBody must not stretch vertically with empty whitespace'
);

// 3. Auto-scroll still targets #ekExplainBox start across listening, reading, and vocab
assert.ok(recSrc.includes("ex.scrollIntoView({ behavior: 'smooth', block: 'start' })"), 'auto-scroll must target #ekExplainBox start');

console.log('PASS phase-672-explain-scroll-clearance-reading-gap');
