import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function makeEl(tag, attrs = {}, ...children) {
  const listeners = {};
  const cls = new Set(String(attrs.class || "").split(/\s+/).filter(Boolean));
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    id: attrs.id || "",
    hidden: Boolean(attrs.hidden),
    open: Boolean(attrs.open),
    style: {},
    isConnected: true,
    children: [],
    parentNode: null,
    classList: {
      add: (...c) => c.forEach((x) => cls.add(x)),
      remove: (...c) => c.forEach((x) => cls.delete(x)),
      contains: (x) => cls.has(x),
      toggle: (x, f) => (f === undefined ? (cls.has(x) ? cls.delete(x) : cls.add(x)) : (f ? cls.add(x) : cls.delete(x))),
    },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    click() { (listeners.click || []).slice().forEach((fn) => fn({ target: node })); },
    appendChild(c) {
      if (c == null || c === false) return c;
      if (typeof c === "string" || typeof c === "number") {
        node.textContent = (node.textContent || "") + String(c);
        return c;
      }
      c.parentNode = node;
      node.children.push(c);
      return c;
    },
    insertBefore(c, ref) {
      if (!c) return c;
      c.parentNode = node;
      const idx = ref ? node.children.indexOf(ref) : -1;
      if (idx >= 0) node.children.splice(idx, 0, c);
      else node.children.unshift(c);
      return c;
    },
    removeChild(c) {
      const idx = node.children.indexOf(c);
      if (idx >= 0) node.children.splice(idx, 1);
      if (c) c.parentNode = null;
      return c;
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== "object") return;
        if (sel.startsWith("#") && n.id === sel.slice(1)) out.push(n);
        else if (sel.startsWith(".") && n.classList && n.classList.contains(sel.slice(1))) out.push(n);
        (n.children || []).forEach(walk);
      };
      walk(node);
      return out;
    },
    querySelector(sel) { return node.querySelectorAll(sel)[0] || null; },
    textContent: "",
  };
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === "class" || k === "style") continue;
    node[k] = v;
  }
  for (const ch of children.flat()) node.appendChild(ch);
  return node;
}

// 1. Behavioral VM test: 2-tier reading pace target (relaxed + practical) in app-exam-rehearsal.js
const passage100Words = Array.from({ length: 100 }, (_, i) => `word${i}`).join(" ") + ".";
const q = {
  id: "r3_p583_1",
  _part: "reading",
  passageId: "p583_g3",
  passageTitle: "School Festival",
  passage: passage100Words,
  q: "What is the main topic?",
  opts: ["Festival", "Library", "Sports", "Music"],
  ans: 0,
  exp: "Festival is right.",
};

function runScenario(elapsedMsAfterStart) {
  let fakeNow = 1000000;
  let tickFn = null;
  const body = makeEl("div", { id: "ekPlayBody" });
  const prepDetails = makeEl("details", { id: "p653ShortSlashPanel", open: true });
  const choiceBtn = makeEl("button", { class: "ek-choice" }, "1. Festival");
  body.appendChild(prepDetails);
  body.appendChild(choiceBtn);

  let wrappedLoad = () => {};
  const FakeDate = { now: () => fakeNow };
  const rehCtx = vm.createContext({
    window: { EigoFlowReadingSlashFlow: { countEnglishWords: (s) => String(s).trim().split(/\s+/).filter(Boolean).length } },
    document: { getElementById: (id) => (id === "ekPlayBody" ? body : body.querySelector("#" + id)) },
    setInterval: (fn) => { tickFn = fn; return 777; },
    clearInterval: () => { tickFn = null; },
    setTimeout: () => 0,
    Date: FakeDate, Math, Array, Object, String, Number, Boolean, RegExp, Set, console,
  });
  rehCtx.window.document = rehCtx.document;
  vm.runInContext(load("js/eiken/app-exam-rehearsal.js"), rehCtx);

  const ek = { kind: "part", partKey: "reading", grade: "3", idx: 0, answered: false, queue: [q] };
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

  wrappedLoad();
  const gauge = body.querySelector("#p441TargetGauge");
  const label = gauge.querySelector(".p441-tg-label");
  const wpmStatus = body.querySelector("#p37WpmStatus");
  const initGaugeLabel = label.textContent;
  const initWpmText = wpmStatus.textContent;

  prepDetails.open = false;
  rehCtx.window.p527StartReadingGauge();

  fakeNow += elapsedMsAfterStart;
  if (tickFn) tickFn();
  const midGaugeLabel = label.textContent;
  const midIsOver = gauge.classList.contains("is-over");

  choiceBtn.click();
  return {
    targetSec: Number(gauge["data-target-sec"]),
    relaxedSec: Number(gauge["data-relaxed-sec"]),
    initGaugeLabel,
    initWpmText,
    midGaugeLabel,
    midIsOver,
    afterGaugeLabel: label.textContent,
    afterWpmText: wpmStatus.textContent,
  };
}

// Grade 3, 100 words: practical = 60s (100 WPM), relaxed = 92s (65 WPM)
const relaxedRun = runScenario(75000); // 75s -> 80 WPM: between relaxed (65) and practical (100)
assert.equal(relaxedRun.targetSec, 60, "Grade 3 100w practical target must be 60s");
assert.equal(relaxedRun.relaxedSec, 92, "Grade 3 100w relaxed target must be 92s");
assert.ok(relaxedRun.initGaugeLabel.includes("本番60秒／ゆったり92秒") && relaxedRun.initGaugeLabel.includes("予習終了で計測開始"), "Initial gauge must show both practical and relaxed targets while waiting for prep");
assert.ok(relaxedRun.initWpmText.includes("ゆったり約92秒") && relaxedRun.initWpmText.includes("本番約60秒"), "WPM bar must show both relaxed and practical targets");
assert.equal(relaxedRun.midIsOver, false, "Between practical (60s) and relaxed (92s), gauge must NOT turn red/is-over");
assert.ok(relaxedRun.midGaugeLabel.includes("ゆったり92秒"), "Between practical and relaxed, gauge must count down relaxed target");
assert.ok(relaxedRun.afterWpmText.includes("ゆったり目標クリア！"), "Answering within relaxed pace must celebrate relaxed goal completion");
assert.ok(relaxedRun.afterGaugeLabel.includes("ゆったり92秒クリア！"), "Frozen gauge must celebrate relaxed goal completion");

const practicalRun = runScenario(50000); // 50s -> 120 WPM: beats practical (100 WPM)
assert.ok(practicalRun.afterWpmText.includes("本番目標クリア！"), "Answering within practical pace must celebrate practical goal completion");
assert.ok(practicalRun.afterGaugeLabel.includes("本番60秒クリア！"), "Frozen gauge must celebrate practical goal completion");

const slowRun = runScenario(110000); // 110s -> 55 WPM: over relaxed (92s)
assert.equal(slowRun.midIsOver, true, "Over relaxed (92s), gauge marks is-over gently");
assert.ok(slowRun.midGaugeLabel.includes("じっくり読んでOK！"), "Over-relaxed label must stay encouraging");
assert.ok(slowRun.afterWpmText.includes("じっくり読めた！"), "Over-relaxed completion must still encourage learner");

// 2. Stage separation wiring in app-eiken-run.js: short-slash prep hides passage & questions simultaneously
const runJs = load("js/eiken/app-eiken-run.js");
assert.ok(runJs.includes("p583-reading-passage-stage"), "app-eiken-run.js must wrap passage reading UI in .p583-reading-passage-stage");
assert.ok(runJs.includes("readingPassageStage583.hidden = hold;"), "syncPrepVisibility527 must hide reading passage stage while short-slash prep is open");

// 3. Story roadmap clarifies time target with 2-tier estimate
const storyJs = load("js/step/app-story-roadmap.js");
assert.ok(storyJs.includes("本文を読む目安：ゆったり約") && storyJs.includes("本番約"), "app-story-roadmap.js must clarify passage reading target with 2-tier estimate");

console.log("PASS: phase-583 reading prep/passage stage separation & 2-tier relaxed/practical reading pace goals verified");
