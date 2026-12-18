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
loadScript('js/core/answer-translation.js', ctx);

// 1. materials-guide.md moved to private ops repo; runtime data assertions below

// 2. VOCAB_EXAMPLE_SENTENCES (26 rows: 13 G5 + 13 G4) & SLASH_SENTENCES (at least 24 base rows)
const vb = ctx.EIGO_FLOW_VOCAB_BANKS;
assert.ok(Array.isArray(vb.VOCAB_EXAMPLE_SENTENCES), 'VOCAB_EXAMPLE_SENTENCES must be exported');
assert.ok(vb.VOCAB_EXAMPLE_SENTENCES.length >= 26, 'VOCAB_EXAMPLE_SENTENCES should have >= 26 rows');
assert.ok(vb.VOCAB_EXAMPLE_SENTENCES.filter(x => x.grade === '5').length >= 13);
assert.ok(vb.VOCAB_EXAMPLE_SENTENCES.filter(x => x.grade === '4').length >= 13);
const veIds = new Set(vb.VOCAB_EXAMPLE_SENTENCES.map(x => x.id));
assert.equal(veIds.size, vb.VOCAB_EXAMPLE_SENTENCES.length, 'VOCAB_EXAMPLE_SENTENCES IDs must be unique');

assert.ok(Array.isArray(vb.SLASH_SENTENCES), 'SLASH_SENTENCES must be exported');
assert.ok(vb.SLASH_SENTENCES.length >= 24, 'SLASH_SENTENCES should have >= 24 rows');
for (const s of vb.SLASH_SENTENCES) {
  const enParts = s.en.split(' / ').length;
  const jaParts = s.jaSlash.split(' / ').length;
  assert.equal(enParts, jaParts, `Slash count mismatch for ${s.id}: en=${enParts} vs jaSlash=${jaParts}`);
}

// 3. 6 Bridge Passages (er5_16-17, er4_17-18, er3_19-20) + 16 Questions + 36 Bridge Vocab + Grammar Bridge + PASSAGE_JA + QUESTION_JA
const g54 = ctx.EIGO_FLOW_G54_FOUNDATION;
const g3m = ctx.EIGO_FLOW_G3_MASTER;
const rja = ctx.EigoFlowReadingJa;
const rvb = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE;

const allNewPassages = [
  ...g54.g5Reading.filter(p => /^er5_1[67]$/.test(p.id)),
  ...g54.g4Reading.filter(p => /^er4_1[78]$/.test(p.id)),
  ...g3m.reading.filter(p => /^er3_(19|20)$/.test(p.id))
];
assert.equal(allNewPassages.length, 6, 'All 6 new bridge passages must be loaded');

let qCount = 0;
let vocabCount = 0;
const headings = ['【正解の理由】', '【日本語訳】', '【考え方】', '【熟語・構文】', '【バツの理由】'];
for (const p of allNewPassages) {
  assert.ok(rja.PASSAGE_JA[p.id], `PASSAGE_JA missing ${p.id}`);
  const vList = rvb.READING_VOCAB_BRIDGE[p.id];
  assert.ok(Array.isArray(vList) && vList.length === 6, `READING_VOCAB_BRIDGE[${p.id}] must have 6 entries`);
  for (const v of vList) {
    assert.ok(p.passage.toLowerCase().includes(v.en.toLowerCase()), `Bridge vocab "${v.en}" must appear verbatim in ${p.id}`);
    vocabCount++;
  }
  const gBridge = rvb.READING_GRAMMAR_BRIDGE[p.id];
  assert.ok(gBridge && p.passage.includes(gBridge.example), `READING_GRAMMAR_BRIDGE[${p.id}].example must appear verbatim in passage`);
  for (const q of p.questions) {
    qCount++;
    assert.ok(rja.QUESTION_JA[q.id], `QUESTION_JA missing ${q.id}`);
    let prevIdx = -1;
    for (const h of headings) {
      const idx = q.exp.indexOf(h);
      assert.ok(idx > prevIdx, `${q.id} exp missing or out-of-order heading ${h}`);
      prevIdx = idx;
    }
  }
}
assert.equal(qCount, 16, '6 bridge passages must have 16 total questions');
assert.equal(vocabCount, 36, '6 bridge passages must have 36 total bridge vocab entries');

// 4. 21 existing Grade 5/4 QUESTION_JA entries (05_question_ja_g5g4)
const g54ExistingQIds = [
  'er5_7a', 'er5_7b', 'er5_8a', 'er5_8b', 'er5_9a', 'er5_9b', 'er5_10a', 'er5_10b',
  'er4_7a', 'er4_7b', 'er4_8a', 'er4_8b', 'er4_9a', 'er4_9b', 'er4_9c',
  'er4_10a', 'er4_10b', 'er4_10c', 'er4_11a', 'er4_11b', 'er4_11c'
];
for (const qid of g54ExistingQIds) {
  assert.ok(rja.QUESTION_JA[qid] && rja.QUESTION_JA[qid].length > 4, `QUESTION_JA missing ${qid}`);
}

// 5. Idiom chunk card breakdown keeps 'be' for all 'be ...' idioms
const at = ctx.EigoFlowAnswerTranslation;
const surprisedCard = at.lookupIdiomChunkCard('Everyone was surprised () his high score.', 'be surprised at');
assert.ok(surprisedCard && surprisedCard.breakdown.startsWith('be surprised（驚かされた）'), 'be surprised at breakdown must start with be surprised');
const interestedCard = at.lookupIdiomChunkCard('She is interested () music.', 'be interested in');
assert.ok(interestedCard && interestedCard.breakdown.startsWith('be interested（'), 'be interested in breakdown must start with be interested');
const afraidCard = at.lookupIdiomChunkCard("Don't be afraid () dogs.", 'be afraid of');
assert.ok(afraidCard && afraidCard.breakdown.startsWith('be afraid（'), 'be afraid of breakdown must start with be afraid');

console.log('PASS phase-430-materials-import-part1');
