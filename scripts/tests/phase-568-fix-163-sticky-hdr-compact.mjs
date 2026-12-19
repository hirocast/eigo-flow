import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const uxCss = fs.readFileSync(path.join(repoRoot, 'css/ux-polish.css'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 509, 'sw/app versions must match and be >= v509');

const block = uxCss.match(/Phase 568 \(#163\)[\s\S]*?#ekStageStickyHdr\s+#ekPartBadge[\s\S]*?\}/);
assert.ok(block, 'Phase 568 compact mobile header CSS block must exist');
assert.ok(block[0].includes('flex-wrap: nowrap'), 'mobile header rows must stay single-line');
assert.ok(block[0].includes('text-overflow: ellipsis'), '#ekPartBadge must truncate cleanly instead of wrapping');
assert.ok(block[0].includes('white-space: nowrap'), 'header badges must not wrap');

console.log('PASS: phase-568-fix-163-sticky-hdr-compact');
