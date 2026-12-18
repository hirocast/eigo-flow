import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

class MiniEl {
  constructor(tag, id = '', className = '', textContent = '') {
    this.tagName = String(tag || 'DIV').toUpperCase();
    this.id = id;
    this.className = className;
    this.textContent = textContent;
    this.children = [];
    this.parentNode = null;
    this.hidden = false;
    this.open = false;
    this.style = {};
    this.dataset = {};
    this.attrs = {};
    this.listeners = {};
  }
  get nextSibling() {
    if (!this.parentNode) return null;
    const i = this.parentNode.children.indexOf(this);
    return i >= 0 && i + 1 < this.parentNode.children.length ? this.parentNode.children[i + 1] : null;
  }
  get firstElementChild() { return this.children[0] || null; }
  get firstChild() { return this.children[0] || null; }
  set innerHTML(v) { if (v === '') this.children = []; }
  appendChild(ch) {
    if (!ch) return ch;
    ch.parentNode = this;
    this.children.push(ch);
    return ch;
  }
  insertBefore(ch, ref) {
    if (!ref) return this.appendChild(ch);
    const idx = this.children.indexOf(ref);
    if (idx < 0) return this.appendChild(ch);
    ch.parentNode = this;
    this.children.splice(idx, 0, ch);
    return ch;
  }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); if (k === 'class') this.className = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  click() { if (typeof this.onclick === 'function') this.onclick(); (this.listeners.click || []).forEach((f) => f()); }
  showModal() { this.open = true; }
  close() { this.open = false; (this.listeners.close || []).forEach((f) => f()); }
  _match(sel) {
    if (sel.startsWith('.')) return String(this.className || '').split(/\s+/).includes(sel.slice(1));
    if (sel.startsWith('#')) return this.id === sel.slice(1);
    return this.tagName === sel.toUpperCase();
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const c of n.children || []) {
        if (c._match(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

function createDomEnv() {
  const body = new MiniEl('body');
  const doc = {
    body,
    head: new MiniEl('head'),
    readyState: 'loading',
    documentElement: new MiniEl('html'),
    addEventListener: () => {},
    createElement: (t) => new MiniEl(t),
    getElementById: (id) => {
      const walk = (n) => {
        if (n.id === id) return n;
        for (const c of n.children || []) {
          const found = walk(c);
          if (found) return found;
        }
        return null;
      };
      return walk(body);
    }
  };
  const sb = {
    window: null,
    globalThis: null,
    document: doc,
    console,
    Math,
    Date,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    localStorage: { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); } }
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(fs.readFileSync(path.join(repoRoot, 'js/data/core-ui-data.js'), 'utf8'), sb);
  vm.runInNewContext(fs.readFileSync(path.join(repoRoot, 'js/fluency/study-suite.js'), 'utf8'), sb);
  vm.runInNewContext(fs.readFileSync(path.join(repoRoot, 'js/vocab/study-vocab.js'), 'utf8'), sb);
  vm.runInNewContext(fs.readFileSync(path.join(repoRoot, 'js/fluency/instant-speaking.js'), 'utf8'), sb);
  return { sb, body, doc };
}

function makeEl(tag, props, ...children) {
  const node = new MiniEl(tag);
  if (props && typeof props === 'object') {
    for (const [k, v] of Object.entries(props)) {
      if (k === 'id') node.id = v;
      else if (k === 'class') node.className = v;
      else if (k === 'onclick') node.onclick = v;
      else if (k.startsWith('data-')) node.setAttribute(k, v);
      else node[k] = v;
    }
  }
  const flat = (arr) => {
    for (const ch of arr) {
      if (Array.isArray(ch)) flat(ch);
      else if (ch && typeof ch === 'object' && ch.tagName) node.appendChild(ch);
      else if (ch !== null && ch !== undefined && ch !== false) node.textContent += String(ch);
    }
  };
  flat(children);
  return node;
}

// 1. #387: buildMikan4ChoiceRound excludes synonymous Japanese distractors
{
  const { sb } = createDomEnv();
  const suite = sb.EigoFlowStudySuite;
  assert.equal(typeof suite.areSynonymousVocabJa, 'function', 'areSynonymousVocabJa must be exported');
  assert.equal(suite.areSynonymousVocabJa('すぐに', '素早く'), true, 'すぐに and 素早く must be detected as synonymous');
  assert.equal(suite.areSynonymousVocabJa('打つ', '打つ・勝つ'), true, '打つ and 打つ・勝つ must be detected as overlapping');
  assert.equal(suite.areSynonymousVocabJa('りんご', '走る'), false, 'Unrelated meanings must not be flagged');

  const pool = [
    { en: 'quickly', ja: 'すぐに', grade: '4' },
    { en: 'fast', ja: '素早く', grade: '4' },
    { en: 'soon', ja: 'すぐ', grade: '4' },
    { en: 'rapidly', ja: '急速に', grade: '4' },
    { en: 'apple', ja: 'りんご', grade: '4' },
    { en: 'train', ja: '電車', grade: '4' },
    { en: 'river', ja: '川', grade: '4' }
  ];
  for (let i = 0; i < 10; i++) {
    const round = suite.buildMikan4ChoiceRound(pool, pool[0]);
    assert.equal(round.options.length, 4, 'Must pick 4 options');
    assert.equal(round.options.includes('素早く'), false, 'Must exclude synonymous distractor 素早く');
    assert.equal(round.options.includes('すぐ'), false, 'Must exclude synonymous distractor すぐ');
    assert.equal(round.options.includes('急速に'), false, 'Must exclude synonymous distractor 急速に');
    assert.equal(round.optionEnMap['りんご'].en, 'apple', 'optionEnMap must map distractor ja -> en');
  }
}

// 2. #387: study-vocab wrong feedback shows chosen distractor English + example sentence
{
  const { sb, doc } = createDomEnv();
  const kmObj = { kotobaMastery: {}, rapidVocabTotal: 0, fsrsCards: { 'wf:quickly': { reps: 1 }, 'wf:apple': { reps: 1 }, 'wf:train': { reps: 1 }, 'wf:river': { reps: 1 } } };
  const ctx = {
    el: makeEl,
    $: (id) => doc.getElementById(id),
    sfx: { tap() {}, ok() {} },
    toast() {},
    soundAllowed: () => false,
    speakNow() {},
    kmState: () => kmObj,
    saveData() {},
    p104RecordFsrs() {},
    EIKEN_EXAM_DATA: {
      '4': {
        vocab: [
          { en: 'quickly', ja: 'すぐに', ex: 'Run quickly to the station.' },
          { en: 'apple', ja: 'りんご', ex: 'I eat an apple.' },
          { en: 'train', ja: '電車', ex: 'The train is fast.' },
          { en: 'river', ja: '川', ex: 'The river is wide.' }
        ]
      }
    }
  };
  sb.EIGO_FLOW_VOCAB_BANKS = { EIKEN4_FULL_VOCAB: [{ items: [['quickly', 'すぐに'], ['apple', 'りんご'], ['train', '電車'], ['river', '川']] }] };
  sb.EigoFlowStudySuite.openRapidVocabModal(ctx, '4');
  const dlg = doc.getElementById('p111RapidVocabDlg');
  const startBtn = doc.getElementById('btnFallStart');
  assert.ok(startBtn, 'Fall start button must render');
  startBtn.click();

  const optsWrap = dlg.querySelector('.ek-opts');
  const opts = optsWrap ? optsWrap.querySelectorAll('button') : [];
  assert.equal(opts.length, 4, 'Lv.1 falling quiz must render 4 options');
  const getText = (n) => !n ? '' : (n.textContent || '') + (n.children || []).map(getText).join('');
  const promptEn = getText(dlg.querySelector('.p144-falling-word')).trim();
  const jaMap = { quickly: 'すぐに', apple: 'りんご', train: '電車', river: '川' };
  const wrongBtn = opts.find((b) => b.textContent !== jaMap[promptEn]);
  if (wrongBtn) {
    wrongBtn.click();
    const chosenDetail = dlg.querySelector('.p298-chosen-detail');
    assert.ok(chosenDetail, 'Wrong choice must render .p298-chosen-detail');
    assert.ok(chosenDetail.textContent.includes('選んだ選択肢：'), 'Must show 選んだ選択肢 label');
    assert.ok(chosenDetail.textContent.includes('＝'), 'Must show chosen option English/meaning');
  }
  dlg.close();
}

// 3. #365: Remove 成長実感：/1歩前進 and fold 本番まであと○日 into 合格ロード pill
{
  const { sb, body } = createDomEnv();
  const p148 = sb.EigoFlowPhase148;
  const line = p148.buildFactBasedGrowthLine();
  assert.equal(line.includes('成長実感'), false, 'Growth line must NOT contain 成長実感');
  assert.equal(line.includes('1歩前進'), false, 'Growth line must NOT contain 1歩前進');

  const ekWrap = new MiniEl('div', 'ekResultWrap');
  const hero = new MiniEl('div', 'ekResHero', '', '100点！');
  const pill = new MiniEl('div', '', 'p171-result-roadmap-pill', '🎯 英検3級 合格ロード：Step 1/5（前進 20%）');
  ekWrap.appendChild(hero);
  ekWrap.appendChild(pill);
  body.appendChild(ekWrap);

  p148.enhanceResultGrowthDelta();
  p148.enhanceResultGrowthDelta();
  const growthEl = ekWrap.querySelector('.p148-growth-line');
  assert.ok(growthEl, '.p148-growth-line must still be present');
  assert.equal(growthEl.textContent.includes('成長実感'), false, 'Injected line must not contain 成長実感');
  assert.equal(growthEl.textContent.includes('1歩前進'), false, 'Injected line must not contain 1歩前進');
  const occ = (pill.textContent.match(/本番まであと/g) || []).length;
  assert.ok(occ <= 1, 'Roadmap pill must include 本番まであと○日 at most once (idempotent)');
}

console.log('PASS phase-298-synonym-distractor-and-roadmap-issue387-365.mjs');
