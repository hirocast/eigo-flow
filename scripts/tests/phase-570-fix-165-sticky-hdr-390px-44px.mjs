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
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 511, 'sw/app versions must match and be >= v511');

const blockMatch = uxCss.match(/Phase 570 \(#165\)[\s\S]*?(?=\/\* Phase 569|$)/);
assert.ok(blockMatch, 'Phase 570 CSS block must exist');
const block = blockMatch[0];

const backBtnMatch = block.match(/#btnEkBackMenu\s*\{([^}]*)\}/);
assert.ok(backBtnMatch, '#btnEkBackMenu rule must exist in mobile header block');
const mhMatch = backBtnMatch[1].match(/min-height\s*:\s*(\d+)px/);
assert.ok(mhMatch && Number(mhMatch[1]) >= 44, `#btnEkBackMenu min-height must be >= 44px (got ${backBtnMatch[1]})`);

assert.match(block, /#ekStageStickyHdr\s+#ekPrintNumBadge\s*\{[^}]*display:\s*none/s, '#ekPrintNumBadge must be hidden on mobile to prevent 390px overflow');
assert.match(block, /#ekStageStickyHdr\s*>\s*\.row\s*\{[^}]*max-width:\s*100%;[^}]*overflow:\s*hidden;/s, '#ekStageStickyHdr > .row must be bounded to prevent horizontal overflow');

console.log('PASS: phase-570-fix-165-sticky-hdr-390px-44px');
