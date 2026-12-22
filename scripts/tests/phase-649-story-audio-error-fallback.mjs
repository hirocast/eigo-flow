import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync('js/step/app-story-roadmap.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 582, `version must be >= 582, got v${swV}`);

// 1. Audio failure sets audioFailed649 and reveals explicit non-audio fallback CTA
assert.ok(src.includes("id: 'p649StoryAudioFallbackBtn'"), 'Must render explicit fallback button for audio failure');
assert.ok(src.includes('audioFailed649 = true;'), 'u.onerror/catch must set audioFailed649 = true');
assert.ok(src.includes("primaryBtn.textContent = '🔊 もう一度聞く'"), 'Primary CTA must invite retry after audio failure');
assert.ok(src.includes('📖 音声なしで本文へ進む'), 'Fallback CTA must explicitly state reading text without audio');

// 2. Step strip must not mark ① 聞く done when heard is false
assert.ok(src.includes("mkStepBtn('① 聞く', Boolean(curRec.heard)"), 'Step ① must only show done when curRec.heard is true');

// 3. Fallback completion distinguishes itself from full audio-heard 読了
assert.ok(src.includes('isAudioFallbackOnly649'), 'renderDoneBox must distinguish audioFallback-only completion');
assert.ok(src.includes('📖 本文で確認完了！'), 'Fallback completion must display 本文で確認完了 instead of 読了');

console.log('PASS phase-649-story-audio-error-fallback');
