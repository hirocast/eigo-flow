import assert from "node:assert/strict";
import fs from "node:fs";

const m = fs.readFileSync("js/home/core-logic-modal.js", "utf8");
const css = fs.readFileSync("css/ux-polish.css", "utf8");

assert.ok(m.includes("p699-single-primary") && m.includes("soft p699-demoted-next"), "result screen must elevate ③ 実戦確認 and demote 次のシートへ");
assert.ok(m.includes("p699-guide-primary-pr") && m.includes("soft p699-guide-retry-sub"), "guide page must elevate ③ 実戦確認 and demote retry when ② is cleared");
assert.ok(css.includes(".p699-single-primary") && css.includes(".p699-demoted-next") && css.includes(".p699-guide-primary-pr"), "CSS hierarchy rules must be defined");

const sw = fs.readFileSync("sw.js", "utf8");
const app = fs.readFileSync("js/app.js", "utf8");
const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 627 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);

console.log("PASS: phase-699-article-quiz-single-cta");
