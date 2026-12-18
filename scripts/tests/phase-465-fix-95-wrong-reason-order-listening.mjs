import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const fbSrc = fs.readFileSync(new URL('../../js/core/answer-feedback.js', import.meta.url), 'utf8');
const dwSrc = fs.readFileSync(new URL('../../js/core/distractor-why.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 409, `version mismatch: sw=${swVer} app=${appVer}`);

function makeNode(cls, text = '') {
  const n = { className: cls, textContent: text, hidden: false, style: {}, dataset: {}, children: [], parentNode: null };
  n.appendChild = (c) => { c.parentNode = n; n.children.push(c); return c; };
  n.insertBefore = (c, ref) => {
    const oldIdx = n.children.indexOf(c);
    if (oldIdx >= 0) n.children.splice(oldIdx, 1);
    const idx = n.children.indexOf(ref);
    c.parentNode = n;
    if (idx >= 0) n.children.splice(idx, 0, c); else n.children.push(c);
    return c;
  };
  n.querySelector = (sel) => {
    const k = sel.replace(/^\./, '');
    return n.children.find((c) => String(c.className || '').split(/\s+/).includes(k)) || null;
  };
  n.querySelectorAll = (sel) => {
    const k = sel.replace(/^\./, '');
    return n.children.filter((c) => String(c.className || '').split(/\s+/).includes(k));
  };
  return n;
}

// 1) Vocab: chosen wrong-reason (.ek-compare-card) must move ABOVE .distractor-why-line and .ek-lockin-box
{
  const box = makeNode('ek-explain');
  const head = makeNode('p268-result-heading', '❌ おしい！正解は 1番「by」だよ');
  const distLine = makeNode('distractor-why-line', '・(2) with：道具を表す');
  const lockBox = makeNode('ek-lockin-box', '✍️ 答えを打ってみよう（任意）');
  const cmpCard = makeNode('ek-compare-card', '❌「in」が間違いの理由：受け身で行為者を表すときは by を使う');
  box.appendChild(head);
  box.appendChild(distLine);
  box.appendChild(lockBox);
  box.appendChild(cmpCard); // initially below lockBox (repro #95)

  const doc = {
    getElementById: (id) => (id === 'ekExplainBox' ? box : null),
    createElement: () => makeNode('')
  };
  const win = { document: doc };
  vm.runInNewContext(fbSrc, { window: win, globalThis: win, document: doc, MutationObserver: undefined });
  win.EigoFlowAnswerFeedback.refineAnswerFeedback(Date.now());

  const idxCmp = box.children.indexOf(cmpCard);
  const idxDist = box.children.indexOf(distLine);
  const idxLock = box.children.indexOf(lockBox);
  assert.ok(idxCmp >= 0 && idxCmp < idxDist && idxDist < idxLock, `expected cmp(${idxCmp}) < dist(${idxDist}) < lock(${idxLock})`);
}

// 2) Listening: dedupeListeningCompareCard must cite actual audio evidence, not generic placeholder
{
  const box = makeNode('ek-explain');
  const head = makeNode('p268-result-heading', '❌ おしい！正解は 2番「Return books」だよ');
  const lp = makeNode('p650-listening-point', '🎧 聞き取りポイント：図書館で本を返す（I need to return these books to the library.）と話している。');
  const cmp = makeNode('ek-compare-card');
  const ansLine = makeNode('', '⭕ 正解：「Return books」');
  const badLine = makeNode('', '❌「Play tennis」が間違いの理由：図書館で本を返す（I need to return these books to the library.）と話している。');
  cmp.appendChild(ansLine);
  cmp.appendChild(badLine);
  box.appendChild(head);
  box.appendChild(lp);
  box.appendChild(cmp);

  const doc = { getElementById: (id) => (id === 'ekExplainBox' ? box : null) };
  const win = { document: doc };
  vm.runInNewContext(fbSrc, { window: win, globalThis: win, document: doc, MutationObserver: undefined });
  win.EigoFlowAnswerFeedback.refineAnswerFeedback(Date.now());

  assert.ok(badLine.textContent.includes('Play tennis'), `must name chosen option: ${badLine.textContent}`);
  assert.ok(badLine.textContent.includes('図書館で本を返す'), `must cite concrete audio evidence: ${badLine.textContent}`);
  assert.ok(!badLine.textContent.includes('上の聞き取りポイントを確認しよう'), `must not output generic template: ${badLine.textContent}`);
}

assert.ok(dwSrc.includes('cmpCard465'), 'distractor-why.js must also hoist .ek-compare-card before .distractor-why-line');
console.log('phase-465-fix-95-wrong-reason-order-listening PASS (compare-card hoisted above lockin-box + concrete listening evidence verified)');
