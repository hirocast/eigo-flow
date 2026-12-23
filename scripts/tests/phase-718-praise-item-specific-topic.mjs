import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const recSrc = fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v645
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 645, 'expected version >= 645, got v' + swVer);

// 2. Behavioral VM test on p643GetTopicLabel..p586PraiseText
const startIdx = recSrc.indexOf('const p643GetTopicLabel = () => {');
const endIdx = recSrc.indexOf('const p586OkSavedNotice =');
assert.ok(startIdx > 0 && endIdx > startIdx, 'Must locate p643GetTopicLabel..p586PraiseText block');
const snippet = recSrc.slice(startIdx, endIdx);

function runPraise(item, unitTitle) {
  const ctx = {
    app: { EK: { grade: item.grade || '5', reviewMode: false, _p586OkStreak: 1, _p586MasteredPoints: [] }, DATA: { settings: {} } },
    item,
    isOk: true,
    conqueredNowTotal: 0,
    p617ScriptAssisted: false,
    ekFindRelatedUnit: () => (unitTitle ? { title: unitTitle } : null)
  };
  vm.runInNewContext(`${snippet}\nthis._out = { lbl: p586ConcreteLabel, praise: p586PraiseText, mastered: app.EK._p586MasteredPoints };`, ctx);
  return ctx._out;
}

// Case A: G5 color question must NOT claim 前置詞 / want to / まとめ
const resColor = runPraise(
  {
    _part: 'vocab',
    grade: '5',
    q: 'A: What (   ) do you like?\nB: I like blue.',
    opts: ['color', 'sport', 'subject', 'food'],
    ans: 0,
    exp: 'blue（青）は色の名前→「何色が好き？」と聞いているので color が正解。'
  },
  'Unit 5-6：前置詞・want to・英検5級まとめ'
);
assert.equal(resColor.lbl, 'color', 'color question should fall back to concrete answer "color"');
assert.ok(!resColor.praise.includes('前置詞') && !resColor.praise.includes('want to') && !resColor.praise.includes('まとめ'),
  'praise must not credit untested topics: ' + resColor.praise);

// Case B: G3 indirect question (what time) must ONLY name 間接疑問文, NOT so that / 関係代名詞
const resIndir = runPraise(
  {
    _part: 'vocab',
    grade: '3',
    q: 'Please tell me (   ) the movie starts.',
    opts: ['what time', 'how many', 'which one', 'who'],
    ans: 0,
    exp: 'tell me の後ろに疑問詞＋主語＋動詞（間接疑問文）が続くので what time が正解。'
  },
  'Unit 3-6：間接疑問文・so that・関係代名詞'
);
assert.equal(resIndir.lbl, '間接疑問文', 'indirect question must narrow to 間接疑問文 only');
assert.ok(resIndir.praise.includes('間接疑問文') && !resIndir.praise.includes('so that') && !resIndir.praise.includes('関係代名詞'),
  'praise must only cite 間接疑問文: ' + resIndir.praise);

// Case C: Single-topic unit title (比較級) still works directly
const resComp = runPraise(
  {
    _part: 'vocab',
    grade: '4',
    q: 'Ken is (   ) than Tom.',
    opts: ['taller', 'tall', 'tallest', 'more tall'],
    ans: 0,
    exp: 'than があるので比較級 taller。'
  },
  'Unit 4-4：比較級'
);
assert.equal(resComp.lbl, '比較級', 'single-topic unit title must be preserved');

console.log('phase-718-praise-item-specific-topic: ALL PASS');
