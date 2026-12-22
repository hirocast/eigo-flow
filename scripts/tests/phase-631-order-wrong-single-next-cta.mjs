import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Version parity >= v567
const swJs = read('sw.js');
const appJs = read('js/app.js');
const swVer = Number((swJs.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 567, `version must be >= 567 (got v${swVer})`);

// 2. Behavioral VM test: wrong order answer hides IDK, demotes btnCheck, and folds retry row into collapsed <details>
function makeEl(tag, attrs, ...kids) {
  attrs = attrs || {};
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const attrMap = {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    hidden: Boolean(attrs.hidden),
    disabled: Boolean(attrs.disabled),
    open: Boolean(attrs.open),
    textContent: '',
    children: [],
    parentNode: null,
    style: {},
    dataset: {},
    classList: {
      add: (...cs) => cs.forEach(c => classes.add(c)),
      remove: (...cs) => cs.forEach(c => classes.delete(c)),
      contains: (c) => classes.has(c),
      toggle: (c, v) => (v ? classes.add(c) : classes.delete(c)),
    },
    setAttribute(k, v) { attrMap[k] = String(v); },
    removeAttribute(k) { delete attrMap[k]; },
    appendChild(c) {
      if (c && typeof c === 'object') {
        if (c.parentNode && c.parentNode !== this && typeof c.parentNode.removeChild === 'function') c.parentNode.removeChild(c);
        c.parentNode = this;
        this.children.push(c);
      } else if (c != null) {
        this.textContent += String(c);
      }
      return c;
    },
    append(...xs) { xs.flat().forEach(x => this.appendChild(x)); },
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) { this.children.splice(i, 1); c.parentNode = null; }
      return c;
    },
    insertBefore(c, ref) {
      if (!c) return c;
      if (c.parentNode && typeof c.parentNode.removeChild === 'function') c.parentNode.removeChild(c);
      c.parentNode = this;
      const i = ref ? this.children.indexOf(ref) : -1;
      if (i >= 0) this.children.splice(i, 0, c);
      else this.children.push(c);
      return c;
    },
    insertAdjacentElement(pos, elNode) {
      if (pos === 'afterend' && this.parentNode) {
        const i = this.parentNode.children.indexOf(this);
        this.parentNode.insertBefore(elNode, this.parentNode.children[i + 1] || null);
      }
    },
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.flat().forEach(x => this.appendChild(x)); },
    click() { if (!this.disabled && typeof this.onclick === 'function') this.onclick(); },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class' || k === 'id' || k === 'hidden' || k === 'disabled' || k === 'open') continue;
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

const byId = {
  ekMenuWrap: makeEl('div', { id: 'ekMenuWrap' }),
  ekStageWrap: makeEl('div', { id: 'ekStageWrap' }),
  ekResultWrap: makeEl('div', { id: 'ekResultWrap' }),
  ekPartBadge: makeEl('span', { id: 'ekPartBadge' }),
  ekProgBadge: makeEl('span', { id: 'ekProgBadge' }),
  ekOkCnt: makeEl('span', { id: 'ekOkCnt' }),
  ekNgCnt: makeEl('span', { id: 'ekNgCnt' }),
  ekExplainBox: makeEl('div', { id: 'ekExplainBox', hidden: true }),
  ekNextStickyBar: makeEl('div', { id: 'ekNextStickyBar', hidden: true }),
  btnEkNext: makeEl('button', { id: 'btnEkNext', hidden: true }),
  ekPlayBody: makeEl('div', { id: 'ekPlayBody' }),
};

const ctx = {
  window: {}, globalThis: {}, console,
  document: { getElementById: (id) => byId[id] || null },
  requestAnimationFrame: (fn) => fn(),
  Date, Math, Set, Array, Object, String, Number, Boolean, RegExp,
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(read('js/eiken/app-eiken-run.js'), ctx, { filename: 'js/eiken/app-eiken-run.js' });

const item = {
  id: 'eo5_test',
  _part: 'order',
  ja: 'ケンは毎日一生懸命理科を勉強します。',
  chunks: ['studies', 'science', 'hard', 'every'],
  ans: 'studies science hard every',
  exp: '動詞＋目的語＋副詞の語順'
};

const app = {
  EK: { grade: '5', kind: 'part', queue: [item], idx: 0, ok: 0, ng: 0, answered: false, draftAnswers: {} },
  $: (id) => byId[id] || null,
  el: makeEl,
  sfx: { tap() {}, ok() {}, nudge() {} },
  soundAllowed: () => false,
  speakNow() {},
  requestSpeak() {},
  toast() {},
  kmState: () => ({}),
  ekGradeLabel: (g) => `${g}級`,
  recordEikenAnswer() { app.EK.answered = true; },
  finishEikenSession() {},
};

const mod = ctx.EigoFlowEikenRun.create(app);
mod.loadEikenQuestionBase();

const findByClass = (node, cls) => {
  if (!node || typeof node !== 'object') return null;
  if (node.classList && node.classList.contains(cls)) return node;
  for (const c of node.children || []) {
    const h = findByClass(c, cls);
    if (h) return h;
  }
  return null;
};

const pool = findByClass(byId.ekPlayBody, 'ek-order-pool');
const actions = findByClass(byId.ekPlayBody, 'ek-order-actions');
assert.ok(pool && actions, 'pool and order actions row must render');

// Pick wrong order (reverse of expected chunks)
const chips = [...pool.children];
const byText = new Map(chips.map(c => [c.textContent.trim(), c]));
byText.get('every').click();
byText.get('hard').click();
byText.get('science').click();
byText.get('studies').click();

const [btnCheck, btnReset, btnOrderIdk] = actions.children;
btnCheck.click();

assert.equal(btnOrderIdk.hidden, true, 'IDK button must be hidden after wrong order grading');
assert.equal(btnCheck.classList.contains('primary'), false, 'btnCheck must not keep primary class after wrong order grading');
assert.equal(btnCheck.classList.contains('soft'), true, 'btnCheck must be demoted to soft class');

const retryDet = findByClass(byId.ekPlayBody, 'p631-order-retry-details');
assert.ok(retryDet, 'retry controls must be folded into #p631OrderRetryDetails');
assert.equal(retryDet.open, false, 'retry details must be collapsed by default so Next CTA is uncontested');
assert.equal(actions.parentNode, retryDet, 'ek-order-actions must sit inside collapsed retry details');
assert.ok(collectText(retryDet).includes('記録は変わりません'), 'retry details summary must clarify score will not change');

console.log('phase-631-order-wrong-single-next-cta: ALL PASS');
