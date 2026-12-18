// ============================================================================
// Eigo Flow — Phase 151 Instant Speaking Bank Expansion Regression Tests
// Verifies:
// 1. All 3 grades (5 / 4 / 3) have >= 20 built-in core sentences (>= 60 total)
// 2. Every sentence has unique id, tag, partner, jp, en, and exact chunks.join(' ') === en
// 3. Grade 3 covers secondary interview Q2 / Q3 / Q4 / Q5 patterns
// 4. getGradeSpeakingProgress() tracks grade-scoped mastery & composition accurately
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const instantPath = path.join(repoRoot, 'js', 'fluency/instant-speaking.js');
const instantSrc = fs.readFileSync(instantPath, 'utf8');

// Size guard (< 100KB)
assert.ok(Buffer.byteLength(instantSrc, 'utf8') < 100 * 1024, 'js/fluency/instant-speaking.js must stay under 100KB');

const store = new Map();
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

const p148 = sb.EigoFlowPhase148;
assert.ok(p148 && p148.INSTANT_SPEAKING_BANK, 'EigoFlowPhase148.INSTANT_SPEAKING_BANK must be exported');

const seenIds = new Set();
let totalCore = 0;

for (const grade of ['5', '4', '3']) {
  const list = p148.INSTANT_SPEAKING_BANK[grade];
  assert.ok(Array.isArray(list) && list.length >= 20, `Grade ${grade} must have >= 20 core sentences (got ${list ? list.length : 0})`);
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

assert.ok(totalCore >= 60, `Total core Instant Speaking bank must be >= 60 (got ${totalCore})`);

// Grade 3 interview coverage (Q2 / Q3 / Q4 / Q5)
const g3Tags = new Set(p148.INSTANT_SPEAKING_BANK['3'].map((x) => x.tag));
for (const requiredTag of ['面接Q2', '面接Q3', '面接Q4', '面接Q5']) {
  assert.ok(g3Tags.has(requiredTag), `Grade 3 bank must include ${requiredTag} pattern`);
}

// Grade progress helper
const p0 = p148.getGradeSpeakingProgress('3', { mastered: {}, composed: {} });
assert.ok(p0.total >= 20, `Grade 3 total progress base must be >= 20 without fluency bonus (got ${p0.total})`);
assert.equal(p0.composed, 0);
assert.equal(p0.mastered, 0);

const p1 = p148.getGradeSpeakingProgress('3', {
  composed: { sp3_01: '2026-12-15', sp3_11: '2026-12-15', sp4_01: '2026-12-15' },
  mastered: { sp3_01: '2026-12-15', sp5_01: '2026-12-15' }
});
assert.equal(p1.composed, 2, 'Grade 3 composed count must ignore other grades');
assert.equal(p1.mastered, 1, 'Grade 3 mastered count must ignore other grades');

console.log('PASS phase-151-instant-speaking-bank.mjs');
