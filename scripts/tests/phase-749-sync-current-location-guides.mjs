// Phase 749 regression test: current-location indicators stay synced across Fluency Dojo modes and Eiken menu/parts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function makeNode(tag = 'div', id = '') {
  const n = {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    innerHTML: '',
    hidden: false,
    disabled: false,
    style: { cssText: '' },
    dataset: {},
    attrs: {},
    children: [],
    parentNode: null,
    _listeners: {},
    get firstChild() { return this.children[0] || null; },
    get nextSibling() {
      if (!this.parentNode) return null;
      const i = this.parentNode.children.indexOf(this);
      return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
    },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
    addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
    appendChild(child) {
      if (!child) return child;
      if (child.parentNode) {
        const idx = child.parentNode.children.indexOf(child);
        if (idx >= 0) child.parentNode.children.splice(idx, 1);
      }
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    insertBefore(child, ref) {
      if (!child) return child;
      if (child.parentNode) {
        const idx = child.parentNode.children.indexOf(child);
        if (idx >= 0) child.parentNode.children.splice(idx, 1);
      }
      child.parentNode = this;
      const refIdx = ref ? this.children.indexOf(ref) : -1;
      if (refIdx >= 0) this.children.splice(refIdx, 0, child);
      else this.children.push(child);
      return child;
    },
    replaceChildren(...kids) {
      this.children.forEach((c) => { c.parentNode = null; });
      this.children = [];
      kids.flat().forEach((k) => { if (k && typeof k === 'object') this.appendChild(k); });
    },
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); },
      toggle(c, force) {
        const on = force === undefined ? !this._set.has(c) : Boolean(force);
        if (on) this._set.add(c); else this._set.delete(c);
        return on;
      }
    }
  };
  return n;
}

// 1. Fluency Dojo: switching across all 6 modes updates #p546FlModeLabel with no stale mode
{
  const nodes = new Map();
  const reg = (node) => { if (node && node.id) nodes.set(node.id, node); return node; };
  const viewFl = reg(makeNode('section', 'viewFluencyDojo'));
  const tabBar = makeNode('div', 'flTabBar');
  viewFl.appendChild(tabBar);
  ['flTabFlash', 'flTabShadow', 'flTabConv', 'flTabRole', 'flTabPron'].forEach((id) => {
    tabBar.appendChild(reg(makeNode('button', id)));
  });
  viewFl.appendChild(reg(makeNode('div', 'flBody')));
  viewFl.appendChild(reg(makeNode('span', 'flProgBadge')));

  const doc = {
    getElementById(id) {
      if (nodes.has(id)) return nodes.get(id);
      const walk = (n) => {
        if (!n) return null;
        if (n.id === id) return n;
        for (const c of n.children || []) { const hit = walk(c); if (hit) return hit; }
        return null;
      };
      const found = walk(viewFl);
      if (found) nodes.set(id, found);
      return found;
    },
    querySelector() { return null; },
    createElement(tag) { return makeNode(tag); }
  };

  const el = (tag, attrs, ...kids) => {
    const n = makeNode(tag, (attrs && attrs.id) || '');
    if (attrs) {
      if (attrs.class) n.className = attrs.class;
      if (attrs.hidden) n.hidden = true;
      if (typeof attrs.onclick === 'function') n.onclick = attrs.onclick;
    }
    kids.flat().forEach((k) => {
      if (k && typeof k === 'object') n.appendChild(k);
      else if (k != null) n.textContent += String(k);
    });
    if (n.id) nodes.set(n.id, n);
    return n;
  };

  const sandbox = { window: null, document: doc, console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, Object, Array, String, Number, Boolean, Set, Map, RegExp, JSON };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read('js/fluency/app-fluency-growth.js'), sandbox, { filename: 'js/fluency/app-fluency-growth.js' });
  vm.runInContext(read('js/step/app-diag-clinic.js'), sandbox, { filename: 'js/step/app-diag-clinic.js' });
  vm.runInContext(read('js/fluency/app-fluency-rally.js'), sandbox, { filename: 'js/fluency/app-fluency-rally.js' });

  let renderFluencyDojo = () => {};
  const app = {
    $: (id) => doc.getElementById(id),
    el,
    saveData: () => {},
    sfx: { tap: () => {}, ok: () => {}, ng: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    flTab: 'conv',
    flIdx: 0,
    flStartMs: 0,
    p5RoleTurn: 0,
    p5RoleHistory: [],
    p13PronIdx: 0,
    p18RallyIdx: 0,
    p18RallyCount: 0,
    p18RallyStartMs: 0,
    p24RallyGenre: 'all',
    FL_FLASH_ITEMS: [{ id: 'f1', jp: 'ありがとう', en: 'Thank you.' }],
    FL_SHADOW_ITEMS: [{ id: 's1', title: 'S1', en: 'Hello there.', jp: 'こんにちは。', chunks: ['Hello / there.'] }],
    FL_CONV_ITEMS: [{ id: 'c1', base: 'He plays tennis.', target: 'He does not play tennis.', prompt: '否定文に', jp: '彼はテニスをしません。' }],
    FL_ROLEPLAY_SCENARIOS: [{ id: 'r1', title: 'Cafe', turns: [{ ai: 'Hi!', hint: 'Hi', sample: 'Hi!' }], closing: 'Bye!' }],
    DATA: { settings: {} },
    kmState: () => ({ fluencySolved: {}, targetGrade: '4' }),
    kmGoalProgress: () => ({ totalPct: 0 }),
    kmGetCurrentGrade: () => '4',
    wrapFn(name, factory) {
      if (name === 'renderFluencyDojo') renderFluencyDojo = factory(renderFluencyDojo);
    },
    renderFluencyDojo: () => renderFluencyDojo(),
    flStopTimer: () => {},
    updateFlBadge: () => {},
    flSpeakRate: () => {},
    renderRoleplayTab: (body) => { body.appendChild(el('div', { id: 'roleRendered' }, 'role')); },
    renderPronClinicTab: (body) => { body.appendChild(el('div', { id: 'pronRendered' }, 'pron')); },
    renderP18RallyTab: (body) => { body.appendChild(el('div', { id: 'rallyRendered' }, 'rally')); }
  };

  const growthMod = sandbox.EigoFlowFluencyGrowth.create(app);
  renderFluencyDojo = growthMod.renderFluencyDojoBase;
  // Re-wire wrappers in load order: role -> pron -> rally
  const roleSrc = read('js/fluency/app-fluency-growth.js');
  assert.ok(roleSrc.includes("if (app.flTab === 'role') {\n          flStopTimer();\n          updateFlBadge();\n          syncFluencyDrillFocusChrome();"), 'role branch must sync focus chrome');
  const pronSrc = read('js/step/app-diag-clinic.js');
  assert.ok(pronSrc.includes("if (app.flTab === 'pron') {\n          app.flStopTimer();\n          app.updateFlBadge();\n          if (typeof window._p546SyncFlChrome === 'function') window._p546SyncFlChrome();"), 'pron branch must sync focus chrome');

  // Exercise syncFluencyDrillFocusChrome across all 6 modes starting from conv
  const expected = [
    ['conv', '言い換え'],
    ['role', '会話ロールプレイ'],
    ['pron', '発音クリニック'],
    ['rally', '雑談ラリー'],
    ['flash', '0.5秒即答'],
    ['shadow', 'シャドーイング']
  ];
  for (const [tab, labelPart] of expected) {
    app.flTab = tab;
    sandbox._p546SyncFlChrome();
    const lbl = doc.getElementById('p546FlModeLabel');
    assert.ok(lbl, `p546FlModeLabel must exist on ${tab}`);
    assert.ok(lbl.textContent.includes(labelPart), `tab=${tab} should show "${labelPart}", got "${lbl.textContent}"`);
    if (tab !== 'conv') {
      assert.ok(!lbl.textContent.includes('言い換え'), `tab=${tab} must not keep stale 言い換え label`);
    }
  }
}

// 2. Stage Reading Guide: eiken_vocab matches short-sentence 4-choice, and menu/grade switch clears stale drill guide
{
  const nodes = new Map();
  const viewEiken = makeNode('section', 'viewEiken');
  nodes.set('viewEiken', viewEiken);
  const doc = {
    getElementById(id) {
      if (nodes.has(id)) return nodes.get(id);
      const hit = viewEiken.children.find((c) => c.id === id) || null;
      if (hit) nodes.set(id, hit);
      return hit;
    },
    createElement(tag) { return makeNode(tag); },
    querySelector() { return null; }
  };
  const sandbox = { window: null, document: doc, sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read('js/core/stage-reading-guide.js'), sandbox, { filename: 'js/core/stage-reading-guide.js' });
  const guide = sandbox.EigoFlowStageReadingGuide;

  // 2a. eiken_vocab badge accurately reflects 短文・会話4択 while preserving step=1
  const vBox = guide.renderForView('viewEiken', { subStage: 'eiken_vocab' });
  assert.equal(vBox.getAttribute('data-p496-step'), '1', 'eiken_vocab keeps step=1 compatibility');
  assert.ok(vBox.innerHTML.includes('短文・会話4択'), `eiken_vocab must reflect 短文・会話4択, got: ${vBox.innerHTML}`);
  assert.ok(!vBox.innerHTML.includes('工程① 単語・熟語'), 'eiken_vocab must not show misleading 工程① 単語・熟語');

  // 2b. eiken_listening -> menu/grade switch resets to viewEiken (no stale リスニング)
  const lBox = guide.renderForView('viewEiken', { subStage: 'eiken_listening' });
  assert.ok(lBox.innerHTML.includes('リスニング'), 'listening guide renders');
  const mBox = guide.renderForView('viewEiken');
  assert.equal(mBox, lBox, 'reuses same guide node');
  assert.equal(mBox.getAttribute('data-p496-stage'), 'viewEiken');
  assert.ok(!mBox.innerHTML.includes('リスニング'), 'menu/grade switch clears stale listening guide');

  // 2c. eiken_speaking & eiken_writing exist and render cleanly
  const sBox = guide.renderForView('viewEiken', { subStage: 'eiken_speaking' });
  assert.ok(sBox.innerHTML.includes('英語即答'), 'eiken_speaking guide renders');
  const wBox = guide.renderForView('viewEiken', { subStage: 'eiken_writing' });
  assert.ok(wBox.innerHTML.includes('英作文'), 'eiken_writing guide renders');

  // 2d. Wiring checks in app-eiken-core.js & app-eiken-output.js
  const coreSrc = read('js/eiken/app-eiken-core.js');
  assert.ok(coreSrc.includes("EigoFlowStageReadingGuide.renderForView('viewEiken')"), 'renderEikenMenuBase must sync viewEiken guide');
  const outSrc = read('js/eiken/app-eiken-output.js');
  assert.ok(outSrc.includes("subStage: 'eiken_speaking'"), 'startEikenSpeaking must sync eiken_speaking guide');
  assert.ok(outSrc.includes("subStage: 'eiken_writing'"), 'startEikenWritingInterviewBase must sync eiken_writing guide');
}

console.log('PASS Phase 749 sync current-location guides');
