#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 158 Regression Tests & Opinion Essay Offline Rules CI Guard
// Verifies:
// 1. Eiken Grade 3 Opinion Essay (isEmail === false) 25-35 word range check
// 2. Missing claim (position statement) detection
// 3. Two-reason structure check (First, / Second,) without double-nagging Because,/And,
// 4. Consecutive duplicate word auto-fix & very/really (3+) overuse warning
// 5. Strict isolation: Opinion rules never fire in E-mail mode (isEmail === true)
// 6. Live hook wiring for getOpinionStructureStats + Audit Guard 0 errors / 0 warnings / <80KB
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
  'kumon-promotion.js',
  'study-order.js',
  'study-coach.js',
  'instant-speaking.js',
  'auto-nav-plugins.js',
  'writing-coach.js',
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
assert.equal(typeof coach.getOpinionStructureStats, 'function', 'getOpinionStructureStats must be exported');

// 1. Clean 25-35 word opinion essay passes with 0 issues
{
  const ideal = 'I think students should read books every day. First, reading helps us learn many new English words easily. Second, we can enjoy exciting stories in our free time.';
  const stats = coach.getOpinionStructureStats(ideal);
  assert.equal(stats.inTargetRange, true, `Expected 25-35w ideal essay, got ${stats.wordCount}w`);
  assert.equal(stats.hasClaim, true);
  assert.equal(stats.hasFirstReason, true);
  assert.equal(stats.hasSecondReason, true);
  assert.equal(stats.duplicateCount, 0);

  const res = coach.mergeAndCorrectEssay(ideal, [], false);
  assert.equal(res.issues.length, 0, `Ideal opinion essay must have 0 issues, got: ${JSON.stringify(res.issues)}`);
}

// 2. Under-word (<25w) and over-word (>45w) checks
{
  const shortOp = 'I think soccer is fun. First, I play with friends. Second, it is good exercise.';
  const shortRes = coach.mergeAndCorrectEssay(shortOp, [], false);
  assert.ok(
    shortRes.issues.some((x) => x.id === 'rule_opinion_word_count_short'),
    `Expected short word-count warning, got: ${JSON.stringify(shortRes.issues.map((i) => i.id))}`
  );
  assert.equal(shortRes.correctedText, shortOp, 'Advisory word-count rule must not corrupt correctedText');

  const longOp = 'I think students should study English every single morning before going to school because learning languages opens many doors in the future. First, it is helpful when we travel to foreign countries with our family and friends during summer vacation. Second, we can talk with people around the world and understand many different cultures.';
  const longRes = coach.mergeAndCorrectEssay(longOp, [], false);
  assert.ok(
    longRes.issues.some((x) => x.id === 'rule_opinion_word_count_long'),
    `Expected long word-count warning (>45w), got: ${JSON.stringify(longRes.issues.map((i) => i.id))}`
  );
}

// 3. Missing claim & missing First/Second reason markers
{
  const noClaimNoReasons = 'Students study math and science at school every morning. Books and teachers help them learn many useful skills for their future jobs in Japan.';
  const res = coach.mergeAndCorrectEssay(noClaimNoReasons, [], false);
  assert.ok(res.issues.some((x) => x.id === 'rule_opinion_claim'), 'Expected missing claim warning');
  assert.ok(res.issues.some((x) => x.id === 'rule_opinion_two_reasons'), 'Expected missing First/Second warning');

  const onlyFirst = 'I think having a pet is wonderful for children. First, taking care of a dog teaches us kindness and responsibility every single day at home.';
  const res2 = coach.mergeAndCorrectEssay(onlyFirst, [], false);
  assert.ok(!res2.issues.some((x) => x.id === 'rule_opinion_claim'), 'Claim is present');
  assert.ok(res2.issues.some((x) => x.id === 'rule_opinion_second_reason'), 'Expected missing Second reason warning');
}

// 4. Duplicate consecutive word auto-fix & very/really overuse warning
{
  const dupAndFiller = 'I think traveling is very very fun for students. First, we can see really nice places around the the world. Second, eating local food is very exciting.';
  const res = coach.mergeAndCorrectEssay(dupAndFiller, [], false);
  assert.ok(res.issues.some((x) => x.id.startsWith('rule_opinion_dup_word_')), 'Expected consecutive duplicate word detection');
  assert.ok(res.issues.some((x) => x.id === 'rule_opinion_overuse_intensifier'), 'Expected very/really overuse warning');
  assert.ok(!/\bvery\s+very\b/i.test(res.correctedText), 'Auto-correction should collapse "very very"');
  assert.ok(!/\bthe\s+the\b/i.test(res.correctedText), 'Auto-correction should collapse "the the"');
}

// 5. Isolation: Opinion rules must NOT fire in E-mail mode (isEmail === true)
{
  const goodEmail = 'That sounds great! How long have you practiced it? Also, what kind of songs do you like to play?';
  const res = coach.mergeAndCorrectEssay(goodEmail, [], true);
  assert.equal(res.issues.length, 0, `E-mail mode must not trigger opinion rules, got: ${JSON.stringify(res.issues)}`);
}

// 6. CI/PDCA Guard: live wiring of getOpinionStructureStats, <80KB, safety, and runAuditGuard
{
  const wcSrc = fs.readFileSync(path.join(jsDir, 'writing-coach.js'), 'utf8');
  assert.ok(/\bgetOpinionStructureStats\s*\(/.test(wcSrc), 'getOpinionStructureStats must be actively invoked in writing-coach.js');
  assert.ok(!wcSrc.includes('toISOString().slice(0, 10)'), 'writing-coach.js must not use UTC date slicing');
  assert.ok(!/\bwindow\.(alert|confirm)\s*\(/.test(wcSrc), 'writing-coach.js must not use window.alert/confirm');

  const wcBytes = fs.statSync(path.join(jsDir, 'writing-coach.js')).size;
  assert.ok(wcBytes < 80 * 1024, `js/eiken/writing-coach.js (${(wcBytes / 1024).toFixed(1)} KB) must stay below 80KB`);

  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Audit Guard failed: ${report.errors.join('; ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 audit warnings: ${report.warnings.join('; ')}`);
  assert.equal(report.summary.runtimeHooksWired, 8, 'All 8 tracked runtime hooks must remain live-wired');
}

console.log('PASS phase-158-opinion-essay-offline-rules.mjs');
