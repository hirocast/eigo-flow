import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const homeSrc = fs.readFileSync(path.join(root, 'js/home/app-focus-home.js'), 'utf8');
const hubsSrc = fs.readFileSync(path.join(root, 'js/home/entry-hubs.js'), 'utf8');
const vocabSrc = fs.readFileSync(path.join(root, 'js/vocab/study-vocab.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version sync >= v610
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 610, `sw/app version must match >= 610 (got sw=${swM?.[1]}, app=${appM?.[1]})`);

// 2. No stale '1語1秒・高速単語回転' button label in Home drawer
assert.ok(!homeSrc.includes('1語1秒・高速単語回転'), 'Home drawer must not show stale 1語1秒・高速単語回転 label');

// 3. Home entry, Entry Hub tab, and study-vocab modal heading all share exact unified name '⚡ 落下4択（段階ステップ）'
assert.ok(homeSrc.includes("'⚡ 落下4択（段階ステップ）'"), 'Home entry must match modal heading ⚡ 落下4択（段階ステップ）');
assert.ok(hubsSrc.includes('⚡ 落下4択（段階ステップ）'), 'Entry hub must use unified name');
assert.ok(vocabSrc.includes('⚡ 落下4択（段階ステップ）'), 'Modal start screen heading must use unified name');

// 4. Start screen shows duration, voice-off OK, and exact staged formats
assert.ok(
  vocabSrc.includes('⏱ 約1分・🔇 声なしOK｜4択・文字タイル・入力が自動切替'),
  'Modal start screen must clearly explain duration, voice-off OK, and staged format transitions'
);

console.log('phase-679-rapid-vocab-label-sync: PASS');
