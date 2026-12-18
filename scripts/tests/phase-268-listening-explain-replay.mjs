// Phase 268 (v215) regression guard (#325): Listening post-answer deduplication, 1-line wrong contrast, IDK heading, A->B replay button with playing state, sticky next remaining count
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const studyJs = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const css = fs.readFileSync('css/styles.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 215, `Version mismatch or < v215: sw=${swVer} app=${appVer}`);
assert.ok(css.includes('.ek-next-sticky-bar { position: sticky; bottom: 0;'), 'Next button bar must stay sticky at bottom');

function makeNode(tag, attrs = {}, children = []) {
  const node = {
    tagName: String(tag).toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    hidden: false,
    style: {},
    children: [],
    _text: '',
    append(...items) {
      for (const it of items.flat()) {
        if (it == null || it === false) continue;
        if (typeof it === 'string' || typeof it === 'number') this._text += String(it);
        else this.children.push(it);
      }
    },
    appendChild(it) { this.append(it); return it; },
    replaceChildren(...items) { this.children = []; this._text = ''; this.append(...items); },
    addEventListener() {},
    focus() {},
    get textContent() { return this._text + this.children.map(c => c.textContent).join(' '); },
    set textContent(v) { this._text = String(v); this.children = []; },
    findById(id) {
      if (this.id === id) return this;
      for (const c of this.children) { const f = c.findById(id); if (f) return f; }
      return null;
    }
  };
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'id' || k === 'class' || k === 'style') continue;
    node[k] = v;
  }
  node.append(children);
  return node;
}

const dom = {
  ekOkCnt: makeNode('span'),
  ekNgCnt: makeNode('span'),
  ekExplainBox: makeNode('div', { id: 'ekExplainBox' }),
  btnEkNext: makeNode('button', { id: 'btnEkNext' }),
  ekNextStickyBar: makeNode('div', { id: 'ekNextStickyBar' })
};
let spokenArg = null;
const sandbox = {
  window: { speechSynthesis: { cancel: () => {} } },
  document: {},
  setTimeout: () => 1,
  clearTimeout: () => {},
  Date,
  Math,
  Set,
  Object,
  Array,
  String,
  Number,
  RegExp
};
vm.createContext(sandbox);
vm.runInContext(studyJs, sandbox);

const api = sandbox.window.EigoFlowEikenStudy;
assert.equal(typeof api.buildPostAnswerSpeakLines, 'function');

// 1. buildPostAnswerSpeakLines returns full audio array (A -> B -> Question)
const listeningItem = {
  id: 'el3_test1',
  _part: 'listening',
  audio: [
    'Have you finished your science homework?',
    'Not yet. I still have to write a report.',
    'Question: What does the girl have to do tonight?'
  ],
  script: 'A: Have you finished your science homework?\nB: Not yet. I still have to write a report.\nQuestion: What does the girl have to do tonight?',
  opts: ['Write a report about science.', 'Go to the library.', 'Finish her math homework.', 'Read a comic book.'],
  ans: 0,
  exp: 'Not yet.（まだです）＋ I still have to write a report.（レポートを書かなければ）'
};
const lines = api.buildPostAnswerSpeakLines(listeningItem);
assert.equal(lines.length, 3, 'Listening speak lines must include full A -> B -> Question');

const appMock = {
  EK: { grade: '3', idx: 0, queue: [listeningItem, { id: 'el3_test2' }, { id: 'el3_test3' }], ok: 0, ng: 0, missed: [], reviewMode: false, kind: 'weak' },
  $: id => dom[id] || null,
  el: (tag, attrs, ...children) => makeNode(tag, attrs || {}, children),
  saveData: () => {},
  sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
  soundAllowed: () => true,
  speakNow: arg => { spokenArg = arg; },
  applySettingsUI: () => {},
  renderHome: () => {},
  kmState: () => ({ eikenSolved: {}, eikenWeak: {}, readingReadAloudDone: {} }),
  kmRecordMistakeLog: () => {},
  recordStudyActivity: () => {},
  p104RecordFsrs: () => ({}),
  ekWeakMap: () => ({}),
  updateEikenHomeBadge: () => {},
  p108BuildHiddenCoreBox: () => null,
  getLocalDateStr: () => '2026-12-17',
  KUMON_UNITS: []
};
const mod = api.create(appMock);

// 2. Wrong answer: shows 1-line contrast, avoids duplicate exp when scriptJa is absent, renders A->B replay button (even when ans === 0!)
mod.recordEikenAnswerBase(listeningItem, false, listeningItem.exp, 'Read a comic book.');
const wrongTxt = dom.ekExplainBox.textContent;
assert.ok(wrongTxt.includes('おしい！正解は 1番「Write a report about science.」'), `Wrong heading unexpected: ${wrongTxt}`);
assert.ok(!wrongTxt.includes('内容と合わないよ') && !wrongTxt.includes('根拠を確認しよう'), `#369: meaningless wrong-answer template must not appear: ${wrongTxt}`);
assert.ok(!wrongTxt.includes('Not yet.（まだです）'), 'Duplicate exp text must not be repeated inside ekExplainBox when already in scriptJaEl');
const replayBtn = dom.ekExplainBox.findById('btnEkReplayDialogue');
assert.ok(replayBtn && replayBtn.textContent.includes('A→B 全文をもう一度聞く'), 'A->B replay button must exist right inside ekExplainBox');
replayBtn.onclick();
assert.ok(replayBtn.textContent.includes('止める') && replayBtn.textContent.includes('再生中'), 'Replay button must show playing state on click');
assert.ok(Array.isArray(spokenArg) && spokenArg.length === 3, 'Replay button must speak full A->B->Question array');
replayBtn.onclick();
assert.ok(replayBtn.textContent.includes('A→B 全文をもう一度聞く'), 'Clicking replay button while playing must stop and reset label');
assert.ok(dom.btnEkNext.textContent.includes('残り2問'), `Next button should show remaining count: ${dom.btnEkNext.textContent}`);

// 3. IDK ("分からない") answer: shows supportive non-punitive heading, NOT "おしい！"
mod.recordEikenAnswerBase(listeningItem, false, listeningItem.exp, '（分からない）');
const idkTxt = dom.ekExplainBox.textContent;
assert.ok(idkTxt.includes('大丈夫、ここで覚えよう。正解は 1番'), `IDK heading missing: ${idkTxt}`);
assert.ok(!idkTxt.includes('おしい！'), 'IDK answer must NOT show おしい！');

console.log(`PASS: phase-268-listening-explain-replay (#325, v${swVer}, dedup/wrong-contrast/IDK-msg/A->B-replay/sticky-next OK)`);
