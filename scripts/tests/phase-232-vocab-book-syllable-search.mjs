import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 1. Version parity (>= 185)
const swSrc = readFileSync('sw.js', 'utf8');
const appSrc = readFileSync('js/app.js', 'utf8');
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/'v(\d+)'/);
assert.ok(swM && appM, 'sw.js and js/app.js must define version tokens');
assert.ok(Number(swM[1]) >= 185 && swM[1] === appM[1], `Version parity failed: sw=${swM[1]} app=${appM[1]}`);

// 2. #208: Load vocab-banks + kmSyllabifyWord logic and verify zero trailing-character truncation
const banksSrc = readFileSync('js/data/vocab-banks.js', 'utf8');
const win = {};
new Function('window', 'globalThis', banksSrc)(win, win);
const WORD_SYLLABLES = (win.EIGO_FLOW_VOCAB_BANKS && win.EIGO_FLOW_VOCAB_BANKS.WORD_SYLLABLES) || {};

const kumonCoreSrc = readFileSync('js/kumon/app-kumon-core.js', 'utf8');
const fnMatch = kumonCoreSrc.match(/function kmSyllabifyWord\(word\)\s*\{[\s\S]*?\n    \}/);
assert.ok(fnMatch, 'kmSyllabifyWord must exist in js/kumon/app-kumon-core.js');
const kmSyllabifyWord = new Function('WORD_SYLLABLES', `${fnMatch[0]}; return kmSyllabifyWord;`)(WORD_SYLLABLES);

assert.equal(kmSyllabifyWord('father'), 'fat・her');
assert.equal(kmSyllabifyWord('grandfather'), 'grand・fa・ther');
assert.equal(kmSyllabifyWord('accept'), 'ac・cept');

// Verify p30SyllableHint in js/fluency/app-pinnacle-drill.js delegates to kmSyllabifyWord AND fallback never truncates
const pinSrc = readFileSync('js/fluency/app-pinnacle-drill.js', 'utf8');
const p30Match = pinSrc.match(/function p30SyllableHint\(word\)\s*\{[\s\S]*?\n    \}/);
assert.ok(p30Match, 'p30SyllableHint must exist in js/fluency/app-pinnacle-drill.js');
const p30WithKm = new Function('app', `${p30Match[0]}; return p30SyllableHint;`)({ kmSyllabifyWord });
const p30Fallback = new Function('app', `${p30Match[0]}; return p30SyllableHint;`)({});

for (const w of ['father', 'grandfather', 'accept', 'mother', 'brother', 'sister', 'student', 'teacher', 'morning', 'computer', 'hospital', 'important', 'different']) {
  const s1 = p30WithKm(w);
  const s2 = kmSyllabifyWord(w);
  const s3 = p30Fallback(w);
  assert.equal(s1, s2, `p30SyllableHint must match kmSyllabifyWord for ${w}`);
  if (s1) assert.equal(s1.replace(/・/g, '').toLowerCase(), w, `No truncation allowed in p30WithKm for ${w}: ${s1}`);
  if (s3) assert.equal(s3.replace(/・/g, '').toLowerCase(), w, `No truncation allowed in p30Fallback for ${w}: ${s3}`);
}

assert.ok(pinSrc.includes("card.classList.contains('g5-vocab-empty')"), 'p30 wrapper must skip empty-state card');
assert.ok(pinSrc.includes("card.querySelector('.g5-vocab-syl')"), 'p30 wrapper must unify duplicate lower syllable');

// 3. #209: HTML & diag-clinic search UX checks
const html = readFileSync('index.html', 'utf8');
assert.ok(html.includes('id="btnG5VocabSearchClear"'), 'index.html must include search clear button');
assert.ok(html.includes('id="g5VocabCountBar"'), 'index.html must include result count bar');

const diagSrc = readFileSync('js/kumon/app-diag-clinic.js', 'utf8');
assert.ok(diagSrc.includes('g5VocabEmptyState'), 'Must render empty state when 0 results');
assert.ok(diagSrc.includes('件表示中'), 'Must display current result count');
assert.ok(diagSrc.includes('otherGradeHits') && diagSrc.includes('切り替える'), 'Must suggest matching other grades on 0 results');
assert.ok(diagSrc.includes('btnG5VocabSearchClear'), 'Must wire search clear button');

console.log('PASS: Phase 232 (#208 unified non-truncating syllables + #209 vocab book search UX) verified');
