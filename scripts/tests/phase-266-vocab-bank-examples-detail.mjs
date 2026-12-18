// Phase 266 (v213) regression guard (#275): POS-validated vocab examples with JA translation across all 1,200+ words + full-screen word detail modal
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const vbJs = fs.readFileSync('js/data/vocab-banks.js', 'utf8');
const pdJs = fs.readFileSync('js/fluency/app-pinnacle-drill.js', 'utf8');
const dcJs = fs.readFileSync('js/kumon/app-diag-clinic.js', 'utf8');
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// 1. Static checks
assert.ok(uxCss.includes('#p266VocabDetailModal') && uxCss.includes('100vw') && uxCss.includes('100dvh'), 'Vocab detail modal must be full-screen in css/ux-polish.css');
assert.ok(dcJs.includes('p266VocabDetailModal') && dcJs.includes('p266DetailMasteryBtn'), 'Full-screen detail modal must be wired in js/kumon/app-diag-clinic.js');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 213, `Version mismatch or < v213: sw=${swVer} app=${appVer}`);

// 2. Load vocab-banks.js & app-pinnacle-drill.js in VM and validate ALL words
const sandbox = {
  window: {},
  Set,
  Object,
  Array,
  String,
  Number,
  Math,
  RegExp,
  Date
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(vbJs, sandbox);

const appMock = {
  wrapFn: () => {},
  EIKEN_EXAM_DATA: {},
  EIKEN3_FULL_VOCAB: sandbox.EIGO_FLOW_VOCAB_BANKS.EIKEN3_FULL_VOCAB,
  el: () => ({}),
  $: () => null,
  sfx: { tap: () => {} },
  kmState: () => ({}),
  saveData: () => {},
  renderFluencyDojo: () => {}
};
vm.runInContext(pdJs, sandbox);
// Trigger create(app) if wrapped in EigoFlowPinnacleDrill, or check how app-pinnacle-drill.js registers
if (sandbox.EigoFlowPinnacleDrill && typeof sandbox.EigoFlowPinnacleDrill.create === 'function') {
  sandbox.EigoFlowPinnacleDrill.create(appMock);
}
const exApi = sandbox.EigoFlowVocabExample;
assert.ok(exApi && typeof exApi.getExample === 'function' && typeof exApi.validateExample === 'function', 'EigoFlowVocabExample API must be exported');

// Check specific tricky words from #275
for (const [w, ja] of [['depend', '頼る・次第だ'], ['accept', '受け入れる'], ['able', 'できる'], ['agree', '賛成する']]) {
  const ex = exApi.getExample(w, ja);
  assert.ok(ex.en && ex.ja, `Missing example/ja for ${w}`);
  assert.ok(!/\b(?:a|an)\s+(?:depend|accept|able|agree)\b/i.test(ex.en), `Ungrammatical article for ${w}: ${ex.en}`);
  assert.ok(!/\b(?:how\s+to|can)\s+able\b/i.test(ex.en), `Ungrammatical verb template for able: ${ex.en}`);
  const v = exApi.validateExample(w, ja, ex.en);
  assert.ok(v.ok, `Validation failed for ${w}: ${v.reason}`);
}

// Validate EVERY word in EIKEN5, EIKEN4, EIKEN3
const banks = sandbox.EIGO_FLOW_VOCAB_BANKS;
let checkedCount = 0;
const failures = [];
for (const gKey of ['EIKEN5_FULL_VOCAB', 'EIKEN4_FULL_VOCAB', 'EIKEN3_FULL_VOCAB']) {
  for (const cat of (banks[gKey] || [])) {
    for (const it of (cat.items || [])) {
      const en = Array.isArray(it) ? it[0] : it.en;
      const ja = Array.isArray(it) ? it[1] : it.ja;
      const ex = exApi.getExample(en, ja);
      const res = exApi.validateExample(en, ja, ex.en);
      if (!res.ok || !ex.ja) {
        failures.push(`${gKey}:${en}(${ja}) -> ${ex.en} [${res.reason || 'no ja'}]`);
      }
      checkedCount++;
    }
  }
}
assert.equal(failures.length, 0, `Vocab example validation failures (${failures.length}):\n${failures.slice(0, 10).join('\n')}`);
assert.ok(checkedCount >= 1200, `Expected >= 1200 vocab items validated, got ${checkedCount}`);

console.log(`PASS: phase-266-vocab-bank-examples-detail (#275, v${swVer}, ${checkedCount} words validated, 0 ungrammatical templates, JA translations + detail modal OK)`);
