import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../js/eiken/app-eiken-run.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 404, `version mismatch: sw=${swVer} app=${appVer}`);

const start = src.indexOf('const syncLimitUi = () => {');
const end = src.indexOf('btnFast125.onclick =', start);
assert.ok(start > 0 && end > start, 'must locate syncLimitUi and btnReplay.onclick');
const snippet = src.slice(start, end);

function runScenario(officialLimit) {
  let cb = null;
  let cancelCount = 0;
  const it = { script: 'A: Hello.\nB: Hi there.', audio: ['Hello.', 'Hi there.'] };
  const btnReplay = { disabled: false, textContent: '', onclick: null };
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
    setTimeout: () => 1,
    clearTimeout: () => {},
    speechSynthesis: { cancel: () => { cancelCount++; } },
    speakDialogue: (_src, fn) => { cb = fn; },
  };
  vm.runInNewContext(`${snippet}\nthis.sync = syncLimitUi;`, sandbox);
  return { sandbox, btnReplay, fire: (s) => cb && cb(s), getCancels: () => cancelCount };
}

// 1) Practice mode: idle -> click play -> playing -> finish message -> replay
const s1 = runScenario(false);
s1.sandbox.sync();
assert.equal(s1.btnReplay.textContent, '🔊 音声を聞く');
s1.btnReplay.onclick();
assert.equal(s1.btnReplay.textContent, '🔊 再生中… ■ 止める', 'clicking play must immediately show playing + stop label');
s1.fire('👩 話者A（女性役）発話中...');
assert.equal(s1.btnReplay.textContent, '🔊 再生中… ■ 止める');
s1.fire('🔊 再生完了（もう一度聞くこともできます）');
assert.equal(s1.btnReplay.textContent, '🔊 もう一度聞く', 'completion message must reset playing state to replay label');

// 2) Clicking while playing stops speech and returns to replay label
s1.btnReplay.onclick();
assert.equal(s1.btnReplay.textContent, '🔊 再生中… ■ 止める');
s1.btnReplay.onclick();
assert.equal(s1.getCancels(), 1, 'clicking while playing must cancel speechSynthesis');
assert.equal(s1.btnReplay.textContent, '🔊 もう一度聞く');

// 3) Official limit ON preserves remaining count transition
const s2 = runScenario(true);
s2.sandbox.sync();
assert.equal(s2.btnReplay.textContent, '🔊 音声を聞く（残り2回）');
s2.btnReplay.onclick();
assert.equal(s2.btnReplay.textContent, '🔊 再生中… ■ 止める');
s2.fire('🔊 再生完了（もう一度聞くこともできます）');
assert.equal(s2.btnReplay.textContent, '🔊 もう一度聞く（残り1回）');

console.log('phase-460-fix-81 PASS (playing/stop label, completion reset, and limit remaining verified)');
