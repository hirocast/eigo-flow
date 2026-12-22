import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const cb = fs.readFileSync("js/data/core-banks.js", "utf8");
assert.ok(cb.includes("手がかりは now（今）と is") && cb.includes("e を取って writing"), "ev5_7 must explain clues (now/is) and spelling rule (drop e -> writing)");
assert.ok(cb.includes("now があるので過去形 wrote は使いません"), "ev5_7 must explicitly explain why past tense wrote is wrong");
assert.ok(cb.includes("手がかりは前の likes"), "ev5_24 must explain clue before -ing form");

const dwSrc = fs.readFileSync("js/core/distractor-why.js", "utf8");
assert.ok(!dwSrc.includes("この位置の「〜すること／〜している」には使えない"), "confusing bare_vs_ing template must be removed");
assert.ok(dwSrc.includes("前の is / like などに合わせるには -ing 形にする"), "clear bare_vs_ing note must be present");

// Behavioral check via VM
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(dwSrc, ctx);
const lines = ctx.window.EigoFlowDistractorWhy.buildDistractorWhyLines({
  choices: ["write", "writes", "wrote", "writing"],
  correct: "writing",
  chosen: "wrote"
});
assert.ok(lines.some(l => l.includes("wrote") && l.includes("過去形") && l.includes("now")), `expected non-circular wrote explanation, got: ${JSON.stringify(lines)}`);
assert.ok(lines.some(l => l.includes("write / writes") && l.includes("-ing 形にする")), `expected clear write/writes note, got: ${JSON.stringify(lines)}`);

const sw = fs.readFileSync("sw.js", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 621 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);

console.log("PASS: phase-692-progressive-clue-explanation");
