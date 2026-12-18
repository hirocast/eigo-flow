#!/usr/bin/env node
/**
 * Phase 466 (#96) regression test:
 * 1. Exact repro input "I likes travel to foriegn countrys because it fun and foods is delisious."
 *    produces a clean draft with zero remaining errors ("I like to travel to foreign countries because it is fun and food is delicious.").
 * 2. LanguageTool message for "likes" containing the word "a" is classified as 主語と動詞の一致, never 冠詞・文法.
 * 3. Duplicate warnings are deduplicated in mergeAndCorrectEssay and suppressed in app-eiken-output when coach box is shown.
 * 4. sw/app version sync >= 410 and writing-coach.js stays under 78KiB dev-lint cap.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const autoNavSrc = fs.readFileSync('js/home/auto-nav-plugins.js', 'utf8');
const coachSrc = fs.readFileSync('js/eiken/writing-coach.js', 'utf8');
const outputSrc = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version sync & file-size guardrail
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.ok(swVer >= 410 && swVer === appVer, `version sync >= 410 required (sw=${swVer}, app=${appVer})`);
assert.ok(Buffer.byteLength(coachSrc, 'utf8') < 78 * 1024, 'js/eiken/writing-coach.js must remain under 78KiB');

// 2. Load auto-nav-plugins + writing-coach in VM
const sandbox = {
  window: {},
  document: {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
  },
  localStorage: { getItem: () => null, setItem: () => {} },
  console,
  setTimeout: () => {},
  clearTimeout: () => {},
  MutationObserver: class { observe() {} disconnect() {} }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(autoNavSrc, sandbox);
vm.runInContext(coachSrc, sandbox);

const ext = sandbox.EigoFlowWritingCoachExt;
const coach = sandbox.EigoFlowWritingCoach;
assert.ok(ext && typeof ext.classifyLtCategory === 'function', 'EigoFlowWritingCoachExt.classifyLtCategory must exist');
assert.ok(coach && typeof coach.mergeAndCorrectEssay === 'function', 'EigoFlowWritingCoach.mergeAndCorrectEssay must exist');

// 3. Exact #96 repro input
const repro = 'I likes travel to foriegn countrys because it fun and foods is delisious.';
const res = coach.mergeAndCorrectEssay(repro, [
  {
    offset: 2,
    length: 5,
    bad: 'likes',
    message: "The verb 'likes' is a third-person singular form; check subject-verb agreement.",
    replacements: ['like']
  }
], false);

assert.equal(
  res.correctedText,
  'I like to travel to foreign countries because it is fun and food is delicious.',
  `Draft must fix all errors in #96 repro (got: ${res.correctedText})`
);

// 4. Category classification must NOT misclassify "likes" as 冠詞・文法
const likesCat = ext.classifyLtCategory("The verb 'likes' is a third-person singular form; check subject-verb agreement.");
assert.equal(likesCat, '主語と動詞の一致', `Expected 主語と動詞の一致, got ${likesCat}`);
const artCat = ext.classifyLtCategory("Use 'an' instead of 'a' if the following word starts with a vowel sound.");
assert.equal(artCat, '冠詞・文法', `Expected 冠詞・文法 for true article error, got ${artCat}`);

// 5. Deduplication of repeated warnings
const deduped = ext.dedupeIssues([
  { id: 'w1', category: '意見論述 語数（25〜35語）', bad: '13語（目安25〜35語より不足）', offset: 0, length: 0 },
  { id: 'w2', category: '意見論述 語数（25〜35語）', bad: '13語（目安25〜35語より不足）', offset: 0, length: 0 },
  { id: 's1', category: 'スペル', bad: 'foriegn', offset: 18, length: 7 },
  { id: 's2', category: 'スペル', bad: 'foriegn', offset: 18, length: 7 }
]);
assert.equal(deduped.length, 2, `Duplicate warnings must be collapsed to 2 (got ${deduped.length})`);

// 6. app-eiken-output suppresses duplicate legacy warnings when coach box is mounted
assert.ok(
  outputSrc.includes('(isOffTopic309 || hasCoach472) ? null') && outputSrc.includes('hasCoach472 ? null : el('),
  'app-eiken-output must suppress duplicate fbHead/tips/localIssues when coach box is mounted'
);

console.log('PASS phase-466-fix-96-writing-draft-cat (v' + swVer + ')');
