#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 462, `expected version >= 462, got v${swVer}`);

// 1. Reading slash flow bar uses unified 5-stage circled numbers (①〜③ 単語・構文 -> ④ 単文スラッシュ -> ⑤ 長文)
const rsfSrc = read("js/vocab/reading-slash-flow.js");
assert.ok(!rsfSrc.includes("② 短文スラッシュ"), "short slash must not use ② (conflicts with 工程② 構文解説)");
assert.ok(!rsfSrc.includes("③ 長文1本"), "reading passage must not use ③ (conflicts with 工程③ 構文練習)");
assert.ok(rsfSrc.includes("④ 単文スラッシュ(") && rsfSrc.includes("⑤ 長文1本"), "reading flow must use ④ 単文スラッシュ and ⑤ 長文");

// 2. Eiken menu & step-run must not use ⑤ for speaking/writing (conflicts with 工程⑤ 長文)
const eikenCoreSrc = read("js/eiken/app-eiken-core.js");
const stepRunSrc = read("js/step/app-step-run.js");
assert.ok(!eikenCoreSrc.includes("⑤ ${gLbl} 英語即答トレーニング"), "Eiken menu speaking must not prefix ⑤");
assert.ok(!eikenCoreSrc.includes("⑤ ${gLbl} 英作文＆二次面接"), "Eiken menu writing/interview must not prefix ⑤");
assert.ok(!stepRunSrc.includes("⑤ ${tg}級 英語即答トレーニング"), "step-run speaking label must not prefix ⑤");
assert.ok(!stepRunSrc.includes("⑤ 3級 英作文＆二次面接"), "step-run writing/interview label must not prefix ⑤");

// 3. Diagnostic recommended unit ladder uses Unit G-N instead of 5級②/3級③ (runtime check)
const ctx = { window: {} };
ctx.window = ctx;
vm.runInNewContext(read("js/step/placement-diag.js"), ctx, { filename: "js/step/placement-diag.js" });
const P = ctx.EigoFlowPlacement;
assert.ok(P && typeof P.evaluateResult === "function", "EigoFlowPlacement must load");
const res = P.evaluateResult([
  { id: "dq1", grade: "5", level: 1, skill: "vocab", unitSlot: "5_verb", ok: false, dontKnow: false },
  { id: "dq2", grade: "5", level: 1, skill: "grammar", unitSlot: "g5_s3", ok: false, dontKnow: false }
]);
const startTitle = String((res && res.easyStart && res.easyStart.startUnitTitle) || "");
assert.ok(startTitle.includes("Unit 5-"), `expected Unit 5-N format, got: ${startTitle}`);
assert.ok(!/[345]級[①②③④⑤⑥⑦⑧]/.test(startTitle), `unit title must not use circled numbers: ${startTitle}`);

const pdSrc = read("js/step/placement-diag.js");
assert.ok(!/title:\s*'[345]級[①②③④⑤⑥⑦⑧]/.test(pdSrc), "KUMON_UNIT_LADDER must not use circled numbers");

console.log("PASS: phase-521-fix-135-unify-circled-step-numbers");
