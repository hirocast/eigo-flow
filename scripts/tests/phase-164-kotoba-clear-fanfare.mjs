import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const suitePath = path.join(root, 'js', 'kumon/kumon-drill-suite.js');
const suiteSrc = fs.readFileSync(suitePath, 'utf8');

// 1. File size & source invariants
const sizeKB = Buffer.byteLength(suiteSrc, 'utf8') / 1024;
assert.ok(sizeKB < 80, `js/kumon/kumon-drill-suite.js should stay under 80 KB (got ${sizeKB.toFixed(1)} KB)`);
assert.ok(suiteSrc.includes('clearFanfare: function'), 'createPhase145TactileAudio must define clearFanfare');
assert.ok(suiteSrc.includes("doc.getElementById('kfClear')"), 'installPhase145KotobaUxFixes must observe #kfClear');

// 2. Build lightweight mock DOM & Web Audio context to test #kfClear transition behavior
function makeSandbox(silent) {
  const scheduledOscs = [];
  class MockAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 1.0;
      this.destination = {};
    }
    resume() { this.state = 'running'; }
    createOscillator() {
      const osc = {
        type: 'sine',
        freq: null,
        startedAt: null,
        stoppedAt: null,
        frequency: {
          setValueAtTime(v) { osc.freq = v; },
          exponentialRampToValueAtTime() {}
        },
        connect() {},
        start(t) { osc.startedAt = t; scheduledOscs.push(osc); },
        stop(t) { osc.stoppedAt = t; }
      };
      return osc;
    }
    createGain() {
      return {
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}
      };
    }
  }

  const observers = [];
  class MockMutationObserver {
    constructor(cb) { this.cb = cb; }
    observe(target, opts) { observers.push({ target, opts, cb: this.cb }); }
  }

  const elements = {
    viewKotobaFlow: { addEventListener() {} },
    kfClear: { hidden: true },
    kfClearMsg: { textContent: '最大コンボ 6 連続！次は Lv.2 へステップアップしよう！' }
  };

  const mockDoc = {
    head: null,
    getElementById(id) { return elements[id] || null; }
  };

  const sandbox = {
    window: null,
    globalThis: null,
    AudioContext: MockAudioContext,
    MutationObserver: MockMutationObserver,
    localStorage: {
      getItem(k) { return k === 'eigo_flow_silent_mode' ? (silent ? '1' : '0') : null; }
    },
    Date,
    Math,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(suiteSrc, sandbox, { filename: 'js/kumon/kumon-drill-suite.js' });
  return { sandbox, mockDoc, elements, observers, scheduledOscs };
}

// 3. Voice mode: #kfClear hidden -> visible triggers multi-note ascending fanfare
{
  const { sandbox, mockDoc, elements, observers, scheduledOscs } = makeSandbox(false);
  sandbox.EigoFlowKumonSuite.installPhase145KotobaUxFixes(mockDoc, sandbox);
  const clearObs = observers.find(o => o.target === elements.kfClear);
  assert.ok(clearObs, '#kfClear MutationObserver must be registered');

  // Transition hidden -> visible
  elements.kfClear.hidden = false;
  clearObs.cb();
  assert.ok(scheduledOscs.length >= 5, `Normal clear fanfare should schedule >=5 notes, got ${scheduledOscs.length}`);
  assert.ok(scheduledOscs[0].freq < scheduledOscs[3].freq, 'Fanfare melody must ascend in pitch');

  // Re-triggering mutation while already visible must NOT double-play
  const beforeCount = scheduledOscs.length;
  clearObs.cb();
  assert.equal(scheduledOscs.length, beforeCount, 'Must not re-play fanfare while #kfClear remains visible');

  // Grand Master Lv.5 fanfare directly
  const audio = sandbox.EigoFlowKumonSuite.createPhase145TactileAudio(sandbox);
  const played = audio.clearFanfare(true);
  assert.equal(played, true, 'Grand Master fanfare should play in voice mode');
  assert.ok(scheduledOscs.length >= beforeCount + 6, 'Grand Master fanfare should schedule 6 celebratory notes');
}

// 4. Silent mode: #kfClear transition must NOT play audio
{
  const { sandbox, mockDoc, elements, observers, scheduledOscs } = makeSandbox(true);
  sandbox.EigoFlowKumonSuite.installPhase145KotobaUxFixes(mockDoc, sandbox);
  const clearObs = observers.find(o => o.target === elements.kfClear);
  elements.kfClear.hidden = false;
  clearObs.cb();
  assert.equal(scheduledOscs.length, 0, 'Silent mode must not schedule any fanfare audio');
}

console.log('phase-164-kotoba-clear-fanfare: PASS');
