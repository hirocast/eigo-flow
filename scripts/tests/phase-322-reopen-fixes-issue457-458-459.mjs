#!/usr/bin/env node
// Phase 322 (v268): Regression test for reopened Issues #457, #458, #459
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// Version parity
const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer >= 268 && swVer === appVer, `sw.js/app.js version >= 268 (got sw=${swVer}, app=${appVer})`);

// #459: Sticky next button includes current/total progress
{
  const src = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
  assert.ok(src.includes('次の問題へ（${p322Cur}/${p322Tot}問・残り${p268Rem}問） →'), '#459 sticky next button shows current/total');
  assert.ok(src.includes('結果を見る（${p322Cur}/${p322Tot}問） →'), '#459 final button shows current/total');
}

// #458: Off-topic checks email_q as well as topic, removes trademark & duplicate word count
{
  const outSrc = read('js/eiken/app-eiken-output.js');
  assert.ok(outSrc.includes("c.id === 'topic' || c.id === 'email_q'"), '#458 app-eiken-output checks email_q');
  assert.ok(!outSrc.includes('語数ジャストクリア（${isMail'), '#458 duplicate word count removed from tips');
  assert.ok(!outSrc.includes('提出前チェックOK（${preChk.structureLabel}・${preChk.wordCount}語）'), '#458 duplicate word count removed from preChk');

  const accSrc = read('js/eiken/app-writing-accent.js');
  assert.ok(accSrc.includes("c.id === 'topic' || c.id === 'email_q'"), '#458 app-writing-accent checks email_q');
  assert.ok(!accSrc.includes('Z会式 減点ゼロ5項目チェック'), '#458 trademark removed from app-writing-accent');
  assert.ok(accSrc.includes('お題に合っていません') && accSrc.includes('out.hidden = true'), '#458/#485 off-topic hides misleading high score without duplicate text');

  const navSrc = read('js/home/auto-nav-plugins.js');
  assert.ok(navSrc.includes("c.id === 'topic' || c.id === 'email_q'"), '#458 auto-nav-plugins checks email_q');
  assert.ok(!navSrc.includes('Z会式'), '#458 trademark removed from auto-nav-plugins');

  const gradSrc = read('js/core/grading.js');
  assert.ok(!gradSrc.includes('Z会論理構成'), '#458 trademark removed from grading.js');
}

// #457: Home & Growth Hub align revenge batch count, home hero deduplicated, mini revenge skips CSE card
{
  const growthSrc = (read('js/fluency/app-fluency-growth.js') + '\n' + read('js/fluency/fluency-weak-box.js'));
  assert.ok(
    growthSrc.includes('const batchCnt = Math.min(5, uniqueMisses.length);') ||
    growthSrc.includes('const batchCnt = ekWeakCnt > 0 ? Math.min(5, ekWeakCnt, uniqueMisses.length) : Math.min(5, uniqueMisses.length);'),
    '#457 growth hub caps daily revenge batch at 5'
  );
  assert.ok(growthSrc.includes('今日のリベンジ ${batchCnt}問（苦手の残り全体 ${ekWeakCnt}問）'), '#457 growth hub matches home wording');

  const homeSrc = read('js/home/app-focus-home.js');
  assert.ok(!homeSrc.includes('今日の目標クリア！（今日 ${todayActualDone}枚完了）'), '#457 home hero title deduplicated');

  const rallySrc = read('js/fluency/app-fluency-rally.js');
  assert.ok(rallySrc.includes("if (total < 10 || app.EK.mode === 'weak' || app.EK.isRevenge) return;"), '#457 skips CSE estimate card on mini revenge sheets');
}

console.log('PASS: phase-322-reopen-fixes-issue457-458-459');
