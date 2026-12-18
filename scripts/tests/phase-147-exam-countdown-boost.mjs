// ============================================================================
// Eigo Flow — Phase 147 Modular Regression Tests
// Verifies:
// 1. Exam-Countdown Boost (<= 35 days to 2027-01-15) surfaces careless & spell
//    in Slot 2 on rotation days (dayIdx % 4 === 2 / 3) with anti-stuck daily guard
// 2. Normal pedagogical order (dayIdx % 4 === 0 / 1, or > 35 days left, or G4/G5)
//    remains 100% backward compatible
// 3. Grade 3 (2024 E-mail) 46 high-frequency productive words promote to Lv.5
//    via EigoFlowStudySuite hook (load order: kumon-promotion.js <-> study-suite.js)
//    while read-only & multi-word idioms remain capped at Lv.2
// 4. Safety invariants (zero alert/confirm, zero UTC toISOString().slice(0,10))
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const kumonSrc = ['kumon-promotion.js', 'study-order.js', 'study-coach.js', 'instant-speaking.js']
  .map((f) => fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8'))
  .join('\n');
const studySrc = ['study-suite.js', 'study-bridge.js', 'study-vocab.js']
  .map((f) => fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8'))
  .join('\n');

// 1. Safety invariants
assert.ok(!/\b(alert|confirm)\s*\(/.test(kumonSrc), 'kumon-promotion.js must not call alert() or confirm()');
assert.ok(!/toISOString\(\)\.slice\(0,\s*10\)/.test(kumonSrc), 'kumon-promotion.js must not use UTC date slicing');

function makeStorage() {
  const store = new Map();
  return {
    store,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); }
    }
  };
}

// 2. Exam-Countdown Boost in EigoFlowStudyOrder (Slot 2)
{
  const { localStorage } = makeStorage();
  const calls = [];
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    localStorage
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(kumonSrc, sb, { filename: 'js/kumon/kumon-promotion.js' });

  const order = sb.EigoFlowStudyOrder;
  assert.ok(order && order.VERSION === 'phase147', 'EigoFlowStudyOrder.VERSION must be phase147');

  // 2a. Exact local calendar-day countdown calculation
  assert.equal(order.getDaysUntilEikenExam(new Date(2026, 11, 14), '2027-01-15'), 32);
  assert.equal(order.getDaysUntilEikenExam(new Date(2027, 0, 15), '2027-01-15'), 0);
  assert.equal(order.getDaysUntilEikenExam(new Date(2026, 10, 1), '2027-01-15'), 75);

  const makeCtx = (overrides = {}) => ({
    tg: '3',
    silent: true,
    todayPrintDone: 2,
    dayIndex: 2,
    nowDate: new Date(2026, 11, 14),
    examDate: '2027-01-15',
    g3Breakdown: {
      completedDomains: 0,
      totalDomains: 9,
      domains: [
        { id: 'g3vocab', label: '3級単語コース', unit: '単元', done: 1, total: 10, needsAudio: false },
        { id: 'vocab', label: '短文・会話4択', unit: '問', done: 5, total: 50, needsAudio: false },
        { id: 'careless', label: 'ケアレス撲滅', unit: '問', done: 2, total: 20, needsAudio: false },
        { id: 'spell', label: 'スペル0ミス道場', unit: '語', done: 5, total: 50, needsAudio: false }
      ]
    },
    actions: {
      g3VocabAuto: () => calls.push('g3vocab'),
      vocabBatch: () => calls.push('vocab'),
      careless: () => calls.push('careless'),
      spell: () => calls.push('spell')
    },
    ...overrides
  });

  // 2b. 32 days left + dayIndex % 4 === 2 -> careless boosted to Slot 2!
  const cCareless = order.buildPracticeCard(makeCtx({ dayIndex: 2 }));
  assert.equal(cCareless.id, 'careless', 'dayIndex % 4 === 2 within 35 days must boost careless');
  assert.equal(cCareless.countdownBoost, true);
  assert.equal(cCareless.daysUntilExam, 32);
  assert.ok(cCareless.badge.includes('本番まであと32日'), 'Badge must display exact countdown days');

  // Running it marks p147_boost_careless done today -> next Slot 2 falls back to g3vocab (anti-stuck)
  cCareless.run();
  assert.deepEqual(calls, ['careless']);
  const cAfterCareless = order.buildPracticeCard(makeCtx({ dayIndex: 2 }));
  assert.equal(cAfterCareless.id, 'g3vocab', 'Once careless boost runs today, Slot 2 must fall back to normal stage order');

  // 2c. 32 days left + dayIndex % 4 === 3 -> spell boosted to Slot 2!
  const cSpell = order.buildPracticeCard(makeCtx({ dayIndex: 3 }));
  assert.equal(cSpell.id, 'spell', 'dayIndex % 4 === 3 within 35 days must boost spell');
  assert.equal(cSpell.countdownBoost, true);
  cSpell.run();
  assert.deepEqual(calls, ['careless', 'spell']);

  // 2d. > 35 days left (75 days) -> NO countdown boost, normal g3vocab order
  const cFar = order.buildPracticeCard(makeCtx({ dayIndex: 3, nowDate: new Date(2026, 10, 1) }));
  assert.equal(cFar.id, 'g3vocab', 'Must not trigger countdown boost when > 35 days remain');

  // 2e. dayIndex 0 -> NO countdown boost even within 35 days (100% Phase 143 backward compatibility)
  const cDay0 = order.buildPracticeCard(makeCtx({ dayIndex: 0 }));
  assert.equal(cDay0.id, 'g3vocab', 'dayIndex 0 must preserve normal pedagogical stage order');
}

// 3. Grade 3 E-mail High-Frequency Productive Words Extension (both script load orders)
for (const orderMode of ['kumon-first', 'study-first']) {
  const { localStorage } = makeStorage();
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    setTimeout, clearTimeout, setInterval, clearInterval,
    localStorage
  };
  sb.window = sb;
  sb.globalThis = sb;

  if (orderMode === 'kumon-first') {
    vm.runInNewContext(kumonSrc, sb, { filename: 'js/kumon/kumon-promotion.js' });
    vm.runInNewContext(studySrc, sb, { filename: 'js/fluency/study-suite.js' });
  } else {
    vm.runInNewContext(studySrc, sb, { filename: 'js/fluency/study-suite.js' });
    vm.runInNewContext(kumonSrc, sb, { filename: 'js/kumon/kumon-promotion.js' });
  }

  const suite = sb.EigoFlowStudySuite;
  assert.ok(suite && suite.__p147EmailVocabEnhanced, `EigoFlowStudySuite must be enhanced (${orderMode})`);

  // Newly promoted G3 E-mail words must reach Lv.5
  for (const w of ['reply', 'concert', 'museum', 'station', 'arrive', 'excited', 'recommend', 'celebrate', 'festival', 'restaurant']) {
    assert.equal(suite.isProductiveVocab({ en: w, grade: '3' }), true, `${w} must be productive (${orderMode})`);
    assert.equal(suite.getVocabMaxLevel({ en: w, grade: '3' }), 5, `${w} maxLevel must be 5 (${orderMode})`);
  }

  // Advance mastery on a newly promoted word ('concert') all the way to Lv.5
  const ks = {};
  const a1 = suite.advanceKotobaMastery(ks, { en: 'concert', grade: '3' }, true);
  assert.equal(a1.next, 2);
  assert.equal(a1.maxLevel, 5);
  assert.equal(a1.mastered, false);
  suite.advanceKotobaMastery(ks, { en: 'concert', grade: '3' }, true); // -> 3
  suite.advanceKotobaMastery(ks, { en: 'concert', grade: '3' }, true); // -> 4
  const a5 = suite.advanceKotobaMastery(ks, { en: 'concert', grade: '3' }, true); // -> 5
  assert.equal(a5.next, 5);
  assert.equal(a5.mastered, true);

  // Read-only & multi-word idioms MUST stay capped at Lv.2
  assert.equal(suite.isProductiveVocab({ en: 'government', grade: '3' }), false);
  assert.equal(suite.getVocabMaxLevel({ en: 'government', grade: '3' }), 2);
  assert.equal(suite.isProductiveVocab({ en: 'look forward to', grade: '3' }), false);
  assert.equal(suite.getVocabMaxLevel({ en: 'look forward to', grade: '3' }), 2);
}

console.log('PASS phase-147-exam-countdown-boost.mjs');
