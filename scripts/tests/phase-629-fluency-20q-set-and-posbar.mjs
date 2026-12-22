import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Version parity >= v565
const swJs = read('sw.js');
const appJs = read('js/app.js');
const swVer = Number((swJs.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 565, `version must be >= 565 (got v${swVer})`);

// 2. Entry label & CSS rule for hiding global header counters in fluency drill
assert.ok(read('js/home/entry-hubs.js').includes('🔥 ペラペラ道場（約2〜3分・声なしOK）'), 'entry-hubs must advertise 20-question set matching 2-3 min');
assert.ok(read('css/styles.css').includes('.global-pos-bar.is-fluency-drill .gpos-item'), 'CSS must hide global overall/today/days counters during fluency drill');

// 3. Behavioral VM test: 20-question set chunking & resume persistence
function makeEl(tag, attrs = {}, ...kids) {
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    hidden: Boolean(attrs.hidden),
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
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.forEach(x => this.appendChild(x)); },
    querySelector(sel) {
      const cls = sel.startsWith('.') ? sel.slice(1) : '';
      const walk = (n) => {
        for (const c of n.children || []) {
          if (cls && c.classList && c.classList.contains(cls)) return c;
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll() { return []; },
    click() { if (typeof this.onclick === 'function') this.onclick(); },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class' || k === 'id' || k === 'hidden') continue;
    node[k] = v;
  }
  kids.flat().forEach(k => { if (k != null) node.appendChild(k); });
  return node;
}

function collectText(n) {
  if (!n) return '';
  if (typeof n === 'string') return n;
  return (n.textContent || '') + ' ' + (n.children || []).map(collectText).join(' ');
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

const items100 = Array.from({ length: 100 }, (_, i) => ({ id: `f${i + 1}`, scene: '質問返し', ja: `文${i + 1}`, en: `Sentence ${i + 1}.`, link: 'link' }));
const ks = { fluencySolved: {} };
const toasts = [];
const app = {
  DATA: { settings: { sound: false } },
  flTab: 'flash',
  flIdx: 0,
  FL_FLASH_ITEMS: items100,
  FL_SHADOW_ITEMS: [],
  FL_CONV_ITEMS: [],
  P5_ROLEPLAY_SCENES: [],
  $: findById,
  el: makeEl,
  saveData: () => {},
  toast: (m) => toasts.push(m),
  sfx: { tap: () => {}, ok: () => {} },
  soundAllowed: () => false,
  flSpeakRate: () => {},
  kmState: () => ks,
  showView: () => {},
  renderHome: () => {},
  renderFluencyDojo: () => mod.renderFluencyDojoBase(),
  wrapFn: () => {},
};
const mod = ctx.EigoFlowFluencyGrowth.create(app);
mod.renderFluencyDojoBase();

const totalLen = app.FL_FLASH_ITEMS.length;
const totalSets = Math.ceil(totalLen / 20);
const txt1 = collectText(flBody);
assert.ok(txt1.includes(`1/20問目｜セット1/${totalSets}・全${totalLen}問`), `expected 20-question set label, got: ${txt1}`);
assert.ok(txt1.includes('1セット20問（約2〜3分・途中再開OK）'), `expected set guide text, got: ${txt1}`);

// Jump to Q20 (index 19), reveal, and advance -> completes set 1 and saves flFlashIdx = 20
app.flIdx = 19;
mod.renderFluencyDojoBase();
assert.ok(collectText(flBody).includes(`20/20問目｜セット1/${totalSets}・全${totalLen}問`), 'Q20 should show 20/20 of set 1');
flBody.querySelector('.fl-reveal-btn').click();
const nextBtn = flBody.querySelector('.fl-next-btn');
assert.ok(collectText(nextBtn).includes('セット1完了！次の20問へ'), 'Q20 next CTA should announce set completion');
nextBtn.click();
assert.equal(ks.flFlashIdx, 20, 'flFlashIdx should persist 20 for resume');
assert.ok(toasts.some(t => t.includes('セット1（20問）完了')), 'toast should announce set 1 completion');

// Re-entering with app.flIdx = 0 resumes at saved ks.flFlashIdx (20 -> 1/20 of set 2)
app.flIdx = 0;
mod.renderFluencyDojoBase();
assert.equal(app.flIdx, 20, 'should restore saved flFlashIdx on reopen');
assert.ok(collectText(flBody).includes(`1/20問目｜セット2/${totalSets}・全${totalLen}問`), 'resumed position should show set 2/5');

// 4. Behavioral VM test: updateGlobalPosBar toggles is-fluency-drill class on #globalPosBar
const numCtx = { window: {}, globalThis: {}, Date, Math, Set, Array, Object, String, Number, Boolean, RegExp };
numCtx.window = numCtx;
numCtx.globalThis = numCtx;
vm.runInNewContext(read('js/home/numeric-display-unify.js'), numCtx, { filename: 'js/home/numeric-display-unify.js' });

const gposBar = makeEl('div', { id: 'globalPosBar' });
const viewFluencyDojo = makeEl('section', { id: 'viewFluencyDojo', hidden: false });
const viewHome = makeEl('section', { id: 'viewHome', hidden: true });
const gposDoc = {
  getElementById: (id) => ({
    globalPosBar: gposBar,
    gposStage: makeEl('span', { id: 'gposStage' }),
    gposOverall: makeEl('span', { id: 'gposOverall' }),
    gposBarFill: makeEl('span', { id: 'gposBarFill' }),
    gposToday: makeEl('span', { id: 'gposToday' }),
    gposDays: makeEl('span', { id: 'gposDays' }),
    viewFluencyDojo,
    viewHome,
  }[id] || null),
  querySelector: () => null,
};
numCtx.EigoFlowNumericDisplayUnify.updateGlobalPosBar(gposDoc, () => ({ done: 0, goal: 3 }), () => null);
assert.equal(gposBar.classList.contains('is-fluency-drill'), true, 'globalPosBar must add is-fluency-drill when viewFluencyDojo is active');

viewFluencyDojo.hidden = true;
viewHome.hidden = false;
numCtx.EigoFlowNumericDisplayUnify.updateGlobalPosBar(gposDoc, () => ({ done: 0, goal: 3 }), () => null);
assert.equal(gposBar.classList.contains('is-fluency-drill'), false, 'globalPosBar must remove is-fluency-drill on viewHome');

console.log('phase-629-fluency-20q-set-and-posbar: ALL PASS');
