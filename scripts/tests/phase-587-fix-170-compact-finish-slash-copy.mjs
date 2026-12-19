import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// 1. Behavioral VM test: buildSinglePassageFiveStepQueue slash check exp & whyOthers <= 30 chars
const ctx = vm.createContext({ window: {}, console, Math, Array, Object, String, Number, Boolean, RegExp, Set });
vm.runInContext(load("js/vocab/reading-slash-flow.js"), ctx);
const rsf = ctx.window.EigoFlowReadingSlashFlow;
assert.ok(rsf && typeof rsf.buildSinglePassageFiveStepQueue === "function", "buildSinglePassageFiveStepQueue must exist");

const qList = rsf.buildSinglePassageFiveStepQueue(
  {
    id: "p587_test",
    title: "Park Picnic",
    passage: "Ken went to the park with his friends on Sunday. They ate sandwiches under a big tree.",
    qs: [{ id: "q1", q: "Where did Ken go?", opts: ["Park", "School", "Zoo", "Shop"], ans: 0, exp: "Park." }],
  },
  null,
  []
);
const slashQ = qList.find((q) => q && q._p664StepType === "slash");
assert.ok(slashQ, "Slash review question must be generated");
assert.ok(slashQ.exp.length <= 30, `Slash exp must be <= 30 chars (got ${slashQ.exp.length}: ${slashQ.exp})`);
for (const [k, v] of Object.entries(slashQ.whyOthers || {})) {
  assert.ok(v.length <= 30, `whyOthers[${k}] must be <= 30 chars (got ${v.length}: ${v})`);
}

// 2. Finish screen & leave-mock dialog copy <= 30 chars
const finSrc = load("js/eiken/app-eiken-finish.js");
assert.ok(finSrc.includes("'音読なしで100%完了！声あり音読で🏅印も獲得'"), "Silent read-aloud completion note must be compact (<=30 chars)");
assert.ok(finSrc.includes("確認モードのため進行やミスは保存されません") && !finSrc.includes("この画面内での一時中断・再開のみ確認できます"), "Readonly leave-mock dialog note must be compact");
assert.ok(finSrc.includes("一時保存で後で再開可"), "Normal leave-mock dialog note must be compact");
assert.ok(!finSrc.includes("帰宅後に声ありで音読すると"), "Old verbose silent read-aloud note must be removed");
assert.ok(!finSrc.includes("すでに間違えた問題は苦手リストへ記録済みです"), "Old verbose leave-mock dialog note must be removed");

// 3. Version parity >= v527
const swVer = (load("sw.js").match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (load("js/app.js").match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 527, `sw/app version must match >= v527 (sw=${swVer} app=${appVer})`);

console.log("PASS: phase-587 compact finish/leave-mock/slash copy (<=30 chars) verified");
