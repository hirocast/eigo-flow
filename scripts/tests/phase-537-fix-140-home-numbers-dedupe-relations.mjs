import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(process.cwd());
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function mkNode(tag, id, cls, text = "") {
  const node = {
    tagName: String(tag || "DIV").toUpperCase(),
    id: id || "",
    className: cls || "",
    textContent: text,
    hidden: false,
    style: { display: "", cssText: "" },
    children: [],
    classList: {
      add(c) { node.className = (node.className + " " + c).trim(); },
      remove() {},
      contains(c) { return String(node.className).split(/\s+/).includes(c); },
    },
    appendChild(c) { this.children.push(c); return c; },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const parts = sel.split(/\s+/).filter(Boolean);
      const matchOne = (n, s) => {
        if (s.startsWith("#")) return n.id === s.slice(1);
        if (s.startsWith(".")) return String(n.className || "").split(/\s+/).includes(s.slice(1));
        return n.tagName === s.toUpperCase();
      };
      const walk = (n) => {
        for (const c of n.children || []) {
          if (parts.length === 1 && matchOne(c, parts[0])) out.push(c);
          else if (parts.length === 2 && matchOne(n, parts[0]) && matchOne(c, parts[1])) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
  };
  return node;
}

// 1. Verify numeric-display-unify.js dedupes overall%, today count, pacing banner, exam date, and clarifies 39 vs 278 populations
const overallPill = mkNode("span", "", "p67-g-pill", "全体 27%");
const todayPill = mkNode("span", "", "p67-g-pill", "今日の進み具合 0/3セット");
const vocabPill = mkNode("span", "p360VocabTouchPill", "p67-g-pill", "⚡ 単語接触 0/30語");
const growthPills = mkNode("div", "", "p67-growth-pills");
growthPills.appendChild(overallPill);
growthPills.appendChild(todayPill);
growthPills.appendChild(vocabPill);

const pacingBanner = mkNode("div", "", "p117-pacing-banner", "🛟 今日はかるめ（3枚でOK・試験日逆算の通常目安 10枚は今日はお休み）");
const printStack = mkNode("div", "", "p116-print-stack", "📚 今日のプリント 0/3枚");

const memBox = mkNode("div", "", "p106-mem-box");
const memExamSpan = mkNode("span", "", "", "現在保持率 71% ｜ 試験日(2027-01-15)目標 90% (放置予測 40%)");
const memDueBtn = mkNode("button", "", "btn xs", "🧠 忘れかけ(278問)");
const memLeechBtn = mkNode("button", "", "btn xs", "🩹 記憶カードの要復習(39件)");
memBox.appendChild(memExamSpan);
memBox.appendChild(memDueBtn);
memBox.appendChild(memLeechBtn);

const viewHome = mkNode("section", "viewHome", "");
viewHome.appendChild(growthPills);
viewHome.appendChild(pacingBanner);
viewHome.appendChild(printStack);
viewHome.appendChild(memBox);

const gposStage = mkNode("span", "gposStage", "");
const gposOverall = mkNode("span", "gposOverall", "");
const gposBarFill = mkNode("div", "gposBarFill", "");
const gposToday = mkNode("span", "gposToday", "");
const gposDays = mkNode("span", "gposDays", "");
const globalPosBar = mkNode("div", "globalPosBar", "");
const byId = { globalPosBar, gposStage, gposOverall, gposBarFill, gposToday, gposDays, viewHome };

const doc = {
  getElementById: (id) => byId[id] || null,
  querySelector: () => null,
  createElement: (tag) => mkNode(tag, "", ""),
};

const uCtx = vm.createContext({
  window: { EigoFlowApp: { kmState: () => ({ targetGrade: "5" }) } },
  Date, Math, Number, String, Object, Array, RegExp, console,
});
vm.runInContext(load("js/home/numeric-display-unify.js"), uCtx);

uCtx.window.EigoFlowNumericDisplayUnify.updateGlobalPosBar(
  doc,
  () => ({ done: 0, goal: 3 }),
  () => ({ overallPct: 27, daysLeft: 27 })
);

assert.equal(overallPill.style.display, "none", "Duplicate '全体 27%' pill must be hidden");
assert.equal(todayPill.style.display, "none", "Duplicate '今日の進み具合 0/3セット' pill must be hidden");
assert.equal(vocabPill.style.display, "", "Distinct vocab touch pill must stay visible");
assert.equal(pacingBanner.textContent, "🛟 今日はかるめペース（無理なく進める日）", "Pacing banner must drop duplicate 3枚 count");
assert.equal(printStack.style.display, "none", "Duplicate print stack count must be hidden");
assert.ok(!memExamSpan.textContent.includes("試験日(2027-01-15)"), `Duplicate exam date must be removed from memory box: ${memExamSpan.textContent}`);
assert.ok(memExamSpan.textContent.includes("本番目標 90%"), `Memory box must keep 本番目標: ${memExamSpan.textContent}`);
assert.equal(memDueBtn.textContent, "🧠 単語・基礎カード含む忘れかけ(278件)", "Due button must specify broader card population (278件)");
const relNote = memBox.querySelector(".p537-due-relation-note");
assert.ok(relNote && relNote.textContent.includes("本番問題のみ") && relNote.textContent.includes("単語・基礎カードを含む総数"), "Memory box must explain 39 vs 278 population difference in 1 line");

// Idempotency check: second call must not append duplicate relation note
uCtx.window.EigoFlowNumericDisplayUnify.updateGlobalPosBar(
  doc,
  () => ({ done: 0, goal: 3 }),
  () => ({ overallPct: 27, daysLeft: 27 })
);
assert.equal(memBox.querySelectorAll(".p537-due-relation-note").length, 1, "Relation note must be idempotent");

// 2. Verify app-focus-home-cards.js explains relation between 今日3枚 and 次の5枚
const cardsSrc = load("js/home/app-focus-home-cards.js");
assert.ok(
  cardsSrc.includes("次の5枚予定（今日の目標は最初の") && cardsSrc.includes("枚目以降は任意"),
  "app-focus-home-cards.js must explain how 次の5枚 relates to today's lighter 3-sheet goal"
);

// 3. Size cap guard: app-focus-home.js + focus-home-plan.js < 81920 B and app-core-modals.js + core-logic-modal.js < 81920 B
const focusPair = fs.statSync(path.join(root, "js/home/app-focus-home.js")).size + fs.statSync(path.join(root, "js/home/focus-home-plan.js")).size;
const modalPair = fs.statSync(path.join(root, "js/home/app-core-modals.js")).size + fs.statSync(path.join(root, "js/home/core-logic-modal.js")).size;
assert.ok(focusPair < 81920, `focus-home pair must stay < 80KiB (${focusPair} B)`);
assert.ok(modalPair < 81920, `core-modals pair must stay < 80KiB (${modalPair} B)`);

console.log("PASS: phase-537-fix-140-home-numbers-dedupe-relations");
