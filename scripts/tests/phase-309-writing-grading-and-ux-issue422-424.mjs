// Phase 309 (#422, #423, #424):
// - #422: Off-topic 31-word essay must not show 満点圏/完全クリア or mark writing passed/mastered; on-topic 25-35w essay passes normally.
// - #423: 6-word essay must show word-count guidance instead of あと少し🔥; rewrite comparison uses only real previous traps and never shows 👍 on score drop.
// - #424: 1-line start intro, hint+template above input/grading, strict First/Second pre-check (no ✅ on "..."), Next button ordered after rubric.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const gradingSrc = fs.readFileSync("js/core/grading.js", "utf8");
const writingCoachSrc = fs.readFileSync("js/eiken/writing-coach.js", "utf8");
const writingAccentSrc = fs.readFileSync("js/eiken/app-writing-accent.js", "utf8");
const eikenOutputSrc = fs.readFileSync("js/eiken/app-eiken-output.js", "utf8");
const autoNavSrc = fs.readFileSync("js/home/auto-nav-plugins.js", "utf8");

// Load grading + writing-coach + auto-nav-plugins into VM
const ctx = {
  window: {},
  globalThis: {},
  localStorage: {
    _m: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._m, k) ? this._m[k] : null; },
    setItem(k, v) { this._m[k] = String(v); },
    removeItem(k) { delete this._m[k]; }
  }
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(gradingSrc, ctx);
vm.runInNewContext(writingCoachSrc, ctx);
vm.runInNewContext(autoNavSrc, ctx);

const grading = ctx.EigoFlowGrading;
const coach = ctx.EigoFlowWritingCoach;
const zkaiHelper = ctx.EigoFlowZkaiRewriteHelper;

// 1. #422: Off-topic vs On-topic check via p41ScoreOfficial16 & evaluateWritingZkaiChecklist
const accentCtx = {
  window: { EigoFlowGrading: grading },
  globalThis: {},
  document: { querySelector: () => null }
};
accentCtx.window = accentCtx;
accentCtx.globalThis = accentCtx;
accentCtx.EigoFlowGrading = grading;
vm.runInNewContext(writingAccentSrc, accentCtx);
const accentMod = accentCtx.EigoFlowWritingAccent.create({
  $: () => null,
  el: () => ({}),
  toast: () => {},
  sfx: { ok: () => {}, nudge: () => {}, tap: () => {} },
  wrapFn: () => {},
  runLocalPrecisionCheck: () => [],
  p32AnalyzeWriting: () => ({ issues: [] })
});

const travelPrompt = {
  id: "g3_w_1",
  type: "opinion",
  prompt: "Do you like to travel to foreign countries?（25〜35語・意見＋理由2つ）",
  keywords: ["first", "second", "because"]
};

const offTopic31w = "Yes, I play soccer with my cat every weekend in the park. First, running fast with my cat makes me happy. Second, soccer is a great sport for young students.";
const scOff = accentMod.p41ScoreOfficial16(offTopic31w, false, travelPrompt);
assert.equal(scOff.offTopic, true, "#422 off-topic 31-word essay must be flagged offTopic=true");
assert.ok(scOff.content <= 2, "#422 off-topic essay content score must be capped <= 2");

const onTopic30w = "Yes, I like to travel to foreign countries. First, I can learn about new cultures and try delicious food. Second, traveling abroad helps me make many friends around the world.";
const scOn = accentMod.p41ScoreOfficial16(onTopic30w, false, travelPrompt);
assert.equal(scOn.offTopic, false, "#422 on-topic essay must be offTopic=false");
assert.ok(scOn.total >= 14, `#422 on-topic essay should score >= 14 (got ${scOn.total})`);

// Source gates for #422
assert.ok(eikenOutputSrc.includes("isOffTopic309") && eikenOutputSrc.includes("if (pts === 100 && !isOffTopic309 && !isTooShort309)"), "#422 gradeWriting must gate 3_writing_interview & writingMastered on !isOffTopic309 && !isTooShort309");
assert.ok(writingAccentSrc.includes("お題に合っていません。まずお題の言葉"), "#422 rubric UI must show off-topic warning headline");

// 2. #423: 6-word essay, score-drop no 👍, no phantom resolved traps
const short6w = "Yes, I do. It is fun.";
const scShort = accentMod.p41ScoreOfficial16(short6w, false, travelPrompt);
assert.ok(scShort.effWc < Math.floor(scShort.minWords / 2), "#423 6-word essay must be detected as < half of minWords");
assert.ok(writingAccentSrc.includes("まず${minW309}語まで書こう（いま${effW309}語）"), "#423 rubric UI must show word-count guidance instead of あと少し");

const cmpDrop = grading.compareWritingRevision(
  { score: 9, maxScore: 16, checklist: { traps: { issues: ["小文字の i"] }, checks: [] } },
  { score: 8, maxScore: 16, checklist: { traps: { issues: [] }, checks: [] } }
);
assert.equal(cmpDrop.improved, false, "#423 score drop must set improved=false");
assert.ok(!cmpDrop.summary.includes("👍"), `#423 score drop summary must NOT include 👍: ${cmpDrop.summary}`);
assert.ok(cmpDrop.summary.includes("点数は下がったけれど"), `#423 score drop summary should state facts neutrally: ${cmpDrop.summary}`);

// Phantom traps in stale localStorage record with clean previous text must not be praised as resolved
zkaiHelper.resetHistory();
const res1 = zkaiHelper.evaluateAndCompareWriting("g3_w_1", "Yes, I like to travel. First, it is fun. Second, it is exciting.", 12, false, travelPrompt);
assert.equal(res1.comparison, null);
const res2 = zkaiHelper.evaluateAndCompareWriting("g3_w_1", short6w, 8, false, travelPrompt);
assert.ok(res2.comparison && res2.comparison.scoreDelta === -4);
assert.equal(res2.comparison.resolvedTraps.length, 0, "#423 clean previous text must yield 0 phantom resolved traps");
assert.ok(!res2.comparison.summary.includes("👍"), "#423 score drop must not include 👍");

// 3. #424: Start guide, hint+template above input, strict First/Second pre-check, Next button after rubric
assert.ok(eikenOutputSrc.includes("p309-writing-intro") && eikenOutputSrc.includes("タイマーは押さなくても書けます"), "#424 must render 1-line start guide");
assert.ok(eikenOutputSrc.includes("p309-writing-hint") && eikenOutputSrc.includes("💡 書き方ヒント・型を見る"), "#424 must render hint+template details above input");
assert.ok(eikenOutputSrc.indexOf("p309-writing-hint") < eikenOutputSrc.indexOf("writeInputEl, wcEl"), "#424 hint details must appear before textarea/grading button");
assert.ok(writingAccentSrc.includes("fbAct309") && writingAccentSrc.includes("insertBefore(fbAct309"), "#424 Next Question button must be ordered after rubric output");

const incompleteDraft = "Yes, I do. I like to travel to foreign countries because ... First, ... Second, ...";
const stIncomplete = coach.getOpinionStructureStats(incompleteDraft);
assert.equal(stIncomplete.hasClaim, false, "#424 unfinished claim with 'because ...' must not check off");
assert.equal(stIncomplete.hasFirstReason, false, "#424 'First, ...' without real reason words must not check off");
assert.equal(stIncomplete.hasSecondReason, false, "#424 'Second, ...' without real reason words must not check off");

const stComplete = coach.getOpinionStructureStats(onTopic30w);
assert.equal(stComplete.hasClaim, true, "#424 completed claim must check off");
assert.equal(stComplete.hasFirstReason, true, "#424 completed First reason must check off");
assert.equal(stComplete.hasSecondReason, true, "#424 completed Second reason must check off");

// Version parity >= v255
const swVer = (fs.readFileSync("sw.js", "utf8").match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (fs.readFileSync("js/app.js", "utf8").match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 255, `Version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-309-writing-grading-and-ux-issue422-424 (v${swVer}, #422/#423/#424 verified)`);
