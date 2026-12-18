// Phase 296 (v242) regression test for #377 (unified daily goal in recovery mode + 5-Q revenge batch) & #379 (non-competing partResume below hero + preserve non-matching snapshot)
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const sw = fs.readFileSync("sw.js", "utf8");
const appJs = fs.readFileSync("js/app.js", "utf8");
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 242, `Version parity >= v242 failed: sw=${swVer} app=${appVer}`);
assert.ok(fs.statSync("js/home/app-focus-home.js").size < 81920, "app-focus-home.js must stay < 80 KB (81920 B)");

const coreJs = fs.readFileSync("js/eiken/app-eiken-core.js", "utf8");
const runJs = fs.readFileSync("js/eiken/app-eiken-run.js", "utf8") + "\n" + fs.readFileSync("js/eiken/app-eiken-finish.js", "utf8");
const fhJs = fs.readFileSync("js/home/app-focus-home.js", "utf8") + "\n" + fs.readFileSync("js/home/app-focus-home-cards.js", "utf8");

// #377 static checks
assert.ok(fhJs.includes("const isRecPacing = p117Pacing.mode === 'recovery';"), "#377: recovery pacing must override reverseActive goal");
assert.ok(fhJs.includes("buildWeakRevengeQueue(g, { commit: true })") && coreJs.includes("const isRecovery = !!(pacing && pacing.mode === 'recovery');"), "#377: gWeakRevenge must slice to recovery batchSize (5)");

// #379 static checks
assert.ok(runJs.includes("window._p259.clearPartResume()"), "#379: finishEikenSessionBase must call clearPartResume()");
assert.ok(fhJs.includes("topStrip, mockResumeCard262, heroCard, partResumeCard261"), "#379: partResumeCard261 must appear after heroCard so primary CTA stays single");
assert.ok(!fhJs.includes("今回${") && (coreJs.includes("あと${Math.max(1, partSnap261.queueIds.length - partSnap261.idx)}問") || coreJs.includes("あと${remCount539}問")), "#379: resume card must show clean remaining count");

// Runtime VM test for _p259: preserve non-matching snapshot, clear matching snapshot with notice, recovery sheet print summary
const ls = new Map();
function makeEl(tag, props, ...children) {
  return { tag, props: props || {}, children: children.flat().filter(Boolean), textContent: children.flat().filter(x => typeof x === "string").join("") };
}
const sb = {
  window: {
    EigoFlowKumonPromotion: {
      computeExamReversePlan: () => ({ daysLeft: 29, dailyRecommendedPrints: 30 })
    }
  },
  localStorage: {
    getItem: (k) => ls.has(k) ? ls.get(k) : null,
    setItem: (k, v) => ls.set(k, String(v)),
    removeItem: (k) => ls.delete(k)
  },
  Date, Math, Set, Map, Object, Array, String, Number, RegExp, JSON
};
sb.window.window = sb.window;
vm.createContext(sb);
vm.runInContext(coreJs, sb);
sb.window.EigoFlowEikenCore.create({
  $: () => null, el: makeEl, saveData: () => {}, sfx: { tap: () => {} },
  soundAllowed: () => true, kmState: () => ({}), EK: {}
});
const p259 = sb.window._p259;

// 1. Recovery mode sheet print summary keeps goal=3 (not 30) and notes normal pace
const recSum = p259.buildSheetPrintSummary({ done: 2, goal: 3 });
assert.ok(recSum.textContent.includes("2/3枚") && recSum.textContent.includes("今日はかるめ目標"), `Recovery summary mismatch: ${recSum.textContent}`);

// 2. Non-matching EK finish preserves Grade 5 saved snapshot
ls.set("eigo_flow_ek_part_resume_v1", JSON.stringify({ grade: "5", partKey: "vocab", title: "英検5級 ①短文", idx: 2, queueIds: ["a", "b", "c", "d", "e"] }));
p259.clearPartResume({ grade: "3", partKey: "g3_weak_revenge" });
assert.ok(ls.has("eigo_flow_ek_part_resume_v1"), "#379: finishing Grade 3 sheet must NOT delete Grade 5 saved snapshot");

// 3. Matching EK finish clears snapshot and sets 1-line notice
p259.clearPartResume({ grade: "5", partKey: "vocab" });
assert.ok(!ls.has("eigo_flow_ek_part_resume_v1"), "#379: finishing matching Grade 5 sheet must clear snapshot");
const note = p259.consumeResumeClearedNote();
assert.ok(note.includes("5級の途中保存") && note.includes("完了"), `Expected cleared notice, got: ${note}`);
assert.equal(p259.consumeResumeClearedNote(), "", "Notice must be consumed once");

// 4. Force clear (true) removes non-matching snapshot
ls.set("eigo_flow_ek_part_resume_v1", JSON.stringify({ grade: "5", partKey: "vocab", title: "英検5級 ①短文", idx: 2, queueIds: ["a", "b", "c", "d", "e"] }));
p259.clearPartResume(true);
assert.ok(!ls.has("eigo_flow_ek_part_resume_v1"), "#379: explicit discard clearPartResume(true) must clear any snapshot");

console.log("PASS: phase-296-goal-unify-and-resume-issue377-379");
