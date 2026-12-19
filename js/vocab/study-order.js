// Eigo Flow — Phase 143 + Phase 147 + Phase 148: Role-Fixed Optimal 5-Print Study Sequence
// Vanilla JS standalone module: 100% offline-safe, silent-mode aware, localStorage backward-compatible.
(function (global) {
  'use strict';

  var _h = (global.EigoFlowKumonPromotion && global.EigoFlowKumonPromotion._helpers) || {};
  function p139GetDayIndex() {
    if (typeof _h.getDayIndex === 'function') return _h.getDayIndex();
    try { var d = new Date(); return d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate(); } catch (_) { return 0; }
  }
  function p139IsDoneToday(id) { return typeof _h.isDoneToday === 'function' ? _h.isDoneToday(id) : false; }
  function p139MarkDoneToday(id) { if (typeof _h.markDoneToday === 'function') _h.markDoneToday(id); }
  function p139LoadWeaknessLog() { return typeof _h.loadWeaknessLog === 'function' ? _h.loadWeaknessLog() : []; }
  function analyzeWeaknessForCoreLogic() {
    return (global.EigoFlowCoreLogicNav && typeof global.EigoFlowCoreLogicNav.analyzeWeaknessForCoreLogic === 'function')
      ? global.EigoFlowCoreLogicNav.analyzeWeaknessForCoreLogic()
      : null;
  }
  function buildCoreLogicAutoCard(ctx, reasonText, priority) {
    return (global.EigoFlowCoreLogicNav && typeof global.EigoFlowCoreLogicNav.buildCoreLogicAutoCard === 'function')
      ? global.EigoFlowCoreLogicNav.buildCoreLogicAutoCard(ctx, reasonText, priority)
      : null;
  }
  function openCoreLogicGuide(ctx) {
    return (global.EigoFlowCoreLogicNav && typeof global.EigoFlowCoreLogicNav.openCoreLogicGuide === 'function')
      ? global.EigoFlowCoreLogicNav.openCoreLogicGuide(ctx)
      : false;
  }
  function p148LoadSpeakingState() {
    return (global.EigoFlowPhase148 && typeof global.EigoFlowPhase148.loadSpeakingState === 'function')
      ? global.EigoFlowPhase148.loadSpeakingState()
      : { mastered: {}, attempts: 0, lastGrade: '5' };
  }
  function openInstantSpeakingModal(ctx, initialGrade) {
    if (global.EigoFlowPhase148 && typeof global.EigoFlowPhase148.openInstantSpeakingModal === 'function') {
      return global.EigoFlowPhase148.openInstantSpeakingModal(ctx, initialGrade);
    }
  }
  // ============================================================================
  // Phase 143 + Phase 147 + Phase 148: Role-Fixed Optimal 5-Print Study Sequence
  // ============================================================================
  var G3_STAGE_ORDER = ['g3vocab', 'vocab', 'order', 'reading', 'listening', 'careless', 'spell'];
  var G54_STAGE_ORDER = ['gvocab', 'vocab', 'order', 'reading', 'listening'];
  var FOUNDATION_WEAK_RE = /(三単現|過去形|be動詞|一般動詞|前置詞|代名詞|基本語順|文頭|ピリオド|小文字)/;
  var EIKEN_EXAM_DATE = '2027-01-15';
  // Badge print number must match the CTA prefix, which app.js derives
  // from actual daily progress (nextNum = done + 1). Hardcoding the slot
  // number (1-5) diverges once done >= 5 or a card is shown out of slot.
  function p143BadgePrintNum(done) {
    return Math.max(0, Number(done) || 0) + 1;
  }
  var EXAM_COUNTDOWN_BOOST_DAYS = 35;

  function getDaysUntilEikenExam(nowDate, examDateStr) {
    var targetStr = String(examDateStr || EIKEN_EXAM_DATE).trim();
    var m = targetStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return 999;
    var base = nowDate instanceof Date ? nowDate : (nowDate ? new Date(nowDate) : new Date());
    if (isNaN(base.getTime())) return 999;
    var todayMid = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    var targetMid = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Math.ceil((targetMid.getTime() - todayMid.getTime()) / 86400000);
  }

  function pickCountdownBoostDomain(domains, tg, silent, dayIdx, nowDate, examDateStr) {
    if (String(tg || '3') !== '3') return null;
    var daysLeft = getDaysUntilEikenExam(nowDate, examDateStr);
    if (daysLeft < 0 || daysLeft > EXAM_COUNTDOWN_BOOST_DAYS) return null;
    var mod = ((Number(dayIdx) || 0) % 4 + 4) % 4;
    var targetId = (mod === 2) ? 'careless' : (mod === 3 ? 'spell' : null);
    if (!targetId) return null;
    if (p139IsDoneToday('p147_boost_' + targetId)) return null;
    var list = Array.isArray(domains) ? domains : [];
    for (var i = 0; i < list.length; i++) {
      var dom = list[i];
      if (!dom || dom.id !== targetId) continue;
      if (dom.done >= dom.total) return null;
      if (silent && dom.needsAudio) return null;
      if ((dom.done / Math.max(1, dom.total)) >= 0.85) return null;
      return { domain: dom, daysLeft: daysLeft };
    }
    return null;
  }

  function p143BuildStudyCtx(ctx) {
    function el(tag, attrs) {
      var node = document.createElement(tag);
      if (attrs && typeof attrs === 'object') {
        Object.keys(attrs).forEach(function (k) {
          var v = attrs[k];
          if (v === null || v === undefined || v === false) return;
          if (k === 'class') node.className = String(v);
          else if (k === 'style') node.style.cssText = String(v);
          else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
          else node.setAttribute(k, String(v));
        });
      }
      for (var i = 2; i < arguments.length; i++) {
        var ch = arguments[i];
        if (ch === null || ch === undefined || ch === false) continue;
        if (typeof ch === 'string' || typeof ch === 'number') node.appendChild(document.createTextNode(String(ch)));
        else if (ch && ch.nodeType) node.appendChild(ch);
      }
      return node;
    }
    var kmStateFn = function () { return (ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : {}) || {}; };
    var saveDataFn = function () { if (ctx && typeof ctx.saveData === 'function') ctx.saveData(); };
    var soundAllowed = function () { return !(ctx && ctx.silent); };
    var speakNow = function (text, rate) {
      try {
        if (!soundAllowed() || typeof speechSynthesis === 'undefined') return;
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(String(text || ''));
        u.lang = 'en-US';
        u.rate = Number(rate) || 1.0;
        speechSynthesis.speak(u);
      } catch (_) {}
    };
    var p104RecordFsrs = function (cardId, isOk, elapsedMs, targetMs, meta) {
      try {
        var fsrs = global.EigoFlowFSRS;
        if (!fsrs || typeof fsrs.reviewCard !== 'function') return;
        var ks = kmStateFn();
        if (!ks.fsrsCards) ks.fsrsCards = {};
        var prev = ks.fsrsCards[cardId] || null;
        var rating = isOk ? ((elapsedMs && targetMs && elapsedMs <= targetMs) ? 4 : 3) : 1;
        ks.fsrsCards[cardId] = Object.assign({}, prev, fsrs.reviewCard(prev, rating), meta || {});
      } catch (_) {}
    };
    return {
      el: el,
      $: function (id) { return (typeof document !== 'undefined' ? document.getElementById(id) : null); },
      sfx: { tap: function () {}, ok: function () {}, nudge: function () {}, ng: function () {} },
      toast: function () {},
      soundAllowed: soundAllowed,
      speakNow: speakNow,
      kmState: kmStateFn,
      saveData: saveDataFn,
      p104RecordFsrs: p104RecordFsrs,
      actions: (ctx && ctx.actions) ? ctx.actions : null,
      p102OpenPronLabModal: null,
      p102DetectConnectedSpeech: null,
      p109BuildWordEpisodeBox: null,
      EIKEN_EXAM_DATA: null
    };
  }

  var PRACTICE_ROT_STORAGE_KEY = 'eigo_flow_practice_domain_rot_v1';

  function p316LoadPracticeRotState(tg) {
    var gradeKey = String(tg || '3');
    try {
      if (typeof localStorage === 'undefined') return { lastDomainId: '', count: 0 };
      var raw = localStorage.getItem(PRACTICE_ROT_STORAGE_KEY);
      if (!raw) return { lastDomainId: '', count: 0 };
      var parsed = JSON.parse(raw);
      var entry = parsed && typeof parsed === 'object' ? parsed[gradeKey] : null;
      if (!entry || typeof entry !== 'object') return { lastDomainId: '', count: 0 };
      return {
        lastDomainId: typeof entry.lastDomainId === 'string' ? entry.lastDomainId : '',
        count: Math.max(0, Number(entry.count) || 0)
      };
    } catch (_) {
      return { lastDomainId: '', count: 0 };
    }
  }

  function p316RecordPracticeDomainRun(tg, domainId) {
    if (!domainId) return;
    var gradeKey = String(tg || '3');
    try {
      if (typeof localStorage === 'undefined') return;
      var parsed = {};
      var raw = localStorage.getItem(PRACTICE_ROT_STORAGE_KEY);
      if (raw) {
        var prevAll = JSON.parse(raw);
        if (prevAll && typeof prevAll === 'object') parsed = prevAll;
      }
      var prev = (parsed[gradeKey] && typeof parsed[gradeKey] === 'object') ? parsed[gradeKey] : {};
      parsed[gradeKey] = {
        lastDomainId: String(domainId),
        count: Math.max(0, Number(prev.count) || 0) + 1
      };
      localStorage.setItem(PRACTICE_ROT_STORAGE_KEY, JSON.stringify(parsed));
    } catch (_) {}
  }

  function pickNextDomain(domains, tg, silent, opts) {
    var list = Array.isArray(domains) ? domains : [];
    var order = String(tg || '3') === '3' ? G3_STAGE_ORDER : G54_STAGE_ORDER;
    var o = (opts && typeof opts === 'object') ? opts : null;
    var eligible = list.filter(function (dom) {
      if (!dom || dom.done >= dom.total) return false;
      if (silent && dom.needsAudio) return false;
      if (dom.id === 'writing' || dom.id === 'interview') return false;
      return true;
    });
    if (!eligible.length) return null;

    var rotState = p316LoadPracticeRotState(tg);
    var lastDomainId = (o && typeof o.lastDomainId === 'string') ? o.lastDomainId : rotState.lastDomainId;
    var hasExplicitRot = !!(o && typeof o.rotationIndex === 'number' && Number.isFinite(o.rotationIndex));
    var cycleIdx = (o && typeof o.cycle === 'number' && Number.isFinite(o.cycle)) ? Math.max(0, Math.floor(o.cycle)) : 0;
    var rotIndex = hasExplicitRot ? Math.max(0, Math.floor(o.rotationIndex)) : Math.max(rotState.count, cycleIdx);

    var under85 = [];
    for (var i = 0; i < order.length; i++) {
      var id = order[i];
      for (var j = 0; j < eligible.length; j++) {
        var d = eligible[j];
        if (d.id === id && (d.done / Math.max(1, d.total)) < 0.85) {
          under85.push(d);
        }
      }
    }
    if (under85.length) {
      var pickIdx = rotIndex % under85.length;
      if (under85.length > 1 && lastDomainId && under85[pickIdx].id === lastDomainId) {
        pickIdx = (pickIdx + 1) % under85.length;
      }
      return under85[pickIdx];
    }

    eligible.sort(function (a, b) {
      return (a.done / Math.max(1, a.total)) - (b.done / Math.max(1, b.total));
    });
    if (eligible.length > 1 && lastDomainId && eligible[0].id === lastDomainId) {
      return eligible[1];
    }
    return eligible[0];
  }

  function hasFoundationGapForG3(ctx) {
    if (!ctx || String(ctx.tg || '3') !== '3') return false;
    var pcts = ctx.gradeMasteryPct || null;
    if (pcts) {
      var g4Pct = Number(pcts['4'] || 0);
      var g5Pct = Number(pcts['5'] || 0);
      if (g4Pct >= 15 || g5Pct >= 15) return false;
    } else if (typeof ctx.getKmState === 'function') {
      var ks = ctx.getKmState() || {};
      var sm = ks.eikenSolved || {};
      var g45Solved = Object.keys(sm).filter(function (k) { return /^e[vorlw][45]_/.test(k) && sm[k] > 0; }).length;
      if (g45Solved >= 20) return false;
    } else {
      return false;
    }
    var log = p139LoadWeaknessLog();
    if (!log || log.length < 2) return false;
    var hits = 0;
    for (var i = 0; i < log.length; i++) {
      var it = log[i];
      if (!it) continue;
      if (FOUNDATION_WEAK_RE.test(String(it.category || '') + ' ' + String(it.detail || ''))) hits += 1;
    }
    return hits >= 2;
  }

  function isOutputDoneToday() {
    return p139IsDoneToday('p143_output_done')
      || p139IsDoneToday('writing_bridge_g3')
      || p139IsDoneToday('eiken3_writing_auto')
      || p139IsDoneToday('interview_bridge_g3')
      || p139IsDoneToday('eiken3_interview_auto');
  }

  function p143BuildWarmupCard(ctx, tg, done, dayIdx) {
    var suite = global.EigoFlowStudySuite;
    if (!suite) return null;
    var cycle = Math.floor(Math.max(0, Number(done) || 0) / 5);
    var preferMikan = (((Number(dayIdx) || 0) + cycle) % 2 === 0);
    var order = preferMikan ? ['mikan', 's11'] : ['s11', 'mikan'];
    var makeMikanCard = function () {
      return {
        id: 'mikan_time_attack',
        slotRole: 'warmup',
        priority: 60,
        urgent: false,
        badge: '🔥 ' + p143BadgePrintNum(done) + '枚目・ウォームアップ（3秒4択タイムアタック）',
        title: '英検' + tg + '級 3秒4択タイムアタック（10語・ウォームアップ）',
        desc: '英単語を見て3秒以内に正しい意味を4択で即答（全10語・声なしOK）。まずは1〜2分で頭を英語モードに切り替えてから本題へ進みます。',
        cta: '3秒4択タイムアタック（10語）をはじめる',
        run: function () {
          p139MarkDoneToday('mikan_time_attack');
          if (cycle > 0) p139MarkDoneToday('mikan_time_attack_c' + cycle);
          p139MarkDoneToday('p143_warmup_done');
          suite.openMikanTimeAttackModal(p143BuildStudyCtx(ctx), tg);
        }
      };
    };
    var makeS11Card = function () {
      return {
        id: 's11_rapid_vocab',
        slotRole: 'warmup',
        priority: 60,
        urgent: false,
        badge: '⚡ ' + p143BadgePrintNum(done) + '枚目・ウォームアップ（落下4択×Kotoba単語）',
        title: '英検' + tg + '級 落下4択×段階スペル単語（10語）',
        desc: '4択は落下スピードで直感判定、書けるべき重要語だけ無制限タイピングへ昇格します。',
        cta: '単語ゲーム（10語）をはじめる',
        run: function () {
          p139MarkDoneToday('s11_rapid_vocab');
          if (cycle > 0) p139MarkDoneToday('s11_rapid_vocab_c' + cycle);
          p139MarkDoneToday('p143_warmup_done');
          suite.openRapidVocabModal(p143BuildStudyCtx(ctx), tg);
        }
      };
    };
    for (var i = 0; i < order.length; i++) {
      var kind = order[i];
      var mikanKey = cycle > 0 ? ('mikan_time_attack_c' + cycle) : 'mikan_time_attack';
      var s11Key = cycle > 0 ? ('s11_rapid_vocab_c' + cycle) : 's11_rapid_vocab';
      if (kind === 'mikan' && typeof suite.openMikanTimeAttackModal === 'function' && !p139IsDoneToday(mikanKey)) {
        return makeMikanCard();
      }
      if (kind === 's11' && typeof suite.openRapidVocabModal === 'function' && !p139IsDoneToday(s11Key)) {
        return makeS11Card();
      }
    }
    if (cycle > 0) {
      for (var j = 0; j < order.length; j++) {
        if (order[j] === 'mikan' && typeof suite.openMikanTimeAttackModal === 'function') return makeMikanCard();
        if (order[j] === 's11' && typeof suite.openRapidVocabModal === 'function') return makeS11Card();
      }
    }
    return null;
  }

  function p143BuildCoreInputCard(ctx, tg, done, dayIdx) {
    if (!p139IsDoneToday('weakness_core_logic')) {
      var analysis = analyzeWeaknessForCoreLogic();
      if (analysis.shouldTrigger) {
        return {
          id: 'weakness_core_logic',
          slotRole: 'core_input',
          priority: 64,
          urgent: true,
          badge: '🧠 ' + p143BadgePrintNum(done) + '枚目・核のインプット（弱点連動：' + analysis.topCategory + ' ×' + analysis.topCount + '件）',
          title: '弱点克服：文法イメージ復習（1分）',
          desc: '最近の誤答ログで「' + analysis.topCategory + '」のつまずきがたまっています。丸暗記をやめて核のイメージを整理しよう！',
          cta: '弱点「' + analysis.topCategory + '」をイメージ復習',
          run: function () {
            p139MarkDoneToday('weakness_core_logic');
            openCoreLogicGuide(ctx);
          }
        };
      }
    }

    if (hasFoundationGapForG3(ctx) && !p139IsDoneToday('p143_foundation_g4') && ctx.actions && typeof ctx.actions.openPatternDrill === 'function') {
      return {
        id: 'p143_foundation_g4',
        slotRole: 'core_input',
        priority: 61,
        urgent: false,
        badge: '🧱 ' + p143BadgePrintNum(done) + '枚目・基礎リカバリー（4級重要文法の穴を1分で補強）',
        title: '基礎1分チェック：英検4級 5連変換パターンドリル',
        desc: '3級の誤答ログに基礎文法ミスが見られます。土台を1分だけ整えると3級の長文・英作文が一気に安定します。',
        cta: '4級の基礎パターンを1分チェック',
        run: function () {
          p139MarkDoneToday('p143_foundation_g4');
          ctx.actions.openPatternDrill('4');
        }
      };
    }

    if ((dayIdx % 3 === 2) && !p139IsDoneToday('core_logic_auto')) {
      var clCard = buildCoreLogicAutoCard(ctx, done, 'core_logic_auto', 56);
      clCard.slotRole = 'core_input';
      clCard.badge = '🧠 ' + p143BadgePrintNum(done) + '枚目・核のインプット（文法イメージ図鑑）';
      return clCard;
    }

    var coreCycle = Math.floor(Math.max(0, Number(done) || 0) / 5);
    var patDoneKey = coreCycle > 0 ? ('k15_pattern_drill_c' + coreCycle) : 'k15_pattern_drill';
    if (ctx.actions && typeof ctx.actions.openPatternDrill === 'function' && global.EigoFlowKumonSuite && !p139IsDoneToday(patDoneKey)) {
      var ks = ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : null;
      var doneMap = (ks && ks.patternDrillDone) || {};
      var prog = typeof global.EigoFlowKumonSuite.getPatternProgress === 'function'
        ? global.EigoFlowKumonSuite.getPatternProgress(tg, doneMap)
        : { done: 0, total: 9, nextSet: null };
      var nextTitle = prog.nextSet ? prog.nextSet.title : ('英検' + tg + '級 5連変換パターンドリル');
      return {
        id: 'k15_pattern_drill',
        slotRole: 'core_input',
        priority: 58,
        urgent: false,
        badge: '🔁 ' + p143BadgePrintNum(done) + '枚目・核のインプット（' + tg + '級パターンドリル ' + prog.done + '/' + prog.total + '）',
        title: '次：' + nextTitle,
        desc: '1つの基本文を5段階へ連続変換！文法・語順の「型」を頭と手で一気に定着させます。',
        cta: '5連変換ドリルをはじめる',
        run: function () {
          p139MarkDoneToday('k15_pattern_drill');
          if (coreCycle > 0) p139MarkDoneToday(patDoneKey);
          ctx.actions.openPatternDrill(tg);
        }
      };
    }

    if (!p139IsDoneToday('core_logic_auto')) {
      var clFallback = buildCoreLogicAutoCard(ctx, done, 'core_logic_auto', 56);
      clFallback.slotRole = 'core_input';
      return clFallback;
    }
    return null;
  }

  function p148BuildInstantSpeakingCard(ctx, tg, slotLabel, slotRole) {
    var st = p148LoadSpeakingState();
    var spokenCnt = Object.keys(st.mastered || {}).length;
    var silent = !!(ctx && ctx.silent);
    return {
      id: 'p148_instant_speaking',
      slotRole: slotRole || 'output',
      priority: 60,
      urgent: false,
      badge: '💬 ' + slotLabel + '（英検' + tg + '級・瞬間英会話 累計' + spokenCnt + '文）',
      title: '英検' + tg + '級 瞬間英会話（日常やり取り5問・' + (silent ? '声なし語順即答' : '声あり即答') + '）',
      desc: tg + '級の語彙・文法だけで相手のひと言に2〜3秒で返す練習！試験と英会話の運用力を同時に仕上げます。',
      cta: '瞬間英会話（5問）をはじめる',
      run: function () {
        p139MarkDoneToday('p148_instant_speaking');
        openInstantSpeakingModal(ctx, tg);
      }
    };
  }

  function p143BuildOutputCard(ctx, tg, done, dayIdx) {
    var suite = global.EigoFlowStudySuite;
    if (tg === '3') {
      if (isOutputDoneToday()) return null;
      var domains = (ctx.g3Breakdown && Array.isArray(ctx.g3Breakdown.domains)) ? ctx.g3Breakdown.domains : [];
      var writingDom = domains.find(function (d) { return d && d.id === 'writing'; });
      var interviewDom = domains.find(function (d) { return d && d.id === 'interview'; });
      var writingCleared = writingDom ? (Number(writingDom.done) || 0) : 0;
      var interviewCleared = interviewDom ? (Number(interviewDom.done) || 0) : 0;
      var hasWriting = !!(writingDom && writingCleared < (Number(writingDom.total) || 0));
      var hasInterview = !!(interviewDom && interviewCleared < (Number(interviewDom.total) || 0));

      var makeWritingBridge = function () {
        if (!suite || typeof suite.openWritingBridgeModal !== 'function') return null;
        return {
          id: 'writing_bridge_g3',
          slotRole: 'output',
          priority: 62,
          urgent: false,
          badge: '✍️ ' + p143BadgePrintNum(done) + '枚目・本番アウトプット（3級英作文・型ブリッジ）',
          title: '英検3級 Eメール＆意見論述・満点フレーズ穴埋め',
          desc: 'まずは満点の「型」を穴埋めで身につけてから本番英作文へ！1日1枠で無理なく定着させます。',
          cta: 'ライティング型ブリッジをはじめる',
          run: function () {
            p139MarkDoneToday('writing_bridge_g3');
            p139MarkDoneToday('p143_output_done');
            suite.openWritingBridgeModal(p143BuildStudyCtx(ctx), 'all');
          }
        };
      };
      var makeWritingLive = function () {
        var runW = ctx.actions && (ctx.actions.writingAuto || ctx.actions.writing);
        if (typeof runW !== 'function' || !hasWriting) return null;
        var remain = Math.max(0, (Number(writingDom.total) || 0) - writingCleared);
        return {
          id: 'eiken3_writing_auto',
          slotRole: 'output',
          priority: 62,
          urgent: false,
          badge: '✍️ ' + p143BadgePrintNum(done) + '枚目・本番アウトプット（英作文・Eメール ' + writingCleared + '/' + writingDom.total + '題）',
          title: '3級 英作文・Eメール（残り' + remain + '題・1日1題）',
          desc: '2024新形式のEメール＆意見論述を1日1題ペースで攻略！未クリアの題を自動で開きます。',
          cta: '今日の英作文・Eメール（1題）に挑戦',
          run: function () {
            p139MarkDoneToday('eiken3_writing_auto');
            p139MarkDoneToday('p143_output_done');
            runW();
          }
        };
      };
      var makeInterviewBridge = function () {
        if (!suite || typeof suite.openInterviewBridgeModal !== 'function') return null;
        return {
          id: 'interview_bridge_g3',
          slotRole: 'output',
          priority: 62,
          urgent: false,
          badge: '🎙️ ' + p143BadgePrintNum(done) + '枚目・本番アウトプット（二次面接・即答型ブリッジ）',
          title: '英検3級 二次面接（イラスト＆個人質問）即答フレーズ4型',
          desc: 'イラスト描写とQ4/Q5の満点即答フレーズを穴埋め定着！声なしでも本番面接に備えられます。',
          cta: '二次面接・即答型ブリッジをはじめる',
          run: function () {
            p139MarkDoneToday('interview_bridge_g3');
            p139MarkDoneToday('p143_output_done');
            suite.openInterviewBridgeModal(p143BuildStudyCtx(ctx), 'all');
          }
        };
      };
      var makeInterviewLive = function () {
        var runIv = ctx.actions && (ctx.actions.interviewAuto || ctx.actions.interview);
        if (typeof runIv !== 'function' || !hasInterview) return null;
        var remain = Math.max(0, (Number(interviewDom.total) || 0) - interviewCleared);
        return {
          id: 'eiken3_interview_auto',
          slotRole: 'output',
          priority: 62,
          urgent: false,
          badge: '🎙️ ' + p143BadgePrintNum(done) + '枚目・本番アウトプット（二次面接 ' + interviewCleared + '/' + interviewDom.total + '枚）',
          title: '3級 二次面接カード（残り' + remain + '枚・本番5問）',
          desc: '本番さながらの二次面接を1日1枚仕上げよう！音読・イラスト描写・個人質問まで一気通貫。',
          cta: '今日の二次面接カード（5問）に挑戦',
          run: function () {
            p139MarkDoneToday('eiken3_interview_auto');
            p139MarkDoneToday('p143_output_done');
            runIv();
          }
        };
      };

      if (ctx.silent) {
        if (hasWriting) return (writingCleared < 3 ? makeWritingBridge() : null) || makeWritingLive();
        if (hasInterview) return makeInterviewBridge();
        return null;
      }

      var preferInterview = (dayIdx % 2 === 0);
      if (preferInterview) {
        if (hasInterview) return (interviewCleared < 3 ? makeInterviewBridge() : null) || makeInterviewLive();
        if (hasWriting) return (writingCleared < 3 ? makeWritingBridge() : null) || makeWritingLive();
      } else {
        if (hasWriting) return (writingCleared < 3 ? makeWritingBridge() : null) || makeWritingLive();
        if (hasInterview) return (interviewCleared < 3 ? makeInterviewBridge() : null) || makeInterviewLive();
      }
      return null;
    }

    // Grade 5 / 4 Output: Phase 148 Instant Speaking on silent mode or voice dayIdx % 3 === 2
    if (!p139IsDoneToday('p148_instant_speaking') && (ctx.silent || (dayIdx % 3 === 2))) {
      return p148BuildInstantSpeakingCard(ctx, tg, p143BadgePrintNum(done) + '枚目・アウトプット', 'output');
    }

    if (!ctx.silent && suite && global.EIGO_FLOW_STORY_READERS && typeof global.EIGO_FLOW_STORY_READERS.getStoriesByGrade === 'function') {
      var list = global.EIGO_FLOW_STORY_READERS.getStoriesByGrade(tg) || [];
      var st = list.length ? list[(dayIdx + done) % list.length] : null;
      if (st && Array.isArray(st.sentences) && st.sentences.length) {
        if ((dayIdx % 2 === 0) && typeof suite.openSentenceDictationModal === 'function' && !p139IsDoneToday('s10_dictation')) {
          var scriptText = st.sentences.slice(0, 4).map(function (x) { return x.en; }).join('\n');
          return {
            id: 's10_dictation',
            slotRole: 'output',
            priority: 58,
            urgent: false,
            badge: '✍️ ' + p143BadgePrintNum(done) + '枚目・アウトプット（1文ディクテーション）',
            title: '1文ディクテーション：「' + (st.title || ('英検' + tg + '級')) + '」',
            desc: '聞いた音を書き取ることで、リスニングとスペルの弱点を一気に可視化します。',
            cta: 'ディクテーションをはじめる',
            run: function () {
              p139MarkDoneToday('s10_dictation');
              suite.openSentenceDictationModal(p143BuildStudyCtx(ctx), scriptText, st.title || ('英検' + tg + '級'));
            }
          };
        }
        if (typeof suite.openReadAndLookUpModal === 'function' && !p139IsDoneToday('s9_read_lookup')) {
          return {
            id: 's9_read_lookup',
            slotRole: 'output',
            priority: 58,
            urgent: false,
            badge: '👀 ' + p143BadgePrintNum(done) + '枚目・アウトプット（Read & Look Up）',
            title: 'Read & Look Up：「' + (st.title || ('英検' + tg + '級')) + '」',
            desc: '英文を見て音読→隠して顔を上げて発話！英語が口から出る回路を作ります。',
            cta: 'リード＆ルックアップをはじめる',
            run: function () {
              p139MarkDoneToday('s9_read_lookup');
              suite.openReadAndLookUpModal(p143BuildStudyCtx(ctx), st.sentences.slice(0, 5), st.title || ('英検' + tg + '級'));
            }
          };
        }
      }
    }
    return null;
  }

  function p143BuildCooldownCard(ctx, tg, done, dayIdx) {
    // Phase 148: Grade 3 Instant Speaking rotation on Slot 4 every 3rd day (dayIdx % 3 === 2, voice & silent)
    if (tg === '3' && (dayIdx % 3 === 2) && !p139IsDoneToday('p148_instant_speaking')) {
      return p148BuildInstantSpeakingCard(ctx, tg, p143BadgePrintNum(done) + '枚目・瞬間英会話仕上げ', 'cooldown');
    }

    if (!ctx.silent && (dayIdx % 2 === 1) && ctx.actions && typeof ctx.actions.openPronLab === 'function' && !p139IsDoneToday('k14_pron_lab')) {
      return {
        id: 'k14_pron_lab',
        slotRole: 'cooldown',
        priority: 55,
        urgent: false,
        badge: '🎙️ ' + p143BadgePrintNum(done) + '枚目・仕上げ（発音＆音声変化ラボ）',
        title: 'AI発音＆音声変化（リンキング／リダクション）チェック',
        desc: '今日の締めくくりに1文発音チェック！ネイティブの音のつながりを楽しく確認しよう。',
        cta: '発音ラボを開く',
        run: function () {
          p139MarkDoneToday('k14_pron_lab');
          ctx.actions.openPronLab();
        }
      };
    }

    var cdCycle = Math.floor(Math.max(0, Number(done) || 0) / 5);
    var storyDoneKey = cdCycle > 0 ? ('k10_story_reader_c' + cdCycle) : 'k10_story_reader';
    if (ctx.actions && typeof ctx.actions.openStoryLibrary === 'function' && global.EIGO_FLOW_STORY_READERS && !p139IsDoneToday(storyDoneKey)) {
      var ks = ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : null;
      var readIds = Object.keys((ks && ks.storyReadDone) || {});
      var stApi = global.EIGO_FLOW_STORY_READERS;
      var ms = typeof stApi.getMilestoneProgress === 'function' ? stApi.getMilestoneProgress(readIds) : null;
      var nextStory = typeof stApi.getNextUnreadStory === 'function' ? stApi.getNextUnreadStory(tg, readIds) : null;
      var nextHint = nextStory ? (' 次のおすすめ：「' + (nextStory.titleJa || nextStory.title) + '」') : '';
      return {
        id: 'k10_story_reader',
        slotRole: 'cooldown',
        priority: 55,
        urgent: false,
        badge: '📚 ' + p143BadgePrintNum(done) + '枚目・クールダウン多読（' + (ms ? ('累計 ' + ms.readWords + '語') : (tg + '級')) + '）',
        title: '英検' + tg + '級 ストーリー多読（／スラッシュ直読）',
        desc: '今日の仕上げに物語を英語の語順のまま楽しく読もう！' + nextHint,
        cta: '多読ストーリーを開く',
        run: function () {
          p139MarkDoneToday('k10_story_reader');
          if (cdCycle > 0) p139MarkDoneToday(storyDoneKey);
          ctx.actions.openStoryLibrary(tg);
        }
      };
    }

    if (!ctx.silent && ctx.actions && typeof ctx.actions.openPronLab === 'function' && !p139IsDoneToday('k14_pron_lab')) {
      return {
        id: 'k14_pron_lab',
        slotRole: 'cooldown',
        priority: 55,
        urgent: false,
        badge: '🎙️ ' + p143BadgePrintNum(done) + '枚目・仕上げ（発音＆音声変化ラボ）',
        title: 'AI発音＆音声変化チェック',
        desc: '今日の締めくくりに1文発音チェック！リスニング力も同時UP。',
        cta: '発音ラボを開く',
        run: function () {
          p139MarkDoneToday('k14_pron_lab');
          ctx.actions.openPronLab();
        }
      };
    }
    return null;
  }

  function selectSlotPlan(ctx, helpers) {
    if (ctx && typeof ctx.getKmState === 'function') {
      global.__eigoFlowRecordDailyPrintDone = function () {
        try {
          if (global.__EIGO_FLOW_READONLY__) return null;
          var ks = ctx.getKmState();
          if (!ks) return null;
          var d = new Date();
          var t = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
          if (!ks.dailyPrintHistory || typeof ks.dailyPrintHistory !== 'object') ks.dailyPrintHistory = {};
          ks.dailyPrintHistory[t] = (Number(ks.dailyPrintHistory[t]) || 0) + 1;
          if (typeof ctx.saveData === 'function') ctx.saveData();
          return ks.dailyPrintHistory[t];
        } catch (_) { return null; }
      };
    }
    if (!ctx) return null;
    var h = helpers || {};
    var tg = String(ctx.tg || '3');
    var done = Math.max(0, Number(ctx.todayPrintDone) || 0);
    var slot = done % 5;
    var dayIdx = (typeof ctx.dayIndex === 'number' && Number.isFinite(ctx.dayIndex)) ? ctx.dayIndex : p139GetDayIndex();

    var picked = null;
    if (slot === 0) {
      picked = p143BuildWarmupCard(ctx, tg, done, dayIdx);
    } else if (slot === 1) {
      picked = p143BuildCoreInputCard(ctx, tg, done, dayIdx);
    } else if (slot === 2) {
      picked = typeof h.buildDomainCard === 'function' ? h.buildDomainCard() : null;
    } else if (slot === 3) {
      picked = p143BuildOutputCard(ctx, tg, done, dayIdx);
    } else if (slot === 4) {
      picked = p143BuildCooldownCard(ctx, tg, done, dayIdx);
    }

    if (picked) return picked;
    return typeof h.buildDomainCard === 'function' ? h.buildDomainCard() : null;
  }

  function p143BuildDomainMetaMap(tg, silent, actions) {
    return tg === '3' ? {
      g3vocab: { title: '3級 重要単語814語（次の未クリア単元）', desc: '英検3級の頻出語彙を1単元ずつ確実に定着させよう！', cta: '次の3級単語ステージへ', run: actions.g3VocabAuto || actions.vocabTile },
      vocab: { title: '3級 短文・会話4択（次の10問）', desc: '受動態・現在完了・関係代名詞を未クリア優先で10問ずつ完全制覇！', cta: '短文・会話4択（10問）をはじめる', run: actions.vocabBatch || actions.vocab },
      order: { title: '3級 語順整序（次の10問）', desc: '4級→3級の語順ギャップを未クリア優先で10問ずつゼロにしよう！', cta: '語順整序（10問）をはじめる', run: actions.orderBatch || actions.order },
      reading: { title: '3級 長文読解（次の2題セット）', desc: '掲示・Eメール・説明文を未クリア優先でサクッと読解マスター！', cta: '長文読解（2題）をはじめる', run: actions.readingBatch || actions.reading },
      listening: { title: silent ? '3級 リスニング（声なしスクリプト・次の10問）' : '3級 リスニング（次の10問）', desc: silent ? '声なしモード中なので英文スクリプト付きで未クリア10問を攻略！' : '本番と同じ回数制限＋10秒先読みで未クリア10問を仕上げよう！', cta: silent ? 'スクリプト10問を進める' : 'リスニング（10問）をはじめる', run: actions.listeningBatch || actions.listening },
      careless: { title: '3級 ケアレスミス撲滅（次の10問）', desc: '不規則過去分詞・三単現・頻出熟語のうっかりミスを未クリア優先で潰そう！', cta: 'ケアレス撲滅（10問）をはじめる', run: actions.careless },
      spell: { title: '3級 スペル0ミス道場（次の10語）', desc: '英作文で減点されない重要50語を未クリア優先で10語ずつ完全習得！', cta: 'スペル道場（10語）をはじめる', run: actions.spell }
    } : {
      gvocab: { title: tg + '級 重要単語（次の未クリア単元）', desc: '英検' + tg + '級の重要語彙を1単元ずつ確実に定着させよう！', cta: '次の' + tg + '級単語ステージへ', run: function () { if (actions.gVocabAuto) actions.gVocabAuto(tg); } },
      vocab: { title: tg + '級 短文・会話4択（次の10問）', desc: '未クリア優先で10問ずつ完全制覇しよう！', cta: '短文・会話4択（10問）をはじめる', run: function () { if (actions.gPartBatch) actions.gPartBatch(tg, 'vocab', 10); } },
      order: { title: tg + '級 語順整序（次の10問）', desc: '語順の基本を未クリア優先で10問ずつ完全マスター！', cta: '語順整序（10問）をはじめる', run: function () { if (actions.gPartBatch) actions.gPartBatch(tg, 'order', 10); } },
      reading: { title: tg + '級 長文読解（次の2題セット）', desc: '掲示・メール・物語を未クリア優先でサクッと読解！', cta: '長文読解（2題）をはじめる', run: function () { if (actions.gPartBatch) actions.gPartBatch(tg, 'reading', 6); } },
      listening: { title: silent ? (tg + '級 リスニング（声なしスクリプト・次の10問）') : (tg + '級 リスニング（次の10問）'), desc: silent ? '声なしモード中なので英文スクリプト付きで未クリア10問を攻略！' : '本番形式で耳を鍛えながら未クリア10問を完全制覇！', cta: silent ? 'スクリプト10問を進める' : 'リスニング（10問）をはじめる', run: function () { if (actions.gPartBatch) actions.gPartBatch(tg, 'listening', 10); } }
    };
  }

  function p143BuildPracticeCard(ctx) {
    if (!ctx || !ctx.actions) return null;
    var tg = String(ctx.tg || '3');
    var done = Math.max(0, Number(ctx.todayPrintDone) || 0);
    var silent = !!ctx.silent;
    var actions = ctx.actions;
    var bd = tg === '3' ? ctx.g3Breakdown : ctx.g54Breakdown;
    if (!bd || !Array.isArray(bd.domains)) return null;

    var metaMap = p143BuildDomainMetaMap(tg, silent, actions);
    var dayIdx = (typeof ctx.dayIndex === 'number' && Number.isFinite(ctx.dayIndex)) ? ctx.dayIndex : p139GetDayIndex();

    var boost = pickCountdownBoostDomain(bd.domains, tg, silent, dayIdx, ctx.nowDate, ctx.examDate);
    if (boost && boost.domain) {
      var bm = metaMap[boost.domain.id];
      if (bm && typeof bm.run === 'function') {
        var boostDom = boost.domain;
        return {
          id: boostDom.id,
          slotRole: 'practice',
          priority: 68,
          urgent: true,
          countdownBoost: true,
          daysUntilExam: boost.daysLeft,
          badge: '🔥 ' + p143BadgePrintNum(done) + '枚目・直前強化（本番まであと' + boost.daysLeft + '日｜' + boostDom.label + ' ' + boostDom.done + '/' + boostDom.total + (boostDom.unit || '') + '）',
          title: bm.title,
          desc: '試験直前ローテーション｜残り ' + (boostDom.total - boostDom.done) + (boostDom.unit || '') + '｜' + bm.desc,
          cta: bm.cta,
          run: function () {
            p139MarkDoneToday('p147_boost_' + boostDom.id);
            bm.run();
          }
        };
      }
    }

    var practiceCycle = Math.floor(done / 5);
    var nextDom = pickNextDomain(bd.domains, tg, silent, { cycle: practiceCycle });
    var bp = bd.nextBridgePair || null;

    if (bp && !bp.vocabDone && nextDom && (nextDom.id === 'reading' || nextDom.id === 'g3vocab' || nextDom.id === 'gvocab')) {
      return {
        id: tg === '3' ? 'g3vocab' : 'gvocab',
        slotRole: 'practice',
        priority: 68,
        urgent: false,
        badge: '📖 ' + p143BadgePrintNum(done) + '枚目・実戦演習 Step 1/3 単語先取り（' + (bd.completedDomains || 0) + '/' + (bd.totalDomains || 0) + '領域）',
        title: 'まず単語' + bp.wordCount + '語を予習 → 長文「' + bp.passageTitle + '」へ！',
        desc: '次の長文に出る単語・熟語を先に覚えると、文法と内容に100%集中できます！',
        cta: 'Step 1：連動単語（' + bp.wordCount + '語）を先取り',
        run: function () {
          p316RecordPracticeDomainRun(tg, nextDom.id);
          if (typeof actions.launchBridgeVocab === 'function') actions.launchBridgeVocab(bp.vocabCatId);
          else if (tg === '3' && typeof actions.g3VocabAuto === 'function') actions.g3VocabAuto();
          else if (typeof actions.gVocabAuto === 'function') actions.gVocabAuto(tg);
        }
      };
    }

    if (bp && bp.vocabDone && !bp.grammarDone && bp.grammarLabel && nextDom && (nextDom.id === 'reading' || nextDom.id === 'g3vocab' || nextDom.id === 'gvocab') && typeof global.p94OpenGrammarBridge === 'function') {
      return {
        id: 'reading',
        slotRole: 'practice',
        priority: 68,
        urgent: false,
        badge: '🔑 ' + p143BadgePrintNum(done) + '枚目・実戦演習 Step 2/3 カギ文法（' + (bd.completedDomains || 0) + '/' + (bd.totalDomains || 0) + '領域）',
        title: '次は文法「' + bp.grammarLabel + '」を確認 → 長文へ！',
        desc: '長文「' + bp.passageTitle + '」でそのまま使う文法ルールを1分確認してから読解に進みます。',
        cta: 'Step 2：カギ文法を確認して長文へ',
        run: function () {
          p316RecordPracticeDomainRun(tg, nextDom.id);
          global.p94OpenGrammarBridge(bp.passageId, function () {
            if (tg === '3' && typeof actions.readingTarget === 'function') actions.readingTarget(bp.passageId);
            else if (typeof actions.gReadingTarget === 'function') actions.gReadingTarget(tg, bp.passageId);
            else if (typeof actions.readingBatch === 'function') actions.readingBatch();
          });
        }
      };
    }

    if (bp && bp.vocabDone && nextDom && nextDom.id === 'reading') {
      return {
        id: 'reading',
        slotRole: 'practice',
        priority: 68,
        urgent: false,
        badge: '✨ ' + p143BadgePrintNum(done) + '枚目・実戦演習 Step 3/3 連動長文（' + nextDom.done + '/' + nextDom.total + '問）',
        title: '単語も文法も準備OK！長文「' + bp.passageTitle + '」を攻略！',
        desc: '予習した' + bp.wordCount + '語と文法がそのまま登場します。実戦の中で完全定着させよう！',
        cta: 'Step 3：この長文（連動セット）を解く',
        run: function () {
          p316RecordPracticeDomainRun(tg, nextDom.id);
          if (tg === '3' && typeof actions.readingTarget === 'function') actions.readingTarget(bp.passageId);
          else if (typeof actions.gReadingTarget === 'function') actions.gReadingTarget(tg, bp.passageId);
          else if (typeof actions.readingBatch === 'function') actions.readingBatch();
        }
      };
    }

    if (nextDom) {
      var m = metaMap[nextDom.id];
      if (m && typeof m.run === 'function') {
        return {
          id: nextDom.id,
          slotRole: 'practice',
          priority: 68,
          urgent: false,
          badge: '🧭 ' + p143BadgePrintNum(done) + '枚目・実戦演習（' + (bd.completedDomains || 0) + '/' + (bd.totalDomains || 0) + '領域制覇｜' + nextDom.label + ' ' + nextDom.done + '/' + nextDom.total + (nextDom.unit || '') + '）',
          title: m.title,
          desc: '残り ' + (nextDom.total - nextDom.done) + (nextDom.unit || '') + '｜' + m.desc,
          cta: m.cta,
          run: function () {
            p316RecordPracticeDomainRun(tg, nextDom.id);
            return m.run();
          }
        };
      }
    }
    return null;
  }

  function registerPhase143StudyOrderPlugin(reg) {
    if (!reg || typeof reg.register !== 'function' || reg.__p143StudyOrderRegistered) return;
    reg.__p143StudyOrderRegistered = true;
    reg.register(function (ctx) {
      if (!ctx || !ctx.actions || (!ctx.g3Breakdown && !ctx.g54Breakdown)) return null;
      var card = selectSlotPlan(ctx, {
        buildDomainCard: function () { return p143BuildPracticeCard(ctx); }
      });
      if (!card || typeof card.run !== 'function') return null;
      return Object.assign({}, card, { priority: 68 });
    });
  }


  if (global.EigoFlowAutoNavHooks && typeof global.EigoFlowAutoNavHooks.register === 'function') {
    registerPhase143StudyOrderPlugin(global.EigoFlowAutoNavHooks);
  }

  global.EigoFlowStudyOrder = {
    VERSION: 'phase147',
    EIKEN_EXAM_DATE: EIKEN_EXAM_DATE,
    EXAM_COUNTDOWN_BOOST_DAYS: EXAM_COUNTDOWN_BOOST_DAYS,
    G3_STAGE_ORDER: G3_STAGE_ORDER,
    G54_STAGE_ORDER: G54_STAGE_ORDER,
    getDaysUntilEikenExam: getDaysUntilEikenExam,
    pickCountdownBoostDomain: pickCountdownBoostDomain,
    pickNextDomain: pickNextDomain,
    loadPracticeRotState: p316LoadPracticeRotState,
    recordPracticeDomainRun: p316RecordPracticeDomainRun,
    hasFoundationGapForG3: hasFoundationGapForG3,
    isOutputDoneToday: isOutputDoneToday,
    buildPracticeCard: p143BuildPracticeCard,
    selectSlotPlan: selectSlotPlan,
    registerPhase143StudyOrderPlugin: registerPhase143StudyOrderPlugin,
    buildStudyCtx: p143BuildStudyCtx
  };

})(typeof window !== 'undefined' ? window : globalThis);
