import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const rsfSrc = fs.readFileSync('js/vocab/reading-slash-flow.js', 'utf8');
const rehSrc = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 589, `version must be >= 589, got v${swV}`);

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
      if (this.children.length > 0) return this.children.map((c) => (typeof c === 'string' ? c : (c && c.textContent) || '')).join('');
      return this._text;
    },
    set textContent(v) { this.children = []; this._text = String(v == null ? '' : v); },
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    replaceChildren(...args) { this.children = []; this._text = ''; for (const a of args) if (a != null) this.children.push(a); },
    addEventListener() {}
  };
  if (attrs && attrs.id) node.id = attrs.id;
  if (attrs && typeof attrs.onclick === 'function') node.onclick = attrs.onclick;
  for (const ch of children.flat()) {
    if (ch == null || ch === false) continue;
    node.children.push(typeof ch === 'string' ? { nodeType: 3, textContent: ch } : ch);
  }
  return node;
}

const sandbox = {
  window: {},
  document: { createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }) },
  console
};
sandbox.window = sandbox;
vm.runInNewContext(rsfSrc, sandbox);
const api = sandbox.EigoFlowReadingSlashFlow;

const passage = 'Welcome to Midori Library!\nOpen: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.\nClosed: Mondays\nNotice: We have a new English book corner on the second floor.';

// 1. Q1: toggle slash mode ON
let nodes = {};
const el = (tag, attrs, ...ch) => { const n = makeNode(tag, attrs, ...ch); if (attrs && attrs.id) nodes[attrs.id] = n; return n; };
const pEl1 = makeNode('div', { class: 'ek-passage' }, passage);
api.buildReadingFlowPanels({ passageId: 'er5_1', passage }, pEl1, { el, kmState: () => ({}), saveData: () => {}, grade: '5' });
nodes.p657SlashToggleBtn.onclick();
assert.equal(pEl1.dataset.slashMode, '1');

// 2. Q2 of the SAME passage: slash mode must stay ON automatically
nodes = {};
const pEl2 = makeNode('div', { class: 'ek-passage' }, passage);
api.buildReadingFlowPanels({ passageId: 'er5_1', passage }, pEl2, { el, kmState: () => ({}), saveData: () => {}, grade: '5' });
assert.equal(pEl2.dataset.slashMode, '1', 'Slash mode must persist on Q2 of same passage');
assert.equal(nodes.p657SlashToggleBtn.textContent, '📄 通常表示に戻す', 'Button label must reflect active slash mode on Q2');
assert.ok(pEl2.textContent.includes('/'), 'Q2 passage must render with slashes');
assert.ok(!pEl2.textContent.includes('MondaysNotice'), 'Q2 persisted slash passage must preserve line breaks');

// 3. Different passage (er5_2): starts in normal mode
nodes = {};
const pElOther = makeNode('div', { class: 'ek-passage' }, passage);
api.buildReadingFlowPanels({ passageId: 'er5_2', passage }, pElOther, { el, kmState: () => ({}), saveData: () => {}, grade: '5' });
assert.notEqual(pElOther.dataset.slashMode, '1', 'Different passage must not inherit slash mode');

// 4. Follow-up question timer label in app-exam-rehearsal.js
assert.ok(rehSrc.includes('isFollowupReadingQ656'), 'app-exam-rehearsal.js must detect follow-up questions on the same passage');
assert.ok(rehSrc.includes("isFollowupReadingQ656 ? '根拠を探す目安' : '本文を読む目安'"), 'Follow-up reading questions must display 根拠を探す目安 instead of resetting 本文を読む目安');

console.log('PASS phase-656-reading-slash-persist-and-q-timer');
