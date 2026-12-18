import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const runSrc = readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const rehSrc = readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');

// #165: 2-step pre-answer warnings for listening script & reading evidence highlight + Question-first preread hint
assert.ok(runSrc.includes('文字で確認してから、もう一度音声を聞いてみよう'), 'Listening script must guide non-punitively before answering (#285)');
assert.ok(runSrc.includes('本番制限中は解答後にスクリプトを確認できます'), 'Official exam mode must block pre-answer script');
assert.ok(runSrc.includes('Question:') && runSrc.includes('だれ（Who）'), 'Listening preread hint must check actual Question line first');
assert.ok(rehSrc.includes("id: 'p37EvBtn'") && rehSrc.includes("expBox.insertBefore(wrap, expBox.firstChild);"), 'Reading evidence highlight button must be hidden before answering and placed in explain box (#34)');

// #166 & #221: No duplicate p33LisBar, initial label is 音声を聞く, playing state shown, secondary controls collapsed
assert.ok(!rehSrc.includes("id: 'p33LisBar'"), 'Duplicate p33LisBar must be removed');
assert.ok(!rehSrc.includes('⚡ 1.25x実速で聞く'), 'Duplicate 1.25x button must be removed');
assert.ok(runSrc.includes("'🔊 音声を聞く'") && runSrc.includes("'🔊 再生中…"), 'Initial audio label and playing state must be present');
assert.ok(runSrc.includes('⚙️ 速度・本番設定') && runSrc.includes('🚀 実速1.25x'), 'Secondary listening options must be grouped while preserving 1.25x control');

// Version parity v187
const swM = readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/); const appM = readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/); assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 187, 'sw.js and js/app.js version parity >= v187');

console.log('PASS: Phase 235 (v187, #165/#166/#221 listening/reading UX & dedup) verified');
