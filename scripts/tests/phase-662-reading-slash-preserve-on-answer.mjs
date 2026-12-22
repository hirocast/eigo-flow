import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const slashSrc = fs.readFileSync('js/vocab/reading-slash-flow.js', 'utf8');
const rehSrc = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(swVer >= 594, `expected version >= 594, got ${swVer}`);

const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(slashSrc, sandbox);
const api = sandbox.EigoFlowReadingSlashFlow;
assert.ok(api && typeof api.highlightEvidenceInPassage === 'function', 'highlightEvidenceInPassage must be exported');

const passage = 'Welcome to City Library!\nYou can borrow three books for two weeks.\nClosed: Mondays';
const target = 'You can borrow three books for two weeks.';

// 1. Slash mode ON: evidence highlight preserves slashes and .p651-slash-line boundaries
const pElSlash = { dataset: { slashMode: '1' }, style: {}, innerHTML: '' };
const okSlash = api.highlightEvidenceInPassage(pElSlash, passage, target);
assert.equal(okSlash, true, 'should match and highlight evidence sentence in slash mode');
assert.ok(pElSlash.innerHTML.includes('p37-ev-mark'), 'should wrap evidence with p37-ev-mark');
assert.ok(pElSlash.innerHTML.includes(' / '), 'slash delimiters must be preserved after answering');
assert.ok(pElSlash.innerHTML.includes('p651-slash-line'), 'line-boundary divs must be preserved');
assert.equal(pElSlash.dataset.slashMode, '1', 'slashMode dataset must stay 1');
assert.equal(pElSlash.dataset.p662EvTarget, target, 'should store evidence target for post-answer toggle');

// 2. Slash mode OFF: highlights normal passage without slashes
const pElNormal = { dataset: { slashMode: '0' }, style: {}, innerHTML: '' };
api.highlightEvidenceInPassage(pElNormal, passage, target);
assert.ok(pElNormal.innerHTML.includes('<span class="p37-ev-mark">🔍 ' + target + '</span>'), 'normal mode should highlight raw sentence');
assert.ok(!pElNormal.innerHTML.includes(' / '), 'normal mode must not inject slashes');

// 3. Wiring & follow-up timer clarity in app-exam-rehearsal.js
assert.ok(rehSrc.includes('highlightEvidenceInPassage'), 'p37HighlightEvidence must delegate to highlightEvidenceInPassage');
assert.ok(rehSrc.includes('根拠を探す目安（設問ごと）'), 'follow-up reading timer must clearly indicate per-question reset');

console.log('PASS phase-662-reading-slash-preserve-on-answer');
