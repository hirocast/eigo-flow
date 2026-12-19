// 公開する関数: window.EigoFlowAutoUpdate
// 依存先: navigator.serviceWorker, document (#viewHome), window.location
(function (global) {
  'use strict';

  var MIN_CHECK_INTERVAL_MS = 5 * 60 * 1000;
  var RELOAD_DELAY_MS = 600;

  function createController(env) {
    var win = (env && env.window) || global;
    var doc = (env && env.document) || (win && win.document);
    var nav = (env && env.navigator) || (win && win.navigator);
    var loc = (env && env.location) || (win && win.location);
    var setTimer = (env && env.setTimeout) || (typeof setTimeout === 'function' ? setTimeout : function (fn) { fn(); return 0; });
    var nowFn = (env && env.now) || function () { return Date.now(); };
    var reloadFn = (env && env.reload) || function () {
      try { if (loc && typeof loc.reload === 'function') loc.reload(); } catch (_) {}
    };
    var notifyFn = (env && env.notify) || function (msg) {
      try {
        if (win && typeof win.toast === 'function') { win.toast(msg); return; }
        var tEl = doc && typeof doc.getElementById === 'function' ? doc.getElementById('toast') : null;
        if (tEl) {
          tEl.textContent = msg;
          if (tEl.classList && typeof tEl.classList.add === 'function') tEl.classList.add('show');
        }
      } catch (_) {}
    };
    var saveFn = (env && env.save) || function () {
      try {
        if (win && win.EigoFlowApp && typeof win.EigoFlowApp.saveData === 'function') {
          win.EigoFlowApp.saveData();
        }
      } catch (_) {}
    };

    var hadController = Boolean(nav && nav.serviceWorker && nav.serviceWorker.controller);
    var pendingUpdate = false;
    var reloading = false;
    var lastCheckAt = 0;
    var swReg = null;
    var observerStarted = false;

    function isReadOnly() {
      return Boolean(win && win.__EIGO_FLOW_READONLY__);
    }

    function isExerciseInProgress() {
      if (!doc || typeof doc.getElementById !== 'function') return false;
      var home = doc.getElementById('viewHome');
      if (home && home.hidden) return true;
      var activeModals = ['dlgStoryReader', 'dlgPatternDrill', 'dlgWordEpisode', 'dlgDictation'];
      for (var i = 0; i < activeModals.length; i++) {
        var m = doc.getElementById(activeModals[i]);
        if (m && !m.hidden && (!m.style || m.style.display !== 'none')) return true;
      }
      return false;
    }

    function applyReloadNow() {
      if (reloading || isReadOnly()) return false;
      reloading = true;
      pendingUpdate = false;
      saveFn();
      notifyFn('✨ 最新版を自動反映します…');
      setTimer(function () { reloadFn(); }, RELOAD_DELAY_MS);
      return true;
    }

    function flushPendingUpdate() {
      if (!pendingUpdate || reloading || isReadOnly()) return false;
      if (isExerciseInProgress()) return false;
      return applyReloadNow();
    }

    function onControllerChange() {
      if (!hadController) {
        hadController = true;
        return 'first_install';
      }
      if (reloading || isReadOnly()) return 'ignored';
      if (isExerciseInProgress()) {
        pendingUpdate = true;
        notifyFn('✨ 最新版を準備済み：ホームに戻ると自動更新します（途中経過は消えません）');
        return 'deferred';
      }
      applyReloadNow();
      return 'reloading';
    }

    function checkForUpdate(force) {
      if (!swReg || typeof swReg.update !== 'function') return Promise.resolve(false);
      var now = nowFn();
      if (!force && lastCheckAt && (now - lastCheckAt) < MIN_CHECK_INTERVAL_MS) {
        return Promise.resolve(false);
      }
      lastCheckAt = now;
      return Promise.resolve(swReg.update()).then(function () { return true; }).catch(function () { return false; });
    }

    function watchHomeReturn() {
      if (observerStarted || !doc || typeof doc.getElementById !== 'function') return;
      var home = doc.getElementById('viewHome');
      var MO = (env && env.MutationObserver) || (win && win.MutationObserver);
      if (!home || typeof MO !== 'function') return;
      observerStarted = true;
      try {
        var obs = new MO(function () {
          if (pendingUpdate && !isExerciseInProgress()) flushPendingUpdate();
        });
        obs.observe(home, { attributes: true, attributeFilter: ['hidden'] });
      } catch (_) {}
    }

    function init() {
      if (!nav || !('serviceWorker' in nav) || !nav.serviceWorker) return;
      if (loc && loc.protocol === 'file:') return;
      hadController = Boolean(nav.serviceWorker.controller);
      if (typeof nav.serviceWorker.addEventListener === 'function') {
        nav.serviceWorker.addEventListener('controllerchange', function () {
          onControllerChange();
        });
      }
      var registerSw = function () {
        watchHomeReturn();
        if (typeof nav.serviceWorker.register === 'function') {
          Promise.resolve(nav.serviceWorker.register('./sw.js'))
            .then(function (reg) {
              swReg = reg || null;
              lastCheckAt = nowFn();
            })
            .catch(function () {});
        }
      };
      if (doc && doc.readyState === 'complete') {
        registerSw();
      } else if (win && typeof win.addEventListener === 'function') {
        win.addEventListener('load', registerSw);
      }
      if (doc && typeof doc.addEventListener === 'function') {
        doc.addEventListener('visibilitychange', function () {
          if (doc.visibilityState === 'visible') {
            checkForUpdate(false);
            if (pendingUpdate && !isExerciseInProgress()) flushPendingUpdate();
          }
        });
      }
    }

    return {
      isExerciseInProgress: isExerciseInProgress,
      onControllerChange: onControllerChange,
      flushPendingUpdate: flushPendingUpdate,
      checkForUpdate: checkForUpdate,
      init: init,
      getState: function () {
        return { hadController: hadController, pendingUpdate: pendingUpdate, reloading: reloading };
      }
    };
  }

  var api = createController();
  api.createController = createController;
  global.EigoFlowAutoUpdate = api;
  api.init();
})(typeof window !== 'undefined' ? window : globalThis);
