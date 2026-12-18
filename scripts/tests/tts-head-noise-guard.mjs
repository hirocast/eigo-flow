// Regression test: auto-played English TTS after answering must not
// start in the same tick as speechSynthesis.cancel() (iOS head
// clipping/noise), and must not overlap the correct-answer chime head.
// js/core/tts-head-guard.js wraps speak/cancel: a short settle delay after
// cancel, single-flight (cancel drops still-waiting utterances), and
// empty/symbol-only utterances dropped. Audio quality itself cannot be
// verified in CI; this pins the wiring and call ordering only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/core/tts-head-guard.js'), 'utf8');
const guardSrc = fs.readFileSync(path.join(repoRoot, 'scripts/audit-guard.mjs'), 'utf8');
const checkSrc = fs.readFileSync(path.join(repoRoot, 'scripts/check.mjs'), 'utf8');
const indexSrc = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const swSrc = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

for (const sym of ['CANCEL_SETTLE_MS', 'createTtsHeadGuard', 'installTtsHeadGuard', 'hasSpeakableText', '__ttsHeadGuard']) {
  assert.ok(src.includes(sym), `tts-head-guard.js contains ${sym}`);
}
assert.ok(guardSrc.includes('[TTS-HEAD-NOISE]'), 'audit-guard has tts-head-noise guard');
assert.ok(checkSrc.includes('tts-head-noise-guard'), 'check.mjs runner executes this guard test');
assert.ok(guardSrc.includes('tts-head-noise-guard'), 'audit-guard runner rule in sync with check.mjs');
assert.ok(indexSrc.includes('./js/core/tts-head-guard.js'), 'index.html loads tts-head-guard.js');
assert.ok(
  indexSrc.indexOf('./js/core/tts-head-guard.js') < indexSrc.indexOf('./js/app.js'),
  'tts-head-guard.js loads before app.js so the wrap is in place first'
);
assert.ok(swSrc.includes('./js/core/tts-head-guard.js'), 'sw.js precaches tts-head-guard.js');
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(Buffer.byteLength(src, 'utf8') < 100 * 1024, 'tts-head-guard.js under 100KB');

// Load the plugin in a sandbox with a fake SpeechSynthesis so the
// auto-install path is exercised too.
function loadPlugin() {
  const spoken = [];
  const cancelled = [];
  class FakeSpeechSynthesis {
    speak(u) { spoken.push(u.text); }
    cancel() { cancelled.push(true); }
  }
  const synth = new FakeSpeechSynthesis();
  synth.speaking = false;
  synth.pending = false;
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    SpeechSynthesis: FakeSpeechSynthesis,
    speechSynthesis: synth,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return { api: sandbox.EigoFlowTtsHeadGuard, synth, spoken, cancelled, FakeSpeechSynthesis };
}

{
  const { api, synth, FakeSpeechSynthesis } = loadPlugin();
  assert.equal(api.installed, true, 'plugin installs its wrap');
  assert.equal(FakeSpeechSynthesis.prototype.speak.__ttsHeadGuard, true, 'prototype speak wrapped');
  assert.equal(FakeSpeechSynthesis.prototype.cancel.__ttsHeadGuard, true, 'prototype cancel wrapped');
  assert.ok(api.CANCEL_SETTLE_MS >= 100 && api.CANCEL_SETTLE_MS <= 400, 'settle delay is short');
  assert.equal(api.hasSpeakableText('My mother told me to clean my room.'), true);
  assert.equal(api.hasSpeakableText(''), false);
  assert.equal(api.hasSpeakableText('...'), false);
  assert.equal(api.hasSpeakableText(' ( ) '), false);
  assert.equal(typeof synth.speak, 'function');
}

// Deterministic guard behaviour with a fake clock and timers.
function makeGuard({ active = false } = {}) {
  const { api } = loadPlugin();
  let t = 1000;
  const timers = [];
  const events = [];
  const guard = api.createTtsHeadGuard({
    speak: (u) => events.push(`speak:${u.text}@${t}`),
    cancel: () => events.push(`cancel@${t}`),
    isActive: () => active,
    now: () => t,
    setTimeout: (fn, ms) => {
      const id = { fn, at: t + ms, cleared: false };
      timers.push(id);
      return id;
    },
    clearTimeout: (id) => { if (id) id.cleared = true; },
  });
  const advance = (ms) => {
    t += ms;
    for (const timer of timers.splice(0)) {
      if (!timer.cleared && timer.at <= t) timer.fn();
      else if (!timer.cleared) timers.push(timer);
    }
  };
  return { api, guard, events, advance, setActive: (v) => { active = v; } };
}

const utt = (text) => ({ text });

// First utterance of a session, nothing playing: no delay, so the iOS
// user-gesture unlock for speechSynthesis is preserved.
{
  const { guard, events } = makeGuard();
  guard.cancel();
  guard.speak(utt('My mother told me to clean my room before dinner.'));
  assert.deepEqual(events, [
    'cancel@1000',
    'speak:My mother told me to clean my room before dinner.@1000',
  ]);
}

// Answer flow after speech has started once: cancel()+speak() in the
// same tick is settled, not spoken immediately.
{
  const { api, guard, events, advance } = makeGuard();
  const first = utt('Hello.');
  guard.speak(first);
  first.onstart(); // synthesizer started: session unlocked
  guard.cancel();
  guard.speak(utt('My mother told me to clean my room before dinner.'));
  assert.ok(!events.some((e) => e.includes('My mother')), 'not spoken in the cancel tick');
  advance(api.CANCEL_SETTLE_MS - 1);
  assert.ok(!events.some((e) => e.includes('My mother')), 'still settling');
  advance(1);
  assert.ok(events.some((e) => e.startsWith('speak:My mother')), 'spoken after settle delay');
}

// Cancel interrupting active speech also settles, even before unlock.
{
  const { api, guard, events, advance } = makeGuard({ active: true });
  guard.cancel();
  guard.speak(utt('Though it was raining, many people came.'));
  assert.ok(!events.some((e) => e.includes('Though')), 'interrupted cancel settles');
  advance(api.CANCEL_SETTLE_MS);
  assert.ok(events.some((e) => e.startsWith('speak:Though')), 'spoken after settle');
}

// Single-flight: a second cancel drops the still-waiting utterance, so
// a stale sentence never starts after moving on.
{
  const { api, guard, events, advance } = makeGuard({ active: true });
  guard.cancel();
  guard.speak(utt('Stale sentence.'));
  guard.cancel();
  guard.speak(utt('Fresh sentence.'));
  advance(api.CANCEL_SETTLE_MS + 50);
  assert.ok(!events.some((e) => e.includes('Stale')), 'stale utterance dropped');
  assert.ok(events.some((e) => e.startsWith('speak:Fresh')), 'fresh utterance spoken');
}

// Queued batch (dialogue/list) keeps its order through one settle.
{
  const { api, guard, events, advance } = makeGuard({ active: true });
  guard.cancel();
  guard.speak(utt('Line one.'));
  guard.speak(utt('Line two.'));
  advance(api.CANCEL_SETTLE_MS);
  const spoken = events.filter((e) => e.startsWith('speak:'));
  assert.deepEqual(spoken.map((e) => e.split('@')[0]), ['speak:Line one.', 'speak:Line two.']);
}

// Empty / symbol-only utterances never reach the synthesizer.
{
  const { guard, events, advance } = makeGuard({ active: true });
  guard.cancel();
  guard.speak(utt(''));
  guard.speak(utt('...'));
  guard.speak(utt(' ( ) '));
  advance(1000);
  assert.deepEqual(events.filter((e) => e.startsWith('speak:')), []);
}

// Existing utterance handlers are preserved through the wrap.
{
  const { guard } = makeGuard();
  const calls = [];
  const u = utt('Hello again.');
  u.onstart = () => calls.push('start');
  u.onend = () => calls.push('end');
  guard.speak(u);
  u.onstart();
  u.onend();
  assert.deepEqual(calls, ['start', 'end']);
  assert.equal(guard.state().unlocked, true);
}

console.log('PASS: tts-head-noise-guard (cancel settle delay, single-flight, no empty utterances, unlock preserved)');
