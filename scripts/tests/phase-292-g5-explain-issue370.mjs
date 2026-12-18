import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const studyJs = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const atJs = fs.readFileSync('js/core/answer-translation.js', 'utf8');
const dwJs = fs.readFileSync('js/core/distractor-why.js', 'utf8');
const coreBanks = fs.readFileSync('js/data/core-banks.js', 'utf8');
const eikenExtra = fs.readFileSync('js/data/eiken-extra.js', 'utf8');
const g54Pack = fs.readFileSync('js/data/g54-foundation-pack.js', 'utf8');

// 1. Version parity >= v238
const swVer = swJs.match(/eigo-flow-v(\d+)/);
const appVer = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swVer && appVer, 'Version markers must exist');
assert.equal(swVer[1], appVer[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swVer[1]) >= 238, 'Version must be >= v238');

// 2. #370-1: answer-translation.js recognizes .p268-explain-body so translation is inserted right after explanation (not at bottom)
assert.ok(atJs.includes('p268-explain-body'), 'answer-translation.js must recognize .p268-explain-body');
assert.ok(atJs.includes("line.textContent = '🇯🇵 ' + ja;"), 'answer-translation.js must render 🇯🇵 full-sentence translation');

// 3. #370-1 (listening): All 24 G5 explicit listening items have scriptJa
for (const [name, src, expected] of [
  ['core-banks.js', coreBanks, 8],
  ['eiken-extra.js', eikenExtra, 6],
  ['g54-foundation-pack.js', g54Pack, 10]
]) {
  const count = [...src.matchAll(/id:\s*'el5_\d+'[^\n]*scriptJa:/g)].length;
  assert.ok(count >= expected, `${name}: expected >= ${expected} el5 listening items with scriptJa, got ${count}`);
}

// 4. #370-2: ekFindRelatedUnit matches be-verb item ev5_16 to k5_1 (be動詞), NOT k5_6 (前置詞・want to), and returns null on unmatched
const sandbox = { window: {}, Date };
vm.runInNewContext(studyJs, sandbox);
const mod = sandbox.window.EigoFlowEikenStudy.create({
  KUMON_UNITS: [
    { id: 'k5_1', grade: '5', title: 'be動詞（am / is / are）' },
    { id: 'k5_3', grade: '5', title: '三人称単数現在' },
    { id: 'k5_6', grade: '5', title: '前置詞・want to・5級まとめ' }
  ]
});
const beVerbItem = {
  id: 'ev5_16',
  exp: 'My father は三人称単数（he / she / it / 1人の人など）なので be動詞は is。',
  full: 'My father is a teacher at a junior high school.',
  ans: 2
};
const rel = mod.ekFindRelatedUnit('5', beVerbItem);
assert.equal(rel && rel.id, 'k5_1', `#370: be-verb question with "at a junior high school" must map to k5_1 (be動詞), got ${rel && rel.id}`);

const unmatchedItem = { id: 'ev5_x', exp: '定型挨拶です。', full: 'Nice to meet you.', ans: 0 };
assert.equal(mod.ekFindRelatedUnit('5', unmatchedItem), null, '#370: unmatched question must return null rather than an unrelated fallback unit');

// 5. #370-3: G5 三人称単数 explanations include plain-language gloss
assert.ok(coreBanks.includes('三人称単数（he / she / it / 1人の人など）'), '#370: core-banks.js must gloss 三人称単数');
assert.ok(eikenExtra.includes('三人称単数：he / she / it / 1人の人など'), '#370: eiken-extra.js must gloss 三人称単数');

// 6. #370-4: distractor-why.js includes correct choice note when known
assert.ok(dwJs.includes("var correctInfo = distractorNote(state.correct);"), '#370: distractor-why.js must surface correct choice note alongside distractors');

// 7. #370-5: lock-in typing box explicitly states whether to type full sentence or single word
assert.ok(studyJs.includes('正解の英文（全文）を1回タイプ') && studyJs.includes('正解の単語を1回タイプ'), '#370: lock-in typing box must state whether target is full sentence or single word');

console.log('PASS: phase-292-g5-explain-issue370');
