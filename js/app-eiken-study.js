// 役割: 英検1文タップ音読練習・解答記録・成長統計・模試下書き見直し・長文前単語/文法ブリッジを担当する
// 公開する関数: window.EigoFlowEikenStudy (create, k8BuildUnitEPencilBox, p99BuildEPencilPanel, openEikenStage, ekFindRelatedUnit, p67LaunchConfetti, p67RecordConquered, p67ComputeGrowthStats, recordEikenAnswerBase, p65IsDraftAnswered, p65SubmitMockReview, p65OpenMockReviewModal, p96BuildGrammarMiniQuiz, p94OpenGrammarBridge, p92BuildReadingBridgePanel, kfGetCategories)
// 依存先: window.EIGO_FLOW_READING_VOCAB_BRIDGE, window.EIGO_FLOW_STUDY_UNITS, window.EigoFlowApp
(function (global) {
  'use strict';

  const P217_PART_LABELS = {
    vocab: '短文・会話4択',
    order: '語順整序',
    reading: '長文読解',
    listening: 'リスニング',
    writing: '英作文'
  };

  function buildEikenMistakeLogEntry(item, grade, chosenText) {
    const it = item || {};
    const part = String(it._part || 'vocab');
    const partLabel = P217_PART_LABELS[part] || '英検本番形式';
    let target = '';
    if (it.full && String(it.full).trim()) {
      target = String(it.full).trim();
    } else if (typeof it.ans === 'string' && it.ans.trim()) {
      target = it.ans.trim();
    } else if (typeof it.ans === 'number' && Array.isArray(it.opts) && it.opts[it.ans] != null) {
      target = String(it.opts[it.ans]).trim();
    } else {
      target = String(it.sample || it.model || it.id || '').trim();
    }
    let promptText = String(it.ja || it.q || '').replace(/\s+/g, ' ').trim();
    if (!promptText && it.script) {
      const firstLine = String(it.script).split(/\r?\n/).map(l => l.trim()).find(Boolean) || '';
      promptText = firstLine;
    }
    if (!promptText) {
      promptText = String(it.passageTitle || (partLabel + 'の復習問題')).replace(/\s+/g, ' ').trim();
    }
    const exp = String(it.exp || '').replace(/\s+/g, ' ').trim();
    const isIdkEntry = typeof chosenText === 'string' && /分からない|わからない/.test(chosenText);
    const userAns = isIdkEntry ? '（分からない）' : (String(chosenText == null ? '' : chosenText).trim() || '(未入力)');
    return {
      mode: 'eiken_' + part,
      unitId: String(it.id || ''),
      grade: String(grade || '3'),
      ja: promptText,
      exp,
      target,
      userAns,
      analysis: isIdkEntry ? { kind: 'idk', label: '分からない（未習）' } : { kind: 'major', label: partLabel }
    };
  }

  function countGradeEikenWeak(wm, grade) {
    const g = String(grade || '3');
    const re = g === '3' ? /^(?:e[vorlw]3_|cd3_)/ : new RegExp('^e[vorlw]' + g + '_');
    return Object.keys(wm || {}).filter(k => wm[k] > 0 && re.test(k)).length;
  }

  function buildPostAnswerSpeakLines(item) {
    if (!item || typeof item !== 'object') return [];
    if (Array.isArray(item.audio) && item.audio.length) {
      const aLines = item.audio.map(s => String(s || '').trim()).filter(Boolean);
      if (aLines.length) return aLines;
    }
    const ansText = (typeof item.ans === 'number' && Array.isArray(item.opts))
      ? String(item.opts[item.ans] || '').trim()
      : (typeof item.ans === 'string' ? item.ans.trim() : '');
    const rawQ = typeof item.q === 'string' ? item.q : '';
    if (rawQ) {
      const rawLines = rawQ.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      const spkRe = /^(?:[AB]|Boy|Girl|Man|Woman|Clerk|Teacher|Student|Mom|Dad|Mother|Father|Doctor|Nurse|Waiter|Customer)\s*[:：]\s*(.+)$/i;
      const dialogueLines = [];
      for (let i = 0; i < rawLines.length; i++) {
        const m = rawLines[i].match(spkRe);
        if (m) {
          let line = m[1].trim();
          if (ansText) {
            line = line.replace(/\(\s*[_＿\-・]*\s*\)/g, ansText).replace(/\s{2,}/g, ' ').trim();
          }
          if (line) dialogueLines.push(line);
        }
      }
      if (dialogueLines.length >= 2) return dialogueLines;
    }
    const fallback = item.full || ansText;
    return fallback ? [String(fallback).trim()] : [];
  }

  function create(app) {
    const {
      getLocalDateStr, KUMON_UNITS, $, el, saveData, sfx, soundAllowed, speakNow, applySettingsUI, renderHome, kmState, kmRecordMistakeLog, recordStudyActivity, p104RecordFsrs, p116VerifyReadAloudMatch, p106BuildLeechRescueBox, kmRecordSrs, p111OpenReadAndLookUpModal, p111OpenSentenceDictationModal, p108BuildHiddenCoreBox, stopEikenTimer, ekWeakMap, updateEikenHomeBadge, p90ShuffleChoiceQueue, p98GetStdTimeMs, p102OpenPronLabModal, p101CalcReadLimitSec, p101StopOverlap, p101PlayOverlapSequence, k13RecordReadingAction, k13EvaluateReadingClear, k13BuildStepBadgeRow, loadEikenQuestion, finishEikenSession, p41ScoreOfficial16
    } = app;

    function k8BuildUnitEPencilBox(unit, opts) {
      const rows = (unit && Array.isArray(unit.grammar)) ? unit.grammar : [];
      if (!rows.length) return null;
      const o = opts || {};
      const silent = !soundAllowed();
      const sents = rows.map(r => r[1]);
      let overlapRunning = false;
      const sentBtns = [];
      const statusEl = el('div', { class: 'k8-ep-status' },
        silent ? '📖 声なしモード中（タップで音を出さず例文をハイライトします）' : '🎧 タップした1文をすぐ読み上げます'
      );
      const clearHighlight = () => {
        sentBtns.forEach(b => b.classList.remove('active', 'overlap'));
      };
      const highlightIdx = (idx, mode) => {
        sentBtns.forEach((b, bi) => {
          b.classList.toggle('active', bi === idx && mode !== 'overlap');
          b.classList.toggle('overlap', bi === idx && mode === 'overlap');
        });
      };

      const overlapBtn = !silent ? el('button', {
        type: 'button', class: 'btn xs soft',
        style: 'background:#ecfdf5;border-color:#6ee7b7;color:#065f46;font-weight:800;',
        onclick: () => {
          if (overlapRunning) {
            p101StopOverlap();
            overlapRunning = false;
            overlapBtn.textContent = '🗣️ 全6文 重ね音読 (100%→35%)';
            clearHighlight();
            statusEl.textContent = '⏹️ 重ね音読を停止しました';
            return;
          }
          overlapRunning = true;
          overlapBtn.textContent = '⏹️ 重ね音読を停止';
          p101PlayOverlapSequence(sents, ({ idx, phase, total }) => {
            if (phase === 'model') {
              highlightIdx(idx, 'active');
              statusEl.textContent = `👂 1回目（お手本）: 例文 ${idx + 1} / ${total}`;
            } else if (phase === 'overlap') {
              highlightIdx(idx, 'overlap');
              statusEl.textContent = `🗣️ 2回目（重ねて音読！）: 例文 ${idx + 1} / ${total}`;
            } else {
              overlapRunning = false;
              overlapBtn.textContent = '🗣️ 全6文 重ね音読 (100%→35%)';
              clearHighlight();
              statusEl.textContent = '✨ 全6文の重ね音読が完了しました！';
            }
          });
        }
      }, '🗣️ 全6文 重ね音読 (100%→35%)') : null;

      const listenAllBtn = !silent ? el('button', {
        type: 'button', class: 'btn xs soft',
        onclick: () => {
          if (overlapRunning) { p101StopOverlap(); overlapRunning = false; if (overlapBtn) overlapBtn.textContent = '🗣️ 全6文 重ね音読 (100%→35%)'; }
          clearHighlight();
          statusEl.textContent = `🔊 全${rows.length}文を連続再生中…`;
          speakNow(sents);
        }
      }, `🔊 全${rows.length}文を聞く`) : null;

      const sumText = `${o.titlePrefix || ''}${silent ? `📖 例文チェック（${rows.length}文・声なしハイライト）` : `🎧 例文1タップ音読（${rows.length}文・タップで再生＋ハイライト）`}`;
      const detailsEl = el('details', { class: 'k8-epencil-details', open: !!o.open },
        el('summary', null, sumText),
        el('div', { class: 'k8-ep-actions' }, listenAllBtn, overlapBtn),
        statusEl,
        el('div', { class: 'k8-ep-list' },
          ...rows.map((row, idx) => {
            const btn = el('button', {
              type: 'button', class: 'k8-ep-sent-btn',
              onclick: () => {
                if (overlapRunning) { p101StopOverlap(); overlapRunning = false; if (overlapBtn) overlapBtn.textContent = '🗣️ 全6文 重ね音読 (100%→35%)'; }
                highlightIdx(idx, 'active');
                if (soundAllowed()) {
                  statusEl.textContent = `🔊 例文 ${idx + 1}: ${row[1]}`;
                  speakNow(row[1]);
                } else {
                  statusEl.textContent = `📖 例文 ${idx + 1} をハイライト中（声なしモード）`;
                }
              }
            },
              el('div', { class: 'k8-ep-sent-en' }, `${silent ? '📖' : '🔊'} ${idx + 1}. ${row[1]}`),
              el('div', { class: 'k8-ep-sent-ja' }, `${row[2]}${row[3] ? '（' + row[3] + '）' : ''}`)
            );
            sentBtns.push(btn);
            return btn;
          })
        )
      );
      return detailsEl;
    }
    window.k8BuildUnitEPencilBox = k8BuildUnitEPencilBox;

    function p99BuildEPencilPanel(passageId, passageText, grade, onStateChange) {
      const aux = global.EigoFlowEikenAux && global.EigoFlowEikenAux.create(app, { p96BuildGrammarMiniQuiz });
      return aux ? aux.p99BuildEPencilPanel(passageId, passageText, grade, onStateChange) : null;
    }
    function openEikenStage() {
      if (app.EK && Array.isArray(app.EK.queue) && !app.EK._p90Shuffled) {
        app.EK.queue = p90ShuffleChoiceQueue(app.EK.queue);
        app.EK._p90Shuffled = true;
      }
      if (app.EK) {
        app.EK._p97BaseTotal = app.EK.queue.length;
        app.EK._p97InRevenge = false;
        app.EK._p97FixedIds = {};
        app.EK._p97RevengeAttempts = {};
        app.EK.answered = false;
        app.EK._p310MissDetails = [];
        if (!app.EK._p259Restored && !app.EK._p259Resumed) { app.EK.conqueredThisRun = 0; app.EK.idkCount = 0; }
      }
      if ($('ekExplainBox')) { $('ekExplainBox').hidden = true; if ($('ekExplainBox').replaceChildren) $('ekExplainBox').replaceChildren(); }
      $('ekMenuWrap').hidden = true;
      $('ekStageWrap').hidden = false;
      $('ekResultWrap').hidden = true;
      $('ekPartBadge').textContent = app.EK.title;
      loadEikenQuestion();
    }

    function ekFindRelatedUnit(grade, item) {
      if (item && item.passageId && window.EIGO_FLOW_READING_VOCAB_BRIDGE && typeof window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar === 'function') {
        const bg = window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(item.passageId);
        if (bg && bg.unitId) {
          const exactU = KUMON_UNITS.find(u => u.id === bg.unitId);
          if (exactU) return exactU;
        }
      }
      const expTxt = String(item.exp || '').toLowerCase();
      const txt = `${item.exp || ''} ${item.full || ''} ${item.ans || ''}`.toLowerCase();
      const mapByGrade = {
        '5': [
          ['k5_1', /be動詞|is a teacher|thank you|welcome|good at/],
          ['k5_5', /can|命令|進行形|writing|looking for|don't|please|let's/],
          ['k5_4', /when|where|who|whose|which|what time|how much|how old|how is|疑問詞/],
          ['k5_3', /三単現|三人称単数|plays|studies|speaks|does|複数|how many|books|there is|there are/],
          ['k5_6', /want to|on foot|前置詞|at |in august|like .*ing|reading/],
          ['k5_2', /go to school|every day|sundays/]
        ],
        '4': [
          ['k4_1', /過去形|過去進行形|had|bought|taught|was reading|last sunday|two years ago|born/],
          ['k4_2', /will|going to|must|may i|could you|would you|助動詞/],
          ['k4_3', /不定詞|動名詞|enjoy|finish|something .*to|glad to|how about|look forward to|important to/],
          ['k4_4', /接続詞|if |when |that |because/],
          ['k4_5', /比較|最上級|as .* as|better|highest|more difficult|fastest/],
          ['k4_6', /put on|pick up|take care of|full of|each other/]
        ],
        '3': [
          ['k3_1', /受動態|was built|made of|make .* happy|known for/],
          ['k3_2', /現在完了|have |has |been to|yet|how long|since/],
          ['k3_3', /how to|ask .* to|it is .* for|too .* to|不定詞/],
          ['k3_5', /間接疑問|wonder if|so\s+\S+\s+that|had better|used to|interested in|take part|good at/],
          ['k4_4', /\b(?:though|although|because|unless)\b|逆接|接続詞/],
          ['k3_4', /関係代名詞|分詞|who |which |sleeping|written/],
          ['k3_8', /recycle|protect nature|環境/]
        ]
      };
      const rules = mapByGrade[grade] || [];
      const findUnit = (uid) =>
        KUMON_UNITS.find(u => u.id === uid) ||
        KUMON_UNITS.find(u => u.grade === grade && Array.isArray(u.grammar) && u.grammar.some(g => g && g[0] && txt.includes(String(g[0]).toLowerCase())));
      for (const [uid, re] of rules) {
        if (expTxt && re.test(expTxt)) {
          const found = findUnit(uid);
          if (found) return found;
        }
      }
      for (const [uid, re] of rules) {
        if (re.test(txt)) {
          const found = findUnit(uid);
          if (found) return found;
        }
      }
      return null;
    }

    let _p247LastFanfareAt = 0;
    function p67LaunchConfetti() {
      try {
        const now = Date.now();
        if (soundAllowed() && sfx && typeof sfx.fanfare === 'function' && (now - _p247LastFanfareAt) > 550) {
          _p247LastFanfareAt = now;
          sfx.fanfare();
        }
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const wrap = el('div', { class: 'p67-confetti-wrap', 'aria-hidden': 'true' });
        const colors = ['#7c3aed', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#06b6d4'];
        for (let i = 0; i < 24; i++) {
          const piece = el('span', { class: 'p67-confetti-piece' });
          piece.style.left = `${Math.round(Math.random() * 96 + 2)}%`;
          piece.style.background = colors[i % colors.length];
          piece.style.animationDelay = `${(Math.random() * 0.35).toFixed(2)}s`;
          piece.style.transform = `rotate(${Math.round(Math.random() * 360)}deg)`;
          wrap.appendChild(piece);
        }
        document.body.appendChild(wrap);
        setTimeout(() => wrap.remove(), 1700);
      } catch (_) {}
    }

    function p67RecordConquered(itemId) {
      if (!itemId) return 0;
      const ks = kmState();
      if (!ks.conqueredIds || typeof ks.conqueredIds !== 'object') ks.conqueredIds = {};
      ks.conqueredIds[itemId] = getLocalDateStr(new Date());
      return Object.keys(ks.conqueredIds).length;
    }

    function p67ComputeGrowthStats() {
      const ks = kmState();
      const sm = ks.eikenSolved || {};
      const wm = ekWeakMap();
      const gradeStats = {};
      ['5', '4', '3'].forEach(g => {
        const d = app.EIKEN_EXAM_DATA[g] || {};
        const ids = [
          ...(d.vocab || []).map(x => x.id),
          ...(d.order || []).map(x => x.id),
          ...(d.reading || []).flatMap(r => (r.questions || []).map(q => q.id)),
          ...(d.listening || []).map(x => x.id)
        ].filter(Boolean);
        const uniqIds = [...new Set(ids)];
        const solved = uniqIds.filter(id => (sm[id] || 0) > 0 && !(wm[id] > 0)).length;
        const pct = uniqIds.length > 0 ? Math.round((solved / uniqIds.length) * 100) : 0;
        gradeStats[g] = { solved, total: uniqIds.length, pct };
      });
      const conqueredCount = Object.keys(ks.conqueredIds || {}).length;
      const sessions = Array.isArray(ks.audioModeSessions) ? ks.audioModeSessions : [];
      const perfectCount = sessions.filter(x => x && x.score === 100).length;
      const g3Mocks = (Array.isArray(ks.mockHistory) ? ks.mockHistory : []).filter(m => String(m.grade) === '3');
      const g3First = g3Mocks.length ? g3Mocks[0].score : null;
      const g3Best = g3Mocks.length ? Math.max(...g3Mocks.map(m => Number(m.score) || 0)) : null;
      const g3Gain = (g3First !== null && g3Best !== null) ? (g3Best - g3First) : 0;

      let message = '🌱 解いた分だけ「完全に分かる！」が増えていきます。まずは1セット進めて成長の基準を作ろう！';
      if (g3Best === 100) {
        message = `👑 3級模試100点満点達成＆苦手${conqueredCount}問を完全克服！もう本番でも自信を持って解ける実力です！`;
      } else if (conqueredCount >= 10 && g3Gain > 0) {
        message = `📈 前できなかった${conqueredCount}問が「できる！」に変化！3級模試も初回から+${g3Gain}点伸びています！`;
      } else if (conqueredCount > 0) {
        message = `✨ これまでミスした${conqueredCount}問を克服中！「分からない」が確実に減っています！`;
      } else if (gradeStats['3'].solved >= 20 || gradeStats['4'].solved >= 20) {
        message = `📘 5級${gradeStats['5'].pct}%・4級${gradeStats['4'].pct}%・3級${gradeStats['3'].pct}%が定着中！解いた問題が確実に自分の力になっています！`;
      }
      return { gradeStats, conqueredCount, perfectCount, g3First, g3Best, g3Gain, message };
    }

    function recordEikenAnswerBase(item, isOk, explainHtml, chosenText) {
      try { if (typeof window !== 'undefined' && typeof window._p458FreezeTargetGauge === 'function') window._p458FreezeTargetGauge(); } catch (_) {}
      app.EK.answered = true;
      if (!isOk && item && window.EigoFlowCoreModals && typeof window.EigoFlowCoreModals.recordPracticeGrammarMiss === 'function') {
        window.EigoFlowCoreModals.recordPracticeGrammarMiss(item, app.EK.kind === 'mock' ? 'mock' : 'eiken', getLocalDateStr(new Date()));
      }
      const wm = ekWeakMap();
      if (app.EK.partStats && app.EK.partStats[item._part]) { app.EK.partStats[item._part].tot++; if (isOk) app.EK.partStats[item._part].ok++; }
      const sm = kmState().eikenSolved;
      let linkedUnitTitle = '';
      let conqueredNowTotal = 0;
      let p98SpeedMsg = '';
      let p98SpeedFast = false;
      let p104ElapsedMs = 0;
      let p104StdMs = 0;
      let p104FsrsBadge = '';
      if (isOk) {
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
            const isFirstSeen505 = !(sm && sm[item.id] > 0);
            p104ElapsedMs = elapsedMs;
            p104StdMs = stdMs;
            if (!Array.isArray(app.EK._p116ElapsedList)) app.EK._p116ElapsedList = [];
            app.EK._p116ElapsedList.push({ ms: elapsedMs, stdMs });
            const ks98 = kmState();
            if (!ks98.slowMasterMap) ks98.slowMasterMap = {};
            if (app.EK && app.EK._p620UsedScript) {
              p98SpeedMsg = '📖 文字で確認して正解！次は音声だけで聞いてみよう';
            } else if (elapsedMs > stdMs && elapsedMs < 300000) {
              const sec588 = Math.max(1, Math.round(elapsedMs / 1000));
              if (isFirstSeen505) {
                p98SpeedMsg = `⏱ ${sec588}秒・初見クリア！`;
              } else {
                ks98.slowMasterMap[item.id] = { ms: elapsedMs, stdMs, part: item._part, grade: app.EK.grade, at: Date.now() };
                p98SpeedMsg = `⏱ ${sec588}秒（目標${Math.round(stdMs / 1000)}秒）`;
              }
            } else if (ks98.slowMasterMap[item.id]) {
              delete ks98.slowMasterMap[item.id];
              p98SpeedFast = true;
              p98SpeedMsg = `⚡ ${Math.max(1, Math.round(elapsedMs / 1000))}秒・スラスラ正解！`;
            }
          }
        }
      const isRo743 = typeof window !== 'undefined' && Boolean(window.__EIGO_FLOW_READONLY__);
      if (!isRo743) {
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
        sfx.ok();
      } else {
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
          app.EK._p310MissDetails.push({
            id: item.id || '',
            part: item._part || app.EK.partKey || '',
            prompt: String(item.q || item.ja || item.script || '').trim().split(/\r?\n/).slice(0, 2).join(' / ').slice(0, 110),
            chosen: isIdkAny789 ? '（分からない）' : (String(chosenText || '').trim() || '（未選択）'),
            isIdk: isIdkAny789,
            correct: corOpt310,
            exp: String(item.scriptJa || item.ja || item.exp || '').trim().slice(0, 140),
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
      if (!isRo743Post && !app.EK.reviewMode && item && item.id) {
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
      $('ekOkCnt').textContent = String(app.EK.ok);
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
                    const sents = String(item.passage || '').split(/\n+|(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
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
      const headingText = isOk
        ? (app.EK._p97InRevenge ? '⭕ リベンジ正解！その場で克服！' : '⭕ 正解！')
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
      if (dedupExplainHtml776 && typeof window !== 'undefined' && window.EigoFlowAnswerFeedback && typeof window.EigoFlowAnswerFeedback.renumberWrongReasonsForDisplay === 'function') {
        dedupExplainHtml776 = window.EigoFlowAnswerFeedback.renumberWrongReasonsForDisplay(dedupExplainHtml776, item && item.opts);
      }
      const ex = $('ekExplainBox');
      ex.hidden = false;
      if (ex.style) ex.style.paddingBottom = '92px';
      ex.replaceChildren(
        el('div', { class: 'p268-result-heading', style: 'font-weight:800;margin-bottom:4px;color:' + headingColor + ';' }, headingText),
        p315LisQBanner,
        p465LisFullJaBox,
        p256ReadPointBox,
        (window.EigoFlowReadingJa ? window.EigoFlowReadingJa.buildBox(item) : null),
        k13ExpBox,
        (isDupListeningExp || !dedupExplainHtml776) ? null : el('div', { class: 'p268-explain-body' }, dedupExplainHtml776),
        conqueredNowTotal > 0 ? el('div', { class: 'p67-conquer-banner' }, `✨ 苦手克服 計${conqueredNowTotal}問`) : null,
        linkedUnitTitle ? el('div', { class: 'p222-review-link-notice', style: 'margin-top:6px;padding:6px 9px;border-radius:8px;background:#fef3c7;border:1px solid #f59e0b;font-size:0.78rem;font-weight:800;color:#92400e;' }, `📌 関連する文法「${(() => {
          let uLbl = String(linkedUnitTitle).replace(/^Unit\s*[0-9A-Za-z-]+\s*[：:]\s*/i, '').trim() || linkedUnitTitle;
          if (/how many|複数形/i.test(`${item.q || ''} ${item.exp || ''}`) && !/三単現|三人称単数/.test(`${item.exp || ''}`)) {
            uLbl = uLbl.replace(/^三単現・/, '');
          }
          return uLbl;
        })()}」は、次のおすすめ復習に追加しました`) : null,
        (typeof p108BuildHiddenCoreBox === 'function' ? p108BuildHiddenCoreBox(item, isOk, chosenText) : null),
        p106LeechEl,
        p98SpeedMsg ? el('div', { style: 'font-size:0.75rem;font-weight:700;margin-top:6px;padding:3px 8px;border-radius:8px;background:' + (p98SpeedFast ? '#ecfdf5;color:#047857;border:1px solid #6ee7b7;' : '#fffbeb;color:#b45309;border:1px solid #fcd34d;') }, p98SpeedMsg) : null,
        p217SavedNotice ? el('div', { class: 'p217-saved-notice', style: 'font-size:0.74rem;font-weight:700;margin-top:5px;padding:4px 8px;border-radius:8px;background:#fff7ed;color:#9a3412;border:1px solid #fdba74;' }, p217SavedNotice) : null,
        p104FsrsBadge ? el('div', { style: 'font-size:0.72rem;font-weight:700;margin-top:4px;padding:3px 8px;border-radius:8px;background:#f0f9ff;color:#0369a1;border:1px solid #bae6fd;' }, p104FsrsBadge) : null
      );
      if (item._part === 'listening' && item.script && typeof p111OpenSentenceDictationModal === 'function') {
        ex.appendChild(el('button', {
          type: 'button', class: 'btn sm soft',
          style: 'margin-top:8px;margin-right:6px;background:#eef2ff;border-color:#a5b4fc;color:#3730a3;font-weight:800;',
          onclick: () => { sfx.tap(); p111OpenSentenceDictationModal(item.script, `英検${app.EK.grade || '3'}級 リスニング`); }
        }, '✍️ 1文ディクテーション（音声変化チェック）'));
      }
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
                  if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') {
                    try { window.speechSynthesis.cancel(); } catch (_) {}
                  }
                  replayBtn.textContent = idleLabel;
                  return;
                }
                isPlayingReplay = true;
                replayBtn.textContent = isListeningItem
                  ? (isLisDialogue ? '■ 止める（A→B 全文を再生中…）' : '■ 止める（全文を再生中…）')
                  : '■ 止める（再生中…）';
                speakNow(isDialogueSpk ? spkLines : spkText);
                const estMs = Math.min(18000, Math.max(2500, (isDialogueSpk ? spkLines.join(' ').length : String(spkText).length) * 85));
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
            const lockBox = el('div', { class: 'ek-lockin-box' });
            const isFullSentenceLock = /\s/.test(String(spkText || '').trim());
            const statusSpan = el('span', { style: 'font-size:0.78rem;font-weight:800;color:#1d4ed8;' }, isFullSentenceLock ? '✍ 正解の英文（全文）を1回タイプ（任意・スキップ可）' : '✍ 正解の単語を1回タイプ（任意・スキップ可）');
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
              }
            });
            lockBox.append(statusSpan, inp);
            ex.appendChild(lockBox);
          }
        }
      }
      if ($('ekStageWrap') && $('ekStageWrap').dataset) $('ekStageWrap').dataset.part = (item && item._part) ? String(item._part) : '';
      if (item && item._part === 'reading') {
        if (ex && Array.isArray(item.opts) && item.opts.length >= 2 && !(typeof ex.querySelector === 'function' && ex.querySelector('.p676-reading-detail'))) {
          const readingApi694 = (typeof window !== 'undefined' && window.EigoFlowDistractorWhy && typeof window.EigoFlowDistractorWhy.buildReadingDistractorDetail === 'function')
            ? window.EigoFlowDistractorWhy.buildReadingDistractorDetail(item)
            : null;
          const otherReasons676 = (readingApi694 && Array.isArray(readingApi694.lines) && readingApi694.lines.length)
            ? readingApi694.lines
            : item.opts
                .map((opt, oi) => ({ opt, oi }))
                .filter(x => x.oi !== item.ans)
                .map(x => {
                  const customWhy = item.whyOthers && item.whyOthers[x.oi] ? String(item.whyOthers[x.oi]) : '';
                  const ansLabel694 = (typeof item.ans === 'number' && item.opts[item.ans]) ? String(item.opts[item.ans]) : '正解の選択肢';
                  return `・(${x.oi + 1}) ${x.opt}：${customWhy || `「${x.opt}」は本文の根拠（${ansLabel694}）と内容が異なります。`}`;
                });
          const keyPts676 = [];
          const resolvedEvidence694 = item.evidence || (readingApi694 && readingApi694.evidence) || '';
          if (resolvedEvidence694) keyPts676.push(`根拠の英文：${resolvedEvidence694}`);
          if (Array.isArray(item.vocab) && item.vocab.length) {
            keyPts676.push('重要語句：' + item.vocab.slice(0, 4).map(v => Array.isArray(v) ? `${v[0]}（${v[1]}）` : String(v)).join(' / '));
          }
          const detailBox676 = el('div', { class: 'distractor-why-line p676-reading-detail', style: 'margin-top:6px;font-size:0.78rem;line-height:1.55;color:#334155;' },
            el('div', { style: 'font-weight:800;color:#1e293b;margin-bottom:2px;' }, '📌 他の選択肢が違う理由'),
            ...otherReasons676.map(line => el('div', null, line)),
            ...(keyPts676.length ? [el('div', { style: 'margin-top:4px;font-weight:700;color:#0f766e;' }, keyPts676.join(' ／ '))] : [])
          );
          if (typeof ex.appendChild === 'function') ex.appendChild(detailBox676);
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
      const needFix654 = !isOk && item && (item._part === 'listening' || item._part === 'order');
      if (needFix654 && !isIdk701) {
        const nb = $('btnEkNext');
        nb.disabled = true;
        nb.hidden = true;
        const remSuffix654 = p268Rem > 0 ? `（残り${p268Rem}問）` : '';
        const fixHintText797 = item._part === 'listening'
          ? `👆 正解を選び直すか入力して進もう${remSuffix654}`
          : `👆 正しい語順に並べ直すか入力して進もう${remSuffix654}`;
        nb.textContent = fixHintText797;
        const unlockFix654 = (praiseText) => {
          if (app.EK) app.EK._p654NeedFix = false;
          nb.hidden = false;
          nb.disabled = false;
          nb.textContent = normalEkNextLabel;
          const fp = typeof document !== 'undefined' && document.getElementById ? document.getElementById('ekFixPromptBanner') : null;
          if (fp && typeof fp.remove === 'function') fp.remove();
          const sk = typeof document !== 'undefined' && document.getElementById ? document.getElementById('btnEkSkipFix') : null;
          if (sk && typeof sk.remove === 'function') sk.remove();
          if (praiseText && ex && typeof ex.appendChild === 'function') {
            const okBanner = el('div', { class: 'p654-fix-done', style: 'margin-top:6px;padding:6px 10px;border-radius:8px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:0.8rem;font-weight:800;color:#15803d;' }, praiseText);
            ex.appendChild(okBanner);
          }
          sfx.ok();
        };
        if (typeof window !== 'undefined') window._p654UnlockEkNext = unlockFix654;
        if (nb && nb.parentNode && typeof document !== 'undefined' && typeof document.createElement === 'function') {
          const skipBtn = document.createElement('button');
          skipBtn.type = 'button';
          skipBtn.id = 'btnEkSkipFix';
          skipBtn.className = 'btn primary p654-skip-fix-btn';
          skipBtn.style.cssText = 'flex:1 1 auto;min-height:46px;font-size:0.94rem;font-weight:900;justify-content:center;';
          skipBtn.textContent = isRo743Post ? 'スキップして次へ' : 'スキップして次へ（苦手に残す）';
          skipBtn.onclick = () => {
            unlockFix654('');
            if (typeof nb.click === 'function') nb.click();
          };
          nb.parentNode.appendChild(skipBtn);
          const promptBanner = document.createElement('button');
          promptBanner.type = 'button';
          promptBanner.id = 'ekFixPromptBanner';
          promptBanner.className = 'btn soft p797-fix-prompt';
          promptBanner.setAttribute('aria-label', fixHintText797);
          promptBanner.style.cssText = 'flex:0 0 auto;min-height:44px;padding:8px 12px;border-radius:10px;background:#eff6ff;border:1.5px solid #93c5fd;color:#1e3a8a;font-size:0.82rem;font-weight:800;white-space:nowrap;';
          promptBanner.textContent = item._part === 'listening' ? '⬆ 選択肢へ戻る' : '⬆ 並べ直す場所へ';
          promptBanner.onclick = () => {
            const target = document.querySelector('#ekPlayBody .ek-choices, #ekPlayBody .ek-order-slots, #ekPlayBody');
            if (target && typeof target.scrollIntoView === 'function') {
              try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
            }
            const firstOpt = document.querySelector('#ekPlayBody .ek-choice:not([disabled]), #ekPlayBody .ek-order-chip:not([disabled]), #ekPlayBody button:not([disabled])');
            if (firstOpt && typeof firstOpt.focus === 'function') {
              try { firstOpt.focus({ preventScroll: true }); } catch (_) {}
            }
          };
          nb.parentNode.appendChild(promptBanner);
        }
      } else {
        if (app.EK) app.EK._p654NeedFix = false;
        if (typeof window !== 'undefined') window._p654UnlockEkNext = null;
        $('btnEkNext').hidden = false;
        $('btnEkNext').disabled = false;
        $('btnEkNext').textContent = normalEkNextLabel;
      }
      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          if (isIdk701 && ex && !ex.hidden && typeof ex.scrollIntoView === 'function') {
            try { ex.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
          }
          const nb = $('btnEkNext');
          if (nb && !nb.hidden && typeof nb.focus === 'function') {
            try { nb.focus({ preventScroll: true }); } catch (_) {}
          }
        }, 0);
      }
    }

    function p65IsDraftAnswered(i) {
      if (!app.EK || !app.EK.draftAnswers) return false;
      const d = app.EK.draftAnswers[i];
      if (!d) return false;
      if (typeof d.choiceIdx === 'number') return true;
      if (typeof d.text === 'string' && d.text.trim().length > 0) return true;
      if (typeof d.built === 'string' && d.built.trim().length > 0) return true;
      return false;
    }

    function p65SubmitMockReview() {
      if (!app.EK || app.EK.submitted) return;
      app.EK.submitted = true;
      stopEikenTimer();
      const existing = $('p65MockMapModal');
      if (existing) existing.remove();
      app.EK.ok = 0;
      app.EK.ng = 0;
      app.EK.missed = [];
      app.EK.partStats = {
        vocab: { ok: 0, tot: 0 },
        order: { ok: 0, tot: 0 },
        reading: { ok: 0, tot: 0 },
        writing: { ok: 0, tot: 0, pts: 0, maxPts: 0 },
        listening: { ok: 0, tot: 0 }
      };
      const wm = ekWeakMap();
      const sm = kmState().eikenSolved || {};
      app.EK.reviewLog = [];
      app.EK.queue.forEach((it, i) => {
        const d = (app.EK.draftAnswers && app.EK.draftAnswers[i]) || null;
        let isOk = false;
        let userAnsText = '（未回答）';
        let correctAnsText = '';
        let expText = it.exp || '';
        let writingScore = null;
        if (it._part === 'vocab' || it._part === 'reading' || it._part === 'listening') {
          const hasChoice = !!(d && typeof d.choiceIdx === 'number');
          isOk = hasChoice && d.choiceIdx === it.ans;
          userAnsText = hasChoice && it.opts && it.opts[d.choiceIdx] != null ? `${d.choiceIdx + 1}. ${it.opts[d.choiceIdx]}` : '（未回答）';
          correctAnsText = it.opts && it.opts[it.ans] != null ? `${it.ans + 1}. ${it.opts[it.ans]}` : String(it.ans || '');
        } else if (it._part === 'order') {
          isOk = !!(d && d.built && d.built.trim() === String(it.ans || '').trim());
          userAnsText = (d && d.built && d.built.trim()) ? d.built.trim() : '（未回答）';
          correctAnsText = String(it.ans || '');
        } else if (it._part === 'writing') {
          const isEmail = it._wType === 'email' || it.type === 'email';
          const txt = (d && d.text) ? d.text.trim() : '';
          const sc = txt
            ? (typeof p41ScoreOfficial16 === 'function' ? p41ScoreOfficial16(txt, isEmail, it) : { content: 3, structure: 3, vocab: 3, grammar: 3, total: 12, advice: [] })
            : { content: 0, structure: 0, vocab: 0, grammar: 0, total: 0, advice: ['未回答です。本番では必ず最低15語以上書いて提出しよう！'] };
          app.EK.partStats.writing.pts += sc.total;
          app.EK.partStats.writing.maxPts += 16;
          isOk = txt.length > 0 && sc.total >= 11;
          userAnsText = txt || '（未回答）';
          correctAnsText = it.model || '';
          writingScore = { ...sc, isEmail, model: it.model || '', prompt: it.q || it.prompt || '' };
        }
        app.EK.reviewLog.push({
          num: i + 1,
          part: it._part,
          isOk,
          flagged: !!(app.EK.flags && app.EK.flags[i]),
          qText: it.q || it.prompt || it.ja || '',
          userAnsText,
          correctAnsText,
          expText,
          writingScore
        });
        if (app.EK.partStats[it._part]) {
          app.EK.partStats[it._part].tot++;
          if (isOk) app.EK.partStats[it._part].ok++;
        }
        if (isOk) {
          app.EK.ok++;
          sm[it.id] = (sm[it.id] || 0) + 1;
          if (wm[it.id] > 0) {
            wm[it.id] = Math.max(0, wm[it.id] - 1);
            if (wm[it.id] === 0) {
              delete wm[it.id];
              p67RecordConquered(it.id);
              app.EK.conqueredThisRun = (app.EK.conqueredThisRun || 0) + 1;
            }
          }
        } else {
          app.EK.ng++;
          app.EK.missed.push(it);
          wm[it.id] = (wm[it.id] || 0) + 1;
        }
      });
      saveData();
      updateEikenHomeBadge();
      applySettingsUI();
      finishEikenSession();
    }

    function p65OpenMockReviewModal() {
      if (!app.EK || !app.EK.reviewMode || app.EK.submitted) return;
      const existing = $('p65MockMapModal');
      if (existing) existing.remove();
      const total = app.EK.queue.length;
      let ansCnt = 0;
      let flagCnt = 0;
      for (let i = 0; i < total; i++) {
        if (p65IsDraftAnswered(i)) ansCnt++;
        if (app.EK.flags && app.EK.flags[i]) flagCnt++;
      }
      const unansCnt = total - ansCnt;

      const backdrop = el('div', { id: 'p65MockMapModal', class: 'p35-modal-backdrop' });
      const card = el('div', { class: 'p35-modal-card', style: 'width:min(620px,100%);max-height:86vh;overflow-y:auto;' });
      const close = () => backdrop.remove();

      const partLabels = { vocab: '短文・会話', order: '語順整序', reading: '長文読解', writing: '英作文・Eメール', listening: 'リスニング' };
      const groups = [];
      app.EK.queue.forEach((it, i) => {
        const p = it._part || 'vocab';
        let g = groups.find(x => x.part === p);
        if (!g) { g = { part: p, label: partLabels[p] || p, indices: [] }; groups.push(g); }
        g.indices.push(i);
      });

      const confirmBox = el('div', { hidden: true, style: 'margin-top:10px;padding:10px;border-radius:10px;background:#fef2f2;border:1.5px solid #fca5a5;' });
      const btnSubmitFinal = el('button', {
        type: 'button', class: 'btn primary', style: 'flex:1;',
        onclick: () => {
          if (unansCnt > 0 && confirmBox.hidden) {
            confirmBox.hidden = false;
            confirmBox.replaceChildren(
              el('div', { style: 'font-weight:800;color:#b91c1c;font-size:0.84rem;margin-bottom:8px;' }, `⚠️ 未回答の問題が ${unansCnt} 問あります。このまま採点して提出しますか？`),
              el('div', { class: 'row', style: 'gap:8px;' },
                el('button', { type: 'button', class: 'btn sm', onclick: () => { confirmBox.hidden = true; } }, '戻って見直す'),
                el('button', { type: 'button', class: 'btn sm primary', style: 'background:#dc2626;border-color:#dc2626;', onclick: p65SubmitMockReview }, 'はい、このまま採点して提出')
              )
            );
            return;
          }
          p65SubmitMockReview();
        }
      }, '🏁 全問採点して提出する');

      card.append(
        el('div', { class: 'between', style: 'margin-bottom:8px;' },
          el('strong', { style: 'font-size:1rem;' }, '📋 模試 見直し＆問題ジャンプ一覧'),
          el('button', { type: 'button', class: 'btn xs', onclick: close }, '✕')
        ),
        el('div', { class: 'sub', style: 'font-size:0.82rem;font-weight:800;margin-bottom:10px;' },
          `✅ 回答済 ${ansCnt}/${total}問 ｜ 🚩 要見直し ${flagCnt}問 ｜ ⬜ 未回答 ${unansCnt}問`
        ),
        ...groups.map(g => el('div', { style: 'margin-bottom:10px;' },
          el('div', { style: 'font-size:0.78rem;font-weight:900;color:#475569;margin-bottom:5px;' }, g.label),
          el('div', { class: 'p65-map-grid' },
            ...g.indices.map(i => {
              const isAns = p65IsDraftAnswered(i);
              const isFlag = !!(app.EK.flags && app.EK.flags[i]);
              const isCur = i === app.EK.idx;
              const cls = 'p65-map-btn' + (isAns ? ' answered' : '') + (isFlag ? ' flagged' : '') + (isCur ? ' current' : '');
              return el('button', {
                type: 'button', class: cls,
                onclick: () => { app.EK.idx = i; close(); sfx.tap(); loadEikenQuestion(); }
              }, `${i + 1}${isFlag ? '🚩' : ''}`);
            })
          )
        )),
        confirmBox,
        el('div', { class: 'row', style: 'gap:8px;margin-top:12px;' },
          el('button', { type: 'button', class: 'btn soft', onclick: close }, '← 問題に戻る'),
          btnSubmitFinal
        )
      );
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);
    }

    // =========================================================================
    function p96BuildGrammarMiniQuiz(unit, count = 2, grammarFilter = null) {
      const rows = (unit && Array.isArray(unit.grammar)) ? unit.grammar : [];
      let pool = (rows.length > 2 ? rows.slice(2) : rows).slice();
      if (grammarFilter && (grammarFilter.label || grammarFilter.tip || grammarFilter.example)) {
        const fTxt = `${grammarFilter.label || ''} ${grammarFilter.tip || ''} ${grammarFilter.example || ''}`;
        const rules = [
          { on: /\bcan\b|できる/i, match: /\b(?:can|cannot|can't|could)\b/i },
          { on: /命令文|禁止|please|do not|don't/i, match: /(?:^|\s)(?:please|don't|do not)\b|命令文|禁止/i },
          { on: /進行形|~ing|〜ing/i, match: /進行形|~ing|\b(?:am|is|are|was|were)\s+\w+ing\b/i },
          { on: /let's|しましょう/i, match: /\blet's\b/i },
          { on: /過去形|過去/i, match: /過去|\b(?:did|was|were|went|saw|visited|played)\b/i },
          { on: /未来|\bwill\b|going to/i, match: /\b(?:will|going to)\b|未来/i },
          { on: /不定詞|want to/i, match: /不定詞|\bto\s+[a-z]+/i },
          { on: /動名詞/i, match: /動名詞|\w+ing\b/i },
          { on: /比較|最上級/i, match: /比較|最上級|\b(?:more|most|than|est)\b/i },
          { on: /現在完了/i, match: /現在完了|\b(?:have|has)\s+(?:been|visited|lived|known|seen|finished|eaten|studied)\b/i },
          { on: /受動態|受け身/i, match: /受動態|受け身|\b(?:is|are|was|were)\s+\w+(?:ed|en|built|made|spoken|written)\b/i },
          { on: /関係代名詞/i, match: /関係代名詞|\b(?:which|who|that)\b/i },
          { on: /接続詞|\bbecause\b|\bwhen\b|\bif\b/i, match: /接続詞|\b(?:because|when|if|that)\b/i },
          { on: /助動詞|\bmust\b|\bshould\b|have to|\bmay\b/i, match: /助動詞|\b(?:must|should|have to|may)\b/i },
          { on: /there is|there are/i, match: /\bthere\s+(?:is|are|was|were)\b/i }
        ];
        const activeRules = rules.filter(r => r.on.test(fTxt));
        if (activeRules.length > 0) {
          const matched = rows.filter(row => {
            const rTxt = `${row[1] || ''} ${row[2] || ''} ${row[3] || ''}`;
            return activeRules.some(r => r.match.test(rTxt));
          });
          if (matched.length >= count) {
            pool = matched.slice();
          } else if (matched.length > 0) {
            const rest = rows.filter(r => !matched.includes(r));
            pool = matched.concat(rest);
          }
        }
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, count).map(row => {
        const en = String(row[1] || '').trim();
        const m = en.match(/([.?!]+)$/);
        const endPunct = m ? m[1] : '';
        const body = endPunct ? en.slice(0, -endPunct.length).trim() : en;
        const answer = body.split(/\s+/).filter(Boolean);
        const shuffled = answer.slice();
        if (shuffled.length > 1) {
          for (let tries = 0; tries < 6; tries++) {
            for (let i = shuffled.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            if (shuffled.join(' ') !== answer.join(' ')) break;
          }
          if (shuffled.join(' ') === answer.join(' ')) [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
        }
        return { id: row[0], en, ja: String(row[2] || ''), hint: String(row[3] || ''), endPunct, answer, shuffled };
      });
    }

    function p94OpenGrammarBridge(passageId, onContinueReading) {
      const aux = global.EigoFlowEikenAux && global.EigoFlowEikenAux.create(app, { p96BuildGrammarMiniQuiz });
      return aux ? aux.p94OpenGrammarBridge(passageId, onContinueReading) : (onContinueReading && onContinueReading());
    }
    function p92BuildReadingBridgePanel(passageId) {
      if (!passageId || !window.EIGO_FLOW_READING_VOCAB_BRIDGE) return null;
      const words = window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(passageId);
      const gram = typeof window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar === 'function'
        ? window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(passageId) : null;
      if ((!words || !words.length) && !gram) return null;
      const ksB = kmState();
      const preW = !!(ksB.kfCleared && ksB.kfCleared['bridge_' + passageId + '_lv1']);
      const preG = !!(ksB.bridgeGrammarDone && ksB.bridgeGrammarDone[passageId]);
      const sumTxt = (preW && preG)
        ? `✅ 単語＋文法 予習ずみ！（単語${words.length}語・${gram ? gram.label : ''})`
        : `💡 この長文の予習（単語${words.length}語＋🔑${gram ? gram.label : '文法'}）`;
      return el('details', { style: 'margin-bottom:8px;padding:7px 10px;border-radius:10px;background:#f0fdf4;border:1px solid #86efac;font-size:0.78rem;' },
        el('summary', { style: 'cursor:pointer;font-weight:900;color:#166534;' }, sumTxt),
        gram ? el('div', { style: 'margin-top:6px;padding:6px 8px;border-radius:8px;background:#f5f3ff;border:1px solid #ddd6fe;color:#3b0764;' },
          el('div', { style: 'font-weight:900;' }, `🔑 カギ文法：${gram.label}`),
          el('div', { style: 'font-size:0.74rem;color:#475569;margin-top:2px;' }, `例：${gram.example} — ${gram.tip}`),
          el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:4px;', onclick: () => p94OpenGrammarBridge(passageId) }, '📘 例文を1分確認')
        ) : null,
        el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;' },
          ...words.map(w => el('button', { type: 'button', class: 'btn xs', style: 'background:#fff;border:1px solid #bbf7d0;color:#0f172a;font-weight:700;', onclick: () => { if (soundAllowed()) speakNow(w.en); } }, `${w.en}：${w.ja}`))
        )
      );
    }
    function kfGetCategories() {
      const cats = [];
      let catIdx = 0;
      if (typeof app.EIKEN5_FULL_VOCAB !== 'undefined') {
        app.EIKEN5_FULL_VOCAB.forEach((c, idx) => {
          const items = (c.items || c.words || []).map(w => ({ en: w[0], ja: w[1], grade: '5' }));
          if (items.length >= 4) {
            cats.push({ id: `g5_${c.cat || idx}`, name: `🟢 5級：${c.name}`, grade: '5', items, catIdx: catIdx++ });
          }
        });
      }
      if (typeof KUMON_UNITS !== 'undefined') {
        KUMON_UNITS.filter(u => u.grade === '4' || u.grade === '3').forEach((u) => {
          const items = (u.words || []).map(r => ({ en: r[1], ja: r[2], grade: u.grade }));
          if (items.length >= 4) {
            const icon = u.grade === '4' ? '🔵' : '🟣';
            cats.push({ id: `u_${u.id}`, name: `${icon} ${u.grade}級：${u.title}`, grade: u.grade, items, catIdx: catIdx++ });
          }
        });
      }
      if (window.EIGO_FLOW_READING_VOCAB_BRIDGE && typeof app.EIKEN_EXAM_DATA !== 'undefined') {
        ['5', '4', '3'].forEach((g) => {
          const rArr = (app.EIKEN_EXAM_DATA[g] && Array.isArray(app.EIKEN_EXAM_DATA[g].reading)) ? app.EIKEN_EXAM_DATA[g].reading : [];
          rArr.forEach((p, pi) => {
            const bWords = window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(p.id);
            if (bWords.length >= 4) {
              const st = String(p.title || p.id).replace(/^【[^】]+】\s*/, '');
              cats.push({ id: `bridge_${p.id}`, name: `📖 ${g}級長文${pi + 1} 連動単語：${st}`, grade: g, linkedPassageId: p.id, items: bWords, catIdx: catIdx++ });
            }
          });
        });
      }
      return cats;
    }

    function p310BuildResultMissReviewSection(ekObj) {
      if (!ekObj) return null;
      const list = Array.isArray(ekObj._p310MissDetails) ? ekObj._p310MissDetails.slice() : [];
      if (Array.isArray(ekObj.missed) && ekObj.missed.length > list.length) {
        const seen = new Set(list.map(x => x && x.id).filter(Boolean));
        let remainingIdk = Math.max(0, (Number(ekObj.idkCount) || 0) - list.filter(x => x && x.isIdk).length);
        ekObj.missed.forEach(m => {
          if (!m || (m.id && seen.has(m.id))) return;
          if (m.id) seen.add(m.id);
          const corr = (Array.isArray(m.opts) && typeof m.ans === 'number') ? String(m.opts[m.ans] || '') : String(m.ans || '');
          const inferredIdk = remainingIdk > 0;
          if (inferredIdk) remainingIdk--;
          list.push({ id: m.id || '', part: m._part || '', prompt: String(m.q || m.ja || m.script || '').slice(0, 120), chosen: inferredIdk ? '（分からない）' : '（再開前のミス）', correct: corr, exp: String(m.exp || ''), isIdk: inferredIdk, script: m.script || '', audio: m.audio || null });
        });
      }
      const baseTotal = Math.max(0, Number(ekObj._p97BaseTotal) || (Array.isArray(ekObj.queue) ? ekObj.queue.length : 0));
      const isWeakRev = !!(ekObj.kind === 'weak' || /weak_revenge/i.test(String(ekObj.partKey || '')));
      if (list.length === 0 && !isWeakRev) return null;
      const okCnt = baseTotal > 0 ? Math.min(baseTotal, Math.max(0, Number(ekObj.ok) || 0)) : Math.max(0, Number(ekObj.ok) || 0);
      const idkCnt = Math.min(list.length, Math.max(list.filter(x => x && x.isIdk).length, Number(ekObj.idkCount) || 0));
      const wrongCnt = Math.max(0, list.length - idkCnt);
      const remCnt = baseTotal > 0 ? Math.max(0, baseTotal - okCnt) : list.length;
      const effRem = list.length > 0 ? list.length : remCnt;
      const effOk = baseTotal > 0 ? Math.max(0, baseTotal - effRem) : okCnt;
      const isRo739 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
      const weakAfter = (isWeakRev && !isRo739 && typeof countGradeEikenWeak === 'function' && typeof ekWeakMap === 'function') ? countGradeEikenWeak(ekWeakMap(), ekObj.grade || app.ekGrade || '3') : null;
      const weakBefore = isWeakRev ? (typeof ekObj.weakBefore === 'number' ? ekObj.weakBefore : ((weakAfter || 0) + effOk)) : 0;
      const deltaTag = (isWeakRev && !isRo739 && weakAfter !== null) ? `｜苦手残り ${weakBefore}問→${weakAfter}問` : '';
      const fixedIds776 = (ekObj && ekObj._p654FixedIds && typeof ekObj._p654FixedIds === 'object') ? ekObj._p654FixedIds : {};
      const retryFixedNote776 = list.some(m => m && m.id && fixedIds776[m.id])
        ? '（やり直しで正解した問題も、初回ミスとして復習一覧に残しています）'
        : '';
      const summaryText = isRo739
        ? (isWeakRev && baseTotal > 0
            ? `🔥 苦手リベンジ（今回：正解 ${effOk}・誤答 ${wrongCnt}・分からない ${idkCnt}）${retryFixedNote776}`
            : `📋 今回の内訳：正解 ${okCnt}・誤答 ${wrongCnt}・分からない ${idkCnt}${retryFixedNote776}`)
        : (isWeakRev && baseTotal > 0
            ? (effRem === 0
                ? `🔥 苦手リベンジ：${baseTotal}/${baseTotal}問 すべて克服！${deltaTag}`
                : `🔥 苦手リベンジ：${effOk}/${baseTotal}問克服（残り${effRem}問：誤答${wrongCnt}＋分からない${idkCnt}が次回また出るよ${deltaTag}）${retryFixedNote776}`)
            : `📋 今回の内訳：正解 ${okCnt}・誤答 ${wrongCnt}・分からない ${idkCnt}（あと${list.length}問は次で克服しよう）${retryFixedNote776}`);
      return el('div', {
        class: 'p310-miss-review-box',
        style: 'margin-top:8px;padding:10px 12px;border-radius:12px;background:#fff7ed;border:1.5px solid #fdba74;'
      },
        el('div', { class: 'p310-miss-summary', style: 'font-size:0.84rem;font-weight:900;color:#9a3412;margin-bottom:6px;' }, summaryText),
        ...list.map((m, idx) => {
          const isIdkDisp = !!(m && (m.isIdk || /分からない|わからない/.test(String(m.chosen || ''))));
          const chosenDisp = isIdkDisp ? '（分からない）' : (String((m && m.chosen) || '').trim() || '（未選択）');
          const promptDisp = String((m && m.prompt) || '').trim() || P217_PART_LABELS[m && m.part] || '英検問題';
          return el('div', {
            class: 'p310-miss-item',
            style: 'padding:7px 9px;border-radius:9px;background:#ffffff;border:1px solid #fed7aa;margin-top:6px;font-size:0.78rem;line-height:1.45;'
          },
            el('div', { style: 'font-weight:800;color:#1e293b;' }, `${idx + 1}. ${isIdkDisp ? '🤔 分からない' : '❌ 誤答'}：${promptDisp}`),
            el('div', { style: 'margin-top:2px;color:#475569;' }, `自分の答え：${chosenDisp} ／ `, el('strong', { style: 'color:#15803d;' }, `正解：${m.correct}`)),
            m.exp ? el('div', { style: 'margin-top:2px;color:#334155;' }, `💡 ${m.exp}`) : null,
            (m.part === 'listening' && (m.script || (m.audio && m.audio.length)))
              ? el('button', {
                  type: 'button', class: 'btn xs soft', style: 'margin-top:5px;min-height:44px;',
                  onclick: () => { if (soundAllowed()) speakNow(m.script || m.correct); }
                }, '🔊 音声を聞き直す')
              : null
          );
        })
      );
    }
    global._p310BuildMissReview = p310BuildResultMissReviewSection;
    function p315ExtractListeningQuestion(item) {
      if (!item || typeof item !== 'object') return '';
      if (Array.isArray(item.audio)) {
        for (let i = item.audio.length - 1; i >= 0; i--) {
          const raw = String((item.audio[i] && (item.audio[i].text || item.audio[i].t)) || item.audio[i] || '').trim();
          const m = raw.match(/^(?:Question|Q)\s*:\s*(.+)$/i);
          if (m && m[1]) return m[1].trim();
        }
      }
      const sc = String(item.script || '');
      const sm = sc.match(/(?:^|\n)\s*(?:Question|Q)\s*:\s*([^\n]+)/i);
      if (sm && sm[1]) return sm[1].trim();
      return '';
    }
    function p315BuildQuestionJaHint(qEn) {
      const q = String(qEn || '').trim();
      if (!q) return '';
      const api = global.EigoFlowAnswerTranslation;
      if (api && typeof api.lookupListeningQuestionJa === 'function') {
        const fullJa = api.lookupListeningQuestionJa(q);
        if (fullJa) return fullJa;
      }
      return '';
    }
    function p315BuildListeningQuestionBanner(item) {
      const qEn = p315ExtractListeningQuestion(item);
      if (!qEn) return null;
      const qJa = p315BuildQuestionJaHint(qEn);
      return el('div', {
        class: 'p315-lis-q-banner',
        style: 'margin-bottom:6px;padding:7px 10px;border-radius:8px;background:#fefce8;border:1px solid #fde047;color:#713f12;font-size:0.82rem;font-weight:800;'
      }, `❓ 質問: ${qEn}${qJa ? `（${qJa}）` : ''}`);
    }
    global._p315Listening = {
      extractListeningQuestion: p315ExtractListeningQuestion,
      buildQuestionJaHint: p315BuildQuestionJaHint,
      buildListeningQuestionBanner: p315BuildListeningQuestionBanner
    };
    return {
      k8BuildUnitEPencilBox,
      p99BuildEPencilPanel,
      openEikenStage,
      ekFindRelatedUnit,
      p67LaunchConfetti,
      p67RecordConquered,
      p67ComputeGrowthStats,
      recordEikenAnswerBase,
      p65IsDraftAnswered,
      p65SubmitMockReview,
      p65OpenMockReviewModal,
      p96BuildGrammarMiniQuiz,
      p94OpenGrammarBridge,
      p92BuildReadingBridgePanel,
      kfGetCategories
    };
  }

  global.EigoFlowEikenStudy = { create, buildEikenMistakeLogEntry, countGradeEikenWeak, buildPostAnswerSpeakLines };
})(window);
