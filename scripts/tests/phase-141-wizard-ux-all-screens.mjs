import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const drillSrc = fs.readFileSync(path.join(repoRoot, 'js', 'kumon/kumon-drill-suite.js'), 'utf8');
const kumonSrc = fs.readFileSync(path.join(repoRoot, 'js', 'kumon/kumon-promotion.js'), 'utf8');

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
    this.disabled = false;
    this.spellcheck = true;
    this._text = text;
    this.onclick = null;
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
  set innerHTML(v) {
    this._text = String(v == null ? '' : v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    this.children = [];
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
    if (idx >= 0) { this.children.splice(idx, 1); child.parentNode = null; }
    return child;
  }
  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }
  appendChild(child) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  matchesSelector(sel) {
    const s = sel.trim();
    if (s.startsWith('#')) return this.id === s.slice(1);
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    if (s.includes(' ')) {
      const [parentSel, childSel] = s.split(/\s+/, 2);
      if (!this.matchesSelector(childSel)) return false;
      let p = this.parentNode;
      while (p) {
        if (p.matchesSelector(parentSel)) return true;
        p = p.parentNode;
      }
      return false;
    }
    if (s === 'input[type="text"]') return this.tagName === 'INPUT' && this.getAttribute('type') === 'text';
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

// 1. Test Pattern Drill Wizard Redesign (js/kumon/kumon-drill-suite.js)
{
  const root = new MiniElement('body');
  const document = {
    body: root,
    createElement(tag) { return new MiniElement(tag); },
    getElementById(id) { return root.querySelector('#' + id); }
  };
  const sandbox = { console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set, document };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(drillSrc, sandbox, { filename: 'kumon-drill-suite.js' });
  const KS = sandbox.EigoFlowKumonSuite;
  assert.ok(KS && typeof KS.openPatternDrillModal === 'function', 'openPatternDrillModal must exist');

  const f1 = KS.buildFadeHint('Tom writes this song.', 1, 'writes');
  assert.equal(f1.hiddenCount, 0, 'buildFadeHint Lv1 must remain backward compatible');

  KS.openPatternDrillModal('3', { onAudio() {} });

  assert.equal(root.querySelector('.k15-hint-panel'), null, 'Hint panel must be hidden initially');
  const hintToggle = root.querySelector('.k15-hint-toggle');
  assert.ok(hintToggle, 'On-demand hint toggle button must exist');

  const switcher = root.querySelector('.k15-set-switcher');
  assert.ok(switcher && switcher.tagName === 'DETAILS', 'Topic switcher must be a <details> element');
  assert.equal(switcher.open, false, 'Topic switcher must be closed by default');
  assert.ok(switcher.querySelector('.k15-set-chips'), 'Topic chips must live inside the closed switcher');

  hintToggle.onclick();
  assert.ok(root.querySelector('.k15-hint-panel'), 'Hint panel must appear after tapping hint toggle');
}

// 2. Test Universal Wizard Refiner on Result & Explanation & Problem Screens (js/kumon/kumon-promotion.js)
{
  const root = new MiniElement('body');

  const kmModeBadge = new MiniElement('span', 'kmModeBadge', 'badge warn', '💯 100点合格テスト');
  const kmTestGoalBadge = new MiniElement('span', 'kmTestGoalBadge', 'badge ok', '🎯 目標到達 0%');
  root.appendChild(kmModeBadge);
  root.appendChild(kmTestGoalBadge);

  const dlg = new MiniElement('dialog');
  const dlgInput = new MiniElement('input');
  dlgInput.setAttribute('type', 'text');
  dlg.appendChild(dlgInput);
  root.appendChild(dlg);

  const explainBox = new MiniElement('div', 'ekExplainBox', 'ek-explain');
  explainBox.appendChild(new MiniElement('div', '', '', '⭕ 正解！受動態は be動詞 + 過去分詞 で表します。'));
  explainBox.appendChild(new MiniElement('div', '', '', 'ポイント：主語が動作を受けるときに使います。'));
  explainBox.appendChild(new MiniElement('div', '', '', '補足1：'.repeat(30) + '長文の背景解説や追加例文がここに入ります。'));
  explainBox.appendChild(new MiniElement('div', '', '', '補足2：'.repeat(25) + '関連する文法事項の深掘り解説です。'));
  root.appendChild(explainBox);

  const ekResultWrap = new MiniElement('div', 'ekResultWrap', 'card');
  const ekResHero = new MiniElement('div', 'ekResHero', 'score-result-hero', '100点！');
  const ekResBreakdown = new MiniElement('div', 'ekResBreakdown', 'ek-breakdown', '文法 5/5・語彙 5/5・長文 5/5');
  const ekResActions = new MiniElement('div', 'ekResActions', 'row');
  const btnPrimary = new MiniElement('button', '', 'btn primary', '▶ 次のプリントへ進む');
  const btnHome = new MiniElement('button', '', 'btn soft', 'ホームへ戻る');
  const btnRetry = new MiniElement('button', '', 'btn soft', 'もう一度解く');
  ekResActions.appendChild(btnPrimary);
  ekResActions.appendChild(btnHome);
  ekResActions.appendChild(btnRetry);
  ekResultWrap.appendChild(ekResHero);
  ekResultWrap.appendChild(ekResBreakdown);
  ekResultWrap.appendChild(ekResActions);
  root.appendChild(ekResultWrap);

  const document = {
    readyState: 'complete',
    body: root,
    createElement(tag) { return new MiniElement(tag); },
    getElementById(id) { return root.querySelector('#' + id); },
    querySelectorAll(sel) { return root.querySelectorAll(sel); }
  };

  const sandbox = { console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, document };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(kumonSrc, sandbox, { filename: 'kumon-promotion.js' });
  sandbox.EigoFlowHomeUx.refineAllWizardScreens();

  assert.equal(kmModeBadge.hidden, true, '#kmModeBadge must be hidden');
  assert.equal(kmTestGoalBadge.hidden, true, '#kmTestGoalBadge must be hidden');

  assert.equal(dlgInput.getAttribute('autocomplete'), 'off', 'Dialog input autocomplete must be off');
  assert.equal(dlgInput.getAttribute('autocorrect'), 'off', 'Dialog input autocorrect must be off');
  assert.equal(dlgInput.getAttribute('spellcheck'), 'false', 'Dialog input spellcheck must be false');

  const explainMore = explainBox.querySelector('.p141-explain-more');
  assert.ok(explainMore && explainMore.tagName === 'DETAILS', 'Verbose explain box must create .p141-explain-more');
  assert.equal(explainMore.open, false, '.p141-explain-more must be closed by default');
  assert.equal(explainBox.children.length, 3, 'Explain box must keep 2 concise blocks + 1 closed <details>');

  assert.equal(ekResActions.children.length, 1, 'Result actions must keep only 1 primary CTA visible');
  assert.equal(ekResActions.children[0], btnPrimary, 'The single visible CTA must be the primary button');
  const resDetails = ekResultWrap.querySelector('.p141-result-details');
  assert.ok(resDetails && resDetails.tagName === 'DETAILS', 'Result screen must fold details into .p141-result-details');
  assert.equal(resDetails.open, false, '.p141-result-details must be closed by default');
  assert.equal(ekResBreakdown.parentNode, resDetails.querySelector('.p141-result-details-body'), 'Breakdown must move inside result details');
  assert.ok(resDetails.querySelector('.p141-extra-actions').children.includes(btnHome), 'Extra buttons must move inside result details');
}

console.log('PASS phase-141-wizard-ux-all-screens.mjs');
