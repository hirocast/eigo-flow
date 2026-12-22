import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const src = fs.readFileSync(new URL('../../js/core/app-audio-speech.js', import.meta.url), 'utf8');

function runCase(lines) {
  const utterances = [];
  const gaps = [];
  const statuses = [];
  let timerId = 1;
  const timers = new Map();
  let now = 0;

  const sandbox = {
    window: {
      speechSynthesis: {
        getVoices: () => [
          { name: 'Samantha', lang: 'en-US' },
          { name: 'Daniel', lang: 'en-US' },
          { name: 'Alex', lang: 'en-US' }
        ],
        speak(u) {
          utterances.push({ text: u.text, voice: u.voice && u.voice.name, pitch: u.pitch, startAt: now });
          if (typeof u.onstart === 'function') u.onstart();
          if (typeof u.onend === 'function') {
            sandbox.setTimeout(() => u.onend(), 10);
          }
        },
        cancel() {}
      },
      SpeechSynthesisUtterance: class {
        constructor(t) { this.text = t; this.pitch = 1; this.rate = 1; }
      }
    },
    setTimeout(fn, ms) {
      const id = timerId++;
      timers.set(id, { fn, at: now + (Number(ms) || 0), ms: Number(ms) || 0 });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    Date: { now: () => now },
    console
  };
  sandbox.window.window = sandbox.window;
  sandbox.speechSynthesis = sandbox.window.speechSynthesis;
  sandbox.SpeechSynthesisUtterance = sandbox.window.SpeechSynthesisUtterance;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(src, sandbox);

  const mod = sandbox.window.EigoFlowAudioSpeech.create({
    HAS_TTS: true,
    SPEEDS: [0.7, 0.85, 1.0, 1.15],
    DATA: { settings: { speedIdx: 2, sound: true } },
    soundAllowed: () => true,
    isMutePlayActive: () => false,
    cleanEn: (s) => String(s || '').trim(),
    pickEnVoice: () => ({ name: 'Samantha', lang: 'en-US' }),
    $: () => null,
    el: () => ({}),
    toast: () => {}
  });

  mod.speakDialogue(lines, (s) => statuses.push(s));

  let guard = 0;
  while (timers.size > 0 && guard++ < 200) {
    const entries = [...timers.entries()].sort((a, b) => a[1].at - b[1].at);
    const [id, t] = entries[0];
    timers.delete(id);
    if (t.ms >= 100) gaps.push(t.ms);
    now = t.at;
    t.fn();
  }
  return { utterances, statuses, gaps };
}

// 1. Lisa addressed in line A -> A=male, B=female
const rLisa = runCase([
  'Do you have a brother, Lisa?',
  'No, I have two sisters.',
  'Question: How many sisters does Lisa have?'
]);
assert.equal(rLisa.utterances.length, 3, 'all 3 lines should be spoken');
assert.equal(rLisa.utterances[0].voice, 'Daniel', 'Speaker A addressing Lisa should use male voice');
assert.equal(rLisa.utterances[1].voice, 'Samantha', 'Speaker B (Lisa) should use female voice');
assert.ok(rLisa.utterances[0].pitch < 1, 'male pitch should be lowered');
assert.ok(rLisa.utterances[1].pitch > 1, 'female pitch should be raised');
assert.ok(rLisa.statuses.some(s => s.includes('話者A（男性役）')), 'status should label A as male');
assert.ok(rLisa.statuses.some(s => s.includes('話者B（女性役）')), 'status should label B as female');

// 2. ~2s pause before Question: and natural ~350ms turn gap between A and B
assert.ok(rLisa.gaps.includes(2000), `should pause 2000ms before Question: (got gaps=${JSON.stringify(rLisa.gaps)})`);
assert.ok(rLisa.gaps.includes(350), `should pause 350ms between A and B (got gaps=${JSON.stringify(rLisa.gaps)})`);

// 3. Short completion status to prevent wrapping & choice shift
assert.equal(rLisa.statuses[rLisa.statuses.length - 1], '🔊 再生完了', 'completion status should stay concise');

// 4. Ken addressed in line A -> A=female, B=male
const rKen = runCase([
  'Do you play soccer, Ken?',
  'Yes, every Sunday.',
  'Question: When does Ken play soccer?'
]);
assert.equal(rKen.utterances[0].voice, 'Samantha', 'Speaker A addressing Ken should use female voice');
assert.equal(rKen.utterances[1].voice, 'Daniel', 'Speaker B (Ken) should use male voice');

console.log('PASS phase-641-dialogue-gender-and-q-pause');
