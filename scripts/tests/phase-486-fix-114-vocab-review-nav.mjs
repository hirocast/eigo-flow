import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const vocabSrc = fs.readFileSync('js/vocab/study-vocab.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');

// 1. js/app.js must expose window.openGrowthHubView
assert.match(appSrc, /window\.openGrowthHubView\s*=\s*openGrowthHubView;/, 'js/app.js must expose window.openGrowthHubView');

// 2. Behavioral test: clicking '📋 復習リストを見る' opens dedicated vocab review panel (#p116VocabReviewPanel) with missed words
const elMock = (tag, attrs, ...children) => ({
  tag,
  attrs: attrs || {},
  children: children.flat().filter(c => c !== null && c !== undefined)
});
let openedGrowth = 0;
let appended = [];
const sandbox = {
  window: null,
  globalThis: null,
  el: elMock,
  openGrowthHubView: () => { openedGrowth++; },
  sfx: { tap: () => {} },
  document: {
    querySelectorAll: () => [],
    getElementById: () => null,
    body: { appendChild: (n) => { appended.push(n); } }
  },
  setTimeout,
  clearTimeout
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(vocabSrc, sandbox);

const buildFn = sandbox.p546BuildVocabReviewList;
assert.ok(typeof buildFn === 'function', 'p546BuildVocabReviewList must be exported');

const tree = buildFn(
  [{ id: 'v1', en: 'apple', ja: 'りんご' }],
  ['v1'],
  { el: elMock }
);
assert.ok(tree, 'review list tree must render');

function findBtn(node) {
  if (!node || typeof node !== 'object') return null;
  if (node.tag === 'button' && String((node.attrs && node.attrs.class) || '').includes('p591-open-review-btn')) return node;
  for (const c of (node.children || [])) {
    const r = findBtn(c);
    if (r) return r;
  }
  return null;
}
const reviewBtn = findBtn(tree);
assert.ok(reviewBtn && typeof reviewBtn.attrs.onclick === 'function', 'p591-open-review-btn must have onclick handler');
reviewBtn.attrs.onclick();
assert.equal(openedGrowth, 0, '#116: must NOT jump to Growth Dashboard');
assert.equal(appended.length, 1, 'must mount vocab review panel');
assert.equal(appended[0].attrs.id, 'p116VocabReviewPanel', 'must mount #p116VocabReviewPanel');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 448 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-486-fix-114-vocab-review-nav (v${swVer})`);
