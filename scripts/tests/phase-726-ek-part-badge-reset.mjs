import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

function makeEl(tag, props = {}) {
  return {
    tagName: String(tag || 'div').toUpperCase(),
    textContent: '',
    innerHTML: '',
    hidden: false,
    disabled: false,
    style: { cssText: '', setProperty() {} },
    children: [],
    dataset: {},
    classList: { _s: new Set(), add(...a) { a.forEach(x => this._s.add(x)); }, remove(...a) { a.forEach(x => this._s.delete(x)); }, contains(x) { return this._s.has(x); } },
    addEventListener() {},
    setAttribute(k, v) { this[k] = v; },
    getAttribute(k) { return this[k] ?? null; },
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    replaceChildren(...cs) { this.children = cs.filter(c => c != null); },
    querySelectorAll() { return []; },
    remove() {}
  };
}

const byId = {};
for (const id of [
  'ekPlayBody', 'ekExplainBox', 'btnEkNext', 'ekProg', 'ekScoreBadge',
  'ekTimerBadge', 'ekPartBadge', 'ekProgBar', 'ekPlayWrap', 'ekResultWrap',
  'ekMenuWrap', 'ekProgBadge', 'ekOkCnt', 'ekNgCnt', 'ekStageWrap', 'btnEkBackMenu'
]) byId[id] = makeEl('div', { id });

const box = {
  console,
  setTimeout: () => 1,
  clearTimeout() {},
  setInterval: () => 1,
  clearInterval() {},
  Date, Math, RegExp, Array, Object, Number, String, Boolean, JSON,
  document: {
    getElementById: (id) => byId[id] || null,
    createElement: (tag) => makeEl(tag),
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {}
  },
  window: null,
  globalThis: null
};
box.window = box;
box.globalThis = box;
vm.runInNewContext(runSrc, box, { filename: 'app-eiken-run.js' });

const app = {
  $: (id) => byId[id] || null,
  el: (tag, attrs, ...kids) => {
    const n = makeEl(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'class') n.className = v;
        else if (k === 'style') n.style.cssText = v;
        else n[k] = v;
      }
    }
    kids.flat().forEach((k) => {
      if (k == null || k === false) return;
      n.children.push(typeof k === 'object' ? k : { textContent: String(k) });
    });
    return n;
  },
  soundAllowed: () => false,
  speakNow() {},
  speakDialogue() {},
  p65IsDraftAnswered: () => false,
  p65OpenMockReviewModal() {},
  finishEikenSession() {},
  DATA: { settings: { sound: false, silentMode: true } },
  EK: null
};

const runMod = box.EigoFlowEikenRun.create(app);

// Grade 5 sequence: Q1 grammar -> Q2 dialogue -> Q3 grammar -> Q4 dialogue -> Q5 grammar
app.EK = {
  grade: '5',
  kind: 'vocab',
  partKey: 'vocab',
  title: '📝 5級 短文・会話4択',
  reviewMode: false,
  submitted: false,
  idx: 0,
  ok: 0,
  ng: 0,
  answered: false,
  flags: {},
  draftAnswers: {},
  queue: [
    { id: 'q1', _part: 'vocab', q: 'Tom ( ) soccer every day.', opts: ['play', 'plays', 'playing', 'played'], ans: 1, exp: '三単現のs' },
    { id: 'q2', _part: 'vocab', q: 'A: How are you?\nB: ( )', opts: ["I'm fine.", 'Yes, I do.', 'At seven.', 'Blue.'], ans: 0, exp: 'あいさつ' },
    { id: 'q3', _part: 'vocab', q: 'Ken does not ( ) coffee.', opts: ['drink', 'drinks', 'drinking', 'drank'], ans: 0, exp: 'does notの後' },
    { id: 'q4', _part: 'vocab', q: 'A: Where is Ken?\nB: ( )', opts: ['In the park.', 'Yes, he is.', 'On Monday.', 'Very well.'], ans: 0, exp: '場所を尋ねる' },
    { id: 'q5', _part: 'vocab', q: 'My friends ( ) very kind.', opts: ['am', 'is', 'are', 'be'], ans: 2, exp: '複数主語' }
  ]
};

runMod.loadEikenQuestionBase();
assert.equal(byId.ekPartBadge.textContent, '✏️ 文法・語彙 ｜ 5級', 'Q1 non-dialogue must show 文法・語彙 ｜ 5級');

app.EK.idx = 1;
runMod.loadEikenQuestionBase();
assert.equal(byId.ekPartBadge.textContent, '💬 会話表現 ｜ 5級', 'Q2 dialogue must show 会話表現 ｜ 5級');

app.EK.idx = 2;
runMod.loadEikenQuestionBase();
assert.equal(byId.ekPartBadge.textContent, '✏️ 文法・語彙 ｜ 5級', 'Q3 non-dialogue after Q2 dialogue must reset badge');

app.EK.idx = 3;
runMod.loadEikenQuestionBase();
assert.equal(byId.ekPartBadge.textContent, '💬 会話表現 ｜ 5級', 'Q4 dialogue must show 会話表現 ｜ 5級');

app.EK.idx = 4;
runMod.loadEikenQuestionBase();
assert.equal(byId.ekPartBadge.textContent, '✏️ 文法・語彙 ｜ 5級', 'Q5 non-dialogue after Q4 dialogue must reset badge');

// Grade 4 check as well
app.EK = {
  grade: '4',
  kind: 'vocab',
  partKey: 'vocab',
  title: '📝 4級 短文・会話4択',
  reviewMode: false,
  submitted: false,
  idx: 0,
  ok: 0,
  ng: 0,
  answered: false,
  flags: {},
  draftAnswers: {},
  queue: [app.EK.queue[1], app.EK.queue[2]]
};
runMod.loadEikenQuestionBase();
assert.equal(byId.ekPartBadge.textContent, '💬 会話表現 ｜ 4級', 'Grade 4 dialogue badge');
app.EK.idx = 1;
runMod.loadEikenQuestionBase();
assert.equal(byId.ekPartBadge.textContent, '✏️ 文法・語彙 ｜ 4級', 'Grade 4 non-dialogue badge resets');

// Version parity
const swVer = (swSrc.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer, `sw.js (${swVer}) and js/app.js (${appVer}) must match`);

console.log('phase-726-ek-part-badge-reset: PASS');
