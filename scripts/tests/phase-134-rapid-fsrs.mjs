// ============================================================================
// Eigo Flow — Phase 134 Modular Regression Tests
// Verifies:
// 1. EigoFlowStudySuite.VERSION === '1.4.0' & prioritizeVocabByFsrs export
// 2. High-lapse & overdue FSRS cards (wf: / word: keys) rank first
// 3. Balanced ~70% weak/due + ~30% unseen mix when both exist
// 4. Full weakDue -> learning -> mature fallback when no unseen words exist
// 5. Null/empty input safety & real Grade 3 vocab pool integration
// ============================================================================
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

function loadScripts(relPaths) {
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
    clearInterval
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
  'js/fluency/study-suite.js'
]);

const suite = sb.EigoFlowStudySuite;
assert.ok(suite, 'EigoFlowStudySuite must exist');
assert.equal(suite.VERSION, '1.4.0', 'VERSION should be 1.4.0');
assert.equal(typeof suite.prioritizeVocabByFsrs, 'function', 'prioritizeVocabByFsrs must be exported');

const NOW = 1765700000000;
const DAY = 86400000;

// 1) Synthetic ordering: high-lapse -> due -> unseen -> learning -> mature
const synth = [
  { en: 'mature1', ja: '熟知1', grade: '3' },
  { en: 'learn1', ja: '学習中1', grade: '3' },
  { en: 'unseen1', ja: '新出1', grade: '3' },
  { en: 'due1', ja: '期限到来1', grade: '3' },
  { en: 'lapse3', ja: '苦手3回', grade: '3' },
  { en: 'lapse1word', ja: 'wordキー苦手', grade: '3' }
];

const fsrsMap = {
  'wf:mature1': { s: 30, d: 3, reps: 5, lapses: 0, lastAt: NOW - DAY, nextDue: NOW + 29 * DAY, lastGrade: 4 },
  'wf:learn1': { s: 3, d: 5, reps: 2, lapses: 0, lastAt: NOW - DAY, nextDue: NOW + 2 * DAY, lastGrade: 3 },
  'wf:due1': { s: 2, d: 6, reps: 2, lapses: 0, lastAt: NOW - 3 * DAY, nextDue: NOW - 1000, lastGrade: 3 },
  'wf:lapse3': { s: 1, d: 8, reps: 4, lapses: 3, lastAt: NOW - DAY, nextDue: NOW + DAY, lastGrade: 1 },
  'word:lapse1word': { s: 1.5, d: 7, reps: 2, lapses: 1, lastAt: NOW - DAY, nextDue: NOW + DAY, lastGrade: 2 }
};

const resAll = suite.prioritizeVocabByFsrs(synth, fsrsMap, 6, NOW);
assert.equal(resAll.items.length, 6);
assert.deepEqual(
  resAll.items.map((w) => w.en),
  ['lapse3', 'lapse1word', 'due1', 'unseen1', 'learn1', 'mature1'],
  'Expected exact order: highest lapse -> word-key lapse -> due -> unseen -> learning -> mature'
);
assert.deepEqual(resAll.stats, { weakCount: 3, unseenCount: 1, reviewCount: 2 });

// 2) Balanced 70/30 split when both weakDue (>=10) and unseen (>=10) exist
const mixedCands = [];
const mixedFsrs = {};
for (let i = 0; i < 10; i++) {
  mixedCands.push({ en: `weak${i}`, ja: `弱点${i}`, grade: '3' });
  mixedFsrs[`wf:weak${i}`] = { s: 1 + i * 0.2, d: 7, reps: 3, lapses: 10 - i, lastAt: NOW - DAY, nextDue: NOW - 1000 };
}
for (let i = 0; i < 10; i++) {
  mixedCands.push({ en: `new${i}`, ja: `新出${i}`, grade: '3' });
}
const balanced = suite.prioritizeVocabByFsrs(mixedCands, mixedFsrs, 10, NOW);
assert.equal(balanced.items.length, 10);
assert.equal(balanced.stats.weakCount, 7, '10-word batch with ample weak & unseen should take 7 weak/due');
assert.equal(balanced.stats.unseenCount, 3, '10-word batch with ample weak & unseen should take 3 unseen');
assert.equal(balanced.stats.reviewCount, 0);
assert.equal(balanced.items[0].en, 'weak0', 'Highest-lapse word weak0 must rank #1');

// 3) No unseen words -> 100% weakDue
const onlyWeak = suite.prioritizeVocabByFsrs(mixedCands.slice(0, 10), mixedFsrs, 10, NOW);
assert.equal(onlyWeak.stats.weakCount, 10);
assert.equal(onlyWeak.stats.unseenCount, 0);

// 4) Null / empty safety
const emptyRes = suite.prioritizeVocabByFsrs([], null, 10, NOW);
assert.deepEqual(emptyRes, { items: [], stats: { weakCount: 0, unseenCount: 0, reviewCount: 0 } });

const noCardsRes = suite.prioritizeVocabByFsrs(synth, null, 4, NOW);
assert.equal(noCardsRes.items.length, 4);
assert.deepEqual(noCardsRes.stats, { weakCount: 0, unseenCount: 4, reviewCount: 0 });

// 5) Real Grade 3 vocab pool integration
const pool = suite.buildVocabPool(null).filter((w) => w.grade === '3');
assert.ok(pool.length >= 300);
const realFsrs = {
  ['wf:' + pool[0].en.toLowerCase()]: { s: 0.8, d: 8.5, reps: 3, lapses: 4, lastAt: NOW - 2 * DAY, nextDue: NOW - 500, lastGrade: 1 },
  ['wf:' + pool[1].en.toLowerCase()]: { s: 1.2, d: 7.0, reps: 2, lapses: 2, lastAt: NOW - DAY, nextDue: NOW - 100, lastGrade: 2 }
};
const realPick = suite.prioritizeVocabByFsrs(pool, realFsrs, 10, NOW);
assert.equal(realPick.items.length, 10);
assert.equal(realPick.items[0].en, pool[0].en);
assert.equal(realPick.items[1].en, pool[1].en);
assert.equal(realPick.stats.weakCount, 2);
assert.equal(realPick.stats.unseenCount, 8);

console.log(`PASS phase-134-rapid-fsrs.mjs (VERSION=${suite.VERSION}, g3Pool=${pool.length})`);
