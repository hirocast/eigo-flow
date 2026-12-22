import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Version parity >= v566
const swJs = read('sw.js');
const appJs = read('js/app.js');
const swVer = Number((swJs.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 566, `version must be >= 566 (got v${swVer})`);

// 2. Behavioral VM test: startEikenWritingInterviewBase hides & resets stale score row
function makeNode(tag, attrs = {}, ...kids) {
  const classes = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    hidden: Boolean(attrs.hidden),
    open: false,
    textContent: '',
    value: '',
    style: {},
    dataset: {},
    children: [],
    parentNode: null,
    get parentElement() { return this.parentNode; },
    get className() { return [...classes].join(' '); },
    set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach(c => classes.add(c)); },
    classList: {
      add: (...cs) => cs.forEach(c => classes.add(c)),
      remove: (...cs) => cs.forEach(c => classes.delete(c)),
      contains: (c) => classes.has(c),
    },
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
    remove() { if (this.parentNode) this.parentNode.removeChild(this); },
    insertBefore(c, ref) {
      if (!c) return c;
      if (c.parentNode && typeof c.parentNode.removeChild === 'function') c.parentNode.removeChild(c);
      c.parentNode = this;
      const i = ref ? this.children.indexOf(ref) : -1;
      if (i >= 0) this.children.splice(i, 0, c);
      else this.children.push(c);
      return c;
    },
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.flat().forEach(x => this.appendChild(x)); },
    addEventListener() {},
    querySelector(sel) {
      const walk = (n) => {
        for (const c of n.children || []) {
          if (sel.startsWith('#') && c.id === sel.slice(1)) return c;
          if (sel.startsWith('.') && c.classList && c.classList.contains(sel.slice(1))) return c;
          if (sel === 'details' && c.tagName === 'DETAILS') return c;
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(this);
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          if (sel.startsWith('#') && c.id === sel.slice(1)) out.push(c);
          else if (sel.startsWith('.') && c.classList && c.classList.contains(sel.slice(1))) out.push(c);
          else if (sel === 'details' && c.tagName === 'DETAILS') out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class' || k === 'id' || k === 'hidden') continue;
    node[k] = v;
  }
  kids.flat().forEach(k => { if (k != null) node.appendChild(k); });
  return node;
}

const scoreRow = makeNode('div', { class: 'row' });
const okWrap = makeNode('span');
const ekOkCnt = makeNode('span', { id: 'ekOkCnt' }, '1');
const ekNgCnt = makeNode('span', { id: 'ekNgCnt' }, '1');
okWrap.appendChild(ekOkCnt);
scoreRow.appendChild(okWrap);
scoreRow.appendChild(ekNgCnt);

const dom = {
  ekMenuWrap: makeNode('div', { id: 'ekMenuWrap' }),
  ekStageWrap: makeNode('div', { id: 'ekStageWrap', hidden: true }),
  ekResultWrap: makeNode('div', { id: 'ekResultWrap' }),
  ekPartBadge: makeNode('span', { id: 'ekPartBadge' }),
  ekProgBadge: makeNode('span', { id: 'ekProgBadge' }),
  ekNextStickyBar: makeNode('div', { id: 'ekNextStickyBar' }),
  ekExplainBox: makeNode('div', { id: 'ekExplainBox' }),
  btnEkNext: makeNode('button', { id: 'btnEkNext' }),
  ekPlayBody: makeNode('div', { id: 'ekPlayBody' }),
  ekOkCnt,
  ekNgCnt,
};

const outCtx = { window: {}, globalThis: {}, console, Date, Math, Set, Array, Object, String, Number, Boolean, RegExp };
outCtx.window = outCtx;
outCtx.globalThis = outCtx;
vm.runInNewContext(read('js/eiken/app-eiken-output.js'), outCtx, { filename: 'js/eiken/app-eiken-output.js' });

const outMod = outCtx.EigoFlowEikenOutput.create({
  $: (id) => dom[id] || null,
  el: makeNode,
  saveData() {},
  sfx: { tap() {}, ok() {} },
  soundAllowed: () => false,
  speakNow() {},
  requestSpeak() {},
  toast() {},
  kmState: () => ({ writingMastered: {}, writingDrafts: {} }),
  ekGradeLabel: (g) => `${g}級`,
  ekPassedMap: () => ({}),
  renderEikenMenu() {},
  EIKEN_EXAM_DATA: {
    '3': {
      writing: [{ id: 'w3_1', type: 'opinion', title: 'Test', q: 'Do you like books?', ja: '本が好き？', model: 'I think...', minWords: 25 }],
      interview: { title: 'IV', passage: 'Hello.', questions: [] }
    }
  }
});

outMod.startEikenWritingInterviewBase('3', 'writing', {});
assert.equal(scoreRow.hidden, true, 'scoreRow (このセット 正解/ミス) must be hidden at writing start');
assert.equal(ekOkCnt.textContent, '0', 'ekOkCnt must be reset to 0 at writing start');
assert.equal(ekNgCnt.textContent, '0', 'ekNgCnt must be reset to 0 at writing start');

// 3. Static & behavioral check: step-promotion.js absorbs .p309-writing-hint and #p168FirstWritingGuide into single #p140HintDetails
const spSrc = read('js/step/step-promotion.js');
assert.ok(spSrc.includes("body.querySelector('.p309-writing-hint')") && spSrc.includes("body.querySelector('#p168FirstWritingGuide')"), 'step-promotion must consolidate p309-writing-hint and p168FirstWritingGuide into single hint accordion');

console.log('phase-630-writing-counter-reset-and-single-hint: ALL PASS');
