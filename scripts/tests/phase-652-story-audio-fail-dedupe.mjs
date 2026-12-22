import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync('js/step/app-story-roadmap.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 585, `version must be >= 585, got v${swV}`);

// 1. Single consolidated failure notice via audioFailReason652 -> ruleLine, clearing raStatus
assert.ok(src.includes("let audioFailReason652 = '';"), 'audioFailReason652 state must exist');
assert.ok(src.includes("ruleLine.textContent = audioFailReason652 || '⚠️ 音声が再生できませんでした。"), 'ruleLine must render the single consolidated audio failure notice');

// 2. Ensure raStatus does NOT duplicate the audio failure notice anywhere in app-story-roadmap.js
const raFailMatches = src.match(/raStatus\.textContent\s*=\s*['"`][^'"`]*(?:音声が途中で止まりました|音声が再生できませんでした|音声が再生できていません)/g) || [];
assert.equal(raFailMatches.length, 0, `raStatus must not duplicate audio failure notices (found ${raFailMatches.length})`);

// 3. Ensure fallback click clears raStatus so ruleLine is the sole notice
assert.ok(src.includes('audioFailed649 = false;\n            audioFailReason652 = \'\';'), 'fallback click must clear audioFailed649 and audioFailReason652');

console.log('PASS phase-652-story-audio-fail-dedupe');
