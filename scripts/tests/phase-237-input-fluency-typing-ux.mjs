import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8');

// 1. Version parity (>= v189)
const sw = read('sw.js');
const app = read('js/app.js');
const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = app.match(/['"]v(\d+)['"]/);
assert.ok(swM && appM, 'sw.js and js/app.js version tags must exist');
assert.equal(swM[1], appM[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swM[1]) >= 189, 'version must be >= 189');

// 2. #169 語順整序: 0語/途中提出の警告ガード
const eikenRun = read('js/eiken/app-eiken-run.js');
assert.ok(eikenRun.includes('ek-order-warn'), 'order inline warning element must exist');
assert.ok(eikenRun.includes('まだ語句が選ばれていません'), '0-chip warning must exist');
assert.ok(eikenRun.includes('picked.length < totalChunks'), 'partial-chip guard must exist');
assert.ok(eikenRun.includes('すべて並べてから答え合わせしてください'), 'partial-chip warning message must exist');

// 3. #169 瞬間英作文: 空欄提出ガード + 「答えを見る」と誤答の区別
const shunkan = read('js/fluency/app-shunkan.js');
assert.ok(shunkan.includes('warnShunkanBlank'), 'shunkan blank submit warning must exist');
assert.ok(shunkan.includes('revealedAnswer: true'), 'reveal button must pass revealedAnswer flag');
assert.ok(shunkan.includes('👀 答えを確認（復習リストに追加しました'), 'reveal status must be distinct from wrong answer');

// 4. #169 弱点リベンジ: 空欄提出ガード
const flGrowth = (read('js/fluency/app-fluency-growth.js') + '\n' + read('js/fluency/fluency-weak-box.js'));
assert.ok(flGrowth.includes('英語を入力してから答え合わせしてください'), 'weak revenge blank guard must exist');

// 5. #170 ペラペラ道場: 詰まった→答え表示＆自己評価ボタン競合防止＆タイマー停止
assert.ok(flGrowth.includes('card._revealFlashAnswer = revealFlashAnswer'), 'flash card must expose _revealFlashAnswer');
assert.ok(flGrowth.includes("const srsRow = card.querySelector('.p21-srs-row')"), 'revealFlashAnswer must hide/disable p21-srs-row');
assert.ok(flGrowth.includes('flStopTimer()'), 'revealFlashAnswer must stop reaction timer');
assert.ok(flGrowth.includes('fl-card-compact'), 'flash card must use compact class');

const flRally = read('js/fluency/app-fluency-rally.js');
assert.ok(flRally.includes('p21-srs-row'), 'rally SRS row must carry p21-srs-row class');
assert.ok(flRally.includes("card._revealFlashAnswer({ mode: 'stuck' })"), 'stuck button must reveal answer instead of jumping immediately');
assert.ok(flRally.includes("mode: 'fast'"), '0.5s button must reveal answer via _revealFlashAnswer');

// 6. #162 英単語タイピング: 開始ゲート＆時間切れ切替理由表示
const html = read('index.html');
assert.ok(html.includes('id="scStartGate"'), 'index.html must include #scStartGate');
assert.ok(html.includes('id="btnScStart"'), 'index.html must include #btnScStart');
assert.ok(html.includes('id="scPlayStage"'), 'index.html must include #scPlayStage');

const scoreTyping = read('js/fluency/app-score-typing.js');
assert.ok(scoreTyping.includes('started: false'), 'score challenge must start in waiting state before user starts');
assert.ok(scoreTyping.includes('function beginScoreRun()'), 'beginScoreRun must exist');
assert.ok(scoreTyping.includes('時間切れで次の語句へ切り替えました'), 'plate timeout must show explicit switch reason');
assert.ok(scoreTyping.includes('sc-notice-warn'), 'plate timeout notice must apply warning highlight class');

console.log('PASS: phase-237-input-fluency-typing-ux.mjs');
