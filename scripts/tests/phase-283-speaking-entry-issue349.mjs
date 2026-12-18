// Phase 283 (v229) regression guard (#349):
// 1. Speaking entry shows single primary CTA card upfront; grade/tabs/unit/limit/topics live inside collapsible details
// 2. Default scope is unit-by-unit (first unfinished unit), NOT overall mix; overall mix only after all units mastered
// 3. Step 0 repeat and following instant speaking share the exact same unitId
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const shJs = fs.readFileSync('js/fluency/app-shunkan.js', 'utf8');
const ehJs = fs.readFileSync('js/home/entry-hubs.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// 1. HTML structure: single primary card + collapsed details containing advanced options
assert.ok(html.includes('id="p283ShPrimaryCard"') && html.includes('id="btnP283StartTodaySpeak"'), 'Single primary speaking card & CTA must exist');
assert.ok(html.includes('id="p283CurrentScopeSummary"'), 'Current scope summary must exist');
assert.ok(html.includes('<details id="p283ShAdvancedDetails"'), 'Advanced speaking options must be in collapsed <details>');
const detailsIdx = html.indexOf('<details id="p283ShAdvancedDetails"');
const detailsEnd = html.indexOf('</details>', detailsIdx);
assert.ok(detailsIdx > 0 && detailsEnd > detailsIdx);
const detailsChunk = html.slice(detailsIdx, detailsEnd);
assert.ok(detailsChunk.includes('id="p283ShHubBarSlot"'), 'Speaking hub tabs slot must be inside details');
assert.ok(detailsChunk.includes('id="shUnitSelect"'), 'Unit selector must be inside details');
assert.ok(detailsChunk.includes('class="sh-sec-btn"'), 'Time limit buttons must be inside details');
assert.ok(detailsChunk.includes('id="shFreeTopicGrid"'), 'Free speaking topic grid must be inside details');
assert.ok(ehJs.includes("doc.getElementById('p283ShHubBarSlot')"), 'entry-hubs.js must mount speaking-shunkan bar in p283ShHubBarSlot');

// 2. Pure logic test: pickDefaultShunkanUnit
const sandbox = { window: {}, globalThis: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(shJs, sandbox);
const api = sandbox.window.EigoFlowShunkan;
assert.ok(api && typeof api.pickDefaultShunkanUnit === 'function', 'pickDefaultShunkanUnit must be exported');

const mockUnits = [
  { id: 'u17', grade: '3', title: 'Unit 17：受動態', grammar: [['g17_1'], ['g17_2']] },
  { id: 'u18', grade: '3', title: 'Unit 18：現在完了', grammar: [['g18_1'], ['g18_2']] },
  { id: 'u1', grade: '5', title: 'Unit 1：be動詞', grammar: [['g1_1']] }
];

// Fresh learner -> picks first G3 unit (u17), NOT mix
const r0 = api.pickDefaultShunkanUnit(mockUnits, '3', { repeatDone: {}, shunkanMastered: {} });
assert.equal(r0.unitId, 'u17');
assert.equal(r0.isMix, false);

// After u17 mastered -> picks u18
const r1 = api.pickDefaultShunkanUnit(mockUnits, '3', {
  repeatDone: { g17_1: true, g17_2: true },
  shunkanMastered: { g17_1: true, g17_2: true }
});
assert.equal(r1.unitId, 'u18');
assert.equal(r1.isMix, false);

// After all G3 units mastered -> falls back to overall mix ('')
const rAll = api.pickDefaultShunkanUnit(mockUnits, '3', {
  repeatDone: { g17_1: true, g17_2: true, g18_1: true, g18_2: true },
  shunkanMastered: { g17_1: true, g17_2: true, g18_1: true, g18_2: true }
});
assert.equal(rAll.unitId, '');
assert.equal(rAll.isMix, true);

// 3. Step 0 repeat -> instant speaking passes SH.unitId verbatim
assert.ok(shJs.includes("startShunkanDrill('instant', SH.unitId)"), 'Step 0 completion must launch instant drill with the exact same SH.unitId');

// 4. Size cap & version parity (>= v229)
assert.ok(Buffer.byteLength(shJs, 'utf8') < 81920, 'js/fluency/app-shunkan.js must stay < 80KB');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 229, `Version mismatch or < v229: sw=${swVer} app=${appVer}`);

assert.ok(shJs.includes("$('.sh-grade-btn').forEach"), 'sh-grade-btn must use $ selector');
console.log('PASS: phase-283-speaking-entry-issue349');
