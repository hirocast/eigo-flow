import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const afSrc = fs.readFileSync("js/core/answer-feedback.js", "utf8");
const recSrc = fs.readFileSync("js/eiken/eiken-answer-recorder.js", "utf8");

// Behavioral VM test: omitGlossary separates diff box from glossary box
const ctx = { window: {}, document: null };
vm.createContext(ctx);
vm.runInContext(afSrc, ctx);
const af = ctx.window.EigoFlowAnswerFeedback;
assert.equal(typeof af.buildOrderDiffAndGlossaryBox, "function");
assert.equal(typeof af.buildOrderGlossaryBox, "function");

const elFn = (tag, attrs, ...children) => ({ tag, attrs: attrs || {}, children: children.flat().filter(Boolean) });
const toStr = (n) => typeof n === "string" ? n : (n && Array.isArray(n.children) ? n.children.map(toStr).join(" ") : "");
const sampleItem = {
  _part: "order",
  ja: "お母さんは毎朝早く起きますか。",
  chunks: ["Does", "your mother", "get up", "early", "every morning?"],
  ans: "Does your mother get up early every morning?",
  exp: "主語の your mother は三人称単数なので does を使い、動詞の原形 get up を続けます。"
};

const diffOnly = af.buildOrderDiffAndGlossaryBox(elFn, sampleItem, false, "", sampleItem.exp, { omitGlossary: true });
assert.ok(diffOnly, "diff box must be created");
assert.ok(!toStr(diffOnly).includes("用語の1行メモ"), "omitGlossary=true must exclude glossary from diff box");

const glosOnly = af.buildOrderGlossaryBox(elFn, sampleItem, false, sampleItem.exp);
assert.ok(glosOnly && toStr(glosOnly).includes("用語の1行メモ"), "buildOrderGlossaryBox must build glossary box");

// Verify recorder DOM order: diff -> JA translation -> explain body -> glossary
const rcBlock = recSrc.slice(recSrc.indexOf("ex.replaceChildren("), recSrc.indexOf("ex.replaceChildren(") + 650);
const iDiff = rcBlock.indexOf("p659OrderDiffBox");
const iJa = rcBlock.indexOf("p689OrderJaBox");
const iBody = rcBlock.indexOf("p268-explain-body");
const iGlos = rcBlock.indexOf("p698OrderGlossaryBox");
assert.ok(iDiff >= 0 && iJa > iDiff && iBody > iJa && iGlos > iBody, `expected order diff < ja < body < glossary, got ${iDiff}/${iJa}/${iBody}/${iGlos}`);

// Verify listening order: full JA translation before explain body
const iLisJa = rcBlock.indexOf("p465LisFullJaBox");
assert.ok(iLisJa >= 0 && iBody > iLisJa, "listening full JA translation must precede explain body");

const sw = fs.readFileSync("sw.js", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 626 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);

console.log("PASS: phase-698-order-explain-sequence");
