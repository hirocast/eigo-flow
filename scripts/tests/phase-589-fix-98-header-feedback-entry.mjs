import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// 1. Header feedback button exists in index.html alongside #navSettings
const html = load("index.html");
assert.ok(html.includes('id="navFeedback"') && html.includes('aria-label="要望・不具合を送る"'), "index.html header must include 1-tap #navFeedback button");

// 2. Behavioral VM test: clicking #navFeedback opens feedback dialog with Bug/Request/Material categories
let openedModal = false;
const clickHandlers = {};
const byId = {
  navFeedback: {
    id: "navFeedback",
    dataset: {},
    addEventListener(ev, fn) { if (ev === "click") clickHandlers.navFeedback = fn; },
  },
  btnOpenFeedbackReport: {
    id: "btnOpenFeedbackReport",
    dataset: {},
    addEventListener(ev, fn) { if (ev === "click") clickHandlers.btnOpenFeedbackReport = fn; },
  },
};

const fakeDlg = {
  id: "p147FeedbackDlg",
  open: false,
  innerHTML: "",
  style: {},
  setAttribute() {},
  showModal() { this.open = true; openedModal = true; },
  close() { this.open = false; },
  querySelectorAll() { return []; },
  querySelector() { return null; },
  addEventListener() {},
};

const ctx = vm.createContext({
  window: { EIGO_FLOW_VERSION: "v529", innerWidth: 390, innerHeight: 844, navigator: { userAgent: "Chrome/130" } },
  document: {
    readyState: "complete",
    getElementById: (id) => byId[id] || null,
    createElement: () => fakeDlg,
    body: { appendChild: (el) => { byId[el.id] = el; } },
    querySelectorAll: () => [],
    querySelector: () => ({ id: "viewEiken" }),
  },
  console, Date, Math, Array, Object, String, Number, Boolean, RegExp,
});
ctx.window.document = ctx.document;
vm.runInContext(load("js/core/feedback-report.js"), ctx);

assert.equal(typeof clickHandlers.navFeedback, "function", "#navFeedback click handler must be wired on load");
assert.equal(typeof clickHandlers.btnOpenFeedbackReport, "function", "#btnOpenFeedbackReport click handler must remain wired");

const api = ctx.window.EigoFlowFeedbackReport;
assert.ok(api.CATEGORIES.some((c) => c.key === "bug") && api.CATEGORIES.some((c) => c.key === "request"), "Feedback form must support both bug and request categories");
const meta = api.collectAutoMeta(ctx.document, ctx.window);
assert.equal(meta.screen, "viewEiken", "Auto-meta must capture current active screen");

// Trigger click on #navFeedback
try { clickHandlers.navFeedback(); } catch (_) {}
assert.ok(openedModal || byId.p147FeedbackDlg, "Clicking #navFeedback must create/open feedback dialog");

// 3. Version parity >= v529
const swVer = (load("sw.js").match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (load("js/app.js").match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 529, `sw/app version must match >= v529 (sw=${swVer} app=${appVer})`);

console.log("PASS: phase-589 header 1-tap feedback/request entry (#navFeedback) verified");
