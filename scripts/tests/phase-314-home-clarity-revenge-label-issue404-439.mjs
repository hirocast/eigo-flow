import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const swJs = fs.readFileSync("sw.js", "utf8");
const appJs = fs.readFileSync("js/app.js", "utf8");
const focusHomeJs = fs.readFileSync("js/home/focus-home-plan.js", "utf8") + "\n" + fs.readFileSync("js/home/app-focus-home.js", "utf8");
const eikenCoreJs = fs.readFileSync("js/eiken/app-eiken-core.js", "utf8");
const growthJs = (fs.readFileSync("js/fluency/app-fluency-growth.js", "utf8") + '\n' + fs.readFileSync("js/fluency/fluency-weak-box.js", "utf8"));
const promoJs = fs.readFileSync("js/kumon/kumon-promotion.js", "utf8");
const unifyJs = fs.readFileSync("js/home/numeric-display-unify.js", "utf8");

// 1. Version parity >= v260
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/);
assert.ok(swMatch && appMatch, "Version markers must exist");
assert.equal(swMatch[1], appMatch[1], "sw.js and js/app.js versions must match");
assert.ok(Number(swMatch[1]) >= 260, "Version must be >= v260");

// 2. #404: dedupeHomeProgressAndGoal hides duplicate 全体の進捗 in #p166MilestoneCard and hides #p167DailyQuotaLine in recovery mode
const dupSpan = { textContent: "全体の進捗 約4%（復習の予測込み）", style: { display: "" } };
const keepSpan = { textContent: "🎯 英検3級 合格ロード：Step 1/5", style: { display: "" } };
const quotaLine = { id: "p167DailyQuotaLine", textContent: "📅 受験日逆算：今日 30枚が目安", style: { display: "" } };
const msCard = {
  id: "p166MilestoneCard",
  querySelectorAll: (sel) => (sel === "span" ? [keepSpan, dupSpan] : []),
};
const mockDoc = {
  querySelector: (sel) => {
    if (sel === ".p67-growth-pills") return { textContent: "🎉 今日の目安クリア！ 🎯 全体の進捗 約4%（3級・復習の予測込み）" };
    if (sel === ".p117-pacing-banner") return { textContent: "🛟 今日はかるめ（3枚でOK）" };
    return null;
  },
  getElementById: (id) => {
    if (id === "p166MilestoneCard") return msCard;
    if (id === "p167DailyQuotaLine") return quotaLine;
    return null;
  },
  querySelectorAll: () => [],
};
const sandbox = { console, window: null, globalThis: null };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(unifyJs, sandbox, { filename: "js/home/numeric-display-unify.js" });
const unify = sandbox.EigoFlowNumericDisplayUnify;
assert.equal(typeof unify.dedupeHomeProgressAndGoal, "function", "dedupeHomeProgressAndGoal must be exported");
unify.dedupeHomeProgressAndGoal(mockDoc, { mode: "recovery", dailyGoal: 3 });
assert.equal(dupSpan.style.display, "none", "#404: duplicate 全体の進捗 span inside #p166MilestoneCard must be hidden");
assert.equal(keepSpan.style.display, "", "#404: milestone title span must remain visible");
assert.equal(quotaLine.style.display, "none", "#404: #p167DailyQuotaLine (30枚目安) must be hidden in recovery mode");

// Normal mode restores #p167DailyQuotaLine
const normalDoc = {
  ...mockDoc,
  querySelector: (sel) => (sel === ".p67-growth-pills" ? { textContent: "🎯 全体の進捗 約4%" } : null),
};
unify.dedupeHomeProgressAndGoal(normalDoc, { mode: "normal", dailyGoal: 5 });
assert.equal(quotaLine.style.display, "", "#404: #p167DailyQuotaLine must remain visible in normal mode");

// 3. #404: Growth Hub avoids duplicating 全体の進捗 in active CEFR row and avoids AI弱点カルテ jargon
assert.ok(!growthJs.includes("AI弱点カルテ"), "#404: Growth Hub must avoid internal jargon AI弱点カルテ");
assert.ok(growthJs.includes("if (t.active) return \x27今挑戦中\x27;"), "#404: Growth Hub CEFR active row must not duplicate 全体の進捗 %");
assert.ok(growthJs.includes("今日のリベンジ ${batchCnt}問（苦手の残り全体 ${ekWeakCnt}問）"), "#404: Growth Hub revenge card must separate today vs total remaining weak count");

// 4. #404 & #439: Home hero button uses data-rec-badge (★ おすすめ for revenge, ★ おすすめ本線 for mainline) and optional wording when goal met
assert.ok(
  focusHomeJs.includes("\x27data-rec-badge\x27:") && (focusHomeJs.includes("今日のリベンジ ${revBatch3}問／苦手の残り合計 ${g3WeakCount}問") || focusHomeJs.includes("今日のリベンジ ${revBatch3}問（苦手の残り全体")),
  "#404/#439: Home hero must separate sheet vs total weak count and set data-rec-badge"
);
assert.ok(
  focusHomeJs.includes("▶ 追加でもう1枚（任意）：") && focusHomeJs.includes("続けたいときだけ下のボタンから追加練習（任意）"),
  "#404/#439: Goal-met home card must clarify extra sheet is optional"
);
assert.ok(
  promoJs.includes("heroCta.dataset && heroCta.dataset.recBadge") && promoJs.includes("rb && rb.dataset && rb.dataset.recBadge"),
  "#439: kumon-promotion.js must respect data-rec-badge on hero and result CTAs"
);

// 5. #439: Result screen next CTA states next content (苦手リベンジ vs 新規) and sets data-rec-badge
assert.ok(
  eikenCoreJs.includes("const nextKindTag = nextIsRevenge ? `苦手リベンジ（${nextWeakInfo.sheetCount}問）` : \x27新規\x27;"),
  "#439: Result next CTA must state whether next print is 苦手リベンジ or 新規"
);
assert.ok(
  eikenCoreJs.includes("\x27data-rec-badge\x27: \x27★ おすすめ\x27"),
  "#439/#772: Result next CTA must use plain ★ おすすめ without internal 本線 jargon"
);

console.log("PASS: phase-314-home-clarity-revenge-label-issue404-439 (#404, #439, v260+)");
