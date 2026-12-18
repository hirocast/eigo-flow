import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const readText = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Load js/vocab/study-vocab.js in an isolated VM and test formatKfContinueLabel idempotency
const vocabSrc = readText('js/vocab/study-vocab.js');
const sandbox = { window: {}, globalThis: {}, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(vocabSrc, sandbox, { filename: 'js/vocab/study-vocab.js' });

const fmtContinue = sandbox.EigoFlowStudySuite && sandbox.EigoFlowStudySuite.formatKfContinueLabel;
assert.equal(typeof fmtContinue, 'function', 'EigoFlowStudySuite.formatKfContinueLabel must be exported');

const once = fmtContinue('▶ Lv.2（意味→英語） へ進む！');
assert.equal(once, 'Lv.2（意味→英語） を続ける');
let repeated = once;
for (let i = 0; i < 5; i++) repeated = fmtContinue(repeated);
assert.equal(repeated, 'Lv.2（意味→英語） を続ける', 'repeated sync must never produce を続ける を続ける');

const dedup = fmtContinue('Lv.1（人） を続ける を続ける');
assert.equal(dedup, 'Lv.1（人） を続ける');
assert.doesNotMatch(dedup, /を続ける\s*を続ける/);

const nonLv = fmtContinue('英検5級 重要単語 Lv1（人）を続ける を続ける');
assert.doesNotMatch(nonLv, /を続ける\s*を続ける/);

// 2. Verify js/vocab/app-kotoba-flow.js tracks first-try accuracy & renders 初回 X/Y問正解
const kfSrc = readText('js/vocab/app-kotoba-flow.js');
assert.match(kfSrc, /firstTryOk:\s*0/);
assert.match(kfSrc, /_isRetry:\s*true/);
assert.match(kfSrc, /初回 \$\{firstOk\}\/\$\{KF\.totalOrig\}問正解/);

// 3. Verify js/vocab/study-vocab.js preserves 初回 X/Y問正解 and adds soft growth link without competing with primary CTA
assert.match(vocabSrc, /初回\\s\*\\d\+\\s\*\\\/\\s\*\\d\+問正解/);
assert.ok(vocabSrc.includes("btnGrowth.id = 'btnKfClearGrowth'"), 'must provide subtle growth button on kfClear');
assert.ok(vocabSrc.includes("btnGrowth.className = 'btn xs soft'"), 'growth button must be soft (non-primary)');

// 4. PDCA/CI guard: sw.js / js/app.js v166+ parity & JS 100 KiB budget
const swText = readText('sw.js');
const appText = readText('js/app.js');
const swMatch = swText.match(/eigo-flow-v(\d+)/);
assert.ok(swMatch && Number(swMatch[1]) >= 166, 'sw.js must be >= v166');
assert.ok(appText.includes(`v${swMatch[1]}`), `js/app.js must match sw.js v${swMatch[1]}`);

const jsDir = path.join(root, 'js');
assert.ok(fs.existsSync(path.join(jsDir, 'vocab/study-order.js')), 'js/vocab/study-order.js must remain intact');
for (const f of (function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(jsDir)) {
  const sz = fs.statSync(path.join(jsDir, f)).size;
  assert.ok(sz < 100 * 1024, `js/${f} exceeds 100 KiB (${sz} bytes)`);
}
assert.ok(fs.statSync(path.join(jsDir, 'kumon/kumon-promotion.js')).size <= 82 * 1024, 'js/kumon/kumon-promotion.js exceeds 82 KiB');

console.log(`phase-203-kf-clear-issue153: PASS (v${swMatch[1]}, idempotent continue label + first-try accuracy verified)`);
