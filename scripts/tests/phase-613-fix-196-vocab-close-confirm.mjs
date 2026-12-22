import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const finishSrc = read('js/eiken/app-eiken-finish.js');
const picSrc = read('js/vocab/picture-vocab-game.js');
const sprintSrc = read('js/vocab/vocab-sprint.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// 1. Static safety & version sync checks
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(sprintSrc), 'vocab-sprint.js must not call confirm()/alert()');
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(picSrc), 'picture-vocab-game.js must not call confirm()/alert()');
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(finishSrc), 'app-eiken-finish.js must not call confirm()/alert()');
assert.ok(finishSrc.includes('o.hostDialog') && finishSrc.includes("querySelectorAll('dialog[open]')"), 'p539ConfirmLeave must mount inside open <dialog> to stay above native top layer');
assert.ok(finishSrc.includes('hasAns ? Math.max(0, Number(o.answeredCount) || 0)'), 'p539ConfirmLeave must support answeredCount === 0');
assert.ok(fs.statSync(path.join(root, 'js/vocab/vocab-sprint.js')).size < 80 * 1024, 'vocab-sprint.js must stay < 80KiB');
assert.ok(fs.statSync(path.join(root, 'js/vocab/picture-vocab-game.js')).size < 80 * 1024, 'picture-vocab-game.js must stay < 80KiB');
assert.ok(fs.statSync(path.join(root, 'js/eiken/app-eiken-finish.js')).size < 80 * 1024, 'app-eiken-finish.js must stay < 80KiB');

const swV = swSrc.match(/eigo-flow-(v\d+)/);
const appV = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/);
assert.ok(swV && appV && swV[1] === appV[1], `sw.js (${swV?.[1]}) and js/app.js (${appV?.[1]}) versions must match`);

// 2. Minimal DOM harness with parentNode tracking (verifies top-layer mounting inside <dialog>)
function makeEl(tag, attrs = {}) {
  const node = {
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
    removeChild(ch) { this.children = this.children.filter(c => c !== ch); if (ch) ch.parentNode = null; return ch; },
    remove() { if (this.parentNode) this.parentNode.removeChild(this); },
    setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); if (k === 'class') this.className = String(v); },
    removeAttribute(k) { delete this.attrs[k]; if (k === 'open') this.open = false; },
    getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    removeEventListener(ev, fn) { this.listeners[ev] = (this.listeners[ev] || []).filter(f => f !== fn); },
    click() {
      if (typeof this.onclick === 'function') this.onclick({ preventDefault() {} });
      (this.listeners.click || []).forEach(fn => fn({ preventDefault() {} }));
    },
    showModal() { this.open = true; },
    close() { this.open = false; if (typeof this.onclose === 'function') this.onclose(); (this.listeners.close || []).forEach(fn => fn()); },
    set innerHTML(v) { this.children = []; this._text = String(v || ''); },
    get textContent() { return this._text + this.children.map(c => c.textContent || '').join(''); },
    set textContent(v) { this._text = String(v || ''); },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const all = this._all();
      if (sel === 'dialog[open]') return all.filter(n => n.tagName === 'DIALOG' && n.open);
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

function makeSandbox() {
  const store = new Map();
  const body = makeEl('body');
  const document = {
    body,
    createElement: (tag) => makeEl(tag),
    createTextNode: (t) => ({ tagName: '#TEXT', textContent: String(t), children: [] }),
    getElementById: (id) => body.querySelector('#' + id),
    querySelectorAll: (sel) => body.querySelectorAll(sel),
    addEventListener() {},
    removeEventListener() {}
  };
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  const sb = {
    window: null,
    document,
    localStorage,
    setTimeout: () => 1,
    clearTimeout() {},
    setInterval: () => 2,
    clearInterval() {},
    console, Math, Date, JSON, Array, Object, Number, String, Boolean
  };
  sb.window = sb;
  sb.globalThis = sb;
  return sb;
}

// 3. PictureVocab: Q1 (ans===0) and mid-set (ans>0) mount #dlgConfirmLeaveSet INSIDE <dialog> and close cleanly on confirm
{
  const sb = makeSandbox();
  vm.runInNewContext(picSrc, sb, { filename: 'js/vocab/picture-vocab-game.js' });
  const PV = sb.EigoFlowPictureVocab;
  PV.open({ grade: '5' });
  const dlg = sb.document.getElementById('p226PictureVocabDlg');
  assert.ok(dlg && dlg.open, 'PictureVocab dialog must open');
  dlg.querySelector('#btnP226Start').click();

  // Case A: Q1 unanswered (ans===0), readonly mode
  sb.__EIGO_FLOW_READONLY__ = true;
  const closeBtn0 = dlg.querySelectorAll('button').find(b => b.textContent === '× とじる');
  assert.ok(closeBtn0, 'PictureVocab close button must exist on Q1');
  closeBtn0.click();

  const leave0 = sb.document.getElementById('dlgConfirmLeaveSet');
  assert.ok(leave0, 'Q1 close must open leave confirmation dialog');
  assert.equal(leave0.parentNode, dlg, 'Leave confirmation must be mounted inside open <dialog> to stay above native top layer');
  assert.ok(leave0.textContent.includes('確認モード') && leave0.textContent.includes('保存されず'), `Readonly Q1 confirm must warn unsaved: ${leave0.textContent}`);
  assert.ok(dlg.open, 'Dialog must stay open while confirmation is shown');

  // Stay keeps dialog open
  leave0.querySelector('#btnLeaveStay').click();
  assert.ok(dlg.open && !sb.document.getElementById('dlgConfirmLeaveSet'), 'Stay must dismiss confirmation and keep dialog open');

  // Confirm closes dialog cleanly
  dlg.querySelectorAll('button').find(b => b.textContent === '× とじる').click();
  sb.document.getElementById('dlgConfirmLeaveSet').querySelector('#btnLeaveConfirm').click();
  assert.ok(!dlg.open, 'Confirm leave must close PictureVocab dialog');
}

// 4. VocabSprint (スピード4択): Q1 (ans===0) and mid-set (ans>0) must show leave confirmation inside <dialog>, never exit silently
{
  const sb = makeSandbox();
  const samplePool = Array.from({ length: 30 }, (_, i) => ({
    en: 'word' + i,
    ja: '意味' + i,
    grade: '5',
    ex: 'This is word' + i + '.',
    exJa: 'これは意味' + i + 'です。'
  }));
  sb.EigoFlowStudySuite = {
    buildVocabPool: () => samplePool,
    buildMikan4ChoiceRound: (pool, cur) => ({
      correctJa: cur.ja,
      options: [cur.ja, 'ダミー1', 'ダミー2', 'ダミー3']
    })
  };
  vm.runInNewContext(sprintSrc, sb, { filename: 'js/vocab/vocab-sprint.js' });

  const km = { fsrsCards: {}, dailyVocabHistory: {} };
  const ctx = {
    $: (id) => sb.document.getElementById(id),
    el: (tag, attrs, ...children) => {
      const n = sb.document.createElement(tag);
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
        if (typeof c === 'string' || typeof c === 'number') n.appendChild(sb.document.createTextNode(String(c)));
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

  // Case A: Q1 unanswered (ans===0) in readonly mode
  sb.__EIGO_FLOW_READONLY__ = true;
  sb.EigoFlowVocabSprint.openHighSpeedVocabSprint(ctx, '5', { autoStart: true });
  const dlg = sb.document.getElementById('p360VocabSprintDlg');
  assert.ok(dlg && dlg.open, 'VocabSprint dialog must open');
  const closeBtn = dlg.querySelectorAll('button').find(b => b.textContent.includes('とじる'));
  assert.ok(closeBtn, 'VocabSprint close button must exist on Q1');
  closeBtn.click();

  assert.ok(dlg.open, 'VocabSprint Q1 close must NOT exit silently without confirmation');
  const leaveRo = sb.document.getElementById('dlgConfirmLeaveSet');
  assert.ok(leaveRo, 'VocabSprint Q1 close must open #dlgConfirmLeaveSet');
  assert.equal(leaveRo.parentNode, dlg, 'VocabSprint leave confirm must be mounted inside open <dialog>');
  assert.ok(leaveRo.textContent.includes('確認モード') && leaveRo.textContent.includes('保存されず'), `Readonly sprint confirm must warn unsaved: ${leaveRo.textContent}`);

  // Stay keeps dialog open
  leaveRo.querySelector('#btnLeaveStay').click();
  assert.ok(dlg.open, 'Stay must keep VocabSprint dialog open');

  // Normal mode confirm closes cleanly
  sb.__EIGO_FLOW_READONLY__ = false;
  dlg.querySelectorAll('button').find(b => b.textContent.includes('とじる')).click();
  const leaveNorm = sb.document.getElementById('dlgConfirmLeaveSet');
  assert.ok(leaveNorm && leaveNorm.textContent.includes('保存されず'), `Normal Q1 sprint confirm must explain set status: ${leaveNorm?.textContent}`);
  leaveNorm.querySelector('#btnLeaveConfirm').click();
  assert.ok(!dlg.open, 'Confirm leave must close VocabSprint dialog');
}

console.log(`PASS phase-613-fix-196-vocab-close-confirm (${swV[1]})`);
