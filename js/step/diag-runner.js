/* Eigo Flow: Placement Diagnostic Runner module (split from js/app-diag-clinic.js) */
(function (global) {
  'use strict';

  function create(app, deps) {
    const {
      $, el, getLocalDateStr, todayKey, getTodayStr, sfx, saveData, soundAllowed, speakNow, requestSpeak, toast, showView, kmState, kmIsUnitMastered, kmGoalProgress, kmSyllabifyWord, KUMON_UNITS, sanitizeProfile, loadG5VocabDrillItem, selectTargetGrade, startKumonStage, openEikenStage, openKotobaFlow, ekWeakMap, startPlay, updateTodayBestCard, ALL_MISSIONS
    } = app;
    const P9_DIAG_QS = (deps && deps.P9_DIAG_QS) || [];
    const syncP9Welcome = (deps && deps.syncP9Welcome) || (() => {});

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

          const reviewPanel = el('details', { class: 'p87-review-box', open: false },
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
            hidden: true,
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
            flagBtn.hidden = false;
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


    return { readDiagDraft, saveDiagDraft, clearDiagDraft, p9LaunchDiag };
  }

  global.EigoFlowDiagRunner = { create };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
