// Phase 338 (#492): No IDK wrong-reason template, no unrelated grammar/pronoun/prep tips on listening/reading/miss,
// clear have/has/had tense notes, full Japanese translations for all 49 Grade 5/4/3 reading passages, and no duplicate listening JA.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const swJs = fs.readFileSync("sw.js", "utf8");
const appJs = fs.readFileSync("js/app.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const modalsJs = (fs.readFileSync("js/home/app-core-modals.js", "utf8") + '\n' + fs.readFileSync("js/home/core-logic-modal.js", "utf8"));
const runJs = fs.readFileSync("js/eiken/app-eiken-run.js", "utf8");
const studyJs = (fs.readFileSync("js/eiken/app-eiken-study.js", "utf8") + '\n' + fs.readFileSync("js/eiken/eiken-answer-recorder.js", "utf8"));
const distJs = fs.readFileSync("js/core/distractor-why.js", "utf8");
const fixJs = fs.readFileSync("js/core/wrong-reason-fix.js", "utf8");
const readingJaJs = fs.readFileSync("js/data/reading-passage-ja.js", "utf8");

// 1. Version parity >= v283 & registration in index.html + sw.js
const swVer = (swJs.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 283, `Version mismatch or < v283: sw=${swVer} app=${appVer}`);
assert.ok(html.includes("./js/data/reading-passage-ja.js"), "reading-passage-ja.js must be registered in index.html");
assert.ok(swJs.includes("./js/data/reading-passage-ja.js"), "reading-passage-ja.js must be registered in sw.js ASSETS");

// 2. No duplicate listening JA after answer
assert.ok(
  runJs.includes("if (jaGuideText) scriptJaEl.hidden = !!(it.scriptJa || it.ja);"),
  "#492: revealListeningAfterAnswer must keep scriptJaEl hidden when full scriptJa is rendered in explain box"
);

// 3. Reading full JA rendered in ekExplainBox & 100% coverage of all Grade 5/4/3 reading passages (PDCA guard)
assert.ok(studyJs.includes("EigoFlowReadingJa.buildBox(item)"), "#492: app-eiken-study.js must render reading full JA box");
const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
for (const f of ["core-banks.js", "eiken-extra.js", "g3-master-pack.js", "g54-foundation-pack.js", "reading-passage-ja.js"]) {
  vm.runInNewContext(fs.readFileSync("js/data/" + f, "utf8"), sandbox);
}
const jaMap = sandbox.EIGO_FLOW_READING_PASSAGE_JA;
assert.ok(jaMap && typeof jaMap === "object", "EIGO_FLOW_READING_PASSAGE_JA must load");
const readingIds = new Set();
function collect(obj) {
  if (!obj || typeof obj !== "object") return;
  if (Array.isArray(obj)) {
    for (const it of obj) if (it && typeof it.passage === "string" && it.id && /^er[345]_/.test(it.id)) readingIds.add(it.id);
    return;
  }
  for (const k of Object.keys(obj)) if (k !== "window" && k !== "globalThis") collect(obj[k]);
}
collect(sandbox);
assert.ok(readingIds.size >= 49, `Expected >= 49 Grade 5/4/3 reading passages, got ${readingIds.size}`);
for (const id of readingIds) {
  assert.ok(jaMap[id] && jaMap[id].length >= 20, `Missing full Japanese translation for reading passage ${id}`);
}
assert.ok(sandbox.EigoFlowReadingJa.getPassageJa({ id: "er3_9_q1", passageId: "er3_9" }).includes("科学館"), "getPassageJa resolves passageId");

// 4. distractor-why have/has/had tense notes (no misleading 完了形・所有)
assert.ok(!distJs.includes("完了形・所有（"), "#492: distractor-why must not label have/has/had as 完了形・所有");
assert.ok(distJs.includes("had: ['had', '過去形（過去の出来事）']"), "#492: had must be explained as past tense");

// 5. p108BuildHiddenCoreBox suppresses listening/reading templates, IDK wrong-reason contrast, and unrelated prep chips
assert.ok(modalsJs.includes("if (isListeningCore || item._part === 'reading') return null;"), "#492: skip hidden core box on listening/reading");
assert.ok(modalsJs.includes("const isIdk492 ="), "#492: guard against IDK wrong-reason generation");
assert.ok(fixJs.includes("/（分からない）/") && fixJs.includes("/この文脈のイメージと不一致/"), "#492: wrong-reason-fix guards IDK & generic template");

console.log(`PASS phase-338-explain-templates-and-reading-ja-issue492 (v${swVer}, ${readingIds.size}/${readingIds.size} reading passages translated)`);
