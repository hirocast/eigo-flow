import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadInCtx(files, extra = {}) {
  const ctx = vm.createContext({
    console,
    setTimeout,
    clearTimeout,
    ...extra
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  for (const f of files) {
    vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
  }
  return ctx;
}

// =========================================================================
// 1. #648: 3級英作文 — 型挿入語数・beautifull/diffrent一致・案内方向・模範解答語数・次へボタン1つ
// =========================================================================
{
  const ctx = loadInCtx(['js/core/grading.js', 'js/eiken/writing-coach.js']);
  const G = ctx.EigoFlowGrading;
  const WC = ctx.EigoFlowWritingCoach;

  // 1a. Template inserted into textarea must count actual English words (13), not 0
  const tpl = 'I think ... . I have two reasons.\nFirst, it is ... because ... .\nSecond, I can ... .';
  const meter = WC.buildLiveWritingMeterState(tpl, false);
  assert.equal(meter.wordCount, 13, '#648: template word count must be 13, not 0');
  assert.ok(meter.text.includes('13語') && !meter.text.includes('0語'), '#648: meter text must display 13語');

  // 1b. Template insert button in app-eiken-output.js must dispatch input event
  const outSrc = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
  assert.ok(outSrc.includes("ta.dispatchEvent(new Event('input', { bubbles: true }))"), '#648: template insert must dispatch input event');
  assert.ok(outSrc.includes('下の公式4観点・16点満点スコアを確認'), '#648: official score pointer must say 下の公式4観点');
  assert.ok(!outSrc.includes('上の公式4観点・16点満点スコアを確認'), '#648: stale 上の公式4観点 pointer must be removed');

  // 1c. beautifull + diffrent must BOTH be detected in traps AND offline coach merge (same denominator)
  const essay = 'I think travel is great. I have two reasons. First, we can see beautifull places. Second, we can learn diffrent cultures. So I like traveling.';
  const traps = G.evaluateWritingGrammarTraps(essay);
  assert.equal(traps.trapCount, 2, `#648: both beautifull and diffrent must be counted in traps (got ${traps.trapCount})`);
  assert.ok(traps.issues.some(s => s.includes('beautifull') && s.includes('beautiful')), '#648: traps must list beautifull -> beautiful');
  assert.ok(traps.issues.some(s => s.includes('diffrent') && s.includes('different')), '#648: traps must list diffrent -> different');

  const merged = WC.mergeAndCorrectEssay(essay, [], false);
  const spellIssues = merged.issues.filter(i => i.category === 'スペル');
  assert.equal(spellIssues.length, 2, `#648: offline coach must detect both spelling mistakes (got ${spellIssues.length})`);
  assert.ok(merged.correctedText.includes('beautiful') && merged.correctedText.includes('different'), '#648: correctedText must fix both beautifull and diffrent');

  // 1d. Pending online check must not prematurely claim "文法・スペルミスなし！"
  const coachSrc = fs.readFileSync('js/eiken/writing-coach.js', 'utf8');
  assert.ok(coachSrc.includes('オンライン精密チェック確認中'), '#648: pending online check must show confirming label instead of ミスなし');

  // 1e. All Grade 3 opinion model answers must fit within 25-35 words
  const dataCtx = loadInCtx(['js/data/core-banks.js', 'js/data/eiken-extra.js', 'js/data/g3-master-pack.js']);
  const outOfRange = [];
  const seen = new Set();
  const walk = (o) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (o.model && o.prompt && o.type !== 'email') {
      const wc = String(o.model).trim().split(/\s+/).filter(Boolean).length;
      if (wc < 25 || wc > 35) outOfRange.push({ id: o.id, wc });
    }
    Object.keys(o).forEach(k => walk(o[k]));
  };
  walk(dataCtx);
  assert.deepEqual(outOfRange, [], `#648: Grade 3 opinion models must be 25-35 words, found out-of-range: ${JSON.stringify(outOfRange)}`);

  // 1f. auto-nav-plugins.js hides topNextBtn when adding bottom next CTA so only 1 is visible
  const navSrc = fs.readFileSync('js/home/auto-nav-plugins.js', 'utf8');
  assert.ok(navSrc.includes('topNextBtn.hidden = true;'), '#648: bottom CTA must hide duplicate top next button');
}

// =========================================================================
// 2. #649: 3級長文読解 — 設問和訳1回統一・英語引用重複削除・読解ペースの誤解解消
// =========================================================================
{
  const jaSrc = fs.readFileSync('js/data/reading-passage-ja.js', 'utf8');
  assert.ok(jaSrc.includes("❓ 設問の和訳："), '#649: reading-passage-ja must use canonical ❓ 設問の和訳 label');
  assert.ok(!jaSrc.includes("❓ 設問の意味："), '#649: duplicate ❓ 設問の意味 label must be removed');

  const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
  assert.ok(studySrc.includes('const hasReadJaBox649 ='), '#649: app-eiken-study must suppress duplicate question translation when reading-passage-ja box is present');

  const fgSrc = fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8');
  assert.ok(fgSrc.includes("item._part !== 'reading'"), '#649: fluency-growth must not append English-quote .ek-compare-card on reading items');

  const rehSrc = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
  assert.ok(rehSrc.includes('短時間解答のため読解速度は測定対象外'), '#649: unrealistic >300 WPM must not praise fake speed-reading');
  assert.ok(rehSrc.includes('本文${wc}語 ÷ ${secDisplay}秒'), '#649: valid reading pace must show transparent division basis');
}

// =========================================================================
// 3. #650: リスニング解説 — 汎用テンプレート除去＋問題固有の聞き取りポイント
// =========================================================================
{
  const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
  assert.ok(studySrc.includes('p650BuildListeningPointLine'), '#650: listening explanation must build problem-specific listening point');
  assert.ok(studySrc.includes('🎧 聞き取りポイント'), '#650: listening explanation must display 🎧 聞き取りポイント');
  assert.ok(studySrc.includes('逆接・変更に注意') && studySrc.includes('数字・日時'), '#650: listening point must surface script-specific cue tags');

  const fixCtx = loadInCtx(['js/core/wrong-reason-fix.js']);
  assert.equal(
    fixCtx.EigoFlowWrongReasonFix.isTemplateWrongReasonText('本番でも同じくらい聞き取れるよう、選択肢を絞る練習を続けましょう。'),
    true,
    '#650: wrong-reason-fix must flag generic listening template text'
  );
}

console.log('phase-383-writing-reading-listening-feedback: PASS');
