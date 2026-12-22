import assert from "node:assert/strict";
import fs from "node:fs";

const cb = fs.readFileSync("js/data/core-banks.js", "utf8");

const ev5Lines = cb.split("\n").filter(l => /id:\s*'ev5_\d+'/.test(l));
assert.ok(ev5Lines.length >= 24, `expected >=24 ev5 items, got ${ev5Lines.length}`);

const missingClue = [];
for (const line of ev5Lines) {
  const id = (line.match(/id:\s*'(ev5_\d+)'/) || [])[1];
  const exp = (line.match(/exp:\s*'((?:\\'|[^'])+)'/) || [])[1] || "";
  if (!/(手がかり|あるので|なので|のとき|なら|尋ねて|答えて)/.test(exp)) {
    missingClue.push(`${id}: ${exp}`);
  }
}
assert.equal(missingClue.length, 0, `ev5 items missing clue/reasoning: ${missingClue.join(" | ")}`);

const sw = fs.readFileSync("sw.js", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 623 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);

console.log(`PASS: phase-694-g5-clue-explanations (${ev5Lines.length} items verified)`);
