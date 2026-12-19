import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const auxSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-aux.js'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 512, 'sw/app versions must match and be >= v512');

// 1. Old 42-46 char guidance/error messages must be removed
assert.ok(!auxSrc.includes('マイクを押して読み上げると自動録音され'), 'long 42-char mic guidance must be removed');
assert.ok(!auxSrc.includes('マイク音声を取得できませんでした。声を出せない環境でも'), 'long duplicated 46-char mic error must be removed');

// 2. Concise shared constant and <=25 char messages must be present
assert.ok(auxSrc.includes("const MIC_UNAVAILABLE_MSG = '🔇 マイク不可：「声なし完了」でOK';"), 'shared MIC_UNAVAILABLE_MSG constant must be defined');
assert.ok(auxSrc.includes("'💡 録音して聞き比べ可能（任意）'"), 'compact mic guide must be present');

console.log('PASS: phase-571-fix-166-pron-mic-text-compact');
