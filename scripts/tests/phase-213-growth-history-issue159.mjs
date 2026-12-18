import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Internal jargon replaced with learner-friendly wording in index.html & js/home/app-dialogs.js
const htmlSrc = read('index.html');
const dialogsSrc = read('js/home/app-dialogs.js');

for (const oldTerm of ['定着ステータス', '忘却復習待ち', '間違い方ログ']) {
  assert.ok(!htmlSrc.includes(oldTerm), `index.html must not expose internal term "${oldTerm}"`);
  assert.ok(!dialogsSrc.includes(oldTerm), `js/home/app-dialogs.js must not expose internal term "${oldTerm}"`);
}
for (const newTerm of ['覚えた度合い', '復習の時期が来たもの', '間違いの記録']) {
  assert.ok(htmlSrc.includes(newTerm), `index.html must include learner term "${newTerm}"`);
}
assert.ok(dialogsSrc.includes('覚えた度合い'), 'js/home/app-dialogs.js must use 覚えた度合い');
assert.ok(dialogsSrc.includes('間違いの記録'), 'js/home/app-dialogs.js must use 間違いの記録');
assert.ok(dialogsSrc.includes('基礎カード習得'), 'js/home/app-dialogs.js must distinguish 基礎カード習得');

// 2. Load js/home/app-dialogs.js and verify buildHistoryEmptyMessage prevents contradiction when progress exists
const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(dialogsSrc, sandbox, { filename: 'js/home/app-dialogs.js' });

const api = sandbox.EigoFlowDialogs;
assert.ok(api && typeof api.buildHistoryEmptyMessage === 'function', 'EigoFlowDialogs.buildHistoryEmptyMessage must be exported');

// Case A: Home has solved Eiken questions or today count, but basic card learnedCnt === 0
const msgWithProgress = api.buildHistoryEmptyMessage({
  histFilter: 'learned',
  learnedCnt: 0,
  ekSolvedCnt: 8,
  todaySolvedCnt: 8
});
assert.ok(!msgWithProgress.includes('まだ履歴がありません'), 'Must not say まだ履歴がありません when progress exists');
assert.ok(msgWithProgress.includes('本番形式 8問') || msgWithProgress.includes('8問'), 'Should reflect existing progress count');

// Case B: Today count > 0 even if ekSolvedCnt === 0
const msgTodayOnly = api.buildHistoryEmptyMessage({
  histFilter: 'learned',
  learnedCnt: 0,
  ekSolvedCnt: 0,
  todaySolvedCnt: 5
});
assert.ok(!msgTodayOnly.includes('まだ履歴がありません'), 'Must not contradict today progress');
assert.ok(msgTodayOnly.includes('今日 5問'), 'Should mention today solved count');

// Case C: Due filter empty
const msgDue = api.buildHistoryEmptyMessage({ histFilter: 'due', learnedCnt: 3, ekSolvedCnt: 5, todaySolvedCnt: 2 });
assert.ok(msgDue.includes('復習の時期'), 'Due empty message should use learner wording');

// Case D: Truly zero progress
const msgZero = api.buildHistoryEmptyMessage({ histFilter: 'learned', learnedCnt: 0, ekSolvedCnt: 0, todaySolvedCnt: 0 });
assert.ok(msgZero.includes('1セット解く'), 'True zero progress should show gentle onboarding prompt');

// 3. Home mastery bar keeps p167 DOM parser compatibility and clarifies unit/denominator
const homeSrc = read('js/home/app-focus-home.js');
assert.ok(homeSrc.includes('(${gs.solved}/${gs.total})'), 'js/home/app-focus-home.js must keep (solved/total) format for p167 parser');
assert.ok(homeSrc.includes('p159-unit-note'), 'js/home/app-focus-home.js must include brief unit/denominator note');

// 4. Version sync (>= v171) & split JS < 100 KiB
const swSrc = read('sw.js');
const appSrc = read('js/app.js');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 171, `sw.js version must be >= v171 (got v${swVer})`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) must match`);

const jsDir = path.join(root, 'js');
for (const f of fs.readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  const sz = fs.statSync(path.join(jsDir, f)).size;
  assert.ok(sz < 102400, `js/${f} exceeds 100 KiB (${sz} bytes)`);
}

console.log('PASS phase-213-growth-history-issue159 (v' + swVer + ', jargon removed, empty-state & denominator aligned)');
