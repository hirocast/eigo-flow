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
    get firstChild() { return this.children[0] || null; },
    appendChild(c) { if (c && typeof c === "object") { c.parentNode = this; this.children.push(c); } else if (c != null) { this.textContent += String(c); } return c; },
    append(...xs) { xs.flat().forEach((x) => { if (x != null) this.appendChild(x); }); },
    insertBefore(c, ref) {
      if (!c) return c;
      c.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, c); else this.children.unshift(c);
      return c;
    },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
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

// 1. Prep spoiler prevention on er5_1 (City Library News)
const ctx = vm.createContext({ window: {}, globalThis: {}, console });
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInContext(load("js/data/core-banks.js"), ctx);
vm.runInContext(load("js/data/reading-vocab-bridge.js"), ctx);
vm.runInContext(load("js/vocab/reading-slash-flow.js"), ctx);

const p5 = ctx.EIGO_FLOW_EIKEN_DATA["5"].reading[0];
const q1 = Object.assign({}, p5.questions[0], { passageId: p5.id, passageTitle: p5.title, passage: p5.passage, _part: "reading" });
const bWords = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(p5.id);
const bGram = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(p5.id);
const shorts = ctx.EigoFlowReadingSlashFlow.buildShortSlashSentences(p5.passage, bWords, bGram, p5.id, q1);
assert.ok(shorts.length >= 3, "Must keep at least 3 prep sentences");
assert.ok(
  !shorts.some((st) => /Closed:\s*Mondays/i.test(st.en)),
  "Prep sentences must not spoil 'Closed: Mondays' before Q1"
);

// 2. Prep panel done button closes details & notifies host
let toggledTo = null;
const panels = ctx.EigoFlowReadingSlashFlow.buildReadingFlowPanels(q1, makeEl("div"), {
  el: makeEl,
  bridgeApi: ctx.EIGO_FLOW_READING_VOCAB_BRIDGE,
  kmState: () => ({}),
  saveData: () => {},
  grade: "5",
  onPrepToggle: (isOpen) => { toggledTo = isOpen; },
});
assert.equal(panels.flowBar.open, true, "Prep panel opens initially when not yet completed");
const doneBtn = panels.flowBar.querySelector(".p527-prep-done-btn");
assert.ok(doneBtn, "Prep panel must include a button to finish prep and proceed");
doneBtn.click();
assert.equal(panels.flowBar.open, false, "Clicking prep-done button must close prep panel");
assert.equal(toggledTo, false, "Closing prep panel must notify host via onPrepToggle(false)");

// 3. Target gauge & WPM bar unified seconds + timer paused while prep is open
const body = makeEl("div", { id: "ekPlayBody" });
const prepDetails = makeEl("details", { id: "p653ShortSlashPanel", open: true });
body.appendChild(prepDetails);
const choiceBtn = makeEl("button", { class: "ek-choice" }, "1. On Sundays");
body.appendChild(choiceBtn);

let wrappedLoad = () => {};
let intervals = 0;
const rehCtx = vm.createContext({
  window: { EigoFlowReadingSlashFlow: ctx.EigoFlowReadingSlashFlow },
  document: { getElementById: (id) => (id === "ekPlayBody" ? body : body.querySelector("#" + id)) },
  setInterval: () => { intervals++; return 999; },
  clearInterval: () => {},
  setTimeout: () => 0,
  Date, Math, Array, Object, String, Number, Boolean, RegExp, console,
});
rehCtx.window.document = rehCtx.document;
vm.runInContext(load("js/eiken/app-exam-rehearsal.js"), rehCtx);

const ek = { kind: "part", partKey: "reading", grade: "5", idx: 0, answered: false, queue: [q1] };
rehCtx.window.EigoFlowExamRehearsal.create({
  EK: ek,
  p98GetStdTimeMs: () => 45000,
  wrapFn: (name, fn) => { if (name === "loadEikenQuestion") wrappedLoad = fn(wrappedLoad); },
  $: (id) => (id === "ekPlayBody" ? body : body.querySelector("#" + id)),
  el: makeEl,
  sfx: { tap: () => {} },
  soundAllowed: () => true,
  kmState: () => ({}),
  saveData: () => {},
});

assert.ok(typeof wrappedLoad === "function", "loadEikenQuestion wrapper must be registered");
wrappedLoad();

const expectedSec = Math.max(15, Math.round((ctx.EigoFlowReadingSlashFlow.countEnglishWords(p5.passage) / 60) * 60));
const gauge = body.querySelector("#p441TargetGauge");
const wpmStatus = body.querySelector("#p37WpmStatus");
assert.ok(gauge, "#p441TargetGauge must be mounted");
assert.equal(gauge["data-target-sec"], String(expectedSec), "Target gauge seconds must match WPM calculation");
assert.ok(wpmStatus.textContent.includes(`約${expectedSec}秒`), "WPM bar must display the exact same target seconds");
assert.ok(gauge.querySelector(".p441-tg-label").textContent.includes("本文を読む目安"), "Gauge label must clarify it is for reading the passage");
assert.ok(gauge.querySelector(".p441-tg-label").textContent.includes("予習終了で計測開始"), "Gauge must wait while prep is open");
assert.equal(intervals, 0, "Target timer must NOT tick while prep panel is open");

// Closing prep starts the timer
prepDetails.open = false;
rehCtx.window.p527StartReadingGauge();
assert.equal(intervals, 1, "Target timer must start once prep panel closes");
assert.ok(gauge.querySelector(".p441-tg-label").textContent.includes(`残り ${expectedSec}秒`), "Gauge must transition to countdown after prep closes");

// 4. Wiring check in app-eiken-run.js: question hidden while prep is open
const runJs = load("js/eiken/app-eiken-run.js");
assert.ok(runJs.includes("p527-prep-hold-card") && runJs.includes("right.hidden = hold"), "Reading question column must hide while prep panel is open");

console.log(`PASS: phase-527 reading prep anti-spoiler, question gating, unified ${expectedSec}s target & prep-paused timer verified`);
