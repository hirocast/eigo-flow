import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 614, `expected version >= 614, got v${swVer}`);

const cardsSrc = read("js/home/app-focus-home-cards.js");
assert.ok(!cardsSrc.includes("3秒4択連続"), "home sprint subtext must not promise 3s default");
assert.ok(cardsSrc.includes("制限なし〜1秒で選択"), "home sprint subtext must clarify selectable pace range");

const sprintSrc = read("js/vocab/vocab-sprint.js");
assert.ok(sprintSrc.includes("初期値：制限なし／前回選択を保持"), "pre-start pace heading must state default and persistence");
assert.ok(
  /id:\s*['"]relaxed['"]|default|SPRINT_PACE_MODES\[0\]/.test(sprintSrc),
  "default sprint pace mode definition must stay intact"
);

console.log("phase-684-sprint-pace-copy-sync: PASS");
