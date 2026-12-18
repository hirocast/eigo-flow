#!/usr/bin/env node
// Phase 188 / Issue #143: 母数台帳と定着表示（出題カバー率/定着確認率の分離）＋実データ母数整合ガード
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const ledgerSrc = read('js/kumon/mastery-ledger.js');
const testoutSrc = read('js/eiken/grade54-testout.js');
const homeSrc = read('js/home/app-focus-home.js');
const indexHtml = read('index.html');
const swSrc = read('sw.js');

// 1. Registration, load order, safety invariants
const idxLedger = indexHtml.indexOf('js/kumon/mastery-ledger.js');
const idxTestout = indexHtml.indexOf('js/eiken/grade54-testout.js');
assert.ok(idxLedger > 0 && idxTestout > idxLedger, 'index.html loads mastery-ledger.js before grade54-testout.js');
assert.ok(swSrc.includes('./js/kumon/mastery-ledger.js'), 'sw.js precaches ./js/kumon/mastery-ledger.js');
assert.ok(!ledgerSrc.includes('confirm(') && !ledgerSrc.includes('alert('), 'no confirm/alert in mastery-ledger.js');
assert.ok(!ledgerSrc.includes('toISOString().slice(0, 10)'), 'no UTC date slice in mastery-ledger.js');
assert.ok(Buffer.byteLength(ledgerSrc, 'utf8') < 100 * 1024, 'mastery-ledger.js < 100 KiB');
assert.ok(!homeSrc.includes('級 完全理解'), 'home mastery bars no longer say 完全理解');
assert.ok(homeSrc.includes('級 出題/定着') && homeSrc.includes('buildLedgerDetailsNode'), 'home uses 出題/定着 and ledger details');

// 2. Load ledger + testout in VM
const store = {};
const hooks = [];
const sandbox = {
  console,
  Date,
  Math,
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); }
  },
  EigoFlowAutoNavHooks: { register: (fn) => hooks.push(fn) }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(ledgerSrc, sandbox, { filename: 'js/kumon/mastery-ledger.js' });
vm.runInContext(testoutSrc, sandbox, { filename: 'js/eiken/grade54-testout.js' });

const ledger = sandbox.EigoFlowMasteryLedger;
const testout = sandbox.EigoFlowGrade54Testout;
assert.ok(ledger && testout, 'ledger and testout APIs exported');

// 3. Fixed denominators (Issue #143) + PDCA/CI real data-bank consistency guard
assert.equal(ledger.LEDGER['5'].vocabTarget, 570);
assert.equal(ledger.LEDGER['4'].vocabTarget, 650);
assert.equal(ledger.LEDGER['3'].vocabTarget, 778);
assert.equal(ledger.LEDGER['5'].eikenTotal, 193);
assert.equal(ledger.LEDGER['4'].eikenTotal, 232);
assert.equal(ledger.LEDGER['3'].eikenTotal, 279);

const dataSb = { console };
dataSb.window = dataSb;
dataSb.globalThis = dataSb;
vm.createContext(dataSb);
for (const f of [
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g54-foundation-pack.js',
  'js/data/g3-master-pack.js',
  'js/data/g3-ultimate-pack.js'
]) {
  vm.runInContext(read(f), dataSb, { filename: f });
}
const base = dataSb.EIGO_FLOW_EIKEN_DATA;
const ex = dataSb.EIGO_FLOW_EIKEN_EXTRA;
const g54 = dataSb.EIGO_FLOW_G54_FOUNDATION;
const g3m = dataSb.EIGO_FLOW_G3_MASTER;
const g3u = dataSb.EIGO_FLOW_G3_ULTIMATE;
const countReadingQ = (arr) => (arr || []).reduce((s, r) => s + ((r.questions || []).length), 0);

const measured = {
  '5': {
    vocab: base['5'].vocab.length + ex.p12Vocab['5'].length + ex.P30_EXTRA_VOCAB_MC['5'].length + g54.g5Vocab.length,
    order: base['5'].order.length + ex.p12Order['5'].length + ex.P33_EXTRA_ORDER['5'].length + g54.g5Order.length,
    reading: countReadingQ(base['5'].reading) + countReadingQ(ex.p12Reading['5']) + countReadingQ(ex.P30_EXTRA_READINGS['5']) + countReadingQ(g54.g5Reading),
    listening: base['5'].listening.length + ex.p11Listen['5'].length + ex.P17_EXTRA_LS['5'].length + ex.P45_EXTRA_LS['5'].length + g54.g5Listening.length
  },
  '4': {
    vocab: base['4'].vocab.length + ex.p12Vocab['4'].length + ex.P30_EXTRA_VOCAB_MC['4'].length + g3u.g4Vocab.length,
    order: base['4'].order.length + ex.p12Order['4'].length + ex.P33_EXTRA_ORDER['4'].length + g3u.g4Order.length,
    reading: countReadingQ(base['4'].reading) + countReadingQ(ex.p12Reading['4']) + countReadingQ(ex.P30_EXTRA_READINGS['4']) + countReadingQ(g54.g4Reading),
    listening: base['4'].listening.length + ex.p11Listen['4'].length + ex.P17_EXTRA_LS['4'].length + ex.P45_EXTRA_LS['4'].length + g54.g4Listening.length
  },
  '3': {
    vocab: base['3'].vocab.length + ex.p12Vocab['3'].length + ex.P30_EXTRA_VOCAB_MC['3'].length + g3m.vocab.length,
    order: base['3'].order.length + ex.p12Order['3'].length + ex.P33_EXTRA_ORDER['3'].length + g3u.g3Order.length,
    reading: countReadingQ(base['3'].reading) + countReadingQ(ex.p12Reading['3']) + countReadingQ(ex.P30_EXTRA_READINGS['3']) + countReadingQ(g3m.reading),
    listening: base['3'].listening.length + ex.p11Listen['3'].length + ex.P17_EXTRA_LS['3'].length + ex.P45_EXTRA_LS['3'].length + g3m.listening.length
  }
};
for (const g of ['5', '4', '3']) {
  assert.deepEqual({ ...ledger.LEDGER[g].eikenParts }, measured[g], `grade ${g} eikenParts matches real data banks`);
  const sum = measured[g].vocab + measured[g].order + measured[g].reading + measured[g].listening;
  assert.equal(ledger.LEDGER[g].eikenTotal, sum, `grade ${g} eikenTotal === ${sum}`);
  const units = (dataSb.EIGO_FLOW_STUDY_UNITS || []).filter((u) => String(u.grade) === g);
  assert.equal(ledger.LEDGER[g].grammarUnits.length, units.length, `grade ${g} grammarUnits matches KUMON_UNITS`);
}

// 4. Zero-material format stays in denominator ledger as '教材不足'
assert.equal(ledger.classifyFormatStatus(0), '教材不足');
assert.equal(ledger.classifyFormatStatus(8), 'ready');
const withMissing = ledger.computeGradeLedger({}, '3', {
  extraFormats: [{ key: 'future_part', label: '未収録形式', count: 0, required: true }]
});
const missingFmt = withMissing.formats.find((f) => f.key === 'future_part');
assert.ok(missingFmt && missingFmt.materialStatus === '教材不足', '0-item format kept with 教材不足');

// 5. Coverage vs Confirmation separation (no 1-shot confirmation; wrong reverts to needs_recheck)
assert.equal(ledger.classifyItemStatus(0, 0, null, null), 'unseen');
assert.equal(ledger.classifyItemStatus(1, 0, null, null), 'covered', '1 correct is covered only, not confirmed');
assert.equal(
  ledger.classifyItemStatus(2, 0, null, { correctDays: ['2026-12-16', '2026-12-16'], usedHintOnLast: false }),
  'covered',
  'same-day repeat is covered only, not confirmed'
);
assert.equal(
  ledger.classifyItemStatus(2, 0, null, { correctDays: ['2026-12-16', '2026-12-18'], usedHintOnLast: false }),
  'confirmed',
  'different-day no-hint re-correct is confirmed'
);
assert.equal(
  ledger.classifyItemStatus(2, 0, null, { correctDays: ['2026-12-16', '2026-12-18'], usedHintOnLast: true }),
  'covered',
  'hinted re-correct is not confirmed'
);
assert.equal(
  ledger.classifyItemStatus(3, 1, { reps: 3, lastGrade: 3, intervalDays: 5 }, null),
  'needs_recheck',
  'subsequent weak/wrong reverts confirmed item to needs_recheck'
);
assert.equal(
  ledger.classifyItemStatus(2, 0, { reps: 2, lastGrade: 1, intervalDays: 1 }, null),
  'needs_recheck',
  'FSRS Again (grade 1) reverts to needs_recheck'
);
assert.equal(
  ledger.classifyItemStatus(2, 0, { reps: 2, lastGrade: 3, intervalDays: 3 }, null),
  'confirmed',
  'FSRS reps>=2, Good/Easy, interval>=1d is confirmed'
);

// 6. Testout precision with ledger loaded
const onceSolved = { eikenSolved: {} };
for (let i = 0; i < 193; i++) onceSolved.eikenSolved['ev5_' + i] = 1;
const snapOnce = ledger.computeGradeLedger(onceSolved, '5');
assert.equal(snapOnce.eikenCovered, 193, 'all 193 covered');
assert.equal(snapOnce.eikenConfirmed, 0, '0 confirmed on 1-time solve');
assert.equal(testout.needsCheck(onceSolved, '5'), true, '1-time solve does not close testout reservation');
assert.equal(testout.remaining(onceSolved, '5'), 193, 'testout remaining reflects unconfirmed count');

const confirmedAll = { eikenSolved: {} };
for (let i = 0; i < 193; i++) confirmedAll.eikenSolved['ev5_' + i] = 2;
assert.equal(testout.needsCheck(confirmedAll, '5'), false, 'confirmed items close testout reservation');
assert.equal(testout.remaining(confirmedAll, '5'), 0, '0 remaining once confirmed');

console.log('PASS: phase-188-mastery-ledger (母数台帳固定・出題/定着分離・誤答要再確認・教材不足・テストアウト精密化・実データ整合)');
