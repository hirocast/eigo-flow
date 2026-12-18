// Phase 489 (#86 / #47) behavior regression test:
// Result screens (100% perfect / >=60% pass / vocab stage clear) play celebratory sfx.fanfare() instead of sfx.ok() ("ポピン"),
// and sfx.fanfare() respects soundAllowed(), deduplicates rapid double-calls, and supports HTMLAudio WAV fallback on iOS/post-TTS.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. Verify sfx.fanfare() behavior in js/core/app-audio-speech.js (WebAudio + HTMLAudio fallback + soundAllowed guard)
{
  let audioPlayed = 0;
  let lastUri = '';
  class MockAudio {
    constructor(uri) { this.uri = uri; this.currentTime = 0; lastUri = uri; }
    play() { audioPlayed++; return Promise.resolve(); }
  }
  const sandbox = {
    window: {},
    Audio: MockAudio,
    Uint8Array,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' },
    speechSynthesis: null,
    console,
    Date
  };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/core/app-audio-speech.js'), sandbox);
  let soundOn = true;
  const mod = sandbox.EigoFlowAudioSpeech.create({
    DATA: { settings: { sound: true, rate: 1.0 } },
    isMutePlayActive: () => !soundOn
  });

  mod.sfx.fanfare();
  assert.equal(audioPlayed, 1, '#86: sfx.fanfare() plays WAV celebratory fanfare on iOS/post-TTS');
  assert.ok(lastUri.startsWith('data:audio/wav;base64,'), '#86: fanfare uses PCM WAV data URI');

  // Immediate duplicate call within 450ms (e.g. from p67LaunchConfetti) must be debounced
  mod.sfx.fanfare();
  assert.equal(audioPlayed, 1, '#86: sfx.fanfare() debounces rapid double-trigger');

  // When muted, must not play
  soundOn = false;
  mod.sfx.fanfare();
  assert.equal(audioPlayed, 1, '#86: sfx.fanfare() respects soundAllowed()');
}

// 2. Verify app-eiken-finish.js & app-kotoba-flow.js call sfx.fanfare() (not bare sfx.ok()) on result/clear transitions
{
  const finishSrc = loadSrc('js/eiken/app-eiken-finish.js');
  const perfectIdx = finishSrc.indexOf("data-p149-band', 'perfect'");
  const passIdx = finishSrc.indexOf("data-p149-band', 'pass'");
  assert.ok(perfectIdx > 0 && passIdx > perfectIdx, '#86: perfect and pass bands exist in app-eiken-finish.js');
  const perfectSlice = finishSrc.slice(perfectIdx, passIdx);
  assert.ok(perfectSlice.includes('sfx.fanfare()'), '#86: 100% perfect result calls sfx.fanfare()');
  assert.ok(perfectSlice.includes('p67LaunchConfetti()'), '#86: 100% perfect result launches confetti');
  const passSlice = finishSrc.slice(passIdx, passIdx + 220);
  assert.ok(passSlice.includes('sfx.fanfare()'), '#86: >=60% pass result calls sfx.fanfare()');

  const kfSrc = loadSrc('js/vocab/app-kotoba-flow.js');
  const kfFinishIdx = kfSrc.indexOf('function finishKotobaFlowStage()');
  const kfSlice = kfSrc.slice(kfFinishIdx, kfFinishIdx + 400);
  assert.ok(kfSlice.includes('sfx.fanfare()'), '#86: vocab stage clear calls sfx.fanfare()');
}

console.log('PASS #86/#47: celebratory result fanfare verified across Eiken finish, vocab clear & iOS fallback');
