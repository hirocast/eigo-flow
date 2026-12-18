import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const speechSrc = fs.readFileSync(path.join(repoRoot, 'js/core/app-audio-speech.js'), 'utf8');
const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');

// 1. Version sync >= v285
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(Number(swVer.slice(1)) >= 285, `Expected version >= v285, got ${swVer}`);

// 2. Issue #488: Weak-form chip TTS for "a"/"A" and "the"/"The"
{
  const sb = { window: {}, console };
  vm.createContext(sb);
  vm.runInContext(speechSrc, sb);
  const fmt = sb.window.EigoFlowAudioSpeech.formatChipForTts;
  assert.equal(fmt('a', 'I have a pen.'), 'uh', 'lowercase "a" chip must use weak schwa "uh"');
  assert.equal(fmt('A', 'A dog is running.'), 'uh', 'uppercase "A" chip must use weak schwa "uh"');
  assert.equal(fmt('a.', 'This is a.'), 'uh', 'punctuated "a." chip must use weak schwa "uh"');
  assert.equal(fmt('I', 'I like apples.'), 'eye', '"I" chip must remain "eye"');
  assert.equal(fmt('the', 'Open the door.'), 'thuh', '"the" before consonant must use "thuh"');
  assert.equal(fmt('The', 'The cat is cute.'), 'thuh', '"The" before consonant must use "thuh"');
  assert.equal(fmt('the', 'Eat the apple.'), 'thee', '"the" before vowel must use "thee"');
  assert.equal(fmt('The', 'The hour is late.'), 'thee', '"The" before silent-h vowel must use "thee"');
}

// 3. Issue #489: sfx.ok -> wait -> suspend -> settle -> speak (never suspend and speak in same tick)
{
  assert.ok(speechSrc.includes('unlockAudioOnGesture'), 'gesture AudioContext unlock must stay active across questions');
  assert.ok(!speechSrc.includes('removeEventListener(\'pointerdown\', unlockAudioOnce'), 'must not permanently remove gesture unlock listener');

  let nowMs = 1000;
  const events = [];
  const timers = [];
  class FakeAudioContext {
    constructor() { this.state = 'running'; this.currentTime = 1.0; this.destination = {}; }
    createOscillator() {
      return {
        type: '',
        frequency: { setValueAtTime() {} },
        connect() {},
        start(t) { events.push(`osc@${t.toFixed(3)}`); },
        stop() {}
      };
    }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    suspend() { events.push(`suspend@${nowMs}`); this.state = 'suspended'; return Promise.resolve(); }
    resume() { this.state = 'running'; return Promise.resolve(); }
  }
  const synth = {
    speaking: false,
    pending: false,
    cancel() {},
    speak(u) { events.push(`speak:${u.text}@${nowMs}`); },
    getVoices() { return []; }
  };
  const sb = {
    AudioContext: FakeAudioContext,
    speechSynthesis: synth,
    SpeechSynthesisUtterance: function (text) { this.text = text; },
    setTimeout: (fn, ms) => { const id = { fn, at: nowMs + ms, ms, cleared: false }; timers.push(id); return id; },
    clearTimeout: (id) => { if (id) id.cleared = true; },
    Date: { now: () => nowMs },
    Math,
    console
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(speechSrc, sb);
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

  // Trigger sfx.ok immediately followed by speakNow
  mod.sfx.ok();
  assert.ok(events.some((e) => e.startsWith('osc@')), 'sfx.ok must schedule oscillators');
  mod.speakNow('apple');
  assert.equal(timers.length, 1, 'first timer must wait for sfx.ok settle');

  // Fire first timer (after SFX_OK_CLEAR_MS = 560ms): should suspend actx and schedule ACTX_SUSPEND_SETTLE_MS (120ms), NOT speak yet
  const t1 = timers[0];
  nowMs = t1.at;
  t1.fn();
  assert.ok(events.includes(`suspend@${nowMs}`), 'must suspend actx after sfx.ok completes');
  assert.ok(!events.some((e) => e.startsWith('speak:')), 'must NOT speak in same tick as actx.suspend()');
  assert.equal(timers.length, 2, 'must schedule second settle timer after actx.suspend()');
  assert.ok(timers[1].ms >= 100, `settle wait after suspend must be >= 100ms, got ${timers[1].ms}`);

  // Fire second timer: now TTS speaks cleanly
  const t2 = timers[1];
  nowMs = t2.at;
  t2.fn();
  assert.ok(events.includes(`speak:apple@${nowMs}`), 'TTS must speak after suspend settle');
}

console.log('PASS phase-340-chip-weak-tts-and-sfx-noise-issue488-489.mjs');
