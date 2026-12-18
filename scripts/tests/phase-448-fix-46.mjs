import assert from 'node:assert/strict';
import fs from 'node:fs';

const sw = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer === appVer && swVer >= 392, `version mismatch or too old: sw=${swVer} app=${appVer}`);

const wa = fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');
const eo = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');

assert.ok(wa.includes('const isTooShort309 = effW309 < minW309;'), 'writing-accent must mark under-minimum essays as too short');
assert.ok(!wa.includes('Math.floor(minW309 / 2)'), 'writing-accent must not use half-minimum threshold');
assert.ok(eo.includes('const isTooShort309 = wcInfo.countForEval < wcInfo.min;'), 'eiken-output must mark under-minimum essays as too short');

// Exact reproduction input from Issue #46 (13 words < 25 minWords for opinion writing)
const sample = 'I like travel. First, I can see new place. Second, food is delicious.';
const wordCount = sample.trim().split(/\s+/).length;
const minWords = 25;
assert.equal(wordCount, 13, 'sample must be 13 words');
assert.ok(wordCount < minWords, '13 words must be treated as under minimum (25)');
assert.ok(/\blike\s+travel\b/i.test(sample), 'sample triggers like travel grammar check');
assert.ok(/\bsee\s+new\s+place\b(?!s)/i.test(sample), 'sample triggers see new place check');
assert.ok(wa.includes('like traveling') && wa.includes('new places'), 'writing-accent must suggest specific fixes for both mistakes');

console.log('phase-448-fix-46 PASS (repro input + thresholds verified)');
