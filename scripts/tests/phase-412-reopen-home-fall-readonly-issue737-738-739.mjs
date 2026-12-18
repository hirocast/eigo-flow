import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

// ---------------------------------------------------------------------------
// 1. #737: Home folds mock resume, part/mikan resume, pacing banner & print stack into #p735HomeMoreDetails
// ---------------------------------------------------------------------------
{
  const cardsSrc = read('js/home/app-focus-home-cards.js');
  assert.ok(cardsSrc.includes('.p262-home-mock-resume'), 'Home folds paused mock resume card into details toggle');
  assert.ok(cardsSrc.includes('.p261-home-resume-card'), 'Home folds secondary resume cards into details toggle');
  assert.ok(cardsSrc.includes('.p117-pacing-banner'), 'Home folds pacing banner into details toggle');
  assert.ok(cardsSrc.includes('.p116-print-stack'), 'Home folds print stack chips into details toggle');
  assert.ok(cardsSrc.includes('今日のリベンジ'), 'Home deduplicates repeated revenge count between hero badge and CTA');
  const freezeHome = read('js/home/app-focus-home.js');
  assert.ok(!freezeHome.includes('p735HomeMoreDetails'), 'FREEZE js/home/app-focus-home.js remains untouched');
}

// ---------------------------------------------------------------------------
// 2. #738: Falling 4-choice name & pre-start explanation unified across entry-hubs & study-vocab
// ---------------------------------------------------------------------------
{
  const hubsSrc = read('js/home/entry-hubs.js');
  const vocabSrc = read('js/vocab/study-vocab.js');
  assert.ok(!hubsSrc.includes('⚡ 落下4択（フラッシュ）'), 'Old tab name フラッシュ removed');
  assert.ok(!vocabSrc.includes('⚡ 落下4択（段階ステップ単語）'), 'Old mismatched modal heading removed');
  assert.ok(hubsSrc.includes('⚡ 落下4択（段階ステップ）'), 'Tab uses unified name 落下4択（段階ステップ）');
  assert.ok(vocabSrc.includes('⚡ 落下4択（段階ステップ）'), 'Modal heading uses unified name 落下4択（段階ステップ）');
  assert.ok(hubsSrc.includes('落下4択（段階ステップ）＝単語の定着度で8.5秒4択・文字タイル・入力が自動切替'), 'Vocab role guide matches per-word mastery behavior');
  assert.ok(vocabSrc.includes('1語ごとの定着段階に合わせて出題形式が自動で変わります'), 'Start screen explains per-word stage selection');
  assert.ok(!vocabSrc.includes('1〜5問目 落下4択'), 'No contradictory question-number-order text');
}

// ---------------------------------------------------------------------------
// 3. #739: readonly mode suppresses overcome/remaining/advance/level-up wording & mutations
// ---------------------------------------------------------------------------
{
  // 3a. numeric-display-unify.js replaces roadmap progress pill in readonly mode
  const pill = {
    className: 'p171-result-roadmap-pill',
    textContent: '🎯 英検5級 合格ロード：Step 2/5（前進 27% ｜ あと約3枚で 28%へ前進）',
    parentNode: null
  };
  const body = {
    className: 'p141-result-details-body',
    firstChild: null,
    children: [],
    insertBefore(node) {
      node.parentNode = this;
      this.children.unshift(node);
    }
  };
  const wrap = {
    hidden: false,
    querySelector(sel) {
      if (sel === '.p171-result-roadmap-pill') return pill;
      if (sel === '.p141-result-details-body') return body;
      return null;
    }
  };
  const doc = {
    documentElement: { dataset: {} },
    getElementById(id) {
      if (id === 'ekResultWrap') return wrap;
      return null;
    },
    querySelectorAll() { return []; }
  };

  const sandbox = {
    console,
    __EIGO_FLOW_READONLY__: true,
    document: doc,
    window: null
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read('js/home/numeric-display-unify.js'), sandbox);
  sandbox.EigoFlowNumericDisplayUnify.applyNumericDisplayUnify(doc, () => null, () => null);
  assert.equal(pill.hidden, true, '#739/#776: Roadmap pill is hidden in readonly mode to avoid repeating readonly notice');

  // 3b. app-eiken-study.js suppresses 克服 / 苦手残り delta in readonly mode
  const studySrc = read('js/eiken/app-eiken-study.js');
  assert.ok(studySrc.includes('🔥 苦手リベンジ（今回：正解 ${effOk}・誤答 ${wrongCnt}・分からない ${idkCnt}）'), '#739/#776: Eiken weak revenge result suppresses overcome/remaining delta in readonly without repeating readonly banner');

  // 3c. study-vocab.js guards mastery/level-up/FSRS/saveData in readonly mode
  const vocabSrc = read('js/vocab/study-vocab.js');
  assert.ok(vocabSrc.includes('var isRo739 = !!global.__EIGO_FLOW_READONLY__;'), 'study-vocab checks readonly before advancing mastery');
  assert.ok(vocabSrc.includes('確認モードのためレベルUP・マスターは記録されません'), 'study-vocab result suppresses level-up/master counts in readonly');
}

console.log('PASS phase-412-reopen-home-fall-readonly-issue737-738-739');
