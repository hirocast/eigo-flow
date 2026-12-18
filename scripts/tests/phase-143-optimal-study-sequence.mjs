import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const kumonModules = ['kumon-promotion.js', 'study-order.js', 'study-coach.js', 'instant-speaking.js'].map((f) => ({
  name: f,
  src: fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8')
}));
const runKumonModules = (sb) => kumonModules.forEach((m) => vm.runInNewContext(m.src, sb, { filename: m.name }));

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
  runKumonModules(sandbox);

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
      writingAuto: () => calls.push('writing_auto'),
      interviewAuto: () => calls.push('interview_auto')
    },
    ...overrides
  });

  return { sandbox, store, calls, makeCtx };
}

// 1. Full 5-Print Role-Fixed Sequence (Grade 3, Silent, Day 0):
//    Slot 0: Warm-up -> Slot 1: K15 Pattern Drill -> Slot 2: Eiken Domain (g3vocab first!) -> Slot 3: Output (Writing Bridge) -> Slot 4: K10 Story Reader
{
  const { sandbox, calls, makeCtx } = createHarness();
  const order = sandbox.EigoFlowStudyOrder;
  assert.ok(order && typeof order.selectSlotPlan === 'function', 'EigoFlowStudyOrder.selectSlotPlan must exist');

  const buildDomain = (ctx) => {
    const next = order.pickNextDomain(ctx.g3Breakdown.domains, ctx.tg, ctx.silent);
    return { id: next ? next.id : 'mock', slotRole: 'practice', title: 'Domain ' + (next && next.id), run: () => calls.push('domain:' + (next && next.id)) };
  };

  // Slot 0: Warm-up (mikan on even day)
  const s0 = order.selectSlotPlan(makeCtx({ silent: true, todayPrintDone: 0, dayIndex: 0 }), { buildDomainCard: () => buildDomain(makeCtx({ silent: true })) });
  assert.equal(s0.slotRole, 'warmup');
  assert.equal(s0.id, 'mikan_time_attack');
  s0.run();

  // Slot 1: Core Input (K15 Pattern Drill on dayIndex 0)
  const s1 = order.selectSlotPlan(makeCtx({ silent: true, todayPrintDone: 1, dayIndex: 0 }), { buildDomainCard: () => buildDomain(makeCtx({ silent: true })) });
  assert.equal(s1.slotRole, 'core_input');
  assert.equal(s1.id, 'k15_pattern_drill');
  s1.run();

  // Slot 2: Practice in Pedagogical Stage Order (g3vocab first, NEVER writing/interview!)
  const ctx2 = makeCtx({ silent: true, todayPrintDone: 2, dayIndex: 0 });
  const s2 = order.selectSlotPlan(ctx2, { buildDomainCard: () => buildDomain(ctx2) });
  assert.equal(s2.id, 'g3vocab', 'Pedagogical Stage Order must start with g3vocab before vocab/order/reading');
  s2.run();

  // Slot 3: Output (Writing Bridge for beginner writing.done = 0 < 3)
  const ctx3 = makeCtx({ silent: true, todayPrintDone: 3, dayIndex: 0 });
  const s3 = order.selectSlotPlan(ctx3, { buildDomainCard: () => buildDomain(ctx3) });
  assert.equal(s3.slotRole, 'output');
  assert.equal(s3.id, 'writing_bridge_g3');
  s3.run();

  // Zero back-to-back output: calling Slot 3 again on the same day must NOT return another writing/interview card!
  assert.equal(order.isOutputDoneToday(), true);
  const s3Repeat = order.selectSlotPlan(ctx3, { buildDomainCard: () => buildDomain(ctx3) });
  assert.notEqual(s3Repeat.id, 'writing_bridge_g3');
  assert.notEqual(s3Repeat.id, 'eiken3_writing_auto');
  assert.equal(s3Repeat.id, 'g3vocab', 'Once daily output is done, Slot 3 must fall back to practice');

  // Slot 4: Cooldown (K10 Story Reader in silent mode — never K14 Pron Lab!)
  const ctx4 = makeCtx({ silent: true, todayPrintDone: 4, dayIndex: 1 });
  const s4 = order.selectSlotPlan(ctx4, { buildDomainCard: () => buildDomain(ctx4) });
  assert.equal(s4.slotRole, 'cooldown');
  assert.equal(s4.id, 'k10_story_reader');
  s4.run();

  assert.deepEqual(calls, ['mikan:3', 'k15:3', 'domain:g3vocab', 'writing_bridge', 'k10:3']);
}

// 2. Pedagogical Stage Order progression: once g3vocab >= 85% and vocab >= 85%, picks order -> reading -> listening
{
  const { sandbox } = createHarness();
  const order = sandbox.EigoFlowStudyOrder;
  const domains = [
    { id: 'g3vocab', done: 9, total: 10, needsAudio: false },   // 90% (>=85%)
    { id: 'vocab', done: 45, total: 50, needsAudio: false },    // 90% (>=85%)
    { id: 'order', done: 10, total: 30, needsAudio: false },    // 33% (<85%)
    { id: 'reading', done: 0, total: 30, needsAudio: false },   // 0%
    { id: 'writing', done: 0, total: 30, needsAudio: false },   // excluded from Slot 2
    { id: 'interview', done: 0, total: 10, needsAudio: true }   // excluded from Slot 2
  ];
  const next = order.pickNextDomain(domains, '3', false);
  assert.equal(next.id, 'order', 'Must pick order before jumping to 0% reading or writing');
}

// 3. Foundation 1-minute recovery for Grade 3 learner with Grade 4/5 < 15% and >= 2 foundation errors
{
  const { sandbox, store, calls, makeCtx } = createHarness();
  const order = sandbox.EigoFlowStudyOrder;
  // Seed weakness log with 2 foundation errors, and mark weakness_core_logic already done today
  const d = new Date();
  const todayKey = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  store['eigo_flow_autonav_done_v1'] = JSON.stringify({ date: todayKey, doneIds: ['weakness_core_logic'] });
  store['eigo_flow_weakness_log_v1'] = JSON.stringify([
    { category: '三単現のs', detail: 'He go -> goes' },
    { category: '過去形', detail: 'yesterday' }
  ]);

  const ctx = makeCtx({ todayPrintDone: 1, gradeMasteryPct: { '5': 0, '4': 0, '3': 4 } });
  const card = order.selectSlotPlan(ctx, { buildDomainCard: () => ({ id: 'vocab', run: () => {} }) });
  assert.equal(card.id, 'p143_foundation_g4', 'Must insert 4th-grade foundation recovery on Slot 1 when G4/G5 < 15% & foundation errors >= 2');
  card.run();
  assert.deepEqual(calls, ['k15:4']);
}

// 4. Voice mode Slot 4 odd day picks K14 Pronunciation Lab
{
  const { sandbox, makeCtx } = createHarness();
  const order = sandbox.EigoFlowStudyOrder;
  const ctx = makeCtx({ silent: false, todayPrintDone: 4, dayIndex: 1 });
  const card = order.selectSlotPlan(ctx, { buildDomainCard: () => ({ id: 'vocab', run: () => {} }) });
  assert.equal(card.id, 'k14_pron_lab', 'Voice mode Slot 4 odd day must pick K14 Pronunciation Lab');
}


// 5. End-to-End Integration with js/home/auto-nav-plugins.js + js/kumon/kumon-promotion.js:
//    Verifies priority 68 Role-Fixed 5-Print pipeline cleanly overrides colliding 55-64 legacy plugins,
//    while still yielding to K1 (95) and K19 (85).
{
  const pluginsSrc = fs.readFileSync(path.join(repoRoot, 'js', 'home/auto-nav-plugins.js'), 'utf8');
  const store = {};
  const ls = {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  };
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    localStorage: ls,
    EigoFlowStudySuite: {
      openMikanTimeAttackModal: () => {},
      openRapidVocabModal: () => {},
      openWritingBridgeModal: () => {},
      openInterviewBridgeModal: () => {},
      openSentenceDictationModal: () => {},
      openReadAndLookUpModal: () => {}
    },
    EigoFlowKumonSuite: {
      PATTERN_DRILLS: [{ grade: '3', title: '受動態 5連変換' }],
      getPatternProgress: (tg) => ({ grade: tg, done: 0, total: 9, nextSet: { id: 'pat_1', title: '受動態 5連変換' } })
    },
    EIGO_FLOW_STORY_READERS: {
      getStoriesByGrade: () => [{ id: 'sr1', title: 'Story 1', sentences: [{ en: 'Hello world.' }] }],
      getMilestoneProgress: () => ({ readWords: 200, nextMilestone: 500, readStories: 2, totalStories: 36 }),
      getNextUnreadStory: () => ({ id: 'sr2', title: 'Story 2', titleJa: 'ストーリー2' })
    }
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(pluginsSrc, sb, { filename: 'auto-nav-plugins.js' });
  runKumonModules(sb);

  const baseCtx = {
    tg: '3',
    silent: true,
    dayIndex: 0,
    getKmState: () => ({ eikenSolved: {}, patternDrillDone: {}, storyReadDone: {} }),
    g3Breakdown: {
      completedDomains: 0,
      totalDomains: 9,
      domains: [
        { id: 'vocab', label: '短文・会話4択', unit: '問', done: 0, total: 50, needsAudio: false },
        { id: 'order', label: '語順整序', unit: '問', done: 0, total: 30, needsAudio: false },
        { id: 'reading', label: '長文読解', unit: '問', done: 0, total: 30, needsAudio: false },
        { id: 'writing', label: '英作文・Eメール', unit: '題', done: 0, total: 30, needsAudio: false },
        { id: 'interview', label: '二次面接カード', unit: '枚', done: 0, total: 10, needsAudio: true },
        { id: 'g3vocab', label: '3級単語コース', unit: '単元', done: 0, total: 10, needsAudio: false }
      ]
    },
    actions: {
      openPatternDrill: () => {},
      openStoryLibrary: () => {},
      openPronLab: () => {},
      openCoreLogic: () => {},
      g3VocabAuto: () => {},
      vocabBatch: () => {},
      writingAuto: () => {},
      interviewAuto: () => {},
      startPromotionExam: () => {}
    }
  };

  const hooks = sb.EigoFlowAutoNavHooks;
  const pick = (done, extra = {}) => hooks.evaluate({ ...baseCtx, todayPrintDone: done, ...extra })[0];

  assert.equal(pick(0).id, 'mikan_time_attack', 'Live Slot 0 must be warm-up (mikan_time_attack)');
  assert.equal(pick(1).id, 'k15_pattern_drill', 'Live Slot 1 must be core input (k15_pattern_drill), NOT hijacked by writing_bridge_g3');
  assert.equal(pick(2).id, 'g3vocab', 'Live Slot 2 must be pedagogical practice (g3vocab), NOT hijacked by writing_auto');
  const p3 = pick(3);
  assert.equal(p3.id, 'writing_bridge_g3', 'Live Slot 3 must be output (writing_bridge_g3)');
  p3.run();
  assert.equal(pick(4).id, 'k10_story_reader', 'Live Slot 4 must be cooldown (k10_story_reader)');

  // K19 Promotion Exam (priority 85) still cleanly outranks priority 68
  const k19Top = pick(0, { k19Status: { yearsAhead: 1, nextExam: { readyForExam: true, grade: '5', label: '英検5級', targetMinutes: 8, passRatePct: 90 } } });
  assert.equal(k19Top.id, 'k19_promotion_exam', 'K19 Promotion Exam (85) must outrank Role-Fixed slot (68)');
}

console.log('PASS phase-143-optimal-study-sequence.mjs');
