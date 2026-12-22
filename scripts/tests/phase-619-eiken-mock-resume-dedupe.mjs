import assert from 'node:assert/strict';
import fs from 'node:fs';

const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 556, `version must be >= 556 (got ${swVer})`);

const coreSrc = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');

// 1. Unified single mock resume CTA with grade & progress
assert.ok(coreSrc.includes('const mockProg619 = pausedMock ? `${(pausedMock.idx || 0) + 1}/${pausedMock.queue.length}問目` : \'\';'), 'mockProg619 must format N/M問目');
assert.ok(coreSrc.includes('const mockResumeInRec619 = !!(pausedMock && recBox && !partSnap539);'), 'mockResumeInRec619 must detect when recBox already owns mock resume CTA');
assert.ok(coreSrc.includes('recLabel = `▶ 今日の次はこれ：中断中の${gLbl}模試を再開（${mockProg619}）`;'), 'primary recBox button must include grade and progress');
assert.ok(coreSrc.includes('!mockResumeInRec619 ? el(\'button\''), 'ekMockResumeBanner must suppress duplicate resume button when recBox shows mock resume');
assert.ok(coreSrc.includes('`▶ 中断中の${gLbl}模試を再開（${mockProg619}）`'), 'fallback banner resume button must also include grade and progress');
assert.ok(!coreSrc.includes("'▶ 途中から再開'"), 'duplicate vague button label ▶ 途中から再開 must be removed');
assert.ok(coreSrc.includes('ekMockResumeBanner'), 'ekMockResumeBanner status container must remain');

// 2. File size guard (< 80KB)
const sz = Buffer.byteLength(coreSrc, 'utf8');
assert.ok(sz < 81920, `app-eiken-core.js must stay < 80KB (got ${sz} B)`);

console.log(`phase-619-eiken-mock-resume-dedupe: ALL PASS (app-eiken-core.js=${sz}B)`);
