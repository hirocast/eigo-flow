// Phase 380 (v326) regression guard:
// #624 chunk order UI parity, #626 writing multi-typo/word-count/score/bottom-next,
// #627 reading wrong-answer JA & pace-time sync, #628 Enter spam guard on unread choices
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const instantJs = fs.readFileSync('js/fluency/instant-speaking.js', 'utf8');
const gradingJs = fs.readFileSync('js/core/grading.js', 'utf8');
const outputJs = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
const autoNavJs = fs.readFileSync('js/home/auto-nav-plugins.js', 'utf8');
const readingJaJs = fs.readFileSync('js/data/reading-passage-ja.js', 'utf8');
const studyJs = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const rehJs = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const ansFbJs = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const finishJs = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');

// 0. Version parity >= v326
const swVer = (swJs.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1];
assert.ok(swVer && appVer && swVer === appVer && Number(swVer) >= 326, `Expected sw/app >= v326, got sw=${swVer}, app=${appVer}`);

// 1. #624: Instant speaking chunk order removes initial-cap/punctuation giveaway, supports tap-to-remove & undo-1
assert.ok(instantJs.includes('p624FormatChip'), '#624: chunk chip formatter must exist');
assert.ok(instantJs.includes('p624-picked-chip'), '#624: placed chips must be individually removable buttons');
assert.ok(instantJs.includes('p624-chunk-undo') && instantJs.includes('⌫ 1つ戻す'), '#624: 1-step undo button must exist');

// 2. #626: Grading detects ALL spelling traps without premature break; output explains 0-word template & auxiliary score; bottom next CTA
const gradeSb = { window: {} };
vm.runInNewContext(gradingJs, gradeSb);
const trapOut = gradeSb.window.EigoFlowGrading.evaluateWritingGrammarTraps(
  'I think so. I have two reasons. First, it is fun becouse my freinds are kind. Second, I can learn many things every day.'
);
const trapList = Array.isArray(trapOut) ? trapOut : ((trapOut && (trapOut.traps || trapOut.issues || trapOut.items)) || []);
const tipsText = trapList.map(t => typeof t === 'string' ? t : JSON.stringify(t)).join('\n');
assert.ok(tipsText.includes('becouse') && tipsText.includes('because'), '#626: must detect becouse typo');
assert.ok(tipsText.includes('freinds') && tipsText.includes('friends'), '#626: must also detect freinds typo in same answer');
assert.ok(outputJs.includes('型の未完成部分・挨拶は語数に含まれません'), '#626: 0-word template exclusion note must be shown');
assert.ok(outputJs.includes('📋 補助・基本チェック達成度：') && outputJs.includes('下の公式4観点・16点満点スコア'), '#626/#648: auxiliary % must point to lower official 16-pt score');
assert.ok(autoNavJs.includes('残り修正ポイント（') && autoNavJs.includes('p626-writing-bottom-next'), '#626: auto-nav plugin must show exact trap count and bottom next button');

// 3. #627: Reading question JA + wrong-answer JA explanation + pace/answer-time sync
const makeEl = (tag) => {
  const node = { tagName: tag.toUpperCase(), className: '', style: { cssText: '' }, textContent: '', children: [], dataset: {}, hidden: false, appendChild(c) { this.children.push(c); return c; } };
  return node;
};
const readSb = { window: {}, document: { createElement: makeEl } };
vm.runInNewContext(readingJaJs, readSb);
const qJa = readSb.window.EigoFlowReadingJa.getQuestionJa({ id: 'er3_11a' });
assert.ok(qJa.includes('楽器を演奏'), `#627: er3_11a question JA expected, got: ${qJa}`);
const box = readSb.window.EigoFlowReadingJa.buildBox({ _part: 'reading', id: 'er3_11a' });
assert.ok(box && box.children.some(c => c.className === 'p627-question-ja' && c.textContent.includes('楽器を演奏')), '#627: buildBox must render question JA');
assert.ok(studyJs.includes('p627-wrong-q-ja') && studyJs.includes('p627-wrong-reason-ja'), '#627: reading wrong-answer box must show question JA and wrong reason in Japanese');
assert.ok(rehJs.includes('window._p627LastElapsedMs = elapsedMs') && rehJs.includes('短時間解答のため読解速度は測定対象外'), '#627/#649: reading pace must share exact elapsedMs and guard unrealistic speed');

// Verify answer-feedback.js uses shared _p627LastElapsedMs and distinguishes same-passage Q1 vs Q2
const explainEl = makeEl('div');
explainEl.hidden = true;
const playEl = makeEl('div');
const longPassage = 'A'.repeat(450);
playEl.textContent = longPassage + ' Q1: What happens first?';
const fbSb = {
  window: {},
  document: {
    getElementById: (id) => (id === 'ekExplainBox' ? explainEl : (id === 'ekPlayBody' ? playEl : null))
  }
};
fbSb.window = fbSb;
vm.runInNewContext(ansFbJs, fbSb);
fbSb.EigoFlowAnswerFeedback.refineAnswerFeedback(10000);
playEl.textContent = longPassage + ' Q2: What happens second?';
fbSb.EigoFlowAnswerFeedback.refineAnswerFeedback(25000);
explainEl.hidden = false;
const h = makeEl('div'); h.textContent = '❌ おしい！正解は 2番';
const fsrs = makeEl('div'); fsrs.textContent = '🧠 忘却曲線で定着（学習中）: 次回 1日後 / 安定度 1日';
explainEl.children = [h, fsrs];
fbSb._p627LastElapsedMs = 6100;
fbSb.EigoFlowAnswerFeedback.refineAnswerFeedback(31100);
assert.equal(fsrs.textContent, '⏱️ 6.1秒で回答。次で取り返そう！', '#627: answer feedback time must match reading pace elapsed seconds (6.1s)');

// 4. #628: Do not auto-focus firstChoice on question load; block Enter on unread choices without Arrow focus
assert.ok(!runJs.includes('firstChoice.focus('), '#628: loadEikenQuestion must not auto-focus firstChoice');
assert.ok(runJs.includes('app.EK._p628KbdChoiceFocused = false;'), '#628: keyboard focus flag must reset on question load');
assert.ok(finishJs.includes("if (e.key === 'Enter' && !(app.EK._p628KbdChoiceFocused && choices.includes(document.activeElement)))"), '#628: Enter must be blocked on unread choices unless explicitly focused via Arrow keys');

console.log('PASS: phase-380-chunk-writing-reading-enter (#624, #626, #627, #628, v326)');
