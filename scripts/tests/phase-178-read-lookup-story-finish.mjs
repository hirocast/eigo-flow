// Phase 178 regression test: Read & Look Up and story extensive reading
// must advance today's print count exactly once on completion. Before this
// phase both showed completion (result screen / 読了記録) but recorded no
// print, and the story modal left home stale until reload (Phase 176
// strict audit). Voice and silent finishes both count; reopening the story
// library must never re-count a story finished earlier.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const suiteSrc = fs.readFileSync(path.join(repoRoot, 'js/fluency/study-suite-rlu-dictation.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/fluency/study-suite.js'), 'utf8');
const storySrc = fs.readFileSync(path.join(repoRoot, 'js/kumon/story-reading-finish.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

// --- source wiring + safety invariants ---
for (const sym of ['recordReadLookUpPrintOnce', 'createReadLookUpPrintSession', '__eigoFlowRecordDailyPrintDone', 'p178-print-line', '今日のプリントは']) {
  assert.ok(suiteSrc.includes(sym), `study-suite.js contains ${sym}`);
}
for (const sym of ['p100StoryModal', 'observeStoryModalText', 'createStoryFinishTracker', '__eigoFlowRecordDailyPrintDone', 'k10_story_reader', 'btnBrandHome', '次のプリントへ進む']) {
  assert.ok(storySrc.includes(sym), `story-reading-finish.js contains ${sym}`);
}
for (const [name, src] of [['study-suite.js', suiteSrc], ['story-reading-finish.js', storySrc]]) {
  assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), `${name}: no confirm()/alert()`);
  assert.ok(!/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(src), `${name}: no UTC date slice`);
  assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, `${name}: split JS under 100KB`);
}
assert.ok(indexHtml.includes('./js/kumon/story-reading-finish.js'), 'index.html loads story-reading-finish.js');
assert.ok(swJs.includes("'./js/kumon/story-reading-finish.js'"), 'sw.js precaches story-reading-finish.js');
assert.ok(
  indexHtml.indexOf('story-reading-finish.js') < indexHtml.indexOf('./js/app.js'),
  'plugin loads before app.js so the modal observer is armed first'
);

// --- load both modules in a fake window ---
const store = {};
const sandbox = {
  console,
  localStorage: {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(suiteSrc, sandbox);
vm.runInContext(storySrc, sandbox);
const suite = sandbox.EigoFlowStudySuite;
const story = sandbox.EigoFlowStoryReadingFinish;
assert.ok(suite && typeof suite.recordReadLookUpPrintOnce === 'function', 'exports recordReadLookUpPrintOnce');
assert.ok(story, 'exports EigoFlowStoryReadingFinish');

// --- Read & Look Up: records once, re-render is a no-op ---
const s1 = suite.createReadLookUpPrintSession();
let calls = 0;
const done = suite.recordReadLookUpPrintOnce(s1, () => { calls++; return 4; });
assert.equal(done.already, false, 'first completion records');
assert.equal(done.printCount, 4, 'today print count returned by recorder');
const again = suite.recordReadLookUpPrintOnce(s1, () => { calls++; return 5; });
assert.equal(again.already, true, 'second render is a no-op');
assert.equal(again.printCount, 4, 'print count unchanged on repeat');
assert.equal(calls, 1, 'recorder called exactly once (no double count)');
// A fresh session (もう1周) records again; missing recorder stays honest.
const s2 = suite.createReadLookUpPrintSession();
assert.equal(suite.recordReadLookUpPrintOnce(s2, () => 5).printCount, 5, 'new round records again');
const s3 = suite.createReadLookUpPrintSession();
assert.equal(suite.recordReadLookUpPrintOnce(s3, null).printCount, null, 'printCount null without recorder');

// --- Story reading: only in-session completion phrases count ---
assert.equal(story.detectCompletionKind('📖 サイレント読了'), null, 'old list badge does not count');
assert.equal(story.detectCompletionKind('🏅 音読マスター印'), null, 'old master badge does not count');
assert.equal(
  story.detectCompletionKind('⭕ 正解！📖 サイレント読了として100%完了を記録しました！'),
  'silent', 'silent 読了 phrase detected'
);
assert.equal(
  story.detectCompletionKind('⭕ 正解！🏅 音読マスター印を獲得・ストーリー読了を記録しました！'),
  'master', 'master 読了 phrase detected'
);
const tracker = story.createStoryFinishTracker();
let storyCalls = 0;
const recorder = () => { storyCalls++; return storyCalls + 2; };
const listText = '📚 ストーリー多読ライブラリー 読了 3/36編 📖 サイレント読了';
assert.equal(story.observeStoryModalText(tracker, listText, recorder).recorded, false, 'list view records nothing');
const silentText = '⭕ 正解！📖 サイレント読了として100%完了を記録しました！';
const first = story.observeStoryModalText(tracker, silentText, recorder);
assert.equal(first.recorded, true, 'silent finish records the print');
assert.equal(first.printCount, 3, 'today print count after silent finish');
assert.equal(tracker.pendingHomeRefresh, true, 'home refresh pending after finish');
const repeat = story.observeStoryModalText(tracker, silentText, recorder);
assert.equal(repeat.recorded, false, 'same message on screen does not double count');
assert.equal(storyCalls, 1, 'recorder called once for one story');
// Back to the list re-arms; a second story in the same session counts.
story.observeStoryModalText(tracker, listText, recorder);
const second = story.observeStoryModalText(
  tracker,
  '🏅 音読マスター印を獲得・ストーリー読了を完了しました！',
  recorder
);
assert.equal(second.recorded, true, 'second story finish records again');
assert.equal(second.printCount, 4, 'today print count after second finish');
assert.equal(tracker.finishes, 2, 'two finishes tracked');

// --- daily-done card marking ---
assert.equal(story.markCardDoneToday(sandbox.localStorage, 'k10_story_reader', '2026-12-15'), true, 'card marked done');
const daily = JSON.parse(store['eigo_flow_autonav_done_v1']);
assert.equal(daily.date, '2026-12-15', 'daily ledger date key');
assert.ok(daily.doneIds.includes('k10_story_reader'), 'k10 card in doneIds');
story.markCardDoneToday(sandbox.localStorage, 'k10_story_reader', '2026-12-15');
assert.equal(
  JSON.parse(store['eigo_flow_autonav_done_v1']).doneIds.filter((x) => x === 'k10_story_reader').length,
  1, 'no duplicate done id'
);
assert.equal(story.localDateKey(new Date(2026, 0, 5)), '2026-01-05', 'local date key zero-padded');

// --- audit-guard PDCA improvement: both finish guards actually fire ---
const guard = await import(path.join(repoRoot, 'scripts/audit-guard.mjs'));
assert.equal(typeof guard.checkReadLookUpFinishWiring, 'function', 'exports checkReadLookUpFinishWiring');
assert.equal(typeof guard.checkStoryReadingFinishWiring, 'function', 'exports checkStoryReadingFinishWiring');
const missingSuite = guard.checkReadLookUpFinishWiring([{ name: 'story-reading-finish.js', content: storySrc }]);
assert.equal(missingSuite.wired, false, 'missing study-suite is rejected');
assert.ok(missingSuite.errors.some((e) => e.includes('[READ-LOOK-UP-FINISH]')), 'tagged [READ-LOOK-UP-FINISH]');
const guttedSuite = guard.checkReadLookUpFinishWiring([{ name: 'study-suite.js', content: 'var x = 1;' }]);
assert.equal(guttedSuite.wired, false, 'gutted study-suite is rejected');
const realSuite = guard.checkReadLookUpFinishWiring([{ name: 'study-suite.js', content: suiteSrc }]);
assert.equal(realSuite.errors.length, 0, 'current study-suite passes: ' + realSuite.errors.join(' | '));
const missingStory = guard.checkStoryReadingFinishWiring([{ name: 'study-suite.js', content: suiteSrc }]);
assert.equal(missingStory.wired, false, 'missing story plugin is rejected');
assert.ok(missingStory.errors.some((e) => e.includes('[STORY-READING-FINISH]')), 'tagged [STORY-READING-FINISH]');
const guttedStory = guard.checkStoryReadingFinishWiring([{ name: 'story-reading-finish.js', content: 'var x = 1;' }]);
assert.equal(guttedStory.wired, false, 'gutted story plugin is rejected');
const realStory = guard.checkStoryReadingFinishWiring([{ name: 'story-reading-finish.js', content: storySrc }]);
assert.equal(realStory.errors.length, 0, 'current story plugin passes: ' + realStory.errors.join(' | '));

console.log('PASS: Phase 178 Read & Look Up + story reading finish (print +1 once each, home refresh, guards)');
