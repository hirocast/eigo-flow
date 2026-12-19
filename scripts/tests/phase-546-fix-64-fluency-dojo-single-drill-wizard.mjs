import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const growthJs = read("js/fluency/app-fluency-growth.js");
const css = read("css/styles.css");

// 1. CSS guarantees .fl-tabs[hidden] is not overridden by display:grid
assert.match(css, /\.fl-tabs\[hidden\]\s*\{[^}]*display:\s*none\s*!important;/s, ".fl-tabs[hidden] must enforce display:none !important");

// 2. Behavioral VM test: active drill hides tabBar & shadowing gates completion behind 0.75 -> 1.0 -> 1.25 playback
function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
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
    appendChild(c) { if (c && typeof c === "object") { c.parentNode = this; this.children.push(c); } else if (c != null) { this.textContent += String(c); } return c; },
    insertBefore(c, ref) {
      if (!c) return c;
      c.parentNode = this;
      const i = this.children.indexOf(ref);
      if (i >= 0) this.children.splice(i, 0, c);
      else this.children.push(c);
      return c;
    },
    replaceChildren(...xs) { this.children = []; this.textContent = ""; xs.forEach((x) => this.appendChild(x)); },
    click() { if (!this.disabled && typeof this.onclick === "function") this.onclick(); },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class" || k === "id" || k === "hidden" || k === "disabled") continue;
    node[k] = v;
  }
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const cardWrap = makeEl("div", { class: "card" });
const tabBar = makeEl("div", { class: "fl-tabs" });
const flTabFlash = makeEl("button", { id: "flTabFlash" });
const flTabShadow = makeEl("button", { id: "flTabShadow" });
const flTabConv = makeEl("button", { id: "flTabConv" });
tabBar.appendChild(flTabFlash);
tabBar.appendChild(flTabShadow);
tabBar.appendChild(flTabConv);
const flBody = makeEl("div", { id: "flBody" });
const flProgBadge = makeEl("span", { id: "flProgBadge" });
cardWrap.appendChild(tabBar);
cardWrap.appendChild(flBody);

const domById = { flTabFlash, flTabShadow, flTabConv, flBody, flProgBadge };
const findById = (id) => {
  if (domById[id]) return domById[id];
  const walk = (n) => {
    if (n.id === id) return n;
    for (const c of n.children || []) {
      const f = walk(c);
      if (f) return f;
    }
    return null;
  };
  return walk(cardWrap);
};

const ctx = {
  window: {},
  document: { getElementById: findById },
  localStorage: { getItem: () => null, setItem: () => {} },
  setInterval: () => 1,
  clearInterval: () => {},
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp,
};
ctx.window = ctx;
vm.runInNewContext(growthJs, ctx);

const spokenRates = [];
const ks = { fluencySolved: {} };
const app = {
  DATA: { settings: { sound: true } },
  flTab: "shadow",
  flIdx: 0,
  FL_FLASH_ITEMS: [],
  FL_SHADOW_ITEMS: [{ id: "sh1", title: "テスト", en: "I want to go to Kyoto.", ja: "京都に行きたい。", link: "want to -> wanna" }],
  FL_CONV_ITEMS: [],
  P5_ROLEPLAY_SCENARIOS: [],
  $: findById,
  el: makeEl,
  saveData: () => {},
  sfx: { tap: () => {}, ok: () => {} },
  soundAllowed: () => true,
  flSpeakRate: (_txt, rate) => { spokenRates.push(rate); },
  kmState: () => ks,
  showView: () => {},
  renderHome: () => {},
  renderFluencyDojo: () => {},
  wrapFn: () => {},
};

const mod = ctx.EigoFlowFluencyGrowth.create(app);
mod.renderFluencyDojoBase();

// Tab bar must be hidden during active drill
assert.equal(tabBar.hidden, true, ".fl-tabs must be hidden during active drill");
const switchBtn = findById("btnP546FlSwitchMode");
assert.ok(switchBtn, "mode switch toggle button must exist");
switchBtn.click();
assert.equal(tabBar.hidden, false, "clicking switch button reveals .fl-tabs");
switchBtn.click();
assert.equal(tabBar.hidden, true, "clicking switch button again hides .fl-tabs");

// Shadowing: sequential 0.75 -> 1.0 -> 1.25 playback before Done CTA appears
const playBtn = findById("p546ShadowPlayBtn");
const doneBtn = findById("p546ShadowDoneBtn");
assert.ok(playBtn && doneBtn, "shadow play and done buttons must exist");
assert.equal(doneBtn.hidden, true, "done button must stay hidden until 3 speeds are played");

playBtn.click();
assert.deepEqual(spokenRates, [0.75]);
assert.equal(doneBtn.hidden, true, "done button still hidden after 1st speed");

playBtn.click();
assert.deepEqual(spokenRates, [0.75, 1.0]);
assert.equal(doneBtn.hidden, true, "done button still hidden after 2nd speed");

playBtn.click();
assert.deepEqual(spokenRates, [0.75, 1.0, 1.25]);
assert.equal(doneBtn.hidden, false, "done button must unlock after all 3 speeds played");

// Version & size guard
const swVer = read("sw.js").match(/CACHE_NAME\s*=\s*\x27eigo-flow-v(\d+)\x27/)?.[1];
const appVer = read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/)?.[1];
assert.equal(swVer, appVer);
assert.ok(Number(swVer) >= 487);
const growthBytes = fs.statSync(path.join(root, "js/fluency/app-fluency-growth.js")).size;
assert.ok(growthBytes < 81920, `app-fluency-growth.js must stay < 80 KiB (got ${growthBytes} B)`);

console.log(`PASS: phase-546-fix-64-fluency-dojo-single-drill-wizard (v${swVer}, growth=${growthBytes}B, hidden tabs + 3-speed shadow gate OK)`);
