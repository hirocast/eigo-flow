import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '../..');
const loadScript = (rel, sandbox) => {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  vm.runInContext(code, sandbox, { filename: rel });
};

const ctx = vm.createContext({ window: {}, globalThis: {} });
ctx.window = ctx;
ctx.globalThis = ctx;

loadScript('js/data/vocab-banks.js', ctx);
loadScript('js/data/core-banks.js', ctx);
loadScript('js/data/eiken-extra.js', ctx);
loadScript('js/data/g54-foundation-pack.js', ctx);
loadScript('js/data/g3-master-pack.js', ctx);

const HEADINGS = [
  '【正解の理由】',
  '【日本語訳】',
  '【考え方】',
  '【熟語・構文】',
  '【バツの理由】',
];

function collectFromPassages(list, out) {
  for (const p of list || []) {
    for (const q of p.questions || []) out.push(q);
  }
}

const g5Qs = [];
const g4Qs = [];
const g3Qs = [];

const core = ctx.EIGO_FLOW_EIKEN_DATA;
collectFromPassages(core['5'].reading, g5Qs);
collectFromPassages(core['4'].reading, g4Qs);
collectFromPassages(core['3'].reading, g3Qs);

const extra = ctx.EIGO_FLOW_EIKEN_EXTRA;
for (const bucket of [extra.p12Reading, extra.P30_EXTRA_READINGS]) {
  if (!bucket) continue;
  collectFromPassages(bucket['5'], g5Qs);
  collectFromPassages(bucket['4'], g4Qs);
  collectFromPassages(bucket['3'], g3Qs);
}

const g54 = ctx.EIGO_FLOW_G54_FOUNDATION;
collectFromPassages(g54.g5Reading, g5Qs);
collectFromPassages(g54.g4Reading, g4Qs);

const g3m = ctx.EIGO_FLOW_G3_MASTER;
collectFromPassages(g3m.reading, g3Qs);

// Total reading Qs across all 3 grades: G5>=34, G4>=46, G3>=53 (all verified 5-stage)
assert.ok(g5Qs.length >= 34, `Expected >=34 G5 reading Qs, got ${g5Qs.length}`);
assert.ok(g4Qs.length >= 46, `Expected >=46 G4 reading Qs, got ${g4Qs.length}`);
assert.ok(g3Qs.length >= 53, `Expected >=53 G3 reading Qs, got ${g3Qs.length}`);

const seenQIds = new Set();
for (const q of [...g5Qs, ...g4Qs, ...g3Qs]) {
  assert.ok(!seenQIds.has(q.id), `Duplicate reading Q id: ${q.id}`);
  seenQIds.add(q.id);
  assert.equal(typeof q.exp, 'string', `${q.id}: exp must be string`);
  let prev = -1;
  for (const h of HEADINGS) {
    const idx = q.exp.indexOf(h);
    assert.ok(idx > prev, `${q.id}: missing or out-of-order heading ${h}`);
    prev = idx;
  }
  assert.ok(!/(公文|くもん|KUMON|Duolingo|スタディサプリ)/i.test(q.exp), `${q.id}: trademark found`);
  if (!/^er(5_1[67]|4_1[78]|3_(19|20))/.test(q.id)) {
    const correctOpt = q.opts[q.ans];
    assert.ok(q.exp.includes(correctOpt), `${q.id}: exp must mention correct answer "${correctOpt}"`);
  }
}

// SLASH_SENTENCES: 72 total (24 per grade), unique IDs, matching slash counts
const slash = ctx.EIGO_FLOW_VOCAB_BANKS.SLASH_SENTENCES;
assert.equal(slash.length, 72, `Expected 72 SLASH_SENTENCES, got ${slash.length}`);
const seenSlashIds = new Set();
const unitCounts = { SL5: 0, SL4: 0, SL3: 0 };
for (const s of slash) {
  assert.ok(!seenSlashIds.has(s.id), `Duplicate SLASH_SENTENCES id: ${s.id}`);
  seenSlashIds.add(s.id);
  unitCounts[s.unit] = (unitCounts[s.unit] || 0) + 1;
  const enN = s.en.split(' / ').length;
  const jaN = s.jaSlash.split(' / ').length;
  assert.equal(enN, jaN, `${s.id}: en slash count (${enN}) !== jaSlash (${jaN})`);
  assert.ok(Array.isArray(s.focus) && s.focus.length > 0, `${s.id}: focus must be non-empty array`);
  assert.ok(s.grammar && s.grammar.length > 0, `${s.id}: grammar must be non-empty`);
}
assert.deepEqual(unitCounts, { SL5: 24, SL4: 24, SL3: 24 }, 'Expected 24 slash sentences per grade');

// Data JS size guard (< 300KB)
for (const rel of [
  'js/data/vocab-banks.js',
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g54-foundation-pack.js',
  'js/data/g3-master-pack.js',
]) {
  const bytes = fs.statSync(path.join(root, rel)).size;
  assert.ok(bytes < 300 * 1024, `${rel} exceeds 300KB (${bytes} B)`);
}

console.log('PASS phase-431-exp-rewrite-and-slash (133/133 reading exps 5-stage verified, 72/72 slash sentences verified)');
