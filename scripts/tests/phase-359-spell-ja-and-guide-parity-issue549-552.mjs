// Phase 359 regression tests:
// 1. #549: All 50 P66_WRITING_SPELLING_50 items have masked Japanese sentence translation (hintJa) rendered in .p66-spell-box
// 2. #552: Story ruleLine dynamically matches active button & step; single canonical completion banner; unified duration labels & close/back button labels
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const writingSrc = fs.readFileSync('js/eiken/writing-spell-dojo.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');
const storySrc = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const cardsSrc = fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const homeSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const hubsSrc = fs.readFileSync('js/home/entry-hubs.js', 'utf8');
const suiteSrc = fs.readFileSync('js/fluency/study-suite-rlu-dictation.js', 'utf8') + '\n' + fs.readFileSync('js/fluency/study-suite.js', 'utf8');
const htmlSrc = fs.readFileSync('index.html', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. #549: Every entry in P66_WRITING_SPELLING_50 has hintJa with masked blank （　）
const arrMatch = writingSrc.match(/const P66_WRITING_SPELLING_50 = (\[[\s\S]*?\]);/);
assert.ok(arrMatch, '#549: P66_WRITING_SPELLING_50 must exist');
const spellList = vm.runInNewContext(arrMatch[1]);
assert.equal(spellList.length, 50, '#549: P66_WRITING_SPELLING_50 must contain 50 items');
for (const item of spellList) {
  assert.ok(typeof item.hintJa === 'string' && item.hintJa.length >= 6, `#549/#567: ${item.w} must have full hintJa`);
  assert.ok(!item.hintJa.includes('（　）'), `#567: ${item.w} hintJa must be a complete sentence without （　） blank`);
  assert.ok(!item.hintJa.toLowerCase().includes(item.w.toLowerCase()), `#549: ${item.w} hintJa must not leak English answer`);
}
assert.ok(
  writingSrc.includes('p549-spell-hint-ja') && writingSrc.includes('和訳：${cur.hintJa}'),
  '#549: spell dojo must render 和訳：${cur.hintJa} inside .p66-spell-box'
);

// 2. #552: Story ruleLine updates dynamically with current step & button name, and completion banner is not duplicated
assert.ok(
  storySrc.includes("ruleLine.textContent = '読み方：いま①「🔊 まず聞く」→ ②「🎤 重ねて言う」→ ③ 下の内容チェック正解 で読了'") &&
  storySrc.includes("ruleLine.textContent = '読み方：①聞く完了 → いま②「🎤 重ねて言う」→ ③ 下の内容チェック正解 で読了'") &&
  storySrc.includes("ruleLine.textContent = '読み方：①聞く・②重ねて言う完了 → いま③「✅ 読めた（内容チェックへ）」に正解 で読了'"),
  '#552: story ruleLine must dynamically match the active button and current step'
);
assert.ok(
  storySrc.includes("raStatus.style.display = 'none';") &&
  !storySrc.includes("renderDoneBox(false);\n          renderDoneBox(false);"),
  '#552: story completion must hide raStatus so doneBox is the single canonical banner and avoid duplicate renderDoneBox call'
);

// 3. #552: Duration parity for Speaking (約2〜3分 / 3級二次面接 約5分) and Dictation (約2〜3分)
assert.ok(
  cardsSrc.includes('瞬間英作文・基礎英会話・ペラペラ（約2〜3分）／3級二次面接（約5分）・声なしOK') &&
  hubsSrc.includes('⚡ 瞬間英作文（約2〜3分・声なしOK）') &&
  hubsSrc.includes('🟢 基礎英会話（約2〜3分・声なしOK）') &&
  hubsSrc.includes('🔥 ペラペラ道場（約2〜3分・声なしOK）') &&
  hubsSrc.includes('💬 2ステップ発話（約2〜3分・声なしOK）') &&
  hubsSrc.includes('🎤 3級 二次面接（約5分・声なしOK）'),
  '#552: speaking entry and hub tab durations must match'
);
assert.ok(
  cardsSrc.includes('英検${tg}級・約2〜3分｜聞き取り＆穴埋め精聴') &&
  homeSrc.includes('1文ディクテーション（${tg}級・約2〜3分）'),
  '#552: dictation duration must be consistent (約2〜3分) across drawer and 追加で練習する'
);

// 4. #552: Unified close/back button wording across learning modals and full-screen views
assert.ok(suiteSrc.includes("'✕ とじる'"), '#552: dictation modal close button must be ✕ とじる');
assert.ok(storySrc.includes("'✕ とじる'"), '#552: story modal close button must be ✕ とじる');
assert.ok(writingSrc.includes("'✕ とじる'"), '#552: spell dojo close button must be ✕ とじる');
assert.ok(!htmlSrc.includes('← ホームへ</button>'), '#552: full-screen back buttons must unify on ← ホーム (no ← ホームへ)');

// 5. Version parity >= v306
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 306 && swVer === appVer, `Version parity >= v306 required: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-359-spell-ja-and-guide-parity-issue549-552 (v${swVer}, 50 spell hintJa + #552 parity verified)`);
