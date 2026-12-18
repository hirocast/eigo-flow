import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../js/data/kumon-drill-data.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('../../js/kumon/kumon-drill-suite.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 395, `version mismatch: sw=${swVer} app=${appVer}`);

const sandbox = { window: {}, console, setTimeout: () => 0, clearTimeout: () => {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(src, sandbox, { filename: 'kumon-drill-suite.js' });

const fn = sandbox.p451IsAcceptedStepAnswer;
assert.equal(typeof fn, 'function', 'p451IsAcceptedStepAnswer must be exposed');

const step = {
  tag: '② 物・主格 which',
  jp: 'これは日本で作られた時計です。（which を使って）',
  en: 'This is a watch which was made in Japan.',
  alts: ['This is a watch made in Japan.'],
  focus: 'which',
};

// 1) Exact expected answer
const rExact = fn(step, 'This is a watch which was made in Japan.');
assert.equal(rExact.ok, true); assert.equal(rExact.isAlt, false); assert.equal(rExact.matched, 'This is a watch which was made in Japan.');

// 2) Natural reduced relative-clause alt answer from Issue #54
const rAlt = fn(step, 'This is a watch made in Japan.');
assert.equal(rAlt.ok, true); assert.equal(rAlt.isAlt, true); assert.equal(rAlt.matched, 'This is a watch made in Japan.');

// 3) Genuinely wrong ordering must stay false
const rWrong = fn(step, 'This is a watch in Japan made.');
assert.equal(rWrong.ok, false);

// 4) Verify source step itself contains the alt and pattern hint
assert.ok(src.includes("alts: ['This is a watch made in Japan.']"), 'pat_g3_rel step 2 must define natural alt');
assert.ok(src.includes('これは日本で作られた時計です。（which を使って）'), 'pat_g3_rel step 2 must clarify target pattern');

console.log('phase-451-fix-54 PASS (which was made vs made alt answer behavior verified)');
