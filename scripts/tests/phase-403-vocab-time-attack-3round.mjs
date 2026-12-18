// Phase 403 (#666) behavior regression test:
// 1-Minute Vocab Time Attack (20-word non-repeating batch, <=2s sorting, Round 2 2x consecutive <=2s drill, Round 3 growth comparison)

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadScript(ctx, relPath) {
  const code = fs.readFileSync(new URL('../../' + relPath, import.meta.url), 'utf8');
  vm.runInContext(code, ctx, { filename: relPath });
}

const ctx = vm.createContext({ window: {}, globalThis: {}, console });
ctx.window = ctx;
ctx.globalThis = ctx;

loadScript(ctx, 'js/vocab/vocab-time-attack.js');
const api = ctx.EigoFlowVocabTimeAttack;
assert.ok(api && typeof api.buildBatch === 'function', 'EigoFlowVocabTimeAttack must be exported');
assert.equal(api.BATCH_SIZE, 20);
assert.equal(api.ROUND_MS, 60000);
assert.equal(api.FAST_THRESHOLD_MS, 2000);
assert.equal(api.DRILL_CLEAR_STREAK, 2);

// 1. 20-word batch + non-repeating pass 1
{
  const primary = Array.from({ length: 12 }, (_, i) => ({ en: `word${i}`, ja: `意味${i}`, grade: '5' }));
  const fallback = Array.from({ length: 25 }, (_, i) => ({ en: `extra${i}`, ja: `追加${i}`, grade: '5' }));
  const batch = api.buildBatch(primary, fallback, 20);
  assert.equal(batch.length, 20, 'batch must pad to 20 unique words');
  assert.equal(new Set(batch.map((w) => w.en)).size, 20, 'batch words must all be unique');

  const deck = api.createNonRepeatingDeck(batch);
  const firstPass = [];
  for (let i = 0; i < 20; i++) firstPass.push(deck.next().en);
  assert.equal(new Set(firstPass).size, 20, 'first 20 draws must not repeat any word');
  assert.equal(deck.passCount, 1);
  // 21st draw begins pass 2
  const w21 = deck.next();
  assert.ok(w21 && w21.en);
  assert.equal(deck.passCount, 2);
  console.log('PASS #666-1: 20-word unique batch & non-repeating 1st pass verified');
}

// 2. <=2s fast vs drill classification & Round 1 summary
{
  assert.equal(api.classifyAnswer(true, 1200).bucket, 'fast');
  assert.equal(api.classifyAnswer(true, 2000).bucket, 'fast');
  assert.equal(api.classifyAnswer(true, 2001).bucket, 'drill');
  assert.equal(api.classifyAnswer(false, 800).bucket, 'drill');

  const sum = api.createRoundSummary([
    { en: 'apple', ja: 'りんご', isCorrect: true, elapsedMs: 1100, bucket: 'fast' },
    { en: 'library', ja: '図書館', isCorrect: true, elapsedMs: 2600, bucket: 'drill' },
    { en: 'borrow', ja: '借りる', isCorrect: false, elapsedMs: 1400, bucket: 'drill' }
  ]);
  assert.equal(sum.score, 2);
  assert.equal(sum.fastCount, 1);
  assert.equal(sum.fastWords.length, 1);
  assert.equal(sum.drillWords.length, 2);
  console.log('PASS #666-2: <=2s sorting & Round 1 summary verified');
}

// 3. Round 2 drill: requires 2 consecutive <=2s correct answers per word
{
  const drill = api.createRound2DrillState([
    { en: 'library', ja: '図書館' },
    { en: 'borrow', ja: '借りる' }
  ]);
  assert.equal(drill.isDone(), false);

  // library: 1st fast -> streak 1 (not cleared yet)
  let r = drill.record('library', true, 1500);
  assert.equal(r.streak, 1);
  assert.equal(r.clearedNow, false);

  // library: slow (>2s) -> streak resets to 0!
  r = drill.record('library', true, 2400);
  assert.equal(r.streak, 0);
  assert.equal(r.clearedNow, false);

  // library: 2 consecutive fast -> cleared!
  assert.equal(drill.record('library', true, 1800).streak, 1);
  r = drill.record('library', true, 1200);
  assert.equal(r.clearedNow, true);
  assert.equal(r.remainingCount, 1);
  assert.equal(r.done, false);

  // borrow: 2 consecutive fast -> all done!
  assert.equal(drill.record('borrow', true, 900).streak, 1);
  r = drill.record('borrow', true, 1999);
  assert.equal(r.clearedNow, true);
  assert.equal(r.done, true);
  assert.equal(drill.isDone(), true);
  console.log('PASS #666-3: Round 2 drill 2-consecutive <=2s mastery verified');
}

// 4. Round 3 growth comparison & UI/animation wiring
{
  const r1 = { totalAnswered: 15, score: 11, fastCount: 7, avgSec: 2.6, fastWords: [], drillWords: [] };
  const r3 = { totalAnswered: 20, score: 19, fastCount: 16, avgSec: 1.4, fastWords: [], drillWords: [] };
  const cmp = api.computeGrowthComparison(r1, r3);
  assert.equal(cmp.scoreDelta, 8);
  assert.equal(cmp.fastDelta, 9);
  assert.equal(cmp.avgSecDelta, -1.2);
  assert.equal(cmp.improved, true);

  const kfSrc = fs.readFileSync(new URL('../../js/vocab/app-kotoba-flow.js', import.meta.url), 'utf8');
  const taSrc = fs.readFileSync(new URL('../../js/vocab/vocab-time-attack.js', import.meta.url), 'utf8');
  assert.ok(kfSrc.includes('btnOpenVocabTimeAttack'), 'app-kotoba-flow.js must mount #btnOpenVocabTimeAttack');
  assert.ok(taSrc.includes('p666-fly') && taSrc.includes('to-fast') && taSrc.includes('to-drill'), 'sorting animation classes must exist');
  assert.ok(!/\b(alert|confirm)\s*\(/.test(taSrc), 'vocab-time-attack.js must not call alert/confirm');
  console.log('PASS #666-4: Round 3 growth comparison & UI/animation wiring verified');
}
