import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = process.cwd();
const cloudSyncSrc = fs.readFileSync(path.join(repoRoot, 'js/core/cloud-sync.js'), 'utf8');

// 1. Copy-sync-link must NEVER embed #sync_token= into generated URLs
assert.equal(
  cloudSyncSrc.includes('`${base}#sync_token='),
  false,
  'js/core/cloud-sync.js must not embed sync_token into copied URLs'
);

// 2. Security locks & dev-only isolation must be present
assert.ok(cloudSyncSrc.includes('isDevModeEnabled'), 'js/core/cloud-sync.js must gate dev UI behind ?dev=1');
assert.ok(cloudSyncSrc.includes('applyDevAndSharedModeSecurityLocks'), 'js/core/cloud-sync.js must enforce dev & shared-terminal locks');
assert.ok(cloudSyncSrc.includes('geminiKeyLockNotice'), 'js/core/cloud-sync.js must show shared-terminal / class-mode Gemini key lock notice');

// 3. Privacy, trademark, external transmission table, mic boundary, and copy fixes must be enforced
const requiredSnippets = [
  'applyPrivacyCopyAndTrademarkUpdates',
  '日本英語検定協会の登録商標',
  '非公式の個人開発学習アプリ',
  'LanguageTool API',
  'Google Gemini API',
  '読み上げ時はマイク不使用・録音なし',
  'アプリ内の音声をミュートする',
  'ステップ合格ロード',
  '上級（英検3級）',
  '5級 全570語単語帳',
  'ドット絵図鑑',
  '街の表現ノート'
];
for (const s of requiredSnippets) {
  assert.ok(cloudSyncSrc.includes(s), `js/core/cloud-sync.js must enforce required copy/privacy update: ${s}`);
}

console.log('PASS phase-171-security-privacy-copy-audit.mjs');
