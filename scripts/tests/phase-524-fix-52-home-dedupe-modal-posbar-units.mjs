import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const numJs = fs.readFileSync(path.join(root, "js/home/numeric-display-unify.js"), "utf8");
const growthJs = fs.readFileSync(path.join(root, "js/fluency/app-fluency-growth.js"), "utf8");

// 1. Growth screen must explain relationship between 枚 / 語 / 問
assert.ok(
  growthJs.includes("p524-unit-legend") && growthJs.includes("1枚＝1セット") && growthJs.includes("単語練習でふれた語数"),
  "Growth chart section must include 1-line unit relationship legend (枚/語/問)"
);

// 2. Behavioral test via VM for Home clear/countdown dedupe and modal position bar injection
function makeNode(tag, attrs = {}, text = "") {
  const map = new Map();
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || "",
    className: attrs.class || "",
    hidden: Boolean(attrs.hidden),
    textContent: text,
    style: {},
    children: [],
    parentNode: null,
    get firstChild() { return this.children[0] || null; },
    get firstElementChild() { return this.children[0] || null; },
    setAttribute(k, v) { map.set(k, String(v)); },
    getAttribute(k) { return map.has(k) ? map.get(k) : null; },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    insertBefore(c, ref) {
      c.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, c);
      else this.children.push(c);
      return c;
    },
    querySelector(sel) {
      const wantCls = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (wantCls && String(c.className || "").split(/\s+/).includes(wantCls)) return c;
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    },
  };
  return node;
}

const ctx = { window: {}, Date, Math, Object, Array, String, Number, Boolean, RegExp, isFinite };
ctx.window = ctx;
vm.runInNewContext(numJs, ctx);
const api = ctx.EigoFlowNumericDisplayUnify;
assert.equal(typeof api.updateGlobalPosBar, "function");
assert.equal(typeof api.injectModalPositionBars, "function");

// 2a. Home dedupe: when gposToday shows 基本目安クリア and gposDays shows 試験まで 28日,
// hero title avoids duplicate 今日の目標クリア and exam chip drops duplicate あと 28日
const heroTitle = makeNode("h1", { class: "p85-hero-title" }, "🎉 今日の目標クリア！");
const viewHome = makeNode("section", { id: "viewHome" });
viewHome.appendChild(heroTitle);
const examChip = makeNode("span", { id: "p280ExamDateChip" }, "📅 1/15 まで あと 28日");
const gposBar = makeNode("div", { id: "globalPosBar" });
const gposStage = makeNode("span", { id: "gposStage" }, "");
const gposToday = makeNode("span", { id: "gposToday" }, "");
const gposOverall = makeNode("span", { id: "gposOverall" }, "");
const gposFill = makeNode("div", { id: "gposBarFill" }, "");
const gposDays = makeNode("span", { id: "gposDays" }, "");

const picModal = makeNode("dialog", { id: "p226PictureVocabDlg", class: "dlg ef-fullscreen-sheet" });
const picInner = makeNode("div", { class: "card" });
picInner.appendChild(makeNode("div", {}, "絵を見て英単語"));
picModal.appendChild(picInner);

const gramModal = makeNode("dialog", { id: "p107CoreLogicDlg", class: "dlg ef-fullscreen-sheet" });
const gramInner = makeNode("div", { class: "card" });
gramInner.appendChild(makeNode("div", {}, "文法図鑑"));
gramModal.appendChild(gramInner);

const byId = {
  viewHome,
  p280ExamDateChip: examChip,
  globalPosBar: gposBar,
  gposStage,
  gposToday,
  gposOverall,
  gposBarFill: gposFill,
  gposDays,
};

const fakeDoc = {
  getElementById: (id) => byId[id] || null,
  createElement: (tag) => makeNode(tag),
  querySelector: () => null,
  querySelectorAll: (sel) => {
    if (sel.includes("p226PictureVocabDlg")) return [picModal, gramModal];
    return [];
  },
};

api.updateGlobalPosBar(fakeDoc, () => ({ done: 13, goal: 5 }), () => ({ overallPct: 27, daysLeft: 28 }));

assert.equal(gposToday.textContent, "✅ 基本目安クリア（今日 13枚）");
assert.equal(heroTitle.textContent, "🎉 今日もおつかれさま！", "Hero title must not duplicate クリア when global pos bar shows 基本目安クリア");
assert.equal(gposDays.textContent, "📅 3級試験まで 28日");
assert.equal(examChip.textContent, "📅 試験日 1/15", "Exam chip must drop duplicate あと 28日 when global pos bar shows 試験まで 28日");

// 2b. Modal position bar injection into Picture Vocab & Grammar Zukan modals
const injected = api.injectModalPositionBars(fakeDoc);
assert.equal(injected, 2, "Must inject position bar into both open learning modals");
const picBar = picModal.querySelector(".p445-modal-posbar");
const gramBar = gramModal.querySelector(".p445-modal-posbar");
assert.ok(picBar && picBar.textContent.includes("全体 約27%") && picBar.textContent.includes("3級試験まで 28日"), "Picture vocab modal must display current position bar");
assert.ok(gramBar && gramBar.textContent.includes("全体 約27%") && gramBar.textContent.includes("3級試験まで 28日"), "Grammar zukan modal must display current position bar");

console.log("PASS: phase-524 home dedupe, modal position bars, and growth unit legend");
