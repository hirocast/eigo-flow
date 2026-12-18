import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

// 1. Verify tts-head-guard.js supports beforeSpeak hook and exposes __eigoFlowTtsHasPending
{
  const src = fs.readFileSync(path.join(repoRoot, 'js/core/tts-head-guard.js'), 'utf8');
  assert.ok(src.includes('__eigoFlowBeforeTtsSpeak'), 'tts-head-guard must wire __eigoFlowBeforeTtsSpeak');
  assert.ok(src.includes('__eigoFlowTtsHasPending'), 'tts-head-guard must expose __eigoFlowTtsHasPending');

  let t = 1000;
  const timers = [];
  const spoken = [];
  const sb = { console, setTimeout, clearTimeout };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(src, sb);
  const guard = sb.EigoFlowTtsHeadGuard.createTtsHeadGuard({
    speak: (u) => spoken.push(`${u.text}@${t}`),
    cancel: () => {},
    isActive: () => false,
    beforeSpeak: () => 70,
    now: () => t,
    setTimeout: (fn, ms) => { const id = { fn, at: t + ms, cleared: false }; timers.push(id); return id; },
    clearTimeout: (id) => { if (id) id.cleared = true; }
  });
  guard.speak({ text: 'Hello world.' });
  assert.equal(spoken.length, 0, 'beforeSpeak wait must delay native speak');
  t += 70;
  timers.forEach((tm) => { if (!tm.cleared && tm.at <= t) tm.fn(); });
  assert.deepEqual(spoken, ['Hello world.@1070']);
}

// 2. Verify app-audio-speech.js skips idle speechSynthesis.cancel() and suspends running AudioContext before TTS
{
  const src = fs.readFileSync(path.join(repoRoot, 'js/core/app-audio-speech.js'), 'utf8');
  assert.ok(src.includes('ACTX_SUSPEND_SETTLE_MS'), 'must define ACTX_SUSPEND_SETTLE_MS');
  assert.ok(src.includes('function suspendActxForTts()'), 'must define suspendActxForTts');
  assert.ok(src.includes('speechSynthesis.speaking || speechSynthesis.pending || guardPending'), 'stopSpeech must guard cancel on idle synth');

  let cancelCount = 0;
  let suspendCount = 0;
  const spoken = [];
  const timers = [];
  class FakeAudioContext {
    constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
    createOscillator() { return { type: '', frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    suspend() { suspendCount++; this.state = 'suspended'; return Promise.resolve(); }
    resume() { this.state = 'running'; return Promise.resolve(); }
  }
  const synth = {
    speaking: false,
    pending: false,
    cancel() { cancelCount++; },
    speak(u) { spoken.push(u.text); },
    getVoices() { return []; }
  };
  const sb = {
    AudioContext: FakeAudioContext,
    speechSynthesis: synth,
    SpeechSynthesisUtterance: function (text) { this.text = text; },
    setTimeout: (fn, ms) => { const id = { fn, ms, cleared: false }; timers.push(id); return id; },
    clearTimeout: (id) => { if (id) id.cleared = true; },
    Date,
    Math,
    console
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(src, sb);
  const mod = sb.EigoFlowAudioSpeech.create({
    HAS_TTS: true,
    SpeechRecAPI: null,
    SPEEDS: [1.0],
    KUMON_UNITS: [],
    $: () => null,
    cleanEn: (x) => String(x || '').trim(),
    getGeminiKey: () => '',
    saveData: () => {},
    toast: () => {},
    applySettingsUI: () => {},
    updateDojoAudioBanner: () => {},
    isMutePlayActive: () => false,
    DATA: { settings: { sound: true, speedIdx: 0 } },
    pickEnVoice: () => null
  });

  // Idle stopSpeech + speakNow must NOT call speechSynthesis.cancel()
  mod.speakNow('Test sentence.');
  assert.equal(cancelCount, 0, 'idle speakNow must not call speechSynthesis.cancel()');
  assert.deepEqual(spoken, ['Test sentence.']);

  // After sfx.tap creates a running AudioContext, __eigoFlowBeforeTtsSpeak suspends it and returns settle ms
  mod.sfx.tap();
  const waitDuringSfx = sb.__eigoFlowBeforeTtsSpeak();
  assert.ok(waitDuringSfx > 0, 'must return remaining SFX settle ms during SFX');

  // If synth IS speaking, stopSpeech must call cancel()
  synth.speaking = true;
  mod.stopSpeech();
  assert.equal(cancelCount, 1, 'active synth must be cancelled by stopSpeech');
}

console.log('PASS phase-306-ios-tts-head-noise-issue412.mjs');
