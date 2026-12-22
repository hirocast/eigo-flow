import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const rehSrc = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const finSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const coreSrc = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.equal(swVer, appVer, `sw(v${swVer}) and app(v${appVer}) must match`);
assert.ok(swVer >= 629, `expected >= v629, got v${swVer}`);

// 1. Timer labels & pre-start notice
assert.ok(rehSrc.includes('⏱ 残り時間 ${fmt(app.EK.remainSec)}'), 'official mock timer must label 残り時間');
assert.ok(!rehSrc.includes('`⏱ ${fmt(app.EK.remainSec)}`'), 'official mock timer must not omit 残り時間 label');
assert.ok(finSrc.includes('⏱ 残り時間 ${fmt(app.EK.remainSec)}'), 'resumed mock timer must label 残り時間');
assert.ok(coreSrc.includes('⏱ 残り時間 ${fmtMmSs(app.EK.remainSec)}'), 'standard mock timer must label 残り時間');
assert.ok(rehSrc.includes('解答してもその場で正誤は出ません。最後にまとめて採点します。'), 'mock pre-start card must explain delayed grading');

// 2. Behavioral test of loadEikenQuestionBase in mock mode vs practice mode
function makeEl(tag, attrs, ...children) {
  attrs = attrs || {};
  const node = {
    tagName: tag.toUpperCase(),
    id: attrs.id || '',
    className: attrs.class || '',
    textContent: '',
    hidden: false,
    disabled: !!attrs.disabled,
    style: { cssText: attrs.style || '' },
    children: [],
    dataset: {},
    classList: {
      add(c) { if (!node.className.split(/\s+/).includes(c)) node.className = (node.className ? node.className + ' ' : '') + c; },
      remove(c) { node.className = node.className.split(/\s+/).filter(x => x !== c).join(' '); },
      toggle(c, on) { if (on) this.add(c); else this.remove(c); },
      contains(c) { return node.className.split(/\s+/).includes(c); }
    },
    replaceChildren(...args) { node.children = []; node.textContent = ''; args.forEach(c => node.appendChild(c)); },
    appendChild(ch) {
      if (ch == null) return ch;
      if (typeof ch === 'string') { node.textContent += ch; return ch; }
      node.children.push(ch);
      return ch;
    },
    querySelectorAll(sel) {
      const out = [];
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of n.children || []) {
          if (cls && c.classList && c.classList.contains(cls)) out.push(c);
          walk(c);
        }
      };
      walk(node);
      return out;
    },
    addEventListener() {}
  };
  for (const ch of children.flat()) {
    if (ch == null) continue;
    if (typeof ch === 'string' || typeof ch === 'number') node.textContent += String(ch);
    else node.children.push(ch);
  }
  return node;
}

const byId = {};
for (const id of ['ekPlayBody', 'ekExplainBox', 'btnEkNext', 'ekProg', 'ekScoreBadge', 'ekTimerBadge', 'ekPartBadge', 'ekProgBar', 'ekPlayWrap', 'ekResultWrap', 'ekMenuWrap', 'btnEkBackMenu']) {
  byId[id] = makeEl('div', { id });
}

const box = {
  window: {},
  globalThis: {},
  console,
  setTimeout,
  clearTimeout,
  localStorage: { getItem: () => null, setItem() {} }
};
box.window = box;
box.globalThis = box;
vm.runInNewContext(runSrc, box);

const app = {
  $: (id) => (byId[id] || (byId[id] = makeEl('div', { id }))),
  el: makeEl,
  sfx: { tap() {}, ok() {}, ng() {} },
  toast() {},
  kmState: () => ({ eikenSolved: {} }),
  saveData() {},
  soundAllowed: () => false,
  speakNow() {},
  speakDialogue() {},
  p65IsDraftAnswered: (i) => !!(app.EK.drafts && app.EK.drafts[i]),
  p65OpenMockReviewModal() {},
  finishEikenSession() {},
  DATA: { settings: { sound: false, silentMode: true } },
  EK: {
    kind: 'mock',
    grade: '5',
    reviewMode: true,
    submitted: false,
    idx: 0,
    ok: 0,
    ng: 0,
    answered: false,
    flags: {},
    drafts: { 0: { picked: 0 } },
    draftAnswers: { 0: { choiceIdx: 0 } },
    queue: [
      { id: 'ev5_1', _part: 'vocab', q: '【be動詞】I ( ) a student.', opts: ['am', 'is', 'are', 'be'], ans: 0 },
      { id: 'ev5_2', _part: 'vocab', q: '【動詞】She ( ) soccer.', opts: ['play', 'plays', 'playing', 'played'], ans: 1 }
    ]
  }
};

const runMod = box.EigoFlowEikenRun.create(app);
app.loadEikenQuestion = runMod.loadEikenQuestionBase;

// Run in mock mode
runMod.loadEikenQuestionBase();
assert.equal(byId.btnEkBackMenu.textContent, '⏸ 中断して戻る（自動保存）', 'mock mode back button must clearly indicate pause + auto-save');
const mockBars = byId.ekPlayBody.querySelectorAll('.p65-mock-bar');
assert.equal(mockBars.length, 1, 'mock bar must render');
const mapBtnText = mockBars[0].children.map(c => c.textContent).join(' | ');
assert.ok(mapBtnText.includes('一覧（解答済み 1/2）'), `mock map button must label answered count, got: ${mapBtnText}`);
assert.equal(byId.ekPlayBody.querySelectorAll('.p168-unseen-revenge-hint').length, 0, 'mock mode must NOT show unseen-revenge mini-hint');

// Run in normal non-mock practice mode
app.EK.kind = 'vocab';
app.EK.reviewMode = false;
byId.ekPlayBody.children = [];
runMod.loadEikenQuestionBase();
assert.equal(byId.btnEkBackMenu.textContent, '← 形式選択へ', 'non-mock practice must keep normal back label');

console.log('PASS: phase-701-mock-labels-and-notice');
