import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const audioSrc = fs.readFileSync(path.join(repoRoot, 'js/core/app-audio-speech.js'), 'utf8');
const recorderSrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/eiken-answer-recorder.js'), 'utf8');

function createHarness() {
  let nowMs = 1000;
  let nextTimerId = 1;
  const timers = new Map();
  const spoken = [];
  const waveEl = {
    classes: new Set(),
    classList: {
      add(c) { waveEl.classes.add(c); },
      remove(c) { waveEl.classes.delete(c); }
    }
  };
  const voices = [
    { name: 'Samantha', lang: 'en-US', localService: true },
    { name: 'Daniel', lang: 'en-GB', localService: true },
    { name: 'Karen', lang: 'en-AU', localService: true }
  ];
  const synth = {
    speaking: false,
    pending: false,
    cancelCount: 0,
    getVoices() { return voices; },
    cancel() { this.cancelCount++; this.speaking = false; this.pending = false; },
    speak(u) { spoken.push(u); }
  };
  const sb = {
    speechSynthesis: synth,
    SpeechSynthesisUtterance: function (text) { this.text = text; },
    setTimeout(fn, ms) {
      const id = nextTimerId++;
      timers.set(id, { id, fn, at: nowMs + (Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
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
    $: (id) => (id === 'playWave' ? waveEl : null),
    cleanEn: (s) => String(s || '').trim(),
    getGeminiKey: () => '',
    saveData: () => {},
    toast: () => {},
    applySettingsUI: () => {},
    updateDojoAudioBanner: () => {},
    isMutePlayActive: () => false,
    DATA: { settings: { sound: true, speedIdx: 0 } },
    pickEnVoice: () => voices[0]
  });
  function advanceTime(ms) {
    const targetMs = nowMs + ms;
    while (true) {
      const due = Array.from(timers.values()).filter(t => t.at <= targetMs).sort((a, b) => a.at - b.at);
      if (!due.length) break;
      const t = due[0];
      timers.delete(t.id);
      if (t.at > nowMs) nowMs = t.at;
      t.fn();
    }
    nowMs = targetMs;
  }
  return { mod, synth, spoken, waveEl, advanceTime, timers };
}

const EL5_1_LINES = [
  'What time do you eat dinner, Ken?',
  'I usually eat dinner at seven.',
  'Question: What time does Ken eat dinner?'
];

// 1. Sequential A -> B -> Q playback in speakDialogue (never dumps all utterances synchronously)
{
  const { mod, spoken, waveEl, advanceTime } = createHarness();
  const statusLog = [];
  mod.speakDialogue(EL5_1_LINES, (msg) => statusLog.push(msg));

  assert.equal(spoken.length, 1, 'Must speak only Part A initially, not dump B/Q synchronously');
  assert.equal(spoken[0].text, EL5_1_LINES[0]);
  assert.ok(waveEl.classes.has('on'), 'playWave must be active during Part A');

  // Part A starts and ends -> Part B starts after speaker gap
  spoken[0].onstart();
  assert.ok(statusLog[statusLog.length - 1].includes('話者A'));
  spoken[0].onend();
  assert.equal(spoken.length, 1, 'Part B waits briefly for speaker gap');
  advanceTime(360);

  assert.equal(spoken.length, 2, 'Part B must start after Part A finishes');
  assert.equal(spoken[1].text, EL5_1_LINES[1]);
  spoken[1].onstart();
  assert.ok(statusLog[statusLog.length - 1].includes('話者B'));
  spoken[1].onend();
  advanceTime(2050);

  assert.equal(spoken.length, 3, 'Question part must start after Part B finishes');
  assert.equal(spoken[2].text, EL5_1_LINES[2]);
  spoken[2].onstart();
  assert.ok(statusLog[statusLog.length - 1].includes('Question'));
  spoken[2].onend();

  assert.ok(!waveEl.classes.has('on'), 'playWave must turn off after Q completes');
  assert.ok(statusLog[statusLog.length - 1].startsWith('🔊 再生完了'), 'Completion status must fire after Q');
}

// 2. iOS Safari silent-stall watchdog advances to B and Q even if onend never fires
{
  const { mod, synth, spoken, advanceTime } = createHarness();
  const statusLog = [];
  mod.speakDialogue(EL5_1_LINES, (msg) => statusLog.push(msg));
  assert.equal(spoken.length, 1);

  // Simulate iOS Safari dropping onend after Part A while synth is no longer speaking/pending
  synth.speaking = false;
  synth.pending = false;
  advanceTime(8000);
  assert.equal(spoken.length, 2, 'Watchdog must advance from Part A to Part B when onend is dropped');
  assert.equal(spoken[1].text, EL5_1_LINES[1]);

  // Simulate normal onend for B, then dropped onend for Q
  spoken[1].onend();
  advanceTime(2050);
  assert.equal(spoken.length, 3);
  advanceTime(9000);
  assert.ok(statusLog.some(m => m.startsWith('🔊 再生完了')), 'Watchdog must complete Q cleanly when onend is dropped');
}

// 3. stopSpeech cancels sequence and prevents stale onend/watchdog from playing B/Q
{
  const { mod, synth, spoken, waveEl, advanceTime } = createHarness();
  const statusLog = [];
  mod.speakDialogue(EL5_1_LINES, (msg) => statusLog.push(msg));
  assert.equal(spoken.length, 1);

  synth.speaking = true;
  mod.stopSpeech();
  assert.equal(synth.cancelCount, 1);
  assert.ok(!waveEl.classes.has('on'));

  // Stale onend + timer progression must NOT trigger Part B
  spoken[0].onend();
  advanceTime(15000);
  assert.equal(spoken.length, 1, 'stopSpeech must prevent stale Part B/Q playback');
  assert.equal(statusLog.length, 0);
}

// 4. speakNow with multiple lines also chains sequentially via onend
{
  const { mod, spoken, waveEl, advanceTime } = createHarness();
  mod.speakNow(['First sentence.', 'Second sentence.']);
  assert.equal(spoken.length, 1, 'speakNow must queue sequentially rather than dumping all lines');
  assert.equal(spoken[0].text, 'First sentence.');
  spoken[0].onend();
  advanceTime(90);
  assert.equal(spoken.length, 2);
  assert.equal(spoken[1].text, 'Second sentence.');
  spoken[1].onend();
  assert.ok(!waveEl.classes.has('on'));
}

// 5. Explanation replay button in eiken-answer-recorder.js uses app.speakDialogue for listening dialogues and app.stopSpeech on stop
assert.ok(recorderSrc.includes('app.speakDialogue(spkLines'), 'Listening dialogue replay must use app.speakDialogue for A->B->Q sequential playback');
assert.ok(recorderSrc.includes('app.stopSpeech()'), 'Replay stop button must call app.stopSpeech() to cancel sequential queue');

console.log('PASS: phase-559-fix-149-listening-dialogue-sequential-tts');
