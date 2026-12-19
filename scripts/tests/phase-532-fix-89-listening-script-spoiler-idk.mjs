import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const runSrc = fs.readFileSync(path.join(root, "js/eiken/app-eiken-run.js"), "utf8");
const cssSrc = fs.readFileSync(path.join(root, "css/styles.css"), "utf8");

function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    className: String((attrs && attrs.class) || ""),
    id: String((attrs && attrs.id) || ""),
    hidden: Boolean(attrs && attrs.hidden),
    open: Boolean(attrs && attrs.open),
    disabled: Boolean(attrs && attrs.disabled),
    onclick: (attrs && typeof attrs.onclick === "function") ? attrs.onclick : null,
    style: { cssText: String((attrs && attrs.style) || "") },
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
    click() {
      if (!node.disabled && typeof node.onclick === "function") node.onclick();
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
      const mTag = !mClass ? sel.toUpperCase() : null;
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (mClass && ch.classList && ch.classList.contains(mClass)) out.push(ch);
          else if (mTag && ch.tagName === mTag) out.push(ch);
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

function collectVisibleText(node) {
  if (!node || node.hidden) return "";
  let txt = node.textContent || "";
  for (const ch of node.children || []) txt += " " + collectVisibleText(ch);
  return txt;
}

function runScenario({ grade = "5", isMock = false, silentMode = false, scriptJa = "" } = {}) {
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
  const recorded = [];
  const sandbox = {
    window: {},
    document: { activeElement: null, querySelector: () => null },
    localStorage: { getItem: () => null, setItem: () => {} },
    speechSynthesis: { cancel: () => {} },
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    Date,
    Math,
    Set,
    Array,
    String,
    Number,
    Boolean,
    Object,
    RegExp,
    JSON
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(runSrc, sandbox, { filename: "js/eiken/app-eiken-run.js" });

  const item = {
    id: `el${grade}_12`,
    _part: "listening",
    part: "第2部：会話",
    audio: [
      "Can you play the guitar, Ken?",
      "No, I cannot. But I can play the piano very well.",
      "Question: What can Ken play?"
    ],
    script: "A: Can you play the guitar, Ken?\nB: No, I cannot. But I can play the piano very well.\nQ: What can Ken play?",
    scriptJa,
    opts: ["The guitar", "The piano", "The violin", "Soccer"],
    ans: 1,
    exp: "ピアノ（the piano）を上手に弾けると言っています。"
  };

  const app = {
    $: (id) => els[id] || null,
    el: makeEl,
    DATA: { settings: { silentMode, sound: !silentMode }, eiken: {} },
    EK: {
      grade,
      part: isMock ? "mock" : "listening",
      mode: isMock ? "mock" : "practice",
      isMock,
      reviewMode: isMock,
      submitted: false,
      kind: isMock ? "mock" : "part",
      partKey: "listening",
      queue: [item],
      idx: 0,
      answered: false,
      ok: 0,
      ng: 0,
      draftAnswers: {}
    },
    sfx: { tap: () => {} },
    toast: () => {},
    soundAllowed: () => !silentMode,
    speakDialogue: () => {},
    stopSpeech: () => {},
    ekPartLabel: () => "リスニング",
    kmState: () => ({ eikenSolved: {} }),
    finishEikenSession: () => {},
    p65IsDraftAnswered: () => false,
    p65RenderMockReviewBar: () => {},
    p259UpdateStageProgress: () => {},
    recordEikenAnswer: (it, isOk, exp, chosen) => {
      app.EK.answered = true;
      recorded.push({ id: it.id, isOk, chosen });
    }
  };
  const runner = sandbox.EigoFlowEikenRun.create(app);
  runner.loadEikenQuestionBase();
  return { els, app, recorded };
}

// 1. Audio practice mode (Grade 5, 4, 3): script must be hidden before play/answer & IDK button present
for (const grade of ["5", "4", "3"]) {
  const { els, recorded } = runScenario({ grade, isMock: false, silentMode: false });
  const scriptBox = els.ekPlayBody.querySelector(".p728-script-box");
  const scriptBody = els.ekPlayBody.querySelector(".p728-script-body");
  assert.ok(scriptBox, `Grade ${grade}: scriptBox must exist`);
  assert.equal(scriptBox.hidden, true, `Grade ${grade}: scriptBox must be hidden before play/answer`);
  assert.equal(scriptBody.textContent, "", `Grade ${grade}: scriptBody must not contain dialogue spoiler before play/answer`);
  assert.ok(!collectVisibleText(els.ekPlayBody).includes("Can you play the guitar"), `Grade ${grade}: visible DOM must not leak listening script before play`);

  const idkBtn = els.ekPlayBody.querySelector("#btnEkLisIdk");
  assert.ok(idkBtn, `Grade ${grade}: #btnEkLisIdk must exist in listening practice`);
  assert.equal(idkBtn.hidden, false, `Grade ${grade}: #btnEkLisIdk must be visible before answer`);
  assert.ok(idkBtn.textContent.includes("分からない"), `Grade ${grade}: IDK button text must mention 分からない`);

  const intro = els.ekPlayBody.querySelector(".p259-listening-intro");
  assert.ok(intro && intro.textContent.includes("分からない"), `Grade ${grade}: practice intro should mention 分からない when button is present`);

  // Clicking IDK hides IDK button, reveals scriptBox, and records （分からない）
  idkBtn.click();
  assert.equal(idkBtn.hidden, true, `Grade ${grade}: IDK button hides after click`);
  assert.equal(scriptBox.hidden, false, `Grade ${grade}: scriptBox reveals after IDK click`);
  assert.ok(scriptBody.textContent.includes("Can you play the guitar"), `Grade ${grade}: script revealed after answer`);
  assert.equal(recorded.length, 1);
  assert.equal(recorded[0].chosen, "（分からない）");
}

// 2. Mock review mode: no IDK button AND intro copy must NOT falsely promise 「分からない」
{
  const { els } = runScenario({ grade: "5", isMock: true, silentMode: false });
  const scriptBox = els.ekPlayBody.querySelector(".p728-script-box");
  assert.equal(scriptBox.hidden, true, "Mock mode: scriptBox must be hidden initially");
  const idkBtn = els.ekPlayBody.querySelector("#btnEkLisIdk");
  assert.equal(idkBtn, null, "Mock mode: IDK button must not be rendered");
  const intro = els.ekPlayBody.querySelector(".p259-listening-intro");
  assert.ok(intro && !intro.textContent.includes("分からない"), "Mock mode: intro must not mention missing 分からない button");
}

// 3. Silent mode: script stays hidden until explicitly opened, help button is accurate and opens script even without scriptJa
{
  const { els, app } = runScenario({ grade: "5", isMock: false, silentMode: true, scriptJa: "" });
  app.EK._p249QuestionShownAt = Date.now() - 1000;
  const scriptBox = els.ekPlayBody.querySelector(".p728-script-box");
  const scriptBody = els.ekPlayBody.querySelector(".p728-script-body");
  assert.equal(scriptBox.hidden, true, "Silent mode: scriptBox starts hidden");
  const helpBtn = els.ekPlayBody.querySelectorAll("button").find(b => b.textContent.includes("文字で見る（スクリプト）") && b.id !== "p132ScriptRescueBtn");
  assert.ok(helpBtn, "Silent mode: help button must show 文字で見る（スクリプト） while script is hidden");
  helpBtn.click();
  assert.equal(scriptBox.hidden, false, "Silent mode: clicking help button must reveal scriptBox even when scriptJa is empty");
  assert.ok(scriptBody.textContent.includes("Can you play the guitar"), "Silent mode: script body populated on click");
}

// 4. CSS guard check
assert.ok(cssSrc.includes('#ekStageWrap[data-part="listening"] .p728-script-box[hidden]'), "CSS must explicitly guard hidden listening script box");
assert.ok(cssSrc.includes(".p89-lis-idk-btn"), "CSS must style full-width .p89-lis-idk-btn");

console.log("PASS: phase-532-fix-89-listening-script-spoiler-idk");
