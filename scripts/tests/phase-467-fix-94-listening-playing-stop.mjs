import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const runSrc = fs.readFileSync(new URL('../../js/eiken/app-eiken-run.js', import.meta.url), 'utf8');
const speechSrc = fs.readFileSync(new URL('../../js/core/app-audio-speech.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 411, `version mismatch: sw=${swVer} app=${appVer}`);
assert.ok(speechSrc.includes('音声を再生できませんでした'), 'speech onerror must report error message instead of silent empty string');

const start = runSrc.indexOf('const syncLimitUi = () => {');
const end = runSrc.indexOf('const startPreview10 = () => {', start);
assert.ok(start > 0 && end > start, 'must locate syncLimitUi through btnSlow.onclick');
const snippet = runSrc.slice(start, end);

function runScenario({ officialLimit = false, maxPlays = 2 } = {}) {
  let cb = null;
  let lastRate = null;
  let cancelCount = 0;
  const elB = { textContent: '' };
  const it = { script: 'A: Hello.\nB: Hi there.', audio: ['Hello.', 'Hi there.'] };
  const btnReplay = { disabled: false, textContent: '', onclick: null };
  const btnSlow = { disabled: false, textContent: '', onclick: null };
  const btnFast125 = { disabled: false, onclick: null };
  const btnLimitToggle = { className: '', textContent: '' };
  const btnToggleScript = { hidden: false };
  const modeBadge = { textContent: '', hidden: false };
  const sandbox = {
    officialLimit,
    isPart1: maxPlays === 1,
    maxPlays,
    playCount: 0,
    isSilent: false,
    isPlayingAudio: false,
    helpStage: 0,
    it,
    app: { EK: { answered: false, queue: [it], idx: 0 } },
    btnReplay, btnSlow, btnFast125, btnLimitToggle, btnToggleScript, modeBadge,
    soundAllowed: () => true,
    toast: () => {},
    $: (id) => (id === 'ekSpkLive' ? elB : { textContent: '' }),
    setTimeout: () => 1,
    clearTimeout: () => {},
    speechSynthesis: { cancel: () => { cancelCount++; } },
    speakDialogue: (_src, fn, rate) => { cb = fn; lastRate = rate; },
  };
  vm.runInNewContext(`${snippet}\nthis.sync = syncLimitUi;`, sandbox);
  return { sandbox, btnReplay, btnSlow, elB, fire: (s) => cb && cb(s), getRate: () => lastRate, getCancels: () => cancelCount };
}

// 1) Slow playback shows playing/stop UI and stops cleanly on second click
const s1 = runScenario({ officialLimit: false });
s1.sandbox.sync();
s1.btnSlow.onclick();
assert.equal(s1.getRate(), 0.75, 'btnSlow must route through playOfficialAudio(0.75)');
assert.equal(s1.btnReplay.textContent, '🔊 再生中… ■ 止める');
assert.equal(s1.btnSlow.textContent, '■ 止める');
s1.btnSlow.onclick();
assert.equal(s1.getCancels(), 1, 'clicking btnSlow while playing must stop speechSynthesis');
assert.equal(s1.btnSlow.textContent, '🐢 ゆっくり聞く');
assert.equal(s1.btnReplay.textContent, '🔊 もう一度聞く');

// 2) Official limit 1 play: stop button stays enabled while playing the final allowed play
const s2 = runScenario({ officialLimit: true, maxPlays: 1 });
s2.sandbox.sync();
s2.btnReplay.onclick();
assert.equal(s2.btnReplay.disabled, false, 'btnReplay must remain clickable while playing last allowed play');
assert.equal(s2.btnReplay.textContent, '🔊 再生中… ■ 止める');
s2.fire('🔊 再生完了（もう一度聞くこともできます）');
assert.equal(s2.btnReplay.disabled, true, 'after completion with 0 remaining plays, btnReplay disables');
assert.equal(s2.btnReplay.textContent, '🔇 本番回数終了');

// 3) Speech error message surfaces to #ekSpkLive and resets playing state
const s3 = runScenario({ officialLimit: false });
s3.sandbox.sync();
s3.btnReplay.onclick();
s3.fire('⚠ 音声を再生できませんでした（端末の音声設定を確認するか、「台本を見る」で進めてください）');
assert.equal(s3.btnReplay.textContent, '🔊 もう一度聞く');
assert.ok(s3.elB.textContent.includes('音声を再生できませんでした'), 'error message must be shown in #ekSpkLive');

console.log('phase-467-fix-94-listening-playing-stop PASS (v' + swVer + ')');
