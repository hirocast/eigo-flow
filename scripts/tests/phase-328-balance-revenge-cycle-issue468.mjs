import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (p) => fs.readFileSync(p, 'utf8');

// 1. Version parity (v274+)
assert.ok(/eigo-flow-v(27[4-9]|2[89]\d|[3-9]\d\d)/.test(read('sw.js')), 'sw.js cache version should be >= v274');
assert.ok(/v(27[4-9]|2[89]\d|[3-9]\d\d)/.test(read('js/app.js')), 'js/app.js version should be >= v274');

// 2. app-eiken-core.js spreads equal-weight weak items across _part buckets
const coreSrc = read('js/eiken/app-eiken-core.js');
assert.ok(coreSrc.includes('const p468Spread = (arr) =>'), '#468: p308BuildWeakRevengeQueue must spread equal-weight items by _part');

// 3. app-focus-home.js caps weak revenge to max 2 per 5-sheet cycle & prioritizes FSRS due on slot 0
const homeSrc = read('js/home/focus-home-plan.js') + '\n' + read('js/home/app-focus-home.js');
assert.ok(homeSrc.includes('p468Slot') && homeSrc.includes('p468AllowWeak') && homeSrc.includes('p468FsrsFirst'),
  '#468: p85ComputeFocusPlan must apply 5-sheet cycle balance');

// 4. Behavioral simulation of 10 consecutive sheets with 35 weak items + FSRS due + rotation plugin
const sandbox = {
  window: {
    EigoFlowAutoNavHooks: {
      evaluate: () => [{ id: 'vocab_rot', priority: 68, title: '単語ステージ', badge: '単語', desc: '新規', cta: '開始', run: () => {} }]
    },
    EigoFlowStudyOrder: null,
  },
  document: { getElementById: () => null, createElement: () => ({}) },
  localStorage: { getItem: () => null, setItem: () => {} },
  console,
  Math, Number, String, Array, Object, Set, Map, Date, JSON,
  parseInt, parseFloat, isNaN, isFinite,
};
sandbox.global = sandbox;
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(homeSrc, sandbox, { filename: 'js/home/app-focus-home.js' });

const api = sandbox.window.EigoFlowFocusHome && sandbox.window.EigoFlowFocusHome.create({ ekGrade: '3', DATA: { settings: {} }, p116GetDailyPrintStats: () => ({ done: 0, goal: 5 }) });
assert.ok(api && typeof api.p85ComputeFocusPlan === 'function', 'p85ComputeFocusPlan exported');

const picks = [];
for (let i = 0; i < 10; i++) {
  const plan = api.p85ComputeFocusPlan({
    tg: '3', silent: false, g3WeakCount: 35, g3WeakTotal: 35, fsrsDueCount: 12,
    slowCount: 0, repeatSet: null, pm: {}, listenNeedsAudio: false,
    doneCnt: 0, totalParts: 5, g3Breakdown: { domains: [], completedDomains: 0, totalDomains: 5 },
    todayPrintDone: i, revengeBatchSize: 5,
    actions: { weakRevenge: () => {}, fsrsDueReview: () => {}, g3VocabAuto: () => {} },
  });
  picks.push(plan.isRevenge ? 'revenge' : (plan.badge && plan.badge.includes('忘れかけ') ? 'fsrs' : 'new'));
}
const revCount = picks.filter(x => x === 'revenge').length;
const newCount = picks.filter(x => x === 'new').length;
assert.ok(revCount <= 4, `#468: expected <= 4 revenge sheets in 10, got ${revCount} (${picks.join(',')})`);
assert.ok(newCount >= 2, `#468: expected >= 2 new/vocab sheets in 10, got ${newCount} (${picks.join(',')})`);
assert.equal(picks[0], 'fsrs', `#468: first sheet in cycle must prioritize FSRS due review, got ${picks[0]}`);
for (let i = 1; i < picks.length; i++) {
  assert.ok(!(picks[i] === 'revenge' && picks[i - 1] === 'revenge'), `#468: revenge must not occur 2 sheets in a row (${picks.join(',')})`);
}

console.log(`PASS phase-328-balance-revenge-cycle-issue468 (10-sheet sim: ${picks.join(', ')})`);
