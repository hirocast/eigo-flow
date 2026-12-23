#!/usr/bin/env node
/**
 * Phase 762: Readonly result screen deduplication
 * - Result card keeps single #ekResRoNote and suppresses duplicate .p148-growth-line in readonly mode.
 * - Expanded result details omit duplicate .p586-saved-assurance, strip repeated readonly parenthetical from .p67-result-growth heading, and suppress 自己ベスト更新 in readonly mode.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const finSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');
const ispSrc = fs.readFileSync(path.join(root, 'js/fluency/instant-speaking.js'), 'utf8');

// 1. Static checks
assert.ok(finSrc.includes('if (gInfo.isNewBest && !isRo743)'), '自己ベスト更新 must be suppressed in readonly mode');
assert.ok(finSrc.includes("replace('（確認モードのため記録されません）', '')"), 'growthEl586 heading must trim redundant readonly suffix');
assert.ok(finSrc.includes('if (!isRo743)'), 'savedEl586 must be skipped in readonly mode');
assert.ok(ispSrc.includes("if (isRo727 && wrap.querySelector('#ekResRoNote')) continue;"), 'instant-speaking must skip duplicate .p148-growth-line when #ekResRoNote is present');

// 2. Behavioral DOM check for instant-speaking growth-line suppression in readonly
function makeEl(tag, attrs = {}) {
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    hidden: false,
    style: { cssText: '' },
    children: [],
    parentNode: null,
    get firstChild() { return this.children[0] || null; },
    get firstElementChild() { return this.children[0] || null; },
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 ? (this.parentNode.children[idx + 1] || null) : null;
    },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    prepend(c) { c.parentNode = this; this.children.unshift(c); return c; },
    insertBefore(c, ref) {
      c.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, c);
      else this.children.push(c);
      return c;
    },
    querySelector(sel) {
      if (sel.startsWith('#')) {
        const id = sel.slice(1);
        for (const c of this.children) {
          if (c.id === id) return c;
          const f = c.querySelector && c.querySelector(sel);
          if (f) return f;
        }
        return null;
      }
      if (sel.startsWith('.')) {
        const cls = sel.slice(1);
        for (const c of this.children) {
          if (String(c.className || '').split(/\s+/).includes(cls)) return c;
          const f = c.querySelector && c.querySelector(sel);
          if (f) return f;
        }
        return null;
      }
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (cls && String(c.className || '').split(/\s+/).includes(cls)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    addEventListener() {},
    remove() {
      if (this.parentNode) {
        const i = this.parentNode.children.indexOf(this);
        if (i >= 0) this.parentNode.children.splice(i, 1);
      }
    }
  };
  return node;
}

const wrap = makeEl('div', { id: 'ekResultWrap' });
const hero = makeEl('div', { id: 'ekResHero' });
const roNote = makeEl('div', { id: 'ekResRoNote' });
roNote.textContent = '🔒 確認モードのため、今日の枚数・進捗には加算されません';
wrap.appendChild(hero);
wrap.appendChild(roNote);

const doc = {
  readyState: 'complete',
  body: makeEl('body'),
  getElementById(id) {
    if (id === 'ekResultWrap') return wrap;
    if (id === 'ekResHero') return hero;
    if (id === 'ekResRoNote') return roNote;
    return null;
  },
  createElement(tag) { return makeEl(tag); },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  addEventListener() {}
};

const ctx = {
  window: null,
  document: doc,
  localStorage: { getItem: () => null, setItem: () => {} },
  setTimeout: () => 0,
  clearTimeout: () => {},
  MutationObserver: class { observe() {} disconnect() {} },
  __EIGO_FLOW_READONLY__: true,
  console
};
ctx.window = ctx;
ctx.globalThis = ctx;

vm.runInNewContext(ispSrc, ctx);
ctx.EigoFlowPhase148.enhanceResultGrowthDelta();
assert.equal(wrap.querySelectorAll('.p148-growth-line').length, 0, 'readonly ekResultWrap with #ekResRoNote must not add duplicate .p148-growth-line');

// Non-readonly still adds .p148-growth-line
ctx.__EIGO_FLOW_READONLY__ = false;
roNote.remove();
ctx.EigoFlowPhase148.enhanceResultGrowthDelta();
assert.equal(wrap.querySelectorAll('.p148-growth-line').length, 1, 'normal mode must still add .p148-growth-line');

console.log('PASS phase-762-readonly-result-dedupe');
