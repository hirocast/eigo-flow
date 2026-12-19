import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const audioSrc = fs.readFileSync(path.join(repoRoot, 'js/core/app-audio-speech.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');

// 1. Version parity >= v531 & size budget
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 531, 'sw/app version parity >= v531');
assert.ok(Buffer.byteLength(audioSrc, 'utf8') < 81920, 'app-audio-speech.js must stay < 80 KiB');

function makeMod(opts = {}) {
  let nowMs = 1000;
  const timers = [];
  const listeners = {};
  const events = [];
  let oscCount = 0;
  let resumeCalls = 0;
  let suspendCalls = 0;
  let synthResumeCalls = 0;
  const audioInstances = [];

  class FakeAudioContext {
    constructor() { this.state = opts.initialActxState || 'running'; this.currentTime = 1.0; this.destination = {}; }
    createOscillator() {
      oscCount++;
      return {
        type: '',
        frequency: { setValueAtTime() {} },
        connect() {},
        start(t) { events.push(`osc@${t.toFixed(3)}`); },
        stop() {}
      };
    }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    suspend() { suspendCalls++; this.state = 'suspended'; events.push(`suspend@${nowMs}`); return Promise.resolve(); }
    resume() { resumeCalls++; this.state = 'running'; events.push(`resume@${nowMs}`); return Promise.resolve(); }
  }

  class FakeAudio {
    constructor(src) {
      this.src = src;
      this.currentTime = 0;
      this.paused = true;
      this.ended = false;
      this.pauseCalls = 0;
      audioInstances.push(this);
    }
    pause() { this.paused = true; this.pauseCalls++; }
    play() {
      this.paused = false;
      this.ended = false;
      events.push(`htmlAudio.play@${nowMs}`);
      if (opts.rejectHtmlAudio) return Promise.reject(new Error('NotAllowedError'));
      return Promise.resolve();
    }
  }

  const synth = {
    speaking: false,
    pending: false,
    paused: !!opts.synthPaused,
    cancel() { events.push(`cancel@${nowMs}`); },
    resume() { synthResumeCalls++; this.paused = false; events.push(`synth.resume@${nowMs}`); },
    speak(u) { events.push(`speak:${u.text}@${nowMs}`); },
    getVoices() { return opts.voices || []; }
  };

  const doc = {
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    }
  };

  const sb = {
    Audio: opts.noAudio ? undefined : FakeAudio,
    AudioContext: FakeAudioContext,
    Uint8Array,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    navigator: { userAgent: opts.ua || 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' },
    document: doc,
    speechSynthesis: synth,
    SpeechSynthesisUtterance: function (t) { this.text = t; },
    setTimeout: (fn, ms) => { const id = { fn, at: nowMs + ms, ms, cleared: false }; timers.push(id); return id; },
    clearTimeout: (id) => { if (id) id.cleared = true; },
    Date: { now: () => nowMs },
    Math,
    console
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(audioSrc, sb);
  const mod = sb.EigoFlowAudioSpeech.create({
    HAS_TTS: true,
    SpeechRecAPI: null,
    SPEEDS: [1.0],
    KUMON_UNITS: [],
    $: () => null,
    cleanEn: (s) => String(s || '').trim(),
    getGeminiKey: () => '',
    saveData: () => {},
    toast: () => {},
    applySettingsUI: () => {},
    updateDojoAudioBanner: () => {},
    isMutePlayActive: () => false,
    DATA: { settings: { sound: true, speedIdx: 0 } },
    pickEnVoice: () => null
  });
  return {
    mod, sb, timers, listeners, events, audioInstances, synth,
    getOscCount: () => oscCount,
    getResumeCalls: () => resumeCalls,
    getSuspendCalls: () => suspendCalls,
    getSynthResumeCalls: () => synthResumeCalls,
    setNow: (v) => { nowMs = v; },
    fireGesture: (type = 'pointerdown') => (listeners[type] || []).forEach((fn) => fn())
  };
}

// 2. #102: HTML5 Audio play() rejection must fall back to Web Audio oscillators (never silent)
{
  const env = makeMod({ rejectHtmlAudio: true });
  env.mod.sfx.ok();
  await new Promise((r) => setImmediate(r));
  assert.ok(env.getOscCount() >= 4, `Expected Web Audio fallback oscillators on play() rejection, got ${env.getOscCount()}`);

  const beforeNg = env.getOscCount();
  env.mod.sfx.ng();
  await new Promise((r) => setImmediate(r));
  assert.ok(env.getOscCount() >= beforeNg + 2, 'sfx.ng must also fall back to Web Audio on play() rejection');
}

// 3. #102/#84: WAV chime duration must be <= 250ms (finishes before SFX_OK_CLEAR_MS = 270ms)
{
  const env = makeMod();
  env.mod.sfx.ok();
  assert.equal(env.audioInstances.length, 1);
  const b64 = env.audioInstances[0].src.replace('data:audio/wav;base64,', '');
  const raw = Buffer.from(b64, 'base64');
  const sr = raw.readUInt32LE(24);
  const dataBytes = raw.readUInt32LE(40);
  const durMs = Math.round((dataBytes / 2 / sr) * 1000);
  assert.ok(durMs >= 200 && durMs <= 250, `OK WAV chime duration must be 200..250ms (< 270ms settle), got ${durMs}ms`);
}

// 4. #84: iOS gesture + sfx.ok + speakNow must NOT wake unused AudioContext or add extra +100ms suspend lag
{
  const env = makeMod({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' });
  env.fireGesture('touchstart');
  env.fireGesture('pointerdown');
  env.fireGesture('click');
  env.mod.sfx.ok();
  env.mod.speakNow('She enjoys painting pictures in her free time.');
  assert.equal(env.timers.length, 1, 'must schedule a single settle timer for SFX_OK_CLEAR_MS');
  assert.equal(env.timers[0].ms, 270, 'settle timer must be 270ms');
  env.setNow(env.timers[0].at);
  env.timers[0].fn();
  assert.equal(env.getSuspendCalls(), 0, 'must not trigger extra AudioContext suspend on iOS HTML5 Audio path');
  assert.equal(env.timers.length, 1, 'must not schedule a second +100ms timer on iOS HTML5 Audio path');
  assert.ok(env.events.some((e) => e.startsWith('speak:She enjoys painting pictures in her free time.')), 'TTS must start immediately after single 270ms chime settle');
}

// 5. #102: Gesture during scheduled/active TTS must NOT resume AudioContext (prevents 1s cutoff)
{
  const env = makeMod({
    noAudio: true,
    ua: 'Mozilla/5.0 (Linux; Android 14)',
    initialActxState: 'suspended'
  });
  env.mod.sfx.ok();
  env.mod.speakNow('She enjoys painting pictures in her free time.');
  const before = env.getResumeCalls();
  env.fireGesture('touchstart');
  env.fireGesture('pointerdown');
  assert.equal(env.getResumeCalls(), before, 'must not resume AudioContext while TTS is scheduled');
}

// 6. #102: Paused speechSynthesis is resumed and lingering chime is paused before speak()
{
  const env = makeMod({ synthPaused: true });
  env.mod.sfx.ok();
  env.mod.speakNow('She enjoys painting pictures in her free time.');
  env.setNow(env.timers[0].at);
  env.timers[0].fn();
  assert.equal(env.getSynthResumeCalls(), 1, 'must call speechSynthesis.resume() if paused before speak()');
  assert.ok(env.audioInstances[0].pauseCalls >= 1, 'must pause still-playing chime audio before TTS starts');
}

// 7. #102/#84: pickEnVoiceBase strictly prefers localService voices over remote cloud voices
{
  const env = makeMod({
    voices: [
      { name: 'Google US English', lang: 'en-US', localService: false },
      { name: 'Samantha', lang: 'en-US', localService: true }
    ]
  });
  const picked = env.mod.pickEnVoiceBase();
  assert.equal(picked && picked.name, 'Samantha', 'must prefer local en-US voice over remote Google US English');

  const envGb = makeMod({
    voices: [
      { name: 'Google US English', lang: 'en-US', localService: false },
      { name: 'Daniel', lang: 'en-GB', localService: true }
    ]
  });
  const pickedGb = envGb.mod.pickEnVoiceBase();
  assert.equal(pickedGb && pickedGb.name, 'Daniel', 'must prefer local en-GB voice over remote cloud voice (fixes vs.localService typo)');
}

console.log('PASS phase-591-fix-102-84-audio-tts.mjs');
