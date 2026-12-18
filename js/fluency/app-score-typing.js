// 役割: 早打ち英単語タイピング（スコアチャレンジ #viewScore）の進行・コンボ計算・キー入力制御を担当する
// 公開する関数: window.EigoFlowScoreTyping (create, stopScoreTimers, updateScoreKbVisibilityUI, startScoreChallenge, nextScoreItem, rebuildKb, resetScore, bindScoreEvents, handleScoreKeydown)
// 依存先: window.EigoFlowApp, window.EigoFlowKeyboard
(function (global) {
  'use strict';

  function create(app) {
    const {
      SCORE_COURSES, SCORE_PHRASES, SCORE_SHORT_SENTENCES, STEP_META,
      $, el, shuffleWith, saveData, recordStudyActivity, soundAllowed, sfx,
      speakNow, requestSpeak, showView, createTypingController,
      applySettingsUI, updateDojoKbVisibilityUI, renderHome, allDojoSentences
    } = app;

    /* =========================================================================
     * 9B. SCORE CHALLENGE ENGINE (Sushida-Style Rapid Delivery Arcade)
     * ========================================================================= */
    let SC = null;
    let scTimerId = null;

    function stopScoreTimers() {
      if (scTimerId) { clearInterval(scTimerId); scTimerId = null; }
    }

    function updateScoreKbVisibilityUI() {
      const w = $('scKbWrap');
      const b = $('btnScKbToggle');
      if (w) w.hidden = !app.dojoKbVisible;
      if (b) b.textContent = `⌨️ 画面キーボード: ${app.dojoKbVisible ? 'ON' : 'OFF'}`;
    }

    const scoreTyper = createTypingController({
      compact: false,
      boxEl: () => $('scTypingBox'),
      inputEl: () => $('scTouchInput'),
      imeEl: () => $('scImeAlert'),
      wpmEl: () => null,
      accEl: () => null,
      fingerEl: () => $('scFingerHint'),
      kbEl: () => $('scKb'),
      onHit: () => {
        if (!SC || SC.finished) return;
        SC.hits++;
        SC.combo++;
        SC.bonusProg++;
        if (SC.combo >= 5) {
          $('scComboBadge').hidden = false;
          $('scComboBadge').textContent = `🔥 ${SC.combo}コンボ`;
        }
        const need = 15;
        if (SC.bonusProg >= need) {
          SC.bonusProg = 0;
          const addSec = SC.combo >= 45 ? 3 : (SC.combo >= 30 ? 2 : 1);
          SC.timeLeft += addSec;
          sfx.msg();
          $('scBonusLabel').textContent = `⚡ タイムボーナス +${addSec}秒！`;
        } else {
          $('scBonusLabel').textContent = `⚡ あと${need - SC.bonusProg}打で +${SC.combo >= 30 ? 2 : 1}秒！`;
        }
        $('scBonusFill').style.width = `${Math.min(100, Math.round((SC.bonusProg / need) * 100))}%`;
        updateScoreLiveHud();
      },
      onMiss: () => {
        if (!SC || SC.finished) return;
        SC.misses++;
        SC.combo = 0;
        SC.bonusProg = 0;
        $('scComboBadge').hidden = true;
        $('scBonusFill').style.width = '0%';
        $('scBonusLabel').textContent = '⚡ 連続ノーミスで +1秒！';
        updateScoreLiveHud();
      },
      onComplete: ({ chars }) => {
        if (!SC || SC.finished || !SC.curItem) return;
        const [en, ja] = SC.curItem;
        SC.clearedCount += 1;
        SC.coins += SC.curCoin;
        SC.clearedList.push({ en, ja });
        if ($('scFeedback')) {
          $('scFeedback').classList.remove('sc-notice-warn');
          $('scFeedback').textContent = `✅ クリア！（${en}）どんどん打って時間ボーナスを狙おう！`;
        }
        recordStudyActivity(chars, 0);
        updateScoreLiveHud();
        nextScoreItem();
      }
    });


    function updateScoreLiveHud() {
      if (!SC) return;
      $('scTime').textContent = `${Math.max(0, SC.timeLeft).toFixed(1)}s`;
      $('scCount').textContent = `${SC.clearedCount}個`;
      $('scCoins').textContent = SC.coins.toLocaleString();
      const elapsed = Math.max(0.5, (Date.now() - SC.startMs) / 1000);
      $('scSpeed').textContent = (SC.hits / elapsed).toFixed(1);
    }

    function getScorePool(courseId, stepNum) {
      if (stepNum === 2) return SCORE_SHORT_SENTENCES[courseId] || SCORE_SHORT_SENTENCES.e5;
      if (stepNum === 3) {
        const ek = courseId === 'e5' ? '5' : (courseId === 'e4' ? '4' : '3');
        const list = allDojoSentences().filter(s => s.eiken === ek).map(s => [s.en, s.ja]);
        return list.length ? list : SCORE_SHORT_SENTENCES[courseId];
      }
      return SCORE_PHRASES[courseId] || SCORE_PHRASES.e5;
    }

    function startScoreChallenge(courseId, stepOverride) {
      stopScoreTimers();
      const stepNum = stepOverride || app.homeScoreStep || 1;
      app.homeScoreStep = stepNum;
      const course = SCORE_COURSES[courseId] || SCORE_COURSES.e5;
      const pool = shuffleWith(getScorePool(course.id, stepNum));

      SC = {
        course,
        stepNum,
        pool,
        idx: 0,
        curItem: null,
        curCoin: 0,
        timeLeft: course.sec,
        plateLeft: course.plateSec,
        plateMax: course.plateSec,
        startMs: Date.now(),
        lastTickMs: Date.now(),
        clearedCount: 0,
        coins: 0,
        hits: 0,
        misses: 0,
        combo: 0,
        bonusProg: 0,
        clearedList: [],
        started: false,
        finished: false
      };

      showView('viewScore');
      $('scCourseBadge').textContent = `${STEP_META[stepNum].name} ｜ ${course.name}`;
      $('scTargetLbl').textContent = `🪙 基準 ${course.target.toLocaleString()}`;
      $('scComboBadge').hidden = true;
      $('scBonusFill').style.width = '0%';
      $('scBonusLabel').textContent = '⚡ 15打ノーミスで +1秒！';
      $('scResultWrap').hidden = true;
      $('scStageWrap').hidden = false;
      const goalQuestions = 5;
      $('scTime').textContent = `${course.sec.toFixed(1)}s`;
      $('scCount').textContent = `0 / ${goalQuestions}問目安`;
      $('scCoins').textContent = '0';
      $('scSpeed').textContent = '0.0';
      if ($('scFeedback')) {
        $('scFeedback').classList.remove('sc-notice-warn');
        $('scFeedback').textContent = `▶ スタートを押すと始まります（1回${goalQuestions}問目安・制限時間${course.sec}秒／約${Math.max(1, Math.round(course.sec / 60))}分）`;
      }
      if ($('scStartGateRule')) {
        $('scStartGateRule').textContent = `1回 ${goalQuestions}問目安（制限時間 ${course.sec}秒・約${Math.max(1, Math.round(course.sec / 60))}分）｜各語句の制限バーが0になる前に英語をタイプしよう（15打ノーミスで+1秒・クリア基準 ${course.target.toLocaleString()}🪙）。`;
      }
      if ($('scStartGate')) $('scStartGate').hidden = false;
      if ($('scPlayStage')) $('scPlayStage').hidden = true;

      scoreTyper.rebuildKb();
      updateScoreKbVisibilityUI();
    }

    function beginScoreRun() {
      if (!SC || SC.started || SC.finished) return;
      SC.started = true;
      SC.startMs = Date.now();
      SC.lastTickMs = Date.now();
      if ($('scStartGate')) $('scStartGate').hidden = true;
      if ($('scPlayStage')) $('scPlayStage').hidden = false;
      if ($('scFeedback')) {
        $('scFeedback').classList.remove('sc-notice-warn');
        $('scFeedback').textContent = 'どんどん打って時間ボーナスを狙おう！ Shift+Space: 音声 / Esc: スキップ';
      }
      nextScoreItem();
      try { if ($('scTouchInput')) $('scTouchInput').focus(); } catch (_) {}

      scTimerId = setInterval(() => {
        if (!SC || SC.finished) { stopScoreTimers(); return; }
        const now = Date.now();
        const dt = Math.min(0.25, (now - SC.lastTickMs) / 1000);
        SC.lastTickMs = now;
        SC.timeLeft -= dt;
        SC.plateLeft -= dt;

        const pct = Math.max(0, Math.min(100, (SC.plateLeft / SC.plateMax) * 100));
        const pf = $('scPlateFill');
        if (pf) {
          pf.style.width = `${pct}%`;
          pf.classList.toggle('low', pct < 25);
        }

        if (SC.timeLeft <= 0) {
          SC.timeLeft = 0;
          updateScoreLiveHud();
          finishScoreChallenge();
          return;
        }
        if (SC.plateLeft <= 0) {
          const expiredEn = SC.curItem ? SC.curItem[0] : '';
          sfx.nudge();
          SC.combo = 0;
          SC.bonusProg = 0;
          $('scComboBadge').hidden = true;
          $('scBonusFill').style.width = '0%';
          if ($('scFeedback')) {
            $('scFeedback').textContent = `⏱ 時間切れで次の語句へ切り替えました（前の語句：${expiredEn}）— 制限バーが0になる前に打ち切るとクリアになります`;
            $('scFeedback').classList.add('sc-notice-warn');
          }
          nextScoreItem();
          return;
        }
        updateScoreLiveHud();
      }, 100);
    }

    function nextScoreItem() {
      if (!SC || SC.finished) return;
      if (SC.idx >= SC.pool.length) {
        SC.pool = shuffleWith(getScorePool(SC.course.id, SC.stepNum));
        SC.idx = 0;
      }
      const item = SC.pool[SC.idx++];
      SC.curItem = item;
      const len = item[0].length;
      SC.curCoin = Math.max(SC.course.minCoin, Math.round((len * SC.course.rate) / 10) * 10);
      SC.plateMax = SC.stepNum === 3
        ? Math.max(12, Math.min(26, Math.round(len * 0.55 + 6)))
        : (SC.stepNum === 2 ? Math.max(9, Math.min(18, Math.round(len * 0.6 + 5))) : Math.max(7, Math.min(15, Math.round(len * 0.65 + 4))));
      SC.plateLeft = SC.plateMax;

      $('scJa').textContent = item[1];
      $('scItemCoin').textContent = `+${SC.curCoin} 🪙`;
      $('scPlateFill').style.width = '100%';
      $('scPlateFill').classList.remove('low');
      scoreTyper.load(item[0], [], 1);

      if (soundAllowed()) speakNow(item[0]);
    }

    function finishScoreChallenge() {
      stopScoreTimers();
      if (!SC || SC.finished) return;
      SC.finished = true;
      sfx.ok();

      const elapsed = Math.max(1, (Date.now() - SC.startMs) / 1000);
      const kps = (SC.hits / elapsed).toFixed(1);
      const wpm = Math.round((SC.hits / 5) / (elapsed / 60));
      const totAtt = SC.hits + SC.misses;
      const acc = totAtt > 0 ? Math.round((SC.hits / totAtt) * 100) : 100;
      const diff = SC.coins - SC.course.target;
      const won = diff >= 0;

      // Save high score per course & step
      if (!app.DATA.scoreBest) app.DATA.scoreBest = {};
      const bKey = SC.stepNum === 1 ? SC.course.id : `${SC.course.id}_s${SC.stepNum}`;
      const prev = app.DATA.scoreBest[bKey] || { coins: 0, count: 0 };
      const isNewBest = SC.coins > prev.coins;
      if (isNewBest) {
        app.DATA.scoreBest[bKey] = { coins: SC.coins, count: SC.clearedCount };
      }
      if (wpm > (app.DATA.stats.bestWpm || 0)) app.DATA.stats.bestWpm = wpm;
      saveData();
      applySettingsUI();

      $('scStageWrap').hidden = true;
      $('scResultWrap').hidden = false;
      const hero = $('scProfitHero');
      hero.classList.toggle('win', won);

      const rank = diff >= SC.course.target * 0.5 ? '👑 ランク S（達人！）'
        : (won ? '🌟 ランク A（元を取った！）'
        : (SC.coins >= SC.course.target * 0.7 ? '👍 ランク B（あと少し！）' : '🌱 ランク C（のびしろ大！）'));
      $('scRankBadge').textContent = rank + (isNewBest && SC.coins > 0 ? ' ・ 自己ベスト更新！' : '');
      $('scProfitText').textContent = won
        ? `🎉 ${diff.toLocaleString()} コイン お得！`
        : `あと ${Math.abs(diff).toLocaleString()} コインで元が取れる！`;
      $('scProfitSub').textContent = `${STEP_META[SC.stepNum].name}｜${SC.course.name}｜獲得 ${SC.coins.toLocaleString()}🪙 − 基準 ${SC.course.target.toLocaleString()}🪙`;
      const btnNext = $('btnScNextStep');
      if (btnNext) {
        if (SC.stepNum < 3) {
          btnNext.hidden = false;
          btnNext.textContent = `🚀 ${STEP_META[SC.stepNum + 1].name}へ進む →`;
        } else {
          btnNext.hidden = false;
          btnNext.textContent = '📦 まちの配達ミッションで実践 →';
        }
      }

      $('scResCount').textContent = `${SC.clearedCount}個`;
      $('scResCoins').textContent = `${SC.coins.toLocaleString()}🪙`;
      $('scResSpeed').textContent = `${kps}/秒 (${wpm}WPM)`;
      $('scResAcc').textContent = `${acc}% (ミス${SC.misses})`;

      const chips = $('scReviewChips');
      chips.replaceChildren();
      if (!SC.clearedList.length) {
        chips.appendChild(el('span', { class: 'sub' }, 'まだクリアしたフレーズはありません。もう1回挑戦しよう！'));
      } else {
        SC.clearedList.forEach(x => {
          chips.appendChild(el('button', {
            type: 'button', class: 'score-chip',
            onclick: () => requestSpeak(x.en)
          }, `🔊 ${x.en}（${x.ja}）`));
        });
      }
    }



    function rebuildKb() { scoreTyper.rebuildKb(); }
    function resetScore() { SC = null; }

    function bindScoreEvents() {
      // Home Main Score Challenge Launchers (3-Step Progression)
      document.querySelectorAll('[data-sc-step]').forEach(btn => {
        btn.addEventListener('click', () => {
          sfx.tap();
          app.homeScoreStep = Number(btn.dataset.scStep) || 1;
          applySettingsUI();
        });
      });
      document.querySelectorAll('[data-score-course]').forEach(btn => {
        btn.addEventListener('click', () => {
          sfx.tap();
          startScoreChallenge(btn.dataset.scoreCourse, app.homeScoreStep);
        });
      });
      $('btnScNextStep').addEventListener('click', () => {
        if (!SC) return;
        sfx.tap();
        if (SC.stepNum < 3) {
          startScoreChallenge(SC.course.id, SC.stepNum + 1);
        } else {
          stopScoreTimers();
          $('btnDailyFive').click();
        }
      });
      $('btnScHome').addEventListener('click', () => { stopScoreTimers(); renderHome(); showView('viewHome'); });
      $('btnScChange').addEventListener('click', () => { stopScoreTimers(); renderHome(); showView('viewHome'); });
      $('btnScRestart').addEventListener('click', () => { if (SC) startScoreChallenge(SC.course.id, SC.stepNum); });
      $('btnScAgain').addEventListener('click', () => { if (SC) startScoreChallenge(SC.course.id, SC.stepNum); });
      $('btnScSpeak').addEventListener('click', () => { if (SC && SC.curItem) requestSpeak(SC.curItem[0]); });
      if ($('btnScStart')) $('btnScStart').addEventListener('click', () => {
        sfx.tap();
        beginScoreRun();
      });
      $('btnScSkip').addEventListener('click', () => {
        if (!SC || !SC.started || SC.finished) return;
        sfx.nudge();
        SC.combo = 0; SC.bonusProg = 0;
        $('scComboBadge').hidden = true;
        $('scBonusFill').style.width = '0%';
        if ($('scFeedback')) {
          $('scFeedback').classList.remove('sc-notice-warn');
          $('scFeedback').textContent = '⏭ スキップして次の語句へ切り替えました。';
        }
        nextScoreItem();
      });
      $('btnScKbToggle').addEventListener('click', () => {
        app.dojoKbVisible = !app.dojoKbVisible;
        updateDojoKbVisibilityUI();
        updateScoreKbVisibilityUI();
      });
      scoreTyper.bindBridge();

    }

    function handleScoreKeydown(e, isTypingBridge) {
        // 0) SCORE CHALLENGE VIEW
        if (!$('viewScore').hidden && SC) {
          if (SC.finished) {
            if (e.key === 'Enter') { e.preventDefault(); startScoreChallenge(SC.course.id, SC.stepNum); }
            return true;
          }
          if (!SC.started) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); beginScoreRun(); }
            return true;
          }
          if (!SC.curItem) return true;
          if (e.isComposing || e.key === 'Process' || /^[ぁ-んァ-ヶ一-龠Ａ-Ｚａ-ｚ０-９]$/.test(e.key)) {
            $('scImeAlert').hidden = false; return true;
          } else if (e.key.length === 1 && !isTypingBridge) {
            $('scImeAlert').hidden = true;
          }
          if (e.key === 'Escape') { e.preventDefault(); $('btnScSkip').click(); return true; }
          if (e.key === 'Tab') { e.preventDefault(); scoreTyper.hintOneChar(); return true; }
          if (e.key === ' ' && e.shiftKey) { e.preventDefault(); $('btnScSpeak').click(); return true; }
          if (!isTypingBridge && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
            e.preventDefault();
            scoreTyper.handleChar(e.key);
          }
          return true;
        }

      if (!$('viewScore').hidden && SC) return true;
      return false;
    }

    return {
      stopScoreTimers,
      updateScoreKbVisibilityUI,
      startScoreChallenge,
      nextScoreItem,
      rebuildKb,
      resetScore,
      bindScoreEvents,
      handleScoreKeydown
    };
  }

  var api = { create: create };
  global.EigoFlowScoreTyping = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowScoreTyping = api;
})(typeof window !== 'undefined' ? window : globalThis);
