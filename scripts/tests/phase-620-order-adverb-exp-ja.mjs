import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 557, `version must be >= 557 (got ${swVer})`);

// Load order data banks into VM and verify adverb placement reasons & Japanese correspondence
const ctx = { window: {}, globalThis: {} };
vm.createContext(ctx);
for (const f of [
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g54-foundation-pack.js',
  'js/data/g3-ultimate-pack.js'
]) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
}

const byId = new Map();
const collect = (arr) => {
  if (!Array.isArray(arr)) return;
  for (const item of arr) {
    if (item && item.id) byId.set(item.id, item);
  }
};
const core = ctx.window.EIGO_FLOW_EIKEN_DATA || {};
for (const g of ['5', '4', '3']) collect(core[g]?.order);
const extra = ctx.window.EIGO_FLOW_EIKEN_EXTRA || {};
for (const k of Object.keys(extra)) {
  if (Array.isArray(extra[k])) collect(extra[k]);
  else if (extra[k] && typeof extra[k] === 'object') {
    for (const sub of Object.values(extra[k])) collect(sub);
  }
}
const g54 = ctx.window.EIGO_FLOW_G54_FOUNDATION || {};
for (const v of Object.values(g54)) collect(v);
const g3u = ctx.window.EIGO_FLOW_G3_ULTIMATE || {};
for (const v of Object.values(g3u)) collect(v);

const expectations = [
  ['eo5_3', ['hard', '熱心に', '目的語', '後ろ', 'every day', '毎日', '文末']],
  ['eo5_4', ['together', '一緒に', '場所句', '文末']],
  ['eo5_5', ['now', '今', '文末']],
  ['eo5_7', ['very well', 'とても上手に', '目的語', '後ろ']],
  ['eo5_11', ['well', '上手に', '目的語', '後ろ']],
  ['eo5_12', ['now', '今', '文末']],
  ['eo5_14', ['usually', 'たいてい', '直前']],
  ['eo5_17', ['now', '今', '文末']],
  ['eo5_19', ['every day', '毎日', '文末']],
  ['eo5_21', ['now', '今', '文末']],
  ['eo4_21', ['early', '早く', 'tonight', '今夜', '文末']],
  ['eo3_21', ['already', 'もう', 'have', '間']]
];

for (const [id, tokens] of expectations) {
  const item = byId.get(id);
  assert.ok(item && typeof item.exp === 'string', `order item ${id} must exist with exp`);
  for (const tok of tokens) {
    assert.ok(item.exp.includes(tok), `${id} exp must include "${tok}" (got: ${item.exp})`);
  }
}

console.log(`phase-620-order-adverb-exp-ja: ALL PASS (${expectations.length} adverb order items verified)`);
