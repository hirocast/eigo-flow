import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const runJs = fs.readFileSync(path.join(root, "js/eiken/app-eiken-run.js"), "utf8");
const recJs = fs.readFileSync(path.join(root, "js/eiken/eiken-answer-recorder.js"), "utf8");
const css = fs.readFileSync(path.join(root, "css/styles.css"), "utf8");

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
    insertBefore(c, ref) {
      if (!c) return c;
      c.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, c);
      else this.children.push(c);
      return c;
    },
    remove() {
      if (this.parentNode && Array.isArray(this.parentNode.children)) {
        const i = this.parentNode.children.indexOf(this);
        if (i >= 0) this.parentNode.children.splice(i, 1);
      }
      this.parentNode = null;
    },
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

let scrollToCalls = 0;
const ctx = {
  window: {},
  document: { activeElement: null, getElementById: (id) => dom[id] || null },
  localStorage: { getItem: () => null, setItem: () => {} },
  scrollTo: () => { scrollToCalls++; },
  setTimeout: () => 0,
  clearTimeout: () => {},
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp,
};
ctx.window = ctx;
vm.runInNewContext(runJs, ctx);

const item = {
  id: "eo3_test_60",
  _part: "order",
  ja: "彼は毎日学校へ行きます。",
  chunks: ["He", "goes", "to", "school", "every", "day."],
  ans: "He goes to school every day.",
  exp: "三単現のs",
};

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
  recordEikenAnswer: () => {
    app.EK.answered = true;
    dom.ekExplainBox.hidden = false;
    dom.ekExplainBox.classList.add("ek-explain-inplace");
    dom.ekStageWrap.dataset.answered = "1";
    dom.ekNextStickyBar.hidden = false;
  },
};

const runner = ctx.EigoFlowEikenRun.create(app);
runner.loadEikenQuestionBase();
assert.equal(dom.ekStageWrap.dataset.answered, "0", "answered flag must start at 0");
const scrollBeforeAnswer = scrollToCalls;

const pool = dom.ekPlayBody.querySelector(".ek-order-pool");
const actions = dom.ekPlayBody.querySelector(".ek-order-actions");
const chipsByIdx = new Map(pool.children.map((b) => [Number(b.dataset.idx), b]));
for (let i = 0; i < item.chunks.length; i++) chipsByIdx.get(i).click();
actions.children[0].click();

// Must NOT trigger window.scrollTo on answer (no refresh-like jump)
assert.equal(scrollToCalls, scrollBeforeAnswer, "answering must not trigger window.scrollTo");
assert.equal(dom.ekStageWrap.dataset.answered, "1", "stageWrap must mark data-answered=1");

// In-place answered echo must appear with the user answer while slots/pool stay hidden
const echo = dom.ekPlayBody.querySelector(".ek-order-answered-echo");
assert.ok(echo, "in-place answered echo must remain visible in #ekPlayBody");
assert.ok(echo.classList.contains("is-ok"), "echo must carry is-ok class");
assert.ok(echo.textContent.includes(item.ans), "echo must display the user arranged sentence");

// CSS & recorder guards
assert.ok(recJs.includes("ek-explain-inplace"), "eiken-answer-recorder must mark in-place explain reveal");
assert.match(css, /@keyframes ekExplainInPlace[\s\S]*?#ekExplainBox:not\(\[hidden\]\)\.ek-explain-inplace/s, "CSS must animate in-place explain reveal");

const swVer = fs.readFileSync(path.join(root, "sw.js"), "utf8").match(/CACHE_NAME\s*=\s*\x27eigo-flow-v(\d+)\x27/)?.[1];
const appVer = fs.readFileSync(path.join(root, "js/app.js"), "utf8").match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/)?.[1];
assert.equal(swVer, appVer);
assert.ok(Number(swVer) >= 485);

console.log(`PASS: phase-544-fix-60-inplace-answer-reveal (v${swVer}, in-place echo & smooth reveal OK)`);
