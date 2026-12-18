// Phase 508 (#126): Grammar unit list (all 8 units per grade including k5_5 can/imperative) is accessible
// from the ledger breakdown with direct launch buttons + ?screen=grammar-unit&grade=5&unit=k5_5 deep-link.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const coreBanksSrc = fs.readFileSync('js/data/core-banks.js', 'utf8');
const ledgerSrc = fs.readFileSync('js/step/mastery-ledger.js', 'utf8');
const debugSrc = fs.readFileSync('js/core/debug-tools.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');

function mkEl(tag) {
  return {
    tagName: String(tag || 'div').toUpperCase(),
    className: '',
    textContent: '',
    type: '',
    style: { cssText: '' },
    dataset: {},
    children: [],
    onclick: null,
    appendChild(c) { if (c) this.children.push(c); return c; }
  };
}
const findAll = (n, pred, out = []) => {
  if (!n || typeof n !== 'object') return out;
  if (pred(n)) out.push(n);
  for (const c of (n.children || [])) findAll(c, pred, out);
  return out;
};

let openedUnits = [];
const sandbox = {
  window: null,
  globalThis: null,
  document: { createElement: (t) => mkEl(t) },
  openGrammarUnit: (id, stage) => { openedUnits.push({ id, stage }); return true; },
  localStorage: { getItem: () => null, setItem: () => {} },
  location: { search: '' },
  console
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(coreBanksSrc, sandbox);
vm.runInContext(ledgerSrc, sandbox);
vm.runInContext(debugSrc, sandbox);

// 1. Build Grade 5 ledger details -> contains collapsible 8-unit grammar list with k5_5 (can)
const node = sandbox.EigoFlowMasteryLedger.buildLedgerDetailsNode({ passed: { k5_1_1: true } }, '5');
assert.ok(node, 'buildLedgerDetailsNode must return node');
const unitListDet = findAll(node, n => n.className === 'p126-grammar-unit-list')[0];
assert.ok(unitListDet, 'collapsible .p126-grammar-unit-list must exist');
const rows = findAll(unitListDet, n => n.className === 'p126-grammar-unit-row');
assert.equal(rows.length, 8, 'Grade 5 must list all 8 grammar units');
const canRow = rows.find(r => (r.children[0].textContent || '').includes('can'));
assert.ok(canRow, 'Grade 5 list must include Unit 5-5 can unit');
const canBtn = findAll(canRow, n => String(n.className).includes('p126-open-unit-btn'))[0];
assert.ok(canBtn && typeof canBtn.onclick === 'function', 'can unit row must have direct open button');
canBtn.onclick();
assert.equal(openedUnits.length, 1);
assert.equal(openedUnits[0].id, 'k5_5');
assert.equal(openedUnits[0].stage, 1);

// 2. Deep-link ?screen=grammar-unit&grade=5&unit=k5_5 navigates directly to k5_5
assert.ok(debugSrc.includes("sc === 'grammar-unit'"), 'debug-tools.js must support screen=grammar-unit');
assert.ok(appSrc.includes('window.openGrammarUnit ='), 'js/app.js must expose window.openGrammarUnit');

// 3. Version parity >= 450
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 450 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-508-fix-126-grammar-unit-list-entry (v${swVer}, 8/8 G5 units + k5_5 verified)`);
