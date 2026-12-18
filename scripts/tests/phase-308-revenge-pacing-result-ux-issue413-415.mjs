// Phase 308 (#413, #414, #415): Weak-revenge preview/launch count parity & no immediate repeat,
// recovery pacing 5-question cap + jargon removal, and result screen initial Home button + no competing CTA.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const drillSuiteSrc = fs.readFileSync("js/kumon/kumon-drill-suite.js", "utf8");
const kumonCoreSrc = fs.readFileSync("js/kumon/app-kumon-core.js", "utf8");
const eikenCoreSrc = (fs.readFileSync("js/eiken/app-eiken-core.js", "utf8") + '\n' + fs.readFileSync("js/eiken/eiken-svg-scenes.js", "utf8"));
const focusHomeSrc = fs.readFileSync("js/home/app-focus-home.js", "utf8");
const eikenStudySrc = (fs.readFileSync("js/eiken/app-eiken-study.js", "utf8") + '\n' + fs.readFileSync("js/eiken/eiken-answer-recorder.js", "utf8"));

// 1. #414: No internal jargon in pacing badges
assert.ok(!drillSuiteSrc.includes("先生ペーシング"), "Internal jargon 先生ペーシング must not appear in js/kumon/kumon-drill-suite.js");
assert.ok(!drillSuiteSrc.includes("かるめ回復モード"), "Internal jargon かるめ回復モード must not appear in js/kumon/kumon-drill-suite.js");
assert.ok(!kumonCoreSrc.includes("先生ペーシング"), "Internal jargon 先生ペーシング must not appear in js/kumon/app-kumon-core.js");

// Execute kumon-drill-suite computeDynamicPacing in VM
const suiteCtx = { window: {}, globalThis: {} };
suiteCtx.window = suiteCtx;
suiteCtx.globalThis = suiteCtx;
vm.runInNewContext(drillSuiteSrc, suiteCtx);
const suiteApi = suiteCtx.EigoFlowKumonSuite;
const recPacing = suiteApi.computeDynamicPacing([{ score: 40 }, { score: 50 }], 0, 12);
assert.equal(recPacing.mode, "recovery");
assert.equal(recPacing.batchSize, 5);
assert.ok(!recPacing.badge.includes("先生ペーシング") && !recPacing.badge.includes("かるめ回復モード"), `Unexpected recovery badge: ${recPacing.badge}`);
assert.ok(recPacing.badge.includes("5問×3枚"), `Recovery badge must state 5問×3枚: ${recPacing.badge}`);

// 2. #413 & #414: Execute p308BuildWeakRevengeQueue & p259RenderResultActions via EigoFlowEikenCore
const makeItems = (n) => Array.from({ length: n }, (_, i) => ({ id: `ev3_${i + 1}`, q: `Q${i + 1}` }));
let mockPacing = { mode: "normal", batchSize: 10 };
const weakMap = {};
for (let i = 1; i <= 15; i++) weakMap[`ev3_${i}`] = 20 - i;

function makeNode(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    className: attrs.class || "",
    style: attrs.style || "",
    textContent: "",
    children: [],
    parentNode: null,
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 && idx + 1 < this.parentNode.children.length ? this.parentNode.children[idx + 1] : null;
    },
    appendChild(ch) {
      if (!ch) return ch;
      if (typeof ch === "string") { this.textContent += ch; return ch; }
      ch.parentNode = this;
      this.children.push(ch);
      this.textContent += ch.textContent || "";
      return ch;
    },
    insertBefore(ch, ref) {
      ch.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, ch);
      else this.children.push(ch);
      return ch;
    },
    removeChild(ch) {
      const idx = this.children.indexOf(ch);
      if (idx >= 0) this.children.splice(idx, 1);
      ch.parentNode = null;
      return ch;
    },
    querySelector(sel) {
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      for (const c of this.children) {
        if (cls && String(c.className || "").split(/\s+/).includes(cls)) return c;
        const found = c.querySelector ? c.querySelector(sel) : null;
        if (found) return found;
      }
      return null;
    }
  };
  for (const ch of children.flat()) {
    if (ch !== null && ch !== undefined) node.appendChild(ch);
  }
  return node;
}

const coreCtx = {
  window: {},
  globalThis: {},
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  document: { querySelectorAll: () => [] },
  p117GetPacing: () => mockPacing
};
coreCtx.window = coreCtx;
coreCtx.globalThis = coreCtx;
vm.runInNewContext(eikenCoreSrc, coreCtx);

const appMock = {
  ekGrade: "3",
  EIKEN_EXAM_DATA: { "3": { vocab: makeItems(15), order: [], reading: [], listening: [], carelessDrill: [] } },
  EK: { kind: "part", grade: "3", title: "テスト", missed: [{ id: "ev3_1" }, { id: "ev3_2" }], queue: makeItems(5) },
  renderEikenMenu: () => {}
};
coreCtx.EigoFlowEikenCore.create({
  ...appMock,
  $: () => null,
  el: makeNode,
  toast: () => {},
  sfx: { tap: () => {} },
  kmState: () => ({ eikenWeak: weakMap, eikenPassed: {} }),
  saveData: () => {},
  showView: () => {},
  openEikenStage: () => {},
  renderEikenStage: () => {},
  stopEikenTimer: () => {}
});

// Normal mode with 15 weak items: preview === launch === 12
const prevNorm = coreCtx._p259.buildWeakRevengeQueue("3");
const run1Norm = coreCtx._p259.buildWeakRevengeQueue("3", { commit: true });
assert.equal(prevNorm.sheetCount, 12);
assert.equal(run1Norm.queue.length, 12);
assert.equal(prevNorm.sheetCount, run1Norm.queue.length, "#413 preview and launch count must match");

// Sheet 2 must prioritize the 3 fresh items (ev3_13..15) first and NOT put sheet 1's first item (ev3_1) at index 0
const run2Norm = coreCtx._p259.buildWeakRevengeQueue("3", { commit: true });
assert.equal(run2Norm.queue.length, 12);
assert.notEqual(run2Norm.queue[0].id, run1Norm.queue[0].id, "#413 1st question of sheet 1 must not immediately repeat at index 0 of sheet 2");
assert.equal(run2Norm.queue.slice(0, 3).map(x => x.id).join(","), "ev3_13,ev3_14,ev3_15", "#413 fresh weak items must come before repeated items");

// Recovery mode: preview === launch === 5 (NOT 12!)
mockPacing = { mode: "recovery", batchSize: 5 };
coreCtx._p308LastRevengeIds = [];
coreCtx._p308LastRevengeFirstId = "";
const prevRec = coreCtx._p259.buildWeakRevengeQueue("3");
const run1Rec = coreCtx._p259.buildWeakRevengeQueue("3", { commit: true });
assert.equal(prevRec.sheetCount, 5, "#414 recovery preview must show 5");
assert.equal(run1Rec.queue.length, 5, "#414 recovery launch must slice to 5");
const run2Rec = coreCtx._p259.buildWeakRevengeQueue("3", { commit: true });
assert.equal(run2Rec.queue.length, 5);
const overlapRec = run2Rec.queue.filter(x => run1Rec.queue.some(y => y.id === x.id));
assert.equal(overlapRec.length, 0, "#413 consecutive 5-question sheets must have zero overlap when >=10 weak items exist");

// Under-cap case: 11 weak items in normal mode -> preview 11 === launch 11
mockPacing = { mode: "normal", batchSize: 10 };
for (let i = 12; i <= 15; i++) weakMap[`ev3_${i}`] = 0;
coreCtx._p308LastRevengeIds = [];
const prev11 = coreCtx._p259.buildWeakRevengeQueue("3");
const run11 = coreCtx._p259.buildWeakRevengeQueue("3", { commit: true });
assert.equal(prev11.sheetCount, 11);
assert.equal(run11.queue.length, 11);

// 3. #413: Focus home uses buildWeakRevengeQueue for both preview and launch
assert.ok(focusHomeSrc.includes("buildWeakRevengeQueue('3')"), "Home G3 preview must use buildWeakRevengeQueue");
assert.ok(focusHomeSrc.includes("buildWeakRevengeQueue('3', { commit: true })"), "Home G3 launch must use buildWeakRevengeQueue");
assert.ok(focusHomeSrc.includes("buildWeakRevengeQueue(g, { commit: true })"), "Home G5/G4 launch must use buildWeakRevengeQueue");
assert.ok(eikenStudySrc.includes("正解すると減ります"), "#413 saved notice must clarify how remaining weak count decreases");

// 4. #415: Result screen has visible Home row outside #ekResActions and no competing nextPrintBtn when preferRevengePrimary
const resWrap = makeNode("div", { class: "result-wrap" });
const acts = makeNode("div", { class: "acts" });
resWrap.appendChild(acts);
coreCtx._p259.renderResultActions(acts, 40, false, false, { completed: true, nextNum: 25, goal: 3 }, 0);
const actTexts = acts.children.map(c => c.textContent);
assert.ok(actTexts.some(t => t.includes("ミスした2問だけリベンジ")), "Primary revenge CTA must be present");
assert.ok(!actTexts.some(t => t.includes("もう1枚すすめる") || t.includes("次のおすすめ")), "#415 competing next-print button must not be duplicated when revenge is primary");
assert.ok(!actTexts.some(t => t.includes("ホームへ")), "Home button must not be placed inside #ekResActions where refineResultContainer folds it");
const homeRow = resWrap.querySelector(".p308-result-home-row");
assert.ok(homeRow && homeRow.textContent.includes("🏠 ホームへ"), "#415 visible Home button row must be rendered directly on result screen");

// Version parity >= v254
const swVer = (fs.readFileSync("sw.js", "utf8").match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (fs.readFileSync("js/app.js", "utf8").match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 254, `Version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-308-revenge-pacing-result-ux-issue413-415 (v${swVer}, #413/#414/#415 verified)`);
