import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 616, `expected version >= 614, got v${swVer}`);

const cardsSrc = read("js/home/app-focus-home-cards.js");
assert.ok(!cardsSrc.includes("3秒4択連続"), "home sprint subtext must not promise 3s default");
assert.ok(cardsSrc.includes("制限なし・5秒・3秒から選択"), "home sprint subtext must clarify selectable pace range");

const sprintSrc = read("js/vocab/vocab-sprint.js");
assert.ok(sprintSrc.includes("初期値：制限なし／前回選択を保持"), "pre-start pace heading must state default and persistence");
assert.ok(
  /id:\s*['"]relaxed['"]|default|SPRINT_PACE_MODES\[0\]/.test(sprintSrc),
  "default sprint pace mode definition must stay intact"
);

assert.ok(sprintSrc.includes("timeLimitMs: 0") && sprintSrc.includes("timeLimitMs: 5000") && sprintSrc.includes("timeLimitMs: 3000"), "SPRINT_PACE_MODES must match 制限なし・5秒・3秒");
assert.ok(!cardsSrc.includes("1秒で選択"), "subtext must not mention nonexistent 1s mode");
assert.ok(sprintSrc.includes("正解時は自動で次へ"), "intro must explain auto-advance on correct vs manual next on miss");
console.log("phase-684-sprint-pace-copy-sync: PASS");
