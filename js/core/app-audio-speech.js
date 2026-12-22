// 役割: Web Audio効果音（sfx）・音声読み上げ（TTS）・音声認識録音・発音評価・高精度ライティング検査を担当する
// 公開する関数: window.EigoFlowAudioSpeech (create, HAS_TTS, SpeechRecAPI, sfx, soundAllowed, pickEnVoiceBase, isYesNoQuestion, buildProsodyParts, stopSpeech, speakNow, speakDialogue, stopMicRec, normalizeWords, p103ExpandTextToTokenSet, evaluatePronunciation, startMicCapture, runLocalPrecisionCheck, runOnlineLanguageToolCheck, runGeminiWritingGrader, requestSpeak, enableAudioAndSpeak)
// 依存先: window.speechSynthesis, window.SpeechRecognition, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      HAS_TTS, SpeechRecAPI, SPEEDS, KUMON_UNITS, $, cleanEn, getGeminiKey, saveData, toast, applySettingsUI, updateDojoAudioBanner
    } = app;

    /* =========================================================================
     * 5. WEB AUDIO (PENTATONIC SFX) & LOCAL-FIRST SPEECH ENGINE
     * ========================================================================= */
    let actx = null;
    // #367/#368/#393: Track Web Audio SFX settle timestamp so immediate post-answer TTS waits for any SFX tone to finish
    let sfxSettleUntilAt = 0;
    // #568: Tighten chime->TTS handoff (400ms / 200ms) while preserving >=100ms iOS suspend settle (#368/#489)
    const SFX_OK_CLEAR_MS = 270;
    const ACTX_SUSPEND_SETTLE_MS = 100;
    const SFX_NG_CLEAR_MS = 210;
    const SFX_TAP_CLEAR_MS = 140;
    let speakDelayTimer = null;
    function markSfxSettle(ms) {
      if (!soundAllowed()) return;
      const until = Date.now() + (Number(ms) || 0);
      if (until > sfxSettleUntilAt) sfxSettleUntilAt = until;
    }

    function soundAllowed() {
      if (app.isMutePlayActive()) return false;
      return app.DATA.settings.sound;
    }

    let actxResumePromise = null;
    let actxSuspendedByTts = false;
    let okChimeAudio = null;
    let okChimeDataUri = '';
    let ngChimeAudio = null;
    let ngChimeDataUri = '';
    let fanfareChimeAudio = null;
    let fanfareChimeDataUri = '';
    let lastFanfareAt = 0;

    // #506/#102/#84: Pre-synthesized 16-bit PCM WAV (G5 -> C6 ping-pong chime, 240ms)
    // Finishes cleanly before SFX_OK_CLEAR_MS (270ms) so HTMLAudio teardown never clips TTS.
    function buildOkChimeDataUri() {
      if (okChimeDataUri) return okChimeDataUri;
      if (typeof Uint8Array === 'undefined' || typeof btoa !== 'function') return '';
      try {
        const sr = 22050;
        const totalSamples = Math.floor(sr * 0.24);
        const buf = new Uint8Array(44 + totalSamples * 2);
        const wStr = (off, s) => { for (let i = 0; i < s.length; i++) buf[off + i] = s.charCodeAt(i); };
        const w32 = (off, v) => { buf[off] = v & 255; buf[off + 1] = (v >> 8) & 255; buf[off + 2] = (v >> 16) & 255; buf[off + 3] = (v >> 24) & 255; };
        const w16 = (off, v) => { buf[off] = v & 255; buf[off + 1] = (v >> 8) & 255; };
        wStr(0, 'RIFF'); w32(4, 36 + totalSamples * 2); wStr(8, 'WAVE');
        wStr(12, 'fmt '); w32(16, 16); w16(20, 1); w16(22, 1); w32(24, sr); w32(28, sr * 2); w16(32, 2); w16(34, 16);
        wStr(36, 'data'); w32(40, totalSamples * 2);
        for (let i = 0; i < totalSamples; i++) {
          const t = i / sr;
          let sample = 0;
          if (t < 0.095) {
            const env = Math.min(1, t / 0.008) * Math.exp(-t * 24);
            sample += env * (0.28 * Math.sin(2 * Math.PI * 783.99 * t) + 0.07 * Math.sin(2 * Math.PI * 1567.98 * t));
          }
          if (t >= 0.065 && t < 0.24) {
            const t2 = t - 0.065;
            const tailFade = t > 0.225 ? Math.max(0, (0.24 - t) / 0.015) : 1;
            const env2 = Math.min(1, t2 / 0.008) * Math.exp(-t2 * 16) * tailFade;
            sample += env2 * (0.30 * Math.sin(2 * Math.PI * 1046.5 * t2) + 0.075 * Math.sin(2 * Math.PI * 2093.0 * t2));
          }
          const s16 = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
          const u16 = s16 < 0 ? s16 + 65536 : s16;
          w16(44 + i * 2, u16);
        }
        let bin = '';
        for (let i = 0; i < buf.length; i += 0x8000) {
          bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        }
        okChimeDataUri = 'data:audio/wav;base64,' + btoa(bin);
        return okChimeDataUri;
      } catch (_) { return ''; }
    }

    // #568: Pre-warm WAV chime data URI eagerly (<1ms) so first sfx.ok() has zero encoding lag
    try { buildOkChimeDataUri(); } catch (_) {}

    function playOkWebAudio() {
      beep(783.99, 0.09, 'sine', 0, 0.24);
      beep(1567.98, 0.08, 'sine', 0, 0.06);
      beep(1046.5, 0.16, 'sine', 0.065, 0.26);
      beep(2093.0, 0.16, 'sine', 0.08, 0.065);
    }

    function playOkHtmlAudio() {
      if (typeof Audio !== 'function') return false;
      try {
        if (!okChimeAudio) {
          const uri = buildOkChimeDataUri();
          if (!uri) return false;
          okChimeAudio = new Audio(uri);
          okChimeAudio.preload = 'auto';
        }
        if (typeof okChimeAudio.pause === 'function' && !okChimeAudio.paused && !okChimeAudio.ended) {
          try { okChimeAudio.pause(); } catch (_) {}
        }
        okChimeAudio.currentTime = 0;
        const p = okChimeAudio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => { playOkWebAudio(); });
        }
        return true;
      } catch (_) { return false; }
    }

    // #590: Pre-synthesized gentle low buzzer WAV (290Hz -> 220Hz) for iOS Safari/PWA & post-TTS fallback
    function buildNgChimeDataUri() {
      if (ngChimeDataUri) return ngChimeDataUri;
      if (typeof Uint8Array === 'undefined' || typeof btoa !== 'function') return '';
      try {
        const sr = 22050;
        const totalSamples = Math.floor(sr * 0.22);
        const buf = new Uint8Array(44 + totalSamples * 2);
        const wStr = (off, s) => { for (let i = 0; i < s.length; i++) buf[off + i] = s.charCodeAt(i); };
        const w32 = (off, v) => { buf[off] = v & 255; buf[off + 1] = (v >> 8) & 255; buf[off + 2] = (v >> 16) & 255; buf[off + 3] = (v >> 24) & 255; };
        const w16 = (off, v) => { buf[off] = v & 255; buf[off + 1] = (v >> 8) & 255; };
        wStr(0, 'RIFF'); w32(4, 36 + totalSamples * 2); wStr(8, 'WAVE');
        wStr(12, 'fmt '); w32(16, 16); w16(20, 1); w16(22, 1); w32(24, sr); w32(28, sr * 2); w16(32, 2); w16(34, 16);
        wStr(36, 'data'); w32(40, totalSamples * 2);
        for (let i = 0; i < totalSamples; i++) {
          const t = i / sr;
          const freq = t < 0.10 ? 290 : 220;
          const env = Math.min(1, t / 0.01) * Math.exp(-t * 10);
          const sample = env * (0.24 * Math.sin(2 * Math.PI * freq * t));
          const s16 = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
          const u16 = s16 < 0 ? s16 + 65536 : s16;
          w16(44 + i * 2, u16);
        }
        let bin = '';
        for (let i = 0; i < buf.length; i += 0x8000) {
          bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        }
        ngChimeDataUri = 'data:audio/wav;base64,' + btoa(bin);
        return ngChimeDataUri;
      } catch (_) { return ''; }
    }
    try { buildNgChimeDataUri(); } catch (_) {}

    function playNgWebAudio() {
      beep(290, 0.14, 'sine', 0, 0.16);
      beep(220, 0.14, 'sine', 0.09, 0.16);
    }

    function playNgHtmlAudio() {
      if (typeof Audio !== 'function') return false;
      try {
        if (!ngChimeAudio) {
          const uri = buildNgChimeDataUri();
          if (!uri) return false;
          ngChimeAudio = new Audio(uri);
          ngChimeAudio.preload = 'auto';
        }
        if (typeof ngChimeAudio.pause === 'function' && !ngChimeAudio.paused && !ngChimeAudio.ended) {
          try { ngChimeAudio.pause(); } catch (_) {}
        }
        ngChimeAudio.currentTime = 0;
        const p = ngChimeAudio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => { playNgWebAudio(); });
        }
        return true;
      } catch (_) { return false; }
    }

    function resumeActx(ctx) {
      if (!ctx || ctx.state === 'running' || typeof ctx.resume !== 'function') return null;
      if (actxResumePromise) return actxResumePromise;
      try {
        const p = ctx.resume();
        if (p && typeof p.then === 'function') {
          actxResumePromise = p.then(() => { actxResumePromise = null; }, () => { actxResumePromise = null; });
          return actxResumePromise;
        }
      } catch (e) {}
      return null;
    }

    function ensureActx() {
      if (!soundAllowed()) return null;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!actx || actx.state === 'closed') {
          actxResumePromise = null;
          if (AC) actx = new AC();
        }
        // #367: iOS Safari/PWA enters "interrupted" after TTS or backgrounding, not just "suspended"
        if (actx && actx.state !== 'running') resumeActx(actx);
      } catch (e) {}
      return actx;
    }

    function isTtsActiveOrScheduled() {
      if (speakDelayTimer || speakStepTimer || activeUtterances.length > 0) return true;
      if (typeof global.__eigoFlowTtsHasPending === 'function' && global.__eigoFlowTtsHasPending()) return true;
      if (HAS_TTS && speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) return true;
      return false;
    }

    // #367/#489/#629/#102/#84: Keep AudioContext re-unlock active on user gestures,
    // but never resume actx while TTS is scheduled/pending/speaking (avoids OS audio ducking/cutoff)
    // and avoid waking a TTS-suspended actx when HTML5 WAV chime is available (eliminates extra +100ms suspend lag).
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const unlockAudioOnGesture = () => {
        if (!soundAllowed()) return;
        if (isTtsActiveOrScheduled()) return;
        const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(String(navigator.userAgent || ''));
        if (typeof Audio === 'function' && (isIOS || actxSuspendedByTts)) return;
        if (actx && actx.state === 'running') return;
        ensureActx();
      };
      document.addEventListener('pointerdown', unlockAudioOnGesture, { capture: true, passive: true });
      document.addEventListener('touchstart', unlockAudioOnGesture, { capture: true, passive: true });
      document.addEventListener('click', unlockAudioOnGesture, { capture: true, passive: true });
    }

    function scheduleTone(ctx, freq, dur, type, delay, gainMax, wakeLead) {
      try {
        const lead = wakeLead ? 0.025 : 0;
        const t = ctx.currentTime + lead + (delay || 0);
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gainMax || 0.14, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.11));
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + (dur || 0.11) + 0.02);
      } catch (e) {}
    }

    function beep(freq, dur, type, delay, gainMax) {
      const ctx = ensureActx();
      if (!ctx) return;
      if (ctx.state === 'running') {
        scheduleTone(ctx, freq, dur, type, delay, gainMax, false);
        return;
      }
      // #367/#489: On iOS Safari/PWA, resume() resolves asynchronously; schedule once running with small wake lead so initial tone is not clipped
      try {
        const p = resumeActx(ctx);
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (soundAllowed() && ctx.state === 'running') {
              markSfxSettle(Math.ceil(((delay || 0) + (dur || 0.11) + 0.16) * 1000));
              scheduleTone(ctx, freq, dur, type, delay, gainMax, true);
            }
          }, () => {});
        } else {
          scheduleTone(ctx, freq, dur, type, delay, gainMax, true);
        }
      } catch (e) {}
    }

    const sfx = {
      tap: () => {
        if (HAS_TTS && speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending)) return;
        markSfxSettle(SFX_TAP_CLEAR_MS);
        beep(580, 0.06, 'triangle', 0, 0.1);
      },
      pop: (n) => {
        markSfxSettle(220);
        const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
        beep(scale[(n || 0) % scale.length], 0.12, 'triangle', 0, 0.15);
      },
      msg: () => { markSfxSettle(SFX_NG_CLEAR_MS); beep(880, 0.09, 'sine', 0, 0.12); beep(1174.66, 0.12, 'sine', 0.09, 0.12); },
      nudge: () => {
        if (!soundAllowed()) return;
        markSfxSettle(SFX_NG_CLEAR_MS);
        const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(String(navigator.userAgent || ''));
        if (typeof Audio === 'function' && (isIOS || actxSuspendedByTts || !actx || actx.state !== 'running')) {
          if (playNgHtmlAudio()) return;
        }
        playNgWebAudio();
      },
      ng: () => {
        if (!soundAllowed()) return;
        markSfxSettle(SFX_NG_CLEAR_MS);
        const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(String(navigator.userAgent || ''));
        if (typeof Audio === 'function' && (isIOS || actxSuspendedByTts || !actx || actx.state !== 'running')) {
          if (playNgHtmlAudio()) return;
        }
        playNgWebAudio();
      },
      // #239/#367/#368/#489/#506/#102/#84: Crisp two-tone "Ping-Pong" chime (G5 -> C6 + gentle harmonic)
      // Falls back to Web Audio automatically if HTML5 Audio play() rejects so chime never drops silently.
      ok: () => {
        if (!soundAllowed()) return;
        markSfxSettle(SFX_OK_CLEAR_MS);
        const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(String(navigator.userAgent || ''));
        if (typeof Audio === 'function' && (isIOS || actxSuspendedByTts || !actx || actx.state !== 'running')) {
          if (playOkHtmlAudio()) return;
        }
        playOkWebAudio();
      },
      // #240/#86: Celebratory result fanfare (C5 -> E5 -> G5 -> C6+E6 chord) with HTMLAudio fallback for iOS/post-TTS
      fanfare: () => {
        if (!soundAllowed()) return;
        const now = Date.now();
        if (now - lastFanfareAt < 450) return;
        lastFanfareAt = now;
        markSfxSettle(650);
        const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(String(navigator.userAgent || ''));
        if (typeof Audio === 'function' && (isIOS || actxSuspendedByTts || !actx || actx.state !== 'running')) {
          try {
            if (!fanfareChimeDataUri && typeof Uint8Array !== 'undefined' && typeof btoa === 'function') {
              const sr = 22050, totalSamples = Math.floor(sr * 0.62);
              const buf = new Uint8Array(44 + totalSamples * 2);
              const wStr = (off, s) => { for (let i = 0; i < s.length; i++) buf[off + i] = s.charCodeAt(i); };
              const w32 = (off, v) => { buf[off] = v & 255; buf[off + 1] = (v >> 8) & 255; buf[off + 2] = (v >> 16) & 255; buf[off + 3] = (v >> 24) & 255; };
              const w16 = (off, v) => { buf[off] = v & 255; buf[off + 1] = (v >> 8) & 255; };
              wStr(0, 'RIFF'); w32(4, 36 + totalSamples * 2); wStr(8, 'WAVE');
              wStr(12, 'fmt '); w32(16, 16); w16(20, 1); w16(22, 1); w32(24, sr); w32(28, sr * 2); w16(32, 2); w16(34, 16);
              wStr(36, 'data'); w32(40, totalSamples * 2);
              const segs = [[0.00, 0.11, [523.25], 0.22], [0.08, 0.11, [659.25], 0.23], [0.16, 0.13, [783.99], 0.24], [0.25, 0.36, [1046.5, 1318.51, 2093.0], 0.26]];
              for (let i = 0; i < totalSamples; i++) {
                const t = i / sr;
                let sample = 0;
                for (let k = 0; k < segs.length; k++) {
                  const st = segs[k][0], dur = segs[k][1], freqs = segs[k][2], amp = segs[k][3];
                  if (t >= st && t < st + dur) {
                    const lt = t - st;
                    const env = Math.min(1, lt / 0.008) * Math.exp(-lt * (k === 3 ? 6.5 : 14));
                    let sum = 0;
                    for (let f = 0; f < freqs.length; f++) sum += Math.sin(2 * Math.PI * freqs[f] * lt) / freqs.length;
                    sample += env * amp * sum;
                  }
                }
                const s16 = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
                w16(44 + i * 2, s16 < 0 ? s16 + 65536 : s16);
              }
              let bin = '';
              for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
              fanfareChimeDataUri = 'data:audio/wav;base64,' + btoa(bin);
            }
            if (fanfareChimeDataUri) {
              if (!fanfareChimeAudio) { fanfareChimeAudio = new Audio(fanfareChimeDataUri); fanfareChimeAudio.preload = 'auto'; }
              fanfareChimeAudio.currentTime = 0;
              const p = fanfareChimeAudio.play();
              if (p && typeof p.catch === 'function') p.catch(() => {});
              return;
            }
          } catch (_) {}
        }
        const notes = [
          [523.25, 0.11, 0.00, 0.13],
          [659.25, 0.11, 0.08, 0.14],
          [783.99, 0.13, 0.16, 0.15],
          [1046.5, 0.34, 0.25, 0.17],
          [1318.51, 0.34, 0.25, 0.11],
          [2093.0, 0.28, 0.25, 0.04]
        ];
        notes.forEach(([f, dur, delay, gain]) => beep(f, dur, 'sine', delay, gain));
      }
    };

    function pickEnVoiceBase() {
      if (!HAS_TTS) return null;
      const vs = speechSynthesis.getVoices().filter(v => /^en[-_]?/i.test(v.lang));
      // #102/#84: Strictly prefer localService voices first to avoid cloud TTS startup lag (~300-500ms) and mid-sentence 1s cutoffs
      return vs.find(v => v.localService && /^en[-_]US$/i.test(v.lang) && /Enhanced|Premium|Natural|Siri/i.test(v.name))
        || vs.find(v => v.localService && /^en[-_]US$/i.test(v.lang) && /Samantha|Ava|Allison|Aaron|Google US English/i.test(v.name))
        || vs.find(v => v.localService && /^en[-_]US$/i.test(v.lang))
        || vs.find(v => v.localService)
        || vs.find(v => /^en[-_]US$/i.test(v.lang) && /Enhanced|Premium|Natural|Siri|Google US English/i.test(v.name))
        || vs.find(v => /^en[-_]US$/i.test(v.lang))
        || vs[0] || null;
    }

    function isYesNoQuestion(text) {
      const t = cleanEn(text);
      if (!t || !/\?\s*$/.test(t)) return false;
      if (/^(?:what|who|whom|whose|which|where|when|why|how)\b/i.test(t)) return false;
      return true;
    }

    function buildProsodyParts(text, rate, basePitch) {
      const t = cleanEn(text);
      const pitch = typeof basePitch === 'number' ? basePitch : 1.0;
      return [{ text: t, rate, pitch }];
    }

    function suspendActxQuietly() {
      if (actx && actx.state === 'running' && typeof actx.suspend === 'function') {
        actxSuspendedByTts = true;
        try {
          const p = actx.suspend();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (_) {}
        return true;
      }
      return false;
    }

    function suspendActxForTts() {
      const sfxWait = getSfxOkWaitMs();
      if (sfxWait > 0) return sfxWait;
      if (suspendActxQuietly()) return ACTX_SUSPEND_SETTLE_MS;
      return 0;
    }
    global.__eigoFlowBeforeTtsSpeak = suspendActxForTts;

    let speakSeqGen = 0;
    let speakStepTimer = null;
    let speakWatchTimer = null;
    let activeUtterances = [];

    function stopSpeech() {
      speakSeqGen++;
      if (speakDelayTimer && typeof clearTimeout === 'function') {
        clearTimeout(speakDelayTimer);
        speakDelayTimer = null;
      }
      if (speakStepTimer && typeof clearTimeout === 'function') {
        clearTimeout(speakStepTimer);
        speakStepTimer = null;
      }
      if (speakWatchTimer && typeof clearTimeout === 'function') {
        clearTimeout(speakWatchTimer);
        speakWatchTimer = null;
      }
      activeUtterances.length = 0;
      if (HAS_TTS) {
        try {
          const guardPending = typeof global.__eigoFlowTtsHasPending === 'function' && global.__eigoFlowTtsHasPending();
          if (speechSynthesis.speaking || speechSynthesis.pending || guardPending) {
            speechSynthesis.cancel();
          }
        } catch (e) {}
      }
      const w = $('playWave');
      if (w) w.classList.remove('on');
    }

    function getSfxOkWaitMs() {
      if (!sfxSettleUntilAt) return 0;
      const remain = sfxSettleUntilAt - Date.now();
      return remain > 0 ? remain : 0;
    }

    function calcUtteranceWatchMs(text, rate) {
      const len = String(text || '').length;
      const r = (typeof rate === 'number' && rate > 0) ? rate : 1.0;
      return Math.min(18000, Math.max(2600, Math.round((len * 110) / r) + 2200));
    }

    function playUtteranceQueueSequentially(queue, opts) {
      const cfg = opts || {};
      const w = $('playWave');
      if (!queue.length || !HAS_TTS || !soundAllowed()) {
        if (w) w.classList.remove('on');
        return;
      }
      const gen = ++speakSeqGen;
      if (speakStepTimer && typeof clearTimeout === 'function') {
        clearTimeout(speakStepTimer);
        speakStepTimer = null;
      }
      if (speakWatchTimer && typeof clearTimeout === 'function') {
        clearTimeout(speakWatchTimer);
        speakWatchTimer = null;
      }
      activeUtterances = [];
      let playedAny = false;
      let errorCount = 0;
      if (w) w.classList.add('on');

      const clearWatch = () => {
        if (speakWatchTimer && typeof clearTimeout === 'function') {
          clearTimeout(speakWatchTimer);
          speakWatchTimer = null;
        }
      };

      const finish = (allFailed) => {
        if (gen !== speakSeqGen) return;
        clearWatch();
        if (speakStepTimer && typeof clearTimeout === 'function') {
          clearTimeout(speakStepTimer);
          speakStepTimer = null;
        }
        activeUtterances = [];
        if (w) w.classList.remove('on');
        if (typeof cfg.onComplete === 'function') cfg.onComplete(allFailed);
      };

      const playAt = (qIdx) => {
        if (gen !== speakSeqGen || !HAS_TTS || !soundAllowed()) return;
        if (qIdx >= queue.length) {
          finish(errorCount > 0 && !playedAny);
          return;
        }
        const item = queue[qIdx];
        const u = new SpeechSynthesisUtterance(item.text);
        u.lang = item.voice ? item.voice.lang : 'en-US';
        if (item.voice) u.voice = item.voice;
        u.rate = item.rate;
        u.pitch = item.pitch;
        u.volume = 1.0;
        activeUtterances.push(u);

        let settled = false;
        const advance = (gapMs) => {
          if (settled || gen !== speakSeqGen) return;
          settled = true;
          clearWatch();
          if (qIdx + 1 >= queue.length) {
            finish(errorCount > 0 && !playedAny);
            return;
          }
          const delay = (typeof gapMs === 'number' && gapMs > 0) ? gapMs : 0;
          if (delay > 0 && typeof setTimeout === 'function') {
            speakStepTimer = setTimeout(() => {
              speakStepTimer = null;
              playAt(qIdx + 1);
            }, delay);
          } else {
            playAt(qIdx + 1);
          }
        };

        u.onstart = () => {
          if (gen !== speakSeqGen) return;
          playedAny = true;
          if (typeof cfg.onItemStart === 'function') cfg.onItemStart(item, qIdx);
        };
        u.onend = () => {
          if (gen !== speakSeqGen) return;
          playedAny = true;
          const nextItem = queue[qIdx + 1];
          const gapMs = (typeof cfg.getGapMs === 'function' && nextItem) ? cfg.getGapMs(item, nextItem) : 0;
          advance(gapMs);
        };
        u.onerror = (ev) => {
          if (gen !== speakSeqGen) return;
          const errType = ev && ev.error ? String(ev.error) : '';
          if (errType === 'canceled' || errType === 'interrupted') {
            if (!settled) {
              settled = true;
              clearWatch();
            }
            return;
          }
          errorCount++;
          advance(40);
        };

        if (typeof setTimeout === 'function' && (queue.length > 1 || typeof cfg.onComplete === 'function')) {
          let watchChecks = 0;
          const armWatch = (delayMs) => {
            clearWatch();
            speakWatchTimer = setTimeout(() => {
              speakWatchTimer = null;
              if (settled || gen !== speakSeqGen) return;
              const busy = !!(speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending));
              if (busy && watchChecks < 12) {
                watchChecks++;
                armWatch(900);
                return;
              }
              advance(40);
            }, delayMs);
          };
          armWatch(calcUtteranceWatchMs(item.text, item.rate));
        }

        try {
          if (okChimeAudio && typeof okChimeAudio.pause === 'function' && !okChimeAudio.paused && !okChimeAudio.ended) {
            try { okChimeAudio.pause(); } catch (_) {}
          }
          if (ngChimeAudio && typeof ngChimeAudio.pause === 'function' && !ngChimeAudio.paused && !ngChimeAudio.ended) {
            try { ngChimeAudio.pause(); } catch (_) {}
          }
          if (speechSynthesis.paused && typeof speechSynthesis.resume === 'function') {
            try { speechSynthesis.resume(); } catch (_) {}
          }
          speechSynthesis.speak(u);
        } catch (_) {
          errorCount++;
          advance(0);
        }
      };

      playAt(0);
    }

    function runSpeakNow(list, rateOverride) {
      if (!HAS_TTS || !soundAllowed()) return;
      const voice = app.pickEnVoice();
      const rate = rateOverride || SPEEDS[app.DATA.settings.speedIdx] || 1.0;
      const queue = [];
      list.forEach((t) => {
        buildProsodyParts(t, rate, 1.0).forEach((p, pIdx) => {
          queue.push({ ...p, voice, isFirstOfLine: pIdx === 0 });
        });
      });
      playUtteranceQueueSequentially(queue, {
        getGapMs: (_curr, next) => (next && next.isFirstOfLine ? 80 : 0)
      });
    }

    function scheduleSpeakAfterAudioSettle(runFn) {
      // #368/#489: Let sfx.ok ping-pong chime finish, then suspend AudioContext and wait ACTX_SUSPEND_SETTLE_MS before starting TTS so audio route teardown never injects head noise
      const waitMs = suspendActxForTts();
      if (waitMs > 0 && typeof setTimeout === 'function') {
        speakDelayTimer = setTimeout(() => {
          speakDelayTimer = null;
          if (!HAS_TTS || !soundAllowed()) return;
          if (suspendActxQuietly()) {
            speakDelayTimer = setTimeout(() => {
              speakDelayTimer = null;
              if (!HAS_TTS || !soundAllowed()) return;
              runFn();
            }, ACTX_SUSPEND_SETTLE_MS);
            return;
          }
          runFn();
        }, waitMs);
        return;
      }
      runFn();
    }

    function speakNow(texts, rateOverride) {
      if (!HAS_TTS || !soundAllowed()) return;
      stopSpeech();
      const list = [].concat(texts).map(cleanEn).filter(Boolean);
      if (!list.length) return;
      scheduleSpeakAfterAudioSettle(() => runSpeakNow(list, rateOverride));
    }

    function pickDialogueVoices() {
      if (!HAS_TTS) return { female: null, male: null, narrator: null };
      const enVoices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      if (!enVoices.length) return { female: null, male: null, narrator: null };
      const fRx = /(samantha|karen|victoria|moira|tessa|fiona|ava|allison|susan|zira|jenny|aria|female|google us english|serena|kate)/i;
      const mRx = /(daniel|alex|aaron|arthur|oliver|fred|david|mark|guy|male|google uk english male|tom|nathan)/i;
      const female = enVoices.find(v => fRx.test(v.name)) || enVoices[0];
      const male = enVoices.find(v => mRx.test(v.name) && v !== female) || enVoices.find(v => v !== female) || enVoices[0];
      const narrator = enVoices.find(v => v !== female && v !== male) || female;
      return { female, male, narrator };
    }

    function speakDialogue(lines, onSpeakerChange, rateOverride) {
      if (!HAS_TTS || !soundAllowed()) return;
      stopSpeech();
      const list = [].concat(lines).map(cleanEn).filter(Boolean);
      if (!list.length) return;
      scheduleSpeakAfterAudioSettle(() => runSpeakDialogue(list, onSpeakerChange, rateOverride));
    }

    const P641_FEMALE_NAMES = /\b(lisa|mary|emma|yuki|anna|amy|sara|sarah|kate|meg|mika|yui|rina|hana|naomi|nancy|susan|jane|lucy|emily|mia|olivia|chloe|nina|may|keiko|ayaka|haruka|sakura|aoi|mio|karen|linda|helen|mom|mother|mrs\.|ms\.|miss)\b/i;
    const P641_MALE_NAMES = /\b(tom|ken|mike|bob|sam|ben|dan|tim|jim|jack|john|paul|peter|mark|rick|alex|nick|chris|david|kevin|ryan|eric|takumi|kenta|daiki|ren|sora|hiro|taro|kenji|ryo|sho|yuji|dad|father|mr\.)\b/i;

    function detectVocativeGender641(line) {
      const s = String(line || '').trim();
      if (!s) return null;
      const mEnd = s.match(/,\s*((?:mr\.|mrs\.|ms\.|miss\s+)?[a-z]+)\s*[?.!]*$/i);
      const mStart = s.match(/^((?:mr\.|mrs\.|ms\.|miss\s+)?[a-z]+)\s*,/i);
      const cand = (mEnd && mEnd[1]) || (mStart && mStart[1]) || '';
      if (!cand) return null;
      if (P641_FEMALE_NAMES.test(cand)) return 'female';
      if (P641_MALE_NAMES.test(cand)) return 'male';
      return null;
    }

    function detectDialogueRoles641(list) {
      const roles = list.map((t, idx) => {
        if (/^question:/i.test(t)) return 'narrator';
        return idx % 2 === 0 ? 'female' : 'male';
      });
      const dlgIdx = [];
      list.forEach((t, idx) => { if (!/^question:/i.test(t)) dlgIdx.push(idx); });
      if (dlgIdx.length >= 2) {
        const iA = dlgIdx[0], iB = dlgIdx[1];
        const gBFromA = detectVocativeGender641(list[iA]);
        const gAFromB = detectVocativeGender641(list[iB]);
        if (gBFromA) {
          roles[iB] = gBFromA;
          roles[iA] = gBFromA === 'female' ? 'male' : 'female';
        } else if (gAFromB) {
          roles[iA] = gAFromB;
          roles[iB] = gAFromB === 'female' ? 'male' : 'female';
        }
        dlgIdx.forEach((i, k) => {
          if (k >= 2) roles[i] = k % 2 === 0 ? roles[iA] : roles[iB];
        });
      }
      return roles;
    }

    function runSpeakDialogue(list, onSpeakerChange, rateOverride) {
      const voices = pickDialogueVoices();
      const rate = (typeof rateOverride === 'number' && rateOverride > 0) ? rateOverride : (SPEEDS[app.DATA.settings.speedIdx] || 1.0);
      const roles = detectDialogueRoles641(list);

      const queue = [];
      let dlgTurn = 0;
      list.forEach((t, idx) => {
        const isQ = /^question:/i.test(t);
        const role = roles[idx] || (isQ ? 'narrator' : 'female');
        const speakerLabel = isQ ? 'narrator' : (dlgTurn % 2 === 0 ? 'A' : 'B');
        if (!isQ) dlgTurn++;
        const v = voices[role] || app.pickEnVoice();
        const baseRate = isQ ? Math.max(0.85, rate * 0.95) : rate;
        const basePitch = role === 'female' ? 1.12 : (role === 'male' ? 0.84 : 1.0);
        const parts = buildProsodyParts(t, baseRate, basePitch);
        parts.forEach((p, pIdx) => {
          queue.push({ ...p, voice: v, role, speakerLabel, isFirstOfLine: pIdx === 0 });
        });
      });

      playUtteranceQueueSequentially(queue, {
        onItemStart: (item) => {
          if (item.isFirstOfLine && onSpeakerChange) {
            if (item.role === 'narrator') {
              onSpeakerChange('🎙 Question 読み上げ中...');
            } else {
              const icon = item.role === 'female' ? '👩' : '👨';
              const gLbl = item.role === 'female' ? '女性役' : '男性役';
              onSpeakerChange(`${icon} 話者${item.speakerLabel || 'A'}（${gLbl}）発話中...`);
            }
          }
        },
        getGapMs: (_curr, next) => {
          if (!next || !next.isFirstOfLine) return 20;
          return next.role === 'narrator' ? 2000 : 350;
        },
        onComplete: (allFailed) => {
          if (!onSpeakerChange) return;
          if (allFailed) {
            onSpeakerChange('⚠ 音声を再生できませんでした（端末の音声設定を確認するか、「📄 文字で見る（スクリプト）」で進めてください）');
          } else {
            onSpeakerChange('🔊 再生完了');
          }
        }
      });
    }

    // Web Speech Recognition (Pronunciation & Speaking Assessment)

    function stopMicRec() {
      if (app.activeRec) {
        try { app.activeRec.stop(); } catch (_) {}
        app.activeRec = null;
      }
    }

    function normalizeWords(str) {
      return String(str || '').toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').split(/\s+/).filter(Boolean);
    }

    const P103_NUM_WORDS = {
      '0':'zero','1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','7':'seven','8':'eight','9':'nine','10':'ten',
      '11':'eleven','12':'twelve','13':'thirteen','14':'fourteen','15':'fifteen','16':'sixteen','17':'seventeen','18':'eighteen','19':'nineteen',
      '20':'twenty','25':'twenty five','30':'thirty','40':'forty','45':'forty five','50':'fifty','60':'sixty','70':'seventy','80':'eighty','90':'ninety',
      '100':'one hundred','200':'two hundred','300':'three hundred','500':'five hundred','1000':'one thousand',
      '1st':'first','2nd':'second','3rd':'third','4th':'fourth','5th':'fifth'
    };
    const P103_CONTRACTIONS = {
      "don't":'do not',"doesn't":'does not',"didn't":'did not',"can't":'can not',"won't":'will not',
      "isn't":'is not',"aren't":'are not',"wasn't":'was not',"weren't":'were not',"haven't":'have not',"hasn't":'has not',
      "i'm":'i am',"you're":'you are',"he's":'he is',"she's":'she is',"it's":'it is',"we're":'we are',"they're":'they are',
      "i've":'i have',"you've":'you have',"we've":'we have',"they've":'they have',"i'll":'i will',"you'll":'you will',
      "he'll":'he will',"she'll":'she will',"we'll":'we will',"they'll":'they will',"let's":'let us',
      "that's":'that is',"there's":'there is',"what's":'what is',"who's":'who is',"where's":'where is'
    };
    const P103_HOMOPHONE_GROUPS = [
      ['to','too','two'],['for','four'],['there','their','theyre'],['see','sea'],['right','write'],
      ['know','no'],['by','buy','bye'],['sun','son'],['one','won'],['hour','our'],['hours','ours'],
      ['here','hear'],['meet','meat'],['week','weak'],['flower','flour'],['read','red'],['new','knew'],
      ['wait','weight'],['peace','piece'],['break','brake'],['wear','where'],['weather','whether'],
      ['wood','would'],['ate','eight'],['blue','blew'],['cent','sent','scent'],['dear','deer'],
      ['fair','fare'],['great','grate'],['hi','high'],['hole','whole'],['knight','night'],
      ['made','maid'],['mail','male'],['main','mane'],['pair','pear'],['plain','plane'],
      ['rain','reign'],['road','rode'],['sail','sale'],['scene','seen'],['some','sum'],
      ['stair','stare'],['steal','steel'],['tail','tale'],['threw','through'],['way','weigh'],
      ['which','witch'],['your','youre']
    ];
    const P103_HOMO_MAP = (() => {
      const m = Object.create(null);
      for (const grp of P103_HOMOPHONE_GROUPS) {
        const key = grp[0];
        for (const w of grp) m[w] = key;
      }
      return m;
    })();
    const P103_JP_PROPER = new Set([
      'momo','yumi',"yumi's",'ken',"ken's",'hana','saki','kato','riku','kyoto','aoi',"aoi's",'mio',"mio's",'daiki',
      'tokyo','osaka','hokkaido','okinawa','fukuoka','nagoya','yokohama','sapporo','sendai','nara','hiroshima','fuji',
      'tanaka','suzuki','sato','yamada','takahashi','watanabe','ito','nakamura','kobayashi','taro','hanako','yuki',
      'haruka','ren','yuto','sora','kaito','akira','sumire','kenta','emi','yuta','haruto','sakura','meiko'
    ]);

    function p103ExpandTextToTokenSet(textOrAlts) {
      const inputs = Array.isArray(textOrAlts) ? textOrAlts : [textOrAlts];
      const set = new Set();
      const addTok = (t) => {
        if (!t) return;
        set.add(t);
        const stripped = t.replace(/'/g, '');
        if (stripped) set.add(stripped);
        if (P103_HOMO_MAP[stripped]) set.add('~h:' + P103_HOMO_MAP[stripped]);
      };
      for (const rawInput of inputs) {
        let s = String(rawInput || '').toLowerCase();
        // Time expressions like 6:30 -> "6 30"
        s = s.replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, mm) => h + ' ' + (mm === '00' ? '' : String(Number(mm))));
        const toks = normalizeWords(s);
        for (const t of toks) {
          addTok(t);
          if (P103_NUM_WORDS[t]) {
            P103_NUM_WORDS[t].split(' ').forEach(addTok);
          } else if (/^\d{2}$/.test(t)) {
            const tens = String(Math.floor(Number(t) / 10) * 10);
            const ones = String(Number(t) % 10);
            if (P103_NUM_WORDS[tens]) addTok(P103_NUM_WORDS[tens]);
            if (ones !== '0' && P103_NUM_WORDS[ones]) addTok(P103_NUM_WORDS[ones]);
          }
          if (P103_CONTRACTIONS[t]) {
            P103_CONTRACTIONS[t].split(' ').forEach(addTok);
          }
        }
      }
      return set;
    }

    function evaluatePronunciation(targetText, spokenTextOrAlts) {
      const targetWords = normalizeWords(targetText);
      const spokenSet = p103ExpandTextToTokenSet(spokenTextOrAlts);
      const spokenList = [...spokenSet].filter(x => !x.startsWith('~h:'));
      let hit = 0;
      let scoredTotal = 0;
      const details = targetWords.map(w => {
        const cleanW = w.replace(/'/g, '');
        if (P103_JP_PROPER.has(w) || P103_JP_PROPER.has(cleanW)) {
          return { w, ok: true, skippedProper: true };
        }
        scoredTotal++;
        const candTargets = [w, cleanW];
        if (P103_NUM_WORDS[w]) candTargets.push(...P103_NUM_WORDS[w].split(' '));
        if (P103_CONTRACTIONS[w]) {
          const parts = P103_CONTRACTIONS[w].split(' ');
          const allPartsHit = parts.every(p => spokenSet.has(p) || (P103_HOMO_MAP[p] && spokenSet.has('~h:' + P103_HOMO_MAP[p])));
          if (allPartsHit) { hit++; return { w, ok: true }; }
        }
        let ok = candTargets.some(cw => spokenSet.has(cw) || (P103_HOMO_MAP[cw] && spokenSet.has('~h:' + P103_HOMO_MAP[cw])));
        if (!ok && cleanW.length > 3) {
          ok = spokenList.some(sw => sw.startsWith(cleanW.slice(0, 3)) && Math.abs(sw.length - cleanW.length) <= 2);
        }
        if (ok) hit++;
        return { w, ok };
      });
      const pct = scoredTotal ? Math.round((hit / scoredTotal) * 100) : 100;
      return { pct, hit, total: scoredTotal, details };
    }

    function startMicCapture(btnEl, onTranscript, onError) {
      if (!SpeechRecAPI) {
        toast('このブラウザはマイク音声認識に対応していません（Chrome / Safari推奨）');
        if (onError) onError('unsupported');
        return;
      }
      if (app.activeRec) {
        stopMicRec();
        btnEl.classList.remove('recording');
        return;
      }
      stopSpeech();
      const rec = new SpeechRecAPI();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      app.activeRec = rec;
      const origTxt = btnEl.textContent;
      btnEl.classList.add('recording');
      btnEl.textContent = '🔴 聞き取り中...（話し終わると自動判定）';

      rec.onresult = (ev) => {
        const tr = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
        if (onTranscript) onTranscript(tr);
      };
      const showMicFallbackNotice = () => {
        const msg = '🔇 マイクが使えない環境です（声なしOK）：キーボード入力または「声なし完了／答えを確認」でそのまま進められます。';
        if (btnEl && btnEl.parentNode) {
          let note = btnEl.parentNode.querySelector('.mic-fallback-notice');
          if (!note) {
            note = document.createElement('div');
            note.className = 'mic-fallback-notice';
            note.setAttribute('role', 'status');
            btnEl.parentNode.appendChild(note);
          }
          note.textContent = msg;
          note.hidden = false;
        }
        toast('🔇 マイクが使えません（キーボード入力・声なし手順で続けられます）');
      };
      rec.onerror = (ev) => {
        showMicFallbackNotice();
        if (onError) onError(ev.error);
      };
      rec.onend = () => {
        app.activeRec = null;
        btnEl.classList.remove('recording');
        btnEl.textContent = origTxt;
      };
      try { rec.start(); } catch (e) {
        app.activeRec = null;
        btnEl.classList.remove('recording');
        btnEl.textContent = origTxt;
        showMicFallbackNotice();
      }
    }

    // Local Grammar & Levenshtein Spell Checker + Online LanguageTool + Optional Gemini AI Grader
    let _localDict = null;
    function getLocalEnDict() {
      if (_localDict) return _localDict;
      const base = ('i a an the am is are was were be been being have has had do does did will would can could may might must should shall ' +
        'this that these those it they we you he she me him her us them my your his its our their mine yours ours theirs ' +
        'in on at to for of with from by about into over under after before between during through without because if when while though although ' +
        'and but or so yet not no yes very too also much many more most some any all every each other another few little both ' +
        'first second third finally therefore however example opinion reason reasons agree disagree think believe know want like love enjoy prefer ' +
        'good better best bad worse worst big small new old young long short high low easy hard difficult important interesting fun nice great wonderful ' +
        'delicious healthy health happy glad sorry busy tired free safe clean dirty hot cold warm cool sunny rainy snowy ' +
        'go goes went gone come came see saw seen eat ate eaten drink drank drunk make made take took taken give gave given get got ' +
        'play played study studied read write wrote written speak spoke spoken listen watch walk run ran swim swam buy bought bring brought ' +
        'visit visited stay stayed live lived learn learned help helped join joined choose chose chosen use used work worked cook cooked clean cleaned ' +
        'travel foreign country countries japan japanese english math science history music art sports soccer tennis baseball basketball ' +
        'school student students teacher teachers friend friends family mother father sister brother parents home house room park library station ' +
        'book books movie movies food water milk tea coffee cake fruit apple apples vegetable vegetables dog cat animal animals ' +
        'day days week weeks weekend weekends month year years time today tomorrow yesterday morning afternoon evening night ' +
        'club team hobby hobbies culture cultures nature environment world people person child children life future email letter thank thanks hi dear best regards').split(/\s+/);
      const set = new Set(base);
      // Index all words from KUMON_UNITS & EIKEN_EXAM_DATA automatically
      const addStr = (s) => { (String(s || '').toLowerCase().match(/[a-z]+/g) || []).forEach(w => set.add(w)); };
      if (typeof KUMON_UNITS !== 'undefined') KUMON_UNITS.forEach(u => ['words','idioms','grammar'].forEach(st => (u[st] || []).forEach(r => addStr(r[1]))));
      if (typeof app.EIKEN_EXAM_DATA !== 'undefined') Object.values(app.EIKEN_EXAM_DATA).forEach(d => {
        (d.vocab || []).forEach(x => { addStr(x.q); addStr(x.full); });
        (d.reading || []).forEach(p => addStr(p.passage));
        (d.writing || []).forEach(w => addStr(w.model));
      });
      _localDict = set;
      return set;
    }

    function levenshtein(a, b) {
      if (Math.abs(a.length - b.length) > 2) return 3;
      const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
      for (let j = 1; j <= b.length; j++) dp[0][j] = j;
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
      }
      return dp[a.length][b.length];
    }

    function runLocalPrecisionCheck(text) {
      const issues = [];
      const rules = [
        { rx: /\bI\s+(is|are)\b/g, msg: '主語 I の後ろのbe動詞は am（過去は was）にします。' },
        { rx: /\b(He|She|It)\s+(am|are)\b/gi, msg: 'He / She / It の後ろのbe動詞は is（過去は was）にします。' },
        { rx: /\b(We|They|You)\s+(am|is)\b/gi, msg: 'We / They / You の後ろのbe動詞は are（過去は were）にします。' },
        { rx: /\b(can|will|must|should|would|could|may|didn't|did not|doesn't|does not|don't|do not|to)\s+(went|saw|ate|bought|came|plays|studies|likes|reads|writes|is|are|was|were)\b/gi, msg: '助動詞・did/does・to の後ろは「動詞の原形」にします。' },
        { rx: /\ba\s+(?!uni|use|usu|eu|one|once)[aeiou][a-z]+/gi, msg: '母音（a/e/i/o/u）の音で始まる語の前は a ではなく an にします（例: an apple）。' },
        { rx: /\b(enjoy|finish|stop)\s+to\s+[a-z]+/gi, msg: 'enjoy / finish / stop の後ろは to 不定詞ではなく動名詞（~ing）にします。' },
        { rx: /(^|[\s"'(])i(?:'m|'ve|'ll|'d)?(?=$|[\s,.!?)"'])/g, msg: '「私」を表す I（I\'m / I\'ve 等も含む）は文中でも必ず大文字にします。' },
        { rx: /[.!?]\s+[a-z]/g, msg: 'ピリオドや疑問符の直後の新しい文は、必ず大文字で始めます。' },
        { rx: /[a-z][.!?][A-Za-z]/g, msg: 'ピリオド・疑問符・感嘆符の後ろには半角スペースを1つ入れます。' },
        { rx: /\b(He|She|It)\s+don't\b/gi, msg: 'He / She / It の否定は don\'t ではなく doesn\'t にします。' },
        { rx: /\b(I|You|We|They)\s+doesn't\b/gi, msg: 'I / You / We / They の否定は doesn\'t ではなく don\'t にします。' },
        { rx: /(?:^|[.!?]\s+)(He|She|It)\s+have\b/g, msg: 'He / She / It の後ろの have は三単現の has にします。' },
        { rx: /\b(I|You|We|They)\s+has\b/gi, msg: 'I / You / We / They の後ろは has ではなく have にします。' },
        { rx: /\b(can|will|should|must|could|would|may)\s+to\b/gi, msg: '助動詞（can / will / should 等）の後ろに to は不要です。' },
        { rx: /\bvery\s+(like|enjoy|want|love)\b/gi, msg: 'very like / very enjoy は不自然です（really like / enjoy ... very much にしよう）。' },
        { rx: /\bwant\s+(go|eat|play|study|visit|see|buy|make|be|have|read|watch|travel|live)\b/gi, msg: 'want の後ろに動詞を置くときは want to + 原形 にします。' },
        { rx: /\b([a-z]+)\s+\1\b/gi, msg: '同じ単語が2回連続しています。' },
        { rx: /\b(country|city|family|hobby|party|story|study|baby|library|activity|diary|factory)s\b/gi, msg: '子音字＋y の複数形・三単現は y を ies に変えます（例: country → countries）。' }
      ];
      rules.forEach(r => {
        const m = text.match(r.rx);
        if (m) issues.push(`⚠ 文法「${m[0].trim()}」：${r.msg}`);
      });

      // Spell check against indexed dictionary
      const dict = getLocalEnDict();
      const rawWords = text.match(/[A-Za-z]+/g) || [];
      const checked = new Set();
      rawWords.forEach(w => {
        const lw = w.toLowerCase();
        if (lw.length <= 2 || checked.has(lw) || /^[A-Z]/.test(w) && text.indexOf(w) > 0) return; // skip proper nouns
        checked.add(lw);
        const inDictWithInflection = (word) => {
          if (dict.has(word)) return true;
          const stems = [];
          if (word.endsWith('s')) stems.push(word.slice(0, -1));
          if (word.endsWith('es')) stems.push(word.slice(0, -2));
          if (word.endsWith('ies')) stems.push(word.slice(0, -3) + 'y');
          if (word.endsWith('ed')) {
            stems.push(word.slice(0, -2));
            stems.push(word.slice(0, -1)); // e.g. liked -> like
            const mDbl = word.match(/^(.+?)([bcdfghjklmnpqrstvwxyz])\2ed$/);
            if (mDbl) stems.push(mDbl[1] + mDbl[2]);
          }
          if (word.endsWith('ied')) stems.push(word.slice(0, -3) + 'y');
          if (word.endsWith('ing')) {
            const base = word.slice(0, -3);
            stems.push(base, base + 'e');
            const mDbl = word.match(/^(.+?)([bcdfghjklmnpqrstvwxyz])\2ing$/);
            if (mDbl) stems.push(mDbl[1] + mDbl[2]);
          }
          if (word.endsWith('er')) stems.push(word.slice(0, -2), word.slice(0, -1));
          if (word.endsWith('est')) stems.push(word.slice(0, -3), word.slice(0, -2));
          if (word.endsWith('ier')) stems.push(word.slice(0, -3) + 'y');
          if (word.endsWith('iest')) stems.push(word.slice(0, -4) + 'y');
          if (word.endsWith('ly')) stems.push(word.slice(0, -2));
          return stems.some(st => st.length >= 2 && dict.has(st));
        };
        if (!inDictWithInflection(lw)) {
          let best = null, bestD = 3;
          for (const dw of dict) {
            const d = levenshtein(lw, dw);
            if (d < bestD) { bestD = d; best = dw; if (d === 1) break; }
          }
          if (best && bestD <= 2) {
            issues.push(`🔤 スペル確認「${w}」：もしかして「${best}」？`);
          }
        }
      });
      return issues;
    }
    if (typeof window !== 'undefined') window.__eigoFlowLocalPrecCheck = runLocalPrecisionCheck;

    async function runOnlineLanguageToolCheck(text) {
      try {
        const body = new URLSearchParams({ text, language: 'en-US' });
        const res = await fetch('https://api.languagetool.org/v2/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        return (data.matches || []).slice(0, 8).map(m => {
          const bad = text.slice(m.offset, m.offset + m.length);
          const reps = (m.replacements || []).slice(0, 3).map(r => r.value).join(' / ');
          return { bad, msg: m.message, reps };
        });
      } catch (e) {
        return [];
      }
    }

    async function runGeminiWritingGrader(promptText, essayText) {
      const apiKey = getGeminiKey();
      if (!apiKey) throw new Error('NO_KEY');
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const prompt = `あなたは英検3級の採点官です。以下の問題に対する小中学生の英作文を、英検3級の公式4観点（内容・構成・語彙・文法：各4点、計16点満点）で採点し、日本語で優しく具体的にフィードバックしてください。\n\n【問題】\n${promptText}\n\n【生徒の解答】\n${essayText}\n\n出力形式：\n・合計スコア：○ / 16点（内容○/構成○/語彙○/文法○）\n・良い点（1〜2行）\n・文法・スペルの直しポイント（箇条書き）\n・満点レベルの添削例（英文）`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      if (!res.ok) throw new Error('APIエラー: ' + res.status);
      const data = await res.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || '添削結果を取得できませんでした。';
    }

    function requestSpeak(texts, rateOverride, onEnd) {
      if (!soundAllowed()) { if (typeof onEnd === 'function') onEnd(); return; }
      if (!HAS_TTS) { toast('この端末は読み上げ非対応です。文字で遊べます。'); if (typeof onEnd === 'function') onEnd(); return; }
      app.DATA.settings.audioConsent = true;
      speakNow(texts, rateOverride, onEnd);
    }

    function enableAudioAndSpeak(texts, rateOverride) {
      app.DATA.settings.sound = true;
      app.DATA.settings.audioConsent = true;
      saveData();
      applySettingsUI();
      updateDojoAudioBanner();
      if (texts) speakNow(texts, rateOverride);
    }


    return {
      HAS_TTS,
      SpeechRecAPI,
      sfx,
      soundAllowed,
      pickEnVoiceBase,
      isYesNoQuestion,
      buildProsodyParts,
      stopSpeech,
      speakNow,
      speakDialogue,
      stopMicRec,
      normalizeWords,
      p103ExpandTextToTokenSet,
      evaluatePronunciation,
      startMicCapture,
      runLocalPrecisionCheck,
      runOnlineLanguageToolCheck,
      runGeminiWritingGrader,
      requestSpeak,
      enableAudioAndSpeak
    };
  }

  function formatChipForTts(chipText, sentenceContext) {
    const raw = String(chipText || '').trim();
    if (!raw) return '';
    const ctx = String(sentenceContext || '').trim();
    const ctxLow = ctx.toLowerCase();

    const bare = raw.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '');
    if (!bare) return raw;

    // Issue #359/#488: Standalone single-letter chips and articles trigger unnatural letter-name ("エイ") or strong forms on TTS engines
    if (/^[A-Za-z]$/.test(bare)) {
      if (bare === 'I') return 'eye';
      if (bare === 'a' || bare === 'A') return 'uh';
      return bare.toLowerCase();
    }
    if (/^the$/i.test(bare)) {
      const beforeVowelRx = /\bthe\s+(?:[aeiou]|hour|honest|heir|honor)/i;
      return beforeVowelRx.test(ctxLow) ? 'thee' : 'thuh';
    }

    // Issue #361: Context-aware heteronym pronunciation matching in-sentence reading
    const resolveWord = (w) => {
      const low = w.toLowerCase();
      if (low === 'lives') {
        const nounRx = /\b(?:my|your|his|her|our|their|the|these|those|many|several|human|daily|happy|new|own|save|saving|saved|change|changed|lost|lose|busy|real|long|short)\s+lives\b/;
        return nounRx.test(ctxLow) ? 'lives' : 'livz';
      }
      if (low === 'live') {
        const adjRx = /\b(?:live\s+(?:music|show|concert|broadcast|stream|tv|band|performance|match|game)|(?:watch|watched|watching|go|going|perform|performed|aired|broadcast)\s+(?:\w+\s+)?live)\b/;
        return adjRx.test(ctxLow) ? 'lyve' : 'liv';
      }
      if (low === 'read') {
        const infRx = /\b(?:to|can|could|will|would|shall|should|may|might|must|do|does|did|don't|doesn't|didn't)\s+read\b/;
        const pastRx = /\b(?:have|has|had|was|were|been|already|just|ever|never|being)\s+(?:\w+\s+)?read\b|\b(?:he|she|it)\s+read\b|\bread\s+(?:it|this|that|the|a|my|your|his|her|many|several)\b.*\b(?:yesterday|last|ago)\b/;
        return (!infRx.test(ctxLow) && pastRx.test(ctxLow)) ? 'red' : 'reed';
      }
      if (low === 'wind') {
        const verbRx = /\b(?:to|will|can|could|would|should)\s+wind\b|\bwind\s+(?:up|down|the|a|it)\b/;
        return verbRx.test(ctxLow) ? 'wynd' : 'wind';
      }
      if (low === 'close') {
        const adjRx = /\b(?:close\s+to|(?:very|too|so|pretty|quite|really|get|got|stay|come|came|stand|stood|a|my|his|her|our|their)\s+close|close\s+friend)\b/;
        return adjRx.test(ctxLow) ? 'cloce' : 'cloze';
      }
      if (low === 'lead') {
        const metalRx = /\b(?:lead\s+(?:pencil|pipe|paint)|(?:made\s+of|heavy\s+as)\s+lead)\b/;
        return metalRx.test(ctxLow) ? 'led' : 'leed';
      }
      if (low === 'tear') {
        const verbRx = /\b(?:to|can|will|would|don't|didn't)\s+tear\b|\btear\s+(?:up|down|off|out|the|a|it)\b/;
        return verbRx.test(ctxLow) ? 'tare' : 'teer';
      }
      if (low === 'bow') {
        const nounRx = /\b(?:a|the|hair|red|ribbon)\s+bow\b|\bbow\s+and\s+arrow\b/;
        return nounRx.test(ctxLow) ? 'boh' : 'bough';
      }
      if (low === 'row') {
        const argRx = /\b(?:big|huge|family|loud|terrible)\s+row\b|\bhad\s+a\s+row\b/;
        return argRx.test(ctxLow) ? 'rouw' : 'roh';
      }
      if (low === 'present') {
        const verbRx = /\b(?:to|will|can|would|should|must)\s+present\b|\bpresent\s+(?:a|the|my|our|his|her|their|it)\b/;
        return verbRx.test(ctxLow) ? 'prizent' : 'prezent';
      }
      if (low === 'record') {
        const verbRx = /\b(?:to|will|can|would|should|must)\s+record\b|\brecord\s+(?:a|the|my|our|his|her|their|it|your)\b/;
        return verbRx.test(ctxLow) ? 'rikord' : 'rekord';
      }
      if (low === 'use') {
        const nounRx = /\b(?:make|in|no|of|good|the|a)\s+use\b/;
        return nounRx.test(ctxLow) ? 'yooce' : 'yooz';
      }
      if (low === 'minute') {
        const adjRx = /\bminute\s+(?:detail|details|amount|amounts|difference|differences)\b/;
        return adjRx.test(ctxLow) ? 'my-nyoot' : 'minit';
      }
      return w;
    };

    if (!/\s/.test(bare)) {
      const resolved = resolveWord(bare);
      if (resolved !== bare) return resolved;
      return bare;
    }

    return raw.replace(/[A-Za-z']+/g, (tok) => resolveWord(tok)).replace(/[.,?!;:]+$/, '').trim();
  }

  global.EigoFlowAudioSpeech = { create, formatChipForTts, SFX_OK_CLEAR_MS: 270 };
})(window);
