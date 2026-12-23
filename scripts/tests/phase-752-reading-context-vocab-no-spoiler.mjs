// Phase 752 behavior regression test:
// Reading context-vocab questions must quote the passage context sentence,
// use context-plausible same-POS distractors (not unrelated verbs like 飾る/返信する/守る),
// and exclude Q4-tested target words from Step 1 pre-reading vocab drills across all 61 passages.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 679, `expected version >= 679, got v${swVer}`);
assert.ok(fs.statSync('js/vocab/reading-slash-flow.js').size < 80 * 1024, 'reading-slash-flow.js must stay < 80KiB');
assert.ok(fs.statSync('js/eiken/app-eiken-study.js').size < 80 * 1024, 'app-eiken-study.js must stay < 80KiB');

const ctx = vm.createContext({ window: {}, globalThis: {}, console, Math, Date, Number, String, Array, Object, RegExp, JSON, Set, Map });
ctx.window = ctx;
ctx.globalThis = ctx;
for (const f of [
  'js/data/core-banks.js',
  'js/data/vocab-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g3-master-pack.js',
  'js/data/g54-foundation-pack.js',
  'js/data/reading-vocab-bridge.js',
  'js/vocab/reading-slash-flow.js',
  'js/eiken/app-eiken-study.js'
]) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
}

const api = ctx.EigoFlowReadingSlashFlow;
const bridge = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE;
const allByGrade = { '5': [], '4': [], '3': [] };
for (const g of ['5', '4', '3']) allByGrade[g].push(...(ctx.EIGO_FLOW_EIKEN_DATA[g]?.reading || []));
const ex = ctx.EIGO_FLOW_EIKEN_EXTRA || {};
for (const k of Object.keys(ex)) {
  if (/reading/i.test(k) && ex[k]) {
    for (const g of ['5', '4', '3']) if (Array.isArray(ex[k][g])) allByGrade[g].push(...ex[k][g]);
  }
}
if (ctx.EIGO_FLOW_G3_MASTER?.reading) allByGrade['3'].push(...ctx.EIGO_FLOW_G3_MASTER.reading);
if (ctx.EIGO_FLOW_G54_FOUNDATION?.g4Reading) allByGrade['4'].push(...ctx.EIGO_FLOW_G54_FOUNDATION.g4Reading);
if (ctx.EIGO_FLOW_G54_FOUNDATION?.g5Reading) allByGrade['5'].push(...ctx.EIGO_FLOW_G54_FOUNDATION.g5Reading);

// 1. Specific verification on er3_11 ("How Music Helps Our Brains Learn")
const er3_11 = allByGrade['3'].find((p) => p.id === 'er3_11');
assert.ok(er3_11, 'er3_11 must exist');
const er3_11Queue = api.buildSinglePassageFiveStepQueue(er3_11, bridge, allByGrade['3']);
const q4 = er3_11Queue.find((q) => q._p664StepType === 'vocab');
assert.ok(q4, 'er3_11 must produce a context-vocab Q4');
assert.ok(q4.q.includes('【discovered】'), `er3_11 Q4 must quote context sentence with 【discovered】: ${q4.q}`);
for (const bad of ['飾る・飾りつける', '返信する', '守る・保護する', '気づいた']) {
  assert.ok(!q4.opts.includes(bad), `er3_11 Q4 must not include unrelated/synonym distractor "${bad}": ${JSON.stringify(q4.opts)}`);
}

// 2. Verify Step 1 bridge_<passageId> vocab drill excludes Q4-tested words across all 61 passages
const vb = ctx.EIGO_FLOW_VOCAB_BANKS || {};
const studyMod = ctx.EigoFlowEikenStudy.create({
  el: () => ({}),
  kmState: () => ({ kfCleared: {}, bridgeGrammarDone: {} }),
  soundAllowed: () => false,
  speakNow: () => {},
  EIKEN_EXAM_DATA: {
    '5': { reading: allByGrade['5'] },
    '4': { reading: allByGrade['4'] },
    '3': { reading: allByGrade['3'] }
  },
  EIKEN5_FULL_VOCAB: vb.EIKEN5_FULL_VOCAB || [],
  EIKEN4_FULL_VOCAB: vb.EIKEN4_FULL_VOCAB || [],
  EIKEN3_FULL_VOCAB: vb.EIKEN3_FULL_VOCAB || []
});
const cats = studyMod.kfGetCategories();
const catById = new Map(cats.map((c) => [c.id, c]));

let totalPassages = 0;
let totalVocabQs = 0;
for (const g of ['5', '4', '3']) {
  for (const p of allByGrade[g]) {
    totalPassages++;
    const qList = api.buildSinglePassageFiveStepQueue(p, bridge, allByGrade[g]);
    const testedSet = api.getTestedVocabSetForPassage(p, bridge);
    const bCat = catById.get('bridge_' + p.id);
    if (bCat) {
      for (const item of bCat.items) {
        const low = String(item.en || '').trim().toLowerCase();
        assert.ok(!testedSet[low], `Pre-reading vocab drill bridge_${p.id} must NOT spoil Q4-tested word "${low}"`);
      }
    }
    for (const q of qList.filter((x) => x._p664StepType === 'vocab')) {
      totalVocabQs++;
      assert.ok(q.q.includes('【文脈から語句を判断】'), `Stem must frame context judgment in ${q.id}`);
      assert.ok(q.q.includes('\n「'), `Stem must quote context sentence in ${q.id}: ${q.q}`);
      assert.equal(new Set(q.opts).size, 4, `4 unique opts required in ${q.id}`);
      assert.ok(q.exp.includes('根拠文：'), `exp must cite 根拠文 in ${q.id}`);
    }
  }
}

assert.equal(totalPassages, 61, `Expected all 61 passages scanned, got ${totalPassages}`);
assert.ok(totalVocabQs >= 90, `Expected >=90 context-vocab questions verified, got ${totalVocabQs}`);
console.log(`PASS: phase-752-reading-context-vocab-no-spoiler verified (${totalPassages} passages, ${totalVocabQs} context-vocab Qs)`);
