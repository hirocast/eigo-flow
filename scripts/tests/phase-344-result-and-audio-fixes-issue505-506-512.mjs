import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const eikenCoreJs = (fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-core.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/eiken-svg-scenes.js'), 'utf8'));
const eikenStudyJs = (fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-study.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/eiken-answer-recorder.js'), 'utf8'));
const audioSpeechJs = fs.readFileSync(path.join(repoRoot, 'js/core/app-audio-speech.js'), 'utf8');
const kotobaJs = fs.readFileSync(path.join(repoRoot, 'js/vocab/app-kotoba-flow.js'), 'utf8');
const instantSpkJs = fs.readFileSync(path.join(repoRoot, 'js/fluency/instant-speaking.js'), 'utf8');
const coreModalsJs = (fs.readFileSync(path.join(repoRoot, 'js/home/app-core-modals.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/home/core-logic-modal.js'), 'utf8'));
const uxCss = fs.readFileSync(path.join(repoRoot, 'css/ux-polish.css'), 'utf8');

// 1. Version parity >= v291
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version must match');
assert.ok(Number(swVer.slice(1)) >= 291, `Expected >= v291, got ${swVer}`);

// 2. Issue #505: Result screen duplicate button cleanup, resumed idk label & elapsed list parity, unseen gentle time copy
assert.ok(eikenCoreJs.includes('.p141-res-more, .p141-extra-actions'), 'p259RenderResultActions must remove stale .p141-extra-actions before re-rendering');
assert.ok(eikenCoreJs.includes('elapsedList: Array.isArray(ek._p116ElapsedList)'), 'p259SavePartResume must persist elapsedList');
assert.ok(eikenCoreJs.includes('_p116ElapsedList: Array.isArray(snap.elapsedList)'), 'p261ResumePartFromSnapshot must restore elapsedList');
assert.ok(eikenStudyJs.includes('const isFirstSeen505 = !(sm && sm[item.id] > 0)'), 'recordEikenAnswerBase must detect unseen first-time items');
assert.ok(eikenStudyJs.includes('初見クリア！'), 'unseen first-time items must show gentle time copy without target-seconds pressure');
assert.ok(eikenStudyJs.includes('let remainingIdk = Math.max(0, (Number(ekObj.idkCount) || 0)'), 'p310BuildResultMissReviewSection must infer isIdk for resumed missed items');

// 3. Issue #506: iOS HTML5 Audio WAV chime fallback when AudioContext suspended by TTS + CSP media-src
const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
assert.ok(indexHtml.includes("media-src 'self' data: blob:"), 'CSP must allow data:/blob: for HTML5 WAV chime');
assert.ok(audioSpeechJs.includes('buildOkChimeDataUri'), 'app-audio-speech must include WAV PCM chime generator');
assert.ok(audioSpeechJs.includes('playOkHtmlAudio'), 'app-audio-speech must include HTML5 Audio playback fallback');
{
  const played = [];
  class FakeAudio {
    constructor(src) { this.src = src; this.currentTime = 0; }
    play() { played.push(this.src.slice(0, 22)); return Promise.resolve(); }
  }
  class FakeAudioContext {
    constructor() { this.state = 'suspended'; this.currentTime = 0; this.destination = {}; }
    resume() { return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
  }
  const sb = {
    Audio: FakeAudio,
    AudioContext: FakeAudioContext,
    Uint8Array,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' },
    speechSynthesis: { speaking: false, pending: false, cancel() {}, speak() {}, getVoices() { return []; } },
    SpeechSynthesisUtterance: function (t) { this.text = t; },
    setTimeout, clearTimeout, Date, Math, console
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(audioSpeechJs, sb);
  const mod = sb.EigoFlowAudioSpeech.create({
    HAS_TTS: true,
    SpeechRecAPI: null,
    SPEEDS: {},
    KUMON_UNITS: [],
    $: () => null,
    cleanEn: (s) => String(s || ''),
    getGeminiKey: () => '',
    saveData: () => {},
    toast: () => {},
    applySettingsUI: () => {},
    updateDojoAudioBanner: () => {},
    isMutePlayActive: () => false,
    DATA: { settings: { sound: true, audioConsent: true } }
  });
  mod.sfx.ok();
  assert.equal(played.length, 1, 'sfx.ok on iOS/suspended AudioContext must play HTML5 WAV chime');
  assert.equal(played[0], 'data:audio/wav;base64,', 'HTML5 chime must use valid base64 WAV data URI');
}

// 4. Issue #512: Playing-state toggle on vocab, instant speaking, and collocation chips
assert.ok(kotobaJs.includes('toggleKfSpeakBtn') && kotobaJs.includes("btn.classList.add('is-speaking')"), 'KotobaFlow speak buttons must toggle playing state');
assert.ok(instantSpkJs.includes('resetActiveReplayBtn') && instantSpkJs.includes("btn.classList.add('is-speaking')"), 'Instant speaking replay buttons must toggle playing state');
assert.ok(coreModalsJs.includes('p512-colloc-chip') && coreModalsJs.includes("chipBtn.classList.add('is-speaking')"), 'Collocation chips must toggle playing state');
assert.ok(uxCss.includes('button.is-speaking'), 'ux-polish.css must style .is-speaking buttons');

console.log('PASS phase-344-result-and-audio-fixes-issue505-506-512.mjs');
