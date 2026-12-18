import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const distSrc = fs.readFileSync(new URL('../../js/core/distractor-why.js', import.meta.url), 'utf8');
const runSrc = fs.readFileSync(new URL('../../js/eiken/app-eiken-run.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 403, `version mismatch: sw=${swVer} app=${appVer}`);

// 1) Behavior test: distractor-why-line must be inserted BEFORE .ek-lockin-box
const start = distSrc.indexOf('var lockBox459 =');
const end = distSrc.indexOf('return true;', start);
assert.ok(start > 0 && end > start, 'must locate lockBox459 insertion block');
const snippet = distSrc.slice(start, end);

const lockBox = { className: 'ek-lockin-box', parentNode: null };
const more = { className: 'p141-explain-more', parentNode: null };
const children = [lockBox, more];
const box = {
  children,
  querySelector: (sel) => (sel === '.ek-lockin-box' ? lockBox : (sel === '.p141-explain-more' ? more : null)),
  insertBefore: (n, ref) => {
    const idx = children.indexOf(ref);
    assert.ok(idx >= 0, 'anchor must exist in box');
    children.splice(idx, 0, n);
  },
  appendChild: (n) => { children.push(n); },
};
lockBox.parentNode = box;
more.parentNode = box;
const node = { className: 'distractor-why-line' };

vm.runInNewContext(snippet, { box, node });
assert.equal(children[0], node, 'distractor-why-line must be placed BEFORE .ek-lockin-box');
assert.equal(children[1], lockBox, '.ek-lockin-box must come after wrong reason');

// 2) Short vocab 4-choice IDK button must be full-width, 44px height, and record idkCount
assert.ok(
  runSrc.includes("class: 'btn sm soft p260-vocab-idk-btn', style: 'width:100%;margin-top:8px;min-height:44px;font-weight:800;'"),
  'vocab IDK button must match listening/order visibility (full-width, 44px)'
);
assert.ok(runSrc.includes("app.recordEikenAnswer(it, false, withTagExp544(it.exp), '（分からない）');"), 'vocab IDK must record as （分からない）');

console.log('phase-459-fix-83 PASS (wrong reason before lockin typing box + prominent vocab IDK verified)');
