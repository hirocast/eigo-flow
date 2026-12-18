import assert from "node:assert/strict";
import fs from "node:fs";

const swJs = fs.readFileSync("sw.js", "utf8");
const appJs = fs.readFileSync("js/app.js", "utf8");
const studyJs = (fs.readFileSync("js/eiken/app-eiken-study.js", "utf8") + '\n' + fs.readFileSync("js/eiken/eiken-answer-recorder.js", "utf8"));
const modalsJs = (fs.readFileSync("js/home/app-core-modals.js", "utf8") + '\n' + fs.readFileSync("js/home/core-logic-modal.js", "utf8"));
const runJs = fs.readFileSync("js/eiken/app-eiken-run.js", "utf8");
const css = fs.readFileSync("css/styles.css", "utf8");

// 1. Version parity >= v261
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*\x27v(\d+)\x27/);
assert.ok(swMatch && appMatch, "Version markers must exist");
assert.equal(swMatch[1], appMatch[1], "sw.js and js/app.js versions must match");
assert.ok(Number(swMatch[1]) >= 261, "Version must be >= v261");

// 2. #440: Listening post-answer question banner extracted from audio/script with Japanese hint
assert.ok(studyJs.includes("function p315ExtractListeningQuestion(item)"), "#440: extractListeningQuestion helper must exist");
assert.ok(studyJs.includes("function p315BuildQuestionJaHint(qEn)"), "#440: buildQuestionJaHint helper must exist");
assert.ok(studyJs.includes("class: \x27p315-lis-q-banner\x27"), "#440: listening question banner must render with p315-lis-q-banner class");
assert.ok(studyJs.includes("p315LisQBanner,"), "#440: p315LisQBanner must be inserted into ekExplainBox on listening answer");

// 3. #440: Hidden core explanations for listening items are grounded strictly in listening script/audio
assert.ok(
  modalsJs.includes("const isListeningCore = item._part === \x27listening\x27;") &&
  modalsJs.includes("const inListeningBody = (tok) =>") &&
  modalsJs.includes(".filter(e => e && inListeningBody(e.w))"),
  "#440: p108BuildHiddenCoreBox must ground listening explanations strictly in script/audio body"
);

// 4. #441: Sheet number badge + sticky header + sticky bottom Next bar with overflow:visible on #ekStageWrap
assert.ok(runJs.includes("ekPrintNumBadge"), "#441: ekPrintNumBadge must be updated on every question");
assert.ok(/#ekStageWrap\s*\{[^}]*overflow:\s*visible;/.test(css), "#441: #ekStageWrap must keep overflow: visible so sticky bars stay pinned");
assert.ok(css.includes("#ekNextStickyBar {") && css.includes("position: sticky;") && css.includes("bottom: 0;"), "#441: #ekNextStickyBar must stay sticky at bottom");

console.log("PASS: phase-315-listening-question-sheet-sticky-issue440-441 (#440, #441, v261+)");
