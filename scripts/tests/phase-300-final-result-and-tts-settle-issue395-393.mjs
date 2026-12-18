import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

// 1. #395: Final question explanation always shows 結果を見る → and transitions directly to finishEikenSession
{
  const studySrc = (fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-study.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/eiken-answer-recorder.js'), 'utf8'));
  const runSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-run.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-finish.js'), 'utf8');
  const coreSrc = (fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-core.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/eiken-svg-scenes.js'), 'utf8'));

  assert.equal(studySrc.includes('問を即リベンジ（100点にする）'), false, 'Final question button must not force 即リベンジ（100点にする）');
  assert.ok(studySrc.includes("結果を見る（${p322Cur}/${p322Tot}問） →"), 'Final question button must show 結果を見る with progress');
  assert.ok(runSrc.includes('if (app.EK.idx + 1 < app.EK.queue.length) { app.EK.idx++; app.loadEikenQuestion(); }\n          else app.finishEikenSession();'), 'btnEkNext must go directly to finishEikenSession on final question');
  assert.ok(coreSrc.includes('問だけリベンジする'), 'Result screen must offer revenge button');
  assert.ok(coreSrc.includes('即時100点リベンジ'), 'Result screen startRevenge must carry 即時100点リベンジ label');
}

// 2. #393: All Web Audio SFX (ok, ng, tap, nudge, fanfare) delay immediate TTS so iOS audio session does not clip/click
{
  const speechSrc = fs.readFileSync(path.join(repoRoot, 'js/core/app-audio-speech.js'), 'utf8');
  const spoken = [];
  const timers = [];
  const sb = {
    window: null,
    globalThis: null,
    console,
    Date,
    Math,
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout: () => {},
    AudioContext: class FakeAC {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      createOscillator() { return { type: 'sine', frequency: { setValueAtTime() {} }, connect() {}, start() {}, stop() {} }; }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    },
    SpeechSynthesisUtterance: class FakeUtt { constructor(t) { this.text = t; } },
    speechSynthesis: {
      cancel() {},
      speak(u) { spoken.push(u.text); },
      getVoices() { return [{ lang: 'en-US', name: 'Samantha', localService: true }]; }
    }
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
    cleanEn: (s) => String(s || '').trim(),
    getGeminiKey: () => '',
    saveData() {},
    toast() {},
    applySettingsUI() {},
    updateDojoAudioBanner() {},
    isMutePlayActive: () => false,
    DATA: { settings: { sound: true, speedIdx: 0 } },
    pickEnVoice: () => ({ lang: 'en-US', name: 'Samantha' })
  });

  // Wrong answer SFX (ng) followed by speakNow must NOT speak synchronously
  spoken.length = 0;
  timers.length = 0;
  mod.sfx.ng();
  mod.speakNow('My mother told me to clean my room.');
  assert.equal(spoken.length, 0, 'speakNow after sfx.ng must wait for SFX settle');
  assert.ok(timers.length === 1 && timers[0].ms >= 200, `Expected settle delay >= 200ms after sfx.ng, got ${timers[0]?.ms}`);
  timers[0].fn();
  assert.deepEqual(spoken, ['My mother told me to clean my room.']);

  // Tap SFX followed by speakNow must also wait
  spoken.length = 0;
  timers.length = 0;
  mod.sfx.tap();
  mod.speakNow('Hello world.');
  assert.equal(spoken.length, 0, 'speakNow after sfx.tap must wait for SFX settle');
  assert.ok(timers.length === 1 && timers[0].ms >= 150, `Expected settle delay >= 150ms after sfx.tap, got ${timers[0]?.ms}`);
  timers[0].fn();
  assert.deepEqual(spoken, ['Hello world.']);
}

console.log('PASS phase-300-final-result-and-tts-settle-issue395-393.mjs');
