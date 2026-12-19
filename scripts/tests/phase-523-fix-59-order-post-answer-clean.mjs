import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const runJs = fs.readFileSync(path.join(root, "js/eiken/app-eiken-run.js"), "utf8");
const css = fs.readFileSync(path.join(root, "css/styles.css"), "utf8");

// 1. CSS must guarantee hidden word-order controls are not overridden by display:flex
assert.match(
  css,
  /\.p243-order-hint\[hidden\],\s*\.ek-order-slots\[hidden\],\s*\.ek-order-pool\[hidden\],\s*\.ek-order-actions\[hidden\]\s*\{[^}]*display:\s*none\s*!important;/s,
  "Hidden word-order controls must enforce display: none !important"
);

// 2. Behavioral test via VM
function makeEl(tag, attrs = {}, ...kids) {
  const classes = new Set(String(attrs.class || "").split(/\s+/).filter(Boolean));
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || "",
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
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
          const found = walk(c);
          if (found) return found;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll(sel) {
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          if (cls && c.classList && c.classList.contains(cls)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    click() { if (!this.disabled && typeof this.onclick === "function") this.onclick(); },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class" || k === "id" || k === "hidden" || k === "disabled") continue;
    if (k.startsWith("data-")) node.dataset[k.slice(5)] = String(v);
    else node[k] = v;
  }
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const dom = {
  ekPlayBody: makeEl("div", { id: "ekPlayBody" }),
  ekExplainBox: makeEl("div", { id: "ekExplainBox", hidden: true }),
  ekNextStickyBar: makeEl("div", { id: "ekNextStickyBar", hidden: true }),
  btnEkNext: makeEl("button", { id: "btnEkNext", hidden: true }),
  ekStageWrap: makeEl("div", { id: "ekStageWrap" }),
  ekProgress: makeEl("div", { id: "ekProgress" }),
  ekProgressBar: makeEl("div", { id: "ekProgressBar" }),
  ekPartBadge: makeEl("div", { id: "ekPartBadge" }),
  ekOkCnt: makeEl("span", { id: "ekOkCnt" }),
  ekNgCnt: makeEl("span", { id: "ekNgCnt" }),
};

const ctx = {
  window: {},
  document: { activeElement: null, getElementById: (id) => dom[id] || null },
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout: () => 0,
  clearTimeout: () => {},
  Date,
  Math,
  Set,
  Array,
  Object,
  String,
  Number,
  Boolean,
  RegExp,
};
ctx.window = ctx;
vm.runInNewContext(runJs, ctx);

const item = {
  id: "eo3_test_59",
  _part: "order",
  ja: "彼女は私に手伝ってくれるように頼みました。",
  chunks: ["She", "asked", "me", "to", "help", "her."],
  ans: "She asked me to help her.",
  exp: "ask + 人 + to + 動詞の原形",
};

function createRunner() {
  const app = {
    DATA: { settings: { sound: false } },
    EK: { kind: "part", partKey: "order", grade: "3", queue: [item], idx: 0, ok: 0, ng: 0, idkCount: 0, missed: [], answered: false },
    $: (id) => (dom[id] || (dom[id] = makeEl("div", { id }))),
    el: makeEl,
    sfx: { tap: () => {}, nudge: () => {}, ok: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    speakDialogue: () => {},
    toast: () => {},
    kmState: () => ({}),
    p98GetStdTimeMs: () => 20000,
    recordEikenAnswer: () => { app.EK.answered = true; dom.ekExplainBox.hidden = false; dom.ekNextStickyBar.hidden = false; },
  };
  return { app, runner: ctx.EigoFlowEikenRun.create(app) };
}

// Case A: Correct answer hides tap hint, slots, pool, and action row (採点済み/リセット)
{
  const { runner } = createRunner();
  runner.loadEikenQuestionBase();
  const hint = dom.ekPlayBody.querySelector(".p243-order-hint");
  const slots = dom.ekPlayBody.querySelector(".ek-order-slots");
  const pool = dom.ekPlayBody.querySelector(".ek-order-pool");
  const actions = dom.ekPlayBody.querySelector(".ek-order-actions");
  assert.equal(hint.hidden, false, "Tap hint visible before grading");
  assert.equal(slots.hidden, false, "Slots visible before grading");
  assert.equal(pool.hidden, false, "Pool visible before grading");
  assert.equal(actions.hidden, false, "Action row visible before grading");

  const chipsByIdx = new Map(pool.children.map((b) => [Number(b.dataset.idx), b]));
  for (let i = 0; i < item.chunks.length; i++) chipsByIdx.get(i).click();
  const btnCheck = actions.children[0];
  btnCheck.click();

  assert.equal(hint.hidden, true, "Tap hint must be hidden after correct grading");
  assert.equal(slots.hidden, true, "Slots must be hidden after correct grading");
  assert.equal(pool.hidden, true, "Pool must be hidden after correct grading");
  assert.equal(actions.hidden, true, "Action row (採点済み/リセット) must be hidden after correct grading");
}

// Case B: Clicking "❓ 分からない" also hides tap hint, slots, pool, and action row
{
  const { runner } = createRunner();
  runner.loadEikenQuestionBase();
  const hint = dom.ekPlayBody.querySelector(".p243-order-hint");
  const slots = dom.ekPlayBody.querySelector(".ek-order-slots");
  const pool = dom.ekPlayBody.querySelector(".ek-order-pool");
  const actions = dom.ekPlayBody.querySelector(".ek-order-actions");
  const btnIdk = actions.children[2];
  btnIdk.click();

  assert.equal(hint.hidden, true, "Tap hint must be hidden after IDK");
  assert.equal(slots.hidden, true, "Slots must be hidden after IDK");
  assert.equal(pool.hidden, true, "Pool must be hidden after IDK");
  assert.equal(actions.hidden, true, "Action row must be hidden after IDK");
}

console.log("PASS: phase-523 word-order post-answer hides tap hint, chips, graded & reset controls");
