// ============================================================================
// Eigo Flow Phase 403 (#666):
// 1-Minute Vocab Time Attack (20-word batch, <=2s sorting animation, 3-round loop)
//   Round 1: 20 unique random words in 60s -> sorted into Fast (<=2s) vs Drill (>2s or wrong)
//   Round 2: Drill-only mastery -> clear each word with 2 consecutive correct answers <=2s
//   Round 3: Same 20-word batch 60s replay -> side-by-side growth comparison vs Round 1
// Vanilla JS standalone module: offline-safe, silent-mode aware, localStorage backward-compatible.
// ============================================================================
(function (global) {
  'use strict';

  var BATCH_SIZE = 20;
  var ROUND_MS = 60000;
  var FAST_THRESHOLD_MS = 2000;
  var DRILL_CLEAR_STREAK = 2;
  var MODAL_ID = 'p666VocabTimeAttackModal';
  var STYLE_ID = 'p666VocabTimeAttackStyle';

  function shuffleArr(arr) {
    var out = Array.isArray(arr) ? arr.slice() : [];
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  /**
   * Build a 20-word (or max available) unique batch, padded from fallbackPool if primary has <20 words.
   * Guarantees zero duplicates within a single pass until all words are served.
   */
  function buildBatch(primaryWords, fallbackPool, size) {
    var target = Math.max(1, Number(size) || BATCH_SIZE);
    var seen = {};
    var unique = [];
    var pushFrom = function (list) {
      if (!Array.isArray(list)) return;
      for (var i = 0; i < list.length && unique.length < target; i++) {
        var w = list[i];
        if (!w || !w.en || !w.ja) continue;
        var key = String(w.en).trim().toLowerCase();
        if (!key || seen[key]) continue;
        seen[key] = true;
        unique.push({ en: String(w.en).trim(), ja: String(w.ja).trim(), grade: w.grade || '' });
      }
    };
    pushFrom(shuffleArr(primaryWords || []));
    if (unique.length < target && Array.isArray(fallbackPool)) {
      pushFrom(shuffleArr(fallbackPool));
    }
    return unique;
  }

  /**
   * Create a single-pass non-repeating 20-word deck:
   * never serves a 2nd occurrence of any word until all words in the batch have been served.
   */
  function createNonRepeatingDeck(batchWords) {
    var order = shuffleArr(batchWords || []);
    return {
      order: order,
      cursor: 0,
      passCount: 1,
      next: function () {
        if (!order.length) return null;
        if (this.cursor >= order.length) {
          this.order = shuffleArr(batchWords || []);
          order = this.order;
          this.cursor = 0;
          this.passCount += 1;
        }
        return order[this.cursor++];
      }
    };
  }

  function classifyAnswer(isCorrect, elapsedMs) {
    var ms = Math.max(0, Number(elapsedMs) || 0);
    var isFast = !!(isCorrect && ms <= FAST_THRESHOLD_MS);
    return {
      isCorrect: !!isCorrect,
      elapsedMs: ms,
      isFast: isFast,
      bucket: isFast ? 'fast' : 'drill'
    };
  }

  function createRoundSummary(records, batchWords) {
    var list = Array.isArray(records) ? records : [];
    var total = list.length;
    var score = 0;
    var fastCount = 0;
    var sumMs = 0;
    var fastMap = {};
    var drillMap = {};
    var fastWords = [];
    var drillWords = [];

    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || !r.en) continue;
      var k = String(r.en).toLowerCase();
      if (r.isCorrect) score += 1;
      sumMs += Math.max(0, Number(r.elapsedMs) || 0);
      if (r.bucket === 'fast') {
        fastCount += 1;
        if (!fastMap[k] && !drillMap[k]) {
          fastMap[k] = true;
          fastWords.push({ en: r.en, ja: r.ja });
        }
      } else {
        if (!drillMap[k]) {
          drillMap[k] = true;
          drillWords.push({ en: r.en, ja: r.ja });
        }
      }
    }
    var unansweredCount = 0;
    if (Array.isArray(batchWords)) {
      for (var b = 0; b < batchWords.length; b++) {
        var bw = batchWords[b];
        if (!bw || !bw.en) continue;
        var bk = String(bw.en).toLowerCase();
        if (!fastMap[bk] && !drillMap[bk]) {
          drillMap[bk] = true;
          drillWords.push({ en: bw.en, ja: bw.ja });
          unansweredCount += 1;
        }
      }
    }
    return {
      totalAnswered: total,
      score: score,
      fastCount: fastCount,
      unansweredCount: unansweredCount,
      avgSec: total > 0 ? Math.round((sumMs / total) / 100) / 10 : 0,
      fastWords: fastWords,
      drillWords: drillWords
    };
  }

  /**
   * Round 2 Drill State (#666):
   * Only drill words are served; each word clears when answered correctly within <=2.0s TWICE in a row.
   */
  function createRound2DrillState(drillWords) {
    var remaining = shuffleArr(drillWords || []).map(function (w) {
      return { en: w.en, ja: w.ja, streak: 0 };
    });
    var cleared = [];
    var lastEn = '';

    function pickNext() {
      if (!remaining.length) return null;
      if (remaining.length === 1) return remaining[0];
      for (var i = 0; i < remaining.length; i++) {
        if (remaining[i].en !== lastEn) return remaining[i];
      }
      return remaining[0];
    }

    function record(wordEn, isCorrect, elapsedMs) {
      var idx = remaining.findIndex(function (w) { return w.en === wordEn; });
      if (idx === -1) return { clearedNow: false, streak: DRILL_CLEAR_STREAK, done: remaining.length === 0 };
      var item = remaining[idx];
      lastEn = item.en;
      var cls = classifyAnswer(isCorrect, elapsedMs);
      if (cls.isFast) {
        item.streak += 1;
        if (item.streak >= DRILL_CLEAR_STREAK) {
          remaining.splice(idx, 1);
          cleared.push({ en: item.en, ja: item.ja });
          return { clearedNow: true, streak: item.streak, remainingCount: remaining.length, clearedCount: cleared.length, done: remaining.length === 0 };
        }
        // Move to end of queue so next prompt rotates if others exist
        remaining.push(remaining.splice(idx, 1)[0]);
        return { clearedNow: false, streak: item.streak, remainingCount: remaining.length, clearedCount: cleared.length, done: false };
      }
      // Missed or >2s -> reset streak to 0 and rotate to back
      item.streak = 0;
      remaining.push(remaining.splice(idx, 1)[0]);
      return { clearedNow: false, streak: 0, remainingCount: remaining.length, clearedCount: cleared.length, done: false };
    }

    return {
      getRemaining: function () { return remaining.slice(); },
      getCleared: function () { return cleared.slice(); },
      pickNext: pickNext,
      record: record,
      isDone: function () { return remaining.length === 0; }
    };
  }

  function computeGrowthComparison(r1Summary, r3Summary) {
    var s1 = r1Summary || createRoundSummary([]);
    var s3 = r3Summary || createRoundSummary([]);
    var scoreDelta = s3.score - s1.score;
    var fastDelta = s3.fastCount - s1.fastCount;
    var avgSecDelta = Math.round((s3.avgSec - s1.avgSec) * 10) / 10;
    return {
      round1: s1,
      round3: s3,
      scoreDelta: scoreDelta,
      fastDelta: fastDelta,
      avgSecDelta: avgSecDelta,
      improved: scoreDelta > 0 || fastDelta > 0 || avgSecDelta < 0
    };
  }

  function buildChoices(targetWord, allPool) {
    var distractors = [];
    var seen = {};
    seen[targetWord.ja] = true;
    var pool = shuffleArr(allPool || []);
    for (var i = 0; i < pool.length && distractors.length < 3; i++) {
      var cand = pool[i] && pool[i].ja ? String(pool[i].ja).trim() : '';
      if (cand && !seen[cand]) {
        seen[cand] = true;
        distractors.push(cand);
      }
    }
    var fallbacks = ['走る', '図書館', 'とても親切な', '約束する'];
    for (var f = 0; f < fallbacks.length && distractors.length < 3; f++) {
      if (!seen[fallbacks[f]]) {
        seen[fallbacks[f]] = true;
        distractors.push(fallbacks[f]);
      }
    }
    return shuffleArr([targetWord.ja].concat(distractors.slice(0, 3)));
  }

  function ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + MODAL_ID + ' { position:fixed; inset:0; z-index:9990; background:#f8fafc; display:flex; align-items:flex-start; justify-content:center; padding:0; overflow-y:auto; box-sizing:border-box; }',
      '.p666-shell { width:100%; max-width:720px; min-height:100vh; background:#ffffff; border-radius:0; padding:16px; box-sizing:border-box; position:relative; }',
      '.p666-trays { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:8px 0 10px; }',
      '.p666-tray { border-radius:12px; padding:8px 10px; min-height:58px; transition:transform .22s ease, box-shadow .22s ease; }',
      '.p666-tray.fast { background:#ecfdf5; border:2px solid #34d399; color:#065f46; }',
      '.p666-tray.drill { background:#fff7ed; border:2px solid #fb923c; color:#9a3412; }',
      '.p666-tray.pulse { transform:scale(1.04); box-shadow:0 0 0 4px rgba(59,130,246,0.22); }',
      '.p666-pill-row { display:flex; flex-wrap:wrap; gap:4px; margin-top:4px; max-height:44px; overflow:hidden; }',
      '.p666-pill { font-size:0.7rem; font-weight:800; padding:2px 6px; border-radius:999px; background:#fff; border:1px solid rgba(0,0,0,0.1); }',
      '.p666-fly { position:absolute; left:50%; top:46%; transform:translate(-50%,-50%) scale(1); z-index:20; pointer-events:none; padding:6px 12px; border-radius:999px; font-weight:900; font-size:0.9rem; color:#fff; box-shadow:0 8px 20px rgba(0,0,0,0.2); transition:transform 0.48s cubic-bezier(.22,1,.36,1), opacity 0.48s ease; }',
      '.p666-fly.to-fast { background:#10b981; transform:translate(-130%, -260%) scale(0.75); opacity:0; }',
      '.p666-fly.to-drill { background:#f97316; transform:translate(45%, -260%) scale(0.75); opacity:0; }',
      '.p666-word-card { text-align:center; padding:16px 10px; border-radius:14px; background:#f8fafc; border:2px solid #e2e8f0; margin-bottom:10px; }',
      '.p666-word-en { font-size:1.7rem; font-weight:900; color:#0f172a; letter-spacing:0.01em; }',
      '.p666-choices { display:grid; grid-template-columns:1fr; gap:8px; }',
      '.p666-choice-btn { min-height:46px; padding:10px 12px; border-radius:12px; border:2px solid #cbd5e1; background:#fff; color:#0f172a; font-size:0.95rem; font-weight:800; text-align:left; cursor:pointer; }',
      '.p666-choice-btn.ok { background:#dcfce7; border-color:#22c55e; color:#14532d; }',
      '.p666-choice-btn.ng { background:#fee2e2; border-color:#ef4444; color:#7f1d1d; }'
    ].join('\n');
    document.head.appendChild(st);
  }

  function openTimeAttackModal(opts) {
    if (typeof document === 'undefined') return null;
    ensureStyles();
    var old = document.getElementById(MODAL_ID);
    if (old) old.remove();

    var cat = (opts && opts.category) || { id: 'default', name: '単語バッチ', items: [] };
    var allPool = (opts && Array.isArray(opts.allPool) && opts.allPool.length) ? opts.allPool : (cat.items || []);
    var soundAllowed = (opts && opts.soundAllowed) || function () { return false; };
    var speakNow = (opts && opts.speakNow) || function () {};
    var sfx = (opts && opts.sfx) || { ok: function () {}, ng: function () {}, tap: function () {} };
    var kmState = (opts && opts.kmState) || function () { return {}; };
    var saveData = (opts && opts.saveData) || function () {};

    var batch20 = buildBatch(cat.items || [], allPool, BATCH_SIZE);
    if (!batch20.length) return null;

    var modal = document.createElement('div');
    modal.id = MODAL_ID;
    var shell = document.createElement('div');
    shell.className = 'p666-shell';
    modal.appendChild(shell);
    document.body.appendChild(modal);

    var timerId = null;
    var round1Records = [];
    var round1Summary = null;
    var round3Records = [];
    var round3Summary = null;

    function stopTimer() {
      if (timerId) { clearInterval(timerId); timerId = null; }
    }

    function closeModal() {
      stopTimer();
      modal.remove();
    }

    function spawnFlyingPill(wordText, targetBucket, trayEl) {
      try {
        var pill = document.createElement('div');
        pill.className = 'p666-fly';
        pill.textContent = (targetBucket === 'fast' ? '🌟 ' : '🔥 ') + wordText;
        pill.style.background = targetBucket === 'fast' ? '#10b981' : '#f97316';
        shell.appendChild(pill);
        if (trayEl) {
          trayEl.classList.add('pulse');
          setTimeout(function () { trayEl.classList.remove('pulse'); }, 260);
        }
        setTimeout(function () {
          pill.classList.add(targetBucket === 'fast' ? 'to-fast' : 'to-drill');
        }, 20);
        setTimeout(function () { pill.remove(); }, 540);
      } catch (_) {}
    }

    function renderHeader(titleText, subText) {
      var hdr = document.createElement('div');
      hdr.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;';
      var left = document.createElement('div');
      left.innerHTML = '<div style="font-size:1rem;font-weight:900;color:#0f172a;">' + titleText + '</div>'
        + '<div style="font-size:0.76rem;color:#475569;font-weight:700;">' + subText + '</div>';
      var btnX = document.createElement('button');
      btnX.type = 'button';
      btnX.textContent = '✕ 閉じる';
      btnX.style.cssText = 'min-height:40px;padding:6px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;font-weight:800;cursor:pointer;';
      btnX.onclick = closeModal;
      hdr.appendChild(left);
      hdr.appendChild(btnX);
      return hdr;
    }

    function startTimedRound(roundNum) {
      stopTimer();
      var deck = createNonRepeatingDeck(batch20);
      var records = [];
      var score = 0;
      var fastList = [];
      var drillList = [];
      var startTs = Date.now();
      var qStartTs = Date.now();
      var finished = false;
      var locked = false;

      shell.replaceChildren();
      shell.appendChild(renderHeader(
        roundNum === 1 ? '⚡ 1周目：1分間タイムアタック（仕訳）' : '🏆 3周目：同じ20語で最終タイムアタック',
        cat.name + '（全' + batch20.length + '語・1周目は重複なしランダム）'
      ));

      var hud = document.createElement('div');
      hud.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;background:#0f172a;color:#fff;font-weight:900;font-size:0.86rem;margin-bottom:8px;';
      var timeEl = document.createElement('span');
      timeEl.id = 'p666TimerText';
      timeEl.textContent = '⏱️ 60.0秒';
      var scoreEl = document.createElement('span');
      scoreEl.id = 'p666ScoreText';
      scoreEl.textContent = '⭐ 0点（0/' + batch20.length + '語）';
      hud.appendChild(timeEl);
      hud.appendChild(scoreEl);
      shell.appendChild(hud);

      var trays = document.createElement('div');
      trays.className = 'p666-trays';
      var fastTray = document.createElement('div');
      fastTray.className = 'p666-tray fast';
      var drillTray = document.createElement('div');
      drillTray.className = 'p666-tray drill';
      trays.appendChild(fastTray);
      trays.appendChild(drillTray);
      shell.appendChild(trays);

      function syncTrays() {
        fastTray.innerHTML = '<div style="font-size:0.74rem;font-weight:900;">🌟 得意単語（2秒以内）：' + fastList.length + '</div>'
          + '<div class="p666-pill-row">' + fastList.slice(-4).map(function (w) { return '<span class="p666-pill">' + w + '</span>'; }).join('') + '</div>';
        drillTray.innerHTML = '<div style="font-size:0.74rem;font-weight:900;">🔥 特訓必要（2秒超/ミス）：' + drillList.length + '</div>'
          + '<div class="p666-pill-row">' + drillList.slice(-4).map(function (w) { return '<span class="p666-pill">' + w + '</span>'; }).join('') + '</div>';
      }
      syncTrays();

      var card = document.createElement('div');
      card.className = 'p666-word-card';
      var wordEnEl = document.createElement('div');
      wordEnEl.className = 'p666-word-en';
      var feedbackEl = document.createElement('div');
      feedbackEl.style.cssText = 'font-size:0.78rem;font-weight:800;margin-top:4px;min-height:1.2em;color:#475569;';
      card.appendChild(wordEnEl);
      card.appendChild(feedbackEl);
      shell.appendChild(card);

      var choiceBox = document.createElement('div');
      choiceBox.className = 'p666-choices';
      shell.appendChild(choiceBox);

      function finishTimedRound() {
        if (finished) return;
        finished = true;
        stopTimer();
        if (roundNum === 1) {
          round1Records = records.slice();
          round1Summary = createRoundSummary(round1Records, batch20);
          renderRound1Summary();
        } else {
          round3Records = records.slice();
          round3Summary = createRoundSummary(round3Records, batch20);
          renderFinalGrowth();
        }
      }

      function renderNextQ() {
        if (finished) return;
        var w = deck.next();
        if (!w) { finishTimedRound(); return; }
        locked = false;
        qStartTs = Date.now();
        wordEnEl.textContent = w.en;
        feedbackEl.textContent = '2秒以内に答えると「得意単語」へ！';
        if (soundAllowed()) { try { speakNow(w.en); } catch (_) {} }

        var choices = buildChoices(w, allPool);
        choiceBox.replaceChildren();
        choices.forEach(function (ch) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'p666-choice-btn';
          btn.textContent = ch;
          btn.onclick = function () {
            if (locked || finished) return;
            locked = true;
            var elapsed = Date.now() - qStartTs;
            var isOk = ch === w.ja;
            var cls = classifyAnswer(isOk, elapsed);
            records.push({ en: w.en, ja: w.ja, isCorrect: isOk, elapsedMs: elapsed, bucket: cls.bucket });
            if (isOk) {
              score += 1;
              btn.classList.add('ok');
              try { sfx.ok(); } catch (_) {}
            } else {
              btn.classList.add('ng');
              try { sfx.ng(); } catch (_) {}
            }
            if (cls.bucket === 'fast') {
              fastList.push(w.en);
              feedbackEl.textContent = '🌟 ' + (elapsed / 1000).toFixed(1) + '秒！得意単語へ仕訳';
              spawnFlyingPill(w.en, 'fast', fastTray);
            } else {
              drillList.push(w.en);
              feedbackEl.textContent = isOk
                ? ('🔥 ' + (elapsed / 1000).toFixed(1) + '秒（2秒超）→ 特訓枠へ仕訳')
                : ('🔥 不正解（正解：' + w.ja + '）→ 特訓枠へ仕訳');
              spawnFlyingPill(w.en, 'drill', drillTray);
            }
            syncTrays();
            scoreEl.textContent = '⭐ ' + score + '点（' + records.length + '問解答）';
            setTimeout(function () {
              if (!finished) renderNextQ();
            }, isOk ? 240 : 550);
          };
          choiceBox.appendChild(btn);
        });
      }

      timerId = setInterval(function () {
        var rem = Math.max(0, ROUND_MS - (Date.now() - startTs));
        timeEl.textContent = '⏱️ ' + (rem / 1000).toFixed(1) + '秒';
        if (rem <= 0) finishTimedRound();
      }, 100);

      renderNextQ();
    }

    function renderRound1Summary() {
      var s = round1Summary || createRoundSummary([]);
      shell.replaceChildren();
      shell.appendChild(renderHeader('📊 1周目 仕訳完了！', 'スコア ' + s.score + '点 / 平均 ' + s.avgSec + '秒'));

      var box = document.createElement('div');
      box.style.cssText = 'padding:12px;border-radius:12px;background:#f8fafc;border:1px solid #cbd5e1;margin-bottom:10px;font-size:0.84rem;line-height:1.6;';
      var unansLine = s.unansweredCount > 0
        ? '<div style="margin-top:4px;color:#b45309;font-weight:800;">⏱️ 時間切れの未回答 ' + s.unansweredCount + '語もすべて特訓対象に入れました！</div>'
        : '';
      box.innerHTML = '<div>🌟 <strong>得意単語（2秒以内）</strong>：' + s.fastWords.length + '語</div>'
        + '<div>🔥 <strong>特訓必要単語（2秒超・ミス・未回答）</strong>：' + s.drillWords.length + '語</div>'
        + unansLine
        + (s.drillWords.length
          ? '<div style="margin-top:6px;color:#9a3412;font-weight:800;">次は特訓必要単語だけを集中的に「2秒以内×2回連続」でクリアしよう！</div>'
          : '<div style="margin-top:6px;color:#065f46;font-weight:800;">🎉 すべて2秒以内クリア！このまま3周目で最高記録を狙おう！</div>');
      shell.appendChild(box);

      var btnNext = document.createElement('button');
      btnNext.type = 'button';
      btnNext.style.cssText = 'width:100%;min-height:48px;border:none;border-radius:12px;background:#ea580c;color:#fff;font-size:0.98rem;font-weight:900;cursor:pointer;';
      if (s.drillWords.length > 0) {
        btnNext.textContent = '🔥 2周目：特訓単語だけゲームを始める（' + s.drillWords.length + '語）';
        btnNext.onclick = function () { startRound2Drill(s.drillWords); };
      } else {
        btnNext.textContent = '🏆 3周目：同じ20語で最終チャレンジへ';
        btnNext.onclick = function () { startTimedRound(3); };
      }
      shell.appendChild(btnNext);
    }

    function startRound2Drill(drillWords) {
      stopTimer();
      var drillState = createRound2DrillState(drillWords);
      var locked = false;
      var qStartTs = Date.now();

      shell.replaceChildren();
      shell.appendChild(renderHeader('🔥 2周目：特訓単語ゲーム', '2秒以内に2回連続で答えるとクリア！'));

      var progEl = document.createElement('div');
      progEl.style.cssText = 'padding:8px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-weight:900;font-size:0.84rem;margin-bottom:8px;';
      shell.appendChild(progEl);

      var card = document.createElement('div');
      card.className = 'p666-word-card';
      var wordEnEl = document.createElement('div');
      wordEnEl.className = 'p666-word-en';
      var streakEl = document.createElement('div');
      streakEl.style.cssText = 'font-size:0.8rem;font-weight:800;color:#ea580c;margin-top:4px;';
      card.appendChild(wordEnEl);
      card.appendChild(streakEl);
      shell.appendChild(card);

      var choiceBox = document.createElement('div');
      choiceBox.className = 'p666-choices';
      shell.appendChild(choiceBox);

      function renderNextDrill() {
        if (drillState.isDone()) {
          renderRound2Complete();
          return;
        }
        var item = drillState.pickNext();
        locked = false;
        qStartTs = Date.now();
        progEl.textContent = '残り特訓：' + drillState.getRemaining().length + '語 ／ クリア済み：' + drillState.getCleared().length + '語';
        wordEnEl.textContent = item.en;
        streakEl.textContent = '連続2秒以内：' + item.streak + ' / ' + DRILL_CLEAR_STREAK;
        if (soundAllowed()) { try { speakNow(item.en); } catch (_) {} }

        var choices = buildChoices(item, allPool);
        choiceBox.replaceChildren();
        choices.forEach(function (ch) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'p666-choice-btn';
          btn.textContent = ch;
          btn.onclick = function () {
            if (locked) return;
            locked = true;
            var elapsed = Date.now() - qStartTs;
            var isOk = ch === item.ja;
            var res = drillState.record(item.en, isOk, elapsed);
            btn.classList.add(isOk ? 'ok' : 'ng');
            try { if (isOk) sfx.ok(); else sfx.ng(); } catch (_) {}
            if (res.clearedNow) {
              streakEl.textContent = '✅ クリア！（' + (elapsed / 1000).toFixed(1) + '秒×2連続）';
            } else if (isOk && elapsed <= FAST_THRESHOLD_MS) {
              streakEl.textContent = '⚡ 1回目OK（' + (elapsed / 1000).toFixed(1) + '秒）あと1回！';
            } else {
              streakEl.textContent = isOk
                ? ('⏱️ ' + (elapsed / 1000).toFixed(1) + '秒（2秒超でリセット）もう1回！')
                : ('❌ 正解：' + item.ja + '（連続リセット）');
            }
            setTimeout(renderNextDrill, isOk ? 280 : 600);
          };
          choiceBox.appendChild(btn);
        });
      }

      renderNextDrill();
    }

    function renderRound2Complete() {
      shell.replaceChildren();
      shell.appendChild(renderHeader('🎉 2周目 特訓コンプリート！', 'すべての特訓単語を2秒以内×2連続でクリアしました！'));
      var btn3 = document.createElement('button');
      btn3.type = 'button';
      btn3.style.cssText = 'width:100%;min-height:48px;border:none;border-radius:12px;background:#0284c7;color:#fff;font-size:0.98rem;font-weight:900;cursor:pointer;margin-top:8px;';
      btn3.textContent = '🏆 3周目：1周目と同じ20語で成長を体感する！';
      btn3.onclick = function () { startTimedRound(3); };
      shell.appendChild(btn3);
    }

    function renderFinalGrowth() {
      var cmp = computeGrowthComparison(round1Summary, round3Summary);
      var ks = kmState();
      if (!ks.vocabTimeAttackBest || typeof ks.vocabTimeAttackBest !== 'object') ks.vocabTimeAttackBest = {};
      var bestNow = Math.max(cmp.round1.score, cmp.round3.score, Number(ks.vocabTimeAttackBest[cat.id]) || 0);
      if (!global.__EIGO_FLOW_READONLY__) {
        ks.vocabTimeAttackBest[cat.id] = bestNow;
        try { saveData(); } catch (_) {}
      }

      shell.replaceChildren();
      shell.appendChild(renderHeader('🏆 3周完走！成長レポート', cat.name + '（ベスト ' + bestNow + '点）'));

      var deltaScoreTxt = (cmp.scoreDelta >= 0 ? '+' : '') + cmp.scoreDelta + '点';
      var deltaFastTxt = (cmp.fastDelta >= 0 ? '+' : '') + cmp.fastDelta + '語';
      var deltaSecTxt = (cmp.avgSecDelta <= 0 ? '' : '+') + cmp.avgSecDelta + '秒';

      var card = document.createElement('div');
      card.style.cssText = 'padding:12px;border-radius:12px;background:#f0fdf4;border:2px solid #4ade80;margin-bottom:12px;font-size:0.86rem;line-height:1.7;color:#14532d;';
      card.innerHTML = '<div><strong>スコア</strong>：1周目 ' + cmp.round1.score + '点 → 3周目 <strong>' + cmp.round3.score + '点</strong>（' + deltaScoreTxt + '）</div>'
        + '<div><strong>2秒以内即答</strong>：1周目 ' + cmp.round1.fastCount + '語 → 3周目 <strong>' + cmp.round3.fastCount + '語</strong>（' + deltaFastTxt + '）</div>'
        + '<div><strong>平均反応時間</strong>：1周目 ' + cmp.round1.avgSec + '秒 → 3周目 <strong>' + cmp.round3.avgSec + '秒</strong>（' + deltaSecTxt + '）</div>';
      shell.appendChild(card);

      var btnDone = document.createElement('button');
      btnDone.type = 'button';
      btnDone.style.cssText = 'width:100%;min-height:48px;border:none;border-radius:12px;background:#16a34a;color:#fff;font-size:0.96rem;font-weight:900;cursor:pointer;';
      btnDone.textContent = '✅ 完了して戻る';
      btnDone.onclick = closeModal;
      shell.appendChild(btnDone);
    }

    function renderStartIntro() {
      stopTimer();
      shell.replaceChildren();
      shell.appendChild(renderHeader(
        '⏱️ 1分間単語タイムアタック',
        cat.name + '（全' + batch20.length + '語・マイク不要・タップ4択）'
      ));
      var intro = document.createElement('div');
      intro.id = 'p723TimeAttackIntro';
      intro.style.cssText = 'padding:14px;border-radius:12px;background:#f8fafc;border:1.5px solid #cbd5e1;margin-bottom:14px;font-size:0.86rem;line-height:1.7;color:#1e293b;';
      intro.innerHTML = '<div style="font-weight:900;color:#0f172a;margin-bottom:6px;">📋 3周の流れ（約3分・マイク不要）</div>'
        + '<div>手順1 <strong>1周目（60秒・' + batch20.length + '問）</strong>：2秒以内で正解なら「🌟得意」、2秒超・ミス・時間切れの未回答はすべて「🔥特訓」へ自動仕訳</div>'
        + '<div>手順2 <strong>2周目（特訓のみ）</strong>：特訓単語を「2秒以内×2回連続」で完全クリア</div>'
        + '<div>手順3 <strong>3周目（60秒・同じ' + batch20.length + '問）</strong>：1周目と成長を比較！</div>';
      shell.appendChild(intro);

      var btnStart = document.createElement('button');
      btnStart.id = 'p666StartBtn';
      btnStart.type = 'button';
      btnStart.style.cssText = 'width:100%;min-height:50px;border:none;border-radius:12px;background:#2563eb;color:#fff;font-size:1rem;font-weight:900;cursor:pointer;';
      btnStart.textContent = '▶ はじめる（60秒スタート）';
      btnStart.onclick = function () { startTimedRound(1); };
      shell.appendChild(btnStart);
    }

    renderStartIntro();
    return modal;
  }

  global.EigoFlowVocabTimeAttack = {
    BATCH_SIZE: BATCH_SIZE,
    ROUND_MS: ROUND_MS,
    FAST_THRESHOLD_MS: FAST_THRESHOLD_MS,
    DRILL_CLEAR_STREAK: DRILL_CLEAR_STREAK,
    buildBatch: buildBatch,
    createNonRepeatingDeck: createNonRepeatingDeck,
    classifyAnswer: classifyAnswer,
    createRoundSummary: createRoundSummary,
    createRound2DrillState: createRound2DrillState,
    computeGrowthComparison: computeGrowthComparison,
    buildChoices: buildChoices,
    openTimeAttackModal: openTimeAttackModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
