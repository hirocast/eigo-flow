import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const swV = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = read('js/app.js').match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 522, `version mismatch or < 522: sw=${swV}, app=${appV}`);

const nodes = new Map();
function makeNode(id) {
  const attrs = {};
  const n = {
    id, className: '', style: { cssText: '' }, innerHTML: '', parentNode: null, firstChild: null,
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k] ?? null; },
    insertBefore(c) { c.parentNode = this; this.firstChild = c; if (c.id) nodes.set(c.id, c); return c; },
    appendChild(c) { return this.insertBefore(c); },
  };
  if (id) nodes.set(id, n);
  return n;
}
makeNode('viewHome');
makeNode('viewEiken');

const store = {};
const ctx = vm.createContext({
  window: {},
  document: {
    getElementById: (id) => nodes.get(id) || null,
    createElement: () => makeNode(''),
    querySelector: () => null,
  },
  sessionStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  },
  console,
});
ctx.window = ctx;
vm.runInContext(read('js/core/stage-reading-guide.js'), ctx);

const api = ctx.window.EigoFlowStageReadingGuide;
api.resetSeenGuides();

// Step 5 (reading): 1st time expanded, 2nd time collapsed
const r1 = api.renderForView('viewEiken', { subStage: 'eiken_reading' });
assert.equal(r1.getAttribute('data-p581-expanded'), '1', '1st view of Step 5 must be expanded');
assert.ok(r1.innerHTML.includes('<details class="p496-guide-fold" open>'), '1st view must have open attribute');

const r2 = api.renderForView('viewEiken', { subStage: 'eiken_reading' });
assert.equal(r2, r1, 'renderForView must remain idempotent');
assert.equal(r2.getAttribute('data-p581-expanded'), '0', '2nd view of Step 5 must collapse');
assert.ok(r2.innerHTML.includes('<details class="p496-guide-fold">'), '2nd view must omit open attribute');

// Step 3 (order): 1st time expanded, 2nd time collapsed
const o1 = api.renderForView('viewEiken', { subStage: 'eiken_order' });
assert.equal(o1.getAttribute('data-p581-expanded'), '1', '1st view of Step 3 must be expanded');
const o2 = api.renderForView('viewEiken', { subStage: 'eiken_order' });
assert.equal(o2.getAttribute('data-p581-expanded'), '0', '2nd view of Step 3 must collapse');

// Home stays expanded without details wrapper
const h1 = api.renderForView('viewHome');
const h2 = api.renderForView('viewHome');
assert.equal(h1.getAttribute('data-p581-expanded'), '1');
assert.equal(h2.getAttribute('data-p581-expanded'), '1');
assert.ok(!h2.innerHTML.includes('<details'), 'home guide stays expanded directly');

console.log('PASS: phase-581-fix-159-stage-guide-first-only');
