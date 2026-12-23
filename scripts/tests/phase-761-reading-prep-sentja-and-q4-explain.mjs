import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..', '..');
const swVer = Number((fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((fs.readFileSync(path.join(root, 'js/app.js'), 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 687, `expected version >= 687, got v${swVer}`);

const ctx = vm.createContext({
  window: {}, globalThis: {},
  document: { createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, addEventListener() {} }) },
  console, Math, Date, Number, String, Array, Object, RegExp, JSON, Set, Map
});
ctx.window = ctx;
ctx.globalThis = ctx;

for (const rel of [
  'js/data/core-banks.js',
  'js/data/vocab-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g3-master-pack.js',
  'js/data/g54-foundation-pack.js',
  'js/data/reading-vocab-bridge.js',
  'js/data/reading-ja-data.js',
  'js/vocab/reading-slash-flow.js'
]) {
  const fp = path.join(root, rel);
  if (fs.existsSync(fp)) vm.runInContext(fs.readFileSync(fp, 'utf8'), ctx, { filename: rel });
}

const api = ctx.EigoFlowReadingSlashFlow;
const bridge = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE;
assert.ok(api && typeof api.buildShortSlashSentences === 'function', 'buildShortSlashSentences must exist');
assert.ok(bridge && typeof bridge.getBridgeWords === 'function', 'bridge API must exist');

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
const passages = [...allByGrade['5'], ...allByGrade['4'], ...allByGrade['3']];

// 1. Specific verification on er3_11 ("How Music Helps Our Brains Learn")
const er3_11 = allByGrade['3'].find(p => p.id === 'er3_11');
assert.ok(er3_11, 'er3_11 must exist');
const queue = api.buildSinglePassageFiveStepQueue(er3_11, bridge, allByGrade['3']);
const testedSet = api.getTestedVocabSetForPassage(er3_11, bridge);
assert.ok(testedSet.discovered, 'er3_11 testedVocabSet must include discovered');
const shortSents = api.buildShortSlashSentences(
  er3_11.passage,
  bridge.getBridgeWords('er3_11'),
  typeof bridge.getBridgeGrammar === 'function' ? bridge.getBridgeGrammar('er3_11') : null,
  'er3_11',
  null,
  queue
);
const discRow = shortSents.find(r => /\bdiscovered\b/i.test(r.en));
assert.ok(discRow, 'er3_11 pre-reading must include sentence with discovered');
assert.ok(!discRow.sentJa.includes('発見'), `sentJa must not leak 発見/発見しました, got: ${discRow.sentJa}`);
assert.ok(discRow.sentJa.includes('本文の問題で問われるよ'), `sentJa must show non-spoiler guidance, got: ${discRow.sentJa}`);

// 2. Scan all passages: any pre-reading sentence containing a testedVocabSet word must mask sentJa
let scannedTestedRows = 0;
for (const p of passages) {
  const tset = api.getTestedVocabSetForPassage(p, bridge);
  const tKeys = Object.keys(tset || {});
  if (!tKeys.length) continue;
  const pQueue = api.buildSinglePassageFiveStepQueue(p, bridge, passages);
  const rows = api.buildShortSlashSentences(
    p.passage,
    bridge.getBridgeWords(p.id) || [],
    typeof bridge.getBridgeGrammar === 'function' ? bridge.getBridgeGrammar(p.id) : null,
    p.id,
    null,
    pQueue
  );
  for (const r of rows) {
    const hit = tKeys.find(k => new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(r.en));
    if (hit) {
      scannedTestedRows++;
      assert.ok(
        r.sentJa.includes('本文の問題で問われるよ') || r.sentJa.includes('本文を読んで確認しよう'),
        `Passage ${p.id} sentence with tested word "${hit}" leaked raw sentJa: ${r.sentJa}`
      );
    }
  }
}
assert.ok(scannedTestedRows >= 20, `Expected >=20 tested pre-reading rows scanned, got ${scannedTestedRows}`);

// 3. Check er3_11 Q4 context-vocab explanation & distinct whyOthers
const qVocab = queue.find(q => q && q._p664StepType === 'vocab');
assert.ok(qVocab, 'er3_11 queue must contain vocab check question');
assert.ok(!qVocab.exp.includes('前後の文脈に自然につながる意味を選ぶ'), `exp must not be generic template: ${qVocab.exp}`);
assert.ok(qVocab.exp.includes('something fascinating'), `er3_11 vocab exp must reference surrounding context "something fascinating": ${qVocab.exp}`);
const whyVals = Object.values(qVocab.whyOthers || {});
assert.equal(whyVals.length, 3, 'Must have 3 distractor explanations');
assert.equal(new Set(whyVals).size, 3, `All 3 distractor explanations must be distinct: ${JSON.stringify(whyVals)}`);

console.log(`phase-761-reading-prep-sentja-and-q4-explain: ALL PASS (${passages.length} passages, ${scannedTestedRows} tested pre-reading rows verified)`);
