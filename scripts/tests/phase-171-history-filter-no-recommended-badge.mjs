import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const kumonSrc = fs.readFileSync(path.join(repoRoot, 'js/kumon/kumon-promotion.js'), 'utf8');

class MiniElement {
  constructor(tagName, id = '', className = '', textContent = '', attrs = {}) {
    this.tagName = String(tagName || 'DIV').toUpperCase();
    this.id = id;
    this.className = className;
    this.children = [];
    this.parentNode = null;
    this.hidden = false;
    this.disabled = false;
    this.dataset = {};
    this._attrs = { ...attrs };
    this._text = textContent;
    this.classList = {
      contains: (c) => this.className.split(/\s+/).filter(Boolean).includes(c),
      add: (c) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        set.add(c);
        this.className = Array.from(set).join(' ');
      },
      remove: (c) => {
        this.className = this.className.split(/\s+/).filter((x) => x && x !== c).join(' ');
      }
    };
  }
  hasAttribute(name) { return Object.prototype.hasOwnProperty.call(this._attrs, name); }
  getAttribute(name) { return this.hasAttribute(name) ? this._attrs[name] : null; }
  setAttribute(name, val) { this._attrs[name] = String(val); }
  get firstChild() { return this.children[0] || null; }
  get textContent() {
    if (!this.children.length) return this._text;
    return this.children.map((c) => c.textContent).join('') + this._text;
  }
  set textContent(v) {
    this.children = [];
    this._text = String(v || '');
  }
  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  insertBefore(child, ref) {
    child.parentNode = this;
    const idx = this.children.indexOf(ref);
    if (idx === -1) this.children.push(child);
    else this.children.splice(idx, 0, child);
    return child;
  }
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) {
      this.children.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }
  _matchesSimple(sel) {
    const s = sel.trim();
    if (!s) return false;
    if (s.startsWith('#')) return this.id === s.slice(1);
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    return this.tagName.toLowerCase() === s.toLowerCase();
  }
  _matchesSelector(sel) {
    const parts = sel.trim().split(/\s+/);
    if (parts.length === 1) return this._matchesSimple(parts[0]);
    if (parts.length === 3 && parts[1] === '>') {
      return this._matchesSimple(parts[2]) && this.parentNode && this.parentNode._matchesSimple(parts[0]);
    }
    if (parts.length === 2) {
      if (!this._matchesSimple(parts[1])) return false;
      let p = this.parentNode;
      while (p) {
        if (p._matchesSimple(parts[0])) return true;
        p = p.parentNode;
      }
      return false;
    }
    return false;
  }
  querySelectorAll(selector) {
    const sels = selector.split(',').map((s) => s.trim()).filter(Boolean);
    const out = [];
    const walk = (node) => {
      for (const ch of node.children) {
        if (sels.some((s) => ch._matchesSelector(s))) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

const head = new MiniElement('head');
const body = new MiniElement('body');

// 1. #dlgHistory with filter & grade tabs + close button
const dlgHistory = new MiniElement('dialog', 'dlgHistory');
const dlgHead = new MiniElement('div', '', 'dlg-head');
const btnClose = new MiniElement('button', '', 'btn sm', '✕', { 'data-close': 'dlgHistory' });
dlgHead.appendChild(btnClose);
dlgHistory.appendChild(dlgHead);

const dlgBody = new MiniElement('div', '', 'dlg-body');
const outerRow = new MiniElement('div', '', 'row');
const filterRow = new MiniElement('div', '', 'row');
const filterButtons = [
  ['learned', '💯 習得済み'],
  ['weak', '🔥 苦手'],
  ['due', '🧠 復習の時期が来たもの'],
  ['mistakes', '🔍 間違いの記録'],
  ['all', 'すべて']
].map(([val, label], i) => {
  const b = new MiniElement('button', '', i === 0 ? 'btn sm primary' : 'btn sm', label, { 'data-hist-filter': val });
  filterRow.appendChild(b);
  return b;
});

const gradeRow = new MiniElement('div', '', 'row');
const gradeButtons = [
  ['all', '全級'],
  ['5', '5級'],
  ['4', '4級'],
  ['3', '3級']
].map(([val, label], i) => {
  const b = new MiniElement('button', '', i === 0 ? 'btn sm primary' : 'btn sm', label, { 'data-hist-grade': val });
  gradeRow.appendChild(b);
  return b;
});

outerRow.appendChild(filterRow);
outerRow.appendChild(gradeRow);
dlgBody.appendChild(outerRow);
dlgHistory.appendChild(dlgBody);
body.appendChild(dlgHistory);

// 2. Real action switch row (.p140-switch-body > .row) for exclusivity check
const switchBody = new MiniElement('div', '', 'p140-switch-body');
const actionRow = new MiniElement('div', '', 'row');
const actA = new MiniElement('button', '', 'btn sm primary', '✍ ライティング（自動採点）');
const actB = new MiniElement('button', '', 'btn sm', '🎤 二次面接シミュレーター');
actionRow.appendChild(actA);
actionRow.appendChild(actB);
switchBody.appendChild(actionRow);
body.appendChild(switchBody);

const document = {
  readyState: 'complete',
  head,
  body,
  createElement(tag) { return new MiniElement(tag); },
  getElementById(id) { return head.querySelector('#' + id) || body.querySelector('#' + id); },
  querySelectorAll(sel) { return body.querySelectorAll(sel); }
};

const sandbox = { console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, document };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(kumonSrc, sandbox, { filename: 'kumon-promotion.js' });

// Click through EVERY filter button and EVERY grade button in #dlgHistory
for (const activeBtn of filterButtons) {
  for (const b of filterButtons) b.classList.remove('primary');
  activeBtn.classList.add('primary');
  sandbox.EigoFlowHomeUx.markRecommendedMainline();
}
for (const activeBtn of gradeButtons) {
  for (const b of gradeButtons) b.classList.remove('primary');
  activeBtn.classList.add('primary');
  sandbox.EigoFlowHomeUx.markRecommendedMainline();
}

const allHistButtons = [btnClose, ...filterButtons, ...gradeButtons];
for (const b of allHistButtons) {
  assert.equal(b.querySelector('.p142-rec-pill'), null, `History dialog button "${b.textContent}" must NEVER receive ★ おすすめ pill`);
  assert.equal(b.classList.contains('p142-rec-btn'), false, `History dialog button "${b.textContent}" must NEVER receive .p142-rec-btn`);
}

// Exclusivity check: when .primary moves from actA to actB, badge must move exclusively (never accumulate)
assert.ok(actA.querySelector('.p142-rec-pill'), 'Initial primary action button should receive badge');
assert.equal(actB.querySelector('.p142-rec-pill'), null, 'Initial secondary action button should not have badge');

actA.classList.remove('primary');
actB.classList.add('primary');
sandbox.EigoFlowHomeUx.markRecommendedMainline();

assert.equal(actA.querySelector('.p142-rec-pill'), null, 'Previous primary button must lose ★ おすすめ pill when primary shifts');
assert.equal(actA.classList.contains('p142-rec-btn'), false, 'Previous primary button must lose .p142-rec-btn when primary shifts');
assert.ok(actB.querySelector('.p142-rec-pill'), 'New primary button must receive ★ おすすめ pill');
assert.equal(actionRow.querySelectorAll('.p142-rec-pill').length, 1, 'At most 1 ★ おすすめ pill may exist per action row');

console.log('PASS phase-171-history-filter-no-recommended-badge.mjs');
