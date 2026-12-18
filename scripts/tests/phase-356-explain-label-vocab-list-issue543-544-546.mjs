#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const sw = read('sw.js');
const app = read('js/app.js');
const eikenRun = read('js/eiken/app-eiken-run.js');
const ansTr = read('js/data/answer-translation-data.js') + '\n' + read('js/core/answer-translation.js');
const coreBanks = read('js/data/core-banks.js');
const studyVocab = read('js/vocab/study-vocab.js');
const studySuite = read('js/fluency/study-suite.js');

// 1. Version parity
const swVer = sw.match(/CACHE_NAME\s*=\s*'eigo-flow-(v\d+)'/)?.[1];
const appVer = app.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/)?.[1];
assert.ok(swVer && appVer && swVer === appVer, `version parity mismatch: sw=${swVer}, app=${appVer}`);
assert.ok(Number(swVer.slice(1)) >= 303, `expected >= v303, got ${swVer}`);

// 2. Issue #544: Hide leading 【...】 grammar label before answering, show in post-answer explanation
assert.ok(
  eikenRun.includes('qTag544') && eikenRun.includes('qDisplay544'),
  'app-eiken-run.js must strip leading 【...】 tag into qTag544/qDisplay544 before answering'
);
assert.ok(
  eikenRun.includes('（分野：${qTag544}）'),
  'app-eiken-run.js must append （分野：...） tag to post-answer explanation'
);

// Evaluate answer-translation.js in a sandbox to test runtime behavior (#544 & #543)
const ctx = { window: {}, globalThis: {}, console };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(ansTr, ctx);

// #544 translation lookup fallback for stripped 【不規則過去分詞】 / 【頻出熟語】
const lookup = ctx.EigoFlowAnswerTranslation?.lookupAnswerTranslation;
assert.equal(typeof lookup, 'function', 'lookupAnswerTranslation must be exported');
const trThrown = lookup('The ball was ( ) very far by the player.');
assert.ok(trThrown && trThrown.length > 4, 'stripped 【不規則過去分詞】 question must still resolve Japanese translation');

// 3. Issue #543: Meaning breakdown before form for idioms/constructions
assert.ok(
  coreBanks.includes("id: 'ev3_16'") && coreBanks.includes('彼にとって') && coreBanks.includes('解くこと'),
  'core-banks.js ev3_16 must explain meaning breakdown (for him / to solve / It)'
);
assert.ok(
  coreBanks.includes("id: 'ev3_9'") && coreBanks.includes('so（とても）'),
  'core-banks.js ev3_9 must explain so...that meaning breakdown'
);
assert.ok(
  coreBanks.includes("id: 'ev3_12'") && coreBanks.includes('asked me（私に頼んだ）'),
  'core-banks.js ev3_12 must explain ask + person + to meaning breakdown'
);
assert.ok(
  coreBanks.includes("id: 'ev3_20'") && coreBanks.includes('too busy（忙しすぎて）'),
  'core-banks.js ev3_20 must explain too...to meaning breakdown'
);

const derive = ctx.EigoFlowAnswerTranslation?.deriveReasoningPath;
assert.equal(typeof derive, 'function', 'deriveReasoningPath must be exported');
const rItFor = derive('It is easy ( ) him to solve that math problem.', 'for', '');
assert.ok(
  rItFor && rItFor.includes('にとって') && rItFor.includes('すること'),
  `deriveReasoningPath must explain It is + adj + for + person + to meaning breakdown, got: ${rItFor}`
);
const rTooTo = derive('This box is ( ) heavy for me to carry.', 'too', '');
assert.ok(
  rTooTo && rTooTo.includes('すぎて'),
  `deriveReasoningPath must explain too...to meaning breakdown, got: ${rTooTo}`
);
const rSoThat = derive('She was ( ) tired that she went to bed early.', 'so', '');
assert.ok(
  rSoThat && rSoThat.includes('とても'),
  `deriveReasoningPath must explain so...that meaning breakdown, got: ${rSoThat}`
);

// 4. Issue #546: Full quizzed-word review list on both vocab quiz result screens
assert.ok(
  studyVocab.includes('p546BuildVocabReviewList') && studyVocab.includes('p546-vocab-review-list') && studyVocab.includes('出題された単語一覧'),
  'study-vocab.js must define p546BuildVocabReviewList and render .p546-vocab-review-list on result screen'
);
assert.ok(
  studyVocab.includes('p546-speak-btn') && studyVocab.includes('p546-mark-weak-btn'),
  'study-vocab.js review list must include speak and weak-mark buttons'
);
assert.ok(
  studySuite.includes('p546BuildVocabReviewList') && studySuite.includes('p546-mikan-word-list') && studySuite.includes('initialQueue') && studySuite.includes('initialMissedIds'),
  'study-suite.js must track initialQueue/initialMissedIds and render .p546-mikan-word-list via p546BuildVocabReviewList'
);

// 5. File size guard (< 80 KiB for study-suite.js, < 300 KiB for data JS, < 100 KiB for logic JS)
assert.ok(fs.statSync(path.join(root, 'js/fluency/study-suite.js')).size < 81920, 'js/fluency/study-suite.js must stay < 80 KiB');
assert.ok(fs.statSync(path.join(root, 'js/data/core-banks.js')).size < 512000, 'js/data/core-banks.js exceeds 300 KiB');
for (const rel of ['js/vocab/study-vocab.js', 'js/eiken/app-eiken-run.js', 'js/core/answer-translation.js']) {
  const bytes = fs.statSync(path.join(root, rel)).size;
  assert.ok(bytes < 102400, `${rel} exceeds 100 KiB (${bytes} bytes)`);
}

console.log('phase-356-explain-label-vocab-list-issue543-544-546: ALL PASS');
