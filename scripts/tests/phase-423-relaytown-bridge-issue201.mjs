import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const bridgeSrc = fs.readFileSync('js/core/relaytown-bridge.js', 'utf8');
const fbSrc = fs.readFileSync('js/core/firebase-sync.js', 'utf8');
const htmlSrc = fs.readFileSync('index.html', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');

// 1. Wiring, size cap, zero admin keys, zero alert/confirm
assert.ok(Buffer.byteLength(bridgeSrc, 'utf8') < 81920, 'js/core/relaytown-bridge.js must stay < 80KiB');
assert.ok(htmlSrc.includes('./js/core/relaytown-bridge.js') && swSrc.includes('./js/core/relaytown-bridge.js'), 'index.html & sw.js register relaytown-bridge.js');
assert.ok(fbSrc.includes('getIdToken:'), 'firebase-sync.js exposes read-only getIdToken');
assert.ok(!/\b(alert|confirm)\s*\(/.test(bridgeSrc), 'relaytown-bridge.js must not use alert/confirm');
assert.ok(!/service_account|private_key|firebase-admin/i.test(bridgeSrc), 'relaytown-bridge.js must never contain admin credentials');

// 2. Behavioral sandbox test
function makeSandbox(searchStr) {
  const ls = {};
  const sb = {
    window: null,
    location: { search: searchStr || '' },
    localStorage: {
      getItem: (k) => (k in ls ? ls[k] : null),
      setItem: (k, v) => { ls[k] = String(v); },
      removeItem: (k) => { delete ls[k]; }
    },
    EIGO_FLOW_VERSION: 'v368',
    EigoFlowMasteryLedger: {
      computeGradeLedger: (_ks, g) => ({ eikenCoveragePct: g === '5' ? 40 : (g === '4' ? 12 : 55) })
    },
    Date, Math, Object, Array, Number, String, Set, RegExp, JSON, Promise
  };
  sb.window = sb;
  vm.runInNewContext(bridgeSrc, sb);
  return { api: sb.EigoFlowRelayTownBridge, ls };
}

// Endpoint validation rejects javascript:/http external, accepts https & localhost
const { api } = makeSandbox('?dev=1');
assert.equal(api.isDevMode(), true);
assert.equal(api.validateEndpoint('https://relay.example.com/'), 'https://relay.example.com');
assert.equal(api.validateEndpoint('http://127.0.0.1:8787/'), 'http://127.0.0.1:8787');
assert.equal(api.validateEndpoint('http://evil.example.com'), '');
assert.equal(api.validateEndpoint('javascript:alert(1)'), '');

// Snapshot shape & PII/size minimalism
const nowMs = Date.UTC(2026, 11, 18, 6, 0, 0);
const sampleStore = {
  activeProfileId: 'p1',
  profiles: {
    p1: {
      name: 'Sumire',
      email: 'secret@example.com',
      data: {
        settings: { dailyPrintGoal: 5, silentMode: true },
        stats: { todayCount: 18, streakDays: 9 },
        kumon: {
          targetGrade: '5',
          examDate: '2027-01-15',
          dailyHistory: { '2026-12-18': 18 },
          dailyPrintHistory: { '2026-12-18': 3 },
          eikenSolved: { ev5_1: 1, ev5_2: 2 },
          ekWeak: { ev5_3: 1, ev5_4: 2 },
          weak: { w1: 1 },
          fsrs: {
            ev5_1: { due: nowMs - 1000, stability: 2.5, lapses: 1 },
            ev5_2: { due: nowMs + 86400000, stability: 10, lapses: 0 }
          },
          mistakeLogs: [{ unitId: 'ev5_3', target: 'cat' }, { unitId: 'ev5_3', target: 'cat' }]
        }
      }
    }
  }
};
const snap = api.buildReadOnlySnapshot({ store: sampleStore, nowMs });
assert.equal(snap.schemaVersion, 1);
assert.equal(snap.mode, 'readonly_snapshot');
assert.equal(snap.profile.targetGrade, '5');
assert.equal(snap.profile.examDate, '2027-01-15');
assert.equal(JSON.stringify(snap).includes('secret@example.com'), false, 'snapshot must exclude email PII');
assert.equal(snap.progress.todayPrints, 3);
assert.equal(snap.progress.cumulativeSolved, 2);
assert.equal(snap.progress.gradeCoveragePct['5'], 40);
assert.equal(snap.dueReviews.totalDue, 1);
assert.equal(snap.dueReviews.activeEikenWeakCount, 2);
assert.equal(snap.dueReviews.basicCardWeakCount, 1);
assert.equal(snap.mistakeSummary.totalLogs, 2);
assert.equal(snap.mistakeSummary.uniqueCount, 1);

// Push flow: verifies Bearer ID token, endpoint, throttle, and readonly guard
let captured = null;
const pushOk = await api.pushReadOnlySnapshot({
  endpoint: 'https://relay.example.com',
  store: sampleStore,
  nowMs,
  force: true,
  firebaseSync: { isSignedIn: () => true, getIdToken: async () => 'fake-firebase-id-token' },
  fetchFn: async (url, init) => {
    captured = { url, init };
    return { ok: true, status: 200, json: async () => ({ ok: true, mcpToken: 'issued-token' }) };
  }
});
assert.equal(pushOk.ok, true);
assert.equal(pushOk.mcpTokenIssued, true);
assert.equal(captured.url, 'https://relay.example.com/v1/snapshot');
assert.equal(captured.init.headers.Authorization, 'Bearer fake-firebase-id-token');

// Throttled when called again within 60s without force
const throttled = await api.pushReadOnlySnapshot({
  endpoint: 'https://relay.example.com',
  store: sampleStore,
  nowMs: nowMs + 5000,
  force: false,
  firebaseSync: { isSignedIn: () => true, getIdToken: async () => 'fake-firebase-id-token' },
  fetchFn: async () => { throw new Error('must not call fetch when throttled'); }
});
assert.equal(throttled.ok, false);
assert.equal(throttled.reason, 'throttled');

// Disabled in readonly=1 mode
const ro = makeSandbox('?dev=1&readonly=1');
const roRes = await ro.api.pushReadOnlySnapshot({
  endpoint: 'https://relay.example.com',
  force: true,
  firebaseSync: { isSignedIn: () => true, getIdToken: async () => 'tok' }
});
assert.equal(roRes.ok, false);
assert.equal(roRes.reason, 'readonly_mode');

// Normal learner mode (?dev=1 absent) never mounts dev panel
const learner = makeSandbox('');
assert.equal(learner.api.isDevMode(), false);
assert.equal(learner.api.mountDevSettingsPanel({ getElementById: () => ({ appendChild() {} }) }), false);

console.log('phase-423-relaytown-bridge-issue201 PASS');
