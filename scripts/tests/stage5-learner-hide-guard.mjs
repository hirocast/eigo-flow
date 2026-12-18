#!/usr/bin/env node
// Stage 5 regression test: learner-facing entries hidden, ?dev=1 only (2026-12-16 decision)
// Hide, do not delete: code/data/records stay; data-dev-only="1" + cloud-sync dev lock.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = process.cwd();
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');
const indexHtml = read('index.html');
const cloudSyncSrc = read('js/core/cloud-sync.js');
const focusHomeSrc = read('js/home/app-focus-home.js') + '\n' + read('js/home/app-focus-home-cards.js');
const growthSrc = read('js/fluency/app-fluency-growth.js');

// 1. Static learner-hidden entries carry data-dev-only="1" and start hidden
for (const marker of [
  'id="navAlbum" data-dev-only="1" hidden',
  'id="aiCoachHomeCard" data-dev-only="1" hidden',
  'class="sub-entries" data-dev-only="1" hidden',
  'id="homeUnitsDetails" data-dev-only="1" hidden',
  'data-ek-grade="2p" data-dev-only="1" hidden',
]) {
  assert.ok(indexHtml.includes(marker), `index.html missing learner-hide marker: ${marker}`);
}
// Settings blocks: Gemini key (AI hub) and GitHub sync are dev-only; firebase stays learner-facing
assert.ok((indexHtml.match(/data-dev-only="1" hidden/g) || []).length >= 7,
  'index.html must hide Gemini-key and GitHub-sync settings blocks with data-dev-only');
assert.ok(indexHtml.includes('id="btnFbSignIn"'), 'firebase Google login must stay learner-facing');
assert.ok(!/id="btnFbSignIn"[^>]*data-dev-only/.test(indexHtml), 'firebase login must not be dev-only');

// 2. Entries still exist (hidden, not deleted)
for (const id of ['btnDailyFive', 'btnHomeDojoSmart', 'navAlbum', 'btnOpenAiMcp', 'btnOpenAiLive', 'btnOpenAiBridge']) {
  assert.ok(indexHtml.includes(`id="${id}"`), `index.html must keep #${id} (hide, not delete)`);
}
assert.ok(fs.existsSync(path.join(repoRoot, 'js/data/grade-2p.js')), 'grade-2p.js data must stay');
assert.ok(indexHtml.includes('js/data/grade-2p.js'), 'grade-2p.js must stay loaded');

// 3. ?dev=1 mechanism unhides them (existing cloud-sync lock)
assert.ok(cloudSyncSrc.includes('applyDevAndSharedModeSecurityLocks'), 'cloud-sync dev lock must exist');
assert.ok(cloudSyncSrc.includes(`document.querySelectorAll('[data-dev-only="1"]')`),
  'cloud-sync must toggle data-dev-only elements by ?dev=1');
for (const id of ['btnOpenAiMcp', 'aiTabBtnMcp', 'navAlbum', 'aiCoachHomeCard']) {
  assert.ok(cloudSyncSrc.includes(`'${id}'`), `cloud-sync devIds missing ${id}`);
}

// 4. Dynamically rendered entries: AI先生 button and growth-map 2p+ tiers
assert.ok(focusHomeSrc.includes("'data-dev-only': '1', hidden: !p85DevOn, onclick: () => { sfx.tap(); openAiCoach('live'); }"),
  'focus-home AI先生 button must be dev-only');
assert.ok(!focusHomeSrc.includes('5級〜準2級'), 'focus-home must not advertise 準2級 to learners');
assert.ok(growthSrc.includes('visibleTiers') && growthSrc.includes('tiers.filter(t => t.unlock)'),
  'growth map must hide 準2級+ tiers unless ?dev=1');

// 5. Learner-facing copy no longer advertises 準2級
assert.ok(!indexHtml.includes('英検5級〜準2級'), 'brand copy must not mention 準2級');
assert.ok(!cloudSyncSrc.includes('3級・準2級の合格'), 'meta copy must not mention 準2級');

console.log('PASS: stage5-learner-hide-guard (準2級/旧3機能/AIハブ/GitHub同期は学習者非表示・?dev=1のみ、firebaseとChatGPTは学習者向けに残存)');
