// Phase 745 behavior regression test:
// Reading vocab/construction questions must avoid title-trivial words (e.g. library in City Library News),
// omit "目安：" slash clutter from the question stem while keeping evidence in exp,
// and generate same-POS plausible distractors across all Grade 5/4/3 passages.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadScript(ctx, relPath) {
  const code = fs.readFileSync(new URL('../../' + relPath, import.meta.url), 'utf8');
  vm.runInContext(code, ctx, { filename: relPath });
}

const ctx = vm.createContext({ window: {}, globalThis: {}, console });
ctx.window = ctx;
ctx.globalThis = ctx;

loadScript(ctx, 'js/data/core-banks.js');
loadScript(ctx, 'js/data/reading-vocab-bridge.js');
loadScript(ctx, 'js/vocab/reading-slash-flow.js');

const api = ctx.EigoFlowReadingSlashFlow;
const bridge = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE;

function inferPos(ja) {
  const head = String(ja || '').trim().split(/[・／/（(]/)[0].trim();
  if (head.includes('〜') || head.includes('～')) return 'phrase';
  if (/(?:すること|ている|ていた|れる|られる|する|した|った|んだ|いた|えた|きた)$/.test(head)) return 'verb';
  if (/(?:い|な|の|的|ある|ない)$/.test(head) && !/(?:日|階|駅|店|物|人|本|車|雨|雪|風|海|山|川|森|公園|図書館|天気|誕生日)$/.test(head)) return 'adj';
  if (/(?:る|う|く|ぐ|す|つ|ぬ|ぶ|む)$/.test(head)) return 'verb';
  if (/(?:に|は|で|と|て|よく|すぐ|また|もう)$/.test(head)) return 'adv';
  return 'noun';
}

// 1. Midori Library (er5_1) must not ask trivial title word "library"
const g5List = ctx.EIGO_FLOW_EIKEN_DATA['5'].reading;
const er5_1 = g5List.find((p) => p.id === 'er5_1');
assert.ok(er5_1, 'er5_1 passage must exist');
const er5_1Queue = api.buildSinglePassageFiveStepQueue(er5_1, bridge, g5List);
const er5_1Vocabs = er5_1Queue.filter((q) => q._p664StepType === 'vocab');
assert.ok(er5_1Vocabs.length >= 1, 'er5_1 must produce at least 1 vocab question');
for (const vq of er5_1Vocabs) {
  assert.ok(!/「library」/i.test(vq.q), `er5_1 must not ask trivial title word "library": ${vq.q}`);
  assert.ok(!vq.q.includes('目安：'), `question stem must not contain "目安：": ${vq.q}`);
  assert.ok(vq.exp.includes('根拠文：'), `post-answer explanation must keep passage evidence: ${vq.exp}`);
}

// 2. Across all G5/G4/G3 passages: no "目安：" in stem, 4 distinct same-POS opts, evidence in exp
let totalVocabQs = 0;
for (const g of ['5', '4', '3']) {
  const list = (ctx.EIGO_FLOW_EIKEN_DATA[g] && ctx.EIGO_FLOW_EIKEN_DATA[g].reading) || [];
  for (const p of list) {
    const qList = api.buildSinglePassageFiveStepQueue(p, bridge, list);
    for (const q of qList.filter((x) => x._p664StepType === 'vocab')) {
      totalVocabQs++;
      assert.ok(!q.q.includes('目安：'), `no 目安： in ${q.id}: ${q.q}`);
      assert.equal(new Set(q.opts).size, 4, `4 unique opts in ${q.id}`);
      const targetPos = inferPos(q.opts[q.ans]);
      for (const opt of q.opts) {
        assert.equal(inferPos(opt), targetPos, `POS mismatch in ${q.id}: answer="${q.opts[q.ans]}"(${targetPos}) vs opt="${opt}"(${inferPos(opt)})`);
      }
      assert.ok(q.exp.includes('根拠文：'), `exp must include 根拠文 in ${q.id}`);
    }
  }
}

assert.ok(totalVocabQs >= 20, `expected >=20 vocab questions checked, got ${totalVocabQs}`);
console.log(`phase-745-reading-context-vocab-question: PASS (${totalVocabQs} vocab questions verified)`);
