import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const rsfSrc = fs.readFileSync(path.join(root, 'js/vocab/reading-slash-flow.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version parity >= v667
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 667, 'expected version >= 667, got v' + swVer);

// 2. Behavioral VM test: clicking .p527-prep-done-btn resets scroll to passage top & sets scrollMarginTop
const calls = { windowScrollTo: [], scrollIntoView: [], onPrepToggle: [] };
function makeEl(tag, attrs, ...children) {
  const node = {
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
    scrollIntoView(arg) { calls.scrollIntoView.push({ node: this, arg }); }
  };
  return node;
}

const leftCol = makeEl('div', { class: 'p742-left-col' });
const stageWrap = { scrollTop: 480 };
const passageBoxEl = makeEl('div', { class: 'ek-passage' });
passageBoxEl.parentNode = leftCol;
passageBoxEl.closest = (sel) => (sel === '.ek-split' ? { firstElementChild: leftCol } : null);

const sb = {
  window: {},
  document: {
    getElementById(id) { return id === 'ekStageWrap' ? stageWrap : null; }
  },
  requestAnimationFrame: (fn) => fn(),
  console
};
sb.window = sb;
sb.globalThis = sb;
sb.scrollTo = (arg) => calls.windowScrollTo.push(arg);
vm.runInNewContext(rsfSrc, sb);

const item = {
  passageId: 'er4_hannah',
  passageTitle: 'From Hannah to Yuta',
  passage: 'Hi Yuta, thank you for your e-mail. I went to the park with my sister yesterday. We played tennis and ate lunch there.'
};

const panels = sb.EigoFlowReadingSlashFlow.buildReadingFlowPanels(item, passageBoxEl, {
  el: makeEl,
  soundAllowed: () => false,
  speakNow: () => {},
  kmState: () => ({}),
  saveData: () => {},
  grade: '4',
  queueLen: 3,
  prepDoneMap: {},
  onPrepToggle: (v) => calls.onPrepToggle.push(v)
});

function findByClass(node, cls) {
  if (!node || typeof node !== 'object') return null;
  if (String(node.className || '').split(/\s+/).includes(cls)) return node;
  for (const c of node.children || []) {
    const found = findByClass(c, cls);
    if (found) return found;
  }
  return null;
}

const doneBtn = findByClass(panels.flowBar, 'p527-prep-done-btn');
assert.ok(doneBtn && typeof doneBtn.onclick === 'function', '.p527-prep-done-btn must exist');

doneBtn.onclick();

assert.deepEqual(calls.onPrepToggle, [false], 'onPrepToggle(false) must fire on prep done');
assert.equal(stageWrap.scrollTop, 0, '#ekStageWrap.scrollTop must reset to 0');
assert.ok(calls.windowScrollTo.some((a) => a && a.top === 0), 'window.scrollTo({ top: 0 }) must be called');
assert.ok(calls.scrollIntoView.some((c) => c.node === leftCol && c.arg && c.arg.block === 'start'), 'left passage column must scrollIntoView({ block: start })');
assert.equal(leftCol.style.scrollMarginTop, '76px', 'left passage column must set scrollMarginTop clearance');

console.log('PASS: phase-742-reading-prep-landing-top verified');
