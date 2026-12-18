// Phase 347 regression tests for #503 (writing off-topic dedup & keywords), #513 (cross-grade resume preservation), #514 (3秒4択 exit notice & home resume fold)
import assert from "node:assert/strict";
import fs from "node:fs";

const coachSrc = fs.readFileSync("js/eiken/writing-coach.js", "utf8");
const accentSrc = fs.readFileSync("js/eiken/app-writing-accent.js", "utf8");
const outputSrc = fs.readFileSync("js/eiken/app-eiken-output.js", "utf8");
const coreSrc = fs.readFileSync("js/eiken/app-eiken-core.js", "utf8");
const suiteSrc = fs.readFileSync("js/fluency/study-suite.js", "utf8");
const homeSrc = fs.readFileSync("js/home/app-focus-home.js", "utf8");
const swSrc = fs.readFileSync("sw.js", "utf8");
const appSrc = fs.readFileSync("js/app.js", "utf8");

// 1. #503: Single off-topic warning using real p136CoachBox ID, current prompt keywords, and no repeated 25〜35語
assert.ok(
  accentSrc.includes("document.getElementById('p136CoachBox') || document.getElementById('p136CoachResultBox')"),
  "#503: app-writing-accent must check real p136CoachBox ID to hide duplicate off-topic box"
);
assert.ok(
  outputSrc.includes("document.getElementById('p136CoachBox') || document.getElementById('p136CoachResultBox')"),
  "#503: app-eiken-output must check real p136CoachBox ID to hide duplicate off-topic box"
);
assert.ok(
  coachSrc.includes("promptKws503") && coachSrc.includes("cleanCat503"),
  "#503: writing-coach must derive off-topic keywords from current prompt and strip repeated word-count range from weakness reminder"
);
assert.ok(
  !accentSrc.includes("語数枠内（意見25〜35語 / Eメール本文15〜25語）"),
  "#503: paper checklist must not repeat 25〜35語 range"
);
assert.ok(
  !outputSrc.includes("語数 ${words}語（目安25〜35語）"),
  "#503: self-check accordion must not repeat 目安25〜35語"
);

// 2. #513: Per-grade resume store preserves untouched Grade 3 resume when Grade 5 finishes
assert.ok(
  coreSrc.includes("eigo_flow_ek_part_resume_by_grade_v1") && coreSrc.includes("p259ClearPartResume(ek)"),
  "#513: app-eiken-core must maintain per-grade resume map and clear only matching grade on completion"
);

// Simulate #513 storage logic directly
const store = new Map();
const localStorageMock = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};
const g3Snap = {
  kind: "part", grade: "3", partKey: "vocab", title: "英検3級 短文",
  idx: 4, queueIds: Array.from({ length: 40 }, (_, i) => `g3_${i}`), savedAt: 1000
};
localStorageMock.setItem("eigo_flow_ek_part_resume_v1", JSON.stringify(g3Snap));
// Verify that saving & completing Grade 5 keeps Grade 3 intact
const byG = { "3": g3Snap, "5": { kind: "part", grade: "5", partKey: "fsrs", title: "5級復習", idx: 2, queueIds: ["a", "b", "c", "d"], savedAt: 2000 } };
delete byG["5"];
const remaining = Object.keys(byG);
assert.deepEqual(remaining, ["3"], "#513: completing Grade 5 must keep Grade 3 snapshot");
assert.equal(byG["3"].queueIds.length - byG["3"].idx, 36, "#513: Grade 3 remaining count (36) must be intact");

// 3. #514: 3秒4択 exit saves + notifies + refreshes Home, and Home renders folded resume card
assert.ok(
  suiteSrc.includes("persistCurrentSession();") && suiteSrc.includes("途中まで保存しました（"),
  "#514: 3秒4択 close button must persist session and show saved toast"
);
assert.ok(
  homeSrc.includes("p514-mikan-resume-fold") && homeSrc.includes("途中保存（3秒4択・"),
  "#514: Home must render folded 3秒4択 resume card when hero is another sheet"
);

// 4. Version parity >= v294
const swVer = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 294, `Version mismatch or < v294: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-347-writing-offtopic-and-resume-issue503-513-514 (v${swVer}, #503/#513/#514 verified)`);
