#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SPLIT_JS_LIMIT_BYTES,
  checkAutoNavWiring,
  checkHtmlSwParity,
  checkOrphanedDataFiles,
  checkSafetyInvariants,
  checkSplitJsSizes,
  formatMarkdownSummary,
  runAuditGuard,
} from '../audit-guard.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');

// 1. Live repository audit guard must pass with zero errors
const liveReport = runAuditGuard(repoRoot);
const md = formatMarkdownSummary(liveReport);

if (process.env.GITHUB_STEP_SUMMARY) {
  try {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md, 'utf8');
  } catch (_) {
    // ignore summary write errors outside Actions
  }
}

assert.equal(
  liveReport.ok,
  true,
  `Live audit guard failed:\n${liveReport.errors.join('\n')}`
);
assert.ok(liveReport.summary.jsFileCount >= 11, 'Expected at least 11 js/*.js files');
assert.ok(liveReport.summary.dataFileCount >= 18, 'Expected at least 18 js/data/*.js files');
assert.equal(
  liveReport.summary.referencedDataCount,
  liveReport.summary.dataFileCount,
  'All js/data/*.js files must be referenced'
);
assert.equal(
  liveReport.summary.autonavSymbolsPresent,
  liveReport.summary.autonavSymbolsRequired,
  'All core Auto-Nav symbols must be wired'
);
assert.ok(liveReport.summary.testFileCount >= 19, 'Expected at least 19 phase regression tests');

// 2. Markdown summary generation check
assert.ok(md.includes('Eigo Flow CI Audit Metrics & Guardrails (Phase 149)'));
assert.ok(md.includes('PASS'));

// 3. Synthetic violation: new split JS file > 100 KB must fail
const badSize = checkSplitJsSizes([
  { name: 'app.js', size: 1200000 },
  { name: 'new-feature.js', size: SPLIT_JS_LIMIT_BYTES + 1024 },
]);
assert.equal(badSize.errors.length, 1, 'New split JS > 100KB should trigger error');
assert.ok(badSize.errors[0].includes('new-feature.js'));

// 4. Synthetic violation: formerly grandfathered modules must now enforce strict 100 KB limit
const badTightened = checkSplitJsSizes([
  { name: 'kumon-promotion.js', size: SPLIT_JS_LIMIT_BYTES + 1024 },
  { name: 'study-suite.js', size: SPLIT_JS_LIMIT_BYTES + 1024 },
]);
assert.equal(badTightened.errors.length, 2, 'kumon-promotion.js and study-suite.js over 100KB should fail');

// 5. Synthetic violation: HTML script missing from sw.js must fail
const badParity = checkHtmlSwParity(
  '<script src="js/new-plugin.js?v=1"></script>',
  'const ASSETS = ["js/app.js"];',
  new Set(['js/new-plugin.js'])
);
assert.equal(badParity.errors.length, 1, 'Missing sw.js precache entry should fail');
assert.ok(badParity.errors[0].includes('SW-PARITY'));

// 6. Synthetic violation: orphaned js/data file must fail
const badOrphan = checkOrphanedDataFiles(
  ['used-pack.js', 'dead-pack.js'],
  '<script src="js/data/used-pack.js"></script>'
);
assert.equal(badOrphan.errors.length, 1, 'Unreferenced data file should fail');
assert.ok(badOrphan.orphaned.includes('dead-pack.js'));

// 7. Synthetic violation: missing Auto-Nav symbol must fail
const badWiring = checkAutoNavWiring('const EigoFlowStudyOrder = {};');
assert.ok(badWiring.errors.length >= 1, 'Missing required Auto-Nav symbols should fail');

// 8. Synthetic violation: forbidden confirm()/alert() and UTC toISOString().slice(0,10) must fail
const badSafety = checkSafetyInvariants([
  {
    name: 'new-plugin.js',
    content: `
      // confirm() in comment is fine
      /* alert() in block comment is fine */
      function run() {
        const d = new Date().toISOString().slice(0, 10);
        if (confirm('ok?')) return d;
      }
    `,
  },
]);
assert.equal(badSafety.errors.length, 2, 'Both confirm() and UTC date slice must be caught');

// 9. Clean module with comments only must pass safety invariants
const cleanSafety = checkSafetyInvariants([
  {
    name: 'clean-plugin.js',
    content: `
      // Never use confirm() or alert() or .toISOString().slice(0,10)
      function localToday() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }
    `,
  },
]);
assert.equal(cleanSafety.errors.length, 0, 'Clean module must pass safety invariants');

console.log('[PASS] phase-149-ci-audit-guard (live repo + 7 synthetic guard assertions)');
