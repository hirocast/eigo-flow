// Phase 746 behavior regression test:
// After reading prep completion, window.scrollTo({ top: 0 }) must execute AFTER scrollIntoView
// and compute dynamic sticky-header clearance so the passage title is never clipped under readonly + top nav bars.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const rsfSrc = fs.readFileSync(path.join(root, 'js/vocab/reading-slash-flow.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 672, 'expected version >= 672, got v' + swVer);

const events = [];
function makeEl(tag, attrs, ...children) {
  return {
    tagName: String(tag || 'div').toUpperCase(),
    className: (attrs && attrs.class) || '',
    style: {},
    dataset: {},
    open: Boolean(attrs && attrs.open),
    hidden: false,
    children: children.flat().filter(Boolean),
    onclick: attrs && attrs.onclick,
    addEventListener() {},
    appendChild(c) { this.children.push(c); return c; },
    replaceChildren(...cs) { this.children = cs.flat().filter(Boolean); },
    scrollIntoView(arg) { events.push({ type: 'scrollIntoView', arg }); }
  };
}

const leftCol = makeEl('div', { class: 'p746-left-col' });
const stageWrap = { scrollTop: 320 };
const docEl = { scrollTop: 240 };
const bodyEl = { scrollTop: 240 };
const passageBoxEl = makeEl('div', { class: 'ek-passage' });
passageBoxEl.parentNode = leftCol;
passageBoxEl.closest = (sel) => (sel === '.ek-split' ? { firstElementChild: leftCol } : null);

const stickyMockHeaders = [
  { hidden: false, getBoundingClientRect: () => ({ height: 36, bottom: 36 }) },
  { hidden: false, getBoundingClientRect: () => ({ height: 64, bottom: 100 }) }
];

const sb = {
  window: {},
  document: {
    documentElement: docEl,
    body: bodyEl,
    getElementById(id) { return id === 'ekStageWrap' ? stageWrap : null; },
    querySelectorAll() { return stickyMockHeaders; }
  },
  requestAnimationFrame: (fn) => fn(),
  setTimeout: (fn) => fn(),
  console
};
sb.window = sb;
sb.globalThis = sb;
sb.scrollTo = (arg) => events.push({ type: 'windowScrollTo', arg });
vm.runInNewContext(rsfSrc, sb);

const item = {
  passageId: 'er4_hannah',
  passageTitle: 'From Hannah to Yuta',
  passage: 'Dear Yuta,\nMy name is Hannah. I live in Canada with my family.'
};

const panels = sb.EigoFlowReadingSlashFlow.buildReadingFlowPanels(item, passageBoxEl, {
  el: makeEl,
  soundAllowed: () => false,
  speakNow: () => {},
  kmState: () => ({}),
  saveData: () => {},
  grade: '4',
  prepDoneMap: {},
  onPrepToggle: () => {}
});

function findByClass(node, cls) {
  if (!node || typeof node !== 'object') return null;
  if (String(node.className || '').split(/\s+/).includes(cls)) return node;
  for (const c of node.children || []) {
    const f = findByClass(c, cls);
    if (f) return f;
  }
  return null;
}

const doneBtn = findByClass(panels.flowBar, 'p527-prep-done-btn');
assert.ok(doneBtn, '.p527-prep-done-btn must exist');
doneBtn.onclick();

assert.equal(leftCol.style.scrollMarginTop, '112px', 'scrollMarginTop must clear sticky headers (100 + 12 = 112px)');
assert.equal(stageWrap.scrollTop, 0, '#ekStageWrap.scrollTop must reset to 0');
assert.equal(docEl.scrollTop, 0, 'documentElement.scrollTop must reset to 0');
assert.equal(bodyEl.scrollTop, 0, 'document.body.scrollTop must reset to 0');
assert.equal(events[events.length - 1].type, 'windowScrollTo', 'window.scrollTo({ top: 0 }) must be the final scroll action');
assert.equal(events[events.length - 1].arg.top, 0, 'final window.scrollTo must land at top: 0');

console.log('PASS: phase-746-reading-prep-top-title verified');
