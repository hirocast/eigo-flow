// 役割: 英検解答の記録・解説パネル生成・復習/SRS/FSRS更新・読了判定連携（recordEikenAnswerBase）を担当する
// 公開する関数: window.EigoFlowEikenAnswerRecorder (create)
// 依存先: window.EigoFlowEikenStudy, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app, deps) {
    const {
      getLocalDateStr, KUMON_UNITS, $, el, saveData, sfx, soundAllowed, speakNow, applySettingsUI, renderHome, kmState, kmRecordMistakeLog, recordStudyActivity, p104RecordFsrs, p116VerifyReadAloudMatch, p106BuildLeechRescueBox, kmRecordSrs, p111OpenReadAndLookUpModal, p111OpenSentenceDictationModal, p108BuildHiddenCoreBox, stopEikenTimer, ekWeakMap, updateEikenHomeBadge, p90ShuffleChoiceQueue, p98GetStdTimeMs, p102OpenPronLabModal, p101CalcReadLimitSec, p101StopOverlap, p101PlayOverlapSequence, k13RecordReadingAction, k13EvaluateReadingClear, k13BuildStepBadgeRow, loadEikenQuestion, finishEikenSession, p41ScoreOfficial16
    } = app;
    const {
      buildEikenMistakeLogEntry, countGradeEikenWeak, buildPostAnswerSpeakLines, ekFindRelatedUnit, p67LaunchConfetti, p67RecordConquered, p315BuildListeningQuestionBanner
    } = deps;

    function recordEikenAnswerBase(item, isOk, explainHtml, chosenText) {
      if (typeof explainHtml === 'string' && typeof window !== 'undefined' && window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.sanitizeBulletCircledNumbers === 'function') {
        explainHtml = window.EigoFlowStageReadingGuide.sanitizeBulletCircledNumbers(explainHtml);
      }
      if (app.EK) app.EK._p612LastOk = !!isOk;
      try { if (typeof window !== 'undefined' && typeof window._p458FreezeTargetGauge === 'function') window._p458FreezeTargetGauge(!!isOk); } catch (_) {}
      app.EK.answered = true;
      if (!isOk && item && window.EigoFlowCoreModals && typeof window.EigoFlowCoreModals.recordPracticeGrammarMiss === 'function') {
        window.EigoFlowCoreModals.recordPracticeGrammarMiss(item, app.EK.kind === 'mock' ? 'mock' : 'eiken', getLocalDateStr(new Date()));
      }
      const wm = ekWeakMap();
      const p751ScriptAssisted = !!(isOk && !app.EK.reviewMode && item._part === 'listening' && (item._p617ViewedScriptBeforeAnswer || app.EK._p620UsedScript || (app.DATA && app.DATA.settings && app.DATA.settings.silentMode)));
      if (app.EK.partStats && app.EK.partStats[item._part] && !p751ScriptAssisted) { app.EK.partStats[item._part].tot++; if (isOk) app.EK.partStats[item._part].ok++; }
      const sm = kmState().eikenSolved;
      let linkedUnitTitle = '';
      let conqueredNowTotal = 0;
      let p98SpeedMsg = '';
      let p98SpeedFast = false;
      let p104ElapsedMs = 0;
      let p104StdMs = 0;
      let p104FsrsBadge = '';
      if (isOk) {
        app.EK._p586OkStreak = (app.EK._p586OkStreak || 0) + 1;
        if (app.EK._p97InRevenge) {
          if (!app.EK._p97FixedIds) app.EK._p97FixedIds = {};
          app.EK._p97FixedIds[item.id] = true;
          try {
            const ksRev = kmState();
            const todayRev = getLocalDateStr(new Date());
            if (!ksRev.revengeFixedToday || ksRev.revengeFixedToday.date !== todayRev) {
              ksRev.revengeFixedToday = { date: todayRev, ids: {} };
            }
            ksRev.revengeFixedToday.ids[item.id] = true;
          } catch (_) {}
          const baseTot220 = app.EK._p97BaseTotal || app.EK.queue.length;
          const fCnt220 = Object.keys(app.EK._p97FixedIds).length;
          if ($('ekOkCnt')) $('ekOkCnt').textContent = String(Math.min(baseTot220, app.EK.ok + fCnt220));
          if ($('ekNgCnt')) $('ekNgCnt').textContent = String(Math.max(0, app.EK.ng - fCnt220));
        } else {
          app.EK.ok++;
          if (app.EK.kind !== 'mock' && !app.EK.reviewMode && app.EK._p98QStartAt) {
            const rawElapsedMs = (item._part === 'listening' && typeof app.EK._p458FrozenElapsedMs === 'number')
              ? app.EK._p458FrozenElapsedMs
              : Math.max(0, Date.now() - app.EK._p98QStartAt);
            const elapsedMs = Math.min(300000, Math.round(rawElapsedMs / 100) * 100);
            const stdMs = p98GetStdTimeMs(item._part);
            const ks98 = kmState();
            if (!ks98.slowMasterMap) ks98.slowMasterMap = {};
            const isReviewSession536 = !!(
              app.EK && (
                /_fsrs_due$|_leech_review$|weak|revenge|review/i.test(String(app.EK.partKey || '')) ||
                app.EK.kind === 'weak' ||
                app.EK.reviewMode ||
                app.EK._p97InRevenge ||
                /忘れかけ復習|要復習|リベンジ/.test(String(app.EK.title || ''))
              )
            );
            const hasPriorHistory536 = !!(
              (sm && sm[item.id] > 0) ||
              (wm && wm[item.id] > 0) ||
              (ks98.fsrs && ks98.fsrs['ek:' + item.id]) ||
              ks98.slowMasterMap[item.id]
            );
            const isFirstSeen505 = !(sm && sm[item.id] > 0);
            const isTrulyFirstSeen536 = isFirstSeen505 && !isReviewSession536 && !hasPriorHistory536;
            const sec588 = Math.max(1, Math.round(elapsedMs / 1000));
            const stdSec536 = Math.max(1, Math.round(stdMs / 1000));
            const overSec536 = Math.max(0, sec588 - stdSec536);
            let okPoint536 = '';
            if ((item._part === 'vocab' || item._part === 'order') && typeof ekFindRelatedUnit === 'function') {
              try {
                const ru536 = ekFindRelatedUnit(app.EK.grade, item);
                if (ru536 && ru536.title) {
                  okPoint536 = ((rawTitle718, it718) => {
  const cleaned = String(rawTitle718 || '').replace(/^Unit\s*[0-9A-Za-z-]+\s*[：:]\s*/i, '').trim();
  if (!cleaned) return '';
  if (!/[・／/]/.test(cleaned) && !/まとめ/.test(cleaned)) return cleaned;
  const parts = cleaned.split(/[・／/]/).map(s => s.trim()).filter(s => s && !/まとめ/.test(s));
  const hay = [it718 && it718.q, it718 && it718.full, it718 && it718.exp, (it718 && Array.isArray(it718.opts) && typeof it718.ans === 'number' ? it718.opts[it718.ans] : '')].filter(Boolean).join(' ');
  const hayLow = hay.toLowerCase();
  for (const p of parts) {
    const pLow = p.toLowerCase();
    if (pLow === '間接疑問文' && (/間接疑問|tell me|knows+(?:what|where|when|who|how|why)/i.test(hay))) return p;
    if (pLow === 'so that' && /sos+that|sos+w+s+that/i.test(hay)) return p;
    if (pLow === '関係代名詞' && /関係代名詞/.test(hay)) return p;
    if (pLow === 'want to' && /want(?:s|ed)?s+to/i.test(hay)) return p;
    if (pLow === '前置詞' && /前置詞/.test(hay)) return p;
    if (p.length >= 2 && (hay.includes(p) || hayLow.includes(pLow))) return p;
  }
  return '';
})(ru536.title, item);
                }
              } catch (_) {}
            }
            const pointSuffix536 = okPoint536 ? `｜ポイント：${okPoint536}` : '';
            p104ElapsedMs = elapsedMs;
            p104StdMs = stdMs;
            if (!Array.isArray(app.EK._p116ElapsedList)) app.EK._p116ElapsedList = [];
            app.EK._p116ElapsedList.push({ ms: elapsedMs, stdMs });
            if (app.EK && app.EK._p620UsedScript) {
              p98SpeedMsg = '📖 文字で確認して正解！次は音声だけで聞いてみよう';
            } else if (isReviewSession536 && elapsedMs < 300000) {
              if (elapsedMs > stdMs) {
                ks98.slowMasterMap[item.id] = { ms: elapsedMs, stdMs, part: item._part, grade: app.EK.grade, at: Date.now() };
                p98SpeedMsg = overSec536 > 0
                  ? `🧠 ${sec588}秒で思い出せた！（目安${stdSec536}秒まであと${overSec536}秒${pointSuffix536}）`
                  : `🧠 ${sec588}秒で思い出せた！${okPoint536 ? `（ポイント：${okPoint536}）` : ''}`;
              } else {
                if (ks98.slowMasterMap[item.id]) delete ks98.slowMasterMap[item.id];
                p98SpeedMsg = `🧠 ${sec588}秒で思い出せた！（目安${stdSec536}秒以内・記憶が定着${pointSuffix536}）`;
              }
            } else if (elapsedMs > stdMs && elapsedMs < 300000) {
              if (isTrulyFirstSeen536) {
                const baseFirst536 = `⏱ ${sec588}秒・初見クリア！`;
                p98SpeedMsg = overSec536 > 0
                  ? `${baseFirst536}（目安${stdSec536}秒まであと${overSec536}秒${pointSuffix536}）`
                  : (okPoint536 ? `${baseFirst536}（ポイント：${okPoint536}）` : baseFirst536);
              } else {
                ks98.slowMasterMap[item.id] = { ms: elapsedMs, stdMs, part: item._part, grade: app.EK.grade, at: Date.now() };
                p98SpeedMsg = overSec536 > 0
                  ? `⏱ ${sec588}秒で正解！（目安${stdSec536}秒まであと${overSec536}秒${pointSuffix536}）`
                  : `⏱ ${sec588}秒（目標${stdSec536}秒）`;
              }
            } else if (ks98.slowMasterMap[item.id]) {
              delete ks98.slowMasterMap[item.id];
              p98SpeedFast = true;
              p98SpeedMsg = `⚡ ${sec588}秒・スラスラ正解！`;
            }
          }
        }
      const isRo743 = typeof window !== 'undefined' && Boolean(window.__EIGO_FLOW_READONLY__);
      if (!isRo743) {
        if (p751ScriptAssisted) {
          wm[item.id] = Math.max(1, wm[item.id] || 0);
        } else {
          sm[item.id] = (sm[item.id] || 0) + 1;
          if (wm[item.id] > 0) {
            const isRev464 = !!(app.EK && (app.EK.kind === 'weak' || app.EK.reviewMode || app.EK._p97InRevenge || app.EK.partKey === 'weak'));
            wm[item.id] = isRev464 ? 0 : Math.max(0, wm[item.id] - 1);
            if (wm[item.id] === 0) {
              delete wm[item.id];
              conqueredNowTotal = p67RecordConquered(item.id);
              app.EK.conqueredThisRun = Math.min(app.EK.ok || 0, (app.EK.conqueredThisRun || 0) + 1);
              p67LaunchConfetti();
            }
          }
        }
      }
        sfx.ok();
      } else {
        app.EK._p586OkStreak = 0;
        if (app.EK._p97InRevenge) {
          if (!app.EK._p97RevengeAttempts) app.EK._p97RevengeAttempts = {};
          const att = (app.EK._p97RevengeAttempts[item.id] || 0) + 1;
          app.EK._p97RevengeAttempts[item.id] = att;
          if (att < 5) {
            const reItem = p90ShuffleChoiceQueue([item])[0];
            app.EK.queue.push(reItem);
          }
        } else {
          app.EK.ng++;
          app.EK.missed.push(item);
          if (!Array.isArray(app.EK._p310MissDetails)) app.EK._p310MissDetails = [];
          const isIdk310 = chosenText === '（分からない）';
          const isIdkAny789 = isIdk310 || (typeof chosenText === 'string' && /分からない|わからない/.test(chosenText));
          const corOpt310 = (Array.isArray(item.opts) && typeof item.ans === 'number' && item.opts[item.ans])
            ? String(item.opts[item.ans])
            : String(item.full || item.ans || '');
          const clipClean107 = (raw, maxLen) => {
            const txt = String(raw || '').replace(/\s+/g, ' ').trim();
            if (txt.length <= maxLen) return txt;
            let cut = txt.slice(0, maxLen);
            const openIdx = cut.lastIndexOf('（');
            if (openIdx > 0 && cut.lastIndexOf('）') < openIdx) {
              cut = cut.slice(0, openIdx).trim();
            } else {
              const mBound = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('、'), cut.lastIndexOf(' '), cut.lastIndexOf('）'), cut.lastIndexOf(')'));
              if (mBound >= Math.floor(maxLen * 0.55)) cut = cut.slice(0, mBound + (cut[mBound] === ' ' ? 0 : 1)).trim();
            }
            return cut.replace(/[（(\s]+$/, '') + '…';
          };
          const qNum107 = (typeof app.EK.idx === 'number' && app.EK.idx >= 0) ? (app.EK.idx + 1) : 0;
          const promptRaw107 = String(item.q || item.ja || item.script || '').trim().split(/\r?\n/).slice(0, 2).join(' / ');
          const expRaw107 = String(item.scriptJa || item.ja || item.exp || '').trim();
          app.EK._p310MissDetails.push({
            id: item.id || '',
            qNum: qNum107,
            part: item._part || app.EK.partKey || '',
            prompt: clipClean107(promptRaw107, 110),
            chosen: isIdkAny789 ? '（分からない）' : (String(chosenText || '').trim() || '（未選択）'),
            isIdk: isIdkAny789,
            correct: corOpt310,
            exp: clipClean107(expRaw107, 140),
            expFull: expRaw107,
            script: String(item.script || '').trim(),
            audio: Array.isArray(item.audio) ? item.audio : null
          });
        }
        const isRo580 = typeof window !== 'undefined' && Boolean(window.__EIGO_FLOW_READONLY__);
        if (!isRo580) {
          wm[item.id] = (wm[item.id] || 0) + 1;
          if (!app.EK._p97InRevenge && !app.EK.reviewMode && item && typeof kmRecordMistakeLog === 'function') {
            try {
              kmRecordMistakeLog(buildEikenMistakeLogEntry(item, app.EK.grade || (kmState().targetGrade) || '3', chosenText));
            } catch (_) {}
          }
        }
        if (!isRo580 && (item._part === 'vocab' || item._part === 'order')) {
          const relUnit = ekFindRelatedUnit(app.EK.grade, item);
          if (relUnit && relUnit.grammar && relUnit.grammar.length) {
            const ks = kmState();
            const gRow = relUnit.grammar[0];
            ks.weak[gRow[0]] = (ks.weak[gRow[0]] || 0) + 1;
            delete ks.scanned[gRow[0]];
            kmRecordSrs(gRow[0], false);
            if (ks.passed[`${relUnit.id}_unit_test`]) {
              delete ks.passed[`${relUnit.id}_unit_test`];
              ks.provisional[`${relUnit.id}_unit_test`] = true;
            }
            linkedUnitTitle = relUnit.title;
          }
        }
        sfx.nudge();
      }
      const isRo743Post = typeof window !== 'undefined' && Boolean(window.__EIGO_FLOW_READONLY__);
      let p106LeechEl = null;
      if (!isRo743Post && !app.EK.reviewMode && !p751ScriptAssisted && item && item.id) {
        let sibKey105 = '';
        if (item.passageId) sibKey105 = 'passage:' + item.passageId;
        else if (typeof item.ans === 'number' && Array.isArray(item.opts) && item.opts[item.ans]) {
          const ansWord = String(item.opts[item.ans]).trim().toLowerCase().replace(/[^a-z']/g, '');
          if (ansWord.length >= 3) sibKey105 = 'word:' + ansWord;
        }
        const lbl106 = item.full || (typeof item.ans === 'string' ? item.ans : (Array.isArray(item.opts) && item.opts[item.ans] ? item.opts[item.ans] : item.id));
        const fsrsOut = p104RecordFsrs('ek:' + item.id, isOk, p104ElapsedMs, p104StdMs, {
          domain: 'eiken_' + (item._part || 'vocab'),
          grade: app.EK.grade || '',
          label: String(lbl106 || '').slice(0, 60),
          siblingKey: sibKey105,
          usedHint: !!app.EK._p97InRevenge
        });
        if (fsrsOut && fsrsOut.badge) p104FsrsBadge = fsrsOut.badge;
        if (!isOk && fsrsOut && fsrsOut.card && typeof p106BuildLeechRescueBox === 'function') {
          p106LeechEl = p106BuildLeechRescueBox(item, fsrsOut.card, app.EK.grade);
        }
      }
      if (!app.EK._p301AnsweredMap || typeof app.EK._p301AnsweredMap !== 'object') app.EK._p301AnsweredMap = {};
      const alreadyAnswered301 = !!(item && item.id && app.EK._p301AnsweredMap[item.id] && !app.EK._p97InRevenge);
      if (!alreadyAnswered301) {
        if (item && item.id) app.EK._p301AnsweredMap[item.id] = true;
        if (!isRo743Post && !app.EK.reviewMode && !app.EK._p97InRevenge && typeof recordStudyActivity === 'function') {
          try {
            const charsDelta = isOk ? String((item && (item.full || (typeof item.ans === 'string' ? item.ans : ''))) || '').length : 0;
            recordStudyActivity(charsDelta, 0);
          } catch (_) {}
        }
      }
      if (app.EK && app.EK._p259Resumed) { app.EK._p259Resumed = false; try { document.querySelectorAll('.p259-resume-banner').forEach(n => { n.hidden = true; }); } catch (_) {} }
      if (!isRo743Post && window._p259 && typeof window._p259.savePartResume === 'function') {
        window._p259.savePartResume();
      }
      if (!isRo743Post && item && item._part === 'reading' && item.passageId && window.EigoFlowReadingGrammarCycle && typeof window.EigoFlowReadingGrammarCycle.recordReadingGrammarEncounter === 'function') {
        window.EigoFlowReadingGrammarCycle.recordReadingGrammarEncounter(kmState(), item.passageId, window.EIGO_FLOW_READING_VOCAB_BRIDGE, null);
      }
      saveData();
      updateEikenHomeBadge();
      applySettingsUI();
      const sa751Disp = (Number(app.EK._p617ScriptAssistedOk) || 0) + (p751ScriptAssisted ? 1 : 0);
      $('ekOkCnt').textContent = sa751Disp > 0 ? `${Math.max(0, app.EK.ok - sa751Disp)}（読解確認 ${sa751Disp}）` : String(app.EK.ok);
      $('ekNgCnt').textContent = String(app.EK.ng);

      const k13RecExp = (item._part === 'reading' && !app.EK.reviewMode && item.passageId)
        ? (((kmState().readingReadAloudDone) || {})[item.passageId] || {})
        : null;
      const k13EvExp = (k13RecExp && typeof k13EvaluateReadingClear === 'function')
        ? k13EvaluateReadingClear(k13RecExp, !soundAllowed())
        : null;
      const k13ExpBox = (item._part === 'reading' && !app.EK.reviewMode && typeof k13BuildStepBadgeRow === 'function')
        ? el('div', { style: 'margin-bottom:5px;' },
            k13BuildStepBadgeRow(k13RecExp, !soundAllowed()),
            (soundAllowed() && k13EvExp && !k13EvExp.masterStamped && item.passage)
              ? el('button', {
                  type: 'button', class: 'btn xs primary', style: 'margin-top:3px;font-weight:800;',
                  onclick: (ev) => {
                    const sents = (window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.splitPassageSentences === 'function')
                      ? window.EigoFlowReadingSlashFlow.splitPassageSentences(item.passage)
                      : String(item.passage || '').replace(/\b(a|p)\.m\./gi, m => m.replace(/\./g, '\u0000')).replace(/\b(Mr|Mrs|Ms|Dr|St|Mt|No|vs|etc)\./g, m => m.replace(/\./g, '\u0000')).split(/\n+|(?<=[.!?])\s+/).map(s => s.replace(/\u0000/g, '.').trim()).filter(Boolean);
                    if (typeof k13RecordReadingAction === 'function') k13RecordReadingAction(item.passageId, 'overlapped', { practiceCount: 1 });
                    if (typeof window._k13SyncActiveReadingUi === 'function') window._k13SyncActiveReadingUi();
                    if (ev && ev.currentTarget) ev.currentTarget.remove();
                    k13ExpBox.replaceChildren(k13BuildStepBadgeRow((kmState().readingReadAloudDone || {})[item.passageId], false));
                    if (sents.length) p101PlayOverlapSequence(sents, null);
                  }
                }, '🗣️ 1タップ重ね音読で「🏅 音読マスター印」を獲得！')
              : null
          )
        : null;

      const p617ScriptAssisted = !!(isOk && !app.EK.reviewMode && item._part === 'listening' && (item._p617ViewedScriptBeforeAnswer || app.EK._p620UsedScript || (app.DATA && app.DATA.settings && app.DATA.settings.silentMode)));
      const p643GetTopicLabel = () => {
        let lbl = '';
        if ((item._part === 'vocab' || item._part === 'order') && typeof ekFindRelatedUnit === 'function') {
          try {
            const ru586 = ekFindRelatedUnit(app.EK.grade, item);
            if (ru586 && ru586.title) {
              lbl = ((rawTitle718, it718) => {
  const cleaned = String(rawTitle718 || '').replace(/^Unit\s*[0-9A-Za-z-]+\s*[：:]\s*/i, '').trim();
  if (!cleaned) return '';
  if (!/[・／/]/.test(cleaned) && !/まとめ/.test(cleaned)) return cleaned;
  const parts = cleaned.split(/[・／/]/).map(s => s.trim()).filter(s => s && !/まとめ/.test(s));
  const hay = [it718 && it718.q, it718 && it718.full, it718 && it718.exp, (it718 && Array.isArray(it718.opts) && typeof it718.ans === 'number' ? it718.opts[it718.ans] : '')].filter(Boolean).join(' ');
  const hayLow = hay.toLowerCase();
  for (const p of parts) {
    const pLow = p.toLowerCase();
    if (pLow === '間接疑問文' && (/間接疑問|tell me|knows+(?:what|where|when|who|how|why)/i.test(hay))) return p;
    if (pLow === 'so that' && /sos+that|sos+w+s+that/i.test(hay)) return p;
    if (pLow === '関係代名詞' && /関係代名詞/.test(hay)) return p;
    if (pLow === 'want to' && /want(?:s|ed)?s+to/i.test(hay)) return p;
    if (pLow === '前置詞' && /前置詞/.test(hay)) return p;
    if (p.length >= 2 && (hay.includes(p) || hayLow.includes(pLow))) return p;
  }
  return '';
})(ru586.title, item);
            }
          } catch (_) {}
        } else if (item._part === 'reading' && item.passageTitle) {
          const cleanTitle664 = String(item.passageTitle).replace(/^【[^】]*】\s*/, '').replace(/[「」]/g, '').trim();
          if (cleanTitle664.length <= 28) {
            lbl = cleanTitle664;
          } else {
            const cut664 = cleanTitle664.slice(0, 28).replace(/\s+\S*$/, '').trim();
            lbl = (cut664 || cleanTitle664.slice(0, 24)) + '…';
          }
        } else if (item._part === 'listening') {
          lbl = 'リスニング聞き取り';
        }
        if (!lbl) {
          const ansTxt586 = (Array.isArray(item.opts) && typeof item.ans === 'number' && item.opts[item.ans])
            ? String(item.opts[item.ans]).trim()
            : '';
          if (ansTxt586 && ansTxt586.length <= 22) lbl = ansTxt586;
        }
        return lbl;
      };
      if (!isOk && !app.EK.reviewMode) {
        const missLbl643 = p643GetTopicLabel();
        if (missLbl643) {
          if (!app.EK._p643MissedLabels || typeof app.EK._p643MissedLabels !== 'object') app.EK._p643MissedLabels = {};
          app.EK._p643MissedLabels[missLbl643] = true;
        }
      }
      const p586ConcreteLabel = (isOk && !app.EK.reviewMode)
        ? (() => {
            if (p617ScriptAssisted) {
              app.EK._p617ScriptAssistedOk = (Number(app.EK._p617ScriptAssistedOk) || 0) + 1;
              return '';
            }
            const lbl = p643GetTopicLabel();
            if (lbl && !(app.EK._p643MissedLabels && app.EK._p643MissedLabels[lbl])) {
              if (!Array.isArray(app.EK._p586MasteredPoints)) app.EK._p586MasteredPoints = [];
              if (!app.EK._p586MasteredPoints.includes(lbl) && app.EK._p586MasteredPoints.length < 6) {
                app.EK._p586MasteredPoints.push(lbl);
              }
            }
            return lbl;
          })()
        : '';
      const p643HadRecentMiss = !!(isOk && !app.EK.reviewMode && p586ConcreteLabel && app.EK._p643MissedLabels && app.EK._p643MissedLabels[p586ConcreteLabel]);
      if (p643HadRecentMiss) delete app.EK._p643MissedLabels[p586ConcreteLabel];
      const p664PassageOkN = (isOk && !app.EK.reviewMode && item._part === 'reading')
        ? (() => {
            const pk664 = String(item.passageTitle || item.passage || '').trim() || '__reading__';
            if (!app.EK._p664PassageOkCount || typeof app.EK._p664PassageOkCount !== 'object') app.EK._p664PassageOkCount = {};
            app.EK._p664PassageOkCount[pk664] = (Number(app.EK._p664PassageOkCount[pk664]) || 0) + 1;
            return app.EK._p664PassageOkCount[pk664];
          })()
        : 0;
      const p586PraiseText = (isOk && !app.EK.reviewMode)
        ? (() => {
            if (p617ScriptAssisted) return '📖 スクリプトを見て正解！（次は音だけで挑戦しよう）';
            if (p643HadRecentMiss) return `🌱 さっき間違えた「${p586ConcreteLabel}」、今回はできたね！`;
            const st586 = app.EK._p586OkStreak || 1;
            if (conqueredNowTotal > 0) {
              return p586ConcreteLabel
                ? `🌟 前に間違えた「${p586ConcreteLabel}」を克服！自分の力になった！`
                : '🌟 前に間違えた1問を克服！確実に力がついています！';
            }
            if (st586 >= 3) {
              if (item._part === 'reading' && p586ConcreteLabel && p664PassageOkN >= 2) {
                return `🔥 ${st586}問連続正解！「${p586ConcreteLabel}」の${p664PassageOkN}問目も迷わずクリア！`;
              }
              return p586ConcreteLabel
                ? `🔥 ${st586}問連続正解！「${p586ConcreteLabel}」も迷わずクリア！`
                : `🔥 ${st586}問連続正解！この調子でバッチリ！`;
            }
            if (item._part === 'reading' && p586ConcreteLabel) {
              if (p664PassageOkN === 1) return `👏 「${p586ConcreteLabel}」の1問目、本文からバッチリ読み取れた！`;
              if (p664PassageOkN === 2) return `✨ 「${p586ConcreteLabel}」の2問目も根拠を的確につかめた！`;
              return `🎯 「${p586ConcreteLabel}」で${p664PassageOkN}問目もクリア！読み取りが安定してる！`;
            }
            if (p586ConcreteLabel) return `👏 「${p586ConcreteLabel}」がバッチリ分かった！`;
            return '👏 しっかり理解して正解！着実に積み上がっています';
          })()
        : '';
      const p586OkSavedNotice = (isOk && !app.EK.reviewMode)
        ? (() => {
            if (p617ScriptAssisted) {
              return isRo743Post
                ? '🔒 確認モードのため保存されません（スクリプト確認後の回答は「読解で確認」扱いとなり、通常のリスニング正解率・定着記録には数えず苦手リベンジ対象に残ります）'
                : '📖 読解で確認として扱いました（通常のリスニング正解率・定着記録には数えず、音声だけで再挑戦できるよう苦手リベンジ対象に残します）';
            }
            if (isRo743Post) {
              return '🔒 確認モードのため保存されません（通常なら正解が記録されます）';
            }
            const g586 = String(app.EK.grade || (kmState().targetGrade) || '3');
            const solvedCnt586 = Object.keys(sm || {}).length;
            const weakCnt586 = typeof countGradeEikenWeak === 'function' ? countGradeEikenWeak(wm, g586) : 0;
            const weakPart586 = weakCnt586 > 0 ? `／${g586}級苦手あと${weakCnt586}問` : `／${g586}級苦手ゼロ✨`;
            return `💾 正解を記録しました（累計マスター ${solvedCnt586}問${weakPart586}）`;
          })()
        : '';
      const p217SavedNotice = (!isOk && !app.EK.reviewMode)
        ? (() => {
            if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) {
              return '🔒 確認モードのため保存されません（通常なら苦手リベンジと間違いの記録に追加されます）';
            }
            const g217 = String(app.EK.grade || (kmState().targetGrade) || '3');
            let weakCnt217 = countGradeEikenWeak(wm, g217);
            try {
              if (window._p259 && typeof window._p259.buildWeakRevengeQueue === 'function') {
                const pv217 = window._p259.buildWeakRevengeQueue(g217);
                if (pv217 && typeof pv217.totalWeak === 'number') weakCnt217 = pv217.totalWeak;
              }
            } catch (_) {}
            weakCnt217 = Math.max(1, weakCnt217);
            if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) {
              return '🔒 確認モードのため苦手ノート・記録には保存していません';
            }
            return `📌 「苦手リベンジ（${g217}級：あと${weakCnt217}問／正解すると減ります）」と「間違いの記録」に保存しました`;
          })()
        : '';

      const p256ReadPointBox = (item._part === 'reading' && !isOk)
        ? (() => {
            const correctOpt = (Array.isArray(item.opts) && typeof item.ans === 'number' && item.opts[item.ans]) ? String(item.opts[item.ans]) : '';
            const hasChosen = !!(chosenText && chosenText !== '（分からない）');
            const chosenNote = hasChosen ? ` ／ 選んだ答え：${chosenText}` : '';
            const hasReadJaBox649 = !!(window.EigoFlowReadingJa && typeof window.EigoFlowReadingJa.buildBox === 'function');
            const qJa627 = (!hasReadJaBox649 && window.EigoFlowReadingJa && typeof window.EigoFlowReadingJa.getQuestionJa === 'function')
              ? window.EigoFlowReadingJa.getQuestionJa(item)
              : '';
            const mExpCore449 = String(item.exp || '').match(/【正解の理由】([^【]+)/);
            const expCore449 = mExpCore449 ? mExpCore449[1].trim() : '';
            const chosenWhy461 = (typeof window !== 'undefined' && window.EigoFlowDistractorWhy && typeof window.EigoFlowDistractorWhy.buildChosenReadingWrongReason === 'function')
              ? window.EigoFlowDistractorWhy.buildChosenReadingWrongReason(item, chosenText, correctOpt)
              : '';
            const wrongReason627 = chosenWhy461 || (expCore449
              ? (hasChosen ? `選んだ「${chosenText}」は違います。${expCore449}` : expCore449)
              : (hasChosen
                  ? `選んだ「${chosenText}」は本文の内容と異なります。本文の🔍ハイライト箇所と正解「${correctOpt}」を見比べよう。`
                  : `本文の🔍ハイライト箇所と正解「${correctOpt}」を見比べよう。`));
            return el('div', { class: 'p256-reading-point-box', style: 'margin-bottom:6px;padding:7px 10px;border-radius:8px;background:#f0fdf4;border:1px solid #86efac;font-size:0.8rem;color:#14532d;line-height:1.55;' },
              el('div', { style: 'font-weight:800;' }, `📖 読解ポイント：正解は「${correctOpt}」${chosenNote}`),
              qJa627 ? el('div', { class: 'p627-wrong-q-ja', style: 'margin-top:3px;color:#1e3a8a;font-weight:700;' }, `❓ 設問の和訳：${qJa627}`) : null,
              el('div', { class: 'p627-wrong-reason-ja', style: 'margin-top:3px;color:#7f1d1d;font-weight:700;' }, `💡 誤答の理由：${wrongReason627}`)
            );
          })()
        : null;
      const isIdk = !isOk && (chosenText === '（分からない）' || (typeof chosenText === 'string' && /分からない|わからない/.test(chosenText)));
      const correctNum = (typeof item.ans === 'number') ? (item.ans + 1) : '';
      const correctOpt = (Array.isArray(item.opts) && typeof item.ans === 'number' && item.opts[item.ans]) ? String(item.opts[item.ans]) : '';
      const headingColor = isOk ? 'var(--ok)' : (isIdk ? '#0369a1' : 'var(--danger)');
      const mergeFastCorrect49 = !!(isOk && p98SpeedFast && p98SpeedMsg && !p617ScriptAssisted && item._part !== 'listening');
      const headingText = isOk
        ? (app.EK._p97InRevenge
            ? (mergeFastCorrect49 ? `⭕ リベンジ正解！ ${p98SpeedMsg}` : '⭕ リベンジ正解！その場で克服！')
            : (mergeFastCorrect49 ? `⭕ ${p98SpeedMsg}` : '⭕ 正解！'))
        : (isIdk
            ? (correctOpt ? `📖 大丈夫、ここで覚えよう。正解は ${correctNum}番「${correctOpt}」だよ。` : '📖 大丈夫、ここで覚えよう。正解と解説を確認しよう。')
            : (isRo743Post
                ? (correctOpt ? `❌ おしい！正解は ${correctNum}番「${correctOpt}」だよ` : '❌ おしい！正解と解説を確認しよう')
                : (correctOpt ? `❌ おしい！正解は ${correctNum}番「${correctOpt}」だよ（あとでリベンジ）` : '❌ おしい！（このあと即リベンジ＆苦手リストに登録）')));
      const p315LisQBanner = (item._part === 'listening') ? p315BuildListeningQuestionBanner(item) : null;
      const p650BuildListeningPointLine = (it, ansOpt) => {
        let rawExp = String((it && it.exp) || '').trim();
        if (!rawExp || /選択肢を絞る練習を続けましょう|本番でも同じくらい聞き取れるよう/.test(rawExp)) return '';
        if (typeof window !== 'undefined' && window.EigoFlowAnswerFeedback && typeof window.EigoFlowAnswerFeedback.stripGenericWrongTemplates === 'function') {
          rawExp = window.EigoFlowAnswerFeedback.stripGenericWrongTemplates(rawExp);
        }
        if (it && (it.scriptJa || it.ja) && /(?:^|\s)2\.\s*和訳：/.test(rawExp)) {
          rawExp = rawExp.replace(/\s*2\.\s*和訳：[^\n]*?(?=\s*[3-9]\.|$)/, '').trim();
        }
        if (/(?:^|\s)[1-9]\.\s*/.test(rawExp)) {
          let seq439 = 0;
          rawExp = rawExp.replace(/(^|\s)[1-9]\.(\s*)/g, (_, sp, after) => {
            seq439 += 1;
            return sp + seq439 + '.' + after;
          }).replace(/\s{2,}/g, ' ').trim();
        }
        const scr = String((it && it.script) || '').trim();
        const cueTags = [];
        if (/\b(?:but|however|instead|actually|usually|only|not|never)\b/i.test(scr)) cueTags.push('逆接・変更に注意');
        if (/\b(?:\d{1,2}:\d{2}|ten|twenty|thirty|forty|fifty|hundred|dollars?|yen|minutes?|hours?|o'clock|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)\b/i.test(scr)) cueTags.push('数字・日時');
        const tagSuffix = cueTags.length ? `・${cueTags.join('／')}` : '';
        const ansPart = (ansOpt && !headingText.includes('正解は')) ? ` → 正解「${ansOpt}」` : '';
        return `🎧 聞き取りポイント（思考の道筋${tagSuffix}）：${rawExp}${ansPart}`;
      };
      const p465LisFullJaBox = (item._part === 'listening' && (item.scriptJa || item.ja)) ? (() => {
        const fullJa = String(item.scriptJa || item.ja || '').replace(/\s*\/\s*/g, '\n').trim();
        const listenPointLine = p650BuildListeningPointLine(item, correctOpt);
        return el('div', { class: 'p465-listening-full-ja', style: 'margin:6px 0;padding:8px 10px;border-radius:8px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.82rem;color:#1e293b;line-height:1.55;' },
          el('div', { style: 'font-weight:800;color:#0f172a;margin-bottom:3px;' }, '🇯🇵 台本全文の日本語訳'),
          el('div', { style: 'white-space:pre-line;' }, fullJa),
          listenPointLine ? el('div', { class: 'p650-listening-point', style: 'margin-top:5px;padding-top:5px;border-top:1px dashed #cbd5e1;color:#0f766e;font-weight:700;' }, listenPointLine) : null
        );
      })() : null;
      const rawExpTrim776 = String(item.exp || '').trim();
      const explainTrim776 = String(explainHtml || '').trim();
      const isDupListeningExp = item._part === 'listening' && (!!p465LisFullJaBox || !(item.scriptJa || item.ja)) && (
        explainTrim776 === rawExpTrim776 ||
        (!!p465LisFullJaBox && rawExpTrim776.length >= 6 && explainTrim776.includes(rawExpTrim776))
      );
      let dedupExplainHtml776 = (!isDupListeningExp && item._part === 'listening' && !!p465LisFullJaBox && rawExpTrim776.length >= 6 && explainTrim776.startsWith(rawExpTrim776))
        ? explainTrim776.slice(rawExpTrim776.length).replace(/^[\s\n／/]+/, '').trim()
        : explainHtml;
      if (item._part === 'listening' && dedupExplainHtml776 && item.script) {
        const scrNorm675 = String(item.script).replace(/\s+/g, ' ').trim();
        const expNorm675 = String(dedupExplainHtml776).replace(/\s+/g, ' ').trim();
        if (scrNorm675.length >= 16 && expNorm675 === scrNorm675) {
          dedupExplainHtml776 = '';
        }
      }
      if (dedupExplainHtml776 && typeof window !== 'undefined' && window.EigoFlowAnswerFeedback && typeof window.EigoFlowAnswerFeedback.renumberWrongReasonsForDisplay === 'function') {
        dedupExplainHtml776 = window.EigoFlowAnswerFeedback.renumberWrongReasonsForDisplay(dedupExplainHtml776, item && item.opts);
      }
      if (dedupExplainHtml776 && item && item._part === 'reading' && !isOk && chosenText && chosenText !== '（分からない）' && dedupExplainHtml776.includes('【バツの理由】')) {
        const bIdx755 = dedupExplainHtml776.indexOf('【バツの理由】');
        const head755 = dedupExplainHtml776.slice(0, bIdx755);
        const tail755 = dedupExplainHtml776.slice(bIdx755 + '【バツの理由】'.length).trim();
        const norm755 = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9\u3040-\u9fff]+/g, ' ').trim();
        const cNorm755 = norm755(chosenText);
        if (cNorm755) {
          const segs755 = tail755.replace(/([。！？）\)\s])([1-4]\.\s)/g, '$1\n$2').split(/\n/).map(s => s.trim()).filter(Boolean);
          const kept755 = segs755.filter(seg => {
            const label755 = seg.split(/[：:]/)[0] || '';
            const lNorm755 = norm755(label755.replace(/^[1-4]\.\s*/, ''));
            return !(lNorm755 && (lNorm755 === cNorm755 || lNorm755.includes(cNorm755) || cNorm755.includes(lNorm755)));
          });
          if (kept755.length < segs755.length) {
            dedupExplainHtml776 = (kept755.length > 0 ? (head755 + '【バツの理由】' + kept755.join(' ')) : head755).trim();
          }
        }
      }
      const ex = $('ekExplainBox');
      ex.hidden = false;
      if (ex.classList && typeof ex.classList.add === 'function') ex.classList.add('ek-explain-inplace');
      const stWrap755 = $('ekStageWrap');
      if (stWrap755 && stWrap755.dataset) stWrap755.dataset.answered = '1';
      if (ex.style) {
        ex.style.paddingBottom = '92px';
        if (item && item._part === 'reading') ex.style.paddingBottom = '16px';
        ex.style.scrollMarginTop = '72px';
      }
      if (stWrap755 && stWrap755.style && item && item._part === 'reading') {
        stWrap755.style.paddingBottom = '148px';
      }
      const p659OrderDiffBox = (typeof window !== 'undefined' && window.EigoFlowAnswerFeedback && typeof window.EigoFlowAnswerFeedback.buildOrderDiffAndGlossaryBox === 'function')
        ? window.EigoFlowAnswerFeedback.buildOrderDiffAndGlossaryBox(el, item, isOk, chosenText, dedupExplainHtml776, { omitGlossary: true })
        : null;
      const p698OrderGlossaryBox = (typeof window !== 'undefined' && window.EigoFlowAnswerFeedback && typeof window.EigoFlowAnswerFeedback.buildOrderGlossaryBox === 'function')
        ? window.EigoFlowAnswerFeedback.buildOrderGlossaryBox(el, item, isOk, dedupExplainHtml776)
        : null;
      if (item._part === 'order' && p659OrderDiffBox && dedupExplainHtml776 && typeof item.ans === 'string' && item.ans.trim()) {
        const ansEsc698 = item.ans.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const stripped698 = String(dedupExplainHtml776).replace(new RegExp('^(?:✅\\s*)?正解[：:]\\s*' + ansEsc698 + '[\\s。．.]*'), '').trim();
        if (stripped698) dedupExplainHtml776 = stripped698;
      }
      const p689OrderJaBox = (item._part === 'order' && item.ja && !String(dedupExplainHtml776 || '').includes('日本語訳：'))
        ? el('div', { class: 'p689-order-ja-line', style: 'margin:4px 0 6px;padding:6px 10px;border-radius:8px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.84rem;color:#0f172a;font-weight:700;line-height:1.5;' }, `🇯🇵 日本語訳：${String(item.ja).trim()}`)
        : null;
      const p738ListeningWhyBox = (item._part === 'listening' && typeof window !== 'undefined' && window.EigoFlowDistractorWhy && typeof window.EigoFlowDistractorWhy.buildListeningDistractorDetail === 'function') ? (() => {
        const det738 = window.EigoFlowDistractorWhy.buildListeningDistractorDetail(item);
        if (!det738 || !Array.isArray(det738.lines) || det738.lines.length === 0) return null;
        return el('div', { class: 'p738-listening-why-box', style: 'margin:6px 0;padding:8px 10px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;font-size:0.8rem;color:#475569;line-height:1.55;' },
          el('div', { style: 'font-weight:800;color:#92400e;margin-bottom:3px;' }, '🔍 ほかの選択肢が違う理由'),
          el('div', { style: 'white-space:pre-line;' }, det738.lines.join('\n'))
        );
      })() : null;
      const upcomingVocabJa767 = (item._part === 'reading' && app.EK && Array.isArray(app.EK.queue))
        ? app.EK.queue.slice(app.EK.idx + 1)
            .filter(q => q && q._p664StepType === 'vocab' && q.passageId && q.passageId === item.passageId && Array.isArray(q.opts) && typeof q.ans === 'number' && q.opts[q.ans])
            .map(q => String(q.opts[q.ans]).trim())
        : [];
      const maskUp767 = (s) => (upcomingVocabJa767.length && window.EigoFlowReadingJa && typeof window.EigoFlowReadingJa.maskUpcomingTerms === 'function')
        ? window.EigoFlowReadingJa.maskUpcomingTerms(s, upcomingVocabJa767)
        : s;
      const safeExplain767 = upcomingVocabJa767.length ? maskUp767(dedupExplainHtml776) : dedupExplainHtml776;
      if (upcomingVocabJa767.length && p256ReadPointBox && typeof p256ReadPointBox.querySelectorAll === 'function') {
        const maskNodes767 = p256ReadPointBox.querySelectorAll('div, span, li');
        for (let mi = 0; mi < maskNodes767.length; mi++) {
          const mn = maskNodes767[mi];
          if (mn && mn.children && mn.children.length === 0 && mn.textContent) mn.textContent = maskUp767(mn.textContent);
        }
      }
      if (upcomingVocabJa767.length) item._p767MaskTerms = upcomingVocabJa767;
      else delete item._p767MaskTerms;
      ex.replaceChildren(
        el('div', { class: 'p268-result-heading', style: 'font-weight:800;margin-bottom:4px;color:' + headingColor + ';' }, headingText),
        p315LisQBanner,
        p465LisFullJaBox,
        p738ListeningWhyBox,
        p256ReadPointBox,
        p659OrderDiffBox,
        p689OrderJaBox,
        (window.EigoFlowReadingJa ? window.EigoFlowReadingJa.buildBox(item) : null),
        k13ExpBox,
        (isDupListeningExp || !safeExplain767) ? null : el('div', { class: 'p268-explain-body' }, safeExplain767),
        p698OrderGlossaryBox,
        (typeof p108BuildHiddenCoreBox === 'function' ? p108BuildHiddenCoreBox(item, isOk, chosenText) : null),
        p106LeechEl,
        (() => {
          const chips547 = [];
          if (p586PraiseText) {
            chips547.push(el('span', { class: 'p586-praise-chip p547-meta-chip is-ok' }, p586PraiseText));
          }
          if (conqueredNowTotal > 0) {
            chips547.push(el('span', { class: 'p67-conquer-banner p547-meta-chip' }, `✨ 苦手克服 計${conqueredNowTotal}問`));
          }
          if (linkedUnitTitle) {
            let uLbl = String(linkedUnitTitle).replace(/^Unit\s*[0-9A-Za-z-]+\s*[：:]\s*/i, '').trim() || linkedUnitTitle;
            if (/how many|複数形/i.test(`${item.q || ''} ${item.exp || ''}`) && !/三単現|三人称単数/.test(`${item.exp || ''}`)) {
              uLbl = uLbl.replace(/^三単現・/, '');
            }
            chips547.push(el('span', { class: 'p222-review-link-notice p547-meta-chip is-warn' }, `📌 関連する文法「${uLbl}」は、次のおすすめ復習に追加しました`));
          }
          if (p98SpeedMsg && !mergeFastCorrect49) {
            const isDupPraise683 = !!(isOk && p586PraiseText && (p617ScriptAssisted || (item._part === 'listening' ? /スラスラ正解|初見クリア|正解！/ : /スラスラ正解|すごい！正解/).test(p98SpeedMsg)));
            if (!isDupPraise683) {
              chips547.push(el('span', { class: 'p547-meta-chip ' + (p98SpeedFast ? 'is-ok' : 'is-warn') }, p98SpeedMsg));
            }
          }
          if (p586OkSavedNotice) {
            chips547.push(el('span', { class: 'p586-ok-saved-notice p547-meta-chip is-info' }, p586OkSavedNotice));
          }
          if (p217SavedNotice) {
            chips547.push(el('span', { class: 'p217-saved-notice' }, p217SavedNotice));
          }
          if (p104FsrsBadge) {
            chips547.push(el('span', { class: 'p547-meta-chip is-info' }, p104FsrsBadge));
          }
          return chips547.length ? el('div', { class: 'p547-meta-notice-row' }, ...chips547) : null;
        })()
      );
      const dictBtn714 = (item._part === 'listening' && item.script && typeof p111OpenSentenceDictationModal === 'function')
        ? el('button', {
            type: 'button', class: 'btn sm soft p714-lis-dict-btn',
            style: 'margin-top:6px;background:#eef2ff;border-color:#a5b4fc;color:#3730a3;font-weight:800;',
            onclick: () => { sfx.tap(); p111OpenSentenceDictationModal(item.script, `英検${app.EK.grade || '3'}級 リスニング`); }
          }, '✍️ 1文ディクテーション（音声変化チェック）')
        : null;
      let lisLockBox714 = null;
      if (item.full || item.ans !== undefined || item.q || (Array.isArray(item.audio) && item.audio.length)) {
        const spkLines = buildPostAnswerSpeakLines(item);
        const spkText = item.full || (typeof item.ans === 'string' ? item.ans : (item.opts ? item.opts[item.ans] : ''));
        if (spkLines.length || spkText) {
          if (soundAllowed()) {
            const isListeningItem = item._part === 'listening';
            const isLisDialogue = isListeningItem && (/\bB\s*:/i.test(String(item.script || '')) || (!item.script && spkLines.filter(l => !/^question:/i.test(String(l || ''))).length >= 2));
            const isDialogueSpk = isListeningItem ? isLisDialogue : (spkLines.length >= 2);
            const idleLabel = isListeningItem
              ? (isLisDialogue ? '🔊 A→B 全文をもう一度聞く' : '🔊 もう一度聞く（全文）')
              : (isDialogueSpk ? '🔊 会話をAから聞く' : '🔊 英語を聞く');
            let isPlayingReplay = false;
            let replayResetTimer = null;
            const replayBtn = el('button', {
              type: 'button',
              id: isListeningItem ? 'btnEkReplayDialogue' : '',
              class: 'btn sm ek-explain-audio-btn',
              'data-ek-audio-btn': '1',
              style: 'margin-top:8px;min-height:44px;font-weight:800;',
              onclick: () => {
                if (isPlayingReplay) {
                  isPlayingReplay = false;
                  if (replayResetTimer) { clearTimeout(replayResetTimer); replayResetTimer = null; }
                  if (typeof app.stopSpeech === 'function') {
                    try { app.stopSpeech(); } catch (_) {}
                  } else if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
                    try { window.speechSynthesis.cancel(); } catch (_) {}
                  }
                  replayBtn.textContent = idleLabel;
                  return;
                }
                isPlayingReplay = true;
                replayBtn.textContent = isListeningItem
                  ? (isLisDialogue ? '■ 止める（A→B 全文を再生中…）' : '■ 止める（全文を再生中…）')
                  : '■ 止める（再生中…）';
                if (isListeningItem && isLisDialogue && typeof app.speakDialogue === 'function') {
                  app.speakDialogue(spkLines, (st) => {
                    if (!isPlayingReplay) return;
                    if (typeof st === 'string' && (st.startsWith('🔊 再生完了') || st.startsWith('⚠'))) {
                      isPlayingReplay = false;
                      if (replayResetTimer) { clearTimeout(replayResetTimer); replayResetTimer = null; }
                      replayBtn.textContent = idleLabel;
                    }
                  });
                } else {
                  speakNow(isDialogueSpk ? spkLines : spkText);
                }
                const estMs = Math.min(28000, Math.max(3000, (isDialogueSpk ? spkLines.join(' ').length : String(spkText).length) * 110 + 2500));
                replayResetTimer = setTimeout(() => {
                  isPlayingReplay = false;
                  replayBtn.textContent = idleLabel;
                }, estMs);
              }
            }, idleLabel);
            if (isListeningItem || isDialogueSpk) {
              ex.appendChild(el('div', { class: 'ek-explain-audio-row', style: 'margin-top:8px;' }, replayBtn));
            } else {
              ex.appendChild(replayBtn);
            }
          }
          if (!isOk && spkText.length <= 90) {
            const lockBox = el('div', { class: 'ek-lockin-box', style: 'padding:6px 10px;background:#f8fafc;border:1px solid #cbd5e1;' });
            const isFullSentenceLock = /\s/.test(String(spkText || '').trim());
            const statusSpan = el('span', { style: 'display:block;font-size:0.76rem;font-weight:700;color:#475569;margin-top:6px;' }, isFullSentenceLock ? '✍ 正解の英文（全文）を1回タイプ（任意・スキップ可）' : '✍ 正解の単語を1回タイプ（任意・スキップ可）');
            const inp = el('input', {
              type: 'text', class: 'ek-lockin-input',
              placeholder: isFullSentenceLock ? '正解の英文（全文）をタイプ（スキップ可）' : '正解の単語だけタイプ（スキップ可）',
              autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false'
            });
            const normCmp = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]+$/, '');
            inp.addEventListener('input', () => {
              if (normCmp(inp.value) === normCmp(spkText)) {
                inp.classList.add('done');
                inp.disabled = true;
                statusSpan.textContent = '✨ 1回タイプ定着完了！同じミスを防げます！';
                statusSpan.style.color = '#15803d';
                sfx.ok();
                if (soundAllowed()) speakNow(spkText);
                if (typeof window !== 'undefined' && typeof window._p654UnlockEkNext === 'function') {
                  window._p654UnlockEkNext('✨ 正解を入力できたよ！次へ進もう！');
                }
                const nextBtn547 = $('btnEkNext');
                if (nextBtn547) {
                  if (nextBtn547.classList && typeof nextBtn547.classList.add === 'function') nextBtn547.classList.add('p547-next-ready');
                  if (typeof nextBtn547.focus === 'function') { try { nextBtn547.focus({ preventScroll: true }); } catch (_) {} }
                }
              }
            });
            const lockDetails = el('details', { class: 'p122-lockin-details' },
              el('summary', { style: 'cursor:pointer;font-size:0.76rem;font-weight:700;color:#475569;list-style:none;' }, '⌨️ 任意：正解を1回タイプして定着させる（開く）'),
              statusSpan,
              inp
            );
            lockBox.append(lockDetails);
            if (item._part === 'listening') lisLockBox714 = lockBox;
            else ex.appendChild(lockBox);
          }
        }
      }
      if (item._part === 'listening' && (dictBtn714 || lisLockBox714)) {
        const extraBody714 = el('div', { class: 'p714-lis-extra-body' });
        if (dictBtn714) extraBody714.appendChild(dictBtn714);
        if (lisLockBox714) extraBody714.appendChild(lisLockBox714);
        ex.appendChild(el('details', { class: 'p714-lis-extra-details' },
          el('summary', { class: 'p714-lis-extra-sum' }, '📂 ほかの練習（任意・開く）'),
          extraBody714
        ));
      }
      if ($('ekStageWrap') && $('ekStageWrap').dataset) $('ekStageWrap').dataset.part = (item && item._part) ? String(item._part) : '';
      if (item && item._part === 'reading') {
        if (ex && Array.isArray(item.opts) && item.opts.length >= 2 && !(typeof ex.querySelector === 'function' && ex.querySelector('.p676-reading-detail'))) {
          const readingApi694 = (typeof window !== 'undefined' && window.EigoFlowDistractorWhy && typeof window.EigoFlowDistractorWhy.buildReadingDistractorDetail === 'function')
            ? window.EigoFlowDistractorWhy.buildReadingDistractorDetail(item)
            : null;
          const rawOtherReasons676 = (readingApi694 && Array.isArray(readingApi694.lines) && readingApi694.lines.length)
            ? readingApi694.lines
            : item.opts
                .map((opt, oi) => ({ opt, oi }))
                .filter(x => x.oi !== item.ans)
                .map(x => {
                  const customWhy = item.whyOthers && item.whyOthers[x.oi] ? String(item.whyOthers[x.oi]) : '';
                  const ansLabel694 = (typeof item.ans === 'number' && item.opts[item.ans]) ? String(item.opts[item.ans]) : '正解の選択肢';
                  return `・(${x.oi + 1}) ${x.opt}：${customWhy || `「${x.opt}」は本文の根拠（${ansLabel694}）と内容が異なります。`}`;
                });
          const otherReasons676 = (!isOk && chosenText && chosenText !== '（分からない）')
            ? (() => {
                const norm763 = (t) => String(t || '').toLowerCase().replace(/^[\s・]*(?:\(\d+\)|\d+\.)\s*/, '').replace(/[^a-z0-9\u3040-\u9fff]+/g, ' ').trim();
                const cNorm763 = norm763(chosenText);
                if (!cNorm763) return rawOtherReasons676;
                return rawOtherReasons676.filter(line => {
                  const lbl763 = norm763(String(line || '').split(/[：:]/)[0]);
                  return !(lbl763 && (lbl763 === cNorm763 || lbl763.includes(cNorm763) || cNorm763.includes(lbl763)));
                });
              })()
            : rawOtherReasons676;
          const keyPts676 = [];
          const resolvedEvidence694 = item.evidence || (readingApi694 && readingApi694.evidence) || '';
          if (resolvedEvidence694) keyPts676.push(`根拠の英文：${resolvedEvidence694}`);
          if (Array.isArray(item.vocab) && item.vocab.length) {
            keyPts676.push('重要語句：' + item.vocab.slice(0, 4).map(v => Array.isArray(v) ? `${v[0]}（${v[1]}）` : String(v)).join(' / '));
          }
          if (otherReasons676.length > 0 || keyPts676.length > 0) {
            const detailBox676 = el('div', { class: 'distractor-why-line p676-reading-detail', style: 'margin-top:6px;font-size:0.78rem;line-height:1.55;color:#334155;' },
              ...(otherReasons676.length > 0 ? [el('div', { style: 'font-weight:800;color:#1e293b;margin-bottom:2px;' }, '📌 他の選択肢が違う理由'), ...otherReasons676.map(line => el('div', null, line))] : []),
              ...(keyPts676.length ? [el('div', { style: 'margin-top:4px;font-weight:700;color:#0f766e;' }, keyPts676.join(' ／ '))] : [])
            );
            const optCtrl743 = (ex && typeof ex.querySelector === 'function')
              ? ex.querySelector('.ek-explain-audio-row, .ek-explain-audio-btn, .ek-lockin-box')
              : null;
            if (optCtrl743 && typeof ex.insertBefore === 'function') ex.insertBefore(detailBox676, optCtrl743);
            else if (typeof ex.appendChild === 'function') ex.appendChild(detailBox676);
          }
        }
        const backToPassageBtn = el('button', {
          type: 'button',
          class: 'btn xs soft p244-back-passage-btn',
          onclick: () => {
            const pEl = $('ekPlayBody') && $('ekPlayBody').querySelector('.ek-passage');
            if (pEl && typeof pEl.scrollIntoView === 'function') pEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, '📄 本文・根拠を見直す');
        const hasBackBtn = ex && typeof ex.querySelector === 'function' && ex.querySelector('.p244-back-passage-btn');
        if (ex && !hasBackBtn && typeof ex.appendChild === 'function') ex.appendChild(backToPassageBtn);
      }
      $('btnEkNext').hidden = false;
      $('btnEkNext').disabled = false;
      if ($('ekNextStickyBar')) $('ekNextStickyBar').hidden = false;
      const oldEkSkip = typeof document !== 'undefined' && document.getElementById ? document.getElementById('btnEkSkipFix') : null;
      if (oldEkSkip && typeof oldEkSkip.remove === 'function') oldEkSkip.remove();
      const oldFixPrompt797 = typeof document !== 'undefined' && document.getElementById ? document.getElementById('ekFixPromptBanner') : null;
      if (oldFixPrompt797 && typeof oldFixPrompt797.remove === 'function') oldFixPrompt797.remove();
      const p97NeedRevenge = false;
      const p268Rem = Math.max(0, app.EK.queue.length - app.EK.idx - 1);
      const p322Tot = app.EK.queue.length;
      const p322Cur = Math.min(p322Tot, app.EK.idx + 1);
      const normalEkNextLabel = p268Rem > 0
        ? `次の問題へ（${p322Cur}/${p322Tot}問・残り${p268Rem}問） →`
        : `結果を見る（${p322Cur}/${p322Tot}問） →`;
      const isIdk701 = chosenText === '（分からない）' || (typeof chosenText === 'string' && /分からない/.test(chosenText));
      // Phase 504 (#129): Single primary Next CTA after wrong answer (no 3-way split or skip wording)
      if (app.EK) app.EK._p654NeedFix = false;
      if (typeof window !== 'undefined') window._p654UnlockEkNext = null;
      $('btnEkNext').hidden = false;
      $('btnEkNext').disabled = false;
      $('btnEkNext').textContent = normalEkNextLabel;
      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          const isLisWrong104 = !isOk && item && item._part === 'listening';
          if (isIdk701 && ex && !ex.hidden && typeof ex.scrollIntoView === 'function') {
            try { ex.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
          } else if (isLisWrong104 && ex && !ex.hidden) {
            const reasonTarget = ex;
            if (reasonTarget && typeof reasonTarget.scrollIntoView === 'function') {
              try { reasonTarget.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
            }
          } else if (ex && !ex.hidden && typeof ex.scrollIntoView === 'function') {
            try { ex.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {}
          }
          const nb = $('btnEkNext');
          if (nb && !nb.hidden && typeof nb.focus === 'function') {
            try { nb.focus({ preventScroll: true }); } catch (_) {}
          }
        }, 0);
      }
    }

    function clearEkStickyBar129() {
      if (app.EK) app.EK._p654NeedFix = false;
      if (typeof window !== 'undefined') window._p654UnlockEkNext = null;
      if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
        const sk = document.getElementById('btnEkSkipFix');
        if (sk && typeof sk.remove === 'function') sk.remove();
        const fp = document.getElementById('ekFixPromptBanner');
        if (fp && typeof fp.remove === 'function') fp.remove();
      }
      if ($('btnEkNext')) { $('btnEkNext').hidden = true; $('btnEkNext').disabled = false; }
      if ($('ekNextStickyBar')) $('ekNextStickyBar').hidden = true;
    }
    if (typeof window !== 'undefined') window.eigoFlowClearEkStickyBar = clearEkStickyBar129;

    return { recordEikenAnswerBase, clearEkStickyBar: clearEkStickyBar129 };
  }

  global.EigoFlowEikenAnswerRecorder = { create };
})(typeof window !== 'undefined' ? window : globalThis);
