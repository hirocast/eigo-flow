import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const pack = fs.readFileSync(path.join(root, 'js/data/g3-master-pack.js'), 'utf8');
const reh = fs.readFileSync(path.join(root, 'js/eiken/app-exam-rehearsal.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');

// #28: Irregular past participle drill items (cd3_1..cd3_15) must not leak trailing (base verb) hints
for (let i = 1; i <= 15; i++) {
  const re = new RegExp(`id:\\s*'cd3_${i}',\\s*q:\\s*'([^']+)'`);
  const m = pack.match(re);
  assert.ok(m, `cd3_${i} should exist in g3-master-pack.js`);
  assert.ok(!/\([a-z]+\)\s*$/.test(m[1]), `cd3_${i} must not end with base-form hint: ${m[1]}`);
}
assert.ok(!pack.includes('by accident. (break)'), 'cd3_4 (break) hint must be removed');

// #29: Calm target-time gauge shown from question start and cleared on answer
assert.ok(reh.includes('function p441MountTargetGauge('), 'p441MountTargetGauge must exist');
assert.ok(reh.includes('function p441StopTargetGauge('), 'p441StopTargetGauge must exist');
assert.ok(reh.includes("id: 'p441TargetGauge'"), 'target gauge element id must exist');
assert.ok(reh.includes("gauge.classList.add('is-over')"), 'gauge must switch calmly to is-over when exceeding target');
assert.ok(css.includes('.p441-tg-wrap') && css.includes('.p441-tg-fill'), 'target gauge CSS must exist');

// #34: Evidence highlight button hidden before answering, inserted into #ekExplainBox after answering
const barLine = reh.match(/const bar = el\('div', \{ id: 'p37WpmBar'[^;]+;/);
assert.ok(barLine, 'p37WpmBar creation must exist');
assert.ok(!barLine[0].includes('evBtn'), 'evBtn must not be attached to p37WpmBar before answering');
assert.ok(reh.includes("const expBox = $('ekExplainBox');") && reh.includes("expBox.insertBefore(wrap, expBox.firstChild);"), 'evBtn must be inserted inside #ekExplainBox after answering');

console.log('phase-441-fix-28-29-34: PASS');
