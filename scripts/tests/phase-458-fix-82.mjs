import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const rehSrc = fs.readFileSync(new URL('../../js/eiken/app-exam-rehearsal.js', import.meta.url), 'utf8');
const runSrc = fs.readFileSync(new URL('../../js/eiken/app-eiken-run.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 402, `version mismatch: sw=${swVer} app=${appVer}`);

const start = rehSrc.indexOf('function p441MountTargetGauge(body, part)');
const end = rehSrc.indexOf("app.wrapFn('loadEikenQuestion'", start);
assert.ok(start > 0 && end > start, 'must locate p441MountTargetGauge');
const fnSrc = rehSrc.slice(start, end);

function runMount(part) {
  let intervals = 0;
  let cleared = 0;
  let now = 100000;
  const created = [];
  const el = (tag, attrs, ...kids) => {
    const node = {
      tag, attrs: attrs || {}, children: kids,
      textContent: typeof kids[0] === 'string' ? kids[0] : '',
      style: { width: '' },
      isConnected: true,
      classList: { add() {}, remove() {} },
    };
    created.push(node);
    return node;
  };
  const body = { firstChild: null, insertBefore() {}, querySelectorAll: () => [] };
  const win = {};
  const sandbox = {
    window: win,
    app: { EK: { kind: 'part', reviewMode: false, answered: false, _p98QStartAt: now } },
    $: () => null,
    el,
    soundAllowed: () => true,
    p441StopTargetGauge: () => { if (win._p441GaugeTimer) { cleared++; win._p441GaugeTimer = null; } },
    setInterval: (fn) => { intervals++; return { fn }; },
    clearInterval: () => { cleared++; },
    Date: { now: () => now },
  };
  vm.runInNewContext(`${fnSrc}\nthis.mount = p441MountTargetGauge;`, sandbox);
  sandbox.mount(body, part);
  const label = created.find(n => n.attrs && n.attrs.class === 'p441-tg-label');
  return { win, label, getIntervals: () => intervals, getCleared: () => cleared, advance: (ms) => { now += ms; } };
}

// 1) Listening: timer MUST NOT start before audio playback starts
const lis = runMount('listening');
assert.equal(lis.getIntervals(), 0, 'listening timer must not start before playback');
assert.equal(lis.label.textContent, '目安 20秒（再生開始で計測）');
assert.equal(typeof lis.win.p458StartListeningGauge, 'function');

// Trigger playback start -> timer starts
lis.win.p458StartListeningGauge();
assert.equal(lis.getIntervals(), 1, 'listening timer must start on playback');
assert.equal(lis.label.textContent, '目安 20秒（残り 20秒）');

// Freeze at answer -> timer stops and label freezes elapsed seconds
lis.advance(4000);
lis.win._p458FreezeTargetGauge();
assert.equal(lis.getCleared(), 1, 'timer must stop at answer');
assert.equal(lis.label.textContent, '目安 20秒（解答 4秒）');

// 2) Order: timer starts immediately and stops cleanly on answer freeze
const ord = runMount('order');
assert.equal(ord.getIntervals(), 1, 'order timer starts when question is ready');
ord.advance(5000);
ord.win._p458FreezeTargetGauge();
assert.equal(ord.getCleared(), 1, 'order timer must stop at answer');
assert.equal(ord.label.textContent, '目安 20秒（解答 5秒）');

// 3) Guarded hook in app-eiken-run.js and recordEikenAnswer wrapper in app-exam-rehearsal.js
assert.ok(runSrc.includes("typeof window.p458StartListeningGauge === 'function'"), 'app-eiken-run.js must guard p458StartListeningGauge');
const studySrc = (fs.readFileSync(new URL('../../js/eiken/app-eiken-study.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('../../js/eiken/eiken-answer-recorder.js', import.meta.url), 'utf8'));
assert.ok(studySrc.includes("typeof window._p458FreezeTargetGauge === 'function'"), 'app-eiken-study.js must freeze gauge on recordEikenAnswerBase');

console.log('phase-458-fix-82 PASS (listening deferred start + answer freeze verified)');
