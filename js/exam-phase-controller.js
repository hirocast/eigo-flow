/* Eigo Flow — 第5弾: 配分とフェーズ（新規終了1/8・2次カード除外・FSRS試験日キャップ・30分実時間調整）
 * (Phase 191 / Issue #145)
 * - 1日約30分（1枚あたり約6分）を初期値とし、各枚の実時間から1枚の問題数を動的調整（枚数ではなく中身の量）。
 * - 級配分: 初期 5/4/3級 = 20/25/55% 目安。5/4級の未確認が減ると自動的に3級へ収束（テストアウトと連動）。
 * - 受験フェーズ（従来型・1次 2027-01-15・2次は約6週間後予測）:
 *   1. primary_build (〜2027-01-08): 通常1次構築期（新規＋復習＋5/4級テストアウト）
 *   2. final_review  (2027-01-09〜2027-01-15): 新規出題終了、復習・弱点・模試誤答の確認のみ
 *   3. secondary_focus (2027-01-16〜約6週間): 二次面接集中モードへ自動切替
 * - 2次面接カードは 2027-01-15 まで自動ナビから除外。音読（Read & Look Up）のみ⑤に週3回（月水金）・1〜2分残す。
 * - study-order.js の順序・完了配線・localStorage互換は不変。ネイティブダイアログ不使用。
 */
(function (global) {
  'use strict';

  var DEFAULT_PRIMARY_EXAM_DATE = '2027-01-15';
  var DEFAULT_NEW_CUTOFF_DATE = '2027-01-08';
  var SECONDARY_WEEKS = 6;
  var DAILY_TARGET_MINUTES = 30;
  var SHEETS_PER_DAY = 5;
  var SHEET_TARGET_SEC = (DAILY_TARGET_MINUTES * 60) / SHEETS_PER_DAY; // 360秒 = 6分
  var READ_LOOKUP_WEEKDAYS = [1, 3, 5]; // 月・水・金（週3回）
  var LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';

  function todayKey(now) {
    var d = now instanceof Date ? now : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function parseLocalYmd(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
  }

  function diffDays(fromStr, toStr) {
    var a = parseLocalYmd(fromStr);
    var b = parseLocalYmd(toStr);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function addDays(dateStr, days) {
    var dt = parseLocalYmd(dateStr);
    if (!dt) return dateStr;
    dt.setDate(dt.getDate() + Number(days || 0));
    return todayKey(dt);
  }

  function doneIdsToday(now) {
    try {
      var raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_DAILY_DONE_KEY) : '';
      var p = raw ? JSON.parse(raw) : null;
      return (p && p.date === todayKey(now) && Array.isArray(p.doneIds)) ? p.doneIds : [];
    } catch (_) {
      return [];
    }
  }

  function markDoneToday(id, now) {
    try {
      if (!id || typeof localStorage === 'undefined') return;
      var cur = doneIdsToday(now);
      if (cur.indexOf(id) < 0) cur.push(id);
      localStorage.setItem(LS_DAILY_DONE_KEY, JSON.stringify({ date: todayKey(now), doneIds: cur }));
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // 1. 受験フェーズ判定（新規終了 1/8・1次 1/15・二次集中 1/16〜約6週間）
  // ---------------------------------------------------------------------------
  function getStudyPhase(todayStr, examDateStr, ks) {
    var today = todayStr || todayKey();
    var primaryExam = examDateStr || DEFAULT_PRIMARY_EXAM_DATE;
    var newCutoff = primaryExam === DEFAULT_PRIMARY_EXAM_DATE
      ? DEFAULT_NEW_CUTOFF_DATE
      : addDays(primaryExam, -7);
    var secondaryStart = addDays(primaryExam, 1);
    var secondaryEstExam = addDays(primaryExam, SECONDARY_WEEKS * 7);

    var override = ks && ks.examPhaseOverride;
    var daysToPrimary = diffDays(today, primaryExam);
    var daysToCutoff = diffDays(today, newCutoff);
    var daysToSecondaryEst = diffDays(today, secondaryEstExam);

    var phase = 'primary_build';
    if (override === 'primary_build' || override === 'final_review' || override === 'secondary_focus') {
      phase = override;
    } else if (today > primaryExam) {
      phase = 'secondary_focus';
    } else if (today > newCutoff) {
      phase = 'final_review';
    }

    return {
      phase: phase,
      today: today,
      primaryExamDate: primaryExam,
      newCutoffDate: newCutoff,
      secondaryStartDate: secondaryStart,
      secondaryEstDate: secondaryEstExam,
      daysToPrimary: daysToPrimary,
      daysToCutoff: daysToCutoff,
      daysToSecondaryEst: daysToSecondaryEst,
      allowNewItems: phase === 'primary_build',
      excludeInterviewCards: phase !== 'secondary_focus',
      isSecondaryMode: phase === 'secondary_focus'
    };
  }

  // ---------------------------------------------------------------------------
  // 2. 1日30分ベースの実時間測定 → 1枚あたりの問題数調整
  // ---------------------------------------------------------------------------
  function recordSheetDuration(ks, elapsedSec, questionCount, todayStr) {
    if (!ks || typeof ks !== 'object') return null;
    var sec = Math.max(10, Math.min(1800, Number(elapsedSec) || 0));
    var q = Math.max(1, Number(questionCount) || 1);
    if (!Array.isArray(ks.sheetTimeLog)) ks.sheetTimeLog = [];
    var entry = {
      date: todayStr || todayKey(),
      sec: Math.round(sec),
      q: q,
      secPerQ: Math.round((sec / q) * 10) / 10
    };
    ks.sheetTimeLog.push(entry);
    if (ks.sheetTimeLog.length > 12) {
      ks.sheetTimeLog = ks.sheetTimeLog.slice(ks.sheetTimeLog.length - 12);
    }
    return entry;
  }

  function computeAdaptiveBatchSize(ks, baseCount, opts) {
    var o = opts || {};
    var part = String(o.part || 'vocab');
    var targetMin = Math.max(10, Number(o.dailyTargetMinutes) || DAILY_TARGET_MINUTES);
    var sheetSec = (targetMin * 60) / SHEETS_PER_DAY;
    var minQ = part === 'reading' ? 3 : 5;
    var maxQ = part === 'reading' ? 8 : 15;
    var fallback = Math.max(minQ, Math.min(maxQ, Number(baseCount) || (part === 'reading' ? 6 : 10)));

    var log = (ks && Array.isArray(ks.sheetTimeLog)) ? ks.sheetTimeLog : [];
    if (!log.length) return fallback;

    var recent = log.slice(-6);
    var totalSec = 0;
    var totalQ = 0;
    for (var i = 0; i < recent.length; i++) {
      totalSec += Number(recent[i].sec) || 0;
      totalQ += Number(recent[i].q) || 0;
    }
    if (totalSec <= 0 || totalQ <= 0) return fallback;

    var avgSecPerQ = totalSec / totalQ;
    var ideal = Math.round(sheetSec / Math.max(8, avgSecPerQ));
    return Math.max(minQ, Math.min(maxQ, ideal));
  }

  // ---------------------------------------------------------------------------
  // 3. 級配分（初週 5/4/3級 = 20/25/55%、5/4級未確認減少で3級へ自動収束）
  // ---------------------------------------------------------------------------
  function computeGradeAllocation(ks) {
    var base5 = 20;
    var base4 = 25;
    var ledger = global.EigoFlowMasteryLedger;
    var r5 = 1;
    var r4 = 1;

    if (ledger && typeof ledger.getTestoutStats === 'function') {
      var st5 = ledger.getTestoutStats(ks || {}, '5');
      var st4 = ledger.getTestoutStats(ks || {}, '4');
      r5 = st5.confirmedRatio >= 0.9 ? 0 : Math.max(0, Math.min(1, (0.9 - st5.confirmedRatio) / 0.9));
      r4 = st4.confirmedRatio >= 0.9 ? 0 : Math.max(0, Math.min(1, (0.9 - st4.confirmedRatio) / 0.9));
    } else if (global.EigoFlowGrade54Testout) {
      var tApi = global.EigoFlowGrade54Testout;
      if (!tApi.needsCheck(ks || {}, '5')) r5 = 0;
      if (!tApi.needsCheck(ks || {}, '4')) r4 = 0;
    }

    var g5 = Math.round(base5 * r5);
    var g4 = Math.round(base4 * r4);
    var g3 = Math.max(55, 100 - g5 - g4);
    var sum = g5 + g4 + g3;
    if (sum !== 100) g3 += (100 - sum);
    return { g5: g5, g4: g4, g3: g3 };
  }

  // ---------------------------------------------------------------------------
  // 4. 音読（Read & Look Up）週3回判定 & 2次面接カード自動ナビ除外フィルタ
  // ---------------------------------------------------------------------------
  function isReadLookUpDay(todayStr) {
    var dt = parseLocalYmd(todayStr || todayKey()) || new Date();
    return READ_LOOKUP_WEEKDAYS.indexOf(dt.getDay()) >= 0;
  }

  function isInterviewAutoNavCard(card) {
    if (!card || typeof card !== 'object') return false;
    if (card.isSecondaryInterview) return true;
    var id = String(card.id || '').toLowerCase();
    return id.indexOf('interview') >= 0 || id === 'g3_speaking_finish';
  }

  function filterAutoNavCandidates(candidates, ctx) {
    if (!Array.isArray(candidates)) return [];
    var ks = (ctx && typeof ctx.getKmState === 'function') ? (ctx.getKmState() || {}) : {};
    var today = (ctx && ctx.todayStr) || todayKey();
    var examDate = (ctx && ctx.examDateStr) || DEFAULT_PRIMARY_EXAM_DATE;
    var phaseInfo = getStudyPhase(today, examDate, ks);
    var done = Math.max(0, Number(ctx && ctx.todayPrintDone) || 0);
    var slot = done % 5;
    var allowReadLookUpToday = isReadLookUpDay(today);

    return candidates.filter(function (c) {
      if (!c) return false;
      // 2027-01-15 まで 2次面接カードは自動ナビ除外
      if (phaseInfo.excludeInterviewCards && isInterviewAutoNavCard(c)) {
        return false;
      }
      // 1次対策期の音読（Read & Look Up）は⑤クールダウン（slot 4）かつ週3回のみ残す
      if (phaseInfo.excludeInterviewCards && String(c.id || '') === 's9_read_lookup') {
        if (slot !== 4 || !allowReadLookUpToday) return false;
      }
      return true;
    });
  }

  // ---------------------------------------------------------------------------
  // 5. 新規終了（1/9〜1/15）フィルタ & フェーズ専用自動ナビカード
  // ---------------------------------------------------------------------------
  function filterQueueForFinalReview(items, ks, todayStr, examDateStr) {
    if (!Array.isArray(items) || !items.length) return items || [];
    var phaseInfo = getStudyPhase(todayStr, examDateStr, ks);
    if (phaseInfo.allowNewItems) return items;

    var sm = (ks && ks.eikenSolved) || {};
    var wm = (ks && ks.eikenWeak) || {};
    var reviewOnly = items.filter(function (it) {
      if (!it) return false;
      if (it.id && ((sm[it.id] || 0) > 0 || (wm[it.id] || 0) > 0)) return true;
      if (Array.isArray(it.questions)) {
        return it.questions.some(function (q) { return q && q.id && ((sm[q.id] || 0) > 0 || (wm[q.id] || 0) > 0); });
      }
      return false;
    });
    return reviewOnly.length > 0 ? reviewOnly : items;
  }

  function buildCard(ctx) {
    if (!ctx || String(ctx.tg || '') !== '3' || !ctx.actions) return null;
    var ks = typeof ctx.getKmState === 'function' ? (ctx.getKmState() || {}) : {};
    var today = ctx.todayStr || todayKey();
    var examDate = ctx.examDateStr || DEFAULT_PRIMARY_EXAM_DATE;
    var phaseInfo = getStudyPhase(today, examDate, ks);
    var done = Math.max(0, Number(ctx.todayPrintDone) || 0);
    var slot = done % 5;
    var doneList = doneIdsToday(parseLocalYmd(today));

    // (1) 1/16以降の二次面接集中モード（約6週間）
    if (phaseInfo.isSecondaryMode && doneList.indexOf('p191_secondary_focus') < 0) {
      var runIv = ctx.actions.interviewAuto || ctx.actions.interview;
      if (typeof runIv === 'function') {
        return {
          id: 'p191_secondary_focus',
          isSecondaryInterview: true,
          slotRole: 'output',
          priority: 80,
          urgent: true,
          badge: '🎤 二次面接集中モード（あと約' + Math.max(0, phaseInfo.daysToSecondaryEst) + '日予測）',
          title: '英検3級 二次面接トレーニング',
          desc: '1次お疲れさま！音読・絵の説明・Q&Aを毎日1セット仕上げよう。',
          cta: '二次面接トレーニングをはじめる',
          run: function () {
            markDoneToday('p191_secondary_focus', parseLocalYmd(today));
            runIv();
          }
        };
      }
    }

    // (2) 1/9〜1/15 新規終了・直前総復習フェーズ（復習・弱点・模試誤答のみ）
    if (phaseInfo.phase === 'final_review' && doneList.indexOf('p191_final_review') < 0) {
      var runReview = ctx.actions.fsrsDueReview || ctx.actions.weakRevenge;
      if (typeof runReview === 'function' && (slot === 0 || slot === 2)) {
        return {
          id: 'p191_final_review',
          slotRole: slot === 0 ? 'warmup' : 'exam_practice',
          priority: 78,
          urgent: true,
          badge: '🔥 直前総復習（新規終了・1次まであと' + Math.max(0, phaseInfo.daysToPrimary) + '日）',
          title: '弱点・復習の最終仕上げ',
          desc: '新しい問題は増やさず、これまでの復習と弱点だけを確実に固めます。',
          cta: '最終仕上げの復習をはじめる',
          run: function () {
            markDoneToday('p191_final_review', parseLocalYmd(today));
            if (typeof ctx.actions.weakRevenge === 'function' && (Number(ctx.g3WeakCount) || 0) > 0) {
              ctx.actions.weakRevenge();
            } else if (typeof ctx.actions.fsrsDueReview === 'function') {
              ctx.actions.fsrsDueReview('3');
            } else {
              runReview();
            }
          }
        };
      }
    }

    return null;
  }

  if (global.EigoFlowAutoNavHooks && typeof global.EigoFlowAutoNavHooks.register === 'function') {
    global.EigoFlowAutoNavHooks.register(buildCard);
  }

  global.EigoFlowExamPhase = {
    DEFAULT_PRIMARY_EXAM_DATE: DEFAULT_PRIMARY_EXAM_DATE,
    DEFAULT_NEW_CUTOFF_DATE: DEFAULT_NEW_CUTOFF_DATE,
    DAILY_TARGET_MINUTES: DAILY_TARGET_MINUTES,
    SHEET_TARGET_SEC: SHEET_TARGET_SEC,
    READ_LOOKUP_WEEKDAYS: READ_LOOKUP_WEEKDAYS,
    getStudyPhase: getStudyPhase,
    recordSheetDuration: recordSheetDuration,
    computeAdaptiveBatchSize: computeAdaptiveBatchSize,
    computeGradeAllocation: computeGradeAllocation,
    isReadLookUpDay: isReadLookUpDay,
    isInterviewAutoNavCard: isInterviewAutoNavCard,
    filterAutoNavCandidates: filterAutoNavCandidates,
    filterQueueForFinalReview: filterQueueForFinalReview,
    buildCard: buildCard
  };
})(typeof window !== 'undefined' ? window : globalThis);
