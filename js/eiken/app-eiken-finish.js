// 役割: 英検セッション終了時の結果集計・リザルト描画および英検UIイベントバインドを担当する
// 公開する関数: window.EigoFlowEikenFinish (create)
// 依存先: window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      getLocalDateStr, $, el, saveData, sfx, soundAllowed, speakNow, speakDialogue, toast, showView,
      renderHome, kmState, kmGetCurrentGrade, p116GetDailyPrintStats, p116RecordDailyPrintDone,
      p116BuildPrintStackBar, p116EvaluateKumonGrade, p116QueueRepeatSet, stopEikenTimer, ekPassedMap,
      startEikenGlobalWeakDrill, p68StartMasteryGapScan, p90ShuffleChoiceQueue, p101StopOverlap,
      p101PlayOverlapSequence, k13RecordReadingAction, k13EvaluateReadingClear, k13BuildStepBadgeRow,
      p99BuildEPencilPanel, openEikenStage, p67LaunchConfetti, p67ComputeGrowthStats, p65IsDraftAnswered,
      p65OpenMockReviewModal, p92BuildReadingBridgePanel, nsSpeakSlow, p20BuildWrongExplain, p41ScoreOfficial16
    } = app;

    function finishEikenSessionBase() {
      stopEikenTimer();
      if (app.EK) app.EK._p636Finished = true;
      if (app.EK && app.EK.kind === 'mock' && typeof window._p619ClearPausedMock === 'function') window._p619ClearPausedMock();
      if (window._p259) window._p259.clearPartResume();
      if (typeof window !== 'undefined' && typeof window.eigoFlowClearEkStickyBar === 'function') window.eigoFlowClearEkStickyBar();
      $('ekStageWrap').hidden = true;
      if ($('ekNextStickyBar')) $('ekNextStickyBar').hidden = true;
      $('ekResultWrap').hidden = false;
      const total = app.EK._p97BaseTotal || app.EK.queue.length;
      const scriptAssisted748 = Math.min(app.EK.ok, Number(app.EK._p617ScriptAssistedOk) || 0);
      const evalTotal748 = Math.max(0, total - scriptAssisted748);
      const evalOk748 = Math.max(0, app.EK.ok - scriptAssisted748);
      const score = scriptAssisted748 > 0
        ? (evalTotal748 > 0 ? Math.round((evalOk748 / evalTotal748) * 100) : 0)
        : (total > 0 ? Math.round((app.EK.ok / total) * 100) : 0);
      const p97UniqMiss = new Set((app.EK.missed || []).map(x => x.id)).size;
      const p97FixedCnt = app.EK._p97FixedIds ? Object.keys(app.EK._p97FixedIds).length : 0;
      const p97AllFixed = p97UniqMiss > 0 && p97FixedCnt >= p97UniqMiss;
      const isPerfect = scriptAssisted748 === 0 && ((score === 100 && app.EK.missed.length === 0) || p97AllFixed);
      const displayScore = (scriptAssisted748 === 0 && p97AllFixed) ? 100 : score;
      const hero = $('ekResHero');
      hero.classList.toggle('win', displayScore >= 60);
      $('ekResScore').textContent = scriptAssisted748 > 0
        ? (evalTotal748 > 0
            ? `${evalOk748} / ${evalTotal748} 問正解（全${total}問中・＋スクリプト参考 ${scriptAssisted748}問）`
            : `全${total}問（スクリプト参考 ${scriptAssisted748}問・聞き取り集計対象外）`)
        : ((p97AllFixed || isPerfect) ? '100点！' : `${app.EK.ok} / ${total} 問正解`);
      $('ekResScore').classList.toggle('perfect', isPerfect);

      const isRo743 = typeof window !== 'undefined' && Boolean(window.__EIGO_FLOW_READONLY__);
      if (isRo743 && $('ekPrintNumBadge')) $('ekPrintNumBadge').hidden = true;
      const isSilentSession = !!(app.DATA && app.DATA.settings && (app.DATA.settings.silentMode || !app.DATA.settings.sound));
      try {
        const ksLog = kmState();
        const todayS = getLocalDateStr(new Date());
        if (!Array.isArray(ksLog.audioModeSessions)) ksLog.audioModeSessions = [];
        const prevSameList = ksLog.audioModeSessions.filter(x => x && String(x.grade) === String(app.EK.grade) && x.part === (app.EK.partKey || app.EK.kind));
        const prevSameScore = prevSameList.length ? prevSameList[prevSameList.length - 1].score : null;
        const prevSameBest = prevSameList.length ? Math.max(...prevSameList.map(x => Number(x.score) || 0)) : null;
        app.EK._p67Growth = {
          prevScore: prevSameScore,
          diff: prevSameScore !== null ? (score - prevSameScore) : null,
          isNewBest: prevSameBest !== null && score > prevSameBest,
          conquered: app.EK.conqueredThisRun || 0
        };
        if (!isRo743) {
          ksLog.audioModeSessions.push({
            date: todayS,
            grade: app.EK.grade,
            part: app.EK.partKey || app.EK.kind,
            kind: app.EK.kind,
            score,
            ok: app.EK.ok,
            total,
            silent: isSilentSession
          });
          if (ksLog.audioModeSessions.length > 120) ksLog.audioModeSessions = ksLog.audioModeSessions.slice(-120);
          if (!ksLog.dailySilentHistory) ksLog.dailySilentHistory = {};
          if (isSilentSession) {
            ksLog.dailySilentHistory[todayS] = (ksLog.dailySilentHistory[todayS] || 0) + total;
          }
          if (app.EK.kind === 'part' && app.EK.partKey === 'listening') {
            ekPassedMap()[`${app.EK.grade}_listening_${isSilentSession ? 'silent' : 'audio'}`] = true;
          }
          saveData();
          if (typeof window.eigoFlowAutoSync === 'function') window.eigoFlowAutoSync('eiken_' + (app.EK.partKey || app.EK.kind));
        }
      } catch (_) {}
      if (!isRo743 && app.EK && app.EK.kind !== 'mock') {
        try {
          if (!app.EK._p271PrintRecorded) { app.EK._p271PrintRecorded = true; p116RecordDailyPrintDone(); }
        } catch (_) {}
      }
      const rPassages13 = [];
      const rSeen13 = new Set();
      (app.EK.queue || []).forEach(x => {
        if (x && x._part === 'reading' && x.passageId && !rSeen13.has(x.passageId)) {
          rSeen13.add(x.passageId);
          rPassages13.push({ id: x.passageId, title: x.passageTitle || x.passageId, passage: x.passage || '' });
        }
      });
      const isReadingPart13 = app.EK.kind !== 'mock' && rPassages13.length > 0;
      if (!isRo743 && isReadingPart13 && isSilentSession && typeof k13RecordReadingAction === 'function') {
        rPassages13.forEach(p => k13RecordReadingAction(p.id, 'silentDone', { silent: true }));
      }
      const rMap13 = (kmState().readingReadAloudDone) || {};
      const rEvals13 = rPassages13.map(p => (typeof k13EvaluateReadingClear === 'function' ? k13EvaluateReadingClear(rMap13[p.id], isSilentSession) : { masterStamped: true, canClear: true }));
      const anyReadingMaster13 = !isReadingPart13 || isSilentSession || rEvals13.some(e => e.masterStamped);

      if (!isRo743 && isPerfect && app.EK.kind === 'part' && (!(app.EK.partKey === 'reading' && !isSilentSession && !anyReadingMaster13))) {
        ekPassedMap()[`${app.EK.grade}_${app.EK.partKey}`] = true;
        saveData();
      }
      const ekWrapEl = $('ekResultWrap');
      if (scriptAssisted748 > 0 && app.EK.missed.length === 0) {
        if (ekWrapEl) ekWrapEl.setAttribute('data-p149-band', 'script_assisted');
        sfx.ok();
        $('ekResBadge').textContent = '📖 スクリプト補助ありで完了（聞き取りは集計対象外）';
        $('ekResMsg').textContent = evalTotal748 > 0
          ? `通常問題 ${evalOk748}/${evalTotal748}問（${evalTotal748 > 0 ? Math.round((evalOk748 / evalTotal748) * 100) : 0}%）・スクリプトを見て正解 ${scriptAssisted748}問は聞き取り集計対象外です`
          : `スクリプトを見て正解 ${scriptAssisted748}問は聞き取り集計対象外です（音が出る環境で再挑戦しよう）`;
      } else if (isPerfect) {
        if (ekWrapEl) ekWrapEl.setAttribute('data-p149-band', 'perfect');
        if (typeof sfx.fanfare === 'function') sfx.fanfare(); else sfx.ok();
        if (typeof p67LaunchConfetti === 'function') p67LaunchConfetti();
        if (p97AllFixed) {
          $('ekResBadge').textContent = '✨ 全ミスをその場で克服！';
          $('ekResMsg').textContent = `初回 ${app.EK.ok}/${total}問（${score}点）→ ミスした${p97FixedCnt}問をその場で訂正して100点達成！`;
        } else {
          $('ekResBadge').textContent = '✨ 全問正解でクリア！';
          $('ekResMsg').textContent = `${app.EK.title}（${total}問）をやりきりました！`;
        }
      } else if (score >= 60) {
        if (ekWrapEl) ekWrapEl.setAttribute('data-p149-band', 'pass');
        if (typeof sfx.fanfare === 'function') sfx.fanfare(); else sfx.ok();
        const isFullMock772 = app.EK.kind === 'mock' && total >= 20;
        $('ekResBadge').textContent = isFullMock772 ? '🎉 合格ライン達成！' : '👍 6割以上をクリア！';
        const useMainlineCta533 = app.EK.kind === 'gap_scan' || app.EK.missed.length === 0;
        $('ekResMsg').textContent = useMainlineCta533
          ? '「▶ 次のプリントへ進む」へ進もう！'
          : `ミスした${app.EK.missed.length}問だけリベンジする！`;
      } else if (score >= 40 && score > 50 && ((Number(app.EK.idkCount) || 0) * 2 < total) && app.EK.missed.length > 0 && app.EK.kind !== 'gap_scan') {
        if (ekWrapEl) ekWrapEl.setAttribute('data-p149-band', 'near_pass');
        sfx.nudge();
        $('ekResBadge').textContent = '🔥 あと少しで合格ライン！苦手をつぶそう';
        $('ekResMsg').textContent = `ミスした${app.EK.missed.length}問だけリベンジするで復習！`;
      } else {
        if (ekWrapEl) ekWrapEl.setAttribute('data-p149-band', 'review_first');
        sfx.nudge();
        const idkNote = (app.EK.idkCount > 0) ? `（うち「分からない」${app.EK.idkCount}問）` : '';
        const longNote = total >= 20 ? `${total}問おつかれさま！` : '';
        if (app.EK.missed.length === 0) {
          $('ekResBadge').textContent = '📘 おつかれさま！次へ進もう';
          $('ekResMsg').textContent = `${longNote}「▶ 次のプリントへ進む」へ進もう！`;
        } else if (app.EK.kind === 'gap_scan') {
          $('ekResBadge').textContent = '🎯 未確認チェック完了';
          $('ekResMsg').textContent = `「▶ 次のプリントへ進む」へ！（ミス${app.EK.missed.length}問）`;
        } else {
          $('ekResBadge').textContent = `📖 まずはミスした${app.EK.missed.length}問を見直そう`;
          $('ekResMsg').textContent = `${idkNote}ミスした${app.EK.missed.length}問だけリベンジする！`;
        }
      }

      let roNote676 = $('ekResRoNote');
      if (isRo743) {
        if (!roNote676 && hero && typeof hero.appendChild === 'function') {
          roNote676 = el('div', {
            id: 'ekResRoNote',
            class: 'p676-result-ro-note',
            style: 'margin-top:6px;font-size:0.76rem;font-weight:700;color:#475569;background:rgba(241,245,249,0.9);border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px;display:inline-block;'
          }, '🔒 確認モードのため、今日の枚数・進捗には加算されません');
          hero.appendChild(roNote676);
        } else if (roNote676) {
          roNote676.hidden = false;
          roNote676.textContent = '🔒 確認モードのため、今日の枚数・進捗には加算されません';
        }
      } else if (roNote676) {
        roNote676.hidden = true;
      }

      const bd = $('ekResBreakdown');
      bd.replaceChildren();
      const hasTopRoBanner787 = typeof document !== 'undefined' && typeof document.getElementById === 'function' && !!document.getElementById('p478ReadonlyBanner');
      if (isRo743 && !hasTopRoBanner787) {
        bd.hidden = false;
        bd.appendChild(el('div', {
          class: 'p743-result-readonly-notice',
          style: 'margin-bottom:8px;padding:7px 10px;border-radius:10px;background:#1e293b;color:#f8fafc;font-size:0.78rem;font-weight:800;'
        }, '🔒 確認モードのため結果は保存されません'));
      }
      if (app.EK.kind !== 'mock') {
        const elList = Array.isArray(app.EK._p116ElapsedList) ? app.EK._p116ElapsedList : [];
        const avgMs = elList.length ? Math.round(elList.reduce((s, x) => s + x.ms, 0) / elList.length) : 0;
        const avgStdMs = elList.length ? Math.round(elList.reduce((s, x) => s + x.stdMs, 0) / elList.length) : 15000;
        const kGrade = p116EvaluateKumonGrade(displayScore, avgMs, avgStdMs);
        const pStats116 = p116GetDailyPrintStats();
        const idkCnt758 = Math.min(Math.max(0, evalTotal748 - evalOk748), Math.max(0, Number(app.EK.idkCount) || 0));
        const wrongCnt758 = Math.max(0, evalTotal748 - evalOk748 - idkCnt758);
        const evalPct758 = evalTotal748 > 0 ? Math.round((evalOk748 / evalTotal748) * 100) : 0;
        const idkPart758 = idkCnt758 > 0 ? `・分からない ${idkCnt758}` : '';
        bd.hidden = false;
        bd.appendChild(el('div', {
          class: 'p116-grade-card',
          style: `margin-bottom:8px;padding:10px 12px;border-radius:12px;background:${kGrade.bg};border:1.5px solid ${kGrade.border};color:${kGrade.color};`
        },
          el('div', { style: 'font-size:0.86rem;font-weight:900;' }, isRo743 ? '📋 今回のプレビュー結果' : kGrade.badge),
          el('div', { style: 'font-size:0.74rem;font-weight:800;margin-top:2px;' }, scriptAssisted748 > 0
            ? (evalTotal748 > 0
                ? `全${total}問：通常正解 ${evalOk748}・誤答 ${wrongCnt758}${idkPart758}・スクリプト参考 ${scriptAssisted748}（正答率 ${evalPct758}% ｜ スクリプト参考 ${scriptAssisted748}問は集計対象外）`
                : `全${total}問：スクリプト参考 ${scriptAssisted748}（聞き取り集計対象外）`)
            : (idkCnt758 > 0
                ? `今回の結果：${app.EK.ok} / ${total}問（誤答 ${wrongCnt758}・分からない ${idkCnt758}・正答率 ${score}%）`
                : `今回の結果：${app.EK.ok} / ${total}問（正答率 ${score}%）`)),
          !isRo743 ? el('div', { style: 'font-size:0.77rem;font-weight:700;margin-top:3px;' }, kGrade.desc) : null,
          (!isRo743 && window._p259 && window._p259.buildSheetPrintSummary) ? window._p259.buildSheetPrintSummary(pStats116) : null,
          !isRo743 ? el('div', { style: 'margin-top:7px;' }, p116BuildPrintStackBar(pStats116)) : null
        ));
        if (isReadingPart13 && typeof k13BuildStepBadgeRow === 'function') {
          const k13ResCard = el('div', {
          class: 'k13-res-card',
          style: `margin-bottom:8px;padding:10px 12px;border-radius:12px;background:${isSilentSession ? '#f0f9ff' : (anyReadingMaster13 ? '#fefce8' : '#eef2ff')};border:1.5px solid ${isSilentSession ? '#7dd3fc' : (anyReadingMaster13 ? '#f59e0b' : '#a5b4fc')};`
          });
          const renderK13ResCard = () => {
          const curMap = (kmState().readingReadAloudDone) || {};
          const masterRec = rPassages13.map(p => curMap[p.id]).find(r => r && (r.heard || r.overlapped || r.passed || (r.practiceCount || 0) >= 1)) || curMap[rPassages13[0].id] || {};
          const curEv = k13EvaluateReadingClear(masterRec, isSilentSession);
          const firstSents = String(rPassages13[0].passage || '').split(/\n+|(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
          k13ResCard.replaceChildren(
          el('div', { style: 'font-size:0.84rem;font-weight:900;color:#0f172a;margin-bottom:6px;' },
            isSilentSession
              ? '📖 長文読了ステータス：サイレント読了（声なし・100%完了OK）'
              : (curEv.masterStamped
                ? (isRo743 ? '🏅 長文音読：音読マスター印（プレビュー・記録されません）' : '🏅 長文音読：音読マスター印 獲得！')
                : '🎧 長文音読：あと1回音読で「🏅 音読マスター印」＆長文クリア確定！')
          ),
          k13BuildStepBadgeRow(masterRec, isSilentSession),
          isSilentSession
            ? el('div', { style: 'font-size:0.75rem;color:#0369a1;font-weight:700;' }, '音読なしで100%完了！声あり音読で🏅印も獲得')
            : (!curEv.masterStamped && firstSents.length ? el('button', {
                type: 'button', class: 'btn sm soft', style: 'margin-top:6px;font-weight:800;',
                onclick: () => {
                  rPassages13.forEach(p => k13RecordReadingAction(p.id, 'overlapped', { practiceCount: 1 }));
                  if (!isRo743 && isPerfect && app.EK.kind === 'part') {
                    ekPassedMap()[`${app.EK.grade}_${app.EK.partKey}`] = true;
                    saveData();
                  }
                  p67LaunchConfetti();
                  renderK13ResCard();
                  p101PlayOverlapSequence(firstSents, null);
                }
              }, '🗣️ 重ね音読で「🏅 音読マスター印」を獲得') : null)
          );
          };
          renderK13ResCard();
          bd.appendChild(k13ResCard);
        }
        if (app.EK.partKey === 'k19_promotion_exam' && window.EigoFlowKumonPromotion) {
          const totalSec = Math.max(1, Math.round(elList.reduce((s, x) => s + (Number(x.ms) || 0), 0) / 1000) || (app.EK.queue.length * 15));
          const promoRes = window.EigoFlowKumonPromotion.evaluatePromotionExam(app.EK.grade, app.EK.ok, app.EK.queue.length, totalSec);
          const ksPromo = kmState();
          if (!ksPromo.promotionPassed) ksPromo.promotionPassed = {};
          if (promoRes.passed) {
          ksPromo.promotionPassed[promoRes.grade] = { passed: true, date: promoRes.date, scorePct: promoRes.scorePct, sec: promoRes.elapsedSeconds, rank: promoRes.rank };
          saveData();
          try { p67LaunchConfetti(); } catch (_) {}
          }
          bd.appendChild(el('div', {
          style: `margin-bottom:8px;padding:10px 12px;border-radius:12px;background:${promoRes.passed ? '#fef3c7' : '#f1f5f9'};border:1.5px solid ${promoRes.passed ? '#f59e0b' : '#cbd5e1'};color:#0f172a;`
          },
          el('div', { style: 'font-size:0.86rem;font-weight:900;' }, `🏅 進級テスト判定：ランク ${promoRes.rank}（${promoRes.scorePct}% / ${promoRes.elapsedSeconds}秒）`),
          el('div', { style: 'font-size:0.78rem;margin-top:3px;font-weight:700;' }, promoRes.feedback)
          ));
        }
      }
      if (app.EK.kind === 'mock' && app.EK.partStats) {
        const ks = kmState();
        if (!ks.mockBest) ks.mockBest = {};
        const prev = ks.mockBest[app.EK.grade];
        if (!prev || score >= prev.score) {
          ks.mockBest[app.EK.grade] = { score, elapsed: app.EK.totalSec - app.EK.remainSec, at: getLocalDateStr(new Date()) };
          saveData();
        }
        bd.hidden = false;
        const labels = { vocab: '短文・会話4択', order: '語順整序', reading: '長文読解', writing: '英作文・Eメール', listening: 'リスニング' };
        const fmtSec = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
        const partRates = [];
        Object.entries(labels).forEach(([k, lb]) => {
          const st = app.EK.partStats[k] || { ok: 0, tot: 0 };
          if (st.tot === 0 && (k === 'writing' || k === 'order' || (k === 'listening' && app.EK.writtenOnly))) return;
          const p = (k === 'writing' && st.maxPts > 0)
          ? Math.round((st.pts / st.maxPts) * 100)
          : (st.tot > 0 ? Math.round((st.ok / st.tot) * 100) : 0);
          partRates.push({ k, lb, p, tot: st.tot });
          const valText = (k === 'writing' && st.maxPts > 0)
          ? `${st.pts} / ${st.maxPts}点 (${p}%)`
          : `${st.ok} / ${st.tot} (${p}%)`;
          const tSec = app.EK.partTimeSec && typeof app.EK.partTimeSec[k] === 'number' ? app.EK.partTimeSec[k] : 0;
          bd.appendChild(el('div', { class: 'ek-bd-card' },
          el('span', null, lb),
          el('strong', null, valText),
          tSec > 0 ? el('span', { style: 'font-size:0.72rem;color:var(--muted);' }, `⏱ ${fmtSec(tSec)}`) : null
          ));
        });
        if (app.EK.grade === '3' && total >= 10) {
          const rOk = (app.EK.partStats.vocab?.ok || 0) + (app.EK.partStats.order?.ok || 0) + (app.EK.partStats.reading?.ok || 0);
          const rTot = (app.EK.partStats.vocab?.tot || 0) + (app.EK.partStats.order?.tot || 0) + (app.EK.partStats.reading?.tot || 0);
          const rCse = rTot > 0 ? Math.round((rOk / rTot) * 550) : 0;
          const wSt = app.EK.partStats.writing || { ok: 0, tot: 0, pts: 0, maxPts: 0 };
          const wCse = wSt.maxPts > 0 ? Math.round((wSt.pts / wSt.maxPts) * 550) : (wSt.tot > 0 ? Math.round((wSt.ok / wSt.tot) * 550) : 0);
          const lSt = app.EK.partStats.listening || { ok: 0, tot: 0 };
          const lCse = lSt.tot > 0 ? Math.round((lSt.ok / lSt.tot) * 550) : 0;
          const maxCse = (rTot > 0 ? 550 : 0) + (wSt.tot > 0 ? 550 : 0) + (lSt.tot > 0 ? 550 : 0);
          const sumCse = rCse + wCse + lCse;
          const passLine = maxCse === 1650 ? 1103 : Math.round(maxCse * (1103 / 1650));
          const weakest = partRates.filter(x => x.tot > 0).sort((a, b) => a.p - b.p)[0];
          const rxText = weakest && weakest.p < 100
          ? `🎯 重点復習：「${weakest.lb}（${weakest.p}%）」`
          : '👑 全セクション100%！満点レベルです！';
          bd.appendChild(el('div', {
          class: 'ek-bd-card',
          style: 'grid-column: 1 / -1; background: linear-gradient(135deg, #f5f3ff, #ede9fe); border-color: #8b5cf6; text-align: left;'
          },
          el('strong', { style: 'color:#5b21b6;font-size:0.86rem;' },
          `📊 英検3級 CSE推定スコア：${sumCse} / ${maxCse}（合格目安 ${passLine}｜${sumCse >= passLine ? '✅ 合格圏内！' : '🔥 あと' + (passLine - sumCse)}）`
          ),
          el('span', { style: 'font-size:0.75rem;color:#4c1d95;display:block;margin-top:3px;' },
          `R ${rCse}/550` + (wSt.tot > 0 ? ` ・ W ${wCse}/550` : '') + (lSt.tot > 0 ? ` ・ L ${lCse}/550` : '（筆記のみ模試）') + `　｜　${rxText}`
          )
          ));
        }
      } else {
        bd.hidden = true;
      }

      const gInfo = app.EK._p67Growth || { prevScore: null, diff: null, isNewBest: false, conquered: 0 };
      const gHighlights = [];
      const masteredPts586 = Array.isArray(app.EK._p586MasteredPoints) ? app.EK._p586MasteredPoints.slice(0, 2) : [];
      if (isPerfect) gHighlights.push('💯 100点満点！この範囲は完全に自分のものになりました！');
      if (gInfo.isNewBest && !isRo743) gHighlights.push(`👑 自己ベスト更新！（${gInfo.prevScore}点 → ${score}点）`);
      else if (!isRo743 && gInfo.diff !== null && gInfo.diff > 0) gHighlights.push(`📈 前回より +${gInfo.diff}点アップ！（${gInfo.prevScore}点 → ${score}点）`);
      if (gInfo.conquered > 0) gHighlights.push(`✨ 前できなかった ${gInfo.conquered}問 を完全克服！`);
      const scriptAssisted617 = Math.min(app.EK.ok, Number(app.EK._p617ScriptAssistedOk) || 0);
      const regOk754 = Math.max(0, app.EK.ok - scriptAssisted617);
      if (app.EK.ok > 0) {
        if (!isPerfect) {
          if (scriptAssisted617 > 0) {
            if (regOk754 > 0) {
              const ptNote754 = masteredPts586.length > 0 ? `（「${masteredPts586.join('」「')}」が身についた！）` : '';
              gHighlights.push(`👏 通常正解：${regOk754}問${ptNote754}`);
            } else if (masteredPts586.length > 0) {
              gHighlights.push(`🌟 身についた内容：「${masteredPts586.join('」「')}」`);
            }
            gHighlights.push(`📖 スクリプトを見て正解：${scriptAssisted617}問（次は音だけで挑戦）`);
          } else if (masteredPts586.length > 0) {
            gHighlights.push(`👏 今回クリア：${app.EK.ok}問（「${masteredPts586.join('」「')}」が身についた！）`);
          } else {
            gHighlights.push(`👏 今回 ${app.EK.ok}問クリア！確実に前へ進んでいます！`);
          }
        } else {
          if (masteredPts586.length > 0) {
            gHighlights.push(`🌟 身についた内容：「${masteredPts586.join('」「')}」`);
          }
          if (scriptAssisted617 > 0) {
            gHighlights.push(`📖 スクリプトを見て正解：${scriptAssisted617}問（次は音だけで挑戦）`);
          }
        }
      }
      if (gHighlights.length > 0) {
        if (isPerfect || gInfo.isNewBest || gInfo.conquered > 0) p67LaunchConfetti();
        bd.hidden = false;
        const growthEl586 = el('div', { class: 'p67-result-growth' },
          el('strong', { style: isRo743 ? 'color:#334155;font-size:0.88rem;display:block;margin-bottom:3px;' : 'color:#065f46;font-size:0.88rem;display:block;margin-bottom:3px;' }, isRo743 ? '👀 今回のプレビュー結果（確認モードのため記録されません）' : '🌱 今日の「できた！」成長ハイライト'),
          ...gHighlights.map(txt => el('div', { style: 'font-size:0.82rem;font-weight:800;color:#047857;' }, txt))
        );
        if (isRo743 && growthEl586 && growthEl586.firstChild) {
          growthEl586.firstChild.textContent = String(growthEl586.firstChild.textContent || '').replace('（確認モードのため記録されません）', '');
        }
        if (typeof bd.prepend === 'function') bd.prepend(growthEl586);
        else if (typeof bd.appendChild === 'function') bd.appendChild(growthEl586);
      }
      const ks586Fin = kmState() || {};
      const solvedTotal586 = Object.keys(ks586Fin.eikenSolved || {}).length;
      const weakTotal586 = Object.values(ks586Fin.eikenWeak || {}).filter(v => v > 0).length;
      if (!isRo743) {
        const savedText586 = `💾 自動保存しました（正解${app.EK.ok}・累計${solvedTotal586}問）`;
        bd.hidden = false;
        const savedEl586 = el('div', {
          class: 'p586-saved-assurance',
          style: 'grid-column:1 / -1;padding:8px 12px;border-radius:10px;background:#eff6ff;border:1px solid #93c5fd;color:#1e3a8a;font-size:0.78rem;font-weight:800;line-height:1.45;'
        }, savedText586);
        if (typeof bd.prepend === 'function') bd.prepend(savedEl586);
        else if (typeof bd.appendChild === 'function') bd.appendChild(savedEl586);
      }
      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          const primaryResBtn = $('ekResActions') && $('ekResActions').querySelector('button.primary, button.p85-main-cta, button');
          if (primaryResBtn && !primaryResBtn.disabled && typeof primaryResBtn.focus === 'function') {
          try { primaryResBtn.focus({ preventScroll: true }); } catch (_) {}
          }
        }, 0);
      }
      if (app.EK.kind === 'mock' && Array.isArray(app.EK.reviewLog) && app.EK.reviewLog.length > 0) {
        const partJa = { vocab: '短文・会話', order: '語順整序', reading: '長文読解', writing: '英作文', listening: 'リスニング' };
        const sheet = el('div', { class: 'p66-review-sheet' },
          el('div', { style: 'font-weight:900;font-size:0.94rem;color:#1e293b;margin-bottom:8px;' }, '📋 模試の振り返りシート（英作文詳細採点＋ミス・🚩見直し解説）')
        );
        const wLogs = app.EK.reviewLog.filter(r => r.part === 'writing' && r.writingScore);
        if (wLogs.length > 0) {
          wLogs.forEach(wLog => {
          const ws = wLog.writingScore;
          sheet.appendChild(el('div', { class: 'p66-review-item writing' },
          el('div', { class: 'between', style: 'margin-bottom:4px;gap:6px;flex-wrap:wrap;' },
            el('strong', { style: 'color:#6d28d9;' }, `Q${wLog.num} ${ws.isEmail ? '✉️ Eメール返信' : '✍️ 意見論述'}${wLog.flagged ? ' 🚩' : ''}`),
            el('strong', { style: 'color:' + (ws.total >= 14 ? '#15803d' : (ws.total >= 11 ? '#b45309' : '#dc2626')) + ';' },
              `${ws.total}/16点（内容${ws.content}・構成${ws.structure}・語彙${ws.vocab}・文法${ws.grammar}）`
            )
          ),
          el('div', { style: 'font-size:0.8rem;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:7px 9px;white-space:pre-line;margin:4px 0;' }, `【あなたの答案】\n${wLog.userAnsText}`),
          (ws.advice && ws.advice.length) ? el('div', { style: 'font-size:0.78rem;color:#475569;margin:4px 0;' }, ws.advice.join(' / ')) : null,
          ws.model ? el('div', { style: 'font-size:0.8rem;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:7px 9px;margin-top:4px;' },
            el('strong', { style: 'color:#166534;' }, '【満点モデル解答】'),
            el('div', { style: 'white-space:pre-line;margin-top:2px;' }, ws.model),
            el('button', { type: 'button', class: 'btn xs soft p574-model-listen-btn', style: 'margin-top:5px;', onclick: () => speakNow(ws.model) }, '🔊 モデル解答を聞く')
          ) : null
          ));
          });
        }
        const missOrFlag = app.EK.reviewLog.filter(r => r.part !== 'writing' && (!r.isOk || r.flagged));
        if (missOrFlag.length === 0) {
          sheet.appendChild(el('div', { style: 'padding:8px 10px;border-radius:10px;background:#dcfce7;color:#166534;font-weight:800;font-size:0.84rem;' }, '💯 選択・読解・リスニングはミス0問！完璧です！'));
        } else {
          missOrFlag.forEach(r => {
          sheet.appendChild(el('div', { class: 'p66-review-item' + (r.isOk ? ' ok-flag' : ' ng') },
          el('div', { class: 'between', style: 'gap:6px;flex-wrap:wrap;margin-bottom:3px;' },
            el('strong', null, `Q${r.num} [${partJa[r.part] || r.part}] ${r.isOk ? '⭕ 正解' : '❌ ミス'}${r.flagged ? ' 🚩見直し対象' : ''}`),
            el('span', { style: 'font-size:0.76rem;color:#64748b;' }, `あなた：${r.userAnsText}`)
          ),
          r.qText ? el('div', { style: 'font-size:0.8rem;color:#334155;margin-bottom:3px;white-space:pre-line;' }, r.qText.length > 140 ? r.qText.slice(0, 140) + '…' : r.qText) : null,
          el('div', { style: 'font-size:0.8rem;font-weight:800;color:#15803d;' }, `正解：${r.correctAnsText}`),
          r.expText ? el('div', { style: 'font-size:0.77rem;color:#475569;margin-top:2px;' }, r.expText) : null
          ));
          });
          const seenRev = new Set();
          const revQueue = [];
          missOrFlag.forEach(r => {
          const orig = app.EK.queue && app.EK.queue[r.num - 1];
          if (!orig) return;
          const key = orig.id || (r.num - 1);
          if (seenRev.has(key)) return;
          seenRev.add(key);
          revQueue.push(orig);
          });
          if (revQueue.length > 0) {
            app.EK._p545MockRevQueue = revQueue.slice();
            sheet.appendChild(el('button', {
              type: 'button',
              class: 'btn xs soft p68-revenge-btn',
              onclick: () => {
                app.EK = {
                  ...app.EK,
                  kind: 'weak',
                  reviewMode: false,
                  submitted: false,
                  reviewLog: [],
                  draftAnswers: {},
                  flags: {},
                  title: `🔥 模試ミス＋🚩見直し（${revQueue.length}問）即リベンジ`,
                  queue: revQueue.slice(),
                  idx: 0,
                  ok: 0,
                  ng: 0,
                  missed: [],
                  answered: false
                };
                openEikenStage();
              }
            }, `🔥 ミス＋🚩見直し（${revQueue.length}問）をまとめて復習`));
          }
        }
        const sheetDetails545 = el('details', { class: 'p545-mock-review-details' },
          el('summary', { class: 'p545-mock-review-summary' }, `📋 模試の振り返りシートを見る（ミス・見直し ${missOrFlag.length}件）`),
          sheet
        );
        bd.hidden = false;
        bd.appendChild(sheetDetails545);
      }

      const acts = $('ekResActions');
      acts.replaceChildren();
      const gsRem259 = (app.EK.kind === 'gap_scan' && typeof p67ComputeGrowthStats === 'function') ? p67ComputeGrowthStats().gradeStats[String(app.EK.grade || '3')] : null;
      if (window._p259) window._p259.renderResultActions(acts, score, p97AllFixed, isPerfect, p116GetDailyPrintStats(), gsRem259 ? Math.max(0, gsRem259.total - gsRem259.solved) : 0);
    }

    function bindEikenEvents() {
        $('btnOpenEiken').addEventListener('click', () => {
          sfx.tap();
          app.ekGrade = kmGetCurrentGrade();
          showView('viewEiken');
          app.renderEikenMenu();
        });
        $('btnOpenEikenWeak').addEventListener('click', startEikenGlobalWeakDrill);
        const P619_MOCK_STORAGE_KEY = 'eigo_flow_paused_mock_v1';
        const p619SavePausedMock = (ek) => {
          if (!ek || ek.kind !== 'mock' || ek.submitted || !Array.isArray(ek.queue) || !ek.queue.length) return;
          window._p242PausedMock = ek;
          try { localStorage.setItem(P619_MOCK_STORAGE_KEY, JSON.stringify(ek)); } catch (_) {}
        };
        const p619ClearPausedMock = () => {
          window._p242PausedMock = null;
          try { localStorage.removeItem(P619_MOCK_STORAGE_KEY); } catch (_) {}
        };
        const p619LoadPausedMock = () => {
          if (window._p242PausedMock && !window._p242PausedMock.submitted && Array.isArray(window._p242PausedMock.queue) && window._p242PausedMock.queue.length) {
            return window._p242PausedMock;
          }
          try {
            const raw = localStorage.getItem(P619_MOCK_STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.kind === 'mock' && !parsed.submitted && Array.isArray(parsed.queue) && parsed.queue.length) {
              window._p242PausedMock = parsed;
              return parsed;
            }
          } catch (_) {}
          return null;
        };
        window._p619SavePausedMock = p619SavePausedMock;
        window._p619ClearPausedMock = p619ClearPausedMock;
        window._p619LoadPausedMock = p619LoadPausedMock;
        p619LoadPausedMock();

        $('btnEkHome').addEventListener('click', () => { if (app.EK && app.EK.kind === 'mock' && !app.EK.submitted && Array.isArray(app.EK.queue) && app.EK.idx < app.EK.queue.length) { window._p242PausedMock = app.EK; stopEikenTimer(); p619SavePausedMock(app.EK); } renderHome(); showView('viewHome'); });
        function p242StartResumedMockTimer() {
          stopEikenTimer();
          if (!app.EK || app.EK.kind !== 'mock') return;
          const tb = $('ekTimerBadge');
          const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
          if (tb) {
          tb.hidden = false;
          tb.textContent = `⏱ 残り時間 ${fmt(app.EK.remainSec)}`;
          tb.classList.toggle('urgent', app.EK.remainSec <= 180);
          }
          app.ekTimerId = setInterval(() => {
          if (!app.EK || app.EK.kind !== 'mock') { stopEikenTimer(); return; }
          app.EK.remainSec = Math.max(0, app.EK.remainSec - 1);
          const curItem = app.EK.queue && app.EK.queue[app.EK.idx];
          if (curItem && curItem._part && app.EK.partTimeSec && typeof app.EK.partTimeSec[curItem._part] === 'number') {
          app.EK.partTimeSec[curItem._part] += 1;
          }
          if (tb) {
          tb.textContent = `⏱ 残り時間 ${fmt(app.EK.remainSec)}`;
          tb.classList.toggle('urgent', app.EK.remainSec <= 180);
          }
          if (app.EK.remainSec <= 0) {
          stopEikenTimer();
          if (app.EK.reviewMode && !app.EK.submitted && typeof app.p65SubmitMockReview === 'function') app.p65SubmitMockReview();
          else app.finishEikenSession();
          }
          }, 1000);
        }
        window._p242ResumePausedMock = () => {
          const paused = p619LoadPausedMock();
          if (!paused) return;
          app.EK = paused;
          p619ClearPausedMock();
          openEikenStage();
          p242StartResumedMockTimer();
          toast('模試を途中から再開しました');
        };
        function p242OpenLeaveMockModal() {
          const old = $('dlgConfirmLeaveMock');
          if (old) old.remove();
          stopEikenTimer();
          const curIdx = (app.EK && typeof app.EK.idx === 'number') ? app.EK.idx + 1 : 1;
          const totalQ = (app.EK && Array.isArray(app.EK.queue)) ? app.EK.queue.length : 0;
          const rem = (app.EK && typeof app.EK.remainSec === 'number') ? app.EK.remainSec : 0;
          const remStr = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
          const backdrop = el('div', {
          id: 'dlgConfirmLeaveMock',
          class: 'p35-modal-backdrop',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': '模試中断の確認'
          });
          const closeModal = () => { backdrop.remove(); };
          const isRo780 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
          const card = el('div', { class: 'p35-modal-card p242-leave-mock-card' },
          el('h3', { style: 'margin:0 0 8px;font-size:1.02rem;' }, '⏱ 模試を中断して形式選択へ戻りますか？'),
          el('p', { style: 'margin:0 0 10px;font-size:0.86rem;line-height:1.55;' }, isRo780
            ? `問${curIdx}/${totalQ}（残${remStr}）確認モードのため進行やミスは保存されません`
            : `問${curIdx}/${totalQ}（残${remStr}）一時保存で後で再開可`),
          el('div', { class: 'p242-leave-mock-actions' },
          el('button', {
            type: 'button', id: 'btnMockStay', class: 'btn primary',
            onclick: () => { sfx.tap(); closeModal(); p242StartResumedMockTimer(); }
          }, '模試を続ける'),
          el('button', {
            type: 'button', id: 'btnMockPauseLeave', class: 'btn soft',
            onclick: () => {
              sfx.tap();
              p619SavePausedMock(app.EK);
              closeModal();
              app.renderEikenMenu();
              toast(isRo780
                ? '確認モードのため保存されません（この画面内だけ一時中断しました）'
                : '模試を一時保存しました（英検テスト画面から再開できます）');
            }
          }, isRo780 ? '一時中断して戻る' : '一時保存して戻る'),
          el('button', {
            type: 'button', id: 'btnMockDiscardLeave', class: 'btn ghost',
            onclick: () => {
              sfx.tap();
              p619ClearPausedMock();
              closeModal();
              app.renderEikenMenu();
            }
          }, '中断して破棄')
          )
          );
          backdrop.appendChild(card);
          document.body.appendChild(backdrop);
        }
        const P539_CORE_QUIZ_KEY = 'eigo_flow_core_quiz_resume_v1';
        const p539IsRo = () => typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
        function p539CaptureReturnView() {
          try {
            if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return null;
            const views = Array.from(document.querySelectorAll('[id^="view"]'));
            const vis = views.find(v => v && !v.hidden);
            return vis ? vis.id : null;
          } catch (_) { return null; }
        }
        function p539RestoreReturnView(viewId) {
          if (!viewId || typeof document === 'undefined') return;
          try {
            const target = document.getElementById(viewId);
            if (!target || !target.hidden) return;
            if (app && typeof app.showView === 'function') { app.showView(viewId); return; }
            Array.from(document.querySelectorAll('[id^="view"]')).forEach(v => { if (v) v.hidden = (v.id !== viewId); });
          } catch (_) {}
        }
        function p539ConfirmLeave(opts) {
          const o = opts || {};
          const old = $('dlgConfirmLeaveSet');
          if (old) old.remove();
          const isRo = p539IsRo();
          const hasAns = o.answeredCount !== undefined && o.answeredCount !== null;
          const ans = hasAns ? Math.max(0, Number(o.answeredCount) || 0) : 1;
          const tot = Number(o.totalCount) || 0;
          const nextNum = tot > 0 ? Math.min(tot, ans + 1) : (ans + 1);
          const canResume = o.canResume !== false;
          const msg = o.message
            ? String(o.message)
            : (ans === 0
                ? (isRo
                    ? '確認モードのため記録は保存されず、このセットを中断して戻ります。'
                    : (canResume
                        ? 'まだ回答前です。中断して戻ると次回は1問目から開始します。'
                        : 'まだ回答前です。このセットは保存されず、次回は最初からになります。'))
                : (isRo
                    ? `確認モード：${ans}問は未保存で次回最初から`
                    : (canResume
                        ? `${ans}問保存済み。次回${nextNum}問目から再開できます`
                        : `${ans}問は未保存で次回最初からになります`)));
          const backdrop = el('div', {
            id: 'dlgConfirmLeaveSet',
            class: 'p35-modal-backdrop p539-leave-confirm-backdrop',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': o.title || '途中経過の確認'
          });
          const closeConfirm = () => { if (backdrop && backdrop.remove) backdrop.remove(); };
          const card = el('div', { class: 'p35-modal-card p242-leave-mock-card' },
            el('h3', { style: 'margin:0 0 8px;font-size:1.02rem;' }, o.title || 'セットの途中で閉じますか？'),
            el('p', { class: 'p539-leave-msg', style: 'margin:0 0 12px;font-size:0.86rem;line-height:1.55;' }, msg),
            el('div', { class: 'p242-leave-mock-actions' },
              el('button', {
                type: 'button', id: 'btnLeaveStay', class: 'btn primary',
                onclick: () => { sfx.tap(); closeConfirm(); if (typeof o.onStay === 'function') o.onStay(); }
              }, o.stayLabel || 'このまま続ける'),
              el('button', {
                type: 'button', id: 'btnLeaveConfirm', class: 'btn soft',
                onclick: () => { sfx.tap(); closeConfirm(); if (typeof o.onLeave === 'function') o.onLeave(); }
              }, o.leaveLabel || ((canResume && !isRo && ans > 0) ? '保存して閉じる' : '中断して閉じる'))
            )
          );
          backdrop.appendChild(card);
          let hostParent = document.body;
          if (o.hostDialog && o.hostDialog.open && typeof o.hostDialog.appendChild === 'function') {
            hostParent = o.hostDialog;
          } else if (typeof document.querySelectorAll === 'function') {
            const openDlgs = Array.from(document.querySelectorAll('dialog[open]'));
            if (openDlgs.length && typeof openDlgs[openDlgs.length - 1].appendChild === 'function') {
              hostParent = openDlgs[openDlgs.length - 1];
            }
          }
          hostParent.appendChild(backdrop);
          return backdrop;
        }
        function p539SaveCoreQuizResume(qz) {
          if (p539IsRo() || !qz || !qz.themeId || qz.done || !Array.isArray(qz.items) || !qz.items.length) return false;
          const doneIdx = qz.answered ? Math.min(qz.items.length, (Number(qz.idx) || 0) + 1) : (Number(qz.idx) || 0);
          if (doneIdx <= 0 || doneIdx >= qz.items.length) return false;
          try {
            const payload = {
              themeId: qz.themeId,
              title: qz.title || '',
              phase: qz.phase || '',
              idx: doneIdx,
              total: qz.items.length,
              ok: Number(qz.ok) || 0,
              items: qz.items,
              missed: Array.isArray(qz.missed) ? qz.missed : [],
              savedAt: Date.now()
            };
            localStorage.setItem(P539_CORE_QUIZ_KEY, JSON.stringify(payload));
            return true;
          } catch (_) { return false; }
        }
        function p539LoadCoreQuizResume(themeId) {
          if (p539IsRo()) return null;
          try {
            const raw = localStorage.getItem(P539_CORE_QUIZ_KEY);
            if (!raw) return null;
            const d = JSON.parse(raw);
            if (!d || !Array.isArray(d.items) || !(d.idx > 0 && d.idx < d.items.length)) return null;
            if (themeId && d.themeId !== themeId) return null;
            return d;
          } catch (_) { return null; }
        }
        function p539ClearCoreQuizResume(themeId) {
          try {
            if (!themeId) { localStorage.removeItem(P539_CORE_QUIZ_KEY); return; }
            const cur = p539LoadCoreQuizResume();
            if (!cur || cur.themeId === themeId) localStorage.removeItem(P539_CORE_QUIZ_KEY);
          } catch (_) {}
        }
        function p539GuardCoreQuizClose(dlg, qz, onClose) {
          const closeNow = () => { if (typeof onClose === 'function') onClose(); else if (dlg && dlg.close) dlg.close(); };
          if (!qz || qz.done || !Array.isArray(qz.items) || !qz.items.length) { closeNow(); return; }
          const doneIdx = qz.answered ? Math.min(qz.items.length, (Number(qz.idx) || 0) + 1) : (Number(qz.idx) || 0);
          if (doneIdx <= 0 || doneIdx >= qz.items.length) { closeNow(); return; }
          p539ConfirmLeave({
            title: 'クイズの途中で閉じますか？',
            answeredCount: doneIdx,
            totalCount: qz.items.length,
            canResume: true,
            stayLabel: 'クイズを続ける',
            leaveLabel: p539IsRo() ? '保存せず閉じる' : '保存して閉じる',
            onLeave: () => { p539SaveCoreQuizResume(qz); closeNow(); }
          });
        }
        if (typeof window !== 'undefined') {
          window.EigoFlowLeaveGuard = {
            isReadonly: p539IsRo,
            confirmLeave: p539ConfirmLeave,
            captureReturnView: p539CaptureReturnView,
            restoreReturnView: p539RestoreReturnView,
            saveCoreQuizResume: p539SaveCoreQuizResume,
            loadCoreQuizResume: p539LoadCoreQuizResume,
            clearCoreQuizResume: p539ClearCoreQuizResume,
            guardCoreQuizClose: p539GuardCoreQuizClose
          };
        }
        $('btnEkBackMenu').addEventListener('click', () => {
          if (typeof window !== 'undefined' && typeof window.eigoFlowHideToast === 'function') window.eigoFlowHideToast();
          const stg = $('ekStageWrap') || $('ekStage');
          const inActiveMock = !!(app.EK && app.EK.kind === 'mock' && stg && !stg.hidden && !app.EK.submitted && Array.isArray(app.EK.queue) && app.EK.idx < app.EK.queue.length);
          if (inActiveMock) {
          p242OpenLeaveMockModal();
          return;
          }
          if (app.EK && app.EK.answered && Array.isArray(app.EK.queue) && app.EK.idx + 1 >= app.EK.queue.length && app.EK.kind !== 'mock' && !app.EK.reviewMode && !app.EK._p636Finished) {
          stopEikenTimer();
          app.finishEikenSession();
          return;
          }
          const ekCur539 = app.EK;
          const inActivePart539 = !!(ekCur539 && stg && !stg.hidden && !ekCur539.reviewMode && Array.isArray(ekCur539.queue) && ekCur539.queue.length > 0);
          const doneIdx539 = inActivePart539 ? (ekCur539.answered ? Math.min(ekCur539.queue.length, ekCur539.idx + 1) : ekCur539.idx) : 0;
          if (inActivePart539 && doneIdx539 > 0 && doneIdx539 < ekCur539.queue.length) {
            const canRes539 = !ekCur539._p97InRevenge;
            p539ConfirmLeave({
              title: 'セットの途中で形式選択へ戻りますか？',
              answeredCount: doneIdx539,
              totalCount: ekCur539.queue.length,
              canResume: canRes539,
              stayLabel: '問題を続ける',
              leaveLabel: (canRes539 && !p539IsRo()) ? '保存して形式選択へ戻る' : '形式選択へ戻る',
              onLeave: () => {
                if (window._p259) window._p259.savePartResume();
                stopEikenTimer();
                app.renderEikenMenu();
              }
            });
            return;
          }
          if (window._p259) window._p259.savePartResume();
          stopEikenTimer();
          app.renderEikenMenu();
        });
        $('btnEkWeakDrill').addEventListener('click', startEikenGlobalWeakDrill);
        if (!window._p240EikenKbdBound) {
          window._p240EikenKbdBound = true;
          document.addEventListener('keydown', (e) => {
          const view = $('viewEiken');
          if (!view || view.hidden || !app.EK) return;
          const tag = String((document.activeElement && document.activeElement.tagName) || '').toUpperCase();
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          if (document.querySelector('.p35-modal-backdrop')) return;
          const body = $('ekPlayBody');
          if (!body) return;
          if (e.repeat && e.key === 'Enter') { e.preventDefault(); return; }
          const resWrap = $('ekResultWrap');
          if (resWrap && !resWrap.hidden && e.key === 'Enter') {
          const primaryResBtn = $('ekResActions') && $('ekResActions').querySelector('button.primary, button.p85-main-cta, button');
          if (primaryResBtn && !primaryResBtn.disabled && document.activeElement !== primaryResBtn) {
            const isOtherBtn = tag === 'BUTTON' && document.activeElement && document.activeElement !== primaryResBtn;
            if (!isOtherBtn) {
              e.preventDefault();
              primaryResBtn.click();
            }
          }
          return;
          }
          const choices = Array.from(body.querySelectorAll('.ek-choice')).filter(b => !b.disabled);
          if (!app.EK.answered && choices.length >= 2) {
          const sinceShown = Date.now() - (app.EK._p249QuestionShownAt || 0);
          if (sinceShown < 650 && (e.key === 'Enter' || e.key === ' ' || /^[1-4]$/.test(e.key))) {
            e.preventDefault();
            return;
          }
          if (e.key === 'Enter' && !(app.EK._p628KbdChoiceFocused && choices.includes(document.activeElement))) {
            e.preventDefault();
            return;
          }
          if (/^[1-4]$/.test(e.key)) {
            const idx = Number(e.key) - 1;
            if (choices[idx]) {
              e.preventDefault();
              choices[idx].focus();
              choices[idx].click();
            }
            return;
          }
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const cur = choices.indexOf(document.activeElement);
            const dir = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1;
            const next = cur < 0 ? 0 : (cur + dir + choices.length) % choices.length;
            app.EK._p628KbdChoiceFocused = true;
            choices[next].focus();
            return;
          }
          }
          if (app.EK.answered && e.key === 'Enter') {
          const nextBtn = $('btnEkNext');
          if (nextBtn && !nextBtn.hidden && document.activeElement !== nextBtn) {
            const isOtherBtn = tag === 'BUTTON' && document.activeElement && document.activeElement.id !== 'btnEkNext';
            if (!isOtherBtn) {
              e.preventDefault();
              nextBtn.click();
            }
          }
          }
          });
        }
        $('btnEkNext').addEventListener('click', () => {
          if (!app.EK || $('btnEkNext').disabled || app.EK._p654NeedFix) return;
          if (document.activeElement === $('btnEkNext') && typeof $('btnEkNext').blur === 'function') {
          try { $('btnEkNext').blur(); } catch (_) {}
          }
          if (app.EK.idx + 1 < app.EK.queue.length) { app.EK.idx++; app.loadEikenQuestion(); }
          else app.finishEikenSession();
        });
        document.querySelectorAll('[data-ek-grade]').forEach(btn => {
          btn.addEventListener('click', () => {
            const nextG = btn.dataset.ekGrade;
            const prevG = app.ekGrade;
            app.ekGrade = nextG;
            if (nextG === '5' || nextG === '4' || nextG === '3') {
              const ks704 = typeof kmState === 'function' ? kmState() : null;
              if (ks704) ks704.targetGrade = nextG;
              if (app.DATA && app.DATA.settings) app.DATA.settings.homeTargetGrade = nextG;
              if (typeof saveData === 'function') saveData();
            }
            app.renderEikenMenu();
            if (typeof renderHome === 'function') { try { renderHome(); } catch (_) {} }
            if (nextG !== prevG && typeof toast === 'function') {
              const lbl = nextG === '2p' ? '準2級' : `${nextG}級`;
              toast(`英検${lbl}に切り替えました（おすすめ・進捗%も${lbl}用に切り替わります）`);
            }
          });
        });
    }

    return {
      finishEikenSessionBase,
      bindEikenEvents
    };
  }

  global.EigoFlowEikenFinish = { create };
})(window);
