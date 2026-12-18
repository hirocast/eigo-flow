// Phase 390 regression tests for #595, #631, #639, #647:
// - #595: High-speed 4-choice sprint supports 30-50 words & staged pace (relaxed/no-limit -> 5s -> 3s)
// - #631: Canonical learning order preserved across vocab sprint, kotoba-flow, and spell dojo
// - #639 & #647: Unified short format names & 4-choice role catalog in entry hubs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sprintSrc = fs.readFileSync('js/vocab/vocab-sprint.js', 'utf8');
const hubsSrc = fs.readFileSync('js/home/entry-hubs.js', 'utf8');
const kfSrc = fs.readFileSync('js/vocab/app-kotoba-flow.js', 'utf8');
const writingSrc = fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');
const vocabBanksSrc = fs.readFileSync('js/data/vocab-banks.js', 'utf8');

// 1. VM test for #595 & #631 in js/vocab/vocab-sprint.js
const sbSprint = { console, Date, Math, Array, Object, String, Number, Boolean };
sbSprint.window = sbSprint;
sbSprint.globalThis = sbSprint;
vm.runInNewContext(sprintSrc, sbSprint, { filename: 'js/vocab/vocab-sprint.js' });
const vs = sbSprint.EigoFlowVocabSprint;

assert.ok(vs, 'EigoFlowVocabSprint must exist');
assert.ok(vs.SPRINT_BATCH_SIZE >= 30, '#595: default sprint batch must be >= 30 words');
assert.ok(vs.LARGE_SPRINT_BATCH_SIZE >= 50, '#595: large sprint batch must support >= 50 words');
assert.ok(Array.isArray(vs.SPRINT_PACE_MODES) && vs.SPRINT_PACE_MODES.length === 3, '#595: 3-stage pace modes required');
assert.equal(vs.SPRINT_PACE_MODES[0].id, 'relaxed');
assert.equal(vs.SPRINT_PACE_MODES[0].timeLimitMs, 0, '#595: lowest-load pace must have no time limit');
assert.equal(vs.SPRINT_PACE_MODES[1].timeLimitMs, 5000, '#595: normal pace must be 5s');
assert.equal(vs.SPRINT_PACE_MODES[2].timeLimitMs, 3000, '#595: fast pace must be 3s');

// Default pace for brand-new user is relaxed (no time limit), persisted pace is respected
assert.equal(vs.resolveSprintPace({}, null).id, 'relaxed', '#595: default pace must start at relaxed');
assert.equal(vs.resolveSprintPace({ vocabSprintPace: 'normal' }, null).id, 'normal', '#595: saved pace must be honored');
assert.equal(vs.resolveSprintPace({ vocabSprintPace: 'relaxed' }, { pace: 'fast' }).id, 'fast', '#595: explicit opt pace overrides');

// #631: Unseen words preserve canonical grade (5 -> 4 -> 3) & curriculum order instead of random shuffle
const mixedCandidates = [
  { en: 'g3_first', ja: '3級1', grade: '3' },
  { en: 'g4_first', ja: '4級1', grade: '4' },
  { en: 'g5_first', ja: '5級1', grade: '5' },
  { en: 'g5_second', ja: '5級2', grade: '5' },
  { en: 'g4_second', ja: '4級2', grade: '4' },
  { en: 'g3_second', ja: '3級2', grade: '3' }
];
const orderedBatch = vs.pickVocabBatchByProgress(mixedCandidates, {}, 6, Date.now());
assert.deepEqual(
  Array.from(orderedBatch.items, (w) => w.en),
  ['g5_first', 'g5_second', 'g4_first', 'g4_second', 'g3_first', 'g3_second'],
  '#631: unseen words must strictly follow canonical grade 5 -> 4 -> 3 learning order'
);

// 2. VM test for #639 & #647 in js/home/entry-hubs.js
const sbHub = { console, Array, Object, String, Number, Boolean };
sbHub.window = sbHub;
sbHub.globalThis = sbHub;
vm.runInNewContext(hubsSrc, sbHub, { filename: 'js/home/entry-hubs.js' });
const hubs = sbHub.EigoFlowEntryHubs;

assert.ok(Array.isArray(hubs.VOCAB_FORMAT_CATALOG) && hubs.VOCAB_FORMAT_CATALOG.length >= 5, '#639: VOCAB_FORMAT_CATALOG must list all vocab modes with roles');
const catalogKeys = new Set(hubs.VOCAB_FORMAT_CATALOG.map((x) => x.key));
for (const k of ['stages', 'sprint', 'quick4', 'rapid', 'spell']) {
  assert.ok(catalogKeys.has(k), `#639: VOCAB_FORMAT_CATALOG must include ${k}`);
}
for (const entry of hubs.VOCAB_FORMAT_CATALOG) {
  assert.ok(entry.shortName && entry.shortName.length <= 8, `#647: shortName must be concise (${entry.shortName})`);
  assert.ok(entry.role && entry.role.length >= 6, `#639: role description required for ${entry.key}`);
}
assert.equal(hubs.QUESTION_FORMAT_NAMES.vocab_stages, '絵あわせ単語', '#647: pixel-art word quiz must have short name 絵あわせ単語');
assert.equal(hubs.QUESTION_FORMAT_NAMES.vocab_sprint, 'スピード4択', '#647: sprint must have short name スピード4択');
assert.equal(hubs.resolveLegacyRoute('#sprint').mode, 'sprint', '#639: #sprint route must resolve to vocab sprint');
assert.ok(hubsSrc.includes('p639-vocab-role-guide'), '#639: vocab hub must render 4-choice role guide');

// 3. Behavior checks for #631 in kotoba-flow and spell dojo
assert.ok(kfSrc.includes('unmasteredOrdered.concat(masteredOrdered)'), '#631: kotoba-flow must preserve category learning order');
assert.ok(kfSrc.includes('絵あわせ単語'), '#647: kotoba-flow must display short format name 絵あわせ単語');

const sbSpell = {
  console, Math, Date, Set, Map, Array, Object, String, Number, Boolean,
  document: { getElementById: () => null, querySelector: () => null }
};
sbSpell.window = sbSpell;
sbSpell.globalThis = sbSpell;
vm.runInNewContext(vocabBanksSrc, sbSpell, { filename: 'js/data/vocab-banks.js' });
vm.runInNewContext(fs.readFileSync('js/eiken/writing-spell-dojo.js', 'utf8'), sbSpell, { filename: 'js/eiken/writing-spell-dojo.js' });
vm.runInNewContext(writingSrc, sbSpell, { filename: 'js/eiken/app-writing-accent.js' });
sbSpell.EigoFlowWritingAccent.create({
  $: () => null, el: () => ({}), kmState: () => ({}), saveData: () => {},
  wrapFn: () => {},
  sfx: { tap: () => {}, ok: () => {}, ng: () => {} }, toast: () => {},
  speakNow: () => {}, soundAllowed: () => false, stopSpeech: () => {},
  recordStudyActivity: () => {}, renderHome: () => {},
  EIKEN_EXAM_DATA: {}, KUMON_UNITS: []
});
const spHelper = sbSpell.EigoFlowWritingAccentSpellHelper;
const spPool = spHelper.buildExpandedPool();
assert.ok(spPool.length >= 200 && spPool.length <= 300, 'Spell dojo pool remains 200-300 words');
assert.equal(spPool[0].grade, '5', '#631: Spell dojo expanded pool must begin with Grade 5 learning order');
assert.ok(spPool.every((x) => typeof x.orderIdx === 'number'), '#631: Every spell dojo item must carry canonical orderIdx');

console.log('PASS phase-390-vocab-sprint-order-formats (#595/#631/#639/#647 verified)');
