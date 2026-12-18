import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: '',
    className: '',
    hidden: false,
    disabled: false,
    value: '',
    textContent: '',
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) {
      this._innerHTML = String(v ?? '');
      if (!this._innerHTML) { this.children = []; this.textContent = ''; }
    },
    style: {},
    attrs: {},
    dataset: {},
    children: [],
    parentNode: null,
    _listeners: {},
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    focus() {},
    setAttribute(k, v) { this.attrs[k] = v; if (k === 'id') this.id = v; this[k] = v; },
    addEventListener(ev, fn) { (this._listeners[ev] ||= []).push(fn); },
    dispatch(ev, arg) { (this._listeners[ev] || []).forEach(fn => fn(arg)); },
    appendChild(c) { if (c && typeof c === 'object') { c.parentNode = this; this.children.push(c); } return c; },
    append(...cs) { cs.forEach(c => { if (typeof c === 'string') this.textContent += c; else if (c) this.appendChild(c); }); },
    replaceChildren(...cs) { this.children = []; this.textContent = ''; this.append(...cs); },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(x => x !== this); this.parentNode = null; },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    querySelectorAll(sel) {
      const out = [];
      const match = (n) => {
        if (!n || typeof n !== 'object') return false;
        if (sel.startsWith('[')) {
          const k = sel.slice(1, -1);
          return n.attrs && Object.prototype.hasOwnProperty.call(n.attrs, k);
        }
        if (sel.startsWith('.')) return String(n.className || '').split(/\s+/).includes(sel.slice(1));
        if (sel.startsWith('#')) return n.id === sel.slice(1);
        return n.tagName === sel.toUpperCase();
      };
      const walk = (n) => {
        for (const c of (n.children || [])) {
          if (match(c)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    },
    click() {
      if (typeof this.onclick === 'function') this.onclick();
      (this._listeners.click || []).forEach(fn => fn());
    }
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      node.attrs[k] = v;
      if (k === 'class') node.className = v;
      else if (k === 'style' && typeof v === 'string') node.style.cssText = v;
      else if (k === 'hidden') node.hidden = !!v;
      else if (k === 'id') node.id = v;
      else node[k] = v;
    }
  }
  children.flat().forEach(c => {
    if (typeof c === 'string' || typeof c === 'number') node.textContent += String(c);
    else if (c && typeof c === 'object') node.appendChild(c);
  });
  return node;
}

function collectText(node) {
  if (!node) return '';
  return String(node.textContent || '') + (node.children || []).map(collectText).join(' ');
}

// =========================================================================
// 1. #635 & #636: Grammar image explanation (comparison & others) puts
//    concrete forms first and eliminates unclear phrasing "2つの比較級".
// =========================================================================
{
  const sb = { window: null, console };
  sb.window = sb;
  vm.runInNewContext(fs.readFileSync('js/data/core-logic-data.js', 'utf8'), sb, { filename: 'js/data/core-logic-data.js' });
  vm.runInNewContext(fs.readFileSync('js/vocab/core-logic.js', 'utf8'), sb, { filename: 'js/vocab/core-logic.js' });
  const CL = sb.EIGO_FLOW_CORE_LOGIC;
  const comp = CL.GRAMMAR_CORES.find(x => x.id === 'comparison');
  assert.ok(comp, '#635: comparison entry must exist');
  assert.ok(!comp.core.includes('同じ天秤の上'), '#635: comparison core must not lead with obscure metaphor');
  assert.ok(comp.core.includes('as 〜 as') && comp.core.includes('-er') && comp.core.includes('-est'), '#635: comparison core must lead with concrete forms');
  const compQs = CL.CORE_QUIZZES.comparison;
  assert.ok(Array.isArray(compQs) && compQs.length >= 3, '#636: comparison quizzes must exist');
  compQs.forEach(q => {
    assert.ok(!String(q.why || '').includes('2つの比較級'), '#636: must not contain confusing phrase "2つの比較級"');
  });
  assert.ok(compQs[1].why.includes('2つを比べるときに使う比較級'), '#636: Q2 explanation must clearly explain 2-item comparison');
}

// =========================================================================
// 2. #643: Writing Bridge has NO instant green/red coloring while typing;
//    judges only on submit button and supports "分からない" (records wrong).
// =========================================================================
{
  const body = makeEl('body');
  const byId = {};
  const fsrsCalls = [];
  const ctx = vm.createContext({
    window: null,
    document: {
      body,
      getElementById: (id) => byId[id] || body.querySelector('#' + id),
      createElement: (t) => makeEl(t)
    },
    setTimeout: () => 0,
    console
  });
  ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync('js/core/study-bridge.js', 'utf8'), ctx, { filename: 'js/core/study-bridge.js' });
  const WB = ctx.EigoFlowStudySuite;
  WB.openWritingBridgeModal({
    $: (id) => byId[id] || body.querySelector('#' + id),
    el: makeEl,
    sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    saveData: () => {},
    p104RecordFsrs: (id, isOk) => fsrsCalls.push({ id, isOk })
  });
  const dlg = body.querySelector('#p133WritingBridgeDlg');
  assert.ok(dlg, '#643: writing bridge dialog should open');
  const inputs = dlg.querySelectorAll('input');
  assert.ok(inputs.length >= 1, '#643: writing bridge should render blank inputs');
  const submitBtn = dlg.querySelectorAll('[data-bridge-submit]')[0];
  const giveUpBtn = dlg.querySelectorAll('[data-bridge-giveup]')[0];
  assert.ok(submitBtn, '#643: submit button must exist');
  assert.ok(giveUpBtn, '#643: give-up ("分からない") button must exist');

  // Typing wrong value must NOT turn input red/green before clicking submit
  inputs[0].value = 'zzzz_wrong';
  inputs[0].dispatch('input');
  assert.notEqual(inputs[0].style.borderColor, '#f43f5e', '#643: typing must not turn border red before submit');
  assert.notEqual(inputs[0].style.borderColor, '#10b981', '#643: typing must not turn border green before submit');
  assert.equal(fsrsCalls.length, 0, '#643: typing must not record FSRS before submit');

  // Clicking submit judges and records FSRS false
  submitBtn.click();
  assert.equal(inputs[0].style.borderColor, '#f43f5e', '#643: wrong input turns red AFTER clicking submit');
  assert.equal(fsrsCalls.length, 1, '#643: submit must record understanding history');
  assert.equal(fsrsCalls[0].isOk, false, '#643: wrong submit records isOk=false');

  // Clicking "分からない" reveals answer and shows next button
  giveUpBtn.click();
  assert.ok(inputs[0].value && inputs[0].value !== 'zzzz_wrong', '#643: give-up fills in the correct answer');
  const nextBtn = dlg.querySelectorAll('button').find(b => b.textContent.includes('次の型へ') || b.textContent.includes('結果を見る'));
  assert.ok(nextBtn && nextBtn.style.display !== 'none', '#643: next button must appear after give-up');
}

// =========================================================================
// 3. #637: Core-logic 3-question quiz must NOT count +1 print or offer
//    "次のシートへ" on 2/3; must force retrying missed item first, then clear.
// =========================================================================
{
  const body = makeEl('body');
  const byId = {};
  let printDoneCount = 0;
  const ks = { targetGrade: '3' };
  const ctx = vm.createContext({
    window: null,
    document: {
      body,
      getElementById: (id) => byId[id] || body.querySelector('#' + id),
      createElement: (t) => makeEl(t),
      querySelectorAll: () => []
    },
    console
  });
  ctx.window = ctx;
  ctx.window.__eigoFlowRecordDailyPrintDone = () => { printDoneCount++; };
  vm.runInNewContext(fs.readFileSync('js/data/core-logic-data.js', 'utf8'), ctx, { filename: 'js/data/core-logic-data.js' });
  vm.runInNewContext(fs.readFileSync('js/vocab/core-logic.js', 'utf8'), ctx, { filename: 'js/vocab/core-logic.js' });
  vm.runInNewContext((fs.readFileSync('js/home/app-core-modals.js', 'utf8') + '\n' + fs.readFileSync('js/home/core-logic-modal.js', 'utf8')), ctx, { filename: 'js/home/app-core-modals.js' });
  const mod = ctx.EigoFlowCoreModals.create({
    $: (id) => byId[id] || body.querySelector('#' + id),
    el: makeEl,
    kmState: () => ks,
    saveData: () => {},
    getLocalDateStr: () => '2026-12-18',
    sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    toast: () => {},
    renderHome: () => {},
    p90ShuffleChoiceItem: (x) => x
  });
  mod.p107OpenCoreLogicModal('grammar', 'comparison');
  const dlg = body.querySelector('#p107CoreLogicDlg');
  const startBtn = dlg.querySelectorAll('button').find(b => b.textContent.includes('即3問') || b.textContent.includes('クイズ'));
  assert.ok(startBtn, '#637: start quiz button must exist');
  startBtn.click();

  const qs = ctx.EIGO_FLOW_CORE_LOGIC.CORE_QUIZZES.comparison;
  const correctTexts = qs.map(q => q.opts[q.ans]);
  let missedCorrectText = '';
  // Answer Q1 correct, Q2 wrong, Q3 correct -> 2/3
  for (let i = 0; i < 3; i++) {
    const choiceBtns = dlg.querySelectorAll('button').filter(b => /^[1-4]\.\s/.test(b.textContent));
    const okBtn = choiceBtns.find(b => correctTexts.some(ct => b.textContent.includes(ct)));
    const ngBtn = choiceBtns.find(b => b !== okBtn);
    if (i === 1) {
      missedCorrectText = okBtn.textContent.replace(/^[1-4]\.\s*/, '');
      ngBtn.click();
    } else {
      okBtn.click();
    }
    const nextBtn = dlg.querySelectorAll('button').find(b => b.textContent.includes('次の問題へ') || b.textContent.includes('結果を見る'));
    nextBtn.click();
  }
  assert.equal(printDoneCount, 0, '#637: 2/3 must NOT record +1 daily print');
  assert.equal(dlg.querySelectorAll('[data-quiz-primary-cta]').find(b => b.attrs['data-quiz-primary-cta'] === 'next'), undefined, '#637: 2/3 must NOT show 次のシートへ CTA');
  const retryMissedBtn = dlg.querySelectorAll('[data-quiz-retry-missed]')[0];
  assert.ok(retryMissedBtn && retryMissedBtn.textContent.includes('間違えた1問'), '#637: 2/3 must prompt retrying the 1 missed question');

  // Retry the 1 missed question and answer it correctly -> clears & records +1 print & shows 次のシートへ
  retryMissedBtn.click();
  const retryChoices = dlg.querySelectorAll('button').filter(b => /^[1-4]\.\s/.test(b.textContent));
  const retryOkBtn = retryChoices.find(b => b.textContent.includes(missedCorrectText));
  assert.ok(retryOkBtn, '#637: retry round must present the missed question');
  retryOkBtn.click();
  const finishRetryBtn = dlg.querySelectorAll('button').find(b => b.textContent.includes('結果を見る'));
  finishRetryBtn.click();
  assert.equal(printDoneCount, 1, '#637: fixing missed question must now record +1 daily print');
  const nextSheetBtn = dlg.querySelectorAll('[data-quiz-primary-cta]').find(b => b.attrs['data-quiz-primary-cta'] === 'next');
  assert.ok(nextSheetBtn, '#637: 次のシートへ CTA must appear after all missed items are fixed');
  assert.ok(collectText(dlg).includes('今日のプリント +1枚完了'), '#637: +1 print completion note must appear after full clear');
}

console.log('phase-382-writing-submit-grammar-retry: PASS');
