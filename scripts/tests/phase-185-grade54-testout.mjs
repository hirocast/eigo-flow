#!/usr/bin/env node
// 第2弾: 5/4級テストアウト診断 (2026-12-16)
// ①②に5/4級未確認の予約枠、③④は3級並走、未確認が減れば枠が消える
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const src = read('js/eiken/grade54-testout.js');
assert.ok(read('index.html').includes('js/eiken/grade54-testout.js'), 'index loads plugin');
assert.ok(read('sw.js').includes('./js/eiken/grade54-testout.js'), 'sw precaches plugin');
assert.ok(!src.includes('confirm(') && !src.includes('alert('), 'no confirm/alert');

const store = {};
const hooks = [];
const sandbox = {
  console,
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); }
  }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.EigoFlowAutoNavHooks = { register: (fn) => hooks.push(fn) };
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
assert.equal(hooks.length, 1, 'one auto-nav hook registered');
const api = sandbox.EigoFlowGrade54Testout;
assert.ok(api, 'api exported');

const calls = [];
const baseCtx = (done, ks) => ({
  tg: '3', todayPrintDone: done, dayIndex: 100,
  getKmState: () => ks,
  actions: {
    gPartBatch: (g, part, n) => calls.push(['batch', g, part, n]),
    openPatternDrill: (g) => calls.push(['drill', g])
  }
});

// ① slot0: 5/4級チェックカードが出て、実行で該当級の10問が始まる
let card = api.buildCard(baseCtx(0, {}));
assert.ok(card && card.priority === 69 && card.slotRole === 'warmup', 'slot0 warmup card');
card.run();
assert.equal(calls.length, 1);
assert.equal(calls[0][0], 'batch');
assert.ok(['5', '4'].includes(calls[0][1]), 'grade 5 or 4');
assert.equal(calls[0][3], 10);
// 同日2回目は出ない
assert.equal(api.buildCard(baseCtx(0, {})), null, 'once per day per slot');

// ② slot1: 型チェック（パターンドリル）
card = api.buildCard(baseCtx(1, {}));
assert.ok(card && card.slotRole === 'core_input', 'slot1 core card');
card.run();
assert.equal(calls[1][0], 'drill');

// ③④⑤ slot2-4: 予約枠なし（3級実戦を邪魔しない）
for (const d of [2, 3, 4]) assert.equal(api.buildCard(baseCtx(d, {})), null, 'slot' + d + ' untouched');
// 目標級が5/4級のときは出さない
assert.equal(api.buildCard({ ...baseCtx(0, {}), tg: '4' }), null, 'only when target is grade 3');

// 未確認がほぼ無くなれば枠が消える（自然に3級へ寄る）
const solved = {};
for (let i = 0; i < 185; i++) solved['ev5_' + i] = 1;
for (let i = 0; i < 220; i++) solved['ev4_' + i] = 1;
assert.equal(api.pickGrade({ eikenSolved: solved }, 100, 0), null, 'no reservation when checked');
// 片方だけ残ればそちらを選ぶ
const only4 = { eikenSolved: Object.fromEntries(Object.entries(solved).filter(([k]) => k.startsWith('ev5'))) };
assert.equal(api.pickGrade(only4, 100, 0), '4', 'remaining grade chosen');
// 配分目安 5級20:4級25 ≒ 4:5
let c5 = 0;
for (let d = 0; d < 90; d++) if (api.pickGrade({}, d, 0) === '5') c5++;
assert.ok(c5 >= 36 && c5 <= 44, 'grade5 share about 4/9, got ' + c5 + '/90');

console.log('PASS: phase-185-grade54-testout (①②予約枠・③④並走・未確認減で消滅・配分4:5)');
