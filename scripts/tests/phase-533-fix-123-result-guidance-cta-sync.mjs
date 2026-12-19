import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const coreSrc = fs.readFileSync(path.join(root, "js/eiken/app-eiken-core.js"), "utf8");
const finishSrc = fs.readFileSync(path.join(root, "js/eiken/app-eiken-finish.js"), "utf8");

function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    className: String((attrs && attrs.class) || ""),
    id: String((attrs && attrs.id) || ""),
    hidden: Boolean(attrs && attrs.hidden),
    disabled: Boolean(attrs && attrs.disabled),
    onclick: (attrs && typeof attrs.onclick === "function") ? attrs.onclick : null,
    style: { cssText: String((attrs && attrs.style) || "") },
    attrs: { ...(attrs || {}) },
    dataset: {},
    children: [],
    parentNode: null,
    textContent: "",
    setAttribute(k, v) { node.attrs[k] = String(v); },
    getAttribute(k) { return node.attrs[k] ?? null; },
    classList: {
      add(...cls) {
        const set = new Set(node.className.split(/\s+/).filter(Boolean));
        cls.forEach(c => set.add(c));
        node.className = [...set].join(" ");
      },
      toggle(c, force) {
        const set = new Set(node.className.split(/\s+/).filter(Boolean));
        if (force === undefined ? !set.has(c) : force) set.add(c); else set.delete(c);
        node.className = [...set].join(" ");
      },
      contains(c) {
        return node.className.split(/\s+/).includes(c);
      }
    },
    click() {
      if (!node.disabled && typeof node.onclick === "function") node.onclick();
    },
    appendChild(child) {
      if (child && typeof child === "object") {
        if (child.parentNode && Array.isArray(child.parentNode.children)) {
          child.parentNode.children = child.parentNode.children.filter(x => x !== child);
        }
        child.parentNode = node;
        node.children.push(child);
      } else if (typeof child === "string" && child) {
        node.textContent += child;
      }
      return child;
    },
    prepend(child) {
      if (child && typeof child === "object") {
        child.parentNode = node;
        node.children.unshift(child);
      }
    },
    insertBefore(child, ref) {
      if (!child || typeof child !== "object") return child;
      child.parentNode = node;
      const idx = node.children.indexOf(ref);
      if (idx >= 0) node.children.splice(idx, 0, child);
      else node.children.push(child);
      return child;
    },
    removeChild(child) {
      node.children = node.children.filter(x => x !== child);
      if (child) child.parentNode = null;
    },
    remove() {
      if (node.parentNode) node.parentNode.removeChild(node);
    },
    replaceChildren(...items) { node.children = []; node.textContent = ""; items.forEach(x => node.appendChild(x)); },
    querySelector(sel) {
      const all = node.querySelectorAll(sel);
      return all[0] || null;
    },
    querySelectorAll(sel) {
      const parts = sel.split(",").map(s => s.trim()).filter(Boolean);
      const matchOne = (el, s) => {
        if (s.startsWith(".")) return el.classList.contains(s.slice(1));
        if (s.startsWith("#")) return el.id === s.slice(1);
        if (s.includes(".")) {
          const [t, ...cls] = s.split(".");
          return (!t || el.tagName === t.toUpperCase()) && cls.every(c => el.classList.contains(c));
        }
        return el.tagName === s.toUpperCase();
      };
      const out = [];
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (parts.some(p => matchOne(ch, p))) out.push(ch);
          walk(ch);
        }
      };
      walk(node);
      return out;
    }
  };
  for (const ch of children.flat()) node.appendChild(ch);
  return node;
}

function runFinishScenario({ ok, total, missedCount, kind = "part", readonly = false } = {}) {
  const els = {
    ekStageWrap: makeEl("div", { id: "ekStageWrap" }),
    ekNextStickyBar: makeEl("div", { id: "ekNextStickyBar" }),
    ekResultWrap: makeEl("div", { id: "ekResultWrap", hidden: true }),
    ekResHero: makeEl("div", { id: "ekResHero" }),
    ekResBadge: makeEl("div", { id: "ekResBadge" }),
    ekResScore: makeEl("div", { id: "ekResScore" }),
    ekResMsg: makeEl("p", { id: "ekResMsg" }),
    ekResBreakdown: makeEl("div", { id: "ekResBreakdown", hidden: true }),
    ekResActions: makeEl("div", { id: "ekResActions" })
  };
  els.ekResultWrap.appendChild(els.ekResHero);
  els.ekResultWrap.appendChild(els.ekResBreakdown);
  els.ekResultWrap.appendChild(els.ekResActions);

  let nextPrintCalled = 0;
  let revengeStarted = 0;
  const sandbox = {
    window: {},
    document: { getElementById: (id) => els[id] || null },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    Date, Math, Set, Array, Object, String, Number, Boolean, RegExp, JSON,
    __EIGO_FLOW_READONLY__: readonly,
    p116RunNextPrint: () => { nextPrintCalled++; }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(coreSrc, sandbox, { filename: "js/eiken/app-eiken-core.js" });
  vm.runInNewContext(finishSrc, sandbox, { filename: "js/eiken/app-eiken-finish.js" });

  const missed = Array.from({ length: missedCount }, (_, i) => ({ id: `ev5_${i + 1}`, q: `Q${i + 1}` }));
  const queue = Array.from({ length: total }, (_, i) => ({ id: `ev5_${i + 1}`, _part: "vocab", q: `Q${i + 1}` }));
  const app = {
    $: (id) => els[id] || null,
    el: makeEl,
    DATA: { settings: { sound: true, silentMode: false }, eiken: {} },
    EIKEN_EXAM_DATA: { "5": { vocab: queue, order: [], reading: [], listening: [] } },
    EK: {
      grade: "5",
      kind,
      partKey: "vocab",
      title: "英検5級 短文・会話4択",
      queue,
      idx: total,
      ok,
      ng: total - ok,
      idkCount: 0,
      missed,
      answered: true,
      _p97BaseTotal: total,
      _p116ElapsedList: []
    },
    getLocalDateStr: () => "2026-12-19",
    saveData: () => {},
    sfx: { tap: () => {}, ok: () => {}, fanfare: () => {}, nudge: () => {} },
    soundAllowed: () => true,
    speakNow: () => {},
    speakDialogue: () => {},
    toast: () => {},
    showView: () => {},
    renderHome: () => {},
    renderEikenMenu: () => {},
    kmState: () => ({ targetGrade: "5", audioModeSessions: [], eikenWeak: {}, readingReadAloudDone: {} }),
    kmGetCurrentGrade: () => "5",
    ekWeakMap: () => ({}),
    ekPassedMap: () => ({}),
    p116GetDailyPrintStats: () => ({ done: 1, goal: 10, nextNum: 2, completed: false }),
    p116RecordDailyPrintDone: () => {},
    p116BuildPrintStackBar: () => makeEl("div"),
    p116EvaluateKumonGrade: () => ({ badge: "D", desc: "", bg: "#fff", border: "#ccc", color: "#000" }),
    p116QueueRepeatSet: () => {},
    stopEikenTimer: () => {},
    startEikenGlobalWeakDrill: () => {},
    p68StartMasteryGapScan: () => {},
    p90ShuffleChoiceQueue: (q) => q,
    p101StopOverlap: () => {},
    p101PlayOverlapSequence: () => {},
    k13RecordReadingAction: () => {},
    k13EvaluateReadingClear: () => ({ masterStamped: true, canClear: true }),
    k13BuildStepBadgeRow: () => makeEl("div"),
    p99BuildEPencilPanel: () => makeEl("div"),
    openEikenStage: () => { revengeStarted++; },
    p67LaunchConfetti: () => {},
    p67ComputeGrowthStats: () => ({ gradeStats: { "5": { total: 10, solved: 2 } } }),
    p65IsDraftAnswered: () => false,
    p65OpenMockReviewModal: () => {},
    p92BuildReadingBridgePanel: () => makeEl("div"),
    nsSpeakSlow: () => {},
    p20BuildWrongExplain: () => "",
    p41ScoreOfficial16: () => ({ total: 0 })
  };

  sandbox.EigoFlowEikenCore.create(app);
  const fin = sandbox.EigoFlowEikenFinish.create(app);
  fin.finishEikenSessionBase();

  const primaryBtns = els.ekResActions.querySelectorAll("button.primary");
  const allActionBtns = els.ekResActions.querySelectorAll("button");
  return {
    els,
    primaryBtns,
    allActionBtns,
    msg: els.ekResMsg.textContent,
    badge: els.ekResBadge.textContent,
    getNextPrintCalled: () => nextPrintCalled,
    getRevengeStarted: () => revengeStarted
  };
}

// 1. Exact Issue #123 repro: 2/10 (20%) in readonly mode -> single primary revenge CTA matching guidance
{
  const r = runFinishScenario({ ok: 2, total: 10, missedCount: 8, kind: "part", readonly: true });
  assert.equal(r.primaryBtns.length, 1, "Result screen must have strictly 1 primary CTA");
  assert.ok(r.primaryBtns[0].classList.contains("p614-revenge-primary-btn"), "2/10 primary CTA must be revenge button");
  assert.ok(r.msg.includes("ミスした8問だけリベンジする"), "Guidance message must match the actual revenge primary CTA");
  assert.ok(!r.msg.includes("本線に進みます"), "Guidance must not promise an unavailable mainline button");
  r.primaryBtns[0].click();
  assert.equal(r.getRevengeStarted(), 1, "Clicking primary revenge CTA must launch revenge stage");
}

// 2. Score < 60 with 0 missed items -> guidance & primary CTA both point to mainline next print
{
  const r = runFinishScenario({ ok: 0, total: 10, missedCount: 0, kind: "part", readonly: false });
  assert.equal(r.primaryBtns.length, 1, "Must have strictly 1 primary CTA");
  assert.ok(r.primaryBtns[0].classList.contains("p116-next-print-btn"), "Primary CTA must be nextPrintBtn when missed=0");
  assert.ok(r.msg.includes("次のプリントへ進む"), "Guidance must match nextPrintBtn when missed=0");
  assert.ok(!r.badge.includes("0問"), "Badge must never tell learner to review 0 missed questions");
  r.primaryBtns[0].click();
  assert.equal(r.getNextPrintCalled(), 1, "Clicking primary mainline CTA must call p116RunNextPrint");
}

// 3. gap_scan < 60 with misses -> primary CTA is nextPrintBtn and guidance matches it
{
  const r = runFinishScenario({ ok: 2, total: 10, missedCount: 8, kind: "gap_scan", readonly: false });
  assert.equal(r.primaryBtns.length, 1, "gap_scan must have strictly 1 primary CTA");
  assert.ok(r.primaryBtns[0].classList.contains("p116-next-print-btn"), "gap_scan primary CTA must be nextPrintBtn");
  assert.ok(r.msg.includes("次のプリントへ進む"), "gap_scan guidance must match nextPrintBtn");
  r.primaryBtns[0].click();
  assert.equal(r.getNextPrintCalled(), 1, "Clicking primary CTA must advance to mainline");
}

// 4. Score >= 60 (e.g. 8/10) with misses -> primary CTA is revenge and guidance matches it
{
  const r = runFinishScenario({ ok: 8, total: 10, missedCount: 2, kind: "part", readonly: false });
  assert.equal(r.primaryBtns.length, 1, "8/10 must have strictly 1 primary CTA");
  assert.ok(r.primaryBtns[0].classList.contains("p614-revenge-primary-btn"), "8/10 with misses primary CTA must be revenge");
  assert.ok(r.msg.includes("ミスした2問だけリベンジする"), "8/10 guidance must match revenge CTA");
}

// 5. Perfect 10/10 -> primary CTA is mainline nextPrintBtn with data-rec-badge="★ おすすめ本線"
{
  const r = runFinishScenario({ ok: 10, total: 10, missedCount: 0, kind: "part", readonly: false });
  assert.equal(r.primaryBtns.length, 1, "Perfect score must have strictly 1 primary CTA");
  assert.ok(r.primaryBtns[0].classList.contains("p116-next-print-btn"), "Perfect score primary CTA must be nextPrintBtn");
  assert.equal(r.primaryBtns[0].attrs["data-rec-badge"], "★ おすすめ", "Result nextPrintBtn must carry learner-friendly ★ おすすめ badge (no おすすめ本線 jargon)");
}

console.log("PASS: phase-533-fix-123-result-guidance-cta-sync");
