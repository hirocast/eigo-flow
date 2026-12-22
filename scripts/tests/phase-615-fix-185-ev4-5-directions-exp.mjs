import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const coreBanksSrc = read('js/data/core-banks.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// Version sync >= v552
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 552, `Version sync >= 552 required (sw=${swM?.[1]}, app=${appM?.[1]})`);

// Load core-banks.js in VM and verify ev4_5 explanation accuracy
const sb = { window: null };
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(coreBanksSrc, sb, { filename: 'js/data/core-banks.js' });

const g4Vocab = sb.EIGO_FLOW_EIKEN_DATA?.[4]?.vocab;
assert.ok(Array.isArray(g4Vocab) && g4Vocab.length > 0, 'Grade 4 vocab bank must load');
const ev45 = g4Vocab.find(item => item && item.id === 'ev4_5');
assert.ok(ev45, 'ev4_5 must exist in Grade 4 vocab bank');
assert.ok(!ev45.exp.includes('丁寧な承諾は Sure. Go straight.'), 'ev4_5.exp must not claim Sure. Go straight. is the fixed polite acceptance');
assert.ok(ev45.exp.includes('Sure.') && ev45.exp.includes('一例'), `ev4_5.exp must explain Sure. as acceptance and Go straight. as an example, got: ${ev45.exp}`);

console.log(`PASS phase-615-fix-185-ev4-5-directions-exp (v${swM[1]})`);
