import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const svSrc = fs.readFileSync(path.join(root, 'js/vocab/study-vocab.js'), 'utf8');
const kfSrc = fs.readFileSync(path.join(root, 'js/vocab/app-kotoba-flow.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v642
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 642, 'expected version >= 642, got v' + swVer);

// 2. Source guard: app-kotoba-flow.js inserts bridge CTA into outer #kfClear .row
assert.ok(
  kfSrc.includes("kfClearEl715.querySelector('.row')") && kfSrc.includes('outerRow715.prepend(contBtn)'),
  'app-kotoba-flow.js must prepend #btnKfBridgeContinue into outer #kfClear .row'
);

// 3. Behavioral VM test: repeated syncKfClearPanel runs must NEVER trap primary CTA inside #p548KfMoreDetails
const created = {};
function makeNode(tag, id, cls) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: id || '',
    className: cls || '',
    hidden: false,
    open: false,
    textContent: '',
    dataset: {},
    style: {},
    children: [],
    parentNode: null,
    get parentElement() { return this.parentNode; },
    get firstElementChild() { return this.children[0] || null; },
    get firstChild() { return this.children[0] || null; },
    appendChild(c) {
      if (!c) return c;
      if (c.parentNode && Array.isArray(c.parentNode.children)) {
        const idx = c.parentNode.children.indexOf(c);
        if (idx >= 0) c.parentNode.children.splice(idx, 1);
      }
      c.parentNode = this;
      this.children.push(c);
      return c;
    },
    prepend(c) {
      if (!c) return c;
      if (c.parentNode && Array.isArray(c.parentNode.children)) {
        const idx = c.parentNode.children.indexOf(c);
        if (idx >= 0) c.parentNode.children.splice(idx, 1);
      }
      c.parentNode = this;
      this.children.unshift(c);
      return c;
    },
    insertBefore(c, ref) {
      if (!c) return c;
      if (c.parentNode && Array.isArray(c.parentNode.children)) {
        const idx = c.parentNode.children.indexOf(c);
        if (idx >= 0) c.parentNode.children.splice(idx, 1);
      }
      c.parentNode = this;
      const rIdx = ref ? this.children.indexOf(ref) : -1;
      if (rIdx >= 0) this.children.splice(rIdx, 0, c);
      else this.children.push(c);
      return c;
    },
    addEventListener() {},
    click() {},
    querySelector(sel) {
      if (sel === '.row') {
        const walk = (n) => {
          for (const ch of n.children) {
            if (String(ch.className || '').split(/\s+/).includes('row')) return ch;
            const found = walk(ch);
            if (found) return found;
          }
          return null;
        };
        return walk(this);
      }
      return null;
    }
  };
  if (id) created[id] = node;
  return node;
}

const kfClear = makeNode('div', 'kfClear', 'card');
const kfPlay = makeNode('div', 'kfPlay', 'card');
kfPlay.hidden = true;
const kfClearMsg = makeNode('p', 'kfClearMsg', 'sub');
kfClearMsg.textContent = '初回 21/22問正解！最大コンボ 12 連続！';
const outerRow = makeNode('div', 'kfClearRow', 'row');
const btnNextLevel = makeNode('button', 'btnKfNextLevel', 'btn primary');
btnNextLevel.textContent = '▶ Lv.2（音を聞いて選ぶ）へ進む！';
const btnLobby = makeNode('button', 'btnKfClearToLobby', 'btn soft');
btnLobby.textContent = 'ステージ一覧へ';
outerRow.appendChild(btnNextLevel);
outerRow.appendChild(btnLobby);
kfClear.appendChild(kfClearMsg);
kfClear.appendChild(outerRow);

const obsCallbacks = [];
const docMock = {
  readyState: 'complete',
  documentElement: { dataset: {} },
  getElementById(id) { return created[id] || null; },
  createElement(tag) {
    const n = makeNode(tag, '');
    return new Proxy(n, {
      set(target, prop, val) {
        target[prop] = val;
        if (prop === 'id' && val) created[val] = target;
        return true;
      }
    });
  },
  addEventListener() {},
  querySelector() { return null; },
  querySelectorAll() { return []; }
};

const ctx = {
  window: {},
  document: docMock,
  localStorage: { getItem: () => null, setItem: () => {} },
  MutationObserver: class {
    constructor(cb) { obsCallbacks.push(cb); }
    observe() {}
    disconnect() {}
  },
  setTimeout,
  clearTimeout,
  console,
  p116GetDailyPrintStats: () => ({ done: 1, goal: 5, nextNum: 2, completed: false })
};
ctx.window = ctx;
ctx.globalThis = ctx;

vm.runInNewContext(svSrc, ctx);
assert.ok(obsCallbacks.length > 0, 'syncKfClearPanel observer must attach');

// Run 1: initial clear without bridge button -> btnKfNextLevel moves into #p548KfMoreBody
assert.equal(created.btnKfNextPrint.parentNode, outerRow, 'Run 1: primary #btnKfNextPrint must be directly inside outer .row');
assert.equal(created.p548KfMoreDetails.parentNode, outerRow, 'Run 1: #p548KfMoreDetails must be inside outer .row');
assert.equal(created.btnKfNextLevel.parentNode, created.p548KfMoreBody, 'Run 1: #btnKfNextLevel must be folded into #p548KfMoreBody');
assert.equal(created.p548KfMoreDetails.open, false, 'Run 1: #p548KfMoreDetails must start collapsed');

// Run 2: bridge button (#btnKfBridgeContinue) arrives AFTER #btnKfNextLevel is already inside #p548KfMoreBody
const btnBridge = makeNode('button', 'btnKfBridgeContinue', 'btn primary');
btnBridge.textContent = '🔑 そのまま Step 2「can（〜できる）と禁止の命令文」→ 長文へ進む！';
// Even if bridge button was mistakenly placed inside #p548KfMoreBody, syncKfClearPanel must rescue it to outerRow!
created.p548KfMoreBody.appendChild(btnBridge);
obsCallbacks.forEach((fn) => fn());

assert.equal(btnBridge.parentNode, outerRow, 'Run 2: primary #btnKfBridgeContinue must be directly in outer .row (NOT trapped inside #p548KfMoreBody)');
assert.equal(outerRow.firstElementChild, btnBridge, 'Run 2: #btnKfBridgeContinue must be the first visible button in outer .row');
assert.equal(created.btnKfNextPrint.parentNode, created.p548KfMoreBody, 'Run 2: secondary #btnKfNextPrint must fold into #p548KfMoreBody');
assert.equal(created.p548KfMoreDetails.parentNode, outerRow, 'Run 2: #p548KfMoreDetails must remain in outer .row');
assert.equal(created.p548KfMoreDetails.open, false, 'Run 2: #p548KfMoreDetails must remain collapsed');

// Run 3: non-bridge clear after bridge clear (bridge button removed)
btnBridge.parentNode.children.splice(btnBridge.parentNode.children.indexOf(btnBridge), 1);
delete created.btnKfBridgeContinue;
obsCallbacks.forEach((fn) => fn());

assert.equal(created.btnKfNextPrint.parentNode, outerRow, 'Run 3: #btnKfNextPrint must return directly to outer .row when bridge button is absent');
assert.equal(outerRow.firstElementChild, created.btnKfNextPrint, 'Run 3: #btnKfNextPrint must be first child of outer .row');

console.log('phase-715-kf-clear-primary-cta-outside-details: ALL PASS');
