#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 156 Regression Tests & Cross-Module Writing Coach CI Guard
// Verifies:
// 1. Eiken Grade 3 (2024 New Format) E-mail reverse-question ('?' < 2) offline check
// 2. E-mail unnecessary greeting/signature ('Dear', 'Best wishes') word-waste check
// 3. Clean 2-question 15-25 word E-mail passes with 0 issues & opinion essays unaffected
// 4. Fact-based writing growth line (buildWritingGrowthLine) across all 4 states
// 5. Cross-module CI guard: Phase 146 (study-coach.js) + Phase 136/156 (writing-coach.js)
//    live hook composition + audit-guard.mjs 0 errors / 0 warnings / < 80KB ceiling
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

const kumonModules = [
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
  for (const file of kumonModules) {
    const src = fs.readFileSync(path.join(jsDir, file), 'utf8');
    vm.runInNewContext(src, sb, { filename: `js/${file}` });
  }
  return sb;
}

// 1. 2024 New Format E-mail reverse-question & extra salutation checks
{
  const sb = loadWritingPipeline();
  const coach = sb.EigoFlowWritingCoach;
  assert.ok(coach, 'EigoFlowWritingCoach must be exported');
  assert.equal(coach.__p146EmailEnhanced, true, 'Cross-module Phase 146 hook must remain wired to writing-coach.js');
  assert.equal(typeof coach.buildWritingGrowthLine, 'function', 'buildWritingGrowthLine must be exported');

  // 1a. E-mail with 0 questions -> flags reverse-question rule
  const noQEmail = 'Thank you for your email. I like playing tennis with my friends on Sunday. It is very fun for me.';
  const noQRes = coach.mergeAndCorrectEssay(noQEmail, [], true);
  assert.ok(
    noQRes.issues.some((x) => x.id === 'rule_email_reverse_q' && x.bad.includes('0個')),
    `Expected 0-question warning, got: ${JSON.stringify(noQRes.issues.map((i) => i.id))}`
  );
  assert.equal(noQRes.correctedText, noQEmail, 'Advisory reverse-question rule must not corrupt correctedText');

  // 1b. E-mail with only 1 question -> flags 1-question warning
  const oneQEmail = 'That sounds great! How long have you played soccer? I hope you win your next game this weekend.';
  const oneQRes = coach.mergeAndCorrectEssay(oneQEmail, [], true);
  assert.ok(
    oneQRes.issues.some((x) => x.id === 'rule_email_reverse_q' && x.bad.includes('1個のみ')),
    'Expected 1-question warning when only one ? is present'
  );

  // 1c. E-mail with unnecessary Dear / Best wishes -> flags extra salutation word-waste warning
  const salEmail = 'Dear Alex,\nThat sounds great! When will it start? Who will you go with?\nBest wishes,';
  const salRes = coach.mergeAndCorrectEssay(salEmail, [], true);
  assert.ok(
    salRes.issues.some((x) => x.category === 'Eメール不要署名' && /Dear Alex/i.test(x.bad)),
    'Expected Dear Alex salutation warning'
  );
  assert.ok(
    salRes.issues.some((x) => x.category === 'Eメール不要署名' && /Best wishes/i.test(x.bad)),
    'Expected Best wishes closing warning'
  );

  // 1d. Compliant 2024 E-mail (2 questions, 19 words, no extra salutation) -> 0 issues!
  const goodEmail = 'That sounds great! How long have you practiced it? Also, what kind of songs do you like to play?';
  const goodRes = coach.mergeAndCorrectEssay(goodEmail, [], true);
  assert.equal(
    goodRes.issues.length,
    0,
    `Compliant 2024 E-mail must have 0 issues, got: ${JSON.stringify(goodRes.issues)}`
  );

  // 1e. Compliant 25-35 word Opinion essay (isEmail = false) -> E-mail rules must NOT fire and 0 issues!
  const goodOpinion = 'I think students should study English every day. First, it is fun to talk with people from other countries. Second, we can learn about many cultures.';
  const opRes = coach.mergeAndCorrectEssay(goodOpinion, [], false);
  assert.equal(opRes.issues.length, 0, `Compliant opinion essay must have 0 issues, got: ${JSON.stringify(opRes.issues)}`);
}

// 2. Fact-based writing growth line across all 4 progression states
{
  const sb = loadWritingPipeline();
  const fn = sb.EigoFlowWritingCoach.buildWritingGrowthLine;

  const firstAttempt = fn({ issues: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }, null, true);
  assert.ok(firstAttempt.includes('3級Eメール') && firstAttempt.includes('改善ポイント3件'));

  const improved = fn({ issues: [{ id: 'a' }] }, 3, true);
  assert.ok(improved.includes('2件減りました') && improved.includes('3件 → 1件'));

  const overcame = fn({ issues: [] }, 2, true);
  assert.ok(overcame.includes('指摘2件をすべて解消') && overcame.includes('0件で完全クリア'));

  const firstTryZero = fn({ issues: [] }, null, false);
  assert.ok(firstTryZero.includes('3級意見論述') && firstTryZero.includes('文法・構成ミス 0件'));
}

// 3. CI/PDCA Guard: Audit Guard 0 errors / 0 warnings & writing-coach.js < 80KB
{
  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Audit Guard failed: ${report.errors.join('; ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 audit warnings: ${report.warnings.join('; ')}`);
  const wcBytes = fs.statSync(path.join(jsDir, 'writing-coach.js')).size;
  assert.ok(wcBytes < 80 * 1024, `js/eiken/writing-coach.js (${(wcBytes / 1024).toFixed(1)} KB) must stay below 80KB`);
}

console.log('PASS phase-156-email-reverse-q-and-writing-growth.mjs');
