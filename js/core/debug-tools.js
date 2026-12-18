// 役割: 開発・確認用デバッグモード（?debug=1 / ?dev=1）と特定画面へのディープリンク（?screen=...&readonly=1）を提供する（Issue #476, #478）
// 公開する関数: window.EigoFlowDebugTools (SUPPORTED_SCREENS, parseDeepLinkParams, buildDeepLinkUrl, captureCurrentScreenState, getDebugStateSummary, navigateToDeepLink, recordDebugLog, getDebugLogs, init)
(function (global) {
  'use strict';

  var SUPPORTED_SCREENS = [
    'home', 'vocab', 'unit-step', 'eiken-vocab', 'eiken-order',
    'eiken-reading', 'eiken-listening', 'writing', 'interview',
    'growth', 'revenge', 'spell', 'grammar-guide', 'word-episodes', 'leech'
  ];

  var debugLogs = [];
  var MAX_LOGS = 30;
  var lastNavMeta = { screen: 'home', grade: '', unit: '', step: '', id: '', mode: '' };

  function getLocalTimeLabel() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }

  function recordDebugLog(type, message) {
    debugLogs.unshift({
      time: getLocalTimeLabel(),
      type: String(type || 'info'),
      message: String(message || '')
    });
    if (debugLogs.length > MAX_LOGS) debugLogs.length = MAX_LOGS;
    return debugLogs[0];
  }

  function getDebugLogs() {
    return debugLogs.slice();
  }

  function parseDeepLinkParams(searchStr) {
    var raw = typeof searchStr === 'string' ? searchStr : (global.location ? global.location.search : '');
    var sp = new URLSearchParams(raw || '');
    var screen = String(sp.get('screen') || '').trim().toLowerCase();
    var grade = String(sp.get('grade') || '').replace(/[^345]/g, '');
    var unit = String(sp.get('unit') || '').trim();
    var stepRaw = sp.get('step');
    var step = stepRaw ? Math.max(1, Math.min(5, parseInt(stepRaw, 10) || 1)) : 0;
    var id = String(sp.get('id') || '').trim();
    var mode = String(sp.get('mode') || '').trim().toLowerCase();
    var readonly = sp.get('readonly') === '1' || sp.get('readonly') === 'true';
    var debug = sp.get('debug') === '1' || sp.get('debug') === 'true';
    var dev = sp.get('dev') === '1' || sp.get('dev') === 'true';
    return { screen: screen, grade: grade, unit: unit, step: step, id: id, mode: mode, readonly: readonly, debug: debug, dev: dev };
  }

  function buildDeepLinkUrl(baseHref, stateObj, opts) {
    var base = String(baseHref || (global.location ? global.location.origin + global.location.pathname : 'https://hirocast.github.io/eigo-flow/')).split('?')[0].split('#')[0];
    var st = stateObj || {};
    var o = opts || {};
    var sp = new URLSearchParams();
    if (st.screen) sp.set('screen', String(st.screen));
    if (st.grade) sp.set('grade', String(st.grade));
    if (st.unit) sp.set('unit', String(st.unit));
    if (st.step) sp.set('step', String(st.step));
    if (st.id) sp.set('id', String(st.id));
    if (st.mode) sp.set('mode', String(st.mode));
    if (o.readonly) sp.set('readonly', '1');
    if (o.debug) sp.set('debug', '1');
    var qs = sp.toString();
    return qs ? (base + '?' + qs) : base;
  }

  function detectVisibleViewId() {
    if (typeof document === 'undefined') return 'viewHome';
    var views = document.querySelectorAll('section[id^="view"], div[id^="view"]');
    for (var i = 0; i < views.length; i++) {
      if (!views[i].hidden && views[i].style.display !== 'none') return views[i].id;
    }
    return 'viewHome';
  }

  function captureCurrentScreenState(app) {
    var vid = detectVisibleViewId();
    var ks = (app && typeof app.kmState === 'function') ? app.kmState() : {};
    var tg = String((ks && ks.targetGrade) || (app && app.ekGrade) || '3');
    if (vid === 'viewKotobaFlow') {
      return { screen: 'vocab', grade: tg, mode: lastNavMeta.mode || '' };
    }
    if (vid === 'viewGrowthHub') {
      return { screen: 'growth', grade: tg };
    }
    if (vid === 'viewEiken' && app && app.EK) {
      var ek = app.EK;
      var cur = Array.isArray(ek.queue) ? ek.queue[ek.idx || 0] : null;
      var part = String((cur && cur._part) || ek.partKey || 'vocab');
      if (part.indexOf('weak_revenge') >= 0 || ek.kind === 'weak') {
        return { screen: 'revenge', grade: String(ek.grade || tg) };
      }
      if (part === 'writing') {
        return { screen: 'writing', grade: String(ek.grade || tg), id: (cur && cur.id) ? String(cur.id) : '' };
      }
      if (part === 'interview') {
        return { screen: 'interview', grade: String(ek.grade || tg), id: (cur && (cur.id || cur.shortTitle)) ? String(cur.id || cur.shortTitle) : '' };
      }
      var mapPart = { vocab: 'eiken-vocab', order: 'eiken-order', reading: 'eiken-reading', listening: 'eiken-listening' };
      return { screen: mapPart[part] || 'eiken-vocab', grade: String(ek.grade || tg), id: (cur && cur.id) ? String(cur.id) : '' };
    }
    if (lastNavMeta && lastNavMeta.screen && lastNavMeta.screen !== 'home') {
      return Object.assign({}, lastNavMeta);
    }
    return { screen: 'home', grade: tg };
  }

  function getDebugStateSummary(app) {
    var ks = (app && typeof app.kmState === 'function') ? app.kmState() : {};
    var tg = String((ks && ks.targetGrade) || (app && app.ekGrade) || '3');
    var wm = (app && typeof app.ekWeakMap === 'function') ? app.ekWeakMap() : (ks.eikenWeak || {});
    var weakRe = new RegExp('^e[vorl]' + tg + '_');
    var eikenWeakCount = Object.keys(wm || {}).filter(function (k) { return Number(wm[k]) > 0 && weakRe.test(k); }).length;
    var vocabWeakCount = 0;
    if (global.EigoFlowVocabRevenge && typeof global.EigoFlowVocabRevenge.getVocabWeakQueue === 'function') {
      vocabWeakCount = global.EigoFlowVocabRevenge.getVocabWeakQueue(ks, tg).totalWeakCount;
    } else if (ks.vocabWeak && typeof ks.vocabWeak === 'object') {
      vocabWeakCount = Object.keys(ks.vocabWeak).filter(function (k) { return ks.vocabWeak[k] && Number(ks.vocabWeak[k].count) > 0; }).length;
    }
    var todayKey = (global.EigoFlowVocabRevenge && typeof global.EigoFlowVocabRevenge.getLocalDateKey === 'function')
      ? global.EigoFlowVocabRevenge.getLocalDateKey()
      : (new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0') + '-' + String(new Date().getDate()).padStart(2, '0'));
    var p116 = (app && typeof app.p116GetDailyPrintStats === 'function') ? app.p116GetDailyPrintStats() : null;
    var todayPrintDone = (p116 && typeof p116.done === 'number') ? p116.done : Number((ks.dailyPrintHistory && ks.dailyPrintHistory[todayKey]) || 0);
    var revPlan = null;
    try {
      if (global.EigoFlowHomeUx && typeof global.EigoFlowHomeUx.computePerfectMasteryPrintPlan === 'function') {
        revPlan = global.EigoFlowHomeUx.computePerfectMasteryPrintPlan();
      }
    } catch (_) { revPlan = null; }
    var ledger = (global.EigoFlowMasteryLedger && typeof global.EigoFlowMasteryLedger.computeGradeLedger === 'function')
      ? global.EigoFlowMasteryLedger.computeGradeLedger(ks, tg)
      : null;
    var slot = ((todayPrintDone % 5) + 5) % 5;
    var reason = '新規領域ローテーション';
    if (eikenWeakCount > 0 && (slot === 2 || slot === 4)) reason = '英検苦手リベンジ枠（スロット' + slot + ' / 残' + eikenWeakCount + '問）';
    else if (vocabWeakCount > 0 && (slot === 2 || slot === 4)) reason = '単語リベンジ枠（スロット' + slot + ' / 残' + vocabWeakCount + '語）';
    else if (slot === 0) reason = '復習優先枠（スロット0）';
    var appVer = (typeof document !== 'undefined' && document.getElementById('appVersionTag'))
      ? document.getElementById('appVersionTag').textContent.trim()
      : 'v282';
    return {
      appVersion: appVer || 'v282',
      targetGrade: tg,
      progressPct: (revPlan && typeof revPlan.overallPct === 'number') ? Number(revPlan.overallPct) : (ledger ? Number(ledger.overallConfirmedPct || ledger.overallCoveragePct || 0) : 0),
      eikenWeakCount: eikenWeakCount,
      vocabWeakCount: vocabWeakCount,
      todayPrintDone: todayPrintDone,
      cycleSlot: slot,
      activeScreen: captureCurrentScreenState(app).screen,
      focusPlanReason: reason,
      readonly: !!global.__EIGO_FLOW_READONLY__
    };
  }

  function navigateToDeepLink(app, params) {
    if (!app || !params || !params.screen) return false;
    var sc = String(params.screen).toLowerCase();
    var g = params.grade || String((app.kmState && app.kmState().targetGrade) || app.ekGrade || '3');
    if (params.grade && typeof app.selectTargetGrade === 'function') {
      try { app.selectTargetGrade(params.grade, { silent: true }); } catch (_) {}
    }
    try { var gd = typeof document !== 'undefined' && document.getElementById('dlgGoalSetup'); if (gd && gd.open && typeof gd.close === 'function') gd.close(); } catch (_) {}
    app.ekGrade = g;
    lastNavMeta = { screen: sc, grade: g, unit: params.unit || '', step: params.step || '', id: params.id || '', mode: params.mode || '' };
    recordDebugLog('nav', 'screen=' + sc + ' grade=' + g + (params.unit ? ' unit=' + params.unit : '') + (params.id ? ' id=' + params.id : ''));

    try {
      if (sc === 'home') {
        if (typeof app.showView === 'function') app.showView('viewHome');
        if (typeof app.renderHome === 'function') app.renderHome();
        return true;
      }
      if (sc === 'growth') {
        if (typeof app.openGrowthHubView === 'function') { app.openGrowthHubView(); return true; }
        if (typeof app.showView === 'function') { app.showView('viewGrowthHub'); return true; }
        return false;
      }
      if (sc === 'vocab') {
        if (typeof app.openKotobaFlow === 'function') app.openKotobaFlow(false);
        if (params.mode === 'revenge' && typeof app.startKotobaFlowRevenge === 'function') {
          if (app.startKotobaFlowRevenge(g)) return true;
        }
        if (typeof app.kfGetCategories === 'function' && typeof app.startKotobaFlowStage === 'function') {
          var cats = app.kfGetCategories().filter(function (c) { return String(c.grade) === g; });
          var cat = (params.id && cats.find(function (c) { return c.id === params.id; })) || cats[0];
          if (cat) {
            app.startKotobaFlowStage(cat, params.step || 1);
            return true;
          }
        }
        return true;
      }
      if (sc === 'grammar-unit') {
        var uList126 = Array.isArray(global.EIGO_FLOW_STUDY_UNITS) ? global.EIGO_FLOW_STUDY_UNITS : (Array.isArray(global.KUMON_UNITS) ? global.KUMON_UNITS : []);
        var uObj126 = (params.unit && uList126.find(function (x) { return x && x.id === params.unit; }))
          || uList126.find(function (x) { return x && String(x.grade) === g; });
        if (uObj126 && typeof global.openGrammarUnit === 'function') {
          global.openGrammarUnit(uObj126.id, Number(params.step) || 1);
          return true;
        }
        if (uObj126 && typeof app.startKumonStage === 'function') {
          app.startKumonStage(uObj126, Number(params.step) || 1);
          return true;
        }
        return false;
      }
      if (sc === 'unit-step') {
        if (typeof app.p117OpenPatternDrill === 'function') {
          app.p117OpenPatternDrill(g, { unitId: params.unit || undefined, step: params.step || undefined, mode: params.mode || undefined });
          return true;
        }
        if (typeof app.startKumonStage === 'function' && params.unit) {
          app.startKumonStage(params.unit, params.step || 1);
          return true;
        }
        return false;
      }
      if (sc === 'revenge') {
        if (typeof app.showView === 'function') app.showView('viewEiken');
        var built = (global._p259 && typeof global._p259.buildWeakRevengeQueue === 'function')
          ? global._p259.buildWeakRevengeQueue(g, { commit: false })
          : { queue: [] };
        if (built.queue && built.queue.length && typeof app.openEikenStage === 'function') {
          app.EK = { kind: 'part', grade: g, partKey: 'g' + g + '_weak_revenge', title: '🔥 英検' + g + '級 苦手リベンジ（' + built.queue.length + '問）', queue: built.queue, idx: 0, ok: 0, ng: 0, missed: [], answered: false };
          app.openEikenStage();
          return true;
        }
        if (typeof app.startKotobaFlowRevenge === 'function' && app.startKotobaFlowRevenge(g)) return true;
        if (typeof app.toast === 'function') app.toast('現在リベンジ対象はありません');
        return true;
      }
      if (sc === 'eiken-vocab' || sc === 'eiken-order' || sc === 'eiken-reading' || sc === 'eiken-listening') {
        var part = sc.replace('eiken-', '');
        if (typeof app.showView === 'function') app.showView('viewEiken');
        if (typeof app.startEikenPart === 'function') {
          app.startEikenPart(part, null, { batchSize: 10, focusId: params.id || undefined });
          return true;
        }
        return false;
      }
      if (sc === 'writing') {
        if (typeof app.showView === 'function') app.showView('viewEiken');
        if (typeof app.startEikenWritingInterview === 'function') {
          app.startEikenWritingInterview(g, 'writing', params.id ? { promptId: params.id } : undefined);
          return true;
        }
        return false;
      }
      if (sc === 'interview') {
        if (typeof app.showView === 'function') app.showView('viewEiken');
        if (typeof app.startEikenWritingInterview === 'function') {
          app.startEikenWritingInterview(g, 'interview', params.id ? { cardId: params.id } : undefined);
          return true;
        }
        return false;
      }
      if (sc === 'spell') {
        if (typeof app.showView === 'function') app.showView('viewEiken');
        if (typeof app.p66StartWritingSpellDojo === 'function') {
          app.p66StartWritingSpellDojo();
          return true;
        }
        if (typeof global.p66StartWritingSpellDojo === 'function') {
          global.p66StartWritingSpellDojo();
          return true;
        }
        return false;
      }
      if (sc === 'grammar-guide' || sc === 'word-episodes') {
        var modalTab = sc === 'grammar-guide' ? 'grammar' : 'word';
        if (typeof app.p107OpenCoreLogicModal === 'function') {
          app.p107OpenCoreLogicModal(modalTab, params.id || undefined);
          return true;
        }
        if (typeof global.p107OpenCoreLogicModal === 'function') {
          global.p107OpenCoreLogicModal(modalTab, params.id || undefined);
          return true;
        }
        return false;
      }
      if (sc === 'leech') {
        if (typeof app.p106OpenLeechModal === 'function') {
          app.p106OpenLeechModal(g);
          return true;
        }
        if (typeof global.p106OpenLeechModal === 'function') {
          global.p106OpenLeechModal(g);
          return true;
        }
        return false;
      }
    } catch (e) {
      recordDebugLog('error', 'navigateToDeepLink failed: ' + (e && e.message ? e.message : String(e)));
    }
    return false;
  }

  function copyText(text, onDone) {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () { if (onDone) onDone(true); }).catch(function () { if (onDone) onDone(false); });
      return;
    }
    if (onDone) onDone(false);
  }

  function syncReadonlySaveCopy() {
    if (typeof document === 'undefined' || !global.__EIGO_FLOW_READONLY__) return;
    var msg = '🔒 確認モードのため記録は保存されません';
    var stEl = document.getElementById('p166SaveStatusText');
    if (stEl && stEl.textContent !== msg) {
      stEl.textContent = msg;
    }
    var toastEl = document.getElementById('p166SaveToast');
    if (toastEl) toastEl.hidden = true;
    var badgeEl = document.getElementById('storageBadge');
    if (badgeEl && badgeEl.textContent !== '🔒 確認モード（保存なし）') {
      badgeEl.textContent = '🔒 確認モード（保存なし）';
    }
    var roots = [];
    if (typeof document.querySelectorAll === 'function') {
      var viewNodes = document.querySelectorAll('.view');
      for (var v = 0; v < viewNodes.length; v++) roots.push(viewNodes[v]);
      var secNodes = document.querySelectorAll('section[id^="view"]');
      for (var s = 0; s < secNodes.length; s++) {
        if (roots.indexOf(secNodes[s]) === -1) roots.push(secNodes[s]);
      }
    }
    var home = document.getElementById('viewHome');
    if (home && roots.indexOf(home) === -1) roots.push(home);
    for (var r = 0; r < roots.length; r++) {
      var root = roots[r];
      if (!root || typeof root.querySelectorAll !== 'function') continue;
      var nodes = root.querySelectorAll('div, p, span');
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (!n || n.id === 'p478ReadonlyBanner' || n.children.length > 1) continue;
        var t = String(n.textContent || '');
        if (/自動保存されます|1問ごとに自動保存|自動保存済み|この記録を保存しました/.test(t) && t !== msg) {
          n.textContent = msg;
        }
      }
    }
    syncModalReadonlyBanners();
  }

  function syncModalReadonlyBanners(docRef) {
    var doc = docRef || (typeof document !== 'undefined' ? document : null);
    if (!doc || !global.__EIGO_FLOW_READONLY__) return 0;
    var dialogs = typeof doc.querySelectorAll === 'function' ? doc.querySelectorAll('dialog[open]') : [];
    var added = 0;
    for (var i = 0; i < dialogs.length; i++) {
      var dlg = dialogs[i];
      if (!dlg || (typeof dlg.querySelector === 'function' && dlg.querySelector('.p743-modal-readonly-banner'))) continue;
      var strip = doc.createElement('div');
      strip.className = 'p743-modal-readonly-banner';
      strip.style.cssText = 'position:sticky;top:0;z-index:20;flex:0 0 auto;min-height:0;height:auto;width:100%;max-width:min(920px,100%);box-sizing:border-box;background:#1e293b;color:#f8fafc;padding:6px 12px;margin:0 0 8px 0;border-radius:8px;font-size:0.74rem;font-weight:800;display:flex;align-items:center;justify-content:space-between;gap:6px;';
      strip.textContent = '🔒 確認モード（記録は保存されません）';
      if (dlg.firstChild && typeof dlg.insertBefore === 'function') {
        dlg.insertBefore(strip, dlg.firstChild);
      } else if (typeof dlg.appendChild === 'function') {
        dlg.appendChild(strip);
      }
      added++;
    }
    var persistChk = typeof doc.getElementById === 'function' ? doc.getElementById('setPersist') : null;
    if (persistChk) {
      persistChk.checked = false;
      persistChk.disabled = true;
      var pLabel = persistChk.parentElement;
      if (pLabel && typeof pLabel.querySelector === 'function' && !pLabel.querySelector('.p791-readonly-persist-note')) {
        var note = doc.createElement('span');
        note.className = 'p791-readonly-persist-note';
        note.style.cssText = 'margin-left:6px;font-size:0.74rem;font-weight:800;color:#b45309;';
        note.textContent = '（確認モードのため保存されません）';
        pLabel.appendChild(note);
      }
    }
    var fbBtn = typeof doc.getElementById === 'function' ? doc.getElementById('btnFbSignIn') : null;
    if (fbBtn) {
      fbBtn.disabled = true;
      fbBtn.setAttribute('aria-disabled', 'true');
      if (fbBtn.parentElement && typeof fbBtn.parentElement.querySelector === 'function' && !fbBtn.parentElement.querySelector('.p15-readonly-fb-note')) {
        var fbNote = doc.createElement('span');
        fbNote.className = 'p15-readonly-fb-note';
        fbNote.style.cssText = 'margin-left:6px;font-size:0.74rem;font-weight:800;color:#b45309;';
        fbNote.textContent = '（確認モードでは使えません）';
        fbBtn.parentElement.appendChild(fbNote);
      }
    }
    return added;
  }

  function mountReadonlyBanner() {
    if (typeof document === 'undefined' || document.getElementById('p478ReadonlyBanner')) return;
    if (document.body && document.body.classList) document.body.classList.add('eigo-readonly-mode');
    if (document.documentElement && document.documentElement.classList) document.documentElement.classList.add('eigo-readonly-mode');
    var bar = document.createElement('div');
    bar.id = 'p478ReadonlyBanner';
    bar.style.cssText = 'position:sticky;top:0;z-index:9998;background:#1e293b;color:#f8fafc;padding:6px 12px;font-size:0.76rem;font-weight:800;display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;';
    var lbl = document.createElement('span');
    lbl.textContent = '🔒 確認モード（記録は保存されません）';
    var exitLink = document.createElement('a');
    exitLink.href = (global.location ? (global.location.origin + global.location.pathname) : './');
    exitLink.textContent = '通常モードへ';
    exitLink.style.cssText = 'color:#93c5fd;text-decoration:underline;white-space:nowrap;';
    bar.appendChild(lbl);
    bar.appendChild(exitLink);
    document.body.insertBefore(bar, document.body.firstChild);
    var syncBarHeight = function () {
      var h = (bar.getBoundingClientRect ? bar.getBoundingClientRect().height : 0) || bar.offsetHeight || 34;
      if (document.documentElement && document.documentElement.style) {
        document.documentElement.style.setProperty('--p478-readonly-bar-h', Math.ceil(h) + 'px');
      }
    };
    syncBarHeight();
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('resize', syncBarHeight);
    }
    if (!document.getElementById('p478ReadonlyStyle')) {
      var st = document.createElement('style');
      st.id = 'p478ReadonlyStyle';
      st.textContent = [
        '#p166SaveToast, #dlgGoalSetup { display: none !important; }',
        'body.eigo-readonly-mode .topbar { top: var(--p478-readonly-bar-h, 34px) !important; }'
      ].join('\n');
      (document.head || document.body).appendChild(st);
    }
    syncReadonlySaveCopy();
    if (typeof HTMLDialogElement === 'function' && HTMLDialogElement.prototype && typeof HTMLDialogElement.prototype.showModal === 'function' && !HTMLDialogElement.prototype.__p743Wrapped) {
      var origShowModal = HTMLDialogElement.prototype.showModal;
      HTMLDialogElement.prototype.showModal = function () {
        var res = origShowModal.apply(this, arguments);
        try { syncModalReadonlyBanners(); } catch (_) {}
        return res;
      };
      HTMLDialogElement.prototype.__p743Wrapped = true;
    }
    if (typeof MutationObserver === 'function' && document.body) {
      var scheduled = false;
      var obs = new MutationObserver(function () {
        if (scheduled) return;
        scheduled = true;
        setTimeout(function () {
          scheduled = false;
          syncReadonlySaveCopy();
        }, 0);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    }
  }

  function mountDebugPanel(app, initialParams) {
    if (typeof document === 'undefined' || document.getElementById('p476DebugFab')) return;
    var fab = document.createElement('button');
    fab.id = 'p476DebugFab';
    fab.type = 'button';
    fab.textContent = '🛠 デバッグ';
    fab.style.cssText = 'position:fixed;right:12px;bottom:14px;z-index:9999;min-height:44px;padding:8px 14px;border-radius:999px;border:2px solid #38bdf8;background:#0f172a;color:#f8fafc;font-weight:900;font-size:0.82rem;box-shadow:0 4px 12px rgba(0,0,0,0.28);cursor:pointer;';

    var panel = document.createElement('div');
    panel.id = 'p476DebugPanel';
    panel.hidden = !initialParams.debug;
    panel.style.cssText = 'position:fixed;right:12px;bottom:66px;z-index:9999;width:min(360px,calc(100vw - 24px));max-height:76vh;overflow-y:auto;background:#0f172a;color:#e2e8f0;border:2px solid #38bdf8;border-radius:14px;padding:12px;font-size:0.78rem;line-height:1.45;box-shadow:0 10px 28px rgba(0,0,0,0.45);';

    var seedArmed = false;

    function renderPanel() {
      var st = getDebugStateSummary(app);
      var cur = captureCurrentScreenState(app);
      panel.innerHTML = '';

      var head = document.createElement('div');
      head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;';
      var title = document.createElement('strong');
      title.textContent = '🛠 デバッグパネル（' + st.appVersion + '）';
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = '✕';
      closeBtn.style.cssText = 'min-width:36px;min-height:36px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#f8fafc;cursor:pointer;';
      closeBtn.onclick = function () { panel.hidden = true; };
      head.appendChild(title);
      head.appendChild(closeBtn);
      panel.appendChild(head);

      var infoBox = document.createElement('div');
      infoBox.style.cssText = 'background:#1e293b;border-radius:8px;padding:8px;margin-bottom:8px;';
      infoBox.innerHTML =
        '<div>対象級: <b>' + st.targetGrade + '級</b> ｜ 進捗: <b>' + st.progressPct + '%</b> ｜ 今日: <b>' + st.todayPrintDone + '枚</b> (slot ' + st.cycleSlot + ')</div>' +
        '<div>苦手残: 英検<b>' + st.eikenWeakCount + '問</b> / 単語<b>' + st.vocabWeakCount + '語</b> ｜ 保存: <b>' + (st.readonly ? '無効(確認専用)' : '通常') + '</b></div>' +
        '<div>選定理由: <b>' + st.focusPlanReason + '</b></div>';
      panel.appendChild(infoBox);

      var jumpLabel = document.createElement('div');
      jumpLabel.textContent = '🚀 画面ジャンプ';
      jumpLabel.style.cssText = 'font-weight:800;margin:6px 0 4px;';
      panel.appendChild(jumpLabel);

      var jumpGrid = document.createElement('div');
      jumpGrid.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;';
      var jumps = [
        ['ホーム', { screen: 'home' }],
        ['単語', { screen: 'vocab', grade: st.targetGrade }],
        ['単語リベンジ', { screen: 'vocab', grade: st.targetGrade, mode: 'revenge' }],
        ['単元ステップ', { screen: 'unit-step', grade: st.targetGrade }],
        ['英検4択', { screen: 'eiken-vocab', grade: st.targetGrade }],
        ['語順整序', { screen: 'eiken-order', grade: st.targetGrade }],
        ['長文読解', { screen: 'eiken-reading', grade: st.targetGrade }],
        ['リスニング', { screen: 'eiken-listening', grade: st.targetGrade }],
        ['英作文', { screen: 'writing', grade: '3' }],
        ['二次面接', { screen: 'interview', grade: '3' }],
        ['成長ハブ', { screen: 'growth', grade: st.targetGrade }]
      ];
      jumps.forEach(function (pair) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = pair[0];
        b.style.cssText = 'min-height:36px;padding:4px 8px;border-radius:6px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:0.74rem;cursor:pointer;';
        b.onclick = function () { navigateToDeepLink(app, pair[1]); renderPanel(); };
        jumpGrid.appendChild(b);
      });
      panel.appendChild(jumpGrid);

      var linkRow = document.createElement('div');
      linkRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      var btnCopy = document.createElement('button');
      btnCopy.type = 'button';
      btnCopy.textContent = '🔗 現在画面リンク';
      btnCopy.style.cssText = 'flex:1;min-height:38px;padding:4px 8px;border-radius:6px;border:1px solid #38bdf8;background:#0369a1;color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;';
      btnCopy.onclick = function () {
        var u = buildDeepLinkUrl(null, cur, { readonly: false });
        copyText(u, function () {
          recordDebugLog('link', u);
          if (typeof app.toast === 'function') app.toast('リンクをコピーしました');
          renderPanel();
        });
      };
      var btnCopyRo = document.createElement('button');
      btnCopyRo.type = 'button';
      btnCopyRo.textContent = '🔒 確認用リンク';
      btnCopyRo.style.cssText = 'flex:1;min-height:38px;padding:4px 8px;border-radius:6px;border:1px solid #a78bfa;background:#4c1d95;color:#fff;font-weight:800;font-size:0.74rem;cursor:pointer;';
      btnCopyRo.onclick = function () {
        var u = buildDeepLinkUrl(null, cur, { readonly: true });
        copyText(u, function () {
          recordDebugLog('link', u);
          if (typeof app.toast === 'function') app.toast('確認用リンク（readonly=1）をコピーしました');
          renderPanel();
        });
      };
      linkRow.appendChild(btnCopy);
      linkRow.appendChild(btnCopyRo);
      panel.appendChild(linkRow);

      var toolRow = document.createElement('div');
      toolRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;';
      var btnTts = document.createElement('button');
      btnTts.type = 'button';
      btnTts.textContent = '🔊 音声テスト';
      btnTts.style.cssText = 'flex:1;min-height:38px;padding:4px 8px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#f8fafc;font-size:0.74rem;cursor:pointer;';
      btnTts.onclick = function () {
        recordDebugLog('tts', 'speak test');
        if (typeof app.requestSpeak === 'function') app.requestSpeak('This is a voice test for Eigo Flow.', 0.95);
        else if (typeof app.speakNow === 'function') app.speakNow('This is a voice test for Eigo Flow.');
        renderPanel();
      };
      var btnSeed = document.createElement('button');
      btnSeed.type = 'button';
      btnSeed.textContent = seedArmed ? '⚠️ もう一度押して投入' : '🧪 テスト単語苦手投入';
      btnSeed.style.cssText = 'flex:1;min-height:38px;padding:4px 8px;border-radius:6px;border:1px solid ' + (seedArmed ? '#f59e0b' : '#475569') + ';background:' + (seedArmed ? '#78350f' : '#1e293b') + ';color:#f8fafc;font-size:0.74rem;cursor:pointer;';
      btnSeed.onclick = function () {
        if (!seedArmed) { seedArmed = true; renderPanel(); return; }
        seedArmed = false;
        var ks = typeof app.kmState === 'function' ? app.kmState() : null;
        if (ks && global.EigoFlowVocabRevenge && typeof global.EigoFlowVocabRevenge.recordVocabMiss === 'function') {
          global.EigoFlowVocabRevenge.recordVocabMiss(ks, { en: 'improve', ja: '改善する', grade: st.targetGrade, ex: 'We can improve our English.' }, { level: 1 });
          if (typeof app.saveData === 'function') app.saveData();
          recordDebugLog('seed', 'seeded vocabWeak improve (' + st.targetGrade + ')');
          if (typeof app.renderHome === 'function') app.renderHome();
        }
        renderPanel();
      };
      toolRow.appendChild(btnTts);
      toolRow.appendChild(btnSeed);
      panel.appendChild(toolRow);

      var logBox = document.createElement('div');
      logBox.style.cssText = 'background:#020617;border-radius:8px;padding:6px 8px;max-height:110px;overflow-y:auto;font-family:monospace;font-size:0.7rem;';
      logBox.textContent = debugLogs.length
        ? debugLogs.slice(0, 12).map(function (l) { return '[' + l.time + '] ' + l.type + ': ' + l.message; }).join('\n')
        : 'ログはまだありません';
      panel.appendChild(logBox);
    }

    fab.onclick = function () {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) renderPanel();
    };
    document.body.appendChild(fab);
    document.body.appendChild(panel);
    if (!panel.hidden) renderPanel();
  }

  var READONLY_TOAST_SAVE_RE = /(?:保存しました|途中経過|途中まで保存|一時保存|苦手ノート|間違いの記録|に保存|記録しました|再開できます)/;

  function sanitizeReadonlyToastMessage(msg) {
    var text = String(msg == null ? '' : msg);
    if (!global.__EIGO_FLOW_READONLY__) return text;
    if (/コピーしました|確認モード/.test(text)) return text;
    if (READONLY_TOAST_SAVE_RE.test(text)) {
      return '🔒 確認モードのため保存していません';
    }
    return text;
  }

  function installReadonlyStorageGuard(targetWin) {
    var win = targetWin || global;
    if (!win || win.__EIGO_FLOW_READONLY_STORAGE_GUARDED__) return false;
    var ls = null;
    try { ls = win.localStorage; } catch (_) { return false; }
    if (!ls) return false;
    var proto = (typeof win.Storage === 'function' && win.Storage.prototype) ? win.Storage.prototype : Object.getPrototypeOf(ls);
    if (!proto || typeof proto.setItem !== 'function') return false;
    var origGet = proto.getItem;
    var origSet = proto.setItem;
    var origRemove = proto.removeItem;
    var origClear = proto.clear;
    var overlay = Object.create(null);
    var deleted = Object.create(null);
    var cleared = false;
    try {
      proto.getItem = function (k) {
        if (this === ls && win.__EIGO_FLOW_READONLY__) {
          var key = String(k);
          if (Object.prototype.hasOwnProperty.call(overlay, key)) return overlay[key];
          if (cleared || deleted[key]) return null;
        }
        return origGet.call(this, k);
      };
      proto.setItem = function (k, v) {
        if (this === ls && win.__EIGO_FLOW_READONLY__) {
          var key = String(k);
          overlay[key] = String(v);
          delete deleted[key];
          return;
        }
        return origSet.call(this, k, v);
      };
      proto.removeItem = function (k) {
        if (this === ls && win.__EIGO_FLOW_READONLY__) {
          var key = String(k);
          delete overlay[key];
          deleted[key] = true;
          return;
        }
        return origRemove.call(this, k);
      };
      proto.clear = function () {
        if (this === ls && win.__EIGO_FLOW_READONLY__) {
          overlay = Object.create(null);
          deleted = Object.create(null);
          cleared = true;
          return;
        }
        return origClear.call(this);
      };
      win.__EIGO_FLOW_READONLY_STORAGE_GUARDED__ = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  function init(app) {
    var params = parseDeepLinkParams(global.location ? global.location.search : '');
    if (params.readonly) {
      global.__EIGO_FLOW_READONLY__ = true;
      installReadonlyStorageGuard(global);
      mountReadonlyBanner();
      recordDebugLog('readonly', 'readonly=1 active (localStorage writes guarded & saveData disabled)');
    }
    if (params.debug || params.dev) {
      if (typeof global.addEventListener === 'function') {
        global.addEventListener('error', function (ev) {
          recordDebugLog('error', (ev && ev.message) || 'window error');
        });
      }
      mountDebugPanel(app, params);
    }
    if (params.screen) {
      setTimeout(function () { navigateToDeepLink(app, params); }, 80);
    }
    return params;
  }

  // Activate readonly localStorage guard immediately at script load so early module writes never persist
  try {
    var earlyParams = parseDeepLinkParams(global.location ? global.location.search : '');
    if (earlyParams.readonly) {
      global.__EIGO_FLOW_READONLY__ = true;
      installReadonlyStorageGuard(global);
    }
  } catch (_) {}

  global.EigoFlowDebugTools = {
    SUPPORTED_SCREENS: SUPPORTED_SCREENS,
    parseDeepLinkParams: parseDeepLinkParams,
    buildDeepLinkUrl: buildDeepLinkUrl,
    captureCurrentScreenState: captureCurrentScreenState,
    getDebugStateSummary: getDebugStateSummary,
    navigateToDeepLink: navigateToDeepLink,
    recordDebugLog: recordDebugLog,
    getDebugLogs: getDebugLogs,
    sanitizeReadonlyToastMessage: sanitizeReadonlyToastMessage,
    installReadonlyStorageGuard: installReadonlyStorageGuard,
    syncReadonlySaveCopy: syncReadonlySaveCopy,
    syncModalReadonlyBanners: syncModalReadonlyBanners,
    init: init
  };
})(window);
