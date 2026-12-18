import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const unifySrc = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');

// 1. Static markup & style assertions
assert.ok(html.includes('id="globalPosBar"'), 'index.html must include #globalPosBar');
assert.ok(html.includes('id="gposStage"'), 'index.html must include #gposStage');
assert.ok(html.includes('id="gposOverall"'), 'index.html must include #gposOverall');
assert.ok(html.includes('id="gposBarFill"'), 'index.html must include #gposBarFill');
assert.ok(html.includes('id="gposToday"'), 'index.html must include #gposToday');
assert.ok(html.includes('id="gposDays"'), 'index.html must include #gposDays');
assert.ok(css.includes('.global-pos-bar'), 'css must style .global-pos-bar');
assert.ok(css.includes('.p438-home-details'), 'css must style .p438-home-details');

// 2. Load numeric-display-unify.js in a minimal VM sandbox (no document auto-install)
const sandbox = { window: {}, globalThis: {}, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(unifySrc, sandbox);
const api = sandbox.EigoFlowNumericDisplayUnify;
assert.ok(typeof api.updateGlobalPosBar === 'function', 'updateGlobalPosBar exported');
assert.ok(typeof api.compactHomeLayout === 'function', 'compactHomeLayout exported');

// 3. Test #19: updateGlobalPosBar across Home and learning views
function makeEl(tag, cls = '') {
  const classes = new Set(cls ? cls.split(/\s+/).filter(Boolean) : []);
  const el = {
    tagName: tag.toUpperCase(),
    get className() { return Array.from(classes).join(' '); },
    set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c)); },
    textContent: '',
    hidden: false,
    style: {},
    children: [],
    parentNode: null,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c)
    },
    appendChild(child) {
      if (child.parentNode && child.parentNode.children) {
        const idx = child.parentNode.children.indexOf(child);
        if (idx >= 0) child.parentNode.children.splice(idx, 1);
      }
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    insertBefore(child, ref) {
      if (child.parentNode && child.parentNode.children) {
        const idx = child.parentNode.children.indexOf(child);
        if (idx >= 0) child.parentNode.children.splice(idx, 1);
      }
      child.parentNode = this;
      const rIdx = this.children.indexOf(ref);
      if (rIdx >= 0) this.children.splice(rIdx, 0, child);
      else this.children.unshift(child);
      return child;
    },
    get firstChild() { return this.children[0] || null; },
    contains(target) {
      if (target === this) return true;
      return this.children.some((c) => c.contains && c.contains(target));
    },
    querySelector(sel) {
      if (sel.startsWith('.')) {
        const c = sel.slice(1);
        for (const ch of this.children) {
          if (ch.classList.contains(c)) return ch;
          const deep = ch.querySelector(sel);
          if (deep) return deep;
        }
      }
      return null;
    }
  };
  return el;
}

const byId = {
  globalPosBar: makeEl('div', 'global-pos-bar'),
  gposStage: makeEl('span', 'gpos-stage'),
  gposOverall: makeEl('span'),
  gposBarFill: makeEl('span', 'gpos-fill'),
  gposToday: makeEl('span'),
  gposDays: makeEl('span'),
  viewHome: makeEl('section'),
  viewEiken: makeEl('section'),
  viewKumon: makeEl('section')
};
byId.viewHome.hidden = false;
byId.viewEiken.hidden = true;
byId.viewKumon.hidden = true;

const docStub = {
  getElementById: (id) => byId[id] || null,
  querySelector: (sel) => {
    if (sel === '#viewHome .p67-growth-card') return growthCard;
    return null;
  },
  createElement: (tag) => makeEl(tag)
};

// Build Home growth card stub for #18
const growthCard = makeEl('div', 'p67-growth-card');
const pills = makeEl('div', 'p67-growth-pills');
const vtPill = makeEl('span', 'p67-g-pill');
byId.p360VocabTouchPill = vtPill;
pills.appendChild(vtPill);
const otherGrades = makeEl('details', 'p196-other-grades-details');
const memBox = makeEl('div', 'p106-mem-box');
const foldBundle = makeEl('div', 'p270-fold-bundle');
growthCard.appendChild(pills);
growthCard.appendChild(otherGrades);
growthCard.appendChild(memBox);
growthCard.appendChild(foldBundle);

const msCard = makeEl('div');
byId.p166MilestoneCard = msCard;
byId.viewHome.appendChild(growthCard);
byId.viewHome.appendChild(msCard);

// Run compactHomeLayout twice (idempotency check)
const moved1 = api.compactHomeLayout(docStub);
const moved2 = api.compactHomeLayout(docStub);
assert.ok(moved1 >= 4, `expected >= 4 nodes moved into details, got ${moved1}`);
assert.equal(moved2, 0, 'second call must be idempotent (0 nodes moved)');
assert.equal(growthCard.children.length, 2, 'only pills + single details should remain top-level in growthCard');
const detailsEl = growthCard.querySelector('.p438-home-details');
assert.ok(detailsEl, 'details wrapper must exist');
assert.ok(detailsEl.contains(otherGrades), 'otherGrades folded');
assert.ok(detailsEl.contains(memBox), 'memBox folded');
assert.ok(detailsEl.contains(foldBundle), 'foldBundle folded');
assert.ok(detailsEl.contains(vtPill), 'vocab touch pill folded');
assert.ok(detailsEl.contains(msCard), 'milestone card folded');

// Run updateGlobalPosBar on Home
api.updateGlobalPosBar(
  docStub,
  () => ({ done: 2, goal: 5 }),
  () => ({ overallPct: 42.6, daysLeft: 28 })
);
assert.equal(byId.gposStage.textContent, '🏠 ホーム');
assert.equal(byId.gposOverall.textContent, '🎯 全体 約43%');
assert.equal(byId.gposBarFill.style.width, '43%');
assert.equal(byId.gposToday.textContent, '📚 今日 2/5枚');
assert.equal(byId.gposDays.textContent, '📅 3級試験まで 28日');
assert.ok(byId.globalPosBar.classList.contains('is-home'));

// Switch to viewEiken & goal met
byId.viewHome.hidden = true;
byId.viewEiken.hidden = false;
api.updateGlobalPosBar(
  docStub,
  () => ({ done: 5, goal: 5 }),
  () => ({ overallPct: 120, daysLeft: 0 })
);
assert.equal(byId.gposStage.textContent, '📘 英検学習');
assert.equal(byId.gposOverall.textContent, '🎯 全体 約100%');
assert.equal(byId.gposBarFill.style.width, '100%');
assert.equal(byId.gposToday.textContent, '✅ 基本目安クリア（今日 5枚）');
assert.equal(byId.gposDays.textContent, '📅 今日が3級試験日');
assert.ok(!byId.globalPosBar.classList.contains('is-home'));

console.log('phase-438-fix-18-19: PASS');
