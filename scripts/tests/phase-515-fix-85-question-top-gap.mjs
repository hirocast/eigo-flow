#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 457, `expected version >= 457, got v${swVer}`);

const css = read("css/styles.css");
const m = css.match(/#ekPlayBody\s*\{([^}]*)\}/);
assert.ok(m, "#ekPlayBody rule must exist in css/styles.css");
const bodyRule = m[1];
assert.match(bodyRule, /justify-content:\s*flex-start;/, "#ekPlayBody must top-align content (flex-start) so no large blank gap appears above the target gauge");
assert.doesNotMatch(bodyRule, /justify-content:\s*center;/, "#ekPlayBody must not vertically center question content");
assert.match(bodyRule, /padding:\s*[0-6]px\s+4px/, "#ekPlayBody must keep compact top padding above the target gauge");

console.log("PASS: phase-515-fix-85-question-top-gap");
