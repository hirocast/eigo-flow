#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

// Version check (sw/app match && >= 456)
const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 456, `expected version >= 456, got v${swVer}`);

function makeEl(tag) {
  let _innerHTML = "";
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    className: "",
    id: "",
    textContent: "",
    style: { cssText: "" },
    dataset: {},
    hidden: false,
    disabled: false,
    children: [],
    parentNode: null,
    get innerHTML() { return _innerHTML; },
    set innerHTML(v) { _innerHTML = String(v || ""); if (!v) this.children = []; },
    appendChild(c) {
      if (!c) return c;
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    setAttribute() {},
    getAttribute() { return null; },
    addEventListener() {},
    remove() {},
    querySelector(sel) {
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (cls && String(ch.className || "").split(/\s+/).includes(cls)) return ch;
          const sub = walk(ch);
          if (sub) return sub;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (cls && String(ch.className || "").split(/\s+/).includes(cls)) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    }
  };
  return node;
}

const body = makeEl("body");
const ctx = {
  console, Date, Math, Array, Object, String, Number, Boolean, RegExp, Set,
  setTimeout: () => 0,
  clearTimeout: () => {},
  document: {
    body,
    documentElement: makeEl("html"),
    createElement: (tag) => makeEl(tag),
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => []
  },
  window: null,
  localStorage: { getItem: () => null, setItem: () => {} }
};
ctx.window = ctx;

vm.runInNewContext(read("js/data/step-drill-data.js"), ctx, { filename: "js/data/step-drill-data.js" });
vm.runInNewContext(read("js/step/step-drill-suite.js"), ctx, { filename: "js/step/step-drill-suite.js" });

const suite = ctx.EigoFlowKumonSuite;
assert.equal(typeof suite.hasOptionalUnusedWords, "function", "hasOptionalUnusedWords must be exported");

const relSet = suite.PATTERN_DRILLS.find((s) => s.id === "pat_g3_rel");
assert.ok(relSet, "pat_g3_rel set must exist");

// Step 1/5 has no shorter alt -> false; Step 2/5 ("これは日本で作られた時計です。") has shorter alt -> true
assert.equal(suite.hasOptionalUnusedWords(relSet.steps[0]), false, "Step 1/5 without shorter alt should return false");
assert.equal(suite.hasOptionalUnusedWords(relSet.steps[1]), true, "Step 2/5 with shorter alt (which/was unused) must return true");

// Render modal on Step 1/5 -> no unused-words note yet
suite.openPatternDrillModal("3", {
  setId: "pat_g3_rel",
  doneMap: {},
  onSaveDone: () => {}
});
const overlay = body.children[body.children.length - 1];
assert.ok(overlay, "modal overlay must be mounted");
assert.equal(overlay.querySelector(".k15-unused-words-note"), null, "Step 1/5 should not show unused-words note");

// Simulate answering Step 1/5 correctly -> advance to Step 2/5 -> unused-words note MUST appear
const step1Set = { ...relSet, id: "pat_g3_rel_s2", steps: [relSet.steps[1]] };
suite.PATTERN_DRILLS.push(step1Set);
suite.openPatternDrillModal("3", {
  setId: "pat_g3_rel_s2",
  doneMap: {},
  onSaveDone: () => {}
});
const overlay2 = body.children[body.children.length - 1];
const note = overlay2.querySelector(".k15-unused-words-note");
assert.ok(note, "Step 2/5 must render .k15-unused-words-note");
assert.match(note.textContent, /不要な単語/, "notice must explicitly mention 不要な単語");
assert.match(note.textContent, /余る|使い切らなくても/, "notice must clarify words may remain unused");

console.log("PASS: phase-514-fix-50-word-order-unused-words-note");
