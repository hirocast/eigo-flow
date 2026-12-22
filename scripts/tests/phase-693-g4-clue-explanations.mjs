import assert from "node:assert/strict";
import fs from "node:fs";

const cb = fs.readFileSync("js/data/core-banks.js", "utf8");

// Extract all ev4_1..ev4_24 lines and verify each exp states a clue or reasoning
const ev4Lines = cb.split("\n").filter(l => /id:\s*'ev4_\d+'/.test(l));
assert.ok(ev4Lines.length >= 24, `expected >=24 ev4 items, got ${ev4Lines.length}`);

const missingClue = [];
for (const line of ev4Lines) {
  const id = (line.match(/id:\s*'(ev4_\d+)'/) || [])[1];
  const exp = (line.match(/exp:\s*'([^']+)'/) || [])[1] || "";
  if (!/(手がかり|あるので|なので|のとき|なら|たら|尋ねられ)/.test(exp)) {
    missingClue.push(`${id}: ${exp}`);
  }
}
assert.equal(missingClue.length, 0, `ev4 items missing clue/reasoning: ${missingClue.join(" | ")}`);

// Ensure version bump matches sw/app >= 622
const sw = fs.readFileSync("sw.js", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 622 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);

console.log(`PASS: phase-693-g4-clue-explanations (${ev4Lines.length} items verified)`);
