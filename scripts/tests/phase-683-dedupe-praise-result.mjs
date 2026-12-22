import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 613, `expected version >= 613, got v${swVer}`);

// 1. Source guard: duplicate 全問正解 wording removed on finish screen
const finSrc = read("js/eiken/app-eiken-finish.js");
assert.ok(!finSrc.includes("全問正解で突破しました"), "app-eiken-finish.js must not repeat 全問正解で突破しました");
assert.ok(finSrc.includes("（${total}問）をやりきりました！"), "perfect ekResMsg must state concrete completed count");

// 2. Source guard: praise dedupe applies to all parts (not listening-only)
const recSrc = read("js/eiken/eiken-answer-recorder.js");
assert.ok(recSrc.includes("isDupPraise683") && !recSrc.includes("isDupLisPraise675"), "praise dedupe must generalize across all parts");

// 3. Behavioral VM test: perfect finish screen shows 全問正解 exactly once
function makeEl(tag, attrs = {}, ...kids) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    id: attrs.id || "",
    className: attrs.class || "",
    attrs: { ...attrs },
    style: {},
    hidden: !!attrs.hidden,
    children: [],
    _text: "",
    classList: { _set: new Set(), toggle() {}, contains() { return false; } },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    get textContent() { return this._text + this.children.map((c) => (typeof c === "string" ? c : c.textContent)).join(""); },
    set textContent(v) { this._text = String(v == null ? "" : v); this.children = []; },
    appendChild(c) { if (!c) return c; if (typeof c === "string") { this._text += c; return c; } this.children.push(c); return c; },
    prepend(c) { if (!c) return c; if (typeof c === "string") { this._text = c + this._text; return c; } this.children.unshift(c); return c; },
    replaceChildren(...arr) { this.children = []; this._text = ""; arr.flat().forEach((c) => { if (c) this.appendChild(c); }); },
    querySelector() { return null; }
  };
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const els = {
  ekPlayCard: makeEl("div", { id: "ekPlayCard" }),
  ekStageWrap: makeEl("div", { id: "ekStageWrap" }),
  ekResultWrap: makeEl("div", { id: "ekResultWrap", hidden: true }),
  ekResHero: makeEl("div", { id: "ekResHero" }),
  ekResBadge: makeEl("div", { id: "ekResBadge" }),
  ekResScore: makeEl("div", { id: "ekResScore" }),
  ekResMsg: makeEl("div", { id: "ekResMsg" }),
  ekResMeta: makeEl("div", { id: "ekResMeta" }),
  ekResBtns: makeEl("div", { id: "ekResBtns" }),
  ekResNextSheet: makeEl("button", { id: "ekResNextSheet" }),
  ekResRevenge: makeEl("button", { id: "ekResRevenge" })
};
const ctx = {
  console, Math, Date, JSON, Array, Object, Number, String, Boolean,
  setTimeout: (fn) => fn(),
  clearTimeout() {},
  window: null,
  document: {
    getElementById: (id) => els[id] || null,
    createElement: (t) => makeEl(t),
    querySelectorAll: () => [],
    addEventListener() {}
  },
  $: (id) => els[id] || null,
  el: (t, a, ...k) => makeEl(t, a, ...k),
  sfx: { fanfare() {}, ok() {}, nudge() {} },
  saveData() {},
  kmState: () => ({ targetGrade: "4", readingReadAloudDone: {} }),
  ekPassedMap: () => ({}),
  app: {
    DATA: { settings: {} },
    EK: { kind: "part", partKey: "order", grade: "4", title: "語順整序（4級）", ok: 2, ng: 0, total: 2, queue: [{}, {}], missed: [], idkCount: 0, reviewMode: false }
  }
};
ctx.window = ctx;
vm.runInNewContext(finSrc, ctx, { filename: "js/eiken/app-eiken-finish.js" });
const fn = ctx.finishEikenSession || (ctx.EigoFlowEikenFinish && ctx.EigoFlowEikenFinish.finishEikenSession);
if (typeof fn === "function") {
  fn();
  const combined = els.ekResBadge.textContent + "\n" + els.ekResMsg.textContent;
  const count = (combined.match(/全問正解/g) || []).length;
  assert.equal(count, 1, `expected 全問正解 exactly once, got ${count}: ${combined}`);
  assert.ok(els.ekResMsg.textContent.includes("2問"), `ekResMsg must include concrete count: ${els.ekResMsg.textContent}`);
}

console.log("phase-683-dedupe-praise-result: PASS");
