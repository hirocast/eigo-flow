// ============================================================================
// Eigo Flow Phase 361 (#555, #558):
// 1-Cycle Reading Bridge (Vocab -> Grammar -> Passage) & Grammar Encounter Tracker
// Vanilla JS standalone module: offline-safe, localStorage backward-compatible.
// ============================================================================
(function (global) {
  'use strict';

  var TARGET_ENCOUNTERS = 3;
  var _activeBridgeChain = null;
  var _sessionEncounteredPassages = {};

  function getGrammarKey(bGram) {
    if (!bGram || typeof bGram !== 'object') return '';
    return String(bGram.unitId || bGram.label || '').trim();
  }

  function getEncounterCount(ks, gramKey) {
    if (!gramKey || !ks || !ks.readingGrammarEncounters || typeof ks.readingGrammarEncounters !== 'object') return 0;
    return Math.max(0, Number(ks.readingGrammarEncounters[gramKey]) || 0);
  }

  function getPassageReadCount(ks, passageId) {
    if (!passageId || !ks || !ks.readingPassageCount || typeof ks.readingPassageCount !== 'object') return 0;
    return Math.max(0, Number(ks.readingPassageCount[passageId]) || 0);
  }

  /**
   * Record that the learner encountered a reading passage and its linked grammar construction (#558).
   * Deduplicated per passage per runtime session unless force=true.
   */
  function recordReadingGrammarEncounter(ks, passageId, bridgeApi, saveDataFn, opts) {
    if (!ks || typeof ks !== 'object' || !passageId) return null;
    var force = !!(opts && opts.force);
    var sessionKey = String(passageId);
    if (!force && _sessionEncounteredPassages[sessionKey]) {
      return { recorded: false, passageId: sessionKey };
    }
    _sessionEncounteredPassages[sessionKey] = true;

    if (!ks.readingPassageCount || typeof ks.readingPassageCount !== 'object') ks.readingPassageCount = {};
    ks.readingPassageCount[sessionKey] = getPassageReadCount(ks, sessionKey) + 1;

    var bGram = (bridgeApi && typeof bridgeApi.getBridgeGrammar === 'function')
      ? bridgeApi.getBridgeGrammar(sessionKey)
      : null;
    var gKey = getGrammarKey(bGram);
    if (gKey) {
      if (!ks.readingGrammarEncounters || typeof ks.readingGrammarEncounters !== 'object') ks.readingGrammarEncounters = {};
      ks.readingGrammarEncounters[gKey] = getEncounterCount(ks, gKey) + 1;
    }
    if (typeof saveDataFn === 'function') {
      try { saveDataFn(); } catch (_) {}
    }
    return {
      recorded: true,
      passageId: sessionKey,
      grammarKey: gKey,
      grammarCount: gKey ? getEncounterCount(ks, gKey) : 0,
      passageCount: getPassageReadCount(ks, sessionKey)
    };
  }

  /**
   * Pick the next reading bridge pair prioritizing grammar constructions with lowest encounter count (#555, #558).
   * - First considers unmastered passages with >=4 bridge words, sorted by lowest grammar encounter count.
   * - If all passages are mastered, picks a re-read passage whose grammar construction is still under TARGET_ENCOUNTERS (or least read).
   */
  function pickNextBridgePair(passages, ks, isMasteredFn, bridgeApi) {
    var list = Array.isArray(passages) ? passages : [];
    if (!list.length || !bridgeApi || typeof bridgeApi.getBridgeWords !== 'function') return null;

    var kfClr = (ks && ks.kfCleared && typeof ks.kfCleared === 'object') ? ks.kfCleared : {};
    var bgDone = (ks && ks.bridgeGrammarDone && typeof ks.bridgeGrammarDone === 'object') ? ks.bridgeGrammarDone : {};
    var unmasteredCands = [];
    var rereadCands = [];

    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p || !p.id) continue;
      var bWords = bridgeApi.getBridgeWords(p.id) || [];
      if (bWords.length < 4) continue;
      var bGram = (typeof bridgeApi.getBridgeGrammar === 'function') ? bridgeApi.getBridgeGrammar(p.id) : null;
      var gKey = getGrammarKey(bGram);
      var gEnc = getEncounterCount(ks, gKey);
      var pCnt = getPassageReadCount(ks, p.id);
      var hasUnmastered = (p.questions || []).some(function (q) { return !isMasteredFn(q.id); });
      var entry = {
        idx: i,
        passageId: p.id,
        passageTitle: String(p.title || p.id).replace(/^【[^】]+】\s*/, ''),
        vocabCatId: 'bridge_' + p.id,
        vocabDone: !!kfClr['bridge_' + p.id + '_lv1'],
        grammarDone: !!bgDone[p.id],
        grammarLabel: (bGram && bGram.label) || '',
        grammarUnitId: gKey,
        wordCount: bWords.length,
        grammarEncounters: gEnc,
        targetEncounters: TARGET_ENCOUNTERS,
        passageCount: pCnt,
        isReread: !hasUnmastered
      };
      if (hasUnmastered) unmasteredCands.push(entry);
      else rereadCands.push(entry);
    }

    var sortByGrammarDeficit = function (a, b) {
      if (a.grammarEncounters !== b.grammarEncounters) return a.grammarEncounters - b.grammarEncounters;
      if (a.passageCount !== b.passageCount) return a.passageCount - b.passageCount;
      return a.idx - b.idx;
    };

    if (unmasteredCands.length) {
      unmasteredCands.sort(sortByGrammarDeficit);
      return unmasteredCands[0];
    }
    if (rereadCands.length) {
      rereadCands.sort(sortByGrammarDeficit);
      return rereadCands[0];
    }
    return null;
  }

  function getGrammarEncounterStats(ks, passages, bridgeApi) {
    var list = Array.isArray(passages) ? passages : [];
    var byGrammar = {};
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (!p || !p.id || !bridgeApi || typeof bridgeApi.getBridgeGrammar !== 'function') continue;
      var bGram = bridgeApi.getBridgeGrammar(p.id);
      var gKey = getGrammarKey(bGram);
      if (!gKey) continue;
      if (!byGrammar[gKey]) {
        byGrammar[gKey] = { key: gKey, label: (bGram && bGram.label) || gKey, encounters: getEncounterCount(ks, gKey), passages: [] };
      }
      byGrammar[gKey].passages.push(p.id);
    }
    var keys = Object.keys(byGrammar);
    var underTargetCount = keys.filter(function (k) { return byGrammar[k].encounters < TARGET_ENCOUNTERS; }).length;
    return { byGrammar: byGrammar, totalGrammars: keys.length, underTargetCount: underTargetCount, targetEncounters: TARGET_ENCOUNTERS };
  }

  function setBridgeChain(chain) {
    _activeBridgeChain = chain && chain.passageId ? chain : null;
  }

  function peekBridgeChain(catId) {
    if (!_activeBridgeChain) return null;
    if (catId && ('bridge_' + _activeBridgeChain.passageId) !== String(catId)) return null;
    return _activeBridgeChain;
  }

  function consumeBridgeChain(catId) {
    var cur = peekBridgeChain(catId);
    if (cur) _activeBridgeChain = null;
    return cur;
  }

  var READING_FIRST_WEIGHTS = {
    reading: -0.22,
    gvocab: -0.04,
    g3vocab: -0.04,
    listening: 0,
    vocab: 0.06,
    writing: 0.08,
    spell: 0.12,
    interview: 0.15,
    order: 0.25,
    careless: 0.25
  };

  var STORY_STOPWORDS = {
    the: 1, and: 1, that: 1, this: 1, with: 1, from: 1, have: 1, were: 1, they: 1,
    their: 1, there: 1, what: 1, when: 1, where: 1, which: 1, will: 1, would: 1,
    could: 1, should: 1, about: 1, into: 1, very: 1, some: 1, then: 1, than: 1,
    them: 1, been: 1, your: 1, also: 1, just: 1, like: 1, more: 1, only: 1, over: 1
  };
  var _sessionStoryEncounters = {};

  function rankReadingFirstDomains(domains, opts) {
    var list = Array.isArray(domains) ? domains : [];
    var silent = !!(opts && opts.silent);
    var lastDom = String((opts && opts.lastDomain) || '');
    var filtered = list.filter(function (d) {
      return d && d.done < d.total && !(silent && d.needsAudio);
    });
    filtered.sort(function (a, b) {
      var ra = (a.total > 0 ? (a.done / a.total) : 1) + (typeof READING_FIRST_WEIGHTS[a.id] === 'number' ? READING_FIRST_WEIGHTS[a.id] : 0);
      var rb = (b.total > 0 ? (b.done / b.total) : 1) + (typeof READING_FIRST_WEIGHTS[b.id] === 'number' ? READING_FIRST_WEIGHTS[b.id] : 0);
      return ra - rb;
    });
    if (filtered.length > 1 && lastDom && filtered[0] && filtered[0].id === lastDom) {
      filtered.push(filtered.shift());
    }
    return filtered;
  }

  function recordStoryEncounters(ks, story, wordEpisodes, saveDataFn, opts) {
    if (!ks || typeof ks !== 'object' || !story || !story.id) return null;
    var force = !!(opts && opts.force);
    var sid = String(story.id);
    if (!force && _sessionStoryEncounters[sid]) {
      return _sessionStoryEncounters[sid];
    }
    var epMap = {};
    if (Array.isArray(wordEpisodes)) {
      for (var i = 0; i < wordEpisodes.length; i++) {
        var ew = wordEpisodes[i] && wordEpisodes[i].w ? String(wordEpisodes[i].w).toLowerCase() : '';
        if (ew) epMap[ew] = true;
      }
    }
    var sents = Array.isArray(story.sentences) ? story.sentences : [];
    var seen = {};
    var matched = [];
    var fallback = [];
    for (var si = 0; si < sents.length; si++) {
      var en = String((sents[si] && sents[si].en) || '');
      var tokens = en.toLowerCase().match(/[a-z]{4,}/g) || [];
      for (var ti = 0; ti < tokens.length; ti++) {
        var w = tokens[ti];
        if (seen[w] || STORY_STOPWORDS[w]) continue;
        seen[w] = true;
        if (epMap[w]) matched.push(w);
        else fallback.push(w);
      }
    }
    var picked = (matched.length ? matched : fallback).slice(0, 12);
    if (!ks.storyEncounterWords || typeof ks.storyEncounterWords !== 'object') ks.storyEncounterWords = {};
    if (!ks.storyEncounterThemes || typeof ks.storyEncounterThemes !== 'object') ks.storyEncounterThemes = {};
    if (!Array.isArray(ks.storyReviewQueue)) ks.storyReviewQueue = [];

    var now = Date.now();
    var grade = String(story.grade || '');
    for (var pi = 0; pi < picked.length; pi++) {
      var pw = picked[pi];
      var prevW = ks.storyEncounterWords[pw] || {};
      ks.storyEncounterWords[pw] = { count: (Number(prevW.count) || 0) + 1, lastAt: now, storyId: sid, grade: grade };
      var qIdx = ks.storyReviewQueue.indexOf(pw);
      if (qIdx >= 0) ks.storyReviewQueue.splice(qIdx, 1);
      ks.storyReviewQueue.unshift(pw);
    }
    if (ks.storyReviewQueue.length > 120) ks.storyReviewQueue.length = 120;

    var theme = String(story.theme || '').trim();
    if (theme) {
      var prevT = ks.storyEncounterThemes[theme] || {};
      ks.storyEncounterThemes[theme] = { count: (Number(prevT.count) || 0) + 1, lastAt: now, storyId: sid, grade: grade };
    }
    try { if (typeof window !== 'undefined') window._p570LastFinishedDomain = 'story'; } catch (_) {}
    if (typeof saveDataFn === 'function') {
      try { saveDataFn(); } catch (_) {}
    }
    var res = { recorded: true, storyId: sid, words: picked, theme: theme, reviewQueueSize: ks.storyReviewQueue.length };
    _sessionStoryEncounters[sid] = res;
    return res;
  }

  function getStoryEncounterSummary(ks, grade) {
    var wMap = (ks && ks.storyEncounterWords && typeof ks.storyEncounterWords === 'object') ? ks.storyEncounterWords : {};
    var tMap = (ks && ks.storyEncounterThemes && typeof ks.storyEncounterThemes === 'object') ? ks.storyEncounterThemes : {};
    var q = Array.isArray(ks && ks.storyReviewQueue) ? ks.storyReviewQueue : [];
    var gStr = grade ? String(grade) : '';
    var keys = Object.keys(wMap).filter(function (w) { return !gStr || !wMap[w] || !wMap[w].grade || String(wMap[w].grade) === gStr; });
    var totalEncounters = keys.reduce(function (s, w) { return s + (Number(wMap[w] && wMap[w].count) || 0); }, 0);
    return {
      uniqueWords: keys.length,
      totalEncounters: totalEncounters,
      themesCount: Object.keys(tMap).length,
      reviewReadyCount: q.length,
      reviewWords: q.slice(0, 20)
    };
  }

  function pickReadingFirstStoryCard(opts) {
    var tg = String((opts && opts.tg) || '3');
    var slot = Number(opts && opts.todayPrintDone) || 0;
    var lastDom = String((opts && opts.lastDomain) || '');
    var actions = (opts && opts.actions) || {};
    var storyApi = (opts && opts.storyApi) || (typeof window !== 'undefined' ? window.EIGO_FLOW_STORY_READERS : null);
    var ks = (opts && opts.ks) || {};
    if (!storyApi || typeof storyApi.getStoriesByGrade !== 'function' || typeof actions.openStoryLibrary !== 'function') return null;
    if (lastDom === 'story') return null;
    if ((slot % 2) !== 1 && lastDom !== 'reading') return null;
    var list = storyApi.getStoriesByGrade(tg) || [];
    var doneMap = (ks && ks.storyProgress && typeof ks.storyProgress === 'object') ? ks.storyProgress : {};
    var nextStory = list.find(function (st) { return !(doneMap[st.id] && doneMap[st.id].done); }) || null;
    if (!nextStory) return null;
    var encSum = getStoryEncounterSummary(ks, tg);
    var encNote = encSum.uniqueWords > 0
      ? ('（これまで多読で' + encSum.uniqueWords + '語と出会い・自動復習登録済み）')
      : '（読んだ単語・構文は自動で復習リストへ記録）';
    return {
      id: 'reading_first_story',
      badge: '📖 多読本線｜' + tg + '級 ストーリー多読（読む中で単語・構文を定着）',
      urgent: false,
      title: '次はストーリー「' + nextStory.title + '」を読もう！',
      desc: (nextStory.titleJa || '') + '｜🔑 ' + (nextStory.theme || 'ストーリー読解') + encNote,
      cta: 'ストーリー多読をはじめる',
      run: function () { actions.openStoryLibrary(tg); }
    };
  }

  function buildMainlineSlotCard(ctx) {
    if (!ctx || !ctx.actions) return null;
    var tg = String(ctx.tg || '3');
    var slot = ((Number(ctx.todayPrintDone) || 0) % 5 + 5) % 5;
    var lastDom = String((typeof window !== 'undefined' && (window._p570LastFinishedDomain || window._p482LastFinishedKind)) || '');
    var actions = ctx.actions;
    var ks = typeof ctx.getKmState === 'function' ? ctx.getKmState() : {};
    // Slot 1: guarantee Vocab in every 5-sheet mainline cycle (#597)
    if (slot === 1 && lastDom !== 'vocab' && lastDom !== 'gvocab' && lastDom !== 'g3vocab') {
      var vocabRun = tg === '3'
        ? (actions.g3VocabAuto || actions.vocabTile)
        : (actions.gVocabAuto ? function () { actions.gVocabAuto(tg); } : actions.vocabTile);
      if (typeof vocabRun === 'function') {
        return {
          id: 'p597_mainline_vocab',
          priority: 91,
          badge: '🃏 おすすめ本線｜' + tg + '級 単語トレーニング（5枚枠）',
          urgent: false,
          title: tg + '級 単語ステージを進めよう！',
          desc: 'おすすめ5枚に必ず1枚入る単語枠。語彙の土台を途切れず積み上げます。',
          cta: tg + '級 単語をはじめる',
          run: function () {
            try { if (typeof window !== 'undefined') window._p570LastFinishedDomain = 'vocab'; } catch (_) {}
            vocabRun();
          }
        };
      }
    }
    // Slot 3: guarantee Extensive Reading / Long Reading in every 5-sheet mainline cycle (#597)
    if (slot === 3 && lastDom !== 'story' && lastDom !== 'reading') {
      var storyApi = (typeof window !== 'undefined' ? window.EIGO_FLOW_STORY_READERS : null);
      if (storyApi && typeof storyApi.getStoriesByGrade === 'function' && typeof actions.openStoryLibrary === 'function') {
        var list = storyApi.getStoriesByGrade(tg) || [];
        var doneMap = (ks && ks.storyProgress && typeof ks.storyProgress === 'object') ? ks.storyProgress : {};
        var nextStory = list.find(function (st) { return !(doneMap[st.id] && doneMap[st.id].done); }) || null;
        if (nextStory) {
          return {
            id: 'p597_mainline_story',
            priority: 91,
            badge: '📖 おすすめ本線｜' + tg + '級 多読・ストーリー（5枚枠）',
            urgent: false,
            title: 'ストーリー「' + nextStory.title + '」を読もう！',
            desc: (nextStory.titleJa || '') + '｜おすすめ5枚に必ず入る多読枠（単語・構文を文脈で定着）',
            cta: 'ストーリー多読をはじめる',
            run: function () {
              try { if (typeof window !== 'undefined') window._p570LastFinishedDomain = 'story'; } catch (_) {}
              actions.openStoryLibrary(tg);
            }
          };
        }
      }
      var readingRun = tg === '3'
        ? (actions.readingBatch || actions.reading)
        : (actions.gPartBatch ? function () { actions.gPartBatch(tg, 'reading', 6); } : null);
      if (typeof readingRun === 'function') {
        return {
          id: 'p597_mainline_reading',
          priority: 91,
          badge: '📖 おすすめ本線｜' + tg + '級 長文読解（5枚枠）',
          urgent: false,
          title: tg + '級 長文読解にチャレンジ！',
          desc: 'おすすめ5枚に必ず入る長文枠。覚えた単語を文章の中で定着させます。',
          cta: tg + '級 長文読解をはじめる',
          run: function () {
            try { if (typeof window !== 'undefined') window._p570LastFinishedDomain = 'reading'; } catch (_) {}
            readingRun();
          }
        };
      }
    }
    return null;
  }

  function buildUpcomingFiveSlots(opts) {
    var startDone = Math.max(0, Number(opts && opts.todayPrintDone) || 0);
    var hasWeak = !!(opts && opts.hasWeak);
    var hasFsrs = !!(opts && opts.hasFsrs);
    var silent = !!(opts && opts.silent);
    var labels = {
      0: hasFsrs ? '忘れかけ復習' : (silent ? '短文・文法' : 'リスニング/短文'),
      1: '単語',
      2: hasWeak ? '苦手リベンジ' : '短文・語順',
      3: '多読・長文',
      4: hasWeak ? '苦手リベンジ' : '実践・仕上げ'
    };
    var out = [];
    for (var i = 0; i < 5; i++) {
      var s = (startDone + i) % 5;
      out.push({ index: i + 1, slot: s, label: labels[s] });
    }
    return out;
  }

  function registerMainlineAutoNav(hooks) {
    if (hooks && typeof hooks.register === 'function') {
      hooks.register(buildMainlineSlotCard);
    }
  }
  if (global.EigoFlowAutoNavHooks && typeof global.EigoFlowAutoNavHooks.register === 'function') {
    registerMainlineAutoNav(global.EigoFlowAutoNavHooks);
  }

  function resetSessionDedupe() {
    _sessionEncounteredPassages = {};
    _sessionStoryEncounters = {};
  }

  global.EigoFlowReadingGrammarCycle = {
    VERSION: 'phase399',
    TARGET_ENCOUNTERS: TARGET_ENCOUNTERS,
    READING_FIRST_WEIGHTS: READING_FIRST_WEIGHTS,
    recordReadingGrammarEncounter: recordReadingGrammarEncounter,
    pickNextBridgePair: pickNextBridgePair,
    getGrammarEncounterStats: getGrammarEncounterStats,
    rankReadingFirstDomains: rankReadingFirstDomains,
    recordStoryEncounters: recordStoryEncounters,
    getStoryEncounterSummary: getStoryEncounterSummary,
    pickReadingFirstStoryCard: pickReadingFirstStoryCard,
    buildMainlineSlotCard: buildMainlineSlotCard,
    buildUpcomingFiveSlots: buildUpcomingFiveSlots,
    registerMainlineAutoNav: registerMainlineAutoNav,
    setBridgeChain: setBridgeChain,
    peekBridgeChain: peekBridgeChain,
    consumeBridgeChain: consumeBridgeChain,
    resetSessionDedupe: resetSessionDedupe
  };
})(typeof window !== 'undefined' ? window : globalThis);
