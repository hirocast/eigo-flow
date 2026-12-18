// Phase 365 regression tests:
// 1. #573: Story 3-step live strip + quizPassed-before-overlap guidance + single canonical completion banner + unified '✕ とじる' close buttons + dictation interior duration label
// 2. #574: Core logic word episode modal pre-filters & top-sorts exact linked word (stripping word_ prefix) and aligns focused card at top after showModal()
import assert from 'node:assert/strict';
import fs from 'node:fs';

const storySrc = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const coreModalsSrc = (fs.readFileSync('js/home/app-core-modals.js', 'utf8') + '\n' + fs.readFileSync('js/home/core-logic-modal.js', 'utf8'));
const suiteSrc = fs.readFileSync('js/fluency/study-suite-rlu-dictation.js', 'utf8') + '\n' + fs.readFileSync('js/fluency/study-suite.js', 'utf8');
const htmlSrc = fs.readFileSync('index.html', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. #573: Always-visible 3-step strip + accurate quizPassed-before-overlap guidance + no duplicate 読了済みです in ruleLine
assert.ok(
  storySrc.includes("class: 'p573-story-steps'") &&
  storySrc.includes("mkStepBtn('① 聞く'") &&
  storySrc.includes("mkStepBtn('② 重ねて言う'") &&
  storySrc.includes("mkStepBtn('③ 内容チェック'"),
  '#573: story modal must render live 3-step guide/action strip matching unlock state'
);
assert.ok(
  storySrc.includes('const isQuizUnlocked596 =') &&
  storySrc.includes("class: 'p596-quiz-locked'"),
  '#573/#596: step ③ quiz must stay locked until ①② are completed'
);
assert.ok(
  !storySrc.includes('読み方：読了済みです') &&
  storySrc.includes("ruleLine.textContent = '次の操作：もう一度聞くか「▶ 次の話へ」を押そう';") &&
  storySrc.includes("'次の操作：もう一度読むか「▶ 次の話へ」を押そう'"),
  '#573/#596: ruleLine must not duplicate completion banner wording once story is done'
);

// 2. #573: Unified close button wording ('✕ とじる') across story list, core modals, and history dialog + dictation interior duration
assert.ok(
  !storySrc.includes(", onclick: close }, '✕')"),
  '#573: story library list close button must use ✕ とじる instead of bare ✕'
);
assert.ok(
  !coreModalsSrc.includes("dlg.close(); } }, '✕')") &&
  !coreModalsSrc.includes("dlg.close(); } }, '閉じる')") &&
  coreModalsSrc.includes("dlg.close(); } }, '✕ とじる')"),
  '#573: core logic modal close buttons must unify on ✕ とじる'
);
assert.ok(
  htmlSrc.includes('data-close="dlgHistory" aria-label="閉じる">✕ とじる</button>'),
  '#573: history dialog close button must use ✕ とじる'
);
assert.ok(
  suiteSrc.includes("'✍️ 1文ディクテーション（' + (title || 'リスニング仕上げ') + '｜約2〜3分）'"),
  '#573: dictation modal interior header must display ｜約2〜3分 duration'
);

// 3. #574: Word episode jump pre-filters by normalized focusId, sorts exact match first, offers clear button, and scrolls to top after showModal
assert.ok(
  coreModalsSrc.includes("const initialFocusWord = (activeTab === 'word' && focusId) ? String(focusId).replace(/^word_/i, '').trim() : '';") &&
  coreModalsSrc.includes('let wordFilter = initialFocusWord;'),
  '#574: word tab must initialize wordFilter from normalized focusId'
);
assert.ok(
  coreModalsSrc.includes('const aRank = aLow === sortKey ? 0 : (aLow.startsWith(sortKey) ? 1 : 2);') &&
  coreModalsSrc.includes("class: 'btn xs soft p574-clear-word-filter'") &&
  coreModalsSrc.includes("'すべて表示'"),
  '#574: word tab must rank exact word match first and provide 1-tap すべて表示 clear button'
);
assert.ok(
  coreModalsSrc.includes("dlg.scrollTop = 0") &&
  coreModalsSrc.includes("scrollIntoView({ behavior: 'auto', block: 'start' })") &&
  coreModalsSrc.includes('if (!dlg.open) dlg.showModal();\n      if (!activeQuiz) scrollToFocusedCard();'),
  '#574: word modal must align focused card at top of viewport after showModal()'
);

// 4. Version parity >= v312
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 312 && swVer === appVer, `Version parity >= v312 required: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-365-story-guide-nav-and-vocab-jump-issue573-574 (v${swVer}, #573/#574 verified)`);
