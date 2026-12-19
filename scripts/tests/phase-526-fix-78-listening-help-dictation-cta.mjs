import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const runJs = fs.readFileSync(path.join(root, "js/eiken/app-eiken-run.js"), "utf8");
const dictJs = fs.readFileSync(path.join(root, "js/fluency/study-suite-rlu-dictation.js"), "utf8");

// 1. Listening: btnLisHelp must be exposed directly next to btnReplay (outside .ek-lis-opts)
assert.ok(
  runJs.includes("btnReplay,\n          btnLisHelp,\n          modeBadge,"),
  "Listening help button (btnLisHelp) must sit directly next to btnReplay outside .ek-lis-opts"
);
const optsBlockMatch = runJs.match(/class:\s*['"]ek-lis-opts['"][\s\S]*?btnPreview10/);
assert.ok(optsBlockMatch && !optsBlockMatch[0].includes("btnLisHelp"), "btnLisHelp must not be hidden inside .ek-lis-opts");

// 2. Dictation behavioral test: Play is primary before completion, IDK is secondary, Next becomes primary after IDK
function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const listeners = {};
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || "",
    className: attrs.class || "",
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    value: "",
    open: false,
    style: {},
    textContent: "",
    children: [],
    parentNode: null,
    appendChild(c) { if (c && typeof c === "object") { c.parentNode = this; this.children.push(c); } else if (c != null) { this.textContent += String(c); } return c; },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    click() { if (typeof this.onclick === "function") this.onclick(); },
    focus() {},
    showModal() { this.open = true; },
    close() { this.open = false; },
    set innerHTML(v) { if (v === "") { this.children = []; this.textContent = ""; } },
    querySelectorAll(cls) {
      const want = cls.startsWith(".") ? cls.slice(1) : null;
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          if (want && String(c.className || "").split(/\s+/).includes(want)) out.push(c);
          else if (!want && c.tagName === cls.toUpperCase()) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class" || k === "id" || k === "hidden" || k === "disabled" || k === "style") continue;
    node[k] = v;
  }
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const dlg = makeEl("dialog", { id: "p111DictationDlg" });
const appCtx = {
  el: makeEl,
  $: (id) => (id === "p111DictationDlg" ? dlg : null),
  sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
  toast: () => {},
  soundAllowed: () => true,
  speakNow: () => {},
  saveData: () => {},
  p104RecordFsrs: () => {},
  kmState: () => ({}),
  p102DetectConnectedSpeech: () => [],
};
const vmCtx = {
  window: {},
  document: { getElementById: appCtx.$, body: makeEl("body") },
  setTimeout: () => 0,
  Date, Math, Array, Object, String, Number, Boolean, RegExp,
};
vmCtx.window = vmCtx;
vm.runInNewContext(dictJs, vmCtx);

vmCtx.EigoFlowStudySuite.openSentenceDictationModal(appCtx, "I like playing tennis very much.", "テスト");
const playBtn1 = dlg.querySelectorAll(".p526-dict-play-btn")[0];
const idkBtn1 = dlg.querySelectorAll(".p526-dict-idk-btn")[0];
const nextBtn1 = dlg.querySelectorAll(".p526-dict-next-btn")[0];
assert.ok(playBtn1 && playBtn1.className.includes("primary"), "Play button must be primary before input/reveal");
assert.ok(idkBtn1 && idkBtn1.textContent.includes("分からない"), "Reveal button must be labeled as secondary IDK");
assert.ok(nextBtn1 && !nextBtn1.className.includes("primary"), "Next button must be secondary before input/reveal");

idkBtn1.click();
const playBtn2 = dlg.querySelectorAll(".p526-dict-play-btn")[0];
const nextBtn2 = dlg.querySelectorAll(".p526-dict-next-btn")[0];
assert.ok(playBtn2 && !playBtn2.className.includes("primary"), "Play button must demote to secondary once answer is revealed");
assert.ok(nextBtn2 && nextBtn2.className.includes("primary"), "Next button must promote to primary once answer is revealed");

console.log("PASS: phase-526 listening help exposed & dictation primary CTA transitions cleanly");
