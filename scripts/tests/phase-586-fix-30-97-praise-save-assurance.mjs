import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function makeEl(tag, attrs = {}, ...children) {
  const cls = new Set(String(attrs.class || "").split(/\s+/).filter(Boolean));
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    id: attrs.id || "",
    hidden: Boolean(attrs.hidden),
    style: {},
    dataset: {},
    children: [],
    classList: {
      add: (...c) => c.forEach((x) => cls.add(x)),
      remove: (...c) => c.forEach((x) => cls.delete(x)),
      contains: (x) => cls.has(x),
      toggle: (x, f) => (f === undefined ? (cls.has(x) ? cls.delete(x) : cls.add(x)) : (f ? cls.add(x) : cls.delete(x))),
    },
    appendChild(c) {
      if (c == null || c === false) return c;
      if (typeof c === "string" || typeof c === "number") {
        node.textContent = (node.textContent || "") + String(c);
        return c;
      }
      node.children.push(c);
      return c;
    },
    replaceChildren(...items) {
      node.children = [];
      node.textContent = "";
      for (const it of items.flat()) node.appendChild(it);
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== "object") return;
        if (sel.startsWith(".") && n.classList && n.classList.contains(sel.slice(1))) out.push(n);
        (n.children || []).forEach(walk);
      };
      walk(node);
      return out;
    },
    querySelector(sel) { return node.querySelectorAll(sel)[0] || null; },
    textContent: "",
  };
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "class" || k === "style") continue;
    node[k] = v;
  }
  for (const ch of children.flat()) node.appendChild(ch);
  return node;
}

const byId = {
  ekOkCnt: makeEl("span", { id: "ekOkCnt" }),
  ekNgCnt: makeEl("span", { id: "ekNgCnt" }),
  ekExplainBox: makeEl("div", { id: "ekExplainBox" }),
  ekStageWrap: makeEl("div", { id: "ekStageWrap" }),
  ekPlayBody: makeEl("div", { id: "ekPlayBody" }),
  btnEkNext: makeEl("button", { id: "btnEkNext" }),
};

const ctx = vm.createContext({
  window: { __EIGO_FLOW_READONLY__: false },
  document: { getElementById: (id) => byId[id] || null },
  setTimeout: () => 0,
  clearTimeout: () => {},
  Date, Math, Array, Object, String, Number, Boolean, RegExp, Set, console,
});
ctx.window.document = ctx.document;
vm.runInContext(load("js/eiken/eiken-answer-recorder.js"), ctx);

const state = { targetGrade: "3", eikenSolved: {}, eikenWeak: {}, slowMasterMap: {}, fsrs: {} };
const app = {
  EK: { kind: "part", partKey: "vocab", grade: "3", idx: 0, ok: 0, ng: 0, missed: [], queue: [{ id: "q1" }, { id: "q2" }, { id: "q3" }, { id: "q4" }] },
  DATA: { settings: { sound: false, silentMode: true } },
  getLocalDateStr: () => "2026-12-19",
  KUMON_UNITS: [],
  $: (id) => byId[id] || null,
  el: makeEl,
  saveData: () => {},
  sfx: { ok: () => {}, nudge: () => {}, tap: () => {} },
  soundAllowed: () => false,
  speakNow: () => {},
  applySettingsUI: () => {},
  renderHome: () => {},
  kmState: () => state,
  kmRecordMistakeLog: () => {},
  recordStudyActivity: () => {},
  p104RecordFsrs: () => ({}),
  p116VerifyReadAloudMatch: () => {},
  p106BuildLeechRescueBox: () => null,
  kmRecordSrs: () => {},
  p111OpenReadAndLookUpModal: () => {},
  p111OpenSentenceDictationModal: () => {},
  p108BuildHiddenCoreBox: () => null,
  stopEikenTimer: () => {},
  ekWeakMap: () => state.eikenWeak,
  updateEikenHomeBadge: () => {},
  p90ShuffleChoiceQueue: (arr) => arr,
  p98GetStdTimeMs: () => 12000,
  p102OpenPronLabModal: () => {},
  p101CalcReadLimitSec: () => 15,
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  k13RecordReadingAction: () => {},
  k13EvaluateReadingClear: () => ({}),
  k13BuildStepBadgeRow: () => makeEl("div"),
  loadEikenQuestion: () => {},
  finishEikenSession: () => {},
  p41ScoreOfficial16: () => ({}),
};

const recorder = ctx.window.EigoFlowEikenAnswerRecorder.create(app, {
  buildEikenMistakeLogEntry: () => ({}),
  countGradeEikenWeak: (wm) => Object.values(wm || {}).filter((v) => v > 0).length,
  buildPostAnswerSpeakLines: () => [],
  ekFindRelatedUnit: () => ({ id: "u3_2", title: "Unit 3-2：比較級" }),
  p67LaunchConfetti: () => {},
  p67RecordConquered: () => 1,
  p315BuildListeningQuestionBanner: () => null,
});

const item1 = { id: "v3_1", _part: "vocab", q: "A is ___ than B.", opts: ["taller", "tall", "tallest", "more tall"], ans: 0, exp: "than があるので比較級。" };

// 1. First correct answer -> concrete grammar praise + saved-record assurance
recorder.recordEikenAnswerBase(item1, true, item1.exp, "taller");
const praise1 = byId.ekExplainBox.querySelector(".p586-praise-chip");
const saved1 = byId.ekExplainBox.querySelector(".p586-ok-saved-notice");
assert.ok(praise1 && praise1.textContent.includes("比較級") && praise1.textContent.includes("バッチリ分かった"), `Expected concrete praise, got: ${praise1 && praise1.textContent}`);
assert.ok(saved1 && saved1.textContent.includes("正解を記録しました") && saved1.textContent.includes("累計マスター 1問"), `Expected saved assurance, got: ${saved1 && saved1.textContent}`);
assert.ok(app.EK._p586MasteredPoints.includes("比較級"), "Mastered points must track 比較級");

// 2. Three-in-a-row streak -> streak praise
recorder.recordEikenAnswerBase({ ...item1, id: "v3_2" }, true, item1.exp, "taller");
recorder.recordEikenAnswerBase({ ...item1, id: "v3_3" }, true, item1.exp, "taller");
const praise3 = byId.ekExplainBox.querySelector(".p586-praise-chip");
assert.ok(praise3 && praise3.textContent.includes("3問連続正解"), `Expected 3-streak praise, got: ${praise3 && praise3.textContent}`);

// 3. Conquering a previously missed weak item -> conquer praise
state.eikenWeak["v3_4"] = 1;
recorder.recordEikenAnswerBase({ ...item1, id: "v3_4" }, true, item1.exp, "taller");
const praiseConq = byId.ekExplainBox.querySelector(".p586-praise-chip");
assert.ok(praiseConq && praiseConq.textContent.includes("前に間違えた") && praiseConq.textContent.includes("克服"), `Expected conquer praise, got: ${praiseConq && praiseConq.textContent}`);

// 4. Readonly mode -> clarifies not saved
ctx.window.__EIGO_FLOW_READONLY__ = true;
recorder.recordEikenAnswerBase({ ...item1, id: "v3_5" }, true, item1.exp, "taller");
const savedRo = byId.ekExplainBox.querySelector(".p586-ok-saved-notice");
assert.ok(savedRo && savedRo.textContent.includes("確認モードのため保存されません"), `Expected readonly notice, got: ${savedRo && savedRo.textContent}`);

// 5. Result screen wiring in app-eiken-finish.js
const finishSrc = load("js/eiken/app-eiken-finish.js");
assert.ok(finishSrc.includes("p586-saved-assurance") && finishSrc.includes("自動保存しました"), "Result screen must show saved-record assurance card");
assert.ok(finishSrc.includes("_p586MasteredPoints") && finishSrc.includes("が身についた！"), "Result screen must highlight concrete mastered points");

console.log("PASS: phase-586 concrete praise (#30) & saved-record assurance (#97) verified");
