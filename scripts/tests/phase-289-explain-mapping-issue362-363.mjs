import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const coreBanks = fs.readFileSync('js/data/core-banks.js', 'utf8');
const g3Master = fs.readFileSync('js/data/g3-master-pack.js', 'utf8');
const g3Ultimate = fs.readFileSync('js/data/g3-ultimate-pack.js', 'utf8');
const eikenExtra = fs.readFileSync('js/data/eiken-extra.js', 'utf8');
const answerTrans = fs.readFileSync('js/data/answer-translation-data.js', 'utf8') + '\n' + fs.readFileSync('js/core/answer-translation.js', 'utf8');

// 1. Version parity >= v235
const swVer = swJs.match(/eigo-flow-v(\d+)/);
const appVer = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swVer && appVer, 'sw.js and js/app.js must declare version markers');
assert.equal(swVer[1], appVer[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swVer[1]) >= 235, 'version must be >= v235');

// 2. #362: Though explanation separates word meaning from clause translation
assert.ok(
  !coreBanks.includes('「雨だったけれども」＝譲歩の接続詞 Though'),
  '#362: old misleading Though = 雨だったけれども mapping must be removed'
);
assert.ok(
  coreBanks.includes("Though は「〜だけれども（譲歩）」を表す接続詞です。Though it was raining で「雨が降っていたけれども」になります。"),
  '#362: Though explanation must clearly separate word meaning and clause meaning'
);

// 3. #363: playing post-modification explanation maps the modifier chunk, not the whole noun phrase
assert.ok(
  !g3Master.includes('「ギターを弾いている少年」＝現在分詞 playing の後置修飾'),
  '#363: old misleading playing = ギターを弾いている少年 mapping must be removed'
);
assert.ok(
  g3Master.includes("playing the guitar on the stage（ステージでギターを弾いている）が後ろから The boy を説明しています（現在分詞の後置修飾）。"),
  '#363: playing explanation must show modifier chunk modifying The boy'
);

// 4. Sweep guard: no 「...」＝... equations remain in exp: fields across all 4-choice vocab banks
for (const [name, src] of [
  ['js/data/core-banks.js', coreBanks],
  ['js/data/g3-master-pack.js', g3Master],
  ['js/data/g3-ultimate-pack.js', g3Ultimate],
  ['js/data/eiken-extra.js', eikenExtra],
]) {
  const badLines = src
    .split('\n')
    .filter((line) => line.includes('exp:') && /「[^」]+」＝/.test(line));
  assert.equal(
    badLines.length,
    0,
    `${name} must not have 「...」＝... equations in exp:, found: ${badLines.join(' | ')}`
  );
}

// 5. Full-sentence translations remain present in answer-translation.js for #362 and #363
assert.ok(
  answerTrans.includes('"() it was raining, many people came to the festival."'),
  '#362 full-sentence translation must remain in answer-translation.js'
);
assert.ok(
  answerTrans.includes('"The boy () the guitar on the stage is my cousin."'),
  '#363 full-sentence translation must remain in answer-translation.js'
);

console.log('PASS: phase-289-explain-mapping-issue362-363');
