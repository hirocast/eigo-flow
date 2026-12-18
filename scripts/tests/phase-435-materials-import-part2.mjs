import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const loadScript = (file, sandbox) => {
  const code = fs.readFileSync(file, 'utf8');
  vm.runInContext(code, sandbox, { filename: file });
};

const ctx = vm.createContext({ window: {}, globalThis: {} });
ctx.window = ctx;
ctx.globalThis = ctx;

loadScript('js/data/vocab-banks.js', ctx);
loadScript('js/data/g54-foundation-pack.js', ctx);
loadScript('js/data/g3-master-pack.js', ctx);
loadScript('js/data/reading-passage-ja.js', ctx);
loadScript('js/data/reading-vocab-bridge.js', ctx);

const vb = ctx.EIGO_FLOW_VOCAB_BANKS;
const g54 = ctx.EIGO_FLOW_G54_FOUNDATION;
const g3m = ctx.EIGO_FLOW_G3_MASTER;
const rja = ctx.EigoFlowReadingJa;
const rvb = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE;

// 1. 07_question_ja_g5g4_part2: 49 newly added + 2 replaced (er5_10a, er5_10b)
const qJaPart2Ids = [
  'er5_1a','er5_1b','er5_2a','er5_2b','er5_3a','er5_3b','er5_4a','er5_4b','er5_5a','er5_5b','er5_6a','er5_6b',
  'er5_11a','er5_11b','er5_12a','er5_12b','er5_13a','er5_13b','er5_14a','er5_14b','er5_15a','er5_15b',
  'er4_1a','er4_1b','er4_2a','er4_2b','er4_3a','er4_3b','er4_4a','er4_4b','er4_5a','er4_5b','er4_6a','er4_6b',
  'er4_12a','er4_12b','er4_12c','er4_13a','er4_13b','er4_13c','er4_14a','er4_14b','er4_14c',
  'er4_15a','er4_15b','er4_15c','er4_16a','er4_16b','er4_16c',
  'er5_10a','er5_10b'
];
for (const qid of qJaPart2Ids) {
  assert.ok(rja.QUESTION_JA[qid] && rja.QUESTION_JA[qid].length > 4, `QUESTION_JA missing ${qid}`);
}
assert.equal(rja.QUESTION_JA.er5_10a, 'サムは今年何歳ですか？', 'er5_10a must be updated');
assert.equal(rja.QUESTION_JA.er5_10b, 'リサのお母さんは毎年何を作りますか？', 'er5_10b must be updated');

// 2. 08/09/10: 6 new bridge passages (er5_18-19, er4_19-20, er3_21-22), 44 vocab, 16 questions
const newPassages = [
  ...g54.g5Reading.filter(p => /^er5_1[89]$/.test(p.id)),
  ...g54.g4Reading.filter(p => /^er4_(19|20)$/.test(p.id)),
  ...g3m.reading.filter(p => /^er3_(21|22)$/.test(p.id))
];
assert.equal(newPassages.length, 6, 'All 6 Part 2 bridge passages must be loaded');

let qCount = 0;
let vCount = 0;
const headings = ['【正解の理由】', '【日本語訳】', '【考え方】', '【熟語・構文】', '【バツの理由】'];
for (const p of newPassages) {
  assert.ok(rja.PASSAGE_JA[p.id], `PASSAGE_JA missing ${p.id}`);
  const vList = rvb.READING_VOCAB_BRIDGE[p.id];
  assert.ok(Array.isArray(vList) && vList.length >= 6, `READING_VOCAB_BRIDGE[${p.id}] missing`);
  for (const v of vList) {
    assert.ok(p.passage.toLowerCase().includes(v.en.toLowerCase()), `Bridge vocab "${v.en}" must appear verbatim in ${p.id}`);
    vCount++;
  }
  const gBridge = rvb.READING_GRAMMAR_BRIDGE[p.id];
  assert.ok(gBridge && p.passage.includes(gBridge.example), `READING_GRAMMAR_BRIDGE[${p.id}].example must appear verbatim in passage`);
  for (const q of p.questions) {
    qCount++;
    assert.ok(rja.QUESTION_JA[q.id], `QUESTION_JA missing ${q.id}`);
    let prev = -1;
    for (const h of headings) {
      const idx = q.exp.indexOf(h);
      assert.ok(idx > prev, `${q.id} exp missing or out-of-order heading ${h}`);
      prev = idx;
    }
  }
}
assert.equal(qCount, 16, 'Part 2 bridge passages must have 16 total questions');
assert.equal(vCount, 44, 'Part 2 bridge passages must have 44 total bridge vocab entries');

// 3. 11_vocab_examples_2: 24 new rows (total 50: 25 G5 + 25 G4)
assert.equal(vb.VOCAB_EXAMPLE_SENTENCES.length, 50, 'VOCAB_EXAMPLE_SENTENCES must have 50 rows total');
assert.equal(vb.VOCAB_EXAMPLE_SENTENCES.filter(x => x.grade === '5').length, 25);
assert.equal(vb.VOCAB_EXAMPLE_SENTENCES.filter(x => x.grade === '4').length, 25);
const veIds = new Set(vb.VOCAB_EXAMPLE_SENTENCES.map(x => x.id));
assert.equal(veIds.size, 50, 'All 50 VOCAB_EXAMPLE_SENTENCES IDs must be unique');
for (let i = 14; i <= 25; i++) {
  assert.ok(veIds.has(`ve5_${i}`), `Missing ve5_${i}`);
  assert.ok(veIds.has(`ve4_${i}`), `Missing ve4_${i}`);
}

console.log('PASS phase-435-materials-import-part2');
