// 役割: Firebaseログイン済みユーザー向けの軽量・読み取り専用スナップショットをRelayTownへ橋渡しする（Issue #201・?dev=1限定UI・管理者鍵不使用）
(function (global) {
  'use strict';

  var LS_ENDPOINT = 'ef_relaytown_endpoint_v1';
  var LS_LAST_PUSH = 'ef_relaytown_last_push_v1';
  var MIN_PUSH_INTERVAL_MS = 60 * 1000;
  var MAX_DUE_ITEMS = 50;
  var lastPushAttemptMs = 0;

  function isDevMode() {
    try {
      return /[?&]dev=1(?:&|$)/.test(String((global.location && global.location.search) || ''));
    } catch (_) {
      return false;
    }
  }

  function isReadOnly() {
    try {
      if (global.__EIGO_FLOW_READONLY__) return true;
      return /[?&]readonly=1(?:&|$)/.test(String((global.location && global.location.search) || ''));
    } catch (_) {
      return false;
    }
  }

  function safeGet(key, fallback) {
    try {
      var v = global.localStorage && global.localStorage.getItem(key);
      return v == null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    if (isReadOnly()) return false;
    try {
      if (global.localStorage) global.localStorage.setItem(key, String(val));
      return true;
    } catch (_) {
      return false;
    }
  }

  function validateEndpoint(raw) {
    var s = String(raw || '').trim().replace(/\/+$/, '');
    if (!s) return '';
    if (/^https:\/\/[a-zA-Z0-9._-]+(?::\d+)?(?:\/[^\s]*)?$/.test(s)) return s;
    if (/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(?:\/[^\s]*)?$/.test(s)) return s;
    return '';
  }

  function getConfiguredEndpoint(doc) {
    var d = doc || (typeof document !== 'undefined' ? document : null);
    if (d && typeof d.querySelector === 'function') {
      var meta = d.querySelector('meta[name="eigo-flow-relaytown-endpoint"]');
      var mc = meta && meta.getAttribute ? validateEndpoint(meta.getAttribute('content')) : '';
      if (mc) return mc;
    }
    return validateEndpoint(safeGet(LS_ENDPOINT, ''));
  }

  function setConfiguredEndpoint(url) {
    var clean = validateEndpoint(url);
    if (!url || !String(url).trim()) {
      try { if (!isReadOnly() && global.localStorage) global.localStorage.removeItem(LS_ENDPOINT); } catch (_) {}
      return '';
    }
    if (!clean) return null;
    safeSet(LS_ENDPOINT, clean);
    return clean;
  }

  function readStoreFromStorage(storeOverride) {
    if (storeOverride && typeof storeOverride === 'object') return storeOverride;
    try {
      var raw = safeGet('eigo_flow_store_v1', '') || safeGet('eigo_flow_v2', '');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return null;
  }

  function getActiveProfile(store) {
    if (!store || typeof store !== 'object') return { name: '', data: {} };
    if (store.profiles && typeof store.profiles === 'object') {
      var pid = store.activeProfileId || Object.keys(store.profiles)[0];
      var prof = (pid && store.profiles[pid]) || {};
      return { name: String(prof.name || ''), data: prof.data || prof || {} };
    }
    return { name: String(store.name || ''), data: store };
  }

  function localDateStr(nowMs) {
    var d = new Date(typeof nowMs === 'number' ? nowMs : Date.now());
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  // Build lightweight read-only snapshot matching Muse's
  // get_student_profile_and_progress & get_due_srs_reviews needs (no email/PII, no full storeJson).
  function buildReadOnlySnapshot(opts) {
    var o = opts || {};
    var nowMs = typeof o.nowMs === 'number' ? o.nowMs : Date.now();
    var today = localDateStr(nowMs);
    var store = readStoreFromStorage(o.store);
    var active = getActiveProfile(store);
    var data = active.data || {};
    var ks = (data.kumon && typeof data.kumon === 'object') ? data.kumon : {};
    var settings = (data.settings && typeof data.settings === 'object') ? data.settings : {};
    var stats = (data.stats && typeof data.stats === 'object') ? data.stats : {};

    var targetGrade = String(ks.targetGrade || '5');
    var dailyHist = (ks.dailyHistory && typeof ks.dailyHistory === 'object') ? ks.dailyHistory : {};
    var printHist = (ks.dailyPrintHistory && typeof ks.dailyPrintHistory === 'object') ? ks.dailyPrintHistory : {};
    var eikenSolved = (ks.eikenSolved && typeof ks.eikenSolved === 'object') ? ks.eikenSolved : {};
    var ekWeak = (ks.ekWeak && typeof ks.ekWeak === 'object') ? ks.ekWeak : {};
    var basicWeak = (ks.weak && typeof ks.weak === 'object') ? ks.weak : {};
    var fsrs = (ks.fsrs && typeof ks.fsrs === 'object') ? ks.fsrs : {};
    var mistakeLogs = Array.isArray(ks.mistakeLogs) ? ks.mistakeLogs : [];

    var gradeCoverage = {};
    var ledger = global.EigoFlowMasteryLedger;
    ['5', '4', '3'].forEach(function (g) {
      var pct = 0;
      try {
        if (ledger && typeof ledger.computeGradeLedger === 'function') {
          var snap = ledger.computeGradeLedger(ks, g);
          if (snap && typeof snap.eikenCoveragePct === 'number') pct = snap.eikenCoveragePct;
        }
      } catch (_) {}
      gradeCoverage[g] = pct;
    });

    var dueItems = [];
    Object.keys(fsrs).forEach(function (id) {
      var rec = fsrs[id];
      if (!rec || typeof rec !== 'object') return;
      var dueAt = Number(rec.due || rec.dueAt || 0);
      if (dueAt > 0 && dueAt <= nowMs) {
        var gMatch = String(id).match(/^e[vorlw]([345])_|^g([345])_/i);
        dueItems.push({
          id: String(id),
          grade: gMatch ? (gMatch[1] || gMatch[2]) : targetGrade,
          kind: 'fsrs',
          dueAt: dueAt,
          stability: Number(rec.stability || 0),
          lapses: Number(rec.lapses || 0)
        });
      }
    });
    dueItems.sort(function (a, b) { return a.dueAt - b.dueAt; });

    var activeEikenWeakCount = Object.keys(ekWeak).filter(function (k) {
      return (Number(ekWeak[k]) || 0) > 0;
    }).length;
    var basicCardWeakCount = Object.keys(basicWeak).filter(function (k) {
      return (Number(basicWeak[k]) || 0) > 0;
    }).length;

    var uniqueMistakeIds = new Set();
    mistakeLogs.forEach(function (m) {
      if (m && (m.unitId || m.target)) uniqueMistakeIds.add(String(m.unitId || m.target));
    });

    return {
      schemaVersion: 1,
      mode: 'readonly_snapshot',
      generatedAt: new Date(nowMs).toISOString(),
      appVersion: String(global.EIGO_FLOW_VERSION || ''),
      profile: {
        name: active.name || 'Learner',
        targetGrade: targetGrade,
        examDate: String(ks.examDate || settings.examDate || '2027-01-15'),
        dailyPrintGoal: Math.max(1, Number(settings.dailyPrintGoal) || 5),
        silentMode: !!settings.silentMode
      },
      progress: {
        todayDate: today,
        todayPrints: Math.max(0, Number(printHist[today]) || 0),
        todayQuestions: Math.max(0, Number(dailyHist[today]) || Number(stats.todayCount) || 0),
        cumulativeSolved: Object.keys(eikenSolved).filter(function (k) { return (Number(eikenSolved[k]) || 0) > 0; }).length,
        streakDays: Math.max(0, Number(stats.streakDays || ks.streakDays) || 0),
        gradeCoveragePct: gradeCoverage
      },
      dueReviews: {
        totalDue: dueItems.length,
        activeEikenWeakCount: activeEikenWeakCount,
        basicCardWeakCount: basicCardWeakCount,
        items: dueItems.slice(0, MAX_DUE_ITEMS)
      },
      mistakeSummary: {
        totalLogs: mistakeLogs.length,
        uniqueCount: uniqueMistakeIds.size
      }
    };
  }

  async function pushReadOnlySnapshot(opts) {
    var o = opts || {};
    if (isReadOnly()) return { ok: false, reason: 'readonly_mode' };
    var endpoint = validateEndpoint(o.endpoint || getConfiguredEndpoint());
    if (!endpoint) return { ok: false, reason: 'endpoint_not_configured' };

    var fb = o.firebaseSync || global.eigoFlowFirebaseSync;
    if (!fb || typeof fb.isSignedIn !== 'function' || !fb.isSignedIn()) {
      return { ok: false, reason: 'not_signed_in' };
    }
    if (typeof fb.getIdToken !== 'function') {
      return { ok: false, reason: 'id_token_unavailable' };
    }

    var nowMs = typeof o.nowMs === 'number' ? o.nowMs : Date.now();
    if (!o.force && (nowMs - lastPushAttemptMs) < MIN_PUSH_INTERVAL_MS) {
      return { ok: false, reason: 'throttled' };
    }
    lastPushAttemptMs = nowMs;

    var idToken = await fb.getIdToken();
    if (!idToken || typeof idToken !== 'string') {
      return { ok: false, reason: 'empty_id_token' };
    }

    var snapshot = buildReadOnlySnapshot({ store: o.store, nowMs: nowMs });
    var fetchImpl = o.fetchFn || (typeof fetch === 'function' ? fetch : null);
    if (!fetchImpl) return { ok: false, reason: 'fetch_unavailable' };

    try {
      var res = await fetchImpl(endpoint + '/v1/snapshot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + idToken
        },
        body: JSON.stringify(snapshot)
      });
      var resJson = null;
      try { resJson = await res.json(); } catch (_) {}
      if (!res.ok) {
        return { ok: false, status: res.status, reason: 'http_error', body: resJson };
      }
      safeSet(LS_LAST_PUSH, snapshot.generatedAt);
      return {
        ok: true,
        status: res.status,
        pushedAt: snapshot.generatedAt,
        bytes: JSON.stringify(snapshot).length,
        mcpTokenIssued: !!(resJson && resJson.mcpToken),
        body: resJson
      };
    } catch (err) {
      return { ok: false, reason: 'network_error', message: String(err && err.message || err) };
    }
  }

  function mountDevSettingsPanel(doc) {
    var d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || !isDevMode()) return false;
    var host = d.getElementById('settingsAdvancedDetails') || d.getElementById('dlgSettings');
    if (!host || d.getElementById('p201RelayTownDevBox')) return false;

    var box = d.createElement('details');
    box.id = 'p201RelayTownDevBox';
    box.style.cssText = 'margin-top:10px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;';

    var sum = d.createElement('summary');
    sum.style.cssText = 'cursor:pointer;font-weight:800;font-size:0.8rem;color:#334155;';
    sum.textContent = '🌉 RelayTown 読み取り専用ブリッジ（?dev=1）';
    box.appendChild(sum);

    var note = d.createElement('div');
    note.className = 'sub';
    note.style.cssText = 'font-size:0.74rem;margin:6px 0;';
    note.textContent = 'Googleログイン中のFirebase IDトークンで軽量スナップショットのみ送信します（管理者鍵不使用・書き込みなし）。';
    box.appendChild(note);

    var input = d.createElement('input');
    input.id = 'p201RelayEndpointInput';
    input.type = 'url';
    input.placeholder = 'https://relaytown.example.com';
    input.value = getConfiguredEndpoint(d);
    input.style.cssText = 'width:100%;padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px;font-size:0.78rem;margin-bottom:6px;';
    box.appendChild(input);

    var row = d.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';

    var statusEl = d.createElement('div');
    statusEl.id = 'p201RelayStatus';
    statusEl.style.cssText = 'font-size:0.74rem;color:#475569;margin-top:6px;';
    var last = safeGet(LS_LAST_PUSH, '');
    statusEl.textContent = last ? ('最終送信: ' + last) : '未送信';

    var btnSave = d.createElement('button');
    btnSave.type = 'button';
    btnSave.className = 'btn xs soft';
    btnSave.textContent = 'URL保存';
    btnSave.addEventListener('click', function () {
      var saved = setConfiguredEndpoint(input.value);
      statusEl.textContent = saved === null ? '⚠️ HTTPS または localhost のURLを入力してください' : (saved ? '✅ 送信先を保存しました' : '送信先をクリアしました');
    });

    var btnPush = d.createElement('button');
    btnPush.type = 'button';
    btnPush.className = 'btn xs primary';
    btnPush.textContent = '📤 スナップショット送信';
    btnPush.addEventListener('click', async function () {
      statusEl.textContent = '送信中...';
      var r = await pushReadOnlySnapshot({ force: true, endpoint: input.value });
      statusEl.textContent = r.ok
        ? ('✅ 送信完了（' + r.bytes + ' B / ' + r.pushedAt + '）')
        : ('⚠️ 送信スキップ: ' + r.reason);
    });

    row.appendChild(btnSave);
    row.appendChild(btnPush);
    box.appendChild(row);
    box.appendChild(statusEl);
    host.appendChild(box);
    return true;
  }

  function init() {
    if (typeof document === 'undefined') return;
    mountDevSettingsPanel(document);
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('eigo-flow-firebase-synced', function () {
        if (!isDevMode() || isReadOnly()) return;
        if (!getConfiguredEndpoint()) return;
        pushReadOnlySnapshot({ force: false }).catch(function () {});
      });
    }
  }

  global.EigoFlowRelayTownBridge = {
    isDevMode: isDevMode,
    validateEndpoint: validateEndpoint,
    getConfiguredEndpoint: getConfiguredEndpoint,
    setConfiguredEndpoint: setConfiguredEndpoint,
    buildReadOnlySnapshot: buildReadOnlySnapshot,
    pushReadOnlySnapshot: pushReadOnlySnapshot,
    mountDevSettingsPanel: mountDevSettingsPanel
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
