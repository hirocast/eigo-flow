import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const autoNavSrc = fs.readFileSync('js/home/auto-nav-plugins.js', 'utf8');
const coachSrc = fs.readFileSync('js/eiken/writing-coach.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.ok(swVer >= 415 && swVer === appVer, `version sync >= 415 required (sw=${swVer}, app=${appVer})`);
assert.ok(Buffer.byteLength(coachSrc, 'utf8') < 78 * 1024, `js/eiken/writing-coach.js must stay < 78KiB (${Buffer.byteLength(coachSrc, 'utf8')}B)`);
assert.ok(coachSrc.includes('applyBtn.disabled = !!isPendingOnline;'), 'applyBtn must be disabled while pending online check');

const sandbox = {
  window: {},
  document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} },
  localStorage: { getItem: () => null, setItem: () => {} },
  console, setTimeout: () => {}, clearTimeout: () => {},
  MutationObserver: class { observe() {} disconnect() {} }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(autoNavSrc, sandbox);
vm.runInContext(coachSrc, sandbox);

const ext = sandbox.EigoFlowWritingCoachExt;
const coach = sandbox.EigoFlowWritingCoach;

// Exact #103 repro input
const repro = 'I like travel to foriegn countries because I can learns many culuture. First, I can eats delisious food there.';
const res = coach.mergeAndCorrectEssay(repro, [], false);
assert.equal(
  res.correctedText,
  'I like to travel to foreign countries because I can learn many cultures. First, I can eat delicious food there.',
  `#103 repro must fix all errors (got: ${res.correctedText})`
);

// Modal category & explanation
const modalCat = ext.classifyLtCategory("After the modal verb 'can', use the base form of the verb.");
assert.equal(modalCat, '助動詞の後の形', `expected 助動詞の後の形, got ${modalCat}`);
const modalJa = ext.localizeLtReasonJa("After the modal verb 'can', use the base form of the verb.", 'learns', ['learn']);
assert.ok(modalJa.includes('原形'), `expected 原形 explanation, got ${modalJa}`);

console.log('PASS phase-471-fix-103-writing-modal-plural-apply (v' + swVer + ')');
