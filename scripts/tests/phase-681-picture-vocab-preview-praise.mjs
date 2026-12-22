import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const picSrc = fs.readFileSync(path.join(root, 'js/vocab/picture-vocab-game.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v612
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 612, `sw/app version must match >= 612 (got sw=${swM?.[1]}, app=${appM?.[1]})`);
assert.ok(fs.statSync(path.join(root, 'js/vocab/picture-vocab-game.js')).size < 80 * 1024, 'picture-vocab-game.js must stay < 80KiB');

// 2. Minimal DOM harness
function makeEl(tag) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: '',
    className: '',
    attrs: {},
    style: { cssText: '' },
    children: [],
    parentNode: null,
    open: false,
    _text: '',
    onclick: null,
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k === 'id') this.id = String(v);
    },
    getAttribute(k) { return this.attrs[k] || null; },
    removeAttribute(k) { delete this.attrs[k]; if (k === 'open') this.open = false; },
    showModal() { this.open = true; },
    close() { this.open = false; },
    focus() {},
    addEventListener() {},
    appendChild(c) { if (c) { c.parentNode = this; this.children.push(c); } return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
    set innerHTML(_v) { this.children = []; this._text = ''; },
    get textContent() { return this._text + this.children.map((c) => (c.nodeType === 3 ? c._text : c.textContent)).join(''); },
    set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children || []) {
          if (sel.startsWith('#') && c.id === sel.slice(1)) out.push(c);
          else if (sel.startsWith('.') && String(c.className || '').split(/\s+/).includes(sel.slice(1))) out.push(c);
          else if (c.tagName === sel.toUpperCase()) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  };
  return node;
}

const byId = {};
const body = makeEl('body');
const store = {};
const sb = {
  document: {
    body,
    createElement: (tag) => makeEl(tag),
    createTextNode: (t) => ({ nodeType: 3, _text: String(t), children: [] }),
    getElementById: (id) => {
      if (byId[id]) return byId[id];
      const found = body.querySelector('#' + id);
      if (found) byId[id] = found;
      return found || null;
    }
  },
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  setTimeout: () => 1,
  clearTimeout: () => {},
  WORD_EPISODES: {
    dog: { tip: 'ワンと鳴く犬。d-o-gの3文字で覚えよう' }
  },
  EigoFlowApp: { sfx: { tap() {}, ok() {}, ng() {} }, targetGrade: '5' },
  console
};
sb.window = sb;
vm.createContext(sb);
vm.runInNewContext(picSrc, sb, { filename: 'js/vocab/picture-vocab-game.js' });

const api = sb.EigoFlowPictureVocab;
assert.ok(api && typeof api.open === 'function', 'EigoFlowPictureVocab.open must exist');

api.open({ grade: '5' });
const dlg = body.querySelector('#p226PictureVocabDlg');
assert.ok(dlg, 'Dialog must be mounted');

const startBtn = dlg.querySelector('#btnP226Start');
assert.ok(startBtn, 'Start button must exist');
startBtn.onclick();

// Case A: First unseen word must show preview card ("覚える -> 答える") instead of 4-choice immediately
const previewCard = dlg.querySelector('#p681PreviewCard');
assert.ok(previewCard, 'Unseen word must show #p681PreviewCard before 4-choice quiz');
assert.ok(previewCard.textContent.includes('はじめての単語'), 'Preview card must label word as first encounter');
const previewTip = previewCard.querySelector('.p681-pv-tip');
assert.ok(previewTip && previewTip.textContent.includes('覚え方：'), 'Preview card must include a memory tip');
assert.equal(dlg.querySelectorAll('.p442-pic-choice').length, 0, '4-choice buttons must not appear before user confirms preview');

// Click "覚えた！問題へ →" -> now 4-choice appears
const gotItBtn = dlg.querySelector('#btnP681GotIt');
assert.ok(gotItBtn, 'Preview card must have #btnP681GotIt button');
gotItBtn.onclick();

const choices = dlg.querySelectorAll('.p442-pic-choice');
assert.equal(choices.length, 4, '4-choice buttons must appear after preview confirmation');

// Answer word correctly by picking the choice matching the previewed word
const previewText = previewCard.textContent;
const correctBtn = choices.find((b) => previewText.includes(b.textContent));
assert.ok(correctBtn, 'One of the 4 choices must match the previewed word');
const targetWord = correctBtn.textContent;
correctBtn.onclick();

// Verify concrete word-specific praise + memory tip in feedback box
const fbBox = dlg.querySelector('#p226FeedbackBox');
assert.ok(fbBox, 'Feedback box must appear after answering');
assert.ok(
  fbBox.textContent.includes(targetWord) && fbBox.textContent.includes('絵を見て答えられたね'),
  `Praise must name the word and skill (got: ${fbBox.textContent})`
);
assert.ok(!fbBox.textContent.includes('ぴったり！その調子'), 'Generic praise must not appear');
const fbTip = fbBox.querySelector('.p681-pv-tip');
assert.ok(fbTip && fbTip.textContent.includes('覚え方：'), 'Feedback box must include a 1-line memory tip');

console.log('phase-681-picture-vocab-preview-praise: PASS');
