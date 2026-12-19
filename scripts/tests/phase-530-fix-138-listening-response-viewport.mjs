import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const runSrc = fs.readFileSync(path.join(root, "js/eiken/app-eiken-run.js"), "utf8");
const cssSrc = fs.readFileSync(path.join(root, "css/styles.css"), "utf8");

// Minimal DOM mock supporting querySelector, appendChild, replaceChildren, classList
function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    className: String(attrs.class || ""),
    id: String(attrs.id || ""),
    hidden: Boolean(attrs.hidden),
    open: Boolean(attrs.open),
    disabled: Boolean(attrs.disabled),
    style: { cssText: String(attrs.style || "") },
    dataset: {},
    children: [],
    textContent: "",
    classList: {
      add(...cls) {
        const set = new Set(node.className.split(/\s+/).filter(Boolean));
        cls.forEach(c => set.add(c));
        node.className = [...set].join(" ");
      },
      toggle(c, force) {
        const set = new Set(node.className.split(/\s+/).filter(Boolean));
        if (force === undefined ? !set.has(c) : force) set.add(c); else set.delete(c);
        node.className = [...set].join(" ");
      },
      contains(c) {
        return node.className.split(/\s+/).includes(c);
      }
    },
    appendChild(child) {
      if (child && typeof child === "object") {
        if (child._parent && Array.isArray(child._parent.children)) {
          child._parent.children = child._parent.children.filter(x => x !== child);
        }
        child._parent = node;
        node.children.push(child);
      } else if (typeof child === "string" && child) {
        node.textContent += child;
      }
      return child;
    },
    append(...items) { items.forEach(x => node.appendChild(x)); },
    replaceChildren(...items) { node.children = []; node.textContent = ""; items.forEach(x => node.appendChild(x)); },
    querySelector(sel) {
      const mClass = sel.startsWith(".") ? sel.slice(1) : null;
      const mId = sel.startsWith("#") ? sel.slice(1) : null;
      for (const ch of node.children) {
        if (mClass && ch.classList && ch.classList.contains(mClass)) return ch;
        if (mId && ch.id === mId) return ch;
        const found = ch.querySelector ? ch.querySelector(sel) : null;
        if (found) return found;
      }
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      const mClass = sel.startsWith(".") ? sel.slice(1) : null;
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (mClass && ch.classList && ch.classList.contains(mClass)) out.push(ch);
          walk(ch);
        }
      };
      walk(node);
      return out;
    }
  };
  for (const ch of children.flat()) node.appendChild(ch);
  return node;
}

const els = {
  ekPlayBody: makeEl("div", { id: "ekPlayBody" }),
  ekStageWrap: makeEl("div", { id: "ekStageWrap" }),
  ekExplainBox: makeEl("div", { id: "ekExplainBox", hidden: true }),
  ekNextStickyBar: makeEl("div", { id: "ekNextStickyBar", hidden: true }),
  btnEkNext: makeEl("button", { id: "btnEkNext", hidden: true }),
  ekProgBadge: makeEl("span", { id: "ekProgBadge" }),
  ekPartBadge: makeEl("span", { id: "ekPartBadge" }),
  ekOkCnt: makeEl("span", { id: "ekOkCnt" }),
  ekNgCnt: makeEl("span", { id: "ekNgCnt" }),
  ekSpkLive: makeEl("span", { id: "ekSpkLive" }),
  p132ScriptRescueBtn: makeEl("button", { id: "p132ScriptRescueBtn", hidden: true })
};

const sandbox = {
  window: {},
  document: { activeElement: null, querySelector: () => null },
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout, clearTimeout, setInterval, clearInterval,
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp, console
};
sandbox.window = sandbox;
vm.runInNewContext(runSrc, sandbox);

const item = {
  id: "g5_lis_1",
  _part: "listening",
  part: "第1部：応答",
  _pickReason: "🔁 忘れかけ復習",
  script: "A: Do you have a pencil?\nB: Yes, I do.",
  audio: ["Do you have a pencil?", "Yes, I do."],
  opts: ["Yes, I do.", "I have five.", "It is a pencil."],
  ans: 0,
  exp: "Do you have ~? には Yes, I do. で答えます。"
};

const app = {
  $: (id) => els[id] || null,
  el: (tag, attrs, ...children) => makeEl(tag, attrs || {}, ...children),
  toast: () => {},
  sfx: { tap: () => {} },
  soundAllowed: () => false,
  speakDialogue: () => {},
  kmState: () => ({ eikenSolved: {} }),
  recordEikenAnswer: () => {},
  finishEikenSession: () => {},
  DATA: { settings: {} },
  EK: { idx: 0, queue: [item], answered: false, kind: "part", partKey: "listening", ok: 0, ng: 0 }
};

const runner = sandbox.EigoFlowEikenRun.create(app);
runner.loadEikenQuestionBase();

const body = els.ekPlayBody;
const metaRow = body.querySelector(".p530-lis-meta-row");
assert.ok(metaRow, "Listening must render compact .p530-lis-meta-row");
assert.ok(metaRow.querySelector(".p17-part-pill"), ".p17-part-pill must sit inside .p530-lis-meta-row");
assert.ok(metaRow.querySelector(".p494-pick-reason"), ".p494-pick-reason must sit inside .p530-lis-meta-row");

const tipsFold = metaRow.querySelector(".p530-lis-tips-fold");
assert.ok(tipsFold && tipsFold.tagName === "DETAILS", "Tips & intro must be inside collapsible <details class=\"p530-lis-tips-fold\">");
assert.equal(tipsFold.open, false, "Tips fold must start collapsed so choices stay above the fold");
assert.ok(tipsFold.querySelector(".p259-listening-intro"), ".p259-listening-intro must be inside collapsed tips fold");
assert.ok(tipsFold.querySelector(".p8-preread-tip"), ".p8-preread-tip must be inside collapsed tips fold");

const choices = body.querySelectorAll(".ek-choice");
assert.equal(choices.length, 3, "All 3 listening response choices must be rendered");
assert.equal(choices[0].textContent, "1. Yes, I do.");
assert.equal(choices[2].textContent, "3. It is a pencil.");

// CSS viewport rules check
assert.match(
  cssSrc,
  /#viewEiken:has\(#ekStageWrap\[data-part="listening"\]:not\(\[hidden\]\)\)\s+\.p496-reading-guide\s*\{[^}]*display:\s*none;/s,
  "Stage reading guide must be hidden during active listening so choices stay in 1365x647 viewport"
);
assert.match(
  cssSrc,
  /#ekStageWrap\[data-part="listening"\]:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;/s,
  "Listening post-answer Next bar must remain sticky at bottom: 0"
);
assert.match(
  cssSrc,
  /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*?#ekStageWrap\[data-part="listening"\]\s+\.ek-choices\s*\{[^}]*grid-template-columns:\s*1fr\s+1fr;/s,
  "Mobile 390px listening choices must keep 2-column layout"
);

console.log("PASS: phase-530 listening response choices viewport fit (1365x647 & 390px)");
