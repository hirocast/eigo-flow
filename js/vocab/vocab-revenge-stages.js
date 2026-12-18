// 役割: 単語リベンジ（誤答の永続記録・出題キュー・解消）と5段階の単語定着ステージ管理を担当する（Issue #470）
// 公開する関数: window.EigoFlowVocabRevenge (VOCAB_RETENTION_STAGES, getLocalDateKey, getWordStage, getStageMeta, recordVocabMiss, recordVocabHit, getVocabWeakQueue, pickNextVocabStageCat, isCategoryStageMastered, countVocabStages, buildContextBlankPrompt, buildVocabRevengeCard)
(function (global) {
  'use strict';

  var VOCAB_RETENTION_STAGES = [
    { stage: 1, key: 'learn', label: '覚える', badge: '🌱 段階1/5：覚える', desc: '意味と発音を確認（時間無制限）', timed: false, levelHint: 1 },
    { stage: 2, key: 'untimed', label: '時間無制限で確認', badge: '🌿 段階2/5：時間無制限で確認', desc: '落ち着いて英語の形を定着', timed: false, levelHint: 2 },
    { stage: 3, key: 'timed', label: '時間制限で即答', badge: '⚡ 段階3/5：時間制限で即答', desc: '5秒以内にパッと反応する練習', timed: true, timeLimitMs: 5000, levelHint: 3 },
    { stage: 4, key: 'context', label: '文の中で使う', badge: '📝 段階4/5：文の中で使う', desc: '例文穴埋め・スペル組み立てで実践', timed: false, levelHint: 4 },
    { stage: 5, key: 'review', label: '期限復習・完全定着', badge: '👑 段階5/5：期限復習・完全定着', desc: '期間をあけて自力で出せる仕上げ', timed: false, levelHint: 5 }
  ];

  var REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30];

  function getLocalDateKey(nowDate) {
    var d = nowDate instanceof Date ? nowDate : new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function normWordKey(wordObj) {
    var raw = typeof wordObj === 'string' ? wordObj : (wordObj && wordObj.en ? wordObj.en : '');
    return String(raw || '').trim().toLowerCase();
  }

  function normGrade(wordObj, meta) {
    var g = (meta && meta.grade) || (wordObj && wordObj.grade) || '3';
    g = String(g).replace(/[^345]/g, '');
    return g || '3';
  }

  function ensureMaps(ks) {
    if (!ks || typeof ks !== 'object') return false;
    if (!ks.vocabWeak || typeof ks.vocabWeak !== 'object') ks.vocabWeak = {};
    if (!ks.vocabStages || typeof ks.vocabStages !== 'object') ks.vocabStages = {};
    if (!ks.kotobaMastery || typeof ks.kotobaMastery !== 'object') ks.kotobaMastery = {};
    return true;
  }

  function getFixedTodayMap(ks, nowDate) {
    var today = getLocalDateKey(nowDate);
    if (!ks || !ks.vocabRevengeFixedToday || ks.vocabRevengeFixedToday.date !== today) return {};
    return ks.vocabRevengeFixedToday.ids && typeof ks.vocabRevengeFixedToday.ids === 'object'
      ? ks.vocabRevengeFixedToday.ids
      : {};
  }

  function markFixedToday(ks, key, nowDate) {
    var today = getLocalDateKey(nowDate);
    if (!ks.vocabRevengeFixedToday || ks.vocabRevengeFixedToday.date !== today) {
      ks.vocabRevengeFixedToday = { date: today, ids: {} };
    }
    if (!ks.vocabRevengeFixedToday.ids || typeof ks.vocabRevengeFixedToday.ids !== 'object') {
      ks.vocabRevengeFixedToday.ids = {};
    }
    ks.vocabRevengeFixedToday.ids[key] = true;
  }

  function getWordStage(ks, wordObj) {
    var key = normWordKey(wordObj);
    if (!key || !ks || typeof ks !== 'object') return 1;
    var rec = ks.vocabStages && ks.vocabStages[key];
    if (rec && typeof rec === 'object' && Number(rec.stage) >= 1) {
      return Math.max(1, Math.min(5, Math.floor(Number(rec.stage))));
    }
    var g = normGrade(wordObj, null);
    var km = ks.kotobaMastery || {};
    var legacy = Number(km[g + ':' + key] || km['g' + g + ':' + key] || km[key]) || 0;
    if (legacy >= 5) return 5;
    if (legacy >= 4) return 4;
    if (legacy >= 3) return 3;
    if (legacy >= 2) return 2;
    return 1;
  }

  function getStageMeta(stage) {
    var s = Math.max(1, Math.min(5, Math.floor(Number(stage) || 1)));
    return VOCAB_RETENTION_STAGES[s - 1];
  }

  function recordVocabMiss(ks, wordObj, meta) {
    if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) return null;
    if (!ensureMaps(ks)) return null;
    var key = normWordKey(wordObj);
    if (!key) return null;
    var m = meta || {};
    var g = normGrade(wordObj, m);
    var nowMs = Number(m.nowMs) || Date.now();
    var prevWeak = ks.vocabWeak[key] && typeof ks.vocabWeak[key] === 'object' ? ks.vocabWeak[key] : null;
    var curStage = getWordStage(ks, wordObj);
    var nextStage = Math.max(1, curStage > 2 ? curStage - 1 : 1);

    ks.vocabWeak[key] = {
      en: String((wordObj && wordObj.en) || (prevWeak && prevWeak.en) || key).trim(),
      ja: String((wordObj && wordObj.ja) || (prevWeak && prevWeak.ja) || '').trim(),
      grade: g,
      catId: String(m.catId || (wordObj && wordObj.catId) || (prevWeak && prevWeak.catId) || ''),
      ex: String((wordObj && (wordObj.ex || wordObj.example || wordObj.sentence)) || (prevWeak && prevWeak.ex) || '').trim(),
      count: (prevWeak ? (Number(prevWeak.count) || 0) : 0) + 1,
      lastMissedAt: nowMs,
      stage: nextStage
    };

    var prevSt = ks.vocabStages[key] && typeof ks.vocabStages[key] === 'object' ? ks.vocabStages[key] : {};
    ks.vocabStages[key] = {
      en: ks.vocabWeak[key].en,
      ja: ks.vocabWeak[key].ja,
      grade: g,
      stage: nextStage,
      hits: Number(prevSt.hits) || 0,
      misses: (Number(prevSt.misses) || 0) + 1,
      reviewStep: 0,
      lastSeenAt: nowMs,
      nextReviewAt: nowMs
    };

    var today = getLocalDateKey(new Date(nowMs));
    if (ks.vocabRevengeFixedToday && ks.vocabRevengeFixedToday.date === today && ks.vocabRevengeFixedToday.ids) {
      delete ks.vocabRevengeFixedToday.ids[key];
    }
    return ks.vocabWeak[key];
  }

  function recordVocabHit(ks, wordObj, meta) {
    if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) return null;
    if (!ensureMaps(ks)) return null;
    var key = normWordKey(wordObj);
    if (!key) return null;
    var m = meta || {};
    var g = normGrade(wordObj, m);
    var nowMs = Number(m.nowMs) || Date.now();
    var prevSt = ks.vocabStages[key] && typeof ks.vocabStages[key] === 'object' ? ks.vocabStages[key] : {};
    var prevStage = prevSt.stage ? Math.max(1, Math.min(5, Math.floor(Number(prevSt.stage)))) : getWordStage(ks, wordObj);
    var lv = Number(m.level) || 1;
    var elapsedMs = Number(m.elapsedMs) || 0;
    var isFastTimed = !!(m.timed && (elapsedMs <= 0 || elapsedMs <= 5000));
    var isContext = !!(m.inContext || lv >= 4);
    var isReview = !!(m.isReview || lv >= 5 || (prevStage >= 4 && prevSt.nextReviewAt && nowMs >= prevSt.nextReviewAt));

    var nextStage = prevStage;
    if (m.isFirstTry !== false) {
      if (isReview && prevStage >= 4) nextStage = 5;
      else if (isContext && prevStage >= 3) nextStage = Math.min(5, Math.max(4, prevStage + 1));
      else if ((isFastTimed || lv >= 3) && prevStage >= 2) nextStage = Math.min(5, Math.max(3, prevStage + 1));
      else if (lv >= 2 && prevStage >= 1) nextStage = Math.min(5, Math.max(2, prevStage + 1));
      else nextStage = Math.min(5, prevStage + 1);
    }

    var reviewStep = Number(prevSt.reviewStep) || 0;
    if (nextStage >= 5) reviewStep = Math.min(REVIEW_INTERVAL_DAYS.length - 1, reviewStep + 1);
    var waitDays = REVIEW_INTERVAL_DAYS[Math.min(REVIEW_INTERVAL_DAYS.length - 1, Math.max(0, nextStage - 1 + reviewStep))];
    var nextReviewAt = nowMs + waitDays * 86400000;

    ks.vocabStages[key] = {
      en: String((wordObj && wordObj.en) || prevSt.en || key).trim(),
      ja: String((wordObj && wordObj.ja) || prevSt.ja || '').trim(),
      grade: g,
      stage: nextStage,
      hits: (Number(prevSt.hits) || 0) + 1,
      misses: Number(prevSt.misses) || 0,
      reviewStep: reviewStep,
      lastSeenAt: nowMs,
      nextReviewAt: nextReviewAt
    };

    var kmKey = g + ':' + key;
    var prevKm = Number(ks.kotobaMastery[kmKey]) || 0;
    ks.kotobaMastery[kmKey] = Math.max(prevKm, nextStage);

    if (m.isFirstTry !== false && ks.vocabWeak && ks.vocabWeak[key]) {
      var curCnt = Number(ks.vocabWeak[key].count) || 1;
      var rem = m.isRevenge ? 0 : (curCnt - 1);
      if (rem <= 0) {
        delete ks.vocabWeak[key];
        markFixedToday(ks, key, new Date(nowMs));
      } else {
        ks.vocabWeak[key].count = rem;
        ks.vocabWeak[key].stage = nextStage;
      }
    }
    return { prevStage: prevStage, nextStage: nextStage, stageMeta: getStageMeta(nextStage) };
  }

  function getVocabWeakQueue(ks, grade, opts) {
    var g = String(grade || '3').replace(/[^345]/g, '') || '3';
    var o = opts || {};
    var batchSize = Math.max(1, Number(o.batchSize) || 6);
    var weakMap = (ks && ks.vocabWeak && typeof ks.vocabWeak === 'object') ? ks.vocabWeak : {};
    var fixedToday = getFixedTodayMap(ks, o.nowDate);
    var all = [];
    Object.keys(weakMap).forEach(function (k) {
      var rec = weakMap[k];
      if (!rec || typeof rec !== 'object' || !(Number(rec.count) > 0)) return;
      if (fixedToday[k]) return;
      if (o.grade !== 'all' && String(rec.grade || '3') !== g) return;
      if (!rec.en || !rec.ja) return;
      all.push({
        en: rec.en,
        ja: rec.ja,
        grade: String(rec.grade || g),
        catId: rec.catId || '',
        ex: rec.ex || '',
        _weakCount: Number(rec.count) || 1,
        _lastMissedAt: Number(rec.lastMissedAt) || 0,
        _stage: getWordStage(ks, rec)
      });
    });
    all.sort(function (a, b) {
      if (b._weakCount !== a._weakCount) return b._weakCount - a._weakCount;
      return a._lastMissedAt - b._lastMissedAt;
    });
    var slice = all.slice(0, batchSize);
    return { queue: slice, sheetCount: slice.length, totalWeakCount: all.length };
  }

  function pickNextVocabStageCat(ks, cats) {
    if (!Array.isArray(cats) || !cats.length) return null;
    var clr = (ks && ks.kfCleared && typeof ks.kfCleared === 'object') ? ks.kfCleared : {};
    for (var lv = 1; lv <= 5; lv++) {
      for (var i = 0; i < cats.length; i++) {
        var c = cats[i];
        if (c && c.id && !clr[c.id + '_lv' + lv]) {
          return { cat: c, level: lv, stageMeta: getStageMeta(lv) };
        }
      }
    }
    return { cat: cats[0], level: 5, stageMeta: getStageMeta(5) };
  }

  function isCategoryStageMastered(ks, cat) {
    if (!ks || !cat || !cat.id) return false;
    var clr = ks.kfCleared || {};
    return !!(clr[cat.id + '_lv3'] || clr[cat.id + '_lv4'] || clr[cat.id + '_lv5']);
  }

  function countVocabStages(ks, grade, nowMs) {
    var g = String(grade || '3').replace(/[^345]/g, '') || '3';
    var now = Number(nowMs) || Date.now();
    var out = { stage1: 0, stage2: 0, stage3: 0, stage4: 0, stage5: 0, totalTracked: 0, confirmedCount: 0, dueReviewCount: 0, weakCount: 0 };
    var stages = (ks && ks.vocabStages && typeof ks.vocabStages === 'object') ? ks.vocabStages : {};
    var weakMap = (ks && ks.vocabWeak && typeof ks.vocabWeak === 'object') ? ks.vocabWeak : {};
    Object.keys(stages).forEach(function (k) {
      var rec = stages[k];
      if (!rec || typeof rec !== 'object') return;
      if (String(rec.grade || '3') !== g) return;
      var st = Math.max(1, Math.min(5, Math.floor(Number(rec.stage) || 1)));
      out['stage' + st]++;
      out.totalTracked++;
      var isWeak = !!(weakMap[k] && Number(weakMap[k].count) > 0);
      if (isWeak) out.weakCount++;
      else if (st >= 3) out.confirmedCount++;
      if (st >= 4 && Number(rec.nextReviewAt) > 0 && now >= Number(rec.nextReviewAt)) {
        out.dueReviewCount++;
      }
    });
    return out;
  }

  function buildContextBlankPrompt(wordObj) {
    if (!wordObj || !wordObj.en) return '';
    var ex = String(wordObj.ex || wordObj.example || wordObj.sentence || '').trim();
    if (!ex) return '';
    var en = String(wordObj.en).trim();
    var esc = en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('\\b' + esc + '[a-z]*\\b', 'i');
    if (re.test(ex)) return ex.replace(re, '____');
    return ex;
  }

  function buildVocabRevengeCard(ks, grade, opts) {
    var g = String(grade || '3').replace(/[^345]/g, '') || '3';
    var info = getVocabWeakQueue(ks, g, opts);
    if (!info.sheetCount) return null;
    var o = opts || {};
    return {
      isRevenge: true,
      isVocabRevenge: true,
      badge: '🔥 ' + g + '級 単語リベンジ ' + info.sheetCount + '語（苦手の残り全体 ' + info.totalWeakCount + '語）',
      urgent: true,
      title: '🔥 ' + g + '級 まちがえた単語だけ集中リベンジ（' + info.sheetCount + '語）',
      desc: '単語ステージでまちがえた語から' + info.sheetCount + '語を出題。覚える→即答→文で使うの順で定着させよう！',
      cta: '単語リベンジ（' + info.sheetCount + '語）をはじめる',
      run: typeof o.run === 'function' ? o.run : function () {}
    };
  }

  var SPELL_DOJO_STAGE = 5;
  var PASS_LINE_COVERAGE_PCT = 65;
  var VOCAB_RETURN_MIN_MINUTES = 5;
  var VOCAB_RETURN_MAX_MINUTES = 10;

  // #644: High-efficiency level mix — emphasize Lv.1-2 (75%) until pass line, then shift to Lv.3-5 (60%) for full score
  function computeLevelMixProfile(coveragePct) {
    var pct = Math.max(0, Math.min(100, Number(coveragePct) || 0));
    if (pct < PASS_LINE_COVERAGE_PCT) {
      return {
        phase: 'pass_fast',
        label: '合格点最速モード（Lv.1〜2重点）',
        lv12Ratio: 0.75,
        lv35Ratio: 0.25,
        coveragePct: pct,
        passLinePct: PASS_LINE_COVERAGE_PCT
      };
    }
    return {
      phase: 'mastery',
      label: '満点仕上げモード（Lv.3〜5強化）',
      lv12Ratio: 0.40,
      lv35Ratio: 0.60,
      coveragePct: pct,
      passLinePct: PASS_LINE_COVERAGE_PCT
    };
  }

  // #665: Return to vocab learning after 5-10 minutes of non-vocab study (or 2+ consecutive non-vocab sheets)
  function shouldReturnToVocab(elapsedNonVocabMin, consecutiveNonVocabSheets) {
    var mins = Math.max(0, Number(elapsedNonVocabMin) || 0);
    var sheets = Math.max(0, Math.floor(Number(consecutiveNonVocabSheets) || 0));
    if (mins >= VOCAB_RETURN_MAX_MINUTES) {
      return { returnToVocab: true, reason: 'time_max', message: '他の学習が' + Math.round(mins) + '分続いたため単語学習へ戻ります' };
    }
    if (mins >= VOCAB_RETURN_MIN_MINUTES || sheets >= 2) {
      return { returnToVocab: true, reason: mins >= VOCAB_RETURN_MIN_MINUTES ? 'time_min' : 'sheet_streak', message: '5〜10分リズム：単語学習をはさんで記憶を定着します' };
    }
    return { returnToVocab: false, reason: 'continue', message: '' };
  }

  // #645: Canonical study priority policy (fastest path to pass line -> mastery/full score)
  var STUDY_PRIORITY_POLICY = {
    title: '合格点最速 → 満点仕上げ',
    summary: 'まずは得点に直結する単語Lv.1〜2と短い文法を重点配分し、合格ライン到達後にスペル・英作文を強化します。',
    steps: [
      { step: 1, key: 'vocab_lv12', label: '単語Lv.1〜2を高速回転（意味が分かる状態を作る）' },
      { step: 2, key: 'grammar_short', label: '文法を短い解説で理解（「なぜそうなるか」を掴む）' },
      { step: 3, key: 'exam_use', label: '問題・長文・リスニングで単語と文法を使う' },
      { step: 4, key: 'revenge', label: '苦手リベンジで間違えた単語・問題を潰す' },
      { step: 5, key: 'mastery_heavy', label: '合格ライン到達後にスペル・英作文（Lv.5）を増やす' }
    ]
  };

  function getStudyPrioritySteps(coveragePct) {
    var mix = computeLevelMixProfile(coveragePct);
    var activeStep = mix.phase === 'pass_fast' ? 1 : 5;
    return {
      phase: mix.phase,
      title: STUDY_PRIORITY_POLICY.title,
      summary: mix.label + '：' + STUDY_PRIORITY_POLICY.summary,
      activeStep: activeStep,
      lv12Ratio: mix.lv12Ratio,
      lv35Ratio: mix.lv35Ratio,
      steps: STUDY_PRIORITY_POLICY.steps.map(function (st) {
        return { step: st.step, key: st.key, label: st.label, isCurrent: st.step === activeStep };
      })
    };
  }

  global.EigoFlowVocabRevenge = {
    VOCAB_RETENTION_STAGES: VOCAB_RETENTION_STAGES,
    SPELL_DOJO_STAGE: SPELL_DOJO_STAGE,
    PASS_LINE_COVERAGE_PCT: PASS_LINE_COVERAGE_PCT,
    VOCAB_RETURN_MIN_MINUTES: VOCAB_RETURN_MIN_MINUTES,
    VOCAB_RETURN_MAX_MINUTES: VOCAB_RETURN_MAX_MINUTES,
    STUDY_PRIORITY_POLICY: STUDY_PRIORITY_POLICY,
    getStudyPrioritySteps: getStudyPrioritySteps,
    computeLevelMixProfile: computeLevelMixProfile,
    shouldReturnToVocab: shouldReturnToVocab,
    getLocalDateKey: getLocalDateKey,
    getWordStage: getWordStage,
    getStageMeta: getStageMeta,
    recordVocabMiss: recordVocabMiss,
    recordVocabHit: recordVocabHit,
    getVocabWeakQueue: getVocabWeakQueue,
    pickNextVocabStageCat: pickNextVocabStageCat,
    isCategoryStageMastered: isCategoryStageMastered,
    countVocabStages: countVocabStages,
    buildContextBlankPrompt: buildContextBlankPrompt,
    buildVocabRevengeCard: buildVocabRevengeCard
  };
})(window);
