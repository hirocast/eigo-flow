#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 160 Regression Tests & Eiken 3 Basic Grammar + E-mail Word Count CI Guard
// Verifies:
// 1. Modal + to auto-fix (can to / will to / must to / should to)
// 2. 3rd-person singular negation auto-fix (he/she/it don't -> doesn't)
// 3. Be-verb subject agreement auto-fix (I is / he are / they is)
// 4. Infinitive to + -ing auto-fix (want to playing / like to going) with zero false positive on look forward to seeing
// 5. E-mail word count range warnings (<15w short, >35w long) with clean pass in 15-25w
// 6. CI/PDCA Guard: runAuditGuard (0 errors / 0 warnings / 8/8 hooks), <80KB, >=35 tests
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { runAuditGuard } from '../audit-guard.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');
const jsDir = path.join(repoRoot, 'js');

const modules = [
  'kumon/kumon-promotion.js',
  'vocab/study-order.js',
  'core/study-coach.js',
  'fluency/instant-speaking.js',
  'home/auto-nav-plugins.js',
  'data/writing-coach-data.js',
  'eiken/writing-coach.js',
];

function loadWritingPipeline() {
  const store = new Map();
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    URLSearchParams, encodeURIComponent, setTimeout, clearTimeout,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); },
    },
  };
  sb.window = sb;
  sb.globalThis = sb;
  sb.self = sb;
  for (const file of modules) {
    const src = fs.readFileSync(path.join(jsDir, file), 'utf8');
    vm.runInNewContext(src, sb, { filename: `js/${file}` });
  }
  return sb;
}

const sb = loadWritingPipeline();
const coach = sb.EigoFlowWritingCoach;
assert.ok(coach, 'EigoFlowWritingCoach must be exported');

// 1. Modal + to auto-fix
{
  const essay = 'I think students should to study English every day. First, we can to speak with many people around the world. Second, we will to enjoy traveling abroad.';
  const res = coach.mergeAndCorrectEssay(essay, [], false);
  const modalIssues = res.issues.filter((x) => x.id.startsWith('rule_modal_to_'));
  assert.equal(modalIssues.length, 3, `Expected 3 modal+to issues, got ${modalIssues.length}`);
  assert.ok(res.correctedText.includes('should study'), 'should to study -> should study');
  assert.ok(res.correctedText.includes('can speak'), 'can to speak -> can speak');
  assert.ok(res.correctedText.includes('will enjoy'), 'will to enjoy -> will enjoy');
}

// 2. 3rd-person singular negation & be-verb agreement auto-fix
{
  const essay = "I think I is ready for the test. First, he don't like math, so he are studying hard. Second, they is helping him every day at school.";
  const res = coach.mergeAndCorrectEssay(essay, [], false);
  assert.ok(res.issues.some((x) => x.id.startsWith('rule_be_i_')), 'Expected I is detection');
  assert.ok(res.issues.some((x) => x.id.startsWith('rule_3sg_dont_')), "Expected he don't detection");
  assert.ok(res.issues.some((x) => x.id.startsWith('rule_be_3sg_')), 'Expected he are detection');
  assert.ok(res.issues.some((x) => x.id.startsWith('rule_be_plural_')), 'Expected they is detection');
  assert.ok(res.correctedText.includes('I am ready'));
  assert.ok(res.correctedText.includes("he doesn't like"));
  assert.ok(res.correctedText.includes('he is studying'));
  assert.ok(res.correctedText.includes('they are helping'));
}

// 3. Infinitive to + -ing auto-fix (and zero false positive on "look forward to seeing")
{
  const essay = 'I think students want to playing sports after school. First, they like to going to the park with friends. Second, playing outside is healthy for everyone.';
  const res = coach.mergeAndCorrectEssay(essay, [], false);
  const toIng = res.issues.filter((x) => x.id.startsWith('rule_to_ing_'));
  assert.equal(toIng.length, 2, `Expected 2 to+-ing issues, got ${toIng.length}`);
  assert.ok(res.correctedText.includes('want to play'));
  assert.ok(res.correctedText.includes('like to go'));

  const validEmail = 'That sounds great! How long have you practiced it? Also, when is your next match? I look forward to seeing you.';
  const validRes = coach.mergeAndCorrectEssay(validEmail, [], true);
  assert.equal(validRes.issues.length, 0, `Valid "look forward to seeing" email must have 0 issues, got: ${JSON.stringify(validRes.issues)}`);
}

// 4. E-mail word count range warnings (<15w short, >35w long)
{
  const shortEmail = 'That is nice! When will it start? Who will go?';
  const shortRes = coach.mergeAndCorrectEssay(shortEmail, [], true);
  assert.ok(
    shortRes.issues.some((x) => x.id === 'rule_email_word_count_short'),
    `Expected short E-mail warning (<15w), got: ${JSON.stringify(shortRes.issues.map((i) => i.id))}`
  );

  const longEmail = 'Thank you very much for sending me such a wonderful email about your new weekend club at school. How long have you practiced with your teammates there? Also, what kind of special events will you hold next month with your friends and teachers?';
  const longRes = coach.mergeAndCorrectEssay(longEmail, [], true);
  assert.ok(
    longRes.issues.some((x) => x.id === 'rule_email_word_count_long'),
    `Expected long E-mail warning (>35w), got: ${JSON.stringify(longRes.issues.map((i) => i.id))}`
  );
}

// 5. CI/PDCA Guard: <80KB, safety, runAuditGuard, >=35 tests
{
  const wcBytes = fs.statSync(path.join(jsDir, 'eiken/writing-coach.js')).size;
  assert.ok(wcBytes < 80 * 1024, `js/eiken/writing-coach.js (${(wcBytes / 1024).toFixed(1)} KB) must stay below 80KB`);

  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Audit Guard failed: ${report.errors.join('; ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 audit warnings: ${report.warnings.join('; ')}`);
  assert.equal(report.summary.runtimeHooksWired, 8, 'All 8 tracked runtime hooks must remain live-wired');

  const testCount = fs.readdirSync(path.join(repoRoot, 'scripts', 'tests')).filter((f) => f.endsWith('.mjs')).length;
  assert.ok(testCount >= 35, `Expected >= 35 regression tests, got ${testCount}`);
}

console.log('PASS phase-160-eiken3-grammar-and-email-wordcount.mjs');
