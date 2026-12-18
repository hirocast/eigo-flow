import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const audioJs = fs.readFileSync('js/core/app-audio-speech.js', 'utf8');

// 1. Version parity >= v236
const swVer = swJs.match(/eigo-flow-v(\d+)/);
const appVer = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swVer && appVer, 'Version markers must exist');
assert.equal(swVer[1], appVer[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swVer[1]) >= 236, 'Version must be >= v236');

// 2. Test harness simulating iOS Safari AudioContext states (suspended, interrupted, closed) + delayed TTS
let nowMs = 10000;
let soundOn = true;
const oscLog = [];
const spokenLog = [];
const timers = [];
let nextTimerId = 1;
const docListeners = {};

class IosFakeAudioContext {
  constructor() {
    this.currentTime = 0;
    this.state = IosFakeAudioContext.initialState;
    this.destination = {};
    this.resumeCalls = 0;
    IosFakeAudioContext.instances.push(this);
  }
  resume() {
    this.resumeCalls += 1;
    return new Promise((resolve) => {
      this._resolveResume = () => {
        this.state = 'running';
        resolve();
      };
    });
  }
  createOscillator() {
    const rec = { type: '', freq: 0, startAt: 0, stopAt: 0 };
    oscLog.push(rec);
    return {
      set type(v) { rec.type = v; },
      frequency: { setValueAtTime(f) { rec.freq = f; } },
      connect() {},
      start(t) { rec.startAt = t; },
      stop(t) { rec.stopAt = t; }
    };
  }
  createGain() {
    return {
      gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {}
    };
  }
}
IosFakeAudioContext.initialState = 'interrupted';
IosFakeAudioContext.instances = [];

const sandbox = {
  window: { AudioContext: IosFakeAudioContext },
  document: {
    addEventListener(type, fn) { docListeners[type] = fn; },
    removeEventListener(type, fn) { if (docListeners[type] === fn) delete docListeners[type]; }
  },
  speechSynthesis: {
    cancel() {},
    getVoices() { return []; },
    speak(u) { spokenLog.push({ text: u.text, at: nowMs }); }
  },
  SpeechSynthesisUtterance: function (text) { this.text = text; },
  Date: { now: () => nowMs },
  setTimeout(fn, ms) {
    const id = nextTimerId++;
    timers.push({ id, fn, runAt: nowMs + ms, cleared: false });
    return id;
  },
  clearTimeout(id) {
    const t = timers.find(x => x.id === id);
    if (t) t.cleared = true;
  }
};

vm.runInNewContext(audioJs, sandbox);
const mod = sandbox.window.EigoFlowAudioSpeech.create({
  HAS_TTS: true, SpeechRecAPI: null, SPEEDS: [1.0], KUMON_UNITS: [],
  $: () => null, cleanEn: (s) => String(s || '').trim(),
  getGeminiKey: () => '', saveData: () => {}, toast: () => {},
  applySettingsUI: () => {}, updateDojoAudioBanner: () => {},
  pickEnVoice: () => null,
  isMutePlayActive: () => !soundOn,
  DATA: { settings: { sound: true, speedIdx: 0 } }
});

// 3. #367: First-gesture unlock listeners registered
assert.ok(typeof docListeners.pointerdown === 'function' && typeof docListeners.touchstart === 'function', '#367: iOS gesture unlock listeners must be registered');

// 4. #367: When AudioContext is "interrupted" (iOS after TTS), sfx.ok calls resume() and schedules chime AFTER resume resolves
oscLog.length = 0;
mod.sfx.ok();
assert.equal(IosFakeAudioContext.instances.length, 1);
const ctx1 = IosFakeAudioContext.instances[0];
assert.ok(ctx1.resumeCalls >= 1, '#367: interrupted AudioContext must invoke resume()');
assert.equal(oscLog.length, 0, '#367: tones must wait until resume() resolves rather than being dropped while interrupted');

ctx1._resolveResume();
await Promise.resolve();
await Promise.resolve();
assert.ok(oscLog.some(o => Math.abs(o.freq - 783.99) < 1), '#367: G5 ping tone must play after resume resolves');
assert.ok(oscLog.some(o => Math.abs(o.freq - 1046.5) < 1), '#367: C6 pong tone must play after resume resolves');

// 5. #368: speakNow called immediately after sfx.ok is delayed until ping-pong chime finishes (~420ms)
spokenLog.length = 0;
timers.length = 0;
nowMs = 20000;
mod.sfx.ok();
mod.speakNow('Though it was raining, many people came.');
assert.equal(spokenLog.length, 0, '#368: TTS must NOT start on same tick as sfx.ok');
assert.equal(timers.length, 1, '#368: delayed TTS timer must be scheduled');
assert.ok(timers[0].runAt - nowMs >= 260 && timers[0].runAt - nowMs <= 320, '#368/#24: delay covers tightened ping-pong chime duration (260..320ms)');

// Advance clock and fire timer -> TTS plays cleanly
nowMs = timers[0].runAt;
timers[0].fn();
assert.equal(spokenLog.length, 1, '#368: TTS must start once chime delay elapses');
assert.equal(spokenLog[0].text, 'Though it was raining, many people came.');

// 6. #368: stopSpeech cancels pending delayed TTS (single-flight when moving to next question)
spokenLog.length = 0;
timers.length = 0;
nowMs = 30000;
mod.sfx.ok();
mod.speakNow('Stale sentence.');
assert.equal(timers.length, 1);
mod.stopSpeech();
assert.equal(timers[0].cleared, true, '#368: stopSpeech must cancel pending delayed TTS');

// 7. Normal speakNow (well after sfx.ok) fires immediately with zero delay
spokenLog.length = 0;
timers.length = 0;
nowMs = 40000;
mod.speakNow('Direct tap.');
assert.equal(spokenLog.length, 1, 'Normal speakNow without recent sfx.ok must fire immediately');
assert.equal(timers.length, 0);

// 8. #367: closed AudioContext is recreated cleanly
ctx1.state = 'closed';
IosFakeAudioContext.initialState = 'running';
oscLog.length = 0;
nowMs = 50000;
mod.sfx.ok();
assert.equal(IosFakeAudioContext.instances.length, 2, '#367: closed AudioContext must be recreated');
assert.ok(oscLog.length >= 2, '#367: recreated running AudioContext plays chime synchronously');

// 9. Mute mode stays silent
soundOn = false;
oscLog.length = 0;
spokenLog.length = 0;
mod.sfx.ok();
mod.speakNow('Should stay muted.');
assert.equal(oscLog.length, 0, 'Mute mode must not play chime');
assert.equal(spokenLog.length, 0, 'Mute mode must not play TTS');

console.log('PASS: phase-290-sfx-ios-tts-delay-issue367-368');
