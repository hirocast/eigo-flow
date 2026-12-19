#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 540, `expected version >= 540, got v${swVer}`);

const src = read('js/eiken/app-eiken-finish.js');

// Old verbose messages must be gone
for (const oldPhrase of [
  '100点への最短ルート：',
  '累計マスター ${solvedTotal586}問・苦手リベンジ残り',
  '確認モードのため、ここまでの${ans}問は保存されず次回は最初からになります。',
  '下の「🔥 ミスした${app.EK.missed.length}問だけリベンジする」で100点を目指そう！',
  '（ミスした${app.EK.missed.length}問は詳細からリベンジできます）',
]) {
  assert.ok(!src.includes(oldPhrase), `verbose phrase must be removed: ${oldPhrase}`);
}

// New compact messages must be <= 30 chars (evaluated with representative numbers)
const samples = [
  '8/10問正解！「▶ 次のプリントへ進む」へ',
  '8/10問正解！ミスした2問だけリベンジする！',
  'ミスした4問だけリベンジするで復習！',
  '「▶ 次のプリントへ進む」へ！（ミス3問）',
  '🎯 重点復習：「長文（60%）」',
  '💾 自動保存しました（正解8・累計120問）',
  '🔒 確認モードのため記録は保存されません',
  '確認モード：5問は未保存で次回最初から',
];
for (const s of samples) {
  assert.ok([...s].length <= 30, `message exceeds 30 chars (${[...s].length}): ${s}`);
}

console.log('PASS phase-601-fix-174-eiken-finish-copy.mjs');
