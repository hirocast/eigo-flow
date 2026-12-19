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
assert.ok(swVer >= 461, `expected version >= 461, got v${swVer}`);

const ctx = {
  console, Date, Math, Array, Object, String, Number, Boolean, RegExp, Set, Map, JSON,
  setTimeout: () => 0,
  clearTimeout: () => {},
  document: {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, append() {} })
  },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  window: null
};
ctx.window = ctx;

vm.runInNewContext(read("js/step/fsrs.js"), ctx, { filename: "js/step/fsrs.js" });
vm.runInNewContext(read("js/step/app-step-core.js"), ctx, { filename: "js/step/app-step-core.js" });

const pastMs = Date.now() - 10 * 86400 * 1000;
const state = {
  targetGrade: "5",
  passed: {},
  provisional: {},
  scanned: {},
  gradePassed: {},
  weak: {},
  fsrsMap: {}
};

const app = {
  DATA: { settings: { g3ExamDate: "2027-01-15" }, kumon: state },
  EIKEN_EXAM_DATA: {
    "5": {
      vocab: [{ id: "ev5_1", q: "I ( ) a student.", opts: ["am", "is", "are", "be"], ans: 0 }],
      order: [],
      carelessDrill: [],
      listening: [{ id: "el5_1", script: "A: Hi!", opts: ["Hi", "Bye", "Yes", "No"], ans: 0 }],
      reading: []
    },
    "4": { vocab: [], order: [], carelessDrill: [], listening: [{ id: "el4_1", script: "Did you go?", opts: ["Yes", "No", "A", "B"], ans: 0 }], reading: [] },
    "3": { vocab: [], order: [], carelessDrill: [], listening: [{ id: "el3_1", script: "Have you ever been to Canada?", opts: ["A", "B", "C", "D"], ans: 1 }], reading: [] }
  },
  getLocalDateStr: () => "2026-12-19",
  KUMON_UNITS: [],
  $: () => null,
  cleanEn: (s) => String(s || "").trim(),
  el: () => ({}),
  saveData: () => {},
  recordStudyActivity: () => {},
  soundAllowed: () => false,
  sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
  speakNow: () => {},
  p103ExpandTextToTokenSet: () => new Set(),
  requestSpeak: () => {},
  toast: () => {},
  openDlg: () => {},
  showView: () => {},
  computeMasks: () => [],
  applySettingsUI: () => {},
  renderHome: () => {},
  p109BuildWordEpisodeBox: () => null,
  p108PickFirstCoreTarget: () => null,
  p107OpenCoreLogicModal: () => {},
  updateTodayBestCard: () => {},
  updateKumonHomeCard: () => {},
  renderKumonMap: () => {},
  startKumonStage: () => {},
  openKumonTestStage: () => {},
  advanceKumonNext: () => {},
  stopEikenTimer: () => {},
  ekWeakMap: () => ({}),
  p102OpenPronLabModal: () => {},
  openEikenStage: () => {},
  ekFindRelatedUnit: () => null,
  focusActiveTypingInput: () => {},
  renderGrade3SprintCard: () => {}
};

const mod = ctx.EigoFlowKumonCore.create(app);

// 1. Grade 5 target with ONLY Grade 3 due card (even without grade field on FSRS card!) -> must NOT leak el3_1
state.fsrsMap = {
  "ek:el3_1": { s: 1, d: 5, reps: 2, lapses: 4, lastAt: pastMs, nextDue: pastMs }
};
const g5OnlyG3Due = mod.p105GetDueEikenItems("5", 10);
assert.equal(g5OnlyG3Due.length, 0, "Grade 5 FSRS due review must NEVER include out-of-scope Grade 3 items (el3_1)");

const g5OnlyG3Leech = ctx.__p604GetLeechEikenItems("5", 10);
assert.equal(g5OnlyG3Leech.length, 0, "Grade 5 leech review must NEVER include out-of-scope Grade 3 items");

// 2. Grade 5 target with both Grade 5 and Grade 3 due cards -> only Grade 5 returned, every item has _pickReason
state.fsrsMap = {
  "ek:el3_1": { s: 1, d: 5, reps: 2, lapses: 4, lastAt: pastMs, nextDue: pastMs },
  "ek:el5_1": { s: 1, d: 5, reps: 2, lapses: 3, grade: "5", lastAt: pastMs, nextDue: pastMs },
  "ek:ev5_1": { s: 1, d: 5, reps: 2, lapses: 0, grade: "5", lastAt: pastMs, nextDue: pastMs }
};
const g5Mixed = mod.p105GetDueEikenItems("5", 10);
assert.equal(g5Mixed.length, 2, "Grade 5 must return both Grade 5 due items");
assert.ok(g5Mixed.every((it) => it._grade === "5"), "all items for Grade 5 must be Grade 5");
assert.ok(g5Mixed.every((it) => typeof it._pickReason === "string" && it._pickReason.length > 0), "every due item must carry _pickReason");

// 3. Grade 3 target with only Grade 5 due card -> foundation fallback allowed and explicitly labeled
state.fsrsMap = {
  "ek:el5_1": { s: 1, d: 5, reps: 2, lapses: 0, grade: "5", lastAt: pastMs, nextDue: pastMs }
};
const g3Fallback = mod.p105GetDueEikenItems("3", 10);
assert.equal(g3Fallback.length, 1, "Grade 3 may fall back to lower foundation grade (Grade 5)");
assert.equal(g3Fallback[0].id, "el5_1");
assert.ok(g3Fallback[0]._pickReason.includes("5級の基礎復習"), "lower-grade fallback item must explain why it was picked");

// 4. Verify app-eiken-run.js keeps pickReason fallback for fsrs_due and weak sets across all questions
const runSrc = read("js/eiken/app-eiken-run.js");
assert.ok(runSrc.includes("pickReason136") && runSrc.includes("fsrs_due"), "app-eiken-run.js must render consistent pick reason across all questions");

console.log("PASS: phase-520-fix-136-fsrs-grade-scope-reason");
