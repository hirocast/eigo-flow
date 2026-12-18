import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const kumonModules = ['kumon/kumon-promotion.js', 'vocab/study-order.js', 'core/study-coach.js', 'fluency/instant-speaking.js'].map((f) => ({
  name: f,
  src: fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8')
}));

function createHarness() {
  const store = {};
  const localStorage = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
  const calls = [];
  const sandbox = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    localStorage,
    EigoFlowStudySuite: {
      openMikanTimeAttackModal: (_ctx, tg) => calls.push('mikan:' + tg),
      openRapidVocabModal: (_ctx, tg) => calls.push('s11:' + tg),
      openWritingBridgeModal: () => calls.push('writing_bridge'),
      openInterviewBridgeModal: () => calls.push('interview_bridge'),
      openSentenceDictationModal: () => calls.push('s10_dictation'),
      openReadAndLookUpModal: () => calls.push('s9_read_lookup')
    },
    EigoFlowKumonSuite: {
      getPatternProgress: (tg) => ({ grade: tg, done: 0, total: 9, nextSet: { id: 'pat_1', title: '受動態 5連変換' } })
    },
    EIGO_FLOW_STORY_READERS: {
      getStoriesByGrade: () => [{ id: 'sr1', title: 'Story 1', sentences: [{ en: 'Hello world.' }] }],
      getMilestoneProgress: () => ({ readWords: 200, nextMilestone: 500, readStories: 2, totalStories: 36 }),
      getNextUnreadStory: () => ({ id: 'sr2', title: 'Story 2', titleJa: 'ストーリー2' })
    }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  kumonModules.forEach((m) => vm.runInNewContext(m.src, sandbox, { filename: m.name }));

  const makeCtx = (overrides = {}) => ({
    tg: '3',
    silent: false,
    todayPrintDone: 0,
    dayIndex: 0,
    gradeMasteryPct: { '5': 50, '4': 50, '3': 10 },
    g3Breakdown: {
      completedDomains: 0,
      totalDomains: 9,
      domains: [
        { id: 'vocab', label: '短文・会話4択', unit: '問', done: 0, total: 50, needsAudio: false },
        { id: 'order', label: '語順整序', unit: '問', done: 0, total: 30, needsAudio: false },
        { id: 'reading', label: '長文読解', unit: '問', done: 0, total: 30, needsAudio: false },
        { id: 'listening', label: 'リスニング', unit: '問', done: 0, total: 30, needsAudio: false },
        { id: 'careless', label: 'ケアレス撲滅', unit: '問', done: 0, total: 20, needsAudio: false },
        { id: 'writing', label: '英作文・Eメール', unit: '題', done: 0, total: 30, needsAudio: false },
        { id: 'spell', label: 'スペル0ミス道場', unit: '語', done: 0, total: 50, needsAudio: false },
        { id: 'interview', label: '二次面接カード', unit: '枚', done: 0, total: 10, needsAudio: true },
        { id: 'g3vocab', label: '3級単語コース', unit: '単元', done: 0, total: 10, needsAudio: false }
      ]
    },
    actions: {
      openPatternDrill: (g) => calls.push('k15:' + g),
      openStoryLibrary: (g) => calls.push('k10:' + g),
      openPronLab: () => calls.push('k14'),
      openCoreLogic: () => calls.push('core_logic'),
      g3VocabAuto: () => calls.push('g3vocab'),
      vocabBatch: () => calls.push('vocab'),
      orderBatch: () => calls.push('order'),
      readingBatch: () => calls.push('reading'),
      listeningBatch: () => calls.push('listening'),
      careless: () => calls.push('careless'),
      spell: () => calls.push('spell'),
      writingAuto: () => calls.push('writing_auto'),
      interviewAuto: () => calls.push('interview_auto')
    },
    ...overrides
  });

  return { sandbox, store, calls, makeCtx };
}

// 1. #430: 6枚目 (done=5) and 11枚目 (done=10) start with warmup (alternating mikan / s11), NOT practice fallback
{
  const { sandbox, makeCtx } = createHarness();
  const order = sandbox.EigoFlowStudyOrder;
  const pick = (done) => {
    const ctx = makeCtx({ silent: true, todayPrintDone: done, dayIndex: 0 });
    return order.selectSlotPlan(ctx, { buildDomainCard: () => order.buildPracticeCard(ctx) });
  };

  const p1 = pick(0);
  assert.equal(p1.slotRole, 'warmup', '1枚目 must be warmup');
  assert.equal(p1.id, 'mikan_time_attack');
  p1.run();

  const p2 = pick(1);
  assert.equal(p2.slotRole, 'core_input', '2枚目 must be core_input');
  p2.run();

  const p5 = pick(4);
  assert.equal(p5.slotRole, 'cooldown', '5枚目 must be cooldown');
  p5.run();

  // 6枚目 (cycle 1, slot 0): must be warmup (rotated to s11_rapid_vocab)
  const p6 = pick(5);
  assert.equal(p6.slotRole, 'warmup', '#430: 6枚目 must start with warmup');
  assert.equal(p6.id, 's11_rapid_vocab', '#430: 6枚目 rotates warmup kind');
  assert.ok(p6.badge.includes('6枚目・ウォームアップ'), '6枚目 badge must reflect print #6');
  p6.run();

  // 7枚目 (cycle 1, slot 1): core_input resumes in cycle 1
  const p7 = pick(6);
  assert.equal(p7.slotRole, 'core_input', '#430: 7枚目 resumes core_input in cycle 1');
  p7.run();

  // 10枚目 (cycle 1, slot 4): cooldown resumes in cycle 1
  const p10 = pick(9);
  assert.equal(p10.slotRole, 'cooldown', '#430: 10枚目 resumes cooldown in cycle 1');
  p10.run();

  // 11枚目 (cycle 2, slot 0): even after both mikan & s11 ran earlier today, 11枚目 STILL starts with warmup
  const p11 = pick(10);
  assert.equal(p11.slotRole, 'warmup', '#430: 11枚目 must still start with warmup');
  assert.equal(p11.id, 'mikan_time_attack', '#430: 11枚目 rotates back to mikan_time_attack');
  assert.ok(p11.badge.includes('11枚目・ウォームアップ'), '11枚目 badge must reflect print #11');
}

// 2. #431 & #435: New practice domains rotate across runs & sets instead of sticking on g3vocab until 85%
{
  const { sandbox, makeCtx } = createHarness();
  const order = sandbox.EigoFlowStudyOrder;
  const seen = [];
  for (let i = 0; i < 7; i++) {
    const ctx = makeCtx({ silent: false, todayPrintDone: 2 + i * 5, dayIndex: 0 });
    const card = order.buildPracticeCard(ctx);
    assert.ok(card, `practice card ${i} must exist`);
    seen.push(card.id);
    card.run();
  }
  assert.deepEqual(
    seen,
    ['g3vocab', 'vocab', 'order', 'reading', 'listening', 'careless', 'spell'],
    '#431: must rotate cleanly through all 7 Grade 3 practice domains without sticking until 85%'
  );

  // Next day (todayPrintDone resets to 2): rotation persists via localStorage and avoids repeating 'spell'
  const nextDayCard = order.buildPracticeCard(makeCtx({ silent: false, todayPrintDone: 2, dayIndex: 1 }));
  assert.notEqual(nextDayCard.id, 'spell', '#431: next day must not repeat immediately preceding domain');
  assert.equal(nextDayCard.id, 'g3vocab', '#431: wraps cleanly to start of unfinished domains');
}

// 3. #431 zero-gap guarantee: once all domains >= 85%, finishes remaining < 100% domains (also avoiding back-to-back repeat)
{
  const { sandbox } = createHarness();
  const order = sandbox.EigoFlowStudyOrder;
  const nearDone = [
    { id: 'g3vocab', done: 9, total: 10, needsAudio: false },
    { id: 'vocab', done: 46, total: 50, needsAudio: false },
    { id: 'order', done: 30, total: 30, needsAudio: false }
  ];
  const d1 = order.pickNextDomain(nearDone, '3', false);
  assert.equal(d1.id, 'g3vocab', 'picks lowest unfinished domain when all >= 85%');
  const d2 = order.pickNextDomain(nearDone, '3', false, { lastDomainId: 'g3vocab' });
  assert.equal(d2.id, 'vocab', 'rotates to remaining <100% domain instead of repeating lastDomainId');
}

// 4. #435: Review (weak revenge & FSRS due review) strictly precedes study-order domain rotation in p85ComputeFocusPlan
{
  const focusSrc = fs.readFileSync(path.join(repoRoot, 'js', 'home/focus-home-plan.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js', 'home/app-focus-home.js'), 'utf8');
  // Grade 5/4 branch
  const weak54Idx = focusSrc.indexOf('else if (bG.weakCount > 0)');
  const fsrs54Idx = focusSrc.indexOf('else if ((fsrsDueCount || 0) > 0 && actions.fsrsDueReview)', weak54Idx);
  const plugin54Idx = focusSrc.indexOf('else if (topPlugin && (Number(topPlugin.priority) || 0) >= 50)', fsrs54Idx);
  assert.ok(weak54Idx > 0 && fsrs54Idx > weak54Idx && plugin54Idx > fsrs54Idx,
    '#435: G5/G4 weak revenge and FSRS due review must strictly precede study-order (priority 68) new-item rotation');
  // Grade 3 branch
  const weakIdx = focusSrc.indexOf('else if (g3WeakCount > 0)');
  const fsrsIdx = focusSrc.indexOf('else if ((fsrsDueCount || 0) > 0 && actions.fsrsDueReview)', weakIdx);
  const pluginIdx = focusSrc.indexOf('else if (topPlugin && (Number(topPlugin.priority) || 0) >= 50)', fsrsIdx);
  assert.ok(weakIdx > 0 && fsrsIdx > weakIdx && pluginIdx > fsrsIdx,
    '#435: G3 weak revenge and FSRS due review must strictly precede study-order (priority 68) new-item rotation');
}

// 5. Backward compatibility: corrupt localStorage rotation entry safely falls back
{
  const { sandbox, store, makeCtx } = createHarness();
  store['eigo_flow_practice_domain_rot_v1'] = '{broken-json';
  const card = sandbox.EigoFlowStudyOrder.buildPracticeCard(makeCtx({ todayPrintDone: 2 }));
  assert.equal(card.id, 'g3vocab', 'corrupt rotation state must safely fall back to stage order');
}

console.log('PASS phase-316-five-sheet-cycle-domain-rotation-issue430-431-435.mjs');
