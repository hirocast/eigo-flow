/* Eigo Flow: Goal Progress & Exam Roadmap module (split from js/kumon-promotion.js) */
(function (global) {
  'use strict';

  var _uiData = global.EigoFlowCoreUiData || {};
  function getLocalDateKey(d) {
    var dt = d instanceof Date ? d : new Date();
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }

  var P166_MILESTONES = _uiData.KUMON_MILESTONES || [];

  function p166ReadStoreState() {
    try {
      if (typeof global.getEigoFlowStoreState === 'function') {
        var st = global.getEigoFlowStoreState();
        if (st && st.store) return st;
      }
    } catch (_) {}
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem('relay-town-ultimate-v2-multi');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            return { store: parsed, updatedAt: Number(parsed.updatedAt) || 0 };
          }
        }
      }
    } catch (_) {}
    return { store: null, updatedAt: 0 };
  }

  function p166FormatSavedTime(ts) {
    var n = Number(ts) || 0;
    if (n <= 0) return '';
    var d = new Date(n);
    if (isNaN(d.getTime())) return '';
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    return hh + ':' + mm;
  }

  function p166ReadDomArtCount() {
    if (typeof document === 'undefined') return 0;
    var ids = ['ultraArtCount', 'kfHomeArtBadge'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      var m = String(el.textContent || '').match(/(\d+)\s*\/\s*\d+/);
      if (m) return Math.max(0, Number(m[1]) || 0);
    }
    return 0;
  }

  function computeGoalProgressSnapshot(storeState, domArtCount, precomputedPlan) {
    var state = storeState || p166ReadStoreState();
    var store = state && state.store ? state.store : null;
    var updatedAt = Math.max(0, Number(state && state.updatedAt) || (store ? Number(store.updatedAt) || 0 : 0));
    var profiles = store && store.profiles && typeof store.profiles === 'object' ? store.profiles : null;
    var activeId = store && store.activeProfileId ? store.activeProfileId : (profiles ? Object.keys(profiles)[0] : '');
    var profile = profiles && activeId ? profiles[activeId] : null;
    var stats = profile && profile.stats && typeof profile.stats === 'object' ? profile.stats : {};
    var kumon = profile && profile.kumon && typeof profile.kumon === 'object' ? profile.kumon : {};

    var rawGrade = String(kumon.targetGrade || '3');
    var targetGrade = (rawGrade === '5' || rawGrade === '4' || rawGrade === '3') ? rawGrade : '3';

    var passedCount = Object.keys(kumon.passed || {}).filter(function (k) { return !!kumon.passed[k]; }).length;
    var gradePassedCount = Object.keys(kumon.gradePassed || {}).filter(function (k) { return !!kumon.gradePassed[k]; }).length;
    var passedUnits = passedCount + gradePassedCount;

    var printHist = kumon.dailyPrintHistory && typeof kumon.dailyPrintHistory === 'object' ? kumon.dailyPrintHistory : {};
    var printsDoneTotal = 0;
    var studyDaysFromPrints = 0;
    Object.keys(printHist).forEach(function (dayKey) {
      var v = Math.max(0, Number(printHist[dayKey]) || 0);
      printsDoneTotal += v;
      if (v > 0) studyDaysFromPrints++;
    });

    var kotobaMap = kumon.kotobaMastery && typeof kumon.kotobaMastery === 'object' ? kumon.kotobaMastery : {};
    var masteredWords = 0;
    Object.keys(kotobaMap).forEach(function (w) {
      if ((Number(kotobaMap[w]) || 0) >= 2) masteredWords++;
    });
    var fsrsCount = kumon.fsrsCards && typeof kumon.fsrsCards === 'object' ? Object.keys(kumon.fsrsCards).length : 0;
    var wordCredit = Math.max(masteredWords, Math.min(180, fsrsCount));

    var kfArtFromStore = 0;
    if (profile && profile.kotobaFlow && profile.kotobaFlow.completed && typeof profile.kotobaFlow.completed === 'object') {
      kfArtFromStore = Object.keys(profile.kotobaFlow.completed).filter(function (k) { return !!profile.kotobaFlow.completed[k]; }).length;
    } else if (Array.isArray(profile && profile.awards)) {
      kfArtFromStore = profile.awards.length;
    }
    var artDone = Math.max(kfArtFromStore, Math.max(0, Number(domArtCount) || 0));

    var todayCount = Math.max(0, Number(stats.todayCount) || 0);
    var streakDays = Math.max(0, Number(stats.streakDays) || 0);
    var studyDays = Math.max(studyDaysFromPrints, streakDays, todayCount > 0 ? 1 : 0);
    var dojoDone = profile && profile.dojo && typeof profile.dojo === 'object' ? Object.keys(profile.dojo).length : 0;

    // Phase 169: Ground overall % and 5-step milestone strictly in the full-curriculum print budget
    var plan = precomputedPlan || computePerfectMasteryPrintPlan(state, p167ReadDomGradeMastery(targetGrade), undefined, typeof domArtCount === 'number' ? domArtCount : undefined);
    var cfg = P167_CURRICULUM_BY_GRADE[targetGrade] || P167_CURRICULUM_BY_GRADE['3'];
    // 全体進捗%は plan の定義をそのまま使う（全画面で同じ値）。
    var totalNewPrints = Math.ceil(cfg.vocabWords / 10) + cfg.kumonPrints + Math.ceil(cfg.eikenItems / 10) + cfg.outputPrints;
    var newPrintsDone = Math.max(0, totalNewPrints - Math.max(0, Number(plan.newPrintsRemaining) || 0));
    var remainingPrints = Math.max(0, Number(plan.totalPrintsRemaining) || 0);
    var completedPrints = typeof plan.completedPrints === 'number'
      ? Math.max(0, plan.completedPrints) : newPrintsDone + Math.max(0, printsDoneTotal - newPrintsDone);
    var totalPrintsBudget = Math.max(1, completedPrints + remainingPrints);

    var overallPct = remainingPrints === 0
      ? 100
      : Math.max(0, Math.min(99, Math.round((completedPrints / totalPrintsBudget) * 100)));

    var curIdx = 0;
    for (var i = 0; i < P166_MILESTONES.length; i++) {
      if (overallPct >= P166_MILESTONES[i].minPct) curIdx = i;
    }
    var curStage = P166_MILESTONES[curIdx];
    var nextStage = curIdx + 1 < P166_MILESTONES.length ? P166_MILESTONES[curIdx + 1] : null;
    var printsToNext = nextStage
      ? Math.max(1, Math.ceil((nextStage.minPct / 100) * totalPrintsBudget) - completedPrints)
      : 0;
    var points = completedPrints * 10;
    var ptToNext = printsToNext * 10;

    var nextPctTarget = overallPct < 100 ? (overallPct + 1) : 100;
    var printsToNextPct = overallPct < 100
      ? Math.max(1, Math.ceil(((overallPct + 0.5) / 100) * totalPrintsBudget) - completedPrints)
      : 0;

    var totalRecords = passedUnits + printsDoneTotal + artDone + wordCredit + dojoDone + (todayCount > 0 ? todayCount : 0);

    return {
      targetGrade: targetGrade,
      points: points,
      completedPrints: completedPrints,
      totalPrintsBudget: totalPrintsBudget,
      overallPct: overallPct,
      stepIndex: curStage.step,
      stepTotal: P166_MILESTONES.length,
      stepName: curStage.name,
      nextStepName: nextStage ? nextStage.name : '',
      nextStepPct: nextStage ? nextStage.minPct : 100,
      ptToNext: ptToNext,
      printsToNext: printsToNext,
      nextPctTarget: nextPctTarget,
      printsToNextPct: printsToNextPct,
      todayCount: todayCount,
      artDone: artDone,
      printsDoneTotal: printsDoneTotal,
      streakDays: streakDays,
      studyDays: studyDays,
      totalRecords: totalRecords,
      updatedAt: updatedAt,
      savedTimeText: p166FormatSavedTime(updatedAt)
    };
  }


  // Phase 167/168: 残り枚数・逆算（新規総数 5級117/4級240/3級395枚）
  var P167_CURRICULUM_BY_GRADE = _uiData.KUMON_CURRICULUM_BY_GRADE || {};

  function p167ParseLocalExamDate(dateStr) {
    var s = String(dateStr || '2027-01-15').trim();
    var m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (!m) return new Date(2027, 0, 15, 23, 59, 59);
    var y = Number(m[1]) || 2027;
    var mo = Math.max(1, Math.min(12, Number(m[2]) || 1));
    var d = Math.max(1, Math.min(31, Number(m[3]) || 15));
    return new Date(y, mo - 1, d, 23, 59, 59);
  }

  function p167ReadDomGradeMastery(targetGrade) {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return null;
    var rows = document.querySelectorAll('#p50SprintCard .p67-mastery-bars .p67-m-row');
    var cfg = P167_CURRICULUM_BY_GRADE[String(targetGrade || '3')] || P167_CURRICULUM_BY_GRADE['3'];
    var allowed = cfg.grades;
    var solvedSum = 0;
    var totalSum = 0;
    var matched = 0;
    for (var i = 0; i < rows.length; i++) {
      var txt = String(rows[i].textContent || '');
      var hit = false;
      for (var g = 0; g < allowed.length; g++) {
        if (txt.indexOf(allowed[g] + '級') !== -1) { hit = true; break; }
      }
      if (!hit) continue;
      var m = txt.match(/\(\s*(\d+)\s*\/\s*(\d+)\s*\)/);
      if (m) {
        solvedSum += Math.max(0, Number(m[1]) || 0);
        totalSum += Math.max(1, Number(m[2]) || 1);
        matched++;
      }
    }
    return matched > 0 ? { solved: solvedSum, total: totalSum } : null;
  }

  function computePerfectMasteryPrintPlan(storeState, domMasteryInfo, nowMs, explicitArtCount) {
    var state = storeState || p166ReadStoreState();
    var store = state && state.store ? state.store : null;
    var profiles = store && store.profiles && typeof store.profiles === 'object' ? store.profiles : null;
    var activeId = store && store.activeProfileId ? store.activeProfileId : (profiles ? Object.keys(profiles)[0] : '');
    var profile = profiles && activeId ? profiles[activeId] : null;
    var settings = profile && profile.settings && typeof profile.settings === 'object' ? profile.settings : {};
    var kumon = profile && profile.kumon && typeof profile.kumon === 'object' ? profile.kumon : {};

    var rawGrade = String(kumon.targetGrade || '3');
    var targetGrade = (rawGrade === '5' || rawGrade === '4' || rawGrade === '3') ? rawGrade : '3';
    var cfg = P167_CURRICULUM_BY_GRADE[targetGrade] || P167_CURRICULUM_BY_GRADE['3'];
    var now = typeof nowMs === 'number' && nowMs > 0 ? nowMs : Date.now();

    var examDateStr = String(settings.g3ExamDate || '2027-01-15').trim() || '2027-01-15';
    var examDateObj = p167ParseLocalExamDate(examDateStr);
    var examMs = examDateObj.getTime();
    var examLabel = (examDateObj.getMonth() + 1) + '/' + examDateObj.getDate();
    var nowObj = new Date(now);
    var todayMid = new Date(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate()).getTime();
    var examMid = new Date(examDateObj.getFullYear(), examDateObj.getMonth(), examDateObj.getDate()).getTime();
    var daysLeft = Math.max(0, Math.round((examMid - todayMid) / 86400000));

    // 1. Full-curriculum remaining new prints (Vocab + Kumon units + Eiken exams + Output)
    // 1a) Vocab & idioms (10 words = 1 print)
    var vocabPrintsTotal = Math.ceil(cfg.vocabWords / 10);
    var kotobaMap = kumon.kotobaMastery && typeof kumon.kotobaMastery === 'object' ? kumon.kotobaMastery : {};
    var vocabDoneWords = Object.keys(kotobaMap).filter(function (w) { return (Number(kotobaMap[w]) || 0) >= 1; }).length;
    var kfArtsMap = kumon.kfArts && typeof kumon.kfArts === 'object' ? kumon.kfArts : {};
    var kfArtCount = Object.keys(kfArtsMap).filter(function (k) { return !!kfArtsMap[k]; }).length;
    if (profile && profile.kotobaFlow && profile.kotobaFlow.completed && typeof profile.kotobaFlow.completed === 'object') {
      kfArtCount = Math.max(kfArtCount, Object.keys(profile.kotobaFlow.completed).filter(function (k) { return !!profile.kotobaFlow.completed[k]; }).length);
    }
    kfArtCount = Math.max(kfArtCount, typeof explicitArtCount === 'number' ? Math.max(0, explicitArtCount) : p166ReadDomArtCount());
    var vocabDoneFromArts = Math.round((Math.min(144, kfArtCount) / 144) * vocabPrintsTotal);
    var vocabDonePrints = Math.min(vocabPrintsTotal, Math.max(Math.floor(vocabDoneWords / 10), vocabDoneFromArts));
    var vocabRemainingPrints = Math.max(0, vocabPrintsTotal - vocabDonePrints);

    // 1b) Kumon unit prints (8 units x 4 stages per grade)
    var kumonPrintsTotal = cfg.kumonPrints;
    var kumonDonePrints = Math.min(kumonPrintsTotal, Object.keys(kumon.passed || {}).filter(function (k) { return !!kumon.passed[k]; }).length);
    var kumonRemainingPrints = Math.max(0, kumonPrintsTotal - kumonDonePrints);

    // 1c) Eiken practice items (cumulative 5/4/3 grade exam banks, 10 items = 1 print)
    var eikenTotalItems = cfg.eikenItems;
    var eikenSolvedItems = Object.keys(kumon.eikenSolved || {}).filter(function (k) { return (Number(kumon.eikenSolved[k]) || 0) > 0; }).length;
    if (domMasteryInfo && Number(domMasteryInfo.total) > 0) {
      eikenTotalItems = Math.max(cfg.eikenItems, Number(domMasteryInfo.total));
      eikenSolvedItems = Math.max(eikenSolvedItems, Math.min(eikenTotalItems, Number(domMasteryInfo.solved) || 0));
    }
    var eikenRemainingItems = Math.max(0, eikenTotalItems - eikenSolvedItems);
    var eikenRemainingPrints = Math.ceil(eikenRemainingItems / 10);

    // 1d) Output (Writing, Interview, Instant Speaking, Reading)
    var outputPrintsTotal = cfg.outputPrints;
    var dojoCnt = profile && profile.dojo && typeof profile.dojo === 'object' ? Object.keys(profile.dojo).length : 0;
    var audioCnt = Array.isArray(kumon.audioModeSessions) ? kumon.audioModeSessions.length : 0;
    var outputDonePrints = Math.min(outputPrintsTotal, Math.floor((dojoCnt + audioCnt) / 2));
    var outputRemainingPrints = Math.max(0, outputPrintsTotal - outputDonePrints);

    var newPrintsRemaining = vocabRemainingPrints + kumonRemainingPrints + eikenRemainingPrints + outputRemainingPrints;
    var totalItems = cfg.vocabWords + (kumonPrintsTotal * 10) + eikenTotalItems + (outputPrintsTotal * 10);
    var solvedItems = (vocabDonePrints * 10) + (kumonDonePrints * 10) + eikenSolvedItems + (outputDonePrints * 10);
    var remainingItems = Math.max(0, totalItems - solvedItems);

    // 2. Forgetting-curve review workload (existing due/unconsolidated cards + future spaced reviews for new prints)
    var fsrsCandidates = [profile && profile.fsrs, kumon.fsrs, kumon.fsrsMap, kumon.fsrsCards];
    var fsrsMap = {};
    for (var fi = 0; fi < fsrsCandidates.length; fi++) {
      if (fsrsCandidates[fi] && typeof fsrsCandidates[fi] === 'object' && Object.keys(fsrsCandidates[fi]).length > 0) {
        fsrsMap = fsrsCandidates[fi];
        break;
      }
    }
    var F = global.EigoFlowFSRS || null;
    var desiredR = (F && typeof F.computeDynamicRetention === 'function') ? F.computeDynamicRetention(examDateStr, now) : 0.90;
    var existingReviewItems = 0;
    var dueTodayItems = 0;
    var fsrsKeys = Object.keys(fsrsMap);
    for (var i = 0; i < fsrsKeys.length; i++) {
      var card = fsrsMap[fsrsKeys[i]];
      if (!card || typeof card !== 'object') continue;
      var cardDue = false;
      if (F && typeof F.isDue === 'function' && (card.nextDue || card.lastAt)) {
        cardDue = !!F.isDue(card, now, desiredR);
      } else if (Number(card.nextDue || card.dueAt) > 0) {
        cardDue = Number(card.nextDue || card.dueAt) <= now;
      }
      if (cardDue) dueTodayItems++;

      var rAtExam = 0.5;
      if (F && typeof F.retrievability === 'function' && card.lastAt) {
        rAtExam = F.retrievability(card, examMs);
      } else {
        var sDays = Math.max(0.5, Number(card.s) || 1);
        rAtExam = sDays >= Math.max(7, daysLeft) ? 0.92 : 0.72;
      }
      if (cardDue || rAtExam < desiredR) {
        var needReps = (Number(card.lapses) > 0 || (Number(card.s) || 0) < 3) ? 2 : 1;
        existingReviewItems += needReps;
      }
    }
    if (fsrsKeys.length === 0 && solvedItems > 0) {
      existingReviewItems = Math.round(solvedItems * 0.4);
    }

    // Spaced-repetition consolidation for remaining new prints until exam day
    var reviewFactor = daysLeft <= 7 ? 0.6 : (daysLeft <= 14 ? 0.9 : 1.1);
    var futureReviewPrints = Math.round(newPrintsRemaining * reviewFactor);
    var existingReviewPrints = Math.ceil(existingReviewItems / 10);
    var reviewPrintsRemaining = existingReviewPrints + futureReviewPrints;
    var totalPrintsRemaining = newPrintsRemaining + reviewPrintsRemaining;
    var dueTodayPrints = Math.ceil(dueTodayItems / 10);

    // 3. Today's done prints
    var todayKey = getLocalDateKey(new Date(now));
    var printHist = kumon.dailyPrintHistory && typeof kumon.dailyPrintHistory === 'object' ? kumon.dailyPrintHistory : {};
    var todayPrintsDone = Math.max(0, Number(printHist[todayKey]) || 0);

    // 4. Reverse-calculated daily print quota (leave 2 buffer days if >4 days remain)
    var effectiveDays = Math.max(1, daysLeft > 4 ? (daysLeft - 2) : Math.max(1, daysLeft));
    var dailyRecommendedPrints = 0;
    var dailyNewQuota = 0;
    var dailyReviewQuota = 0;
    if (totalPrintsRemaining > 0) {
      var baseDailyNew = newPrintsRemaining > 0 ? Math.max(1, Math.ceil(newPrintsRemaining / effectiveDays)) : 0;
      dailyRecommendedPrints = Math.max(1, Math.ceil(totalPrintsRemaining / effectiveDays));
      if (dueTodayPrints > 0) {
        dailyRecommendedPrints = Math.max(dailyRecommendedPrints, dueTodayPrints + baseDailyNew);
      }
      dailyNewQuota = Math.min(dailyRecommendedPrints, baseDailyNew);
      dailyReviewQuota = Math.max(0, dailyRecommendedPrints - dailyNewQuota);
    }

    // 全体進捗%（復習予測込み）= 完了÷（完了＋残り新規＋予測復習）。逆算と同分母。
    var totalNewPrints = Math.ceil(cfg.vocabWords / 10) + cfg.kumonPrints + Math.ceil(cfg.eikenItems / 10) + cfg.outputPrints;
    var newPrintsDone = Math.max(0, totalNewPrints - newPrintsRemaining);
    var printsDoneTotal = Object.keys(printHist).reduce(function (a, k) { return a + Math.max(0, Number(printHist[k]) || 0); }, 0);
    var reviewPrintsDoneEst = Math.max(0, printsDoneTotal - newPrintsDone);
    var completedPrints = newPrintsDone + reviewPrintsDoneEst;
    var totalPrintsBudget = Math.max(1, completedPrints + totalPrintsRemaining);
    var overallPct = totalPrintsRemaining === 0 ? 100 : Math.min(99, Math.round(completedPrints / totalPrintsBudget * 100));

    return {
      targetGrade: targetGrade,
      examDateStr: examDateStr,
      examLabel: examLabel,
      daysLeft: daysLeft,
      solvedItems: solvedItems,
      totalItems: totalItems,
      remainingItems: remainingItems,
      newPrintsRemaining: newPrintsRemaining,
      reviewPrintsRemaining: reviewPrintsRemaining,
      totalPrintsRemaining: totalPrintsRemaining,
      dueTodayPrints: dueTodayPrints,
      dailyRecommendedPrints: dailyRecommendedPrints,
      dailyNewQuota: dailyNewQuota,
      dailyReviewQuota: dailyReviewQuota,
      todayPrintsDone: todayPrintsDone,
      todayQuotaMet: dailyRecommendedPrints > 0 && todayPrintsDone >= dailyRecommendedPrints,
      totalNewPrints: totalNewPrints, newPrintsDone: newPrintsDone,
      reviewPrintsDoneEst: reviewPrintsDoneEst, completedPrints: completedPrints,
      totalPrintsBudget: totalPrintsBudget, overallPct: overallPct, effectiveDays: effectiveDays,
      breakdown: {
        vocabRemainingPrints: vocabRemainingPrints,
        kumonRemainingPrints: kumonRemainingPrints,
        eikenRemainingPrints: eikenRemainingPrints,
        outputRemainingPrints: outputRemainingPrints
      }
    };
  }

  function renderGoalProgressAndSaveCard(growthCard) {
    if (!growthCard || typeof document === 'undefined') return;
    var baseState = p166ReadStoreState();
    var baseStore = baseState && baseState.store ? baseState.store : null;
    var baseProfiles = baseStore && baseStore.profiles ? baseStore.profiles : null;
    var baseActiveId = baseStore && baseStore.activeProfileId ? baseStore.activeProfileId : (baseProfiles ? Object.keys(baseProfiles)[0] : '');
    var baseGrade = String((baseProfiles && baseActiveId && baseProfiles[baseActiveId] && baseProfiles[baseActiveId].kumon && baseProfiles[baseActiveId].kumon.targetGrade) || '3');
    var plan = computePerfectMasteryPrintPlan(baseState, p167ReadDomGradeMastery(baseGrade));
    var snap = computeGoalProgressSnapshot(baseState, p166ReadDomArtCount(), plan);
    var sig = [
      snap.targetGrade, snap.points, snap.stepIndex, snap.todayCount,
      snap.artDone, snap.streakDays, snap.totalRecords, snap.savedTimeText,
      plan.totalPrintsRemaining, plan.dailyRecommendedPrints, plan.todayPrintsDone, plan.daysLeft
    ].join('|');

    var card = growthCard.querySelector('#p166GoalProgressCard');
    if (card && card.dataset.p166Sig === sig) return;

    if (!card) {
      card = document.createElement('div');
      card.id = 'p166GoalProgressCard';
      card.className = 'p166-goal-progress-card';
      card.style.cssText = 'margin:0 0 10px 0;padding:10px 12px;border-radius:12px;background:#ffffff;border:1.5px solid #a7f3d0;box-sizing:border-box;max-width:100%;overflow:hidden;';
      var masteryBars = growthCard.querySelector('.p67-mastery-bars');
      if (masteryBars && masteryBars.parentNode === growthCard) {
        growthCard.insertBefore(card, masteryBars);
      } else {
        growthCard.prepend(card);
      }
    }
    card.dataset.p166Sig = sig;
    card.innerHTML = '';

    var head = document.createElement('div');
    head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;';
    var titleEl = document.createElement('span');
    titleEl.style.cssText = 'font-size:0.8rem;font-weight:900;color:#065f46;';
    titleEl.textContent = '🎯 英検' + snap.targetGrade + '級 合格ロード：Step ' + snap.stepIndex + '/' + snap.stepTotal + '（' + snap.stepName + '）';
    var pctEl = document.createElement('span');
    pctEl.style.cssText = 'font-size:0.76rem;font-weight:900;color:#047857;background:#ecfdf5;padding:2px 8px;border-radius:99px;';
    pctEl.textContent = '全体の進捗 約' + snap.overallPct + '%（復習の予測込み）';
    head.appendChild(titleEl);
    card.appendChild(head);

    // 2. 5-step milestone bar
    var track = document.createElement('div');
    track.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-bottom:6px;';
    for (var i = 0; i < P166_MILESTONES.length; i++) {
      var ms = P166_MILESTONES[i];
      var isDone = snap.stepIndex > ms.step;
      var isCur = snap.stepIndex === ms.step;
      var cell = document.createElement('div');
      cell.style.cssText = 'text-align:center;';
      var bar = document.createElement('div');
      bar.style.cssText = 'height:7px;border-radius:99px;background:' + (isDone ? '#059669' : (isCur ? '#10b981' : '#e2e8f0')) + ';';
      var lbl = document.createElement('div');
      lbl.style.cssText = 'font-size:0.64rem;margin-top:2px;font-weight:' + (isCur ? '900' : '700') + ';color:' + (isCur ? '#065f46' : (isDone ? '#047857' : '#64748b')) + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      lbl.textContent = ms.shortName;
      cell.appendChild(bar);
      cell.appendChild(lbl);
      track.appendChild(cell);
    }
    card.appendChild(track);

    var nextLine = document.createElement('div');
    nextLine.style.cssText = 'font-size:0.74rem;font-weight:800;color:#1e293b;line-height:1.45;';
    if (snap.nextStepName) {
      var microHint = snap.printsToNextPct > 0 && snap.nextPctTarget <= 100
        ? ('（あと約' + snap.printsToNextPct + '枚で ' + snap.nextPctTarget + '%へ前進）')
        : '';
      nextLine.textContent = '次の節目「' + snap.nextStepName + '（' + snap.nextStepPct + '%）」まであと約 ' + snap.printsToNext + '枚' + microHint;
    } else {
      nextLine.textContent = '🏆 満点合格準備OKライン到達！このまま本番までペースを維持しよう！';
    }

    var gainParts = [];
    if (snap.todayCount > 0) gainParts.push('今日 +' + snap.todayCount + '問');
    if (snap.artDone > 0) gainParts.push('図鑑 ' + snap.artDone + '枚');
    if (snap.streakDays > 0) gainParts.push('連続 ' + snap.streakDays + '日');
    if (gainParts.length > 0) {
      var gainLine = document.createElement('div');
      gainLine.style.cssText = 'font-size:0.7rem;font-weight:700;color:#0f766e;margin-top:2px;';
      gainLine.textContent = '✨ 積み上げ実績：' + gainParts.join(' ・ ');
      card.appendChild(gainLine);
    }

    var paceBox = document.createElement('div');
    paceBox.id = 'p167ExamPaceBox';
    paceBox.style.cssText = 'margin-top:6px;padding:6px 8px;border-radius:8px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:0.72rem;color:#14532d;line-height:1.45;';
    var remLine = document.createElement('div');
    remLine.id = 'p167RemainingPrintsLine';
    remLine.style.cssText = 'font-weight:800;';
    if (plan.totalPrintsRemaining > 0) {
      remLine.textContent = '📄 満点合格まで：あと約 ' + plan.totalPrintsRemaining + '枚（新規 ' + plan.newPrintsRemaining + '枚 ＋ 復習の予測 ' + plan.reviewPrintsRemaining + '枚）';
    } else {
      remLine.textContent = '💮 英検' + plan.targetGrade + '級の満点合格ラインに到達！あとは復習でキープしよう！';
    }
    var dailyLine = document.createElement('div');
    dailyLine.id = 'p167DailyQuotaLine';
    dailyLine.style.cssText = 'font-weight:700;color:#166534;margin-top:2px;';
    if (plan.dailyRecommendedPrints <= 0) {
      dailyLine.textContent = '📅 受験日（' + plan.examLabel + '・あと' + plan.daysLeft + '日）まで総仕上げペース維持中！';
    } else if (plan.todayQuotaMet) {
      dailyLine.textContent = '🎉 受験日（' + plan.examLabel + '）逆算ペース達成！';
    } else {
      var breakdown = plan.dailyNewQuota > 0 && plan.dailyReviewQuota > 0
        ? ('新規' + plan.dailyNewQuota + '＋復習' + plan.dailyReviewQuota + ' ｜ ')
        : '';
      dailyLine.textContent = '📅 受験日（' + plan.examLabel + '・あと' + plan.daysLeft + '日）逆算：今日 ' + plan.dailyRecommendedPrints + '枚が目安（' + breakdown + '今日 ' + plan.todayPrintsDone + '/' + plan.dailyRecommendedPrints + '枚）';
    }
    paceBox.appendChild(pctEl);
    paceBox.appendChild(dailyLine);
    // 節目・残り総枚数は折りたたみ詳細へ
    var fold = document.createElement('details');
    fold.className = 'p184-numeric-details';
    var foldSum = document.createElement('summary');
    foldSum.style.cssText = 'cursor:pointer;font-weight:800;color:#475569;list-style:none;';
    foldSum.textContent = '▸ くわしい数字を見る';
    fold.appendChild(foldSum);
    fold.appendChild(nextLine);
    fold.appendChild(remLine);
    paceBox.appendChild(fold);
    card.appendChild(paceBox);

    // 4. Auto-Save Reassurance Row
    var saveRow = document.createElement('div');
    saveRow.id = 'p166SaveStatusRow';
    saveRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px;padding-top:6px;border-top:1px dashed #cbd5e1;font-size:0.7rem;color:#475569;';
    var saveTxt = document.createElement('span');
    saveTxt.id = 'p166SaveStatusText';
    saveTxt.style.cssText = 'font-weight:700;';
    if (snap.savedTimeText) {
      saveTxt.textContent = '💾 自動保存済み（最終 ' + snap.savedTimeText + ' ｜ 累計 ' + snap.totalRecords + '件の記録）';
    } else {
      saveTxt.textContent = '💾 学習記録はこの端末に自動保存されます';
    }
    var histBtn = document.createElement('button');
    histBtn.type = 'button';
    histBtn.id = 'btnP166OpenHistory';
    histBtn.className = 'btn xs soft';
    histBtn.style.cssText = 'font-size:0.68rem;padding:2px 8px;font-weight:800;';
    histBtn.textContent = '履歴を見る';
    histBtn.addEventListener('click', function () {
      var openHist = document.getElementById('btnOpenHistory') || document.getElementById('btnHdrHistory') || document.getElementById('btnMoreHistory');
      if (openHist) openHist.click();
    });
    saveRow.appendChild(saveTxt);
    saveRow.appendChild(histBtn);
    card.appendChild(saveRow);
  }


  global.EigoFlowKumonRoadmap = {
    P166_MILESTONES: P166_MILESTONES,
    P167_CURRICULUM_BY_GRADE: P167_CURRICULUM_BY_GRADE,
    p166ReadStoreState: p166ReadStoreState,
    p166FormatSavedTime: p166FormatSavedTime,
    p166ReadDomArtCount: p166ReadDomArtCount,
    computeGoalProgressSnapshot: computeGoalProgressSnapshot,
    p167ParseLocalExamDate: p167ParseLocalExamDate,
    p167ReadDomGradeMastery: p167ReadDomGradeMastery,
    computePerfectMasteryPrintPlan: computePerfectMasteryPrintPlan,
    renderGoalProgressAndSaveCard: renderGoalProgressAndSaveCard
  };
})(typeof window !== 'undefined' ? window : globalThis);
