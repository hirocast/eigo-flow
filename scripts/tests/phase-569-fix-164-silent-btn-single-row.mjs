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
const homeBind = fs.readFileSync(path.join(repoRoot, 'js/home/app-home-bind.js'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 510, 'sw/app versions must match and be >= v510');

// 1. Preserve E2E text contract for #hdrSilentBtn
assert.ok(homeBind.includes('いま：声あり') && homeBind.includes('いま：声なし'), '#hdrSilentBtn state labels must remain intact for E2E');

// 2. Single-row compact topbar & #hdrSilentBtn layout for narrow mobile (<=480px)
const block = uxCss.match(/Phase 569 \(#164\)[\s\S]*?#hdrSilentBtn\s*\{([^}]*)\}/);
assert.ok(block, 'Phase 569 compact mobile #hdrSilentBtn block must exist');
assert.ok(block[0].includes('flex-wrap: nowrap'), '.topbar-inner and .topbar .nav must not wrap on narrow mobile');
assert.ok(block[1].includes('white-space: nowrap'), '#hdrSilentBtn must stay single-line');

console.log('PASS: phase-569-fix-164-silent-btn-single-row');
