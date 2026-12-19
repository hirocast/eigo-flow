import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const guideSrc = fs.readFileSync(path.join(repoRoot, 'js/core/stage-reading-guide.js'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 513, 'sw/app versions must match and be >= v513');

const ctx = { window: {}, console };
ctx.globalThis = ctx;
vm.runInNewContext(guideSrc, ctx);
const api = ctx.window.EigoFlowStageReadingGuide;
assert.ok(api && api.STAGE_GUIDES, 'EigoFlowStageReadingGuide.STAGE_GUIDES must exist');

const keys = Object.keys(api.STAGE_GUIDES);
assert.ok(keys.length >= 27, `Expected >= 27 stage guides, got ${keys.length}`);
for (const k of keys) {
  const text = String(api.STAGE_GUIDES[k].text || '');
  assert.ok(text.length > 0 && text.length <= 28, `Guide "${k}" exceeds 28 chars (${text.length}): ${text}`);
}

console.log(`PASS: phase-572-fix-161-stage-guides-compact (${keys.length} guides <= 28 chars)`);
