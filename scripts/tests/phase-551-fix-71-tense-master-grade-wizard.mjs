import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 492, `Version parity >= 492 required (sw=${swVer}, app=${appVer})`);
const tmBytes = fs.statSync(path.join(root, 'js/vocab/app-tense-master.js')).size;
assert.ok(tmBytes < 81920, `app-tense-master.js must be < 81920B (got ${tmBytes}B)`);

// HTML structure checks
const html = read('index.html');
assert.ok(html.includes('<details class="p551-tm-jump" id="tmFreeJumpDetails">'), 'tab jump must be inside collapsed <details>');
assert.ok(html.includes('<details class="p551-tm-free-select" id="tmFreeSelectDetails">'), 'scene/tense pills & compare cards must be inside collapsed <details>');
assert.ok(html.includes('<details class="p551-tm-quiz-filter" id="tmQuizFilterDetails">'), 'quiz filters must be inside collapsed <details>');
assert.ok(html.includes('id="btnTmWizardNext"'), 'timeline must have 1-way wizard next CTA');
assert.ok(html.includes('id="btnTmQuizToPp"'), 'quiz must have 1-way CTA to past participle drill');

// Behavioral VM test
function makeNode(id = '', dataset = {}) {
  const classes = new Set();
  const listeners = {};
  return {
    id,
    dataset: { ...dataset },
    style: {},
    hidden: false,
    open: false,
    textContent: '',
    innerHTML: '',
    children: [],
    classList: {
      add(c) { classes.add(c); },
      remove(c) { classes.delete(c); },
      toggle(c, on) { if (on === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); } else if (on) classes.add(c); else classes.delete(c); },
      contains(c) { return classes.has(c); }
    },
    setAttribute() {},
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    click() { (listeners.click || []).forEach((fn) => fn({ target: this })); },
    replaceChildren(...cs) { this.children = cs; },
    appendChild(c) { this.children.push(c); return c; },
    prepend(c) { this.children.unshift(c); return c; }
  };
}

const ids = {};
for (const id of [
  'viewTenseMaster', 'tmProgBadge', 'tmTabTimeline', 'tmTabQuiz', 'tmTabPp',
  'tmTimelineSvg', 'tmCardLabel', 'tmEnLine', 'tmJaLine', 'tmPointBox',
  'btnTmWizardNext', 'btnTmQuizToPp', 'tmFreeJumpDetails', 'tmFreeSelectDetails', 'tmQuizFilterDetails',
  'tmQuizCount', 'tmQuizTag', 'tmQuizJa', 'tmQuizEn', 'tmQuizExp', 'btnTmQuizNext', 'btnTmQuizSpeak', 'tmQuizOpts',
  'tmPpProg', 'tmPpJa', 'tmPpBase', 'tmPpPast', 'tmPpInputBox', 'tmPpLenInfo', 'tmPpFeedback', 'btnTmPpEnter'
]) ids[id] = makeNode(id);

const tenseKeys = ['pres', 'pres_prog', 'past', 'future', 'pres_perf', 'pres_perf_prog', 'past_perf'];
const tenseBtns = tenseKeys.map((k) => {
  const b = makeNode('', { tmTense: k });
  b.textContent = k;
  return b;
});
const tabBtns = ['timeline', 'quiz', 'pp'].map((t) => makeNode('', { tmTab: t }));
const stepEls = ['timeline', 'quiz', 'pp'].map((t) => makeNode('', { tmStep: t }));

const sandbox = {
  document: {
    getElementById: (id) => ids[id] || null,
    createElement: (tag) => makeNode(tag),
    querySelectorAll: (sel) => {
      if (sel === '[data-tm-tense]') return tenseBtns;
      if (sel === '[data-tm-tab]') return tabBtns;
      if (sel === '[data-tm-step]') return stepEls;
      return [];
    }
  },
  EIGO_FLOW_FLUENCY_DATA: {
    TM_SCENES: {
      key: {
        pres: { svg: 'repeat', label: '現在形', en: 'I lose keys.', ja: 'なくす', point: '習慣', raw: 'I lose keys.' },
        pres_prog: { svg: 'now_prog', label: '現在進行形', en: 'I am looking.', ja: '探している', point: '今', raw: 'I am looking.' },
        past: { svg: 'past_dot', label: '過去形', en: 'I lost it.', ja: 'なくした', point: '過去', raw: 'I lost it.' },
        future: { svg: 'future_dot', label: '未来', en: 'I will find it.', ja: '見つける', point: '未来', raw: 'I will find it.' },
        pres_perf: { svg: 'pres_perf', label: '現在完了', en: 'I have lost it.', ja: 'なくしてしまった', point: '完了', raw: 'I have lost it.' }
      }
    },
    TM_QUIZ_BANK: [{ id: 'q1', perf: true, tag: '完了', ja: 'なくした', en: 'I ___ it.', full: 'I have lost it.', opts: ['have lost', 'lost'], ans: 0, exp: '今につながる' }],
    TM_PP_LIST: [['go', 'went', 'gone', '行く']]
  },
  setTimeout: () => {},
  Date, Math, Array, Object, String, Number, Boolean
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('js/vocab/app-tense-master.js'), sandbox);

let curGrade = '5';
const mod = sandbox.EigoFlowTenseMaster.create({
  $: (id) => ids[id] || null,
  el: (tag) => makeNode(tag),
  saveData: () => {},
  recordStudyActivity: () => {},
  sfx: { tap: () => {}, ok: () => {}, nudge: () => {} },
  stopSpeech: () => {},
  requestSpeak: () => {},
  showView: () => {},
  renderHome: () => {},
  kmRecordMistakeLog: () => {},
  kmState: () => ({ targetGrade: curGrade, tenseQuizDone: {} })
});
mod.bindTenseMasterEvents();

// Grade 5 flow: pres -> pres_prog -> quiz -> pp
ids.tmFreeSelectDetails.open = true;
mod.openTenseMaster('timeline');
assert.equal(ids.tmFreeSelectDetails.open, false, 'free-select <details> must start collapsed');
assert.equal(ids.tmCardLabel.textContent, '現在形', 'Grade 5 must start on pres');
assert.equal(tenseBtns[0].hidden, false, 'pres must be visible for Grade 5');
assert.equal(tenseBtns[1].hidden, false, 'pres_prog must be visible for Grade 5');
assert.equal(tenseBtns[4].hidden, true, 'pres_perf (3級) must be hidden for Grade 5');
assert.equal(tenseBtns[6].hidden, true, 'past_perf (準2級) must be hidden for Grade 5');
assert.ok(ids.btnTmWizardNext.textContent.includes('現在進行形'), 'Grade 5 step 1 CTA must lead to pres_prog');

ids.btnTmWizardNext.click();
assert.equal(ids.tmCardLabel.textContent, '現在進行形', 'clicking wizard CTA must advance to pres_prog');
assert.ok(ids.btnTmWizardNext.textContent.includes('使い分けクイズ'), 'last tense CTA must lead to quiz');

ids.btnTmWizardNext.click();
assert.equal(ids.tmTabTimeline.hidden, true, 'wizard CTA must leave timeline');
assert.equal(ids.tmTabQuiz.hidden, false, 'wizard CTA must open quiz');

ids.btnTmQuizToPp.click();
assert.equal(ids.tmTabQuiz.hidden, true, 'quiz-to-pp CTA must leave quiz');
assert.equal(ids.tmTabPp.hidden, false, 'quiz-to-pp CTA must open past participle drill');

// Grade 3 flow: pres_perf -> past -> quiz
curGrade = '3';
mod.openTenseMaster('timeline');
assert.equal(ids.tmCardLabel.textContent, '現在完了', 'Grade 3 must start on pres_perf');
assert.equal(tenseBtns[6].hidden, true, 'past_perf (準2級) must be hidden for Grade 3');
assert.ok(ids.btnTmWizardNext.textContent.includes('過去形'), 'Grade 3 step 1 CTA must lead to past');

console.log(`PASS: phase-551-fix-71-tense-master-grade-wizard (v${swVer}, tm=${tmBytes}B, grade-scoped 1-way wizard + collapsed free-select OK)`);
