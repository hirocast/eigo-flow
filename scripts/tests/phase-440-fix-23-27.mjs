import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const audioSrc = fs.readFileSync(path.join(root, 'js/core/app-audio-speech.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// #23: Compact voice chip without breaking E2E label
assert.ok(css.includes('/* Phase 440 (#23-#27)'), 'Phase 440 CSS block present');
assert.ok(css.includes('height: 26px !important;'), '#hdrSilentBtn compacted to single line height');

// #24: Snappier ping-pong chime & tighter SFX_OK_CLEAR_MS (270ms, zero overlap)
assert.ok(audioSrc.includes('const SFX_OK_CLEAR_MS = 270;'), 'SFX_OK_CLEAR_MS tightened to 270ms');
assert.ok(audioSrc.includes('SFX_OK_CLEAR_MS: 270'), 'exported SFX_OK_CLEAR_MS is 270');

// #25: Compact post-answer screen when explain box is visible
assert.ok(css.includes('#ekStageWrap:has(#ekExplainBox:not([hidden])) .ek-q'), 'post-answer question compact rule present');
assert.ok(css.includes('#ekExplainBox:not([hidden])'), 'post-answer explain compact rule present');

// #26: Reduced space above question text
assert.ok(css.includes('#ekStageWrap .ek-q,'), 'question top spacing tightened');

// #27: Thumb-zone primary button sizing on mobile
assert.ok(css.includes('#viewHome .p85-main-cta'), 'mobile primary CTA sizing rule present');

// Version parity
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 384, 'sw/app version parity >= v384');

console.log('phase-440-fix-23-27: PASS');
