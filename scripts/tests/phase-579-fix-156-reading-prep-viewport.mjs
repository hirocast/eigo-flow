import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const swV = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = read('js/app.js').match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 520, `version mismatch or < 520: sw=${swV}, app=${appV}`);

const css = read('css/ux-polish.css');
assert.ok(css.includes('Phase 579 (#156)'), 'Phase 579 CSS block missing');
const block = css.slice(css.indexOf('Phase 579 (#156)'));
assert.ok(block.includes('.p527-prep-hold-card'), '.p527-prep-hold-card rule missing');
assert.ok(block.includes('padding: 8px 10px'), 'compact padding missing');
assert.ok(block.includes('.p527-prep-hold-card .sub') && block.includes('display: none;'), 'verbose .sub must be hidden on mobile');
assert.ok(block.includes('min-height: 44px;'), 'CTA button must keep >= 44px height');

console.log('PASS: phase-579-fix-156-reading-prep-viewport');
