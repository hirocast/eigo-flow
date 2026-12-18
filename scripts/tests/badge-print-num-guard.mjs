// Badge print-number regression test: home card badges must derive their
// print number from actual daily progress (todayPrintDone + 1, the same
// value app.js uses for the CTA prefix nextNum), never from a hardcoded
// slot number. Hardcoded numbers diverged from the CTA once done >= 5 or
// a card was shown out of slot (observed in test play 2026-12-15).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checkHardcodedPrintBadges } from '../audit-guard.mjs';

const repoRoot = process.cwd();
const jsDir = path.join(repoRoot, 'js');
const jsEntries = (function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(jsDir)
  .sort()
  .map((name) => ({ name, content: fs.readFileSync(path.join(jsDir, name), 'utf8') }));

// --- the whole js/ tree is clean, and the guard now hard-fails on intrusion ---
const clean = checkHardcodedPrintBadges(jsEntries);
assert.equal(clean.total, 0, `hardcoded print-number badges must be 0, got ${clean.total} (${JSON.stringify(clean.perFile)})`);
assert.equal(clean.errors.length, 0, 'no badge errors on clean tree');

const intruded = checkHardcodedPrintBadges([
  { name: 'fake.js', content: "var c = { badge: '2枚目・核のインプット' };" },
  { name: 'fake2.js', content: "card.badge = '3枚目・実戦演習';" },
  { name: 'fake3.js', content: "buildCard(ctx, tg, '4枚目・アウトプット', 'output');" },
]);
assert.equal(intruded.total, 3, 'guard catches badge literal, assignment, and slot-label forms');
assert.equal(intruded.errors.length, 1, 'intrusion is a hard error, not a warning');

// --- study-order derives every badge number from done ---
const studyOrder = fs.readFileSync(path.join(jsDir, 'vocab/study-order.js'), 'utf8');
assert.ok(studyOrder.includes('function p143BadgePrintNum(done)'), 'study-order defines p143BadgePrintNum');
const derivedCount = (studyOrder.match(/p143BadgePrintNum\(done\) \+ '枚目・/g) || []).length;
assert.ok(derivedCount >= 22, `all study-order badge/slot labels derive from done (got ${derivedCount})`);

// --- g3 speaking finish badge uses done, not slot ---
const g3 = fs.readFileSync(path.join(jsDir, 'eiken/g3-speaking-finish.js'), 'utf8');
assert.ok(g3.includes("(done + 1) + '枚目・本番アウトプット"), 'g3 badge derives from done + 1');
assert.ok(!g3.includes("(slot + 1) + '枚目"), 'g3 badge no longer derives from slot');

console.log('badge print-num guard: OK');
