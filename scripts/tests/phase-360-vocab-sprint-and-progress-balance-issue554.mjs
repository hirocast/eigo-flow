// Phase 360 regression tests for #554:
// High-Speed 20-30 Word Vocab Sprint, strict deadline-ordered review, progress-based new/review balance, and daily 100-word tracker.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sprintSrc = fs.readFileSync('js/vocab/vocab-sprint.js', 'utf8');
const homeSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const cardsSrc = fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const indexSrc = fs.readFileSync('index.html', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Module registration & version parity >= v307
assert.ok(indexSrc.includes('<script src="./js/vocab/vocab-sprint.js"></script>'), '#554: index.html must load js/vocab/vocab-sprint.js');
assert.ok(swSrc.includes("'./js/vocab/vocab-sprint.js'"), '#554: sw.js ASSETS must include ./js/vocab/vocab-sprint.js');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 307 && swVer === appVer, `Version parity >= v307 required: sw=${swVer} app=${appVer}`);

// 2. Home & drawer 1-tap integration (no dead feature)
assert.ok(homeSrc.includes("id: 'btnHomeVocabSprint'") && homeSrc.includes('openHighSpeedVocabSprint'), '#554: Home must expose 1-tap high-speed vocab sprint button');
assert.ok(homeSrc.includes("id: 'p360VocabTouchPill'"), '#554: Home growth card must display today vocab touch pill');
assert.ok(cardsSrc.includes("id: 'btnDrawerVocabSprint'"), '#554: Drawer must expose high-speed vocab sprint entry');

// 3. Runtime VM tests for pickVocabBatchByProgress & daily vocab touch tracker
const sb = { console, Date, Math, Array, Object, String, Number, Boolean };
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(sprintSrc, sb, { filename: 'vocab-sprint.js' });
const api = sb.EigoFlowVocabSprint;
assert.ok(api && api.DEFAULT_BATCH_SIZE === 20 && api.SPRINT_BATCH_SIZE === 30 && api.DAILY_VOCAB_GOAL === 100);

// 3a. Strict due-date ordering (earliest overdue first) + low coverage (<35% => 50% review / 50% new)
const NOW = Date.UTC(2026, 11, 17, 12, 0, 0);
const DAY = 86400000;
const cands = [];
for (let i = 0; i < 40; i++) cands.push({ en: 'word' + i, ja: '意味' + i, grade: '3' });
const cardsLowCov = {
  'wf:word0': { dueAt: NOW - 1 * DAY, lapses: 1, s: 1 },
  'wf:word1': { dueAt: NOW - 5 * DAY, lapses: 0, s: 2 },
  'wf:word2': { dueAt: NOW - 3 * DAY, lapses: 2, s: 1 },
  'wf:word3': { dueAt: NOW - 2 * DAY, lapses: 0, s: 1 },
  'wf:word4': { dueAt: NOW - 4 * DAY, lapses: 0, s: 1 },
  'wf:word5': { dueAt: NOW - 6 * DAY, lapses: 0, s: 1 },
  'wf:word6': { dueAt: NOW - 7 * DAY, lapses: 0, s: 1 },
  'wf:word7': { dueAt: NOW - 8 * DAY, lapses: 0, s: 1 },
  'wf:word8': { dueAt: NOW - 9 * DAY, lapses: 0, s: 1 },
  'wf:word9': { dueAt: NOW - 10 * DAY, lapses: 0, s: 1 },
  'wf:word10': { dueAt: NOW - 11 * DAY, lapses: 0, s: 1 },
  'wf:word11': { dueAt: NOW - 12 * DAY, lapses: 0, s: 1 }
};
const resLow = api.pickVocabBatchByProgress(cands, cardsLowCov, 20, NOW);
assert.equal(resLow.items.length, 20);
assert.equal(resLow.stats.coveragePct, 30);
assert.equal(resLow.stats.targetReviewRatio, 0.5);
assert.equal(resLow.stats.dueCount, 10, 'At 30% coverage, 20-word batch must cap review at 50% (10) so 10 new words enter');
assert.equal(resLow.stats.unseenCount, 10);
assert.equal(resLow.items[0].en, 'word11', 'Earliest overdue (-12d) must be picked strictly first');
assert.equal(resLow.items[1].en, 'word10', 'Second earliest overdue (-11d) must be picked second');

// 3b. High coverage (>=75% => 85% review / 15% new)
const cardsHighCov = {};
for (let i = 0; i < 32; i++) cardsHighCov['wf:word' + i] = { dueAt: NOW - (i + 1) * DAY, lapses: 0, s: 2 };
const resHigh = api.pickVocabBatchByProgress(cands, cardsHighCov, 20, NOW);
assert.equal(resHigh.stats.coveragePct, 80);
assert.equal(resHigh.stats.targetReviewRatio, 0.85);
assert.equal(resHigh.stats.dueCount, 17, 'At 80% coverage, 20-word batch allocates 85% (17) to due reviews');
assert.equal(resHigh.stats.unseenCount, 3, 'Remaining 3 slots go to unseen words');

// 3c. Daily vocab touch tracker (local date)
const ks = {};
const fixedDate = new Date(2026, 11, 17, 22, 0, 0);
const t1 = api.recordDailyVocabTouch(ks, 30, null, fixedDate);
assert.equal(t1.todayCount, 30);
assert.equal(t1.pct, 30);
const t2 = api.getTodayVocabTouch(ks, fixedDate);
assert.equal(t2.todayCount, 30);

console.log(`PASS phase-360-vocab-sprint-and-progress-balance-issue554 (v${swVer}, 20/30-word sprint + strict due order verified)`);
