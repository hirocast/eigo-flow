// ============================================================================
// Eigo Flow — Phase 131-132 Modular Regression Tests
// Verifies:
// 1. Grade-accurate buildVocabPool (EIKEN5/4/3_FULL_VOCAB + zero sentence pollution)
// 2. mikan 4-choice distractor generation & 3-second time-attack evaluator
// 3. Auto-nav Slot 1 (silent & voice) & Slot 4 silent fallback + anti-stuck rotation
// ============================================================================
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function createStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); }
  };
}

function loadScripts(relPaths) {
  const storage = createStorage();
  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    localStorage: storage
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  for (const rel of relPaths) {
    const full = path.join(rootDir, rel);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  }
  return sandbox;
}

const sb = loadScripts([
  'js/data/vocab-banks.js',
  'js/data/core-logic-data.js',
  'js/vocab/core-logic.js',
  'js/fluency/study-suite.js',
  'js/home/auto-nav-plugins.js'
]);

const suite = sb.EigoFlowStudySuite;
assert.ok(suite, 'EigoFlowStudySuite should be exported');
assert.equal(typeof suite.buildVocabPool, 'function', 'buildVocabPool should be exported');
assert.equal(typeof suite.buildMikan4ChoiceRound, 'function', 'buildMikan4ChoiceRound should be exported');
assert.equal(typeof suite.evaluateMikanAttempt, 'function', 'evaluateMikanAttempt should be exported');
assert.equal(typeof suite.openMikanTimeAttackModal, 'function', 'openMikanTimeAttackModal should be exported');

// 1) Grade-accurate vocab pool & zero sentence pollution
const pool = suite.buildVocabPool(null);
const g5 = pool.filter((w) => w.grade === '5');
const g4 = pool.filter((w) => w.grade === '4');
const g3 = pool.filter((w) => w.grade === '3');

assert.ok(g5.length >= 350, `Expected Grade 5 vocab >= 350, got ${g5.length}`);
assert.ok(g4.length >= 200, `Expected Grade 4 vocab >= 200, got ${g4.length}`);
assert.ok(g3.length >= 300, `Expected Grade 3 vocab >= 300, got ${g3.length}`);

const byKey = new Map(pool.map((w) => [w.en.toLowerCase(), w]));
assert.equal(byKey.get('family')?.grade, '5', '"family" must be classified as Grade 5');
assert.equal(byKey.get('arrive')?.grade, '4', '"arrive" must be classified as Grade 4');
assert.equal(byKey.get('accept')?.grade, '3', '"accept" must be classified as Grade 3');
assert.equal(byKey.has("what's your name?"), false, 'Full sentences/QA must not pollute vocab pool');
assert.equal(pool.some((w) => /[?!]$/.test(w.en)), false, 'No sentence ending in ? or ! in vocab pool');

// 2) mikan 4-choice option generator
const target = byKey.get('accept');
const round = suite.buildMikan4ChoiceRound(pool, target);
assert.ok(round, 'buildMikan4ChoiceRound should return a round object');
assert.equal(round.correctJa, target.ja, 'correctJa must match target word');
assert.equal(round.options.length, 4, '4-choice round must have exactly 4 options');
assert.equal(new Set(round.options).size, 4, 'All 4 options must be unique');
assert.ok(round.options.includes(target.ja), 'Options must include correctJa');
assert.equal(suite.buildMikan4ChoiceRound(pool, null), null, 'Null target returns null safely');

// 3) 3-second time-attack evaluator
const fastOk = suite.evaluateMikanAttempt(true, 1200, 3000);
assert.deepEqual(fastOk, { passed: true, timedOut: false, fastMastery: true, elapsedMs: 1200, timeLimitMs: 3000 });

const slowOk = suite.evaluateMikanAttempt(true, 2600, 3000);
assert.deepEqual(slowOk, { passed: true, timedOut: false, fastMastery: false, elapsedMs: 2600, timeLimitMs: 3000 });

const timedOut = suite.evaluateMikanAttempt(true, 3100, 3000);
assert.deepEqual(timedOut, { passed: false, timedOut: true, fastMastery: false, elapsedMs: 3100, timeLimitMs: 3000 });

const wrong = suite.evaluateMikanAttempt(false, 800, 3000);
assert.deepEqual(wrong, { passed: false, timedOut: false, fastMastery: false, elapsedMs: 800, timeLimitMs: 3000 });

// 4) Auto-nav Slot 1 (silent & voice) & Slot 4 silent fallback + anti-stuck memory
const openedCalls = [];
suite.openMikanTimeAttackModal = (_ctx, grade) => { openedCalls.push({ kind: 'mikan', grade }); };
suite.openRapidVocabModal = (_ctx, grade) => { openedCalls.push({ kind: 's11', grade }); };

const hooks = sb.EigoFlowAutoNavHooks;
assert.ok(hooks && typeof hooks.evaluate === 'function', 'EigoFlowAutoNavHooks.evaluate must exist');

const baseCtx = {
  tg: '4',
  todayPrintDone: 1,
  silent: true,
  dayIndex: 0,
  actions: {
    openStoryLibrary: () => {},
    openPronLab: () => {}
  }
};

const silentCards1 = hooks.evaluate(baseCtx);
const mikanCard1 = silentCards1.find((c) => c.id === 'mikan_time_attack');
assert.ok(mikanCard1, 'Slot 1 silent (dayIndex 0) must surface mikan_time_attack');
assert.equal(mikanCard1.priority, 55, 'mikan_time_attack priority should be 55');
mikanCard1.run();
assert.equal(openedCalls.length, 1);
assert.deepEqual(openedCalls[0], { kind: 'mikan', grade: '4' });

// Anti-stuck: after running mikan_time_attack today, next Slot 1 silent call rotates to s11_rapid_vocab
const silentCards2 = hooks.evaluate(baseCtx);
assert.equal(silentCards2.some((c) => c.id === 'mikan_time_attack'), false, 'mikan_time_attack must not repeat same day');
assert.ok(silentCards2.some((c) => c.id === 's11_rapid_vocab'), 'Slot 1 silent must rotate to s11_rapid_vocab after mikan');

// Voice mode Slot 1 (fresh storage)
sb.localStorage.clear();
const voiceCards = hooks.evaluate({ ...baseCtx, silent: false, dayIndex: 1 });
assert.ok(voiceCards.some((c) => c.id === 'mikan_time_attack'), 'Slot 1 voice (dayIndex 1) must surface mikan_time_attack');

// Slot 4 silent fallback: s11_rapid_vocab_silent -> mikan_time_attack_silent
sb.localStorage.clear();
const slot4Cards1 = hooks.evaluate({ ...baseCtx, todayPrintDone: 4, silent: true });
const s11Silent = slot4Cards1.find((c) => c.id === 's11_rapid_vocab_silent');
assert.ok(s11Silent, 'Slot 4 silent first surfaces s11_rapid_vocab_silent');
s11Silent.run();

const slot4Cards2 = hooks.evaluate({ ...baseCtx, todayPrintDone: 4, silent: true });
assert.ok(slot4Cards2.some((c) => c.id === 'mikan_time_attack_silent'), 'Slot 4 silent must fall back to mikan_time_attack_silent');

console.log(`PASS phase-131-mikan.mjs (vocab pool: total=${pool.length}, g5=${g5.length}, g4=${g4.length}, g3=${g3.length})`);
