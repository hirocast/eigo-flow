import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const vocabSrc = fs.readFileSync('js/vocab/study-vocab.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');

// 1. js/app.js must expose window.openGrowthHubView
assert.match(appSrc, /window\.openGrowthHubView\s*=\s*openGrowthHubView;/, 'js/app.js must expose window.openGrowthHubView');

// 2. Behavioral test: clicking '📋 復習リストを見る' in p546BuildVocabReviewList invokes openGrowthHubView (not silently closing to home)
const elMock = (tag, attrs, ...children) => ({
  tag,
  attrs: attrs || {},
  children: children.flat().filter(c => c !== null && c !== undefined)
});
let openedGrowth = 0;
let closedDialogs = 0;
let removedBackdrops = 0;
const sandbox = {
  window: null,
  globalThis: null,
  el: elMock,
  openGrowthHubView: () => { openedGrowth++; },
  sfx: { tap: () => {} },
  document: {
    querySelectorAll: (sel) => {
      if (sel === 'dialog[open]') return [{ close: () => { closedDialogs++; } }];
      if (sel === '.p35-modal-backdrop') return [{ remove: () => { removedBackdrops++; } }];
      return [];
    },
    getElementById: () => null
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
assert.equal(closedDialogs, 1, 'must close open modal dialog');
assert.equal(removedBackdrops, 1, 'must remove modal backdrop');
assert.equal(openedGrowth, 1, 'must navigate to review/growth hub via openGrowthHubView');

// 3. Version parity
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 428 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-486-fix-114-vocab-review-nav (v${swVer})`);
