import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// 1. index.html places primary actions directly below score hero and above breakdown/weak-review lists
const html = read("index.html");
const ekHeroIdx = html.indexOf("id=\"ekResHero\"");
const ekActsIdx = html.indexOf("id=\"ekResActions\"");
const ekBdIdx = html.indexOf("id=\"ekResBreakdown\"");
assert.ok(ekHeroIdx > 0 && ekActsIdx > ekHeroIdx && ekBdIdx > ekActsIdx, "#ekResActions must appear directly after #ekResHero and before #ekResBreakdown");

const kmHeroIdx = html.indexOf("id=\"kmResHero\"");
const kmActsIdx = html.indexOf("id=\"kmResActions\"");
const kmWeakIdx = html.indexOf("id=\"kmWeakReviewWrap\"");
assert.ok(kmHeroIdx > 0 && kmActsIdx > kmHeroIdx && kmWeakIdx > kmActsIdx, "#kmResActions must appear directly after #kmResHero and before #kmWeakReviewWrap");

// 2. Behavioral VM test: finishEikenSessionBase wraps mock review sheet in collapsed <details> with NO competing primary button
const finJs = read("js/eiken/app-eiken-finish.js");
function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const classes = new Set(String(attrs.class || "").split(/\s+/).filter(Boolean));
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || "",
    hidden: Boolean(attrs.hidden),
    open: Boolean(attrs.open),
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
  };
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const dom = {
  ekStageWrap: makeEl("div", { id: "ekStageWrap" }),
  ekNextStickyBar: makeEl("div", { id: "ekNextStickyBar" }),
  ekResultWrap: makeEl("div", { id: "ekResultWrap", hidden: true }),
  ekResHero: makeEl("div", { id: "ekResHero" }),
  ekResBadge: makeEl("div", { id: "ekResBadge" }),
  ekResScore: makeEl("div", { id: "ekResScore" }),
  ekResMsg: makeEl("p", { id: "ekResMsg" }),
  ekResBreakdown: makeEl("div", { id: "ekResBreakdown", hidden: true }),
  ekResActions: makeEl("div", { id: "ekResActions" }),
};

const ctx = {
  window: {},
  document: { getElementById: (id) => dom[id] || null },
  localStorage: { getItem: () => null, setItem: () => {} },
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp,
};
ctx.window = ctx;
ctx.window._p259 = { clearPartResume: () => {}, renderResultActions: () => {} };
vm.runInNewContext(finJs, ctx);

const ks = { eikenPassed: {}, eikenMockBest: {}, audioModeSessions: [], dailySilentHistory: {} };
const app = {
  DATA: { settings: { sound: false } },
  EK: {
    kind: "mock",
    grade: "3",
    queue: [{ id: "q1", _part: "vocab" }],
    idx: 1,
    ok: 0,
    ng: 1,
    missed: [{ id: "q1" }],
    reviewLog: [{ num: 1, part: "vocab", isOk: false, flagged: false, userAnsText: "a", correctAnsText: "b", qText: "test", expText: "exp" }],
    partStats: { vocab: { ok: 0, tot: 1 } },
  },
  getLocalDateStr: () => "2026-12-19",
  $: (id) => (dom[id] || (dom[id] = makeEl("div", { id }))),
  el: makeEl,
  saveData: () => {},
  sfx: { ok: () => {}, fanfare: () => {}, tap: () => {}, nudge: () => {} },
  soundAllowed: () => false,
  speakNow: () => {},
  speakDialogue: () => {},
  toast: () => {},
  showView: () => {},
  renderHome: () => {},
  kmState: () => ks,
  kmGetCurrentGrade: () => "3",
  p116GetDailyPrintStats: () => ({ done: 1, goal: 5, completed: false }),
  p116RecordDailyPrintDone: () => ({ done: 1, goal: 5, completed: false }),
  p116BuildPrintStackBar: () => makeEl("div"),
  p116EvaluateKumonGrade: () => null,
  p116QueueRepeatSet: () => {},
  stopEikenTimer: () => {},
  ekPassedMap: () => ({}),
  startEikenGlobalWeakDrill: () => {},
  p68StartMasteryGapScan: () => {},
  p90ShuffleChoiceQueue: (q) => q,
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  k13RecordReadingAction: () => {},
  k13EvaluateReadingClear: () => null,
  k13BuildStepBadgeRow: () => null,
  p99BuildEPencilPanel: () => null,
  openEikenStage: () => {},
  p67LaunchConfetti: () => {},
  p67ComputeGrowthStats: () => ({ gradeStats: {} }),
  p65IsDraftAnswered: () => false,
  p65OpenMockReviewModal: () => {},
  p92BuildReadingBridgePanel: () => null,
  nsSpeakSlow: () => {},
  p20BuildWrongExplain: () => "",
  p41ScoreOfficial16: () => ({ total: 0 }),
};

const mod = ctx.EigoFlowEikenFinish.create(app);
mod.finishEikenSessionBase();

const sheetDetails = dom.ekResBreakdown.querySelector(".p545-mock-review-details");
assert.ok(sheetDetails, "mock review sheet must be wrapped inside .p545-mock-review-details");
assert.equal(sheetDetails.tagName, "DETAILS", "mock review wrapper must be a <details> element");
assert.equal(sheetDetails.open, false, "mock review details must be collapsed by default");
const revBtn = sheetDetails.querySelector(".p68-revenge-btn");
assert.ok(revBtn, "collapsed mock review sheet keeps secondary revenge action");
assert.equal(revBtn.classList.contains("primary"), false, "sheet revenge button must NOT be a competing primary CTA");

// 3. CSS & Version parity & size cap
const css = read("css/styles.css");
assert.ok(css.includes(".p545-mock-review-details"), "CSS must style .p545-mock-review-details");
const swVer = read("sw.js").match(/CACHE_NAME\s*=\s*\x27eigo-flow-v(\d+)\x27/)?.[1];
const appVer = read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/)?.[1];
assert.equal(swVer, appVer);
assert.ok(Number(swVer) >= 486);
const finBytes = fs.statSync(path.join(root, "js/eiken/app-eiken-finish.js")).size;
assert.ok(finBytes < 81920, `app-eiken-finish.js must stay < 80 KiB (got ${finBytes} B)`);

console.log(`PASS: phase-545-fix-73-result-primary-cta-firstview (v${swVer}, finish=${finBytes}B, first-view CTA & collapsed sheet OK)`);
