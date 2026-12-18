import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const readText = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Load js/kumon/kumon-drill-suite.js in an isolated VM and test buildFiveTransformWrongHint
const suiteSrc = readText('js/kumon/kumon-drill-suite.js');
const sandbox = { window: {}, globalThis: {}, console, setTimeout, clearTimeout };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(suiteSrc, sandbox, { filename: 'js/kumon/kumon-drill-suite.js' });

const buildHint = sandbox.EigoFlowKumonSuite && sandbox.EigoFlowKumonSuite.buildFiveTransformWrongHint;
assert.equal(typeof buildHint, 'function', 'EigoFlowKumonSuite.buildFiveTransformWrongHint must be exported');

// Case 1: not position mismatch (exact Issue #152 repro)
const hNot = buildHint({ en: 'Ken is not a student.', focus: 'not' }, 'Ken is a not student.');
assert.match(hNot, /not は be動詞（is）のすぐ後ろ/);
assert.match(hNot, /Ken is not a student\./);

// Case 2: question word-order mismatch
const hQ = buildHint({ en: 'Is Ken a student?', focus: 'Is' }, 'Ken is a student?');
assert.match(hQ, /疑問文は先頭に「Is」/);

// Case 3: missing article "a"
const hArt = buildHint({ en: 'Ken is a student.', focus: 'a' }, 'Ken is student.');
assert.match(hArt, /「a student\.」のように名詞のすぐ前に a/);

// Case 4: general word-order mismatch
const hOrder = buildHint({ en: 'He plays soccer.', focus: 'plays' }, 'He soccer plays.');
assert.match(hOrder, /「He」の次は「plays」/);

// Case 5: empty submission
const hEmpty = buildHint({ en: 'Ken is a student.', focus: 'is' }, '');
assert.match(hEmpty, /Ken is/);

// 2. Verify minimum visible correct-feedback hold (950ms) and completion wiring
assert.match(suiteSrc, /const MIN_CORRECT_HOLD_MS = 950;/, 'must enforce >= 950ms hold before auto-advance');
assert.match(suiteSrc, /⭕ 正解！ \$\{step\.en\}/, 'must show completed English sentence on correct answer');
assert.match(suiteSrc, /buildFiveTransformWrongHint\(step, built\)/, 'must use buildFiveTransformWrongHint on wrong answer');
assert.match(suiteSrc, /5連変換コンプリート/, 'must keep 5-transform completion message');
assert.match(suiteSrc, /p116RunNextPrint/, 'must keep mainline next-print wiring');

// 3. PDCA/CI guard: sw.js / js/app.js v165+ parity & JS 100 KiB budget
const swText = readText('sw.js');
const appText = readText('js/app.js');
const swMatch = swText.match(/eigo-flow-v(\d+)/);
assert.ok(swMatch && Number(swMatch[1]) >= 165, 'sw.js must be >= v165');
assert.ok(appText.includes(`v${swMatch[1]}`), `js/app.js must match sw.js v${swMatch[1]}`);

const jsDir = path.join(root, 'js');
assert.ok(fs.existsSync(path.join(jsDir, 'vocab/study-order.js')), 'js/vocab/study-order.js must remain intact');
for (const f of (function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(jsDir)) {
  const sz = fs.statSync(path.join(jsDir, f)).size;
  assert.ok(sz < 100 * 1024, `js/${f} exceeds 100 KiB (${sz} bytes)`);
}
assert.ok(fs.statSync(path.join(jsDir, 'kumon/kumon-promotion.js')).size <= 82 * 1024, 'js/kumon/kumon-promotion.js exceeds 82 KiB');

console.log(`phase-202-five-transform-issue152: PASS (v${swMatch[1]}, 5 wrong-hint patterns + 950ms hold verified)`);
