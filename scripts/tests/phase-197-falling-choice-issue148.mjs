import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const sv = read('js/vocab/study-vocab.js');

// 1. 1-line rule hint for falling 4-choice
assert.ok(sv.includes('p148-fall-rule'), 'Falling 4-choice must render p148-fall-rule');
assert.ok(sv.includes('落ちる前に意味を選ぼう。着地したら時間切れ'), 'Must include concise 1-line rule text');

// 2. 「分からない」 button wired to existing finalizeAttempt (wrong/weak recording)
assert.ok(sv.includes('p148-idk-btn'), 'Falling 4-choice must provide p148-idk-btn');
assert.ok(sv.includes("finalizeAttempt(cur, false, false, '', true)"), 'IDK button must invoke finalizeAttempt with isIdk=true');

// 3. Auto-advance only on isCorrect; miss/timeout/idk pauses with single 「次へ」 button
assert.ok(sv.includes('if (isCorrect) {\n        autoAdvTimerId = setTimeout(advanceToNext, 1800);\n      }'), 'Only correct answers should auto-advance');
assert.ok(sv.includes('p148-next-btn'), 'Miss/timeout/idk feedback must render p148-next-btn');
assert.ok(sv.includes('function advanceToNext()'), 'advanceToNext helper must exist');

// 4. Optional existing example only (no template fabrication)
assert.ok(sv.includes('p148-fb-example'), 'Must support optional existing example display');

// 5. PDCA/CI guards: no confirm/alert, version parity >= v163, all JS < 100 KiB
assert.ok(!/\b(?:confirm|alert)\s*\(/.test(sv), 'js/vocab/study-vocab.js must not call confirm()/alert()');
const swVer = read('sw.js').match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appVer = read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.equal(swVer, appVer, `Version mismatch: sw=v${swVer} vs app=v${appVer}`);
assert.ok(Number(swVer) >= 163, `Expected version >= v163, got v${swVer}`);

const jsDir = path.join(root, 'js');
for (const f of fs.readdirSync(jsDir).filter((x) => x.endsWith('.js'))) {
  const bytes = fs.statSync(path.join(jsDir, f)).size;
  assert.ok(bytes < 102400, `js/${f} exceeds 100 KiB (${bytes} B)`);
}

console.log(`PASS: phase-197-falling-choice-issue148 (v${swVer}, rule line, idk btn, pause-on-miss + next btn OK)`);
