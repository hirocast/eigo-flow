import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || "div").toUpperCase(),
    attrs: {},
    children: [],
    style: {},
    textContent: "",
    _innerHTML: "",
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) { this._innerHTML = String(v || ""); if (!this._innerHTML) { this.children = []; this.textContent = ""; } },
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    appendChild(c) {
      if (c == null) return c;
      if (typeof c === "string" || typeof c === "number") this.textContent += String(c);
      else this.children.push(c);
      return c;
    },
    replaceChildren(...xs) { this.children = []; this.textContent = ""; xs.forEach(x => this.appendChild(x)); },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== "object") return;
        if (sel === "button" && n.tagName === "BUTTON") out.push(n);
        else if (sel.startsWith("[") && sel.endsWith("]")) {
          const inner = sel.slice(1, -1);
          const [k, v] = inner.split("=");
          if (n.attrs && k in n.attrs) {
            if (v === undefined || String(n.attrs[k]) === v.replace(/^["']|["']$/g, "")) out.push(n);
          }
        }
        (n.children || []).forEach(walk);
      };
      walk(this);
      return out;
    },
    scrollIntoView() {}
  };
  if (attrs && typeof attrs === "object") {
    for (const [k, v] of Object.entries(attrs)) {
      node.attrs[k] = v;
      if (k === "id") node.id = v;
      else if (k === "class") node.className = v;
      else if (k === "style") node.style.cssText = v;
      else node[k] = v;
    }
  }
  children.flat().forEach(c => { if (c != null) node.appendChild(c); });
  return node;
}

function collectText(node) {
  let t = node.textContent || "";
  for (const ch of (node.children || [])) t += " " + collectText(ch);
  return t;
}

const domById = {};
const sandbox = {
  window: {},
  document: {
    getElementById: (id) => domById[id] || null,
    body: { appendChild(n) { if (n.id) domById[n.id] = n; return n; } },
    querySelectorAll: () => []
  },
  console, Date, Math, Set, Array, Object, String, Number, JSON
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(read("js/data/core-logic-data.js"), sandbox);
vm.runInContext(read("js/vocab/core-logic.js"), sandbox);
vm.runInContext(read("js/home/app-core-modals.js") + "\n" + read("js/home/core-logic-modal.js"), sandbox);

const CL = sandbox.window.EIGO_FLOW_CORE_LOGIC;
assert.ok(CL && CL.CORE_PRACTICE_QUIZZES, "CORE_PRACTICE_QUIZZES must be exported on EIGO_FLOW_CORE_LOGIC");

// 1. Every single grammar core must have >= 2 valid exam-style 4-choice practice questions
for (const g of CL.GRAMMAR_CORES) {
  const pq = CL.CORE_PRACTICE_QUIZZES[g.id];
  assert.ok(Array.isArray(pq) && pq.length >= 2, `${g.id} must have >= 2 practice questions`);
  for (const item of pq) {
    assert.ok(item.q && item.q.includes("(   )"), `${g.id} practice item must be in-context fill-in-the-blank`);
    assert.equal(item.opts.length, 4, `${g.id} practice item must have 4 options`);
    assert.ok(item.ans >= 0 && item.ans < 4, `${g.id} practice ans out of bounds`);
    assert.ok(["core", "trap", "why", "exam"].includes(item.guideSection), `${g.id} guideSection must be valid`);
    assert.ok(item.why && item.why.length >= 10, `${g.id} practice why must be present`);
  }
}

// 2. Behavioral flow: ① 解説 -> ② 理解確認 (3/3) -> ③ 実戦確認 (miss -> jump to exact guide section -> resume -> clear)
const kmStore = { targetGrade: "3", coreQuizCleared: {}, coreQuizScores: {}, corePracticeCleared: {} };
const app = {
  DATA: { kumon: kmStore, settings: {} },
  $: (id) => domById[id] || null,
  el: makeEl,
  kmState: () => kmStore,
  getLocalDateStr: () => "2026-12-19",
  saveData: () => {},
  sfx: { tap() {}, ok() {}, ng() {} },
  soundAllowed: () => false,
  speakNow: () => {},
  toast: () => {},
  renderHome: () => {},
  p90ShuffleChoiceItem: (q) => q,
  wrapFn() {}
};

const mod = sandbox.window.EigoFlowCoreModals.create(app);
mod.p107OpenCoreLogicModal("grammar", "if_when_present");
const dlg = domById["p107CoreLogicDlg"];
assert.ok(dlg, "p107CoreLogicDlg must be created");

const cardText = collectText(dlg);
assert.ok(cardText.includes("① 解説") && cardText.includes("② 理解確認") && cardText.includes("③ 実戦確認"), "Card must display 3-step progression");
assert.ok(dlg.querySelectorAll("[data-grammar-practice-btn]").length === 1, "Card must expose Step 3 practice button");

// Complete Step 2 (理解確認) all 3 correct
const startBtn = dlg.querySelectorAll("button").find(b => b.textContent.includes("理解チェック"));
assert.ok(startBtn, "Start understanding quiz button must exist");
startBtn.onclick();
const uQs = CL.CORE_QUIZZES.if_when_present;
for (let i = 0; i < uQs.length; i++) {
  const btns = dlg.querySelectorAll("button").filter(b => /^[1-4]\.\s/.test(b.textContent));
  const okBtn = btns.find(b => b.textContent.includes(uQs[i].opts[uQs[i].ans])) || btns[uQs[i].ans];
  okBtn.onclick();
  const nxt = dlg.querySelectorAll("button").find(b => b.textContent.includes("次の問題へ") || b.textContent.includes("結果を見る"));
  nxt.onclick();
}

// Cleared Step 2 must surface Step 3 practice CTA
const startPracticeBtn = dlg.querySelectorAll("[data-quiz-start-practice]")[0];
assert.ok(startPracticeBtn, "Step 2 clear screen must offer Step 3 practice CTA");
startPracticeBtn.onclick();
assert.ok(collectText(dlg).includes("③ 実戦確認"), "Must enter Step 3 practice quiz");

// Miss Q1 in Step 3 -> jump back to exact explanation section
const pQs = CL.CORE_PRACTICE_QUIZZES.if_when_present;
const p1Btns = dlg.querySelectorAll("button").filter(b => /^[1-4]\.\s/.test(b.textContent));
const p1Wrong = p1Btns.find(b => b.textContent.replace(/^[1-4]\.\s*/, "") !== pQs[0].opts[pQs[0].ans]);
p1Wrong.onclick();
const jumpBtn = dlg.querySelectorAll("[data-quiz-jump-section]")[0];
assert.ok(jumpBtn, "Wrong answer in Step 3 must offer 1-tap jump to relevant explanation section");
const targetSec = jumpBtn.attrs["data-quiz-jump-section"];
jumpBtn.onclick();

// Back on explanation card with highlighted section and resume button
const secNode = dlg.querySelectorAll(`[data-guide-section="${targetSec}"]`)[0];
assert.ok(secNode && String(secNode.className || "").includes("p531-hl"), "Target explanation section must be highlighted");
const resumeBtn = dlg.querySelectorAll("[data-resume-practice-btn]")[0];
assert.ok(resumeBtn, "Resume button must appear after jumping from practice miss");
resumeBtn.onclick();

// Advance from Q1 -> Q2 (answer right) -> retry missed Q1 (answer right) -> all clear!
const nxtAfterResume = dlg.querySelectorAll("button").find(b => b.textContent.includes("次の問題へ"));
nxtAfterResume.onclick();
const p2Btns = dlg.querySelectorAll("button").filter(b => /^[1-4]\.\s/.test(b.textContent));
const p2Right = p2Btns.find(b => b.textContent.replace(/^[1-4]\.\s*/, "") === pQs[1].opts[pQs[1].ans]);
p2Right.onclick();
dlg.querySelectorAll("button").find(b => b.textContent.includes("結果を見る")).onclick();

// Retry the 1 missed practice question
const retryMissed = dlg.querySelectorAll("[data-quiz-retry-missed]")[0];
assert.ok(retryMissed, "Missed practice question must require retry");
retryMissed.onclick();
const retryBtns = dlg.querySelectorAll("button").filter(b => /^[1-4]\.\s/.test(b.textContent));
const retryRight = retryBtns.find(b => b.textContent.replace(/^[1-4]\.\s*/, "") === pQs[0].opts[pQs[0].ans]);
retryRight.onclick();
dlg.querySelectorAll("button").find(b => b.textContent.includes("結果を見る")).onclick();

assert.equal(kmStore.corePracticeCleared.if_when_present, "2026-12-19", "corePracticeCleared must record completion date");
assert.ok(collectText(dlg).includes("①解説 → ②理解確認 → ③実戦確認 すべてクリア"), "Final clear screen must celebrate full 3-step completion");

console.log("PASS: phase-531 grammar guide 3-step flow (explain -> understanding -> in-context practice + miss-to-section jump)");
