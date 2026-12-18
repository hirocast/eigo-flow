// Eigo Flow — Phase 139 + Phase 146 + Phase 147: Core Image Auto-Nav, E-Mail Direct Coach, Weakness Jump, Idiom Split & G3 E-Mail Productive Words
// Vanilla JS standalone module: 100% offline-safe, silent-mode aware, localStorage backward-compatible.
(function (global) {
  'use strict';

  var _h = (global.EigoFlowKumonPromotion && global.EigoFlowKumonPromotion._helpers) || {};
  var p139GetDayIndex = _h.getDayIndex || function () { try { var d = new Date(); return d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate(); } catch (_) { return 0; } };
  var p139IsDoneToday = _h.isDoneToday || function () { return false; };
  var p139MarkDoneToday = _h.markDoneToday || function () {};
  var p139LoadWeaknessLog = _h.loadWeaknessLog || function () { return []; };
  function applyRecommendedBadge(btn, labelText) {
    if (global.EigoFlowHomeUx && typeof global.EigoFlowHomeUx.applyRecommendedBadge === 'function') {
      return global.EigoFlowHomeUx.applyRecommendedBadge(btn, labelText);
    }
  }
  function pickRecommendedButton(btns) {
    if (global.EigoFlowHomeUx && typeof global.EigoFlowHomeUx.pickRecommendedButton === 'function') {
      return global.EigoFlowHomeUx.pickRecommendedButton(btns);
    }
    return (btns && btns[0]) || null;
  }
  function p143BuildStudyCtx(ctx) {
    if (global.EigoFlowStudyOrder && typeof global.EigoFlowStudyOrder.buildStudyCtx === 'function') {
      return global.EigoFlowStudyOrder.buildStudyCtx(ctx);
    }
    return { silent: !!(ctx && ctx.silent) };
  }
  function enhanceResultGrowthDelta() {
    if (global.EigoFlowPhase148 && typeof global.EigoFlowPhase148.enhanceResultGrowthDelta === 'function') {
      return global.EigoFlowPhase148.enhanceResultGrowthDelta();
    }
  }
  var EIKEN_EXAM_DATE = (global.EigoFlowStudyOrder && global.EigoFlowStudyOrder.EIKEN_EXAM_DATE) || '2027-01-15';
  var EXAM_COUNTDOWN_BOOST_DAYS = (global.EigoFlowStudyOrder && global.EigoFlowStudyOrder.EXAM_COUNTDOWN_BOOST_DAYS) || 35;
  function getDaysUntilEikenExam(nowDate, examDateStr) {
    return (global.EigoFlowStudyOrder && typeof global.EigoFlowStudyOrder.getDaysUntilEikenExam === 'function')
      ? global.EigoFlowStudyOrder.getDaysUntilEikenExam(nowDate, examDateStr) : -1;
  }
  function pickCountdownBoostDomain(domains, tg, silent, dayIdx, nowDate, examDateStr) {
    return (global.EigoFlowStudyOrder && typeof global.EigoFlowStudyOrder.pickCountdownBoostDomain === 'function')
      ? global.EigoFlowStudyOrder.pickCountdownBoostDomain(domains, tg, silent, dayIdx, nowDate, examDateStr) : null;
  }
  // ============================================================================
  // Phase 139: Core Image Guide (コアイメージ図鑑) Auto-Nav Integration
  // ============================================================================
  var LS_WEAKNESS_LOG_KEY = 'eigo_flow_weakness_log_v1';
  var LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';
  var CORE_LOGIC_CATEGORY_RE = /(前置詞|文法|時制|助動詞|表現|語法|語順|構成|つなぎ|冠詞|代名詞|不定詞|動名詞|比較|受動態|現在完了|動詞|接続詞)/;


  var _coreLogicOpening = false;
  function openCoreLogicGuide(ctx, guideOpts) {
    if (_coreLogicOpening) return false;
    _coreLogicOpening = true;
    var opts = Object.assign({
      singleMode: true,
      fromMainline: true,
      grade: (ctx && ctx.tg) ? String(ctx.tg) : ''
    }, guideOpts || {});
    try {
      try {
        if (ctx && ctx.actions && typeof ctx.actions.openCoreLogic === 'function') {
          ctx.actions.openCoreLogic('grammar', opts);
          return true;
        }
      } catch (_) {}
      try {
        if (typeof global.p107OpenCoreLogicModal === 'function') {
          global.p107OpenCoreLogicModal('grammar', null, opts);
          return true;
        }
      } catch (_) {}
      try {
        if (typeof document !== 'undefined') {
          var btns = Array.prototype.slice.call(document.querySelectorAll('button'));
          for (var i = 0; i < btns.length; i++) {
            var b = btns[i];
            if (!b || typeof b.textContent !== 'string') continue;
            if (!(b.dataset && b.dataset.coreLogicBtn === '1') && b.textContent.indexOf('イメージ図鑑') === -1) continue;
            // Never click the hero CTA itself: its label also contains
            // 文法イメージ図鑑, so clicking it re-enters this function.
            if (b.classList && b.classList.contains('p85-main-cta')) continue;
            if (/枚目を(はじめる|すすめる)/.test(b.textContent)) continue;
            if (typeof b.click === 'function') {
              b.click();
              return true;
            }
          }
        }
      } catch (_) {}
      return false;
    } finally {
      _coreLogicOpening = false;
    }
  }

  function getActiveTargetGrade(gradeOpt) {
    if (gradeOpt) return String(gradeOpt);
    try {
      if (global.EigoFlowApp && typeof global.EigoFlowApp.getTargetGrade === 'function') {
        var g = global.EigoFlowApp.getTargetGrade();
        if (g) return String(g);
      }
    } catch (_) {}
    try {
      var raw = localStorage.getItem('relay-town-ultimate-v2-multi');
      if (raw) {
        var parsed = JSON.parse(raw);
        var active = parsed && parsed.activeProfileId && parsed.profiles && parsed.profiles[parsed.activeProfileId];
        var tg = active && active.kumon && active.kumon.targetGrade;
        if (tg) return String(tg);
      }
    } catch (_) {}
    return '';
  }

  var G3_ONLY_WEAK_CAT_RE = /意見論述|Eメール|英作文|二次面接|ライティング/;

  function analyzeWeaknessForCoreLogic(list, gradeOpt) {
    var rawArr = Array.isArray(list) ? list : p139LoadWeaknessLog();
    var activeGrade = getActiveTargetGrade(gradeOpt);
    var arr = rawArr.filter(function (item) {
      if (!item || typeof item !== 'object') return false;
      if (activeGrade === '5' || activeGrade === '4') {
        if (item.grade && String(item.grade) !== activeGrade) return false;
        var cStr = String(item.category || '');
        if (G3_ONLY_WEAK_CAT_RE.test(cStr)) return false;
      }
      return true;
    });
    if (!arr.length) {
      return { total: 0, relevantCount: 0, topCategory: '', topCount: 0, shouldTrigger: false };
    }
    var counts = {};
    var relevantCount = 0;
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (!item || typeof item !== 'object') continue;
      var cat = String(item.category || '文法・表現').trim() || '文法・表現';
      var isCoreRelevant = CORE_LOGIC_CATEGORY_RE.test(cat) || CORE_LOGIC_CATEGORY_RE.test(String(item.detail || ''));
      if (isCoreRelevant) {
        relevantCount += 1;
        counts[cat] = (counts[cat] || 0) + 1;
      }
    }
    var topCategory = '';
    var topCount = 0;
    Object.keys(counts).forEach(function (k) {
      if (counts[k] > topCount) {
        topCategory = k;
        topCount = counts[k];
      }
    });
    if (!topCategory && arr.length >= 2) {
      var allCounts = {};
      for (var j = 0; j < arr.length; j++) {
        var c2 = String((arr[j] && arr[j].category) || '文法・表現').trim() || '文法・表現';
        allCounts[c2] = (allCounts[c2] || 0) + 1;
      }
      Object.keys(allCounts).forEach(function (k2) {
        if (allCounts[k2] > topCount) {
          topCategory = k2;
          topCount = allCounts[k2];
        }
      });
    }
    return {
      total: arr.length,
      relevantCount: relevantCount > 0 ? relevantCount : arr.length,
      topCategory: topCategory || '文法・表現',
      topCount: topCount || arr.length,
      shouldTrigger: arr.length >= 2
    };
  }

  function buildCoreLogicAutoCard(ctx, done, id, priority) {
    var cardId = id || 'core_logic_auto';
    return {
      id: cardId,
      priority: typeof priority === 'number' ? priority : 56,
      urgent: false,
      badge: '🧠 今日のプリント' + (done + 1) + '枚目（文法イメージ図鑑）',
      title: '文法イメージ図鑑（丸暗記ゼロ）',
      desc: '前置詞・時制・助動詞のイメージを1分で確認！丸暗記に頼らず文法と長文の応用力を底上げします。',
      cta: '文法イメージ図鑑を開く（1分）',
      run: function () {
        if (openCoreLogicGuide(ctx)) p139MarkDoneToday(cardId);
      }
    };
  }

  function registerPhase139AutoNavPlugins(reg) {
    if (!reg || typeof reg.register !== 'function' || reg.__p139CoreLogicRegistered) return;
    reg.__p139CoreLogicRegistered = true;

    reg.register(function (ctx) {
      if (!ctx || !ctx.actions) return null;
      if (p139IsDoneToday('nextday_practice_grammar_core')) return null;
      var cmApi = global.EigoFlowCoreModals;
      if (!cmApi || typeof cmApi.getNextDayGrammarMisses !== 'function') return null;
      var todayStr = p139TodayKey();
      var dueMisses = cmApi.getNextDayGrammarMisses(todayStr);
      if (!dueMisses.length) return null;
      var latest = dueMisses[dueMisses.length - 1];
      var tag = String(latest.tag || '').trim();
      if (!tag) return null;
      var srcLabel = latest.source === 'mock' ? '模試' : '実戦';
      return {
        id: 'nextday_practice_grammar_core',
        priority: 66,
        urgent: true,
        badge: '🧠 ②核の理解（' + srcLabel + 'ミス復習）',
        title: '文法イメージ復習：' + tag,
        desc: '前の' + srcLabel + 'でまちがえた「' + tag + '」を5分以内で確認し、③実戦へつなげよう。',
        cta: '「' + tag + '」を5分で確認する',
        run: function () {
          if (openCoreLogicGuide(ctx, { preferredCategory: tag, reason: srcLabel + 'でまちがえた「' + tag + '」を図鑑で再確認しよう' })) {
            p139MarkDoneToday('nextday_practice_grammar_core');
          }
        }
      };
    });

    reg.register(function (ctx) {
      if (!ctx || !ctx.actions) return null;
      if (p139IsDoneToday('weakness_core_logic')) return null;
      var analysis = analyzeWeaknessForCoreLogic(null, ctx.tg);
      if (!analysis.shouldTrigger) return null;
      var done = Number(ctx.todayPrintDone) || 0;
      return {
        id: 'weakness_core_logic',
        priority: 64,
        urgent: true,
        badge: '🧠 弱点復習（' + analysis.topCategory + ' ×' + analysis.topCount + '件）',
        title: '弱点克服：文法イメージ復習',
        desc: '最近のまちがいで「' + analysis.topCategory + '」が' + analysis.relevantCount + '件たまっています。イメージで1分整理しよう！',
        cta: '弱点「' + analysis.topCategory + '」をイメージ復習',
        run: function () {
          if (openCoreLogicGuide(ctx, { preferredCategory: analysis.topCategory, reason: '最近まちがえた「' + analysis.topCategory + '」をここで確認しよう' })) p139MarkDoneToday('weakness_core_logic');
        }
      };
    });

    reg.register(function (ctx) {
      if (!ctx || !ctx.actions) return null;
      if (p139IsDoneToday('core_logic_auto')) return null;
      var tg = String(ctx.tg || '3');
      var done = Number(ctx.todayPrintDone) || 0;
      var slot = done % 5;
      var dayIdx = (typeof ctx.dayIndex === 'number' && Number.isFinite(ctx.dayIndex)) ? ctx.dayIndex : p139GetDayIndex();

      if (slot === 1) {
        var isRotationDay = (tg === '3') ? (dayIdx % 5 === 4) : (dayIdx % 3 === 2);
        if (isRotationDay) {
          return buildCoreLogicAutoCard(ctx, done, 'core_logic_auto', 56);
        }
      }
      if (slot === 3 || slot === 4) {
        return buildCoreLogicAutoCard(ctx, done, 'core_logic_auto', 54);
      }
      return null;
    });
  }

  function installPhase139AutoNavHook() {
    if (global.EigoFlowAutoNavHooks && typeof global.EigoFlowAutoNavHooks.register === 'function') {
      registerPhase139AutoNavPlugins(global.EigoFlowAutoNavHooks);
      if (global.EigoFlowStudyOrder && typeof global.EigoFlowStudyOrder.registerPhase143StudyOrderPlugin === 'function') {
        global.EigoFlowStudyOrder.registerPhase143StudyOrderPlugin(global.EigoFlowAutoNavHooks);
      }
      return;
    }
    try {
      Object.defineProperty(global, 'EigoFlowAutoNavHooks', {
        configurable: true,
        enumerable: true,
        get: function () { return undefined; },
        set: function (val) {
          Object.defineProperty(global, 'EigoFlowAutoNavHooks', {
            value: val,
            writable: true,
            configurable: true,
            enumerable: true
          });
          registerPhase139AutoNavPlugins(val);
          if (global.EigoFlowStudyOrder && typeof global.EigoFlowStudyOrder.registerPhase143StudyOrderPlugin === 'function') {
            global.EigoFlowStudyOrder.registerPhase143StudyOrderPlugin(val);
          }
        }
      });
    } catch (_) {}
  }

  global.EigoFlowCoreLogicNav = {
    openCoreLogicGuide: openCoreLogicGuide,
    analyzeWeaknessForCoreLogic: analyzeWeaknessForCoreLogic,
    buildCoreLogicAutoCard: buildCoreLogicAutoCard,
    registerPhase139AutoNavPlugins: registerPhase139AutoNavPlugins
  };

  installPhase139AutoNavHook();


  // ============================================================================
  // Phase 146: Grade 3 (2024 New Format) E-Mail Direct Coach Rules,
  // Weakness Modal 1-Tap Review Jump, Phase 144 Result/KB Polish & G4/G3 Idiom Split
  // ============================================================================
  var EMAIL_ING_MAP = {
    see: 'seeing',
    hear: 'hearing',
    meet: 'meeting',
    visit: 'visiting',
    go: 'going',
    read: 'reading',
    talk: 'talking',
    play: 'playing'
  };

  function countWordsSimple(text) {
    var trimmed = String(text || '').trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }

  function analyzeEmailSpecificRules(text) {
    var src = String(text || '');
    if (!src.trim()) return [];
    var issues = [];

    function addEmailRegex(re, builder) {
      re.lastIndex = 0;
      var m;
      while ((m = re.exec(src)) !== null) {
        var built = builder(m);
        if (built) issues.push(built);
        if (m.index === re.lastIndex) re.lastIndex++;
      }
    }

    var wc = countWordsSimple(src);
    if (wc > 0 && wc < 15) {
      issues.push({
        id: 'email_rule_wc_short',
        category: 'Eメール語数不足',
        bad: wc + '語（目安15〜25語）',
        replacement: '',
        alternatives: [],
        reasonJa: '英検3級Eメールの目安は15〜25語です（あと' + (15 - wc) + '語ほど足して、2つの質問に1文ずつ丁寧に答えよう）',
        offset: 0,
        length: 0,
        source: 'eiken3_email_rule'
      });
    } else if (wc > 25) {
      issues.push({
        id: 'email_rule_wc_long',
        category: 'Eメール語数超過',
        bad: wc + '語（目安15〜25語）',
        replacement: '',
        alternatives: [],
        reasonJa: '目安（15〜25語）を' + (wc - 25) + '語オーバーしています。不要な繰り返しを削ってスッキリまとめよう',
        offset: 0,
        length: 0,
        source: 'eiken3_email_rule'
      });
    }

    var sentences = src.split(/[.!?]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (sentences.length < 2) {
      issues.push({
        id: 'email_rule_two_questions',
        category: 'Eメール2質問応答',
        bad: '1文のみの返信',
        replacement: '',
        alternatives: [],
        reasonJa: 'Eメール問題では下線部に関する「2つの質問」が出ます。最低2文（できれば2〜3文）で両方にしっかり答えよう',
        offset: 0,
        length: 0,
        source: 'eiken3_email_rule'
      });
    }

    addEmailRegex(/\b(First|Second)\s*,/g, function (m) {
      return {
        id: 'email_rule_opinion_marker_' + m.index,
        category: 'Eメール構成',
        bad: m[0],
        replacement: m[1] === 'First' ? '' : 'Also,',
        alternatives: m[1] === 'First' ? [''] : ['Also,'],
        reasonJa: '「First, / Second,」は意見論述向けの表現です。友達へのEメール返信では使わず、自然な会話文（Also, 等）にしよう',
        offset: m.index,
        length: m[0].length,
        source: 'eiken3_email_rule'
      };
    });

    addEmailRegex(/\b(look(?:ing)?\s+forward\s+to)\s+(see|hear|meet|visit|go|read|talk|play)\b/gi, function (m) {
      var ing = EMAIL_ING_MAP[m[2].toLowerCase()] || (m[2].toLowerCase() + 'ing');
      var rep = m[1] + ' ' + ing;
      return {
        id: 'email_rule_forward_ing_' + m.index,
        category: 'Eメール表現・語法',
        bad: m[0],
        replacement: rep,
        alternatives: [rep],
        reasonJa: 'look forward to の後ろは動名詞（〜ing）にします（' + m[2] + ' → ' + ing + '）',
        offset: m.index,
        length: m[0].length,
        source: 'eiken3_email_rule'
      };
    });

    addEmailRegex(/\b(your|the|my)\s+mail\b/gi, function (m) {
      var rep = m[1] + ' email';
      return {
        id: 'email_rule_mail_word_' + m.index,
        category: 'Eメール表現・語法',
        bad: m[0],
        replacement: rep,
        alternatives: [rep],
        reasonJa: '電子メールは mail ではなく email（e-mail）を使います',
        offset: m.index,
        length: m[0].length,
        source: 'eiken3_email_rule'
      };
    });

    addEmailRegex(/\b(go|went|come|came)\s+to\s+home\b/gi, function (m) {
      var rep = m[1] + ' home';
      return {
        id: 'email_rule_go_home_' + m.index,
        category: '前置詞',
        bad: m[0],
        replacement: rep,
        alternatives: [rep],
        reasonJa: 'home は副詞なので前置詞 to は不要です（' + rep + '）',
        offset: m.index,
        length: m[0].length,
        source: 'eiken3_email_rule'
      };
    });

    addEmailRegex(/\b(?:at|in|on)\s+(next|this|last)\s+(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|week|month|year|weekend)\b/gi, function (m) {
      var rep = m[1] + ' ' + m[2];
      return {
        id: 'email_rule_no_prep_next_' + m.index,
        category: '前置詞',
        bad: m[0],
        replacement: rep,
        alternatives: [rep],
        reasonJa: 'next / this / last の前には前置詞（at / in / on）をつけません（' + rep + '）',
        offset: m.index,
        length: m[0].length,
        source: 'eiken3_email_rule'
      };
    });

    addEmailRegex(/\b(?:in|at)\s+(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b/gi, function (m) {
      var rep = 'on ' + m[1];
      return {
        id: 'email_rule_on_day_' + m.index,
        category: '前置詞',
        bad: m[0],
        replacement: rep,
        alternatives: [rep],
        reasonJa: '曜日の前の前置詞は on を使います（' + rep + '）',
        offset: m.index,
        length: m[0].length,
        source: 'eiken3_email_rule'
      };
    });

    return issues;
  }

  function enhanceWritingCoachObject(coach) {
    if (!coach || coach.__p146EmailEnhanced) return;
    coach.__p146EmailEnhanced = true;

    var origAnalyze = typeof coach.analyzeOfflineEiken3Rules === 'function' ? coach.analyzeOfflineEiken3Rules : null;
    var origMerge = typeof coach.mergeAndCorrectEssay === 'function' ? coach.mergeAndCorrectEssay : null;

    coach.analyzeEmailSpecificRules = analyzeEmailSpecificRules;

    if (origAnalyze) {
      coach.analyzeOfflineEiken3Rules = function (text, isEmail) {
        var base = origAnalyze(text, isEmail) || [];
        if (!isEmail) return base;
        var emailIssues = analyzeEmailSpecificRules(text);
        return emailIssues.concat(base);
      };
    }

    if (origMerge) {
      coach.mergeAndCorrectEssay = function (text, ltMatches, isEmail) {
        var res = origMerge(text, ltMatches, isEmail);
        if (!isEmail || !res) return res;
        var extra = analyzeEmailSpecificRules(text);
        if (!extra.length) return res;

        var existing = Array.isArray(res.issues) ? res.issues.slice() : [];
        var overlaps = function (a, b) {
          if (!a.length || !b.length) return a.id === b.id;
          return (a.offset < (b.offset + b.length)) && (b.offset < (a.offset + a.length));
        };
        for (var i = 0; i < extra.length; i++) {
          var cand = extra[i];
          if (!existing.some(function (ex) { return overlaps(ex, cand); })) {
            existing.push(cand);
          }
        }
        existing.sort(function (a, b) { return (a.offset || 0) - (b.offset || 0); });

        var corrected = String(text || '');
        var applicable = existing.filter(function (iss) {
          return iss.length > 0 && typeof iss.replacement === 'string' && iss.replacement !== iss.bad;
        });
        for (var j = applicable.length - 1; j >= 0; j--) {
          var iss = applicable[j];
          corrected = corrected.slice(0, iss.offset) + iss.replacement + corrected.slice(iss.offset + iss.length);
        }
        corrected = corrected.replace(/ {2,}/g, ' ').trim();
        if (corrected && !/[.!?]$/.test(corrected)) {
          corrected += '.';
        }

        return Object.assign({}, res, {
          correctedText: corrected,
          changed: corrected !== String(text || '').trim(),
          issues: existing,
          emailRuleCount: extra.length
        });
      };
    }
  }

  function installPhase146WritingCoachHook() {
    if (global.EigoFlowWritingCoach && typeof global.EigoFlowWritingCoach === 'object') {
      enhanceWritingCoachObject(global.EigoFlowWritingCoach);
      return;
    }
    try {
      Object.defineProperty(global, 'EigoFlowWritingCoach', {
        configurable: true,
        enumerable: true,
        get: function () { return undefined; },
        set: function (val) {
          Object.defineProperty(global, 'EigoFlowWritingCoach', {
            value: val,
            writable: true,
            configurable: true,
            enumerable: true
          });
          enhanceWritingCoachObject(val);
        }
      });
    } catch (_) {}
  }

  function resolveWeaknessReviewTarget(category) {
    var cat = String(category || '').trim();
    if (/Eメール|構成|つなぎ|語数|ライティング/.test(cat)) {
      return {
        kind: 'writing_bridge',
        label: 'ライティング型ブリッジ（満点フレーズ復習）'
      };
    }
    if (/スペル|語彙|単語/.test(cat)) {
      return {
        kind: 'vocab_trainer',
        label: '弱点単語トレーナー（落下4択×段階スペル）'
      };
    }
    return {
      kind: 'core_logic',
      label: '文法イメージ図鑑（ポイント復習）'
    };
  }

  function launchWeaknessReviewTarget(targetKind) {
    var suite = global.EigoFlowStudySuite;
    var studyCtx = p143BuildStudyCtx({ silent: false });
    if (targetKind === 'writing_bridge' && suite && typeof suite.openWritingBridgeModal === 'function') {
      suite.openWritingBridgeModal(studyCtx, 'all');
      return true;
    }
    if (targetKind === 'vocab_trainer' && suite && typeof suite.openRapidVocabModal === 'function') {
      suite.openRapidVocabModal(studyCtx, '3');
      return true;
    }
    return openCoreLogicGuide(null);
  }

  function enhanceWeaknessLogModal() {
    if (typeof document === 'undefined') return;
    var dlg = document.getElementById('p136WeaknessLogDlg');
    if (!dlg) return;
    if (dlg.querySelector('.p146-weak-jump-card')) return;
    var log = p139LoadWeaknessLog();
    if (!log.length) return;

    var counts = {};
    for (var i = 0; i < log.length; i++) {
      var c = String((log[i] && log[i].category) || '文法・表現').trim() || '文法・表現';
      counts[c] = (counts[c] || 0) + 1;
    }
    var topCat = '';
    var topCnt = 0;
    Object.keys(counts).forEach(function (k) {
      if (counts[k] > topCnt) {
        topCat = k;
        topCnt = counts[k];
      }
    });
    if (!topCat) return;

    var target = resolveWeaknessReviewTarget(topCat);
    var wrap = dlg.firstElementChild || dlg;
    var card = document.createElement('div');
    card.className = 'p146-weak-jump-card';
    card.style.cssText = 'padding:10px 12px;border-radius:12px;background:#fffbeb;border:1.5px solid #f59e0b;margin-bottom:10px;';

    var desc = document.createElement('div');
    desc.style.cssText = 'font-size:0.78rem;font-weight:800;color:#92400e;margin-bottom:6px;';
    desc.textContent = '🔥 いま最優先の弱点：「' + topCat + '」（' + topCnt + '回）→ ' + target.label;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn primary p146-weak-jump-btn';
    btn.style.cssText = 'width:100%;font-weight:900;padding:10px 12px;';
    btn.textContent = '★ おすすめ本線 ▶ 弱点「' + topCat + '」を今すぐ復習する（1分）';
    btn.addEventListener('click', function () {
      if (typeof dlg.close === 'function') {
        try { dlg.close(); } catch (_) {}
      }
      launchWeaknessReviewTarget(target.kind);
    });

    card.appendChild(desc);
    card.appendChild(btn);

    if (wrap.children && wrap.children.length > 1) {
      wrap.insertBefore(card, wrap.children[1]);
    } else {
      wrap.appendChild(card);
    }
  }

  function ensurePhase146Styles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('p146UxStyles')) return;
    var st = document.createElement('style');
    st.id = 'p146UxStyles';
    st.textContent = ''
      + '.p144-kb-key{min-height:46px!important;font-size:0.96rem!important;touch-action:manipulation;-webkit-user-select:none;user-select:none;}'
      + '@media (max-width:600px){.p144-kb-key{min-height:48px!important;font-size:1.02rem!important;}}';
    document.head.appendChild(st);
  }

  function refinePhase144VocabResult() {
    if (typeof document === 'undefined') return;
    var dlg = document.getElementById('p111RapidVocabDlg');
    if (!dlg || dlg.querySelector('.p146-vocab-res-more')) return;
    var txt = String(dlg.textContent || '');
    var hasP149Result = !!(dlg.querySelector && dlg.querySelector('.p149-vocab-result'));
    if (!hasP149Result && txt.indexOf('0ミス完全突破') === -1 && txt.indexOf('語 完了') === -1) return;

    var root = dlg.firstElementChild;
    if (!root || !root.children) return;

    var actionRow = null;
    for (var i = 0; i < root.children.length; i++) {
      var ch = root.children[i];
      if (!ch || ch.tagName === 'DETAILS') continue;
      var btns = Array.prototype.slice.call(ch.querySelectorAll('button'));
      if (btns.length >= 2) {
        actionRow = ch;
        break;
      }
    }
    if (!actionRow) return;

    var rBtns = Array.prototype.slice.call(actionRow.querySelectorAll('button')).filter(function (b) { return !b.hidden && !b.disabled; });
    if (rBtns.length < 2) return;

    var primaryBtn = pickRecommendedButton(rBtns);
    if (!primaryBtn) primaryBtn = rBtns[0];
    applyRecommendedBadge(primaryBtn, '★ おすすめ本線');

    var extra = rBtns.filter(function (b) { return b !== primaryBtn; });
    if (!extra.length) return;

    var more = document.createElement('details');
    more.className = 'p146-vocab-res-more';
    more.style.cssText = 'margin-top:10px;text-align:left;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;';
    var sum = document.createElement('summary');
    sum.style.cssText = 'cursor:pointer;font-size:0.74rem;font-weight:800;color:#475569;list-style:none;';
    sum.textContent = 'その他の操作を見る';
    var inner = document.createElement('div');
    inner.className = 'p146-vocab-res-more-body';
    inner.style.cssText = 'margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;';
    for (var e = 0; e < extra.length; e++) {
      inner.appendChild(extra[e]);
    }
    more.appendChild(sum);
    more.appendChild(inner);
    root.appendChild(more);
  }

  var p146MultiWordCache = null;

  function buildPhase146MultiWordBank(win) {
    var w = win || global;
    var byJa = Object.create(null);
    function add(en, ja) {
      if (!en || !ja) return;
      var sEn = String(en).trim();
      var sJa = String(ja).trim();
      if (!sEn || !sJa || sEn.indexOf(' ') === -1) return;
      if (!byJa[sJa]) byJa[sJa] = [];
      if (byJa[sJa].indexOf(sEn) === -1) byJa[sJa].push(sEn);
    }
    try {
      var banks = w && w.EIGO_FLOW_VOCAB_BANKS;
      if (banks && typeof banks === 'object') {
        ['EIKEN3_FULL_VOCAB', 'EIKEN4_FULL_VOCAB', 'EIKEN5_FULL_VOCAB'].forEach(function (k) {
          var arr = banks[k];
          if (!Array.isArray(arr)) return;
          arr.forEach(function (cat) {
            (cat && (cat.items || cat.words) || []).forEach(function (item) {
              if (Array.isArray(item)) add(item[0], item[1]);
              else if (item && item.en) add(item.en, item.ja);
            });
          });
        });
      }
    } catch (_) {}
    return byJa;
  }

  function resolveMultiWordIdiom(jaText, nonSpaceLen, win) {
    var map = win ? buildPhase146MultiWordBank(win) : (p146MultiWordCache || (p146MultiWordCache = buildPhase146MultiWordBank(global)));
    var key = String(jaText || '').trim();
    var list = map[key] || [];
    for (var i = 0; i < list.length; i++) {
      var words = list[i].split(/\s+/).filter(Boolean);
      var sum = words.reduce(function (a, x) { return a + x.length; }, 0);
      if (words.length > 1 && (nonSpaceLen < 0 || sum === nonSpaceLen)) {
        return words;
      }
    }
    return null;
  }

  function applyPhase146IdiomTileSplitFallback() {
    if (typeof document === 'undefined') return;
    var tileSlots = document.getElementById('kfTileSlots');
    if (!tileSlots || tileSlots.querySelector('.kf-word-group')) return;
    var slotBtns = [];
    for (var i = 0; i < tileSlots.children.length; i++) {
      var ch = tileSlots.children[i];
      if (ch && ch.classList && ch.classList.contains('kf-slot')) slotBtns.push(ch);
    }
    if (!slotBtns.length) return;
    var promptEl = document.getElementById('kfPromptMain');
    var words = resolveMultiWordIdiom(promptEl ? promptEl.textContent : '', slotBtns.length);
    if (!words || words.length <= 1) return;

    var frag = document.createDocumentFragment();
    var offset = 0;
    words.forEach(function (w) {
      var grp = document.createElement('div');
      grp.className = 'kf-word-group';
      for (var k = 0; k < w.length && offset < slotBtns.length; k++) {
        grp.appendChild(slotBtns[offset++]);
      }
      frag.appendChild(grp);
    });
    while (offset < slotBtns.length) frag.appendChild(slotBtns[offset++]);
    if (typeof tileSlots.replaceChildren === 'function') {
      tileSlots.replaceChildren(frag);
    }
    var syl = document.getElementById('kfSyllableHint');
    if (syl) {
      syl.textContent = words.length + '語（' + words.map(function (w) { return w.length; }).join(' + ') + '文字）';
    }
  }

  function runPhase146DomEnhancers() {
    ensurePhase146Styles();
    enhanceWeaknessLogModal();
    refinePhase144VocabResult();
    applyPhase146IdiomTileSplitFallback();
    enhanceResultGrowthDelta();
  }

  installPhase146WritingCoachHook();

  global.EigoFlowPhase146 = {
    VERSION: 'phase146',
    analyzeEmailSpecificRules: analyzeEmailSpecificRules,
    resolveWeaknessReviewTarget: resolveWeaknessReviewTarget,
    enhanceWeaknessLogModal: enhanceWeaknessLogModal,
    refinePhase144VocabResult: refinePhase144VocabResult,
    buildPhase146MultiWordBank: buildPhase146MultiWordBank,
    resolveMultiWordIdiom: resolveMultiWordIdiom,
    applyPhase146IdiomTileSplitFallback: applyPhase146IdiomTileSplitFallback,
    installPhase146WritingCoachHook: installPhase146WritingCoachHook,
    runPhase146DomEnhancers: runPhase146DomEnhancers
  };

  // ============================================================================
  // Phase 147: Grade 3 (2024 E-Mail) High-Frequency Productive Words Extension
  // ============================================================================
  var EMAIL_G3_PRODUCTIVE_WORDS = {
    'reply': 1, 'concert': 1, 'museum': 1, 'station': 1, 'arrive': 1, 'excited': 1,
    'recommend': 1, 'celebrate': 1, 'address': 1, 'ticket': 1, 'festival': 1,
    'restaurant': 1, 'holiday': 1, 'present': 1, 'gift': 1, 'beach': 1,
    'mountain': 1, 'picture': 1, 'photo': 1, 'camera': 1, 'classmate': 1,
    'neighbor': 1, 'club': 1, 'team': 1, 'game': 1, 'show': 1,
    'write': 1, 'send': 1, 'hear': 1, 'meet': 1, 'wait': 1,
    'cook': 1, 'bake': 1, 'clean': 1, 'buy': 1, 'free': 1,
    'open': 1, 'close': 1, 'early': 1, 'late': 1, 'glad': 1,
    'sure': 1, 'forward': 1, 'sunday': 1, 'saturday': 1, 'afternoon': 1
  };

  function isExtraG3EmailProductive(wordObj) {
    if (!wordObj || !wordObj.en) return false;
    var clean = String(wordObj.en).trim().toLowerCase();
    if (!/^[a-z]+$/.test(clean)) return false;
    if (clean.length < 2 || clean.length > 11) return false;
    return !!EMAIL_G3_PRODUCTIVE_WORDS[clean];
  }

  function enhanceStudySuiteObject(suite) {
    if (!suite || typeof suite !== 'object' || suite.__p147EmailVocabEnhanced || typeof suite.isProductiveVocab !== 'function') return;
    suite.__p147EmailVocabEnhanced = true;
    suite.EMAIL_G3_PRODUCTIVE_WORDS = EMAIL_G3_PRODUCTIVE_WORDS;

    var origIsProd = typeof suite.isProductiveVocab === 'function' ? suite.isProductiveVocab : null;
    var origMaxLv = typeof suite.getVocabMaxLevel === 'function' ? suite.getVocabMaxLevel : null;
    var origAdvance = typeof suite.advanceKotobaMastery === 'function' ? suite.advanceKotobaMastery : null;

    if (origIsProd) {
      suite.isProductiveVocab = function (wordObj) {
        return !!(origIsProd(wordObj) || isExtraG3EmailProductive(wordObj));
      };
    }
    if (origMaxLv) {
      suite.getVocabMaxLevel = function (wordObj) {
        if (origIsProd && origIsProd(wordObj)) return 5;
        if (isExtraG3EmailProductive(wordObj)) return 5;
        return origMaxLv(wordObj);
      };
    }
    if (origAdvance) {
      suite.advanceKotobaMastery = function (ks, wordObj, isCorrect) {
        if (ks && wordObj && wordObj.en && isExtraG3EmailProductive(wordObj) && (!origIsProd || !origIsProd(wordObj))) {
          if (!ks.kotobaMastery || typeof ks.kotobaMastery !== 'object') ks.kotobaMastery = {};
          var key = String(wordObj.en).trim().toLowerCase();
          var maxLv = 5;
          var prev = Math.max(1, Math.min(maxLv, Number(ks.kotobaMastery[key]) || 1));
          var next = isCorrect ? Math.min(maxLv, prev + 1) : Math.max(1, prev - 1);
          ks.kotobaMastery[key] = next;
          return {
            prev: prev,
            next: next,
            maxLevel: maxLv,
            mastered: !!(isCorrect && next >= maxLv)
          };
        }
        return origAdvance(ks, wordObj, isCorrect);
      };
    }
  }

  function installPhase147StudySuiteHook() {
    if (global.EigoFlowStudySuite && typeof global.EigoFlowStudySuite === 'object') {
      enhanceStudySuiteObject(global.EigoFlowStudySuite);
      return;
    }
    try {
      Object.defineProperty(global, 'EigoFlowStudySuite', {
        configurable: true,
        enumerable: true,
        get: function () { return undefined; },
        set: function (val) {
          Object.defineProperty(global, 'EigoFlowStudySuite', {
            value: val,
            writable: true,
            configurable: true,
            enumerable: true
          });
          enhanceStudySuiteObject(val);
        }
      });
    } catch (_) {}
  }

  installPhase147StudySuiteHook();

  global.EigoFlowPhase147 = {
    VERSION: 'phase147',
    EIKEN_EXAM_DATE: EIKEN_EXAM_DATE,
    EXAM_COUNTDOWN_BOOST_DAYS: EXAM_COUNTDOWN_BOOST_DAYS,
    EMAIL_G3_PRODUCTIVE_WORDS: EMAIL_G3_PRODUCTIVE_WORDS,
    getDaysUntilEikenExam: getDaysUntilEikenExam,
    pickCountdownBoostDomain: pickCountdownBoostDomain,
    isExtraG3EmailProductive: isExtraG3EmailProductive,
    installPhase147StudySuiteHook: installPhase147StudySuiteHook
  };

  if (typeof document !== 'undefined' && document.readyState !== 'loading' && document.body) {
    try { runPhase146DomEnhancers(); } catch (_) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
