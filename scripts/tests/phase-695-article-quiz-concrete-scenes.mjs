import assert from "node:assert/strict";
import fs from "node:fs";

const data = fs.readFileSync("js/data/core-logic-data.js", "utf8");
const modal = fs.readFileSync("js/home/core-logic-modal.js", "utf8");

for (const bad of ["核心イメージ", "競技の名前", "形ごと覚えるのがいちばん確実", "そのへんの1つ"]) {
  assert.ok(!data.includes(bad), `core-logic-data.js must not contain "${bad}"`);
  assert.ok(!modal.includes(bad), `core-logic-modal.js must not contain "${bad}"`);
}

assert.ok(data.includes("目の前のピアノやバイオリンを前にして弾く"), "article Q3 must explain instrument scene concretely");
assert.ok(data.includes("play the piano / play the violin") && data.includes("play tennis / play soccer / play chess"), "article Q3 must contrast concrete example pairs");
assert.ok(data.includes("初めて出てくる1つ"), "article Q1 must explain a/an concretely");

const sw = fs.readFileSync("sw.js", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 624 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);

console.log("PASS: phase-695-article-quiz-concrete-scenes");
