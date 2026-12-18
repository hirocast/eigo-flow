import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = process.cwd();
const cloudSyncSrc = fs.readFileSync(path.join(repoRoot, 'js/core/cloud-sync.js'), 'utf8');

// 1. Legacy full-menu UI switch must be gated behind ?dev=1
assert.ok(
  cloudSyncSrc.includes("'btnSwitchToClassic'"),
  'js/core/cloud-sync.js must gate btnSwitchToClassic behind ?dev=1'
);

// 2. Unified Home Primary CTA wording & mode switch simplification must be present
assert.ok(
  cloudSyncSrc.includes('simplifyHomePrimaryCtaAndModeSwitch'),
  'js/core/cloud-sync.js must define simplifyHomePrimaryCtaAndModeSwitch'
);
assert.ok(
  cloudSyncSrc.includes('1問目をはじめる（設定不要）'),
  'js/core/cloud-sync.js must unify first-time home CTA wording'
);
assert.ok(
  cloudSyncSrc.includes('続きから始める（$1枚目）'),
  'js/core/cloud-sync.js must unify returning home CTA wording'
);

// 3. Offline external-feature guidance & click guards must be present
assert.ok(
  cloudSyncSrc.includes('updateOfflineExternalGuidance'),
  'js/core/cloud-sync.js must define updateOfflineExternalGuidance'
);
assert.ok(
  cloudSyncSrc.includes('offlineExternalBanner'),
  'js/core/cloud-sync.js must render offlineExternalBanner in settings when offline'
);
assert.ok(
  cloudSyncSrc.includes('bindOfflineExternalGuards'),
  'js/core/cloud-sync.js must bind offline guards on external sync/AI buttons'
);

console.log('PASS phase-171-home-cta-offline-batch2.mjs');
