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
assert.ok(swVer >= 459, `expected version >= 459, got v${swVer}`);

function makeEl(tag, attrs = {}, ...kids) {
  const clsSet = new Set(String((attrs && attrs.class) || "").split(/\s+/).filter(Boolean));
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    get className() { return [...clsSet].join(" "); },
    set className(v) { clsSet.clear(); String(v || "").split(/\s+/).filter(Boolean).forEach((c) => clsSet.add(c)); },
    classList: {
      add: (c) => clsSet.add(c),
      remove: (c) => clsSet.delete(c),
      toggle: (c, f) => (f === undefined ? (clsSet.has(c) ? clsSet.delete(c) : clsSet.add(c)) : (f ? clsSet.add(c) : clsSet.delete(c))),
      contains: (c) => clsSet.has(c)
    },
    id: (attrs && attrs.id) || "",
    style: { cssText: (attrs && attrs.style) || "" },
    dataset: {},
    hidden: Boolean(attrs && attrs.hidden),
    open: Boolean(attrs && attrs.open),
    disabled: Boolean(attrs && attrs.disabled),
    onclick: (attrs && attrs.onclick) || null,
    children: [],
    textContent: "",
    appendChild(c) {
      if (!c) return c;
      if (typeof c === "string" || typeof c === "number") { this.textContent += String(c); return c; }
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    append(...items) {
      for (const it of items.flat()) {
        if (it == null || it === false) continue;
        this.appendChild(it);
      }
    },
    replaceChildren(...items) {
      this.children = [];
      this.textContent = "";
      this.append(...items);
    },
    setAttribute() {},
    getAttribute() { return null; },
    addEventListener() {},
    remove() {},
    focus() {},
    querySelector(sel) {
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (cls && ch.classList && ch.classList.contains(cls)) return ch;
          const sub = walk(ch);
          if (sub) return sub;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (cls && ch.classList && ch.classList.contains(cls)) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    }
  };
  node.append(...kids);
  return node;
}

const container = makeEl("div", { id: "diagContainer" });
const ks = { targetGrade: "3" };
const store = {};
const sampleQs = [
  { id: "dq1", grade: "5", level: 1, skill: "vocab", q: "I ( ) a student.", opts: ["am", "is", "are", "be"], ans: 0, explain: "I には am。" },
  { id: "dq2", grade: "4", level: 2, skill: "grammar", q: "She ( ) tennis yesterday.", opts: ["play", "played", "plays", "playing"], ans: 1, explain: "yesterday なので過去形。" }
];

const ctx = {
  console, Date, Math, Array, Object, String, Number, Boolean, RegExp, Set, JSON,
  setTimeout: (fn) => { if (typeof fn === "function") fn(); return 0; },
  clearTimeout: () => {},
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  document: {
    body: makeEl("body"),
    documentElement: makeEl("html"),
    createElement: (tag) => makeEl(tag),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {}
  },
  EigoFlowPlacement: {
    TOTAL_QUESTIONS: 2,
    GRADES: ["5", "4", "3"],
    GRADE_ORDER: ["5", "4", "3"],
    SKILLS: ["vocab", "grammar"],
    SKILL_LABELS: { vocab: "単語", grammar: "文法" },
    QUESTIONS: sampleQs,
    buildSessionPool: () => sampleQs,
    pickNextQuestion: (history, _est, pool) => pool.find((q) => !history.some((h) => h.id === q.id)) || null,
    updateEstimate: (est) => est,
    evaluateResult: (history) => ({
      headline: "英検4級スタートがおすすめ",
      correctCount: history.filter((h) => h.ok).length,
      total: history.length,
      accuracyPct: Math.round((history.filter((h) => h.ok).length / history.length) * 100),
      recGrade: "4",
      advice: "基礎を固めながら進めましょう。",
      gradeStats: { "5": { ok: 0, total: 1, pct: 0 }, "4": { ok: 1, total: 1, pct: 100 }, "3": { ok: 0, total: 0, pct: 0 } },
      skillStats: { vocab: { label: "単語", ok: 0, total: 1, pct: 0 }, grammar: { label: "文法", ok: 1, total: 1, pct: 100 } }
    }),
    applyRecommendation: () => ({ appliedParts: ["目標級反映", "おすすめ更新"] })
  },
  window: null
};
ctx.window = ctx;

vm.runInNewContext(read("js/step/diag-runner.js"), ctx, { filename: "js/step/diag-runner.js" });

const app = {
  DATA: { settings: { homeTargetGrade: "3" } },
  $: () => null,
  el: makeEl,
  getLocalDateStr: () => "2026-12-19",
  todayKey: () => "2026-12-19",
  getTodayStr: () => "2026-12-19",
  sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
  saveData: () => {},
  soundAllowed: () => false,
  speakNow: () => {},
  requestSpeak: () => {},
  toast: () => {},
  showView: () => {},
  kmState: () => ks,
  kmIsUnitMastered: () => false,
  kmGoalProgress: () => ({}),
  kmSyllabifyWord: (w) => w,
  KUMON_UNITS: [],
  sanitizeProfile: () => {},
  loadG5VocabDrillItem: () => {},
  selectTargetGrade: () => {},
  startKumonStage: () => {},
  openEikenStage: () => {},
  openKotobaFlow: () => {},
  ekWeakMap: () => ({}),
  startPlay: () => {},
  updateTodayBestCard: () => {},
  ALL_MISSIONS: []
};

const runner = ctx.EigoFlowDiagRunner.create(app, { P9_DIAG_QS: sampleQs });
runner.p9LaunchDiag(container, { skipIntro: true, totalQ: 2 });

// 1. Before answering Q1: flag button must be hidden
const flagBtn1 = container.querySelector(".p87-flag-btn");
assert.ok(flagBtn1, "flag button must exist");
assert.equal(flagBtn1.hidden, true, "flag button must be hidden before answering");

// Answer Q1 wrong (option index 1 = "is")
const optGrid1 = container.querySelector(".p9-diag-opts");
optGrid1.children[1].onclick();
assert.equal(flagBtn1.hidden, false, "flag button must appear after answering");

// Go to Q2 and answer correctly (option index 1 = "played")
container.querySelector(".p88-next-btn").onclick();
const optGrid2 = container.querySelector(".p9-diag-opts");
optGrid2.children[1].onclick();

// Open result screen
container.querySelector(".p88-next-btn").onclick();

// 2. Result screen: heading -> primary CTA appear before review box, and review box is collapsed even with a missed item
const resRoot = container.querySelector(".p86-diag-res");
assert.ok(resRoot, "result root must render");
const headIdx = resRoot.children.findIndex((c) => c.classList && c.classList.contains("p86-res-head"));
const ctaIdx = resRoot.children.findIndex((c) => c.classList && c.classList.contains("p214-diag-cta-primary"));
const reviewIdx = resRoot.children.findIndex((c) => c.classList && c.classList.contains("p87-review-box"));
assert.ok(headIdx >= 0 && ctaIdx > headIdx && reviewIdx > ctaIdx, "order must be result heading -> primary CTA -> review accordion");

const reviewBox = resRoot.children[reviewIdx];
assert.equal(reviewBox.open, false, "review accordion (.p87-review-box) must be collapsed initially even when missed items exist");

console.log("PASS: phase-517-fix-77-diag-result-collapse-review");
