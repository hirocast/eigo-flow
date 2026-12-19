import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const load = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// Load js/core/auto-update.js in VM
const ctx = vm.createContext({ window: {}, console, Date, Promise });
ctx.window.document = { readyState: "complete", getElementById: () => null, addEventListener: () => {} };
ctx.window.navigator = {};
ctx.window.location = { protocol: "https:" };
vm.runInContext(load("js/core/auto-update.js"), ctx);

const api = ctx.window.EigoFlowAutoUpdate;
assert.ok(api && typeof api.createController === "function", "EigoFlowAutoUpdate.createController must exist");

// 1. First-time SW install (hadController = false) must NOT trigger reload
{
  let reloads = 0;
  const home = { hidden: false };
  const ctrl = api.createController({
    window: { __EIGO_FLOW_READONLY__: false },
    document: { getElementById: (id) => (id === "viewHome" ? home : null) },
    navigator: { serviceWorker: { controller: null } },
    location: { protocol: "https:" },
    setTimeout: (fn) => { fn(); return 1; },
    reload: () => { reloads++; },
    notify: () => {},
    save: () => {},
  });
  assert.equal(ctrl.onControllerChange(), "first_install");
  assert.equal(reloads, 0, "First-time SW install must not reload");
}

// 2. Update while in an active exercise (#viewHome hidden) -> defer reload & protect progress, then reload upon returning home
{
  let reloads = 0;
  let saves = 0;
  const notices = [];
  const home = { hidden: true }; // exercise in progress!
  const ctrl = api.createController({
    window: { __EIGO_FLOW_READONLY__: false },
    document: { getElementById: (id) => (id === "viewHome" ? home : null) },
    navigator: { serviceWorker: { controller: { state: "activated" } } },
    location: { protocol: "https:" },
    setTimeout: (fn) => { fn(); return 1; },
    reload: () => { reloads++; },
    notify: (msg) => { notices.push(msg); },
    save: () => { saves++; },
  });
  assert.equal(ctrl.isExerciseInProgress(), true, "Hidden #viewHome must be treated as active exercise");
  assert.equal(ctrl.onControllerChange(), "deferred", "Update during exercise must defer reload");
  assert.equal(reloads, 0, "Must NOT reload mid-exercise");
  assert.equal(ctrl.getState().pendingUpdate, true, "pendingUpdate must be true while deferred");
  assert.ok(notices.some((m) => m.includes("途中経過は消えません")), "User must be reassured progress is safe");

  // Still in exercise -> flushPendingUpdate does nothing
  assert.equal(ctrl.flushPendingUpdate(), false);
  assert.equal(reloads, 0);

  // Return to #viewHome -> flushPendingUpdate saves and reloads safely
  home.hidden = false;
  assert.equal(ctrl.flushPendingUpdate(), true, "Returning to Home must apply pending update");
  assert.equal(saves, 1, "Must save data before auto-reloading");
  assert.equal(reloads, 1, "Must reload once upon returning to Home");
}

// 3. Update while idle on Home (#viewHome visible) -> immediate safe save + reload
{
  let reloads = 0;
  let saves = 0;
  const home = { hidden: false };
  const ctrl = api.createController({
    window: { __EIGO_FLOW_READONLY__: false },
    document: { getElementById: (id) => (id === "viewHome" ? home : null) },
    navigator: { serviceWorker: { controller: { state: "activated" } } },
    location: { protocol: "https:" },
    setTimeout: (fn) => { fn(); return 1; },
    reload: () => { reloads++; },
    notify: () => {},
    save: () => { saves++; },
  });
  assert.equal(ctrl.onControllerChange(), "reloading");
  assert.equal(saves, 1);
  assert.equal(reloads, 1);
}

// 4. Readonly mode must NOT auto-reload
{
  let reloads = 0;
  const home = { hidden: false };
  const ctrl = api.createController({
    window: { __EIGO_FLOW_READONLY__: true },
    document: { getElementById: (id) => (id === "viewHome" ? home : null) },
    navigator: { serviceWorker: { controller: { state: "activated" } } },
    location: { protocol: "https:" },
    setTimeout: (fn) => { fn(); return 1; },
    reload: () => { reloads++; },
    notify: () => {},
    save: () => {},
  });
  assert.equal(ctrl.onControllerChange(), "ignored");
  assert.equal(reloads, 0);
}

// 5. Wiring in index.html & sw.js + version parity >= v528
const html = load("index.html");
const swSrc = load("sw.js");
const appSrc = load("js/app.js");
assert.ok(html.includes('./js/core/auto-update.js'), "index.html must load js/core/auto-update.js");
assert.ok(swSrc.includes("'./js/core/auto-update.js'"), "sw.js ASSETS must cache js/core/auto-update.js");
const swVer = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 528, `sw/app version must match >= v528 (sw=${swVer} app=${appVer})`);

console.log("PASS: phase-588 safe auto-update without losing mid-exercise progress verified");
