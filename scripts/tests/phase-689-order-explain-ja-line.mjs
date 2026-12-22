import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 618, `expected version >= 618, got v${swVer}`);

const recSrc = read("js/eiken/eiken-answer-recorder.js");
assert.ok(recSrc.includes("p689-order-ja-line"), "must render .p689-order-ja-line for order items");
assert.ok(recSrc.includes("🇯🇵 日本語訳："), "must label Japanese translation explicitly");

const idxHeading = recSrc.indexOf("p268-result-heading");
const idxOrderDiff = recSrc.indexOf("p659OrderDiffBox,\n        p689OrderJaBox,");
const idxExplain = recSrc.indexOf("p268-explain-body");
assert.ok(idxHeading > 0 && idxOrderDiff > idxHeading && idxExplain > idxOrderDiff, "order must be heading -> diff -> 日本語訳 -> explain");

console.log("phase-689-order-explain-ja-line: PASS");
