// Phase 366 regression tests for #559:
// Reading-first recommendation weighting, story encounter word/theme tracking & minimal grammar drill throttling
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const cycleSrc = fs.readFileSync('js/vocab/reading-grammar-cycle.js', 'utf8');
const homeSrc = fs.readFileSync('js/home/focus-home-plan.js', 'utf8') + '\n' + fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const storySrc = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v313 & app-focus-home.js < 80 KiB
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 313 && swVer === appVer, `Version parity >= v313 required: sw=${swVer} app=${appVer}`);
const homeBytes = Buffer.byteLength(homeSrc, 'utf8');
assert.ok(homeBytes < 81920, `js/home/app-focus-home.js must stay < 80 KiB (got ${homeBytes}B)`);

// 2. Wiring in Home & Story Roadmap
assert.ok(
  homeSrc.includes('rankReadingFirstDomains') &&
  homeSrc.includes('pickReadingFirstStoryCard') &&
  homeSrc.includes('getStoryEncounterSummary'),
  '#559: js/home/app-focus-home.js must wire reading-first domain ranking, story card & encounter summary'
);
assert.ok(
  storySrc.includes('recordStoryEncounters') &&
  storySrc.includes('p559-story-encounter-note'),
  '#559: js/kumon/app-story-roadmap.js must record story encounters and show encounter note on completion'
);

// 3. Runtime VM verification of reading-first ranking, encounter tracking, and story recommendation
const sb = { console, Math, Array, Object, String, Number, Boolean, Date };
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(cycleSrc, sb, { filename: 'reading-grammar-cycle.js' });
const api = sb.EigoFlowReadingGrammarCycle;

// 3a. Reading leads over grammar drills (order/careless) at equal completion
const ranked = api.rankReadingFirstDomains([
  { id: 'order', done: 2, total: 10 },
  { id: 'careless', done: 2, total: 10 },
  { id: 'vocab', done: 2, total: 10 },
  { id: 'reading', done: 3, total: 10 }
], { silent: false, lastDomain: '' });
assert.equal(ranked[0].id, 'reading', '#559: reading must lead ahead of equal/near-equal grammar drills');
assert.ok(
  ranked.findIndex(d => d.id === 'order') > ranked.findIndex(d => d.id === 'vocab'),
  '#559: grammar drill (order) must be throttled behind vocab/reading'
);

// 3b. Anti-consecutive rotation preserved
const rankedAfterRead = api.rankReadingFirstDomains([
  { id: 'reading', done: 1, total: 10 },
  { id: 'g3vocab', done: 2, total: 10 },
  { id: 'order', done: 2, total: 10 }
], { silent: false, lastDomain: 'reading' });
assert.equal(rankedAfterRead[0].id, 'g3vocab', '#559/#570: must rotate away from just-finished reading domain');

// 3c. Story encounter recording feeds review queue & summary
const ks = {};
const sampleStory = {
  id: 'g3_st1',
  grade: '3',
  title: 'A Rainy Sunday',
  titleJa: '雨の日曜日',
  theme: '現在完了',
  sentences: [
    { en: 'Tom has visited Kyoto twice with his family.', ja: 'トムは家族と京都を2回訪れたことがあります。' },
    { en: 'They enjoyed traditional food and beautiful temples.', ja: '彼らは伝統的な料理と美しいお寺を楽しみました。' }
  ]
};
const wordEps = [{ w: 'visited' }, { w: 'traditional' }, { w: 'beautiful' }, { w: 'family' }];
const rec = api.recordStoryEncounters(ks, sampleStory, wordEps);
assert.equal(rec.recorded, true);
assert.ok(rec.words.includes('traditional') && rec.words.includes('beautiful'), '#559: matched episode words must be recorded');
assert.equal(ks.storyEncounterThemes['現在完了'].count, 1, '#559: story grammar theme encounter must be tracked');
assert.ok(ks.storyReviewQueue.includes('traditional'), '#559: encountered words must enter storyReviewQueue');

const sum = api.getStoryEncounterSummary(ks, '3');
assert.ok(sum.uniqueWords >= 3 && sum.themesCount === 1 && sum.reviewReadyCount >= 3);

// 3d. Reading-first story card activates on odd slot or right after reading, and skips right after story
const storyApi = { getStoriesByGrade: () => [sampleStory] };
const cardOnOdd = api.pickReadingFirstStoryCard({
  tg: '3', todayPrintDone: 1, lastDomain: '', actions: { openStoryLibrary: () => {} }, storyApi, ks
});
assert.ok(cardOnOdd && cardOnOdd.id === 'reading_first_story' && cardOnOdd.badge.includes('多読本線'));
const cardAfterStory = api.pickReadingFirstStoryCard({
  tg: '3', todayPrintDone: 1, lastDomain: 'story', actions: { openStoryLibrary: () => {} }, storyApi, ks
});
assert.equal(cardAfterStory, null, '#559: must not recommend story twice in a row');

console.log(`PASS phase-366-reading-first-recommendations-issue559 (v${swVer}, home=${homeBytes}B, #559 verified)`);
