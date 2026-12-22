import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const sprintSrc = read('js/vocab/vocab-sprint.js');
const kfSrc = read('js/vocab/app-kotoba-flow.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// 1. Version sync >= v553 & static guards
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 553, `Version sync >= 553 required (sw=${swM?.[1]}, app=${appM?.[1]})`);
assert.ok(fs.statSync(path.join(root, 'js/vocab/vocab-sprint.js')).size < 80 * 1024, 'vocab-sprint.js must stay < 80KiB');
assert.ok(fs.statSync(path.join(root, 'js/vocab/app-kotoba-flow.js')).size < 80 * 1024, 'app-kotoba-flow.js must stay < 80KiB');
assert.ok(kfSrc.includes('chosenOpt: opt') && kfSrc.includes('chosenDiff616'), 'app-kotoba-flow.js must pass and display chosen wrong-option contrast');

// 2. Behavioral VM test for vocab-sprint.js: wrong choice shows chosen JA -> EN mapping, IDK does not
function makeEl(tag, attrs = {}) {
  return {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    style: { cssText: '' },
    hidden: false,
    open: false,
    parentNode: null,
    children: [],
    listeners: {},
    attrs: { ...attrs },
    _text: '',
    appendChild(ch) { if (ch) { ch.parentNode = this; this.children.push(ch); } return ch; },
    removeChild(ch) { this.children = this.children.filter(c => c !== ch); return ch; },
    remove() { if (this.parentNode) this.parentNode.removeChild(this); },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); if (k === 'class') this.className = String(v); },
    removeAttribute(k) { delete this.attrs[k]; if (k === 'open') this.open = false; },
    addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    click() { if (typeof this.onclick === 'function') this.onclick({ preventDefault() {} }); },
    showModal() { this.open = true; },
    close() { this.open = false; },
    set innerHTML(v) { this.children = []; this._text = String(v || ''); },
    get textContent() { return this._text + this.children.map(c => c.textContent || '').join(''); },
    set textContent(v) { this._text = String(v || ''); },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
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
}

const body = makeEl('body');
const document = {
  body,
  createElement: (tag) => makeEl(tag),
  createTextNode: (t) => ({ tagName: '#TEXT', textContent: String(t), children: [] }),
  getElementById: (id) => body.querySelector('#' + id),
  querySelectorAll: (sel) => body.querySelectorAll(sel)
};
const pool = [
  { en: 'sheep', ja: 'ヒツジ', grade: '5', ex: 'I see a sheep in the field.', exJa: '野原にヒツジが見えます。' },
  { en: 'hamster', ja: 'ハムスター', grade: '5', ex: 'I have a hamster.', exJa: 'ハムスターを飼っています。' },
  { en: 'monkey', ja: 'サル', grade: '5', ex: 'The monkey climbs a tree.', exJa: 'サルが木に登ります。' },
  { en: 'mouse', ja: 'ネズミ', grade: '5', ex: 'A small mouse ran away.', exJa: '小さなネズミが逃げました。' }
];
const sb = {
  window: null, document, console, Math, Date, JSON, Array, Object, Number, String, Boolean,
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 2, clearInterval() {},
  EigoFlowStudySuite: {
    buildVocabPool: () => pool,
    buildMikan4ChoiceRound: () => ({
      correctJa: 'ヒツジ',
      options: ['ヒツジ', 'サル', 'ハムスター', 'ネズミ'],
      optionEnMap: {
        'ヒツジ': { en: 'sheep', ja: 'ヒツジ' },
        'サル': { en: 'monkey', ja: 'サル' },
        'ハムスター': { en: 'hamster', ja: 'ハムスター' },
        'ネズミ': { en: 'mouse', ja: 'ネズミ' }
      }
    })
  }
};
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(sprintSrc, sb, { filename: 'js/vocab/vocab-sprint.js' });

const km = { fsrsCards: { 'wf:sheep': { reps: 1, stability: 1, nextDue: Date.now() - 1000 } }, dailyVocabHistory: {} };
const ctx = {
  $: (id) => document.getElementById(id),
  el: (tag, attrs, ...children) => {
    const n = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === 'onclick') n.onclick = v;
        else if (k === 'class') n.className = v;
        else if (k === 'id') n.id = v;
        else n.setAttribute(k, v);
      }
    }
    const add = (c) => {
      if (c === null || c === undefined || c === false) return;
      if (Array.isArray(c)) { c.forEach(add); return; }
      if (typeof c === 'string' || typeof c === 'number') n.appendChild(document.createTextNode(String(c)));
      else n.appendChild(c);
    };
    children.forEach(add);
    return n;
  },
  sfx: { tap() {}, ok() {}, ng() {} },
  toast() {},
  EIKEN_EXAM_DATA: {},
  kmState: () => km,
  saveData() {},
  p104RecordFsrs() {},
  soundAllowed: () => false,
  speakNow() {}
};

sb.EigoFlowVocabSprint.openHighSpeedVocabSprint(ctx, '5', { autoStart: true });
const dlg = document.getElementById('p360VocabSprintDlg');
assert.ok(dlg && dlg.open, 'VocabSprint dialog must open');

// Click wrong choice "ハムスター"
const wrongBtn = dlg.querySelectorAll('button').find(b => b.textContent === 'ハムスター');
assert.ok(wrongBtn, 'Wrong option button ハムスター must exist');
wrongBtn.click();

const note = dlg.querySelector('.p616-wrong-opt-note');
assert.ok(note, 'Wrong answer must render .p616-wrong-opt-note');
assert.ok(note.textContent.includes('ハムスター') && note.textContent.includes('hamster'), `Wrong option note must show ハムスター -> hamster, got: ${note.textContent}`);

// Next word -> IDK must NOT render .p616-wrong-opt-note
const nextBtn = dlg.querySelector('.p17-sprint-next-btn');
assert.ok(nextBtn, 'Next button must be rendered');
nextBtn.click();
const previewBtn = dlg.querySelector('.p17-sprint-preview-go');
if (previewBtn) previewBtn.click();
const idkBtn = dlg.querySelector('.p17-sprint-idk-btn');
assert.ok(idkBtn, 'IDK button must exist');
idkBtn.click();
assert.equal(dlg.querySelector('.p616-wrong-opt-note'), null, 'IDK must not render wrong-option English contrast');

console.log(`PASS phase-616-fix-189-vocab-wrong-option-en (v${swM[1]})`);
