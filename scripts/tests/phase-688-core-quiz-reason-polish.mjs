import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 617, `expected version >= 617, got v${swVer}`);

const dataSrc = read("js/data/core-logic-data.js");

// #270: reason-only questions where answer is already named must show completed sentences (no ( ) blank)
for (const bad of [
  "Close ( ) door, please.",
  "The girl ( ) is talking with Ken is my sister. で who が省略できない理由は？",
  "If it ( ) tomorrow, we will stay home. で明日のことなのに rains（現在形）を使う理由は？",
  "I don’t know if he ( ) tomorrow.「明日彼が来るかどうか」に will come が使える理由は？",
  "Please keep the room ( ).「部屋をきれいにしておいて」で clean が来る理由は？"
]) {
  assert.ok(!dataSrc.includes(bad), `reason-only question must not keep blank: ${bad}`);
}
for (const good of [
  "Close the door, please.",
  "The girl who is talking with Ken is my sister. で who が省略できない理由は？",
  "If it rains tomorrow, we will stay home. で明日のことなのに rains（現在形）を使う理由は？",
  "I don’t know if he will come tomorrow.「明日彼が来るかどうか」に will come が使える理由は？",
  "Please keep the room clean.「部屋をきれいにしておいて」で clean が来る理由は？"
]) {
  assert.ok(dataSrc.includes(good), `expected completed sentence: ${good}`);
}

// #274: no abstract jargon wording in article quiz
assert.ok(!dataSrc.includes("象徴的な道具"), "must not use abstract wording 象徴的な道具");
assert.ok(!dataSrc.includes("競技概念"), "must not use abstract wording 競技概念");
assert.ok(dataSrc.includes("手で触る「物」だから the"), "expected plain explanation for play the piano");
assert.ok(dataSrc.includes("play the violin") && dataSrc.includes("play soccer") && dataSrc.includes("play chess"), "expected concrete examples");

console.log("phase-688-core-quiz-reason-polish: PASS");
