// Phase 244 (v195) regression guard: #211 mikan feedback pause/timer, #213 falling start gate/countdown, #207 reading sticky next & WPM scope
import assert from 'node:assert/strict';
import fs from 'node:fs';

const suiteJs = fs.readFileSync('js/fluency/study-suite.js', 'utf8');
const vocabJs = fs.readFileSync('js/vocab/study-vocab.js', 'utf8');
const hubsJs = fs.readFileSync('js/home/entry-hubs.js', 'utf8');
const rehJs = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const studyJs = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const css = fs.readFileSync('css/styles.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// #211: Mikan 3-sec 4-choice pauses timer cleanly on feedback, cancels stale timeout, manual next button on wrong/timeout
assert.ok(suiteJs.includes('var fbTimeoutId = null;') && suiteJs.includes('clearTimeout(fbTimeoutId)'), 'Mikan must track and clear feedback timeout');
assert.ok(suiteJs.includes("'⏸ 確認中'"), 'Mikan timer label must show paused state during feedback');
assert.ok(suiteJs.includes("id: 'btnMikanNext'"), 'Mikan wrong/timeout feedback must provide manual Next button');

// #213: Falling 4-choice start screen gate, remaining-time display, aligned tab label
assert.ok(vocabJs.includes('p244FallStartScreen') && vocabJs.includes('btnFallStart'), 'Falling 4-choice must show a start gate before Q1 drops');
assert.ok(vocabJs.includes('p244FallSecLabel') && vocabJs.includes('⏱ 残り '), 'Falling 4-choice must display remaining seconds');
assert.ok(hubsJs.includes('⚡ 落下4択（段階ステップ）'), 'Vocab hub tab must align with falling 4-choice title');

// #207: Reading WPM scope label, back-to-passage button, sticky next bar 44px
assert.ok(rehJs.includes('この設問の読解ペース:'), 'Reading WPM must clarify per-question measurement scope');
assert.ok(studyJs.includes('p244-back-passage-btn') && studyJs.includes('📄 本文・根拠を見直す'), 'Reading explanation must offer 1-tap return to passage/evidence');
assert.ok(css.includes('.ek-next-sticky-bar .btn') && css.includes('min-height: 44px'), 'Sticky next button must stay full-width and >= 44px');

// Version parity (>= v195)
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 195, 'SW and app.js version must match and be >= v195');

console.log('PASS: phase-244-mikan-fall-reading-ux.mjs');
