import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Version parity >= v568
const swJs = read('sw.js');
const appJs = read('js/app.js');
const swVer = Number((swJs.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 568, `version must be >= 568 (got v${swVer})`);

// 2. index.html clarifies mic is optional / silent-OK
assert.ok(read('index.html').includes('マイク不要・任意／声なしでも進められます'), 'index.html Fluency Dojo header must state mic is optional');

// 3. Behavioral VM test: unseen item requires model listen before recall; cantSay does not mark solved; known item skips model box
function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    textContent: '',
    children: [],
    parentNode: null,
    classList: {
      add: (...cs) => cs.forEach(c => classes.add(c)),
      remove: (...cs) => cs.forEach(c => classes.delete(c)),
      contains: (c) => classes.has(c),
      toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)),
    },
    appendChild(c) {
      if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); }
      else if (c != null) { this.textContent += String(c); }
      return c;
    },
    insertBefore(c, ref) {
      if (!c) return c;
      c.parentNode = this;
      const i = this.children.indexOf(ref);
      if (i >= 0) this.children.splice(i, 0, c);
      else this.children.push(c);
      return c;
    },
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.flat().forEach(x => { if (x != null) this.appendChild(x); }); },
    querySelector(sel) {
      const walk = (n) => {
        for (const c of n.children || []) {
          if (sel.startsWith('#') && c.id === sel.slice(1)) return c;
          if (sel.startsWith('.') && c.classList && c.classList.contains(sel.slice(1))) return c;
          const h = walk(c);
          if (h) return h;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll() { return []; },
    click() { if (!this.disabled && typeof this.onclick === 'function') this.onclick(); },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class' || k === 'id' || k === 'hidden' || k === 'disabled') continue;
    node[k] = v;
  }
  kids.flat().forEach(k => { if (k != null) node.appendChild(k); });
  return node;
}

const card = makeEl('div', { class: 'card' });
const tabBar = makeEl('div', { class: 'fl-tabs' }, makeEl('button', { id: 'flTabFlash' }), makeEl('button', { id: 'flTabShadow' }), makeEl('button', { id: 'flTabConv' }));
const flBody = makeEl('div', { id: 'flBody' });
const flProgBadge = makeEl('span', { id: 'flProgBadge' });
card.appendChild(flProgBadge);
card.appendChild(tabBar);
card.appendChild(flBody);

const findById = (id) => {
  const walk = (n) => {
    if (n.id === id) return n;
    for (const c of n.children || []) { const f = walk(c); if (f) return f; }
    return null;
  };
  return walk(card);
};

const ctx = {
  window: {}, globalThis: {},
  document: { getElementById: findById, querySelector: () => null },
  setInterval: () => 1, clearInterval: () => {},
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp,
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(read('js/fluency/app-fluency-growth.js'), ctx, { filename: 'js/fluency/app-fluency-growth.js' });

const ks = { fluencySolved: { f2: true } };
const spoken = [];
const app = {
  DATA: { settings: { sound: true } },
  flTab: 'flash',
  flIdx: 0,
  FL_FLASH_ITEMS: [
    { id: 'f1', scene: '相づち', ja: 'それいいね！', en: 'That sounds great!', link: 'sounds great' },
    { id: 'f2', scene: 'あいさつ', ja: '元気だよ', en: "I'm fine.", link: "I'm" },
  ],
  FL_SHADOW_ITEMS: [],
  FL_CONV_ITEMS: [],
  P5_ROLEPLAY_SCENES: [],
  $: findById,
  el: makeEl,
  saveData: () => {},
  toast: () => {},
  sfx: { tap: () => {}, ok: () => {} },
  soundAllowed: () => true,
  flSpeakRate: (t) => spoken.push(t),
  kmState: () => ks,
  showView: () => {},
  renderHome: () => {},
  renderFluencyDojo: () => mod.renderFluencyDojoBase(),
  wrapFn: () => {},
};
const mod = ctx.EigoFlowFluencyGrowth.create(app);

// Unseen item f1: model-first box shown, recall button hidden until listen -> start recall
mod.renderFluencyDojoBase();
const modelBox = flBody.querySelector('#p632FlFirstModelBox');
const btnListen = flBody.querySelector('#btnP632ListenModel');
const btnStart = flBody.querySelector('#btnP632StartRecall');
const revealBtn = flBody.querySelector('.fl-reveal-btn');
const cantSayBtn = flBody.querySelector('#btnP632CantSay');

assert.ok(modelBox && !modelBox.hidden, 'unseen item must show model-first box');
assert.equal(btnStart.disabled, true, 'Step 2 button must stay disabled until model is listened');
assert.equal(revealBtn.hidden, true, 'recall button must stay hidden during Step 1 model phase');
assert.equal(cantSayBtn.hidden, true, 'cantSay button must stay hidden during Step 1 model phase');

btnListen.click();
assert.ok(spoken.includes('That sounds great!'), 'listening to Step 1 must play model audio');
assert.equal(btnStart.disabled, false, 'Step 2 button unlocks after listening to model');

btnStart.click();
assert.equal(modelBox.hidden, true, 'Step 1 model box hides when entering Step 2 recall');
assert.equal(revealBtn.hidden, false, 'recall button appears in Step 2');
assert.equal(cantSayBtn.hidden, false, 'honest cantSay button appears in Step 2');

// Clicking honest cantSay reveals answer WITHOUT marking fluencySolved.f1 = true
cantSayBtn.click();
assert.ok(!ks.fluencySolved.f1, 'cantSay must NOT mark item as solved');

// Known item f2: skips model-first box and shows recall directly
app.flIdx = 1;
mod.renderFluencyDojoBase();
assert.equal(flBody.querySelector('#p632FlFirstModelBox'), null, 'known item should skip model-first box');
assert.equal(flBody.querySelector('.fl-reveal-btn').hidden, false, 'known item shows recall button directly');

console.log('phase-632-fluency-model-first-and-mic-note: ALL PASS');
