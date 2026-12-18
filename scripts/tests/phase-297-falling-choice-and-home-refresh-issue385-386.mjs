// Phase 297 (v243) regression test for #385 (falling 4-choice >=8s timer + unseen preview/untimed + correct pause) & #386 (home refresh & dailyHistory sync on vocab game completion/close)
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const sw = fs.readFileSync("sw.js", "utf8");
const appJs = fs.readFileSync("js/app.js", "utf8");
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 243, `Version parity >= v243 failed: sw=${swVer} app=${appVer}`);

const svJs = fs.readFileSync("js/vocab/study-vocab.js", "utf8");
const fallMatch = svJs.match(/var FALL_MS = (\d+);/);
assert.ok(fallMatch && Number(fallMatch[1]) >= 8000, `#385: FALL_MS must be >= 8000ms (got ${fallMatch && fallMatch[1]})`);
assert.ok(svJs.includes("p297-vocab-preview") && svJs.includes("⏳ 初見・時間制限なし"), "#385: unseen word must show mini-preview and untimed first 4-choice");
assert.ok(svJs.includes("fb.correctEn + '（' + fb.correctJa + '）'") && svJs.includes("autoAdvTimerId = setTimeout(advanceToNext, 1800)"), "#385: correct feedback must display meaning and pause ~1.8s");
assert.ok(svJs.includes("refreshHomeNow()") && svJs.includes("ks.dailyHistory[qKey]"), "#386: vocab game must increment dailyHistory and refresh home on completion/close");

// Runtime VM test of openRapidVocabModal:
// 1. Unseen word renders preview first (no setInterval) -> click go -> untimed 4-choice (no setInterval) -> answer -> dailyHistory +1 -> finish -> dailyPrintHistory +1 & __eigoFlowRefreshHome called
function makeDomNode(tag, props, ...children) {
  const node = {
    tagName: (tag || "DIV").toUpperCase(),
    props: props || {},
    id: (props && props.id) || "",
    className: (props && props.class) || "",
    dataset: {},
    style: {},
    children: children.flat().filter(Boolean),
    open: false,
    _listeners: {},
    appendChild(c) { if (c) this.children.push(c); return c; },
    addEventListener(ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); },
    showModal() { this.open = true; },
    close() { this.open = false; (this._listeners.close || []).forEach(fn => fn()); },
    set innerHTML(v) { this.children = []; },
    get textContent() {
      return this.children.map(c => typeof c === "string" ? c : c.textContent).join(" ");
    }
  };
  return node;
}
function findAll(node, pred, out = []) {
  if (!node || typeof node === "string") return out;
  if (pred(node)) out.push(node);
  for (const c of (node.children || [])) findAll(c, pred, out);
  return out;
}

const dlgNode = makeDomNode("dialog", { id: "p111RapidVocabDlg" });
let intervalCalled = 0;
let refreshCalled = 0;
let saveCalled = 0;
const ks = { kotobaMastery: {}, fsrsCards: {}, dailyHistory: {}, dailyPrintHistory: {} };

const sb = {
  window: {
    __eigoFlowRefreshHome: () => { refreshCalled++; },
    EIGO_FLOW_VOCAB_BANKS: {
      EIKEN4_FULL_VOCAB: [{ items: ["apple","river","mountain","friend","school","summer","garden","bridge","window","orange","planet","forest"].map((w, i) => ({ en: w, ja: `意味${i}`, grade: "4" })) }]
    }
  },
  document: {
    documentElement: { dataset: {} },
    head: makeDomNode("head"),
    body: makeDomNode("body"),
    getElementById: (id) => id === "p111RapidVocabDlg" ? dlgNode : null,
    createElement: (tag) => makeDomNode(tag),
    addEventListener: () => {}
  },
  setInterval: () => { intervalCalled++; return 1; },
  clearInterval: () => {},
  setTimeout: () => 1,
  clearTimeout: () => {},
  Date, Math, Object, Array, String, Number, Set, Map, JSON
};
sb.window.window = sb.window;
vm.createContext(sb);
vm.runInContext(fs.readFileSync("js/fluency/study-suite.js", "utf8"), sb);
vm.runInContext(svJs, sb);

const vocabPool = Array.from({ length: 12 }, (_, i) => ({
  id: `v${i}`, en: `sample${i}`, ja: `意味${i}`, ex: `Example ${i}.`, grade: "4",
  word: `sample${i}`, wordJa: `意味${i}`
}));

sb.window.EigoFlowStudySuite.openRapidVocabModal({
  el: makeDomNode,
  $: (id) => id === "p111RapidVocabDlg" ? dlgNode : null,
  sfx: { tap: () => {}, ok: () => {} },
  toast: () => {},
  soundAllowed: () => false,
  speakNow: () => {},
  kmState: () => ks,
  saveData: () => { saveCalled++; },
  p104RecordFsrs: () => {},
  EIKEN_EXAM_DATA: { "4": { vocab: vocabPool, reading: [], listening: [], order: [] } }
}, "4");

// Start batch
const startBtn = findAll(dlgNode, n => n.id === "btnFallStart")[0];
assert.ok(startBtn, "Start button must exist");
startBtn.props.onclick();

// Q1 is unseen -> must show p297-vocab-preview and NOT start interval timer
assert.ok(findAll(dlgNode, n => String(n.className).includes("p297-vocab-preview")).length === 1, "#385: Q1 unseen word must show preview card");
assert.equal(intervalCalled, 0, "#385: preview must not start falling timer");

// Click preview go -> untimed 4-choice (still 0 intervals!)
const goBtn = findAll(dlgNode, n => String(n.className).includes("p297-preview-go"))[0];
goBtn.props.onclick();
assert.equal(intervalCalled, 0, "#385: unseen first 4-choice must be untimed");
assert.ok(dlgNode.textContent.includes("⏳ 初見・時間制限なし"), "#385: untimed badge must be visible");

// Complete all 10 questions
for (let q = 0; q < 10; q++) {
  if (q > 0) {
    const g = findAll(dlgNode, n => String(n.className).includes("p297-preview-go"))[0];
    if (g) g.props.onclick();
  }
  const optBtn = findAll(dlgNode, n => n.tagName === "BUTTON" && n.props && typeof n.props.onclick === "function" && String(n.className) === "btn")[0];
  assert.ok(optBtn, `Option button missing at q=${q}`);
  optBtn.props.onclick();
  const nextBtn = findAll(dlgNode, n => String(n.className).includes("p148-next-btn"))[0];
  assert.ok(nextBtn, `#385: p148-next-btn must be shown after answer at q=${q}`);
  nextBtn.props.onclick();
}

const dNow = new Date();
const dKey = dNow.getFullYear() + "-" + String(dNow.getMonth() + 1).padStart(2, "0") + "-" + String(dNow.getDate()).padStart(2, "0");
assert.equal(ks.dailyHistory[dKey], 10, "#386: dailyHistory[today] must increment by 10");
assert.equal(ks.dailyPrintHistory[dKey], 1, "#386: dailyPrintHistory[today] must increment by 1");
assert.ok(refreshCalled >= 1, "#386: __eigoFlowRefreshHome must be called immediately on completion");

const prevRef = refreshCalled;
dlgNode.close();
assert.ok(refreshCalled > prevRef, "#386: closing dialog must also refresh home");

console.log("PASS: phase-297-falling-choice-and-home-refresh-issue385-386");
