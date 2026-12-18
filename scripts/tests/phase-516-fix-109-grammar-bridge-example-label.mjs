#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 458, `expected version >= 458, got v${swVer}`);

function makeEl(tag, attrs = {}, ...kids) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    className: (attrs && attrs.class) || "",
    id: (attrs && attrs.id) || "",
    style: { cssText: (attrs && attrs.style) || "" },
    dataset: {},
    hidden: false,
    children: [],
    textContent: "",
    appendChild(c) {
      if (!c) return c;
      if (typeof c === "string" || typeof c === "number") { this.textContent += String(c); return c; }
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    append(...items) {
      for (const it of items.flat()) {
        if (it == null || it === false) continue;
        this.appendChild(it);
      }
    },
    replaceChildren(...items) {
      this.children = [];
      this.textContent = "";
      this.append(...items);
    },
    setAttribute() {},
    addEventListener() {},
    remove() {}
  };
  node.append(...kids);
  return node;
}

function collectText(node) {
  if (!node) return "";
  return String(node.textContent || "") + " " + (node.children || []).map(collectText).join(" ");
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
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {}
  },
  EIGO_FLOW_READING_VOCAB_BRIDGE: {
    getBridgeGrammar: () => ({
      unitId: "k3_4",
      label: "関係代名詞 who",
      tip: "後ろから人を説明する",
      example: "give them to people who need them"
    }),
    getBridgeWords: () => []
  },
  window: null
};
ctx.window = ctx;

vm.runInNewContext(read("js/eiken/app-eiken-aux.js"), ctx, { filename: "js/eiken/app-eiken-aux.js" });

const app = {
  SPEEDS: {},
  KUMON_UNITS: [{ id: "k3_4", title: "Unit 3-4：関係代名詞", examples: [] }],
  $: () => null,
  cleanEn: (s) => s,
  el: makeEl,
  saveData: () => {},
  HAS_TTS: false,
  SpeechRecAPI: null,
  sfx: { tap: () => {}, ok: () => {}, ng: () => {} },
  soundAllowed: () => false,
  pickEnVoice: () => null,
  buildProsodyParts: () => [],
  stopSpeech: () => {},
  speakNow: () => {},
  stopMicRec: () => {},
  normalizeWords: (s) => s,
  evaluatePronunciation: () => ({}),
  toast: () => {},
  renderHome: () => {},
  kmState: () => ({}),
  p116VerifyReadAloudMatch: () => false,
  p111OpenReadAndLookUpModal: () => {},
  p101CalcReadLimitSec: () => 60,
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  k13RecordReadingAction: () => {},
  k13EvaluateReadingClear: () => ({}),
  k13BuildStepBadgeRow: () => null,
  p67LaunchConfetti: () => {}
};

const aux = ctx.EigoFlowEikenAux.create(app, {});
aux.p94OpenGrammarBridge("er3_test", () => {});

const rendered = collectText(body);
assert.ok(rendered.includes("📖 実例："), "grammar bridge must label short phrase examples as 📖 実例：");
assert.ok(!rendered.includes("長文の実例"), "grammar bridge must not label short phrase examples as 長文の実例");
assert.ok(rendered.includes("give them to people who need them"), "example text must still be rendered");

console.log("PASS: phase-516-fix-109-grammar-bridge-example-label");
