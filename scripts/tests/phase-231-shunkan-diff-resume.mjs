import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 1. Version parity (>= 184)
const swSrc = readFileSync('sw.js', 'utf8');
const appSrc = readFileSync('js/app.js', 'utf8');
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/'v(\d+)'/);
assert.ok(swM && appM, 'sw.js and js/app.js must define version tokens');
assert.ok(Number(swM[1]) >= 184 && swM[1] === appM[1], `Version parity failed: sw=${swM[1]} app=${appM[1]}`);

// 2. Load js/fluency/app-shunkan.js in isolated VM context
const shunkanSrc = readFileSync('js/fluency/app-shunkan.js', 'utf8');
const store = new Map();
const mockLs = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); }
};
const win = { EIGO_FLOW_VOCAB_BANKS: { SHUNKAN_PATTERNS: {}, SHUNKAN_FREE_TOPICS: {} }, localStorage: mockLs };
new Function('window', 'globalThis', shunkanSrc)(win, win);
const api = win.EigoFlowShunkan;
assert.ok(api, 'EigoFlowShunkan must be exported');

// 3. #247 Word-level diff helper tests
const diff1 = api.buildShunkanDiffTokens('I am student', 'I am a student.');
assert.deepEqual(diff1.userTokens.map(t => [t.text, t.matched]), [
  ['I', true], ['am', true], ['student', true]
]);
assert.deepEqual(diff1.targetTokens.map(t => [t.text, t.matched]), [
  ['I', true], ['am', true], ['a', false], ['student.', true]
]);
assert.equal(diff1.mismatchCount, 1);

const diff2 = api.buildShunkanDiffTokens('He play tennis', 'He plays tennis.');
assert.equal(diff2.userTokens[1].text, 'play');
assert.equal(diff2.userTokens[1].matched, false);
assert.equal(diff2.targetTokens[1].text, 'plays');
assert.equal(diff2.targetTokens[1].matched, false);
assert.equal(diff2.targetTokens[0].matched, true);
assert.equal(diff2.targetTokens[2].matched, true);

// 4. #247 UI wiring checks (diff box, retry type/mic practice, audio playing feedback)
assert.ok(shunkanSrc.includes('sh-diff-miss') && shunkanSrc.includes('sh-diff-want'), 'Diff highlight classes must be used');
assert.ok(shunkanSrc.includes('btnShRetryType') && shunkanSrc.includes('btnShRetryMic'), 'Post-wrong-answer practice buttons must exist');
assert.ok(shunkanSrc.includes('evaluateShunkanPractice'), 'Practice evaluation must not double-count score');
assert.ok(shunkanSrc.includes('is-playing') && shunkanSrc.includes('🔊 再生中...'), 'Audio playback feedback must exist on btnShPlayModel');

// 5. #248 Draft save/load/clear tests
const sampleQueue = [
  { id: 'q1', ja: '私は学生です', ans: 'I am a student.' },
  { id: 'q2', ja: '彼はテニスをします', ans: 'He plays tennis.' },
  { id: 'q3', ja: 'それはペンです', ans: 'It is a pen.' }
];
const savedUnanswered = api.saveShunkanDraft({
  mode: 'instant', grade: '5', unitId: 'u1', limitSec: 6,
  queue: sampleQueue, idx: 1, ok: 1, ng: 0, answered: false, missed: []
}, mockLs);
assert.equal(savedUnanswered, true);
const loaded1 = api.loadShunkanDraft(mockLs);
assert.equal(loaded1.idx, 1, 'Unanswered question must resume at same idx');
assert.equal(loaded1.ok, 1);

// Answered question advances nextIdx to idx + 1
const savedAnswered = api.saveShunkanDraft({
  mode: 'instant', grade: '5', unitId: 'u1', limitSec: 6,
  queue: sampleQueue, idx: 1, ok: 1, ng: 1, answered: true, missed: [sampleQueue[1]]
}, mockLs);
assert.equal(savedAnswered, true);
const loaded2 = api.loadShunkanDraft(mockLs);
assert.equal(loaded2.idx, 2, 'Answered question must resume at idx + 1 without repeating');
assert.equal(loaded2.missed.length, 1);

// Answering last question clears draft automatically
const savedDone = api.saveShunkanDraft({
  mode: 'instant', grade: '5', unitId: 'u1', limitSec: 6,
  queue: sampleQueue, idx: 2, ok: 2, ng: 1, answered: true, missed: [sampleQueue[1]]
}, mockLs);
assert.equal(savedDone, false);
assert.equal(api.loadShunkanDraft(mockLs), null, 'Completed drill must clear saved draft');

// 6. #248 Lobby resume banner & toast wiring checks
assert.ok(shunkanSrc.includes('途中経過を保存しました。続きから再開できます'), 'Mid-session exit must show non-blocking saved toast');
assert.ok(shunkanSrc.includes('btnShResumeDraft') && shunkanSrc.includes('btnShDiscardDraft'), 'Lobby must render resume primary CTA and discard button');
assert.ok(!shunkanSrc.includes('confirm('), 'Must not use blocking confirm()');

// 7. PDCA/CI parallel runner check in scripts/check.mjs
const checkSrc = readFileSync('scripts/check.mjs', 'utf8');
assert.ok(checkSrc.includes('EIGO_FLOW_TEST_CONCURRENCY') && checkSrc.includes('Promise.all(workers)'), 'scripts/check.mjs must parallelize regression test runner');

console.log('PASS: Phase 231 (#247 shunkan diff/practice + #248 mid-session save/resume + parallel CI runner) verified');
