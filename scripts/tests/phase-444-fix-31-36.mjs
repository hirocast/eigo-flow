import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const num = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// #36: Distinguish basic daily goal from exam-date countdown target
assert.ok(num.includes('基本目安クリア'), 'globalPosBar must distinguish basic daily goal from exam countdown');
assert.ok(num.includes('examGoal > done'), 'globalPosBar must show countdown progress when examGoal > done');

// #31: Placeholder while loading & grade label in exam countdown
assert.ok(num.includes("pct === null ? '🎯 全体 確認中…'"), 'globalPosBar must not show fake 0% while loading');
assert.ok(num.includes("examGradeLabel + '試験まで '"), 'globalPosBar days label must include exam grade');

// Version parity >= v388
const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 388, 'sw/app version parity >= v388');

console.log('phase-444-fix-31-36: PASS');
