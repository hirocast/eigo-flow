#!/usr/bin/env node
// ============================================================================
// Eigo Flow — CI / PDCA Audit Guard Upgrade Regression Tests
// Verifies:
// 1. 80 KB early warning ([SIZE-WARN]) triggers without failing (< 100 KB)
// 2. Dead-hook detector catches exported-but-never-called runtime hooks ([DEAD-HOOK])
//    and passes hooks with live call sites (ignoring comments & function declarations)
// 3. Live repository PDCA observability reports Instant Speaking bank counts (>= 70)
//    and localStorage key inventory
// 4. Markdown summary renders the upgraded observability & warning sections
// ============================================================================
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SPLIT_JS_WARN_BYTES,
  checkDeadHooks,
  checkSplitJsSizes,
  collectPdcaObservability,
  formatMarkdownSummary,
  runAuditGuard,
} from '../audit-guard.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');

// 1. 80 KB early warning synthetic check
{
  const res = checkSplitJsSizes([
    { name: 'healthy.js', size: 40 * 1024 },
    { name: 'growing.js', size: SPLIT_JS_WARN_BYTES + 2048 },
  ]);
  assert.equal(res.errors.length, 0, '82 KB module must not trigger hard 100 KB error');
  assert.equal(res.warnings.length, 1, '82 KB module must trigger 80 KB early warning');
  assert.ok(res.warnings[0].includes('[SIZE-WARN]') && res.warnings[0].includes('growing.js'));
}

// 2. Dead-hook detector synthetic check (wired vs unwired, ignoring comments & declaration)
{
  const fakeHooks = [
    { symbol: 'wiredHookFn', label: 'Wired Hook' },
    { symbol: 'deadHookFn', label: 'Dead Hook' },
  ];
  const entries = [
    {
      name: 'mod-a.js',
      content: `
        function wiredHookFn() { return 1; }
        function deadHookFn() { return 2; }
        // deadHookFn() in comment must NOT count as a live call site
        /* deadHookFn(); */
        window.MyMod = { wiredHookFn: wiredHookFn, deadHookFn: deadHookFn };
      `,
    },
    {
      name: 'mod-b.js',
      content: `
        if (window.MyMod) window.MyMod.wiredHookFn();
      `,
    },
  ];
  const res = checkDeadHooks(entries, fakeHooks);
  assert.equal(res.wired.length, 1, 'wiredHookFn must be detected as live-wired');
  assert.equal(res.wired[0].symbol, 'wiredHookFn');
  assert.deepEqual(res.unwired, ['deadHookFn'], 'deadHookFn must be flagged as unwired');
  assert.equal(res.warnings.length, 1);
  assert.ok(res.warnings[0].includes('[DEAD-HOOK]') && res.warnings[0].includes('deadHookFn'));
}

// 3. Live repository audit guard & PDCA observability checks
{
  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Live audit guard must pass (errors: ${report.errors.join('; ')})`);
  assert.ok(report.summary.instantSpeakingCounts.grade5 >= 20, 'Grade 5 core bank >= 20');
  assert.ok(report.summary.instantSpeakingCounts.grade4 >= 20, 'Grade 4 core bank >= 20');
  assert.ok(report.summary.instantSpeakingCounts.grade3 >= 30, 'Grade 3 core bank >= 30');
  assert.ok(report.summary.instantSpeakingCounts.total >= 70, 'Total Instant Speaking core bank >= 70');
  assert.ok(
    report.summary.localStorageKeys.includes('eigo_flow_instant_speaking_v1'),
    'localStorage inventory must include eigo_flow_instant_speaking_v1'
  );
  assert.ok(
    report.summary.runtimeHooksTracked >= 7,
    'Tracked runtime hooks must include core modal & bridge hooks'
  );

  const md = formatMarkdownSummary(report);
  assert.ok(md.includes('Runtime Hooks Live-Wired'), 'Markdown summary must show runtime hook wiring');
  assert.ok(md.includes('Instant Speaking Core Bank'), 'Markdown summary must show Instant Speaking bank counts');
  assert.ok(md.includes('Split-JS `localStorage` Keys'), 'Markdown summary must show localStorage key count');
}

// 4. Synthetic observability helper test
{
  const obs = collectPdcaObservability([
    {
      name: 'instant-speaking.js',
      content: `
        var KEY = 'eigo_flow_test_key_v1';
        var BANK = [
          { id: 'sp5_01' }, { id: 'sp4_01' }, { id: 'sp3_01' }, { id: 'sp3_02' }
        ];
      `,
    },
  ]);
  assert.equal(obs.instantSpeakingCounts.total, 4);
  assert.deepEqual(obs.localStorageKeys, ['eigo_flow_test_key_v1']);
}

console.log('PASS phase-154-ci-pdca-guard-upgrade.mjs');
