// ============================================================================
// Eigo Flow Phase 360 (#554): High-Speed 20-30 Word Vocab Sprint & Strict Due-Order Scheduler
// Vanilla JS standalone module: offline-safe, silent-mode aware, localStorage backward-compatible.
// ============================================================================
(function (global) {
  'use strict';

  var DEFAULT_BATCH_SIZE = 20;
  var SPRINT_BATCH_SIZE = 30;
  var LARGE_SPRINT_BATCH_SIZE = 50;
  var DAILY_VOCAB_GOAL = 100;
  var DAY_MS = 86400000;

  var SPRINT_PACE_MODES = [
    { id: 'relaxed', label: '🌱 制限なし', timeLimitMs: 0, desc: 'まずは自分のペースで大量確認' },
    { id: 'normal', label: '🌿 ゆるめ5秒', timeLimitMs: 5000, desc: '5秒リズムでテンポよく定着' },
    { id: 'fast', label: '⚡ 高速3秒', timeLimitMs: 3000, desc: '3秒即答で本番スピード仕上げ' }
  ];

  function resolveSprintPace(ks, opts) {
    var wanted = (opts && opts.pace) || (ks && ks.vocabSprintPace) || 'relaxed';
    for (var i = 0; i < SPRINT_PACE_MODES.length; i++) {
      if (SPRINT_PACE_MODES[i].id === wanted) return SPRINT_PACE_MODES[i];
    }
    return SPRINT_PACE_MODES[0];
  }

  function gradeRankForLearningOrder(grade) {
    var g = String(grade || '').trim();
    if (g === '5') return 1;
    if (g === '4') return 2;
    if (g === '3') return 3;
    return 4;
  }

  // #631: Preserve canonical grade/stage/bank learning order instead of random shuffling
  function sortWordsByLearningOrder(words) {
    var list = Array.isArray(words) ? words : [];
    return list.map(function (w, idx) {
      return { w: w, idx: idx };
    }).sort(function (a, b) {
      var ga = gradeRankForLearningOrder(a.w && a.w.grade);
      var gb = gradeRankForLearningOrder(b.w && b.w.grade);
      if (ga !== gb) return ga - gb;
      var sa = Number(a.w && (a.w.orderIdx !== undefined ? a.w.orderIdx : (a.w.stage !== undefined ? a.w.stage : a.w.catIdx)));
      var sb = Number(b.w && (b.w.orderIdx !== undefined ? b.w.orderIdx : (b.w.stage !== undefined ? b.w.stage : b.w.catIdx)));
      if (Number.isFinite(sa) && Number.isFinite(sb) && sa !== sb) return sa - sb;
      return a.idx - b.idx;
    }).map(function (x) { return x.w; });
  }

  function getLocalDateKey(now) {
    var d = now instanceof Date ? now : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function shuffleArr(arr) {
    var out = Array.isArray(arr) ? arr.slice() : [];
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function resolveDueMs(card) {
    if (!card || typeof card !== 'object') return Infinity;
    if (typeof card.nextDue === 'number' && Number.isFinite(card.nextDue)) return card.nextDue;
    if (typeof card.dueAt === 'number' && Number.isFinite(card.dueAt)) return card.dueAt;
    if (typeof card.due === 'number' && Number.isFinite(card.due)) return card.due;
    if (typeof card.lastAt === 'number' && typeof card.s === 'number') {
      return card.lastAt + Math.max(0, card.s) * DAY_MS;
    }
    return Infinity;
  }

  function lookupWordCard(cards, wordObj) {
    if (!cards || !wordObj || !wordObj.en) return null;
    var key = String(wordObj.en).trim().toLowerCase();
    if (!key) return null;
    var wf = cards['wf:' + key];
    var wd = cards['word:' + key];
    if (wf && wd) {
      var wfDue = resolveDueMs(wf);
      var wdDue = resolveDueMs(wd);
      if (wfDue !== wdDue) return wfDue <= wdDue ? wf : wd;
      var wfL = Number(wf.lapses) || 0;
      var wdL = Number(wd.lapses) || 0;
      return wfL >= wdL ? wf : wd;
    }
    return wf || wd || null;
  }

  function computeTargetReviewRatio(coveragePct) {
    var pct = Math.max(0, Math.min(100, Number(coveragePct) || 0));
    if (pct < 35) return 0.50;
    if (pct < 75) return 0.65;
    return 0.85;
  }

  /**
   * Strict deadline-ordered review + progress-based new/review balance (#554).
   * - Overdue / due cards are ordered strictly by earliest dueAt ascending.
   * - New vs review share adapts to overall grade vocabulary coverage %.
   */
  function pickVocabBatchByProgress(candidates, fsrsCards, limit, nowMs) {
    var src = Array.isArray(candidates) ? candidates.filter(function (w) { return w && w.en; }) : [];
    var n = Math.min(src.length, Math.max(1, Number(limit) || DEFAULT_BATCH_SIZE));
    if (!src.length) {
      return {
        items: [],
        stats: { weakCount: 0, unseenCount: 0, reviewCount: 0, dueCount: 0, coveragePct: 0, targetReviewRatio: 0.5 }
      };
    }

    var cards = (fsrsCards && typeof fsrsCards === 'object') ? fsrsCards : {};
    var now = (typeof nowMs === 'number' && Number.isFinite(nowMs)) ? nowMs : Date.now();

    var dueList = [];
    var weakNotDue = [];
    var unseen = [];
    var upcoming = [];
    var seenCount = 0;

    for (var i = 0; i < src.length; i++) {
      var w = src[i];
      var card = lookupWordCard(cards, w);
      if (!card) {
        unseen.push(w);
        continue;
      }
      seenCount++;
      var lapses = Number(card.lapses) || 0;
      var stability = (typeof card.s === 'number' && Number.isFinite(card.s)) ? card.s : 0;
      var dueAt = resolveDueMs(card);
      var lastAgain = Number(card.lastGrade) === 1;
      if (dueAt <= now) {
        dueList.push({ word: w, dueAt: dueAt, lapses: lapses, s: stability, lastAgain: lastAgain });
      } else if (lapses > 0 || lastAgain) {
        weakNotDue.push({ word: w, dueAt: dueAt, lapses: lapses, s: stability });
      } else {
        upcoming.push({ word: w, dueAt: dueAt, s: stability });
      }
    }

    // Strict deadline order (earliest due first), tie-break by lapses desc then stability asc
    dueList.sort(function (a, b) {
      if (a.dueAt !== b.dueAt) return a.dueAt - b.dueAt;
      if (b.lapses !== a.lapses) return b.lapses - a.lapses;
      return a.s - b.s;
    });
    weakNotDue.sort(function (a, b) {
      if (b.lapses !== a.lapses) return b.lapses - a.lapses;
      return a.dueAt - b.dueAt;
    });
    upcoming.sort(function (a, b) {
      return a.dueAt - b.dueAt;
    });

    var unseenOrdered = sortWordsByLearningOrder(unseen);
    var coveragePct = Math.round((seenCount / Math.max(1, src.length)) * 100);
    var targetReviewRatio = computeTargetReviewRatio(coveragePct);
    var reviewPool = dueList.concat(weakNotDue);
    var selected = [];
    var dueCount = 0;
    var weakCount = 0;
    var unseenCount = 0;
    var reviewCount = 0;

    var reviewQuota = unseenOrdered.length > 0
      ? Math.min(reviewPool.length, Math.max(reviewPool.length > 0 ? 1 : 0, Math.round(n * targetReviewRatio)))
      : Math.min(reviewPool.length, n);

    for (var ri = 0; ri < reviewQuota && selected.length < n; ri++) {
      selected.push(reviewPool[ri].word);
      if (ri < dueList.length) dueCount++;
      weakCount++;
    }
    for (var ui = 0; ui < unseenOrdered.length && selected.length < n; ui++) {
      selected.push(unseenOrdered[ui]);
      unseenCount++;
    }
    for (var rr = reviewQuota; rr < reviewPool.length && selected.length < n; rr++) {
      selected.push(reviewPool[rr].word);
      if (rr < dueList.length) dueCount++;
      weakCount++;
    }
    for (var up = 0; up < upcoming.length && selected.length < n; up++) {
      selected.push(upcoming[up].word);
      reviewCount++;
    }

    return {
      items: selected,
      stats: {
        weakCount: weakCount,
        dueCount: dueCount,
        unseenCount: unseenCount,
        reviewCount: reviewCount,
        coveragePct: coveragePct,
        targetReviewRatio: targetReviewRatio
      }
    };
  }

  function recordDailyVocabTouch(ks, delta, saveDataFn, now) {
    if (!ks || typeof ks !== 'object') return { todayCount: 0, goal: DAILY_VOCAB_GOAL, pct: 0 };
    if (!ks.dailyVocabHistory || typeof ks.dailyVocabHistory !== 'object') ks.dailyVocabHistory = {};
    var key = getLocalDateKey(now);
    var add = Math.max(0, Number(delta) || 0);
    ks.dailyVocabHistory[key] = (Number(ks.dailyVocabHistory[key]) || 0) + add;
    if (typeof saveDataFn === 'function') {
      try { saveDataFn(); } catch (_) {}
    }
    var cnt = ks.dailyVocabHistory[key];
    return { todayCount: cnt, goal: DAILY_VOCAB_GOAL, pct: Math.min(100, Math.round((cnt / DAILY_VOCAB_GOAL) * 100)) };
  }

  function getTodayVocabTouch(ks, now) {
    var key = getLocalDateKey(now);
    var cnt = (ks && ks.dailyVocabHistory && typeof ks.dailyVocabHistory === 'object')
      ? Math.max(0, Number(ks.dailyVocabHistory[key]) || 0)
      : 0;
    return { todayCount: cnt, goal: DAILY_VOCAB_GOAL, pct: Math.min(100, Math.round((cnt / DAILY_VOCAB_GOAL) * 100)) };
  }

  function openHighSpeedVocabSprint(ctx, initialGrade, opts) {
    if (!ctx || !ctx.el) return;
    var suite = global.EigoFlowStudySuite;
    if (!suite || typeof suite.buildVocabPool !== 'function' || typeof suite.buildMikan4ChoiceRound !== 'function') return;

    var el = ctx.el, $ = ctx.$, sfx = ctx.sfx || { tap: function () {}, ok: function () {} }, toast = ctx.toast || function () {};
    var soundAllowed = typeof ctx.soundAllowed === 'function' ? ctx.soundAllowed : function () { return true; };
    var speakNow = typeof ctx.speakNow === 'function' ? ctx.speakNow : function () {};
    var kmState = typeof ctx.kmState === 'function' ? ctx.kmState : function () { return {}; };
    var saveData = typeof ctx.saveData === 'function' ? ctx.saveData : function () {};
    var p104RecordFsrs = typeof ctx.p104RecordFsrs === 'function' ? ctx.p104RecordFsrs : function () {};

    var pool = suite.buildVocabPool(ctx.EIKEN_EXAM_DATA);
    if (pool.length < 4) { toast('単語データが不足しています'); return; }

    var selGrade = String(initialGrade || '3');
    var batchSize = (opts && Number(opts.batchSize) > 0) ? Number(opts.batchSize) : SPRINT_BATCH_SIZE;
    var curPace = resolveSprintPace(kmState(), opts);
    var timerId = null;
    var nextTimerId = null;
    var session = null;

    var dlg = $('p360VocabSprintDlg');
    if (!dlg) {
      dlg = el('dialog', { id: 'p360VocabSprintDlg', class: 'dlg ef-fullscreen-sheet' });
      document.body.appendChild(dlg);
    }

    var returnViewId = (global.EigoFlowLeaveGuard && typeof global.EigoFlowLeaveGuard.captureReturnView === 'function')
      ? global.EigoFlowLeaveGuard.captureReturnView()
      : null;

    function clearTimers() {
      if (timerId !== null) { clearInterval(timerId); timerId = null; }
      if (nextTimerId !== null) { clearTimeout(nextTimerId); nextTimerId = null; }
    }

    function closeAndRestore() {
      clearTimers();
      if (typeof dlg.close === 'function') {
        try { dlg.close(); } catch (_) {}
      }
      if (dlg && typeof dlg.removeAttribute === 'function') dlg.removeAttribute('open');
      if (returnViewId && global.EigoFlowLeaveGuard && typeof global.EigoFlowLeaveGuard.restoreReturnView === 'function') {
        global.EigoFlowLeaveGuard.restoreReturnView(returnViewId);
      }
    }

    function requestClose() {
      if (!session || session.done) { closeAndRestore(); return; }
      clearTimers();
      var ans = session.feedback ? (session.idx + 1) : session.idx;
      var isRo = !!global.__EIGO_FLOW_READONLY__;
      var msg = isRo
        ? (ans > 0
            ? ('確認モードのため、ここまでの' + ans + '語は保存されず次回は最初からになります。')
            : '確認モードのため記録は保存されず、このセットを中断して戻ります。')
        : (ans > 0
            ? ('ここまでの' + ans + '語の学習記録は保存済みです。このセット自体は途中再開できないため、次回は新しいセットから始まります。')
            : 'まだ回答前です。中断して戻るとこのセットは保存されず、次回は最初からになります。');
      var onStay = function () {
        if (session && !session.done && !session.feedback) {
          session.qStartAt = Date.now();
          render();
        }
      };
      if (global.EigoFlowLeaveGuard && typeof global.EigoFlowLeaveGuard.confirmLeave === 'function') {
        global.EigoFlowLeaveGuard.confirmLeave({
          title: 'スピード4択を途中で閉じますか？',
          answeredCount: ans,
          totalCount: session.queue.length,
          canResume: false,
          message: msg,
          stayLabel: '問題を続ける',
          leaveLabel: '中断して閉じる',
          hostDialog: dlg,
          onStay: onStay,
          onLeave: closeAndRestore
        });
        return;
      }
      var oldC = document.getElementById('dlgConfirmLeaveSet');
      if (oldC && oldC.remove) oldC.remove();
      var bd = el('div', { id: 'dlgConfirmLeaveSet', class: 'p35-modal-backdrop p539-leave-confirm-backdrop', role: 'dialog', 'aria-modal': 'true' },
        el('div', { class: 'p35-modal-card p242-leave-mock-card' },
          el('h3', { style: 'margin:0 0 8px;font-size:1.02rem;' }, 'スピード4択を途中で閉じますか？'),
          el('p', { class: 'p539-leave-msg', style: 'margin:0 0 12px;font-size:0.86rem;line-height:1.55;' }, msg),
          el('div', { class: 'p242-leave-mock-actions' },
            el('button', { type: 'button', id: 'btnLeaveStay', class: 'btn primary', onclick: function () { if (bd.remove) bd.remove(); onStay(); } }, '問題を続ける'),
            el('button', { type: 'button', id: 'btnLeaveConfirm', class: 'btn soft', onclick: function () { if (bd.remove) bd.remove(); closeAndRestore(); } }, '中断して閉じる')
          )
        )
      );
      var hostParent = (dlg && dlg.open && typeof dlg.appendChild === 'function') ? dlg : document.body;
      hostParent.appendChild(bd);
    }

    function setPace(paceId) {
      var ksP = kmState();
      if (ksP && typeof ksP === 'object') {
        ksP.vocabSprintPace = paceId;
        try { saveData(); } catch (_) {}
      }
      curPace = resolveSprintPace(ksP, { pace: paceId });
    }

    dlg.onclose = function () {
      clearTimers();
      if (typeof global.renderHome === 'function') {
        try { global.renderHome(); } catch (_) {}
      }
    };

    function startSession(customQueue, roundNum) {
      clearTimers();
      var ks = kmState();
      var mergedFsrs = (global.EigoFlowFSRS && typeof global.EigoFlowFSRS.mergeFsrsStores === 'function')
        ? global.EigoFlowFSRS.mergeFsrsStores(ks)
        : Object.assign({}, (ks && ks.fsrsCards) || {}, (ks && ks.fsrsMap) || {});
      var filtered = pool.filter(function (x) { return selGrade === 'all' || String(x.grade) === selGrade; });
      if (filtered.length < 4) filtered = pool;

      var picked = (Array.isArray(customQueue) && customQueue.length)
        ? { items: customQueue.slice(), stats: (session && session.stats) || { dueCount: 0, unseenCount: 0, coveragePct: 0 } }
        : pickVocabBatchByProgress(filtered, mergedFsrs, batchSize);

      var prepared = picked.items.map(function (w) {
        var key = 'wf:' + String((w && w.en) || '').trim().toLowerCase();
        var seenBefore = !!(mergedFsrs && mergedFsrs[key] && (Number(mergedFsrs[key].reps) || 0) > 0);
        return Object.assign({}, w, { _isNew: !seenBefore && !(Array.isArray(customQueue) && customQueue.length), _previewed: false });
      });

      session = {
        round: roundNum || 1,
        queue: prepared,
        stats: picked.stats,
        idx: 0,
        okCnt: 0,
        missed: [],
        startedAt: Date.now(),
        qStartAt: Date.now(),
        feedback: null,
        done: false
      };
      render();
    }

    function advanceNext() {
      clearTimers();
      if (!session) return;
      session.feedback = null;
      session.idx++;
      if (session.idx >= session.queue.length) {
        session.done = true;
        if (!global.__EIGO_FLOW_READONLY__ && session.round === 1 && typeof global.__eigoFlowRecordDailyPrintDone === 'function') {
          try { global.__eigoFlowRecordDailyPrintDone(); } catch (_) {}
        }
      } else {
        session.qStartAt = Date.now();
      }
      render();
    }

    function finishAnswer(wordObj, passed, chosenJa, elapsedMs, isIdk) {
      clearTimers();
      if (!session || session.feedback) return;
      var isRo = !!global.__EIGO_FLOW_READONLY__;
      var fsrsTargetMs = curPace.timeLimitMs > 0 ? curPace.timeLimitMs : 3000;
      if (!isRo) {
        p104RecordFsrs('wf:' + String(wordObj.en || '').toLowerCase(), passed, elapsedMs, fsrsTargetMs, { en: wordObj.en, ja: wordObj.ja, grade: wordObj.grade });
        recordDailyVocabTouch(kmState(), 1, saveData);
      }
      if (passed) {
        session.okCnt++;
        sfx.ok();
      } else {
        session.missed.push(wordObj);
        if (sfx.ng) sfx.ng();
      }
      var chosenEn = '';
      if (!passed && !isIdk && chosenJa) {
        var rMap = wordObj && wordObj._p360Round && wordObj._p360Round.optionEnMap;
        if (rMap && rMap[chosenJa] && rMap[chosenJa].en) {
          chosenEn = String(rMap[chosenJa].en).trim();
        } else if (Array.isArray(pool)) {
          var hitW = pool.find(function (w) { return w && String(w.ja || '').trim() === String(chosenJa).trim() && w.en; });
          if (hitW) chosenEn = String(hitW.en).trim();
        }
      }
      session.feedback = { passed: passed, chosenJa: chosenJa, chosenEn: chosenEn, correctJa: wordObj.ja, isIdk: !!isIdk };
      render();
      if (passed) {
        nextTimerId = setTimeout(advanceNext, 260);
      }
    }

    function render() {
      clearTimers();
      dlg.innerHTML = '';
      var touch = getTodayVocabTouch(kmState());

      if (!session) {
        if (opts && opts.autoStart === true) { startSession(null, 1); return; }
        dlg.appendChild(
          el('div', { id: 'p540SprintIntro', style: 'padding:8px 4px;' },
            el('div', { class: 'between', style: 'gap:8px;margin-bottom:8px;flex-wrap:wrap;' },
              el('span', { style: 'font-size:0.96rem;font-weight:900;color:#c2410c;' }, '⚡ スピード4択（開始前の設定）'),
              el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: function () { sfx.tap(); closeAndRestore(); } }, '✕ とじる')
            ),
            el('div', { style: 'font-size:0.82rem;color:#475569;line-height:1.55;margin-bottom:12px;' },
              '語数とペースを選んでスタートしましょう（出題中は誤操作防止のため設定ボタンを非表示にします。正解時は自動で次へ、不正解時だけ「次へ ▶」で確認できます）。今日 ' + touch.todayCount + '/' + touch.goal + '語。'
            ),
            el('div', { style: 'margin-bottom:10px;' },
              el('div', { style: 'font-size:0.76rem;font-weight:900;color:#334155;margin-bottom:5px;' }, '1. 出題する語数'),
              el('div', { class: 'p540-count-bar', style: 'display:flex;gap:6px;flex-wrap:wrap;' },
                [30, 50, 20].map(function (sz) {
                  var active = batchSize === sz;
                  return el('button', {
                    type: 'button',
                    'data-sprint-count': String(sz),
                    class: active ? 'btn sm primary' : 'btn sm soft',
                    style: 'min-height:42px;padding:6px 14px;font-weight:800;',
                    onclick: function () { sfx.tap(); batchSize = sz; render(); }
                  }, sz + '語');
                })
              )
            ),
            el('div', { style: 'margin-bottom:14px;' },
              el('div', { style: 'font-size:0.76rem;font-weight:900;color:#334155;margin-bottom:5px;' }, '2. ペース（制限時間・初期値：制限なし／前回選択を保持）'),
              el('div', { class: 'p595-pace-bar', style: 'display:flex;gap:6px;flex-wrap:wrap;' },
                SPRINT_PACE_MODES.map(function (pm) {
                  var active = curPace.id === pm.id;
                  return el('button', {
                    type: 'button',
                    'data-sprint-pace': pm.id,
                    class: active ? 'btn sm primary' : 'btn sm soft',
                    style: 'min-height:42px;padding:6px 12px;font-weight:800;',
                    title: pm.desc,
                    onclick: function () { sfx.tap(); setPace(pm.id); render(); }
                  }, pm.label);
                })
              ),
              el('div', { style: 'font-size:0.74rem;color:#64748b;margin-top:4px;' }, curPace.desc)
            ),
            el('button', {
              type: 'button', id: 'btnP540SprintStart', class: 'btn primary',
              style: 'width:100%;min-height:50px;font-size:1rem;font-weight:900;justify-content:center;',
              onclick: function () { sfx.tap(); startSession(null, 1); }
            }, '▶ スタート（' + batchSize + '語・' + curPace.label + '）')
          )
        );
        return;
      }

      if (session.done) {
        var totalSec = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
        var pace = Math.round((session.queue.length / totalSec) * 60);
        var accPct = Math.round((session.okCnt / Math.max(1, session.queue.length)) * 100);
        var remGoal = Math.max(0, touch.goal - touch.todayCount);
        var nextPace = (accPct >= 85 && curPace.id === 'relaxed')
          ? SPRINT_PACE_MODES[1]
          : ((accPct >= 85 && curPace.id === 'normal') ? SPRINT_PACE_MODES[2] : null);
        var primaryBtn540 = session.missed.length > 0
          ? el('button', {
              type: 'button', id: 'btnP540ResultPrimary', class: 'btn primary', style: 'width:100%;min-height:50px;font-weight:900;font-size:0.98rem;justify-content:center;',
              onclick: function () { sfx.tap(); startSession(session.missed.slice(), session.round + 1); }
            }, '🔥 ミスした ' + session.missed.length + '語 だけ即リトライ')
          : (nextPace
              ? el('button', {
                  type: 'button', id: 'btnP540ResultPrimary', class: 'btn primary', style: 'width:100%;min-height:50px;font-weight:900;font-size:0.98rem;justify-content:center;',
                  onclick: function () { sfx.tap(); setPace(nextPace.id); startSession(null, 1); }
                }, '▶ 慣れてきた！「' + nextPace.label + '」へスピードUP')
              : el('button', {
                  type: 'button', id: 'btnP540ResultPrimary', class: 'btn primary', style: 'width:100%;min-height:50px;font-weight:900;font-size:0.98rem;justify-content:center;',
                  onclick: function () { sfx.tap(); startSession(null, 1); }
                }, '⚡ もう' + batchSize + '語スピード4択する'));
        dlg.appendChild(
          el('div', { id: 'p540SprintResult', style: 'text-align:center;padding:12px 4px;' },
            el('div', { style: 'font-size:2.2rem;' }, session.missed.length === 0 ? '⚡' : '🔥'),
            el('div', { style: 'font-size:0.76rem;font-weight:900;color:#c2410c;margin-bottom:4px;' },
              '⚡ スピード4択（' + curPace.label + '）'
            ),
            el('h3', { style: 'margin:6px 0;color:#0f172a;' },
              session.missed.length === 0
                ? ('全' + session.queue.length + '語 ノーミス完走！（' + totalSec + '秒・約' + pace + '語/分）')
                : ('完走！正解 ' + session.okCnt + '/' + session.queue.length + '語（正答率' + accPct + '%・' + totalSec + '秒）')
            ),
            el('div', { style: 'font-size:0.82rem;color:#0f766e;font-weight:800;margin:6px 0 14px;' },
              '📚 今日の単語接触：' + touch.todayCount + ' / ' + touch.goal + '語（達成率 ' + touch.pct + '%）' +
              (remGoal > 0 ? ('｜あと' + remGoal + '語で目標達成') : '｜🎉 今日の100語達成！')
            ),
            el('div', { style: 'max-width:340px;margin:0 auto;' },
              primaryBtn540,
              el('div', { class: 'p540-result-secondary', style: 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;' },
                (session.missed.length > 0 || nextPace)
                  ? el('button', {
                      type: 'button', class: 'btn xs soft', style: 'min-height:40px;font-weight:800;',
                      onclick: function () { sfx.tap(); startSession(null, 1); }
                    }, 'もう' + batchSize + '語する')
                  : null,
                el('button', {
                  type: 'button', class: 'btn xs soft', style: 'min-height:40px;font-weight:800;',
                  onclick: function () { sfx.tap(); session = null; render(); }
                }, '語数・ペース変更'),
                el('button', {
                  type: 'button', class: 'btn xs soft', style: 'min-height:40px;font-weight:800;',
                  onclick: function () { sfx.tap(); closeAndRestore(); }
                }, '✕ とじる')
              )
            )
          )
        );
        return;
      }

      var cur = session.queue[session.idx];
      var qRound = cur._p360Round || suite.buildMikan4ChoiceRound(pool, cur);
      cur._p360Round = qRound;
      var st = session.stats || {};
      var limitMs = curPace.timeLimitMs;
      var exEn = String(cur.ex || cur.example || '').trim();
      var exJa = String(cur.exJa || cur.exampleJa || '').trim();
      var isRo = !!global.__EIGO_FLOW_READONLY__;
      var needsPreview = !!(cur._isNew && !cur._previewed && !session.feedback);
      var barFill = el('div', { style: 'height:100%;width:100%;background:' + (session.feedback ? (session.feedback.passed ? '#10b981' : '#ef4444') : (needsPreview ? '#0ea5e9' : (limitMs > 0 ? '#ea580c' : '#16a34a'))) + ';transition:width 0.1s linear;border-radius:99px;' });
      var secLbl = el('span', { style: 'font-size:0.74rem;font-weight:900;color:' + (needsPreview ? '#0369a1' : (limitMs > 0 ? '#c2410c' : '#15803d')) + ';' },
        session.feedback
          ? (session.feedback.passed ? '⭕ OK' : (session.feedback.isIdk ? '📖 確認' : '❌ 復習'))
          : (needsPreview ? '🌱 はじめての語' : (limitMs > 0 ? ((limitMs / 1000).toFixed(1) + '秒') : '🌱 制限なし'))
      );

      dlg.appendChild(
        el('div', null,
          el('div', { class: 'between', style: 'gap:6px;margin-bottom:6px;flex-wrap:wrap;' },
            el('span', { style: 'font-size:0.8rem;font-weight:900;color:#c2410c;' },
              '⚡ スピード4択（' + (session.idx + 1) + ' / ' + session.queue.length + '語）'
            ),
            el('div', { style: 'display:flex;align-items:center;gap:6px;' },
              secLbl,
              el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: function () { sfx.tap(); requestClose(); } }, '✕ とじる')
            )
          ),
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;font-size:0.72rem;color:#475569;font-weight:800;' },
            el('span', null, '今日 ' + touch.todayCount + '/' + touch.goal + '語｜' + curPace.label + '｜復習期限順 ' + (st.dueCount || 0) + '・新規 ' + (st.unseenCount || 0))
          ),
          el('div', { style: 'height:7px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin-bottom:10px;' }, barFill),
          el('div', { class: 'p673-sprint-word-card' + (session.feedback ? ' is-answered' : ''), style: 'padding:' + (session.feedback ? '10px 12px' : '18px 12px') + ';border-radius:14px;background:' + (needsPreview ? '#f0f9ff' : '#fff7ed') + ';border:2px solid ' + (needsPreview ? '#7dd3fc' : '#fdba74') + ';text-align:center;margin-bottom:' + (session.feedback ? '6px' : '10px') + ';' },
            needsPreview ? el('div', { style: 'font-size:0.74rem;font-weight:900;color:#0369a1;margin-bottom:4px;' }, '🌱 はじめての単語：まず意味と例文を見てから4択へ！') : null,
            el('div', { style: 'font-size:1.75rem;font-weight:900;color:#0f172a;letter-spacing:0.02em;' }, cur.en),
            needsPreview ? el('div', { style: 'font-size:1.1rem;font-weight:900;color:#0f766e;margin-top:6px;' }, cur.ja) : null,
            (needsPreview && exEn) ? el('div', { style: 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#ffffff;border:1px solid #bae6fd;text-align:left;font-size:0.84rem;line-height:1.5;' },
              el('div', { style: 'font-weight:800;color:#0f172a;' }, '📝 ' + exEn),
              exJa ? el('div', { style: 'color:#475569;margin-top:2px;' }, exJa) : null
            ) : null,
            soundAllowed()
              ? el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:6px;min-height:44px;', onclick: function () { sfx.tap(); speakNow(cur.en, 1.0); } }, '🔊 発音')
              : null
          ),
          needsPreview
            ? el('button', {
                type: 'button',
                class: 'btn primary p17-sprint-preview-go',
                style: 'width:100%;min-height:50px;font-size:0.98rem;font-weight:900;justify-content:center;',
                onclick: function () {
                  sfx.tap();
                  cur._previewed = true;
                  session.qStartAt = Date.now();
                  render();
                }
              }, '覚えた！4択で確認する →')
            : el('div', null,
                el('div', { class: 'p673-sprint-choices' + (session.feedback ? ' is-answered' : ''), style: session.feedback ? 'display:grid;grid-template-columns:1fr 1fr;gap:6px;' : 'display:grid;grid-template-columns:1fr;gap:8px;' },
                  qRound.options.map(function (opt) {
                    var isAns = opt === qRound.correctJa;
                    var bg = '#ffffff', bd = '#cbd5e1', col = '#0f172a';
                    if (session.feedback) {
                      if (isAns) { bg = '#dcfce7'; bd = '#16a34a'; col = '#14532d'; }
                      else if (session.feedback.chosenJa === opt) { bg = '#fee2e2'; bd = '#dc2626'; col = '#7f1d1d'; }
                    }
                    return el('button', {
                      type: 'button',
                      class: 'btn',
                      disabled: !!session.feedback,
                      style: (session.feedback ? 'min-height:38px;font-size:0.86rem;padding:6px 10px;' : 'min-height:48px;font-size:0.96rem;padding:10px 14px;') + 'font-weight:800;text-align:left;background:' + bg + ';border:2px solid ' + bd + ';color:' + col + ';',
                      onclick: function () {
                        var elapsed = Date.now() - session.qStartAt;
                        finishAnswer(cur, isAns, opt, elapsed, false);
                      }
                    }, opt);
                  })
                ),
                !session.feedback
                  ? el('button', {
                      type: 'button',
                      class: 'btn soft p17-sprint-idk-btn',
                      style: 'width:100%;min-height:44px;margin-top:8px;font-size:0.86rem;font-weight:800;color:#475569;border:1.5px solid #cbd5e1;justify-content:center;',
                      onclick: function () {
                        sfx.tap();
                        var elapsed = Date.now() - session.qStartAt;
                        finishAnswer(cur, false, '（分からない）', elapsed, true);
                      }
                    }, isRo ? '❓ 分からない（意味と例文を見る）' : '❓ 分からない（意味と例文を見る・苦手として記録）')
                  : null,
                (session.feedback && !session.feedback.passed)
                  ? el('div', { class: 'p17-sprint-review-box', style: 'margin-top:10px;padding:12px;border-radius:12px;background:#fef2f2;border:1.5px solid #fca5a5;' },
                      el('div', { style: 'font-weight:900;color:#991b1b;font-size:0.92rem;' },
                        (session.feedback.isIdk ? '📖 大丈夫、ここで覚えよう！' : '❌ おしい！') + ' 正解：「' + cur.ja + '」'
                      ),
                      (!session.feedback.isIdk && session.feedback.chosenJa && session.feedback.chosenEn)
                        ? el('div', { class: 'p616-wrong-opt-note', style: 'margin-top:4px;font-size:0.84rem;font-weight:800;color:#7c2d12;' },
                            '💡 選んだ「' + session.feedback.chosenJa + '」は英語で ' + session.feedback.chosenEn + ' だよ'
                          )
                        : null,
                      exEn ? el('div', { style: 'margin-top:6px;padding:8px 10px;border-radius:8px;background:#ffffff;border:1px solid #fecaca;font-size:0.84rem;line-height:1.5;' },
                        el('div', { style: 'font-weight:800;color:#0f172a;' }, '📝 ' + exEn),
                        exJa ? el('div', { style: 'color:#475569;margin-top:2px;' }, exJa) : null
                      ) : null,
                      el('div', { class: 'p673-sprint-next-wrap', style: 'position:sticky;bottom:0;z-index:5;background:#fef2f2;padding:8px 0 2px;margin-top:6px;' },
                        el('button', {
                          type: 'button',
                          class: 'btn primary p17-sprint-next-btn',
                          style: 'width:100%;min-height:46px;font-size:0.94rem;font-weight:900;justify-content:center;',
                          onclick: function () { sfx.tap(); advanceNext(); }
                        }, '次の語へ →')
                      )
                    )
                  : null
              )
        )
      );

      if (!session.feedback) {
        if (soundAllowed()) {
          try { speakNow(cur.en, 1.05); } catch (_) {}
        }
        if (!needsPreview && limitMs > 0) {
          timerId = setInterval(function () {
            if (!session || session.feedback) { clearTimers(); return; }
            var elapsed = Date.now() - session.qStartAt;
            var rem = Math.max(0, limitMs - elapsed);
            barFill.style.width = Math.round((rem / limitMs) * 100) + '%';
            secLbl.textContent = (rem / 1000).toFixed(1) + '秒';
            if (rem <= 0) {
              finishAnswer(cur, false, '', limitMs, false);
            }
          }, 80);
        }
      }
    }

    if (typeof dlg.showModal === 'function') {
      try { if (!dlg.open) dlg.showModal(); } catch (_) {}
    }
    render();
  }

  global.EigoFlowVocabSprint = {
    VERSION: 'phase390',
    DEFAULT_BATCH_SIZE: DEFAULT_BATCH_SIZE,
    SPRINT_BATCH_SIZE: SPRINT_BATCH_SIZE,
    LARGE_SPRINT_BATCH_SIZE: LARGE_SPRINT_BATCH_SIZE,
    DAILY_VOCAB_GOAL: DAILY_VOCAB_GOAL,
    SPRINT_PACE_MODES: SPRINT_PACE_MODES,
    resolveSprintPace: resolveSprintPace,
    sortWordsByLearningOrder: sortWordsByLearningOrder,
    computeTargetReviewRatio: computeTargetReviewRatio,
    pickVocabBatchByProgress: pickVocabBatchByProgress,
    recordDailyVocabTouch: recordDailyVocabTouch,
    getTodayVocabTouch: getTodayVocabTouch,
    openHighSpeedVocabSprint: openHighSpeedVocabSprint
  };
})(typeof window !== 'undefined' ? window : globalThis);
