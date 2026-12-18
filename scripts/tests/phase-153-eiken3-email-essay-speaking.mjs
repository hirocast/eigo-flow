// ============================================================================
// Eigo Flow — Phase 153 Eiken Grade 3 (2024 New Format Email / Opinion Essay /
// Secondary Interview Q1–Q5) Instant Speaking Expansion Regression Tests
// Verifies:
// 1. Grade 3 core bank has >= 30 sentences and total core bank has >= 70 sentences
// 2. Grade 3 covers 2024 Email Reply/Question, Opinion Essay (Claim/First/Second),
//    and full Secondary Interview Q1–Q5 patterns
// 3. Every sentence across all grades has unique id, valid fields, and exact chunks.join(' ') === en
// 4. getGradeSpeakingProgress('3') / getAllGradesSpeakingSummary() reflect >= 30 / >= 70
// 5. Fluency dynamic append cap supports > 30 (up to 40) for Grade 3
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const instantPath = path.join(repoRoot, 'js', 'fluency/instant-speaking.js');
const instantSrc = fs.readFileSync(instantPath, 'utf8');

// 1. Size guard (< 100KB)
const bytes = Buffer.byteLength(instantSrc, 'utf8');
assert.ok(bytes < 100 * 1024, `js/fluency/instant-speaking.js must stay under 100KB (got ${(bytes / 1024).toFixed(1)}KB)`);

function loadModule(extraGlobals = {}) {
  const store = new Map();
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); }
    },
    ...extraGlobals
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(instantSrc, sb, { filename: 'js/fluency/instant-speaking.js' });
  return sb.EigoFlowPhase148;
}

const p148 = loadModule();
assert.ok(p148 && p148.INSTANT_SPEAKING_BANK, 'EigoFlowPhase148.INSTANT_SPEAKING_BANK must be exported');

// 2. Core bank counts & exact chunk integrity
const g3 = p148.INSTANT_SPEAKING_BANK['3'];
assert.ok(Array.isArray(g3) && g3.length >= 30, `Grade 3 must have >= 30 core sentences (got ${g3 ? g3.length : 0})`);

const seenIds = new Set();
let totalCore = 0;
for (const grade of ['5', '4', '3']) {
  const list = p148.INSTANT_SPEAKING_BANK[grade];
  assert.ok(Array.isArray(list) && list.length >= 20, `Grade ${grade} must have >= 20 core sentences`);
  totalCore += list.length;
  for (const item of list) {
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
assert.ok(totalCore >= 70, `Total core Instant Speaking bank must be >= 70 (got ${totalCore})`);

// 3. Required Grade 3 2024 Email + Opinion Essay + full Interview Q1–Q5 tags
const g3Tags = new Set(g3.map((x) => x.tag));
const requiredG3Tags = [
  'Eメール返信',
  'Eメール逆質問',
  '意見論述・主張',
  '意見論述・理由1',
  '意見論述・理由2',
  '面接Q1',
  '面接Q2',
  '面接Q3',
  '面接Q4',
  '面接Q5'
];
for (const tag of requiredG3Tags) {
  assert.ok(g3Tags.has(tag), `Grade 3 bank must include tag "${tag}"`);
}

// 4. Progress & all-grade summary checks
const prog3 = p148.getGradeSpeakingProgress('3', { mastered: { sp3_21: '2026-12-15' }, composed: { sp3_21: '2026-12-15', sp3_25: '2026-12-15' } });
assert.ok(prog3.total >= 30, `Grade 3 progress total must be >= 30 (got ${prog3.total})`);
assert.equal(prog3.mastered, 1, 'Grade 3 mastered count must reflect new sp3_21');
assert.equal(prog3.composed, 2, 'Grade 3 composed count must reflect new sp3_21 & sp3_25');

const summary = p148.getAllGradesSpeakingSummary({ mastered: {}, composed: {}, missed: {} });
assert.ok(summary.totalAll >= 70, `All-grade speaking totalAll must be >= 70 (got ${summary.totalAll})`);

// 5. Fluency dynamic append cap (> 30 up to 40)
const dummyFluency = Array.from({ length: 15 }, (_, i) => ({
  grade: '3',
  partner: `Fluency prompt ${i + 1}`,
  jp: `応用テスト文${i + 1}`,
  en: `This is dynamic fluency sentence number ${i + 1}.`
}));
const p148WithFluency = loadModule({ EIGO_FLOW_FLUENCY_LESSONS: dummyFluency });
const pool3 = p148WithFluency.getInstantSpeakingPool('3');
assert.equal(pool3.length, 40, `Grade 3 pool with extra fluency lessons must cap at 40 (got ${pool3.length})`);

console.log('PASS phase-153-eiken3-email-essay-speaking.mjs');
