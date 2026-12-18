#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');

const suiteCode = fs.readFileSync(path.join(repoRoot, 'js', 'fluency/study-suite.js'), 'utf8');
const vocabCode = fs.readFileSync(path.join(repoRoot, 'js', 'vocab/study-vocab.js'), 'utf8');

// 1. Primary completion CTAs must clearly mark ★ おすすめ本線 and use full-width primary layout
assert.ok(
  suiteCode.includes('★ おすすめ本線 ▶ 次のプリントへ進む'),
  'study-suite.js must mark next-print CTA with ★ おすすめ本線'
);
assert.ok(
  suiteCode.includes('★ おすすめ本線 🔁 間違えた'),
  'study-suite.js Mikan retry CTA must mark ★ おすすめ本線'
);
assert.ok(
  !suiteCode.includes("background:#ea580c;color:#fff;border-color:#ea580c;font-weight:800;"),
  'study-suite.js secondary "新しい10語に挑戦" button must be demoted from bright orange fill'
);
assert.ok(
  vocabCode.includes('★ おすすめ本線 ▶ 次のプリントへ進む'),
  'study-vocab.js must mark next-print CTA with ★ おすすめ本線'
);
assert.ok(
  vocabCode.includes('★ おすすめ本線 🔁 ミスした'),
  'study-vocab.js revenge CTA must mark ★ おすすめ本線'
);

// 2. Falling 4-choice & Mikan 4-choice must reserve fixed feedback height (0px layout shift on tap)
assert.ok(
  vocabCode.includes("class: 'p144-feedback-slot'") && vocabCode.includes('height:36px;min-height:36px;'),
  'study-vocab.js must render a fixed-height p144-feedback-slot to prevent screen shake on tap'
);
assert.ok(
  vocabCode.includes('session.lastFallY = curY;'),
  'study-vocab.js must freeze falling card Y position on tap instead of snapping back to top'
);
assert.ok(
  suiteCode.includes("class: 'p131-feedback-slot'") && suiteCode.includes('height:34px;min-height:34px;'),
  'study-suite.js Mikan 4-choice must render a fixed-height p131-feedback-slot to prevent screen shake on tap'
);

console.log('[PASS] phase-149b-ux-mainline-no-shake (★ おすすめ本線 & 0px layout-shift guards verified)');
