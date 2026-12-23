// Phase 733 regression test:
// 1. Grammar guide SVG wrapper must not clamp to max-width:360px / fixed height=118; CSS scales up to 820px.
// 2. Grammar guide bottom actions must render in step order (② 理解確認 -> ③ 実戦確認).
// 3. When ② is uncleared (fresh or 2/3), ② is primary (green) and ③ is secondary; once ② is cleared, ③ becomes primary.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const coreLogicJs = fs.readFileSync('js/vocab/core-logic.js', 'utf8');
const coreDataJs = fs.readFileSync('js/data/core-logic-data.js', 'utf8');
const modalJs = fs.readFileSync('js/home/core-logic-modal.js', 'utf8');
const coreModalsJs = fs.readFileSync('js/home/app-core-modals.js', 'utf8');
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');

const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 658, 'sw/app versions must match and be >= v658');
const pairBytes = Buffer.byteLength(modalJs, 'utf8') + Buffer.byteLength(coreModalsJs, 'utf8');
assert.ok(pairBytes < 81920, `app-core-modals + core-logic-modal must stay < 81920B, got ${pairBytes}`);

// 1. Verify SVG hydration produces full-width auto-height SVG without inline 360px cap
const sbData = { window: null, Object, Array, String, Number, Boolean };
sbData.window = sbData;
vm.createContext(sbData);
vm.runInContext(coreDataJs, sbData);
vm.runInContext(coreLogicJs, sbData);
const articles = sbData.EIGO_FLOW_CORE_LOGIC.GRAMMAR_CORES.find(x => x.id === 'articles');
assert.ok(articles && articles.svg, 'articles grammar core must have hydrated SVG');
assert.ok(!articles.svg.includes('max-width:360px'), 'SVG must not have inline max-width:360px');
assert.ok(!articles.svg.includes('height="118"'), 'SVG must not have fixed height="118"');
assert.ok(uxCss.includes('max-width: 820px !important') && uxCss.includes('height: auto !important'), 'CSS must scale .p729-svg-box > svg up to 820px');

// 2. Verify DOM order (② before ③) and primary emphasis in 2/3 (uncleared) vs 3/3 (cleared) states
function makeNode(tag, attrs = {}, ...kids) {
  const n = {
    tagName: String(tag).toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    attrs,
    style: { cssText: attrs.style || '' },
    children: [],
    textContent: '',
    innerHTML: '',
    onclick: attrs.onclick || null,
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    append(...items) {
      for (const it of items.flat()) {
        if (it == null || it === false) continue;
        if (typeof it === 'string' || typeof it === 'number') this.textContent += String(it);
        else this.appendChild(it);
      }
    },
    appendChild(c) {
      if (c == null || c === false) return c;
      if (typeof c === 'string' || typeof c === 'number') { this.textContent += String(c); return c; }
      this.children.push(c);
      return c;
    },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (node) => {
        if (!node || typeof node !== 'object') return;
        if (cls && node.className && node.className.split(/\s+/).includes(cls)) out.push(node);
        for (const c of node.children || []) walk(c);
      };
      walk(this);
      return out;
    }
  };
  n.append(...kids);
  return n;
}

function renderArticlesCard({ cleared, lastOk }) {
  const body = makeNode('body');
  const dlg = makeNode('dialog', { id: 'p107CoreLogicDlg' });
  body.appendChild(dlg);
  const km = {
    coreQuizCleared: cleared ? { articles: true } : {},
    coreQuizScores: lastOk != null ? { articles: { lastOk, total: 3, best: lastOk } } : {},
    corePracticeCleared: {}
  };
  const sb = {
    window: null,
    document: { body, getElementById: (id) => (id === 'p107CoreLogicDlg' ? dlg : null), addEventListener() {} },
    EIGO_FLOW_CORE_LOGIC: sbData.EIGO_FLOW_CORE_LOGIC,
    console, Date, Math, Object, Array, String, Number, Boolean, setTimeout
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(modalJs, sb);
  const ctx = {
    $: (id) => (id === 'p107CoreLogicDlg' ? dlg : null),
    el: (tag, attrs, ...kids) => makeNode(tag, attrs || {}, ...kids),
    sfx: { tap() {}, ok() {}, ng() {} },
    toast() {},
    kmState: () => km,
    kmGetCurrentGrade: () => '5',
    saveData() {},
    soundAllowed: () => false,
    speakNow() {},
    renderFocusHome() {}
  };
  const deps = {
    lastQuizAnsSeqByTheme: {},
    recordCoreQuizSeen() {},
    shuffleCoreQuizSet: x => x,
    pickTodayGrammarCore: (cl) => ({ item: cl.GRAMMAR_CORES.find(x => x.id === 'articles') || cl.GRAMMAR_CORES[0], idx: 0, total: cl.GRAMMAR_CORES.length })
  };
  const api = sb.EigoFlowCoreLogicModal.create(ctx, deps);
  api.p107OpenCoreLogicModal('grammar', { focusId: 'articles' });
  const acts = dlg.querySelectorAll('.p703-guide-acts')[0];
  assert.ok(acts && acts.children.length === 2, 'Must render 2 action buttons in .p703-guide-acts');
  return acts.children;
}

// Case A: Partial 2/3 (uncleared) -> ② first & primary, ③ second & secondary
const [btn2A, btn3A] = renderArticlesCard({ cleared: false, lastOk: 2 });
assert.ok(btn2A.textContent.includes('② 理解確認') && btn2A.textContent.includes('前回 2/3'), 'First button must be ② 理解確認 (前回 2/3)');
assert.ok(btn3A.textContent.includes('③ 実戦確認'), 'Second button must be ③ 実戦確認');
assert.ok(btn2A.className.includes('p703-guide-pri2'), '② must be primary when uncleared (2/3)');
assert.ok(btn3A.className.includes(' sub') && !btn3A.className.includes('p699-guide-primary-pr'), '③ must be secondary when ② is uncleared');

// Case B: Cleared 3/3 -> ② still first (demoted soft), ③ second (promoted primary)
const [btn2B, btn3B] = renderArticlesCard({ cleared: true, lastOk: 3 });
assert.ok(btn2B.textContent.includes('② 理解確認'), 'First button stays ② 理解確認 in step order');
assert.ok(btn3B.textContent.includes('③ 実戦確認'), 'Second button stays ③ 実戦確認 in step order');
assert.ok(btn2B.className.includes('p699-guide-retry-sub') && !btn2B.className.includes('p703-guide-pri2'), '② is demoted after clearing');
assert.ok(btn3B.className.includes('p699-guide-primary-pr'), '③ becomes primary once ② is cleared');

console.log(`PASS: phase-733-grammar-guide-order-and-svg-width (pair=${pairBytes}B)`);
