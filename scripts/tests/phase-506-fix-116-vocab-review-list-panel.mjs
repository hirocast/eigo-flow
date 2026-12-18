// Phase 506 (#116): Falling 4-choice "復習リストを見る" opens dedicated missed-words review panel
// instead of Growth Dashboard, displays missed & manually added words, and launches review on CTA click.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const vocabSrc = fs.readFileSync('js/vocab/study-vocab.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const elMock = (tag, attrs, ...children) => ({
  tag,
  attrs: attrs || {},
  children: children.flat().filter(c => c !== null && c !== undefined),
  remove() { this._removed = true; }
});
const flattenText = (node) => {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  return (node.children || []).map(flattenText).join(' ');
};
const findAll = (node, pred, out = []) => {
  if (!node || typeof node !== 'object') return out;
  if (pred(node)) out.push(node);
  for (const c of (node.children || [])) findAll(c, pred, out);
  return out;
};

let openedGrowth = 0;
let closedDlg = 0;
let mountedOnDlg = [];
const fakeDlg = {
  close() { closedDlg++; },
  appendChild(n) { mountedOnDlg.push(n); }
};
const sandbox = {
  window: null,
  globalThis: null,
  el: elMock,
  openGrowthHubView: () => { openedGrowth++; },
  sfx: { tap: () => {} },
  toast: () => {},
  p104RecordFsrs: () => {},
  document: {
    querySelectorAll: (sel) => (sel === 'dialog[open]' ? [fakeDlg] : []),
    getElementById: (id) => (id === 'p116VocabReviewPanel' ? mountedOnDlg[mountedOnDlg.length - 1] || null : null),
    body: { appendChild: () => {} }
  },
  setTimeout,
  clearTimeout
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(vocabSrc, sandbox);

const words = [
  { id: 'w1', en: 'pen', ja: 'ペン' },
  { id: 'w2', en: 'man', ja: '男性' },
  { id: 'w3', en: 'time', ja: '時間' },
  { id: 'w4', en: 'book', ja: '本' }
];
let startedWith = null;
const tree = sandbox.p546BuildVocabReviewList(words, ['w1', 'w2', 'w3'], {
  el: elMock,
  onReviewStart: (rw) => { startedWith = rw; }
});

const openBtn = findAll(tree, n => n.tag === 'button' && String(n.attrs.class || '').includes('p591-open-review-btn'))[0];
assert.ok(openBtn, 'open review list button must exist');

// 1. Click "復習リストを見る" -> opens panel on open dialog without closing dialog or jumping to Growth Hub
const panel = openBtn.attrs.onclick();
assert.equal(openedGrowth, 0, 'must not navigate to Growth Dashboard');
assert.equal(closedDlg, 0, 'must not close result dialog');
assert.equal(mountedOnDlg.length, 1, 'must mount panel inside open dialog');
const panelText = flattenText(panel);
assert.ok(panelText.includes('📋 復習リスト（3語）'), 'panel title must show missed word count');
assert.ok(panelText.includes('pen ＝ ペン') && panelText.includes('man ＝ 男性') && panelText.includes('time ＝ 時間'), 'all 3 missed words must be visible');
assert.ok(!panelText.includes('book ＝ 本'), 'unmissed word should not be in review list initially');

// 2. Click "🔁 この3語を復習する" -> triggers onReviewStart with the 3 missed words
const startBtn = findAll(panel, n => n.tag === 'button' && String(n.attrs.class || '').includes('p116-start-review-btn'))[0];
assert.ok(startBtn, 'start review CTA must exist when onReviewStart is provided');
startBtn.attrs.onclick();
assert.ok(Array.isArray(startedWith) && startedWith.length === 3, 'onReviewStart must receive 3 review words');
assert.deepEqual(startedWith.map(w => w.en), ['pen', 'man', 'time']);

// 3. Version parity >= 448
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 448 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-506-fix-116-vocab-review-list-panel (v${swVer})`);
