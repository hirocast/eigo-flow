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
const homeJs = fs.readFileSync(path.join(repoRoot, 'js/home/app-focus-home.js'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 506, 'sw/app versions must match and be >= v506');

// Check all home resume card selectors used in app-focus-home.js are styled with >=44px tap targets and >=10px gap
for (const cls of ['p261-home-resume-card', 'p262-home-mock-resume', 'p514-mikan-resume-fold']) {
  assert.ok(homeJs.includes(cls), `app-focus-home.js must still render .${cls}`);
}

const btnBlock = uxCss.match(/\.p261-home-resume-card\s+\.btn\.xs[\s\S]*?\}/);
assert.ok(btnBlock, 'CSS rule for home resume .btn.xs must exist');
assert.ok(btnBlock[0].includes('.p262-home-mock-resume .btn.xs'), 'must cover mock resume card');
assert.ok(btnBlock[0].includes('.p514-mikan-resume-fold .btn.xs'), 'must cover mikan resume card');
const mhMatch = btnBlock[0].match(/min-height\s*:\s*(\d+)px/);
assert.ok(mhMatch && Number(mhMatch[1]) >= 44, 'resume restart button min-height must be >= 44px');

const rowBlock = uxCss.match(/\.p261-home-resume-card\s+\.row[\s\S]*?\}/);
assert.ok(rowBlock, 'CSS rule for home resume .row gap must exist');
const gapMatch = rowBlock[0].match(/gap\s*:\s*(\d+)px/);
assert.ok(gapMatch && Number(gapMatch[1]) >= 10, 'resume button row gap must be >= 10px');

const sumBlock = uxCss.match(/\.p514-mikan-resume-fold\s*>\s*summary[\s\S]*?\}/);
assert.ok(sumBlock && /min-height\s*:\s*44px/.test(sumBlock[0]), 'mikan resume summary must have min-height: 44px');

console.log('PASS: phase-565-fix-151-home-resume-44px');
