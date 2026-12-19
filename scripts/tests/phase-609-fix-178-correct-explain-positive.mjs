// Phase 609 (#178) behavior regression test:
// 1) Careless drill items (cd3_5, cd3_2, cd3_6, cd3_11, cd3_12) explain WHY the correct answer fits (positive-first), not "took はNG"
// 2) On correct answers (!isWrong), distractor-why.js folds distractor NG notes inside .p141-explain-more when present
// 3) On wrong answers (isWrong), distractor-why.js still keeps distractor notes visible before .p141-explain-more
// 4) sw.js and js/app.js versions match and >= 547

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
  assert.ok(swVer >= 547 && swVer === appVer, `version parity >= 547: sw=${swVer}, app=${appVer}`);
}

// 2. Data positive-first explanation check on g3-master-pack.js
{
  const dataCtx = { window: {} };
  dataCtx.globalThis = dataCtx;
  vm.runInNewContext(loadSrc('js/data/g3-master-pack.js'), dataCtx);
  const pack = dataCtx.window.EIGO_FLOW_G3_MASTER;
  const cd = (pack && pack.carelessDrill) || [];
  const byId = Object.fromEntries(cd.map(x => [x.id, x]));
  assert.ok(byId.cd3_5 && byId.cd3_5.exp.includes('撮られる') && byId.cd3_5.exp.includes('were + 過去分詞') && !byId.cd3_5.exp.includes('受動態ではNG'), `cd3_5 positive-first: ${byId.cd3_5 && byId.cd3_5.exp}`);
  for (const id of ['cd3_2', 'cd3_5', 'cd3_6', 'cd3_11', 'cd3_12']) {
    assert.ok(byId[id] && !/NG|混同しないように|間違えやすい|区別しよう/.test(byId[id].exp), `${id} leads with positive reason: ${byId[id] && byId[id].exp}`);
  }
}

// 3. Behavioral VM test on distractor-why.js folding behavior on correct vs wrong
class FakeEl {
  constructor(tag, cls = '', text = '') {
    this.tagName = String(tag || 'div').toUpperCase();
    this.className = cls;
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this.style = {};
    this.hidden = false;
    this._text = text;
  }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; }
  appendChild(n) {
    if (n.parentNode) n.parentNode.removeChild(n);
    n.parentNode = this;
    this.children.push(n);
    return n;
  }
  insertBefore(n, ref) {
    if (n.parentNode) n.parentNode.removeChild(n);
    const i = this.children.indexOf(ref);
    n.parentNode = this;
    if (i < 0) this.children.push(n);
    else this.children.splice(i, 0, n);
    return n;
  }
  removeChild(n) {
    const i = this.children.indexOf(n);
    if (i >= 0) this.children.splice(i, 1);
    n.parentNode = null;
    return n;
  }
  querySelectorAll(sel) {
    const cls = sel.replace(/^\./, '');
    const out = [];
    const walk = (node) => {
      for (const c of node.children) {
        if (String(c.className || '').split(/\s+/).includes(cls)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

function runDistractorWhy(chosen, correct) {
  const box = new FakeEl('div');
  box.appendChild(new FakeEl('div', 'p268-result-heading', chosen === correct ? `⭕ 正解！` : `❌ おしい！`));
  const more = new FakeEl('details', 'p141-explain-more');
  const moreBody = new FakeEl('div', 'p141-explain-more-body');
  more.appendChild(moreBody);
  box.appendChild(more);
  const choices = ['every', 'much', 'several', 'little'].map((w, i) => {
    let cls = 'ek-choice';
    if (w === correct) cls += ' ok';
    if (w === chosen && w !== correct) cls += ' ng';
    return new FakeEl('button', cls, `${i + 1}. ${w}`);
  });
  const sandbox = {
    window: {},
    document: {
      createElement: (t) => new FakeEl(t),
      getElementById: (id) => (id === 'ekExplainBox' ? box : null),
      querySelectorAll: (sel) => (sel.includes('.ek-choice') ? choices : []),
      querySelector: () => null
    },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(loadSrc('js/core/distractor-why.js'), sandbox);
  sandbox.EigoFlowDistractorWhy.refineDistractorWhy();
  return { box, more, moreBody };
}

// Correct answer: distractor NG lines folded inside .p141-explain-more-body
{
  const { box, moreBody } = runDistractorWhy('several', 'several');
  const foldedNote = moreBody.querySelector('.distractor-why-line');
  assert.ok(foldedNote, 'correct answer folds distractor NG notes into .p141-explain-more-body');
  assert.equal(box.children.some(c => String(c.className).includes('distractor-why-line')), false, 'correct answer keeps main front clean of distractor NG list');
}

// Wrong answer: distractor NG lines stay visible in front of .p141-explain-more
{
  const { box, more } = runDistractorWhy('every', 'several');
  const frontNote = box.children.find(c => String(c.className).includes('distractor-why-line'));
  assert.ok(frontNote, 'wrong answer keeps distractor note visible in front');
  assert.ok(box.children.indexOf(frontNote) < box.children.indexOf(more), 'wrong answer places note before fold');
}

console.log('PASS: phase-609-fix-178-correct-explain-positive');
