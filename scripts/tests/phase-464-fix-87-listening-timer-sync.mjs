import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const rehSrc = fs.readFileSync(new URL('../../js/eiken/app-exam-rehearsal.js', import.meta.url), 'utf8');
const studySrc = (fs.readFileSync(new URL('../../js/eiken/app-eiken-study.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('../../js/eiken/eiken-answer-recorder.js', import.meta.url), 'utf8'));
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 408, `version mismatch: sw=${swVer} app=${appVer}`);
assert.ok(
  studySrc.includes("item._part === 'listening' && typeof app.EK._p458FrozenElapsedMs === 'number'"),
  'app-eiken-study.js must use _p458FrozenElapsedMs for listening elapsed time'
);

const start = rehSrc.indexOf('function p441MountTargetGauge(');
const end = rehSrc.indexOf("app.wrapFn('loadEikenQuestion'", start);
assert.ok(start > 0 && end > start, 'must locate p441MountTargetGauge');
const fnSrc = rehSrc.slice(start, end);

let nowMs = 10000;
const labels = [];
const makeEl = (tag, attrs, ...children) => {
  const node = {
    tag, attrs, children, isConnected: true,
    classList: { remove: () => {}, add: () => {} },
    style: {},
    textContent: typeof children[0] === 'string' ? children[0] : '',
    addEventListener: () => {}
  };
  if (attrs && attrs.class === 'p441-tg-label') labels.push(node);
  return node;
};

const win = { _p441GaugeTimer: null };
const ek = { kind: 'eiken', reviewMode: false, answered: false, _p98QStartAt: nowMs };
const body = { firstChild: null, insertBefore: () => {}, querySelectorAll: () => [] };

const sandbox = {
  window: win,
  Date: { now: () => nowMs },
  setInterval: () => 1,
  clearInterval: () => {},
  $: () => null,
  el: makeEl,
  soundAllowed: () => true,
  p441StopTargetGauge: () => { win._p441GaugeTimer = null; },
  app: { EK: ek, p98GetStdTimeMs: () => 20000 },
  body
};

vm.runInNewContext(`${fnSrc}\np441MountTargetGauge(body, 'listening');`, sandbox);
assert.equal(labels[0].textContent, '目安 20秒（再生開始で計測）');

// Wait 11s before playing audio (repro #87: 11s pre-play + 10s after-play = 21s total vs 10s audio-to-answer)
nowMs = 21000;
win.p458StartListeningGauge();
assert.equal(ek._p98QStartAt, 21000, 'starting audio must reset _p98QStartAt to audio start');

// Answer 10s after audio start
nowMs = 31000;
win._p458FreezeTargetGauge();
assert.equal(labels[0].textContent, '目安 20秒（解答 10秒）');
assert.equal(ek._p458FrozenElapsedMs, 10000, 'frozen elapsed ms must be 10s (not 21s)');

// Second freeze call 5s later must stay idempotent at 10s
nowMs = 36000;
win._p458FreezeTargetGauge();
assert.equal(ek._p458FrozenElapsedMs, 10000, 'freezeAtAnswer458 must be idempotent');

console.log('phase-464-fix-87-listening-timer-sync PASS (single ruler 10s verified, 21s contradiction eliminated)');
