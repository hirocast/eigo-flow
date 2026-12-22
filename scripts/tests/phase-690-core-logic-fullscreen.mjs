import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 619, `expected version >= 619, got v${swVer}`);

const css = read("css/ux-polish.css");
const m = css.match(/#p107CoreLogicDlg\.ef-fullscreen-sheet\[open\]\s*\{([^}]+)\}/);
assert.ok(m, "must define #p107CoreLogicDlg.ef-fullscreen-sheet[open] rule");
const block = m[1];
assert.ok(block.includes("width: 100vw"), "core logic dialog must be full width");
assert.ok(block.includes("height: 100dvh"), "core logic dialog must be full height");
assert.ok(block.includes("max-height: 100dvh"), "core logic dialog must allow full viewport height");
assert.ok(block.includes("overflow-y: auto"), "core logic dialog must stay vertically scrollable");
assert.ok(block.includes("safe-area-inset-bottom"), "core logic dialog must preserve bottom safe-area clearance");

console.log("phase-690-core-logic-fullscreen: PASS");
