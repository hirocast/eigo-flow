#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 539, `expected version >= 539, got v${swVer}`);

const src = read('js/vocab/app-kotoba-flow.js');
assert.ok(!src.includes('Please remember "${enWord}" today.'), 'meta fallback Please remember must be removed');
assert.ok(!src.includes('Let\'s practice "${phraseEn}" today.'), 'meta fallback Let\'s practice must be removed');
assert.ok(src.includes('const exBox172 = (ex113.en || ex113.note)'), 'Lv.1 preview must hide empty example box');
assert.ok(src.includes("return { en: '', ja: '', note: note128 };"), 'empty fallback must return blank en/ja');

console.log('PASS phase-600-fix-172-remove-meta-example.mjs');
