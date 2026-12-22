import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const growthSrc = fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8');
const rallySrc = fs.readFileSync('js/fluency/app-fluency-rally.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swM = swSrc.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 572, `sw/app must match and be >= v572 (sw=${swM && swM[1]}, app=${appM && appM[1]})`);

// 1. app-fluency-rally.js must not inject duplicate 全100問 count into flash mode bar
assert.ok(!rallySrc.includes('全${app.FL_FLASH_ITEMS.length}問'), 'app-fluency-rally.js must not duplicate total flash count in .p18-mode-bar');

// 2. Behavioral VM test: active flash drill shows a single clean 20-question progress ruler with zero total-pool noise
function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    hidden: !!attrs.hidden,
    disabled: !!attrs.disabled,
    style: { cssText: attrs.style || '' },
    dataset: {},
    children: [],
    parentNode: null,
    onclick: attrs.onclick || null,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    addEventListener() {},
    appendChild(c) {
      if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); }
      else if (c !== null && c !== undefined) this.textContent += String(c);
      return c;
    },
    insertBefore(c) { return this.appendChild(c); },
    replaceChildren(...cs) { this.children = []; this.textContent = ''; cs.flat().forEach(c => this.appendChild(c)); },
    querySelector(sel) {
      const m = (n) => (sel.startsWith('.') ? String(n.className || '').split(/\s+/).includes(sel.slice(1)) : false);
      const q = [...this.children];
      while (q.length) { const x = q.shift(); if (m(x)) return x; if (x.children) q.push(...x.children); }
      return null;
    }
  };
  children.flat().forEach(c => node.appendChild(c));
  return node;
}

function collectText(n) {
  if (!n) return '';
  return [n.textContent || '', ...(n.children || []).map(collectText)].join(' ');
}

const byId = {};
const reg = (id, tag = 'div') => { const n = makeEl(tag, { id }); byId[id] = n; return n; };
const flBody = reg('flBody');
const tabBar = makeEl('div', { class: 'fl-tabs' });
const card = makeEl('div', { class: 'card' });
card.appendChild(tabBar);
card.appendChild(flBody);
for (const id of ['flTabFlash', 'flTabShadow', 'flTabConv', 'flProgBadge']) tabBar.appendChild(reg(id, 'button'));

const ctx = {
  window: null,
  globalThis: null,
  document: { getElementById: (id) => byId[id] || null, querySelector: () => null },
  setTimeout: () => 1,
  clearTimeout() {},
  setInterval: () => 1,
  clearInterval() {},
  Date,
  Math,
  console
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(growthSrc, ctx);

const app = {
  $: (id) => byId[id] || null,
  el: (t, a, ...c) => makeEl(t, a || {}, ...c),
  saveData() {},
  sfx: { tap() {}, ok() {}, ng() {} },
  soundAllowed: () => true,
  speakNow() {},
  toast() {},
  kmState: () => ({ fluencySolved: {} }),
  flTab: 'flash',
  flIdx: 0,
  FL_FLASH_ITEMS: Array.from({ length: 100 }, (_, i) => ({
    id: `f${i + 1}`, scene: '日常の反射', ja: `日本語${i + 1}`, en: `English ${i + 1}`, link: 'link'
  })),
  FL_SHADOW_ITEMS: [],
  FL_CONV_ITEMS: [],
  renderFluencyDojo() {},
  wrapFn() {}
};

const mod = ctx.EigoFlowFluencyGrowth.create(app);
mod.renderFluencyDojoBase();

const fullText = collectText(flBody);
assert.ok(fullText.includes('1/20問目・約2〜3分で1セット'), `must show single clean set ruler, got: ${fullText}`);
assert.ok(!fullText.includes('全100問'), `must not show 全100問 during active drill, got: ${fullText}`);
assert.ok(!fullText.includes('セット1/5'), `must not show セット1/5 during active drill, got: ${fullText}`);
assert.ok(!fullText.includes('1セット20問'), `must not duplicate 1セット20問 in guide line, got: ${fullText}`);
assert.ok(fullText.includes('🎙 マイク不要・任意'), `must keep mic-optional guidance, got: ${fullText}`);

console.log('phase-637-fluency-single-progress-ruler: ALL PASS');
