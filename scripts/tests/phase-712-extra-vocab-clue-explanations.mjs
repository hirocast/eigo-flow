import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swVer = Number((fs.readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((fs.readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
assert.equal(swVer, appVer, 'sw/app version mismatch');
assert.ok(swVer >= 639, `expected >= v639, got v${swVer}`);

const sandbox = { window: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync('js/data/eiken-extra.js', 'utf8'), sandbox);
const mc = sandbox.window.EIGO_FLOW_EIKEN_EXTRA && sandbox.window.EIGO_FLOW_EIKEN_EXTRA.P30_EXTRA_VOCAB_MC;
assert.ok(mc, 'P30_EXTRA_VOCAB_MC must exist');

let total = 0;
for (const grade of ['5', '4', '3']) {
  const list = mc[grade] || [];
  assert.equal(list.length, 15, `Grade ${grade} P30_EXTRA_VOCAB_MC must have 15 items`);
  for (const item of list) {
    total++;
    const exp = String(item.exp || '');
    assert.ok(exp.includes('手がかり'), `${item.id}: exp must explicitly state the sentence clue (手がかり), got: ${exp}`);
    assert.ok(/(なので|ため|だから|が正解|ルール)/.test(exp), `${item.id}: exp must connect clue to answer, got: ${exp}`);
    if (item.id === 'ev5_43') {
      assert.ok(exp.includes('もとの形') && exp.includes('does'), 'ev5_43 must explain base form in beginner-friendly terms and point to does');
    }
  }
}
assert.equal(total, 45, 'expected 45 total extra vocab items');
console.log(`PASS: phase-712-extra-vocab-clue-explanations (${total} items verified)`);
