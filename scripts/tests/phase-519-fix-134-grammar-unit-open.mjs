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
assert.ok(swVer >= 460, `expected version >= 460, got v${swVer}`);

// 1. Verify window.openGrammarUnit in js/app.js switches view to viewKumon and normalizes stage 1 -> 'grammar'
const appSrc = read("js/app.js");
const m = appSrc.match(/window\.openGrammarUnit\s*=\s*function\s*\(unitOrId,\s*stage\)\s*\{[\s\S]*?\n    \};/);
assert.ok(m, "window.openGrammarUnit implementation must exist in js/app.js");

const shownViews = [];
const startedCalls = [];
const toasts = [];
const fakeUnits = Array.from({ length: 8 }, (_, i) => ({
  id: `k5_${i + 1}`,
  grade: "5",
  title: `Unit 5-${i + 1}`
}));

const sandbox = {
  window: {},
  KUMON_UNITS: fakeUnits,
  KM_STAGE_ORDER: ["words", "idioms", "grammar", "unit_test"],
  kmViewGrade: "3",
  showView: (v) => shownViews.push(v),
  startKumonStage: (u, st, weak) => startedCalls.push({ id: u.id, stage: st, weak }),
  toast: (msg) => toasts.push(msg)
};
vm.runInNewContext(m[0], sandbox);

// Test all 8 Grade 5 units
for (const u of fakeUnits) {
  const ok = sandbox.window.openGrammarUnit(u.id, 1);
  assert.equal(ok, true, `openGrammarUnit(${u.id}, 1) must return true`);
}
assert.equal(shownViews.length, 8, "showView must be called for all 8 units");
assert.ok(shownViews.every((v) => v === "viewKumon"), "all 8 calls must switch to viewKumon");
assert.equal(sandbox.kmViewGrade, "5", "kmViewGrade must sync to unit grade");
assert.deepEqual(
  startedCalls,
  fakeUnits.map((u) => ({ id: u.id, stage: "grammar", weak: false })),
  "all 8 calls must normalize stage 1 -> 'grammar' and pass weakOnly=false"
);

// Test unavailable unit shows fallback toast instead of silent no-op
const missingOk = sandbox.window.openGrammarUnit("nonexistent_unit", 1);
assert.equal(missingOk, false, "unknown unit must return false");
assert.ok(toasts.some((t) => t.includes("準備中")), "unknown unit must show a fallback toast");

// 2. Verify app-tense-master.js counts real runtime stage keys (words/idioms/grammar/unit_test) as well as numeric keys
const tmSrc = read("js/vocab/app-tense-master.js");
assert.ok(tmSrc.includes("'words', 'idioms', 'grammar', 'unit_test'"), "app-tense-master.js must check named stage keys");
assert.ok(tmSrc.includes("準備中です"), "app-tense-master.js must handle failed openGrammarUnit with user feedback");

console.log("PASS: phase-519-fix-134-grammar-unit-open (8/8 units + fallback toast + viewKumon switch verified)");
