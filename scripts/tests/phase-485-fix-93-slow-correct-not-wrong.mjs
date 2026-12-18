import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const fsrsSrc = fs.readFileSync('js/step/fsrs.js', 'utf8');
const focusHomeSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const pluginsSrc = fs.readFileSync('js/home/auto-nav-plugins.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Slow correct answer must NOT be graded as Again(1) or increment lapses in FSRS
const fsrsCtx = { globalThis: null, window: null };
fsrsCtx.globalThis = fsrsCtx;
fsrsCtx.window = fsrsCtx;
vm.createContext(fsrsCtx);
vm.runInContext(fsrsSrc, fsrsCtx);
const FSRS = fsrsCtx.EigoFlowFSRS;
assert.ok(FSRS, 'EigoFlowFSRS must load');

const slowGrade = FSRS.autoGrade(true, 45000, 10000);
assert.equal(slowGrade, 2, 'slow correct answer must be grade 2 (Hard), never 1 (Again/miss)');
const slowCard = FSRS.review(null, slowGrade, Date.now());
assert.equal(slowCard.lapses, 0, 'slow correct answer must keep lapses at 0');

// 2. gWeakRevenge must NOT silently fall back to startEikenPart('vocab', ...) when weak queue is empty
const gWeakBlockMatch = focusHomeSrc.match(/gWeakRevenge:\s*\(g\)\s*=>\s*\{[\s\S]*?\n\s*\},/);
assert.ok(gWeakBlockMatch, 'gWeakRevenge block must exist in js/home/app-focus-home.js');
assert.ok(!/startEikenPart\s*\(/.test(gWeakBlockMatch[0]), 'gWeakRevenge must never fall back to normal unmissed startEikenPart');

// 3. Behavioral test of a4_leech_rescue routing when ek weak queue is empty vs non-empty
const registered = [];
const storage = new Map();
const pluginCtx = {
  EigoFlowFSRS: FSRS,
  EigoFlowAutoNavHooks: { register: (fn) => registered.push(fn) },
  EigoFlowStudySuite: {
    openRapidVocabModal: (c, g) => { pluginCtx._rapidCalled.push(g); }
  },
  _rapidCalled: [],
  _p259: { buildWeakRevengeQueue: () => ({ queue: [] }) },
  localStorage: {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => { storage.set(k, String(v)); }
  },
  Date
};
pluginCtx.globalThis = pluginCtx;
pluginCtx.window = pluginCtx;
vm.createContext(pluginCtx);
vm.runInContext(pluginsSrc, pluginCtx);

let weakCalled = 0;
const makeCtx = () => ({
  tg: '3',
  silent: false,
  getKmState: () => ({
    fsrsMap: {
      'vocab:apple': { lapses: 3, reps: 4, d: 7 },
      'vocab:book': { lapses: 4, reps: 5, d: 8 },
      'vocab:desk': { lapses: 5, reps: 6, d: 9 }
    }
  }),
  actions: { gWeakRevenge: () => { weakCalled++; } }
});

let leechCard = null;
for (const fn of registered) {
  const c = fn(makeCtx());
  if (c && c.id === 'a4_leech_rescue') { leechCard = c; break; }
}
assert.ok(leechCard, 'a4_leech_rescue card must be produced for 3+ leeches');
leechCard.run();
assert.equal(weakCalled, 0, 'when ek weak queue is empty, a4_leech_rescue must not call gWeakRevenge');
assert.deepEqual(pluginCtx._rapidCalled, ['3'], 'when ek weak queue is empty, a4_leech_rescue must route to rapid vocab review');

// When ek weak queue is non-empty, it must route to gWeakRevenge
storage.clear();
pluginCtx._rapidCalled = [];
pluginCtx._p259 = { buildWeakRevengeQueue: () => ({ queue: [{ id: 'ev3_1' }] }) };
leechCard = null;
for (const fn of registered) {
  const c = fn(makeCtx());
  if (c && c.id === 'a4_leech_rescue') { leechCard = c; break; }
}
assert.ok(leechCard);
leechCard.run();
assert.equal(weakCalled, 1, 'when ek weak queue is non-empty, a4_leech_rescue must call gWeakRevenge');
assert.equal(pluginCtx._rapidCalled.length, 0);

// 4. Version parity
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 429 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-485-fix-93-slow-correct-not-wrong (v${swVer})`);
