import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = process.cwd();
const rehearsalSrc = fs.readFileSync(`${root}/js/eiken/app-exam-rehearsal.js`, 'utf8');
const slashSrc = fs.readFileSync(`${root}/js/vocab/reading-slash-flow.js`, 'utf8');
const runSrc = fs.readFileSync(`${root}/js/eiken/app-eiken-run.js`, 'utf8');
const coreSrc = fs.readFileSync(`${root}/js/eiken/app-eiken-core.js`, 'utf8');
const finishSrc = fs.readFileSync(`${root}/js/eiken/app-eiken-finish.js`, 'utf8');
const outSrc = fs.readFileSync(`${root}/js/eiken/app-eiken-output.js`, 'utf8');
const kfSrc = fs.readFileSync(`${root}/js/vocab/app-kotoba-flow.js`, 'utf8');
const studySrc = fs.readFileSync(`${root}/js/eiken/app-eiken-study.js`, 'utf8');
const gradingSrc = fs.readFileSync(`${root}/js/core/grading.js`, 'utf8');

// 1. #778: Reading question count & word count parity
{
  const ctx = { window: {}, globalThis: {} };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.runInNewContext(slashSrc, ctx);
  const slashApi = ctx.EigoFlowReadingSlashFlow;
  assert.ok(slashApi && typeof slashApi.countEnglishWords === 'function', '#778: countEnglishWords exported');
  const cityPassage = 'Attention, Visitors!\nThe City Library will be closed on Monday, November 4, for cleaning. You can still return books using the green box next to the main entrance. On Tuesday, we will open at 9:00 a.m. as usual. Thank you for your cooperation.';
  const w1 = slashApi.countEnglishWords(cityPassage);
  const w2 = slashApi.computeWpm(cityPassage, 30000).words;
  assert.equal(w1, w2, '#778: countEnglishWords and computeWpm must return identical word count');

  // Verify app-exam-rehearsal.js delegates word count to EigoFlowReadingSlashFlow.countEnglishWords
  assert.ok(
    rehearsalSrc.includes('window.EigoFlowReadingSlashFlow.countEnglishWords(it.passage)'),
    '#778: post-answer reading WPM bar must use the same countEnglishWords as speed-reading button'
  );

  // Verify 3-step guide uses actual queueLen rather than hardcoded 5問
  const makeEl = (tag, attrs, ...children) => ({
    tag, attrs: attrs || {}, children: children.flat().filter(Boolean),
    textContent: children.flat().filter(Boolean).map(c => typeof c === 'string' ? c : (c && c.textContent) || '').join('')
  });
  const panels = slashApi.buildReadingFlowPanels(
    { passageId: 'er4_7', passage: cityPassage },
    makeEl('div', null, cityPassage),
    {
      el: makeEl,
      bridgeApi: null,
      soundAllowed: () => false,
      speakNow: () => {},
      kmState: () => ({}),
      saveData: () => {},
      grade: '4',
      queueLen: 3
    }
  );
  assert.ok(panels.flowBar.textContent.includes('③ 長文1本・今回3問'), '#778: 3-step guide reflects actual queueLen=3');
  assert.ok(!panels.flowBar.textContent.includes('③ 長文1本・5問'), '#778: 3-step guide must not hardcode 5問');
  assert.ok(runSrc.includes('queueLen: app.EK.queue.length'), '#778: app-eiken-run passes queueLen to buildReadingFlowPanels');
  assert.ok(
    coreSrc.includes('長文セット全${totalBeforeBatch}問から抜粋'),
    '#778: reading header batchTag clarifies subset vs full passage set'
  );
}

// 2. #779: Order wrong-answer feedback uses chip text (no misplaced period) + zero 直し直し duplication
{
  const gCtx = { window: {}, globalThis: {} };
  gCtx.window = gCtx;
  gCtx.globalThis = gCtx;
  vm.runInNewContext(gradingSrc, gCtx);
  const og = gCtx.EigoFlowGrading;
  assert.equal(og.formatOrderChipText('every day.'), 'every day', '#779: formatOrderChipText strips trailing period');
  assert.equal(og.formatOrderChipText('studies'), 'studies', '#779: formatOrderChipText keeps normal token');

  assert.ok(
    runSrc.includes('fmtTok779(userTok)') && runSrc.includes('fmtTok779(expTok)'),
    '#779: order wrong-position feedback quotes formatted chip text without trailing period'
  );
  assert.ok(runSrc.includes("btnCheck.textContent = '✔ 直しを確認'"), '#779: order retry button uses 直しを確認');
  assert.ok(!runSrc.includes('直し直し'), '#779: no 直し直し in app-eiken-run.js');
  assert.ok(!kfSrc.includes('直し直し'), '#779: no 直し直し in app-kotoba-flow.js');
  assert.ok(!studySrc.includes('直し直し'), '#779: no 直し直し in app-eiken-study.js');
}

// 3. #780: Readonly mode suppresses "記録済み／途中保存中" and print-count increment in mock exam & eiken run
{
  assert.ok(
    runSrc.includes("isRo780 ? '🔒 確認モード（枚数は増えません）'"),
    '#780: ekPrintNumBadge shows readonly non-increment notice in app-eiken-run.js'
  );
  assert.ok(
    outSrc.includes("isRo780 ? '🔒 確認モード（枚数は増えません）'"),
    '#780: ekPrintNumBadge shows readonly non-increment notice in app-eiken-output.js'
  );
  assert.ok(
    finishSrc.includes('確認モードのため進行やミスは保存されません') &&
    finishSrc.includes("isRo780 ? '一時中断して戻る' : '一時保存して戻る'"),
    '#780: leave-mock dialog switches to non-saved wording in readonly mode'
  );
  assert.ok(
    coreSrc.includes('確認モードのため非保存') &&
    coreSrc.includes('この画面内だけで続きから確認できます（確認モードのため記録・苦手リストへは保存されません）。'),
    '#780: mock resume banner switches to non-saved wording in readonly mode'
  );
}

console.log('[PASS] phase-428-reading-order-readonly-issue778-779-780 (#778/#779/#780 verified)');
