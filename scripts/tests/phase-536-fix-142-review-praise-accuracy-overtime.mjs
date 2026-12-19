import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || "",
    className: attrs.class || "",
    hidden: Boolean(attrs.hidden),
    dataset: {},
    style: {},
    textContent: "",
    children: [],
    parentNode: null,
    appendChild(c) {
      if (c && typeof c === "object") { c.parentNode = this; this.children.push(c); }
      else if (c != null) { this.textContent += String(c); }
      return c;
    },
    replaceChildren(...xs) { this.children = []; this.textContent = ""; xs.flat().forEach((x) => { if (x != null) this.appendChild(x); }); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
  };
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

function collectText(node) {
  if (!node) return "";
  return (node.textContent || "") + " " + (node.children || []).map(collectText).join(" ");
}

function runScenario({ partKey, title, elapsedMs, stdMs, sm, wm, fsrs, slowMasterMap }) {
  const explainBox = makeEl("div", { id: "ekExplainBox" });
  const okCnt = makeEl("span", { id: "ekOkCnt" });
  const ngCnt = makeEl("span", { id: "ekNgCnt" });
  const nextBtn = makeEl("button", { id: "btnEkNext" });
  const domMap = { ekExplainBox: explainBox, ekOkCnt: okCnt, ekNgCnt: ngCnt, btnEkNext: nextBtn };
  const ks = {
    eikenSolved: sm || {},
    slowMasterMap: slowMasterMap || {},
    fsrs: fsrs || {},
    weak: {},
    scanned: {},
    passed: {},
    provisional: {},
  };
  const nowTs = 1800000000000;
  const FakeDate = class extends Date {
    constructor(...args) { super(...(args.length ? args : [nowTs])); }
    static now() { return nowTs; }
  };
  const ctx = vm.createContext({
    window: {},
    document: { getElementById: (id) => domMap[id] || null, querySelectorAll: () => [] },
    Date: FakeDate,
    Math, Array, Object, String, Number, Boolean, RegExp, console,
    setTimeout: () => 0,
    clearTimeout: () => {},
  });
  ctx.window = ctx;
  vm.runInContext(load("js/eiken/eiken-answer-recorder.js"), ctx);

  const app = {
    EK: {
      kind: "part",
      grade: "5",
      partKey,
      title,
      queue: [],
      idx: 0,
      ok: 0,
      ng: 0,
      missed: [],
      answered: false,
      _p98QStartAt: nowTs - elapsedMs,
    },
    getLocalDateStr: () => "2026-12-19",
    KUMON_UNITS: [],
    $: (id) => domMap[id] || null,
    el: makeEl,
    saveData: () => {},
    sfx: { ok: () => {}, nudge: () => {}, tap: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    applySettingsUI: () => {},
    renderHome: () => {},
    kmState: () => ks,
    kmRecordMistakeLog: () => {},
    recordStudyActivity: () => {},
    p104RecordFsrs: () => ({ badge: "" }),
    p116VerifyReadAloudMatch: () => {},
    p106BuildLeechRescueBox: () => null,
    kmRecordSrs: () => {},
    p111OpenReadAndLookUpModal: () => {},
    p111OpenSentenceDictationModal: () => {},
    p108BuildHiddenCoreBox: () => null,
    stopEikenTimer: () => {},
    ekWeakMap: () => wm || {},
    updateEikenHomeBadge: () => {},
    p90ShuffleChoiceQueue: (q) => q,
    p98GetStdTimeMs: () => stdMs,
    p102OpenPronLabModal: () => {},
    p101CalcReadLimitSec: () => 20,
    p101StopOverlap: () => {},
    p101PlayOverlapSequence: () => {},
    k13RecordReadingAction: () => {},
    k13EvaluateReadingClear: () => null,
    k13BuildStepBadgeRow: () => null,
    loadEikenQuestion: () => {},
    finishEikenSession: () => {},
    p41ScoreOfficial16: () => {},
  };
  const deps = {
    buildEikenMistakeLogEntry: () => ({}),
    countGradeEikenWeak: () => 0,
    buildPostAnswerSpeakLines: () => [],
    ekFindRelatedUnit: () => ({ id: "k5_3", title: "Unit 5-3：三単現のs" }),
    p67LaunchConfetti: () => {},
    p67RecordConquered: () => 0,
    p315BuildListeningQuestionBanner: () => null,
  };
  const rec = ctx.EigoFlowEikenAnswerRecorder.create(app, deps);
  const item = {
    id: "eo5_7",
    _part: "order",
    full: "Ken studies science hard every day.",
    exp: "Kenは三人称単数なのでstudies。",
  };
  rec.recordEikenAnswerBase(item, true, item.exp, item.full);
  return collectText(explainBox);
}

// 1. Exact repro: 忘れかけ復習, 21s vs 20s target, sm=0 -> must NOT say 初見クリア, must say 思い出せた & あと1秒 & ポイント
const s1 = runScenario({
  partKey: "g5_fsrs_due",
  title: "🧠 英検5級 今日の忘れかけ復習（3問）",
  elapsedMs: 21000,
  stdMs: 20000,
  sm: {},
  wm: {},
  fsrs: { "ek:eo5_7": { reps: 1 } },
});
assert.ok(!s1.includes("初見クリア"), `Review session must NOT say 初見クリア: ${s1}`);
assert.ok(s1.includes("21秒で思い出せた"), `Review session must praise remembering: ${s1}`);
assert.ok(s1.includes("目安20秒まであと1秒"), `Overtime review must show gentle delta: ${s1}`);
assert.ok(s1.includes("ポイント：三単現のs"), `Must include grammar takeaway point: ${s1}`);

// 2. 忘れかけ復習 within target (14s vs 20s) -> praises remembering + within target
const s2 = runScenario({
  partKey: "g5_fsrs_due",
  title: "🧠 英検5級 今日の忘れかけ復習（3問）",
  elapsedMs: 14000,
  stdMs: 20000,
  sm: { eo5_7: 1 },
});
assert.ok(!s2.includes("初見クリア"), `Within-target review must NOT say 初見クリア: ${s2}`);
assert.ok(s2.includes("14秒で思い出せた") && s2.includes("記憶が定着"), `Within-target review must praise retention: ${s2}`);

// 3. Truly first-seen item (normal session, no prior history), 21s vs 20s -> 初見クリア + gentle overtime delta
const s3 = runScenario({
  partKey: "order",
  title: "英検5級 語順整序",
  elapsedMs: 21000,
  stdMs: 20000,
  sm: {},
  wm: {},
  fsrs: {},
});
assert.ok(s3.includes("21秒・初見クリア！"), `Truly first-seen item should show 初見クリア: ${s3}`);
assert.ok(s3.includes("目安20秒まであと1秒"), `First-seen overtime should show gentle delta: ${s3}`);

// 4. Normal session but item already has FSRS history -> NOT 初見クリア
const s4 = runScenario({
  partKey: "order",
  title: "英検5級 語順整序",
  elapsedMs: 23000,
  stdMs: 20000,
  sm: {},
  fsrs: { "ek:eo5_7": { reps: 1 } },
});
assert.ok(!s4.includes("初見クリア"), `Item with FSRS history must NOT say 初見クリア: ${s4}`);
assert.ok(s4.includes("23秒で正解！") && s4.includes("目安20秒まであと3秒"), `Repeat overtime should show gentle delta: ${s4}`);

// 5. answer-feedback.js recognises 🧠 review badge and suppresses duplicate time line
const fbBox = makeEl("div", { id: "ekExplainBox" });
const fbCtx = vm.createContext({ window: {}, document: { getElementById: (id) => (id === "ekExplainBox" ? fbBox : null) }, Date, Math, Array, Object, String, Number, Boolean, RegExp, console });
fbCtx.window = fbCtx;
vm.runInContext(load("js/core/answer-feedback.js"), fbCtx);
const h = makeEl("div", {}, "⭕ 正解！");
const sp = makeEl("div", {}, "🧠 21秒で思い出せた！（目安20秒まであと1秒｜ポイント：三単現のs）");
const fsrsBadge = makeEl("div", {}, "🧠 忘却曲線で定着（即答マスター）: 次回 6日後 / 安定度 7日");
fbBox.appendChild(h);
fbBox.appendChild(sp);
fbBox.appendChild(fsrsBadge);
fbCtx.EigoFlowAnswerFeedback.refineAnswerFeedback(fbBox);
assert.equal(fsrsBadge.hidden, true, "answer-feedback.js must suppress duplicate time line when 🧠 review speed badge exists");

console.log("PASS: phase-536-fix-142-review-praise-accuracy-overtime");
