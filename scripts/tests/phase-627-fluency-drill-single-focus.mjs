import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const swJs = read('sw.js');
const appJs = read('js/app.js');
const swVer = Number((swJs.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 563, `version must be >= 563 (got v${swVer})`);

const css = read('css/styles.css');
assert.ok(css.includes('.p42-ta-banner[hidden]') && css.includes('.p34-box[hidden]') && css.includes('.p496-reading-guide[hidden]'), 'CSS must enforce display:none !important on hidden extra drills');

const waJs = read('js/eiken/app-writing-accent.js');
const erJs = read('js/eiken/app-exam-rehearsal.js');
const rallyJs = read('js/fluency/app-fluency-rally.js');
assert.ok(waJs.includes("id: 'p42TaBanner', class: 'p42-ta-banner', hidden: true"), '10-Q time attack banner must start hidden during active drill');
assert.ok(erJs.includes("id: 'p34SlotBox', class: 'p34-box', hidden: !p34SlotOpen"), 'pattern slot-swap drill must start hidden during active drill');
assert.ok(rallyJs.includes("class: 'p21-srs-pill', hidden: true"), '0.5s automation pill must be hidden during active drill');
assert.ok(rallyJs.includes("class: 'row p21-srs-row', hidden: true"), 'competing SRS action buttons must be hidden before answer reveal');

// Behavioral VM test of syncFluencyDrillFocusChrome toggling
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
    click() { if (typeof this.onclick === 'function') this.onclick(); },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class' || k === 'id' || k === 'hidden') continue;
    node[k] = v;
  }
  kids.flat().forEach(k => { if (k != null) node.appendChild(k); });
  return node;
}

const card = makeEl('div', { class: 'card' });
const tabBar = makeEl('div', { class: 'fl-tabs' });
const flTabFlash = makeEl('button', { id: 'flTabFlash' });
const flTabShadow = makeEl('button', { id: 'flTabShadow' });
const flTabConv = makeEl('button', { id: 'flTabConv' });
tabBar.appendChild(flTabFlash);
tabBar.appendChild(flTabShadow);
tabBar.appendChild(flTabConv);
const flBody = makeEl('div', { id: 'flBody' });
const flProgBadge = makeEl('span', { id: 'flProgBadge' });
const p42TaBanner = makeEl('div', { id: 'p42TaBanner', class: 'p42-ta-banner' });
const p34SlotBox = makeEl('div', { id: 'p34SlotBox', class: 'p34-box' });
const guideBox = makeEl('div', { id: 'p496StageReadingGuide_viewFluencyDojo', class: 'p496-reading-guide' });
card.appendChild(guideBox);
card.appendChild(flProgBadge);
card.appendChild(tabBar);
card.appendChild(flBody);
card.appendChild(p42TaBanner);
card.appendChild(p34SlotBox);

const findById = (id) => {
  const walk = (n) => {
    if (n.id === id) return n;
    for (const c of n.children || []) {
      const f = walk(c);
      if (f) return f;
    }
    return null;
  };
  return walk(card);
};

const ctx = {
  window: {},
  globalThis: {},
  document: { getElementById: findById, querySelector: () => null },
  setInterval: () => 1,
  clearInterval: () => {},
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp,
};
ctx.window = ctx;
ctx.globalThis = ctx;

vm.runInNewContext(read('js/fluency/app-fluency-growth.js'), ctx, { filename: 'js/fluency/app-fluency-growth.js' });
const ks = { fluencySolved: { f1: true } };
const app = {
  DATA: { settings: { sound: false } },
  flTab: 'flash',
  flIdx: 0,
  FL_FLASH_ITEMS: [{ id: 'f1', scene: '質問返し', ja: '元気だよ', en: "I'm fine.", link: "I'm" }],
  FL_SHADOW_ITEMS: [],
  FL_CONV_ITEMS: [],
  P5_ROLEPLAY_SCENARIOS: [],
  $: findById,
  el: makeEl,
  saveData: () => {},
  sfx: { tap: () => {}, ok: () => {} },
  soundAllowed: () => false,
  flSpeakRate: () => {},
  kmState: () => ks,
  showView: () => {},
  renderHome: () => {},
  renderFluencyDojo: () => {},
  wrapFn: () => {},
};
const mod = ctx.EigoFlowFluencyGrowth.create(app);
mod.renderFluencyDojoBase();

// Active drill: all extra drills, stage guide, and conflicting progress badge must be hidden
assert.equal(tabBar.hidden, true, 'tabBar hidden during active drill');
assert.equal(p42TaBanner.hidden, true, 'p42TaBanner hidden during active drill');
assert.equal(p34SlotBox.hidden, true, 'p34SlotBox hidden during active drill');
assert.equal(guideBox.hidden, true, 'stage reading guide hidden during active drill');
assert.equal(flProgBadge.hidden, true, 'flProgBadge hidden during active drill');

// Clicking switch mode button reveals extra drills/menus
const switchBtn = findById('btnP546FlSwitchMode');
assert.ok(switchBtn, 'switch mode button exists');
switchBtn.click();
assert.equal(tabBar.hidden, false, 'tabBar visible when mode picker open');
assert.equal(p42TaBanner.hidden, false, 'p42TaBanner visible when mode picker open');
assert.equal(p34SlotBox.hidden, false, 'p34SlotBox visible when mode picker open');
assert.equal(guideBox.hidden, false, 'stage reading guide visible when mode picker open');
assert.equal(flProgBadge.hidden, false, 'flProgBadge visible when mode picker open');

// Clicking again returns to single-focus drill
switchBtn.click();
assert.equal(p42TaBanner.hidden, true, 'p42TaBanner hides again');
assert.equal(p34SlotBox.hidden, true, 'p34SlotBox hides again');
assert.equal(guideBox.hidden, true, 'stage reading guide hides again');
assert.equal(flProgBadge.hidden, true, 'flProgBadge hides again');

console.log('phase-627-fluency-drill-single-focus: ALL PASS');
