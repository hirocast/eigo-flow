import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

// 1. Behavioral test for sanitizeBulletCircledNumbers & viewHome current-step highlight
function makeNode(tag, id = "") {
  return {
    tagName: tag.toUpperCase(),
    id,
    className: "",
    textContent: "",
    innerHTML: "",
    style: { cssText: "" },
    attrs: {},
    children: [],
    parentNode: null,
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    insertBefore(c) { c.parentNode = this; this.children.unshift(c); return c; }
  };
}

const homeRoot = makeNode("section", "viewHome");
const heroBtn = makeNode("button");
heroBtn.textContent = "長文読解をはじめる";
const byId = { viewHome: homeRoot };
const doc = {
  getElementById: (id) => byId[id] || null,
  createElement: (tag) => { const n = makeNode(tag); return n; },
  querySelector: (sel) => (sel.includes("p85-main-cta") ? heroBtn : null)
};
const ctx = vm.createContext({ window: {}, globalThis: {}, document: doc, console });
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInContext(read("js/core/stage-reading-guide.js"), ctx);

const api = ctx.EigoFlowStageReadingGuide;
assert.ok(typeof api.sanitizeBulletCircledNumbers === "function", "sanitizeBulletCircledNumbers must be exported");

// Bullet circled numbers are converted to 1. / 2.
const s1 = api.sanitizeBulletCircledNumbers("①Students＝生徒たち ②can borrow＝借りることができる");
assert.ok(!/[①②③④⑤]/.test(s1) && s1.includes("1. Students") && s1.includes("2. can borrow"), `Unexpected bullet output: ${s1}`);
const s2 = api.sanitizeBulletCircledNumbers("①正解の手がかり… ②ひっかけの見分け方…");
assert.ok(!/[①②③④⑤]/.test(s2) && s2.includes("1. 正解の手がかり") && s2.includes("2. ひっかけの見分け方"), `Unexpected exp output: ${s2}`);

// 5-step labels MUST remain circled numbers
const s5 = api.sanitizeBulletCircledNumbers("①単語→②構文解説→③構文練習→④単文スラッシュ→⑤長文");
assert.equal(s5, "①単語→②構文解説→③構文練習→④単文スラッシュ→⑤長文", "5-step labels must preserve circled numbers");

// Home 5-step band must highlight the current step (is-current)
const homeBox = api.renderForView("viewHome");
assert.ok(homeBox, "viewHome guide must render");
assert.equal(homeBox.getAttribute("data-p496-step"), "5", "Home band must infer step 5 when hero CTA targets 長文");
assert.ok(homeBox.innerHTML.includes("p496-step-pill is-current"), "Home 5-step band must highlight active step with is-current");

// Default home step falls back to step 1 when hero CTA is generic
heroBtn.textContent = "忘れかけ復習をはじめる";
const homeBoxDefault = api.renderForView("viewHome");
assert.equal(homeBoxDefault.getAttribute("data-p496-step"), "1", "Home band must highlight step 1 by default");
assert.ok(homeBoxDefault.innerHTML.includes("p496-step-pill is-current"), "Default home band must still highlight current step");

// 2. Source checks: bullet circled numbers removed from reading-vocab-bridge / aux / writing / time-attack / output
const bridgeSrc = read("js/data/reading-vocab-bridge.js");
assert.ok(!bridgeSrc.includes("① can＋"), "er5_1 grammar tip must not use ① for bullets");
const auxSrc = read("js/eiken/app-eiken-aux.js");
assert.ok(!auxSrc.includes("手順：①"), "app-eiken-aux.js must use 手順1 instead of 手順：①");
const waSrc = read("js/eiken/app-writing-accent.js");
assert.ok(!waSrc.includes("① あいさつ＋返答") && !waSrc.includes("① I think"), "app-writing-accent.js must use 1./2./3. for writing steps");
const taSrc = read("js/vocab/vocab-time-attack.js");
assert.ok(!taSrc.includes("① <strong>1周目"), "vocab-time-attack.js must use 手順1 instead of ①");
const recSrc = read("js/eiken/eiken-answer-recorder.js");
assert.ok(recSrc.includes("sanitizeBulletCircledNumbers"), "eiken-answer-recorder.js must sanitize bullet circled numbers");

console.log("PASS phase-542-fix-145-circled-nums-5steps-only");
