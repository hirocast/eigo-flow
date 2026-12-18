import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

// 1. Verify all 4 g54-foundation-pack items have part: '第1部：応答' and [A, B] array audio
{
  const g54Src = fs.readFileSync(path.join(repoRoot, 'js/data/g54-foundation-pack.js'), 'utf8');
  const sb = { window: null, globalThis: null };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(g54Src, sb);
  const pack = sb.EIGO_FLOW_G54_FOUNDATION;
  const all = [...(pack.g4Listening || []), ...(pack.g5Listening || [])];
  for (const id of ['el4_71', 'el4_73', 'el4_80', 'el5_66']) {
    const it = all.find((x) => x.id === id);
    assert.ok(it, `Missing ${id}`);
    assert.ok(/第1部/.test(it.part || ''), `${id} must have part containing 第1部`);
    assert.ok(Array.isArray(it.audio) && it.audio.length === 2, `${id} audio must be [A, B] array`);
  }
}

// 2. Verify all Part 1 items across eiken-extra.js & g3-master-pack.js have [A, B] array audio
{
  const extraSrc = fs.readFileSync(path.join(repoRoot, 'js/data/eiken-extra.js'), 'utf8');
  const g3Src = fs.readFileSync(path.join(repoRoot, 'js/data/g3-master-pack.js'), 'utf8');
  const sb = { window: null, globalThis: null };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(g3Src, sb);
  const g3Part1 = (sb.EIGO_FLOW_G3_MASTER.listening || []).filter((x) => /第1部/.test(x.part || ''));
  assert.ok(g3Part1.length >= 10, 'g3-master-pack must have >= 10 Part 1 items');
  for (const it of g3Part1) {
    assert.ok(Array.isArray(it.audio) && it.audio.length === 2, `${it.id} must have [A, B] array audio`);
  }
  assert.ok(extraSrc.includes('"part": "第1部：応答"'), 'eiken-extra must define 第1部：応答');
}

// 3. Verify app-eiken-run.js trims Part 1 pre-answer playback to [it.audio[0]] and hides B in scriptBox
{
  const runSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-run.js'), 'utf8');
  const runSz = fs.statSync(path.join(repoRoot, 'js/eiken/app-eiken-run.js')).size;
  assert.ok(runSz < 81920, `app-eiken-run.js must stay < 80KB (${runSz} B)`);
  assert.ok(runSrc.includes('const playSrc = (isPart1 && !app.EK.answered && Array.isArray(it.audio) && it.audio.length >= 2) ? [it.audio[0]] : it.audio;'), 'playOfficialAudio must play A only before answer on Part 1');
  assert.ok(runSrc.includes('const slowArr = (isPart1 && !app.EK.answered && Array.isArray(it.audio) && it.audio.length >= 2) ? [it.audio[0]] : it.audio;'), 'btnSlow must play A only before answer on Part 1');
  assert.ok(runSrc.includes('B: （返答を選ぼう）'), 'scriptBox must mask B response before answer on Part 1');
  assert.ok(runSrc.includes("scriptBodyEl.textContent = it.script || '';"), 'revealListeningAfterAnswer must reveal full script');
}

console.log('PASS phase-302-listening-part1-no-spoiler-issue407.mjs');
