import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const promoSrc = fs.readFileSync('js/step/step-promotion.js', 'utf8');
const numSrc = fs.readFileSync('js/home/numeric-display-unify.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 605, `version must be >= 605, got ${swVer}`);

// 1. Both Home growth <details> entry summaries include 「成長」
assert.ok(promoSrc.includes("📈 成長を見る・くわしい学習データ・個別メニューを見る（復習・多読・図鑑・ペース）"), 'step-promotion.js Home details summary must lead with 成長を見る');
assert.ok(promoSrc.includes("p674-growth-lead") && promoSrc.includes("あなたの成長（できるようになったこと・積み上げ）"), 'expanded Home details must show clear 成長 lead heading');
assert.ok(numSrc.includes("📈 成長を見る（できるようになったこと・級別カバー率・学習ツール）"), 'fallback p438-home-details summary must also include 成長を見る');

// 2. Behavioral DOM check on numeric-display-unify compactHomeLayout
function makeNode(tag) {
  const n = {
    tagName: String(tag || 'div').toUpperCase(),
    className: '',
    textContent: '',
    style: {},
    children: [],
    classList: {
      contains(c) { return String(n.className).split(/\s+/).includes(c); }
    },
    appendChild(c) { if (c) n.children.push(c); return c; },
    querySelector(sel) {
      if (sel === 'details.p138-home-details') return n.children.find(c => c.className.includes('p138-home-details')) || null;
      if (sel === '.p438-home-details') return n.children.find(c => c.className.includes('p438-home-details')) || null;
      if (sel === '.p438-home-details-body') return n.children.find(c => c.className.includes('p438-home-details-body')) || null;
      return null;
    }
  };
  return n;
}
const card = makeNode('div');
card.className = 'p67-growth-card';
const child = makeNode('div');
child.textContent = '積み上げ';
card.appendChild(child);
const doc = {
  querySelector: (s) => (s === '#viewHome .p67-growth-card' ? card : null),
  createElement: (t) => makeNode(t)
};
const sb = { window: {}, document: doc, Array, String, Object, RegExp, Math };
sb.window = sb;
vm.runInNewContext(numSrc, sb);
if (sb.EigoFlowNumericUnify && typeof sb.EigoFlowNumericUnify.compactHomeLayout === 'function') {
  sb.EigoFlowNumericUnify.compactHomeLayout(doc);
  const det = card.children.find(c => c.className.includes('p438-home-details'));
  assert.ok(det, 'fallback details must be created');
  const sum = det.children.find(c => c.tagName === 'SUMMARY');
  assert.ok(sum && sum.textContent.includes('成長'), 'fallback details summary must include 成長');
}

console.log('PASS phase-674-home-growth-entry-clarity');
