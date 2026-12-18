#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const modalsSrc = (fs.readFileSync(path.join(root, 'js/home/app-core-modals.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/home/core-logic-modal.js'), 'utf8'));
const kumonSrc = fs.readFileSync(path.join(root, 'js/kumon/app-kumon-core.js'), 'utf8');

// Size guards (< 80 KiB each)
assert.ok(Buffer.byteLength(modalsSrc, 'utf8') < 80 * 1024, 'js/home/app-core-modals.js must stay < 80 KiB');
assert.ok(Buffer.byteLength(kumonSrc, 'utf8') < 80 * 1024, 'js/kumon/app-kumon-core.js must stay < 80 KiB');

// --- #604: Leech list playable count & launch parity + units on entry buttons ---
assert.ok(kumonSrc.includes('function p604BuildEikenPoolById('), '#604 multi-grade Eiken pool helper must exist');
assert.ok(kumonSrc.includes('function p604GetLeechEikenItems('), '#604 direct leech-to-Eiken item collector must exist');
assert.ok(kumonSrc.includes('window.__p604GetLeechEikenItems = p604GetLeechEikenItems;'), '#604 leech collector must be exposed for modal count parity');
assert.ok(kumonSrc.includes('const fromLeech = !!(opts && opts.fromLeechList);'), '#604 p105StartFsrsDueReview must support fromLeechList mode');
assert.ok(modalsSrc.includes('p604-leech-start-btn') && modalsSrc.includes('fromLeechList: true'), '#604 leech modal button must launch in fromLeechList mode');
assert.ok(modalsSrc.includes('disabled: true') && modalsSrc.includes('p604-leech-zero-note'), '#604 leech modal must disable start button and explain when 0 playable items');
assert.ok(modalsSrc.includes('忘れかけ(${sum.due}問)') && modalsSrc.includes('要復習(${sum.leechCount}件)'), '#604 entry buttons must include explicit units (問 / 件)');

// --- #605: Recommended grammar core quiz increments daily print count & prioritizes Next Sheet CTA ---
assert.ok(
  modalsSrc.includes('!qz.isRetry && !qz._printCounted && typeof window.__eigoFlowRecordDailyPrintDone === \'function\''),
  '#605 grammar core quiz completion must call __eigoFlowRecordDailyPrintDone once (excluding retries)'
);
assert.ok(modalsSrc.includes('if (activeQuiz) activeQuiz.isRetry = true;'), '#605 retry must set isRetry=true to prevent double-counting');
assert.ok(modalsSrc.includes("'data-quiz-primary-cta': 'next'") && modalsSrc.includes('▶ 次のシートへ（次のおすすめへすすむ）'), '#605 result screen primary CTA must advance to next sheet');
assert.ok(modalsSrc.includes('p605-print-counted-note'), '#605 result screen must show daily print completion note');

console.log('PASS: phase-375-fix-604-605');
