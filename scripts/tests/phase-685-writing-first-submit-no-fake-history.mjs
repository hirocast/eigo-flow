import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const swVer = Number((read("sw.js").match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read("js/app.js").match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, "sw.js and js/app.js versions must match");
assert.ok(swVer >= 615, `expected version >= 615, got v${swVer}`);

const src = read("js/home/auto-nav-plugins.js");
const store = new Map();
// Seed localStorage with a stale 10/16 evaluation containing becouse/freinds
store.set("eigo_flow_zkai_prev_v1", JSON.stringify({
  email_q1: {
    score: 10,
    maxScore: 16,
    isUnscored: false,
    promptSig: "email_q1",
    text: "I joined soccer becouse I like freinds."
  },
  email_no_sig: {
    score: 10,
    maxScore: 16,
    isUnscored: false,
    text: "I joined soccer becouse I like freinds."
  }
}));

let compareCalls = 0;
const sandbox = {
  console, Math, Date, JSON, Array, Object, Number, String, Boolean,
  setTimeout: (fn) => fn(),
  clearTimeout() {},
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  },
  document: {
    readyState: "complete",
    body: null,
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}
  },
  window: null,
  __EIGO_FLOW_READONLY__: true,
  EigoFlowGrading: {
    evaluateWritingZkaiChecklist: () => ({ passedCount: 5, totalChecks: 5, traps: { issues: [] }, checks: [] }),
    compareWritingRevision: (prev, curr) => {
      compareCalls += 1;
      return { scoreDelta: curr.score - prev.score, reachedFullScore: curr.score === 16, improved: curr.score > prev.score, resolvedTraps: ["becouse/freinds"], remainingTraps: [], summary: `${prev.score} -> ${curr.score}` };
    }
  }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(src, sandbox, { filename: "js/home/auto-nav-plugins.js" });

const helper = sandbox.EigoFlowZkaiRewriteHelper;
assert.equal(typeof helper?.evaluateAndCompareWriting, "function");

// 1) In readonly mode, pre-seeded localStorage history must NOT trigger a fake comparison on first submit
const firstRo = helper.evaluateAndCompareWriting(
  "email_q1",
  "Thank you for your e-mail. I joined the soccer club because I love playing sports with friends. Do you play soccer? When do you practice?",
  16,
  true,
  { id: "email_q1", q: "What club did you join?" }
);
assert.equal(firstRo.comparison, null, "readonly first submit must NOT compare against pre-seeded localStorage history");
assert.equal(compareCalls, 0);

// 2) Identical text submitted again in same session must NOT trigger fake revision comparison
const sameRo = helper.evaluateAndCompareWriting(
  "email_q1",
  "Thank you for your e-mail. I joined the soccer club because I love playing sports with friends. Do you play soccer? When do you practice?",
  16,
  true,
  { id: "email_q1", q: "What club did you join?" }
);
assert.equal(sameRo.comparison, null, "identical re-submit must NOT trigger revision comparison");

// 3) In normal mode, legacy entry lacking promptSig must NOT leak into a new prompt
sandbox.__EIGO_FLOW_READONLY__ = false;
const noSig = helper.evaluateAndCompareWriting(
  "email_no_sig",
  "Thank you for your e-mail. I joined the soccer club because I love playing sports with friends. Do you play soccer? When do you practice?",
  16,
  true,
  { id: "email_no_sig", q: "What club did you join?" }
);
assert.equal(noSig.comparison, null, "legacy prev entry without promptSig must NOT leak");

console.log("phase-685-writing-first-submit-no-fake-history: PASS");
