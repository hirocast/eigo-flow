#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 157 Grade 5 & Grade 4 Zero-Gap Instant Speaking Expansion
// + Automated CI Bank Scope & Quality Guard
// Verifies:
// 1. Grade 5 >= 25, Grade 4 >= 25, Grade 3 >= 30, Total >= 80 core sentences
// 2. Grade 5 covers interrogatives (Which / Whose / How many / How old) &
//    imperative/time patterns with ZERO Grade 4/3 grammar creep
// 3. Grade 4 covers past progressive, infinitive, gerund, comparison, must/have to
// 4. Every sentence across all 80 items has unique ID, valid fields, >= 3 chunks,
//    and exact chunks.join(' ') === en
// 5. getGradeSpeakingProgress / getAllGradesSpeakingSummary / buildFactBasedGrowthLine
//    reflect 25/25/30 (80 total) and zero-gap completion transition accurately
// 6. Live scripts/audit-guard.mjs passes with 0 errors, 0 warnings, 0 duplicate IDs,
//    js/fluency/instant-speaking.js < 80KB, and instantSpeakingCounts >= 80 (G5:25/G4:25/G3:30)
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { runAuditGuard } from '../audit-guard.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');
const instantPath = path.join(repoRoot, 'js', 'fluency/instant-speaking.js');
const instantSrc = fs.readFileSync(instantPath, 'utf8');

// 1. Strict size guard (< 80KB early warning floor)
const bytes = Buffer.byteLength(instantSrc, 'utf8');
assert.ok(bytes < 80 * 1024, `js/fluency/instant-speaking.js must stay under 80KB (got ${(bytes / 1024).toFixed(1)}KB)`);

function loadModule(initialState = null) {
  const store = new Map();
  if (initialState) {
    store.set('eigo_flow_instant_speaking_v1', JSON.stringify(initialState));
  }
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); }
    }
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(instantSrc, sb, { filename: 'js/fluency/instant-speaking.js' });
  return sb.EigoFlowPhase148;
}

const p148 = loadModule();
assert.ok(p148 && p148.INSTANT_SPEAKING_BANK, 'EigoFlowPhase148.INSTANT_SPEAKING_BANK must be exported');

// 2. Grade counts & full 80-sentence structural integrity
const g5 = p148.INSTANT_SPEAKING_BANK['5'];
const g4 = p148.INSTANT_SPEAKING_BANK['4'];
const g3 = p148.INSTANT_SPEAKING_BANK['3'];

assert.ok(Array.isArray(g5) && g5.length >= 25, `Grade 5 must have >= 25 core sentences (got ${g5 ? g5.length : 0})`);
assert.ok(Array.isArray(g4) && g4.length >= 25, `Grade 4 must have >= 25 core sentences (got ${g4 ? g4.length : 0})`);
assert.ok(Array.isArray(g3) && g3.length >= 30, `Grade 3 must have >= 30 core sentences (got ${g3 ? g3.length : 0})`);

const seenIds = new Set();
let totalCore = 0;
for (const grade of ['5', '4', '3']) {
  for (const item of p148.INSTANT_SPEAKING_BANK[grade]) {
    totalCore += 1;
    assert.ok(item.id && !seenIds.has(item.id), `Duplicate or missing id: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(typeof item.tag === 'string' && item.tag.trim().length > 0, `Missing tag on ${item.id}`);
    assert.ok(typeof item.partner === 'string' && item.partner.trim().length > 0, `Missing partner on ${item.id}`);
    assert.ok(typeof item.jp === 'string' && item.jp.trim().length > 0, `Missing jp on ${item.id}`);
    assert.ok(typeof item.en === 'string' && item.en.trim().length > 0, `Missing en on ${item.id}`);
    assert.ok(Array.isArray(item.chunks) && item.chunks.length >= 3, `${item.id} must have >= 3 chunks`);
    assert.equal(item.chunks.join(' '), item.en, `Chunk join mismatch on ${item.id}: "${item.chunks.join(' ')}" !== "${item.en}"`);
  }
}
assert.ok(totalCore >= 80, `Total core Instant Speaking bank must be >= 80 (got ${totalCore})`);

// 3. Grade 5 required tags & zero Grade 4/3 grammar creep guard
const g5Tags = new Set(g5.map((x) => x.tag));
for (const tag of ['5級疑問詞Which', '5級疑問詞Whose', '5級疑問詞How many', '5級疑問詞How old', '5級命令文・時刻']) {
  assert.ok(g5Tags.has(tag), `Grade 5 bank must include tag "${tag}"`);
}
const g5CreepRe = /\b(because|have been|has been|should|must|were\s+\w+ing|was\s+\w+ing|faster than|more\s+\w+\s+than)\b/i;
for (const item of g5) {
  assert.ok(!g5CreepRe.test(item.en), `Grade 5 item ${item.id} must not creep into Grade 4/3 grammar: "${item.en}"`);
}

// 4. Grade 4 required grammar coverage (past progressive, infinitive, gerund, comparison, must/have to)
const g4Tags = new Set(g4.map((x) => x.tag));
for (const tag of ['4級過去進行', '4級不定詞', '4級動名詞', '4級比較', '4級助動詞must']) {
  assert.ok(g4Tags.has(tag), `Grade 4 bank must include tag "${tag}"`);
}
assert.ok(g4.some((x) => /\bmust\b/i.test(x.en)), 'Grade 4 bank must include a "must" sentence');
assert.ok(g4.some((x) => /\bhave to\b/i.test(x.en)), 'Grade 4 bank must include a "have to" sentence');
assert.ok(g4.some((x) => /\benjoy\s+\w+ing\b/i.test(x.en)), 'Grade 4 bank must include a gerund ("enjoy ~ing") sentence');

// 5. All-grade summary & zero-gap growth line checks
const summary = p148.getAllGradesSpeakingSummary({ mastered: { sp5_21: '2026-12-15', sp4_25: '2026-12-15' }, composed: {}, missed: {} });
assert.ok(summary['5'].total >= 25, `Grade 5 summary total must be >= 25 (got ${summary['5'].total})`);
assert.ok(summary['4'].total >= 25, `Grade 4 summary total must be >= 25 (got ${summary['4'].total})`);
assert.ok(summary['3'].total >= 30, `Grade 3 summary total must be >= 30 (got ${summary['3'].total})`);
assert.ok(summary.totalAll >= 80, `All-grade totalAll must be >= 80 (got ${summary.totalAll})`);
assert.equal(summary.masteredAll, 2, 'Must count sp5_21 and sp4_25 as mastered');

const p148Partial = loadModule({ mastered: { sp5_21: '2026-12-15', sp4_25: '2026-12-15' }, composed: {}, missed: {}, totalRuns: 1 });
const partialLine = p148Partial.buildFactBasedGrowthLine();
assert.ok(partialLine.includes(`5・4級残り${g5.length + g4.length - 2}文`), `Expected remaining G5/G4 count in growth line, got: ${partialLine}`);

// 6. Live CI audit-guard check
const report = runAuditGuard(repoRoot);
assert.equal(report.ok, true, `Live audit-guard must pass: ${report.errors.join('; ')}`);
assert.equal(report.warnings.length, 0, `Expected 0 warnings: ${report.warnings.join('; ')}`);
assert.equal(report.summary.duplicateBankIds.length, 0, 'Expected 0 duplicate bank IDs');
assert.ok(report.summary.instantSpeakingCounts.grade5 >= 25, 'Audit guard must report Grade 5 >= 25');
assert.ok(report.summary.instantSpeakingCounts.grade4 >= 25, 'Audit guard must report Grade 4 >= 25');
assert.ok(report.summary.instantSpeakingCounts.grade3 >= 30, 'Audit guard must report Grade 3 >= 30');
assert.ok(report.summary.instantSpeakingCounts.total >= 80, 'Audit guard must report total >= 80');

console.log('PASS phase-157-g54-zero-gap-speaking-bank.mjs');
