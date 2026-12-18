import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

// 1. Version parity >= v180
const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 180, `Expected sw.js version >= 180, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) must match`);

function makeEl(tag, attrs, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    attrs: {},
    children: [],
    style: {},
    textContent: '',
    _innerHTML: '',
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) { this._innerHTML = String(v || ''); if (!this._innerHTML) { this.children = []; this.textContent = ''; } },
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    appendChild(c) {
      if (c == null) return c;
      if (typeof c === 'string' || typeof c === 'number') this.textContent += String(c);
      else this.children.push(c);
      return c;
    },
    replaceChildren(...xs) { this.children = []; this.textContent = ''; xs.forEach(x => this.appendChild(x)); },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (sel === 'button' && n.tagName === 'BUTTON') out.push(n);
        else if (sel.startsWith('[') && sel.endsWith(']')) {
          const attr = sel.slice(1, -1);
          if (n.attrs && attr in n.attrs) out.push(n);
        } else if (sel.startsWith('#') && n.id === sel.slice(1)) out.push(n);
        (n.children || []).forEach(walk);
      };
      walk(this);
      return out;
    },
    scrollIntoView() {},
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      node.attrs[k] = v;
      if (k === 'id') node.id = v;
      else if (k === 'class') node.className = v;
      else if (k === 'style') node.style.cssText = v;
      else node[k] = v;
    }
  }
  children.flat().forEach(c => { if (c != null) node.appendChild(c); });
  return node;
}

function collectText(node) {
  let t = node.textContent || '';
  for (const ch of (node.children || [])) t += ' ' + collectText(ch);
  return t;
}

const domById = {};
const bodyChildren = [];
const sandbox = {
  window: {},
  document: {
    getElementById: (id) => domById[id] || null,
    body: {
      appendChild(n) {
        bodyChildren.push(n);
        if (n.id) domById[n.id] = n;
        return n;
      }
    },
    querySelectorAll: () => [],
  },
  console, Date, Math, Set, Array, Object, String, Number, JSON,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('js/data/core-logic-data.js'), sandbox);
vm.runInContext(read('js/vocab/core-logic.js'), sandbox);
vm.runInContext((read('js/home/app-core-modals.js') + '\n' + read('js/home/core-logic-modal.js')), sandbox);

const kmStore = {
  targetGrade: '3',
  coreQuizCleared: {},
  coreQuizSeen: {},
};

const app = {
  DATA: { kumon: kmStore, settings: {} },
  $: (id) => domById[id] || null,
  el: makeEl,
  kmState: () => kmStore,
  getLocalDateStr: () => '2026-12-16',
  saveData: () => {},
  sfx: { tap() {}, ok() {}, ng() {} },
  soundAllowed: () => false,
  speakNow: () => {},
  toast: () => {},
  renderHome: () => {},
  p90ShuffleChoiceItem: (q) => q,
  wrapFn() {},
};

const mod = sandbox.window.EigoFlowCoreModals.create(app);
mod.p107OpenCoreLogicModal('grammar');
const dlg = domById['p107CoreLogicDlg'];
assert.ok(dlg, 'p107CoreLogicDlg must be created');

// Start quiz on today's grammar item
const startBtn = dlg.querySelectorAll('button').find(b => b.textContent.includes('理解チェック') || b.textContent.includes('理由確認クイズ'));
assert.ok(startBtn, 'Start quiz button must exist');
startBtn.onclick();

// Verify 説明を読み直す button exists during quiz
assert.ok(dlg.querySelectorAll('[data-quiz-back-guide]').length === 1, 'Quiz screen must have 説明を読み直す button');

// Answer 2 correct, 1 wrong -> 2/3 result
for (let qIdx = 0; qIdx < 3; qIdx++) {
  const choiceBtns = dlg.querySelectorAll('button').filter(b => /^[1-4]\.\s/.test(b.textContent));
  assert.ok(choiceBtns.length >= 2, `Expected choices on Q${qIdx + 1}`);
  // Q1 & Q2: pick index 0 (correct since p90ShuffleChoiceItem is identity); Q3: pick index 1 (wrong)
  choiceBtns[qIdx < 2 ? 0 : 1].onclick();
  const nextBtn = dlg.querySelectorAll('button').find(b => b.textContent.includes('次の問題へ') || b.textContent.includes('結果を見る'));
  assert.ok(nextBtn, `Next/Result button must exist after answering Q${qIdx + 1}`);
  nextBtn.onclick();
}

// Check 2/3 result screen (#241 + #637: must require fixing missed question before next sheet)
const resTxt = collectText(dlg);
assert.ok(resTxt.includes('2 / 3 問正解'), `Expected 2/3 result text: ${resTxt}`);
assert.ok(resTxt.includes('クリア条件：全3問正解'), `Expected clear condition in result: ${resTxt}`);
const retryMissed = dlg.querySelectorAll('[data-quiz-retry-missed]')[0];
assert.ok(retryMissed, '#637: Primary CTA on 2/3 must require retrying the 1 missed question');
const primaryNext = dlg.querySelectorAll('[data-quiz-primary-cta]').find(b => b.attrs['data-quiz-primary-cta'] === 'next');
assert.equal(primaryNext, undefined, '#637: Next-sheet CTA must NOT appear on 2/3 before fixing missed items');
assert.ok(dlg.querySelectorAll('[data-quiz-retry-btn]').length === 1, 'Full retry button must exist on 2/3');
assert.ok(dlg.querySelectorAll('[data-quiz-review-btn]').length === 1, 'Review explanation button must exist on 2/3');
const secHome = dlg.querySelectorAll('[data-quiz-secondary-home]')[0];
assert.ok(secHome && secHome.textContent.includes('ホームへ戻る'), 'Secondary home button must name destination');

// Reopen modal: must NOT revert to 未挑戦, must show 前回 2/3 & clear condition
mod.p107OpenCoreLogicModal('grammar');
const reopenTxt = collectText(dlg);
assert.ok(reopenTxt.includes('前回 2/3問'), `Reopening must show 前回 2/3問: ${reopenTxt}`);
assert.ok(!reopenTxt.includes('3問クイズ未挑戦'), `Reopening must NOT revert to 未挑戦: ${reopenTxt}`);
assert.ok(!reopenTxt.includes('未確認の'), `Reopening must NOT revert to 未確認: ${reopenTxt}`);
assert.ok(reopenTxt.includes('全問正解でクリア'), `Reopening must show clear condition: ${reopenTxt}`);

// Click ほかの文法一覧を見る -> compact list with today's item first
const listBtn = dlg.querySelectorAll('button').find(b => b.id === 'btnShowAllGrammarCores');
assert.ok(listBtn, 'btnShowAllGrammarCores must exist');
listBtn.onclick();
const rows = dlg.querySelectorAll('[data-grammar-list-id]');
assert.equal(rows.length, sandbox.window.EIGO_FLOW_CORE_LOGIC.GRAMMAR_CORES.length, 'Compact list must list all grammar cores');
assert.ok(collectText(rows[0]).includes('🎯 今日：'), `Today item must be first in compact list: ${collectText(rows[0])}`);
assert.ok(collectText(rows[0]).includes('前回 2/3'), `Today item in compact list must show 前回 2/3: ${collectText(rows[0])}`);
// Clicking a row opens that single item's explanation card
rows[1].onclick();
assert.ok(dlg.querySelectorAll('[data-grammar-list-id]').length === 0, 'Clicking a compact list row must open the single item view');

console.log('PASS: phase-226-grammar-quiz-issue241');
