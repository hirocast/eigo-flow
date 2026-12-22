#!/usr/bin/env node
// Phase 622 regression test: Hide related menu hub tabs & extra drill during Fluency Dojo active drill
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const swJs = read('sw.js');
const appJs = read('js/app.js');
const css = read('css/styles.css');
const entryHubsJs = read('js/home/entry-hubs.js');
const growthJs = read('js/fluency/app-fluency-growth.js');
const rallyJs = read('js/fluency/app-fluency-rally.js');

// 1. Version parity >= v559
const swM = swJs.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 559, `sw/app version must match and be >= v559 (got sw=${swM && swM[1]}, app=${appM && appM[1]})`);

// 2. CSS guarantees .entry-hub-bar[hidden] and .fl-tabs[hidden] enforce display:none !important
assert.match(css, /\.entry-hub-bar\[hidden\][^{]*\{[^}]*display:\s*none\s*!important;/s, '.entry-hub-bar[hidden] must enforce display:none !important');
assert.match(css, /\.fl-tabs\[hidden\][^{]*\{[^}]*display:\s*none\s*!important;/s, '.fl-tabs[hidden] must enforce display:none !important');

// 3. Behavioral VM test: openSpeakingHub('fluency') hides both .fl-tabs and .entry-hub-bar[data-entry-hub="speaking-fluency"], and switch button toggles both
function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const attrMap = {};
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    dataset: {},
    style: {},
    textContent: '',
    children: [],
    parentNode: null,
    get firstChild() { return this.children[0] || null; },
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 ? (this.parentNode.children[idx + 1] || null) : null;
    },
    setAttribute(k, v) {
      attrMap[k] = String(v);
      if (k === 'class') this.className = v;
      if (k === 'id') this.id = String(v);
    },
    getAttribute(k) { return attrMap[k] ?? null; },
    classList: {
      add: (...cs) => cs.forEach((c) => classes.add(c)),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      contains: (c) => classes.has(c),
      toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)),
    },
    get className() { return [...classes].join(' '); },
    set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c)); },
    appendChild(c) {
      if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); }
      else if (c != null) { this.textContent += String(c); }
      return c;
    },
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) { this.children.splice(i, 1); c.parentNode = null; }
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
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.forEach((x) => this.appendChild(x)); },
    querySelector(sel) {
      const walk = (n) => {
        for (const c of n.children || []) {
          if (sel === '.card' && c.classList.contains('card')) return c;
          if (sel === '.between' && c.classList.contains('between')) return c;
          if (sel.includes('data-entry-hub="speaking-fluency"') && c.classList.contains('entry-hub-bar') && c.getAttribute('data-entry-hub') === 'speaking-fluency') return c;
          const found = walk(c);
          if (found) return found;
        }
        return null;
      };
      return walk(this);
    },
    addEventListener(ev, fn) { if (ev === 'click' && typeof fn === 'function') this.onclick = fn; },
    click() { if (!this.disabled && typeof this.onclick === 'function') this.onclick(); },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class' || k === 'id' || k === 'hidden' || k === 'disabled') continue;
    if (k.startsWith('data-') || k.startsWith('aria-') || k === 'role' || k === 'type') attrMap[k] = String(v);
    node[k] = v;
  }
  kids.flat().forEach((k) => { if (k != null) node.appendChild(k); });
  return node;
}

const viewFluencyDojo = makeEl('section', { id: 'viewFluencyDojo' });
const flCard = makeEl('div', { class: 'card' });
const flHeader = makeEl('div', { class: 'between' });
const tabBar = makeEl('div', { class: 'fl-tabs' });
const flTabFlash = makeEl('button', { id: 'flTabFlash' });
const flTabShadow = makeEl('button', { id: 'flTabShadow' });
const flTabConv = makeEl('button', { id: 'flTabConv' });
tabBar.appendChild(flTabFlash);
tabBar.appendChild(flTabShadow);
tabBar.appendChild(flTabConv);
const flBody = makeEl('div', { id: 'flBody' });
const flProgBadge = makeEl('span', { id: 'flProgBadge' });
flCard.appendChild(flHeader);
flCard.appendChild(tabBar);
flCard.appendChild(flBody);
viewFluencyDojo.appendChild(flCard);

const findById = (id) => {
  const walk = (n) => {
    if (n.id === id) return n;
    for (const c of n.children || []) {
      const f = walk(c);
      if (f) return f;
    }
    return null;
  };
  if (id === 'flProgBadge') return flProgBadge;
  return walk(viewFluencyDojo);
};

const doc = {
  getElementById: findById,
  createElement: (tag) => makeEl(tag),
  createTextNode: (t) => String(t),
  querySelector: (sel) => {
    if (sel.includes('speaking-fluency')) return viewFluencyDojo.querySelector('.entry-hub-bar[data-entry-hub="speaking-fluency"]');
    return null;
  },
};

const ctx = {
  window: {},
  globalThis: {},
  document: doc,
  localStorage: { getItem: () => null, setItem: () => {} },
  setInterval: () => 1,
  clearInterval: () => {},
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp,
};
ctx.window = ctx;
ctx.globalThis = ctx;

vm.runInNewContext(entryHubsJs, ctx, { filename: 'js/home/entry-hubs.js' });
vm.runInNewContext(growthJs, ctx, { filename: 'js/fluency/app-fluency-growth.js' });

const ks = { fluencySolved: {} };
const app = {
  DATA: { settings: { sound: true } },
  flTab: 'flash',
  flIdx: 0,
  FL_FLASH_ITEMS: [{ id: 'f1', jp: 'ありがとう', en: 'Thank you.', hint: 'T...' }],
  FL_SHADOW_ITEMS: [{ id: 'sh1', title: 'テスト', en: 'I want to go to Kyoto.', ja: '京都に行きたい。', link: 'want to -> wanna' }],
  FL_CONV_ITEMS: [],
  P5_ROLEPLAY_SCENARIOS: [],
  $: findById,
  el: makeEl,
  saveData: () => {},
  sfx: { tap: () => {}, ok: () => {} },
  soundAllowed: () => true,
  flSpeakRate: () => {},
  kmState: () => ks,
  showView: () => {},
  renderHome: () => {},
  renderFluencyDojo: () => {},
  wrapFn: () => {},
};
const mod = ctx.EigoFlowFluencyGrowth.create(app);
app.renderFluencyDojo = () => mod.renderFluencyDojoBase();

ctx.EigoFlowEntryHubs.registerActions({
  getTargetGrade: () => '5',
  openFluency: (tab) => { app.flTab = tab || 'flash'; app.renderFluencyDojo(); },
});

// Opening Fluency Dojo via speaking hub must hide BOTH .fl-tabs and the 5-tab speaking hub bar
ctx.EigoFlowEntryHubs.openSpeakingHub('fluency', '5');
const hubBar = doc.querySelector('#viewFluencyDojo .entry-hub-bar[data-entry-hub="speaking-fluency"]');
assert.ok(hubBar, 'speaking-fluency hub bar must exist in DOM');
assert.equal(tabBar.hidden, true, '.fl-tabs must be hidden during active Fluency Dojo drill');
assert.equal(hubBar.hidden, true, '.entry-hub-bar[data-entry-hub="speaking-fluency"] must be hidden during active Fluency Dojo drill');

// Clicking switch mode button reveals both bars; clicking again hides both
const switchBtn = findById('btnP546FlSwitchMode');
assert.ok(switchBtn, 'switch mode button must exist');
switchBtn.click();
assert.equal(tabBar.hidden, false, '.fl-tabs must become visible when switch mode is opened');
assert.equal(hubBar.hidden, false, 'speaking-fluency hub bar must become visible when switch mode is opened');
switchBtn.click();
assert.equal(tabBar.hidden, true, '.fl-tabs must hide again when switch mode is closed');
assert.equal(hubBar.hidden, true, 'speaking-fluency hub bar must hide again when switch mode is closed');

// 4. Shadowing extra linking ear-training quiz is collapsed in <details> so only 1 drill is open
assert.ok(rallyJs.includes("el('details', { class: 'p622-shadow-extra-details'"), 'shadowing linking ear-training quiz must be collapsed in <details>');

console.log('phase-622-fluency-dojo-hide-hub-tabs: ALL PASS');
