import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const navSrc = fs.readFileSync(new URL('../../js/home/auto-nav-plugins.js', import.meta.url), 'utf8');
const coachPath = new URL('../../js/eiken/writing-coach.js', import.meta.url);
const coachSrc = fs.readFileSync(coachPath, 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 406, `version mismatch: sw=${swVer} app=${appVer}`);
assert.ok(fs.statSync(coachPath).size < 78 * 1024, 'js/eiken/writing-coach.js must stay below 78KB dev-lint cap');

function makeSandbox(readonly = false, seedLog = []) {
  const store = new Map();
  if (seedLog.length) store.set('eigo_flow_weakness_log_v1', JSON.stringify(seedLog));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  };
  const win = { __EIGO_FLOW_READONLY__: readonly, localStorage };
  const sandbox = { window: win, globalThis: win, localStorage, document: undefined, navigator: {}, console };
  vm.runInNewContext(navSrc, sandbox);
  vm.runInNewContext(coachSrc, sandbox);
  return { win, store };
}

// 1) Repro input 1 from #46: rewrite draft must fix both "like travel" and "see new place"
const s1 = makeSandbox(false);
const res1 = s1.win.EigoFlowWritingCoach.mergeAndCorrectEssay(
  'I like travel. First, I can see new place. Second, food is delicious.',
  [],
  false
);
assert.ok(res1.correctedText.includes('I like to travel.'), `draft must fix like travel: ${res1.correctedText}`);
assert.ok(res1.correctedText.includes('see new places.'), `draft must fix see new place: ${res1.correctedText}`);

// 2) Repro input 2 + LanguageTool English message must be localized to Japanese
const res2 = s1.win.EigoFlowWritingCoach.mergeAndCorrectEssay(
  'I like travel. It is freindly. Also beautful.',
  [{ offset: 36, length: 8, bad: 'beautful', message: 'Possible spelling mistake found.', replacements: ['beautiful'] }],
  true
);
assert.ok(res2.correctedText.includes('friendly'), `draft must fix freindly: ${res2.correctedText}`);
assert.ok(res2.correctedText.includes('beautiful'), `draft must apply LT fix: ${res2.correctedText}`);
const ltIss = res2.issues.find((x) => x.source === 'languagetool');
assert.ok(ltIss && !/Possible spelling mistake/i.test(ltIss.reasonJa), `LT reasonJa must be Japanese: ${ltIss?.reasonJa}`);
assert.ok(ltIss.reasonJa.includes('beautful') && ltIss.reasonJa.includes('beautiful'), `LT reasonJa must name word & candidate: ${ltIss.reasonJa}`);

// 3) Readonly mode must NOT record or increment weakness log
const sRo = makeSandbox(true, [{ id: 'old1', mode: 'writing_email', category: 'Possible spelling mistake found.', detail: 'Possible spelling mistake found.', at: Date.now() }]);
const beforeRaw = sRo.store.get('eigo_flow_weakness_log_v1');
const rec = sRo.win.EigoFlowWeaknessLog.record({ mode: 'writing_email', category: 'スペル', detail: 'freindly' });
assert.equal(rec, null, 'readonly mode must not record weakness entry');
assert.equal(sRo.store.get('eigo_flow_weakness_log_v1'), beforeRaw, 'readonly mode must leave localStorage untouched');

// 4) Legacy English weakness focus must render in Japanese (no raw English leak)
const focus = sRo.win.EigoFlowWritingCoach.buildTopWeaknessReminder(true);
assert.ok(focus && !/Possible spelling mistake/i.test(focus.text), `focus must not leak English: ${focus?.text}`);
assert.ok(focus.text.includes('スペル'), `focus must be localized to Japanese: ${focus?.text}`);

console.log('phase-462-fix-46-draft-weakness PASS (rewrite draft fixes, JA localization, and readonly guard verified)');
