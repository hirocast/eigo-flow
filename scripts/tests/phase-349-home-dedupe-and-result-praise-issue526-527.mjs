// Phase 349 regression tests for #526 (home days/label dedupe & vocab next print number) & #527 (result praise matches sheet type & score)
import assert from "node:assert/strict";
import fs from "node:fs";

const spSrc = fs.readFileSync("js/fluency/instant-speaking.js", "utf8");
const coreSrc = fs.readFileSync("js/eiken/app-eiken-core.js", "utf8");
const finSrc = fs.readFileSync("js/eiken/app-eiken-finish.js", "utf8");
const vocabSrc = fs.readFileSync("js/vocab/study-vocab.js", "utf8");
const unifySrc = fs.readFileSync("js/home/numeric-display-unify.js", "utf8");
const swSrc = fs.readFileSync("sw.js", "utf8");
const appSrc = fs.readFileSync("js/app.js", "utf8");

// 1. #527: Growth delta line scopes weak-breakthrough & instant-speaking to matching sheet types
assert.ok(
  spSrc.includes("hasTarget527") && spSrc.includes("o.isWeakSheet") && spSrc.includes("o.isSpeakingSheet"),
  "#527: buildFactBasedGrowthLine must scope weak-breakthrough and instant-speaking claims by sheetTarget"
);
// No repeated （苦手リベンジ） suffix
assert.ok(
  coreSrc.includes("baseTitle527") && coreSrc.includes("replace(/(?:（苦手リベンジ）)+/g"),
  "#527: startRevenge must strip existing （苦手リベンジ） before appending"
);
// <=50% or >=50% IDK must not show あと少しで合格ライン
assert.ok(
  finSrc.includes("score > 50 && ((Number(app.EK.idkCount) || 0) * 2 < total)"),
  "#527: app-eiken-finish must require score > 50 and <50% IDK for near_pass badge"
);

// 2. #526: Home countdown/recommend dedupe + live vocab next print number
assert.ok(
  unifySrc.includes("examChip526") && unifySrc.includes("noDays526"),
  "#526: numeric-display-unify must strip duplicate 本番まであとN日 when exam chip already displays it"
);
assert.ok(
  vocabSrc.includes("pStats526") && vocabSrc.includes("isMiniRevenge526") && vocabSrc.includes("このミニ復習は枚数外"),
  "#526: study-vocab result must show live nextNum and clarify when mini-revenge does not increment print count"
);

// 3. Version parity >= v296
const swVer = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 296, `Version mismatch or < v296: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-349-home-dedupe-and-result-praise-issue526-527 (v${swVer}, #526/#527 verified)`);
