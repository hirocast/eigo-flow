// ============================================================================
// Eigo Flow Phase 144 & 147: Receptive/Productive Hybrid Vocab & HAMARU x Kotoba Flow
// ============================================================================
(function (global) {
  'use strict';

  var _S = function () { return global.EigoFlowStudySuite || {}; };
  function makeMask(en) { return typeof _S().makeMask === 'function' ? _S().makeMask(en) : String(en || ''); }
  function shuffleArr(arr) {
    if (typeof _S().shuffleArr === 'function') return _S().shuffleArr(arr);
    var out = Array.isArray(arr) ? arr.slice() : [];
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }
  function buildVocabPool(d) { return typeof _S().buildVocabPool === 'function' ? _S().buildVocabPool(d) : []; }
  function prioritizeVocabByFsrs(c, f, l, n) { return typeof _S().prioritizeVocabByFsrs === 'function' ? _S().prioritizeVocabByFsrs(c, f, l, n) : (Array.isArray(c) ? c.slice(0, l || 10) : []); }
  function areSynonymousVocabJa(a, b) { return typeof _S().areSynonymousVocabJa === 'function' ? _S().areSynonymousVocabJa(a, b) : (String(a || '').trim() === String(b || '').trim()); }
  function buildMikan4ChoiceRound(p, t) { return typeof _S().buildMikan4ChoiceRound === 'function' ? _S().buildMikan4ChoiceRound(p, t) : [t ? t.ja : '']; }
  function evaluateMikanAttempt(ok, ms, lim) { return typeof _S().evaluateMikanAttempt === 'function' ? _S().evaluateMikanAttempt(ok, ms, lim) : { passed: !!ok, timedOut: false, fastMastery: false }; }

  // Phase 144: HAMARU Falling 4-Choice (Lv.1-2) x Kotoba Flow Step-Up (Lv.3-5) Hybrid Vocab Trainer
  // - Receptive vocab (read-only): masters at Lv.2 (4-choice with 4.0s falling timer, zero gaze shift)
  // - Productive vocab (must-spell core & G3 writing essentials): advances Lv.3 (Tiles) -> Lv.4 (Hint KB) -> Lv.5 (No-hint KB) with NO timer
  var PRODUCTIVE_G3_ESSENTIALS = {
    'reason':1,'opinion':1,'future':1,'culture':1,'health':1,'hobby':1,'friend':1,'family':1,
    'weekend':1,'popular':1,'useful':1,'exciting':1,'important':1,'different':1,'favorite':1,
    'delicious':1,'interesting':1,'experience':1,'language':1,'country':1,'travel':1,'weather':1,
    'summer':1,'winter':1,'spring':1,'autumn':1,'question':1,'answer':1,'message':1,'email':1,
    'school':1,'library':1,'park':1,'city':1,'home':1,'town':1,'world':1,'nature':1,'animal':1,
    'music':1,'movie':1,'sport':1,'food':1,'book':1,'place':1,'time':1,'money':1,'idea':1,
    'problem':1,'advice':1,'event':1,'party':1,'trip':1,'visit':1,'study':1,'learn':1,'practice':1,
    'enjoy':1,'spend':1,'bring':1,'share':1,'plan':1,'check':1,'need':1,'want':1,'try':1,'hope':1,
    'think':1,'agree':1,'believe':1,'remember':1,'forget':1,'help':1,'make':1,'keep':1,'start':1,
    'finish':1,'join':1,'invite':1,'thank':1,'sorry':1,'happy':1,'busy':1,'tired':1,'easy':1,
    'hard':1,'good':1,'great':1,'nice':1,'fun':1,'kind':1,'famous':1,'special':1,'healthy':1,
    'often':1,'usually':1,'sometimes':1,'always':1,'never':1,'really':1,'actually':1,'however':1,
    'because':1,'before':1,'after':1,'during':1,'first':1,'second':1,'also':1,'soon':1,'together':1,
    'tomorrow':1,'yesterday':1,'today':1,'tonight':1,'morning':1,'evening':1,'week':1,'month':1,'year':1
  };

  function isProductiveVocab(wordObj) {
    if (!wordObj || !wordObj.en) return false;
    var clean = String(wordObj.en).trim().toLowerCase();
    if (!/^[a-z]+$/.test(clean)) return false; // multi-word phrases/hyphens stay receptive
    if (clean.length < 2 || clean.length > 11) return false;
    var g = String(wordObj.grade || '3');
    if (g === '5' || g === '4') return clean.length <= 10;
    return !!PRODUCTIVE_G3_ESSENTIALS[clean];
  }

  function getVocabMaxLevel(wordObj) {
    return isProductiveVocab(wordObj) ? 5 : 2;
  }

  function getKotobaMastery(ks, en) {
    var key = String(en || '').trim().toLowerCase();
    var map = (ks && ks.kotobaMastery && typeof ks.kotobaMastery === 'object') ? ks.kotobaMastery : {};
    var v = Number(map[key]) || 1;
    return Math.max(1, Math.min(5, v));
  }

  function advanceKotobaMastery(ks, wordObj, isCorrect) {
    if (!ks || !wordObj || !wordObj.en) return { prev: 1, next: 1, maxLevel: 2, mastered: false };
    if (!ks.kotobaMastery || typeof ks.kotobaMastery !== 'object') ks.kotobaMastery = {};
    var key = String(wordObj.en).trim().toLowerCase();
    var maxLv = getVocabMaxLevel(wordObj);
    var prev = Math.max(1, Math.min(maxLv, Number(ks.kotobaMastery[key]) || 1));
    var next = isCorrect ? Math.min(maxLv, prev + 1) : Math.max(1, prev - 1);
    ks.kotobaMastery[key] = next;
    return {
      prev: prev,
      next: next,
      maxLevel: maxLv,
      mastered: isCorrect && next >= maxLv
    };
  }

  function buildKotobaRoundOptions(pool, targetWord, level) {
    if (!targetWord) return null;
    if (level === 1) {
      var r1 = buildMikan4ChoiceRound(pool, targetWord);
      return r1 ? { mode: 'en2ja', prompt: targetWord.en, correct: r1.correctJa, options: r1.options, optionEnMap: r1.optionEnMap || {} } : null;
    }
    var correctEn = String(targetWord.en || '').trim();
    var correctJa = String(targetWord.ja || '').trim();
    var targetGrade = String(targetWord.grade || '');
    var opts = [correctEn];
    var optionJaMap = {};
    optionJaMap[correctEn] = correctJa;
    var src = Array.isArray(pool) ? pool : [];
    var sameGrade = shuffleArr(src.filter(function (w) {
      return w && w.en && String(w.en).trim().toLowerCase() !== correctEn.toLowerCase() && String(w.grade || '') === targetGrade && !areSynonymousVocabJa(w.ja, correctJa);
    }));
    var anyGrade = shuffleArr(src.filter(function (w) {
      return w && w.en && String(w.en).trim().toLowerCase() !== correctEn.toLowerCase() && !areSynonymousVocabJa(w.ja, correctJa);
    }));
    var cands = sameGrade.concat(anyGrade);
    for (var i = 0; i < cands.length && opts.length < 4; i++) {
      var candEn = String(cands[i].en || '').trim();
      if (candEn && opts.indexOf(candEn) === -1) {
        opts.push(candEn);
        optionJaMap[candEn] = String(cands[i].ja || '').trim();
      }
    }
    if (opts.length < 4) {
      var fbCands = shuffleArr(src.filter(function (w) {
        return w && w.en && String(w.en).trim().toLowerCase() !== correctEn.toLowerCase();
      }));
      for (var k = 0; k < fbCands.length && opts.length < 4; k++) {
        var fbEn = String(fbCands[k].en || '').trim();
        if (fbEn && opts.indexOf(fbEn) === -1) {
          opts.push(fbEn);
          optionJaMap[fbEn] = String(fbCands[k].ja || '').trim();
        }
      }
    }
    return { mode: 'ja2en', prompt: correctJa, correct: correctEn, options: shuffleArr(opts), optionJaMap: optionJaMap };
  }

  function buildKotobaTilePool(en) {
    var clean = String(en || '').trim().toLowerCase().replace(/[^a-z]/g, '');
    var letters = clean.split('');
    var decoys = ['e', 'a', 'i', 'o', 't', 'n', 's', 'r', 'l', 'd'];
    var addCount = Math.min(3, Math.max(2, Math.floor(letters.length / 3)));
    var added = 0;
    for (var i = 0; i < decoys.length && added < addCount; i++) {
      if (letters.indexOf(decoys[i]) === -1) {
        letters.push(decoys[i]);
        added++;
      }
    }
    return shuffleArr(letters).map(function (ch, idx) { return { ch: ch, id: idx }; });
  }

  function openRapidVocabModal(ctx, initialGrade) {
    var el = ctx.el, $ = ctx.$, sfx = ctx.sfx, toast = ctx.toast;
    var soundAllowed = ctx.soundAllowed, speakNow = ctx.speakNow;
    var kmState = ctx.kmState, saveData = ctx.saveData, p104RecordFsrs = ctx.p104RecordFsrs;
    var EIKEN_EXAM_DATA = ctx.EIKEN_EXAM_DATA;

    var pool = buildVocabPool(EIKEN_EXAM_DATA);
    if (!pool.length) { toast('単語データが見つかりませんでした'); return; }

    var selGrade = initialGrade || '3';
    var BATCH_SIZE = 10;
    var FALL_MS = 8500;
    var FALL_START_Y = 6;
    var FALL_END_Y = 122;
    var QWERTY_ROWS = [
      ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
      ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
      ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'BK', 'OK']
    ];
    var LEVEL_NAMES = {
      1: 'Lv.1 英→日 落下4択',
      2: 'Lv.2 日→英 落下4択',
      3: 'Lv.3 文字タイル',
      4: 'Lv.4 ヒント入力',
      5: 'Lv.5 ノーヒント入力'
    };

    var timerId = null;
    var autoAdvTimerId = null;
    var suppressHomeRefresh = false;
    var session = null;
    var batchPrintRecorded = false;
    var dlg = $('p111RapidVocabDlg');
    if (!dlg) {
      dlg = el('dialog', { id: 'p111RapidVocabDlg', class: 'dlg ef-fullscreen-sheet' });
      document.body.appendChild(dlg);
    }

    function clearFallTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      if (autoAdvTimerId !== null) {
        clearTimeout(autoAdvTimerId);
        autoAdvTimerId = null;
      }
    }
    function refreshHomeNow() {
      try {
        if (typeof global.__eigoFlowRefreshHome === 'function') global.__eigoFlowRefreshHome();
      } catch (_) {}
    }
    if (!dlg.dataset || dlg.dataset.p297CloseBound !== '1') {
      if (dlg.dataset) dlg.dataset.p297CloseBound = '1';
      dlg.addEventListener('close', function () {
        clearFallTimer();
        if (!suppressHomeRefresh) refreshHomeNow();
        suppressHomeRefresh = false;
      });
    }

    function prepareItemState(item) {
      var ks = typeof kmState === 'function' ? kmState() : {};
      var maxLv = getVocabMaxLevel(item);
      var lv = Math.min(maxLv, getKotobaMastery(ks, item.en));
      item._p144Lv = lv;
      item._p144MaxLv = maxLv;
      item._p144Productive = maxLv === 5;
      item._p297NeedsPreview = false;
      item._p297UntimedFirst = false;
      if (lv <= 2) {
        try {
          var mf297 = (global.EigoFlowFSRS && typeof global.EigoFlowFSRS.mergeFsrsStores === 'function')
            ? global.EigoFlowFSRS.mergeFsrsStores(ks)
            : Object.assign({}, (ks && ks.fsrsCards) || {}, (ks && ks.fsrsMap) || {});
          var k297 = String(item.en || '').trim().toLowerCase();
          var c1 = mf297['wf:' + k297];
          var c2 = mf297['word:' + k297];
          var seen297 = !!((c1 && ((c1.reps || 0) > 0 || c1.lastReview || c1.lastAt)) || (c2 && ((c2.reps || 0) > 0 || c2.lastReview || c2.lastAt)));
          if (!seen297) {
            item._p297NeedsPreview = true;
            item._p297UntimedFirst = true;
          }
        } catch (_) {}
        item._p144Round = buildKotobaRoundOptions(pool, item, lv);
      } else if (lv === 3) {
        item._p144Tiles = buildKotobaTilePool(item.en);
        item._p144Picked = [];
      } else {
        item._p144Typed = '';
      }
    }

    function startBatch(customList) {
      clearFallTimer();
      var queue;
      var pickStats = null;
      if (Array.isArray(customList) && customList.length) {
        queue = shuffleArr(customList);
      } else {
        batchPrintRecorded = false;
        var filtered = pool.filter(function (x) { return selGrade === 'all' || x.grade === selGrade; });
        if (!filtered.length) filtered = pool;
        var ks = typeof kmState === 'function' ? kmState() : {};
        var mergedFsrs = (global.EigoFlowFSRS && typeof global.EigoFlowFSRS.mergeFsrsStores === 'function') ? global.EigoFlowFSRS.mergeFsrsStores(ks) : Object.assign({}, (ks && ks.fsrsCards) || {}, (ks && ks.fsrsMap) || {});
        var picked = prioritizeVocabByFsrs(filtered, mergedFsrs, BATCH_SIZE);
        queue = picked.items;
        pickStats = picked.stats;
      }
      queue.forEach(prepareItemState);
      session = {
        queue: queue,
        pickStats: pickStats,
        idx: 0,
        prevLv: null,
        okCnt: 0,
        combo: 0,
        bestCombo: 0,
        leveledUpCnt: 0,
        masteredCnt: 0,
        missed: [],
        startedAt: Date.now(),
        qStartAt: Date.now(),
        lastFallY: FALL_START_Y,
        feedback: null,
        done: false
      };
      render();
    }

    function finalizeAttempt(cur, isCorrect, forcedTimeout, chosenText, isIdk) {
      if (!session || session.done || session.feedback) return;
      clearFallTimer();
      var lv = cur._p144Lv || 1;
      var elapsed = forcedTimeout ? (FALL_MS + 100) : (Date.now() - session.qStartAt);
      var ks = kmState();
      var isRo739 = !!global.__EIGO_FLOW_READONLY__;
      var adv = isRo739 ? { prev: lv, next: lv, mastered: false } : advanceKotobaMastery(ks, cur, isCorrect);
      if (!isRo739) {
        ks.rapidVocabTotal = (ks.rapidVocabTotal || 0) + 1;
        try {
          var qNow = new Date();
          var qKey = qNow.getFullYear() + '-' + String(qNow.getMonth() + 1).padStart(2, '0') + '-' + String(qNow.getDate()).padStart(2, '0');
          if (!ks.dailyHistory || typeof ks.dailyHistory !== 'object') ks.dailyHistory = {};
          ks.dailyHistory[qKey] = (Number(ks.dailyHistory[qKey]) || 0) + 1;
        } catch (_) {}
      }

      if (isCorrect) {
        session.okCnt++;
        session.combo++;
        if (session.combo > session.bestCombo) session.bestCombo = session.combo;
        if (!isRo739 && adv.next > adv.prev) session.leveledUpCnt++;
        if (!isRo739 && adv.mastered) session.masteredCnt++;
        if (!isRo739 && global.EigoFlowVocabRevenge && typeof global.EigoFlowVocabRevenge.recordVocabHit === 'function') {
          global.EigoFlowVocabRevenge.recordVocabHit(ks, cur, { level: lv, timed: !cur._p297Untimed, elapsedMs: elapsed, inContext: lv >= 4, isReview: lv >= 5 });
        }
        sfx.ok();
      } else {
        session.combo = 0;
        session.missed.push(cur);
        if (!isRo739 && global.EigoFlowVocabRevenge && typeof global.EigoFlowVocabRevenge.recordVocabMiss === 'function') {
          global.EigoFlowVocabRevenge.recordVocabMiss(ks, cur, { level: lv, isIdk: !!isIdk });
        }
        (sfx.ng || sfx.nudge || sfx.tap)();
      }

      if (!isRo739 && typeof p104RecordFsrs === 'function') {
        var targetMs = lv <= 2 ? 3000 : 7000;
        p104RecordFsrs('wf:' + cur.en.toLowerCase(), isCorrect, elapsed, targetMs, {
          domain: lv <= 2 ? 'vocab_hamaru_4choice' : 'vocab_kotoba_spell',
          grade: cur.grade,
          label: cur.en,
          siblingKey: 'word:' + cur.en.toLowerCase()
        });
      }
      if (!isRo739) saveData();

      var isFast = isCorrect && lv <= 2 && elapsed <= 2000;
      var rawEx = cur.ex || cur.example || cur.sentence || '';
      var chosenMeaning = '';
      if (chosenText && cur && cur._p144Round) {
        if (lv === 1 && cur._p144Round.optionEnMap && cur._p144Round.optionEnMap[chosenText]) {
          chosenMeaning = String(cur._p144Round.optionEnMap[chosenText].en || '');
        } else if (lv === 2 && cur._p144Round.optionJaMap && cur._p144Round.optionJaMap[chosenText]) {
          chosenMeaning = String(cur._p144Round.optionJaMap[chosenText] || '');
        }
      }
      session.feedback = {
        ok: isCorrect,
        timedOut: !!forcedTimeout,
        idk: !!isIdk,
        fast: isFast,
        chosen: chosenText || '',
        chosenMeaning: chosenMeaning,
        correctEn: cur.en,
        correctJa: cur.ja,
        example: typeof rawEx === 'string' ? rawEx.trim() : '',
        adv: adv
      };
      render();

      if (isCorrect) {
        autoAdvTimerId = setTimeout(advanceToNext, 1800);
      }
    }

    function advanceToNext() {
      if (!session) return;
      if (session.idx + 1 < session.queue.length) {
        session.prevLv = (session.queue[session.idx] && session.queue[session.idx]._p144Lv) || null;
        session.idx++;
        prepareItemState(session.queue[session.idx]);
        session.feedback = null;
        session.qStartAt = Date.now();
        session.lastFallY = FALL_START_Y;
      } else {
        session.done = true;
        session.feedback = null;
        if (!batchPrintRecorded) {
          batchPrintRecorded = true;
          if (!global.__EIGO_FLOW_READONLY__) {
            try {
              var ksD = typeof kmState === 'function' ? kmState() : null;
              if (ksD) {
                var dNow = new Date();
                var dKey = dNow.getFullYear() + '-' + String(dNow.getMonth() + 1).padStart(2, '0') + '-' + String(dNow.getDate()).padStart(2, '0');
                if (!ksD.dailyPrintHistory || typeof ksD.dailyPrintHistory !== 'object') ksD.dailyPrintHistory = {};
                ksD.dailyPrintHistory[dKey] = (Number(ksD.dailyPrintHistory[dKey]) || 0) + 1;
                if (typeof saveData === 'function') saveData();
              }
            } catch (_) {}
          }
          refreshHomeNow();
        }
        sfx.ok();
      }
      render();
    }

    function render() {
      clearFallTimer();
      dlg.innerHTML = '';
      if (!session) {
        dlg.appendChild(
          el('div', { id: 'p244FallStartScreen', style: 'text-align:center;padding:12px 4px;' },
            el('div', { style: 'font-size:1.12rem;font-weight:900;color:#4338ca;' }, '⚡ 落下4択（段階ステップ）'),
            el('div', { style: 'font-size:0.84rem;color:#334155;margin-top:10px;line-height:1.6;text-align:left;' },
              '全10語。定着に合わせて形式が自動で変わります。'),
            el('div', { class: 'p679-rapid-meta', style: 'font-size:0.78rem;color:#475569;margin-top:4px;text-align:left;' }, '⏱ 約1分・🔇 声なしOK｜4択・文字タイル・入力が自動切替'),
            el('div', { style: 'display:flex;flex-direction:column;gap:8px;align-items:center;margin-top:16px;' },
              el('button', {
                type: 'button', id: 'btnFallStart', class: 'btn primary',
                style: 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;',
                onclick: function () { sfx.tap(); startBatch(null); }
              }, '▶ スタート！（全10語）'),
              el('button', {
                type: 'button', class: 'btn xs soft',
                style: 'min-height:44px;',
                onclick: function () { sfx.tap(); dlg.close(); }
              }, 'あとで')
            )
          )
        );
        return;
      }

      if (session.done) {
        var sec = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
        var zeroMiss = session.missed.length === 0;
        var resCopy = formatVocabResultCopy(session.okCnt, session.queue.length, session.missed.length, sec);
        var hasProgressStats = (session.bestCombo > 0 || session.leveledUpCnt > 0 || session.masteredCnt > 0);
        var pStats526 = (typeof global.p116GetDailyPrintStats === 'function') ? global.p116GetDailyPrintStats() : null;
        var isMiniRevenge526 = !!(session.queue && session.queue.length < BATCH_SIZE && batchPrintRecorded);
        var syncNote526 = global.__EIGO_FLOW_READONLY__
          ? '🔒 確認モードのため今日の枚数・記憶は記録されません'
          : (isMiniRevenge526
            ? ('📅 復習完了（このミニ復習は枚数外' + (pStats526 ? '・次は ' + pStats526.nextNum + '枚目' : '') + '）')
            : ('📅 今日 +' + session.queue.length + '問・1枚完了' + (pStats526 ? '（今日 ' + pStats526.done + '枚完了・次は ' + pStats526.nextNum + '枚目）' : '（ホーム数字・単語の記憶に反映済み）')));
        var nextBtn526Txt = pStats526
          ? ('★ おすすめ本線 ▶ 次のプリントへ進む（次は' + pStats526.nextNum + '枚目）')
          : '★ おすすめ本線 ▶ 次のプリントへ進む';
        var missedIds546 = (session.missed || []).filter(Boolean).map(function (mw) { return mw.id || mw.en; });
        var reviewList546 = typeof global.p546BuildVocabReviewList === 'function'
          ? global.p546BuildVocabReviewList(session.queue, missedIds546, { el: el, className: 'p546-vocab-review-list', speakNow: speakNow, soundAllowed: typeof soundAllowed === 'function' ? soundAllowed : null, onReviewStart: function (rw) { startBatch(rw && rw.length ? rw : session.missed); } })
          : null;
        dlg.appendChild(
          el('div', { class: 'p149-vocab-result', 'data-p149-band': resCopy.band, style: 'text-align:center;padding:12px 4px;' },
            el('div', { style: 'font-size:1.12rem;font-weight:900;color:' + resCopy.color + ';' }, resCopy.title),
            el('div', { style: 'font-size:0.8rem;color:#334155;margin-top:6px;line-height:1.5;' },
              global.__EIGO_FLOW_READONLY__
                ? '🔒 確認モードのためレベルUP・マスターは記録されません'
                : (hasProgressStats
                  ? ('🔥 最大コンボ：' + session.bestCombo + ' ｜ ⬆️ レベルUP：' + session.leveledUpCnt + '語 ｜ 👑 マスター：' + session.masteredCnt + '語')
                  : 'ミスした語を1語ずつ確認してリベンジしよう！')
            ),
            el('div', { class: 'p297-vocab-sync-note', style: 'font-size:0.74rem;font-weight:800;color:#0f766e;margin-top:6px;' }, syncNote526),
            reviewList546,
            el('div', { style: 'display:flex;flex-direction:column;gap:8px;align-items:center;margin-top:14px;' },
              !zeroMiss
                ? el('button', {
                    type: 'button', class: 'btn primary', style: 'width:100%;font-weight:900;padding:11px 14px;',
                    onclick: function () { sfx.tap(); startBatch(session.missed); }
                  }, resCopy.revengeCta)
                : (typeof global.p116RunNextPrint === 'function'
                    ? el('button', { type: 'button', class: 'btn primary', style: 'width:100%;font-weight:900;padding:11px 14px;', onclick: function () { sfx.tap(); suppressHomeRefresh = true; dlg.close(); global.p116RunNextPrint(); } }, nextBtn526Txt)
                    : null),
              el('div', { style: 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;' },
                el('button', { type: 'button', class: 'btn xs soft', style: 'font-weight:700;', onclick: function () { sfx.tap(); startBatch(null); } }, '🚀 新しい10語に挑戦'),
                el('button', { type: 'button', class: 'btn xs soft', onclick: function () { sfx.tap(); dlg.close(); } }, '閉じる')
              )
            ),
            el('details', { style: 'margin-top:12px;text-align:left;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;' },
              el('summary', { style: 'cursor:pointer;font-size:0.74rem;font-weight:800;color:#475569;list-style:none;' }, '⚙️ 対象レベル・仕分けルールを見る'),
              el('div', { style: 'margin-top:8px;' },
                el('div', { style: 'font-size:0.72rem;color:#475569;margin-bottom:6px;line-height:1.45;' },
                  '必須単語のみタイル→入力へ進みます。'
                ),
                el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;' },
                  ['all', '5', '4', '3'].map(function (g) {
                    var active = selGrade === g;
                    return el('button', {
                      type: 'button',
                      class: 'btn xs' + (active ? '' : ' soft'),
                      style: active ? 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;' : '',
                      onclick: function () { sfx.tap(); selGrade = g; startBatch(null); }
                    }, g === 'all' ? '全級ミックス' : (g + '級'));
                  })
                )
              )
            )
          )
        );
        return;
      }

      var cur = session.queue[session.idx];
      var lv = cur._p144Lv || 1;
      var roleTag = cur._p144Productive ? '✍️ 書けるべき必須語（Lv.' + lv + '/5）' : '👀 読めればOK語（Lv.' + lv + '/2）';

      var headerRow = el('div', { class: 'between', style: 'margin-bottom:8px;gap:6px;min-height:30px;' },
        el('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:nowrap;white-space:nowrap;overflow:hidden;' },
          el('span', { style: 'font-size:0.76rem;font-weight:900;color:#4338ca;background:#eef2ff;padding:2px 8px;border-radius:99px;' }, LEVEL_NAMES[lv] || ('Lv.' + lv)),
          el('span', { style: 'font-size:0.72rem;font-weight:800;color:#475569;' }, (session.idx + 1) + ' / ' + session.queue.length),
          session.combo >= 2
            ? el('span', { style: 'font-size:0.72rem;font-weight:900;color:#ea580c;background:#ffedd5;padding:2px 7px;border-radius:99px;' }, '🔥 ' + session.combo + '連続正解')
            : null
        ),
        el('button', { type: 'button', class: 'btn xs soft', onclick: function () { sfx.tap(); dlg.close(); } }, '✕')
      );

      var hideSpeakBeforeAns638 = (lv === 2 && !session.feedback && !cur._p297NeedsPreview);
      var roleSub = el('div', { style: 'font-size:0.7rem;font-weight:800;color:#64748b;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;' },
        el('span', null, roleTag),
        soundAllowed()
          ? (hideSpeakBeforeAns638
              ? el('span', { class: 'p638-speak-locked', style: 'font-size:0.68rem;color:#94a3b8;' }, '🎧 回答後に発音確認')
              : el('button', { type: 'button', class: 'btn xs soft', style: 'padding:2px 7px;font-size:0.68rem;', onclick: function () { sfx.tap(); speakNow(cur.en, 1.0); } }, '🔊 発音'))
          : el('span', null, '🔇 声なしOK')
      );

      var bodyNode = null;
      var fallingCard = null;
      var fallSecLabel = null;

      if (lv <= 2 && cur._p297NeedsPreview && !session.feedback) {
        var rawExP = cur.ex || cur.example || cur.sentence || '';
        var exP = typeof rawExP === 'string' ? rawExP.trim() : '';
        bodyNode = el('div', { class: 'p297-vocab-preview', style: 'padding:14px 12px;border-radius:14px;background:#f8fafc;border:1.5px solid #cbd5e1;text-align:center;' },
          el('div', { style: 'font-size:0.76rem;font-weight:900;color:#4338ca;background:#eef2ff;display:inline-block;padding:3px 10px;border-radius:99px;margin-bottom:8px;' }, '👀 はじめての単語（意味・発音を見てから挑戦）'),
          el('div', { style: 'font-size:1.75rem;font-weight:900;color:#0f172a;line-height:1.25;' }, cur.en),
          el('div', { style: 'font-size:1.05rem;font-weight:800;color:#0f766e;margin-top:6px;' }, cur.ja || ''),
          exP ? el('div', { style: 'font-size:0.8rem;color:#475569;margin-top:8px;line-height:1.45;' }, '例文: ' + exP) : null,
          el('div', { style: 'display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap;' },
            el('button', {
              type: 'button', class: 'btn xs soft', style: 'min-height:44px;font-weight:800;',
              onclick: function () { sfx.tap(); speakNow(cur.en, 0.95); }
            }, '🔊 発音'),
            el('button', {
              type: 'button', class: 'btn primary p297-preview-go', style: 'min-height:44px;font-weight:900;padding:10px 18px;',
              onclick: function () {
                sfx.tap();
                cur._p297NeedsPreview = false;
                session.qStartAt = Date.now();
                render();
              }
            }, '▶ この単語に挑戦（時間制限なし）')
          )
        );
        dlg.appendChild(el('div', null, headerRow, roleSub, bodyNode));
        if (soundAllowed()) setTimeout(function () { speakNow(cur.en, 0.95); }, 60);
        return;
      } else if (lv <= 2) {
        var untimed297 = !!cur._p297UntimedFirst;
        fallSecLabel = el('span', {
          id: 'p244FallSecLabel',
          style: 'position:absolute;top:6px;right:8px;font-size:0.72rem;font-weight:900;color:' + (session.feedback ? '#475569' : (untimed297 ? '#0f766e' : '#b45309')) + ';background:rgba(255,255,255,0.88);padding:2px 7px;border-radius:99px;z-index:3;'
        }, session.feedback ? '⏸ 確認中' : (untimed297 ? '⏳ 初見・時間制限なし' : ('⏱ 残り ' + (FALL_MS / 1000).toFixed(1) + '秒')));
        // HAMARU Falling 4-Choice Arena (No separate bar gauge: vertical drop = remaining time)
        var round = cur._p144Round || buildKotobaRoundOptions(pool, cur, lv);
        cur._p144Round = round;
        fallingCard = el('div', {
          class: 'p144-falling-word',
          style: 'position:absolute;left:50%;top:0;transform:translate(-50%,' + ((session.feedback && typeof session.lastFallY === 'number') ? session.lastFallY : FALL_START_Y) + 'px);padding:10px 18px;border-radius:14px;background:#ffffff;border:2px solid #6366f1;box-shadow:0 6px 16px rgba(79,70,229,0.16);text-align:center;min-width:170px;max-width:92%;z-index:2;'
        },
          el('div', { style: 'font-size:' + (lv === 1 ? '1.55rem' : '1.15rem') + ';font-weight:900;color:#0f172a;line-height:1.25;' }, round ? round.prompt : cur.en)
        );
        var arena = el('div', {
          class: 'p144-fall-arena',
          style: 'position:relative;height:178px;border-radius:14px;background:linear-gradient(180deg,#eef2ff 0%,#fff7ed 78%,#fecaca 100%);border:1.5px solid #c7d2fe;overflow:hidden;margin-bottom:8px;'
        },
          fallSecLabel,
          fallingCard,
          el('div', { style: 'position:absolute;left:0;right:0;bottom:0;height:4px;background:#ef4444;opacity:0.75;' })
        );

        var optsGrid = el('div', { class: 'ek-opts', style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;' });
        (round ? round.options : [cur.ja]).forEach(function (opt) {
          var bg = '#ffffff', bd = '#cbd5e1', col = '#0f172a';
          if (session.feedback) {
            if (opt === round.correct) { bg = '#ecfdf5'; bd = '#10b981'; col = '#065f46'; }
            else if (opt === session.feedback.chosen) { bg = '#fff1f2'; bd = '#f43f5e'; col = '#be123c'; }
          }
          optsGrid.appendChild(el('button', {
            type: 'button',
            class: 'btn',
            style: 'padding:12px 8px;font-size:0.88rem;font-weight:800;border-radius:11px;background:' + bg + ';border:1.5px solid ' + bd + ';color:' + col + ';word-break:break-word;',
            onclick: function () {
              var ok = round ? (opt === round.correct) : true;
              finalizeAttempt(cur, ok, false, opt);
            }
          }, opt));
        });

        var ruleLine = el('div', {
          class: 'p148-fall-rule',
          style: 'font-size:0.74rem;font-weight:800;color:#475569;margin-bottom:6px;text-align:center;'
        }, untimed297 ? '初見の単語は時間制限なし！落ち着いて選ぼう' : (lv === 1 ? '落ちる前に意味を選ぼう。着地したら時間切れ' : '落ちる前に英語を選ぼう。着地したら時間切れ'));
        var idkBtn = !session.feedback
          ? el('button', {
              type: 'button',
              class: 'btn xs soft p148-idk-btn',
              style: 'width:100%;margin-top:8px;min-height:44px;font-weight:800;color:#475569;',
              onclick: function () { finalizeAttempt(cur, false, false, '', true); }
            }, (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) ? '分からない（正解を見て次へ）' : '分からない（正解を見て次へ・苦手として記録）')
          : null;
        bodyNode = el('div', null, ruleLine, arena, optsGrid, idkBtn);
      } else if (lv === 3) {
        // Lv.3: Kotoba Flow Letter Tiles (No Timer)
        var targetClean = String(cur.en || '').trim().toLowerCase().replace(/[^a-z]/g, '');
        var tiles = cur._p144Tiles || [];
        var picked = cur._p144Picked || [];
        var pickedIds = {};
        picked.forEach(function (pObj) { pickedIds[pObj.id] = true; });
        var builtStr = picked.map(function (pObj) { return pObj.ch; }).join('');

        var slotsRow = el('div', { style: 'display:flex;justify-content:center;gap:5px;flex-wrap:wrap;margin:12px 0;' });
        for (var si = 0; si < targetClean.length; si++) {
          var ch = builtStr[si] || '';
          slotsRow.appendChild(el('span', {
            style: 'display:inline-flex;align-items:center;justify-content:center;width:30px;height:36px;border-radius:8px;font-size:1.05rem;font-weight:900;'
              + (ch ? 'background:#eef2ff;border:2px solid #4f46e5;color:#1e1b4b;' : 'background:#f8fafc;border:2px dashed #cbd5e1;color:#94a3b8;')
          }, ch || ''));
        }

        var tilesWrap = el('div', { class: 'k15-pool', style: 'display:flex;justify-content:center;gap:7px;flex-wrap:wrap;margin:10px 0;' });
        tiles.forEach(function (tObj) {
          var used = !!pickedIds[tObj.id];
          tilesWrap.appendChild(el('button', {
            type: 'button',
            class: 'btn',
            disabled: used || !!session.feedback,
            style: 'min-width:38px;height:40px;font-size:1.02rem;font-weight:900;border-radius:10px;'
              + (used ? 'opacity:0.28;background:#e2e8f0;' : 'background:#ffffff;border:1.5px solid #94a3b8;color:#0f172a;'),
            onclick: function () {
              if (used || session.feedback) return;
              sfx.tap();
              picked.push(tObj);
              if (picked.length === targetClean.length) {
                var ans = picked.map(function (x) { return x.ch; }).join('');
                finalizeAttempt(cur, ans === targetClean, false, ans);
              } else {
                render();
              }
            }
          }, tObj.ch));
        });

        bodyNode = el('div', { style: 'padding:12px;border-radius:14px;background:#f8fafc;border:1.5px solid #cbd5e1;text-align:center;' },
          el('div', { style: 'font-size:0.74rem;font-weight:800;color:#475569;' }, '⏱️ 制限時間なし・下の文字をタップして並べよう'),
          el('div', { style: 'font-size:1.25rem;font-weight:900;color:#0f172a;margin-top:4px;' }, cur.ja),
          slotsRow,
          tilesWrap,
          el('div', { style: 'display:flex;justify-content:center;gap:8px;margin-top:6px;' },
            el('button', {
              type: 'button', class: 'btn xs soft',
              disabled: !picked.length || !!session.feedback,
              onclick: function () { sfx.tap(); picked.pop(); render(); }
            }, '⌫ 1文字戻す'),
            el('button', {
              type: 'button', class: 'btn xs soft',
              disabled: !picked.length || !!session.feedback,
              onclick: function () { sfx.tap(); cur._p144Picked = []; render(); }
            }, 'やり直す')
          )
        );
      } else {
        // Lv.4 (Hinted) & Lv.5 (No-hint) In-App QWERTY Typing (Zero iOS predictive text!)
        var targetType = String(cur.en || '').trim().toLowerCase().replace(/[^a-z]/g, '');
        var typed = String(cur._p144Typed || '');
        var hintDisplay = '';
        if (lv === 4) {
          hintDisplay = targetType[0] + ' ' + new Array(Math.max(1, targetType.length)).join('_ ') + '(' + targetType.length + '文字)';
        } else {
          hintDisplay = '(' + targetType.length + '文字)';
        }

        var kbWrap = el('div', { style: 'margin-top:10px;display:flex;flex-direction:column;gap:6px;' });
        QWERTY_ROWS.forEach(function (rowKeys) {
          var rDiv = el('div', { style: 'display:flex;justify-content:center;gap:4px;' });
          rowKeys.forEach(function (k) {
            var isAction = (k === 'BK' || k === 'OK');
            rDiv.appendChild(el('button', {
              type: 'button',
              class: 'btn p144-kb-key',
              disabled: !!session.feedback,
              style: 'flex:' + (isAction ? '1.35' : '1') + ';min-width:26px;height:38px;padding:0 4px;border-radius:8px;font-weight:900;font-size:0.86rem;'
                + (k === 'OK' ? 'background:#059669;color:#fff;border-color:#059669;' : (k === 'BK' ? 'background:#e2e8f0;color:#334155;' : 'background:#ffffff;border:1px solid #cbd5e1;color:#0f172a;')),
              onclick: function () {
                if (session.feedback) return;
                if (k === 'BK') {
                  sfx.tap();
                  cur._p144Typed = typed.slice(0, -1);
                  render();
                } else if (k === 'OK') {
                  finalizeAttempt(cur, typed === targetType, false, typed);
                } else {
                  sfx.tap();
                  if (typed.length < targetType.length + 3) {
                    cur._p144Typed = typed + k;
                    render();
                  }
                }
              }
            }, k === 'BK' ? '⌫' : (k === 'OK' ? '決定' : k)));
          });
          kbWrap.appendChild(rDiv);
        });

        bodyNode = el('div', { style: 'padding:12px;border-radius:14px;background:#f8fafc;border:1.5px solid #cbd5e1;text-align:center;' },
          el('div', { style: 'font-size:0.74rem;font-weight:800;color:#475569;' }, '⏱️ 制限時間なし・アプリ内キーボードで入力（予測文字なし）'),
          el('div', { style: 'font-size:1.22rem;font-weight:900;color:#0f172a;margin-top:4px;' }, cur.ja),
          el('div', { style: 'font-size:0.78rem;font-weight:800;color:#6366f1;margin-top:4px;font-family:monospace;' }, hintDisplay),
          el('div', {
            class: 'p144-typed-box',
            style: 'margin:10px auto 4px;max-width:280px;min-height:40px;padding:7px 12px;border-radius:10px;background:#ffffff;border:2px solid #4f46e5;font-size:1.22rem;font-weight:900;letter-spacing:0.08em;color:#0f172a;'
          }, typed || ' '),
          kbWrap
        );
      }

      var fbText = '\u00A0';
      var fbColor = 'transparent';
      var fbExample = '';
      var fbChosenDetail = '';
      var showNextBtn = false;
      if (session.feedback) {
        var fb = session.feedback;
        var lvNote = '';
        if (!global.__EIGO_FLOW_READONLY__) {
          if (fb.adv && fb.adv.mastered) lvNote = ' 👑 マスター！';
          else if (fb.adv && fb.adv.next > fb.adv.prev) lvNote = ' ⬆️ Lv.' + fb.adv.next;
        }
        if (fb.ok) {
          fbText = (fb.fast ? '⚡ 瞬殺クリア！' : '⭕ 正解！') + ' ' + fb.correctEn + '（' + fb.correctJa + '）' + lvNote;
          fbColor = '#065f46';
          fbExample = fb.example || '';
          showNextBtn = true;
        } else {
          var missHead = fb.idk ? '💡 確認しよう！' : (fb.timedOut ? '⏱️ 着地タイムアウト！' : '❌ おしい！');
          fbText = missHead + ' 正解：' + fb.correctEn + '（' + fb.correctJa + '）';
          if (!fb.idk && !fb.timedOut && fb.chosen) {
            fbChosenDetail = '選んだ選択肢：' + fb.chosen + (fb.chosenMeaning ? ('（＝ ' + fb.chosenMeaning + '）') : '');
          }
          fbColor = fb.idk ? '#1d4ed8' : '#be123c';
          fbExample = fb.example || '';
          showNextBtn = true;
        }
      }
      var feedbackNode = el('div', {
        class: 'p144-feedback-slot',
        style: 'margin-top:8px;min-height:36px;padding:4px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:0.84rem;font-weight:900;line-height:1.35;color:' + fbColor + ';'
      },
        el('div', null, fbText),
        fbChosenDetail ? el('div', { class: 'p298-chosen-detail', style: 'margin-top:3px;font-size:0.76rem;font-weight:700;color:#9f1239;' }, fbChosenDetail) : null,
        fbExample ? el('div', { class: 'p148-fb-example', style: 'margin-top:4px;font-size:0.76rem;font-weight:700;color:#334155;' }, '例文: ' + fbExample) : null
      );
      var nextBtnNode = showNextBtn
        ? el('button', {
            type: 'button',
            class: 'btn primary p148-next-btn',
            style: 'width:100%;margin-top:8px;min-height:44px;font-weight:900;',
            onclick: function () { sfx.tap(); advanceToNext(); }
          }, session.idx + 1 < session.queue.length ? '▶ 次へ' : '▶ 結果を見る')
        : null;

      var modeSwitchNotice730 = (session.idx > 0 && session.prevLv != null && session.prevLv !== lv)
        ? el('div', {
            id: 'p730ModeSwitchNotice',
            class: 'p730-mode-switch-notice',
            style: 'margin-bottom:6px;padding:5px 9px;border-radius:8px;background:#eef2ff;border:1px solid #c7d2fe;color:#3730a3;font-size:0.75rem;font-weight:800;text-align:center;'
          }, '🔄 形式チェンジ：' + (LEVEL_NAMES[lv] || ('Lv.' + lv)) + '（' + (lv <= 2 ? (cur._p297UntimedFirst ? '初見・時間制限なし' : '制限8.5秒') : '時間制限なし') + '）')
        : null;

      dlg.appendChild(el('div', null, headerRow, roleSub, modeSwitchNotice730, bodyNode, feedbackNode, nextBtnNode));

      if (lv <= 2 && !session.feedback && fallingCard && !cur._p297UntimedFirst) {
        if (soundAllowed() && lv === 1) setTimeout(function () { speakNow(cur.en, 1.05); }, 50);
        timerId = setInterval(function () {
          if (!session || session.done || session.feedback || !dlg.open) {
            clearFallTimer();
            return;
          }
          var elapsed = Date.now() - session.qStartAt;
          var ratio = Math.min(1, Math.max(0, elapsed / FALL_MS));
          var curY = Math.round(FALL_START_Y + (FALL_END_Y - FALL_START_Y) * ratio);
          session.lastFallY = curY;
          fallingCard.style.transform = 'translate(-50%,' + curY + 'px)';
          if (fallSecLabel) {
            var remSec = Math.max(0, (FALL_MS - elapsed) / 1000);
            fallSecLabel.textContent = '⏱ 残り ' + remSec.toFixed(1) + '秒';
          }
          if (ratio >= 1) {
            finalizeAttempt(cur, false, true, '');
          }
        }, 50);
      }
    }

    render();
    if (!dlg.open) dlg.showModal();
  }

  function ensureUxPolishCss() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('eigoFlowUxPolishCss')) return;
    var lnk = document.createElement('link');
    lnk.id = 'eigoFlowUxPolishCss';
    lnk.rel = 'stylesheet';
    lnk.href = './css/ux-polish.css?v=133';
    document.head.appendChild(lnk);
  }
  ensureUxPolishCss();

  function installKfMiniKbTapSfx() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (document.documentElement.dataset.kfMiniKbSfxBound === '1') return;
    document.documentElement.dataset.kfMiniKbSfxBound = '1';
    var tapCtx = null;
    var lastMiniKbTapAt = 0;

    function canPlayTapSfx() {
      try {
        var btnSound = document.getElementById('btnSound');
        if (btnSound && btnSound.getAttribute('aria-pressed') === 'false') return false;
        var raw = localStorage.getItem('eigo_flow_v3');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.settings && parsed.settings.sound === false) return false;
        }
      } catch (_) {}
      return true;
    }

    var tapBuffer = null;
    var activeTapSrc = null;

    function getTapBuffer(ctx) {
      if (tapBuffer && tapBuffer.sampleRate === ctx.sampleRate) return tapBuffer;
      var sr = ctx.sampleRate || 44100;
      var len = Math.max(1, Math.floor(sr * 0.028));
      var buf = ctx.createBuffer(1, len, sr);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var tSec = i / sr;
        var env = Math.exp(-tSec * 160);
        ch[i] = Math.sin(2 * Math.PI * 760 * tSec) * env * 0.16;
      }
      tapBuffer = buf;
      return buf;
    }

    function playBufferNow(ctx) {
      try {
        if (activeTapSrc) {
          try { activeTapSrc.stop(); } catch (_) {}
          activeTapSrc = null;
        }
        var src = ctx.createBufferSource();
        src.buffer = getTapBuffer(ctx);
        src.connect(ctx.destination);
        src.onended = function () {
          if (activeTapSrc === src) activeTapSrc = null;
        };
        activeTapSrc = src;
        src.start(0);
      } catch (_) {}
    }

    function playMiniTapSfx() {
      if (!canPlayTapSfx()) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!tapCtx) tapCtx = new AC();
        if (tapCtx.state === 'suspended') {
          tapCtx.resume().then(function () { playBufferNow(tapCtx); }).catch(function () {});
        } else {
          playBufferNow(tapCtx);
        }
      } catch (_) {}
    }

    document.addEventListener('pointerdown', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var btn = target.closest('#kfMiniKb button');
      if (!btn || btn.disabled) return;
      var inp = document.getElementById('kfTypeInput');
      if (inp && inp.disabled) return;
      lastMiniKbTapAt = Date.now();
      playMiniTapSfx();
    }, true);

    document.addEventListener('input', function (e) {
      var target = e.target;
      if (!target || target.id !== 'kfTypeInput' || target.disabled) return;
      if (Date.now() - lastMiniKbTapAt < 120) return;
      playMiniTapSfx();
    }, true);
  }
  installKfMiniKbTapSfx();

  function installKfClearNextPrintHook() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (document.documentElement.dataset.kfClearPrintBound === '1') return;
    document.documentElement.dataset.kfClearPrintBound = '1';

    var syncingKfClear = false;
    function alignKfClearMessageToMainline(msgEl, pStats) {
      if (!msgEl) return;
      var raw = String(msgEl.textContent || '').trim();
      if (!raw) return;
      var accMatch = raw.match(/初回\s*\d+\s*\/\s*\d+問正解(?:（[^）]+）)?！/);
      var accPrefix = accMatch ? accMatch[0] : '';
      var comboMatch = raw.match(/最大コンボ\s*\d+\s*連続！/);
      var comboPrefix = comboMatch ? comboMatch[0] : '';
      var isGrand = raw.indexOf('完全制覇') !== -1;
      var nextGuidance;
      if (isGrand) {
        nextGuidance = 'Lv.5（ノーヒント入力）まで完全制覇！このままおすすめ本線へ進もう！';
      } else if (pStats && !pStats.completed && pStats.nextNum && pStats.goal) {
        nextGuidance = '次はおすすめ本線の「次のプリント（' + pStats.nextNum + '/' + pStats.goal + '枚目）」へ進もう！';
      } else {
        nextGuidance = 'このままおすすめ本線の「次のプリント」へ進もう！';
      }
      var prefix = accPrefix + comboPrefix;
      var aligned = prefix ? (prefix + nextGuidance) : nextGuidance;
      if (msgEl.textContent !== aligned) {
        msgEl.textContent = aligned;
      }
    }

    function syncKfClearPanel() {
      if (syncingKfClear) return;
      syncingKfClear = true;
      try {
        var kfClear = document.getElementById('kfClear');
        var kfPlay = document.getElementById('kfPlay');
        if (kfPlay && !kfPlay.hidden && kfClear) {
          delete kfClear.dataset.p149PrintRecorded;
        }
        if (!kfClear || kfClear.hidden) return;
        if (kfClear.dataset.p149PrintRecorded !== '1') {
          kfClear.dataset.p149PrintRecorded = '1';
          if (typeof global.__eigoFlowRecordDailyPrintDone === 'function') {
            global.__eigoFlowRecordDailyPrintDone();
          }
        }
        var nextLevelBtn = document.getElementById('btnKfNextLevel');
        var moreDetailsExisting715 = document.getElementById('p548KfMoreDetails');
        var moreBodyExisting715 = document.getElementById('p548KfMoreBody');
        var nextParent715 = nextLevelBtn ? nextLevelBtn.parentElement : null;
        var isInsideMore715 = !!(nextParent715 && (nextParent715 === moreBodyExisting715 || nextParent715 === moreDetailsExisting715 || nextParent715.id === 'p548KfMoreBody' || nextParent715.id === 'p548KfMoreDetails'));
        var btnRow = (nextParent715 && !isInsideMore715)
          ? nextParent715
          : ((moreDetailsExisting715 && moreDetailsExisting715.parentElement && moreDetailsExisting715.parentElement.id !== 'p548KfMoreBody')
            ? moreDetailsExisting715.parentElement
            : (typeof kfClear.querySelector === 'function' ? kfClear.querySelector('.row') : null));
        if (!btnRow) return;
        var btnNextPrint = document.getElementById('btnKfNextPrint');
        if (!btnNextPrint) {
          btnNextPrint = document.createElement('button');
          btnNextPrint.type = 'button';
          btnNextPrint.id = 'btnKfNextPrint';
          btnNextPrint.className = 'btn primary';
          btnNextPrint.style.cssText = 'width:100%;font-weight:900;padding:11px 14px;';
          btnNextPrint.addEventListener('click', function () {
            if (typeof global.p116RunNextPrint === 'function') {
              global.p116RunNextPrint();
            } else {
              var backHome = document.getElementById('btnKfBackHome');
              if (backHome) backHome.click();
            }
          });
          btnRow.prepend(btnNextPrint);
        }
        var pStats = typeof global.p116GetDailyPrintStats === 'function' ? global.p116GetDailyPrintStats() : null;
        var bridgeBtn = document.getElementById('btnKfBridgeContinue');
        var hasBridge655 = !!(bridgeBtn && !bridgeBtn.hidden);
        var msgEl = document.getElementById('kfClearMsg');
        if (hasBridge655) {
          // Phase 384 (#655) + Phase 387 (#669): Keep Step 2 as sole primary CTA without triggering MutationObserver loop
          if (bridgeBtn.className !== 'btn primary') bridgeBtn.className = 'btn primary';
          if (typeof btnRow.prepend === 'function' && btnRow.firstElementChild !== bridgeBtn) btnRow.prepend(bridgeBtn);
          if (btnNextPrint.className !== 'btn soft') btnNextPrint.className = 'btn soft';
          var softStyle669 = 'width:100%;font-weight:700;padding:9px 12px;';
          if (btnNextPrint.style && btnNextPrint.style.cssText !== softStyle669) btnNextPrint.style.cssText = softStyle669;
          var nextTxt669 = 'おすすめ本線へ（連動長文を終えてからでもOK）';
          if (btnNextPrint.textContent !== nextTxt669) btnNextPrint.textContent = nextTxt669;
          if (msgEl) {
            var raw655 = String(msgEl.textContent || '').trim();
            var acc655 = (raw655.match(/初回\s*\d+\s*\/\s*\d+問正解(?:（[^）]+）)?！/) || [''])[0];
            var nextMsg669 = (acc655 ? acc655 : '') + '連動長文 Step 1 クリア！このまま Step 2（カギ文法・構文）へ進もう！';
            if (msgEl.textContent !== nextMsg669) msgEl.textContent = nextMsg669;
          }
        } else {
          if (btnNextPrint.className !== 'btn primary') btnNextPrint.className = 'btn primary';
          var priStyle669 = 'width:100%;font-weight:900;padding:11px 14px;';
          if (btnNextPrint.style && btnNextPrint.style.cssText !== priStyle669) btnNextPrint.style.cssText = priStyle669;
          if (typeof btnRow.prepend === 'function' && btnRow.firstElementChild !== btnNextPrint) btnRow.prepend(btnNextPrint);
          var priTxt669 = pStats && !pStats.completed
            ? ('★ おすすめ本線 ▶ 次のプリントへ進む（' + pStats.nextNum + '/' + pStats.goal + '枚目）')
            : '★ おすすめ本線 ▶ 次のプリントへ進む';
          if (btnNextPrint.textContent !== priTxt669) btnNextPrint.textContent = priTxt669;
          // Align message & secondary level button with the single mainline CTA
          alignKfClearMessageToMainline(msgEl, pStats);
        }
        if (nextLevelBtn && !nextLevelBtn.hidden) {
          nextLevelBtn.className = 'btn soft';
          if (nextLevelBtn.style) {
            nextLevelBtn.style.background = '';
            nextLevelBtn.style.borderColor = '';
            nextLevelBtn.style.color = '';
          }
          var formattedLvl = formatKfContinueLabel(nextLevelBtn.textContent);
          if (formattedLvl && nextLevelBtn.textContent !== formattedLvl) {
            nextLevelBtn.textContent = formattedLvl;
          }
        }
        var btnGrowth = document.getElementById('btnKfClearGrowth');
        if (!btnGrowth && typeof btnRow.appendChild === 'function' && typeof document.createElement === 'function') {
          btnGrowth = document.createElement('button');
          btnGrowth.type = 'button';
          btnGrowth.id = 'btnKfClearGrowth';
          btnGrowth.className = 'btn xs soft';
          btnGrowth.textContent = '📊 成長を見る';
          btnGrowth.addEventListener('click', function () {
            if (typeof global.openGrowthHubView === 'function') {
              global.openGrowthHubView();
              return;
            }
            var gBtn = document.getElementById('btnOpenGrowthHub');
            if (gBtn) { gBtn.click(); return; }
            var backHome = document.getElementById('btnKfBackHome');
            if (backHome) backHome.click();
          });
          btnRow.appendChild(btnGrowth);
        }
        // Phase 548: Keep only the single primary next-step CTA directly visible; fold all secondary options
        var primaryBtn548 = hasBridge655 ? bridgeBtn : btnNextPrint;
        var moreDetails548 = document.getElementById('p548KfMoreDetails');
        if (!moreDetails548 && typeof document.createElement === 'function' && typeof btnRow.appendChild === 'function') {
          moreDetails548 = document.createElement('details');
          moreDetails548.id = 'p548KfMoreDetails';
          moreDetails548.className = 'p548-kf-more-details';
          var moreSum548 = document.createElement('summary');
          moreSum548.className = 'p548-kf-more-summary';
          moreSum548.textContent = 'ほかの操作をえらぶ';
          var moreBody548 = document.createElement('div');
          moreBody548.id = 'p548KfMoreBody';
          moreBody548.className = 'p548-kf-more-body';
          if (typeof moreDetails548.appendChild === 'function') {
            moreDetails548.appendChild(moreSum548);
            moreDetails548.appendChild(moreBody548);
          }
          btnRow.appendChild(moreDetails548);
        }
        var moreBodyNode548 = document.getElementById('p548KfMoreBody');
        if (moreDetails548 && moreBodyNode548 && typeof moreBodyNode548.appendChild === 'function') {
          var backLobby548 = document.getElementById('btnKfClearToLobby');
          var allBtns548 = [btnNextPrint, bridgeBtn, nextLevelBtn, backLobby548, btnGrowth];
          for (var b548 = 0; b548 < allBtns548.length; b548++) {
            var curB548 = allBtns548[b548];
            if (!curB548 || curB548 === primaryBtn548) continue;
            if (curB548.parentNode !== moreBodyNode548) {
              moreBodyNode548.appendChild(curB548);
            }
          }
          if (hasBridge655 && btnNextPrint && btnNextPrint.style) {
            btnNextPrint.style.cssText = 'width:100%;font-weight:700;padding:9px 12px;';
          }
          if (primaryBtn548 && primaryBtn548.parentNode !== btnRow) {
            if (typeof btnRow.prepend === 'function') btnRow.prepend(primaryBtn548);
            else if (typeof btnRow.insertBefore === 'function') btnRow.insertBefore(primaryBtn548, btnRow.firstChild || null);
            else if (typeof btnRow.appendChild === 'function') btnRow.appendChild(primaryBtn548);
          } else if (typeof btnRow.prepend === 'function' && primaryBtn548 && btnRow.firstElementChild !== primaryBtn548) {
            btnRow.prepend(primaryBtn548);
          }
          moreDetails548.open = false;
        }
      } finally {
        syncingKfClear = false;
      }
    }

    if (typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(syncKfClearPanel);
    function attach() {
      var kfClear = document.getElementById('kfClear');
      var kfPlay = document.getElementById('kfPlay');
      var kfClearMsg = document.getElementById('kfClearMsg');
      if (kfClear) obs.observe(kfClear, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
      if (kfPlay) obs.observe(kfPlay, { attributes: true, attributeFilter: ['hidden'] });
      if (kfClearMsg) obs.observe(kfClearMsg, { childList: true, characterData: true, subtree: true });
      syncKfClearPanel();
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attach);
    } else {
      attach();
    }
  }
  installKfClearNextPrintHook();

  function installKfTileDecoyLetters() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (typeof MutationObserver === 'undefined') return;
    if (document.documentElement.dataset.kfDecoyBound === '1') return;
    document.documentElement.dataset.kfDecoyBound = '1';

    var DECOY_POOL = ['e', 'a', 'i', 'o', 't', 'n', 's', 'r', 'l', 'd', 'c', 'm', 'p', 'k', 'u', 'h', 'b', 'g', 'x', 'y'];
    var lastQKey = '';
    var currentDecoys = [];
    var isInjecting = false;
    var nudgeCtx = null;

    function playDecoyNudge() {
      try {
        var btnSound = document.getElementById('btnSound') || document.getElementById('hdrSoundBtn');
        if (btnSound && btnSound.getAttribute('aria-pressed') === 'false') return;
        var raw = localStorage.getItem('eigo_flow_v3');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.settings && parsed.settings.sound === false) return;
        }
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!nudgeCtx) nudgeCtx = new AC();
        if (nudgeCtx.state === 'suspended') nudgeCtx.resume();
        var t = nudgeCtx.currentTime;
        var o = nudgeCtx.createOscillator();
        var g = nudgeCtx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(290, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.1, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        o.connect(g);
        g.connect(nudgeCtx.destination);
        o.start(t);
        o.stop(t + 0.15);
      } catch (_) {}
    }

    function injectDecoys() {
      if (isInjecting) return;
      var pool = document.getElementById('kfTilePool');
      if (!pool) return;
      var realTiles = Array.prototype.slice.call(pool.querySelectorAll('.kf-tile:not(.kf-tile-decoy)'));
      if (!realTiles.length) return;
      if (pool.querySelector('.kf-tile-decoy')) return;

      var promptEl = document.getElementById('kfPromptMain');
      var realChars = realTiles.map(function (b) { return String(b.textContent || '').trim().toLowerCase(); });
      var qKey = (promptEl ? String(promptEl.textContent || '').trim() : '') + '|' + realChars.slice().sort().join('');
      if (qKey !== lastQKey) {
        lastQKey = qKey;
        var candidates = shuffleArr(DECOY_POOL.filter(function (ch) { return realChars.indexOf(ch) === -1; }));
        var count = Math.min(2, candidates.length);
        currentDecoys = [];
        for (var i = 0; i < count; i++) {
          currentDecoys.push({
            ch: candidates[i],
            pos: Math.floor(Math.random() * (realTiles.length + 1 + i))
          });
        }
      }

      var allDisabled = realTiles.every(function (b) { return b.disabled; });
      isInjecting = true;
      try {
        currentDecoys.forEach(function (decoy) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'kf-tile kf-tile-decoy';
          btn.textContent = decoy.ch;
          btn.disabled = allDisabled;
          btn.addEventListener('click', function () {
            if (btn.disabled) return;
            playDecoyNudge();
            btn.classList.add('is-wrong');
            var fb = document.getElementById('kfFeedback');
            if (fb) {
              fb.style.color = '#b91c1c';
              fb.textContent = '「' + decoy.ch + '」はこの単語には使わない文字だよ';
            }
            setTimeout(function () { btn.classList.remove('is-wrong'); }, 550);
          });
          var children = pool.children;
          var idx = Math.max(0, Math.min(decoy.pos, children.length));
          if (idx >= children.length) {
            pool.appendChild(btn);
          } else {
            pool.insertBefore(btn, children[idx]);
          }
        });
      } finally {
        isInjecting = false;
      }
    }

    var obs = new MutationObserver(injectDecoys);
    function attach() {
      var pool = document.getElementById('kfTilePool');
      if (pool) {
        obs.observe(pool, { childList: true });
        injectDecoys();
      }
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attach);
    } else {
      attach();
    }
  }
  installKfTileDecoyLetters();

  function formatVocabResultCopy(okCnt, total, missedCount, sec) {
    var safeTotal = Math.max(1, Number(total) || 0);
    var safeOk = Math.max(0, Math.min(safeTotal, Number(okCnt) || 0));
    var safeMiss = Math.max(0, Number(missedCount) || 0);
    var safeSec = Math.max(1, Number(sec) || 1);
    var rate = Math.round((safeOk / safeTotal) * 100);
    if (safeMiss === 0) {
      return {
        band: 'perfect',
        rate: 100,
        color: '#065f46',
        title: '🎉 ' + safeTotal + '語 0ミス完全突破！（' + safeSec + '秒）',
        revengeCta: ''
      };
    }
    if (rate >= 60) {
      return {
        band: 'pass',
        rate: rate,
        color: '#065f46',
        title: '🎉 ' + safeTotal + '語 合格ライン達成！（正解 ' + safeOk + ' / ' + safeTotal + '・正答率 ' + rate + '%）',
        revengeCta: '★ おすすめ本線 🔁 ミスした' + safeMiss + '語だけリベンジ！'
      };
    }
    if (rate >= 40) {
      return {
        band: 'near_pass',
        rate: rate,
        color: '#4338ca',
        title: '🔥 あと少しで合格ライン！（正解 ' + safeOk + ' / ' + safeTotal + '・正答率 ' + rate + '%）',
        revengeCta: '★ おすすめ本線 🔁 ミスした' + safeMiss + '語をリベンジする（あと少しで合格ライン！）'
      };
    }
    return {
      band: 'review_first',
      rate: rate,
      color: '#334155',
      title: '📖 まずはミスした' + safeMiss + '語を見直そう（正解 ' + safeOk + ' / ' + safeTotal + '・正答率 ' + rate + '%）',
      revengeCta: '★ おすすめ本線 🔁 ミスした' + safeMiss + '語を見直す'
    };
  }

  function formatKfContinueLabel(rawText) {
    var lvlTxt = String(rawText || '').trim();
    if (!lvlTxt) return '';
    var mLvl = lvlTxt.match(/Lv\.\d[^へ！]*/);
    if (!mLvl) {
      return lvlTxt.replace(/(?:\s*を続ける){2,}/g, ' を続ける').trim();
    }
    var base = mLvl[0].replace(/(?:\s*を続ける)+$/g, '').trim();
    return base + ' を続ける';
  }

  function p546BuildVocabReviewList(words, missedIds, opts) {
    if (!Array.isArray(words) || !words.length) return null;
    var o = opts || {};
    var createEl = o.el || global.el;
    if (typeof createEl !== 'function') return null;
    var missedSet = {};
    (missedIds || []).forEach(function (id) { if (id) missedSet[id] = true; });
    var canSpeak = typeof o.soundAllowed === 'function' ? !!o.soundAllowed() : true;
    var speakFn = typeof o.speakNow === 'function' ? o.speakNow : (typeof global.speakNow === 'function' ? global.speakNow : null);
    var sfxTap = function () { try { if (global.sfx && typeof global.sfx.tap === 'function') global.sfx.tap(); } catch (_) {} };
    var reviewSet116 = Object.assign({}, missedSet);
    var collectReviewWords116 = function () {
      var seen = {};
      return words.filter(function (w) {
        var wid = w && (w.id || w.en);
        if (!wid || !reviewSet116[wid] || seen[wid]) return false;
        seen[wid] = true;
        return true;
      });
    };
    var openReviewList591 = function () {
      sfxTap();
      var reviewWords = collectReviewWords116();
      var closePanel = function () {
        try {
          var ex = typeof document !== 'undefined' && document.getElementById ? document.getElementById('p116VocabReviewPanel') : null;
          if (ex && typeof ex.remove === 'function') ex.remove();
        } catch (_) {}
      };
      closePanel();
      var rows = reviewWords.length
        ? reviewWords.map(function (rw) {
            var wid = rw.id || rw.en;
            var isMiss = !!missedSet[wid];
            var rawEx = rw && rw.ex;
            var exTxt = typeof rawEx === 'string' ? rawEx.trim()
              : (rawEx && typeof rawEx === 'object' ? (String(rawEx.en || rawEx.phrase || rawEx.text || '').trim() + (rawEx.ja ? '（' + String(rawEx.ja).trim() + '）' : '')) : '');
            if (exTxt.indexOf('[object Object]') !== -1) exTxt = '';
            return createEl('div', { class: 'p116-review-word-row', style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid #e2e8f0;' },
              createEl('div', { style: 'min-width:0;flex:1;' },
                createEl('div', { style: 'font-size:0.94rem;font-weight:900;color:#0f172a;word-break:break-word;' }, (isMiss ? '❌ ' : '📌 ') + rw.en + ' ＝ ' + rw.ja),
                exTxt ? createEl('div', { style: 'font-size:0.76rem;color:#475569;margin-top:2px;word-break:break-word;' }, '例: ' + exTxt) : null
              ),
              createEl('div', { style: 'display:flex;gap:4px;flex-shrink:0;align-items:center;' },
                canSpeak ? createEl('button', {
                  type: 'button', class: 'btn xs soft p116-speak-btn',
                  style: 'min-height:44px;min-width:44px;font-weight:800;',
                  'aria-label': rw.en + 'の発音を聞く',
                  onclick: function () { sfxTap(); if (speakFn) speakFn(rw.en, 0.95); }
                }, '🔊') : null,
                createEl('button', {
                  type: 'button', class: 'btn xs soft p610-dismiss-review-btn',
                  style: 'min-height:44px;padding:4px 8px;font-size:0.72rem;font-weight:800;',
                  onclick: function () {
                    sfxTap();
                    var rwId = rw.id || rw.en;
                    delete reviewSet116[rwId];
                    closePanel();
                    openReviewList591();
                  }
                }, '解除')
              )
            );
          })
        : [createEl('div', { class: 'p116-review-empty', style: 'padding:14px 4px;font-size:0.86rem;color:#0f766e;font-weight:800;text-align:center;' }, '✨ 今回のミス・追加単語はありません（全問クリア！）')];
      var panel = createEl('div', {
        id: 'p116VocabReviewPanel',
        class: 'p116-vocab-review-panel',
        role: 'dialog',
        'aria-label': '復習リスト',
        style: 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,0.55);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;'
      },
        createEl('div', { style: 'background:#ffffff;border-radius:16px;width:min(540px,100%);max-height:86vh;display:flex;flex-direction:column;padding:14px 16px;box-shadow:0 12px 32px rgba(15,23,42,0.28);text-align:left;' },
          createEl('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;' },
            createEl('div', { class: 'p116-review-title', style: 'font-size:1rem;font-weight:900;color:#0f172a;' }, '📋 復習リスト（' + reviewWords.length + '語）'),
            createEl('button', { type: 'button', class: 'btn xs soft p116-close-btn', style: 'min-height:44px;font-weight:800;', onclick: function () { sfxTap(); closePanel(); } }, '← 結果にもどる')
          ),
          createEl('div', { class: 'p116-review-words-body', style: 'overflow-y:auto;flex:1;padding-right:2px;' }, ...rows),
          reviewWords.length && typeof o.onReviewStart === 'function'
            ? createEl('button', {
                type: 'button', class: 'btn primary p116-start-review-btn',
                style: 'width:100%;min-height:46px;font-weight:900;margin-top:12px;',
                onclick: function () { sfxTap(); closePanel(); o.onReviewStart(reviewWords); }
              }, '🔁 この' + reviewWords.length + '語を復習する')
            : null
        )
      );
      global.__p116LastReviewPanel = panel;
      try {
        var openDlgs = typeof document !== 'undefined' && document.querySelectorAll ? document.querySelectorAll('dialog[open]') : [];
        var mountTarget = (openDlgs && openDlgs.length && typeof openDlgs[openDlgs.length - 1].appendChild === 'function')
          ? openDlgs[openDlgs.length - 1]
          : (typeof document !== 'undefined' && document.body && typeof document.body.appendChild === 'function' ? document.body : null);
        if (mountTarget) mountTarget.appendChild(panel);
      } catch (_) {}
      return panel;
    };
    return createEl('div', { class: o.className || 'p546-vocab-review-list', style: 'text-align:left;margin-top:12px;padding:10px 12px;border-radius:12px;background:#f8fafc;border:1px solid #cbd5e1;max-height:280px;overflow-y:auto;' },
      createEl('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;' },
        createEl('div', { style: 'font-size:0.8rem;font-weight:900;color:#1e293b;' }, '📖 出題された単語一覧（' + words.length + '語）'),
        createEl('button', {
          type: 'button',
          class: 'btn xs soft p591-open-review-btn',
          style: 'min-height:44px;padding:4px 10px;font-size:0.74rem;font-weight:800;',
          onclick: openReviewList591
        }, '📋 復習リストを見る')
      ),
      ...words.map(function (w) {
        var wid = w.id || w.en;
        var isMiss = !!missedSet[wid];
        var markBtn = o.allowManualMark ? createEl('button', {
          type: 'button', class: 'btn xs soft p546-mark-weak-btn',
          style: 'min-height:44px;padding:4px 8px;font-size:0.72rem;font-weight:800;flex-shrink:0;',
          onclick: function () {
            sfxTap();
            if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) return;
            if (typeof global.p104RecordFsrs === 'function') global.p104RecordFsrs(w.id || ('vocab:' + w.en), false, 0, 0, { domain: 'vocab', label: w.en + '（' + w.ja + '）' });
            reviewSet116[wid] = true;
            markBtn.disabled = true;
            markBtn.textContent = '✅ 追加済';
          }
        }, '📌 復習リストに入れる') : createEl('span', {
          class: 'p610-auto-review-badge',
          style: isMiss
            ? 'display:inline-flex;align-items:center;padding:4px 8px;border-radius:999px;font-size:0.7rem;font-weight:900;background:#fef3c7;color:#92400e;border:1px solid #fcd34d;white-space:nowrap;'
            : 'display:inline-flex;align-items:center;padding:4px 8px;border-radius:999px;font-size:0.7rem;font-weight:800;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;white-space:nowrap;'
        }, isMiss ? '🔁 自動で復習へ' : '✅ 定着OK');
        var rawEx705 = w && w.ex;
        var exText705 = '';
        if (typeof rawEx705 === 'string') {
          exText705 = rawEx705.trim();
        } else if (rawEx705 && typeof rawEx705 === 'object') {
          var exEn705 = String(rawEx705.en || rawEx705.phrase || rawEx705.text || '').trim();
          var exJa705 = String(rawEx705.ja || '').trim();
          exText705 = exEn705 ? (exJa705 ? (exEn705 + '（' + exJa705 + '）') : exEn705) : '';
        }
        if (exText705.indexOf('[object Object]') !== -1) exText705 = '';
        return createEl('div', { class: 'p546-vocab-row', style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid #e2e8f0;flex-wrap:wrap;' },
          createEl('div', { style: 'min-width:0;flex:1;' },
            createEl('div', { style: 'font-size:0.86rem;font-weight:900;color:#0f172a;word-break:break-word;' }, (isMiss ? '❌ ' : '⭕ ') + w.en + ' ＝ ' + w.ja),
            exText705 ? createEl('div', { style: 'font-size:0.74rem;color:#475569;margin-top:2px;word-break:break-word;' }, '例: ' + exText705) : null
          ),
          createEl('div', { style: 'display:flex;gap:4px;flex-shrink:0;' },
            canSpeak
              ? createEl('button', {
                  type: 'button',
                  class: 'btn xs soft p546-speak-btn',
                  style: 'min-height:44px;min-width:44px;font-weight:800;',
                  'aria-label': w.en + 'の発音を聞く',
                  onclick: function () { sfxTap(); if (speakFn) speakFn(w.en, 0.95); }
                }, '🔊')
              : null,
            markBtn
          )
        );
      })
    );
  }
  global.p546BuildVocabReviewList = p546BuildVocabReviewList;

  global.EigoFlowStudySuite = Object.assign(global.EigoFlowStudySuite || {}, {
    openRapidVocabModal: openRapidVocabModal,
    formatVocabResultCopy: formatVocabResultCopy,
    formatKfContinueLabel: formatKfContinueLabel,
    isProductiveVocab: isProductiveVocab,
    getVocabMaxLevel: getVocabMaxLevel,
    getKotobaMastery: getKotobaMastery,
    advanceKotobaMastery: advanceKotobaMastery,
    buildKotobaRoundOptions: buildKotobaRoundOptions,
    buildKotobaTilePool: buildKotobaTilePool
  });
  if (global.EigoFlowPhase147 && typeof global.EigoFlowPhase147.installPhase147StudySuiteHook === 'function') {
    global.EigoFlowPhase147.installPhase147StudySuiteHook();
  }
})(typeof window !== 'undefined' ? window : globalThis);
