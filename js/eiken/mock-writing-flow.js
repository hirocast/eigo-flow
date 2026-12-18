/* Eigo Flow — 第4弾: 模試リザーブ・ライティング毎日化・PC引き継ぎ・ケアレス計画消化 (Phase 189 / Issue #144)
 * - 模試リザーブ: 3級の初見模試セット分（短文・会話20問＋長文3題＋ライティング2題＋リスニング30問）を
 *   通常練習から温存し、模試本番で優先出題。模試は全3回、通常5枚とは別日に実施する導線を提供。
 * - ④アウトプット毎日ライティング: Eメール／意見論述を日替わり交互で出題。スマホ時は骨格整序・瞬間英作文で
 *   前進させつつ全文入力をPC引き継ぎキュー（pcQueue）へ追加。PC起動時は主CTAで提示。
 *   キュー5件以上または4日経過でスマホ短縮ライティングへ自動フォールバック。
 * - ライティング提出前チェック: Eメール2質問回答＋15〜25語／意見論述理由2つ＋25〜35語を確認。
 * - ケアレスミス30問の計画消化: 1日2問を②核の理解または⑤クールダウンに挿入。
 * - study-order.js の順序・完了配線・localStorage互換は不変。手書き機能は追加しない。
 */
(function (global) {
  'use strict';

  var LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';
  var RESERVE_SPEC = {
    '3': {
      vocab: 20,
      readingPassages: 3,
      writingEmail: 1,
      writingOpinion: 1,
      listening: 30
    }
  };
  var MOCK_MAX_COUNT = 3;
  var MOCK_MIN_INTERVAL_DAYS = 5;
  var PC_QUEUE_FALLBACK_COUNT = 5;
  var PC_QUEUE_FALLBACK_DAYS = 4;
  var CARELESS_DAILY_COUNT = 2;

  function todayKey(now) {
    var d = now instanceof Date ? now : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function dayIndexFromDate(now) {
    var d = now instanceof Date ? now : new Date();
    return d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate();
  }

  function parseLocalDate(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function diffDays(fromStr, toStr) {
    var a = parseLocalDate(fromStr);
    var b = parseLocalDate(toStr);
    if (a === null || b === null) return 0;
    return Math.floor((b - a) / 86400000);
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
  // 1. 模試リザーブ（通常練習から除外・模試本番で優先出題）
  // ---------------------------------------------------------------------------
  function pickTailIds(list, count) {
    if (!Array.isArray(list) || !list.length || count <= 0) return [];
    var n = Math.min(count, Math.max(0, list.length - 1));
    if (n <= 0) return [];
    var out = [];
    for (var i = list.length - n; i < list.length; i++) {
      if (list[i] && list[i].id) out.push(String(list[i].id));
    }
    return out;
  }

  function getMockReservedIds(grade, examData) {
    var g = String(grade || '');
    var spec = RESERVE_SPEC[g];
    var empty = { vocab: [], reading: [], readingQuestions: [], writing: [], listening: [] };
    if (!spec) return empty;
    var d = (examData && examData[g]) ? examData[g] : (examData || {});
    var vocabIds = pickTailIds(d.vocab || [], spec.vocab);
    var listenIds = pickTailIds(d.listening || [], spec.listening);
    var readPassages = Array.isArray(d.reading) ? d.reading : [];
    var readIds = pickTailIds(readPassages, spec.readingPassages);
    var readSet = new Set(readIds);
    var readQIds = [];
    for (var i = 0; i < readPassages.length; i++) {
      var p = readPassages[i];
      if (p && readSet.has(String(p.id)) && Array.isArray(p.questions)) {
        for (var j = 0; j < p.questions.length; j++) {
          if (p.questions[j] && p.questions[j].id) readQIds.push(String(p.questions[j].id));
        }
      }
    }
    var wList = Array.isArray(d.writing) ? d.writing : [];
    var emailList = wList.filter(function (w) { return w && w.type === 'email'; });
    var opList = wList.filter(function (w) { return w && w.type !== 'email'; });
    var writingIds = pickTailIds(emailList, spec.writingEmail).concat(pickTailIds(opList, spec.writingOpinion));
    return {
      vocab: vocabIds,
      reading: readIds,
      readingQuestions: readQIds,
      writing: writingIds,
      listening: listenIds
    };
  }

  function filterOutMockReserved(grade, part, items, examData) {
    if (!Array.isArray(items) || !items.length) return items || [];
    var res = getMockReservedIds(grade, examData);
    var ids = (part === 'reading') ? res.reading : (res[part] || []);
    if (!ids.length) return items;
    var set = new Set(ids);
    var filtered = items.filter(function (x) { return !(x && x.id && set.has(String(x.id))); });
    return filtered.length > 0 ? filtered : items;
  }

  function prioritizeMockReserved(grade, part, items, examData) {
    if (!Array.isArray(items) || !items.length) return items || [];
    var res = getMockReservedIds(grade, examData);
    var ids = (part === 'reading') ? res.reading : (res[part] || []);
    if (!ids.length) return items.slice();
    var set = new Set(ids);
    var reserved = [];
    var rest = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it && it.id && set.has(String(it.id))) reserved.push(it);
      else rest.push(it);
    }
    return reserved.concat(rest);
  }

  function getMockScheduleStatus(ks, todayStr, examDateStr) {
    var today = todayStr || todayKey();
    var hist = (ks && Array.isArray(ks.mockHistory)) ? ks.mockHistory : [];
    var doneCount = hist.length;
    var lastDate = doneCount > 0 ? String(hist[doneCount - 1].date || '') : '';
    var daysSinceLast = lastDate ? diffDays(lastDate, today) : 999;
    var doneToday = lastDate === today;
    var daysLeft = examDateStr ? diffDays(today, examDateStr) : 30;
    // 全3回の推奨タイミング: 試験21日前・14日前・7日前以内、かつ前回から5日以上経過
    var thresholds = [21, 14, 7];
    var nextNo = doneCount + 1;
    var withinWindow = doneCount < MOCK_MAX_COUNT && daysLeft > 0 && daysLeft <= thresholds[doneCount];
    var isRecommendedDay = !doneToday && withinWindow && daysSinceLast >= MOCK_MIN_INTERVAL_DAYS;
    return {
      doneCount: doneCount,
      maxCount: MOCK_MAX_COUNT,
      nextNo: nextNo,
      lastDate: lastDate,
      doneToday: doneToday,
      daysLeft: daysLeft,
      isRecommendedDay: isRecommendedDay
    };
  }

  function recordMockRun(ks, todayStr) {
    if (!ks || typeof ks !== 'object') return;
    var today = todayStr || todayKey();
    if (!Array.isArray(ks.mockHistory)) ks.mockHistory = [];
    var already = ks.mockHistory.some(function (h) { return h && h.date === today; });
    if (!already) {
      ks.mockHistory.push({ date: today, at: Date.now() });
    }
  }

  // ---------------------------------------------------------------------------
  // 2. デバイス判定・毎日ライティング（Eメール/意見論述交互）・PC引き継ぎキュー
  // ---------------------------------------------------------------------------
  function isMobileDevice(opts) {
    if (opts && typeof opts.isMobile === 'boolean') return opts.isMobile;
    try {
      if (typeof window !== 'undefined') {
        if (typeof window.innerWidth === 'number' && window.innerWidth > 0 && window.innerWidth <= 768) return true;
        if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) return true;
      }
      if (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')) return true;
    } catch (_) {}
    return false;
  }

  function getTodayWritingType(dayIdx) {
    var idx = (typeof dayIdx === 'number' && Number.isFinite(dayIdx)) ? dayIdx : dayIndexFromDate();
    return (Math.abs(idx) % 2 === 0) ? 'email' : 'opinion';
  }

  function pickDailyWritingItem(examData, ks, dayIdx, forceType) {
    var d3 = (examData && examData['3']) ? examData['3'] : (examData || {});
    var allW = Array.isArray(d3.writing) ? d3.writing : [];
    if (!allW.length) return null;
    var pool = filterOutMockReserved('3', 'writing', allW, examData);
    var targetType = forceType || getTodayWritingType(dayIdx);
    var typed = pool.filter(function (w) {
      return targetType === 'email' ? (w && w.type === 'email') : (w && w.type !== 'email');
    });
    var list = typed.length ? typed : pool;
    var mastered = (ks && ks.writingMastered && typeof ks.writingMastered === 'object') ? ks.writingMastered : {};
    var unmastered = list.filter(function (w) { return w && !mastered[w.id]; });
    var cands = unmastered.length ? unmastered : list;
    var idx = (typeof dayIdx === 'number' && Number.isFinite(dayIdx)) ? Math.abs(dayIdx) : Math.abs(dayIndexFromDate());
    return cands[idx % cands.length] || cands[0];
  }

  // Firebase同期交差でも二重完了・再復活を防ぐ完了IDベース重複排除
  function syncPcQueueDedup(ks) {
    if (!ks || typeof ks !== 'object') return [];
    if (!Array.isArray(ks.pcQueue)) ks.pcQueue = [];
    if (!ks.pcQueueDone || typeof ks.pcQueueDone !== 'object') ks.pcQueueDone = {};
    var seen = new Set();
    var cleaned = [];
    for (var i = 0; i < ks.pcQueue.length; i++) {
      var it = ks.pcQueue[i];
      if (!it || !it.id) continue;
      if (ks.pcQueueDone[it.id]) continue;
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      cleaned.push(it);
    }
    ks.pcQueue = cleaned;
    return cleaned;
  }

  function getPendingPcQueue(ks) {
    return syncPcQueueDedup(ks).slice();
  }

  function enqueuePcWriting(ks, item, todayStr) {
    if (!ks || typeof ks !== 'object' || !item || !item.id) return null;
    var today = todayStr || todayKey();
    syncPcQueueDedup(ks);
    var qId = 'pcq_' + today + '_' + String(item.id);
    if (ks.pcQueueDone[qId]) return null;
    var existing = ks.pcQueue.find(function (x) { return x.id === qId || (x.promptId === item.id && x.queuedDate === today); });
    if (existing) return existing;
    var entry = {
      id: qId,
      promptId: String(item.id),
      type: item.type === 'email' ? 'email' : 'opinion',
      title: String(item.emailSubject || item.title || item.prompt || '').replace(/\s+/g, ' ').slice(0, 60),
      queuedDate: today,
      queuedAt: Date.now()
    };
    ks.pcQueue.push(entry);
    return entry;
  }

  function completePcQueueItem(ks, queueId, todayStr) {
    if (!ks || typeof ks !== 'object' || !queueId) return false;
    var today = todayStr || todayKey();
    if (!ks.pcQueueDone || typeof ks.pcQueueDone !== 'object') ks.pcQueueDone = {};
    if (ks.pcQueueDone[queueId]) {
      syncPcQueueDedup(ks);
      return false; // 二重完了防止
    }
    ks.pcQueueDone[queueId] = { doneDate: today, doneAt: Date.now() };
    syncPcQueueDedup(ks);
    return true;
  }

  function shouldFallbackToMobileShortWriting(ks, todayStr) {
    var today = todayStr || todayKey();
    var pending = getPendingPcQueue(ks);
    if (pending.length >= PC_QUEUE_FALLBACK_COUNT) {
      return { fallback: true, reason: 'count', pendingCount: pending.length, oldestDays: 0 };
    }
    var oldestDays = 0;
    for (var i = 0; i < pending.length; i++) {
      var d = diffDays(pending[i].queuedDate, today);
      if (d > oldestDays) oldestDays = d;
    }
    if (pending.length > 0 && oldestDays >= PC_QUEUE_FALLBACK_DAYS) {
      return { fallback: true, reason: 'age', pendingCount: pending.length, oldestDays: oldestDays };
    }
    return { fallback: false, reason: '', pendingCount: pending.length, oldestDays: oldestDays };
  }

  // ---------------------------------------------------------------------------
  // 3. ライティング提出前チェック（Eメール2質問＋15-25語 / 意見理由2つ＋25-35語）
  // ---------------------------------------------------------------------------
  function checkWritingPreSubmit(text, item, opts) {
    var txt = String(text || '').trim();
    var isEmail = !!(item && item.type === 'email');
    var shortMode = !!(opts && opts.shortMode);
    var wcInfo = (global.EigoFlowGrading && typeof global.EigoFlowGrading.evaluateWritingWordCount === 'function')
      ? global.EigoFlowGrading.evaluateWritingWordCount(txt, isEmail)
      : (function () {
          var words = txt ? txt.split(/\s+/).filter(Boolean).length : 0;
          var minW = isEmail ? 15 : 25;
          var maxW = isEmail ? 25 : 35;
          var st = words < minW ? 'under' : (words > maxW ? 'over' : 'ok');
          return { countForEval: words, min: minW, max: maxW, status: st };
        })();
    var minWords = shortMode ? (isEmail ? 10 : 15) : (isEmail ? 15 : 25);
    var maxWords = isEmail ? 25 : 35;
    var wordCount = wcInfo.countForEval;
    var wordRangeOk = wordCount >= minWords && wordCount <= maxWords;

    var low = txt.toLowerCase();
    var sentences = txt.split(/[.!?]+/).filter(function (s) { return s.trim().length > 2; });
    var structureOk = false;
    var structureLabel = '';
    var missing = [];

    if (isEmail) {
      var qChecks = (item && Array.isArray(item.qChecks) && item.qChecks.length >= 2) ? item.qChecks : null;
      var qHit = qChecks
        ? qChecks.filter(function (qc) { return Array.isArray(qc.keys) && qc.keys.some(function (k) { return low.indexOf(String(k).toLowerCase()) >= 0; }); }).length
        : Math.min(2, sentences.length);
      structureOk = qHit >= 2;
      structureLabel = '2つの質問への回答（' + qHit + '/2）';
      if (!structureOk) {
        var missedLabels = qChecks
          ? qChecks.filter(function (qc) { return !(Array.isArray(qc.keys) && qc.keys.some(function (k) { return low.indexOf(String(k).toLowerCase()) >= 0; })); }).map(function (qc) { return qc.label; }).join('・')
          : '2つ目の質問';
        missing.push('質問の答え漏れ: ' + missedLabels);
      }
    } else {
      var hasR1 = /(first|one reason|because)/.test(low);
      var hasR2 = /(second|also|another|in addition)/.test(low);
      structureOk = hasR1 && hasR2;
      structureLabel = '理由2つの構成（' + ((hasR1 ? 1 : 0) + (hasR2 ? 1 : 0)) + '/2）';
      if (!structureOk) {
        missing.push('理由を2つ入れよう（First, ... / Second, ...）');
      }
    }

    if (!wordRangeOk) {
      if (wordCount < minWords) missing.push('語数不足（現在' + wordCount + '語 / 目安' + minWords + '〜' + maxWords + '語）');
      else missing.push('語数オーバー（現在' + wordCount + '語 / 目安' + minWords + '〜' + maxWords + '語）');
    }

    return {
      ok: wordRangeOk && structureOk,
      isEmail: isEmail,
      wordCount: wordCount,
      minWords: minWords,
      maxWords: maxWords,
      wordRangeOk: wordRangeOk,
      structureOk: structureOk,
      structureLabel: structureLabel,
      missing: missing
    };
  }

  // ---------------------------------------------------------------------------
  // 4. ケアレスミス30問の計画消化（1日2問を②⑤に挿入）
  // ---------------------------------------------------------------------------
  function getCarelessPool(examData) {
    var d3 = (examData && examData['3']) ? examData['3'] : (examData || {});
    if (Array.isArray(d3.carelessDrill) && d3.carelessDrill.length) return d3.carelessDrill;
    if (global.EIGO_FLOW_G3_MASTER && Array.isArray(global.EIGO_FLOW_G3_MASTER.carelessDrill)) {
      return global.EIGO_FLOW_G3_MASTER.carelessDrill;
    }
    return [];
  }

  function getCarelessPlanStatus(ks, examData, todayStr) {
    var pool = getCarelessPool(examData);
    var sm = (ks && ks.eikenSolved) || {};
    var solved = pool.filter(function (x) { return x && x.id && sm[x.id] > 0; }).length;
    var total = pool.length;
    var remaining = Math.max(0, total - solved);
    var doneToday = doneIdsToday(parseLocalDate(todayStr) ? new Date(todayStr + 'T12:00:00') : null).indexOf('p189_careless_mini') >= 0;
    return {
      total: total,
      solved: solved,
      remaining: remaining,
      dailyCount: Math.min(CARELESS_DAILY_COUNT, remaining || CARELESS_DAILY_COUNT),
      needsDaily: remaining > 0 && !doneToday
    };
  }

  function pickDailyCarelessItems(ks, examData, count) {
    var pool = getCarelessPool(examData);
    var n = Math.max(1, Number(count) || CARELESS_DAILY_COUNT);
    var sm = (ks && ks.eikenSolved) || {};
    var wm = (ks && ks.eikenWeak) || {};
    return pool.slice().sort(function (a, b) {
      var uA = !(sm[a.id] > 0) ? 1 : 0;
      var uB = !(sm[b.id] > 0) ? 1 : 0;
      if (uB !== uA) return uB - uA;
      var wDiff = (wm[b.id] || 0) - (wm[a.id] || 0);
      if (wDiff !== 0) return wDiff;
      return (sm[a.id] || 0) - (sm[b.id] || 0);
    }).slice(0, Math.min(n, pool.length));
  }

  // ---------------------------------------------------------------------------
  // 5. 自動ナビフック統合（①〜⑤順序・完了配線は不変）
  // ---------------------------------------------------------------------------
  function buildCard(ctx) {
    if (!ctx || String(ctx.tg || '') !== '3' || !ctx.actions) return null;
    var ks = typeof ctx.getKmState === 'function' ? (ctx.getKmState() || {}) : {};
    var today = ctx.todayStr || todayKey();
    var dayIdx = (typeof ctx.dayIndex === 'number' && Number.isFinite(ctx.dayIndex)) ? ctx.dayIndex : dayIndexFromDate();
    var mobile = isMobileDevice(ctx);
    var done = Math.max(0, Number(ctx.todayPrintDone) || 0);
    var slot = done % 5;
    var doneList = doneIdsToday();
    var examData = ctx.examData || (global.EigoFlowApp && global.EigoFlowApp.EIKEN_EXAM_DATA) || null;
    var examDateStr = ctx.examDateStr || '2027-01-15';

    // (A) PC起動時の主CTA: スマホから引き継いだライティングキューがあれば最優先提示
    var pendingPc = getPendingPcQueue(ks);
    if (!mobile && pendingPc.length > 0 && typeof ctx.actions.writingQueueItem === 'function') {
      var head = pendingPc[0];
      var typeLbl = head.type === 'email' ? 'Eメール返信' : '意見論述';
      return {
        id: 'p189_pc_writing_queue',
        slotRole: 'output',
        priority: 82,
        urgent: true,
        badge: '💻 PC引き継ぎライティング（残り' + pendingPc.length + '件）',
        title: 'PCで仕上げる3級' + typeLbl,
        desc: 'スマホで進めた課題の全文入力です。提出前チェックつきで仕上げよう。',
        cta: 'PC引き継ぎライティングをはじめる',
        run: function () {
          ctx.actions.writingQueueItem(head);
        }
      };
    }

    // (B) 別日模試デー: 通常5枚とは別日に全3回の初見模試を実施
    var mockSt = getMockScheduleStatus(ks, today, examDateStr);
    if (done === 0 && mockSt.isRecommendedDay && doneList.indexOf('p189_mock_day') < 0 && typeof ctx.actions.mock === 'function') {
      return {
        id: 'p189_mock_day',
        slotRole: 'exam_practice',
        priority: 76,
        urgent: false,
        badge: '🏆 模試デー（全' + mockSt.maxCount + '回中 第' + mockSt.nextNo + '回・別日実施）',
        title: '英検3級 初見リザーブ模試',
        desc: '今日は通常セットの代わりに温存しておいた初見問題で実力テストを行います。',
        cta: '初見模試をはじめる',
        run: function () {
          markDoneToday('p189_mock_day');
          recordMockRun(ks, today);
          if (typeof ctx.saveData === 'function') ctx.saveData();
          ctx.actions.mock();
        }
      };
    }

    // (C) ④アウトプット毎日ライティング（Eメール／意見論述を交互）
    if (slot === 3 && doneList.indexOf('p189_daily_writing') < 0) {
      var wType = getTodayWritingType(dayIdx);
      var wLabel = wType === 'email' ? 'Eメール返信（15〜25語）' : '意見論述（25〜35語）';
      var wItem = pickDailyWritingItem(examData, ks, dayIdx, wType);
      if (mobile) {
        var fb = shouldFallbackToMobileShortWriting(ks, today);
        if (fb.fallback && typeof ctx.actions.writingDaily === 'function') {
          return {
            id: 'p189_daily_writing',
            slotRole: 'output',
            priority: 72,
            urgent: false,
            badge: '📱 短縮ライティング（PC待ち' + fb.pendingCount + '件のため切替）',
            title: '3級 ' + wLabel + '（スマホ短縮）',
            desc: 'PC引き継ぎが溜まっているため、今日はスマホで短めに書き切ろう。',
            cta: 'スマホ短縮ライティングをはじめる',
            run: function () {
              markDoneToday('p189_daily_writing');
              ctx.actions.writingDaily({ filter: wType, promptId: wItem && wItem.id, shortMode: true });
            }
          };
        }
        var hasStep = typeof ctx.actions.openPatternDrill === 'function' || typeof ctx.actions.gPartBatch === 'function';
        if (hasStep) {
          return {
            id: 'p189_daily_writing',
            slotRole: 'output',
            priority: 72,
            urgent: false,
            badge: '✍️ 毎日ライティング（スマホ骨格＋PC引き継ぎ）',
            title: '3級 ' + wLabel + 'の骨格づくり',
            desc: 'スマホで文の型と瞬間英作文を先に進め、全文入力はPCへ自動引き継ぎします。',
            cta: '骨格トレーニングをはじめる',
            run: function () {
              markDoneToday('p189_daily_writing');
              if (wItem) {
                enqueuePcWriting(ks, wItem, today);
                if (typeof ctx.saveData === 'function') ctx.saveData();
              }
              if (typeof ctx.actions.openPatternDrill === 'function') ctx.actions.openPatternDrill('3');
              else ctx.actions.gPartBatch('3', 'order', 5);
            }
          };
        }
      } else if (typeof ctx.actions.writingDaily === 'function') {
        return {
          id: 'p189_daily_writing',
          slotRole: 'output',
          priority: 72,
          urgent: false,
          badge: '✍️ 毎日ライティング（' + (wType === 'email' ? 'Eメールの日' : '意見論述の日') + '）',
          title: '3級 ' + wLabel,
          desc: '提出前チェック（必須要素・語数レンジ）を確認しながら1題仕上げよう。',
          cta: '今日のライティングをはじめる',
          run: function () {
            markDoneToday('p189_daily_writing');
            ctx.actions.writingDaily({ filter: wType, promptId: wItem && wItem.id, shortMode: false });
          }
        };
      }
    }

    // (D) ケアレスミス30問の計画消化（1日2問を②核の理解 or ⑤クールダウンに挿入）
    if ((slot === 1 || slot === 4) && typeof ctx.actions.carelessMini === 'function') {
      var cSt = getCarelessPlanStatus(ks, examData, today);
      if (cSt.needsDaily) {
        return {
          id: 'p189_careless_mini',
          slotRole: slot === 1 ? 'core_input' : 'cooldown',
          priority: 70,
          urgent: false,
          badge: '⚡ まちがい直し（1日' + cSt.dailyCount + '問・残り' + cSt.remaining + '/' + cSt.total + '問）',
          title: '3級 まちがい直し（' + cSt.dailyCount + '問）',
          desc: '不規則変化・三単現・前置詞のうっかりミスを毎日2問ずつ着実に確認します。',
          cta: 'まちがい直し' + cSt.dailyCount + '問をはじめる',
          run: function () {
            markDoneToday('p189_careless_mini');
            ctx.actions.carelessMini(cSt.dailyCount);
          }
        };
      }
    }

    return null;
  }

  if (global.EigoFlowAutoNavHooks && typeof global.EigoFlowAutoNavHooks.register === 'function') {
    global.EigoFlowAutoNavHooks.register(buildCard);
  }

  global.EigoFlowMockWritingFlow = {
    RESERVE_SPEC: RESERVE_SPEC,
    MOCK_MAX_COUNT: MOCK_MAX_COUNT,
    PC_QUEUE_FALLBACK_COUNT: PC_QUEUE_FALLBACK_COUNT,
    PC_QUEUE_FALLBACK_DAYS: PC_QUEUE_FALLBACK_DAYS,
    CARELESS_DAILY_COUNT: CARELESS_DAILY_COUNT,
    getMockReservedIds: getMockReservedIds,
    filterOutMockReserved: filterOutMockReserved,
    prioritizeMockReserved: prioritizeMockReserved,
    getMockScheduleStatus: getMockScheduleStatus,
    recordMockRun: recordMockRun,
    isMobileDevice: isMobileDevice,
    getTodayWritingType: getTodayWritingType,
    pickDailyWritingItem: pickDailyWritingItem,
    syncPcQueueDedup: syncPcQueueDedup,
    getPendingPcQueue: getPendingPcQueue,
    enqueuePcWriting: enqueuePcWriting,
    completePcQueueItem: completePcQueueItem,
    shouldFallbackToMobileShortWriting: shouldFallbackToMobileShortWriting,
    checkWritingPreSubmit: checkWritingPreSubmit,
    getCarelessPlanStatus: getCarelessPlanStatus,
    pickDailyCarelessItems: pickDailyCarelessItems,
    buildCard: buildCard
  };
})(typeof window !== 'undefined' ? window : globalThis);
