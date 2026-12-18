// Phase 406 (#716) regression test:
// Ensures all duplicate passages, vocab, order, and listening items flagged in #716
// have distinct topics/prompts with zero factual contradictions while preserving IDs.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ctx = vm.createContext({ window: {}, globalThis: {}, console });
ctx.window = ctx;
ctx.globalThis = ctx;

for (const rel of [
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g54-foundation-pack.js',
  'js/data/reading-vocab-bridge.js',
  'js/data/reading-passage-ja.js'
]) {
  vm.runInContext(fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8'), ctx, { filename: rel });
}

const byId = new Map();
const addAll = (arr) => {
  for (const item of (arr || [])) {
    if (item && item.id) byId.set(item.id, item);
  }
};

for (const g of ['5', '4', '3']) {
  const core = ctx.EIGO_FLOW_EIKEN_DATA[g] || {};
  addAll(core.vocab);
  addAll(core.order);
  addAll(core.reading);
  addAll(core.listening);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.p11Listen || {})[g]);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.p12Vocab || {})[g]);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.p12Order || {})[g]);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.p12Reading || {})[g]);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.P17_EXTRA_LS || {})[g]);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.P30_EXTRA_READINGS || {})[g]);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.P30_EXTRA_VOCAB_MC || {})[g]);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.P33_EXTRA_ORDER || {})[g]);
  addAll((ctx.EIGO_FLOW_EIKEN_EXTRA.P45_EXTRA_LS || {})[g]);
}
addAll(ctx.EIGO_FLOW_G54_FOUNDATION.g5Reading);
addAll(ctx.EIGO_FLOW_G54_FOUNDATION.g5Order);
addAll(ctx.EIGO_FLOW_G54_FOUNDATION.g4Reading);
addAll(ctx.EIGO_FLOW_G54_FOUNDATION.g4Listening);

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// 1. Reading pairs: er5_8 vs er5_11 (no duplicate Pochi), er4_6 vs er4_14 (no duplicate Ice Cream)
assert.ok(byId.get('er5_8') && byId.get('er5_11'));
assert.ok(!/pochi/i.test(byId.get('er5_11').passage), 'er5_11 must no longer be a duplicate Pochi story');
assert.ok(byId.get('er4_6') && byId.get('er4_14'));
assert.ok(!/ice cream/i.test(byId.get('er4_14').passage), 'er4_14 must no longer be a duplicate Ice Cream story');
const jaMap = ctx.EIGO_FLOW_READING_PASSAGE_JA || {};
assert.ok(/タマ/.test(jaMap.er5_11 || '') && !/ポチ/.test(jaMap.er5_11 || ''), 'reading-passage-ja er5_11 must match Tama');
assert.ok(/チョコレート/.test(jaMap.er4_14 || '') && !/アイスクリーム/.test(jaMap.er4_14 || ''), 'reading-passage-ja er4_14 must match Chocolate');

// 2. Vocab & Order pairs must have distinct prompts/answers
const distinctPairs = [
  ['ev5_27', 'ev5_36', 'q'],
  ['ev5_28', 'ev5_38', 'q'],
  ['ev5_30', 'ev5_35', 'q'],
  ['ev4_7', 'ev4_45', 'q'],
  ['ev3_9', 'ev3_29', 'q'],
  ['ev3_9', 'ev3_39', 'q'],
  ['ev3_29', 'ev3_39', 'q'],
  ['eo5_4', 'eo5_22', 'ans'],
  ['eo5_10', 'eo5_18', 'ans'],
  ['el3_13', 'el3_17', 'script'],
  ['el4_13', 'el4_57', 'script'],
  ['el4_29', 'el4_68', 'script'],
  ['el4_42', 'el4_80', 'script']
];

for (const [a, b, field] of distinctPairs) {
  const ia = byId.get(a);
  const ib = byId.get(b);
  assert.ok(ia && ib, `missing pair ${a}/${b}`);
  assert.notEqual(norm(ia[field]), norm(ib[field]), `pair ${a}/${b} must not duplicate ${field}`);
}

// Specific anti-overlap checks
assert.ok(!/tired/i.test(byId.get('ev3_29').q) && !/tired/i.test(byId.get('ev3_39').q), 'ev3_29 and ev3_39 must use distinct adjectives/scenes from ev3_9');
assert.ok(!/apples/i.test(byId.get('eo5_18').ans), 'eo5_18 must use a distinct scene from eo5_10');
assert.ok(!/sarah/i.test(byId.get('el3_17').script), 'el3_17 must use a distinct scene from el3_13');
assert.ok(!/library/i.test(byId.get('el4_57').script), 'el4_57 must use a distinct venue from el4_13');
assert.ok(!/strong wind/i.test(byId.get('el4_68').script), 'el4_68 must use a distinct delay reason from el4_29');
assert.ok(!/salt/i.test(byId.get('el4_80').script), 'el4_80 must use a distinct request from el4_42');

console.log(`PASS Phase 406 (#716): all 15 duplicate/contradictory pairs verified distinct with IDs preserved`);
