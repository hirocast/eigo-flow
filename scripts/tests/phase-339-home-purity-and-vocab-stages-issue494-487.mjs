// Phase 339 (#494, #487): Collapsed home resume card with 2-step discard guard, plain learner labels
// (no ケアレス撲滅/デイリークエスト達成/本番長), 0-word vocab revenge notice + n-word count, and unreached Lv ahead guard.
import assert from "node:assert/strict";
import fs from "node:fs";

const swJs = fs.readFileSync("sw.js", "utf8");
const appJs = fs.readFileSync("js/app.js", "utf8");
const pluginsJs = fs.readFileSync("js/home/auto-nav-plugins.js", "utf8");
const coreJs = fs.readFileSync("js/eiken/app-eiken-core.js", "utf8");
const mwfJs = fs.readFileSync("js/eiken/mock-writing-flow.js", "utf8");
const homeJs = fs.readFileSync("js/home/app-focus-home.js", "utf8");
const extraJs = fs.readFileSync("js/data/eiken-extra.js", "utf8");
const kfJs = fs.readFileSync("js/vocab/app-kotoba-flow.js", "utf8");

// 1. Version parity >= v284 & PDCA headroom guard for app-eiken-core.js (< 81,700 B)
const swVer = (swJs.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 284, `Version mismatch or < v284: sw=${swVer} app=${appVer}`);
const coreSize = fs.statSync("js/eiken/app-eiken-core.js").size;
assert.ok(coreSize < 81700, `js/eiken/app-eiken-core.js should stay well below 80KiB after refactor (${coreSize} B)`);

// 2. #494: Home resume card collapsed in <details> with 2-step discard confirmation
assert.ok(pluginsJs.includes("EigoFlowHomeResumeFold"), "#494: EigoFlowHomeResumeFold helper must exist");
assert.ok(pluginsJs.includes("p494-resume-fold") && pluginsJs.includes("おすすめを続ける場合は不要"), "#494: resume card must be collapsed with subordinate copy");
assert.ok(pluginsJs.includes("本当に破棄する？（もう1回タップ）"), "#494: discard button must require 2-step tap confirmation");
assert.ok(coreJs.includes("EigoFlowHomeResumeFold.buildCard"), "#494: app-eiken-core delegates home resume card to EigoFlowHomeResumeFold");

// 3. #494: Plain learner-facing labels (no internal jargon)
assert.ok(!pluginsJs.includes("デイリークエスト達成・連続記録保護"), "#494: remove internal デイリークエスト達成・連続記録保護 label");
assert.ok(!mwfJs.includes("ケアレス撲滅"), "#494: replace ケアレス撲滅 in mock-writing-flow.js");
assert.ok(!homeJs.includes("ケアレス撲滅"), "#494: replace ケアレス撲滅 in app-focus-home.js");
assert.ok(!extraJs.includes("本番長"), "#494: remove internal 本番長 tag from reading titles");

// 4. #487: 0-word vocab revenge 1-line explanation, n-word label when weak > 0, and unreached Lv ahead guard
assert.ok(kfJs.includes("単語の苦手は今ありません。通常の単語練習に進みます"), "#487: 0-word vocab revenge explanation missing");
assert.ok(kfJs.includes("単語リベンジ（' + totalWeak + '語）"), "#487: weak count must be shown in vocab revenge title/notice");
assert.ok(kfJs.includes("🔒 先取り") && kfJs.includes("先取り（まだ覚えていない単語が出ます）"), "#487: unreached level ahead warning/2-step confirmation missing");

console.log(`PASS phase-339-home-purity-and-vocab-stages-issue494-487 (v${swVer}, app-eiken-core=${coreSize}B)`);
