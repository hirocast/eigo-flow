// Phase 325 (v271): Regression test for #463 (writing off-topic hides scores, single word count, no 3P names) & #466 (pattern drill chip TTS)
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const swVer = Number((fs.readFileSync("sw.js", "utf8").match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync("js/app.js", "utf8").match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer >= 271 && swVer === appVer, `Version parity >= v271 failed: sw=${swVer} app=${appVer}`);

// #463: Off-topic writing hides rubric grid & checklist
const accSrc = fs.readFileSync("js/eiken/app-writing-accent.js", "utf8");
assert.ok(accSrc.includes("if (isOffTopic309) {") && accSrc.includes("out.replaceChildren(headNode309);"), "#463 off-topic must render only headNode309 without scores/checklist");

// #463: Word count not duplicated in grading checklist
const gradSrc = fs.readFileSync("js/core/grading.js", "utf8");
const gCtx = { window: {}, globalThis: {} };
gCtx.window = gCtx; gCtx.globalThis = gCtx;
vm.runInNewContext(gradSrc, gCtx);
const zRes = gCtx.EigoFlowGrading.evaluateWritingZkaiChecklist(
  "I like to play soccer with my friends every weekend. First, it is very fun for me. Second, I can stay healthy and make many good friends.",
  false,
  { topicKeywords: ["travel", "foreign", "country"] }
);
const wcItem = zRes.checks.find((c) => c.id === "word_count");
assert.ok(wcItem && !/\d+語/.test(wcItem.label), `#463 word_count checklist must not repeat actual word count: ${wcItem && wcItem.label}`);

// #463: No third-party service names in writing output / coach status text
const outSrc = fs.readFileSync("js/eiken/app-eiken-output.js", "utf8");
assert.ok(outSrc.includes("isOffTopic309 ? null :"), "#463/#485 app-eiken-output suppresses score/word-count tips when off-topic");
assert.ok(!outSrc.includes("（LanguageTool）"), "#463 LanguageTool removed from writing UI status");
const coachSrc = fs.readFileSync("js/eiken/writing-coach.js", "utf8");
assert.ok(!coachSrc.includes("（LanguageTool・無料）"), "#463 LanguageTool removed from writing-coach UI status");

// #466: Pattern drill (unit step-type order mode) calls speakPatternChip via formatChipForTts on select & return
const drillSrc = fs.readFileSync("js/kumon/kumon-drill-suite.js", "utf8");
assert.ok(drillSrc.includes("function speakPatternChip(chipText, fullEn)"), "#466 speakPatternChip helper missing");
assert.ok(drillSrc.includes("formatChipForTts(chipText, fullEn)"), "#466 speakPatternChip must use in-context formatChipForTts");
const chipCalls = (drillSrc.match(/speakPatternChip\(tok\.text, step\.en\)/g) || []).length;
assert.ok(chipCalls >= 2, `#466 expected speakPatternChip on both select and return (>=2 calls, got ${chipCalls})`);

console.log(`PASS phase-325-writing-offtopic-and-pattern-chip-tts-issue463-466 (v${swVer}, #463 & #466 verified)`);
