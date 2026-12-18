import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../js/home/auto-nav-plugins.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 394, `version mismatch: sw=${swVer} app=${appVer}`);

const store = {};
const ls = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};

const compared = [];
const sandbox = {
  window: {},
  localStorage: ls,
  console,
  setTimeout: () => 0,
  clearTimeout: () => {},
  EigoFlowGrading: {
    evaluateWritingZkaiChecklist: (text) => ({
      passedCount: 1,
      totalChecks: 2,
      traps: { issues: /\bpeple\b|\bbeutiful\b/i.test(text) ? ['spell'] : [] },
      checks: [{ id: 'topic', ok: true, label: 'topic' }],
    }),
    compareWritingRevision: (prev, curr) => {
      compared.push({ prevText: prev.text, currText: curr.text, prevScore: prev.score, currScore: curr.score });
      return { scoreDelta: curr.score - prev.score, improved: curr.score > prev.score, reachedFullScore: curr.score >= 16, summary: 'ok' };
    },
  },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(src, sandbox, { filename: 'auto-nav-plugins.js' });

const helper = sandbox.window.EigoFlowZkaiRewriteHelper;
assert.equal(typeof helper?.evaluateAndCompareWriting, 'function');

// 1) Old essay with generic key must NOT leak into a different essay
const rOld = helper.evaluateAndCompareWriting('opinion_generic', 'It is beutiful and many peple go.', 11, false, null);
assert.equal(rOld.comparison, null);
const rDiffPrompt = helper.evaluateAndCompareWriting(
  'opinion_generic',
  'I like traveling. First, I can see a new place. Second, the food is delicious.',
  12,
  false,
  { id: 'w3_travel', q: 'Do you like traveling?' }
);
assert.equal(rDiffPrompt.comparison, null, 'unrelated opinion_generic essay must not leak');

// 2) Under-length essay (score: null) must NOT compare as 0/16 against a prior scored essay
const rShort = helper.evaluateAndCompareWriting(
  'w3_travel',
  'I like travel. First, I can see new place. Second, food is delicious.',
  null,
  false,
  { id: 'w3_travel', q: 'Do you like traveling?' }
);
assert.equal(rShort.current.isUnscored, true);
assert.equal(rShort.comparison, null, 'under-length essay must not trigger bogus score-delta comparison');

// 3) Same-prompt revision (both scored) MUST still compare normally
const r1 = helper.evaluateAndCompareWriting('w3_travel', 'First draft text about traveling with friends.', 11, false, { id: 'w3_travel', q: 'Do you like traveling?' });
assert.equal(r1.comparison, null);
const r2 = helper.evaluateAndCompareWriting('w3_travel', 'Improved draft text about traveling with my friends every year.', 14, false, { id: 'w3_travel', q: 'Do you like traveling?' });
assert.ok(r2.comparison && r2.comparison.scoreDelta === 3, 'same-prompt scored revision should compare normally');
assert.equal(compared.length, 1);

console.log('phase-450-fix-46-cmp PASS (prompt leak, unscored guard, and same-prompt compare verified)');
