import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const studyVocab = fs.readFileSync(path.join(repoRoot, 'js/vocab/study-vocab.js'), 'utf8');
const kotobaFlow = fs.readFileSync(path.join(repoRoot, 'js/vocab/app-kotoba-flow.js'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 508, 'sw/app versions must match and be >= v508');

// 1. Long 80-char / 41-char / 39-char explanations must be removed and replaced with concise <=30-char lines
assert.ok(!studyVocab.includes('形式が切り替わるときは画面上部に一言表示します'), 'long 80-char start screen copy must be removed');
assert.ok(!studyVocab.includes('読めればOKな単語は Lv.2（4択）でマスター完了'), 'long 41-char level rule copy must be removed');
assert.ok(!kotobaFlow.includes('単語ステージをあと1つクリアで新しい絵が解放されます'), 'long 39-char unlock hint must be removed');

assert.ok(studyVocab.includes('全10語。定着に合わせて形式が自動で変わります。'), 'compact start screen line must be present');
assert.ok(studyVocab.includes('必須単語のみタイル→入力へ進みます。'), 'compact level rule line must be present');
assert.ok(kotobaFlow.includes('🎁 あと1ステージで解放（残り ${rem} 種）'), 'compact unlock hint must be present');

console.log('PASS: phase-567-fix-162-vocab-text-compact');
