import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const vrSrc = read('js/vocab/vocab-revenge-stages.js');
const kfSrc = read('js/vocab/app-kotoba-flow.js');
const svSrc = read('js/vocab/study-vocab.js');
const fhSrc = read('js/home/focus-home-plan.js') + '\n' + read('js/home/app-focus-home.js');
const mlSrc = read('js/kumon/mastery-ledger.js');
const srSrc = read('js/kumon/app-story-roadmap.js');
const idxHtml = read('index.html');
const swSrc = read('sw.js');

// 1. Registration & safety guards (PDCA/CI guard included)
assert.ok(idxHtml.includes('./js/vocab/vocab-revenge-stages.js'), 'index.html must load vocab-revenge-stages.js');
assert.ok(swSrc.includes("'./js/vocab/vocab-revenge-stages.js'"), 'sw.js ASSETS must precache vocab-revenge-stages.js');
assert.ok(!vrSrc.includes('confirm(') && !vrSrc.includes('alert('), 'no confirm/alert in vocab-revenge-stages.js');
assert.ok(!vrSrc.includes('toISOString().slice(0, 10)'), 'no UTC date slice in vocab-revenge-stages.js');
assert.ok(Buffer.byteLength(vrSrc, 'utf8') < 100 * 1024, 'vocab-revenge-stages.js < 100 KiB');
assert.ok(Buffer.byteLength(fhSrc, 'utf8') < 81920, 'app-focus-home.js must remain < 80 KiB');

// 2. Functional test of EigoFlowVocabRevenge (5 stages + vocabWeak revenge + ledger sync)
const sb = { window: {}, Date };
sb.globalThis = sb.window;
vm.createContext(sb);
vm.runInContext(vrSrc, sb, { filename: 'js/vocab/vocab-revenge-stages.js' });
vm.runInContext(mlSrc, sb, { filename: 'js/kumon/mastery-ledger.js' });

const VR = sb.window.EigoFlowVocabRevenge;
const ML = sb.window.EigoFlowMasteryLedger;
assert.equal(VR.VOCAB_RETENTION_STAGES.length, 5, 'must define 5 retention stages');

const ks = { kotobaMastery: {}, kfCleared: {} };
const w1 = { en: 'improve', ja: '改善する', grade: '3', ex: 'We can improve our English.' };
const w2 = { en: 'decide', ja: '決める', grade: '3', ex: 'She will decide tomorrow.' };

// Miss records into vocabWeak & resets/keeps stage
VR.recordVocabMiss(ks, w1, { level: 1, catId: 'g3_v1', nowMs: 1700000000000 });
VR.recordVocabMiss(ks, w2, { level: 2, catId: 'g3_v1', nowMs: 1700000001000 });
assert.equal(ks.vocabWeak.improve.count, 1, 'missed vocab must enter ks.vocabWeak');
const q = VR.getVocabWeakQueue(ks, '3', { batchSize: 6 });
assert.equal(q.sheetCount, 2, 'vocabWeak queue returns missed grade 3 words');

// Home card builds cleanly when vocabWeak > 0
const card = VR.buildVocabRevengeCard(ks, '3', { run: () => 'ran' });
assert.ok(card && card.isRevenge && card.isVocabRevenge && card.badge.includes('単語リベンジ'), 'buildVocabRevengeCard returns valid home card');

// Stage progression 1 -> 2 -> 3 -> 4 -> 5 & revenge clearing
VR.recordVocabHit(ks, w1, { level: 1, isFirstTry: true, isRevenge: true, nowMs: 1700000002000 });
assert.equal(ks.vocabWeak.improve, undefined, 'revenge first-try hit clears word from vocabWeak');
assert.equal(VR.getWordStage(ks, w1), 2, 'stage advances 1 -> 2');

// Still not confirmed in mastery-ledger at stage 2
let snap = ML.computeGradeLedger(ks, '3');
assert.equal(snap.vocabCovered, 2, 'both practiced words count as vocabCovered');
assert.equal(snap.vocabConfirmed, 0, 'stage 2 word is NOT yet confirmed');

// Advance to stage 3 (timed), 4 (context), 5 (review)
VR.recordVocabHit(ks, w1, { level: 2, timed: true, elapsedMs: 2500, isFirstTry: true, nowMs: 1700000003000 });
assert.equal(VR.getWordStage(ks, w1), 3, 'timed fast hit advances 2 -> 3');
snap = ML.computeGradeLedger(ks, '3');
assert.equal(snap.vocabConfirmed, 1, 'stage 3 word counts as vocabConfirmed in mastery-ledger');

VR.recordVocabHit(ks, w1, { level: 4, inContext: true, isFirstTry: true, nowMs: 1700000004000 });
assert.equal(VR.getWordStage(ks, w1), 4, 'context hit advances 3 -> 4');
VR.recordVocabHit(ks, w1, { level: 5, isReview: true, isFirstTry: true, nowMs: 1700000005000 });
assert.equal(VR.getWordStage(ks, w1), 5, 'review hit advances 4 -> 5');

// Context blank prompt masks target word
const blanked = VR.buildContextBlankPrompt(w1);
assert.equal(blanked, 'We can ____ our English.', 'context blank prompt masks target word');

// pickNextVocabStageCat climbs lv1 -> lv2 -> lv3 across categories instead of stopping at lv1
const cats = [{ id: 'c1' }, { id: 'c2' }];
assert.deepEqual(VR.pickNextVocabStageCat({ kfCleared: {} }, cats).level, 1);
const p2 = VR.pickNextVocabStageCat({ kfCleared: { c1_lv1: true, c2_lv1: true } }, cats);
assert.equal(p2.cat.id, 'c1');
assert.equal(p2.level, 2, 'after all lv1 cleared, climbs to lv2');
const p3 = VR.pickNextVocabStageCat({ kfCleared: { c1_lv1: true, c2_lv1: true, c1_lv2: true, c2_lv2: true } }, cats);
assert.equal(p3.level, 3, 'after all lv2 cleared, climbs to lv3');

// 3. Integration wiring assertions
assert.ok(kfSrc.includes('startKotobaFlowRevenge') && kfSrc.includes('recordVocabMiss') && kfSrc.includes('recordVocabHit'), 'app-kotoba-flow.js must wire vocab revenge and stage tracking');
assert.ok(svSrc.includes('recordVocabMiss') && svSrc.includes('recordVocabHit'), 'study-vocab.js must wire vocab revenge and stage tracking');
assert.ok(fhSrc.includes('p470VocabRev') && fhSrc.includes('pickNextVocabStageCat'), 'app-focus-home.js must wire vocab revenge card & stage progression');
assert.ok(srSrc.includes("_lv3'] || kfClr[c.id + '_lv4']"), 'app-story-roadmap.js must require Stage 3+ for vocab category mastery');

console.log('PASS: phase-331-vocab-revenge-and-stages-issue470 (#470 単語リベンジ＋5段階定着＋台帳整合)');
