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
    this._text = text;
    this.onclick = null;
  }
  get classList() {
    const self = this;
    return {
      contains(cls) {
        return String(self.className || '').split(/\s+/).filter(Boolean).includes(cls);
      },
      add(cls) {
        const list = String(self.className || '').split(/\s+/).filter(Boolean);
        if (!list.includes(cls)) list.push(cls);
        self.className = list.join(' ');
      }
    };
  }
  get firstChild() {
    return this.children[0] || null;
  }
  get textContent() {
    if (this.children.length === 0) return this._text;
    return this.children.map((c) => c.textContent).join(' ') + (this._text ? ' ' + this._text : '');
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
  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx >= 0) { this.children.splice(idx, 1); child.parentNode = null; }
    return child;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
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
    if (s.includes('>')) {
      const [pSel, cSel] = s.split('>').map((x) => x.trim());
      return this.matchesSelector(cSel) && !!(this.parentNode && this.parentNode.matchesSelector(pSel));
    }
    if (s.includes(' ')) {
      const parts = s.split(/\s+/);
      const last = parts.pop();
      if (!this.matchesSelector(last)) return false;
      let p = this.parentNode;
      const ancestorSel = parts.join(' ');
      while (p) {
        if (p.matchesSelector(ancestorSel)) return true;
        p = p.parentNode;
      }
      return false;
    }
    if (s.startsWith('#')) return this.id === s.slice(1);
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    if (s.includes('.')) {
      const [tag, cls] = s.split('.');
      return this.tagName === tag.toUpperCase() && this.classList.contains(cls);
    }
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

// 1. Pattern Drill switcher highlights first uncompleted unit as "★ おすすめ"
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
  sandbox.EigoFlowKumonSuite.openPatternDrillModal('3', {
    getDoneMap: () => ({ pat_g3_pass: { at: Date.now(), grade: '3' } }),
    onAudio() {}
  });

  const chips = root.querySelectorAll('.k15-set-chips button');
  assert.ok(chips.length >= 2, 'Pattern drill must render topic chips');
  assert.equal(chips[0].dataset.k15Recommended, '0', 'Completed set #1 must not be recommended');
  assert.equal(chips[1].dataset.k15Recommended, '1', 'First uncompleted set #2 must be recommended');
  assert.ok(chips[1].textContent.includes('★ おすすめ'), 'Recommended set must show ★ おすすめ label');
}

// 2. Universal Mainline Highlighter: marks primary CTA & multi-choice menus, NEVER spoils quiz answer choices
{
  const head = new MiniElement('head');
  const root = new MiniElement('body');

  // Result actions
  const ekResActions = new MiniElement('div', 'ekResActions', 'row');
  const resPrimary = new MiniElement('button', '', 'btn primary', '▶ 次のプリントへ進む');
  const resSub = new MiniElement('button', '', 'btn soft', 'ホームへ戻る');
  ekResActions.appendChild(resPrimary);
  ekResActions.appendChild(resSub);
  root.appendChild(ekResActions);

  // Multi-choice switch menu inside #p140SwitchDetails
  const switchBody = new MiniElement('div', '', 'p140-switch-body');
  const modeRow = new MiniElement('div', '', 'row');
  const btnWriting = new MiniElement('button', '', 'btn sm primary', '✍ ライティング（自動採点）');
  const btnInterview = new MiniElement('button', '', 'btn sm', '🎤 二次面接シミュレーター');
  modeRow.appendChild(btnWriting);
  modeRow.appendChild(btnInterview);
  switchBody.appendChild(modeRow);
  root.appendChild(switchBody);

  // Quiz answer choices (MUST NEVER be tagged with ★ おすすめ!)
  const quizOpts = new MiniElement('div', '', 'ek-opts');
  const optA = new MiniElement('button', '', 'btn primary', 'A. writes');
  const optB = new MiniElement('button', '', 'btn', 'B. written');
  quizOpts.appendChild(optA);
  quizOpts.appendChild(optB);
  root.appendChild(quizOpts);

  const document = {
    readyState: 'complete',
    head,
    body: root,
    createElement(tag) { return new MiniElement(tag); },
    getElementById(id) { return head.querySelector('#' + id) || root.querySelector('#' + id); },
    querySelectorAll(sel) { return root.querySelectorAll(sel); }
  };

  const sandbox = { console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, document };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(kumonSrc, sandbox, { filename: 'kumon-promotion.js' });
  sandbox.EigoFlowHomeUx.markRecommendedMainline();

  // Result primary CTA gets ★ おすすめ本線 badge; secondary does not
  assert.ok(resPrimary.querySelector('.p142-rec-pill'), 'Result primary CTA must receive .p142-rec-pill');
  assert.ok(resPrimary.textContent.includes('★ おすすめ本線'), 'Result primary CTA must display ★ おすすめ本線');
  assert.equal(resSub.querySelector('.p142-rec-pill'), null, 'Secondary result button must not be badged');

  // Multi-choice mode row highlights recommended option
  assert.ok(btnWriting.querySelector('.p142-rec-pill'), 'Recommended mode button must receive .p142-rec-pill');
  assert.equal(btnInterview.querySelector('.p142-rec-pill'), null, 'Non-primary mode button must not be badged');

  // Quiz options MUST NOT be touched (zero spoiler safety)
  assert.equal(optA.querySelector('.p142-rec-pill'), null, 'Quiz answer option A must NEVER be badged');
  assert.equal(optB.querySelector('.p142-rec-pill'), null, 'Quiz answer option B must NEVER be badged');

  // Idempotency
  sandbox.EigoFlowHomeUx.markRecommendedMainline();
  assert.equal(resPrimary.querySelectorAll('.p142-rec-pill').length, 1, 'Must not duplicate .p142-rec-pill');
}

console.log('PASS phase-142-recommended-mainline.mjs');
