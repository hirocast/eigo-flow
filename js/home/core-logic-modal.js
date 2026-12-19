// 役割: 文法図鑑・1語エピソード・コア図解・3問理由クイズモーダル（p107OpenCoreLogicModal）を担当する
// 公開する関数: window.EigoFlowCoreLogicModal (create)
// 依存先: window.EIGO_FLOW_CORE_LOGIC, window.EigoFlowCoreModals, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app, deps) {
    const {
      getLocalDateStr, $, el, saveData, soundAllowed, sfx, speakNow, toast, kmState, p104RecordFsrs, p105StartFsrsDueReview, p90ShuffleChoiceItem, p102DetectConnectedSpeech, p102OpenPronLabModal
    } = app;
    const {
      lastQuizAnsSeqByTheme, recordCoreQuizSeen, shuffleCoreQuizSet, pickTodayGrammarCore
    } = deps;

    function p107OpenCoreLogicModal(initialTab, focusId, opts) {
      const CL = window.EIGO_FLOW_CORE_LOGIC;
      if (!CL) { toast('文法イメージデータを読み込み中です'); return; }
      const modalOpts = (opts && typeof opts === 'object') ? opts : {};
      let activeTab = (initialTab === 'prep' || initialTab === 'verb' || initialTab === 'word') ? initialTab : 'grammar';
      const initialFocusWord = (activeTab === 'word' && focusId) ? String(focusId).replace(/^word_/i, '').trim() : '';
      let wordFilter = initialFocusWord;
      let activeQuiz = null, focusSec = null, pausedPr = null;
      let showAllGrammarList = Boolean(modalOpts.showAll);
      let selectedGrammarId = focusId || null;
      let dlg = $('p107CoreLogicDlg');
      if (!dlg) {
        dlg = el('dialog', { id: 'p107CoreLogicDlg', class: 'dlg ef-fullscreen-sheet' });
        document.body.appendChild(dlg);
      }

      const getClearedMap = () => {
        const ks = kmState();
        if (!ks.coreQuizCleared || typeof ks.coreQuizCleared !== 'object') ks.coreQuizCleared = {};
        return ks.coreQuizCleared;
      };
      const getPrMap = () => { const ks = kmState(); return (ks.corePracticeCleared && typeof ks.corePracticeCleared === 'object') ? ks.corePracticeCleared : (ks.corePracticeCleared = {}); };
      const SEC_LBL = { core: '核心イメージ', trap: '丸暗記の罠', why: 'なぜそうなるか', exam: '本番の見抜き方' };

      const getQuizScoresMap = () => {
        const ks = kmState();
        if (!ks.coreQuizScores || typeof ks.coreQuizScores !== 'object') ks.coreQuizScores = {};
        return ks.coreQuizScores;
      };

      const saveCoreQuizResult = (themeId, okCount, totalCount) => {
        if (!themeId || !totalCount) return;
        const sm = getQuizScoresMap();
        const prev = (sm[themeId] && typeof sm[themeId] === 'object') ? sm[themeId] : {};
        sm[themeId] = {
          lastOk: okCount,
          bestOk: Math.max(Number(prev.bestOk || 0), okCount),
          total: totalCount,
          attempts: Number(prev.attempts || 0) + 1,
          lastAt: getLocalDateStr(new Date())
        };
      };

      const speakSample = (enText) => {
        sfx.tap();
        const clean = String(enText || '').split('（')[0].trim();
        if (!clean) return;
        if (soundAllowed()) { speakNow(clean); }
        else { toast('🤫 声なしモード中（右上スピーカーで音声ON）'); }
      };

      const startPrepVerbQuiz = (key, title) => {
        const rawQs = (CL.PREP_VERB_QUIZZES && Array.isArray(CL.PREP_VERB_QUIZZES[key])) ? CL.PREP_VERB_QUIZZES[key] : [];
        if (!rawQs.length) { toast('クイズを準備中です'); return; }
        const items = shuffleCoreQuizSet(rawQs, lastQuizAnsSeqByTheme[key], p90ShuffleChoiceItem);
        lastQuizAnsSeqByTheme[key] = items.map(x => x.ans);
        recordCoreQuizSeen(key, items, getLocalDateStr(new Date()));
        activeQuiz = {
          themeId: key,
          title,
          grade: '3',
          items,
          origTotal: items.length,
          missed: [],
          retryingMissed: false,
          idx: 0,
          ok: 0,
          answered: false,
          chosenIdx: -1,
          qStartMs: Date.now(),
          done: false
        };
        render();
      };

      const startCoreQuiz = (g) => {
        const rawQs = (CL.CORE_QUIZZES && Array.isArray(CL.CORE_QUIZZES[g.id])) ? CL.CORE_QUIZZES[g.id] : [];
        if (!rawQs.length) { toast('このテーマのクイズを準備中です'); return; }
        const items = shuffleCoreQuizSet(rawQs, lastQuizAnsSeqByTheme[g.id], p90ShuffleChoiceItem);
        lastQuizAnsSeqByTheme[g.id] = items.map(x => x.ans);
        recordCoreQuizSeen(g.id, items, getLocalDateStr(new Date()));
        focusSec = null; pausedPr = null;
        activeQuiz = {
          themeId: g.id,
          title: g.title,
          grade: g.grade || '3',
          phase: 'u',
          items,
          origTotal: items.length,
          missed: [],
          retryingMissed: false,
          idx: 0,
          ok: 0,
          answered: false,
          chosenIdx: -1,
          qStartMs: Date.now(),
          done: false
        };
        render();
      };

      const startPrQuiz = (g) => {
        const raw = (CL.CORE_PRACTICE_QUIZZES && CL.CORE_PRACTICE_QUIZZES[g.id]) || [];
        if (!raw.length) return;
        const items = shuffleCoreQuizSet(raw, lastQuizAnsSeqByTheme[g.id + ':p'], p90ShuffleChoiceItem);
        lastQuizAnsSeqByTheme[g.id + ':p'] = items.map(x => x.ans);
        focusSec = null; pausedPr = null;
        activeQuiz = { themeId: g.id, title: g.title, grade: g.grade || '3', phase: 'p', items, origTotal: items.length, missed: [], retryingMissed: false, idx: 0, ok: 0, answered: false, chosenIdx: -1, qStartMs: Date.now(), done: false };
        render();
      };

      const renderQuizView = () => {
        const qz = activeQuiz;
        const wrap = el('div', { style: 'display:flex;flex-direction:column;gap:10px;margin-top:10px;' });
        if (qz.done) {
          const allOk = qz.ok === qz.items.length && (!Array.isArray(qz.missed) || qz.missed.length === 0);
          const totalForLabel = Number(qz.origTotal) || qz.items.length;
          const scoreRec = getQuizScoresMap()[qz.themeId] || null;
          const bestLine = (scoreRec && scoreRec.bestOk > 0)
            ? `（クリア条件：全${totalForLabel}問正解 ／ ベスト：${scoreRec.bestOk}/${totalForLabel}問）`
            : `（クリア条件：全${totalForLabel}問正解）`;
          const goHome = () => {
            sfx.tap();
            activeQuiz = null;
            try { dlg.close(); } catch (_) {}
            try { if (typeof app.renderHome === 'function') app.renderHome(); } catch (_) {}
            try { if (typeof window.renderHome === 'function') window.renderHome(); } catch (_) {}
          };
          const goNextSheet = () => {
            sfx.tap();
            activeQuiz = null;
            try { dlg.close(); } catch (_) {}
            if (typeof window.p116RunNextPrint === 'function') {
              window.p116RunNextPrint();
            } else {
              try { if (typeof app.renderHome === 'function') app.renderHome(); } catch (_) {}
              try { if (typeof window.renderHome === 'function') window.renderHome(); } catch (_) {}
            }
          };
          const retryMissedQuiz = () => {
            sfx.tap();
            const missedQs = (Array.isArray(qz.missed) && qz.missed.length) ? qz.missed.slice() : qz.items.slice();
            activeQuiz = {
              ...qz,
              items: missedQs,
              missed: [],
              retryingMissed: true,
              idx: 0,
              ok: 0,
              answered: false,
              chosenIdx: -1,
              qStartMs: Date.now(),
              done: false
            };
            render();
          };
          const retryQuiz = () => {
            sfx.tap();
            const g = CL.GRAMMAR_CORES.find(x => x.id === qz.themeId);
            if (g) (qz.phase === 'p' ? startPrQuiz : startCoreQuiz)(g); else startPrepVerbQuiz(qz.themeId, qz.title);
            if (activeQuiz) activeQuiz.isRetry = true;
          };
          const reviewGuide = () => {
            sfx.tap();
            activeQuiz = null;
            if (CL.GRAMMAR_CORES.some(x => x.id === qz.themeId)) {
              selectedGrammarId = qz.themeId;
              showAllGrammarList = false;
            }
            render();
          };
          const printNote605 = (allOk && qz._printCounted)
            ? '✅ 今日のプリント +1枚完了（ホームの枚数に反映済み）'
            : (allOk && qz.isRetry ? '🔁 復習完了（再挑戦のため今日の枚数には重複加算しません）' : '');
          const missCnt = Array.isArray(qz.missed) ? qz.missed.length : Math.max(0, qz.items.length - qz.ok);
          wrap.appendChild(
            el('div', {
              style: 'padding:16px;border-radius:14px;text-align:center;background:' + (allOk ? '#ecfdf5;border:1.5px solid #34d399;' : '#fffbeb;border:1.5px solid #fbbf24;')
            },
              el('div', { style: 'font-size:1.15rem;font-weight:900;color:' + (allOk ? '#065f46;' : '#92400e;') },
                allOk
                  ? (qz.phase === 'p' ? '🎉 ①解説 → ②理解確認 → ③実戦確認 すべてクリア！' : (qz.retryingMissed ? '🎉 間違えた問題をすべて解き直し完了！クリア！' : `🎉 ${qz.items.length}/${qz.items.length} 全問正解！理解チェッククリア！`))
                  : `⚡ 結果：${qz.ok} / ${qz.items.length} 問正解（あと${missCnt}問を直してクリアしよう）`
              ),
              el('div', { style: 'font-size:0.74rem;font-weight:800;color:#475569;margin-top:4px;' }, bestLine),
              printNote605 ? el('div', { class: 'p605-print-counted-note', style: 'font-size:0.76rem;font-weight:800;color:#0f766e;margin-top:4px;' }, printNote605) : null,
              el('div', { style: 'font-size:0.78rem;color:#334155;margin-top:6px;line-height:1.5;' },
                allOk
                  ? (qz.phase === 'p' ? `「${qz.title}」を文中で使いこなせました！次のシートへ進もう。` : `「${qz.title}」の②理解確認クリア！仕上げに③実戦確認（文中4択）へ進もう。`)
                  : `まだ未クリアです。間違えた${missCnt}問を解き直してから完了・次のシートへ進みましょう！`
              ),
              el('div', { style: 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;' },
                (allOk && qz.phase !== 'p' && CL.CORE_PRACTICE_QUIZZES && CL.CORE_PRACTICE_QUIZZES[qz.themeId]) ? el('button', { type: 'button', class: 'btn xs p531-btn-pr', 'data-quiz-start-practice': '1', onclick: () => { sfx.tap(); const g = CL.GRAMMAR_CORES.find(x => x.id === qz.themeId); if (g) startPrQuiz(g); } }, `🎯 ③ 実戦確認へ（文中4択 ${CL.CORE_PRACTICE_QUIZZES[qz.themeId].length}問）`) : null,
                allOk
                  ? el('button', {
                      type: 'button', class: 'btn xs',
                      'data-quiz-primary-cta': 'next',
                      style: 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;min-height:44px;padding:0 16px;',
                      onclick: goNextSheet
                    }, '▶ 次のシートへ（次のおすすめへすすむ）')
                  : el('button', {
                      type: 'button', class: 'btn xs',
                      'data-quiz-primary-cta': 'retry-missed',
                      'data-quiz-retry-missed': '1',
                      style: 'background:#d97706;color:#fff;border-color:#d97706;font-weight:900;min-height:44px;padding:0 16px;',
                      onclick: retryMissedQuiz
                    }, `🔁 間違えた${missCnt}問を解き直してクリアする`),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  'data-quiz-retry-btn': '1',
                  style: 'min-height:44px;',
                  onclick: retryQuiz
                }, `🔁 最初から全${totalForLabel}問に挑戦`),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  'data-quiz-review-btn': '1',
                  style: 'min-height:44px;font-weight:800;',
                  onclick: reviewGuide
                }, allOk ? '← 文法イメージ図鑑に戻る' : '📖 説明を読み直す'),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  'data-quiz-secondary-home': '1',
                  style: 'min-height:44px;',
                  onclick: goHome
                }, '🏠 ホームへ戻る')
              )
            )
          );
          return wrap;
        }

        const cur = qz.items[qz.idx];
        wrap.appendChild(
          el('div', { style: 'padding:12px 14px;border-radius:14px;background:#f8fafc;border:1.5px solid #c7d2fe;' },
            el('div', { class: 'between', style: 'margin-bottom:6px;gap:8px;' },
              el('span', { style: 'font-size:0.74rem;font-weight:900;color:#4338ca;' }, (qz.phase === 'p' ? `🎯 ③ 実戦確認（文中4択）：${qz.title}` : `⚡ 即3問・理由確認クイズ：${qz.title}`)),
              el('span', { style: 'font-size:0.72rem;font-weight:800;color:#475569;' }, `Q${qz.idx + 1} / ${qz.items.length}`)
            ),
            el('div', { style: 'font-weight:900;font-size:0.88rem;color:#0f172a;line-height:1.55;margin-bottom:10px;white-space:pre-line;' }, cur.q),
            el('div', { style: 'display:flex;flex-direction:column;gap:7px;' },
              ...cur.opts.map((opt, oi) => {
                const cls = 'p531-opt-base' + (qz.answered ? (oi === cur.ans ? ' p531-opt-ok' : (oi === qz.chosenIdx ? ' p531-opt-ng' : ' p531-opt-dim')) : '');
                return el('button', {
                  type: 'button',
                  disabled: qz.answered,
                  class: cls,
                  onclick: () => {
                    if (qz.answered) return;
                    const isOk = oi === cur.ans;
                    qz.answered = true;
                    qz.chosenIdx = oi;
                    if (isOk) {
                      qz.ok++;
                      sfx.ok();
                    } else {
                      if (!Array.isArray(qz.missed)) qz.missed = [];
                      if (qz.missed.indexOf(cur) === -1) qz.missed.push(cur);
                      sfx.ng();
                    }
                    const elapsed = Date.now() - (qz.qStartMs || Date.now());
                    if (typeof p104RecordFsrs === 'function') {
                      p104RecordFsrs(`cl:${qz.themeId}:${qz.idx}`, isOk, elapsed, 12000, {
                        domain: 'core_logic',
                        grade: qz.grade,
                        label: `${qz.title} Q${qz.idx + 1}`,
                        understandingOnly: true,
                        countsForMastery: false
                      });
                    }
                    saveData();
                    render();
                  }
                }, `${oi + 1}. ${opt}`);
              })
            ),
            qz.answered
              ? el('div', { style: 'margin-top:10px;padding:9px 11px;border-radius:10px;background:#eef2ff;border-left:4px solid #4f46e5;font-size:0.78rem;color:#1e1b4b;line-height:1.5;' },
                  el('div', { style: 'font-weight:900;margin-bottom:3px;color:' + (qz.chosenIdx === cur.ans ? '#047857;' : '#be123c;') },
                    qz.chosenIdx === cur.ans ? '⭕ 正解！核心イメージが掴めています！' : '❌ おしい！ここが丸暗記ゼロの納得ポイント：'
                  ),
                  el('div', null, `💡 ${cur.why}`),
                  el('div', { class: 'p531-post-row' },
                    (qz.chosenIdx !== cur.ans && CL.GRAMMAR_CORES.some(x => x.id === qz.themeId)) ? el('button', { type: 'button', class: 'btn xs soft p531-jump', 'data-quiz-jump-section': cur.guideSection || 'core', onclick: () => { sfx.tap(); focusSec = cur.guideSection || 'core'; pausedPr = qz; activeQuiz = null; selectedGrammarId = qz.themeId; showAllGrammarList = false; render(); } }, `📖 解説の「${SEC_LBL[cur.guideSection || 'core']}」へ戻る`) : el('span'),
                    el('button', {
                      type: 'button', class: 'btn xs',
                      style: 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;',
                      onclick: () => {
                        sfx.tap();
                        if (qz.idx + 1 < qz.items.length) {
                          qz.idx++;
                          qz.answered = false;
                          qz.chosenIdx = -1;
                          qz.qStartMs = Date.now();
                        } else {
                          qz.done = true;
                          const clearedRound = qz.ok === qz.items.length && (!Array.isArray(qz.missed) || qz.missed.length === 0);
                          if (qz.phase === 'p') {
                            if (clearedRound) { getPrMap()[qz.themeId] = getLocalDateStr(new Date()); sfx.ok(); }
                          } else {
                            if (!qz.retryingMissed) saveCoreQuizResult(qz.themeId, qz.ok, qz.items.length);
                            if (clearedRound) {
                              const origTot = Number(qz.origTotal) || qz.items.length;
                              if (qz.retryingMissed) saveCoreQuizResult(qz.themeId, origTot, origTot);
                              getClearedMap()[qz.themeId] = getLocalDateStr(new Date());
                              sfx.ok();
                              if (!qz.isRetry && !qz._printCounted && typeof window.__eigoFlowRecordDailyPrintDone === 'function') {
                                qz._printCounted = true;
                                try { window.__eigoFlowRecordDailyPrintDone(); } catch (_) {}
                              }
                            }
                          }
                          saveData();
                        }
                        render();
                      }
                    }, qz.idx + 1 < qz.items.length ? '次の問題へ →' : '結果を見る →')
                  )
                )
              : null
          )
        );
        wrap.appendChild(
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;' },
            el('button', {
              type: 'button', class: 'btn xs soft',
              'data-quiz-back-guide': '1',
              style: 'min-height:44px;',
              onclick: () => {
                sfx.tap();
                activeQuiz = null;
                if (CL.GRAMMAR_CORES.some(x => x.id === qz.themeId)) {
                  selectedGrammarId = qz.themeId;
                  showAllGrammarList = false;
                }
                render();
              }
            }, '📖 説明を読み直す'),
            el('span', { style: 'font-size:0.72rem;color:#64748b;font-weight:700;' }, `クリア条件：全${qz.items.length}問正解`)
          )
        );
        return wrap;
      };

      const render = () => {
        const clearedMap = getClearedMap();
        const clearedCnt = CL.GRAMMAR_CORES.filter(g => clearedMap[g.id]).length;
        const tabs = [
          { id: 'grammar', label: `🧠 文法コア (${CL.GRAMMAR_CORES.length})` },
          { id: 'prep', label: `🧭 前置詞SVG (${CL.PREPOSITION_CORES.length})` },
          { id: 'verb', label: `🦸 10大動詞キャラ (${CL.VERB_CHARACTERS.length})` },
          { id: 'word', label: `📖 単語エピソード (${(CL.WORD_EPISODES || []).length})` }
        ];
        const tabBar = el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 12px;' },
          ...tabs.map(t => el('button', {
            type: 'button',
            class: 'btn xs' + (activeTab === t.id ? '' : ' soft'),
            style: activeTab === t.id
              ? 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;'
              : 'background:#f8fafc;color:#334155;border-color:#cbd5e1;font-weight:700;',
            onclick: () => { sfx.tap(); activeQuiz = null; activeTab = t.id; render(); }
          }, t.label))
        );

        const body = el('div', { style: 'display:flex;flex-direction:column;gap:12px;' });
        let focusedCard = null;

        if (activeQuiz) {
          body.appendChild(renderQuizView());
        } else if (activeTab === 'grammar') {
          const picked = pickTodayGrammarCore(CL, clearedMap, modalOpts);
          const scoresMap = getQuizScoresMap();
          const singleTarget = (selectedGrammarId && CL.GRAMMAR_CORES.find(x => x.id === selectedGrammarId)) || picked.item;
          const formatStatusLabel = (g, isCleared, qTotal) => {
            const sr = scoresMap[g.id];
            if (isCleared) return (sr && sr.bestOk) ? `✅ クリア済み（${sr.bestOk}/${sr.total || qTotal}）` : '✅ クリア済み';
            if (sr && typeof sr.lastOk === 'number') {
              const tot = sr.total || qTotal;
              const bestPart = (sr.bestOk > sr.lastOk) ? `・ベスト ${sr.bestOk}/${tot}` : '';
              return `📝 前回 ${sr.lastOk}/${tot}問${bestPart}（全問正解でクリア）`;
            }
            return `⚡ ${qTotal}問クイズ未挑戦（全問正解でクリア）`;
          };

          if (!showAllGrammarList && singleTarget) {
            const srToday = scoresMap[singleTarget.id];
            const todayCleared = !!clearedMap[singleTarget.id];
            const qTotToday = (CL.CORE_QUIZZES && Array.isArray(CL.CORE_QUIZZES[singleTarget.id])) ? CL.CORE_QUIZZES[singleTarget.id].length : 3;
            const prefCat516 = String((modalOpts && modalOpts.preferredCategory) || '').trim();
            const titleHasPref516 = !prefCat516 || String(singleTarget.title || '').includes(prefCat516);
            const reasonLine = (!todayCleared && srToday && typeof srToday.lastOk === 'number')
              ? `「${singleTarget.title}」前回 ${srToday.lastOk}/${srToday.total || qTotToday}問（あと${Math.max(1, (srToday.total || qTotToday) - srToday.lastOk)}問正解でクリア）`
              : (!titleHasPref516
                ? `「${singleTarget.title}」から土台を固めよう（まずは基本の文の組み立てを押さえると応用がラクになります）`
                : (picked.reason || ('「' + singleTarget.title + '」を確認しよう')));
            body.appendChild(
              el('div', {
                id: 'p154TodayGrammarReason',
                style: 'padding:9px 12px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;font-size:0.8rem;font-weight:800;color:#312e81;line-height:1.45;'
              }, '🎯 今日の文法：' + reasonLine)
            );
          } else if (showAllGrammarList) {
            body.appendChild(
              el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;' },
                el('span', { style: 'font-size:0.76rem;font-weight:800;color:#475569;' }, '📋 全' + CL.GRAMMAR_CORES.length + '項目一覧（タップで説明を開く）'),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  style: 'min-height:44px;',
                  onclick: () => { sfx.tap(); showAllGrammarList = false; render(); }
                }, '← 今日の文法1項目に戻る')
              )
            );
            const todayId = picked.item ? picked.item.id : null;
            const ordered = todayId
              ? [picked.item, ...CL.GRAMMAR_CORES.filter(x => x.id !== todayId)]
              : CL.GRAMMAR_CORES.slice();
            const listWrap = el('div', { id: 'p241GrammarCompactList', style: 'display:flex;flex-direction:column;gap:6px;' });
            ordered.forEach(g => {
              const isCleared = !!clearedMap[g.id];
              const isToday = todayId && g.id === todayId;
              const qTotal = (CL.CORE_QUIZZES && Array.isArray(CL.CORE_QUIZZES[g.id])) ? CL.CORE_QUIZZES[g.id].length : 3;
              const sr = scoresMap[g.id];
              const shortStatus = isCleared
                ? '✅ クリア済み'
                : (sr && typeof sr.lastOk === 'number' ? `📝 前回 ${sr.lastOk}/${sr.total || qTotal}` : '未挑戦');
              listWrap.appendChild(
                el('button', {
                  type: 'button',
                  'data-grammar-list-id': g.id,
                  style: 'text-align:left;width:100%;min-height:44px;padding:9px 12px;border-radius:10px;background:' + (isToday ? '#eef2ff' : '#fff') + ';border:1.5px solid ' + (isToday ? '#818cf8' : (isCleared ? '#86efac' : '#cbd5e1')) + ';cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;',
                  onclick: () => { sfx.tap(); selectedGrammarId = g.id; showAllGrammarList = false; render(); }
                },
                  el('span', { style: 'font-size:0.82rem;font-weight:800;color:#1e1b4b;' }, (isToday ? '🎯 今日：' : '') + g.title),
                  el('span', { style: 'display:flex;gap:5px;align-items:center;' },
                    el('span', { style: 'font-size:0.68rem;font-weight:800;padding:2px 7px;border-radius:99px;background:#e0e7ff;color:#3730a3;' }, `英検${g.grade}級`),
                    el('span', {
                      style: isCleared
                        ? 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#dcfce7;color:#166534;'
                        : 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#fef3c7;color:#92400e;'
                    }, shortStatus)
                  )
                )
              );
            });
            body.appendChild(listWrap);
          }
          const itemsToRender = (!showAllGrammarList && singleTarget) ? [singleTarget] : [];
          itemsToRender.forEach(g => {
            const isFocus = focusId && focusId === g.id;
            const isCleared = !!clearedMap[g.id];
            const qList = (CL.CORE_QUIZZES && Array.isArray(CL.CORE_QUIZZES[g.id])) ? CL.CORE_QUIZZES[g.id] : [];
            const hasQuiz = qList.length > 0;
            const qTotal = qList.length || 3;
            const sr = scoresMap[g.id];
            const svgBox = el('div', { style: 'margin:8px 0;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:6px;overflow:hidden;' });
            svgBox.innerHTML = g.svg || '';
            const card = el('div', {
              style: 'padding:12px 14px;border-radius:14px;background:#f8fafc;border:1.5px solid ' + (isFocus ? '#f59e0b' : (isCleared ? '#86efac' : '#e2e8f0')) + ';' + (isFocus ? 'box-shadow:0 0 0 3px rgba(245,158,11,0.22);' : '')
            },
              el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;' },
                el('div', { style: 'font-weight:900;font-size:0.92rem;color:#1e1b4b;' }, g.title),
                el('div', { style: 'display:flex;gap:5px;align-items:center;flex-wrap:wrap;' },
                  el('span', { style: 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#e0e7ff;color:#3730a3;' }, `英検${g.grade}級`),
                  hasQuiz
                    ? el('span', {
                        'data-grammar-quiz-status': g.id,
                        style: isCleared
                          ? 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#dcfce7;color:#166534;'
                          : 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#fef3c7;color:#92400e;'
                      }, formatStatusLabel(g, isCleared, qTotal))
                    : null
                )
              ),
              el('div', { class: 'p531-steps' }, el('span', { class: 'p531-step on' }, '① 解説'), '→', el('span', { class: 'p531-step' + (isCleared ? ' done' : '') }, isCleared ? '✅ ② 理解確認' : '② 理解確認'), '→', el('span', { class: 'p531-step' + (getPrMap()[g.id] ? ' done' : '') }, getPrMap()[g.id] ? '✅ ③ 実戦確認' : '③ 実戦確認（文中4択）')),
              (pausedPr && pausedPr.themeId === g.id) ? el('div', { class: 'between p531-resume' }, el('span', null, `📖 「${SEC_LBL[focusSec || 'core']}」を確認しよう`), el('button', { type: 'button', class: 'btn xs p531-btn-pr', 'data-resume-practice-btn': '1', onclick: () => { sfx.tap(); activeQuiz = pausedPr; pausedPr = null; focusSec = null; render(); } }, '▶ クイズに戻る')) : null,
              el('div', { 'data-guide-section': 'core', class: 'p531-box-core' + (focusSec === 'core' ? ' p531-hl' : '') }, `🎯 核心イメージ：${g.core}`),
              svgBox,
              el('div', { style: 'display:flex;flex-direction:column;gap:5px;font-size:0.76rem;line-height:1.5;' },
                el('div', { 'data-guide-section': 'trap', class: 'p531-box-trap' + (focusSec === 'trap' ? ' p531-hl' : '') }, `❌ 丸暗記の罠：${g.trap}`),
                el('div', { 'data-guide-section': 'why', class: 'p531-box-why' + (focusSec === 'why' ? ' p531-hl' : '') }, `💡 なぜそうなるか：${g.why}`),
                el('div', { 'data-guide-section': 'exam', class: 'p531-box-exam' + (focusSec === 'exam' ? ' p531-hl' : '') }, `🎯 本番の見抜き方：${g.examTip}`)
              ),
              el('div', { style: 'margin-top:8px;display:flex;flex-direction:column;gap:5px;' },
                ...(g.branches || []).map(b => el('button', {
                  type: 'button',
                  style: 'text-align:left;padding:7px 10px;border-radius:8px;background:#ffffff;border:1px solid #cbd5e1;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;',
                  onclick: () => speakSample(b.en)
                },
                  el('div', null,
                    el('span', { style: 'display:inline-block;font-size:0.66rem;font-weight:800;padding:1px 6px;border-radius:6px;background:#dbeafe;color:#1e40af;margin-right:6px;' }, b.tag),
                    el('span', { style: 'font-size:0.78rem;font-weight:800;color:#0f172a;' }, b.en),
                    el('div', { style: 'font-size:0.71rem;color:#475569;margin-top:2px;' }, b.ja)
                  ),
                  el('span', { style: 'font-size:0.82rem;flex-shrink:0;' }, soundAllowed() ? '🔊' : '🤫')
                ))
              ),
              hasQuiz
                ? el('div', { style: 'margin-top:9px;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;' },
                    (CL.CORE_PRACTICE_QUIZZES && CL.CORE_PRACTICE_QUIZZES[g.id]) ? el('button', { type: 'button', class: 'btn xs p531-btn-pr' + (getPrMap()[g.id] ? ' done' : (isCleared ? '' : ' sub')), 'data-grammar-practice-btn': g.id, onclick: () => { sfx.tap(); startPrQuiz(g); } }, getPrMap()[g.id] ? '✅ ③ 実戦確認クリア済み' : `🎯 ③ 実戦確認（文中4択 ${CL.CORE_PRACTICE_QUIZZES[g.id].length}問）`) : null,
                    el('button', {
                      type: 'button', class: 'btn xs',
                      style: isCleared
                        ? 'background:#f0fdf4;color:#166534;border-color:#86efac;font-weight:800;min-height:44px;'
                        : 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;min-height:44px;',
                      onclick: () => { sfx.tap(); startCoreQuiz(g); }
                    }, isCleared
                      ? `🔁 もう1回${qTotal}問クイズ（復習）`
                      : (sr && typeof sr.lastOk === 'number'
                        ? `🔁 もう1回${qTotal}問に挑戦（前回 ${sr.lastOk}/${sr.total || qTotal}）`
                        : `⚡ 即${qTotal}問・理解チェック（全問正解でクリア）`))
                  )
                : null
            );
            if (isFocus) focusedCard = card;
            body.appendChild(card);
          });
          if (!showAllGrammarList && CL.GRAMMAR_CORES.length > 1) {
            body.appendChild(
              el('div', { style: 'display:flex;justify-content:center;margin-top:2px;' },
                el('button', {
                  type: 'button', id: 'btnShowAllGrammarCores', class: 'btn xs soft',
                  style: 'min-height:44px;padding:0 14px;',
                  onclick: () => { sfx.tap(); showAllGrammarList = true; render(); }
                }, '📋 ほかの文法一覧を見る（全' + CL.GRAMMAR_CORES.length + '項目）')
              )
            );
          }
        } else if (activeTab === 'prep') {
          const pCleared = !!clearedMap.prep_core;
          body.appendChild(
            el('div', { class: 'between', style: 'padding:8px 11px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;gap:8px;flex-wrap:wrap;' },
              el('span', { style: 'font-size:0.76rem;font-weight:800;color:#312e81;' }, pCleared ? '✅ 前置詞コア6問クイズ クリア済み！' : '⚡ 前置詞12語の核イメージを6問クイズで即定着'),
              el('button', {
                type: 'button', class: 'btn xs',
                style: 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;',
                onclick: () => { sfx.tap(); startPrepVerbQuiz('prep_core', '前置詞イメージ6問'); }
              }, pCleared ? '🔁 もう1回6問クイズ' : '⚡ 前置詞コア6問クイズ')
            )
          );
          const grid = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:10px;' });
          CL.PREPOSITION_CORES.forEach(p => {
            const isFocus = focusId && focusId.toLowerCase() === p.p.toLowerCase();
            const svgBox = el('div', { style: 'margin:6px 0;background:#ffffff;border:1px solid #e2e8f0;border-radius:9px;padding:4px;' });
            svgBox.innerHTML = p.svg || '';
            const card = el('div', {
              style: 'padding:10px 12px;border-radius:12px;background:#f8fafc;border:1.5px solid ' + (isFocus ? '#f59e0b' : '#e2e8f0') + ';' + (isFocus ? 'box-shadow:0 0 0 3px rgba(245,158,11,0.22);' : '')
            },
              el('div', { class: 'between', style: 'gap:6px;' },
                el('span', { style: 'font-weight:900;font-size:0.95rem;color:#0f172a;' }, p.p),
                el('span', { style: 'font-size:0.72rem;font-weight:800;color:#4338ca;background:#eef2ff;padding:2px 7px;border-radius:99px;' }, p.core)
              ),
              svgBox,
              el('div', { style: 'font-size:0.73rem;color:#334155;line-height:1.45;margin-bottom:6px;' }, `💡 ${p.why}`),
              el('div', { style: 'display:flex;flex-direction:column;gap:4px;' },
                ...(p.uses || []).map(u => el('button', {
                  type: 'button',
                  style: 'text-align:left;padding:5px 8px;border-radius:7px;background:#fff;border:1px solid #cbd5e1;font-size:0.72rem;color:#0f172a;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px;',
                  onclick: () => speakSample(u)
                },
                  el('span', null, u),
                  el('span', { style: 'font-size:0.75rem;flex-shrink:0;' }, soundAllowed() ? '🔊' : '🤫')
                ))
              )
            );
            if (isFocus) focusedCard = card;
            grid.appendChild(card);
          });
          body.appendChild(grid);
        } else if (activeTab === 'word') {
          const allEps = Array.isArray(CL.WORD_EPISODES) ? CL.WORD_EPISODES : [];
          const targetWordLow = (initialFocusWord || '').toLowerCase();
          const resultsHost = el('div', { class: 'p610-word-results-host' });
          let isComposing = false;
          const clearBtn = el('button', {
            type: 'button',
            class: 'btn xs soft p574-clear-word-filter',
            style: 'flex-shrink:0;min-height:44px;padding:6px 10px;font-weight:800;',
            hidden: !wordFilter.trim(),
            onclick: () => {
              sfx.tap();
              wordFilter = '';
              searchInput.value = '';
              clearBtn.hidden = true;
              renderWordResults();
              try { searchInput.focus(); } catch (_) {}
            }
          }, 'すべて表示');
          const renderWordResults = () => {
            resultsHost.replaceChildren();
            const qLow = wordFilter.trim().toLowerCase();
            const filteredRaw = qLow
              ? allEps.filter(ep => ep.w.toLowerCase().includes(qLow) || ep.ja.includes(qLow) || ep.root.includes(qLow) || ep.memoryHook.includes(qLow))
              : allEps;
            const sortKey = qLow || targetWordLow;
            const filtered = sortKey
              ? filteredRaw.slice().sort((a, b) => {
                  const aLow = a.w.toLowerCase();
                  const bLow = b.w.toLowerCase();
                  const aRank = aLow === sortKey ? 0 : (aLow.startsWith(sortKey) ? 1 : 2);
                  const bRank = bLow === sortKey ? 0 : (bLow.startsWith(sortKey) ? 1 : 2);
                  return aRank - bRank;
                })
              : filteredRaw;
            clearBtn.hidden = !wordFilter.trim();
            if (!filtered.length) {
              resultsHost.appendChild(el('div', { style: 'padding:14px;text-align:center;color:#64748b;font-size:0.8rem;' }, '該当する単語エピソードが見つかりませんでした'));
              return;
            }
            const grid = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:10px;' });
            filtered.forEach(ep => {
              const epLow = ep.w.toLowerCase();
              const isFocus = Boolean(targetWordLow && epLow === targetWordLow);
              const card = el('div', {
                'data-word': ep.w,
                class: isFocus ? 'p574-word-focused' : '',
                style: 'padding:10px 12px;border-radius:12px;background:#f8fafc;border:1.5px solid ' + (isFocus ? '#f59e0b' : '#e2e8f0') + ';' + (isFocus ? 'box-shadow:0 0 0 3px rgba(245,158,11,0.22);' : '')
              },
                el('div', { class: 'between', style: 'gap:6px;' },
                  el('button', {
                    type: 'button',
                    style: 'background:none;border:none;padding:0;font-weight:900;font-size:0.94rem;color:#0f172a;cursor:pointer;',
                    onclick: () => speakSample(ep.w)
                  }, `${ep.w} ${soundAllowed() ? '🔊' : '🤫'}`),
                  el('span', { style: 'font-size:0.72rem;font-weight:800;color:#166534;background:#dcfce7;padding:2px 8px;border-radius:99px;' }, ep.ja)
                ),
                el('div', { style: 'margin-top:5px;padding:5px 8px;border-radius:8px;background:#ecfdf5;border-left:3px solid #10b981;font-size:0.73rem;font-weight:800;color:#065f46;line-height:1.4;' }, `🧩 ${ep.root}`),
                el('div', { style: 'margin-top:4px;font-size:0.72rem;color:#334155;line-height:1.45;' }, `💡 ${ep.memoryHook}`),
                el('div', { style: 'margin-top:6px;display:flex;flex-direction:column;gap:4px;' },
                  ...(ep.collocations || []).map(c => el('button', {
                    type: 'button',
                    style: 'text-align:left;padding:5px 8px;border-radius:7px;background:#fff;border:1px solid #cbd5e1;font-size:0.72rem;color:#0f172a;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px;',
                    onclick: () => speakSample(c.en)
                  },
                    el('span', null, `🤝 ${c.en}（${c.ja}）`),
                    el('span', { style: 'font-size:0.74rem;flex-shrink:0;' }, soundAllowed() ? '🔊' : '🤫')
                  ))
                )
              );
              if (isFocus) focusedCard = card;
              grid.appendChild(card);
            });
            resultsHost.appendChild(grid);
          };
          const searchInput = el('input', {
            type: 'search',
            class: 'p610-word-search-input',
            value: wordFilter,
            placeholder: '🔍 単語・日本語・語源で絞り込み（例: borrow / 環境）',
            style: 'flex:1;min-width:0;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:0.8rem;min-height:44px;',
            oncompositionstart: () => { isComposing = true; },
            oncompositionend: (ev) => {
              isComposing = false;
              wordFilter = ev.target.value;
              renderWordResults();
            },
            oninput: (ev) => {
              wordFilter = ev.target.value;
              if (isComposing || ev.isComposing) return;
              renderWordResults();
            }
          });
          const searchRow = el('div', { style: 'display:flex;gap:6px;align-items:center;' }, searchInput, clearBtn);
          body.appendChild(searchRow);
          body.appendChild(resultsHost);
          renderWordResults();
        } else {
          const vCleared = !!clearedMap.verb_core;
          body.appendChild(
            el('div', { class: 'between', style: 'padding:8px 11px;border-radius:10px;background:#ecfdf5;border:1px solid #86efac;gap:8px;flex-wrap:wrap;' },
              el('span', { style: 'font-size:0.76rem;font-weight:800;color:#065f46;' }, vCleared ? '✅ 10大動詞キャラ6問クイズ クリア済み！' : '⚡ 10大動詞キャラの核を6問クイズで即定着'),
              el('button', {
                type: 'button', class: 'btn xs',
                style: 'background:#059669;color:#fff;border-color:#059669;font-weight:800;',
                onclick: () => { sfx.tap(); startPrepVerbQuiz('verb_core', '10大動詞キャラ6問'); }
              }, vCleared ? '🔁 もう1回6問クイズ' : '⚡ 10大動詞キャラ6問クイズ')
            )
          );
          CL.VERB_CHARACTERS.forEach(v => {
            const isFocus = focusId && focusId.toLowerCase() === v.v.toLowerCase();
            const card = el('div', {
              style: 'padding:12px 14px;border-radius:14px;background:#f8fafc;border:1.5px solid ' + (isFocus ? '#f59e0b' : '#e2e8f0') + ';' + (isFocus ? 'box-shadow:0 0 0 3px rgba(245,158,11,0.22);' : '')
            },
              el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' },
                el('span', { style: 'font-weight:900;font-size:1rem;padding:2px 10px;border-radius:8px;background:#0f172a;color:#fff;letter-spacing:0.03em;' }, v.v.toUpperCase()),
                el('span', { style: 'font-weight:800;font-size:0.84rem;color:#1e293b;' }, v.charName)
              ),
              el('div', { style: 'margin-top:6px;padding:6px 10px;border-radius:8px;background:#ecfdf5;border-left:4px solid #10b981;font-size:0.78rem;font-weight:800;color:#065f46;' }, `コア：${v.core}`),
              el('div', { style: 'margin-top:5px;font-size:0.74rem;color:#334155;line-height:1.45;' }, `💡 ${v.why}`),
              el('div', { style: 'margin-top:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px;' },
                ...(v.phrasals || []).map(ph => el('button', {
                  type: 'button',
                  style: 'text-align:left;padding:7px 9px;border-radius:8px;background:#fff;border:1px solid #cbd5e1;cursor:pointer;',
                  onclick: () => speakSample(ph.en)
                },
                  el('div', { class: 'between', style: 'gap:6px;' },
                    el('span', { style: 'font-weight:900;font-size:0.78rem;color:#0f172a;' }, ph.en),
                    el('span', { style: 'font-size:0.75rem;' }, soundAllowed() ? '🔊' : '🤫')
                  ),
                  el('div', { style: 'font-size:0.72rem;font-weight:700;color:#4338ca;margin-top:1px;' }, ph.ja),
                  el('div', { style: 'font-size:0.69rem;color:#64748b;margin-top:2px;' }, `→ ${ph.logic}`)
                ))
              )
            );
            if (isFocus) focusedCard = card;
            body.appendChild(card);
          });
        }

        dlg.innerHTML = '';
        dlg.appendChild(
          el('div', null,
            el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;' },
              el('div', { style: 'font-weight:900;font-size:0.98rem;color:#1e1b4b;' }, '🧠 文法イメージ図鑑（丸暗記ゼロ）'),
              el('div', { style: 'display:flex;align-items:center;gap:6px;' },
                el('span', { style: 'font-size:0.7rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#dcfce7;color:#166534;' }, `🏆 神授業 ${clearedCnt}/${CL.GRAMMAR_CORES.length}`),
                el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: () => { sfx.tap(); dlg.close(); } }, '✕ とじる')
              )
            ),
            el('div', { style: 'font-size:0.73rem;color:#475569;margin-top:4px;line-height:1.45;' }, '「丸暗記の罠 → なぜそうなるか → 本番の見抜き方 → 即3問クイズ」で1つの核から全部つなげて定着。例文タップで音声再生できます。'),
            tabBar,
            body,
            el('div', { style: 'margin-top:12px;text-align:right;' },
              el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: () => { sfx.tap(); dlg.close(); } }, '✕ とじる')
            )
          )
        );
        lastFocusedCard = focusedCard;
        if (dlg.open && !activeQuiz) scrollToFocusedCard();
      };

      let lastFocusedCard = null;
      const scrollToFocusedCard = () => {
        const runScroll = () => {
          try { dlg.scrollTop = 0; } catch (_) {}
          if (lastFocusedCard && typeof lastFocusedCard.scrollIntoView === 'function') {
            try { lastFocusedCard.scrollIntoView({ behavior: 'auto', block: 'start' }); } catch (_) {}
          }
        };
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => requestAnimationFrame(runScroll));
        } else if (typeof setTimeout === 'function') {
          setTimeout(runScroll, 30);
        } else {
          runScroll();
        }
      };

      render();
      if (!dlg.open) dlg.showModal();
      if (!activeQuiz) scrollToFocusedCard();
    }

    return { p107OpenCoreLogicModal };
  }

  global.EigoFlowCoreLogicModal = { create };
})(typeof window !== 'undefined' ? window : globalThis);
