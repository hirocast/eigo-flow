import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const recJs = read("js/eiken/eiken-answer-recorder.js");
const css = read("css/styles.css");

function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const classes = new Set(String(attrs.class || "").split(/\s+/).filter(Boolean));
  const listeners = {};
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || "",
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    open: Boolean(attrs.open),
    value: "",
    dataset: {},
    style: {},
    textContent: "",
    children: [],
    parentNode: null,
    classList: {
      add: (...cs) => cs.forEach((c) => classes.add(c)),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      contains: (c) => classes.has(c),
      toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)),
    },
    get className() { return [...classes].join(" "); },
    set className(v) { classes.clear(); String(v || "").split(/\s+/).filter(Boolean).forEach((c) => classes.add(c)); },
    setAttribute(k, v) { if (k.startsWith("data-")) this.dataset[k.slice(5)] = String(v); else this[k] = v; },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    dispatch(ev) { (listeners[ev] || []).forEach((fn) => fn()); },
    appendChild(c) { if (c && typeof c === "object") { c.parentNode = this; this.children.push(c); } else if (c != null) { this.textContent += String(c); } return c; },
    append(...xs) { xs.forEach((x) => this.appendChild(x)); },
    replaceChildren(...xs) { this.children = []; this.textContent = ""; xs.forEach((x) => this.appendChild(x)); },
    querySelector(sel) {
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (cls && c.classList && c.classList.contains(cls)) return c;
          const f = walk(c);
          if (f) return f;
        }
        return null;
      };
      return walk(this);
    },
    focus() { this._focused = true; },
  };
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const dom = {
  ekExplainBox: makeEl("div", { id: "ekExplainBox", hidden: true }),
  ekStageWrap: makeEl("div", { id: "ekStageWrap" }),
  ekNextStickyBar: makeEl("div", { id: "ekNextStickyBar", hidden: true }),
  btnEkNext: makeEl("button", { id: "btnEkNext", hidden: true }),
  ekOkCnt: makeEl("span", { id: "ekOkCnt" }),
  ekNgCnt: makeEl("span", { id: "ekNgCnt" }),
};

const ctx = {
  window: {},
  document: { getElementById: (id) => dom[id] || null },
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout: () => 0,
  clearTimeout: () => {},
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp,
};
ctx.window = ctx;
vm.runInNewContext(recJs, ctx);

const ks = { eikenSolved: {}, eikenWeak: {}, eikenPassed: {}, mistakeLog: [], weak: {}, scanned: {}, passed: {}, provisional: {} };
const app = {
  DATA: { settings: { sound: false } },
  EK: { kind: "part", partKey: "vocab", grade: "3", queue: [{ id: "v1", _part: "vocab" }], idx: 0, ok: 0, ng: 0, missed: [], partStats: { vocab: { ok: 0, tot: 0 } } },
  getLocalDateStr: () => "2026-12-19",
  KUMON_UNITS: [{ id: "u3_1", title: "Unit 3-1：現在完了" }],
  $: (id) => (dom[id] || (dom[id] = makeEl("div", { id }))),
  el: makeEl,
  saveData: () => {},
  sfx: { ok: () => {}, ng: () => {}, tap: () => {}, nudge: () => {} },
  soundAllowed: () => false,
  speakNow: () => {},
  applySettingsUI: () => {},
  renderHome: () => {},
  kmState: () => ks,
  kmRecordMistakeLog: () => {},
  recordStudyActivity: () => {},
  p104RecordFsrs: () => ({ nextDays: 1 }),
  p116VerifyReadAloudMatch: () => false,
  p106BuildLeechRescueBox: () => null,
  kmRecordSrs: () => {},
  p111OpenReadAndLookUpModal: () => {},
  p111OpenSentenceDictationModal: () => {},
  p108BuildHiddenCoreBox: () => null,
  stopEikenTimer: () => {},
  ekWeakMap: () => ks.eikenWeak,
  updateEikenHomeBadge: () => {},
  p90ShuffleChoiceQueue: (q) => q,
  p98GetStdTimeMs: () => 15000,
  p102OpenPronLabModal: () => {},
  p101CalcReadLimitSec: () => 30,
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  k13RecordReadingAction: () => {},
  k13EvaluateReadingClear: () => null,
  k13BuildStepBadgeRow: () => null,
  loadEikenQuestion: () => {},
  finishEikenSession: () => {},
  p41ScoreOfficial16: () => ({ total: 0 }),
};

const deps = {
  buildEikenMistakeLogEntry: () => ({}),
  countGradeEikenWeak: () => 1,
  buildPostAnswerSpeakLines: () => [],
  ekFindRelatedUnit: () => ({ id: "u3_1", title: "Unit 3-1：現在完了", grammar: [["g_key_1", "en", "ja"]] }),
  p67LaunchConfetti: () => {},
  p67RecordConquered: () => 0,
  p315BuildListeningQuestionBanner: () => null,
};

const rec = ctx.EigoFlowEikenAnswerRecorder.create(app, deps);
const item = { id: "v1", _part: "vocab", q: "I have (   ) to Kyoto.", opts: ["go", "been", "went", "going"], ans: 1, exp: "have been to で〜へ行ったことがある。" };

// Wrong answer: notices consolidated into a single .p547-meta-notice-row strip + collapsed optional typing + Next CTA ready
rec.recordEikenAnswerBase(item, false, item.exp, "went");
const metaRow = dom.ekExplainBox.querySelector(".p547-meta-notice-row");
assert.ok(metaRow, "post-answer notices/badges must be consolidated inside .p547-meta-notice-row");
assert.ok(metaRow.querySelector(".p222-review-link-notice"), "grammar link notice must sit inside single meta strip");
assert.ok(metaRow.querySelector(".p217-saved-notice"), "saved notice must sit inside single meta strip");

const lockDetails = dom.ekExplainBox.querySelector(".p122-lockin-details");
assert.ok(lockDetails, "wrong answer includes optional typing inside collapsed details");
assert.equal(lockDetails.open, false, "optional typing must be collapsed by default");
const inp = lockDetails.querySelector(".ek-lockin-input");
inp.value = "been";
inp.dispatch("input");
assert.equal(dom.btnEkNext.classList.contains("p547-next-ready"), true, "completing optional typing highlights Next CTA");

// Correct answer: NO typing box at all
rec.recordEikenAnswerBase(item, true, item.exp, "been");
assert.equal(dom.ekExplainBox.querySelector(".p122-lockin-details"), null, "correct answer must not render typing box");

// CSS & version parity
assert.ok(css.includes(".p547-meta-notice-row"), "CSS must style .p547-meta-notice-row");
const swVer = read("sw.js").match(/CACHE_NAME\s*=\s*\x27eigo-flow-v(\d+)\x27/)?.[1];
const appVer = read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/)?.[1];
assert.equal(swVer, appVer);
assert.ok(Number(swVer) >= 488);

console.log(`PASS: phase-547-fix-69-vocab-post-answer-oneway (v${swVer}, single meta strip + gated typing OK)`);
