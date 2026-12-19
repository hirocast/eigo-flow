import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const swV = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = read('js/app.js').match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 519, `version mismatch or < 519: sw=${swV}, app=${appV}`);

const coreBanks = read('js/data/core-banks.js');
const eo54 = coreBanks.match(/id:\s*'eo5_4'[^\n]+/)?.[0] || '';
assert.ok(eo54.includes('together') && eo54.includes('文末') && eo54.includes('場所句'), `eo5_4 missing adverb placement explanation: ${eo54}`);

const eo55 = coreBanks.match(/id:\s*'eo5_5'[^\n]+/)?.[0] || '';
assert.ok(eo55.includes('now') && eo55.includes('文末'), `eo5_5 missing adverb placement explanation: ${eo55}`);

const eo57 = coreBanks.match(/id:\s*'eo5_7'[^\n]+/)?.[0] || '';
assert.ok(eo57.includes('very well') && eo57.includes('副詞句'), `eo5_7 missing adverb placement explanation: ${eo57}`);

console.log('PASS: phase-578-fix-168-order-adverb-exp');
