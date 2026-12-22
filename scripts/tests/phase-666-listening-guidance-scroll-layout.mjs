#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const runSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');
const recSrc = fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');

// 1. Listening initial autoplay guidance does not falsely say "下の" when badge sits next to play button
assert.ok(!runSrc.includes('下の「🔊 音声を聞く」'), 'Guidance text must not say 下の when play button is side-by-side');
assert.ok(runSrc.includes('🎧 「🔊 音声を聞く」を押して再生しよう'), 'Position-neutral first-play guidance must be present');

// 2. Listening card does not force full-viewport min-height whitespace below choices
assert.match(
  cssSrc,
  /#ekStageWrap\[data-part="listening"\]\s*\{[^}]*min-height:\s*0;/s,
  'Listening #ekStageWrap must clear min-height:0 to eliminate empty bottom gap'
);
assert.match(
  cssSrc,
  /#ekStageWrap\[data-part="listening"\]\s+#ekPlayBody\s*\{[^}]*flex:\s*0\s+0\s+auto;/s,
  'Listening #ekPlayBody must not stretch vertically with empty space'
);

// 3. Listening wrong-answer auto-scroll targets top of #ekExplainBox (not .ek-compare-card below heading/translation)
const lisScrollIdx = recSrc.indexOf('else if (isLisWrong104 && ex && !ex.hidden)');
assert.ok(lisScrollIdx > 0, 'Listening wrong-answer scroll branch must exist');
const lisScrollBlock = recSrc.slice(lisScrollIdx, lisScrollIdx + 260);
assert.ok(lisScrollBlock.includes('const reasonTarget = ex;'), 'Listening wrong-answer scroll must target #ekExplainBox top so answer & translation stay visible');
assert.ok(!lisScrollBlock.includes("querySelector('.ek-compare-card')"), 'Must not scroll past heading/translation to .ek-compare-card');

// 4. Size budget check
assert.ok(Buffer.byteLength(runSrc, 'utf8') < 81920, 'app-eiken-run.js stays under 80 KiB');

console.log('PASS phase-666-listening-guidance-scroll-layout');
