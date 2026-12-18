import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer === appVer && swVer >= 391, `version mismatch or too old: sw=${swVer} app=${appVer}`);

const src = fs.readFileSync('js/vocab/picture-vocab-game.js', 'utf8');
assert.ok(src.includes("document.addEventListener('keydown', onPicKey)"), 'should bind keydown on document so keys work even before focusing dialog');
assert.ok(src.includes("document.removeEventListener('keydown', onPicKey)"), 'should clean up document keydown on close');
assert.ok(src.includes("var activeChoiceIdx = btns.indexOf(document.activeElement);"), 'Enter should click active choice');

// Behavior test: simulate document keydown events on mock choices
const handlers = {};
const clicked = [];
const focused = [];
function makeBtn(label) {
  return {
    tagName: 'BUTTON',
    label,
    click() { clicked.push(label); },
    focus() { mockDoc.activeElement = this; focused.push(label); }
  };
}
const choices = [makeBtn('1'), makeBtn('2'), makeBtn('3'), makeBtn('4')];
let nextBtn = null;
const mockDlg = {
  id: 'p226PictureVocabDlg',
  open: true,
  _p442KeyBound: false,
  innerHTML: '',
  children: [],
  style: {},
  addEventListener(ev, fn) { handlers['dlg:' + ev] = fn; },
  removeEventListener(ev) { delete handlers['dlg:' + ev]; },
  querySelector(sel) {
    if (sel === '#btnP226Next') return nextBtn;
    if (sel === '.p442-pic-choice') return choices[0];
    return null;
  },
  querySelectorAll(sel) {
    if (sel === '.p442-pic-choice') return choices;
    return [];
  },
  appendChild() {},
  showModal() { this.open = true; },
  close() { this.open = false; if (handlers['dlg:close']) handlers['dlg:close'](); }
};
const mockDoc = {
  activeElement: null,
  body: { appendChild() {} },
  getElementById(id) { return id === 'p226PictureVocabDlg' ? mockDlg : null; },
  createTextNode(t) { return { textContent: t }; },
  createElement(tag) {
    return {
      tagName: tag.toUpperCase(),
      style: {},
      className: '',
      textContent: '',
      setAttribute() {},
      addEventListener() {},
      appendChild() {}
    };
  },
  addEventListener(ev, fn) { handlers['doc:' + ev] = fn; },
  removeEventListener(ev) { delete handlers['doc:' + ev]; }
};
const sandbox = { window: {}, document: mockDoc, setTimeout: () => 0, Math, Date, Array, Object, Number, String, JSON };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(src, sandbox);
sandbox.EigoFlowPictureVocab.open();
assert.equal(typeof handlers['doc:keydown'], 'function', 'document keydown handler should be registered');

// 1. Key '2' should click choice 2 even when activeElement is null (start of question)
mockDoc.activeElement = null;
handlers['doc:keydown']({ key: '2', target: { tagName: 'BODY' }, preventDefault() {} });
assert.deepEqual(clicked, ['2'], 'Pressing 2 should click choice 2');

// 2. ArrowDown from choice 2 should move focus to choice 3, then Enter should click choice 3
handlers['doc:keydown']({ key: 'ArrowDown', target: { tagName: 'BUTTON' }, preventDefault() {} });
assert.equal(mockDoc.activeElement, choices[2], 'ArrowDown should move focus to choice 3');
handlers['doc:keydown']({ key: 'Enter', target: { tagName: 'BUTTON' }, preventDefault() {} });
assert.deepEqual(clicked, ['2', '3'], 'Enter should click focused choice 3');

// 3. Feedback Next button Enter
nextBtn = makeBtn('NEXT');
handlers['doc:keydown']({ key: 'Enter', target: { tagName: 'BUTTON' }, preventDefault() {} });
assert.deepEqual(clicked, ['2', '3', 'NEXT'], 'Enter should click Next button when shown');

// 4. Close cleans up document listener
mockDlg.close();
assert.equal(handlers['doc:keydown'], undefined, 'document keydown listener should be removed on close');

console.log('phase-447-fix-45 PASS (behavior + cleanup verified)');
