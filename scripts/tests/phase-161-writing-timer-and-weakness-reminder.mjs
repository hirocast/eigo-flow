#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 161 Regression Tests & Writing Timer / Weakness Reminder CI Guard
// Verifies:
// 1. 15-minute exam timer formatting (formatWritingTimerDisplay) & clamping
// 2. Timer state machine (buildWritingTimerState) across idle / running / warning / timeup
// 3. Top-1 weakness pre-write reminder (buildTopWeaknessReminder):
//    - Zero noise (null) when weakness log is empty
//    - Mode preference (writing_email vs writing_opinion) & frequency ranking
//    - Fallback to general writing weakness when mode-specific log is empty
// 4. CI/PDCA Guard: live hook wiring (no dead hooks), DOM/auto-stop wiring,
//    <80KB ceiling, safety invariants, runAuditGuard (0 errors / 0 warnings / 8/8 hooks), >=36 tests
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
const weakLog = sb.EigoFlowWeaknessLog;
assert.ok(coach, 'EigoFlowWritingCoach must be exported');
assert.ok(weakLog, 'EigoFlowWeaknessLog must be exported');
assert.equal(typeof coach.formatWritingTimerDisplay, 'function', 'formatWritingTimerDisplay must be exported');
assert.equal(typeof coach.buildWritingTimerState, 'function', 'buildWritingTimerState must be exported');
assert.equal(typeof coach.buildTopWeaknessReminder, 'function', 'buildTopWeaknessReminder must be exported');

// 1. Timer formatting & boundary clamping
{
  assert.equal(coach.formatWritingTimerDisplay(900), '15:00');
  assert.equal(coach.formatWritingTimerDisplay(180), '03:00');
  assert.equal(coach.formatWritingTimerDisplay(59), '00:59');
  assert.equal(coach.formatWritingTimerDisplay(0), '00:00');
  assert.equal(coach.formatWritingTimerDisplay(-12), '00:00');
}

// 2. Timer state machine across all 4 phases
{
  const idle = coach.buildWritingTimerState(900, false);
  assert.equal(idle.phase, 'idle');
  assert.equal(idle.running, false);
  assert.equal(idle.isWarning, false);
  assert.equal(idle.isTimeUp, false);
  assert.ok(idle.label.includes('15:00'));

  const running = coach.buildWritingTimerState(615, true);
  assert.equal(running.phase, 'running');
  assert.equal(running.running, true);
  assert.equal(running.mmss, '10:15');
  assert.equal(running.isWarning, false);

  const warning = coach.buildWritingTimerState(120, true);
  assert.equal(warning.phase, 'warning');
  assert.equal(warning.isWarning, true);
  assert.ok(warning.label.includes('02:00') && warning.label.includes('見直し'));

  const paused = coach.buildWritingTimerState(400, false);
  assert.equal(paused.running, false);
  assert.ok(paused.label.includes('⏸') && paused.label.includes('06:40'));

  const timeup = coach.buildWritingTimerState(0, true);
  assert.equal(timeup.phase, 'timeup');
  assert.equal(timeup.running, false);
  assert.equal(timeup.isTimeUp, true);
  assert.ok(timeup.label.includes('00:00') && timeup.label.includes('終了'));
}

// 3. Top-1 weakness pre-write reminder (zero noise on empty -> mode preference -> fallback)
{
  // Empty log -> null (zero noise)
  assert.equal(coach.buildTopWeaknessReminder(true), null);
  assert.equal(coach.buildTopWeaknessReminder(false), null);

  // Record 2 E-mail reverse-question mistakes and 1 Opinion 3sg mistake
  weakLog.record({ mode: 'writing_email', category: 'Eメール逆質問（2024新形式）', question: 'E1', detail: '質問1' });
  weakLog.record({ mode: 'writing_email', category: 'Eメール逆質問（2024新形式）', question: 'E2', detail: '質問2' });
  weakLog.record({ mode: 'writing_email', category: '前置詞抜け', question: 'E3', detail: 'go school' });
  weakLog.record({ mode: 'writing_opinion', category: '三単現（基本文法）', question: 'O1', detail: "he don't" });

  const emailRem = coach.buildTopWeaknessReminder(true);
  assert.ok(emailRem, 'Email reminder must be present when writing_email logs exist');
  assert.equal(emailRem.category, 'Eメール逆質問（2024新形式）');
  assert.equal(emailRem.count, 2);
  assert.equal(emailRem.modeScope, 'writing_email');
  assert.ok(emailRem.text.includes('弱点トップ1') && emailRem.text.includes('2回'));

  const opRem = coach.buildTopWeaknessReminder(false);
  assert.ok(opRem, 'Opinion reminder must prefer writing_opinion logs');
  assert.equal(opRem.category, '三単現（基本文法）');
  assert.equal(opRem.count, 1);
  assert.equal(opRem.modeScope, 'writing_opinion');

  // Fallback check: clear and record only writing_email, then query opinion mode -> falls back to writing scope
  weakLog.clear();
  weakLog.record({ mode: 'writing_email', category: '助動詞の後ろ（基本文法）', question: 'E4', detail: 'can to go' });
  const fallbackRem = coach.buildTopWeaknessReminder(false);
  assert.ok(fallbackRem, 'Opinion mode should fall back to general writing weakness when opinion logs are empty');
  assert.equal(fallbackRem.category, '助動詞の後ろ（基本文法）');
  assert.equal(fallbackRem.modeScope, 'writing');
}

// 4. CI/PDCA Guard: live hook wiring, DOM/auto-stop guard, <80KB, safety, runAuditGuard, >=36 tests
{
  const wcSrc = fs.readFileSync(path.join(jsDir, 'eiken/writing-coach.js'), 'utf8');
  for (const hook of ['formatWritingTimerDisplay', 'buildWritingTimerState', 'buildTopWeaknessReminder']) {
    const callMatches = wcSrc.match(new RegExp(`\\b${hook}\\s*\\(`, 'g')) || [];
    assert.ok(callMatches.length >= 2, `Hook ${hook} must be defined and actively invoked (found ${callMatches.length})`);
  }
  assert.ok(wcSrc.includes('p161TimerBtn') && wcSrc.includes('p161WeakReminder'), 'Phase 161 DOM elements must be wired');
  assert.ok(wcSrc.includes('clearInterval') && wcSrc.includes('isConnected'), 'Timer must auto-stop cleanly on disconnect/grade');
  assert.ok(!wcSrc.includes('toISOString().slice(0, 10)'), 'writing-coach.js must not use UTC date slicing');
  assert.ok(!/\b(?:alert|confirm)\s*\(/.test(wcSrc), 'writing-coach.js must not call alert() or confirm()');

  const wcBytes = fs.statSync(path.join(jsDir, 'eiken/writing-coach.js')).size;
  assert.ok(wcBytes < 80 * 1024, `js/eiken/writing-coach.js (${(wcBytes / 1024).toFixed(1)} KB) must stay below 80KB`);

  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Audit Guard failed: ${report.errors.join('; ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 audit warnings: ${report.warnings.join('; ')}`);
  assert.equal(report.summary.runtimeHooksWired, 8, 'All 8 tracked runtime hooks must remain live-wired');

  const testCount = fs.readdirSync(path.join(repoRoot, 'scripts', 'tests')).filter((f) => f.endsWith('.mjs')).length;
  assert.ok(testCount >= 36, `Expected >= 36 regression tests, got ${testCount}`);
}

console.log('PASS phase-161-writing-timer-and-weakness-reminder.mjs');
