import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const styleObj = {};
  if (typeof attrs.style === "string") {
    styleObj.cssText = attrs.style;
    for (const part of attrs.style.split(";")) {
      const [k, v] = part.split(":").map((x) => (x || "").trim());
      if (k && v) styleObj[k] = v;
    }
  }
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || "",
    className: attrs.class || "",
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    open: Boolean(attrs.open),
    style: styleObj,
    textContent: "",
    children: [],
    appendChild(c) {
      if (c && typeof c === "object") this.children.push(c);
      else if (c != null) this.textContent += String(c);
      return c;
    },
    addEventListener() {},
    click() { if (typeof this.onclick === "function") this.onclick(); },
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

const ctx = vm.createContext({ window: {}, globalThis: {}, console });
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInContext(load("js/data/core-banks.js"), ctx);
vm.runInContext(load("js/data/reading-vocab-bridge.js"), ctx);
vm.runInContext(load("js/vocab/reading-slash-flow.js"), ctx);

const api = ctx.EigoFlowReadingSlashFlow;

// 1. buildChunkPairs aligns each English chunk with its paired Japanese gloss
const pairs = api.buildChunkPairs(
  "Notice: We have a new English book corner / on the second floor.",
  [{ en: "second floor", ja: "2階" }],
  null
);
assert.equal(pairs.length, 2, "2 slash-separated chunks produce 2 pairs");
assert.equal(pairs[0].en, "Notice: We have a new English book corner");
assert.ok(pairs[0].ja.includes("お知らせ") || pairs[0].ja.includes("英語の本コーナー"), `Chunk 1 gloss: ${pairs[0].ja}`);
assert.equal(pairs[1].en, "on the second floor.");
assert.equal(pairs[1].ja, "2階", "Chunk 2 gloss aligns directly under 'on the second floor.'");

// Tested vocab meaning is masked inside chunk pair gloss
const maskedPairs = api.buildChunkPairs(
  "Please do not eat or drink / in the library.",
  [{ en: "library", ja: "図書館" }],
  { library: true }
);
assert.ok(!maskedPairs[1].ja.includes("図書館"), "Tested vocab meaning must not leak in chunk pair gloss");
assert.ok(maskedPairs[1].ja.includes("本文で確認"), "Tested vocab chunk gloss shows non-spoiler hint");

// 2. DOM verification: interlinear ruby-style layout & toggle button reveals chunk-level JA directly under EN
const p5 = ctx.EIGO_FLOW_EIKEN_DATA["5"].reading[0];
const q1 = Object.assign({}, p5.questions[0], { passageId: p5.id, passageTitle: p5.title, passage: p5.passage, _part: "reading" });
const panels = api.buildReadingFlowPanels(q1, makeEl("div"), {
  el: makeEl,
  bridgeApi: ctx.EIGO_FLOW_READING_VOCAB_BRIDGE,
  kmState: () => ({}),
  saveData: () => {},
  grade: "5",
  queueLen: 5,
});

const rows = panels.flowBar.querySelectorAll(".p653-short-slash-row");
assert.ok(rows.length >= 3, "At least 3 short slash rows rendered");
const firstRow = rows[0];
const rubyRow = firstRow.querySelector(".p538-chunk-ruby-row");
assert.ok(rubyRow, "Each short slash row must render .p538-chunk-ruby-row");
const pairNodes = rubyRow.querySelectorAll(".p538-chunk-pair");
assert.ok(pairNodes.length >= 1, "Ruby row must contain .p538-chunk-pair nodes");

for (const pn of pairNodes) {
  assert.ok(String(pn.style.cssText || "").includes("flex-direction:column"), "Chunk pair must stack JA directly below EN");
  const enNode = pn.querySelector(".p538-chunk-en");
  const jaNode = pn.querySelector(".p538-chunk-ja");
  assert.ok(enNode && enNode.textContent.trim().length > 0, "Chunk pair has English text");
  assert.ok(jaNode && jaNode.textContent.trim().length > 0, "Chunk pair has paired Japanese gloss");
  assert.equal(jaNode.style.display, "none", "Chunk JA starts hidden until user clicks reveal");
}

const toggleBtn = firstRow.querySelector(".p724-chunk-ja-btn");
assert.ok(toggleBtn, "Toggle button .p724-chunk-ja-btn must exist");
toggleBtn.click();
for (const pn of pairNodes) {
  assert.equal(pn.querySelector(".p538-chunk-ja").style.display, "inline", "Clicking reveal shows each chunk JA directly beneath its EN chunk");
}
toggleBtn.click();
for (const pn of pairNodes) {
  assert.equal(pn.querySelector(".p538-chunk-ja").style.display, "none", "Clicking hide conceals each chunk JA again");
}

console.log("PASS: phase-538-fix-42-slash-chunk-ja-ruby");
