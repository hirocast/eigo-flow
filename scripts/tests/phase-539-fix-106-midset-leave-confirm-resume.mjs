import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const finishSrc = read('js/eiken/app-eiken-finish.js');
const coreSrc = read('js/eiken/app-eiken-core.js');
const picSrc = read('js/vocab/picture-vocab-game.js');
const modalSrc = read('js/home/core-logic-modal.js');

// 1. No browser native confirm()/alert() introduced
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(finishSrc), 'app-eiken-finish.js must not call confirm()/alert()');
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(picSrc), 'picture-vocab-game.js must not call confirm()/alert()');
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(modalSrc), 'core-logic-modal.js must not call confirm()/alert()');

// 2. Eiken non-mock mid-set leave confirm & menu resume banner wiring
assert.ok(finishSrc.includes('window.EigoFlowLeaveGuard ='), 'app-eiken-finish.js must expose window.EigoFlowLeaveGuard');
assert.ok(finishSrc.includes('セットの途中で形式選択へ戻りますか？'), 'btnEkBackMenu must prompt in-app leave dialog for non-mock mid-set');
assert.ok(coreSrc.includes('ekPartResumeBanner') && coreSrc.includes('btnEkPartResume'), 'Eiken menu must render #ekPartResumeBanner with #btnEkPartResume');
assert.ok(coreSrc.includes('▶ 続きから（'), 'Eiken menu resume CTA must display 続きから（○/○問）');

// 3. Core-logic modal wires leave guard + resume + return view restore, and stays under 80KiB pair cap
assert.ok(modalSrc.includes('guardCoreQuizClose') && modalSrc.includes('loadCoreQuizResume'), 'core-logic-modal.js must guard mid-quiz close and render resume CTA');
const modalPair = fs.statSync(path.join(root, 'js/home/app-core-modals.js')).size + fs.statSync(path.join(root, 'js/home/core-logic-modal.js')).size;
assert.ok(modalPair < 81920, `app-core-modals + core-logic-modal pair must stay < 81920B (got ${modalPair}B)`);

// 4. Behavioral test for PictureVocab mid-set close confirmation (normal + readonly) and resume primary CTA
function makeEl(tag, attrs = {}) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    style: { cssText: '' },
    hidden: false,
    open: false,
    children: [],
    listeners: {},
    attrs: { ...attrs },
    _text: '',
    appendChild(ch) { if (ch) { ch.parentNode = this; this.children.push(ch); } return ch; },
    removeChild(ch) { this.children = this.children.filter(c => c !== ch); return ch; },
    remove() { if (this.parentNode) this.parentNode.removeChild(this); },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); if (k === 'class') this.className = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    removeEventListener(ev, fn) { this.listeners[ev] = (this.listeners[ev] || []).filter(f => f !== fn); },
    click() {
      if (typeof this.onclick === 'function') this.onclick({ preventDefault() {} });
      (this.listeners.click || []).forEach(fn => fn({ preventDefault() {} }));
    },
    showModal() { this.open = true; },
    close() { this.open = false; (this.listeners.close || []).forEach(fn => fn()); },
    set innerHTML(v) { this.children = []; this._text = String(v || ''); },
    get textContent() { return this._text + this.children.map(c => c.textContent || '').join(''); },
    set textContent(v) { this._text = String(v || ''); },
    querySelector(sel) {
      const all = this._all();
      if (sel.startsWith('#')) return all.find(n => n.id === sel.slice(1)) || null;
      if (sel.startsWith('.')) return all.find(n => String(n.className || '').split(/\s+/).includes(sel.slice(1))) || null;
      return all.find(n => n.tagName === sel.toUpperCase()) || null;
    },
    querySelectorAll(sel) {
      const all = this._all();
      if (sel.startsWith('#')) return all.filter(n => n.id === sel.slice(1));
      if (sel.startsWith('.')) return all.filter(n => String(n.className || '').split(/\s+/).includes(sel.slice(1)));
      return all.filter(n => n.tagName === sel.toUpperCase());
    },
    _all() {
      const out = [];
      for (const ch of this.children) {
        out.push(ch);
        if (typeof ch._all === 'function') out.push(...ch._all());
      }
      return out;
    }
  };
  return node;
}

const store = new Map();
const body = makeEl('body');
const document = {
  body,
  createElement: (tag) => makeEl(tag),
  createTextNode: (t) => ({ tagName: '#TEXT', textContent: String(t), children: [] }),
  getElementById: (id) => body.querySelector('#' + id),
  querySelectorAll: (sel) => body.querySelectorAll(sel),
  addEventListener() {}
};
const localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};

const sandbox = {
  window: null,
  document,
  localStorage,
  setTimeout: (fn) => fn(),
  clearTimeout() {},
  console,
  Math,
  Date,
  JSON,
  Array,
  Object,
  Number,
  String,
  Boolean
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(picSrc, sandbox, { filename: 'js/vocab/picture-vocab-game.js' });

const PV = sandbox.EigoFlowPictureVocab;
assert.ok(typeof PV.loadResume === 'function' && typeof PV.saveResume === 'function', 'PictureVocab must export loadResume/saveResume');

// Normal mode: start 10-question session, answer 2 questions, click close -> in-app confirm dialog appears
PV.open({ grade: '5' });
const dlg = document.getElementById('p226PictureVocabDlg');
assert.ok(dlg && dlg.open, 'PictureVocab dialog must open');
dlg.querySelector('#btnP226Start').click();

// If an unseen word shows the preview step first (Phase 681), advance to the 4-choice quiz
const gotItBtn = dlg.querySelector("#btnP681GotIt");
if (gotItBtn) gotItBtn.click();

// Answer 1st question via choice button
const firstChoices = dlg.querySelectorAll('button').filter(b => b.textContent && !b.textContent.includes('とじる') && !b.textContent.includes('分からない') && !b.textContent.includes('聞く'));
assert.ok(firstChoices.length >= 4, 'First question must render 4 choices');
firstChoices[0].click();

// Click header close button mid-set (1 question answered)
const closeBtn = dlg.querySelectorAll('button').find(b => b.textContent === '× とじる');
assert.ok(closeBtn, 'Close button must exist during active session');
closeBtn.click();

const leaveDlg = document.getElementById('dlgConfirmLeaveSet');
assert.ok(leaveDlg, 'Mid-set close must open in-app confirmation dialog');
assert.ok(leaveDlg.textContent.includes('保存され') && leaveDlg.textContent.includes('再開できます'), `Normal confirm dialog must explain save+resume, got: ${leaveDlg.textContent}`);
assert.ok(dlg.open, 'Dialog must stay open until user confirms leave');

// Confirm leave -> saves resume & closes dialog
leaveDlg.querySelector('#btnLeaveConfirm').click();
assert.ok(!dlg.open, 'Dialog must close after confirming leave');
const saved = PV.loadResume('5');
assert.ok(saved && saved.idx === 1 && saved.queueIds.length === 10, 'Resume snapshot must be saved at idx=1/10');

// Reopen -> primary button must be 続きから（1/10問）
PV.open({ grade: '5' });
const resumeBtn = dlg.querySelector('#btnP226Resume');
assert.ok(resumeBtn && resumeBtn.className.includes('primary'), 'Primary CTA on reopen must be #btnP226Resume');
assert.ok(resumeBtn.textContent.includes('続きから（1/10問）'), `Resume button text mismatch: ${resumeBtn.textContent}`);

// Click resume -> jumps directly to question 2/10
resumeBtn.click();
assert.ok(dlg.textContent.includes('2 / 10'), `Resumed session must start at 2 / 10, got header in: ${dlg.textContent.slice(0, 120)}`);

// Readonly mode: confirm dialog must warn that progress is NOT saved
sandbox.__EIGO_FLOW_READONLY__ = true;
const closeBtnRo = dlg.querySelectorAll('button').find(b => b.textContent === '× とじる');
closeBtnRo.click();
const leaveDlgRo = document.getElementById('dlgConfirmLeaveSet');
assert.ok(leaveDlgRo, 'Readonly mid-set close must also open confirmation dialog');
assert.ok(leaveDlgRo.textContent.includes('保存されず') && leaveDlgRo.textContent.includes('最初から'), `Readonly dialog must warn unsaved/restart, got: ${leaveDlgRo.textContent}`);

console.log('PASS phase-539-fix-106-midset-leave-confirm-resume');
