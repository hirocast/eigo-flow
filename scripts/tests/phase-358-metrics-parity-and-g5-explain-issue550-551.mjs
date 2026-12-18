#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const sw = read('sw.js');
const app = read('js/app.js');
const eikenCore = read('js/eiken/app-eiken-core.js');
const focusHome = read('js/home/focus-home-plan.js') + '\n' + read('js/home/app-focus-home.js');
const dialogs = read('js/home/app-dialogs.js');
const distractorWhy = read('js/core/distractor-why.js');
const ansTr = read('js/core/answer-translation.js');

// 1. Version parity (>= v305)
const swVer = sw.match(/eigo-flow-v(\d+)/)?.[1];
const appVer = app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 305, `version parity mismatch: sw=${swVer}, app=${appVer}`);

// 2. Issue #550: Canonical weak count parity + distinct metric labels
assert.ok(
  eikenCore.includes('totalWeak: matched.length, totalWeakCount: matched.length'),
  'buildWeakRevengeQueue must expose both totalWeak and totalWeakCount identically'
);
assert.ok(
  focusHome.includes("typeof gPreview.totalWeak === 'number' ? gPreview.totalWeak"),
  'app-focus-home.js must use canonical gPreview.totalWeak instead of Math.max with raw weakCount'
);
assert.ok(
  focusHome.includes('p550-pct-diff-note') && focusHome.includes('本番出題カバー率より低く表示されます'),
  'app-focus-home.js must explain why overallPct (with vocab/review forecast) is lower than eikenCoveragePct'
);
assert.ok(
  dialogs.includes('基礎カード要復習（本番の苦手とは別）') &&
  dialogs.includes('coverageLabelLine') &&
  dialogs.includes('clearCountLine'),
  'app-dialogs.js must distinguish basic card weak count and save-profile coverage/clear counts from home totals'
);

// 3. Issue #551: Grade 5/4 WH distractor notes must NOT leak 関係代名詞/関係副詞, and verb-form distractors must show in normal view
const dCtx = { window: {}, globalThis: {}, console };
dCtx.window = dCtx;
dCtx.globalThis = dCtx;
vm.createContext(dCtx);
vm.runInContext(distractorWhy, dCtx);
const dwApi = dCtx.EigoFlowDistractorWhy;
assert.ok(dwApi && typeof dwApi.buildDistractorWhyLines === 'function', 'EigoFlowDistractorWhy must be exported');

const g5WhLines = dwApi.buildDistractorWhyLines({
  choices: ['Where', 'How', 'Who', 'Which'],
  correct: 'How',
  chosen: 'Where',
  questionText: 'A: (   ) is the weather today?\nB: It is sunny.',
  grade: '5'
});
const g5WhJoined = g5WhLines.join('\n');
assert.ok(g5WhLines.length >= 2, 'Grade 5 WH distractors must produce elimination notes');
assert.ok(!/関係代名詞|関係副詞/.test(g5WhJoined), `Grade 5 WH distractor notes leaked relative clause jargon: ${g5WhJoined}`);

const likeIngLines = dwApi.buildDistractorWhyLines({
  choices: ['read', 'reads', 'reading', 'to reading'],
  correct: 'reading',
  chosen: 'read',
  questionText: 'I like (   ) books.',
  grade: '5'
});
const likeIngJoined = likeIngLines.join('\n');
assert.ok(likeIngLines.length >= 2, 'like + -ing distractors must produce elimination notes in normal view');
assert.ok(likeIngJoined.includes('to reading') && likeIngJoined.includes('原形'), `expected verb-form elimination notes, got: ${likeIngJoined}`);

// 4. Issue #551: deriveReasoningPath produces clue -> reasoning -> answer for weather & like + -ing
const tCtx = { window: {}, globalThis: {}, console };
tCtx.window = tCtx;
tCtx.globalThis = tCtx;
vm.createContext(tCtx);
vm.runInContext(ansTr, tCtx);
const derive = tCtx.EigoFlowAnswerTranslation?.deriveReasoningPath;
const rWeather = derive('A: (   ) is the weather today?\nB: It is sunny.', '天気を尋ねる定番は How is the weather?。', 'How');
assert.ok(rWeather && rWeather.includes('手がかり') && rWeather.includes('How'), `weather reasoning path missing: ${rWeather}`);
const rLike = derive('I like (   ) books.', 'like の後ろは動詞の～ing 形がよく来ます。', 'reading');
assert.ok(rLike && rLike.includes('手がかり') && rLike.includes('-ing'), `like+ing reasoning path missing: ${rLike}`);

console.log('PASS: phase-358-metrics-parity-and-g5-explain-issue550-551');
