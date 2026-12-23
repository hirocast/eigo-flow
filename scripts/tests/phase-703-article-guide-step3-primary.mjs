import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const clData = fs.readFileSync('js/data/core-logic-data.js', 'utf8');
const clLogic = fs.readFileSync('js/vocab/core-logic.js', 'utf8');
const modalJs = fs.readFileSync('js/home/core-logic-modal.js', 'utf8');
const css = fs.readFileSync('css/ux-polish.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 631 && swV === appV, `sw/app version mismatch: sw=${swV} app=${appV}`);
assert.ok(css.includes('.p703-guide-acts') && css.includes('.p703-guide-pri2'), 'CSS classes must be defined');

function makeEl(tag, attrs, ...children) {
  attrs = attrs || {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    attrs,
    textContent: '',
    open: false,
    style: { cssText: attrs.style || '' },
    children: [],
    appendChild(c) { if (c != null) node.children.push(c); return c; },
    showModal() { node.open = true; },
    close() { node.open = false; },
    set innerHTML(v) { if (v === '') { node.children = []; node.textContent = ''; } },
    get innerHTML() { return ''; },
    querySelectorAll(sel) {
      const out = [];
      const attrM = sel.match(/^\[([^\]]+)\]$/);
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (typeof c === 'string') continue;
          if (attrM && c.attrs && attrM[1] in c.attrs) out.push(c);
          else if (cls && String(c.className || '').split(/\s+/).includes(cls)) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    }
  };
  for (const ch of children.flat()) {
    if (ch == null) continue;
    if (typeof ch === 'string' || typeof ch === 'number') node.textContent += String(ch);
    else node.children.push(ch);
  }
  return node;
}

const dlg = makeEl('dialog', { id: 'p107CoreLogicDlg' });
const ks = { coreLogicCleared: {}, coreQuizScores: { articles: { lastOk: 2, total: 3, best: 2 } }, corePracticeCleared: {} };
const box = {
  window: {},
  globalThis: {},
  document: { getElementById: (id) => (id === 'p107CoreLogicDlg' ? dlg : null), body: makeEl('body') },
  localStorage: { getItem: () => null, setItem() {} },
  Date, Math, Array, Object, String, Number, Boolean, RegExp, console
};
box.window = box;
box.globalThis = box;
vm.runInNewContext(clData + '\n' + clLogic + '\n' + modalJs, box);

const ctx = {
  el: makeEl,
  $: (id) => (id === 'p107CoreLogicDlg' ? dlg : null),
  sfx: { tap() {}, ok() {}, ng() {} },
  toast() {},
  soundAllowed: () => false,
  speakNow() {},
  saveData() {},
  kmState: () => ks,
  kmGetCurrentGrade: () => '5'
};

// Case 1: Attempted ② (2/3, not cleared) -> ③ 実戦確認 MUST be primary, もう1回 MUST be demoted secondary
const deps = { lastQuizAnsSeqByTheme: {}, recordCoreQuizSeen() {}, shuffleCoreQuizSet: x => x, pickTodayGrammarCore: (cl) => ({ item: cl.GRAMMAR_CORES.find(x => x.id === 'articles') || cl.GRAMMAR_CORES[0], idx: 0, total: cl.GRAMMAR_CORES.length }) };
const api = box.EigoFlowCoreLogicModal.create(ctx, deps);
api.p107OpenCoreLogicModal('grammar', { focusId: 'articles' });
const prBtn1 = dlg.querySelectorAll('[data-grammar-practice-btn]')[0];
const retryBtn1 = dlg.querySelectorAll('.p699-guide-retry-sub')[0];
const pri2After23 = dlg.querySelectorAll('.p703-guide-pri2')[0];
assert.ok(pri2After23 && pri2After23.textContent.includes('前回 2/3'), 'Step 2 must stay primary while uncleared (2/3)');
assert.ok(prBtn1 && prBtn1.className.includes(' sub') && !prBtn1.className.includes('p699-guide-primary-pr'), `Step 3 must stay secondary while Step 2 is uncleared, got: ${prBtn1 && prBtn1.className}`);

// Case 2: Truly fresh (no attempt yet) -> ② must be primary (p703-guide-pri2), ③ must be sub
delete ks.coreQuizScores.articles;
api.p107OpenCoreLogicModal('grammar', { focusId: 'articles' });
const prBtn2 = dlg.querySelectorAll('[data-grammar-practice-btn]')[0];
const pri2Btn = dlg.querySelectorAll('.p703-guide-pri2')[0];
assert.ok(prBtn2 && prBtn2.className.includes(' sub') && !prBtn2.className.includes('p699-guide-primary-pr'), 'Step 3 must be secondary before first attempt');
assert.ok(pri2Btn && pri2Btn.textContent.includes('理解チェック'), 'Step 2 must be primary before first attempt');

console.log('PASS: phase-703-article-guide-step3-primary');
