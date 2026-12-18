import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const studyJs = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');

// 1. Version parity >= v237
const swVer = swJs.match(/eigo-flow-v(\d+)/);
const appVer = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swVer && appVer, 'Version markers must exist');
assert.equal(swVer[1], appVer[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swVer[1]) >= 237, 'Version must be >= v237');

// 2. #369: No meaningless "内容と合わない" / "根拠を確認しよう" template in js/eiken/app-eiken-study.js
assert.ok(!studyJs.includes('内容と合わないよ'), '#369: template "内容と合わないよ" must be removed');
assert.ok(!studyJs.includes('根拠を確認しよう'), '#369: template "根拠を確認しよう" must be removed');

// 3. #372: No non-clickable jargon badge "読み上げ対象" in js/eiken/app-eiken-run.js
assert.ok(!runJs.includes('読み上げ対象'), '#372: non-clickable "読み上げ対象" badge must be removed');

// 4. Runtime check: dialogue vocab item on wrong, correct, and IDK
function makeEl(tag, attrs = {}, ...children) {
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    className: attrs.class || '',
    id: attrs.id || '',
    hidden: !!attrs.hidden,
    disabled: !!attrs.disabled,
    style: { cssText: attrs.style || '' },
    children: [],
    dataset: {},
    onclick: attrs.onclick || null,
    addEventListener() {},
    appendChild(c) { if (c != null) this.children.push(c); return c; },
    append(...cs) { cs.forEach(c => { if (c != null) this.children.push(c); }); },
    replaceChildren(...cs) { this.children = cs.filter(c => c != null); },
    get textContent() {
      return this.children.map(c => typeof c === 'string' ? c : (c && c.textContent) || '').join(' ');
    },
    set textContent(v) { this.children = [String(v)]; }
  };
  children.forEach(c => { if (c != null) node.children.push(c); });
  return node;
}

const dom = {
  ekExplainBox: makeEl('div', { id: 'ekExplainBox', hidden: true }),
  btnEkNext: makeEl('button', { id: 'btnEkNext', hidden: true }),
  ekProgress: makeEl('div', { id: 'ekProgress' }),
  ekScoreBadge: makeEl('div', { id: 'ekScoreBadge' }),
  ekPlayBody: makeEl('div', { id: 'ekPlayBody' })
};

let spoken = null;
const sandbox = {
  window: { speechSynthesis: { cancel() {} } },
  document: { createElement: (t) => makeEl(t), getElementById: (id) => dom[id] || null },
  setTimeout: () => 1,
  clearTimeout: () => {},
  Date
};
vm.runInNewContext(studyJs, sandbox);

const mod = sandbox.window.EigoFlowEikenStudy.create({
  EK: { kind: 'part', grade: '5', partKey: 'vocab', idx: 0, ok: 0, ng: 0, missed: [], queue: [1, 2], answered: false, reviewLog: [] },
  DATA: { settings: { sound: true }, eiken: { weak: {}, mastered: {}, streak: 0 }, stats: { today: 0, total: 0 } },
  $: (id) => (dom[id] || (dom[id] = makeEl('div', { id }))),
  el: makeEl,
  sfx: { ok() {}, nudge() {}, tap() {} },
  soundAllowed: () => true,
  speakNow: (arg) => { spoken = arg; },
  saveData: () => {},
  applySettingsUI: () => {},
  p106GetWeakList: () => [],
  recordStudyActivity: () => {},
  kmState: () => ({ eikenSolved: {} }),
  p116CheckSpeed: () => null,
  p104RecordFsrs: () => ({}),
  ekWeakMap: () => ({}),
  ekSolvedMap: () => ({}),
  updateEikenHomeBadge: () => {},
  p108BuildHiddenCoreBox: () => null,
  getLocalDateStr: () => '2026-12-17',
  KUMON_UNITS: []
});

const dlgItem = {
  id: 'ev5_13',
  _part: 'vocab',
  q: "A: (   ) bag is this?\nB: It is Ken's bag.",
  opts: ['Who', 'Whose', 'Where', 'When'],
  ans: 1,
  exp: '「誰の〜」と所有を尋ねるときは Whose。',
  full: 'Whose bag is this?'
};

for (const [label, isOk, chosen] of [
  ['wrong', false, 'Who'],
  ['correct', true, 'Whose'],
  ['idk', false, '（分からない）']
]) {
  spoken = null;
  mod.recordEikenAnswerBase(dlgItem, isOk, dlgItem.exp, chosen);
  const txt = dom.ekExplainBox.textContent;
  assert.ok(!txt.includes('内容と合わないよ'), `#369 (${label}): template must not appear`);
  assert.ok(!txt.includes('根拠を確認しよう'), `#369 (${label}): template must not appear`);

  // #372: Direct child must be DIV.ek-explain-audio-row (NOT direct BUTTON) so kumon-promotion.js does NOT fold it into <details>
  const audioRow = dom.ekExplainBox.children.find(c => c && c.tagName === 'DIV' && String(c.className).includes('ek-explain-audio-row'));
  assert.ok(audioRow, `#372 (${label}): dialogue replay button must be wrapped in DIV.ek-explain-audio-row so it stays up front`);
  const replayBtn = audioRow.children.find(c => c && c.tagName === 'BUTTON');
  assert.ok(replayBtn && replayBtn.textContent.includes('会話をAから聞く'), `#372 (${label}): upfront button must say 会話をAから聞く`);

  // Clicking plays full A -> B in order
  replayBtn.onclick();
  assert.ok(Array.isArray(spoken) && spoken.length === 2, `#372 (${label}): replay must speak [A, B]`);
  assert.ok(spoken[0].includes('Whose bag is this?') && spoken[1].includes("It is Ken's bag."), `#372 (${label}): replay order must be A -> B, got ${JSON.stringify(spoken)}`);
}

console.log('PASS: phase-291-explain-card-issue369-372');
