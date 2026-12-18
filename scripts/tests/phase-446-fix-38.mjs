import assert from 'node:assert/strict';
import fs from 'node:fs';

const sw = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer === appVer && swVer >= 390, `version mismatch or too old: sw=${swVer} app=${appVer}`);

const css = fs.readFileSync('css/styles.css', 'utf8');
assert.ok(css.includes('max-height: 185px'), 'listening svg should cap desktop height');
assert.ok(css.includes('max-height: 145px'), 'listening svg should cap mobile height');
assert.ok(css.includes('bottom: max(6px, env(safe-area-inset-bottom))'), 'sticky next bar should clear bottom edge');
assert.ok(css.includes('overflow-y: auto'), 'reading passage should scroll inside split pane on desktop');
assert.ok(css.includes('.p85-main-cta') && css.includes('#ekResultWrap .btn.primary'), 'primary CTAs should share min-height');

console.log('phase-446-fix-38 PASS');
