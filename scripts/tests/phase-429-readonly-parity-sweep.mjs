import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = process.cwd();
const kmRunSrc = fs.readFileSync(`${root}/js/kumon/app-kumon-run.js`, 'utf8');
const bridgeSrc = fs.readFileSync(`${root}/js/core/study-bridge.js`, 'utf8');
const storyFinSrc = fs.readFileSync(`${root}/js/kumon/story-reading-finish.js`, 'utf8');
const instSpSrc = fs.readFileSync(`${root}/js/fluency/instant-speaking.js`, 'utf8');

// 1. Kumon study badge hides incremented print number in readonly mode
assert.ok(
  kmRunSrc.includes("isRo429 ? '🔒 確認モード（枚数は増えません）'"),
  'Phase 429: #kmPrintNumBadge must show readonly non-increment notice in readonly mode'
);

// 2. Writing & Interview bridge give-up notices suppress "苦手として記録済み" in readonly mode
const bridgeMatches = bridgeSrc.match(/確認モードのため記録されません・次の型へ進めます/g) || [];
assert.equal(
  bridgeMatches.length,
  2,
  `Phase 429: both writing-bridge and interview-bridge must guard give-up notice in readonly mode (got ${bridgeMatches.length})`
);

// 3. Story reading completion panel suppresses "完了しました / 記録しました" in readonly mode
assert.ok(
  storyFinSrc.includes('🔒 確認モードのため読了・枚数は記録されません'),
  'Phase 429: story-reading-finish must show readonly non-saved notice in readonly mode'
);

// 4. Instant speaking completion panel suppresses "完了しました" in readonly mode
assert.ok(
  instSpSrc.includes('🔒 確認モードのため今日の枚数は記録されません'),
  'Phase 429: instant-speaking must show readonly non-saved notice in readonly mode'
);

console.log('[PASS] phase-429-readonly-parity-sweep (kmPrintNumBadge/study-bridge/story-reading-finish/instant-speaking verified)');
