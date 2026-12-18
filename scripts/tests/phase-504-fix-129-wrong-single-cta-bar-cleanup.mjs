// Phase 504 (#129): Wrong answer has a single Next CTA (no 3-way split, no "スキップ") & sticky bar clears on screen transitions
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";

const ROOT = process.cwd();
const load = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function mkEl(id, tag = "div") {
  return {
    id, tagName: tag.toUpperCase(), hidden: false, disabled: false,
    textContent: "", innerHTML: "", className: "", style: { cssText: "" },
    dataset: {}, children: [],
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, toggle() {}, contains(c) { return this._s.has(c); } },
    addEventListener() {}, removeEventListener() {}, focus() {}, select() {}, append(...cs) { cs.forEach(c => { if (c && typeof c === "object") this.appendChild(c); else if (typeof c === "string") this.textContent += c; }); }, prepend(...cs) { cs.forEach(c => { if (c && typeof c === "object") this.appendChild(c); }); },
      appendChild(c) { if (c) { c.parentNode = this; this.children.push(c); } return c; },
    replaceChildren(...cs) { this.children = cs.filter(Boolean); },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((x) => x !== this); },
    setAttribute() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    scrollIntoView() {}, focus() {}
  };
}

const stickyBar = mkEl("ekNextStickyBar");
const btnEkNext = mkEl("btnEkNext", "button");
stickyBar.appendChild(btnEkNext);
const ekExplainBox = mkEl("ekExplainBox");
const ekStageWrap = mkEl("ekStageWrap");
const ekMenuWrap = mkEl("ekMenuWrap");
const ekResultWrap = mkEl("ekResultWrap");
const ekPlayBody = mkEl("ekPlayBody");

const els = {
  ekNextStickyBar: stickyBar, btnEkNext, ekExplainBox, ekStageWrap, ekMenuWrap, ekResultWrap, ekPlayBody,
  ekOkCnt: mkEl("ekOkCnt"), ekNgCnt: mkEl("ekNgCnt"), ekPartBadge: mkEl("ekPartBadge"), ekProgBadge: mkEl("ekProgBadge")
};
const doc = {
  getElementById: (id) => {
    if (els[id]) return els[id];
    for (const ch of stickyBar.children) if (ch.id === id) return ch;
    return null;
  },
  createElement: (tag) => mkEl("", tag),
  querySelector: () => null,
  querySelectorAll: () => [],
  body: mkEl("body")
};

const ctx = { window: {}, globalThis: {}, document: doc, console, Date, Math, setTimeout: () => 0, clearTimeout: () => {} };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(load("js/eiken/eiken-answer-recorder.js"), ctx);

const app = {
  $: (id) => els[id] || (els[id] = mkEl(id)),
  el: (tag, attrs, ...children) => {
    const n = mkEl((attrs && attrs.id) || "", tag);
    if (attrs && attrs.class) n.className = attrs.class;
    for (const c of children) {
      if (typeof c === "string") n.textContent += c;
      else if (c) n.appendChild(c);
    }
    return n;
  },
  sfx: { ok() {}, ng() {}, tap() {}, nudge() {} },
  saveData: () => {},
  getLocalDateStr: () => "2026-12-19",
  KUMON_UNITS: [],
  soundAllowed: () => false,
  recordStudyActivity() {},
  kmRecordMistakeLog() {},
  p104RecordFsrs() {},
  p106BuildLeechRescueBox: () => null,
  kmRecordSrs() {},
  p108BuildHiddenCoreBox: () => null,
  applySettingsUI() {},
  renderHome() {},
  stopEikenTimer() {},
  updateEikenHomeBadge() {},
  p98GetStdTimeMs: () => 15000,
  speakNow: () => {},
  kmState: () => ({ eikenWeak: {}, eikenWeakV2: {}, eikenLog: [] }),
  ekWeakMap: () => ({}),
  ekGrade: "5",
  EK: {
    grade: "5", kind: "listening", idx: 0, ok: 0, ng: 0, missed: [], reviewLog: [], _p654NeedFix: true,
    queue: [
      { id: "el5_1", _part: "listening", q: "Where do you go?", opts: ["At home.", "In the park.", "At school.", "Go to school."], ans: 0, exp: "At home. が正解。" },
      { id: "el5_2", _part: "listening", q: "Next?", opts: ["A", "B", "C", "D"], ans: 1, exp: "B." }
    ]
  }
};
const deps = {
  buildEikenMistakeLogEntry: () => ({}),
  countGradeEikenWeak: () => 1,
  buildPostAnswerSpeakLines: () => [],
  ekFindRelatedUnit: () => null,
  p67LaunchConfetti: () => {},
  p67RecordConquered: () => {},
  p315BuildListeningQuestionBanner: () => null
};

const { recordEikenAnswerBase, clearEkStickyBar } = ctx.EigoFlowEikenAnswerRecorder.create(app, deps);

// 1. Wrong listening answer: single Next CTA, no skip/back split, _p654NeedFix = false
recordEikenAnswerBase(app.EK.queue[0], false, "At home. が正解。", "Go to school.");
assert.equal(stickyBar.hidden, false, "#129: stickyBar visible right after wrong answer");
assert.equal(btnEkNext.hidden, false, "#129: #btnEkNext visible as single primary CTA");
assert.equal(btnEkNext.disabled, false, "#129: #btnEkNext enabled immediately");
assert.ok(btnEkNext.textContent.includes("次の問題へ") && !btnEkNext.textContent.includes("スキップ"), `#129: clean Next label without skip, got: ${btnEkNext.textContent}`);
assert.equal(doc.getElementById("btnEkSkipFix"), null, "#129: no #btnEkSkipFix button");
assert.equal(doc.getElementById("ekFixPromptBanner"), null, "#129: no #ekFixPromptBanner button");
assert.equal(app.EK._p654NeedFix, false, "#129: _p654NeedFix must stay false");

// 2. Screen transition clears & hides sticky bar completely
clearEkStickyBar();
assert.equal(stickyBar.hidden, true, "#129: stickyBar hidden after clearEkStickyBar");
assert.equal(btnEkNext.hidden, true, "#129: btnEkNext hidden after clearEkStickyBar");

// 3. Static wiring verification: menu, writing/speaking, finish, and showView all invoke clearEkStickyBar
for (const rel of ["js/eiken/app-eiken-core.js", "js/eiken/app-eiken-output.js", "js/eiken/app-eiken-finish.js", "js/eiken/app-eiken-run.js", "js/core/app-typing-ui.js"]) {
  assert.ok(load(rel).includes("eigoFlowClearEkStickyBar"), `#129: ${rel} must clear sticky bar on transition`);
}

console.log("PASS phase-504-fix-129-wrong-single-cta-bar-cleanup");
