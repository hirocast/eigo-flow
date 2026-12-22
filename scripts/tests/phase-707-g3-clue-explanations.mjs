import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('js/data/core-banks.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appV = Number((app.match(/v(6\d\d|[7-9]\d\d)/) || [])[1]);
assert.ok(swV >= 635 && swV === appV, `sw/app mismatch: sw=${swV} app=${appV}`);

const box = { window: {}, globalThis: {} };
box.window = box;
box.globalThis = box;
vm.runInNewContext(src, box);

const bank = box.EIGO_FLOW_EIKEN_DATA && box.EIGO_FLOW_EIKEN_DATA['3'] && box.EIGO_FLOW_EIKEN_DATA['3'].vocab;
assert.ok(Array.isArray(bank) && bank.length >= 24, `expected >= 24 Grade 3 vocab items, got ${bank && bank.length}`);

const g3Core = bank.filter(it => /^ev3_\d+$/.test(it.id));
assert.equal(g3Core.length, 24, `expected 24 ev3_* items, got ${g3Core.length}`);

for (const it of g3Core) {
  const exp = String(it.exp || '');
  const ansText = String(it.opts[it.ans] || '');
  assert.ok(exp.includes('手がかり') && /(?:→|なので|ため|は |です)/.test(exp), `${it.id}: exp must show clue-to-answer reasoning, got: ${exp}`);
  assert.ok(exp.toLowerCase().includes(ansText.toLowerCase()), `${it.id}: exp must explicitly reference answer "${ansText}", got: ${exp}`);
  assert.ok(exp.length >= 35, `${it.id}: exp too terse (${exp.length} chars): ${exp}`);
}

console.log(`PASS: phase-707-g3-clue-explanations (${g3Core.length} items verified)`);
