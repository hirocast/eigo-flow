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
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 514, 'sw/app versions must match and be >= v514');

const blockMatch = uxCss.match(/Phase 573 \(#154\)[\s\S]*$/);
assert.ok(blockMatch, 'Phase 573 CSS block must exist');
const block = blockMatch[0];

assert.match(block, /#kfClear\s+#kfClearCanvas\s*\{[^}]*max-height:\s*112px/s, '#kfClearCanvas must be compacted to <=112px on mobile');
assert.match(block, /#kfClear\s+#btnKfNextLevel[\s\S]*?min-height:\s*44px/s, 'primary clear CTA must keep min-height >= 44px');
assert.match(block, /#kfClear\s+#btnKfNextPrint[\s\S]*?min-height:\s*44px/s, 'next-print CTA must keep min-height >= 44px');

console.log('PASS: phase-573-fix-154-kfclear-above-fold');
