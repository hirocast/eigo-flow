import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const rsfSrc = fs.readFileSync(new URL('../../js/vocab/reading-slash-flow.js', import.meta.url), 'utf8');
const coreSrc = fs.readFileSync(new URL('../../js/data/core-banks.js', import.meta.url), 'utf8');
const g54Src = fs.readFileSync(new URL('../../js/data/g54-foundation-pack.js', import.meta.url), 'utf8');
const g3Src = fs.readFileSync(new URL('../../js/data/g3-master-pack.js', import.meta.url), 'utf8');

function makeNode(tag, attrs = {}, ...children) {
  const node = {
    nodeType: 1,
    tagName: String(tag || 'DIV').toUpperCase(),
    attrs: { ...attrs },
    dataset: {},
    style: {},
    children: [],
    _text: '',
    get textContent() {
      if (this.children.length > 0) {
        return this.children.map((c) => (typeof c === 'string' ? c : (c && typeof c.textContent === 'string' ? c.textContent : ''))).join('');
      }
      return this._text;
    },
    set textContent(v) {
      this.children = [];
      this._text = String(v == null ? '' : v);
    },
    appendChild(c) {
      if (c != null) this.children.push(c);
      return c;
    },
    replaceChildren(...args) {
      this.children = [];
      this._text = '';
      for (const a of args) {
        if (a != null) this.children.push(a);
      }
    },
    addEventListener() {}
  };
  if (attrs && attrs.id) node.id = attrs.id;
  if (attrs && attrs.class) node.className = attrs.class;
  if (attrs && typeof attrs.onclick === 'function') node.onclick = attrs.onclick;
  for (const ch of children.flat()) {
    if (ch == null || ch === false) continue;
    if (typeof ch === 'string') node.children.push({ nodeType: 3, textContent: ch });
    else node.children.push(ch);
  }
  return node;
}

const sandbox = {
  window: {},
  document: {
    createTextNode(t) {
      return { nodeType: 3, textContent: String(t) };
    }
  },
  console
};
sandbox.window = sandbox;
vm.runInNewContext(rsfSrc, sandbox);
vm.runInNewContext(coreSrc, sandbox);
vm.runInNewContext(g54Src, sandbox);
vm.runInNewContext(g3Src, sandbox);

const api = sandbox.EigoFlowReadingSlashFlow;
assert.ok(api && typeof api.slashSplitPassage === 'function', 'EigoFlowReadingSlashFlow.slashSplitPassage must exist');

// 1. Exact City Library News passage (er5_1)
const cityLib = 'Welcome to Midori Library!\nOpen: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.\nClosed: Mondays\nNotice: We have a new English book corner on the second floor. Students can borrow five books for two weeks. Please do not eat or drink in the library.';
const slashedCity = api.slashSplitPassage(cityLib);
const cityLines = slashedCity.split('\n');
assert.equal(cityLines.length, 4, `City Library News must keep 4 distinct lines, got ${cityLines.length}`);
assert.ok(!slashedCity.includes('MondaysNotice'), 'slashSplitPassage must never concatenate MondaysNotice');
assert.equal(cityLines[2], 'Closed: Mondays', `Line 3 must stay Closed: Mondays, got: ${cityLines[2]}`);
assert.ok(cityLines[3].startsWith('Notice:'), `Line 4 must start with Notice:, got: ${cityLines[3]}`);

// 2. Non-letter lines (e.g., numeric hours or prices) must not be dropped
const noticeNum = 'Open Hours:\n9:00 - 17:00\nClosed: Mondays\nFee: 500';
const slashedNum = api.slashSplitPassage(noticeNum);
assert.equal(slashedNum.split('\n').length, 4, 'numeric/short lines must be preserved');
assert.ok(slashedNum.includes('9:00 - 17:00'), 'numeric schedule line must be kept intact');

// 3. DOM toggle renders explicit block .p651-slash-line elements AND preserves \n in textContent
const nodesById = {};
const el = (tag, attrs, ...children) => {
  const n = makeNode(tag, attrs, ...children);
  if (attrs && attrs.id) nodesById[attrs.id] = n;
  return n;
};
const passageEl = makeNode('div', { class: 'ek-passage' }, cityLib);
api.buildReadingFlowPanels(
  { passageId: 'er5_1', passage: cityLib },
  passageEl,
  { el, kmState: () => ({}), saveData: () => {}, grade: '5' }
);
assert.ok(nodesById.p657SlashToggleBtn, '#p657SlashToggleBtn must exist');

// Toggle ON
nodesById.p657SlashToggleBtn.onclick();
assert.equal(passageEl.dataset.slashMode, '1');
const lineDivs = passageEl.children.filter((c) => c.nodeType === 1 && c.className && c.className.includes('p651-slash-line'));
assert.equal(lineDivs.length, 4, `Slash mode must render 4 block .p651-slash-line elements, got ${lineDivs.length}`);
assert.equal(lineDivs[2].textContent, 'Closed: Mondays');
assert.ok(lineDivs[3].textContent.startsWith('Notice:'));
assert.ok(!passageEl.textContent.includes('MondaysNotice'), 'DOM textContent must not concatenate MondaysNotice');
assert.equal(passageEl.textContent.split('\n').length, 4, 'DOM textContent must preserve 4 newline-separated lines');

// Toggle OFF
nodesById.p657SlashToggleBtn.onclick();
assert.equal(passageEl.dataset.slashMode, '0');
assert.equal(passageEl.textContent, cityLib, 'Toggling slash OFF must restore original passage verbatim');
assert.equal(passageEl.style.whiteSpace, 'pre-line', 'Toggling slash OFF must restore white-space: pre-line');

// 4. Sweep all multi-line passages across EIKEN_BANKS & packs to ensure line counts match and no boundary concatenation occurs
const allPassages = [];
const collect = (arr) => {
  if (!Array.isArray(arr)) return;
  for (const p of arr) {
    if (p && typeof p.passage === 'string' && p.passage.includes('\n')) allPassages.push(p);
  }
};
if (sandbox.EIGO_FLOW_EIKEN_DATA) {
  for (const g of ['5', '4', '3']) collect(sandbox.EIGO_FLOW_EIKEN_DATA[g] && sandbox.EIGO_FLOW_EIKEN_DATA[g].reading);
}
if (sandbox.EIGO_FLOW_G54_FOUNDATION) {
  collect(sandbox.EIGO_FLOW_G54_FOUNDATION.g5Reading);
  collect(sandbox.EIGO_FLOW_G54_FOUNDATION.g4Reading);
}
if (sandbox.EIGO_FLOW_G3_MASTER) {
  collect(sandbox.EIGO_FLOW_G3_MASTER.reading);
}
assert.ok(allPassages.length >= 10, `Expected >=10 multi-line passages to audit, found ${allPassages.length}`);
for (const p of allPassages) {
  const origLines = p.passage.replace(/\r\n?/g, '\n').split('\n');
  const outLines = api.slashSplitPassage(p.passage).split('\n');
  assert.equal(outLines.length, origLines.length, `Line count mismatch for ${p.id || p.title}: ${outLines.length} !== ${origLines.length}`);
  for (let i = 0; i < origLines.length; i++) {
    if (origLines[i].trim()) {
      assert.ok(outLines[i].trim().length > 0, `Non-empty line ${i} became empty in ${p.id || p.title}`);
    }
  }
}

console.log(`PASS phase-651-slash-preserve-linebreaks (${allPassages.length} multi-line passages verified)`);
