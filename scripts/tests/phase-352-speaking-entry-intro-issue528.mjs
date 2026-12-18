import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('index.html', 'utf8');
const g5Talk = fs.readFileSync('js/fluency/app-g5-talk.js', 'utf8');
const hubs = fs.readFileSync('js/home/entry-hubs.js', 'utf8');
const cards = fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v299
const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 299, 'sw.js & js/app.js must match and be >= v299');

// 2. #528: Consolidated speaking entry in drawer (no duplicate standalone interview button)
assert.ok(!cards.includes('🎤 3級 二次面接（全'), '#528: duplicate standalone 3級 二次面接 button must be consolidated into speaking hub');
assert.ok(cards.includes('瞬間英作文・基礎英会話・ペラペラ（約2〜3分）／3級二次面接（約5分）・声なしOK'), '#528/#552: consolidated speaking entry must match inner hub durations & silent fallback');

// 3. #528: Shunkan speaking lobby displays pre-start time, mic, silent fallback & exit info
assert.ok(html.includes('id="p528SpeakPreInfo"'), '#528: viewShunkan must show pre-start info box');
const preIdx = html.indexOf('id="p528SpeakPreInfo"');
const preChunk = html.slice(preIdx, preIdx + 600);
assert.ok(preChunk.includes('所要時間') && preChunk.includes('マイク') && preChunk.includes('声なし代替') && preChunk.includes('途中離脱'), '#528: p528SpeakPreInfo must cover duration, mic, silent fallback, and exit');

// 4. #528: G5 Talk (基礎英会話) shows pre-start intro gate instead of auto-starting Q1 on tap
assert.ok(html.includes('id="p528G5TalkIntro"') && html.includes('id="btnP528StartG5Qa"'), '#528: viewG5Talk must include pre-start intro card & start button');
assert.ok(html.includes('<div id="g5QaPlayCard" class="card" style="padding:13px 15px;" hidden>'), '#528: g5QaPlayCard must start hidden until user taps start');
assert.ok(g5Talk.includes("const intro = $('p528G5TalkIntro');") && g5Talk.includes("const btnStartG5Qa = $('btnP528StartG5Qa');"), '#528: app-g5-talk must gate Q1 behind intro button');

// 5. #528: Speaking hub bar labels show duration & silent-OK metadata
assert.ok(hubs.includes('⚡ 瞬間英作文（約2〜3分・声なしOK）') && hubs.includes('🎤 3級 二次面接（約5分・声なしOK）'), '#528: speaking hub tabs must show duration & silent-OK');
assert.ok(hubs.includes('p528-speaking-guide'), '#528: speaking hub must render 1-line guide');

console.log('PASS: phase-352-speaking-entry-intro-issue528');
