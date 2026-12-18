// 役割: North-Star方針・文法ビジュアル補講・ペラペラ道場（0.5秒即答/シャドーイング/ロールプレイ）・成長ハブ・マイク発音評価を担当する
// 公開する関数: window.EigoFlowFluencyGrowth (create, nsSpeakSlow, flStopTimer, flSpeakRateBase, updateFlBadge, renderFluencyDojoBase, openFluencyDojo, bindFluencyDojoEvents, renderRoleplayTabBase, renderGrowthHubBase, bindPhase5Events, p6CreateMicWidgetBase)
// 依存先: window.EIGO_FLOW_FLUENCY_DATA, window.EIGO_FLOW_STUDY_UNITS, window.EigoFlowApp
(function (global) {
  'use strict';

  function computeGrowthWeakSummary(ks, wm) {
    const safeKs = (ks && typeof ks === 'object') ? ks : {};
    const safeWm = (wm && typeof wm === 'object') ? wm : {};
    const logs = Array.isArray(safeKs.mistakeLogs) ? safeKs.mistakeLogs : [];
    const seen = new Set();
    const uniqueMisses = [];
    for (let i = 0; i < logs.length; i++) {
      const m = logs[i];
      if (!m || !m.target || !m.ja) continue;
      const key = String(m.target).trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      uniqueMisses.push(m);
      if (uniqueMisses.length >= 10) break;
    }
    const tg = String(safeKs.targetGrade || '3');
    const weakRe = tg === '3' ? /^(?:e[vorlw]3_|cd3_)/ : new RegExp('^e[vorlw]' + tg + '_');
    let ekWeakCount = Object.keys(safeWm).filter(k => safeWm[k] > 0 && weakRe.test(k)).length;
    try {
      if (global._p259 && typeof global._p259.buildWeakRevengeQueue === 'function') {
        const preview = global._p259.buildWeakRevengeQueue(tg);
        if (preview && typeof preview.totalWeak === 'number') ekWeakCount = preview.totalWeak;
      }
    } catch (_) {}
    return {
      mistakeLogTotal: logs.length,
      revengeUniqueCount: uniqueMisses.length,
      uniqueMisses,
      ekWeakCount
    };
  }

  function buildGrowthChartSvg(days) {
    const list = Array.isArray(days) ? days : [];
    const maxV = Math.max(15, ...list.map(d => Number(d && d.val) || 0));
    const baseline = 92;
    const maxBarH = 62;
    const bars = list.map((d, idx) => {
      const val = Number(d && d.val) || 0;
      const x = 16 + idx * 48;
      const h = Math.max(4, Math.round((val / maxV) * maxBarH));
      const y = baseline - h;
      const col = val >= 15 ? '#16a34a' : (val > 0 ? '#0284c7' : '#cbd5e1');
      return `<rect x="${x}" y="${y}" width="28" height="${h}" rx="6" fill="${col}"/>
              <text x="${x + 14}" y="${y - 6}" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">${val}</text>
              <text x="${x + 14}" y="108" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">${d.lbl || ''}</text>`;
    }).join('');
    return `<svg viewBox="0 0 360 116" style="width:100%;height:auto;display:block;">${bars}</svg>`;
  }

  function create(app) {
    const {
      $, el, svgEl, getLocalDateStr, getTodayStr, sfx, saveData, soundAllowed, speakNow, pickEnVoice, evaluatePronunciation, startMicCapture, toast, showView, kmState, kmGoalProgress, kmIsUnitMastered, kmGetDueItems, KUMON_UNITS, ekWeakMap, startPlay, openKotobaFlow, openTenseMaster, openEikenMenuForTargetGrade, SpeechRecAPI
    } = app;

    // NORTH-STAR RUNTIME SPEC & PHASE 1 ZERO-TEXTBOOK + MOTIVATION ENGINE
    // =========================================================================
    window.RELAYTOWN_NORTH_STAR = Object.freeze({
      version: '3.0-pinnacle-p47',
      ultimateGoal: '全ての英語教材の頂点に立ち、学校・塾・通信教材・教科書・参考書・他のアプリを一切必要とせずに、最高効率・迷いゼロ・最大モチベーションで「英検の満点合格」と「ペラペラに喋れる英語力」の両方を達成する究極の英語学習アプリ',
      fiveTargets: [
        '1. 「翻訳ゼロ・0.5秒以内」で口から出る英語脳（日本語訳なしの自動化）',
        '2. ネイティブ実速（150〜180 WPM）＆音声変化（リンキング・リダクション）を字幕なし100%理解',
        '3. 初対面のネイティブと15分間、詰まらず雑談・議論できる実戦会話力（言い換え・相槌・質問返し）',
        '4. CEFR A1（英検5級）→ C1（英検1級）まで一生乗り換え不要の一本道（当面は5〜3級を世界一完成度へ）',
        '5. 「勉強」ではなく「毎日つい開いてしまう」継続率の頂点（登録不要・広告ゼロ・1タップ開始）'
      ],
      pillars: [
        'つまずきゼロ解説（参考書不要）',
        '迷わせない最高効率ルート（1タスク集中×完全自動カリキュラム）',
        '英検満点合格の4技能カバー（5級〜3級）',
        'モチベーションの最大化と維持（弱点リベンジ可視化）'
      ]
    });

    function nsSpeakSlow(text) {
      if (!text) return;
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'en-US';
          u.rate = 0.72;
          window.speechSynthesis.speak(u);
        }
      } catch (e) {}
    }

    function nsRecordOvercome(countDelta) {
      const ks = kmState();
      ks.overcomeCount = (ks.overcomeCount || 0) + (countDelta || 1);
      saveData();
      return ks.overcomeCount;
    }

    app.wrapFn('recordEikenAnswer', (_origRecordEikenAnswer) => function(item, isOk, explainHtml) {
        const wmBefore = ekWeakMap();
        const wasWeak = !!(item && item.id && wmBefore[item.id] > 0);
        let chosenText = '';
        let correctText = '';
        try {
          const ngBtn = document.querySelector('#ekStageWrap .ng');
          const okBtn = document.querySelector('#ekStageWrap .ok');
          if (ngBtn) chosenText = ngBtn.textContent.replace(/^\d+\.\s*/, '').trim();
          if (okBtn) correctText = okBtn.textContent.replace(/^\d+\.\s*/, '').trim();
        } catch (e) {}

        _origRecordEikenAnswer.apply(this, arguments);

        const ex = $('ekExplainBox');
        if (!ex) return;

        if (isOk && wasWeak) {
          nsRecordOvercome(1);
          // 克服表示は解説内の1行（p67-conquer-banner）に統一。二重バナーは出さない。
        } else if (!isOk && item && item._part !== 'reading' && chosenText && correctText && chosenText !== correctText) {
          const cmp = el('div', { class: 'ek-compare-card' });
          cmp.append(
            el('div', null, el('span', { class: 'ek-good' }, `⭕ 正解：「${correctText}」`), ' が自然な表現になります。'),
            el('div', { style: 'margin-top:3px;' }, el('span', { class: 'ek-bad' }, `❌ 選んだ答え：「${chosenText}」`), ' → 文脈や文法の形と合いません。')
          );
          // #561: Place wrong-choice reason AFTER correct answer, translation, reasoning & idiom
          const afterAnchor = ex.querySelector('.p222-review-link-notice, .p141-explain-more, .ek-explain-audio-row');
          if (afterAnchor && afterAnchor.parentNode === ex) {
            ex.insertBefore(cmp, afterAnchor);
          } else {
            ex.appendChild(cmp);
          }
        }

        const spkText = item && (item.full || (typeof item.ans === 'string' ? item.ans : (item.opts ? item.opts[item.ans] : '')));
        const hasAudioBtn = !!(ex.querySelector && ex.querySelector('[data-ek-audio-btn], .ek-explain-audio-btn'));
        if (spkText && !hasAudioBtn && (typeof soundAllowed !== 'function' || soundAllowed())) {
          ex.appendChild(el('button', {
            type: 'button',
            class: 'btn sm ek-explain-audio-btn',
            'data-ek-audio-btn': '1',
            style: 'margin-top:8px;',
            onclick: () => nsSpeakSlow(spkText)
          }, '🔊 英語を聞く'));
        }

        // Phase 318 (#445/#446): #ekNextStickyBar is fixed at viewport bottom, so do not scroll header/script off screen.
      });

    app.wrapFn('kmRecordSrs', (_origKmRecordSrs) => function(id, isOk) {
        const ks = kmState();
        const wasWeak = !!(id && ks.weak && ks.weak[id] > 0);
        const res = _origKmRecordSrs.apply(this, arguments);
        if (isOk && wasWeak) {
          const totalOv = nsRecordOvercome(1);
          try {
            if (typeof showToast === 'function') showToast(`🎉 苦手克服1回目！後日もう一度確認（累計 ${totalOv}問）`);
          } catch (e) {}
        }
        return res;
      });


    // =========================================================================
    // PHASE 2: ZERO-TEXTBOOK VISUAL MICRO-LESSONS FOR ALL CORE GRAMMAR UNITS
    // =========================================================================

    app.wrapFn('kmRenderUnitGuide', (_origKmRenderUnitGuide) => function(unit, onProceed) {
        _origKmRenderUnitGuide.apply(this, arguments);
        const card = $('kmGuideCard');
        if (!card || card.hidden || !unit) return;
        const oldVis = card.querySelector('.km-vis-wrap');
        if (oldVis) oldVis.remove();

        const vl = app.KM_VISUAL_LESSONS[unit.id];
        if (!vl) return;

        const wrap = el('div', { class: 'km-vis-wrap' });
        const svgBox = el('div', { class: 'km-vis-svg-box' });
        svgBox.innerHTML = vl.svg;
        wrap.appendChild(svgBox);

        const exRow = el('div', { class: 'km-vis-ex-row' },
          el('div', null,
            el('div', { class: 'km-vis-ex-en' }, vl.exEn),
            el('div', { class: 'km-vis-ex-ja' }, vl.exJa)
          ),
          el('div', { class: 'row', style: 'gap:6px;' },
            el('button', {
              type: 'button', class: 'btn xs',
              onclick: () => { if (typeof speakNow === 'function') speakNow(vl.exEn); }
            }, '🔊 聞く'),
            el('button', {
              type: 'button', class: 'btn xs',
              onclick: () => { if (typeof nsSpeakSlow === 'function') nsSpeakSlow(vl.exEn); }
            }, '🐢 ゆっくり')
          )
        );
        wrap.appendChild(exRow);

        const chk = el('div', { class: 'km-vis-check' });
        const fb = el('div', { class: 'km-vis-check-fb', hidden: true });
        const optWrap = el('div', { class: 'km-vis-check-opts' });
        vl.opts.forEach((optText, idx) => {
          const b = el('button', {
            type: 'button', class: 'km-vis-opt-btn',
            onclick: () => {
              const isOk = idx === vl.ans;
              [...optWrap.children].forEach((btnEl, bi) => {
                btnEl.classList.remove('ok', 'ng');
                if (bi === vl.ans) btnEl.classList.add('ok');
                else if (bi === idx && !isOk) btnEl.classList.add('ng');
              });
              fb.hidden = false;
              fb.style.color = isOk ? '#15803d' : '#b91c1c';
              fb.textContent = isOk ? vl.okFb : vl.ngFb;
              if (isOk) { if (sfx && sfx.ok) sfx.ok(); }
              else { if (sfx && sfx.nudge) sfx.nudge(); }
            }
          }, optText);
          optWrap.appendChild(b);
        });
        chk.append(
          el('div', { class: 'km-vis-check-q' }, '🎯 3秒チェック：' + vl.q),
          optWrap,
          fb
        );
        wrap.appendChild(chk);

        if (vl.tenseLink) {
          wrap.appendChild(el('button', {
            type: 'button', class: 'btn sm soft',
            style: 'margin-top:8px;width:100%;',
            onclick: () => { if (typeof openTenseMaster === 'function') openTenseMaster('timeline'); }
          }, '⏱️ 時間軸で7つの時制をまるごと見比べる →'));
        }

        const ul = $('kmGuidePoints');
        if (ul && ul.parentNode === card) {
          card.insertBefore(wrap, ul);
        } else {
          card.appendChild(wrap);
        }
      });


    // =========================================================================
    // PHASE 4: FLUENCY & 0.5s AUTOMATICITY DOJO (SPEAKING + LINKING + PARAPHRASE)
    // =========================================================================
    let flTimerId = null;
    let flRevealed = false;

    function flStopTimer() {
      if (flTimerId) { clearInterval(flTimerId); flTimerId = null; }
    }

    function flSpeakRateBase(text, rate) {
      if (!text) return;
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'en-US';
          u.rate = rate || 1.0;
          window.speechSynthesis.speak(u);
        }
      } catch (e) {}
    }

    function updateFlBadge() {
      const ks = kmState();
      const cnt = Object.keys(ks.fluencySolved || {}).length;
      const b = $('flProgBadge');
      if (b) b.textContent = `🗣️ ペラペラ習得 ${cnt}問`;
    }

    function renderFluencyDojoBase() {
      flStopTimer();
      updateFlBadge();
      $('flTabFlash').classList.toggle('active', app.flTab === 'flash');
      $('flTabShadow').classList.toggle('active', app.flTab === 'shadow');
      $('flTabConv').classList.toggle('active', app.flTab === 'conv');
      const body = $('flBody');
      if (!body) return;
      body.replaceChildren();

      if (app.flTab === 'flash') {
        const it = app.FL_FLASH_ITEMS[app.flIdx % app.FL_FLASH_ITEMS.length];
        flRevealed = false;
        app.flStartMs = Date.now();
        const timerEl = el('span', { class: 'fl-timer-pill' }, '⏱ 0.0 秒');
        flTimerId = setInterval(() => {
          const sec = (Date.now() - app.flStartMs) / 1000;
          timerEl.textContent = `⏱ ${sec.toFixed(1)} 秒`;
          timerEl.classList.toggle('fast', sec <= 1.5);
        }, 100);

        const ansBox = el('div', { class: 'fl-answer-box', hidden: true });
        let card = null;
        let revealBtn = null;
        const revealFlashAnswer = (opts = {}) => {
          if (flRevealed) return;
          flRevealed = true;
          flStopTimer();
          const mode = opts.mode || 'said';
          const elapsed = ((Date.now() - app.flStartMs) / 1000).toFixed(1);
          const rank = Number(elapsed) <= 0.8 ? '⚡ ネイティブ級！' : (Number(elapsed) <= 2.0 ? '🔥 英語脳スピード！' : '👍 声に出して定着させよう！');
          if (mode !== 'stuck') {
            const ks = kmState();
            if (!ks.fluencySolved) ks.fluencySolved = {};
            ks.fluencySolved[it.id] = true;
            saveData();
            updateFlBadge();
          }
          if (revealBtn) {
            revealBtn.hidden = true;
            revealBtn.disabled = true;
          }
          if (card) {
            const srsRow = card.querySelector('.p21-srs-row');
            if (srsRow) {
              srsRow.hidden = true;
              srsRow.querySelectorAll('button').forEach(b => { b.disabled = true; });
            }
          }
          if (mode === 'said') sfx.ok();
          app.flSpeakRate(it.en, 1.0);
          const statusColor = mode === 'stuck' ? '#b45309' : (mode === 'fast' ? '#15803d' : '#0369a1');
          const statusText = mode === 'stuck'
            ? `🔁 詰まったフレーズ（すぐ再出題にセット）｜正解を確認して声に出してみよう`
            : (mode === 'fast'
              ? `⚡ 0.5秒反射クリア！（反応タイム：${elapsed}秒）｜復習リストに登録しました`
              : `反応タイム：${elapsed}秒 ｜ ${rank}`);
          const nextHandler = typeof opts.nextFn === 'function'
            ? opts.nextFn
            : () => { app.flIdx++; sfx.tap(); app.renderFluencyDojo(); };
          ansBox.hidden = false;
          ansBox.replaceChildren(
            el('div', { class: 'fl-reveal-status', style: `font-size:0.78rem;font-weight:900;color:${statusColor};margin-bottom:4px;` }, statusText),
            el('div', { class: 'fl-en-big' }, it.en),
            el('div', { class: 'fl-link-tip' }, `🎧 ネイティブ音のコツ：${it.link}`),
            el('div', { class: 'fl-speed-row' },
              el('button', { type: 'button', class: 'btn xs', onclick: () => app.flSpeakRate(it.en, 0.75) }, '🐢 0.75倍'),
              el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(it.en, 1.0) }, '🔊 標準'),
              el('button', { type: 'button', class: 'btn xs', onclick: () => app.flSpeakRate(it.en, 1.25) }, '🚀 1.25倍')
            ),
            el('button', {
              type: 'button', class: 'btn primary fl-next-btn', style: 'width:100%;margin-top:10px;',
              onclick: nextHandler
            }, '次のフレーズへ →')
          );
        };
        revealBtn = el('button', {
          type: 'button', class: 'btn primary fl-reveal-btn', style: 'width:100%;',
          onclick: () => revealFlashAnswer({ mode: 'said' })
        }, '🎤 言えた！答えとネイティブ音声を確認');
        card = el('div', { class: 'fl-card fl-card-compact' },
          el('div', { class: 'between' },
            el('span', { class: 'fl-scene-tag' }, `${it.scene}（${(app.flIdx % app.FL_FLASH_ITEMS.length) + 1}/${app.FL_FLASH_ITEMS.length}）`),
            timerEl
          ),
          el('div', { class: 'fl-prompt-ja' }, `「${it.ja}」`),
          el('div', { class: 'sub fl-prompt-guide', style: 'font-size:0.76rem;margin-bottom:8px;' }, '日本語を訳さずパッと声に出してみよう（目標1.5秒 → 0.5秒）'),
          revealBtn,
          ansBox
        );
        card._revealFlashAnswer = revealFlashAnswer;
        body.appendChild(card);
      } else if (app.flTab === 'shadow') {
        const it = app.FL_SHADOW_ITEMS[app.flIdx % app.FL_SHADOW_ITEMS.length];
        const card = el('div', { class: 'fl-card' },
          el('div', { class: 'between', style: 'margin-bottom:6px;' },
            el('span', { class: 'fl-scene-tag' }, `${it.title}（${(app.flIdx % app.FL_SHADOW_ITEMS.length) + 1}/${app.FL_SHADOW_ITEMS.length}）`),
            el('span', { class: 'sub', style: 'font-size:0.75rem;font-weight:800;' }, '音声に0.3秒遅れてマネしよう')
          ),
          el('div', { class: 'fl-en-big', style: 'margin-top:8px;' }, it.en),
          el('div', { class: 'sub', style: 'font-size:0.84rem;font-weight:700;' }, it.ja),
          el('div', { class: 'fl-link-tip' }, `🎧 音声変化ポイント：${it.link}`),
          el('div', { class: 'fl-speed-row' },
            el('button', { type: 'button', class: 'btn sm', onclick: () => app.flSpeakRate(it.en, 0.75) }, '🐢 ゆっくり(0.75x)'),
            el('button', { type: 'button', class: 'btn sm soft', onclick: () => app.flSpeakRate(it.en, 1.0) }, '🚶 標準(1.0x)'),
            el('button', { type: 'button', class: 'btn sm primary', onclick: () => app.flSpeakRate(it.en, 1.25) }, '🚀 実速(1.25x)')
          ),
          el('button', {
            type: 'button', class: 'btn primary', style: 'width:100%;margin-top:12px;',
            onclick: () => {
              const ks = kmState();
              if (!ks.fluencySolved) ks.fluencySolved = {};
              ks.fluencySolved[it.id] = true;
              saveData();
              updateFlBadge();
              sfx.ok();
              app.flIdx++;
              app.renderFluencyDojo();
            }
          }, '✅ シャドーイング完了！次へ →')
        );
        body.appendChild(card);
      } else {
        const it = app.FL_CONV_ITEMS[app.flIdx % app.FL_CONV_ITEMS.length];
        const ansBox = el('div', { class: 'fl-answer-box', hidden: true });
        const card = el('div', { class: 'fl-card' },
          el('span', { class: 'fl-scene-tag' }, `💬 ${it.skill}`),
          el('div', { class: 'fl-en-big', style: 'margin-top:10px;color:#0f172a;' }, `👤 "${it.partner}"`),
          el('div', { class: 'sub', style: 'font-size:0.8rem;margin-bottom:8px;' }, it.partnerJa),
          el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(it.partner, 1.0) }, '🔊 相手のセリフを聞く'),
          el('div', { class: 'fl-link-tip', style: 'margin-top:10px;' }, `💡 返し方の作戦：${it.hint}`),
          el('button', {
            type: 'button', class: 'btn primary', style: 'width:100%;margin-top:10px;',
            onclick: () => {
              const ks = kmState();
              if (!ks.fluencySolved) ks.fluencySolved = {};
              ks.fluencySolved[it.id] = true;
              saveData();
              updateFlBadge();
              sfx.ok();
              app.flSpeakRate(it.model, 1.0);
              ansBox.hidden = false;
              ansBox.replaceChildren(
                el('div', { style: 'font-size:0.78rem;font-weight:900;color:#0f766e;' }, '⭕ お手本レスポンス（そのまま真似して声に出そう！）'),
                el('div', { class: 'fl-en-big', style: 'margin-top:4px;' }, it.model),
                el('div', { class: 'sub', style: 'font-size:0.8rem;margin-top:4px;' }, `＋ さらに続ける一言：${it.followup}`),
                el('div', { class: 'row', style: 'gap:6px;margin-top:8px;' },
                  el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(it.model, 1.0) }, '🔊 お手本を聞く'),
                  el('button', { type: 'button', class: 'btn xs', onclick: () => app.flSpeakRate(it.followup, 1.0) }, '🔊 質問返しを聞く')
                ),
                el('button', {
                  type: 'button', class: 'btn primary', style: 'width:100%;margin-top:10px;',
                  onclick: () => { app.flIdx++; sfx.tap(); app.renderFluencyDojo(); }
                }, '次の会話シーンへ →')
              );
            }
          }, '🎤 声に出して返してみた！お手本を確認'),
          ansBox
        );
        body.appendChild(card);
        app.flSpeakRate(it.partner, 1.0);
      }
    }

    function openFluencyDojo(initialTab) {
      app.flTab = initialTab || 'flash';
      showView('viewFluencyDojo');
      app.renderFluencyDojo();
    }

    function bindFluencyDojoEvents() {
      const btnHome = $('btnFlHome');
      if (btnHome) btnHome.addEventListener('click', () => { flStopTimer(); sfx.tap(); showView('viewHome'); app.renderHome(); });
      const t1 = $('flTabFlash');
      const t2 = $('flTabShadow');
      const t3 = $('flTabConv');
      if (t1) t1.addEventListener('click', () => { sfx.tap(); app.flTab = 'flash'; app.flIdx = 0; app.renderFluencyDojo(); });
      if (t2) t2.addEventListener('click', () => { sfx.tap(); app.flTab = 'shadow'; app.flIdx = 0; app.renderFluencyDojo(); });
      if (t3) t3.addEventListener('click', () => { sfx.tap(); app.flTab = 'conv'; app.flIdx = 0; app.renderFluencyDojo(); });
      updateFlBadge();
    }


    // =========================================================================
    // PHASE 5: GROWTH DASHBOARD + CEFR A1->C1 LADDER + MULTI-TURN ROLEPLAY
    // =========================================================================

    const P5_ADV_DRILLS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P5_ADV_DRILLS) || [];

    function renderRoleplayTabBase(body) {
      const sc = app.P5_ROLEPLAY_SCENARIOS[app.p5RoleIdx % app.P5_ROLEPLAY_SCENARIOS.length];
      const card = el('div', { class: 'fl-card' });
      const topRow = el('div', { class: 'between', style: 'gap:6px;flex-wrap:wrap;margin-bottom:8px;' },
        el('span', { class: 'fl-scene-tag' }, sc.title),
        el('button', {
          type: 'button', class: 'btn xs',
          onclick: () => {
            app.p5RoleIdx = (app.p5RoleIdx + 1) % app.P5_ROLEPLAY_SCENARIOS.length;
            app.p5RoleTurn = 0;
            app.p5RoleHistory = [];
            sfx.tap();
            app.renderFluencyDojo();
          }
        }, '🔄 シナリオ切替')
      );
      card.appendChild(topRow);

      const chatLog = el('div', { class: 'p5-chat-log' });
      app.p5RoleHistory.forEach(m => {
        chatLog.appendChild(el('div', { class: 'p5-bubble ' + m.who }, m.text));
      });

      if (app.p5RoleTurn < sc.turns.length) {
        const cur = sc.turns[app.p5RoleTurn];
        chatLog.appendChild(el('div', { class: 'p5-bubble ai' },
          el('div', { style: 'font-weight:900;' }, cur.ai),
          el('div', { style: 'font-size:0.74rem;opacity:0.85;margin-top:2px;' }, cur.aiJa)
        ));
        card.appendChild(chatLog);
        card.appendChild(el('button', {
          type: 'button', class: 'btn xs soft',
          onclick: () => app.flSpeakRate(cur.ai, 1.0)
        }, '🔊 相手のセリフをもう一度聞く'));

        const optWrap = el('div', { class: 'p5-reply-opts' });
        cur.opts.forEach(o => {
          optWrap.appendChild(el('button', {
            type: 'button', class: 'p5-reply-btn',
            onclick: () => {
              app.p5RoleHistory.push({ who: 'ai', text: cur.ai });
              app.p5RoleHistory.push({ who: 'me', text: o.en });
              app.p5RoleTurn++;
              sfx.ok();
              app.flSpeakRate(o.en, 1.0);
              if (app.p5RoleTurn >= sc.turns.length) {
                const ks = kmState();
                if (!ks.fluencySolved) ks.fluencySolved = {};
                ks.fluencySolved['role_' + app.p5RoleIdx] = true;
                saveData();
                updateFlBadge();
              }
              setTimeout(() => app.renderFluencyDojo(), 350);
            }
          },
            el('div', null, '🎤 ' + o.en),
            el('div', { class: 'sub', style: 'font-size:0.74rem;margin-top:2px;' }, o.ja)
          ));
        });
        card.appendChild(el('div', { class: 'sub', style: 'font-size:0.76rem;margin-top:10px;font-weight:800;' }, '声に出して読み上げてから、返事を選ぼう！'));
        card.appendChild(optWrap);
        if (app.p5RoleHistory.length === 0) app.flSpeakRate(cur.ai, 1.0);
      } else {
        chatLog.appendChild(el('div', { class: 'p5-bubble ai' }, '🎉 ' + sc.closing));
        card.appendChild(chatLog);
        card.appendChild(el('div', { class: 'fl-link-tip' }, '🎉 会話ラリー完走！声に出して繰り返すほど、本番でも0.5秒で口から出るようになります。'));
        card.appendChild(el('button', {
          type: 'button', class: 'btn primary', style: 'width:100%;margin-top:10px;',
          onclick: () => {
            app.p5RoleIdx = (app.p5RoleIdx + 1) % app.P5_ROLEPLAY_SCENARIOS.length;
            app.p5RoleTurn = 0;
            app.p5RoleHistory = [];
            sfx.tap();
            app.renderFluencyDojo();
          }
        }, '次の会話シナリオに挑戦 →'));
        app.flSpeakRate(sc.closing, 1.0);
      }
      body.appendChild(card);
    }

    // Hook 4th tab into renderFluencyDojo
    app.wrapFn('renderFluencyDojo', (_origRenderFluencyDojo) => function() {
        const t4 = $('flTabRole');
        if (t4) t4.classList.toggle('active', app.flTab === 'role');
        if (app.flTab === 'role') {
          flStopTimer();
          updateFlBadge();
          if ($('flTabFlash')) $('flTabFlash').classList.remove('active');
          if ($('flTabShadow')) $('flTabShadow').classList.remove('active');
          if ($('flTabConv')) $('flTabConv').classList.remove('active');
          const body = $('flBody');
          if (body) { body.replaceChildren(); app.renderRoleplayTab(body); }
          return;
        }
        _origRenderFluencyDojo.apply(this, arguments);
      });

    function renderGrowthHubBase() {
      const ks = kmState();
      const tg = ks.targetGrade || '3';
      const g5 = kmGoalProgress('5');
      const g4 = kmGoalProgress('4');
      const g3 = kmGoalProgress('3');
      const curGp = tg === '3' ? g3 : (tg === '4' ? g4 : g5);
      let reversePlan = null;
      try {
        if (window.EigoFlowHomeUx && typeof window.EigoFlowHomeUx.computePerfectMasteryPrintPlan === 'function') {
          reversePlan = window.EigoFlowHomeUx.computePerfectMasteryPrintPlan();
        }
      } catch (_) { reversePlan = null; }
      const primaryPct = (reversePlan && typeof reversePlan.overallPct === 'number') ? reversePlan.overallPct : curGp.totalPct;
      const flCnt = Object.keys(ks.fluencySolved || {}).length;
      const tmCnt = Object.keys(ks.tenseSolved || {}).length;
      const weakSum = computeGrowthWeakSummary(ks, typeof ekWeakMap === 'function' ? ekWeakMap() : {});

      const nowBadge = $('p5CefrNowBadge');
      if (nowBadge) nowBadge.textContent = `現在：英検${tg}級に挑戦中`;

      const grid = $('p5StatGrid');
      if (grid) {
        grid.replaceChildren(
          el('div', { class: 'p5-stat-card' },
            el('div', { class: 'p5-stat-val' }, `約${primaryPct}%`),
            el('div', { class: 'p5-stat-lbl' }, `🎯 英検${tg}級 全体の進捗（復習の予測込み）`)
          ),
          el('div', { class: 'p5-stat-card' },
            el('div', { class: 'p5-stat-val', style: 'color:#0284c7;' }, `${flCnt}問`),
            el('div', { class: 'p5-stat-lbl' }, '🗣️ 英語で即答できた数')
          ),
          el('div', { class: 'p5-stat-card' },
            el('div', { class: 'p5-stat-val', style: 'color:#d97706;' }, `${weakSum.mistakeLogTotal}件`),
            el('div', { class: 'p5-stat-lbl' }, '📝 これまでの間違い記録（全級・解決済み含む）')
          ),
          el('div', { class: 'p5-stat-card' },
            el('div', { class: 'p5-stat-val', style: 'color:#7c3aed;' }, `${tmCnt}/24問`),
            el('div', { class: 'p5-stat-lbl' }, '⏱️ 時制・完了形')
          )
        );
      }

      // 7-day SVG Bar Chart (canonical unified totals: today parity + cumulative >= 7-day total)
      const chartBox = $('p5ChartBox');
      if (chartBox) {
        const todayS = (typeof getTodayStr === 'function') ? getTodayStr() : getLocalDateStr(new Date());
        const tot272 = p272ComputeQuestionTotals(app.DATA, ks, todayS);
        chartBox.innerHTML = buildGrowthChartSvg(tot272.days) +
          `<div class="sub p272-chart-totals" style="margin-top:6px;font-size:0.76rem;font-weight:800;color:#475569;text-align:center;">今日 ${tot272.todayQuestions}問 ／ 直近7日合計 ${tot272.sevenDayTotal}問 ／ 累計 ${tot272.cumulativeTotal}問（全級合計）</div>`;
      }

      // CEFR A1 -> C1 Ladder
      const tiers = [
        { cefr: 'A1', name: '英検5級（中学基礎）', pct: g5.totalPct, active: tg === '5', unlock: true, grade: '5' },
        { cefr: 'A2', name: '英検4級（日常会話基礎）', pct: g4.totalPct, active: tg === '4', unlock: true, grade: '4' },
        { cefr: 'A2+/B1', name: '英検3級（中学英語完全制覇）', pct: g3.totalPct, active: tg === '3', unlock: true, grade: '3' },
        { cefr: 'A2+/B1', name: '英検準2級（高校基礎・社会話題）', pct: null, active: false, grade: '2p', launchable: !!(app.EIKEN_EXAM_DATA['2p'] && app.EIKEN_EXAM_DATA['2p'].vocab && app.EIKEN_EXAM_DATA['2p'].vocab.length), advIdx: 0 },
        { cefr: 'B1+/B2', name: '英検2級（高校卒業・海外生活）', pct: null, active: false, advIdx: 1 },
        { cefr: 'B2', name: '英検準1級（大学・ビジネス議論）', pct: null, active: false, advIdx: 2 },
        { cefr: 'C1', name: '英検1級（ペラペラ最上位・世界基準）', pct: null, active: false, advIdx: 3 }
      ];
      const devOn = (() => { try { return /[?&]dev=1(?:&|$)/.test(String(location.search || '')); } catch (_) { return false; } })();
      const visibleTiers = devOn ? tiers : tiers.filter(t => t.unlock);
      const listEl = $('p5CefrList');
      const advBox = $('p5AdvDrillBox');
      if (listEl) {
        listEl.replaceChildren();
        const buildTierRow = (t) => {
          const rightEl = t.unlock
            ? el('span', { style: 'font-weight:900;color:#0f766e;' }, (() => {
              if (t.active) return '今挑戦中';
              const ls = (window.EigoFlowMasteryLedger && typeof window.EigoFlowMasteryLedger.computeGradeLedger === 'function') ? window.EigoFlowMasteryLedger.computeGradeLedger(ks, t.grade) : null;
              const altPct = ls && typeof ls.eikenCoveragePct === 'number' ? ls.eikenCoveragePct : (Number(t.pct) || 0);
              return altPct > 0 ? `解いた割合（出題カバー率 ${altPct}%）` : 'これから';
            })())
            : t.launchable
              ? el('button', {
                  type: 'button', class: 'btn xs primary',
                  onclick: () => { sfx.tap(); app.ekGrade = t.grade; showView('viewEiken'); app.renderEikenMenu(); }
                }, '🟠 準2級に挑戦')
              : el('button', {
                type: 'button', class: 'btn xs soft',
                onclick: () => {
                  const dr = P5_ADV_DRILLS[t.advIdx];
                  if (!advBox || !dr) return;
                  advBox.hidden = false;
                  advBox.replaceChildren(
                    el('div', { class: 'fl-card' },
                      el('span', { class: 'fl-scene-tag' }, `🚀 先取りチャレンジ：${dr.level}`),
                      el('div', { class: 'fl-prompt-ja', style: 'font-size:0.98rem;' }, dr.q),
                      el('div', { class: 'fl-en-big', style: 'font-size:1rem;' }, dr.en),
                      el('div', { class: 'fl-link-tip' }, `💡 ポイント：${dr.tip}`),
                      el('div', { class: 'row', style: 'gap:6px;margin-top:8px;' },
                        el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(dr.en, 1.0) }, '🔊 ネイティブ音声'),
                        el('button', { type: 'button', class: 'btn xs', onclick: () => app.flSpeakRate(dr.en, 1.25) }, '🚀 実速1.25倍')
                      )
                    )
                  );
                  app.flSpeakRate(dr.en, 1.0);
                  advBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
              }, '🚀 先取り体験');
          const badgeLbl = t.grade === '5' ? '5級' : t.grade === '4' ? '4級' : t.grade === '3' ? '3級' : t.cefr;
          return el('div', { class: 'p5-cefr-row' + (t.active ? ' active-tier' : '') },
            el('div', { class: 'row', style: 'gap:8px;' },
              el('span', { class: 'p5-cefr-badge' }, badgeLbl),
              el('strong', null, t.name)
            ),
            rightEl
          );
        };
        const activeTiers = visibleTiers.filter(t => t.active);
        const otherTiers = visibleTiers.filter(t => !t.active);
        activeTiers.forEach(t => listEl.appendChild(buildTierRow(t)));
        if (otherTiers.length > 0) {
          const otherSummaryLbl = otherTiers.filter(t => t.unlock).map(t => `${t.grade}級`).join('・') || 'ほかの級';
          const det = el('details', { id: 'p763OtherGradesDetails', style: 'margin-top:6px;' },
            el('summary', { style: 'cursor:pointer;font-size:0.78rem;font-weight:800;color:#475569;padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;' }, `▸ ほかの級の実績を見る（${otherSummaryLbl}）`),
            el('div', { class: 'sub', style: 'font-size:0.72rem;color:#64748b;margin:6px 2px;' }, '※ほかの級の％は、その級の問題を1回以上解いた割合です。以前ほかの級（3級など）を先に解いた履歴があると、学習中の級より高く表示されることがあります。'),
            ...otherTiers.map(buildTierRow)
          );
          listEl.appendChild(det);
        }
      }
    }

    function bindPhase5Events() {
      const btnHome = $('btnGrowthHome');
      if (btnHome) btnHome.addEventListener('click', () => { sfx.tap(); showView('viewHome'); app.renderHome(); });
      const btnBottom = $('btnGrowthBackBottom');
      if (btnBottom) btnBottom.addEventListener('click', () => { sfx.tap(); showView('viewHome'); app.renderHome(); });
      const t4 = $('flTabRole');
      if (t4) t4.addEventListener('click', () => { sfx.tap(); app.flTab = 'role'; app.p5RoleTurn = 0; app.p5RoleHistory = []; app.renderFluencyDojo(); });
    }


    // =========================================================================
    // PHASE 6: MIC PRONUNCIATION SCORING + AUTO CUSTOM WEAKNESS REVENGE TEST
    // =========================================================================
    let p6ActiveRec = null;

    function p6NormalizeWords(str) {
      return String(str || '')
        .toLowerCase()
        .replace(/[^a-z0-9'\s]/g, ' ')
        .replace(/\bi'm\b/g, 'i am')
        .replace(/\bdon't\b/g, 'do not')
        .replace(/\bcan't\b/g, 'cannot')
        .replace(/\bwanna\b/g, 'want to')
        .replace(/\bgonna\b/g, 'going to')
        .split(/\s+/)
        .filter(Boolean);
    }

    function p6CreateMicWidgetBase(targetText, onMastered) {
      const box = el('div', { class: 'p6-mic-box' });
      const resEl = el('div', { style: 'margin-top:8px;', hidden: true });
      const btn = el('button', { type: 'button', class: 'btn sm soft p6-mic-btn' }, '🎙️ マイクで発音＆流暢さチェック');

      btn.addEventListener('click', () => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
          resEl.hidden = false;
          resEl.replaceChildren(el('div', { class: 'sub', style: 'font-size:0.78rem;color:#b45309;font-weight:800;' },
            '⚠ このブラウザ環境では音声認識が使えません。Safari/Chromeで開くとマイク採点が使えます（まずは声に出して上の音声と比べよう！）。'));
          return;
        }
        try {
          if (p6ActiveRec) { try { p6ActiveRec.stop(); } catch (e) {} p6ActiveRec = null; }
          const rec = new SR();
          p6ActiveRec = rec;
          rec.lang = 'en-US';
          rec.interimResults = false;
          rec.maxAlternatives = 1;
          const t0 = Date.now();
          btn.classList.add('listening');
          btn.textContent = '🔴 聞き取り中... 英語で話してね！';
          resEl.hidden = true;

          rec.onresult = (ev) => {
            btn.classList.remove('listening');
            btn.textContent = '🎙️ もう一度マイクで発音チェック';
            const said = (ev.results && ev.results[0] && ev.results[0][0]) ? ev.results[0][0].transcript : '';
            const sec = Math.max(0.6, (Date.now() - t0) / 1000);
            const tWords = p6NormalizeWords(targetText);
            const sWords = p6NormalizeWords(said);
            const sSet = new Set(sWords);
            let hits = 0;
            const chips = tWords.map(w => {
              const ok = sSet.has(w);
              if (ok) hits++;
              return el('span', { class: ok ? 'p6-word-ok' : 'p6-word-ng' }, w);
            });
            const pct = tWords.length ? Math.round((hits / tWords.length) * 100) : 0;
            const wpm = Math.min(240, Math.round((sWords.length / sec) * 60));
            const gradeMsg = pct >= 85 ? '🌟 ネイティブ級の発音クリア！' : (pct >= 65 ? '👍 よく通じる発音！赤線の単語を意識してみよう' : '🔥 ゆっくり音声を聞いてもう一度チャレンジ！');
            resEl.hidden = false;
            resEl.replaceChildren(
              el('div', { style: 'font-weight:900;font-size:0.86rem;color:' + (pct >= 75 ? '#15803d' : '#b45309') + ';' },
                `発音一致率：${pct}% ｜ 発話スピード目安：約${wpm} WPM`),
              el('div', { style: 'font-size:0.76rem;font-weight:800;color:#334155;margin:3px 0 6px;' }, gradeMsg),
              el('div', { style: 'font-size:0.74rem;color:#64748b;margin-bottom:4px;' }, `認識された英語：「${said}」`),
              el('div', null, ...chips)
            );
            if (pct >= 75) {
              if (sfx && sfx.ok) sfx.ok();
              if (onMastered) onMastered(pct, wpm);
            } else {
              if (sfx && sfx.nudge) sfx.nudge();
            }
          };
          rec.onerror = () => {
            btn.classList.remove('listening');
            btn.textContent = '🎙️ マイクで発音＆流暢さチェック';
            resEl.hidden = false;
            resEl.replaceChildren(el('div', { class: 'sub', style: 'font-size:0.78rem;color:#b45309;font-weight:800;' },
              '⚠ マイク権限がオフか、音声を聞き取れませんでした。ブラウザのマイク許可を確認してもう一度お試しください。'));
          };
          rec.onend = () => {
            btn.classList.remove('listening');
            if (btn.textContent.includes('聞き取り中')) btn.textContent = '🎙️ マイクで発音＆流暢さチェック';
          };
          rec.start();
        } catch (e) {
          btn.classList.remove('listening');
          btn.textContent = '🎙️ マイクで発音＆流暢さチェック';
          resEl.hidden = false;
          resEl.replaceChildren(el('div', { class: 'sub', style: 'font-size:0.78rem;color:#b45309;font-weight:800;' },
            '⚠ このプレビュー環境ではマイクを起動できません。ブラウザで直接HTMLを開くと音声採点が使えます。'));
        }
      });

      box.append(btn, resEl);
      return box;
    }

    // Inject Mic Widget automatically into Fluency Dojo Shadowing tab
    app.wrapFn('renderFluencyDojo', (_origRenderFluencyP6) => function() {
        _origRenderFluencyP6.apply(this, arguments);
        if (app.flTab === 'shadow') {
          const card = document.querySelector('#flBody .fl-card');
          const it = app.FL_SHADOW_ITEMS[app.flIdx % app.FL_SHADOW_ITEMS.length];
          if (card && it) {
            const micW = app.p6CreateMicWidget(it.en, () => {
              const ks = kmState();
              if (!ks.fluencySolved) ks.fluencySolved = {};
              ks.fluencySolved[it.id] = true;
              saveData();
              updateFlBadge();
            });
            card.appendChild(micW);
          }
        }
      });

    // Auto Custom Weakness Revenge Test inside Growth Hub
    function p6RenderCustomWeakBox() {
      const wrap = $('p6CustomWrap');
      if (!wrap) return;
      const ks = kmState();
      const wm = typeof ekWeakMap === 'function' ? ekWeakMap() : {};
      const tg = String(ks.targetGrade || '3');
      const weakSum = computeGrowthWeakSummary(ks, wm);
      const uniqueMisses = weakSum.uniqueMisses;
      const ekWeakCnt = weakSum.ekWeakCount;

      wrap.replaceChildren();
      if (uniqueMisses.length === 0) {
        wrap.appendChild(el('div', { class: 'p6-custom-box' },
          el('div', { style: 'font-weight:900;color:#9a3412;font-size:0.92rem;' }, '🔥 あなた専用・弱点ゼロ復習テスト'),
          el('div', { class: 'sub', style: 'font-size:0.8rem;margin-top:4px;' }, 'まだミス履歴がありません！問題を解いて間違えた問題が溜まると、ここにあなた専用の弱点リベンジテストが自動生成されます。')
        ));
        return;
      }

      const p303LooksLikeExp = (txt) => /が正解|で正解|は正解|正解は|と言っています|と述べています|が適切|を選びます|の使い方|の過去形|の現在完了|の比較級|の最上級|（＝|なので[「『]|を表すので/.test(String(txt || ''));
      const p303FindEikenItem = (m) => {
        if (!m || !m.unitId || !app.EIKEN_EXAM_DATA) return null;
        const uid = String(m.unitId);
        const grades = [];
        if (m.grade && app.EIKEN_EXAM_DATA[m.grade]) grades.push(String(m.grade));
        ['5', '4', '3', '2p'].forEach(g => { if (!grades.includes(g) && app.EIKEN_EXAM_DATA[g]) grades.push(g); });
        for (const g of grades) {
          const bank = app.EIKEN_EXAM_DATA[g];
          for (const key of ['vocab', 'order', 'listening', 'carelessDrill']) {
            const arr = Array.isArray(bank[key]) ? bank[key] : [];
            const hit = arr.find(x => x && String(x.id) === uid);
            if (hit) return { item: hit, part: key };
          }
          const reads = Array.isArray(bank.reading) ? bank.reading : [];
          for (const rd of reads) {
            if (rd && String(rd.id) === uid) return { item: rd, part: 'reading' };
            const qs = Array.isArray(rd && rd.qs) ? rd.qs : [];
            const qHit = qs.find(x => x && String(x.id) === uid);
            if (qHit) return { item: qHit, part: 'reading' };
          }
        }
        return null;
      };

      let curIdx = 0;
      let cleared = 0;
      let answeredCount = 0;
      let printCounted = false;
      const countedIdx = new Set();
      const box = el('div', { class: 'p6-custom-box' });

      const getTodayKeyLocal = () => (typeof getTodayStr === 'function' ? getTodayStr() : getLocalDateStr(new Date()));

      const recordRevengeQuestion = (idx) => {
        if (countedIdx.has(idx)) return;
        countedIdx.add(idx);
        answeredCount++;
        const tKey = getTodayKeyLocal();
        if (!ks.dailyHistory || typeof ks.dailyHistory !== 'object') ks.dailyHistory = {};
        ks.dailyHistory[tKey] = (Number(ks.dailyHistory[tKey]) || 0) + 1;
        if (app.data && app.data.stats) {
          if (app.data.stats.todayDate !== tKey) {
            app.data.stats.todayDate = tKey;
            app.data.stats.todayCount = 0;
          }
          app.data.stats.todayCount = Math.max((Number(app.data.stats.todayCount) || 0) + 1, ks.dailyHistory[tKey]);
          app.data.stats.totalAnswered = (Number(app.data.stats.totalAnswered) || 0) + 1;
        }
        saveData();
      };

      const recordRevengePrintOnce = () => {
        if (printCounted) return;
        printCounted = true;
        if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) return;
        const tKey = getTodayKeyLocal();
        if (!ks.dailyPrintHistory || typeof ks.dailyPrintHistory !== 'object') ks.dailyPrintHistory = {};
        ks.dailyPrintHistory[tKey] = (Number(ks.dailyPrintHistory[tKey]) || 0) + 1;
        saveData();
      };

      const renderLobby = () => {
        const batchCnt = ekWeakCnt > 0 ? Math.min(5, ekWeakCnt, uniqueMisses.length) : Math.min(5, uniqueMisses.length);
        const basicWeakCnt = Object.values(ks.weak || {}).filter(v => (Number(v) || 0) > 0).length;
        const titleText = ekWeakCnt > 0
          ? (batchCnt === ekWeakCnt
              ? `🔥 ${tg}級 今日のリベンジ ${batchCnt}問`
              : `🔥 ${tg}級 今日のリベンジ ${batchCnt}問（苦手の残り全体 ${ekWeakCnt}問）`)
          : `🔥 今日のリベンジ ${batchCnt}問（過去の間違い ${uniqueMisses.length}問）`;
        const batchRuleText = batchCnt < 5
          ? `1回最大5問（いま残る本番苦手が${batchCnt}問のため、今回はこの${batchCnt}問で完了・基礎カードの要復習${basicWeakCnt}問は別枠）`
          : `1回5問ずつ出題（本番苦手の残り${ekWeakCnt}問から5問を出題・基礎カードの要復習${basicWeakCnt}問は別枠）`;
        const subText = ekWeakCnt > 0
          ? `${batchRuleText} ｜ 内訳：いま残る本番苦手 ${ekWeakCnt}問 ／ 過去の間違い記録 ${weakSum.mistakeLogTotal}件（重複なし${uniqueMisses.length}問・解決済み含む） ／ 基礎カードの要復習 ${basicWeakCnt}問`
          : `1回最大5問出題。間違いノート重複除外${uniqueMisses.length}問からまず${batchCnt}問に取り組みます（過去の間違い記録 ${weakSum.mistakeLogTotal}件・基礎カードの要復習${basicWeakCnt}問は別枠）。`;
        const pStats763 = (typeof app.p116GetDailyPrintStats === 'function')
          ? app.p116GetDailyPrintStats()
          : (() => {
              const tKey = getTodayKeyLocal();
              const done = Number((ks.dailyPrintHistory && ks.dailyPrintHistory[tKey]) || 0);
              const goal = Math.max(1, Number((app.data && app.data.settings && app.data.settings.dailyPrintGoal) || 5));
              return { done, goal };
            })();
        const goalMet763 = !!(pStats763 && Number(pStats763.done) >= Math.max(1, Number(pStats763.goal) || 5));
        box.replaceChildren(
          el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;' },
            el('div', null,
              el('div', { style: 'font-weight:900;color:#9a3412;font-size:0.94rem;' }, titleText),
              el('div', { class: 'sub', style: 'font-size:0.78rem;margin-top:2px;' }, subText)
            ),
            el('button', {
              type: 'button',
              class: goalMet763 ? 'btn sm soft' : 'btn sm primary',
              'data-goal-met': goalMet763 ? '1' : '0',
              onclick: () => { curIdx = 0; cleared = 0; answeredCount = 0; printCounted = false; countedIdx.clear(); sfx.tap(); renderQuestion(); }
            }, goalMet763 ? '🔄 任意でリベンジ開始（今日の目安クリア済み）' : '🔥 リベンジ開始！')
          )
        );
      };

      const renderQuestion = () => {
        if (curIdx >= uniqueMisses.length) {
          recordRevengePrintOnce();
          const btnRefresh = el('button', {
            type: 'button', class: 'btn sm primary', style: 'min-height:44px;flex:1;',
            onclick: () => {
              sfx.tap();
              if (typeof global.__eigoFlowRefreshHome === 'function') global.__eigoFlowRefreshHome();
              if (typeof app.renderGrowthHub === 'function') app.renderGrowthHub();
            }
          }, '🔄 成長画面を更新して閉じる');
          const btnHome = el('button', {
            type: 'button', class: 'btn sm soft', style: 'min-height:44px;',
            onclick: () => {
              sfx.tap();
              if (typeof global.__eigoFlowRefreshHome === 'function') global.__eigoFlowRefreshHome();
              if (typeof showView === 'function') showView('home');
            }
          }, '🏠 ホームへ');
          box.replaceChildren(
            el('div', { class: 'p303-revenge-result' },
              el('div', { style: 'font-weight:900;color:#15803d;font-size:1.02rem;' }, `🎉 弱点リベンジ完了！（${cleared}/${uniqueMisses.length}問 正解）`),
              el('div', { style: 'font-size:0.84rem;font-weight:800;color:#0f172a;margin-top:6px;' }, `📊 今日の学習記録に反映済み：+${answeredCount}問 ／ プリント +1枚`),
              el('div', { class: 'sub', style: 'font-size:0.8rem;margin:4px 0 10px;' }, '昨日までの弱点が確実に強みに変わりました！'),
              el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;' }, btnRefresh, btnHome)
            )
          );
          return;
        }
        const m = uniqueMisses[curIdx];
        const found = p303FindEikenItem(m);
        const isLastQ = curIdx + 1 >= uniqueMisses.length;
        const fb = el('div', { style: 'margin-top:8px;font-size:0.82rem;font-weight:800;line-height:1.5;', hidden: true });
        const expBox = el('div', { style: 'margin-top:6px;font-size:0.8rem;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;line-height:1.5;', hidden: true });
        const btnNext = el('button', {
          type: 'button', class: 'btn sm primary', style: 'width:100%;margin-top:8px;min-height:44px;', hidden: true,
          onclick: () => { curIdx++; sfx.tap(); renderQuestion(); }
        }, isLastQ ? '結果を見る →' : '次の弱点問題へ →');

        // 4-choice mode when original Eiken item has opts (#402)
        if (found && found.item && Array.isArray(found.item.opts) && found.item.opts.length >= 2 && typeof found.item.ans === 'number') {
          const orig = found.item;
          const isListen = found.part === 'listening';
          const isPart1 = isListen && /第1部/.test(String(orig.part || ''));
          let qPrompt = String(orig.q || '').trim();
          if (!qPrompt && isListen) {
            const firstLine = String(orig.script || '').split(/\r?\n/).map(l => l.trim()).find(Boolean) || '';
            qPrompt = isPart1 && firstLine ? firstLine : '🔊 音声ヒントを聞いて正しい答えを選ぼう';
          }
          if (!qPrompt) qPrompt = p303LooksLikeExp(m.ja) ? '正しい選択肢を選ぼう' : String(m.ja || '正しい選択肢を選ぼう');
          const hintAudioText = isListen
            ? (Array.isArray(orig.audio) ? (isPart1 ? orig.audio[0] : orig.audio.join(' ')) : String(orig.audio || ''))
            : '';
          const postAudioText = String(orig.full || orig.opts[orig.ans] || m.target || '');
          const postExpText = String(orig.exp || m.exp || '').trim();

          let answered = false;
          const optBtns = [];
          const finishChoice = (chosenIdx) => {
            if (answered) return;
            answered = true;
            recordRevengeQuestion(curIdx);
            optBtns.forEach((b, idx) => {
              b.disabled = true;
              if (idx === orig.ans) {
                b.style.background = '#dcfce7';
                b.style.borderColor = '#16a34a';
                b.style.color = '#166534';
              } else if (idx === chosenIdx) {
                b.style.background = '#fee2e2';
                b.style.borderColor = '#dc2626';
                b.style.color = '#991b1b';
              }
            });
            btnIdk.hidden = true;
            fb.hidden = false;
            const correctText = String(orig.opts[orig.ans] || m.target || '');
            if (chosenIdx === orig.ans) {
              cleared++;
              const ov = typeof nsRecordOvercome === 'function' ? nsRecordOvercome(1) : 1;
              fb.style.color = '#15803d';
              fb.textContent = `🎉 弱点リベンジ達成！（累計 ${ov}問克服）正解：${correctText}`;
              sfx.ok();
            } else if (chosenIdx < 0) {
              fb.style.color = '#0369a1';
              fb.textContent = `💡 正解は「${correctText}」です。ポイントを確認して次へ進もう！`;
              sfx.tap();
            } else {
              fb.style.color = '#b91c1c';
              fb.textContent = `❌ おしい！正解は「${correctText}」です。`;
              sfx.nudge();
            }
            if (postExpText) {
              expBox.hidden = false;
              expBox.textContent = `💡 解説：${postExpText}`;
            }
            btnNext.hidden = false;
            if (typeof speakNow === 'function' && postAudioText) speakNow(postAudioText);
          };

          const optsWrap = el('div', { style: 'display:grid;gap:8px;margin-top:10px;' });
          orig.opts.forEach((optText, idx) => {
            const b = el('button', {
              type: 'button', class: 'btn sm soft p303-revenge-opt',
              style: 'width:100%;min-height:44px;text-align:left;justify-content:flex-start;padding:10px 12px;font-weight:800;border:1.5px solid #cbd5e1;',
              onclick: () => finishChoice(idx)
            }, `${idx + 1}. ${optText}`);
            optBtns.push(b);
            optsWrap.appendChild(b);
          });
          const btnIdk = el('button', {
            type: 'button', class: 'btn sm soft p303-revenge-idk',
            style: 'width:100%;min-height:44px;margin-top:8px;',
            onclick: () => finishChoice(-1)
          }, '❓ 分からない（答えを見る）');

          box.replaceChildren(
            el('div', { class: 'between' },
              el('span', { class: 'fl-scene-tag' }, `弱点リベンジ ${curIdx + 1}/${uniqueMisses.length}`),
              hintAudioText ? el('button', { type: 'button', class: 'btn xs', onclick: () => { if (typeof speakNow === 'function') speakNow(hintAudioText); } }, '🔊 音声ヒント') : null
            ),
            el('div', { style: 'font-weight:900;font-size:1rem;color:#0f172a;margin-top:8px;line-height:1.5;' }, qPrompt),
            m.userAns ? el('div', { class: 'p6-prev-miss' }, `前回のミス：「${m.userAns}」`) : null,
            optsWrap,
            btnIdk,
            fb,
            expBox,
            btnNext
          );
          return;
        }

        // Input mode (Kumon or legacy entries without opts): mask leaked explanation text before answer (#402)
        const leakedExp = p303LooksLikeExp(m.ja);
        const promptDisplay = leakedExp
          ? '🔊 音声ヒントを聞いて正しい英語を入力しよう（または「分からない」で確認）'
          : m.ja;
        const postExpText = String(m.exp || (leakedExp ? m.ja : '')).trim();
        const inp = el('input', {
          type: 'text',
          style: 'width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:16px;font-weight:800;box-sizing:border-box;margin-top:8px;',
          placeholder: '正しい英語を入力しよう'
        });
        const finishInput = (isIdk) => {
          const u = inp.value.trim().toLowerCase().replace(/[.!?]+$/g, '');
          if (!isIdk && !u.length) {
            fb.hidden = false;
            fb.style.color = '#b45309';
            fb.textContent = '⚠️ 英語を入力してから答え合わせしてください。';
            sfx.nudge();
            try { inp.focus(); } catch (_) {}
            return;
          }
          recordRevengeQuestion(curIdx);
          const t = String(m.target).trim().toLowerCase().replace(/[.!?]+$/g, '');
          const isOk = !isIdk && u === t;
          inp.disabled = true;
          btnCheck.hidden = true;
          btnIdk.hidden = true;
          btnNext.hidden = false;
          fb.hidden = false;
          if (isOk) {
            cleared++;
            const ov = typeof nsRecordOvercome === 'function' ? nsRecordOvercome(1) : 1;
            fb.style.color = '#15803d';
            fb.textContent = `🎉 弱点リベンジ達成！（累計 ${ov}問克服）正解：${m.target}`;
            sfx.ok();
          } else if (isIdk) {
            fb.style.color = '#0369a1';
            fb.textContent = `💡 正解は「${m.target}」です。声に出して覚えよう！`;
            sfx.tap();
          } else {
            fb.style.color = '#b91c1c';
            fb.textContent = `❌ おしい！正解は「${m.target}」です。声に出して覚えよう！`;
            sfx.nudge();
          }
          if (postExpText) {
            expBox.hidden = false;
            expBox.textContent = `💡 解説：${postExpText}`;
          }
          if (typeof speakNow === 'function') speakNow(m.target);
        };
        const btnCheck = el('button', {
          type: 'button', class: 'btn sm primary', style: 'width:100%;margin-top:8px;min-height:44px;',
          onclick: () => finishInput(false)
        }, '✔ 答え合わせ');
        const btnIdk = el('button', {
          type: 'button', class: 'btn sm soft p303-revenge-idk', style: 'width:100%;margin-top:8px;min-height:44px;',
          onclick: () => finishInput(true)
        }, '❓ 分からない（答えを見る）');

        box.replaceChildren(
          el('div', { class: 'between' },
            el('span', { class: 'fl-scene-tag' }, `弱点リベンジ ${curIdx + 1}/${uniqueMisses.length}`),
            el('button', { type: 'button', class: 'btn xs', onclick: () => { if (typeof speakNow === 'function') speakNow(m.target); } }, '🔊 音声ヒント')
          ),
          el('div', { style: 'font-weight:900;font-size:1rem;color:#0f172a;margin-top:8px;line-height:1.5;' }, promptDisplay),
          m.userAns ? el('div', { class: 'p6-prev-miss' }, `前回のミス：「${m.userAns}」`) : null,
          inp,
          btnCheck,
          btnIdk,
          fb,
          expBox,
          btnNext
        );
      };

      renderLobby();
      wrap.appendChild(box);
    }

    // Hook p6RenderCustomWeakBox into renderGrowthHub
    app.wrapFn('renderGrowthHub', (_origRenderGrowthHubP6) => function() {
        _origRenderGrowthHubP6.apply(this, arguments);
        p6RenderCustomWeakBox();
      });


    // =========================================================================
    // PHASE 7: GRADE 5-3 DEEP POLISH (3-STEP DAILY COURSE + 20 FLASH + 4 ROLEPLAYS)
    // =========================================================================
    const P7_EXTRA_FLASH = [
      { id: 'fl_11', scene: '道案内・質問', ja: '駅へはどうやって行けばいいですか？', en: 'How can I get to the station?', link: 'get to → ゲッ・トゥ（tを軽く止める）' },
      { id: 'fl_12', scene: 'お誘い', ja: '一緒に昼ごはんを食べない？', en: 'Why do not we have lunch together?', link: 'Why don\'t we → ワイ・ドンウィ（自然な誘い）' },
      { id: 'fl_13', scene: '買い物', ja: 'これはいくらですか？', en: 'How much is this one?', link: 'much is → マッチズ（つなげて発音）' },
      { id: 'fl_14', scene: '比較', ja: '夏より冬の方が好きだな。', en: 'I like winter better than summer.', link: 'better than → ベラー・ザン' },
      { id: 'fl_15', scene: '受け身（3級）', ja: 'このカメラは日本製なんだよ。', en: 'This camera was made in Japan.', link: 'made in → メイディン（dとiがつながる）' },
      { id: 'fl_16', scene: '現在完了・継続', ja: '3年間ずっとテニス部に入っているよ。', en: 'I have been on the tennis team for three years.', link: 'have been → ハヴ・ビン（弱く軽く）' },
      { id: 'fl_17', scene: '不定詞（3級）', ja: '英語で話すのは楽しいね！', en: 'It is fun to speak in English!', link: 'It is → イティズ / speak in → スピーキン' },
      { id: 'fl_18', scene: '謝る・気遣い', ja: '待たせてごめんね！', en: 'Sorry to keep you waiting!', link: 'keep you → キーピュ' },
      { id: 'fl_19', scene: 'お願い（丁寧）', ja: '写真を撮ってくれますか？', en: 'Could you take a picture for us?', link: 'take a → テイカ / for us → フォラス' },
      { id: 'fl_20', scene: '応援・励まし', ja: 'あなたなら絶対にできるよ！', en: 'I am sure you can do it!', link: 'do it → ドゥイット（1息で明るく！）' }
    ];
    if (typeof app.FL_FLASH_ITEMS !== 'undefined' && Array.isArray(app.FL_FLASH_ITEMS)) {
      P7_EXTRA_FLASH.forEach(x => {
        if (!app.FL_FLASH_ITEMS.some(e => e.id === x.id)) app.FL_FLASH_ITEMS.push(x);
      });
    }

    const P7_EXTRA_ROLEPLAYS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P7_EXTRA_ROLEPLAYS) || [];
    if (typeof app.P5_ROLEPLAY_SCENARIOS !== 'undefined' && Array.isArray(app.P5_ROLEPLAY_SCENARIOS)) {
      P7_EXTRA_ROLEPLAYS.forEach(sc => {
        if (!app.P5_ROLEPLAY_SCENARIOS.some(e => e.title === sc.title)) app.P5_ROLEPLAY_SCENARIOS.push(sc);
      });
    }

    // Also attach Mic Pronunciation Check inside Fluency Dojo Flash & Conv answer boxes
    app.wrapFn('renderFluencyDojo', (_origRenderFlP7) => function() {
        _origRenderFlP7.apply(this, arguments);
        if ((app.flTab === 'flash' || app.flTab === 'conv') && typeof app.p6CreateMicWidget === 'function') {
          const ansBox = document.querySelector('#flBody .fl-answer-box');
          const revealBtn = document.querySelector('#flBody .fl-card > button.btn.primary');
          const targetEn = app.flTab === 'flash'
            ? app.FL_FLASH_ITEMS[app.flIdx % app.FL_FLASH_ITEMS.length].en
            : app.FL_CONV_ITEMS[app.flIdx % app.FL_CONV_ITEMS.length].model;
          if (revealBtn && ansBox && targetEn) {
            revealBtn.addEventListener('click', () => {
              setTimeout(() => {
                if (!ansBox.querySelector('.p6-mic-box')) {
                  ansBox.appendChild(app.p6CreateMicWidget(targetEn));
                }
              }, 30);
            });
          }
        }
      });


    // =========================================================================
    // PHASE 8: AI WEAKNESS PATTERN DIAGNOSIS CARD (GRADE 5-3 FOCUSED)
    // =========================================================================
    function p8RenderDiagnosisCard() {
      const wrap = $('p8DiagWrap');
      if (!wrap) return;
      const ks = kmState();
      const logs = Array.isArray(ks.mistakeLogs) ? ks.mistakeLogs : [];
      wrap.replaceChildren();

      if (logs.length === 0) {
        wrap.appendChild(el('div', { class: 'p8-diag-card' },
          el('div', { style: 'font-weight:900;color:#5b21b6;font-size:0.92rem;' }, '🩺 弱点まとめ（ミス傾向の自動診断）'),
          el('div', { class: 'sub', style: 'font-size:0.78rem;margin-top:4px;' }, '問題を解いていくと、あなたのミスの傾向（時制・スペル・語順・英検形式など）を自動分析し、最短で満点に近づく対策を提案します。')
        ));
        return;
      }

      const cats = [
        { key: 'timeout', name: '⏱️ 未回答（時間切れ）', tip: 'まずは制限時間を気にせず正確に答える練習から始めよう', count: 0, action: 'じっくり単語へ →', fn: () => { sfx.tap(); openKotobaFlow(false); } },
        { key: 'tense', name: '🗓️ 時制・完了形（過去/現在完了/過去完了）', tip: '時間軸を意識して「いつの話か」を確認しよう', count: 0, action: '時制マスターへ →', fn: () => { if (typeof openTenseMaster === 'function') openTenseMaster('quiz'); } },
        { key: 'spell', name: '🔤 スペル・つづり（1文字スペルミス）', tip: 'スペル道場で間違えた語を書いて覚えよう', count: 0, action: 'スペル道場へ →', fn: () => { sfx.tap(); if (typeof app.p66StartWritingSpellDojo === 'function') app.p66StartWritingSpellDojo(); else openKotobaFlow(false); } },
        { key: 'grammar', name: '📐 語順・冠詞・文法ルール', tip: '主語→動詞→目的語の語順を声に出して確認しよう', count: 0, action: 'ステップ学習へ →', fn: () => { showView('viewHome'); app.renderHome(); if ($('btnTodayBest')) $('btnTodayBest').click(); } },
        { key: 'speak', name: '🗣️ 発話・瞬間英作文の反射神経', tip: '短いフレーズをテンポよく口に出して慣れよう', count: 0, action: 'ペラペラ道場へ →', fn: () => { if (typeof openFluencyDojo === 'function') openFluencyDojo('flash'); } },
        { key: 'eiken', name: '📝 英検本番形式（4択・長文・リスニング）', tip: '本番形式で選択肢の消去法を練習しよう', count: 0, action: '英検テストへ →', fn: () => { openEikenMenuForTargetGrade(); } },
        { key: 'idk', name: '❓ 分からない（未習・要インプット）', tip: 'まずは単語・熟語の意味を声に出してインプットしよう', count: 0, action: 'じっくり単語へ →', fn: () => { sfx.tap(); openKotobaFlow(false); } }
      ];

      logs.forEach(m => {
        const mode = String(m.mode || '').toLowerCase();
        const tgt = String(m.target || '').toLowerCase();
        const cls = (typeof app.kmClassifyMistakeEntry === 'function') ? app.kmClassifyMistakeEntry(m) : null;
        const kind = (cls && cls.kind) ? cls.kind : ((m.analysis && m.analysis.kind) ? String(m.analysis.kind) : String(m.kind || ''));
        if (kind === 'idk') {
          cats[6].count++;
        } else if (kind === 'timeout') {
          cats[0].count++;
        } else if (kind === 'typo' || kind === 'minor') {
          cats[2].count++;
        } else if (mode.includes('tense') || /\b(have|has|had)\s+[a-z]+(ed|en|been|gone|seen|done|made|written|eaten)\b/.test(tgt)) {
          cats[1].count++;
        } else if (!tgt.includes(' ') && tgt.length > 0 && !/eiken|mock|mikan|vocab_4choice|picture_vocab/.test(mode)) {
          cats[2].count++;
        } else if (mode.includes('shunkan') || mode.includes('talk') || mode.includes('speak')) {
          cats[4].count++;
        } else if (mode.includes('eiken') || mode.includes('mock')) {
          cats[5].count++;
        } else {
          cats[3].count++;
        }
      });

      const ranked = cats.filter(c => c.count > 0).sort((a, b) => b.count - a.count).slice(0, 3);
      const total = logs.length;
      const card = el('div', { class: 'p8-diag-card' },
        el('div', { style: 'font-weight:900;color:#5b21b6;font-size:0.94rem;' }, `🩺 弱点まとめ：今のあなたが一番伸びるトップ${ranked.length}`),
        el('div', { class: 'sub', style: 'font-size:0.76rem;margin-top:2px;' }, `間違いノート全${total}件から自動分析しました。上から順に潰すと最短で満点に近づきます。`)
      );

      ranked.forEach((c, idx) => {
        const pct = Math.max(8, Math.round((c.count / total) * 100));
        card.appendChild(el('div', { class: 'p8-diag-row' },
          el('div', { style: 'flex:1;' },
            el('div', { style: 'font-weight:900;color:#1e1b4b;' }, `${idx + 1}位：${c.name}（${c.count}件）`),
            c.tip ? el('div', { class: 'sub', style: 'font-size:0.74rem;margin:2px 0 4px;' }, c.tip) : null,
            el('div', { class: 'p8-bar-track' }, el('div', { class: 'p8-bar-fill', style: `width:${pct}%;` }))
          ),
          el('button', { type: 'button', class: 'btn xs soft', onclick: () => { sfx.tap(); c.fn(); } }, c.action)
        ));
      });
      const topSum = ranked.reduce((s, c) => s + c.count, 0);
      const otherCnt = Math.max(0, total - topSum);
      if (otherCnt > 0) {
        card.appendChild(el('div', { class: 'sub', style: 'font-size:0.74rem;margin-top:6px;color:#475569;' }, `その他：${otherCnt}件（全${total}件中）`));
      }
      wrap.appendChild(card);
    }

    app.wrapFn('renderGrowthHub', (_origRenderGrowthP8) => function() {
        _origRenderGrowthP8.apply(this, arguments);
        p8RenderDiagnosisCard();
      });


    // =========================================================================

    function p272ComputeQuestionTotals(data, ks, todayStr) {
      const todayKey = todayStr || ((typeof getTodayStr === 'function') ? getTodayStr() : getLocalDateStr(new Date()));
      const hist = (ks && ks.dailyHistory && typeof ks.dailyHistory === 'object') ? ks.dailyHistory : {};
      const histToday = Math.max(0, Number(hist[todayKey]) || 0);
      const statToday = (data && data.stats && data.stats.todayDate === todayKey) ? Math.max(0, Number(data.stats.todayCount) || 0) : 0;
      const todayQuestions = Math.max(histToday, statToday);
      if (ks && todayQuestions > 0) {
        if (!ks.dailyHistory || typeof ks.dailyHistory !== 'object') ks.dailyHistory = {};
        if ((Number(ks.dailyHistory[todayKey]) || 0) < todayQuestions) ks.dailyHistory[todayKey] = todayQuestions;
      }
      if (data && data.stats && todayQuestions > 0) {
        if (data.stats.todayDate !== todayKey) data.stats.todayDate = todayKey;
        if ((Number(data.stats.todayCount) || 0) < todayQuestions) data.stats.todayCount = todayQuestions;
      }
      const days = [];
      let sevenDayTotal = 0;
      const baseNow = new Date(todayKey + 'T12:00:00');
      const baseMs = Number.isNaN(baseNow.getTime()) ? Date.now() : baseNow.getTime();
      for (let i = 6; i >= 0; i--) {
        const dt = new Date(baseMs - i * 86400000);
        const k = getLocalDateStr(dt);
        const val = k === todayKey ? todayQuestions : Math.max(0, Number(hist[k]) || 0);
        sevenDayTotal += val;
        days.push({ dateKey: k, lbl: `${dt.getMonth() + 1}/${dt.getDate()}`, val });
      }
      let allHistoryTotal = 0;
      Object.keys(hist).forEach(k => {
        allHistoryTotal += (k === todayKey) ? todayQuestions : Math.max(0, Number(hist[k]) || 0);
      });
      if (!Object.prototype.hasOwnProperty.call(hist, todayKey)) allHistoryTotal += todayQuestions;
      const cumulativeTotal = Math.max(allHistoryTotal, sevenDayTotal, todayQuestions);
      return { todayKey, todayQuestions, sevenDayTotal, cumulativeTotal, days };
    }

    function p272SyncHomeRecordCounts(data, ks, todayStr) {
      const tot = p272ComputeQuestionTotals(data, ks, todayStr);
      try {
        const cards = document.querySelectorAll('.p166-goal-progress-card');
        cards.forEach(card => {
          card.querySelectorAll('*').forEach(node => {
            if (!node || node.children.length > 0) return;
            const txt = String(node.textContent || '');
            if (/累計\s*\d+(?:件の記録|問)/.test(txt)) {
              node.textContent = txt.replace(/累計\s*\d+(?:件の記録|問)(?:・全級合計|（全級合計）)?/, `累計 ${tot.cumulativeTotal}問（全級合計）`);
            }
          });
        });
      } catch (_) {}
      return tot;
    }
    global.EigoFlowQuestionTotals = { compute: p272ComputeQuestionTotals, syncHomeRecordCounts: p272SyncHomeRecordCounts };

    return {
      nsSpeakSlow,
      flStopTimer,
      flSpeakRateBase,
      updateFlBadge,
      renderFluencyDojoBase,
      openFluencyDojo,
      bindFluencyDojoEvents,
      renderRoleplayTabBase,
      renderGrowthHubBase,
      bindPhase5Events,
      p6CreateMicWidgetBase
    };
  }

  global.EigoFlowFluencyGrowth = { create, computeGrowthWeakSummary, buildGrowthChartSvg };
})(window);
