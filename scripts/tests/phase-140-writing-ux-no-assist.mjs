import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const kumonSrc = fs.readFileSync(path.join(repoRoot, 'js', 'kumon/kumon-promotion.js'), 'utf8');

function createMiniDom() {
  class MiniElement {
    constructor(tagName, id = '', className = '', text = '') {
      this.tagName = String(tagName || 'DIV').toUpperCase();
      this.id = id;
      this.className = className;
      this.children = [];
      this.parentNode = null;
      this.dataset = {};
      this.attributes = {};
      this.style = { cssText: '' };
      this.open = false;
      this.hidden = false;
      this.spellcheck = true;
      this._text = text;
    }
    get classList() {
      const self = this;
      return {
        contains(cls) {
          return String(self.className || '').split(/\s+/).filter(Boolean).includes(cls);
        }
      };
    }
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this._text + this.children.map((c) => c.textContent).join(' ');
    }
    set textContent(v) {
      this._text = String(v == null ? '' : v);
      this.children = [];
    }
    get firstChild() {
      return this.children[0] || null;
    }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 ? (this.parentNode.children[idx + 1] || null) : null;
    }
    get previousSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx > 0 ? this.parentNode.children[idx - 1] : null;
    }
    setAttribute(k, v) {
      this.attributes[k] = String(v);
      if (k === 'id') this.id = String(v);
      if (k === 'class') this.className = String(v);
    }
    getAttribute(k) {
      return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null;
    }
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx >= 0) {
        this.children.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    }
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    insertBefore(child, ref) {
      if (!ref) return this.appendChild(child);
      if (child.parentNode) child.parentNode.removeChild(child);
      const idx = this.children.indexOf(ref);
      child.parentNode = this;
      if (idx < 0) this.children.push(child);
      else this.children.splice(idx, 0, child);
      return child;
    }
    matchesSelector(sel) {
      const s = sel.trim();
      if (s.startsWith('#')) return this.id === s.slice(1);
      if (s.startsWith('.')) return this.classList.contains(s.slice(1));
      if (s === 'textarea') return this.tagName === 'TEXTAREA';
      if (s === 'textarea.ek-write-area') return this.tagName === 'TEXTAREA' && this.classList.contains('ek-write-area');
      if (s === 'input[type="text"]') return this.tagName === 'INPUT' && this.getAttribute('type') === 'text';
      if (s === 'input:not([type])') return this.tagName === 'INPUT' && this.getAttribute('type') === null;
      return this.tagName === s.toUpperCase();
    }
    querySelectorAll(selector) {
      const parts = selector.split(',').map((s) => s.trim()).filter(Boolean);
      const out = [];
      const walk = (node) => {
        for (const c of node.children) {
          if (parts.some((p) => c.matchesSelector(p))) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    }
  }

  const bodyEl = new MiniElement('div', 'ekPlayBody');
  const modeRow = new MiniElement('div', '', 'row', '✍ ライティング（自動採点） 🎤 二次面接シミュレーター');
  const filterRow = new MiniElement('div', '', 'row', 'すべて (30) 💬 意見論述 (15) 📧 Eメール (15)');
  const navBar = new MiniElement('div', 'p136ProbNavBar', '', '◀ 前へ 意見1 (1/30) 次へ ▶');
  const probAcc = new MiniElement('details', 'p136ProbAccordion', '', '📋 他の問題一覧から選ぶ（全30問）');
  const qBox = new MiniElement('div', '', 'ek-q-box', 'QUESTION: Do you like to travel to foreign countries?');
  const toolbar = new MiniElement('div', '', 'ns-write-toolbar', '🎯 本番モード OFF 📝 満点テンプレートを挿入 💡 万能フレーズ集');
  const phraseBox = new MiniElement('div', '', 'ns-phrase-box', '万能理由フレーズ');
  const checksBar = new MiniElement('div', '', 'ns-write-checks', '⬜ 語数 25〜35語 ⬜ つなぎ表現');
  const ta = new MiniElement('textarea', '', 'ek-write-area');
  const extraInput = new MiniElement('input');
  extraInput.setAttribute('type', 'text');
  const wcEl = new MiniElement('div', '', 'sub', '現在の語数：0 語（本番目安 25〜35 語）');
  const unifiedWrap = new MiniElement('div', 'p136UnifiedWrap', '', '📝 採点＆精密添削する（無料・自動）');

  [modeRow, filterRow, navBar, probAcc, qBox, toolbar, phraseBox, checksBar, ta, extraInput, wcEl, unifiedWrap]
    .forEach((n) => bodyEl.appendChild(n));

  const document = {
    readyState: 'complete',
    body: null,
    createElement(tag) { return new MiniElement(tag); },
    getElementById(id) { return id === 'ekPlayBody' ? bodyEl : null; }
  };

  return { document, bodyEl, modeRow, filterRow, navBar, probAcc, qBox, toolbar, phraseBox, checksBar, ta, extraInput, wcEl, unifiedWrap };
}

// 1. Safety checks
assert.ok(!/\b(alert|confirm)\s*\(/.test(kumonSrc), 'kumon-promotion.js must not call alert() or confirm()');

// 2. Run refineWritingScreen on realistic Writing DOM
const dom = createMiniDom();
const sandbox = {
  console,
  Date,
  Math,
  JSON,
  Array,
  Object,
  String,
  Number,
  Boolean,
  RegExp,
  Error,
  document: dom.document
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;

vm.runInNewContext(kumonSrc, sandbox, { filename: 'kumon-promotion.js' });
assert.ok(sandbox.EigoFlowHomeUx && typeof sandbox.EigoFlowHomeUx.refineWritingScreen === 'function', 'refineWritingScreen must be exported');

sandbox.EigoFlowHomeUx.refineWritingScreen();

// 3. Verify predictive/assist attributes are disabled on textarea & text inputs
for (const field of [dom.ta, dom.extraInput]) {
  assert.equal(field.getAttribute('autocomplete'), 'off', 'autocomplete must be off');
  assert.equal(field.getAttribute('autocorrect'), 'off', 'autocorrect must be off');
  assert.equal(field.getAttribute('autocapitalize'), 'off', 'autocapitalize must be off');
  assert.equal(field.getAttribute('spellcheck'), 'false', 'spellcheck must be false');
  assert.equal(field.getAttribute('data-gramm'), 'false', 'data-gramm must be false');
  assert.equal(field.spellcheck, false, 'spellcheck property must be false');
}

// 4. Verify top mode/filter/problem-list rows are folded into closed #p140SwitchDetails right after #p136ProbNavBar
const switchDetails = dom.bodyEl.querySelector('#p140SwitchDetails');
assert.ok(switchDetails, '#p140SwitchDetails must be created');
assert.equal(switchDetails.open, false, '#p140SwitchDetails must be closed by default');
assert.equal(switchDetails.previousSibling, dom.navBar, '#p140SwitchDetails must sit directly after #p136ProbNavBar');
const switchBody = switchDetails.querySelector('.p140-switch-body');
assert.equal(dom.modeRow.parentNode, switchBody, 'modeRow must be folded into #p140SwitchDetails');
assert.equal(dom.filterRow.parentNode, switchBody, 'filterRow must be folded into #p140SwitchDetails');
assert.equal(dom.probAcc.parentNode, switchBody, '#p136ProbAccordion must be folded into #p140SwitchDetails');

// 5. Verify pre-textarea toolbar, phraseBox, and checksBar are folded into closed #p140HintDetails right after #p136UnifiedWrap
const hintDetails = dom.bodyEl.querySelector('#p140HintDetails');
assert.ok(hintDetails, '#p140HintDetails must be created');
assert.equal(hintDetails.open, false, '#p140HintDetails must be closed by default');
assert.equal(hintDetails.previousSibling, dom.unifiedWrap, '#p140HintDetails must sit directly after #p136UnifiedWrap');
const hintBody = hintDetails.querySelector('.p140-hint-body');
assert.equal(dom.toolbar.parentNode, hintBody, 'ns-write-toolbar must be folded into #p140HintDetails');
assert.equal(dom.phraseBox.parentNode, hintBody, 'ns-phrase-box must be folded into #p140HintDetails');
assert.equal(dom.checksBar.parentNode, hintBody, 'ns-write-checks must be folded into #p140HintDetails');

// 6. Verify clean direct-child order: qBox sits directly before textarea (zero clutter between question and input!)
assert.equal(dom.qBox.nextSibling, dom.ta, 'Question box must sit directly above the English textarea with zero clutter in between');

// 7. Verify idempotency on repeated calls
sandbox.EigoFlowHomeUx.refineWritingScreen();
assert.equal(dom.bodyEl.querySelectorAll('#p140SwitchDetails').length, 1, 'Must not duplicate #p140SwitchDetails');
assert.equal(dom.bodyEl.querySelectorAll('#p140HintDetails').length, 1, 'Must not duplicate #p140HintDetails');

console.log('PASS phase-140-writing-ux-no-assist.mjs');
