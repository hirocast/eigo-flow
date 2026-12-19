import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const swVer = Number((load("sw.js").match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((load("js/app.js").match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 470, `version parity >= v470 required (sw=${swVer}, app=${appVer})`);

// 1. Forgotten review 39/10/3 relationship 1-line explanation in focus-home-plan.js
const planCtx = vm.createContext({ window: {}, console });
planCtx.window = planCtx;
vm.runInContext(load("js/home/focus-home-plan.js"), planCtx);
const planMod = planCtx.EigoFlowFocusHomePlan.create({
  KUMON_UNITS: [],
  kmState: () => ({ targetGrade: "5" }),
  p117GetPacing: () => ({ mode: "normal", batchSize: 10, readingBatch: 6 }),
  kfGetCategories: () => [],
});
const resPlan = planMod.p85ComputeFocusPlan({
  tg: "5",
  silent: false,
  g3WeakCount: 0,
  fsrsDueCount: 39,
  todayPrintDone: 0,
  pm: {},
  listenNeedsAudio: false,
  doneCnt: 0,
  totalParts: 4,
  actions: { fsrsDueReview: () => {}, gPartBatch: () => {} },
});
assert.ok(
  resPlan.desc.includes("忘れかけ全39問のうち今日分は10問、まず3問から"),
  `Expected 39/10/3 relationship explanation, got: ${resPlan.desc}`
);
assert.ok(resPlan.cta.includes("まず3問"), `CTA should start from 3 items, got: ${resPlan.cta}`);

// 2. Global position bar deduplicates Home overall% & today pills and labels 最終目標 when studying grade 5
function mkNode(id, cls, text = "") {
  return {
    id: id || "",
    className: cls || "",
    textContent: text,
    hidden: false,
    style: { display: "" },
    classList: { add() {}, remove() {} },
    querySelector: () => null,
    querySelectorAll: () => [],
  };
}
const overallPill = mkNode("", "p67-g-pill", "🎯 全体の進捗 約27%（5級・復習の予測込み）");
const todayPill = mkNode("", "p67-g-pill", "📚 今日のプリント 0/3枚（次は1枚目）");
const vocabPill = mkNode("p360VocabTouchPill", "p67-g-pill", "⚡ 単語接触 0/30語");
const viewHome = mkNode("viewHome", "", "");
viewHome.querySelectorAll = (sel) => (sel === ".p67-growth-pills .p67-g-pill" ? [overallPill, todayPill, vocabPill] : []);

const gposStage = mkNode("gposStage");
const gposOverall = mkNode("gposOverall");
const gposBarFill = mkNode("gposBarFill");
const gposToday = mkNode("gposToday");
const gposDays = mkNode("gposDays");
const globalPosBar = mkNode("globalPosBar");
const byId = { globalPosBar, gposStage, gposOverall, gposBarFill, gposToday, gposDays, viewHome };

const uCtx = vm.createContext({
  window: { EigoFlowApp: { kmState: () => ({ targetGrade: "5" }) } },
  Date, Math, Number, String, Object, Array, RegExp, console,
});
vm.runInContext(load("js/home/numeric-display-unify.js"), uCtx);

uCtx.window.EigoFlowNumericDisplayUnify.updateGlobalPosBar(
  {
    getElementById: (id) => byId[id] || null,
    querySelector: () => null,
  },
  () => ({ done: 0, goal: 3 }),
  () => ({ overallPct: 27, daysLeft: 27 })
);

assert.equal(gposDays.textContent, "📅 最終目標 3級試験まで 27日", "Countdown must clarify 最終目標 when studying Grade 5");
assert.equal(overallPill.style.display, "none", "Duplicate overall% pill in Home must be hidden");
assert.equal(todayPill.style.display, "none", "Duplicate today print pill in Home must be hidden");
assert.equal(vocabPill.style.display, "", "Non-duplicate vocab touch pill must remain visible");

// 3. Home main CTA does not repeat X/Y枚目をはじめる
const homeJs = load("js/home/app-focus-home.js");
assert.ok(!homeJs.includes("枚目をはじめる："), "Home main CTA prefix must not duplicate X/Y枚 count");

console.log("PASS: phase-529 home dedupe, 39/10/3 review relation, and 最終目標 countdown verified");
