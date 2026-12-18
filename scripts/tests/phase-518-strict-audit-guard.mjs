// Phase 518 strict-audit guard:
// Verifies recursive JS size caps (80KiB app-*/study-suite/step-promotion/kumon-promotion, 100KiB other logic JS, 500KiB js/data/*.js),
// app.wrapFn hook count contract (46), sw/app version parity (>=459), zero confirm()/alert()/toISOString().slice(0,10),
// and Phase 506-517 safety & UX invariants.

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const JS_ROOT = path.join(ROOT, "js");

function walkJs(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkJs(full, out);
    else if (entry.name.endsWith(".js")) out.push(full);
  }
  return out;
}

const jsFiles = walkJs(JS_ROOT);
assert.ok(jsFiles.length >= 106, `strict-audit: expected >=106 JS modules, found ${jsFiles.length}`);

let wrapFnCount = 0;
const oversized = [];
const badConfirmAlert = [];
const badIsoSlice = [];

for (const file of jsFiles) {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  const base = path.basename(file);
  const bytes = fs.statSync(file).size;
  const isData = rel.startsWith("js/data/");
  const cap = isData
    ? 512000
    : ((base.startsWith("app-") || base === "study-suite.js" || base === "step-promotion.js" || base === "kumon-promotion.js") ? 81920 : 102400);
  if (bytes > cap) oversized.push(`${rel}: ${bytes}B > ${cap}B`);

  const src = fs.readFileSync(file, "utf8");
  const wraps = src.match(/app\.wrapFn\s*\(/g);
  if (wraps) wrapFnCount += wraps.length;

  for (const line of src.split("\n")) {
    const t = line.trim();
    if (t.startsWith("//") || t.startsWith("*")) continue;
    if (/\b(?:window\.)?(?:confirm|alert)\s*\(/.test(t)) badConfirmAlert.push(`${rel}: ${t.slice(0, 60)}`);
    if (/toISOString\s*\(\s*\)\s*\.slice\s*\(\s*0\s*,\s*10\s*\)/.test(t)) badIsoSlice.push(`${rel}: ${t.slice(0, 60)}`);
  }
}

assert.deepEqual(oversized, [], `strict-audit: JS size cap exceeded: ${oversized.join(", ")}`);
assert.equal(wrapFnCount, 46, `strict-audit: app.wrapFn count contract drifted (expected 46, got ${wrapFnCount})`);
assert.deepEqual(badConfirmAlert, [], `strict-audit: forbidden confirm()/alert() found: ${badConfirmAlert.join("; ")}`);
assert.deepEqual(badIsoSlice, [], `strict-audit: forbidden toISOString().slice(0,10) found: ${badIsoSlice.join("; ")}`);

const swSrc = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
const appSrc = fs.readFileSync(path.join(ROOT, "js/app.js"), "utf8");
const swVer = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1];
assert.ok(swVer && appVer && swVer === appVer && Number(swVer) >= 459, `strict-audit: version parity failed (sw=v${swVer}, app=v${appVer})`);

// Verify Phase 506-517 invariants remain wired
const recSrc = fs.readFileSync(path.join(ROOT, "js/eiken/eiken-answer-recorder.js"), "utf8");
assert.ok(recSrc.includes("window.eigoFlowClearEkStickyBar"), "strict-audit: eigoFlowClearEkStickyBar export missing");
const promoSrc = fs.readFileSync(path.join(ROOT, "js/step/step-promotion.js"), "utf8");
assert.ok(promoSrc.includes("もっとくわしい解説・補足を見る"), "strict-audit: Phase 513 correct-answer detail fold missing");

const cssSrc = fs.readFileSync(path.join(ROOT, "css/styles.css"), "utf8");
assert.ok(/#ekPlayBody\s*\{[^}]*justify-content:\s*flex-start/s.test(cssSrc), "strict-audit: Phase 515 #ekPlayBody flex-start missing");

const diagSrc = fs.readFileSync(path.join(ROOT, "js/step/diag-runner.js"), "utf8");
assert.ok(diagSrc.includes("open: false") && diagSrc.includes("flagBtn.hidden = false"), "strict-audit: Phase 517 diag-runner invariants missing");

const auxSrc = fs.readFileSync(path.join(ROOT, "js/eiken/app-eiken-aux.js"), "utf8");
assert.ok(!auxSrc.includes("📖 長文の実例：") && auxSrc.includes("📖 実例："), "strict-audit: Phase 516 実例 label invariant missing");

console.log(`PASS Phase 518 strict-audit guard (${jsFiles.length} JS modules, wrapFn=${wrapFnCount}, v${swVer}, 0 violations)`);
