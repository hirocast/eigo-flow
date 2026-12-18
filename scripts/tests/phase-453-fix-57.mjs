import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../js/eiken/app-eiken-run.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 397, `version mismatch: sw=${swVer} app=${appVer}`);

assert.ok(src.includes('else playOfficialAudio(undefined, true);'), 'autoplay must pass isAutoPlay=true');
assert.ok(src.includes("modeBadge.textContent = '練習モード（回数制限なし）';"), 'practice mode badge must clarify unlimited plays');

// Extract syncLimitUi and playOfficialAudio directly from source and execute behaviorally
const start = src.indexOf('const syncLimitUi = () => {');
const end = src.indexOf('btnReplay.onclick =', start);
assert.ok(start > 0 && end > start, 'must locate syncLimitUi and playOfficialAudio');
const snippet = src.slice(start, end);

function runScenario(officialLimit) {
  let cb = null;
  const it = { script: 'A: Hi\nB: Hello', audio: ['Hi', 'Hello'] };
  const btnReplay = { disabled: false, textContent: '' };
  const btnSlow = { disabled: false };
  const btnFast125 = { disabled: false };
  const btnLimitToggle = { className: '', textContent: '' };
  const btnToggleScript = { hidden: false };
  const modeBadge = { textContent: '', hidden: false };
  const sandbox = {
    officialLimit,
    isPart1: false,
    maxPlays: 2,
    playCount: 0,
    isSilent: false,
    isPlayingAudio: false,
    helpStage: 0,
    it,
    app: { EK: { answered: false, queue: [it], idx: 0 } },
    btnReplay, btnSlow, btnFast125, btnLimitToggle, btnToggleScript, modeBadge,
    soundAllowed: () => true,
    toast: () => {},
    $: () => ({ textContent: '' }),
    speakDialogue: (_src, fn) => { cb = fn; },
  };
  vm.runInNewContext(`${snippet}\nthis.sync = syncLimitUi; this.play = playOfficialAudio; this.getCount = () => playCount; this.fire = (s) => cb && cb(s);`, sandbox);
  return { sandbox, btnReplay, modeBadge, fire: (s) => cb && cb(s) };
}

// Scenario 1: Practice mode, blocked/silent autoplay must NOT increment playCount or say もう一度聞く
const s1 = runScenario(false);
s1.sandbox.sync();
assert.equal(s1.btnReplay.textContent, '🔊 音声を聞く');
assert.equal(s1.modeBadge.textContent, '練習モード（回数制限なし）');
s1.sandbox.play(undefined, true);
assert.equal(s1.sandbox.getCount(), 0, 'blocked autoplay must keep playCount at 0');
s1.fire('');
assert.equal(s1.btnReplay.textContent, '🔊 音声を聞く', 'silent autoplay end must keep 音声を聞く');

// Scenario 2: Practice mode, real autoplay increments playCount once speaking starts
s1.sandbox.play(undefined, true);
s1.fire('playing');
assert.equal(s1.sandbox.getCount(), 1, 'started autoplay increments playCount to 1');
assert.equal(s1.btnReplay.textContent, '🔊 再生中… ■ 止める');
s1.fire('');
assert.equal(s1.btnReplay.textContent, '🔊 もう一度聞く');

// Scenario 3: Official limit ON shows remaining count clearly
const s2 = runScenario(true);
s2.sandbox.sync();
assert.equal(s2.btnReplay.textContent, '🔊 音声を聞く（残り2回）');
s2.sandbox.play(undefined, false);
s2.fire('');
assert.equal(s2.btnReplay.textContent, '🔊 もう一度聞く（残り1回）');
s2.sandbox.play(undefined, false);
s2.fire('');
assert.equal(s2.btnReplay.textContent, '🔇 本番回数終了');

console.log('phase-453-fix-57 PASS (listening replay label + autoplay count + limit badge verified)');
