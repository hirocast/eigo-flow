import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const listeners = {};
  const classes = new Set(String(attrs.class || "").split(/\s+/).filter(Boolean));
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || "",
    className: attrs.class || "",
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    open: Boolean(attrs.open),
    isConnected: true,
    dataset: {},
    style: {},
    textContent: "",
    children: [],
    parentNode: null,
    classList: {
      add(c) { classes.add(c); node.className = [...classes].join(" "); },
      remove(c) { classes.delete(c); node.className = [...classes].join(" "); },
      contains(c) { return classes.has(c); },
    },
    appendChild(c) {
      if (c && typeof c === "object") { c.parentNode = this; this.children.push(c); }
      else if (c != null) { this.textContent += String(c); }
      return c;
    },
    append(...xs) { xs.flat().forEach((x) => { if (x != null) this.appendChild(x); }); },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    dispatch(ev) { (listeners[ev] || []).forEach((fn) => fn()); },
    click() { if (typeof this.onclick === "function") this.onclick(); this.dispatch("click"); },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          const match = sel.startsWith("#")
            ? c.id === sel.slice(1)
            : (sel.startsWith(".") ? String(c.className || "").split(/\s+/).includes(sel.slice(1)) : c.tagName === sel.toUpperCase());
          if (match) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (["class", "id", "hidden", "disabled", "open", "style"].includes(k)) continue;
    node[k] = v;
  }
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

function collectText(node) {
  if (!node) return "";
  return (node.textContent || "") + (node.children || []).map(collectText).join(" ");
}

const ctx = vm.createContext({ window: {}, globalThis: {}, console, __EIGO_FLOW_READONLY__: true });
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInContext(load("js/data/core-banks.js"), ctx);
vm.runInContext(load("js/data/reading-vocab-bridge.js"), ctx);
vm.runInContext(load("js/vocab/reading-slash-flow.js"), ctx);

const g5Readings = ctx.EIGO_FLOW_EIKEN_DATA["5"].reading;
const p5 = g5Readings[0]; // er5_1 Midori Library
const queue = ctx.EigoFlowReadingSlashFlow.buildSinglePassageFiveStepQueue(
  p5,
  ctx.EIGO_FLOW_READING_VOCAB_BRIDGE,
  g5Readings
);
assert.ok(queue.length >= 4, "Queue must contain comprehension + vocab + slash questions");

const q1 = queue[0];
const q2 = queue[1];
const qVocab = queue.find((q) => q._p664StepType === "vocab");
assert.ok(qVocab, "Queue must include a vocab check question");
const testedWordMatch = String(qVocab.q || "").match(/「([^」]+)」/);
assert.ok(testedWordMatch && testedWordMatch[1], "Vocab question must name tested word");
const testedWord = testedWordMatch[1];
const testedJa = qVocab.opts[qVocab.ans];

// 1. No spoiler for ANY comprehension question (Q1 Mondays AND Q2 five books)
const bWords = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(p5.id);
const bGram = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(p5.id);
const shorts = ctx.EigoFlowReadingSlashFlow.buildShortSlashSentences(
  p5.passage,
  bWords,
  bGram,
  p5.id,
  q1,
  queue
);
assert.ok(shorts.length >= 3, "Must keep at least 3 prep sentences");
assert.ok(
  !shorts.some((st) => /\bMondays?\b/i.test(st.en)),
  "Prep sentences must not spoil Q1 answer (Mondays)"
);
assert.ok(
  !shorts.some((st) => /\bfive\b/i.test(st.en)),
  "Prep sentences must not spoil Q2 answer (five books)"
);

// 2. No spoiler for tested vocab word Japanese meaning in prep panel
const prepDoneMap = {};
const ks = {};
const panelsQ1 = ctx.EigoFlowReadingSlashFlow.buildReadingFlowPanels(q1, makeEl("div"), {
  el: makeEl,
  bridgeApi: ctx.EIGO_FLOW_READING_VOCAB_BRIDGE,
  kmState: () => ks,
  saveData: () => {},
  grade: "5",
  queueLen: queue.length,
  passageQuestions: queue,
  prepDoneMap,
});
const q1Text = collectText(panelsQ1.flowBar);
assert.ok(
  !q1Text.includes(`${testedWord}：${testedJa}`),
  `Prep panel must not reveal tested vocab meaning '${testedWord}：${testedJa}' before Q3`
);

// 3. Prep panel appears ONCE per passage per session (even in readonly mode!)
assert.equal(panelsQ1.flowBar.open, true, "Q1 opens prep panel initially");
const doneBtn = panelsQ1.flowBar.querySelector(".p527-prep-done-btn");
assert.ok(doneBtn, "Q1 prep panel has done button");
doneBtn.click();
assert.equal(panelsQ1.flowBar.open, false, "Clicking done button closes prep panel");
assert.equal(prepDoneMap[p5.id], true, "Clicking done button records passageId in session prepDoneMap");

// Subsequent Q2 & Q3 of same passage must start collapsed
const panelsQ2 = ctx.EigoFlowReadingSlashFlow.buildReadingFlowPanels(q2, makeEl("div"), {
  el: makeEl,
  bridgeApi: ctx.EIGO_FLOW_READING_VOCAB_BRIDGE,
  kmState: () => ks,
  saveData: () => {},
  grade: "5",
  queueLen: queue.length,
  passageQuestions: queue,
  prepDoneMap,
});
assert.equal(panelsQ2.flowBar.open, false, "Q2 of same passage must keep prep panel collapsed");

const panelsQ3 = ctx.EigoFlowReadingSlashFlow.buildReadingFlowPanels(qVocab, makeEl("div"), {
  el: makeEl,
  bridgeApi: ctx.EIGO_FLOW_READING_VOCAB_BRIDGE,
  kmState: () => ks,
  saveData: () => {},
  grade: "5",
  queueLen: queue.length,
  passageQuestions: queue,
  prepDoneMap,
});
assert.equal(panelsQ3.flowBar.open, false, "Q3 of same passage must keep prep panel collapsed");

// 4. Fallback masking when a short 3-sentence passage has spoilers in 2 sentences
const tinyPassage = "Welcome to Star Park! The park opens at nine. Tickets cost 300 yen.";
const tinyQs = [
  { opts: ["At eight", "At nine", "At ten", "At noon"], ans: 1 },
  { opts: ["100 yen", "200 yen", "300 yen", "500 yen"], ans: 2 },
];
const tinyShorts = ctx.EigoFlowReadingSlashFlow.buildShortSlashSentences(
  tinyPassage,
  [],
  null,
  "tiny_1",
  tinyQs[0],
  tinyQs
);
assert.equal(tinyShorts.length, 3, "Short passage still yields 3 sentences via masking");
assert.ok(
  !tinyShorts.some((st) => /\bnine\b|\b300\b/i.test(st.en)),
  "Fallback masked sentences must not expose answer tokens 'nine' or '300'"
);
assert.ok(
  tinyShorts.some((st) => st.en.includes("(___)")),
  "Fallback masked sentences must replace answer tokens with (___)"
);

console.log("PASS: phase-535-fix-141-reading-prep-no-spoiler-once");
