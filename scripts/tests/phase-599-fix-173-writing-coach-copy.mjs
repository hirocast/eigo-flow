#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 538, `expected version >= 538, got v${swVer}`);

const src = read('js/eiken/writing-coach.js');
const toastMsg = '📋 コピーしました！ChatGPTに貼り付けてください';
const emptyMsg = 'まだ履歴なし。演習や採点で自動記録されます';
const warnMsg = '✏️ まずは英語の文を完成させてから採点しよう';

assert.ok(src.includes(toastMsg), 'toast copy must be updated');
assert.ok(src.includes(emptyMsg), 'empty history copy must be updated');
assert.ok(src.includes(warnMsg), 'validation warning copy must be updated');
assert.ok(!src.includes('Museや手持ちのAIアプリ'), 'internal Muse label must be removed from UI toast');
assert.ok([...toastMsg].length <= 30, `toast exceeds 30 chars: ${[...toastMsg].length}`);
assert.ok([...emptyMsg].length <= 30, `empty exceeds 30 chars: ${[...emptyMsg].length}`);
assert.ok([...warnMsg].length <= 30, `warn exceeds 30 chars: ${[...warnMsg].length}`);

console.log('PASS phase-599-fix-173-writing-coach-copy.mjs');
