import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const suitePath = path.join(root, 'js', 'kumon/kumon-drill-suite.js');
const suiteSrc = fs.readFileSync(suitePath, 'utf8');

// 1. File size & source invariants
const sizeKB = Buffer.byteLength(suiteSrc, 'utf8') / 1024;
assert.ok(sizeKB < 80, `js/kumon/kumon-drill-suite.js should stay under 80 KB (got ${sizeKB.toFixed(1)} KB)`);
assert.ok(!suiteSrc.includes('renderStep(); }, 650);'), 'Legacy 650ms premature auto-advance timeout must be removed');
assert.ok(suiteSrc.includes('waitForSpeechThen(step.en, advanceToNextStep'), 'openPatternDrillModal must wait for speech before advancing');
assert.ok(suiteSrc.includes("checkBtn.textContent = '▶ 次のステップへ';"), 'Manual skip CTA should be offered while waiting for speech');
assert.ok(suiteSrc.includes('closeBtn.onclick = () => { clearPendingAdvance(); overlay.remove(); };'), 'Closing modal must cancel pending speech-wait advance');

// 2. Load kumon-drill-suite.js in an isolated VM context
const sandbox = {
  window: {},
  globalThis: null,
  localStorage: {
    _map: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._map, k) ? this._map[k] : null; },
    setItem(k, v) { this._map[k] = String(v); },
    removeItem(k) { delete this._map[k]; }
  },
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  Date,
  Math,
  console
};
sandbox.globalThis = sandbox;
sandbox.window = sandbox;
vm.runInNewContext(suiteSrc, sandbox, { filename: 'js/kumon/kumon-drill-suite.js' });

const api = sandbox.EigoFlowKumonSuite;
assert.ok(api && typeof api.waitForSpeechThen === 'function', 'waitForSpeechThen must be exported on EigoFlowKumonSuite');
assert.ok(typeof api.estimateSpeechDurationMs === 'function', 'estimateSpeechDurationMs must be exported on EigoFlowKumonSuite');

// 3. Word-count speech duration estimate sanity
const estShort = api.estimateSpeechDurationMs('This song is written by Tom.');
assert.ok(estShort >= 2500 && estShort <= 4500, `6-word sentence estimate should be 2500-4500ms, got ${estShort}`);

// 4. Behavioral test A: Waits while speechSynthesis.speaking is true, advances right after speech finishes
await new Promise((resolve, reject) => {
  const mockSs = { speaking: true, pending: false };
  let doneAt = 0;
  const start = Date.now();
  api.waitForSpeechThen(
    'This song is written by Tom.',
    () => { doneAt = Date.now() - start; },
    { speechSynthesis: mockSs, pollMs: 25, settleTicks: 2, minGraceMs: 60, estimatedMs: 500, maxWaitMs: 2000 }
  );
  // Speech finishes at 180ms
  setTimeout(() => {
    try {
      assert.equal(doneAt, 0, 'Must NOT advance while speechSynthesis.speaking is still true');
      mockSs.speaking = false;
    } catch (e) { reject(e); }
  }, 180);
  setTimeout(() => {
    try {
      assert.ok(doneAt >= 200, `Should advance only after speech stops + settle pause (doneAt=${doneAt}ms)`);
      resolve();
    } catch (e) { reject(e); }
  }, 360);
});

// 5. Behavioral test B: iOS Safari quirk (speaking stays false) falls back to estimatedMs, NOT 650ms
await new Promise((resolve, reject) => {
  const mockSs = { speaking: false, pending: false };
  let doneAt = 0;
  const start = Date.now();
  api.waitForSpeechThen(
    'This song is written by Tom.',
    () => { doneAt = Date.now() - start; },
    { speechSynthesis: mockSs, pollMs: 25, minGraceMs: 60, estimatedMs: 240, maxWaitMs: 1000 }
  );
  setTimeout(() => {
    try {
      assert.equal(doneAt, 0, 'Must NOT advance before estimatedMs when speaking flag is unavailable');
    } catch (e) { reject(e); }
  }, 150);
  setTimeout(() => {
    try {
      assert.ok(doneAt >= 220, `Should advance after fallback estimatedMs (doneAt=${doneAt}ms)`);
      resolve();
    } catch (e) { reject(e); }
  }, 350);
});

// 6. Behavioral test C: Silent mode advances promptly without waiting for TTS
await new Promise((resolve, reject) => {
  let doneAt = 0;
  const start = Date.now();
  api.waitForSpeechThen(
    'This song is written by Tom.',
    () => { doneAt = Date.now() - start; },
    { silent: true, silentDelayMs: 60 }
  );
  setTimeout(() => {
    try {
      assert.ok(doneAt >= 45 && doneAt < 200, `Silent mode should advance promptly (doneAt=${doneAt}ms)`);
      resolve();
    } catch (e) { reject(e); }
  }, 180);
});

// 7. Behavioral test D: Manual skip / modal close cancels pending auto-advance cleanly
await new Promise((resolve, reject) => {
  let count = 0;
  const cancel = api.waitForSpeechThen(
    'This song is written by Tom.',
    () => { count++; },
    { silent: true, silentDelayMs: 50 }
  );
  cancel();
  setTimeout(() => {
    try {
      assert.equal(count, 0, 'Cancelled advance must never fire');
      resolve();
    } catch (e) { reject(e); }
  }, 120);
});

console.log('phase-163-speech-wait-before-advance: PASS');
