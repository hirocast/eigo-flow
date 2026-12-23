#!/usr/bin/env node
/**
 * Phase 738: Listening explanations show 1-line elimination reasons for every
 * wrong choice in the initial view (outside collapsed details), and IDK
 * ("分からない") never folds distractor reasons into collapsed details.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const dwSrc = fs.readFileSync(path.join(ROOT, 'js/core/distractor-why.js'), 'utf8');
const recSrc = fs.readFileSync(path.join(ROOT, 'js/eiken/eiken-answer-recorder.js'), 'utf8');
const spSrc = fs.readFileSync(path.join(ROOT, 'js/step/step-promotion.js'), 'utf8');

function makeEl(tag, cls = '', text = '') {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    className: cls,
    classList: {
      contains(c) { return String(node.className || '').split(/\s+/).includes(c); },
    },
    textContent: text,
    hidden: false,
    open: false,
    style: { cssText: '' },
    dataset: {},
    children: [],
    parentNode: null,
    get firstChild() { return this.children[0] || null; },
    appendChild(ch) {
      if (!ch) return ch;
      if (ch.parentNode && Array.isArray(ch.parentNode.children)) {
        const idx = ch.parentNode.children.indexOf(ch);
        if (idx >= 0) ch.parentNode.children.splice(idx, 1);
      }
      ch.parentNode = this;
      this.children.push(ch);
      return ch;
    },
    insertBefore(ch, ref) {
      if (!ch) return ch;
      if (ch.parentNode && Array.isArray(ch.parentNode.children)) {
        const idx = ch.parentNode.children.indexOf(ch);
        if (idx >= 0) ch.parentNode.children.splice(idx, 1);
      }
      ch.parentNode = this;
      const ri = ref ? this.children.indexOf(ref) : -1;
      if (ri >= 0) this.children.splice(ri, 0, ch);
      else this.children.push(ch);
      return ch;
    },
    removeChild(ch) {
      const idx = this.children.indexOf(ch);
      if (idx >= 0) this.children.splice(idx, 1);
      if (ch) ch.parentNode = null;
      return ch;
    },
    querySelectorAll(sel) {
      const out = [];
      const sels = String(sel).split(',').map((s) => s.trim()).filter(Boolean);
      const match = (n) => sels.some((s) => {
        if (s.startsWith('.')) return String(n.className || '').split(/\s+/).includes(s.slice(1));
        return String(n.tagName || '').toLowerCase() === s.toLowerCase();
      });
      const walk = (n) => {
        for (const c of n.children || []) {
          if (match(c)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    getAttribute() { return null; },
    removeAttribute() {},
  };
  return node;
}

// 1. Load distractor-why.js and verify buildListeningDistractorDetail across all listening data
const box = makeEl('div', '', '');
const playBody = makeEl('div', '', '');
const doc = {
  getElementById(id) {
    if (id === 'ekExplainBox') return box;
    if (id === 'ekPlayBody') return playBody;
    return null;
  },
  querySelectorAll(sel) {
    if (sel.includes('.ek-choice')) return playBody.querySelectorAll('.ek-choice');
    return [];
  },
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
  createElement(tag) { return makeEl(tag); },
  readyState: 'complete',
  addEventListener() {},
};
const ctx = { window: null, globalThis: null, document: doc, console, setTimeout, clearTimeout };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(dwSrc, ctx);

const dw = ctx.window.EigoFlowDistractorWhy;
assert.equal(typeof dw.buildListeningDistractorDetail, 'function', 'buildListeningDistractorDetail must be exported');

// Load all listening banks
const dataCtx = { window: {}, globalThis: {}, console };
dataCtx.window = dataCtx;
dataCtx.globalThis = dataCtx;
for (const rel of ['js/data/core-banks.js', 'js/data/g3-master-pack.js', 'js/data/g3-ultimate-pack.js']) {
  const full = path.join(ROOT, rel);
  if (fs.existsSync(full)) vm.runInNewContext(fs.readFileSync(full, 'utf8'), dataCtx);
}
const listeningItems = [];
for (const g of ['5', '4', '3']) {
  const arr = dataCtx.window.EIGO_FLOW_EIKEN_DATA?.[g]?.listening || [];
  listeningItems.push(...arr);
}
if (Array.isArray(dataCtx.window.EIGO_FLOW_G3_MASTER?.listening)) listeningItems.push(...dataCtx.window.EIGO_FLOW_G3_MASTER.listening);
if (Array.isArray(dataCtx.window.EIGO_FLOW_G3_ULTIMATE?.listening)) listeningItems.push(...dataCtx.window.EIGO_FLOW_G3_ULTIMATE.listening);

assert.ok(listeningItems.length >= 40, `expected >=40 listening items, got ${listeningItems.length}`);

const BANNED = /文脈に合いません|意味が合いません|選択肢を絞る練習/;
for (const item of listeningItems) {
  const det = dw.buildListeningDistractorDetail(item);
  assert.equal(det.lines.length, item.opts.length - 1, `${item.id}: must have 1 line per wrong option`);
  for (let i = 0; i < item.opts.length; i++) {
    if (i === item.ans) continue;
    const hit = det.lines.find((l) => l.includes(item.opts[i]));
    assert.ok(hit, `${item.id}: missing elimination line for wrong choice "${item.opts[i]}"`);
    assert.equal(BANNED.test(hit), false, `${item.id}: banned generic phrase in "${hit}"`);
  }
}

// 2. Price items specific accuracy (el5_6 and el4_2)
const el5_6 = listeningItems.find((it) => it.id === 'el5_6');
assert.ok(el5_6, 'el5_6 must exist');
const d5_6 = dw.buildListeningDistractorDetail(el5_6);
assert.ok(d5_6.lines.some((l) => l.includes('300 yen') && l.includes('出てきません')), 'el5_6 300 yen must note unmentioned amount');
assert.ok(d5_6.lines.some((l) => l.includes('500 yen') && l.includes('出てきません')), 'el5_6 500 yen must note unmentioned amount');

const el4_2 = listeningItems.find((it) => it.id === 'el4_2');
assert.ok(el4_2, 'el4_2 must exist');
const d4_2 = dw.buildListeningDistractorDetail(el4_2);
assert.ok(d4_2.lines.some((l) => l.includes('200 yen') && l.includes('1つ分')), 'el4_2 200 yen must explain unit price');
assert.ok(d4_2.lines.some((l) => l.includes('600 yen') && l.includes('単価から計算')), 'el4_2 600 yen must explain calc trap');

// 3. Recorder renders .p738-listening-why-box at top level & refineDistractorWhy does not duplicate it
assert.ok(recSrc.includes('p738-listening-why-box'), 'eiken-answer-recorder.js must render .p738-listening-why-box');
assert.ok(spSrc.includes('isCorrectFoldableDetailNode'), 'step-promotion.js must keep foldable node list');
assert.equal(spSrc.includes('p738-listening-why-box'), false, 'step-promotion.js must NOT fold .p738-listening-why-box');

box.children = [
  makeEl('div', 'p268-result-heading', '⭕ 正解！'),
  makeEl('div', 'p738-listening-why-box', d5_6.lines.join('\n')),
];
playBody.children = [
  makeEl('button', 'ek-choice ok', '1. 200 yen'),
  makeEl('button', 'ek-choice', '2. 300 yen'),
  makeEl('button', 'ek-choice', '3. 500 yen'),
];
assert.equal(dw.refineDistractorWhy(), false, 'refineDistractorWhy must skip when .p738-listening-why-box is already rendered');

// 4. IDK ("大丈夫、ここで覚えよう") on non-listening keeps .distractor-why-line at top level (not folded)
const more = makeEl('details', 'p141-explain-more', '');
const moreBody = makeEl('div', 'p141-explain-more-body', '');
more.appendChild(moreBody);
box.children = [];
box.appendChild(makeEl('div', 'p268-result-heading', '📖 大丈夫、ここで覚えよう。正解は 1番「at」だよ。'));
box.appendChild(more);
playBody.children = [
  makeEl('button', 'ek-choice ok', '1. at'),
  makeEl('button', 'ek-choice', '2. in'),
  makeEl('button', 'ek-choice', '3. on'),
];
const updatedIdk = dw.refineDistractorWhy();
assert.equal(updatedIdk, true, 'IDK must still render distractor-why-line');
assert.ok(box.children.some((c) => String(c.className || '').includes('distractor-why-line')), 'IDK distractor-why-line must be at top level, not inside collapsed details');
assert.equal(moreBody.querySelector('.distractor-why-line'), null, 'IDK distractor-why-line must NOT be moved inside collapsed .p141-explain-more');

console.log(`PASS: phase-738 listening distractor reasons verified across ${listeningItems.length} listening items + IDK visibility`);
