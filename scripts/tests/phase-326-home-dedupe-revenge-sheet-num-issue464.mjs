// Phase 326 (v272): Regression test for #464 (Home dedupe, revenge weak decrement, Writing sheet number sync, Growth sub-label)
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const swVer = Number((fs.readFileSync("sw.js", "utf8").match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync("js/app.js", "utf8").match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer >= 272 && swVer === appVer, `Version parity >= v272 failed: sw=${swVer} app=${appVer}`);

// 1. Test dedupeHomeProgressAndGoal removes duplicate 全体の進捗 (div), 連続3日 in 積み上げ実績, 今日の目安クリア済み pill, and 今やる級 duplicate
const uniSrc = fs.readFileSync("js/home/numeric-display-unify.js", "utf8");
const ctx = { window: {}, globalThis: {} };
ctx.window = ctx; ctx.globalThis = ctx;
vm.runInNewContext(uniSrc, ctx);

const pctDiv = { children: [], textContent: "全体の進捗 約5%（復習の予測込み）", style: { display: "" } };
const gainDiv = { children: [], textContent: "✨ 積み上げ実績：今日 +288問 ・ 図鑑 3枚 ・ 連続 3日", style: { display: "" } };
const clearPill = { children: [], textContent: "✅ 今日の目安クリア済み", style: { display: "" } };
const pctPill = { children: [], textContent: "🎯 全体の進捗 約5%（3級・復習の予測込み）", style: { display: "" } };
const dupGrade = { children: [], textContent: "🎯 中1｜今やる級：英検3級（現在地：英検5級）", style: { display: "" } };

const fakeDoc = {
  getElementById(id) {
    if (id === "p166MilestoneCard") return { querySelectorAll: () => [pctDiv, gainDiv] };
    if (id === "hdrStreak") return { textContent: "🔥 連続3日" };
    return null;
  },
  querySelector(sel) {
    if (sel === ".p67-growth-pills") return { textContent: "✅ 今日の目安クリア済み 🎯 全体の進捗 約5%", querySelectorAll: () => [clearPill, pctPill] };
    if (sel === ".p85-hero-title") return { textContent: "🎉 今日の目標クリア！" };
    if (sel === ".p85-grade-bar") return { textContent: "今やる級 5級 4級 3級" };
    if (sel === ".p67-growth-card") return { querySelectorAll: () => [dupGrade] };
    return null;
  }
};

ctx.EigoFlowNumericDisplayUnify.dedupeHomeProgressAndGoal(fakeDoc, {});
assert.equal(pctDiv.style.display, "none", "#464 duplicate 全体の進捗 div must be hidden");
assert.ok(!gainDiv.textContent.includes("連続 3日"), `#464 duplicate 連続3日 must be stripped: ${gainDiv.textContent}`);
assert.equal(clearPill.style.display, "none", "#464 redundant 今日の目安クリア済み pill must be hidden when hero already says 今日の目標クリア");
assert.equal(dupGrade.style.display, "none", "#464 duplicate 今やる級 node must be hidden");

// 2. Revenge mode clears wm[item.id] immediately on correct answer
const studySrc = (fs.readFileSync("js/eiken/app-eiken-study.js", "utf8") + '\n' + fs.readFileSync("js/eiken/eiken-answer-recorder.js", "utf8"));
assert.ok(studySrc.includes("const isRev464 = !!(app.EK && (app.EK.kind === 'weak' || app.EK.reviewMode || app.EK._p97InRevenge || app.EK.partKey === 'weak'));"), "#464 revenge mode check missing");
assert.ok(studySrc.includes("wm[item.id] = isRev464 ? 0 : Math.max(0, wm[item.id] - 1);"), "#464 revenge mode must clear wm[item.id] to 0 on correct answer");

// 3. Writing screen updates ekPrintNumBadge from p116GetDailyPrintStats
const outSrc = fs.readFileSync("js/eiken/app-eiken-output.js", "utf8");
assert.ok(outSrc.includes("window.p116GetDailyPrintStats()") && outSrc.includes("ekPrintNumBadge"), "#464 Writing screen must sync ekPrintNumBadge");

// 4. Growth screen separates recent mistake log count cleanly
const growthSrc = (fs.readFileSync("js/fluency/app-fluency-growth.js", "utf8") + '\n' + fs.readFileSync("js/fluency/fluency-weak-box.js", "utf8"));
assert.ok(growthSrc.includes("内訳：間違いノート") || growthSrc.includes("内訳：いま残る本番苦手"), "#464 Growth screen sub-label updated");

console.log(`PASS phase-326-home-dedupe-revenge-sheet-num-issue464 (v${swVer}, all 4 #464 fixes verified)`);
