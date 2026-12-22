import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync('css/styles.css', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 586, `version must be >= 586, got v${swV}`);

// 1. Both #ekResActions and #kmResActions are positioned sticky with top & bottom bounds
const stickyBlock = css.match(/#ekResultWrap\s+#ekResActions,\s*#kmResultBox\s+#kmResActions\s*\{[^}]+\}/);
assert.ok(stickyBlock, 'Sticky rule for #ekResActions and #kmResActions must exist');
assert.ok(/position:\s*sticky;/.test(stickyBlock[0]), 'Result primary actions must be position: sticky');
assert.ok(/top:\s*\d+px;/.test(stickyBlock[0]), 'Result primary actions must pin to top on downward scroll');
assert.ok(/bottom:\s*0;/.test(stickyBlock[0]), 'Result primary actions must pin to bottom if pushed down');
assert.ok(/z-index:\s*20;/.test(stickyBlock[0]), 'Result primary actions must sit above scrolled details');

// 2. Expanded details highlight rule exists for both result screens
assert.ok(css.includes('#ekResultWrap:has(.p141-result-details[open]) #ekResActions'), 'Must elevate #ekResActions when .p141-result-details is open');
assert.ok(css.includes('#kmResultBox:has(.p141-result-details[open]) #kmResActions'), 'Must elevate #kmResActions when .p141-result-details is open');

// 3. DOM order in index.html keeps primary action bar above breakdown/weak-review details
const ekActIdx = html.indexOf('id="ekResActions"');
const ekBdIdx = html.indexOf('id="ekResBreakdown"');
assert.ok(ekActIdx > 0 && ekBdIdx > ekActIdx, '#ekResActions must appear before #ekResBreakdown in index.html');
const kmActIdx = html.indexOf('id="kmResActions"');
const kmWeakIdx = html.indexOf('id="kmWeakReviewWrap"');
assert.ok(kmActIdx > 0 && kmWeakIdx > kmActIdx, '#kmResActions must appear before #kmWeakReviewWrap in index.html');

console.log('PASS phase-653-result-sticky-primary-cta');
