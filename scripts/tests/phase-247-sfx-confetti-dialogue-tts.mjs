import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const audioJs = fs.readFileSync('js/core/app-audio-speech.js', 'utf8');
const eikenStudyJs = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const eikenRunJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');

// 1. Dynamic version parity (>= v197)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch, 'Version markers must exist');
assert.equal(swMatch[1], appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 197, 'Version must be >= v197');

// 2. #239 & #240: Web Audio sfx.ok (ping-pong) and sfx.fanfare (confetti) behavior in voice vs silent mode
let soundOn = true;
const oscLog = [];
class FakeAudioContext {
  constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
  resume() {}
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
const audioSandbox = {
  window: { AudioContext: FakeAudioContext },
  speechSynthesis: { cancel() {}, getVoices() { return []; } },
  Date
};
vm.runInNewContext(audioJs, audioSandbox);
const audioMod = audioSandbox.window.EigoFlowAudioSpeech.create({
  HAS_TTS: false, SpeechRecAPI: null, SPEEDS: [1.0], KUMON_UNITS: [],
  $: () => null, cleanEn: (s) => String(s || '').trim(),
  getGeminiKey: () => '', saveData: () => {}, toast: () => {},
  applySettingsUI: () => {}, updateDojoAudioBanner: () => {},
  isMutePlayActive: () => !soundOn,
  DATA: { settings: { sound: true, speedIdx: 0 } }
});

// Voice mode: sfx.ok plays crisp two-tone ping-pong (G5 783.99 -> C6 1046.5)
oscLog.length = 0;
audioMod.sfx.ok();
assert.ok(oscLog.some(o => Math.abs(o.freq - 783.99) < 1), '#239: sfx.ok must play G5 ping tone');
assert.ok(oscLog.some(o => Math.abs(o.freq - 1046.5) < 1), '#239: sfx.ok must play C6 pong tone');

// Voice mode: sfx.fanfare plays celebratory multi-note chord
oscLog.length = 0;
audioMod.sfx.fanfare();
assert.ok(oscLog.length >= 4, '#240: sfx.fanfare must schedule celebratory multi-note fanfare');
assert.ok(oscLog.some(o => Math.abs(o.freq - 1046.5) < 1), '#240: sfx.fanfare must share bell family C6');

// Silent mode: neither sfx.ok nor sfx.fanfare schedules any audio
soundOn = false;
oscLog.length = 0;
audioMod.sfx.ok();
audioMod.sfx.fanfare();
assert.equal(oscLog.length, 0, '#239/#240: silent mode must not schedule any SFX');

// Verify proxy in js/app.js and confetti wiring in js/eiken/app-eiken-study.js
assert.ok(appJs.includes('fanfare: () => audioSpeechMod && audioSpeechMod.sfx.fanfare'), '#240: app.js must proxy sfx.fanfare');
assert.ok(eikenStudyJs.includes('sfx.fanfare()'), '#240: p67LaunchConfetti must trigger sfx.fanfare()');

// 3. #263: Dialogue A->B post-answer TTS helper
const studySandbox = { window: {} };
vm.runInNewContext(eikenStudyJs, studySandbox);
const buildLines = studySandbox.window.EigoFlowEikenStudy.buildPostAnswerSpeakLines;
assert.equal(typeof buildLines, 'function', '#263: buildPostAnswerSpeakLines must be exported');

const cheerUpLines = buildLines({
  q: 'A: I failed the math test.\nB: (     ) You can do better next time!',
  opts: ['Congratulations!', 'Cheer up!', 'Good idea!', 'You are welcome.'],
  ans: 1,
  full: 'Cheer up! You can do better next time!'
});
assert.deepEqual(Array.from(cheerUpLines), ['I failed the math test.', 'Cheer up! You can do better next time!'], '#263: B-blank dialogue must speak A then completed B');

const aBlankLines = buildLines({
  q: 'A: (   ) shall we meet tomorrow?\nB: Let\'s meet at the station.',
  opts: ['When', 'Where', 'Who', 'Why'],
  ans: 1,
  full: 'Where shall we meet tomorrow?'
});
assert.deepEqual(Array.from(aBlankLines), ['Where shall we meet tomorrow?', "Let's meet at the station."], '#263: A-blank dialogue must speak completed A then B');

const singleLines = buildLines({
  q: 'She (   ) to school every day.',
  opts: ['go', 'goes', 'going', 'gone'],
  ans: 1,
  full: 'She goes to school every day.'
});
assert.deepEqual(Array.from(singleLines), ['She goes to school every day.'], '#263: non-dialogue question must fall back to item.full');

assert.ok(eikenRunJs.includes('buildPostAnswerSpeakLines(it)'), '#263: app-eiken-run.js must use buildPostAnswerSpeakLines on answer');
assert.ok(eikenStudyJs.includes('🔊 会話をAから聞く'), '#263: explain audio button must label dialogue replay clearly');

console.log('PASS: phase-247-sfx-confetti-dialogue-tts (#239, #240, #263, v197+)');
