// 役割: 30秒実力診断・学習レポート・JSONバックアップ・発音クリニック・完全履歴保存・英検4級/3級単語図鑑を担当する
// 公開する関数: window.EigoFlowDiagClinic (create, p9LaunchDiag, p9BuildReportTextBase, bindPhase9Events, bindPhase10Backup, renderPronClinicTabBase, bindPhase13_14Events, p15BumpDailyHistory, p15LogFluency, p16GetVocabDoneMap, p16AllVocabFlat)
// 依存先: window.EigoFlowPlacement, window.EIGO_FLOW_FLUENCY_DATA, window.EIGO_FLOW_VOCAB_BANKS, window.EIGO_FLOW_EIKEN_EXTRA, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      $, el, getLocalDateStr, todayKey, getTodayStr, sfx, saveData, soundAllowed, speakNow, requestSpeak, toast, showView, kmState, kmIsUnitMastered, kmGoalProgress, kmSyllabifyWord, KUMON_UNITS, sanitizeProfile, loadG5VocabDrillItem, selectTargetGrade, startKumonStage, openEikenStage, openKotobaFlow, ekWeakMap, startPlay, updateTodayBestCard, ALL_MISSIONS
    } = app;

    // PHASE 9: 30-SEC PLACEMENT DIAGNOSTIC & 1-PAGE LEARNING REPORT
    // =========================================================================
    const P9_DIAG_QS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P9_DIAG_QS) || [];

    const DIAG_DRAFT_KEY = 'eigo_flow_placement_diag_draft_v1';

    function readDiagDraft() {
      try {
        const raw = localStorage.getItem(DIAG_DRAFT_KEY);
        if (!raw) return null;
        const d = JSON.parse(raw);
        if (!d || !Array.isArray(d.history)) return null;
        const totalQ = Number(d.totalQ) || 12;
        if (d.history.length <= 0 || d.history.length >= totalQ) return null;
        return {
          totalQ,
          estLevel: typeof d.estLevel === 'number' && !Number.isNaN(d.estLevel) ? d.estLevel : 1.0,
          streak: Number(d.streak) || 0,
          history: d.history,
          savedAt: Number(d.savedAt) || Date.now()
        };
      } catch (_) {
        return null;
      }
    }

    function saveDiagDraft(draft) {
      try {
        if (!draft || !Array.isArray(draft.history) || draft.history.length === 0) return;
        localStorage.setItem(DIAG_DRAFT_KEY, JSON.stringify({
          version: 1,
          totalQ: draft.totalQ || 12,
          estLevel: draft.estLevel,
          streak: draft.streak || 0,
          history: draft.history,
          savedAt: Date.now()
        }));
      } catch (_) {}
    }

    function clearDiagDraft() {
      try { localStorage.removeItem(DIAG_DRAFT_KEY); } catch (_) {}
    }

    function p9LaunchDiag(containerEl, opts) {
      const options = opts && typeof opts === 'object' ? opts : {};
      const fullView = $('viewPlacementDiag');
      const fullRoot = $('p214DiagRoot');
      const useFullView = !!(fullView && fullRoot && !options.inlineOnly);
      const targetEl = useFullView ? fullRoot : containerEl;

      const returnHome = () => {
        if (!useFullView && targetEl) targetEl.hidden = true;
        if ($('p9WelcomeBar')) $('p9WelcomeBar').hidden = true;
        if (typeof showView === 'function') showView('viewHome');
        if (typeof app.renderHome === 'function') app.renderHome();
      };

      const renderError = () => {
        const msg = '診断を読み込めませんでした。もう一度お試しください';
        if (typeof toast === 'function') toast(msg);
        if (!targetEl) return;
        targetEl.hidden = false;
        targetEl.replaceChildren(
          el('div', { class: 'p214-diag-error', role: 'alert' },
            el('div', { style: 'font-weight:900;font-size:0.94rem;' }, `⚠️ ${msg}`),
            el('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap;' },
              el('button', {
                type: 'button', class: 'btn sm primary',
                onclick: () => { sfx.tap(); p9LaunchDiag(containerEl, options); }
              }, 'もう一度試す'),
              el('button', {
                type: 'button', class: 'btn sm soft',
                onclick: () => { sfx.tap(); returnHome(); }
              }, '← ホームへ')
            )
          )
        );
      };

      if (!targetEl) {
        if (typeof toast === 'function') toast('診断を読み込めませんでした。もう一度お試しください');
        return;
      }

      if (useFullView && typeof showView === 'function') {
        showView('viewPlacementDiag');
      }
      targetEl.hidden = false;

      const engine = window.EigoFlowPlacement;
      if (!engine || typeof engine.pickNextQuestion !== 'function' || typeof engine.evaluateResult !== 'function') {
        renderError();
        return;
      }

      try {
        const totalQ = engine.TOTAL_QUESTIONS || 12;
        const ksInit = kmState();
        const sessionPool = typeof engine.buildSessionPool === 'function'
          ? engine.buildSessionPool(app.EIKEN_EXAM_DATA, ksInit.p89DiagRecentIds || [])
          : engine.QUESTIONS;
        const gradeName = (g) => g === '2p' ? '準2級' : `${g}級`;

        let history = [];
        let estLevel = 1.0;
        let streak = 0;

        const pauseAndExit = () => {
          sfx.tap();
          if (history.length > 0 && history.length < totalQ) {
            saveDiagDraft({ totalQ, estLevel, streak, history });
            if (typeof toast === 'function') {
              toast(`診断を中断しました（${history.length}/${totalQ}）。次回続きから再開できます`);
            }
          }
          returnHome();
        };

        const renderResult = () => {
          clearDiagDraft();
          const res = engine.evaluateResult(history);
          const ks = kmState();
          const prevGrade = String(ks.targetGrade || (app.DATA && app.DATA.settings && app.DATA.settings.homeTargetGrade) || '5');
          const gradeChanged = prevGrade !== String(res.recGrade);
          ks.targetGrade = res.recGrade;
          app.DATA.settings.homeTargetGrade = res.recGrade;
          ks.p9DiagDone = true;
          const prevRecent = Array.isArray(ks.p89DiagRecentIds) ? ks.p89DiagRecentIds : [];
          const askedMainIds = history.filter(h => h.fromMainBank).map(h => h.id);
          ks.p89DiagRecentIds = [...prevRecent.filter(id => !askedMainIds.includes(id)), ...askedMainIds].slice(-36);
          let syncedWeakCount = 0;
          if (typeof ekWeakMap === 'function') {
            const wmDiag = ekWeakMap();
            for (const h of history) {
              if (!h.ok && h.fromMainBank && h.id) {
                wmDiag[h.id] = (wmDiag[h.id] || 0) + 1;
                syncedWeakCount++;
              }
            }
          }
          ks.p86LastDiag = {
            date: getLocalDateStr(new Date()),
            recGrade: res.recGrade,
            cefr: res.cefr,
            accuracyPct: res.accuracyPct,
            reachedPre2: !!res.reachedPre2,
            syncedWeakCount
          };
          if (res.easyStart && res.easyStart.startUnitId) {
            ks.p120EasyStart = { ...res.easyStart, consumed: false, savedAt: Date.now() };
            try { localStorage.setItem('eigo_flow_easy_start_unit', JSON.stringify(ks.p120EasyStart)); } catch (_) {}
          }
          saveData();
          if (typeof updateTodayBestCard === 'function') updateTodayBestCard();
          if (typeof app.renderGrade3SprintCard === 'function') app.renderGrade3SprintCard();
          sfx.ok();

          const appliedParts = [`英検${res.recGrade}級を優先します`];
          if (res.easyStart && res.easyStart.startUnitTitle) {
            appliedParts.push(`最初は「${res.easyStart.startUnitTitle}」から出題`);
          }
          if (res.weakestSkillText) {
            appliedParts.push(`伸びしろ分野「${res.weakestSkillText}」を重点フォロー`);
          } else if (res.weakestSkill && res.weakestSkill.label) {
            appliedParts.push(`伸びしろ分野「${res.weakestSkill.label}」を重点フォロー`);
          }
          if (syncedWeakCount > 0) {
            appliedParts.push(`まちがえた ${syncedWeakCount}問を苦手リベンジへ追加`);
          }

          const gradePills = engine.GRADE_ORDER
            .filter(g => res.gradeStats[g] && res.gradeStats[g].total > 0)
            .map(g => {
              const st = res.gradeStats[g];
              return el('span', { class: 'p50-chk-pill' + (st.pct >= 75 ? ' done' : '') },
                `${gradeName(g)}: ${st.ok}/${st.total} (${st.pct}%)`
              );
            });

          const skillCards = Object.values(res.skillStats)
            .filter(st => st.total > 0)
            .map(st => el('div', { class: 'p86-skill-card' },
              el('div', { class: 'between' },
                el('strong', null, st.label),
                el('span', { style: 'font-weight:900;color:#5b21b6;' }, `${st.ok}/${st.total} (${st.pct}%)`)
              ),
              el('div', { class: 'p86-diag-prog' },
                el('div', { class: 'p86-diag-bar', style: `width:${st.pct}%;` })
              )
            ));

          const missedList = history.filter(h => !h.ok);
          const wrongOnlyCount = missedList.filter(h => !h.dontKnow).length;
          const dkOnlyCount = missedList.filter(h => h.dontKnow).length;
          const flaggedList = history.filter(h => h.flagged);
          const focusList = history.filter(h => !h.ok || h.flagged);
          let activeTab = focusList.length > 0 ? 'focus' : 'all';

          const reviewListWrap = el('div', { class: 'p86-review-list' });
          const tabBtns = {};

          const renderReviewList = () => {
            Object.keys(tabBtns).forEach(k => {
              tabBtns[k].classList.toggle('active', k === activeTab);
              tabBtns[k].setAttribute('aria-pressed', String(k === activeTab));
            });
            const items = activeTab === 'focus' ? focusList : (activeTab === 'missed' ? missedList : (activeTab === 'flagged' ? flaggedList : history));
            if (!items.length) {
              const emptyMsg = activeTab === 'missed'
                ? '👑 まちがえた問題はありません！「📖 全問の解説」から正解した問題の解説も読めます。'
                : '🔖 チェックをつけた問題はありません。「📖 全問の解説」や「❌ まちがい」から確認できます。';
              reviewListWrap.replaceChildren(el('div', { class: 'sub', style: 'font-size:0.78rem;padding:4px 2px;' }, emptyMsg));
              return;
            }
            reviewListWrap.replaceChildren(
              ...items.map((m) => {
                const statusBadge = m.ok
                  ? el('span', { class: 'p87-res-badge ok' }, '✅ 正解')
                  : (m.dontKnow
                    ? el('span', { class: 'p87-res-badge dk' }, '❓ わからない')
                    : el('span', { class: 'p87-res-badge ng' }, '❌ まちがい'));
                return el('div', { class: 'p86-review-item' + (m.ok ? ' ok' : '') },
                  el('div', { style: 'margin-bottom:3px;' },
                    statusBadge,
                    m.flagged ? el('span', { class: 'p87-res-badge flag' }, '🔖 チェック済') : null,
                    el('span', { style: 'font-size:0.72rem;font-weight:800;color:var(--muted);' }, `Q${m.num} [英検${gradeName(m.grade)}・${engine.SKILL_LABELS[m.skill] || ''}]`)
                  ),
                  el('div', { style: 'font-weight:900;' }, m.q),
                  (!m.ok && !m.dontKnow && m.chosenText)
                    ? el('div', { style: 'color:#b91c1c;font-size:0.74rem;margin-top:2px;' }, `あなたの回答：${m.chosenText}`)
                    : null,
                  el('div', { style: 'color:#15803d;font-weight:800;margin-top:2px;' }, `✅ 正解：${m.correctText}`),
                  el('div', { style: 'color:var(--muted);margin-top:2px;' }, `💡 ${m.explain}`)
                );
              })
            );
          };

          const makeTab = (key, label) => {
            const b = el('button', {
              type: 'button',
              class: 'p87-review-tab',
              onclick: () => { sfx.tap(); activeTab = key; renderReviewList(); }
            }, label);
            tabBtns[key] = b;
            return b;
          };

          const reviewPanel = el('details', { class: 'p87-review-box', open: focusList.length > 0 },
            el('summary', { style: 'font-weight:900;font-size:0.82rem;color:#5b21b6;cursor:pointer;margin-bottom:8px;' },
              `📝 振り返り（まちがえた・わからなかった ${missedList.length}問〔誤答${wrongOnlyCount}・わからない${dkOnlyCount}〕＋チェック済 ${flaggedList.length}問 ／ 全${history.length}問）`
            ),
            el('div', { class: 'p87-review-tabs', role: 'group', 'aria-label': '解説フィルター' },
              makeTab('focus', `📝 振り返り (${focusList.length})`),
              makeTab('missed', `❌ 誤答・不明 (${missedList.length})`),
              makeTab('flagged', `🔖 チェック済 (${flaggedList.length})`),
              makeTab('all', `📖 全問の解説 (${history.length})`)
            ),
            reviewListWrap
          );
          renderReviewList();

          targetEl.replaceChildren(
            el('div', { class: 'p86-diag-res' },
              el('div', { class: 'p86-res-head' },
                el('div', { style: 'font-weight:900;color:#065f46;font-size:1.02rem;' }, `🎉 ${res.headline}`),
                el('div', { class: 'sub', style: 'font-size:0.82rem;margin-top:4px;' },
                  `正答 ${res.correctCount}/${res.total}問（${res.accuracyPct}%）｜おすすめ目標級：英検${res.recGrade}級`
                ),
                el('div', { class: 'sub', style: 'font-size:0.78rem;margin-top:4px;' }, res.advice)
              ),
              el('div', { class: 'p214-diag-applied' },
                el('div', { style: 'font-weight:900;' },
                  (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__)
                    ? `🔒 確認モード: 判定されたおすすめ目標級は英検${res.recGrade}級です（記録は保存されません）`
                    : (gradeChanged
                        ? `✅ おすすめに反映しました: 目標級を英検${prevGrade}級→英検${res.recGrade}級に切り替えました`
                        : `✅ おすすめに反映しました: いまの級（英検${res.recGrade}級）のまま優先します`)
                ),
                el('div', { style: 'margin-top:3px;' }, appliedParts.slice(1).join(' ／ ') || `ホームのおすすめを英検${res.recGrade}級に合わせました。`),
                el('div', { class: 'sub p681-diag-save-note', style: 'font-size:0.74rem;margin-top:4px;' },
                  (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__)
                    ? '🔒 確認モード（readonly）のため、診断結果や目標級の変更は保存されません。'
                    : '※ 診断12問の結果は保存され、まちがえた問題は苦手リベンジへ追加されます（今日の学習枚数には含まれません）。'
                )
              ),
              el('button', {
                type: 'button', class: 'btn primary p214-diag-cta-primary',
                onclick: () => {
                  sfx.tap();
                  returnHome();
                  const isRo681 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
                  if (typeof toast === 'function') {
                    toast(isRo681
                      ? '🔒 確認モードのため記録は保存されません'
                      : (gradeChanged
                          ? `英検${res.recGrade}級に切り替えました！（おすすめを更新）`
                          : `英検${res.recGrade}級のまま続けます（変更なし）`));
                  }
                }
              }, gradeChanged ? `英検${res.recGrade}級へ切替｜おすすめの練習をはじめる ▶` : `英検${res.recGrade}級のまま｜おすすめの練習をはじめる ▶`),
              el('div', { class: 'p214-diag-sub-actions' },
                gradeChanged
                  ? el('button', {
                      type: 'button', class: 'btn xs soft',
                      onclick: () => {
                        sfx.tap();
                        ks.targetGrade = prevGrade;
                        app.DATA.settings.homeTargetGrade = prevGrade;
                        delete ks.p120EasyStart;
                        try { localStorage.removeItem('eigo_flow_easy_start_unit'); } catch (_) {}
                        saveData();
                        returnHome();
                        if (typeof toast === 'function') toast(`英検${prevGrade}級のまま続けます（変更なし）`);
                      }
                    }, `いまの級（英検${prevGrade}級）のままにする（変更なし）`)
                  : null,
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  onclick: () => {
                    sfx.tap();
                    clearDiagDraft();
                    p9LaunchDiag(containerEl, { ...options, skipIntro: true });
                  }
                }, '🔄 もう一度診断する')
              ),
              el('div', { class: 'p50-check-strip' }, ...gradePills),
              el('div', { class: 'p86-skill-grid' }, ...skillCards),
              reviewPanel
            )
          );
        };

        const renderQ = () => {
          if (history.length >= totalQ) {
            renderResult();
            return;
          }
          const dq = engine.pickNextQuestion(history, estLevel, sessionPool);
          if (!dq) {
            renderResult();
            return;
          }
          const qNum = history.length + 1;
          const pct = Math.round(((qNum - 1) / totalQ) * 100);
          let currentFlagged = false;
          let answered = false;
          let lastEntry = null;

          const optBtns = [];
          const optGrid = el('div', { class: 'p9-diag-opts' });
          const fbWrap = el('div', { style: 'margin-top:0;' });
          const dontKnowBtn = el('button', {
            type: 'button',
            class: 'p86-diag-dontknow',
            onclick: () => submitChoice(-1, true)
          }, '❓ わからない（勘で選ばず正確に診断）');

          const flagBtn = el('button', {
            type: 'button',
            class: 'p87-flag-btn',
            'aria-pressed': 'false',
            onclick: () => {
              sfx.tap();
              currentFlagged = !currentFlagged;
              if (lastEntry) {
                lastEntry.flagged = currentFlagged;
                saveDiagDraft({ totalQ, estLevel, streak, history });
              }
              flagBtn.classList.toggle('flagged', currentFlagged);
              flagBtn.setAttribute('aria-pressed', String(currentFlagged));
              flagBtn.textContent = answered
                ? (currentFlagged ? '🔖 見返しリストに追加済' : '🔖 この問題を後で見返す')
                : (currentFlagged ? '🔖 チェック済（終了後に振り返りに表示）' : '🔖 あとで解説を見る（チェック）');
            }
          }, '🔖 あとで解説を見る（チェック）');

          const submitChoice = (oi, isDontKnow) => {
            if (answered) return;
            answered = true;
            const ok = !isDontKnow && oi === dq.ans;
            streak = ok ? (streak + 1) : 0;
            estLevel = engine.updateEstimate(estLevel, dq.level, ok, !!isDontKnow);
            lastEntry = {
              num: qNum,
              id: dq.id,
              grade: dq.grade,
              level: dq.level,
              skill: dq.skill,
              unitSlot: dq.unitSlot || '',
              fromMainBank: !!dq.fromMainBank,
              q: dq.q,
              chosenText: (!isDontKnow && dq.opts[oi] !== undefined) ? dq.opts[oi] : '',
              correctText: dq.opts[dq.ans],
              explain: dq.explain,
              ok,
              dontKnow: !!isDontKnow,
              flagged: currentFlagged
            };
            history.push(lastEntry);
            if (history.length < totalQ) {
              saveDiagDraft({ totalQ, estLevel, streak, history });
            }
            if (ok) sfx.ok(); else sfx.nudge();

            optBtns.forEach((b, bi) => {
              b.disabled = true;
              if (bi === dq.ans) b.classList.add('p88-opt-ok');
              else if (!isDontKnow && bi === oi && !ok) b.classList.add('p88-opt-ng');
            });
            dontKnowBtn.hidden = true;
            remEl.textContent = qNum >= totalQ ? 'あと0問（完了）' : `あと${totalQ - qNum}問`;
            flagBtn.textContent = currentFlagged ? '🔖 見返しリストに追加済' : '🔖 この問題を後で見返す';

            const headTxt = ok
              ? (streak >= 3 ? `✅ 正解！🔥 ${streak}問連続正解！` : '✅ 正解！いい調子！')
              : (isDontKnow ? `❓ 正解は「${dq.opts[dq.ans]}」` : `❌ おしい！ 正解は「${dq.opts[dq.ans]}」`);

            const nextBtn = el('button', {
              type: 'button',
              class: 'btn sm primary p88-next-btn',
              onclick: () => { sfx.tap(); renderQ(); }
            }, qNum >= totalQ ? '🎉 診断結果を見る →' : `次の問題へ（${qNum + 1}/${totalQ}） →`);

            const jaTrans = dq.ja || dq.translation || '';
            fbWrap.replaceChildren(
              el('div', { class: 'p88-fb-box ' + (ok ? 'ok' : 'ng') },
                el('div', { style: 'font-weight:900;font-size:0.88rem;' }, headTxt),
                el('div', null, `💡 ${dq.explain}`),
                (isDontKnow && jaTrans) ? el('div', { class: 'sub', style: 'font-size:0.78rem;margin-top:3px;' }, `🇯🇵 和訳：${jaTrans}`) : null,
                nextBtn
              )
            );
            setTimeout(() => { try { nextBtn.focus(); } catch (_) {} }, 30);
          };

          dq.opts.forEach((op, oi) => {
            const b = el('button', {
              type: 'button', class: 'btn sm',
              onclick: () => submitChoice(oi, false)
            }, op);
            optBtns.push(b);
            optGrid.appendChild(b);
          });

          const remEl = el('span', { class: 'sub', style: 'font-size:0.74rem;' }, qNum >= totalQ ? '最後の問題' : `あと${totalQ - qNum}問`);
          targetEl.replaceChildren(
            el('div', { class: 'p214-diag-topbar' },
              el('button', {
                type: 'button', class: 'btn xs soft', id: 'btnDiagPauseHome',
                onclick: pauseAndExit
              }, '← 中断してホームへ'),
              el('span', { class: 'sub', style: 'font-size:0.82rem;font-weight:900;' }, `${qNum}/${totalQ}問目`)
            ),
            el('div', { class: 'between' },
              el('span', { class: 'fl-scene-tag' }, `英検${gradeName(dq.grade)} ・ ${engine.SKILL_LABELS[dq.skill] || ''}`),
              remEl
            ),
            el('div', { class: 'p86-diag-prog' },
              el('div', { class: 'p86-diag-bar', style: `width:${pct}%;` })
            ),
            el('div', { class: 'p86-diag-q' }, dq.q),
            optGrid,
            fbWrap,
            el('div', { class: 'p87-diag-actions' }, flagBtn, dontKnowBtn)
          );
        };

        const renderIntro = () => {
          const draft = readDiagDraft();
          const hasDraft = !!(draft && draft.history.length > 0 && draft.history.length < totalQ);
          targetEl.replaceChildren(
            el('div', { class: 'p214-diag-intro' },
              el('div', { class: 'p214-diag-intro-title' }, `🎯 精密レベル診断（${totalQ}問・約3分）`),
              el('div', { class: 'p214-diag-intro-body' },
                'いろいろな級（5級〜準2級）の問題を混ぜて出題し、いまの実力に合わせておすすめを調整します。習っていない級の問題は「❓ わからない」で大丈夫です（その答えも判定に使います）。途中でやめても続きから再開できます。'
              ),
              hasDraft
                ? el('div', { class: 'p214-diag-resume-pill' }, `⏸️ 前回の続きがあります（${draft.history.length}/${totalQ}問 回答済み・次は${draft.history.length + 1}問目）`)
                : null,
              el('button', {
                type: 'button', id: 'btnDiagStartNow', class: 'btn primary p214-diag-cta-primary',
                onclick: () => {
                  sfx.tap();
                  if (hasDraft) {
                    history = draft.history.slice();
                    estLevel = draft.estLevel;
                    streak = draft.streak;
                  } else {
                    history = [];
                    estLevel = 1.0;
                    streak = 0;
                    clearDiagDraft();
                  }
                  renderQ();
                }
              }, hasDraft ? `続きから再開（${draft.history.length + 1}問目から・${draft.history.length}/${totalQ}回答済） ▶` : '診断をはじめる ▶'),
              el('div', { class: 'p214-diag-sub-actions' },
                hasDraft
                  ? el('button', {
                      type: 'button', class: 'btn xs soft',
                      onclick: () => {
                        sfx.tap();
                        clearDiagDraft();
                        history = [];
                        estLevel = 1.0;
                        streak = 0;
                        renderQ();
                      }
                    }, '最初からやり直す')
                  : null,
                el('button', {
                  type: 'button', id: 'btnDiagLater', class: 'btn xs soft',
                  onclick: () => { sfx.tap(); returnHome(); }
                }, 'あとで')
              )
            )
          );
        };

        if (options.skipIntro) {
          renderQ();
        } else {
          renderIntro();
        }
      } catch (_) {
        renderError();
      }
    }

    function p9BuildReportTextBase() {
      const ks = kmState();
      const tg = ks.targetGrade || '5';
      const g5 = kmGoalProgress('5');
      const g4 = kmGoalProgress('4');
      const g3 = kmGoalProgress('3');
      const flCnt = Object.keys(ks.fluencySolved || {}).length;
      const tmCnt = Object.keys(ks.tenseSolved || {}).length;
      const ovCnt = ks.overcomeCount || 0;
      const dayKey = (typeof getTodayStr === 'function') ? getTodayStr() : getLocalDateStr(new Date());
      const histCnt = (ks.dailyHistory && ks.dailyHistory[dayKey]) ? ks.dailyHistory[dayKey] : 0;
      const statCnt = (typeof app.DATA !== 'undefined' && app.DATA && app.DATA.stats && app.DATA.stats.todayDate === dayKey) ? (app.DATA.stats.todayCount || 0) : 0;
      const todayDone = Math.max(histCnt, statCnt);
      return [
        `【RelayTown 英語学習レポート（${dayKey}）】`,
        `・現在の目標級：英検${tg}級`,
        `・英検到達度：5級 ${g5.totalPct}% / 4級 ${g4.totalPct}% / 3級 ${g3.totalPct}%`,
        `・今日の学習量：${todayDone}問`,
        `・弱点リベンジ克服数：累計 ${ovCnt}問`,
        `・時制・完了形マスター：${tmCnt} / 24問`,
        `・ペラペラ発話習得：${flCnt}問`
      ].join(String.fromCharCode(10));
    }

    function syncP9Welcome() {
      const bar = $('p9WelcomeBar');
      if (!bar) return;
      const ks = kmState();
      const g5 = kmGoalProgress('5');
      const hasStarted = !!(ks.p9DiagDone || g5.totalPct > 0 || (ks.mistakeLogs && ks.mistakeLogs.length > 0));
      bar.hidden = hasStarted;
    }

    function bindPhase9Events() {
      const btnStart = $('btnP9StartDiag');
      if (btnStart) btnStart.addEventListener('click', () => { sfx.tap(); p9LaunchDiag($('p214DiagRoot') || $('p9DiagInline')); });
      const btnHide = $('btnP9HideWelcome');
      if (btnHide) btnHide.addEventListener('click', () => {
        const ks = kmState();
        ks.p9DiagDone = true;
        saveData();
        if ($('p9WelcomeBar')) $('p9WelcomeBar').hidden = true;
        sfx.tap();
      });
      const btnReDiag = $('btnP9ReDiag');
      if (btnReDiag) btnReDiag.addEventListener('click', () => {
        sfx.tap();
        p9LaunchDiag($('p214DiagRoot') || $('p9DiagInline'));
      });
      const btnCopy = $('btnP9CopyReport');
      if (btnCopy) btnCopy.addEventListener('click', async () => {
        const txt = app.p9BuildReportText();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(txt);
            btnCopy.textContent = '✅ コピーしました！';
            setTimeout(() => { btnCopy.textContent = '📋 テキストコピー'; }, 2000);
            sfx.ok();
            return;
          }
        } catch (e) {}
        try {
          const ta = document.createElement('textarea');
          ta.value = txt;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          btnCopy.textContent = '✅ コピーしました！';
          setTimeout(() => { btnCopy.textContent = '📋 テキストコピー'; }, 2000);
          sfx.ok();
        } catch (e) {}
      });
      const btnPrint = $('btnP9PrintReport');
      if (btnPrint) btnPrint.addEventListener('click', () => {
        try { window.print(); } catch (e) {}
      });
      syncP9Welcome();
    }


    // =========================================================================
    // PHASE 10: COMPLETE 24/24 VISUAL SVG LESSONS + STRICT 3-STEP + FREE SPEECH + BACKUP
    // =========================================================================
    const P10_EXTRA_VISUALS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P10_EXTRA_VISUALS) || {};

    if (typeof app.KM_VISUAL_LESSONS !== 'undefined') {
      Object.assign(app.KM_VISUAL_LESSONS, P10_EXTRA_VISUALS);
    }

    // Add Free-Speech Mic Reply button inside Roleplay Tab
    app.wrapFn('renderRoleplayTab', (_origRenderRoleP10) => function(body) {
        _origRenderRoleP10.apply(this, arguments);
        const sc = app.P5_ROLEPLAY_SCENARIOS[app.p5RoleIdx % app.P5_ROLEPLAY_SCENARIOS.length];
        if (!sc || app.p5RoleTurn >= sc.turns.length) return;
        const card = body.querySelector('.fl-card');
        if (!card) return;
        const cur = sc.turns[app.p5RoleTurn];
        const freeBtn = el('button', { type: 'button', class: 'btn sm soft p6-mic-btn', style: 'margin-top:10px;' }, '🎙️ 選択肢を見ずに自分の英語で返答する（自由発話）');
        const freeFb = el('div', { class: 'sub', style: 'font-size:0.78rem;margin-top:6px;font-weight:800;', hidden: true });
        freeBtn.addEventListener('click', () => {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) {
            freeFb.hidden = false;
            freeFb.style.color = '#b45309';
            freeFb.textContent = '⚠ 音声認識非対応の環境です。上の返答例を声に出してタップしよう！';
            return;
          }
          try {
            const rec = new SR();
            rec.lang = 'en-US';
            rec.interimResults = false;
            freeBtn.classList.add('listening');
            freeBtn.textContent = '🔴 聞き取り中... 自由に英語で返してみて！';
            rec.onresult = (ev) => {
              freeBtn.classList.remove('listening');
              const said = (ev.results && ev.results[0] && ev.results[0][0]) ? ev.results[0][0].transcript : '';
              if (said) {
                app.p5RoleHistory.push({ who: 'ai', text: cur.ai });
                app.p5RoleHistory.push({ who: 'me', text: '🎙️ ' + said });
                app.p5RoleTurn++;
                sfx.ok();
                if (app.p5RoleTurn >= sc.turns.length) {
                  const ks = kmState();
                  if (!ks.fluencySolved) ks.fluencySolved = {};
                  ks.fluencySolved['role_' + app.p5RoleIdx] = true;
                  saveData();
                  app.updateFlBadge();
                }
                app.renderFluencyDojo();
              }
            };
            rec.onerror = () => {
              freeBtn.classList.remove('listening');
              freeBtn.textContent = '🎙️ 選択肢を見ずに自分の英語で返答する（自由発話）';
              freeFb.hidden = false;
              freeFb.style.color = '#b45309';
              freeFb.textContent = '⚠ 聞き取れませんでした。もう一度話すか、上の選択肢を声に出して選ぼう！';
            };
            rec.start();
          } catch (e) {
            freeBtn.classList.remove('listening');
            freeFb.hidden = false;
            freeFb.textContent = '⚠ マイクを起動できませんでした。';
          }
        });
        card.append(freeBtn, freeFb);
      });

    // Add 1-Tap JSON Backup & Restore buttons inside #p9ReportBar
    function bindPhase10Backup() {
      const bar = $('p9ReportBar');
      if (!bar || $('btnP10Export')) return;
      const btnRow = bar.querySelector('.row');
      if (!btnRow) return;

      const fileInp = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
      fileInp.addEventListener('change', (ev) => {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || '{}'));
            if (parsed && typeof parsed === 'object' && Array.isArray(parsed.profiles) && parsed.profiles.length) {
              app.STORE.profiles = parsed.profiles.map((p, i) => (typeof sanitizeProfile === 'function') ? sanitizeProfile(p, p.id || ('p' + (i + 1)), p.name || 'Player') : p);
              app.STORE.activeId = parsed.activeId || app.STORE.profiles[0].id;
              app.DATA = app.STORE.profiles.find(p => p.id === app.STORE.activeId) || app.STORE.profiles[0];
              saveData();
              sfx.ok();
              app.renderGrowthHub();
              if (typeof app.renderHome === 'function') app.renderHome();
              const btnImp = $('btnP10Import');
              if (btnImp) {
                btnImp.textContent = '✅ 復元完了！';
                setTimeout(() => { btnImp.textContent = '📂 データ復元'; }, 2200);
              }
            }
          } catch (e) {}
        };
        reader.readAsText(file);
      });

      const btnExp = el('button', {
        type: 'button', class: 'btn xs', id: 'btnP10Export',
        onclick: () => {
          try {
            const blob = new Blob([JSON.stringify(app.STORE, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const dk = (typeof todayKey === 'function') ? todayKey() : getLocalDateStr(new Date());
            a.href = url;
            a.download = `RelayTown_Backup_${dk}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            sfx.ok();
          } catch (e) {}
        }
      }, '💾 データ保存');

      const btnImp = el('button', {
        type: 'button', class: 'btn xs', id: 'btnP10Import',
        onclick: () => { sfx.tap(); fileInp.click(); }
      }, '📂 データ復元');

      btnRow.append(btnExp, btnImp, fileInp);
    }


    // =========================================================================
    // PHASE 11: MASSIVE GRADE 5-3 CONTENT BANK & FLUENCY EXPANSION
    // =========================================================================
    (function expandPhase11Content() {
      const NL = String.fromCharCode(10);

      // 1. Eiken Grade 5, 4, 3 Listening Expansion (+6 per grade = +18 total -> 42 listening Qs)
      const p11Listen = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.p11Listen) || {};
      if (typeof app.EIKEN_EXAM_DATA !== 'undefined') {
        ['5', '4', '3'].forEach(g => {
          if (app.EIKEN_EXAM_DATA[g] && Array.isArray(app.EIKEN_EXAM_DATA[g].listening)) {
            p11Listen[g].forEach(q => {
              if (!app.EIKEN_EXAM_DATA[g].listening.some(e => e.id === q.id)) app.EIKEN_EXAM_DATA[g].listening.push(q);
            });
          }
        });
      }

      // 2. Grade 3 Writing Expansion (+5 authentic opinion & e-mail prompts -> 8 total)
      const p11Writing3 = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.p11Writing3) || [];
      if (typeof app.EIKEN_EXAM_DATA !== 'undefined' && app.EIKEN_EXAM_DATA['3'] && Array.isArray(app.EIKEN_EXAM_DATA['3'].writing)) {
        p11Writing3.forEach(w => {
          if (!app.EIKEN_EXAM_DATA['3'].writing.some(e => e.id === w.id)) app.EIKEN_EXAM_DATA['3'].writing.push(w);
        });
      }

      // 3. Fluency Dojo 0.5s Flash Reflexes (+20 -> 40 total)
      const p11Flash = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.p11Flash) || [];
      if (typeof app.FL_FLASH_ITEMS !== 'undefined' && Array.isArray(app.FL_FLASH_ITEMS)) {
        p11Flash.forEach(x => { if (!app.FL_FLASH_ITEMS.some(e => e.id === x.id)) app.FL_FLASH_ITEMS.push(x); });
      }

      // 4. Fluency Dojo Shadowing (+9 -> 15 total)
      const p11Shadow = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.p11Shadow) || [];
      if (typeof app.FL_SHADOW_ITEMS !== 'undefined' && Array.isArray(app.FL_SHADOW_ITEMS)) {
        p11Shadow.forEach(x => { if (!app.FL_SHADOW_ITEMS.some(e => e.id === x.id)) app.FL_SHADOW_ITEMS.push(x); });
      }

      // 5. Fluency Dojo Paraphrase & Bounce-Back Conv (+4 -> 8 total)
      const p11Conv = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.p11Conv) || [];
      if (typeof app.FL_CONV_ITEMS !== 'undefined' && Array.isArray(app.FL_CONV_ITEMS)) {
        p11Conv.forEach(x => { if (!app.FL_CONV_ITEMS.some(e => e.id === x.id)) app.FL_CONV_ITEMS.push(x); });
      }
    })();


    // =========================================================================
    // PHASE 12: EIKEN 5-3 VOCAB (+18), ORDER (+12), READING (+6), INTERVIEW (3 CARDS)
    // =========================================================================
    (function expandPhase12Bank() {
      if (typeof app.EIKEN_EXAM_DATA === 'undefined') return;
      const NL = String.fromCharCode(10);

      // 1. Vocab (+6 per grade -> 30 per grade, 90 total)
      const p12Vocab = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.p12Vocab) || {};

      // 2. Order (+4 per grade -> 12 per grade, 36 total)
      const p12Order = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.p12Order) || {};

      // 3. Reading (+2 passages per grade = +6 passages, +12 Qs)
      const p12Reading = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.p12Reading) || {};

      ['5', '4', '3'].forEach(g => {
        const d = app.EIKEN_EXAM_DATA[g];
        if (!d) return;
        p12Vocab[g].forEach(x => { if (!d.vocab.some(e => e.id === x.id)) d.vocab.push(x); });
        p12Order[g].forEach(x => { if (!d.order.some(e => e.id === x.id)) d.order.push(x); });
        p12Reading[g].forEach(x => { if (!d.reading.some(e => e.id === x.id)) d.reading.push(x); });
      });

      // 4. Grade 3 Interview Cards (3 full cards = 15 Q&As)
      if (app.EIKEN_EXAM_DATA['3'] && app.EIKEN_EXAM_DATA['3'].interview) {
        const baseCard = Object.assign({ shortTitle: 'School Gardens' }, app.EIKEN_EXAM_DATA['3'].interview);
        app.EIKEN_EXAM_DATA['3'].interviewCards = [
          baseCard,
          {
            shortTitle: 'Using E-books',
            title: '英検3級 二次面接カード2：Using E-books',
            passage: 'Using E-books' + NL + 'Nowadays, more people enjoy reading e-books on smartphones and tablets. E-books are very convenient because readers can carry hundreds of books in one small device. Also, people can easily change the size of the letters. For these reasons, e-books are becoming popular around the world.',
            questions: [
              { id: 'ei3_2_1', q: 'No.1 (パッセージ問題): According to the passage, why are e-books very convenient?', model: 'Because readers can carry hundreds of books in one small device.', tip: '本文の because の後ろをそのまま答えるのが満点のコツ！' },
              { id: 'ei3_2_2', q: 'No.2 (イラスト描写): Look at the picture. What is the girl doing?', model: 'She is reading a book on her tablet.', tip: '現在進行形（be動詞＋ing）でシンプルに描写しよう！' },
              { id: 'ei3_2_3', q: 'No.3 (イラスト描写): What is the boy going to do?', model: 'He is going to turn on the computer.', tip: 'これからする動作は be going to ＋ 原形！' },
              { id: 'ei3_2_4', q: 'No.4 (あなた自身): Do you like reading books?', model: 'Yes, I do. I like reading adventure stories in my free time.', tip: 'Yes/Noのあとにもう1文足すと面接官の評価が満点に！' },
              { id: 'ei3_2_5', q: 'No.5 (あなた自身): What do you usually do on weekends?', model: 'I usually play sports with my friends and study English.', tip: 'I usually ＋ 動詞 でリズムよく答えよう！' }
            ]
          },
          {
            shortTitle: 'Helping Community',
            title: '英検3級 二次面接カード3：Helping the Community',
            passage: 'Helping the Community' + NL + 'In many towns, students join volunteer activities to help their communities. On weekends, they pick up trash in local parks and plant flowers along the streets. By working together, students can make their towns cleaner and meet new people. Many students say volunteer work makes them feel happy.',
            questions: [
              { id: 'ei3_3_1', q: 'No.1 (パッセージ問題): According to the passage, what do students do on weekends?', model: 'They pick up trash in local parks and plant flowers along the streets.', tip: '本文の On weekends, they ... をそのまま使おう！' },
              { id: 'ei3_3_2', q: 'No.2 (イラスト描写): Look at the picture. What is the man doing?', model: 'He is watering the flowers in the park.', tip: '現在進行形（is watering）でハッキリ答えよう！' },
              { id: 'ei3_3_3', q: 'No.3 (イラスト描写): How many bags are on the bench?', model: 'There are two bags on the bench.', tip: '数を聞かれたら There are ＋ 数字 ＋ 名詞！' },
              { id: 'ei3_3_4', q: 'No.4 (あなた自身): Have you ever helped your neighbors or community?', model: 'Yes, I have. I helped clean the park near my school last summer.', tip: 'Have you ever 〜? には Yes, I have. / No, I have not. で即答！' },
              { id: 'ei3_3_5', q: 'No.5 (あなた自身): What place in your town do you like best?', model: 'I like the library best because it is quiet and has many interesting books.', tip: '結論＋because の形で満点回答！' }
            ]
          }
        ];
      }
    })();


    // =========================================================================
    // PHASE 13 & 14: PRONUNCIATION CLINIC + SMART WRONG-CHOICE EXPLAINER + AUTO FLOW
    // =========================================================================

    function renderPronClinicTabBase(body) {
      const it = app.P13_PRON_CLINIC[app.p13PronIdx % app.P13_PRON_CLINIC.length];
      let quizTarget = Math.random() < 0.5 ? 'A' : 'B';
      const quizWord = () => (quizTarget === 'A' ? it.pairA.w : it.pairB.w).replace(/-/g, '');
      const quizFb = el('div', { style: 'margin-top:6px;font-size:0.8rem;font-weight:900;', hidden: true });

      const card = el('div', { class: 'fl-card' },
        el('div', { class: 'between', style: 'margin-bottom:6px;' },
          el('span', { class: 'fl-scene-tag' }, `${it.title}（${(app.p13PronIdx % app.P13_PRON_CLINIC.length) + 1}/${app.P13_PRON_CLINIC.length}）`),
          el('button', { type: 'button', class: 'btn xs', onclick: () => { app.p13PronIdx++; sfx.tap(); app.renderFluencyDojo(); } }, '次の発音へ →')
        ),
        el('div', { id: 'p734PronPlaybackGuide', style: 'font-size:0.78rem;font-weight:700;color:#0369a1;background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:6px 9px;margin-bottom:6px;line-height:1.45;' },
          '🎙️ 録音した自分の声を再生して、お手本と聞き比べられます（マイクなしでも、下の単語タップでお手本再生＆耳トレだけ練習できます）。'
        ),
        el('div', { class: 'p13-mouth-tip' }, it.mouth),
        el('div', { class: 'p13-pair-grid' },
          el('button', { type: 'button', class: 'p13-pair-card', onclick: () => app.flSpeakRate(it.pairA.w.replace(/-/g, ''), 0.85) },
            el('div', { style: 'font-size:1.12rem;font-weight:900;color:#0f766e;' }, '🔊 ' + it.pairA.w),
            el('div', { class: 'sub', style: 'font-size:0.75rem;margin-top:2px;' }, it.pairA.ja)
          ),
          el('button', { type: 'button', class: 'p13-pair-card', onclick: () => app.flSpeakRate(it.pairB.w.replace(/-/g, ''), 0.85) },
            el('div', { style: 'font-size:1.12rem;font-weight:900;color:#0369a1;' }, '🔊 ' + it.pairB.w),
            el('div', { class: 'sub', style: 'font-size:0.75rem;margin-top:2px;' }, it.pairB.ja)
          )
        ),
        el('div', { style: 'margin-top:8px;padding:10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;' },
          el('div', { style: 'font-size:0.78rem;font-weight:900;color:#334155;margin-bottom:6px;' }, '👂 耳トレ：どっちの単語が読まれたか当てよう！'),
          el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;' },
            el('button', { type: 'button', class: 'btn xs primary', onclick: () => { app.flSpeakRate(quizWord(), 0.9); } }, '🔊 問題を聞く'),
            el('button', {
              type: 'button', class: 'btn xs soft',
              onclick: () => {
                const ok = quizTarget === 'A';
                quizFb.hidden = false;
                quizFb.style.color = ok ? '#15803d' : '#b91c1c';
                quizFb.textContent = ok ? `⭕ 正解！「${it.pairA.w}」を聞き分けられました！` : `❌ 今のは「${it.pairB.w}」でした。もう1回聞き比べてみよう！`;
                if (ok) sfx.ok(); else sfx.nudge();
                quizTarget = Math.random() < 0.5 ? 'A' : 'B';
              }
            }, it.pairA.w),
            el('button', {
              type: 'button', class: 'btn xs soft',
              onclick: () => {
                const ok = quizTarget === 'B';
                quizFb.hidden = false;
                quizFb.style.color = ok ? '#15803d' : '#b91c1c';
                quizFb.textContent = ok ? `⭕ 正解！「${it.pairB.w}」を聞き分けられました！` : `❌ 今のは「${it.pairA.w}」でした。もう1回聞き比べてみよう！`;
                if (ok) sfx.ok(); else sfx.nudge();
                quizTarget = Math.random() < 0.5 ? 'A' : 'B';
              }
            }, it.pairB.w)
          ),
          quizFb
        ),
        el('div', { style: 'margin-top:10px;font-weight:900;font-size:0.88rem;color:#0f172a;' }, `🗣️ 早口チャレンジ：${it.sentence}`),
        el('div', { class: 'row', style: 'gap:6px;margin-top:6px;' },
          el('button', { type: 'button', class: 'btn xs', onclick: () => app.flSpeakRate(it.sentence, 0.75) }, '🐢 ゆっくり'),
          el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(it.sentence, 1.0) }, '🔊 標準')
        )
      );
      if (typeof app.p6CreateMicWidget === 'function') {
        card.appendChild(app.p6CreateMicWidget(it.sentence, () => {
          const ks = kmState();
          if (!ks.fluencySolved) ks.fluencySolved = {};
          ks.fluencySolved[it.id] = true;
          saveData();
          app.updateFlBadge();
        }));
      }
      body.appendChild(card);
    }

    // Hook 5th tab into renderFluencyDojo
    app.wrapFn('renderFluencyDojo', (_origRenderFlP13) => function() {
        const t5 = $('flTabPron');
        if (t5) t5.classList.toggle('active', app.flTab === 'pron');
        if (app.flTab === 'pron') {
          app.flStopTimer();
          app.updateFlBadge();
          ['flTabFlash', 'flTabShadow', 'flTabConv', 'flTabRole'].forEach(id => { if ($(id)) $(id).classList.remove('active'); });
          const body = $('flBody');
          if (body) { body.replaceChildren(); app.renderPronClinicTab(body); }
          return;
        }
        _origRenderFlP13.apply(this, arguments);
      });

    // Smart Eiken Wrong-Choice Specific Reason Generator (Phase 321 / Issue #391: context-aware, no hollow fallback)
    function p13SpecificWrongReason(chosen, correct, item) {
      const c = String(chosen || '').trim().toLowerCase();
      const k = String(correct || '').trim().toLowerCase();
      const qText = String((item && (item.q || item.full || item.en)) || '');
      const itemExp = String((item && item.exp) || '').trim();
      if (c === 'by' && k === 'on' && /\bfoot\b/i.test(qText)) {
        return '「徒歩で」だけは by ではなく on foot を使う決まり表現です。';
      }
      if (c === 'by' && (k === 'of' || k === 'from') && /\bmade\b/i.test(qText)) {
        return `材料を表す be made ${k} を使います（by は「〜によって作られた」の行為者）。`;
      }
      if (c === 'which' && k === 'where') {
        return '後ろが完全な文なので場所の関係副詞 where を使います（which は後ろに主語や目的語が欠けるとき）。';
      }
      if (c === 'went' && (k === 'been' || k === 'gone')) {
        return `have / has の後ろは過去分詞（${correct}）。went は過去形（go - went - gone）です。`;
      }
      if (c.startsWith('more ') && k.endsWith('er')) {
        return `短い語の比較級は -er（${correct}）にします。more は長い語に使います。`;
      }
      if (c.startsWith('most ') && k.endsWith('est')) {
        return `短い語の最上級は -est（${correct}）にします。most は長い語に使います。`;
      }
      if (c === 'much' && /\b(taller|bigger|older|better|faster|more|than)\b/i.test(qText) && itemExp) {
        return itemExp;
      }
      const map = {
        'at': '「at」は時刻やピンポイントの場所に使う前置詞です。',
        'on': '「on」は曜日・日付（on Monday）や表面に接しているとき（on the desk）に使います。',
        'in': '「in」は月・季節・国や広い空間の中に使います。',
        'by': '「by」は手段（by bus）や受け身の「〜によって」に使います。',
        'for': '「for」は「〜の間（期間の長さ）」や「〜のために」に使います。',
        'since': '「since」は「〜以来（過去のある時点から）」に使います。',
        'who': '「who」は「だれ（人）」を聞く・説明する言葉です。',
        'whose': '「whose」は「だれの〜（持ち主）」を聞く言葉です。',
        'where': '「where」は場所を表す疑問詞・関係副詞です。',
        'when': '「when」は時を表す疑問詞・接続詞（〜するとき）です。',
        'which': '「which」は「どれ・どちら（モノ）」の疑問詞・関係代名詞です。',
        'what': '「what」は「何」を聞く言葉です。',
        'much': '「much」は数えられない名詞の量（much water）や値段を聞く How much に使います。',
        'many': '「many」は数えられる複数名詞に使います。',
        'more': '「more」は長い語の比較級や「もっと多くの」に使います。',
        'most': '「most」は長い語の最上級や「ほとんどの」に使います。',
        'have gone': '「have gone to」は「行ってしまって今ここにいない」意味になります。',
        'went': '「went」は過去形（go - went - gone）です。'
      };
      if (map[c]) return map[c] + ` ここでは「${correct}」がぴったりです。`;
      const emotionPairs = {
        moving: 'moved', exciting: 'excited', interesting: 'interested', surprising: 'surprised',
        boring: 'bored', tiring: 'tired', amazing: 'amazed', confusing: 'confused',
        disappointing: 'disappointed', worrying: 'worried', frightening: 'frightened',
        pleasing: 'pleased', satisfying: 'satisfied', relaxing: 'relaxed', shocking: 'shocked'
      };
      if (emotionPairs[k] && emotionPairs[k] === c) {
        return `「${chosen}」は人が「〜と感じた」形。主語がモノ・コトで「〜させる」と言いたいので「${correct}」が正解です。`;
      }
      if (emotionPairs[c] && emotionPairs[c] === k) {
        return `「${chosen}」はモノ・コトが「〜させる」形。人が「〜と感じた」と言いたいので「${correct}」が正解です。`;
      }
      if (c.endsWith('ing') && !k.endsWith('ing')) return `「${chosen}」は -ing 形ですが、この文では「${correct}」の形を使います。`;
      if (k.endsWith('ing') && !c.endsWith('ing')) return `この文の形では「${chosen}」ではなく -ing 形の「${correct}」を使います。`;
      if (k.endsWith('s') && c + 's' === k) return `主語が3人称単数（He/She/1つのモノ）なので、動詞に s をつけた「${correct}」が必要です！`;
      const isCompSupPair = (a, b) => (a === 'better' && b === 'best') || (a === 'worse' && b === 'worst') || (a.endsWith('er') && b.endsWith('est') && a.slice(0, -2) === b.slice(0, -3) && a.length >= 4);
      if (isCompSupPair(c, k)) return `「${chosen}」は2つ比べの比較級！3つ以上で1番のときは最上級「${correct}」を使います。`;
      if (isCompSupPair(k, c)) return /\bthan\b/i.test(qText) ? `「${chosen}」は1番を表す最上級！than がある2つ比べは比較級「${correct}」を使います。` : `「${chosen}」は1番を表す最上級！2つを比べるときは比較級「${correct}」を使います。`;
      const dw = window.EigoFlowDistractorWhy && typeof window.EigoFlowDistractorWhy.distractorNote === 'function'
        ? window.EigoFlowDistractorWhy.distractorNote(chosen) : null;
      if (dw && dw.note) return `「${chosen}」は「${dw.note}」の用法です。ここでは「${correct}」が正解です。`;
      if (item && item._part === 'listening') {
        return chosen ? `選んだ「${chosen}」は音声の根拠と合いません。上の聞き取りポイントを確認しよう。` : '';
      }
      if (itemExp) return itemExp;
      return '';
    }

    // Upgrade Phase 1's .ek-compare-card inside recordEikenAnswer with specific wrong-choice reasons!
    app.wrapFn('recordEikenAnswer', (_origRecEkP13) => function(item, isOk, explainHtml) {
        _origRecEkP13.apply(this, arguments);
        if (!isOk) {
          const cmp = document.querySelector('#ekExplainBox .ek-compare-card');
          if (cmp) {
            const badEl = cmp.querySelector('.ek-bad');
            const goodEl = cmp.querySelector('.ek-good');
            if (badEl && goodEl) {
              const chosen = badEl.textContent.replace(/^❌ 選んだ答え：「|」$/g, '');
              const correct = goodEl.textContent.replace(/^⭕ 正解：「|」$/g, '');
              const why = p13SpecificWrongReason(chosen, correct, item);
              if (why) {
                cmp.replaceChildren(
                  el('div', null, el('span', { class: 'ek-good' }, `⭕ 正解：「${correct}」`)),
                  el('div', { style: 'margin-top:3px;' }, el('span', { class: 'ek-bad' }, `❌「${chosen}」が間違いの理由：`), why)
                );
              } else {
                cmp.replaceChildren(
                  el('div', null, el('span', { class: 'ek-good' }, `⭕ 正解：「${correct}」`)),
                  el('div', { style: 'margin-top:3px;' }, el('span', { class: 'ek-bad' }, `❌ 選んだ答え：「${chosen}」`))
                );
              }
            }
          }
        }
      });

    // Phase 14: Add 2 more practical survival Roleplays (Total 6 Roleplay Scenarios!)
    const P14_EXTRA_ROLEPLAYS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P14_EXTRA_ROLEPLAYS) || [];
    if (typeof app.P5_ROLEPLAY_SCENARIOS !== 'undefined' && Array.isArray(app.P5_ROLEPLAY_SCENARIOS)) {
      P14_EXTRA_ROLEPLAYS.forEach(sc => {
        if (!app.P5_ROLEPLAY_SCENARIOS.some(e => e.title === sc.title)) app.P5_ROLEPLAY_SCENARIOS.push(sc);
      });
    }

    function bindPhase13_14Events() {
      const t5 = $('flTabPron');
      if (t5) t5.addEventListener('click', () => { sfx.tap(); app.flTab = 'pron'; app.renderFluencyDojo(); });
    }


    // =========================================================================
    // PHASE 15: 100% COMPLETE LEARNING HISTORY PERSISTENCE
    // =========================================================================
    function p15BumpDailyHistory(delta) {
      const ks = kmState();
      const dk = (typeof getTodayStr === 'function') ? getTodayStr() : getLocalDateStr(new Date());
      if (!ks.dailyHistory) ks.dailyHistory = {};
      ks.dailyHistory[dk] = (ks.dailyHistory[dk] || 0) + (delta || 1);
      if (app.DATA && app.DATA.stats) {
        if (app.DATA.stats.todayDate !== dk) {
          app.DATA.stats.todayDate = dk;
          app.DATA.stats.todayCount = 0;
        }
        app.DATA.stats.todayCount = Math.max(Number(app.DATA.stats.todayCount) || 0, ks.dailyHistory[dk]);
      }
      saveData();
    }

    function p15LogFluency(entry) {
      const ks = kmState();
      if (!Array.isArray(ks.fluencyLogs)) ks.fluencyLogs = [];
      ks.fluencyLogs.push(Object.assign({ at: new Date().toISOString() }, entry));
      if (ks.fluencyLogs.length > 2000) ks.fluencyLogs.splice(0, ks.fluencyLogs.length - 2000);
      if (entry.kind === 'flash' && typeof entry.sec === 'number' && entry.sec > 0) {
        if (!ks.bestFlashSec || entry.sec < ks.bestFlashSec) ks.bestFlashSec = entry.sec;
      }
      if (entry.kind === 'pron' && typeof entry.pct === 'number') {
        if (!ks.bestPronPct || entry.pct > ks.bestPronPct) ks.bestPronPct = entry.pct;
      }
      p15BumpDailyHistory(1);
    }

    // Wrap recordStudyActivity so every Kumon/Typing/KotobaFlow/Shunkan question archives by date
    app.wrapFn('recordStudyActivity', (_origRecActP15) => function(charsDelta, wpmVal) {
        const res = _origRecActP15.apply(this, arguments);
        p15BumpDailyHistory(1);
        return res;
      });

    // Also bump dailyHistory on Eiken exam answers only when recordStudyActivity was skipped (review/revenge)
    app.wrapFn('recordEikenAnswer', (_origRecEkP15) => function() {
        const skippedActivity = !!(app.EK && (app.EK.reviewMode || app.EK._p97InRevenge));
        const res = _origRecEkP15.apply(this, arguments);
        if (skippedActivity) p15BumpDailyHistory(1);
        return res;
      });

    // Capture Fluency Dojo flash reaction times & mic pronunciation scores into persistent fluencyLogs
    app.wrapFn('p6CreateMicWidget', (_origMicP15) => function(targetText, onMastered) {
        return _origMicP15(targetText, (pct, wpm) => {
          p15LogFluency({ kind: 'pron', target: targetText, pct: pct, wpm: wpm });
          if (onMastered) onMastered(pct, wpm);
        });
      });

    app.wrapFn('renderFluencyDojo', (_origFlP15) => function() {
        _origFlP15.apply(this, arguments);
        if (app.flTab === 'flash') {
          const revealBtn = document.querySelector('#flBody .fl-card > button.btn.primary');
          const it = app.FL_FLASH_ITEMS[app.flIdx % app.FL_FLASH_ITEMS.length];
          if (revealBtn && it) {
            revealBtn.addEventListener('click', () => {
              const sec = Number(((Date.now() - app.flStartMs) / 1000).toFixed(1));
              p15LogFluency({ kind: 'flash', id: it.id, sec: sec });
            });
          }
        }
      });

    // Surface Best Reaction Time & Best Pronunciation % inside Growth Hub & 1-Page Report
    app.wrapFn('renderGrowthHub', (_origGrowthP15) => function() {
        _origGrowthP15.apply(this, arguments);
        const ks = kmState();
        const grid = $('p5StatGrid');
        if (grid) {
          if (ks.bestFlashSec) {
            grid.appendChild(el('div', { class: 'p5-stat-card' },
              el('div', { class: 'p5-stat-val', style: 'color:#0891b2;' }, `${ks.bestFlashSec.toFixed(1)}秒`),
              el('div', { class: 'p5-stat-lbl' }, '⚡ 最速の答え時間')
            ));
          }
          if (ks.bestPronPct) {
            grid.appendChild(el('div', { class: 'p5-stat-card' },
              el('div', { class: 'p5-stat-val', style: 'color:#15803d;' }, `${ks.bestPronPct}%`),
              el('div', { class: 'p5-stat-lbl' }, '🎙️ 最高発音スコア')
            ));
          }
        }
      });

    app.wrapFn('p9BuildReportText', (_origRepP15) => function() {
        const ks = kmState();
        const base = _origRepP15.apply(this, arguments);
        const extras = [];
        if (ks.bestFlashSec) extras.push(`・英語脳 最速反応タイム：${ks.bestFlashSec.toFixed(1)}秒`);
        if (ks.bestPronPct) extras.push(`・マイク最高発音一致率：${ks.bestPronPct}%`);
        return extras.length ? base + String.fromCharCode(10) + extras.join(String.fromCharCode(10)) : base;
      });


    // =========================================================================
    // PHASE 16: EIKEN GRADE 4 & 3 FULL VOCABULARY BANKS (TOTAL 1,290+ WORDS!)
    // =========================================================================

    function p16GetVocabBank(g) {
      if (g === '4') return app.EIKEN4_FULL_VOCAB;
      if (g === '3') return app.EIKEN3_FULL_VOCAB;
      return app.EIKEN5_FULL_VOCAB;
    }
    function p16GetVocabDoneMap(ks, g) {
      if (g === '4') { if (!ks.g4VocabDone) ks.g4VocabDone = {}; return ks.g4VocabDone; }
      if (g === '3') { if (!ks.g3VocabDone) ks.g3VocabDone = {}; return ks.g3VocabDone; }
      if (!ks.g5VocabDone) ks.g5VocabDone = {};
      return ks.g5VocabDone;
    }
    function p16AllVocabFlat(g) {
      const bank = p16GetVocabBank(g || app.p16VocabGrade);
      const out = [], seen = new Set();
      bank.forEach(c => c.items.forEach(([en, ja]) => {
        const k = en.toLowerCase();
        if (!seen.has(k)) { seen.add(k); out.push({ en, ja, cat: c.cat, catName: c.name }); }
      }));
      return out;
    }

    // Upgrade renderG5VocabBank & startG5VocabDrill to support Grades 5, 4, and 3 seamlessly
    app.wrapFn('renderG5VocabBank', (_origRenderG5VocabBank) => function() {
      const ks = kmState();
      const bank = p16GetVocabBank(app.p16VocabGrade);
      const allV = p16AllVocabFlat(app.p16VocabGrade);
      const doneMap = p16GetVocabDoneMap(ks, app.p16VocabGrade);
      const doneAll = allV.filter(v => doneMap[v.en.toLowerCase()]).length;
      const hdr = $('g5VocabHeader');
      if (hdr) hdr.textContent = `英検${app.p16VocabGrade}級（習得 ${doneAll} / ${allV.length} 語）`;

      // Inject grade switcher tabs once above header
      const tabWrapId = 'p16VocabGradeTabs';
      let tabWrap = $(tabWrapId);
      if (!tabWrap && hdr && hdr.parentNode) {
        tabWrap = el('div', { id: tabWrapId, class: 'p16-grade-tabs' });
        hdr.parentNode.insertBefore(tabWrap, hdr);
      }
      if (tabWrap) {
        tabWrap.replaceChildren(...['5', '4', '3'].map(g => {
          const cnt = p16AllVocabFlat(g).length;
          return el('button', {
            type: 'button',
            class: 'p16-grade-tab' + (app.p16VocabGrade === g ? ' active' : ''),
            onclick: () => {
              app.p16VocabGrade = g;
              app.g5VocabCat = 'all';
              const sel = $('g5VocabCatSel');
              if (sel) sel.replaceChildren();
              sfx.tap();
              app.renderG5VocabBank();
            }
          }, `英検${g}級（${cnt}語）`);
        }));
      }

      const sel = $('g5VocabCatSel');
      if (sel && !sel.options.length) {
        sel.replaceChildren(
          el('option', { value: 'all' }, `🌐 すべてのカテゴリ（全${allV.length}語）`),
          ...bank.map(c => el('option', { value: c.cat }, c.name))
        );
      }
      if (sel) sel.value = app.g5VocabCat;
      const searchInp = $('g5VocabSearch');
      const rawQ = (searchInp && searchInp.value || '').trim();
      const q = rawQ.toLowerCase();
      const clearBtn = $('btnG5VocabSearchClear');
      if (clearBtn) {
        clearBtn.hidden = !rawQ;
        if (!clearBtn.dataset.boundClear) {
          clearBtn.dataset.boundClear = '1';
          clearBtn.addEventListener('click', () => {
            if (searchInp) { searchInp.value = ''; try { searchInp.focus(); } catch (_) {} }
            sfx.tap();
            app.renderG5VocabBank();
          });
        }
      }
      const filtered = allV.filter(v => {
        if (app.g5VocabCat !== 'all' && v.cat !== app.g5VocabCat) return false;
        if (q && !v.en.toLowerCase().includes(q) && !v.ja.toLowerCase().includes(q)) return false;
        return true;
      });
      const countBar = $('g5VocabCountBar');
      if (countBar) {
        countBar.textContent = (q || app.g5VocabCat !== 'all')
          ? `🔍 ${filtered.length}件表示中（英検${app.p16VocabGrade}級 全${allV.length}語）`
          : `📖 ${filtered.length}件表示中`;
      }
      const grid = $('g5VocabGrid');
      if (grid) {
        if (filtered.length === 0) {
          const otherGradeHits = q
            ? ['5', '4', '3'].filter(g => g !== app.p16VocabGrade).map(g => ({
                grade: g,
                count: p16AllVocabFlat(g).filter(v => v.en.toLowerCase().includes(q) || v.ja.toLowerCase().includes(q)).length
              })).filter(x => x.count > 0)
            : [];
          const currentGradeAllCatCount = (q && app.g5VocabCat !== 'all')
            ? allV.filter(v => v.en.toLowerCase().includes(q) || v.ja.toLowerCase().includes(q)).length
            : 0;
          const actions = [];
          if (currentGradeAllCatCount > 0) {
            actions.push(el('button', {
              type: 'button',
              class: 'btn primary sm',
              onclick: () => {
                app.g5VocabCat = 'all';
                sfx.tap();
                app.renderG5VocabBank();
              }
            }, `🌐 英検${app.p16VocabGrade}級の全カテゴリで表示（${currentGradeAllCatCount}件）`));
          }
          otherGradeHits.forEach(hit => {
            actions.push(el('button', {
              type: 'button',
              class: 'btn primary sm',
              onclick: () => {
                app.p16VocabGrade = hit.grade;
                app.g5VocabCat = 'all';
                const selEl = $('g5VocabCatSel');
                if (selEl) selEl.replaceChildren();
                sfx.tap();
                app.renderG5VocabBank();
              }
            }, `👉 英検${hit.grade}級で ${hit.count}件見つかりました（切り替える）`));
          });
          actions.push(el('button', {
            type: 'button',
            class: 'btn sm',
            onclick: () => {
              if (searchInp) searchInp.value = '';
              app.g5VocabCat = 'all';
              sfx.tap();
              app.renderG5VocabBank();
            }
          }, '✕ 検索条件をクリア'));
          grid.replaceChildren(
            el('div', { class: 'g5-vocab-empty', id: 'g5VocabEmptyState' },
              el('div', { style: 'font-size:0.94rem;font-weight:900;color:#334155;' },
                rawQ
                  ? `「${rawQ}」に一致する単語が英検${app.p16VocabGrade}級で見つかりませんでした`
                  : 'この条件に一致する単語が見つかりませんでした'
              ),
              el('div', { class: 'sub', style: 'font-size:0.8rem;margin-top:4px;' },
                otherGradeHits.length > 0
                  ? 'ほかの級に見つかりました。下のボタンからそのまま切り替えられます。'
                  : '別の英単語・日本語や、ほかの級に切り替えて探してみてください。'
              ),
              el('div', { class: 'g5-vocab-empty-actions' }, ...actions)
            )
          );
          return;
        }
        const openVocabDetailModal = (v) => {
          const oldM = $('p266VocabDetailModal');
          if (oldM) oldM.remove();
          const key = v.en.toLowerCase();
          const exApi = window.EigoFlowVocabExample;
          const exObj = (exApi && typeof exApi.getExample === 'function')
            ? exApi.getExample(v.en, v.ja)
            : { en: '', ja: '' };
          const syl = kmSyllabifyWord(v.en);
          const posCode660 = (exApi && typeof exApi.detectPos === 'function') ? exApi.detectPos(v.en, v.ja) : 'noun';
          const posLabel660 = (exApi && typeof exApi.posLabelJa === 'function') ? exApi.posLabelJa(posCode660) : '単語';
          const backdrop = el('div', { id: 'p266VocabDetailModal', class: 'p35-modal-backdrop' });
          const card = el('div', { class: 'p35-modal-card' });
          const closeModal = () => backdrop.remove();
          const renderDetail = () => {
            const isDone = !!doneMap[key];
            card.replaceChildren(
              el('div', { class: 'between', style: 'margin-bottom:12px;gap:8px;' },
                el('button', { type: 'button', class: 'btn xs soft', style: 'min-height:44px;', onclick: closeModal }, '← 一覧へ'),
                el('span', {
                  id: 'p266DetailStatusBadge',
                  style: 'font-size:0.8rem;font-weight:800;padding:4px 10px;border-radius:999px;' + (isDone ? 'background:#d1fae5;color:#065f46;' : 'background:#f1f5f9;color:#475569;')
                }, isDone ? '✅ 習得済み' : '📖 未習得'),
                el('button', { type: 'button', class: 'btn xs', style: 'min-height:44px;min-width:44px;', onclick: closeModal }, '✕')
              ),
              el('div', { style: 'padding:16px;border-radius:14px;background:#f8fafc;border:1px solid #cbd5e1;margin-bottom:12px;' },
                el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' },
                  el('div', { style: 'font-size:1.5rem;font-weight:900;color:#0f172a;' }, v.en),
                  el('span', { class: 'p660-pos-badge', style: 'font-size:0.74rem;font-weight:800;padding:2px 8px;border-radius:999px;background:#e0f2fe;color:#0369a1;' }, posLabel660)
                ),
                syl ? el('div', { style: 'font-size:0.84rem;color:#0369a1;margin-top:2px;' }, syl) : null,
                el('div', { style: 'font-size:1.05rem;font-weight:800;color:#1e293b;margin-top:8px;' }, v.ja),
                el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;' },
                  el('button', { type: 'button', class: 'btn sm soft', style: 'min-height:44px;', onclick: () => { sfx.tap(); requestSpeak(v.en); } }, '🔊 単語を聞く'),
                  el('button', { type: 'button', class: 'btn sm soft', style: 'min-height:44px;', onclick: () => { sfx.tap(); requestSpeak(v.en, 0.78); } }, '🐢 ゆっくり')
                )
              ),
              exObj && exObj.hasExample !== false && exObj.en ? el('div', { style: 'padding:14px;border-radius:14px;background:#f0f9ff;border:1px solid #bae6fd;margin-bottom:14px;' },
                el('div', { style: 'font-size:0.78rem;font-weight:800;color:#0369a1;margin-bottom:4px;' }, exObj.isCollocation ? '💬 よく使う表現' : '💬 例文'),
                el('div', { style: 'font-size:0.96rem;font-weight:800;color:#0f172a;line-height:1.5;' }, exObj.en),
                exObj.ja ? el('div', { style: 'font-size:0.84rem;color:#334155;margin-top:4px;' }, exObj.ja) : null,
                el('button', { type: 'button', class: 'btn sm soft', style: 'min-height:44px;margin-top:10px;', onclick: () => { sfx.tap(); requestSpeak(exObj.isCollocation ? exObj.en.split(' / ')[0] : exObj.en); } }, exObj.isCollocation ? '🔊 表現を聞く' : '🔊 例文を聞く')
              ) : el('div', { class: 'p695-no-ex-note', style: 'padding:10px 12px;border-radius:10px;background:#f8fafc;border:1px dashed #cbd5e1;margin-bottom:14px;font-size:0.8rem;color:#64748b;' }, '💡 この語の例文は準備中です。まずは音声と意味を確認しよう。'),
              el('button', {
                type: 'button',
                id: 'p266DetailMasteryBtn',
                class: 'btn ' + (isDone ? 'soft' : 'primary'),
                style: 'width:100%;min-height:48px;font-weight:900;font-size:0.95rem;',
                onclick: () => {
                  doneMap[key] = !isDone;
                  saveData();
                  sfx.tap();
                  renderDetail();
                  app.renderG5VocabBank();
                }
              }, isDone ? '↩️ 未習得に戻す' : '✅ 習得済みにする')
            );
          };
          renderDetail();
          backdrop.appendChild(card);
          document.body.appendChild(backdrop);
        };

        grid.replaceChildren(...filtered.map(v => {
          const done = !!doneMap[v.en.toLowerCase()];
          const syl = kmSyllabifyWord(v.en);
          return el('button', {
            type: 'button', class: 'g5-vocab-card' + (done ? ' done' : ''),
            onclick: () => {
              sfx.tap();
              openVocabDetailModal(v);
            }
          },
            el('div', { class: 'between' },
              el('strong', { style: 'font-size:0.9rem;color:#0f172a;' }, v.en),
              el('span', { style: 'font-size:0.72rem;' }, done ? '✅' : '🔊')
            ),
            el('div', { class: 'sub', style: 'font-size:0.76rem;' }, v.ja),
            syl ? el('div', { class: 'g5-vocab-syl', style: 'font-size:0.68rem;color:#0369a1;margin-top:2px;' }, syl) : null
          );
        }));
      }
    });

    app.wrapFn('startG5VocabDrill', (_origStartG5VocabDrill) => function() {
      const ks = kmState();
      const doneMap = p16GetVocabDoneMap(ks, app.p16VocabGrade);
      const allV = p16AllVocabFlat(app.p16VocabGrade).filter(v => app.g5VocabCat === 'all' || v.cat === app.g5VocabCat);
      const sorted = allV.slice().sort((a, b) => ((doneMap[a.en.toLowerCase()] ? 1 : 0) - (doneMap[b.en.toLowerCase()] ? 1 : 0)) || (Math.random() - 0.5));
      app.g5VdQueue = sorted.slice(0, 10);
      app.g5VdIdx = 0;
      $('g5VocabDrillBox').hidden = false;
      loadG5VocabDrillItem();
    });

    // =========================================================================
    // PHASE 17: EIKEN 3 INTERVIEW SVG ILLUSTRATIONS + OFFICIAL LISTENING EXPANSION
    // =========================================================================
    const P17_IV_SVGS = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P17_IV_SVGS) || [];
    if (app.EIKEN_EXAM_DATA['3']) {
      if (app.EIKEN_EXAM_DATA['3'].interview) {
        app.EIKEN_EXAM_DATA['3'].interview.svg = P17_IV_SVGS[0];
        if (Array.isArray(app.EIKEN_EXAM_DATA['3'].interview.questions)) {
          app.EIKEN_EXAM_DATA['3'].interview.questions.forEach(q => {
            if (q.q) q.q = q.q.replace(/（?\(?机の下にある想定\)?）?/g, '（上のイラストを見て答えよう）').replace('イラスト想像', 'イラスト描写').replace('イラスト状況', 'イラスト描写');
          });
        }
      }
      if (Array.isArray(app.EIKEN_EXAM_DATA['3'].interviewCards)) {
        app.EIKEN_EXAM_DATA['3'].interviewCards.forEach((c, idx) => {
          c.svg = P17_IV_SVGS[idx % P17_IV_SVGS.length];
          if (Array.isArray(c.questions)) {
            c.questions.forEach(q => {
              if (q.q) q.q = q.q.replace(/（?\(?机の下にある想定\)?）?/g, '（上のイラストを見て答えよう）').replace('イラスト想像', 'イラスト描写').replace('イラスト状況', 'イラスト描写');
            });
          }
        });
      }
      // Add 4 new Email Writing prompts (total 6 email + 6 opinion = 12)
      const p19Emails = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.p19Emails) || [];
      p19Emails.forEach(em => {
        if (!app.EIKEN_EXAM_DATA['3'].writing.some(w => w.id === em.id)) app.EIKEN_EXAM_DATA['3'].writing.push(em);
      });
      // Upgrade existing email items with structured emailBody if missing
      app.EIKEN_EXAM_DATA['3'].writing.forEach(w => {
        if (w.type === 'email' && !w.emailBody) {
          const m = (w.prompt || '').match(/「([^」]+)」/);
          if (m) { w.emailFrom = 'Alex'; w.emailSubject = 'New Club'; w.emailBody = m[1]; }
        }
      });
    }

    // Tag existing listening items with official Eiken Parts and push new items (G5->25, G4->30, G3->30)
    const P17_EXTRA_LS = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P17_EXTRA_LS) || {};
    ['5', '4', '3'].forEach(g => {
      const ls = app.EIKEN_EXAM_DATA[g] && app.EIKEN_EXAM_DATA[g].listening;
      if (!Array.isArray(ls)) return;
      ls.forEach((item, i) => {
        if (!item.part) item.part = i < 5 ? '第1部：応答' : (i < 10 ? '第2部：会話' : '第3部：パッセージ');
      });
      (P17_EXTRA_LS[g] || []).forEach(ni => {
        if (!ls.some(x => x.id === ni.id)) ls.push(ni);
      });
    });
    const P45_EXTRA_LS = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P45_EXTRA_LS) || {};
    ['5', '4', '3'].forEach(g => {
      const ls = app.EIKEN_EXAM_DATA[g] && app.EIKEN_EXAM_DATA[g].listening;
      if (!Array.isArray(ls)) return;
      (P45_EXTRA_LS[g] || []).forEach(ni => {
        if (!ls.some(x => x.id === ni.id)) ls.push(ni);
      });
    });

    // =========================================================================

    return {
      p9LaunchDiag,
      p9BuildReportTextBase,
      bindPhase9Events,
      bindPhase10Backup,
      renderPronClinicTabBase,
      bindPhase13_14Events,
      p15BumpDailyHistory,
      p15LogFluency,
      p16GetVocabDoneMap,
      p16AllVocabFlat
    };
  }

  function getDiagDraftSummary() {
    try {
      const raw = localStorage.getItem('eigo_flow_placement_diag_draft_v1');
      if (!raw) return null;
      const d = JSON.parse(raw);
      const totalQ = Number(d && d.totalQ) || 12;
      if (d && Array.isArray(d.history) && d.history.length > 0 && d.history.length < totalQ) {
        return { answered: d.history.length, totalQ };
      }
    } catch (_) {}
    return null;
  }

  global.EigoFlowDiagClinic = { create, getDiagDraftSummary };
})(window);
