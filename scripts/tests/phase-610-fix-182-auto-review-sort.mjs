// Phase 610 (#182) behavior regression test:
// 1) Result-screen word list removes manual "📌 復習リストに入れる" buttons from rows and shows auto-sort status badges ("🔁 自動で復習へ" / "✅ 定着OK")
// 2) Missed words are automatically queued in the "📋 復習リストを見る" panel
// 3) Users can optionally dismiss a word inside the "📋 復習リストを見る" panel via "解除"
// 4) sw.js and js/app.js versions match and >= 548

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. Version sync check
{
  const swVer = Number((loadSrc('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
  const appVer = Number((loadSrc('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
  assert.ok(swVer >= 548 && swVer === appVer, `version parity >= 548: sw=${swVer}, app=${appVer}`);
}

// 2. Minimal fake DOM + VM execution of p546BuildVocabReviewList
function makeEl(tag, attrs, ...kids) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: '',
    attrs: {},
    children: [],
    parentNode: null,
    _text: '',
    appendChild(c) { if (c) { c.parentNode = this; this.children.push(c); } return c; },
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); },
    get textContent() { return this._text + this.children.map(c => (typeof c === 'string' ? c : c.textContent)).join(''); },
    set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n === 'string') return;
        if (sel.startsWith('.') && String(n.className || '').split(/\s+/).includes(sel.slice(1))) out.push(n);
        else if (n.tagName && n.tagName.toLowerCase() === sel.toLowerCase()) out.push(n);
        (n.children || []).forEach(walk);
      };
      walk(this);
      return out;
    },
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  };
  if (attrs && typeof attrs === 'object') {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = String(v);
      else if (k === 'onclick' && typeof v === 'function') node.onclick = v;
      else node.attrs[k] = String(v);
    }
  }
  for (const ch of kids) {
    if (ch == null || ch === false) continue;
    if (typeof ch === 'string' || typeof ch === 'number') node.children.push(String(ch));
    else node.appendChild(ch);
  }
  return node;
}

{
  const body = makeEl('body');
  const sandbox = {
    document: {
      body,
      getElementById: () => null,
      querySelectorAll: () => [],
      createElement: (t) => makeEl(t)
    },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(loadSrc('js/vocab/study-vocab.js'), sandbox, { filename: 'js/vocab/study-vocab.js' });

  const words = [
    { id: 'spell:library', en: 'library', ja: '図書館', ex: 'I study at the library.' },
    { id: 'spell:museum', en: 'museum', ja: '博物館', ex: 'We visited the museum.' }
  ];
  const listEl = sandbox.p546BuildVocabReviewList(words, ['spell:library'], { el: makeEl, soundAllowed: () => false });

  // Result-screen rows have ZERO manual "復習リストに入れる" buttons, and show auto-sort badges
  const rowManualBtns = listEl.querySelectorAll('.p546-mark-weak-btn');
  assert.equal(rowManualBtns.length, 0, 'result-screen rows must not show manual add-to-review buttons');
  const badges = listEl.querySelectorAll('.p610-auto-review-badge');
  assert.equal(badges.length, 2, 'each word row shows auto-sort status badge');
  assert.equal(badges[0].textContent, '🔁 自動で復習へ', 'missed word shows auto-queued badge');
  assert.equal(badges[1].textContent, '✅ 定着OK', 'correct word shows mastered badge');

  // Open "復習リストを見る" panel -> missed word auto-queued, user can optionally dismiss it
  const openBtn = listEl.querySelector('.p591-open-review-btn');
  assert.ok(openBtn, 'review list modal trigger exists');
  openBtn.onclick();
  const panel = sandbox.__p116LastReviewPanel;
  assert.ok(panel, 'review list panel opened');
  assert.ok(panel.textContent.includes('library'), 'missed word auto-queued in review panel');
  const dismissBtn = panel.querySelector('.p610-dismiss-review-btn');
  assert.ok(dismissBtn, 'optional dismiss button exists inside review panel');
  dismissBtn.onclick();
  const panelAfter = sandbox.__p116LastReviewPanel;
  assert.ok(panelAfter.textContent.includes('復習リスト（0語）'), `dismiss removes word from review panel: ${panelAfter.textContent}`);
}

console.log('PASS: phase-610-fix-182-auto-review-sort');
