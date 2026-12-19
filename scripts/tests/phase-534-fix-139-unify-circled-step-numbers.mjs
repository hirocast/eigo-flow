#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(import.meta.dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 475, `expected version >= 475, got v${swVer}`);

// 1. Grammar/Tense stage guide aligns with ②構文解説
{
  const ctx = { window: {} };
  ctx.window = ctx;
  vm.runInNewContext(read("js/core/stage-reading-guide.js"), ctx, { filename: "js/core/stage-reading-guide.js" });
  const guide = ctx.EigoFlowStageReadingGuide.getStageGuide("viewTenseMaster");
  assert.ok(guide && guide.badge.includes("工程② 構文解説"), `viewTense badge must align with 工程② 構文解説, got: ${guide && guide.badge}`);
}

// 2. Unit stage chips (KM_STAGE_NAMES) must not use circled numerals that clash with 5-step reading trail
{
  const stepCoreSrc = read("js/step/app-step-core.js");
  const m = stepCoreSrc.match(/const KM_STAGE_NAMES\s*=\s*\{[^}]+\}/);
  assert.ok(m, "KM_STAGE_NAMES declaration must exist");
  assert.ok(!/[①②③④⑤]/.test(m[0]), `KM_STAGE_NAMES must not contain circled numerals: ${m[0]}`);
  const stepRunSrc = read("js/step/app-step-run.js");
  assert.ok(!stepRunSrc.includes("④ 飛び級テスト"), "fast-track test label must not use ④");
  assert.ok(!stepRunSrc.includes("①単語 → ②熟語 → ③文法 → ④単元テスト"), "unit unlock hint must not reuse ①②③④");
  const idxHtml = read("index.html");
  assert.ok(!idxHtml.includes("Unit 5-1 ① 単語"), "initial kmTestBadge must not use ①");
  assert.ok(!idxHtml.includes('id="ekPartBadge">① 短文・会話4択'), "initial ekPartBadge must not use ①");
}

// 3. Reading-aloud steps (k13BuildStepBadgeRow & reading toolbar) must use 手順1/2/3 instead of ①②③
{
  const makeEl = (tag, attrs = {}, ...children) => ({
    tagName: String(tag || "div").toUpperCase(),
    className: String((attrs && attrs.class) || ""),
    textContent: children.flat().filter(x => typeof x === "string").join(""),
    children: children.flat().filter(x => x && typeof x === "object")
  });
  const ctx = { window: {}, document: {}, localStorage: { getItem: () => null, setItem: () => {} } };
  ctx.window = ctx;
  vm.runInNewContext(read("js/eiken/app-eiken-core.js"), ctx, { filename: "js/eiken/app-eiken-core.js" });
  const core = ctx.EigoFlowEikenCore.create({ el: makeEl, $: () => null, sfx: {}, DATA: { settings: {} }, kmState: () => ({}) });
  const row = core.k13BuildStepBadgeRow({ heard: true, overlapped: false, passed: false }, false);
  const pillsText = row.children.map(c => c.textContent).join(" ");
  assert.ok(pillsText.includes("手順1 聞く") && pillsText.includes("手順2 重ねて言う") && pillsText.includes("手順3 音読確認"), `k13BuildStepBadgeRow must use 手順1/2/3, got: ${pillsText}`);
  assert.ok(!/[①②③④⑤]/.test(pillsText), `k13BuildStepBadgeRow must not contain circled numerals: ${pillsText}`);

  const runSrc = read("js/eiken/app-eiken-run.js");
  assert.ok(!runSrc.includes("① 本文を聞く"), "reading toolbar listen button must not use ①");
  assert.ok(!runSrc.includes("② 重ね音読"), "reading toolbar overlap button must not use ②");
  assert.ok(!runSrc.includes("③ 音読確認テスト"), "reading toolbar check button must not use ③");
}

// 4. Linked reading title in KotobaFlow must use ⑤長文 (not ③長文)
{
  const kfSrc = read("js/vocab/app-kotoba-flow.js");
  assert.ok(!kfSrc.includes("②構文 → ③長文"), "linked reading header must not map ③ to 長文");
  assert.ok(kfSrc.includes("②構文解説 → ⑤長文"), "linked reading header must align with ②構文解説 → ⑤長文");
}

console.log("PASS: phase-534-fix-139-unify-circled-step-numbers");
