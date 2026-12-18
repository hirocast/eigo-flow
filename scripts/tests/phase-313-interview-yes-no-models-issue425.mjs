import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('js/eiken/g3-speaking-finish.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// Extract PROMPTS array via isolated VM
const pStart = src.indexOf('var PROMPTS = [');
const pEnd = src.indexOf('];', pStart) + 2;
assert.ok(pStart > -1 && pEnd > pStart, 'PROMPTS definition must exist');
const prompts = vm.runInNewContext(src.slice(pStart, pEnd) + '; PROMPTS;');
assert.ok(Array.isArray(prompts) && prompts.length === 12, 'Expected 12 prompts');

const yesNoPrompts = prompts.filter(p => p.kind === 'interview' && /\bYes,/.test(p.frame) && /\bNo,/.test(p.frame));
assert.ok(yesNoPrompts.length >= 2, 'Expected at least 2 Yes/No interview prompts (iv2, iv4)');

for (const p of yesNoPrompts) {
  assert.ok(Array.isArray(p.models) && p.models.length === 2, `${p.id} must have 2 model variants (Yes & No)`);
  const yesVar = p.models.find(m => m.label === 'Yes');
  const noVar = p.models.find(m => m.label === 'No');
  assert.ok(yesVar && /^Yes, /.test(yesVar.text), `${p.id} Yes variant must start with "Yes, "`);
  assert.ok(noVar && /^No, /.test(noVar.text), `${p.id} No variant must start with "No, "`);
  assert.ok(p.model.includes('Yes, ') && p.model.includes('No, '), `${p.id} fallback model string must contain both Yes and No`);
}

// Verify non-Yes/No interview prompts match their frame starter
const otherInterviews = prompts.filter(p => p.kind === 'interview' && !yesNoPrompts.includes(p));
for (const p of otherInterviews) {
  const starter = p.frame.split('___')[0].trim();
  assert.ok(p.model.startsWith(starter), `${p.id} model must match frame starter "${starter}"`);
}

// Verify UI rendering code handles Yes版 / No版 variants & 44px audio button
assert.match(src, /p313-model-variant/, 'render() must render variant rows');
assert.match(src, /variant\.label \+ '版'/, 'render() must label Yes版 / No版');
assert.match(src, /min-height:44px/, 'variant audio button must meet 44px touch target');

// Version parity >= v259
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 259 && swVer === appVer, `sw/app version must be >= v259 and synced: sw=${swVer} app=${appVer}`);

console.log(`PASS: phase-313-interview-yes-no-models-issue425 (${yesNoPrompts.length} Yes/No prompts verified, v${swVer})`);
