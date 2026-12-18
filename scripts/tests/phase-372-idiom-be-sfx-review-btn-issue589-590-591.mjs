import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const vocabBanks = read('js/data/vocab-banks.js');
const coreBanks = read('js/data/core-banks.js');
const audioSrc = read('js/core/app-audio-speech.js');
const suiteSrc = read('js/fluency/study-suite.js');
const vocabSrc = read('js/vocab/study-vocab.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// Size guards
assert.ok(Buffer.byteLength(coreBanks, 'utf8') < 300 * 1024, 'core-banks.js must remain < 300KiB');
assert.ok(Buffer.byteLength(suiteSrc, 'utf8') < 80 * 1024, 'study-suite.js must remain < 80KiB');

// 1. #589: Adjective+preposition idioms must include "be" in full form
for (const phrase of ['be good at', 'be interested in', 'be proud of you', 'be famous for', 'be full of people', 'be different from']) {
  assert.ok(vocabBanks.includes(`'${phrase}'`), `#589: vocab-banks.js must include '${phrase}'`);
}
assert.ok(coreBanks.includes("['k5_1_i4', 'be good at'"), '#589: core-banks.js k5_1_i4 must include be good at');

// 2. #590: Both ok and ng/nudge SFX have iOS HTML Audio fallback & 3-sec 4-choice/rapid vocab call sfx.ng on miss
assert.ok(audioSrc.includes('function buildNgChimeDataUri()') && audioSrc.includes('function playNgHtmlAudio()'), '#590: iOS HTML Audio fallback for sfx.ng/nudge must exist');
assert.ok(suiteSrc.includes('(sfx.ng || sfx.nudge || sfx.tap)();'), '#590: 3-sec 4-choice must play ng/nudge SFX on miss');
assert.ok(vocabSrc.includes('(sfx.ng || sfx.nudge || sfx.tap)();'), '#590: rapid vocab must play ng/nudge SFX on miss');

// 3. #591: Review-add button says explicit action + separate "復習リストを見る" link exists
assert.ok(vocabSrc.includes("'📌 復習リストに入れる'"), '#591: add-to-review button must state explicit action');
assert.ok(vocabSrc.includes("'📋 復習リストを見る'") && vocabSrc.includes('p591-open-review-btn'), '#591: separate button to view review list must exist');
assert.ok(!vocabSrc.includes("'📌 復習へ'"), '#591: ambiguous 復習へ label must be removed');

// 4. Version parity >= v319
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 319, `sw.js version should be >= 319, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) versions must match`);

console.log(`PASS phase-372-idiom-be-sfx-review-btn-issue589-590-591 (v${swVer})`);
