// 役割: 日本語ゼロ反射トレーニング・エンドレス英会話ラリー・誤答理由コントラスト・連続学習日数・耳トレクイズを担当する
// 公開する関数: window.EigoFlowFluencyRally (create, renderP18RallyTabBase, p20BuildWrongExplainBase, p25CalcStreakDays)
// 依存先: window.EIGO_FLOW_FLUENCY_DATA, window.EIGO_FLOW_EIKEN_EXTRA, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      $, el, getLocalDateStr, sfx, saveData, soundAllowed, requestSpeak, toast, kmState, ekWeakMap, startEikenPart, SpeechRecAPI
    } = app;

    // PHASE 18: ZERO-TRANSLATION 0.5s FLASH + BLIND SHADOWING + 6-TURN ROLEPLAY + ENDLESS RALLY
    // =========================================================================
    let p18ZeroJpMode = false;
    let p18BlindShadowMode = false;

    // Enrich existing FL_FLASH_ITEMS with English audio cues & icons, then add +20 new (total 60)
    const P18_DEFAULT_CUES = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P18_DEFAULT_CUES) || [];
    app.FL_FLASH_ITEMS.forEach((it, idx) => {
      if (!it.icon) it.icon = P18_DEFAULT_CUES[idx % P18_DEFAULT_CUES.length][0];
      if (!it.cueEn) it.cueEn = P18_DEFAULT_CUES[idx % P18_DEFAULT_CUES.length][1];
      if (!it.grade) it.grade = idx < 15 ? '5' : (idx < 28 ? '4' : '3');
    });
    const P18_EXTRA_FLASH = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P18_EXTRA_FLASH) || [];
    P18_EXTRA_FLASH.forEach(ni => {
      if (!app.FL_FLASH_ITEMS.some(x => x.id === ni.id)) app.FL_FLASH_ITEMS.push(ni);
    });

    // Expand FL_SHADOW_ITEMS (+10 multi-sentence -> 25 total)
    const P18_EXTRA_SHADOW = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P18_EXTRA_SHADOW) || [];
    P18_EXTRA_SHADOW.forEach(ni => {
      if (!app.FL_SHADOW_ITEMS.some(x => x.id === ni.id)) app.FL_SHADOW_ITEMS.push(ni);
    });

    // Expand all 6 P5_ROLEPLAY_SCENARIOS from 3 turns -> 6 turns
    const P18_EXTRA_RP = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P18_EXTRA_RP) || {};
    app.P5_ROLEPLAY_SCENARIOS.forEach((sc, idx) => {
      const addTurns = P18_EXTRA_RP[String(idx)];
      if (addTurns && sc.turns && sc.turns.length <= 3) {
        sc.turns.push(...addTurns);
      }
    });

    // Expand P13_PRON_CLINIC with 4 minimal pairs each (20 pairs total!)
    const P19_EXTRA_PAIRS = {
      pr_lr: [{a:{w:'light',ja:'光・軽い(L)'},b:{w:'right',ja:'右・正しい(R)'}},{a:{w:'play',ja:'遊ぶ(L)'},b:{w:'pray',ja:'祈る(R)'}},{a:{w:'glass',ja:'ガラス(L)'},b:{w:'grass',ja:'草(R)'}},{a:{w:'lead',ja:'導く(L)'},b:{w:'read',ja:'読む(R)'}}],
      pr_th: [{a:{w:'think',ja:'考える(TH)'},b:{w:'sink',ja:'沈む(S)'}},{a:{w:'thank',ja:'感謝する(TH)'},b:{w:'sank',ja:'沈んだ(S)'}},{a:{w:'mouth',ja:'口(TH)'},b:{w:'mouse',ja:'ネズミ(S)'}},{a:{w:'path',ja:'小道(TH)'},b:{w:'pass',ja:'通る(S)'}}],
      pr_fv: [{a:{w:'very',ja:'とても(V)'},b:{w:'berry',ja:'果実(B)'}},{a:{w:'fan',ja:'扇風機(F)'},b:{w:'pan',ja:'フライパン(P)'}},{a:{w:'vest',ja:'ベスト(V)'},b:{w:'best',ja:'最高の(B)'}},{a:{w:'coffee',ja:'コーヒー(F)'},b:{w:'copy',ja:'コピー(P)'}}],
      pr_ssh: [{a:{w:'seat',ja:'座席(S)'},b:{w:'sheet',ja:'シーツ(SH)'}},{a:{w:'see',ja:'見る(S)'},b:{w:'she',ja:'彼女(SH)'}},{a:{w:'save',ja:'救う(S)'},b:{w:'shave',ja:'剃る(SH)'}},{a:{w:'sell',ja:'売る(S)'},b:{w:'shell',ja:'貝殻(SH)'}}],
      pr_rhythm: [{a:{w:'to-MOR-row',ja:'明日(中強)'},b:{w:'in-TER-est-ing',ja:'面白い(前強)'}},{a:{w:'im-POR-tant',ja:'重要(中強)'},b:{w:'de-LI-cious',ja:'おいしい(中強)'}},{a:{w:'com-PU-ter',ja:'PC(中強)'},b:{w:'um-BREL-la',ja:'傘(中強)'}},{a:{w:'re-MEM-ber',ja:'覚える(中強)'},b:{w:'to-GE-ther',ja:'一緒に(中強)'}}]
    };
    if (Array.isArray(app.P13_PRON_CLINIC)) {
      app.P13_PRON_CLINIC.forEach(p => { p.extraPairs = P19_EXTRA_PAIRS[p.id] || []; });
    }

    // Endless Conversation Rally data (15-min fluency stamina trainer)

    function renderP18RallyTabBase(body) {
      if (!app.p18RallyStartMs) app.p18RallyStartMs = Date.now();
      const elapsedSec = Math.max(0, Math.floor((Date.now() - app.p18RallyStartMs) / 1000));
      const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
      const ss = String(elapsedSec % 60).padStart(2, '0');
      const cur = app.P18_RALLY_PROMPTS[app.p18RallyIdx % app.P18_RALLY_PROMPTS.length];

      const card = el('div', { class: 'fl-card' },
        el('div', { class: 'p18-rally-stats' },
          el('span', null, `♾️ 連続ラリー：${app.p18RallyCount} 往復`),
          el('span', null, `⏱️ 継続時間：${mm}:${ss}（目標 15:00）`),
          el('button', { type: 'button', class: 'btn xs', onclick: () => { app.p18RallyCount = 0; app.p18RallyStartMs = Date.now(); app.renderFluencyDojo(); } }, '🔄 リセット')
        ),
        el('span', { class: 'fl-scene-tag' }, '🌍 止まらない雑談ラリー（相槌＋理由＋質問返し）'),
        el('div', { class: 'fl-en-big', style: 'margin-top:10px;color:#0f172a;' }, `👤 "${cur.q}"`),
        el('div', { class: 'sub', style: 'font-size:0.8rem;margin-bottom:8px;' }, cur.ja),
        el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(cur.q, 1.1) }, '🔊 ネイティブ速度で聞く'),
        el('div', { class: 'fl-link-tip', style: 'margin-top:10px;' }, `💡 詰まらない型（言い換え＆質問返し）：${cur.starter}`),
        el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:8px;' },
          ...['That is a great question!', 'Let me see...', 'In other words...', 'What about you?'].map(ph =>
            el('button', { type: 'button', class: 'btn xs', onclick: () => app.flSpeakRate(ph, 1.05) }, '🗣️ ' + ph)
          )
        ),
        el('button', {
          type: 'button', class: 'btn primary', style: 'width:100%;margin-top:12px;',
          onclick: () => {
            app.p18RallyCount++;
            app.p18RallyIdx = (app.p18RallyIdx + 1) % app.P18_RALLY_PROMPTS.length;
            app.p15LogFluency({ kind: 'rally', count: app.p18RallyCount });
            sfx.ok();
            app.renderFluencyDojo();
          }
        }, '✅ 英語で返しきった！次の質問へ（ラリー＋1）→')
      );
      if (typeof app.p6CreateMicWidget === 'function') {
        card.appendChild(app.p6CreateMicWidget(cur.starter.replace(/\.\.\./g, 'it'), () => {
          app.p18RallyCount++;
          app.p15LogFluency({ kind: 'rally', count: app.p18RallyCount });
        }));
      }
      body.appendChild(card);
    }

    // Wrap renderFluencyDojo to inject Zero-Translation Mode, Blind Shadowing Mode, and 6th Rally Tab
    app.wrapFn('renderFluencyDojo', (_origRenderFlP18) => function() {
        const tabBar = $('flTabFlash') && $('flTabFlash').parentNode;
        if (tabBar && !$('flTabRally')) {
          const rBtn = el('button', {
            type: 'button', id: 'flTabRally', class: 'btn sm',
            onclick: () => { app.flTab = 'rally'; sfx.tap(); app.renderFluencyDojo(); }
          }, '♾️ 雑談ラリー');
          tabBar.appendChild(rBtn);
        }
        if ($('flTabRally')) $('flTabRally').classList.toggle('active', app.flTab === 'rally');

        if (app.flTab === 'rally') {
          if (typeof window._p546SyncFlChrome === 'function') window._p546SyncFlChrome();
          if ($('flTabFlash')) $('flTabFlash').classList.remove('active');
          if ($('flTabShadow')) $('flTabShadow').classList.remove('active');
          if ($('flTabConv')) $('flTabConv').classList.remove('active');
          if ($('flTabRole')) $('flTabRole').classList.remove('active');
          if ($('flTabPron')) $('flTabPron').classList.remove('active');
          const body = $('flBody');
          if (body) { body.replaceChildren(); app.renderP18RallyTab(body); }
          return;
        }

        _origRenderFlP18.apply(this, arguments);
        const body = $('flBody');
        if (!body) return;

        // Add Zero-Translation toggle in Flash tab
        if (app.flTab === 'flash') {
          const it = app.FL_FLASH_ITEMS[app.flIdx % app.FL_FLASH_ITEMS.length];
          const bar = el('div', { class: 'p18-mode-bar' },
            el('button', {
              type: 'button', class: 'p18-toggle-btn' + (p18ZeroJpMode ? ' on' : ''),
              onclick: () => {
                p18ZeroJpMode = !p18ZeroJpMode;
                sfx.tap();
                app.renderFluencyDojo();
                if (p18ZeroJpMode && it && it.cueEn) app.flSpeakRate(it.cueEn, 1.05);
              }
            }, p18ZeroJpMode ? '🙈 翻訳ゼロモード：ON（日本語なし）' : '👀 翻訳ゼロモード（日本語OFF）に切替')
          );
          body.insertBefore(bar, body.firstChild);
          if (p18ZeroJpMode && it) {
            const jpEl = body.querySelector('.fl-jp-big');
            if (jpEl) {
              jpEl.replaceChildren(
                el('div', { class: 'p18-icon-cue' }, it.icon || '⚡'),
                el('div', { style: 'font-size:0.92rem;color:#0369a1;font-weight:900;' }, `🎧 相手の英語：「${it.cueEn || 'Listen!'}」`),
                el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:6px;', onclick: () => app.flSpeakRate(it.cueEn || it.en, 1.05) }, '🔊 英語の問いかけを聞く')
              );
            }
          }
        }

        // Add Blind (Subtitle-OFF) toggle in Shadowing tab
        if (app.flTab === 'shadow') {
          const bar = el('div', { class: 'p18-mode-bar' },
            el('button', {
              type: 'button', class: 'p18-toggle-btn' + (p18BlindShadowMode ? ' on' : ''),
              onclick: () => { p18BlindShadowMode = !p18BlindShadowMode; sfx.tap(); app.renderFluencyDojo(); }
            }, p18BlindShadowMode ? '🙈 字幕OFF聴解テスト：ON（耳だけで理解）' : '🙈 字幕OFFテストに切替')
          );
          body.insertBefore(bar, body.firstChild);
          if (p18BlindShadowMode) {
            const enEl = body.querySelector('.fl-en-big');
            const jaEl = enEl && enEl.nextElementSibling;
            if (enEl) {
              enEl.classList.add('p18-blind-mask');
              enEl.title = 'タップで字幕を表示';
              enEl.onclick = () => { enEl.classList.toggle('revealed'); if (jaEl) jaEl.classList.toggle('revealed'); };
            }
            if (jaEl) jaEl.classList.add('p18-blind-mask');
            const revBtn = el('button', {
              type: 'button', class: 'btn xs soft', style: 'margin:6px 0;',
              onclick: () => {
                if (enEl) enEl.classList.toggle('revealed');
                if (jaEl) jaEl.classList.toggle('revealed');
                sfx.tap();
              }
            }, '👀 字幕を表示／隠す（答え合わせ）');
            if (jaEl && jaEl.parentNode) jaEl.parentNode.insertBefore(revBtn, jaEl.nextSibling);
          }
        }
      });

    // Enhance Pronunciation Clinic with randomized pair selector from extraPairs
    app.wrapFn('renderPronClinicTab', (_origRenderPronP19) => function(body) {
        const it = app.P13_PRON_CLINIC[app.p13PronIdx % app.P13_PRON_CLINIC.length];
        if (it && Array.isArray(it.extraPairs) && it.extraPairs.length) {
          const pick = it.extraPairs[Math.floor(Math.random() * it.extraPairs.length)];
          it.pairA = pick.a;
          it.pairB = pick.b;
        }
        _origRenderPronP19.apply(this, arguments);
      });


    // =========================================================================
    // PHASE 20: SMART WRONG-CHOICE CONTRAST EXPLAINER FOR ALL 90 EIKEN 4-CHOICE Qs
    // =========================================================================
    function p20BuildWrongExplainBase(it, pickedOpt) {
      if (!it || !Array.isArray(it.opts)) return '';
      const correct = String(it.opts[it.ans] || '').trim();
      const picked = String(pickedOpt || '').trim();
      if (!picked || picked.toLowerCase() === correct.toLowerCase()) return '';
      const lowP = picked.toLowerCase();
      // Issue #243: テンプレート生成の「なぜNG？」文言は表示せず、問題固有の具体的な理由がある場合のみ短く返す
      const map = (it.wrongReasons && typeof it.wrongReasons === 'object')
        ? it.wrongReasons
        : ((it.distractorReasons && typeof it.distractorReasons === 'object') ? it.distractorReasons : null);
      if (map) {
        const specific = String(map[picked] || map[lowP] || '').trim();
        if (specific) return specific;
      }
      return '';
    }

    // =========================================================================
    // PHASE 21: FLUENCY 0.5s SRS SCHEDULER + 1.35x NATIVE SPEED + BLIND DICTATION QUIZ
    // =========================================================================
    const P21_SRS_DAYS = [0, 1, 3, 7, 14, 30];

    function p21GetDueFlashIndex() {
      const ks = kmState();
      const now = Date.now();
      let bestIdx = -1;
      let bestScore = Infinity;
      app.FL_FLASH_ITEMS.forEach((it, idx) => {
        const rec = ks.flSrs[it.id];
        if (!rec) {
          if (bestScore > 1) { bestScore = 1; bestIdx = idx; }
        } else if ((rec.due || 0) <= now) {
          const prio = rec.box || 0;
          if (prio < bestScore) { bestScore = prio; bestIdx = idx; }
        }
      });
      return bestIdx >= 0 ? bestIdx : (app.flIdx % app.FL_FLASH_ITEMS.length);
    }

    function p21RecordFlashSrs(itemId, isFast) {
      const ks = kmState();
      const rec = ks.flSrs[itemId] || { box: 0, due: 0, fastCount: 0 };
      if (isFast) {
        rec.box = Math.min(P21_SRS_DAYS.length - 1, (rec.box || 0) + 1);
        rec.fastCount = (rec.fastCount || 0) + 1;
      } else {
        rec.box = 0;
      }
      rec.due = Date.now() + P21_SRS_DAYS[rec.box] * 86400000;
      ks.flSrs[itemId] = rec;
      saveData();
    }

    // Extract a key linking/content word for Blind Shadowing Dictation Check
    function p21PickDictationWord(en) {
      const tokens = String(en || '').split(/\s+/).filter(Boolean);
      const isProper = (typeof window !== 'undefined' && window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.isProperNounDictationToken === 'function')
        ? window.EigoFlowStudySuite.isProperNounDictationToken
        : ((toks, idx) => { const c = String(toks[idx] || '').replace(/[^A-Za-z]/g, ''); return idx > 0 && /^[A-Z]/.test(c) && !/[.!?]["'”’)]*$/.test(String(toks[idx - 1] || '')); });
      const words = tokens
        .map((tk, i) => ({ w: tk.replace(/[^a-zA-Z']/g, ''), i }))
        .filter(x => x.w.length >= 4 && !isProper(tokens, x.i))
        .map(x => x.w);
      if (!words.length) return null;
      return words[Math.min(words.length - 1, Math.floor(words.length / 2))];
    }

    app.wrapFn('renderFluencyDojo', (_origRenderFlP21) => function() {
        _origRenderFlP21.apply(this, arguments);
        const body = $('flBody');
        if (!body) return;

        // 1. Flash tab: show 0.5s Automated SRS count + "⚡ 忘れかけ優先" + "🔁 もう一回(SRS復習)" button
        if (app.flTab === 'flash') {
          const ks = kmState();
          const it = app.FL_FLASH_ITEMS[app.flIdx % app.FL_FLASH_ITEMS.length];
          const autoCount = app.FL_FLASH_ITEMS.filter(x => ks.flSrs[x.id] && ks.flSrs[x.id].box >= 1).length;
          const modeBar = body.querySelector('.p18-mode-bar');
          if (modeBar) {
            modeBar.appendChild(el('span', { class: 'p21-srs-pill', hidden: true }, `⚡ 0.5秒自動化：${autoCount}/${app.FL_FLASH_ITEMS.length}`));
            modeBar.appendChild(el('button', {
              type: 'button', class: 'btn xs',
              onclick: () => { app.flIdx = p21GetDueFlashIndex(); sfx.tap(); app.renderFluencyDojo(); }
            }, '🧠 忘れかけ即答へ'));
          }
          const card = body.querySelector('.fl-card');
          if (card && it) {
            const srsRow = el('div', { class: 'row p21-srs-row', hidden: true, style: 'gap:6px;margin-top:6px;flex-wrap:wrap;' },
              el('button', {
                type: 'button', class: 'btn xs primary',
                onclick: () => {
                  p21RecordFlashSrs(it.id, true);
                  app.p15LogFluency({ kind: 'flash', id: it.id, sec: 0.5 });
                  sfx.ok();
                  toast('⚡ 0.5秒反射クリア！復習リストに登録しました');
                  if (typeof card._revealFlashAnswer === 'function') {
                    card._revealFlashAnswer({
                      mode: 'fast',
                      nextFn: () => {
                        app.flIdx = p21GetDueFlashIndex();
                        sfx.tap();
                        app.renderFluencyDojo();
                      }
                    });
                  } else {
                    app.flIdx = p21GetDueFlashIndex();
                    app.renderFluencyDojo();
                  }
                }
              }, '⚡ 0.5秒で言えた！'),
              el('button', {
                type: 'button', class: 'btn xs',
                onclick: () => {
                  p21RecordFlashSrs(it.id, false);
                  sfx.nudge();
                  toast('🔁 すぐ再出題されるようにセットしました。まず正解を確認しよう！');
                  if (typeof card._revealFlashAnswer === 'function') {
                    card._revealFlashAnswer({ mode: 'stuck' });
                  } else {
                    app.flIdx++;
                    app.renderFluencyDojo();
                  }
                }
              }, '🐢 詰まった（あとですぐ復習）')
            );
            const ansBox = card.querySelector('.fl-answer-box');
            if (ansBox) card.insertBefore(srsRow, ansBox);
            else card.appendChild(srsRow);
          }
        }

        // 2. Shadowing tab: Add 1.35x Native Real-Speed (~170 WPM) + Blind Dictation 4-choice check
        if (app.flTab === 'shadow') {
          const it = app.FL_SHADOW_ITEMS[app.flIdx % app.FL_SHADOW_ITEMS.length];
          const speedRow = body.querySelector('.fl-speed-row');
          if (speedRow && it) {
            speedRow.appendChild(el('button', {
              type: 'button', class: 'btn sm', style: 'background:#0f172a;color:#fff;border-color:#0f172a;',
              onclick: () => app.flSpeakRate(it.en, 1.35)
            }, '⚡ ネイティブ超実速(1.35x)'));
          }
          if (p18BlindShadowMode && it) {
            const targetWord = p21PickDictationWord(it.en);
            if (targetWord) {
              const decoys = ['because', 'usually', 'already', 'popular', 'station', 'morning', 'weekend', 'really', 'around', 'should']
                .filter(w => w.toLowerCase() !== targetWord.toLowerCase())
                .sort(() => Math.random() - 0.5).slice(0, 3);
              const choices = [targetWord, ...decoys].sort(() => Math.random() - 0.5);
              const fb = el('div', { style: 'margin-top:6px;font-size:0.8rem;font-weight:900;' });
              const dBox = el('div', { class: 'p21-dict-box' },
                el('div', { style: 'font-size:0.8rem;font-weight:900;color:#0369a1;' }, '🎧 字幕なし聴解チェック：今の音声に含まれていた単語はどれ？'),
                el('div', { class: 'p21-dict-opts' },
                  ...choices.map(ch => el('button', {
                    type: 'button', class: 'btn xs soft',
                    onclick: () => {
                      const ok = ch.toLowerCase() === targetWord.toLowerCase();
                      fb.style.color = ok ? '#15803d' : '#b91c1c';
                      fb.textContent = ok
                        ? `⭕ 正解！「${targetWord}」を耳だけで聞き取れました！`
                        : `❌ 惜しい！聞こえたのは「${targetWord}」でした。もう1回聴いてみよう！`;
                      if (ok) { sfx.ok(); app.p15LogFluency({ kind: 'shadow_blind', id: it.id }); }
                      else sfx.nudge();
                    }
                  }, ch))
                ),
                fb
              );
              const card = body.querySelector('.fl-card');
              if (card) card.appendChild(dBox);
            }
          }
        }
      });


    // =========================================================================
    // PHASE 23: EIKEN CSE SCORE CONVERTER & INSTANT REVENGE ON RESULT SCREEN
    // =========================================================================
    const P23_CSE_SPEC = {
      '5': { max: 850, pass: 419, label: '英検5級 CSEスコア換算（満点850 / 合格目安419）' },
      '4': { max: 1000, pass: 622, label: '英検4級 CSEスコア換算（満点1000 / 合格目安622）' },
      '3': { max: 2200, pass: 1456, label: '英検3級 CSEスコア換算（満点2200 / 一次+二次合格目安1456）' }
    };

    app.wrapFn('finishEikenSession', (_origFinishEkP23) => function() {
        _origFinishEkP23.apply(this, arguments);
        const bd = $('ekResBreakdown');
        if (!bd || !app.EK) return;
        const spec = P23_CSE_SPEC[String(app.EK.grade || '5')] || P23_CSE_SPEC['5'];
        const total = app.EK.queue ? app.EK.queue.length : 0;
        if (total < 10 || app.EK.mode === 'weak' || app.EK.isRevenge) return;
        const rate = total > 0 ? (app.EK.ok / total) : 0;
        const cse = Math.round(spec.max * (0.28 + 0.72 * rate));
        const pct = Math.min(100, Math.round((cse / spec.max) * 100));
        const diffPass = cse - spec.pass;
        const toMax = Math.max(0, spec.max - cse);
        const isFullMock772 = app.EK.kind === 'mock' && total >= 20;
        const swing772 = Math.max(1, Math.round((spec.max * 0.72) / total));
        const pk772 = String(app.EK.partKey || app.EK.part || '').toLowerCase();
        const partLbl772 = pk772.includes('listen') ? 'リスニング'
          : pk772.includes('read') ? '長文読解'
          : pk772.includes('vocab') ? '語彙・文法'
          : pk772.includes('order') ? '語順整序'
          : '一部形式';
        const cseStatus772 = isFullMock772
          ? (toMax === 0 ? '👑 満点CSE到達！' : (diffPass >= 0 ? `✅ 合格基準 +${diffPass}点（満点まであと${toMax}）` : `🔥 合格基準まであと ${Math.abs(diffPass)}点`))
          : `参考目安（振れ幅 ±${swing772}点）`;
        const cseNote772 = isFullMock772
          ? '※ 模試結果からの参考換算であり、本番の合否を保証しません。'
          : (String(app.EK.grade || '') === '3'
            ? `※ ${partLbl772}${total}問だけからの参考換算（1問で±${swing772}点変動）です。未受験の筆記・面接は含まれず、合否を保証しません。`
            : `※ ${partLbl772}${total}問だけからの参考換算（1問で±${swing772}点変動）です。全形式の結果ではなく、合否を保証しません。`);

        const cseCard = el('div', { class: 'p23-cse-card' },
          el('div', { style: 'font-size:0.76rem;font-weight:850;color:#4338ca;' }, `📊 ${spec.label}`),
          el('div', { class: 'between', style: 'margin-top:4px;align-items:baseline;' },
            el('span', { class: 'p23-cse-score' }, `推定 ${cse} / ${spec.max}`),
            el('span', { style: 'font-size:0.8rem;font-weight:900;color:' + (isFullMock772 ? (diffPass >= 0 ? '#15803d' : '#c2410c') : '#475569') + ';' }, cseStatus772)
          ),
          el('div', { class: 'p23-cse-bar' }, el('div', { class: 'p23-cse-fill', style: `width:${pct}%;` })),
          el('div', { class: 'p772-cse-note', style: 'font-size:0.72rem;color:#475569;margin-top:6px;line-height:1.45;' }, cseNote772)
        );
        bd.insertBefore(cseCard, bd.firstChild);
      });

    // =========================================================================
    // PHASE 24: 50 IRREGULAR VERBS + 80 FLASH (PHRASAL VERBS) + 30 GENRE RALLY
    // =========================================================================
    const P24_EXTRA_IRREG = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.P24_EXTRA_IRREG) || [];
    if (Array.isArray(app.TM_PP_LIST)) {
      P24_EXTRA_IRREG.forEach(row => {
        if (!app.TM_PP_LIST.some(x => x[0] === row[0])) app.TM_PP_LIST.push(row);
      });
    }

    const P24_EXTRA_PHRASAL = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P24_EXTRA_PHRASAL) || [];
    if (Array.isArray(app.FL_FLASH_ITEMS)) {
      P24_EXTRA_PHRASAL.forEach(ni => {
        if (!app.FL_FLASH_ITEMS.some(x => x.id === ni.id)) app.FL_FLASH_ITEMS.push(ni);
      });
    }

    const P24_EXTRA_RALLY = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P24_EXTRA_RALLY) || [];
    if (Array.isArray(app.P18_RALLY_PROMPTS)) {
      app.P18_RALLY_PROMPTS.forEach((p, idx) => {
        if (!p.genre) p.genre = idx < 3 ? '趣味・エンタメ' : (idx < 6 ? '旅行・海外' : (idx < 8 ? '学校・部活' : '社会・意見議論'));
      });
      P24_EXTRA_RALLY.forEach(np => {
        if (!app.P18_RALLY_PROMPTS.some(x => x.q === np.q)) app.P18_RALLY_PROMPTS.push(np);
      });
    }

    const P24_REACTIONS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P24_REACTIONS) || [];
    let p24LastReaction = '';

    app.wrapFn('renderP18RallyTab', () => function(body) {
        if (!app.p18RallyStartMs) app.p18RallyStartMs = Date.now();
        const elapsedSec = Math.max(0, Math.floor((Date.now() - app.p18RallyStartMs) / 1000));
        const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
        const ss = String(elapsedSec % 60).padStart(2, '0');
        const genres = ['すべて', '学校・部活', '旅行・海外', '趣味・エンタメ', '社会・意見議論'];
        const pool = app.p24RallyGenre === 'すべて'
          ? app.P18_RALLY_PROMPTS
          : app.P18_RALLY_PROMPTS.filter(p => p.genre === app.p24RallyGenre);
        const cur = pool[app.p18RallyIdx % pool.length] || app.P18_RALLY_PROMPTS[0];

        const genreRow = el('div', { class: 'p24-genre-row' },
          ...genres.map(gn => el('button', {
            type: 'button',
            class: 'p24-genre-pill' + (app.p24RallyGenre === gn ? ' active' : ''),
            onclick: () => { app.p24RallyGenre = gn; app.p18RallyIdx = 0; sfx.tap(); app.renderFluencyDojo(); }
          }, gn))
        );

        const card = el('div', { class: 'fl-card' },
          el('div', { class: 'p18-rally-stats' },
            el('span', null, `♾️ 連続ラリー：${app.p18RallyCount} 往復`),
            el('span', null, `⏱️ 継続時間：${mm}:${ss}（目標 15:00）`),
            el('button', { type: 'button', class: 'btn xs', onclick: () => { app.p18RallyCount = 0; app.p18RallyStartMs = Date.now(); p24LastReaction = ''; app.renderFluencyDojo(); } }, '🔄 リセット')
          ),
          genreRow,
          p24LastReaction ? el('div', { class: 'p24-react-bubble' }, `💬 相手のリアクション： "${p24LastReaction}"`) : null,
          el('span', { class: 'fl-scene-tag' }, `🌍 ${cur.genre || '雑談'}（全${pool.length}トピック）`),
          el('div', { class: 'fl-en-big', style: 'margin-top:10px;color:#0f172a;' }, `👤 "${cur.q}"`),
          el('div', { class: 'sub', style: 'font-size:0.8rem;margin-bottom:8px;' }, cur.ja),
          el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(cur.q, 1.1) }, '🔊 ネイティブ速度で聞く'),
          el('div', { class: 'fl-link-tip', style: 'margin-top:10px;' }, `💡 詰まらない型（言い換え＆質問返し）：${cur.starter}`),
          el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:8px;' },
            ...['That is a great question!', 'Let me see...', 'In other words...', 'What about you?'].map(ph =>
              el('button', { type: 'button', class: 'btn xs', onclick: () => app.flSpeakRate(ph, 1.05) }, '🗣️ ' + ph)
            )
          ),
          el('button', {
            type: 'button', class: 'btn primary', style: 'width:100%;margin-top:12px;',
            onclick: () => {
              app.p18RallyCount++;
              app.p18RallyIdx = (app.p18RallyIdx + 1) % pool.length;
              p24LastReaction = P24_REACTIONS[app.p18RallyCount % P24_REACTIONS.length];
              app.flSpeakRate(p24LastReaction, 1.08);
              app.p15LogFluency({ kind: 'rally', count: app.p18RallyCount });
              sfx.ok();
              app.renderFluencyDojo();
            }
          }, '✅ 英語で返しきった！相手のリアクション→次の質問へ')
        );
        if (typeof app.p6CreateMicWidget === 'function') {
          card.appendChild(app.p6CreateMicWidget(cur.starter.replace(/\.\.\./g, 'it'), () => {
            app.p18RallyCount++;
            app.p15LogFluency({ kind: 'rally', count: app.p18RallyCount });
          }));
        }
        body.appendChild(card);
      });

    // =========================================================================
    // PHASE 25: TRUE CONTINUOUS STREAK ENGINE (FROM dailyHistory) + HOME STREAK CHIP
    // =========================================================================
    function p25CalcStreakDays() {
      const ks = kmState();
      const hist = ks.dailyHistory || {};
      const frozen = (ks.streakFrozenDates && typeof ks.streakFrozenDates === 'object') ? ks.streakFrozenDates : {};
      let streak = 0;
      const d = new Date();
      for (let i = 0; i < 365; i++) {
        const key = getLocalDateStr(new Date(d.getTime() - i * 86400000));
        if ((hist[key] || 0) > 0) {
          streak++;
        } else if (frozen[key]) {
          continue;
        } else if (i === 0) {
          // Today not yet studied -> still check yesterday
          continue;
        } else {
          break;
        }
      }
      return streak;
    }


    // =========================================================================
    // PHASE 26: AUDIO-ONLY 4-CHOICE VOCAB QUIZ + UNMASTERED FILTER (ALL 1,198 WORDS)
    // =========================================================================
    let p26UnmasteredOnly = false;

    function p26StartAudioVocabQuiz() {
      const ks = kmState();
      const allV = app.p16AllVocabFlat(app.p16VocabGrade);
      const doneMap = app.p16GetVocabDoneMap(ks, app.p16VocabGrade);
      const pool = allV.filter(v => app.g5VocabCat === 'all' || v.cat === app.g5VocabCat);
      if (pool.length < 4) { toast('4語以上のカテゴリを選んでください'); return; }
      const queue = pool.slice().sort((a, b) => ((doneMap[a.en.toLowerCase()] ? 1 : 0) - (doneMap[b.en.toLowerCase()] ? 1 : 0)) || (Math.random() - 0.5)).slice(0, 10);
      let idx = 0, okCnt = 0;

      let box = $('p26AudioQuizBox');
      const grid = $('g5VocabGrid');
      if (!box && grid && grid.parentNode) {
        box = el('div', { id: 'p26AudioQuizBox', class: 'p26-audio-quiz' });
        grid.parentNode.insertBefore(box, grid);
      }
      if (!box) return;
      box.hidden = false;

      const renderQ = () => {
        if (idx >= queue.length) {
          box.replaceChildren(
            el('div', { style: 'font-weight:950;font-size:1rem;color:#1e40af;' }, `🎉 耳だけ単語テスト完了！ ${okCnt} / ${queue.length} 問正解！`),
            el('div', { class: 'row', style: 'gap:8px;margin-top:8px;' },
              el('button', { type: 'button', class: 'btn sm primary', onclick: () => p26StartAudioVocabQuiz() }, '🔁 もう10問やる'),
              el('button', { type: 'button', class: 'btn sm', onclick: () => { box.hidden = true; app.renderG5VocabBank(); } }, '閉じる')
            )
          );
          sfx.ok();
          return;
        }
        const target = queue[idx];
        const decoys = allV.filter(x => x.en !== target.en).sort(() => Math.random() - 0.5).slice(0, 3);
        const opts = [target, ...decoys].sort(() => Math.random() - 0.5);
        const fb = el('div', { style: 'margin-top:8px;font-size:0.82rem;font-weight:900;' });
        box.replaceChildren(
          el('div', { class: 'between' },
            el('strong', { style: 'color:#1d4ed8;font-size:0.86rem;' }, `🎧 英検${app.p16VocabGrade}級 耳だけ単語テスト（${idx + 1}/${queue.length}）`),
            el('button', { type: 'button', class: 'btn xs', onclick: () => { box.hidden = true; } }, '✕ 閉じる')
          ),
          el('div', { class: 'row', style: 'gap:8px;margin-top:8px;' },
            el('button', { type: 'button', class: 'btn sm primary', onclick: () => requestSpeak(target.en) }, '🔊 音声を聞く（スペルなし）'),
            el('span', { class: 'sub', style: 'font-size:0.76rem;font-weight:800;' }, '聞こえた英単語の意味を即タップ！')
          ),
          el('div', { class: 'p26-aq-opts' },
            ...opts.map(op => el('button', {
              type: 'button', class: 'btn sm soft',
              onclick: () => {
                const isOk = op.en === target.en;
                if (isOk) {
                  okCnt++;
                  doneMap[target.en.toLowerCase()] = true;
                  app.p15BumpDailyHistory(1);
                  sfx.ok();
                  fb.style.color = '#15803d';
                  fb.textContent = `⭕ 正解！ ${target.en} = ${target.ja}`;
                } else {
                  sfx.nudge();
                  fb.style.color = '#b91c1c';
                  fb.textContent = `❌ 正解は「${target.en}（${target.ja}）」でした！`;
                }
                setTimeout(() => { idx++; renderQ(); }, 700);
              }
            }, op.ja))
          ),
          fb
        );
        requestSpeak(target.en);
      };
      renderQ();
    }

    app.wrapFn('renderG5VocabBank', (_origRenderVocabP26) => function() {
        _origRenderVocabP26.apply(this, arguments);
        const tabWrap = $('p16VocabGradeTabs');
        if (tabWrap && !$('btnP26AudioQuiz')) {
          tabWrap.appendChild(el('button', {
            type: 'button', id: 'btnP26AudioQuiz', class: 'btn xs primary',
            onclick: () => { sfx.tap(); p26StartAudioVocabQuiz(); }
          }, '🎧 耳だけ4択テスト'));
          tabWrap.appendChild(el('button', {
            type: 'button', id: 'btnP26Unmastered', class: 'btn xs ' + (p26UnmasteredOnly ? 'soft' : ''),
            onclick: () => { p26UnmasteredOnly = !p26UnmasteredOnly; sfx.tap(); app.renderG5VocabBank(); }
          }, p26UnmasteredOnly ? '🔥 未習得のみ：ON' : '🔥 未習得だけ表示'));
        }
        if ($('btnP26Unmastered')) {
          $('btnP26Unmastered').textContent = p26UnmasteredOnly ? '🔥 未習得のみ：ON' : '🔥 未習得だけ表示';
          $('btnP26Unmastered').className = 'btn xs ' + (p26UnmasteredOnly ? 'soft' : '');
        }
        if (p26UnmasteredOnly && $('g5VocabGrid')) {
          [...$('g5VocabGrid').children].forEach(c => {
            if (c.classList.contains('done')) c.style.display = 'none';
          });
        }
      });

    // =========================================================================
    // PHASE 27: EIKEN 3 INTERVIEW CARDS 4 & 5 (TOTAL 5 CARDS / 25 Qs / ALL SVG)
    // =========================================================================
    const P27_EXTRA_IV = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P27_EXTRA_IV) || [];
    if (app.EIKEN_EXAM_DATA['3'] && Array.isArray(app.EIKEN_EXAM_DATA['3'].interviewCards)) {
      P27_EXTRA_IV.forEach(c => {
        if (!app.EIKEN_EXAM_DATA['3'].interviewCards.some(x => x.shortTitle === c.shortTitle)) {
          app.EIKEN_EXAM_DATA['3'].interviewCards.push(c);
        }
      });
    }

    // =========================================================================
    // PHASE 28: LINKING/REDUCTION EAR-TRAINING QUIZ + 5 PINNACLE TARGETS METER
    // =========================================================================
    let p28LinkIdx = 0;

    // Phase 43: Real Native Linking/Reduction TTS Map (spokenRaw reproduces actual contraction/assimilation)
    const P43_LINK_SPOKEN_MAP = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P43_LINK_SPOKEN_MAP) || {};

    app.wrapFn('renderFluencyDojo', (_origFlP28) => function() {
        _origFlP28.apply(this, arguments);
        const body = $('flBody');
        if (!body || app.flTab !== 'shadow') return;
        const q = app.P28_LINK_QUIZ[p28LinkIdx % app.P28_LINK_QUIZ.length];
        const meta = P43_LINK_SPOKEN_MAP[q.audio] || { raw: q.audio, chunk: '', kana: '' };
        const fb = el('div', { style: 'margin-top:6px;font-size:0.8rem;font-weight:900;' });
        const dictBox = el('div', { hidden: true, style: 'margin-top:8px;padding:8px;background:#faf5ff;border:1px dashed #c084fc;border-radius:10px;' });
        const dictInp = el('input', { type: 'text', placeholder: '聞こえた音声変化の部分を元の英語で打ってみよう（例: ' + (meta.chunk || 'want to') + '）', style: 'width:100%;padding:6px 8px;border:1px solid #d8b4fe;border-radius:8px;font-size:0.82rem;margin-top:4px;' });
        const dictFb = el('div', { style: 'font-size:0.76rem;font-weight:800;margin-top:4px;' });
        const checkDict = () => {
          const val = dictInp.value.trim().toLowerCase().replace(/[^a-z'\s]/g, '').replace(/\s+/g, ' ');
          const target = (meta.chunk || q.audio).toLowerCase().replace(/[^a-z'\s]/g, '').replace(/\s+/g, ' ');
          const fullT = q.audio.toLowerCase().replace(/[^a-z'\s]/g, '').replace(/\s+/g, ' ');
          if (val && (val === target || fullT.includes(val) && val.length >= Math.max(4, target.length - 1))) {
            sfx.ok();
            dictFb.style.color = '#15803d';
            dictFb.textContent = `💯 完璧ディクテーション！「${meta.raw}」の正体は「${q.audio}」と耳で完全リンクしました！`;
            app.p15LogFluency({ kind: 'linking_dictation', idx: p28LinkIdx });
          } else {
            sfx.nudge();
            dictFb.style.color = '#b91c1c';
            dictFb.textContent = `あと少し！正解の元のスペルは「${meta.chunk || q.audio}」だよ。聞き比べてみよう！`;
          }
        };
        dictBox.append(
          el('div', { style: 'font-size:0.75rem;font-weight:900;color:#6b21a8;' }, `✍️ 仕上げディクテーション：崩れた音「${meta.kana || meta.raw}」を元の英語に戻そう`),
          dictInp,
          el('div', { class: 'row', style: 'gap:6px;margin-top:5px;' },
            el('button', { type: 'button', class: 'btn xs primary', onclick: checkDict }, '✅ 元のスペルを確認'),
            el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(meta.raw, 1.2) }, '⚡ 崩れ音をもう一度')
          ),
          dictFb
        );

        const lBox = el('div', { class: 'p28-link-quiz' },
          el('div', { class: 'between' },
            el('strong', { style: 'color:#6b21a8;font-size:0.82rem;' }, `⚡ 本物の音声変化（リンキング＆リダクション）耳トレ（${(p28LinkIdx % app.P28_LINK_QUIZ.length) + 1}/${app.P28_LINK_QUIZ.length}）`),
            el('button', { type: 'button', class: 'btn xs', onclick: () => { p28LinkIdx++; sfx.tap(); app.renderFluencyDojo(); } }, '次の音へ →')
          ),
          el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:6px;' },
            el('button', { type: 'button', class: 'btn xs primary', onclick: () => app.flSpeakRate(meta.raw, 1.25) }, '⚡ ネイティブ崩れ発音(1.25x)'),
            el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(q.audio, 1.0) }, '📢 標準クリア発音(聴き比べ)'),
            el('button', { type: 'button', class: 'btn xs', onclick: () => app.flSpeakRate(meta.raw, 0.8) }, '🐢 ゆっくり崩れ音(0.8x)')
          ),
          el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:8px;' },
            ...q.opts.map((op, oi) => el('button', {
              type: 'button', class: 'btn xs soft',
              onclick: () => {
                const ok = oi === q.ans;
                fb.style.color = ok ? '#15803d' : '#b91c1c';
                fb.textContent = (ok ? '⭕ 正解！ ' : `❌ 正解は「${q.opts[q.ans]}」 `) + `【実際の音: ${meta.raw}】 ` + q.tip;
                dictBox.hidden = false;
                if (ok) { sfx.ok(); app.p15LogFluency({ kind: 'linking_quiz', idx: p28LinkIdx }); } else sfx.nudge();
              }
            }, op))
          ),
          fb,
          dictBox
        );
        const lDetails = el('details', { class: 'p622-shadow-extra-details', style: 'margin-top:10px;' },
          el('summary', { class: 'btn xs soft', style: 'cursor:pointer;list-style:none;display:inline-block;' }, '🎧 追加練習：音声変化（リンキング）耳トレをひらく'),
          lBox
        );
        body.appendChild(lDetails);
      });

    // Inject Live 5-Pinnacle-Target Mastery Meter into Growth Hub
    app.wrapFn('renderGrowthHub', (_origGrowthP28) => function() {
        _origGrowthP28.apply(this, arguments);
        const host = $('growthHubBody') || $('viewGrowthHub');
        if (!host) return;
        const old = $('p28PinnacleCard');
        if (old) old.remove();
        const ks = kmState();
        const pm661 = (typeof app.ekPassedMap === 'function' ? app.ekPassedMap() : null) || (ks.ekPassed || {});
        const flTotalSolved = Object.keys(ks.fluencySolved || {}).length;
        const autoFlash = Math.max(
          app.FL_FLASH_ITEMS.filter(x => ks.flSrs && ks.flSrs[x.id] && ks.flSrs[x.id].box >= 1).length,
          Math.min(flTotalSolved, app.FL_FLASH_ITEMS.length)
        );
        const p1 = Math.min(100, Math.round((autoFlash / Math.max(1, app.FL_FLASH_ITEMS.length)) * 100));
        const shadowDone = app.FL_SHADOW_ITEMS.filter(x => ks.fluencySolved && ks.fluencySolved[x.id]).length;
        const isLisKey674 = (k) => /^(?:el[345]_|g[345]_l|l[345]_)|listening/i.test(String(k || ''));
        const ekLisPassed = Object.keys(pm661 || {}).filter(k => isLisKey674(k) || /^[345]_listening$/.test(k)).length;
        const ekLisWeak = Object.keys(ks.ekWeak || {}).filter(k => isLisKey674(k) && (ks.ekWeak[k] || 0) > 0).length;
        const ekLisFsrs = Object.keys(ks.fsrs || {}).filter(k => isLisKey674(k) && ks.fsrs[k] && ((ks.fsrs[k].reps || 0) > 0 || ks.fsrs[k].due)).length;
        const ekLisLogs = (ks.mistakeLog || []).filter(m => m && (isLisKey674(m.id) || /リスニング|listening/i.test(String(m.mode || m.part || '')))).length;
        const ekLisTotal = Math.max(ekLisPassed, ekLisLogs, ekLisWeak, ekLisFsrs);
        const p2 = Math.min(100, Math.round(((shadowDone + ekLisTotal) / Math.max(1, app.FL_SHADOW_ITEMS.length)) * 100));
        const rallyCnt = (ks.fluencyLogs || []).filter(l => l.kind === 'rally').length;
        const p3 = Math.min(100, Math.round((rallyCnt / 30) * 100));
        const vDoneSet = new Set([
          ...Object.keys(ks.g5VocabDone || {}),
          ...Object.keys(ks.g4VocabDone || {}),
          ...Object.keys(ks.g3VocabDone || {}),
          ...Object.keys(ks.kotobaMastery || {}),
          ...Object.keys(ks.scanned || {})
        ]);
        const vDone = vDoneSet.size;
        const vTotal = app.p16AllVocabFlat('5').length + app.p16AllVocabFlat('4').length + app.p16AllVocabFlat('3').length;
        const p4 = Math.min(100, Math.round((vDone / Math.max(1, vTotal)) * 100));
        const streak = typeof p25CalcStreakDays === 'function' ? p25CalcStreakDays() : 0;
        const p5 = Math.min(100, Math.round((streak / 30) * 100));

        const lisStat661 = (ekLisTotal > 0 || shadowDone > 0)
          ? (ekLisTotal > 0 && shadowDone > 0
              ? `リスニング${ekLisTotal}件＋音声${shadowDone}本（${p2}%）`
              : (ekLisTotal > 0 ? `英検リスニング実績 ${ekLisTotal}件（${p2}%）` : `音声${shadowDone}/${app.FL_SHADOW_ITEMS.length}本（${p2}%）`))
          : 'まだ計測前（リスニング・音声練習）';
        const rows = [
          ['① すばやく英語が出る力（ペラペラ道場）', autoFlash > 0 ? `${autoFlash}/${app.FL_FLASH_ITEMS.length}問（${p1}%）` : 'まだ計測前（ペラペラ道場）', p1, autoFlash === 0 ? () => { if (typeof app.openFluencyDojo === 'function') app.openFluencyDojo('flash'); } : null],
          ['② リスニング・音声の聞き取り', lisStat661, p2, (ekLisTotal === 0 && shadowDone === 0) ? () => { if (typeof app.openEikenMenuForTargetGrade === 'function') app.openEikenMenuForTargetGrade(); } : null],
          ['③ 英会話ラリーの積み上げ', rallyCnt > 0 ? `累計${rallyCnt}回（${p3}%）` : 'まだ計測前（雑談ラリー）', p3, rallyCnt === 0 ? () => { if (typeof app.openFluencyDojo === 'function') app.openFluencyDojo('rally'); } : null],
          ['④ 英検5〜3級 単語の習得', vDone > 0 ? `${vDone}/${vTotal}語（${p4}%）` : 'まだ計測前（単語トレーニング）', p4, vDone === 0 ? () => { if (typeof app.openKotobaFlow === 'function') app.openKotobaFlow(true); } : null],
          ['⑤ 毎日つづける習慣（30日目標）', streak > 0 ? `${streak}日連続（${p5}%）` : '今日の1問からスタート', p5, null]
        ];
        const card = el('details', { id: 'p28PinnacleCard', class: 'p28-pinnacle-card', style: 'margin-top:10px;' },
          el('summary', { style: 'cursor:pointer;font-weight:900;font-size:0.86rem;color:#0f766e;' }, '🏆 5つの力バランス詳細を見る（ペラペラ・単語・継続）'),
          el('div', { style: 'margin-top:8px;' },
            ...rows.map(([label, stat, pct, startFn]) => el('div', { class: 'p28-p-row' },
              el('div', { class: 'between', style: 'font-size:0.78rem;font-weight:850;color:#1e293b;gap:6px;flex-wrap:wrap;' },
                el('span', null, label),
                el('span', { style: 'display:inline-flex;align-items:center;gap:6px;color:#0f766e;' },
                  el('span', null, stat),
                  startFn ? el('button', { type: 'button', class: 'btn xs soft p661-measure-btn', style: 'padding:2px 8px;font-size:0.72rem;', onclick: () => { sfx.tap(); startFn(); } }, '▶ 始める') : null
                )
              ),
              el('div', { class: 'p28-p-bar' }, el('div', { class: 'p28-p-fill', style: `width:${pct}%;` }))
            ))
          )
        );
        const bottomBar = $('p230GrowthBottomBar');
        if (bottomBar && bottomBar.parentNode === host) host.insertBefore(card, bottomBar);
        else host.appendChild(card);
      });

    
    // =========================================================================

    return {
      renderP18RallyTabBase,
      p20BuildWrongExplainBase,
      p25CalcStreakDays
    };
  }

  global.EigoFlowFluencyRally = { create };
})(window);
