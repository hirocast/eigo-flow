// User-request fix: head noise on the auto-played English TTS right
// after answering (iPhone, voice-on mode).
//
// Measured cause in app.js: every read-aloud path calls
// speechSynthesis.cancel() and then speechSynthesis.speak() in the same
// tick (speakNow / speakDialogue via stopSpeech(), plus several direct
// cancel()+speak() sites). On iOS, speak() issued immediately after
// cancel() can clip or garble the first fraction of a second. The exam
// answer flow also fires the correct-answer chime (sfx.ok, four beeps
// over ~0.42s) in the same tick as speakNow(it.full), so the chime can
// sit on top of the utterance head.
//
// This plugin (loaded before app.js, app.js untouched) wraps
// SpeechSynthesis speak/cancel once and:
//   1. inserts a short settle delay after cancel() before the next
//      speak() actually reaches the synthesizer, so the cancel has
//      finished and the chime is mostly done;
//   2. single-flights speech: a cancel() drops any utterance still
//      waiting out its settle delay, so a stale sentence never starts
//      after the learner has already moved on;
//   3. drops empty / symbol-only utterances, which can only click.
// The very first utterance of a session is never delayed when nothing
// was playing, so the iOS user-gesture unlock for speechSynthesis is
// preserved. Auto-play itself is not stopped; voice on/off handling in
// app.js is unchanged.
(function (global) {
  'use strict';

  var CANCEL_SETTLE_MS = 220;

  function hasSpeakableText(text) {
    return /[0-9A-Za-z\u00C0-\u024F\u3040-\u30FF\u4E00-\u9FFF]/.test(String(text || ''));
  }

  // deps: { speak(u), cancel(), isActive() } native calls, plus
  // injectable now/setTimeout/clearTimeout for tests.
  function createTtsHeadGuard(deps) {
    var d = deps || {};
    var nativeSpeak = d.speak;
    var nativeCancel = d.cancel;
    var isActive = typeof d.isActive === 'function' ? d.isActive : function () { return false; };
    var now = typeof d.now === 'function' ? d.now : function () { return Date.now(); };
    var setTimer = typeof d.setTimeout === 'function' ? d.setTimeout : setTimeout;
    var clearTimer = typeof d.clearTimeout === 'function' ? d.clearTimeout : clearTimeout;
    var settleMs = typeof d.settleMs === 'number' ? d.settleMs : CANCEL_SETTLE_MS;
    var beforeSpeak = typeof d.beforeSpeak === 'function' ? d.beforeSpeak : null;

    var generation = 0;
    var lastCancelAt = 0;
    var lastCancelWasActive = false;
    var unlocked = false; // an utterance has actually started once
    var pending = [];
    var pendingTimer = null;

    function flushPending(gen) {
      pendingTimer = null;
      var queue = pending;
      pending = [];
      if (gen !== generation) return; // cancelled while waiting: drop
      queue.forEach(function (u) { nativeSpeak(u); });
    }

    function trackUtterance(u) {
      if (!u || u.__ttsHeadGuardTracked) return;
      try { u.__ttsHeadGuardTracked = true; } catch (_) {}
      var prevStart = u.onstart;
      var prevEnd = u.onend;
      var prevError = u.onerror;
      u.onstart = function (ev) {
        unlocked = true;
        if (prevStart) prevStart.call(u, ev);
      };
      u.onend = function (ev) { if (prevEnd) prevEnd.call(u, ev); };
      u.onerror = function (ev) { if (prevError) prevError.call(u, ev); };
    }

    function speak(u) {
      if (!u || !hasSpeakableText(u.text)) return;
      trackUtterance(u);
      var wait = 0;
      if (lastCancelAt && (unlocked || lastCancelWasActive)) {
        wait = settleMs - (now() - lastCancelAt);
      }
      if (beforeSpeak) {
        try {
          var extWait = Number(beforeSpeak()) || 0;
          if (extWait > wait) wait = extWait;
        } catch (_) {}
      }
      if (wait <= 0 && !pendingTimer) {
        nativeSpeak(u);
        return;
      }
      pending.push(u);
      if (!pendingTimer) {
        var gen = generation;
        pendingTimer = setTimer(function () { flushPending(gen); }, Math.max(wait, 0));
      }
    }

    function cancel() {
      generation += 1;
      pending = [];
      if (pendingTimer) {
        clearTimer(pendingTimer);
        pendingTimer = null;
      }
      var wasActive = false;
      try { wasActive = !!isActive(); } catch (_) {}
      lastCancelWasActive = wasActive;
      lastCancelAt = now();
      nativeCancel();
    }

    return {
      speak: speak,
      cancel: cancel,
      state: function () {
        return {
          generation: generation,
          lastCancelAt: lastCancelAt,
          lastCancelWasActive: lastCancelWasActive,
          unlocked: unlocked,
          pendingCount: pending.length,
          settleMs: settleMs
        };
      }
    };
  }

  function installTtsHeadGuard() {
    var synth = global.speechSynthesis;
    var Ctor = global.SpeechSynthesis;
    if (!synth || typeof synth.speak !== 'function' || typeof synth.cancel !== 'function') {
      return false;
    }
    var proto = (Ctor && Ctor.prototype) || Object.getPrototypeOf(synth);
    if (!proto || proto.speak.__ttsHeadGuard) return !!proto && !!proto.speak.__ttsHeadGuard;

    var nativeSpeak = proto.speak;
    var nativeCancel = proto.cancel;
    var guard = createTtsHeadGuard({
      speak: function (u) { return nativeSpeak.call(synth, u); },
      cancel: function () { return nativeCancel.call(synth); },
      isActive: function () { return !!(synth.speaking || synth.pending); },
      beforeSpeak: function () {
        return typeof global.__eigoFlowBeforeTtsSpeak === 'function' ? global.__eigoFlowBeforeTtsSpeak() : 0;
      }
    });
    global.__eigoFlowTtsHasPending = function () { return guard.state().pendingCount > 0; };

    function wrappedSpeak(u) { return guard.speak(u); }
    function wrappedCancel() { return guard.cancel(); }
    wrappedSpeak.__ttsHeadGuard = true;
    wrappedCancel.__ttsHeadGuard = true;

    try {
      proto.speak = wrappedSpeak;
      proto.cancel = wrappedCancel;
    } catch (_) {}
    if (proto.speak !== wrappedSpeak) {
      // Prototype not writable in this browser: shadow on the instance.
      try {
        synth.speak = wrappedSpeak;
        synth.cancel = wrappedCancel;
      } catch (_) {}
    }
    return synth.speak === wrappedSpeak || proto.speak === wrappedSpeak;
  }

  var installed = false;
  try { installed = installTtsHeadGuard(); } catch (_) { installed = false; }

  global.EigoFlowTtsHeadGuard = {
    CANCEL_SETTLE_MS: CANCEL_SETTLE_MS,
    hasSpeakableText: hasSpeakableText,
    createTtsHeadGuard: createTtsHeadGuard,
    installTtsHeadGuard: installTtsHeadGuard,
    installed: installed
  };
})(typeof window !== 'undefined' ? window : globalThis);
