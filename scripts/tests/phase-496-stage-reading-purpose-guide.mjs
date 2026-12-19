import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const guideSrc = fs.readFileSync(path.join(root, 'js/core/stage-reading-guide.js'), 'utf8');
const slashSrc = fs.readFileSync(path.join(root, 'js/vocab/reading-slash-flow.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

function makeNode(tag, id) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: id || '',
    className: '',
    innerHTML: '',
    textContent: '',
    style: { cssText: '' },
    attrs: {},
    children: [],
    parentNode: null,
    get firstChild() { return this.children[0] || null; },
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 ? (this.parentNode.children[idx + 1] || null) : null;
    },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    appendChild(ch) {
      if (ch.parentNode) {
        const i = ch.parentNode.children.indexOf(ch);
        if (i >= 0) ch.parentNode.children.splice(i, 1);
      }
      ch.parentNode = this;
      this.children.push(ch);
      return ch;
    },
    insertBefore(ch, ref) {
      if (ch.parentNode) {
        const i = ch.parentNode.children.indexOf(ch);
        if (i >= 0) ch.parentNode.children.splice(i, 1);
      }
      ch.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, ch);
      else this.children.push(ch);
      return ch;
    },
    addEventListener() {}
  };
  return node;
}

const ALL_VIEWS = [
  'viewHome', 'viewKotobaFlow', 'viewKumon', 'viewEiken', 'viewShunkan',
  'viewG5Talk', 'viewTenseMaster', 'viewPlay', 'viewDojo', 'viewFluencyDojo',
  'viewPlacementDiag', 'viewGrowthHub', 'viewScore', 'viewAiCoach', 'viewSummary'
];

const byId = new Map();
ALL_VIEWS.forEach(vid => {
  const sec = makeNode('section', vid);
  sec.appendChild(makeNode('div', vid + '_body'));
  byId.set(vid, sec);
});
const homeShell = makeNode('div', 'p85FocusHome');
const policyEl = makeNode('div', 'p700HomeStudyPolicy');
const heroCard = makeNode('div', 'heroCard');
homeShell.appendChild(policyEl);
homeShell.appendChild(heroCard);
byId.get('viewHome').appendChild(homeShell);
byId.set('p85FocusHome', homeShell);
byId.set('p700HomeStudyPolicy', policyEl);

const doc = {
  getElementById(id) {
    if (byId.has(id)) return byId.get(id);
    for (const v of byId.values()) {
      for (const ch of v.children) {
        if (ch.id === id) return ch;
      }
    }
    return null;
  },
  querySelector(sel) {
    if (sel === '#viewHome .p85-focus-shell') return homeShell;
    return null;
  },
  createElement(tag) { return makeNode(tag, ''); },
  createTextNode(t) { return { nodeType: 3, textContent: String(t) }; }
};

const sandbox = { window: null, document: doc, console };
sandbox.window = sandbox;
vm.runInNewContext(guideSrc, sandbox);
vm.runInNewContext(slashSrc, sandbox);

const api = sandbox.EigoFlowStageReadingGuide;
assert.ok(api && typeof api.renderForView === 'function', 'EigoFlowStageReadingGuide must be exposed');
assert.equal(api.READING_STEPS.length, 5, '5-step reading roadmap must have 5 steps');
assert.deepEqual(
  Array.from(api.READING_STEPS, s => s.short),
  ['①単語', '②構文解説', '③構文練習', '④単文スラッシュ', '⑤長文']
);

// 1. Every view mounts a concise reading-purpose guide without duplicates
for (const vid of ALL_VIEWS) {
  const el1 = api.renderForView(vid);
  const el2 = api.renderForView(vid);
  assert.ok(el1 && el1 === el2, `${vid}: renderForView must be idempotent`);
  assert.equal(el1.getAttribute('data-p496-view'), vid);
  assert.ok(/長文/.test(el1.innerHTML), `${vid}: guide must connect to reading long passages`);
  assert.ok(el1.innerHTML.includes('①単語') && el1.innerHTML.includes('⑤長文'), `${vid}: guide must include 5-step trail`);
}

// 2. viewHome places guide directly after #p700HomeStudyPolicy inside .p85-focus-shell
const homeGuide = doc.getElementById('p496StageReadingGuide_viewHome');
assert.equal(homeGuide.parentNode, homeShell, 'viewHome guide mounts inside .p85-focus-shell');
assert.equal(policyEl.nextSibling, homeGuide, 'viewHome guide sits directly after #p700HomeStudyPolicy');

// 3. Sub-stage transitions dynamically update stage & step number
const kfBridge = api.renderForView('viewKotobaFlow', { subStage: 'kotoba_bridge' });
assert.equal(kfBridge.getAttribute('data-p496-stage'), 'kotoba_bridge');
assert.equal(kfBridge.getAttribute('data-p496-step'), '1');
assert.ok(kfBridge.innerHTML.includes('本文の単語を覚える') || kfBridge.innerHTML.includes('長文に出てくる単語'));

const kmExp = api.renderForView('viewKumon', { subStage: 'kumon_explain' });
assert.equal(kmExp.getAttribute('data-p496-step'), '2');
const kmDrill = api.renderForView('viewKumon', { subStage: 'kumon_drill' });
assert.equal(kmDrill, kmExp, 'viewKumon reuses single guide node');
assert.equal(kmDrill.getAttribute('data-p496-step'), '3');

const ekVocab = api.renderForView('viewEiken', { subStage: 'eiken_vocab' });
assert.equal(ekVocab.getAttribute('data-p496-step'), '1');
const ekOrder = api.renderForView('viewEiken', { subStage: 'eiken_order' });
assert.equal(ekOrder.getAttribute('data-p496-step'), '3');
const ekList = api.renderForView('viewEiken', { subStage: 'eiken_listening' });
assert.equal(ekList.getAttribute('data-p496-step'), '0');
const ekRead = api.renderForView('viewEiken', { subStage: 'eiken_reading' });
assert.equal(ekRead.getAttribute('data-p496-step'), '5');

// 4. Short-slash warm-up panel renders Step 4->5 bridge note
const slashApi = sandbox.EigoFlowReadingSlashFlow;
const mockEl = (tag, attrs, ...children) => {
  const n = makeNode(tag, (attrs && attrs.id) || '');
  if (attrs && attrs.class) n.className = attrs.class;
  children.flat().forEach(c => {
    if (c && typeof c === 'object') n.appendChild(c);
    else if (c != null) n.textContent += String(c);
  });
  return n;
};
const panels = slashApi.buildReadingFlowPanels(
  { passageId: 'p_test', passage: 'Ken goes to the park every Sunday. He plays soccer with his friends.' },
  makeNode('div'),
  { el: mockEl, grade: '5', kmState: () => ({}), saveData: () => {}, soundAllowed: () => false }
);
const flattenClasses = (node, out = []) => {
  if (!node || typeof node !== 'object') return out;
  if (node.className) out.push(node.className);
  (node.children || []).forEach(c => flattenClasses(c, out));
  return out;
};
assert.ok(
  flattenClasses(panels.flowBar).includes('p496-slash-purpose-note'),
  'Short-slash panel must include .p496-slash-purpose-note linking Step 4 -> 5'
);

// 5. Asset wiring & version parity
assert.ok(indexHtml.includes('./js/core/stage-reading-guide.js'), 'index.html loads stage-reading-guide.js');
assert.ok(swSrc.includes('./js/core/stage-reading-guide.js'), 'sw.js precaches stage-reading-guide.js');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v?(\d+)['"]/) || [])[1] || 0);
assert.ok(swVer >= 439 && swVer === appVer, `Version parity check failed (sw=v${swVer}, app=v${appVer})`);

console.log(`PASS Phase 496 stage reading-purpose guide (${ALL_VIEWS.length} views, 5-step trail, dynamic sub-stages, v${swVer})`);
