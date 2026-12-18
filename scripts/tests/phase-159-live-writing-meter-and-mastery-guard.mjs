#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 159 Regression Tests & Live Writing Meter / Mastery CI Guard
// Verifies:
// 1. Live writing meter (buildLiveWritingMeterState) for E-mail (15-25w + ? x2)
// 2. Live writing meter for Opinion Essay (25-35w + Claim + First + Second)
// 3. Daily zero-mistake mastery tracker (recordWritingMastery / getWritingMasterySummary)
//    with deduplication, local date key, and backward-compatible buildWritingGrowthLine
// 4. CI/PDCA Guard: live wiring of new hooks (no dead hooks), <80KB, safety, runAuditGuard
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
  return { sb, store };
}

const { sb } = loadWritingPipeline();
const coach = sb.EigoFlowWritingCoach;
assert.ok(coach, 'EigoFlowWritingCoach must be exported');
assert.equal(typeof coach.buildLiveWritingMeterState, 'function', 'buildLiveWritingMeterState must be exported');
assert.equal(typeof coach.recordWritingMastery, 'function', 'recordWritingMastery must be exported');
assert.equal(typeof coach.getWritingMasterySummary, 'function', 'getWritingMasterySummary must be exported');

// 1. Live meter — E-mail mode (15-25w + 2 '?')
{
  const emptyMail = coach.buildLiveWritingMeterState('', true);
  assert.equal(emptyMail.mode, 'email');
  assert.equal(emptyMail.ready, false);
  assert.ok(emptyMail.text.includes('0語') && emptyMail.text.includes('0/2'));

  const oneQMail = coach.buildLiveWritingMeterState('That sounds great! How long have you practiced it? I hope you enjoy it very much.', true);
  assert.equal(oneQMail.inRange, true);
  assert.equal(oneQMail.questionCount, 1);
  assert.equal(oneQMail.ready, false);
  assert.ok(oneQMail.text.includes('1/2'));

  const readyMail = coach.buildLiveWritingMeterState('That sounds great! How long have you practiced it? Also, what kind of songs do you like to play?', true);
  assert.equal(readyMail.inRange, true);
  assert.equal(readyMail.questionCount, 2);
  assert.equal(readyMail.ready, true);
  assert.ok(readyMail.text.includes('2/2 ✅'));
}

// 2. Live meter — Opinion Essay mode (25-35w + Claim + First + Second)
{
  const partialOp = coach.buildLiveWritingMeterState('I think reading is fun. First, we can learn new words.', false);
  assert.equal(partialOp.mode, 'opinion');
  assert.equal(partialOp.inRange, false);
  assert.equal(partialOp.hasClaim, true);
  assert.equal(partialOp.hasFirstReason, true);
  assert.equal(partialOp.hasSecondReason, false);
  assert.equal(partialOp.ready, false);
  assert.ok(partialOp.text.includes('主張✅') && partialOp.text.includes('First✅') && partialOp.text.includes('Second…'));

  const readyOp = coach.buildLiveWritingMeterState(
    'I think students should read books every day. First, reading helps us learn many new English words easily. Second, we can enjoy exciting stories in our free time.',
    false
  );
  assert.equal(readyOp.inRange, true);
  assert.equal(readyOp.ready, true);
  assert.ok(readyOp.text.includes('主張✅') && readyOp.text.includes('First✅') && readyOp.text.includes('Second✅'));
}

// 3. Daily zero-mistake mastery persistence & growth line integration
{
  const m0 = coach.getWritingMasterySummary();
  assert.equal(m0.todayCleared, 0);
  assert.equal(m0.totalCleared, 0);

  const m1 = coach.recordWritingMastery('opinion:q1', false);
  assert.equal(m1.todayCleared, 1);
  assert.equal(m1.totalCleared, 1);

  // Deduplication on same promptKey
  const m1dup = coach.recordWritingMastery('opinion:q1', false);
  assert.equal(m1dup.todayCleared, 1);
  assert.equal(m1dup.totalCleared, 1);

  const m2 = coach.recordWritingMastery('email:q1', true);
  assert.equal(m2.todayCleared, 2);
  assert.equal(m2.totalCleared, 2);

  const growthWithMastery = coach.buildWritingGrowthLine({ issues: [] }, 2, false, m2);
  assert.ok(
    growthWithMastery.includes('指摘2件をすべて解消') && growthWithMastery.includes('今日2問目・累計2問クリア'),
    `Expected fact-based mastery suffix, got: ${growthWithMastery}`
  );
}

// 4. CI/PDCA Guard: live hook wiring, <80KB, safety, and runAuditGuard
{
  const wcSrc = fs.readFileSync(path.join(jsDir, 'writing-coach.js'), 'utf8');
  assert.ok(/\bbuildLiveWritingMeterState\s*\(/.test(wcSrc), 'buildLiveWritingMeterState must be actively invoked');
  assert.ok(/\brecordWritingMastery\s*\(/.test(wcSrc), 'recordWritingMastery must be actively invoked');
  assert.ok(wcSrc.includes('#p159LiveMeter') || wcSrc.includes("'p159LiveMeter'"), 'Live meter DOM element must be wired');
  assert.ok(!wcSrc.includes('toISOString().slice(0, 10)'), 'writing-coach.js must not use UTC date slicing');
  assert.ok(!/\bwindow\.(alert|confirm)\s*\(/.test(wcSrc), 'writing-coach.js must not use window.alert/confirm');

  const wcBytes = fs.statSync(path.join(jsDir, 'writing-coach.js')).size;
  assert.ok(wcBytes < 80 * 1024, `js/eiken/writing-coach.js (${(wcBytes / 1024).toFixed(1)} KB) must stay below 80KB`);

  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Audit Guard failed: ${report.errors.join('; ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 audit warnings: ${report.warnings.join('; ')}`);
  assert.equal(report.summary.runtimeHooksWired, 8, 'All 8 tracked runtime hooks must remain live-wired');

  const testCount = fs.readdirSync(path.join(repoRoot, 'scripts', 'tests')).filter((f) => f.endsWith('.mjs')).length;
  assert.ok(testCount >= 33, `Expected >= 33 regression tests, got ${testCount}`);
}

console.log('PASS phase-159-live-writing-meter-and-mastery-guard.mjs');
