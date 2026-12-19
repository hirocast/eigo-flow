import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
const srJs = fs.readFileSync(path.join(ROOT, 'js/step/app-step-run.js'), 'utf8');

const swV = swJs.match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appV = appJs.match(/window\.EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.ok(swV && appV && swV === appV && Number(swV) >= 516, `version mismatch or < 516: sw=${swV}, app=${appV}`);

const expectedShort = [
  '目標級を選ぶと最適な問題を自動セットします。',
  '忘れかけの間隔で復習して長期記憶に定着させます。',
  '100点で次を解放。経験者は高速確認もOK！',
  '文の形を変えて${tg}級文法を使いこなそう！',
  '${tg}級文法を会話で使って完全マスター！',
  '全問ノーミス！次回の復習間隔が伸びました！',
  '${skippedCnt}単元を仮合格で英検${app.KM.grade}級を解放！',
  '英検5〜3級を全範囲100点マスター達成！',
  '頭文字ヒントで全問正解！次へ進もう！',
  '全問クリア！次は頭文字ヒントで挑戦！',
];

for (const s of expectedShort) {
  assert.ok(srJs.includes(s), `missing shortened text: ${s}`);
  const displayLen = s.replace(/\$\{[^}]+\}/g, 'X').length;
  assert.ok(displayLen <= 28, `shortened text too long (${displayLen} chars): ${s}`);
}

const removedOld = [
  '目標級を選ぶだけで、下の級の仮合格スキップや抜け漏れ高速確認を自動セットし、最適な問題を出題します。',
  '1日後→3日後→7日後→14日後のベストタイミングで思い出すと、試験当日まで忘れにくい長期記憶になります。',
  '全問ノーミスで思い出せました！次回の復習間隔がさらに伸び（1日→3日→7日→14日→30日）、試験当日まで忘れにくくなります。',
];
for (const old of removedOld) {
  assert.ok(!srJs.includes(old), `old verbose text still present: ${old}`);
}

console.log('PASS: phase-575-fix-161-step-run-text-compact');
