import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
const finJs = fs.readFileSync(path.join(ROOT, 'js/eiken/app-eiken-finish.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'css/ux-polish.css'), 'utf8');

const swV = swJs.match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = appJs.match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 515, `version mismatch or < 515: sw=${swV}, app=${appV}`);

assert.ok(finJs.includes('p574-model-listen-btn'), 'model listen button must include p574-model-listen-btn class');
assert.ok(finJs.includes('p68-revenge-btn'), 'weak revenge button must keep p68-revenge-btn class');

const ruleMatch = css.match(/\.p574-model-listen-btn\s*,\s*\.p68-revenge-btn\s*\{([^}]+)\}/);
assert.ok(ruleMatch, 'CSS rule for .p574-model-listen-btn, .p68-revenge-btn missing');
const body = ruleMatch[1];
const minH = Number((body.match(/min-height\s*:\s*(\d+)px/) || [])[1] || 0);
assert.ok(minH >= 44, `min-height must be >= 44px, got ${minH}`);
assert.ok(/padding\s*:/.test(body), 'padding must be set for comfortable tap target');

console.log('PASS: phase-574-fix-167-finish-buttons-44px');
