// Phase 256 (v205) regression guard: #300 reading count/numbering/pace/score clarity & #301 reading intro/audio collapse/point/idk
import assert from 'node:assert/strict';
import fs from 'node:fs';

const homeJs = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const coreJs = (fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-svg-scenes.js', 'utf8'));
const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const rehJs = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const studyJs = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// Dynamic version parity >= 205
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/['"]v(\d+)['"]/) || [])[1];
assert.ok(swVer && appVer && swVer === appVer && Number(swVer) >= 205, `Expected sw/app parity >= v205, got sw=${swVer}, app=${appVer}`);

// #300: Unified playable reading count & ③ numbering across home & eiken menu
assert.ok(homeJs.includes("filterOutMockReserved('3', 'reading'"), 'Home sprint card must filter mock-reserved reading passages like startEikenPart');
assert.ok(homeJs.includes('📖 ③ 3級 長文読解'), 'Home sprint card must use ③ numbering consistent with Eiken menu');
assert.ok(coreJs.includes("filterOutMockReserved(app.ekGrade, 'reading'"), 'Eiken menu must filter mock-reserved reading passages like startEikenPart');

// #300: Reading pace uses question timer (_p98QStartAt) and plain Japanese without WPM jargon
assert.ok(rehJs.includes('目安ペース：1分あたり約'), 'Reading pace header must use plain Japanese instead of raw WPM jargon');
assert.ok(rehJs.includes('この設問の読解ペース: 1分あたり約'), 'Reading pace feedback must keep per-question scope in plain Japanese');
assert.ok(rehJs.includes('app.EK._p98QStartAt'), 'Reading pace must align elapsed seconds with per-question timer');

// #300: Score header clarifies current set
assert.ok(html.includes('このセット 正解 <span id="ekOkCnt"'), 'Score header must clarify current-set scope');

// #301: 1-line reading intro, collapsed audio/read-aloud details, reading point box, and idk button
assert.ok(runJs.includes('p256-reading-intro') && runJs.includes('音声や音読は答えた後でOK'), 'Reading must show 1-line intro with set count');
assert.ok(runJs.includes('p256-reading-audio-details') && runJs.includes('🎧 音声・音読トレーニング（解答後でもOK）'), 'Reading must collapse pre-answer audio/read-aloud bar');
assert.ok(runJs.includes('btnReadIdk') && runJs.includes('❓ 分からない（答えと解説を見る）'), 'Reading must provide idk button');
assert.ok(studyJs.includes('p256-reading-point-box') && studyJs.includes('📖 読解ポイント：正解は'), 'Reading miss feedback must surface reading point ahead of etymology');

console.log('phase-256-reading-counts-intro-ux: PASS');
