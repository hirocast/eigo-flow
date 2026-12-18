import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const readText = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Load js/vocab/study-vocab.js in an isolated VM and verify formatVocabResultCopy across all score bands
const vocabSrc = readText('js/vocab/study-vocab.js');
const sandbox = { window: {}, globalThis: {}, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(vocabSrc, sandbox, { filename: 'js/vocab/study-vocab.js' });

const formatCopy = sandbox.EigoFlowStudySuite && sandbox.EigoFlowStudySuite.formatVocabResultCopy;
assert.equal(typeof formatCopy, 'function', 'EigoFlowStudySuite.formatVocabResultCopy must be exported');

// 0/10 (0%): must NOT say "あと少し" or "合格ライン"
const r0 = formatCopy(0, 10, 10, 35);
assert.equal(r0.band, 'review_first');
assert.equal(r0.rate, 0);
assert.doesNotMatch(r0.title, /あと少し|合格ライン/, '0/10 title must not say あと少し or 合格ライン');
assert.doesNotMatch(r0.revengeCta, /あと少し|合格ライン/, '0/10 CTA must not say あと少し or 合格ライン');
assert.match(r0.title, /10語を見直そう/);
assert.match(r0.revengeCta, /おすすめ本線.*10語/);

// 3/10 (30%): still low score -> honest review prompt, no "あと少し"
const r3 = formatCopy(3, 10, 7, 28);
assert.equal(r3.band, 'review_first');
assert.doesNotMatch(r3.title, /あと少し|合格ライン/);
assert.doesNotMatch(r3.revengeCta, /あと少し|合格ライン/);

// 5/10 (50%): near pass line -> allowed to say "あと少しで合格ライン"
const r5 = formatCopy(5, 10, 5, 25);
assert.equal(r5.band, 'near_pass');
assert.match(r5.title, /あと少しで合格ライン/);
assert.match(r5.revengeCta, /あと少しで合格ライン/);

// 7/10 (70%): pass line reached
const r7 = formatCopy(7, 10, 3, 22);
assert.equal(r7.band, 'pass');
assert.match(r7.title, /合格ライン達成/);
assert.match(r7.revengeCta, /ミスした3語だけリベンジ/);

// 10/10 (100%, 0 miss): perfect
const r10 = formatCopy(10, 10, 0, 18);
assert.equal(r10.band, 'perfect');
assert.match(r10.title, /10語 0ミス完全突破/);

// 2. Verify Eiken & Kumon result screens also branch low scores (< 40%) honestly
const eikenRun = readText('js/eiken/app-eiken-run.js') + '\n' + readText('js/eiken/app-eiken-finish.js');
assert.match(eikenRun, /data-p149-band.*review_first/);
assert.match(eikenRun, /score >= 40/);
assert.match(eikenRun, /まずはミスした\$\{app\.EK\.missed\.length\}問を見直そう/);

const kumonRun = readText('js/kumon/app-kumon-run.js');
assert.match(kumonRun, /data-p149-band.*review_first/);
assert.match(kumonRun, /score >= 80/);
assert.match(kumonRun, /まずはミスした\$\{app\.KM\.missedItems\.length\}問を見直そう/);

// 3. Verify study-coach.js keeps primary CTA + collapsed secondary menu for .p149-vocab-result
//    and instant-speaking.js suppresses vague growth pill on review_first
const studyCoach = readText('js/core/study-coach.js');
assert.ok(studyCoach.includes('.p149-vocab-result'), 'study-coach.js must detect .p149-vocab-result');
const instantSpeaking = readText('js/fluency/instant-speaking.js');
assert.ok(instantSpeaking.includes("data-p149-band') === 'review_first'"), 'instant-speaking.js must suppress growth pill on review_first');

// 4. PDCA/CI guard: sw.js / js/app.js v164+ parity & 100 KiB JS budget
const swText = readText('sw.js');
const appText = readText('js/app.js');
const swMatch = swText.match(/eigo-flow-v(\d+)/);
assert.ok(swMatch && Number(swMatch[1]) >= 164, 'sw.js must be >= v164');
assert.ok(appText.includes(`v${swMatch[1]}`), `js/app.js must match sw.js v${swMatch[1]}`);

const jsDir = path.join(root, 'js');
for (const f of fs.readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  const sz = fs.statSync(path.join(jsDir, f)).size;
  assert.ok(sz < 100 * 1024, `js/${f} exceeds 100 KiB (${sz} bytes)`);
}

console.log(`phase-199-result-copy-issue149: PASS (v${swMatch[1]}, 5 score bands + Eiken/Kumon guards verified)`);
