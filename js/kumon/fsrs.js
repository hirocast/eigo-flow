// ============================================================================
// Eigo Flow Phase 104-106: FSRS (Free Spaced Repetition Scheduler - DSR Model)
// Vanilla JS, zero dependencies, 100% localStorage backward compatible.
// Implements ALL 8 Anki / SuperMemo Pillars (A1-A8):
//  - A1: Difficulty (D), Stability (S), Retrievability (R) forgetting curve
//        with Post-lapse Stability preservation & Mean Reversion (no Ease Hell)
//  - A2: Zero-friction automatic 4-grade mapping from accuracy + response time
//  - A3: Unified due-card selection sorted by lowest Retrievability
//  - A4: Leech detection (Lapses >= 3) & ranked rescue queue
//  - A5: Dynamic Desired Retention & Exam-Date Cap (peak retention on exam day)
//  - A6: Deterministic Fuzzing (+/-7%) to prevent review backlog spikes
//  - A7: Sibling Burying (defer same-knowledge sibling cards learned today)
//  - A8: Memory tier summary (Learning/Young/Mature) & Exam-day retention forecast
// ============================================================================
(function (global) {
  'use strict';

  var DAY_MS = 86400000;
  var MIN_D = 1.0;
  var MAX_D = 10.0;
  var DEFAULT_D = 5.0;
  var MIN_S = 0.25;
  var MAX_S = 3650;
  var DEFAULT_RETENTION = 0.90;

  // Initial stability (days) by grade: 1=Again, 2=Hard, 3=Good, 4=Easy
  var INIT_S = { 1: 0.4, 2: 1.2, 3: 3.0, 4: 7.0 };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  // Local YYYY-MM-DD formatter (no UTC toISOString bug)
  function localDateKey(ts) {
    var d = new Date(typeof ts === 'number' ? ts : Date.now());
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  // A5: Parse local YYYY-MM-DD exam date safely into ms timestamp
  function parseExamDateMs(examDateStr) {
    if (!examDateStr || typeof examDateStr !== 'string') return 0;
    var m = examDateStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return 0;
    var dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 9, 0, 0, 0);
    var ms = dt.getTime();
    return isNaN(ms) ? 0 : ms;
  }

  // A5: Dynamic Desired Retention based on days remaining until exam date
  // Normal: 0.90 | <=60d: 0.92 | <=30d: 0.95 | <=14d: 0.96
  function computeDynamicRetention(examDateStr, nowMs) {
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var examMs = typeof examDateStr === 'number' ? examDateStr : parseExamDateMs(examDateStr);
    if (!examMs || examMs <= now) return DEFAULT_RETENTION;
    var daysLeft = (examMs - now) / DAY_MS;
    if (daysLeft <= 14) return 0.96;
    if (daysLeft <= 30) return 0.95;
    if (daysLeft <= 60) return 0.92;
    return DEFAULT_RETENTION;
  }

  // Deterministic hash in [-1, 1] for reproducible +/-7% fuzzing
  function deterministicHashUnit(key, salt) {
    var str = String(key || '') + '|' + String(salt || 0);
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    var norm = ((h >>> 0) % 10001) / 10000; // [0, 1]
    return norm * 2 - 1; // [-1, 1]
  }

  // Power-law forgetting curve (FSRS standard): R(t, S) = (1 + t / (9 * S))^-1
  // When t === S, R === 0.90 exactly.
  function retrievability(card, nowMs) {
    if (!card || !card.s || !card.lastAt) return 0;
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var elapsedDays = Math.max(0, (now - card.lastAt) / DAY_MS);
    var s = Math.max(MIN_S, Number(card.s) || MIN_S);
    return 1 / (1 + elapsedDays / (9 * s));
  }

  // Compute raw interval (days) for a target desired retention DR in (0.70, 0.99)
  function rawIntervalDays(stability, desiredRetention) {
    var dr = clamp(Number(desiredRetention) || DEFAULT_RETENTION, 0.70, 0.99);
    var s = Math.max(MIN_S, Number(stability) || MIN_S);
    return clamp(9 * s * (1 / dr - 1), MIN_S, MAX_S);
  }

  // Apply +/-7% deterministic fuzz when interval >= 2.5 days to spread review load
  function applyFuzz(days, cardKey, reps) {
    if (days < 2.5) return round2(days);
    var factor = 1 + deterministicHashUnit(cardKey, reps) * 0.07;
    return round2(clamp(days * factor, MIN_S, MAX_S));
  }

  // A2: Zero-friction automatic 4-level FSRS grade from accuracy + response time
  // 1=Again (miss), 2=Hard (slow or hint), 3=Good (within std time), 4=Easy (fast <= 50% std)
  function autoGrade(isOk, elapsedMs, stdMs, opts) {
    if (!isOk) return 1;
    var o = opts || {};
    if (o.usedHint) return 2;
    var el = Number(elapsedMs) || 0;
    var std = Number(stdMs) || 0;
    if (el > 0 && std > 0) {
      if (el > std) return 2;
      if (el <= std * 0.5) return 4;
    }
    return 3;
  }

  // Core FSRS DSR state transition
  function review(prevCard, grade, nowMs, opts) {
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var g = clamp(Math.round(Number(grade) || 3), 1, 4);
    var o = opts || {};
    var examMs = typeof o.examDateMs === 'number' ? o.examDateMs : parseExamDateMs(o.examDateStr || '');
    var dr = clamp(
      Number(o.desiredRetention) || (examMs ? computeDynamicRetention(examMs, now) : DEFAULT_RETENTION),
      0.70,
      0.99
    );
    var cardKey = o.cardKey || (prevCard && prevCard.key) || '';
    var useFuzz = o.fuzz !== false;

    var isNew = !prevCard || !prevCard.reps;
    var d, s, reps, lapses;

    if (isNew) {
      s = INIT_S[g];
      d = clamp(DEFAULT_D - 1.15 * (g - 3), MIN_D, MAX_D);
      reps = 1;
      lapses = g === 1 ? 1 : 0;
    } else {
      var prevD = clamp(Number(prevCard.d) || DEFAULT_D, MIN_D, MAX_D);
      var prevS = Math.max(MIN_S, Number(prevCard.s) || MIN_S);
      var r = retrievability(prevCard, now);

      // Difficulty update with mean reversion toward DEFAULT_D (prevents Ease Hell)
      var dTmp = prevD - 0.65 * (g - 3);
      d = clamp(0.08 * DEFAULT_D + 0.92 * dTmp, MIN_D, MAX_D);

      reps = (Number(prevCard.reps) || 0) + 1;
      lapses = Number(prevCard.lapses) || 0;

      if (g === 1) {
        // Post-lapse stability: preserves memory trace instead of resetting to 0
        lapses += 1;
        var postLapse = 1.8 * Math.pow(d, -0.25) * Math.pow(prevS + 1, 0.22) * Math.exp(0.5 * (1 - r));
        s = clamp(Math.min(prevS * 0.45, postLapse), 0.4, MAX_S);
      } else {
        // Recall stability increase
        var gradeMult = g === 2 ? 0.72 : (g === 4 ? 1.35 : 1.0);
        var effForget = Math.max(0.05, 1 - r);
        var sInc = 1 + Math.exp(1.1) * (11 - d) * Math.pow(prevS, -0.22) * (Math.exp(0.95 * effForget) - 1) * gradeMult;
        s = clamp(prevS * Math.max(1.05, sInc), MIN_S, MAX_S);
      }
    }

    var rawDays = g === 1 ? s : rawIntervalDays(s, dr);
    var intervalDays = useFuzz ? applyFuzz(rawDays, cardKey, reps) : round2(rawDays);
    var examCapped = false;

    // A5 / Phase 191: Exam-date cap (min of daysLeft - 3 and daysLeft / 2 so cards refresh before exam)
    if (examMs && examMs > now + DAY_MS) {
      var daysLeftExam = (examMs - now) / DAY_MS;
      var beforeExamCap = daysLeftExam > 3 ? Math.max(1, daysLeftExam - 3) : Math.max(1, daysLeftExam - 1);
      var halfRemainingCap = Math.max(1, daysLeftExam / 2);
      var maxBeforeExamDays = Math.min(beforeExamCap, halfRemainingCap);
      if (intervalDays > maxBeforeExamDays) {
        intervalDays = round2(maxBeforeExamDays);
        examCapped = true;
      }
    }

    var nextDue = Math.round(now + intervalDays * DAY_MS);

    return {
      d: round2(d),
      s: round2(s),
      reps: reps,
      lapses: lapses,
      lastAt: now,
      nextDue: nextDue,
      intervalDays: intervalDays,
      lastGrade: g,
      desiredRetention: dr,
      examCapped: examCapped,
      siblingKey: o.siblingKey || (prevCard && prevCard.siblingKey) || '',
      domain: o.domain || (prevCard && prevCard.domain) || 'general',
      grade: o.grade || (prevCard && prevCard.grade) || '',
      label: o.label || (prevCard && prevCard.label) || ''
    };
  }

  function isDue(card, nowMs, desiredRetention) {
    if (!card || !card.nextDue) return false;
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    if (card.nextDue <= now) return true;
    if (typeof desiredRetention === 'number' && desiredRetention > 0) {
      return retrievability(card, now) < desiredRetention;
    }
    return false;
  }

  // A7: Check if a sibling card sharing the same siblingKey was already studied today
  function isSiblingBuriedToday(fsrsMap, siblingKey, excludeCardKey, nowMs) {
    if (!siblingKey || !fsrsMap || typeof fsrsMap !== 'object') return false;
    var todayStr = localDateKey(nowMs);
    var keys = Object.keys(fsrsMap);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k === excludeCardKey) continue;
      var c = fsrsMap[k];
      if (!c || !c.lastAt || !c.siblingKey) continue;
      if (c.siblingKey === siblingKey && localDateKey(c.lastAt) === todayStr) {
        return true;
      }
    }
    return false;
  }

  // A3 + A7: Select due card keys sorted by lowest Retrievability, deferring buried siblings
  function selectDueCardKeys(fsrsMap, opts) {
    var o = opts || {};
    var now = typeof o.nowMs === 'number' ? o.nowMs : Date.now();
    var dr = Number(o.desiredRetention) || computeDynamicRetention(o.examDateStr || '', now);
    var prefix = o.prefix || '';
    var gradeFilter = o.grade || '';
    var limit = Number(o.limit) || 10;
    var map = fsrsMap && typeof fsrsMap === 'object' ? fsrsMap : {};
    var keys = Object.keys(map);
    var fresh = [];
    var buried = [];
    var seenSiblings = {};

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (prefix && k.indexOf(prefix) !== 0) continue;
      var c = map[k];
      if (!c || !c.reps) continue;
      if (gradeFilter && c.grade && String(c.grade) !== String(gradeFilter)) continue;
      if (!isDue(c, now, dr)) continue;
      var entry = { key: k, card: c, r: retrievability(c, now) };
      var isBuried = c.siblingKey && isSiblingBuriedToday(map, c.siblingKey, k, now);
      if (isBuried) buried.push(entry);
      else fresh.push(entry);
    }

    fresh.sort(function (a, b) { return a.r - b.r; });
    buried.sort(function (a, b) { return a.r - b.r; });

    var out = [];
    var deferredInBatch = [];
    for (var j = 0; j < fresh.length; j++) {
      var sk = fresh[j].card.siblingKey;
      if (sk && seenSiblings[sk]) {
        deferredInBatch.push(fresh[j]);
      } else {
        if (sk) seenSiblings[sk] = true;
        out.push(fresh[j]);
        if (out.length >= limit) return out;
      }
    }
    var rest = deferredInBatch.concat(buried);
    for (var m = 0; m < rest.length && out.length < limit; m++) {
      out.push(rest[m]);
    }
    return out;
  }

  function isLeech(card, threshold) {
    var th = Number(threshold) || 3;
    return !!(card && (Number(card.lapses) || 0) >= th);
  }

  // Phase 216 (#160): Non-destructively merge canonical ks.fsrsMap and legacy ks.fsrsCards
  function mergeFsrsStores(ks) {
    var out = {};
    if (!ks || typeof ks !== 'object') return out;
    var sources = [ks.fsrsCards, ks.fsrsMap];
    for (var s = 0; s < sources.length; s++) {
      var src = sources[s];
      if (!src || typeof src !== 'object') continue;
      var keys = Object.keys(src);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var cand = src[k];
        if (!cand || typeof cand !== 'object') continue;
        var prev = out[k];
        if (!prev) {
          out[k] = cand;
        } else {
          var pl = Number(prev.lapses) || 0;
          var cl = Number(cand.lapses) || 0;
          var pt = Number(prev.lastAt || prev.dueAt || 0);
          var ct = Number(cand.lastAt || cand.dueAt || 0);
          if (cl > pl || (cl === pl && ct >= pt)) out[k] = cand;
        }
      }
    }
    return out;
  }

  // A4: Return ranked list of Leech cards (lapses >= threshold)
  function getLeechCards(fsrsMap, opts) {
    var o = typeof opts === 'number' ? { threshold: opts } : (opts || {});
    var th = Number(o.threshold) || 3;
    var gradeFilter = o.grade || '';
    var prefix = o.prefix || '';
    var map = fsrsMap && typeof fsrsMap === 'object' ? fsrsMap : {};
    var keys = Object.keys(map);
    var out = [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (prefix && k.indexOf(prefix) !== 0) continue;
      var c = map[k];
      if (!isLeech(c, th)) continue;
      if (gradeFilter && c.grade && String(c.grade) !== String(gradeFilter)) continue;
      out.push({ key: k, card: c, lapses: Number(c.lapses) || 0, d: Number(c.d) || DEFAULT_D });
    }
    out.sort(function (a, b) { return (b.lapses - a.lapses) || (b.d - a.d); });
    return out;
  }

  function getMemoryTier(card) {
    if (!card || !card.s) return 'new';
    if (card.s >= 21) return 'mature';
    if (card.s >= 3) return 'young';
    return 'learning';
  }

  // A8: Predict average retrievability on a future date (e.g. exam day) if no further reviews happen
  function predictRetentionAt(fsrsMap, targetDateStrOrMs) {
    var targetMs = typeof targetDateStrOrMs === 'number'
      ? targetDateStrOrMs
      : parseExamDateMs(targetDateStrOrMs);
    if (!targetMs) return 0;
    var map = fsrsMap && typeof fsrsMap === 'object' ? fsrsMap : {};
    var keys = Object.keys(map);
    var count = 0;
    var sumR = 0;
    for (var i = 0; i < keys.length; i++) {
      var c = map[keys[i]];
      if (!c || !c.reps) continue;
      count++;
      sumR += retrievability(c, targetMs);
    }
    return count > 0 ? Math.round((sumR / count) * 100) : 0;
  }

  function summarizeMap(fsrsMap, nowMs, desiredRetention) {
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var dr = Number(desiredRetention) || DEFAULT_RETENTION;
    var map = fsrsMap && typeof fsrsMap === 'object' ? fsrsMap : {};
    var keys = Object.keys(map);
    var total = 0, due = 0, learning = 0, young = 0, mature = 0, leechCount = 0;
    var sumR = 0;
    for (var i = 0; i < keys.length; i++) {
      var c = map[keys[i]];
      if (!c || !c.reps) continue;
      total++;
      var r = retrievability(c, now);
      sumR += r;
      if (isDue(c, now, dr)) due++;
      if (isLeech(c, 3)) leechCount++;
      var tier = getMemoryTier(c);
      if (tier === 'mature') mature++;
      else if (tier === 'young') young++;
      else learning++;
    }
    return {
      total: total,
      due: due,
      learning: learning,
      young: young,
      mature: mature,
      leechCount: leechCount,
      avgRetrievability: total > 0 ? Math.round((sumR / total) * 100) : 0
    };
  }

  function formatIntervalJa(days) {
    var d = Number(days) || 0;
    if (d < 1) return Math.max(1, Math.round(d * 24)) + '時間後';
    if (d < 30) return Math.round(d) + '日後';
    return (Math.round((d / 30) * 10) / 10) + 'ヶ月後';
  }

  global.EigoFlowFSRS = {
    VERSION: '1.2.0',
    DEFAULT_RETENTION: DEFAULT_RETENTION,
    parseExamDateMs: parseExamDateMs,
    computeDynamicRetention: computeDynamicRetention,
    retrievability: retrievability,
    rawIntervalDays: rawIntervalDays,
    applyFuzz: applyFuzz,
    autoGrade: autoGrade,
    review: review,
    reviewCard: review,
    mergeFsrsStores: mergeFsrsStores,
    isDue: isDue,
    isSiblingBuriedToday: isSiblingBuriedToday,
    selectDueCardKeys: selectDueCardKeys,
    isLeech: isLeech,
    getLeechCards: getLeechCards,
    getMemoryTier: getMemoryTier,
    predictRetentionAt: predictRetentionAt,
    summarizeMap: summarizeMap,
    formatIntervalJa: formatIntervalJa
  };
})(typeof window !== 'undefined' ? window : globalThis);
