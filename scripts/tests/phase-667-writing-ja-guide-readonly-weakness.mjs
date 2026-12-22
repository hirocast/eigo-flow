#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const outSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-output.js'), 'utf8');
const coachSrc = fs.readFileSync(path.join(root, 'js/eiken/writing-coach.js'), 'utf8');
const coreBanksSrc = fs.readFileSync(path.join(root, 'js/data/core-banks.js'), 'utf8');
const extraSrc = fs.readFileSync(path.join(root, 'js/data/eiken-extra.js'), 'utf8');

// 1. Every Grade 3 opinion QUESTION in core-banks.js & eiken-extra.js has a Japanese translation in P667_PROMPT_JA
const qMatches = [
  ...coreBanksSrc.matchAll(/QUESTION:\s*([^\n'"]+\?)/g),
  ...extraSrc.matchAll(/QUESTION:\s*([^\n'"]+\?)/g)
].map(m => m[1].trim().toLowerCase());
assert.ok(qMatches.length >= 15, `Expected >=15 G3 opinion prompts, found ${qMatches.length}`);
for (const q of qMatches) {
  assert.ok(outSrc.includes(`'${q}':`), `Missing Japanese translation in P667_PROMPT_JA for: ${q}`);
}

// 2. Visible upfront writing guide (what/words/time/structure) and Japanese prompt box rendered outside hint fold
assert.ok(outSrc.includes('p667-writing-how-guide'), 'Upfront writing structure guide must be rendered');
assert.ok(outSrc.includes('p667-writing-prompt-ja'), 'Visible Japanese translation box must be rendered');
assert.ok(outSrc.includes('🇯🇵 お題の訳：'), 'Japanese translation label must be shown');
assert.ok(outSrc.includes('目安25〜35語・15分'), 'Opinion intro must show word count and time upfront');

// 3. Readonly mode suppresses past weakness reminder in UI while keeping buildTopWeaknessReminder API intact
const refIdx = coachSrc.lastIndexOf('refreshWeakReminder = () => {');
assert.ok(refIdx > 0, 'refreshWeakReminder must exist');
const refBlock = coachSrc.slice(refIdx, refIdx + 320);
assert.ok(refBlock.includes('window.__EIGO_FLOW_READONLY__'), 'refreshWeakReminder must guard against readonly mode');
assert.ok(refBlock.includes('weakReminderEl.hidden = true;'), 'refreshWeakReminder must hide weakness banner in readonly mode');

// 4. File size budgets
assert.ok(Buffer.byteLength(outSrc, 'utf8') < 81920, 'app-eiken-output.js stays under 80 KiB');
assert.ok(Buffer.byteLength(coachSrc, 'utf8') < 81920, 'writing-coach.js stays under 80 KiB');

console.log(`PASS phase-667-writing-ja-guide-readonly-weakness (${qMatches.length} G3 opinion prompts translated)`);
