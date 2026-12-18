/* ============================================================================
 * Eigo Flow — Phase 80: Firebase Google Sign-In + Firestore Two-Way Save Sync
 * - Zero-config for end users once DEFAULT_FIREBASE_CONFIG is populated
 *   (or paste firebaseConfig JSON once in Settings).
 * - 100% offline-safe: lazy-loads Firebase SDK only when configured & online.
 * - Never blocks boot or throws unhandled errors when offline/unconfigured.
 * ============================================================================ */
(() => {
  'use strict';

  const LS_FB_CFG = 'eigo_flow_firebase_config';
  const LS_FB_AT = 'eigo_flow_firebase_save_at';
  const LS_FB_LAST = 'eigo_flow_firebase_last_sync';
  const FB_SDK_VER = '10.14.1';

  // Safe to commit to public repo once Firestore Security Rules are enabled.
  const DEFAULT_FIREBASE_CONFIG = {
    apiKey: 'AIzaSyDnxjiMiDnxAtwBq5CEcTwFK4k9c17dG4c',
    authDomain: 'hirocast.firebaseapp.com',
    projectId: 'hirocast',
    storageBucket: 'hirocast.firebasestorage.app',
    messagingSenderId: '13555640705',
    appId: '1:13555640705:web:cc3402af84ab0035826080',
    measurementId: 'G-Y119TJ3MVY'
  };

  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;
  let sdkPromise = null;
  let currentUser = null;
  let saveTimer = null;
  let lastPullMs = 0;
  let syncing = false;

  function safeGet(k, fallback) {
    try { return localStorage.getItem(k) || fallback; } catch (_) { return fallback; }
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, v); } catch (_) {}
  }
  function safeDel(k) {
    try { localStorage.removeItem(k); } catch (_) {}
  }

  function localDateTimeStr(d) {
    const dt = d instanceof Date ? d : new Date();
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    const ss = String(dt.getSeconds()).padStart(2, '0');
    return `${y}-${m}-${day} ${hh}:${mm}:${ss}`;
  }

  function getConfig() {
    if (DEFAULT_FIREBASE_CONFIG && DEFAULT_FIREBASE_CONFIG.apiKey && DEFAULT_FIREBASE_CONFIG.projectId) {
      return DEFAULT_FIREBASE_CONFIG;
    }
    try {
      const raw = safeGet(LS_FB_CFG, '');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.apiKey && parsed.projectId) return parsed;
    } catch (_) {}
    return null;
  }

  function calcStoreProgressScore(store) {
    try {
      if (!store || !store.profiles) return 0;
      let score = 0;
      Object.values(store.profiles).forEach((p) => {
        if (!p) return;
        const ks = p.kumon || {};
        score += Object.keys(ks.eikenSolved || {}).length * 3;
        score += Object.keys(ks.passed || {}).length * 5;
        score += Object.keys(ks.kfArts || {}).length * 3;
        score += Object.keys(ks.dailyHistory || {}).length * 2;
        score += (Array.isArray(ks.audioModeSessions) ? ks.audioModeSessions.length : 0) * 4;
        score += Object.keys(p.missions || {}).length * 2;
        if (p.stats) score += Math.min(50, Math.floor((p.stats.totalChars || 0) / 20));
      });
      return score;
    } catch (_) {
      return 0;
    }
  }

  function notifyToast(msg) {
    try {
      if (typeof window.eigoFlowToast === 'function') window.eigoFlowToast(msg);
    } catch (_) {}
  }

  function updateUI(statusMsg, tone) {
    const statusEl = document.getElementById('fbSyncStatus');
    const loginBtn = document.getElementById('btnFbSignIn');
    const logoutBtn = document.getElementById('btnFbSignOut');
    const syncBtn = document.getElementById('btnFbSyncNow');
    const pushBtn = document.getElementById('btnFbForcePush');
    const pullBtn = document.getElementById('btnFbForcePull');
    const homeBtn = document.getElementById('btnHomeFbSync');
    const cfg = getConfig();

    if (statusEl && statusMsg !== undefined) {
      statusEl.textContent = statusMsg;
      if (tone === 'success') {
        statusEl.style.color = '#047857';
        statusEl.style.background = '#d1fae5';
        statusEl.style.padding = '3px 8px';
        statusEl.style.borderRadius = '6px';
        statusEl.style.display = 'inline-block';
      } else if (tone === 'error') {
        statusEl.style.color = '#b91c1c';
        statusEl.style.background = '#fee2e2';
        statusEl.style.padding = '3px 8px';
        statusEl.style.borderRadius = '6px';
        statusEl.style.display = 'inline-block';
      } else {
        statusEl.style.color = '';
        statusEl.style.background = '';
        statusEl.style.padding = '';
        statusEl.style.borderRadius = '';
        statusEl.style.display = '';
      }
    }
    if (loginBtn) {
      loginBtn.hidden = !!currentUser;
      loginBtn.disabled = !cfg;
    }
    if (logoutBtn) logoutBtn.hidden = !currentUser;
    if (syncBtn) syncBtn.hidden = !currentUser;
    if (pushBtn) pushBtn.hidden = !currentUser;
    if (pullBtn) pullBtn.hidden = !currentUser;

    if (homeBtn) {
      if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) {
        homeBtn.disabled = true;
        homeBtn.title = '確認モードのため同期は無効です';
        homeBtn.textContent = '🔒 Google同期（確認モードでは無効）';
      } else if (!cfg) {
        homeBtn.textContent = '🔑 Google同期(設定)';
      } else if (currentUser) {
        const name = currentUser.displayName || currentUser.email || 'Google';
        homeBtn.textContent = `☁️ ${String(name).slice(0, 12)} 同期中`;
      } else {
        homeBtn.textContent = '🔑 Googleで同期';
      }
    }
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  async function ensureFirebaseReady() {
    const cfg = getConfig();
    if (!cfg) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    if (fbAuth && fbDb) return true;

    if (!sdkPromise) {
      sdkPromise = (async () => {
        if (!window.firebase) {
          const base = `https://www.gstatic.com/firebasejs/${FB_SDK_VER}`;
          await loadScript(`${base}/firebase-app-compat.js`);
          await loadScript(`${base}/firebase-auth-compat.js`);
          await loadScript(`${base}/firebase-firestore-compat.js`);
        }
        if (!window.firebase) throw new Error('Firebase SDK unavailable');
        fbApp = window.firebase.apps && window.firebase.apps.length
          ? window.firebase.app()
          : window.firebase.initializeApp(cfg);
        fbAuth = window.firebase.auth();
        fbDb = window.firebase.firestore();
        try {
          await fbAuth.setPersistence(window.firebase.auth.Auth.Persistence.LOCAL);
        } catch (_) {}
        try {
          const redir = await fbAuth.getRedirectResult();
          if (redir && redir.user) currentUser = redir.user;
        } catch (redirErr) {
          updateUI(`⚠️ リダイレクト認証エラー: ${redirErr && redirErr.message ? redirErr.message : '失敗'}`);
        }

        fbAuth.onAuthStateChanged((user) => {
          currentUser = user || null;
          if (currentUser) {
            const label = currentUser.email || currentUser.displayName || 'Googleユーザー';
            const last = safeGet(LS_FB_LAST, '');
            updateUI(last ? `✅ ログイン中：${label}（最終同期：${last}）` : `✅ ログイン中：${label}`);
            syncTwoWay('auth_state', true);
          } else {
            updateUI('未ログイン（「Googleでログイン」を押すとPC・スマホ同期がONになります）');
          }
        });
        return true;
      })().catch((err) => {
        sdkPromise = null;
        updateUI(`⚠️ Firebase初期化エラー: ${err && err.message ? err.message : '接続失敗'}`);
        return false;
      });
    }
    return await sdkPromise;
  }

  async function fetchServerDoc(docRef) {
    try {
      return await docRef.get({ source: 'server' });
    } catch (_) {
      return await docRef.get();
    }
  }

  async function syncTwoWay(triggerLabel, forceNow, modeOverride) {
    if (!currentUser || !fbDb) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      updateUI('📴 オフライン中：オンライン復帰時に自動同期します', 'error');
      return false;
    }
    if (typeof window.getEigoFlowStoreState !== 'function' || typeof window.applyRemoteEigoFlowStore !== 'function') {
      return false;
    }
    const now = Date.now();
    if (!forceNow && (syncing || (now - lastPullMs < 15000))) return false;
    if (forceNow && syncing) {
      for (let i = 0; i < 30 && syncing; i++) {
        await new Promise((r) => setTimeout(r, 100));
      }
      if (syncing) return false;
    }

    syncing = true;
    const isManual = triggerLabel === 'manual_push' || triggerLabel === 'manual_pull' || triggerLabel === 'manual_sync';
    try {
      lastPullMs = Date.now();
      const docRef = fbDb.collection('users').doc(currentUser.uid).collection('saves').doc('eigo_flow');
      const snap = await fetchServerDoc(docRef);
      const remoteData = snap.exists ? snap.data() : null;
      const remoteAt = remoteData ? (Number(remoteData.updatedAt) || 0) : 0;
      const remoteStore = (remoteData && remoteData.storeJson) ? JSON.parse(remoteData.storeJson) : null;
      const remoteScore = calcStoreProgressScore(remoteStore);

      const localState = window.getEigoFlowStoreState();
      const localAt = Math.max(Number(localState.updatedAt) || 0, Number(safeGet(LS_FB_AT, '0')) || 0);
      const localScore = calcStoreProgressScore(localState.store);

      const shouldPull = modeOverride === 'pull'
        || (modeOverride !== 'push' && remoteStore && (
          (localScore === 0 && remoteScore > 0)
          || (remoteAt > localAt + 1000 && (remoteScore > 0 || localScore === 0))
        ));

      if (shouldPull && remoteStore) {
        safeSet(LS_FB_AT, String(remoteAt || Date.now()));
        window.applyRemoteEigoFlowStore(remoteStore);
        const nowStr = localDateTimeStr(new Date());
        safeSet(LS_FB_LAST, nowStr);
        try { if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('eigo-flow-firebase-synced', { detail: { trigger: triggerLabel } })); } catch (_) {}
        updateUI(`☁️ クラウドの最新データを反映済み（学習量:${remoteScore} / ${nowStr}）`, 'success');
        if (isManual) notifyToast(`⬇️ クラウドから読み込みました！（学習量:${remoteScore}）`);
        return true;
      }

      const shouldPush = modeOverride === 'push'
        || (localState.store && (
          !snap.exists
          || (localScore > 0 && remoteScore === 0)
          || (localAt > remoteAt + 1000 && localScore >= 0)
        ));

      if (shouldPush && localState.store) {
        const pushAt = Math.max(localAt, Date.now());
        await docRef.set({
          schema: 1,
          updatedAt: pushAt,
          progressScore: localScore,
          syncedAt: localDateTimeStr(new Date()),
          trigger: triggerLabel || 'auto',
          storeJson: JSON.stringify(localState.store)
        });
        safeSet(LS_FB_AT, String(pushAt));
        const nowStr = localDateTimeStr(new Date());
        safeSet(LS_FB_LAST, nowStr);
        try { if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('eigo-flow-firebase-synced', { detail: { trigger: triggerLabel } })); } catch (_) {}
        const label = currentUser.email || currentUser.displayName || 'Google';
        updateUI(`✅ クラウドに保存しました！（${label} / 学習量:${localScore} / ${nowStr}）`, 'success');
        if (isManual) notifyToast(`✅ クラウドに保存しました！（学習量:${localScore} / ${nowStr}）`);
      } else {
        const label = currentUser.email || currentUser.displayName || 'Google';
        updateUI(`✅ ${label} と同期済み（この端末:${localScore} / クラウド:${remoteScore}）`, 'success');
        if (triggerLabel === 'manual_sync') notifyToast(`✅ すでに最新です（学習量:${localScore}）`);
      }
      return true;
    } catch (err) {
      const msg = err && err.message ? err.message : '通信エラー';
      updateUI(`⚠️ 同期エラー（${msg}）`, 'error');
      if (isManual) notifyToast(`⚠️ 保存・同期に失敗しました：${msg}`);
      return false;
    } finally {
      syncing = false;
    }
  }

  function scheduleSaveSync() {
    if (!currentUser || !fbDb) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      syncTwoWay('auto_save', true);
    }, 3000);
  }

  async function signInWithGoogle() {
    if (!getConfig()) {
      updateUI('⚠️ 先に Firebase 設定JSON を保存してください（設定内の手順を参照）');
      return false;
    }
    updateUI('⏳ Googleログインを準備中...');
    const ready = await ensureFirebaseReady();
    if (!ready || !fbAuth || !window.firebase) return false;
    try {
      const provider = new window.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        await fbAuth.signInWithPopup(provider);
      } catch (popErr) {
        if (popErr && (popErr.code === 'auth/popup-blocked' || popErr.code === 'auth/operation-not-supported-in-this-environment')) {
          await fbAuth.signInWithRedirect(provider);
        } else {
          throw popErr;
        }
      }
      return true;
    } catch (err) {
      updateUI(`⚠️ ログイン失敗（${err && err.message ? err.message : 'キャンセル'}）`);
      return false;
    }
  }

  async function signOut() {
    try {
      if (fbAuth) await fbAuth.signOut();
      currentUser = null;
      safeDel(LS_FB_LAST);
      updateUI('ログアウトしました（この端末のデータは残っています）');
    } catch (_) {}
  }

  function initFirebaseUI() {
    const cfgInp = document.getElementById('setFbConfigJson');
    const btnSaveCfg = document.getElementById('btnSaveFbConfig');
    const btnClearCfg = document.getElementById('btnClearFbConfig');
    const btnIn = document.getElementById('btnFbSignIn');
    const btnOut = document.getElementById('btnFbSignOut');
    const btnSync = document.getElementById('btnFbSyncNow');
    const btnPush = document.getElementById('btnFbForcePush');
    const btnPull = document.getElementById('btnFbForcePull');

    const cfg = getConfig();
    if (cfgInp && safeGet(LS_FB_CFG, '')) {
      cfgInp.value = safeGet(LS_FB_CFG, '');
    }
    updateUI(cfg ? '⏳ ログイン状態を確認中...' : '未設定（Firebase設定を入力するとGoogleログイン同期が使えます）');

    if (btnSaveCfg && cfgInp) {
      btnSaveCfg.addEventListener('click', async () => {
        const raw = cfgInp.value.trim();
        if (!raw) {
          updateUI('⚠️ firebaseConfig の JSON を貼り付けてください');
          return;
        }
        try {
          const parsed = JSON.parse(raw);
          if (!parsed.apiKey || !parsed.projectId) {
            updateUI('⚠️ apiKey と projectId が含まれる JSON を入力してください');
            return;
          }
          safeSet(LS_FB_CFG, JSON.stringify(parsed));
          fbAuth = null; fbDb = null; sdkPromise = null;
          updateUI('✅ 設定を保存しました！「Googleでログイン」を押してください');
          await ensureFirebaseReady();
        } catch (_) {
          updateUI('⚠️ JSON の形式が正しくありません（{ "apiKey": "...", ... } の形式で貼ってください）');
        }
      });
    }

    if (btnClearCfg) {
      btnClearCfg.addEventListener('click', async () => {
        await signOut();
        safeDel(LS_FB_CFG);
        safeDel(LS_FB_AT);
        if (cfgInp) cfgInp.value = '';
        fbAuth = null; fbDb = null; sdkPromise = null;
        updateUI('設定を削除しました');
      });
    }

    async function runBtnSync(btn, busyLabel, doneLabel, defaultLabel, trigger, mode) {
      if (btn) {
        btn.disabled = true;
        btn.textContent = busyLabel;
      }
      updateUI(`⏳ ${busyLabel.replace(/^⏳\s*/, '')}...`, 'info');
      const ok = await syncTwoWay(trigger, true, mode);
      if (btn) {
        btn.disabled = false;
        if (ok) {
          btn.textContent = doneLabel;
          setTimeout(() => { btn.textContent = defaultLabel; }, 2500);
        } else {
          btn.textContent = defaultLabel;
        }
      }
    }

    if (btnIn) btnIn.addEventListener('click', signInWithGoogle);
    if (btnOut) btnOut.addEventListener('click', signOut);
    if (btnSync) btnSync.addEventListener('click', () => runBtnSync(btnSync, '⏳ 同期中...', '✅ 同期完了！', '☁️ 今すぐ同期', 'manual_sync'));
    if (btnPush) btnPush.addEventListener('click', () => runBtnSync(btnPush, '⏳ 保存中...', '✅ 保存完了！', '⬆️ この端末を保存', 'manual_push', 'push'));
    if (btnPull) btnPull.addEventListener('click', () => runBtnSync(btnPull, '⏳ 読込中...', '✅ 読込完了！', '⬇️ クラウドから読込', 'manual_pull', 'pull'));

    if (cfg && typeof navigator !== 'undefined' && navigator.onLine !== false) {
      setTimeout(() => { ensureFirebaseReady(); }, 600);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (currentUser) syncTwoWay('page_hidden', true);
      } else if (document.visibilityState === 'visible') {
        if (currentUser) syncTwoWay('app_resume', false);
      }
    });

    window.addEventListener('focus', () => {
      if (currentUser) syncTwoWay('window_focus', false);
    });

    window.addEventListener('online', () => {
      if (currentUser) syncTwoWay('online_resume', true);
      else if (getConfig()) ensureFirebaseReady();
    });
  }

  window.eigoFlowFirebaseSync = {
    isConfigured: () => !!getConfig(),
    isSignedIn: () => !!currentUser,
    signIn: signInWithGoogle,
    signOut,
    syncNow: () => syncTwoWay('manual_sync', true),
    scheduleSaveSync,
    getIdToken: () => (currentUser && typeof currentUser.getIdToken === 'function' ? currentUser.getIdToken() : Promise.resolve(null)),
    getCurrentUserMeta: () => (currentUser ? { uid: currentUser.uid || '', displayName: currentUser.displayName || '' } : null)
  };
  window.eigoFlowScheduleFirebaseSaveSync = scheduleSaveSync;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initFirebaseUI);
    } else {
      initFirebaseUI();
    }
  }
})();
