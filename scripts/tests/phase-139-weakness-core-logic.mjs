import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const kumonModules = ['kumon-promotion.js', 'study-order.js', 'study-coach.js', 'instant-speaking.js'].map((f) => ({
  name: f,
  src: fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8')
}));
const kumonSrc = kumonModules.map((m) => m.src).join('\n');
const pluginsSrc = ['auto-nav-plugins.js', 'writing-coach.js']
  .map((f) => fs.readFileSync(path.join(repoRoot, 'js', f), 'utf8'))
  .join('\n');

function createHarness() {
  const store = new Map();
  let domButtonClicks = 0;

  const localStorage = {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); }
  };

  const mockCoreBtn = {
    textContent: '🧠 コアイメージ図鑑（脱丸暗記）',
    click() { domButtonClicks += 1; }
  };

  const document = {
    readyState: 'complete',
    body: null,
    querySelectorAll(sel) {
      if (sel === 'button') return [mockCoreBtn];
      return [];
    },
    getElementById() { return null; }
  };

  const sandbox = {
    console,
    Date,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    localStorage,
    document,
    EigoFlowStudySuite: {
      openRapidVocab() {},
      openMikanTimeAttack() {},
      openDictation() {},
      openReadLookUp() {},
      openWritingBridgeModal() {},
      openInterviewBridgeModal() {},
      getWritingBridgeItems() { return [{ id: 'wb1' }]; },
      getInterviewBridgeItems() { return [{ id: 'ib1' }]; }
    },
    EigoFlowKumonSuite: {
      getPatternSets() { return [{ id: 'ps1', title: 'Set 1' }]; }
    },
    EIGO_FLOW_STORY_READERS: [{ id: 'st1', title: 'Story 1', words: 120 }]
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  // Execute in exact index.html script load order: kumon-promotion.js -> auto-nav-plugins.js
  vm.runInNewContext(kumonSrc, sandbox, { filename: 'kumon-promotion.js' });
  vm.runInNewContext(pluginsSrc, sandbox, { filename: 'auto-nav-plugins.js' });

  return {
    sandbox,
    localStorage,
    getDomButtonClicks: () => domButtonClicks,
    makeCtx(overrides = {}) {
      return {
        tg: '3',
        silent: true,
        todayPrintDone: 1,
        dayIndex: 0,
        actions: {
          openPatternDrill() {},
          openStoryLibrary() {},
          openPronLab() {},
          openWriting() {},
          openInterview() {},
          ...(overrides.actions || {})
        },
        ...overrides
      };
    }
  };
}

// 1. Safety checks
assert.ok(!/\b(alert|confirm)\s*\(/.test(kumonSrc), 'kumon-promotion.js must not call alert() or confirm()');
assert.ok(!/toISOString\(\)\.slice\(0,\s*10\)/.test(kumonSrc), 'kumon-promotion.js must not use UTC date slicing');

// 2. Regular daily rotation (core_logic_auto) works even with empty weakness log,
//    and preserves existing Grade 3 Slot 1 indices (dayIndex 2 = writing_bridge_g3, dayIndex 3 = interview_bridge_g3)
{
  const h = createHarness();
  const hooks = h.sandbox.EigoFlowAutoNavHooks;
  const nav = h.sandbox.EigoFlowCoreLogicNav;
  assert.ok(hooks && typeof hooks.evaluate === 'function', 'EigoFlowAutoNavHooks.evaluate must exist');
  assert.ok(nav && typeof nav.openCoreLogicGuide === 'function', 'EigoFlowCoreLogicNav.openCoreLogicGuide must exist');

  assert.equal(nav.analyzeWeaknessForCoreLogic().shouldTrigger, false, 'Empty weakness log must not trigger weakness_core_logic');

  // Grade 3 silent Slot 1, dayIndex 2 -> still writing_bridge_g3 (no regression)
  const g3Day2 = hooks.evaluate(h.makeCtx({ tg: '3', silent: true, todayPrintDone: 1, dayIndex: 2 }));
  assert.equal(g3Day2[0].id, 'writing_bridge_g3', 'Grade 3 dayIndex 2 must remain writing_bridge_g3');

  // Grade 3 silent Slot 1, dayIndex 4 -> core_logic_auto (priority 56)
  const g3Day4 = hooks.evaluate(h.makeCtx({ tg: '3', silent: true, todayPrintDone: 1, dayIndex: 4 }));
  assert.equal(g3Day4[0].id, 'core_logic_auto', 'Grade 3 silent Slot 1 dayIndex 4 must rank core_logic_auto #1');
  assert.equal(g3Day4[0].priority, 56, 'core_logic_auto rotation priority must be 56');

  // Running core_logic_auto clicks the live コアイメージ図鑑 DOM button & marks done today (anti-stuck)
  g3Day4[0].run();
  assert.equal(h.getDomButtonClicks(), 1, 'Running core_logic_auto must open コアイメージ図鑑 via live DOM button fallback');

  const afterRun = hooks.evaluate(h.makeCtx({ tg: '3', silent: true, todayPrintDone: 1, dayIndex: 4 }));
  assert.ok(!afterRun.some((c) => c.id === 'core_logic_auto'), 'core_logic_auto must not repeat on the same day after running');

  // Grade 5 voice Slot 1, dayIndex 2 -> core_logic_auto
  const hVoice = createHarness();
  const g5Voice = hVoice.sandbox.EigoFlowAutoNavHooks.evaluate(
    hVoice.makeCtx({ tg: '5', silent: false, todayPrintDone: 1, dayIndex: 2 })
  );
  assert.equal(g5Voice[0].id, 'core_logic_auto', 'Grade 5 voice Slot 1 dayIndex 2 must rank core_logic_auto #1');
}

// 3. Weakness-log triggered priority insertion (weakness_core_logic, priority 64)
{
  const h = createHarness();
  const wl = h.sandbox.EigoFlowWeaknessLog;
  const hooks = h.sandbox.EigoFlowAutoNavHooks;
  assert.ok(wl && typeof wl.record === 'function', 'EigoFlowWeaknessLog.record must exist');

  // 1 mistake alone does not interrupt
  wl.record({
    mode: 'writing',
    category: '前置詞',
    question: 'I went to Kyoto.',
    userAnswer: 'I went Kyoto.',
    correction: 'went to Kyoto',
    detail: 'go の後ろに前置詞 to が抜けています'
  });
  const afterOne = hooks.evaluate(h.makeCtx({ tg: '3', silent: true, todayPrintDone: 1, dayIndex: 0 }));
  assert.ok(!afterOne.some((c) => c.id === 'weakness_core_logic'), '1 mistake alone must not trigger weakness_core_logic');

  // 2nd mistake triggers weakness_core_logic at priority 64
  wl.record({
    mode: 'quiz',
    category: '前置詞',
    question: 'listen ___ music',
    userAnswer: 'listen music',
    correction: 'listen to music',
    detail: 'listen to の前置詞 to が必要です'
  });
  const afterTwo = hooks.evaluate(h.makeCtx({ tg: '3', silent: true, todayPrintDone: 1, dayIndex: 0 }));
  assert.ok(afterTwo.length > 0, 'evaluate must return candidates');
  assert.equal(afterTwo[0].id, 'weakness_core_logic', 'weakness_core_logic must rank #1 at priority 64');
  assert.equal(afterTwo[0].priority, 64, 'weakness_core_logic priority must be 64');
  assert.ok(afterTwo[0].badge.includes('前置詞'), 'badge must reflect top weakness category');

  // Direct ctx.actions.openCoreLogic call
  let actionTab = null;
  const withAction = hooks.evaluate(
    h.makeCtx({
      tg: '3',
      silent: true,
      todayPrintDone: 1,
      dayIndex: 0,
      actions: {
        openCoreLogic(tab) { actionTab = tab; }
      }
    })
  );
  withAction[0].run();
  assert.equal(actionTab, 'grammar', 'openCoreLogic action must be called with grammar tab');

  // Anti-stuck: once completed today, weakness_core_logic does not repeat
  const afterDone = hooks.evaluate(h.makeCtx({ tg: '3', silent: true, todayPrintDone: 1, dayIndex: 0 }));
  assert.ok(!afterDone.some((c) => c.id === 'weakness_core_logic'), 'weakness_core_logic must not repeat once completed today');
}

console.log('PASS phase-139-weakness-core-logic.mjs');
