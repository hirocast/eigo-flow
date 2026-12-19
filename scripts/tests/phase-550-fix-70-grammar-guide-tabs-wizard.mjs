import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// 1. Version parity & size cap
const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 491, `Version parity >= 491 required (sw=${swVer}, app=${appVer})`);
const pairBytes = fs.statSync(path.join(root, 'js/home/app-core-modals.js')).size
  + fs.statSync(path.join(root, 'js/home/core-logic-modal.js')).size;
assert.ok(pairBytes < 81920, `app-core-modals + core-logic-modal must be < 81920B (got ${pairBytes}B)`);

// 2. Mini DOM + VM sandbox
const domById = {};
function makeNode(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag).toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    attrs: { ...attrs },
    children: [],
    style: {},
    hidden: Boolean(attrs.hidden),
    open: attrs.open !== undefined && attrs.open !== null && attrs.open !== false,
    _html: '',
    onclick: attrs.onclick || null,
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    replaceChildren(...cs) { this.children = cs.filter((c) => c != null); },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'open') this.open = true; },
    getAttribute(k) { return this.attrs[k]; },
    showModal() { this.open = true; },
    close() { this.open = false; },
    click() { if (typeof this.onclick === 'function') this.onclick({ target: this }); },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        const match =
          (sel === 'button' && n.tagName === 'BUTTON') ||
          (sel === 'details' && n.tagName === 'DETAILS') ||
          (sel.startsWith('[') && sel.endsWith(']') && (() => {
            const inner = sel.slice(1, -1);
            const [k, v] = inner.split('=');
            const val = n.attrs && n.attrs[k];
            return v ? String(val) === v.replace(/^["']|["']$/g, '') : val !== undefined;
          })());
        if (match) out.push(n);
        for (const ch of (n.children || [])) walk(ch);
      };
      walk(this);
      return out;
    },
    get textContent() {
      const parts = [];
      const walk = (n) => {
        if (typeof n === 'string' || typeof n === 'number') { parts.push(String(n)); return; }
        if (!n || typeof n !== 'object') return;
        for (const ch of (n.children || [])) walk(ch);
      };
      walk(this);
      return parts.join('');
    }
  };
  Object.defineProperty(node, 'innerHTML', {
    get() { return this._html; },
    set(v) { this._html = String(v); if (v === '') this.children = []; }
  });
  for (const ch of children.flat()) {
    if (ch != null && ch !== false) node.appendChild(ch);
  }
  if (node.id) domById[node.id] = node;
  return node;
}

const el = (tag, attrs, ...children) => makeNode(tag, attrs || {}, ...children);
const ks = { coreQuizCleared: {}, coreQuizScores: {}, corePracticeCleared: {} };
const CL = {
  GRAMMAR_CORES: [
    { id: 'be_verb', grade: '5', title: 'be動詞', core: 'イコール', trap: '罠', why: '理由', examTip: '見抜き方', svg: '', branches: [] },
    { id: 'do_verb', grade: '5', title: '一般動詞', core: '動き', trap: '罠', why: '理由', examTip: '見抜き方', svg: '', branches: [] }
  ],
  CORE_QUIZZES: {
    be_verb: [{ q: 'I ___ happy.', opts: ['am', 'is', 'are'], ans: 0, why: 'Iはam' }]
  },
  PREPOSITION_CORES: [
    { p: 'in', core: '中', why: '空間の中', svg: '', uses: ['in Tokyo'] },
    { p: 'on', core: '接触', why: '表面に触れる', svg: '', uses: ['on the desk'] },
    { p: 'at', core: '点', why: '一点', svg: '', uses: ['at 7'] }
  ],
  VERB_CHARACTERS: [
    { v: 'get', charName: 'ゲット', core: '手に入れる', why: '変化', phrasals: [] },
    { v: 'take', charName: 'テイク', core: '取る', why: '移動', phrasals: [] }
  ],
  PREP_VERB_QUIZZES: {
    prep_core: [{ q: '___ Tokyo', opts: ['in', 'on'], ans: 0, why: '都市の中' }],
    verb_core: [{ q: '___ up', opts: ['get', 'take'], ans: 0, why: '起きる' }]
  },
  WORD_EPISODES: []
};

const sandbox = {
  window: { EIGO_FLOW_CORE_LOGIC: CL },
  document: { body: makeNode('body') },
  localStorage: { getItem: () => null, setItem: () => {} },
  Date, Math, Array, Object, String, Number, Boolean, Set, Map, RegExp, JSON,
  setTimeout: () => {}, requestAnimationFrame: (fn) => fn()
};
sandbox.globalThis = sandbox;
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(read('js/home/app-core-modals.js') + '\n' + read('js/home/core-logic-modal.js'), sandbox);

const app = {
  getLocalDateStr: () => '2026-12-19',
  $: (id) => domById[id] || null,
  el,
  saveData: () => {},
  soundAllowed: () => false,
  sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
  speakNow: () => {},
  toast: () => {},
  kmState: () => ks,
  p104RecordFsrs: () => {},
  p105StartFsrsDueReview: () => {},
  p90ShuffleChoiceItem: (x) => x,
  p102DetectConnectedSpeech: () => [],
  p102OpenPronLabModal: () => {}
};
const mod = sandbox.window.EigoFlowCoreModals.create(app);

// 3. Recommended path (fromMainline: true): no 4-tab bar, no other-guides details, no full list button
mod.p107OpenCoreLogicModal('grammar', 'be_verb', { fromMainline: true });
const dlg = domById['p107CoreLogicDlg'];
assert.ok(dlg, 'dialog must be created');
assert.equal(dlg.querySelectorAll('[data-core-other-guides="1"]').length, 0, 'fromMainline must hide other-guides tabs');
assert.equal(dlg.querySelectorAll('button').filter((b) => b.id === 'btnShowAllGrammarCores').length, 0, 'fromMainline must hide full grammar list button');
assert.ok(!dlg.textContent.includes('前置詞SVG'), 'fromMainline must not render always-on 4-tab labels');

// 4. Dictionary path (default): tabs collapsed in <details>, hidden during quiz
mod.p107OpenCoreLogicModal('grammar', 'be_verb');
const otherDetails = dlg.querySelectorAll('[data-core-other-guides="1"]');
assert.equal(otherDetails.length, 1, 'dictionary mode must wrap tabs in <details>');
assert.equal(otherDetails[0].open, false, 'other-guides <details> must be collapsed by default on grammar tab');
assert.equal(dlg.querySelectorAll('button').filter((b) => b.id === 'btnShowAllGrammarCores').length, 1, 'dictionary mode preserves full grammar list button');

// Start quiz -> tabs must disappear
const quizBtn = dlg.querySelectorAll('button').find((b) => b.textContent.includes('理解チェック'));
assert.ok(quizBtn, 'quiz CTA must exist');
quizBtn.click();
assert.equal(dlg.querySelectorAll('[data-core-other-guides="1"]').length, 0, 'tabs must be hidden during active quiz');

// 5. Preposition tab: 1 card wizard -> toggle all -> quiz hides tabs
mod.p107OpenCoreLogicModal('prep');
assert.ok(dlg.textContent.includes('今日の前置詞'), 'prep tab must show single today preposition wizard');
const prepQuizBtn = dlg.querySelectorAll('[data-prep-quiz-cta="1"]')[0];
const prepToggleBtn = dlg.querySelectorAll('[data-prep-toggle-all="1"]')[0];
assert.ok(prepQuizBtn && prepToggleBtn, 'prep wizard must have primary quiz CTA and list toggle');
prepToggleBtn.click();
assert.ok(dlg.textContent.includes('今日の1語だけ表示'), 'prep toggle must expand all prepositions');
prepQuizBtn.click();
assert.equal(dlg.querySelectorAll('[data-core-other-guides="1"]').length, 0, 'prep quiz must hide tabs');

// 6. Verb tab: 1 card wizard -> quiz CTA & toggle
mod.p107OpenCoreLogicModal('verb');
assert.ok(dlg.textContent.includes('今日の動詞'), 'verb tab must show single today verb wizard');
assert.equal(dlg.querySelectorAll('[data-verb-quiz-cta="1"]').length, 1, 'verb wizard must have primary quiz CTA');
assert.equal(dlg.querySelectorAll('[data-verb-toggle-all="1"]').length, 1, 'verb wizard must have list toggle');

console.log(`PASS: phase-550-fix-70-grammar-guide-tabs-wizard (v${swVer}, modalPair=${pairBytes}B, recommended 1-way + collapsed tabs + prep/verb wizard OK)`);
