#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

// Version check (sw/app match && >= 454)
const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 454, `expected version >= 454, got v${swVer}`);

function makeEl(tag, attrs = {}, ...kids) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    className: attrs.class || "",
    id: attrs.id || "",
    style: { cssText: attrs.style || "" },
    dataset: {},
    hidden: false,
    children: [],
    textContent: "",
    appendChild(c) {
      if (!c) return c;
      if (typeof c === "string") {
        this.textContent += c;
        return c;
      }
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    replaceChildren(...items) {
      this.children = [];
      this.textContent = "";
      for (const it of items.flat()) {
        if (!it) continue;
        if (typeof it === "string") this.textContent += it;
        else this.appendChild(it);
      }
    },
    querySelector(sel) {
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (cls && String(ch.className || "").split(/\s+/).includes(cls)) return ch;
          const sub = walk(ch);
          if (sub) return sub;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll() { return []; },
    getAttribute() { return null; },
    addEventListener() {},
    focus() {}
  };
  for (const k of kids.flat()) {
    if (k == null || k === false) continue;
    if (typeof k === "string" || typeof k === "number") node.textContent += String(k);
    else node.appendChild(k);
  }
  return node;
}

function runScenario({ hadSlowBefore, elapsedMs }) {
  const exBox = makeEl("div", { id: "ekExplainBox" });
  const nextBar = makeEl("div", { id: "ekNextStickyBar" });
  const nextBtn = makeEl("button", { id: "ekNextBtn" });
  const domMap = {
    ekExplainBox: exBox,
    ekNextStickyBar: nextBar,
    ekNextBtn: nextBtn,
    ekPlayBody: makeEl("div", { id: "ekPlayBody" })
  };
  const ks = {
    slowMasterMap: hadSlowBefore ? { q_49: { ms: 25000, stdMs: 12000, part: "vocab", grade: "3" } } : {},
    eikenWeak: {},
    eikenSolved: {}
  };
  const app = {
    EK: {
      grade: "3",
      partKey: "vocab",
      kind: "part",
      idx: 0,
      ok: 0,
      ng: 0,
      missed: [],
      queue: [{ id: "q_49", _part: "vocab", q: "She ( ) tennis.", opts: ["plays", "play", "playing", "played"], ans: 0, exp: "三単現のsが必要。" }],
      _p98QStartAt: Date.now() - elapsedMs,
      _p97InRevenge: false
    },
    getLocalDateStr: () => "2026-12-19",
    KUMON_UNITS: [],
    $: (id) => domMap[id] || makeEl("div", { id }),
    el: makeEl,
    saveData: () => {},
    sfx: { ok: () => {}, ng: () => {}, tap: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    applySettingsUI: () => {},
    renderHome: () => {},
    kmState: () => ks,
    kmRecordMistakeLog: () => {},
    recordStudyActivity: () => {},
    p104RecordFsrs: () => ({ nextDays: 6, stability: 7, ratingLabel: "即答マスター" }),
    p116VerifyReadAloudMatch: () => false,
    p106BuildLeechRescueBox: () => null,
    kmRecordSrs: () => {},
    p111OpenReadAndLookUpModal: () => {},
    p111OpenSentenceDictationModal: () => {},
    p108BuildHiddenCoreBox: () => null,
    stopEikenTimer: () => {},
    ekWeakMap: () => ks.eikenWeak,
    updateEikenHomeBadge: () => {},
    p90ShuffleChoiceQueue: (arr) => arr,
    p98GetStdTimeMs: () => 12000,
    p102OpenPronLabModal: () => {},
    p101CalcReadLimitSec: () => 60,
    p101StopOverlap: () => {},
    p101PlayOverlapSequence: () => {},
    k13RecordReadingAction: () => {},
    k13EvaluateReadingClear: () => ({}),
    k13BuildStepBadgeRow: () => null,
    loadEikenQuestion: () => {},
    finishEikenSession: () => {},
    p41ScoreOfficial16: () => ({})
  };
  const deps = {
    buildEikenMistakeLogEntry: () => ({}),
    countGradeEikenWeak: () => 0,
    buildPostAnswerSpeakLines: () => [],
    ekFindRelatedUnit: () => "",
    p67LaunchConfetti: () => {},
    p67RecordConquered: () => 0,
    p315BuildListeningQuestionBanner: () => null
  };
  const ctx = {
    console, Date, Math, Array, Object, String, Number, Boolean, RegExp, Set,
    setTimeout: () => 0,
    clearTimeout: () => {},
    document: {
      getElementById: (id) => domMap[id] || null,
      body: null,
      documentElement: null
    },
    window: null
  };
  ctx.window = ctx;

  vm.runInNewContext(read("js/core/answer-feedback.js"), ctx, { filename: "js/core/answer-feedback.js" });
  vm.runInNewContext(read("js/eiken/eiken-answer-recorder.js"), ctx, { filename: "js/eiken/eiken-answer-recorder.js" });

  const recorder = ctx.EigoFlowEikenAnswerRecorder.create(app, deps);
  const item = app.EK.queue[0];
  recorder.recordEikenAnswerBase(item, true, item.exp, "plays");
  ctx.EigoFlowAnswerFeedback.refineAnswerFeedback(Date.now() + 100);
  return exBox;
}

// Case 1: Previously slow item answered fast -> single merged heading, no separate speed badge
{
  const box = runScenario({ hadSlowBefore: true, elapsedMs: 4000 });
  const heading = box.querySelector(".p268-result-heading");
  assert.ok(heading, "heading must exist");
  assert.match(heading.textContent, /^⭕ ⚡ \d+秒・スラスラ正解！$/, "fast correct heading must merge ⭕ and ⚡ X秒・スラスラ正解！");

  const speedNodes = box.children.filter((n) => !n.hidden && /スラスラ正解/.test(n.textContent || ""));
  assert.equal(speedNodes.length, 1, "スラスラ正解 must appear exactly once (merged into heading, no duplicate badge)");

  const correctNodes = box.children.filter((n) => !n.hidden && /正解！/.test(n.textContent || ""));
  assert.equal(correctNodes.length, 1, "正解！ must appear only once in #ekExplainBox");
}

// Case 2: Normal fast first-time correct -> standard ⭕ 正解！ heading
{
  const box = runScenario({ hadSlowBefore: false, elapsedMs: 4000 });
  const heading = box.querySelector(".p268-result-heading");
  assert.equal(heading.textContent, "⭕ 正解！", "normal correct heading must remain ⭕ 正解！");
}

console.log("PASS: phase-512-fix-49-merge-fast-correct-badge");
