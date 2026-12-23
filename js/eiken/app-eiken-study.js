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
      const mod = global.EigoFlowEikenAnswerRecorder;
      if (!mod || typeof mod.create !== 'function') return;
      const api = mod.create(app, { buildEikenMistakeLogEntry, countGradeEikenWeak, buildPostAnswerSpeakLines, ekFindRelatedUnit, p67LaunchConfetti, p67RecordConquered, p315BuildListeningQuestionBanner });
      return api.recordEikenAnswerBase(item, isOk, explainHtml, chosenText);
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
          const og389 = typeof window !== 'undefined' ? window.EigoFlowGrading : null;
          const dispOrder = (d && Array.isArray(d.pickedIdx) && Array.isArray(it.chunks) && og389 && typeof og389.formatOrderSentence === 'function')
            ? og389.formatOrderSentence(d.pickedIdx.map(idx => it.chunks[idx]), it.ans)
            : ((d && d.built) ? d.built.trim() : '');
          userAnsText = dispOrder || '（未回答）';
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
      let selectedRows = null;
      if (grammarFilter && (grammarFilter.label || grammarFilter.tip || grammarFilter.example)) {
        const fTxt = `${grammarFilter.label || ''} ${grammarFilter.tip || ''} ${grammarFilter.example || ''}`;
        const isProhib = /禁止|do not|don't/i.test(fTxt);
        const rules = [
          { on: /\bcan\b|できる/i, match: /\b(?:can|cannot|can't|could)\b/i },
          isProhib
            ? { on: /禁止|do not|don't/i, match: /(?:^|\s)(?:don't|do not)\b|禁止/i }
            : { on: /命令文|please/i, match: /(?:^|\s)(?:please|don't|do not)\b|命令文/i },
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
          if (activeRules.length >= 2 && matched.length >= count) {
            const chosen = [];
            for (const rule of activeRules) {
              if (chosen.length >= count) break;
              const cands = matched.filter(row => {
                if (chosen.includes(row)) return false;
                const rTxt = `${row[1] || ''} ${row[2] || ''} ${row[3] || ''}`;
                return rule.match.test(rTxt);
              });
              if (cands.length) chosen.push(cands[Math.floor(Math.random() * cands.length)]);
            }
            const restMatched = matched.filter(r => !chosen.includes(r));
            for (let i = restMatched.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [restMatched[i], restMatched[j]] = [restMatched[j], restMatched[i]];
            }
            selectedRows = chosen.concat(restMatched).slice(0, count);
          } else if (matched.length >= count) {
            pool = matched.slice();
          } else if (matched.length > 0) {
            const rest = rows.filter(r => !matched.includes(r));
            pool = matched.concat(rest);
          }
        }
      }
      if (!selectedRows) {
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        selectedRows = pool.slice(0, count);
      }
      return selectedRows.map(row => {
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
    function p92BuildReadingBridgePanel(passageId, opts) {
      if (!passageId || !window.EIGO_FLOW_READING_VOCAB_BRIDGE) return null;
      const words = window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(passageId);
      const gram = typeof window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar === 'function'
        ? window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(passageId) : null;
      if ((!words || !words.length) && !gram) return null;
      const qs541 = (opts && Array.isArray(opts.passageQuestions))
        ? opts.passageQuestions
        : ((app.EK && Array.isArray(app.EK.queue)) ? app.EK.queue.filter(q => q && q.passageId === passageId) : []);
      const rsf541 = window.EigoFlowReadingSlashFlow;
      const spoilerToks541 = (rsf541 && typeof rsf541.collectSpoilerTokens === 'function') ? rsf541.collectSpoilerTokens(qs541) : [];
      const testedVocab541 = (rsf541 && typeof rsf541.collectTestedVocab === 'function') ? rsf541.collectTestedVocab(qs541) : {};
      const safeGramEx541 = (gram && gram.example && spoilerToks541.length && rsf541 && typeof rsf541.maskSpoilerInText === 'function')
        ? rsf541.maskSpoilerInText(gram.example, spoilerToks541)
        : (gram ? gram.example : '');
      const ksB = kmState();
      const preW = !!(ksB.kfCleared && ksB.kfCleared['bridge_' + passageId + '_lv1']);
      const preG = !!(ksB.bridgeGrammarDone && ksB.bridgeGrammarDone[passageId]);
      const gLabel596 = gram ? gram.label : '文法';
      const wStat596 = preW ? '✅' : '未';
      const gStat596 = preG ? '✅' : '未';
      const sumTxt = (preW && preG)
        ? `✅ 単語＋文法 予習ずみ！（単語${words.length}語・${gram ? gram.label : ''}）`
        : `💡 この長文の予習（単語${wStat596} ${words.length}語／構文${gStat596} 🔑${gLabel596}）`;
      const bridgeCat604 = (words && words.length >= 4 && typeof app.startKotobaFlowStage === 'function')
        ? (kfGetCategories().find(c => c && c.id === 'bridge_' + passageId) || null)
        : null;
      const btnWordCnt604 = (bridgeCat604 && Array.isArray(bridgeCat604.items) && bridgeCat604.items.length >= words.length)
        ? bridgeCat604.items.length
        : words.length;
      const wordBtn597 = (words && words.length >= 4 && typeof app.startKotobaFlowStage === 'function')
        ? el('button', {
            type: 'button',
            class: preW ? 'btn xs soft p597-bridge-vocab-btn' : 'btn xs primary p597-bridge-vocab-btn',
            style: 'margin-top:6px;',
            onclick: () => {
              const cat = bridgeCat604 || kfGetCategories().find(c => c && c.id === 'bridge_' + passageId) || null;
              if (!cat) return;
              const rgc598 = window.EigoFlowReadingGrammarCycle;
              if (rgc598 && typeof rgc598.setBridgeChain === 'function') {
                const goBack598 = () => {
                  if (typeof app.showView === 'function') app.showView('viewEiken');
                  if (typeof app.startEikenPart === 'function') {
                    app.startEikenPart('reading', null, { batchSize: 6, targetPassageId: passageId });
                  }
                };
                rgc598.setBridgeChain({
                  passageId,
                  grade: String(cat.grade || '5'),
                  grammarLabel: (gram && gram.label) || '',
                  onAfterVocab: () => {
                    if (!preG && gram) p94OpenGrammarBridge(passageId, goBack598);
                    else goBack598();
                  }
                });
              }
              app.startKotobaFlowStage(cat, 1);
            }
          }, preW ? `✅ 単語${btnWordCnt604}語をもう一度確認` : `📝 単語${btnWordCnt604}語を先にマスター`)
        : null;
      return el('details', { style: 'margin-bottom:8px;padding:7px 10px;border-radius:10px;background:#f0fdf4;border:1px solid #86efac;font-size:0.78rem;' },
        el('summary', { style: 'cursor:pointer;font-weight:900;color:#166534;' }, sumTxt),
        wordBtn597,
        gram ? el('div', { style: 'margin-top:6px;padding:6px 8px;border-radius:8px;background:#f5f3ff;border:1px solid #ddd6fe;color:#3b0764;' },
          el('div', { style: 'font-weight:900;' }, `🔑 カギ文法：${gram.label}`),
          el('div', { style: 'font-size:0.74rem;color:#475569;margin-top:2px;' }, `例：${safeGramEx541} — ${(window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.sanitizeBulletCircledNumbers === 'function') ? window.EigoFlowStageReadingGuide.sanitizeBulletCircledNumbers(gram.tip) : gram.tip}`),
          el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:4px;', onclick: () => p94OpenGrammarBridge(passageId) }, preG ? '✅ 例文をもう一度確認' : '📘 例文を1分確認')
        ) : null,
        el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;' },
          ...words.map(w => {
            const hideMean541 = !!(w && w.en && testedVocab541[String(w.en).trim().toLowerCase()]);
            const lbl541 = hideMean541 ? `${w.en}（意味は設問で確認）` : `${w.en}：${w.ja}`;
            return el('button', { type: 'button', class: 'btn xs', style: 'background:#fff;border:1px solid #bbf7d0;color:#0f172a;font-weight:700;', onclick: () => { if (soundAllowed()) speakNow(w.en); } }, lbl541);
          })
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
        const stop604 = new Set(['a','an','the','is','am','are','was','were','be','been','being','in','on','at','to','of','for','with','by','from','as','into','about','and','or','but','so','if','that','this','these','those','i','you','he','she','it','we','they','me','him','her','us','them','my','your','his','its','our','their','do','does','did','have','has','had','will','would','can','could','not','no','yes','very','too','also','here','there','then','now','one','two','three']);
        const vocabIdx604 = new Map();
        const regBank604 = (bank, gr) => {
          if (!Array.isArray(bank)) return;
          bank.forEach((c) => {
            (c.items || c.words || []).forEach((w) => {
              const en = String((w && w[0]) || '').trim();
              const ja = String((w && w[1]) || '').trim();
              const k = en.toLowerCase();
              if (en && ja && !vocabIdx604.has(k)) vocabIdx604.set(k, { en, ja, grade: gr });
            });
          });
        };
        regBank604(app.EIKEN5_FULL_VOCAB, '5');
        regBank604(app.EIKEN4_FULL_VOCAB, '4');
        regBank604(app.EIKEN3_FULL_VOCAB, '3');
        ['5', '4', '3'].forEach((g) => {
          const rArr = (app.EIKEN_EXAM_DATA[g] && Array.isArray(app.EIKEN_EXAM_DATA[g].reading)) ? app.EIKEN_EXAM_DATA[g].reading : [];
          rArr.forEach((p, pi) => {
            const bWords = window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(p.id);
            if (bWords.length >= 4) {
              const tested752 = (window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.getTestedVocabSetForPassage === 'function')
                ? window.EigoFlowReadingSlashFlow.getTestedVocabSetForPassage(p, window.EIGO_FLOW_READING_VOCAB_BRIDGE)
                : {};
              const merged604 = bWords.filter(w => !tested752[String((w && w.en) || '').trim().toLowerCase()]);
              const seen604 = new Set(merged604.map(w => String((w && w.en) || '').trim().toLowerCase()));
              Object.keys(tested752).forEach(k => seen604.add(k));
              if (vocabIdx604.size > 0 && p && p.passage) {
                const toks = String(p.passage).toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g) || [];
                for (let ti = 0; ti < toks.length && merged604.length < 30; ti++) {
                  const tok = toks[ti];
                  if (tok.length < 3 || stop604.has(tok) || seen604.has(tok)) continue;
                  let hit = vocabIdx604.get(tok);
                  if (!hit && tok.endsWith('s') && tok.length > 3) hit = vocabIdx604.get(tok.slice(0, -1));
                  if (!hit && tok.endsWith('ed') && tok.length > 4) hit = vocabIdx604.get(tok.slice(0, -2)) || vocabIdx604.get(tok.slice(0, -1));
                  if (!hit && tok.endsWith('ing') && tok.length > 5) hit = vocabIdx604.get(tok.slice(0, -3)) || vocabIdx604.get(tok.slice(0, -3) + 'e');
                  if (hit) {
                    const hk = hit.en.toLowerCase();
                    if (!seen604.has(hk)) {
                      seen604.add(hk);
                      merged604.push({ en: hit.en, ja: hit.ja, grade: g });
                    }
                  }
                }
              }
              const st = String(p.title || p.id).replace(/^【[^】]+】\s*/, '');
              cats.push({ id: `bridge_${p.id}`, name: `📖 ${g}級長文${pi + 1} 連動単語：${st}`, grade: g, linkedPassageId: p.id, items: merged604, catIdx: catIdx++ });
            }
          });
        });
      }
      return cats;
    }

    function p310BuildResultMissReviewSection(ekObj) {
      if (!ekObj) return null;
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
      const queue107 = Array.isArray(ekObj.queue) ? ekObj.queue : [];
      const resolveOrigNum107 = (entry, fallbackIdx) => {
        if (entry && typeof entry.qNum === 'number' && entry.qNum > 0) return entry.qNum;
        if (entry && entry.id && queue107.length > 0) {
          const qi = queue107.findIndex(q => q && q.id === entry.id);
          if (qi >= 0) return qi + 1;
        }
        return fallbackIdx + 1;
      };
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
          const qIdx107 = queue107.indexOf(m);
          const qNum107 = qIdx107 >= 0 ? (qIdx107 + 1) : ((m.id && queue107.length) ? (queue107.findIndex(q => q && q.id === m.id) + 1) : 0);
          const expRaw107 = String(m.exp || '').trim();
          list.push({ id: m.id || '', qNum: qNum107, part: m._part || '', prompt: clipClean107(String(m.q || m.ja || m.script || ''), 120), chosen: inferredIdk ? '（分からない）' : '（再開前のミス）', correct: corr, exp: clipClean107(expRaw107, 140), expFull: expRaw107, isIdk: inferredIdk, script: m.script || '', audio: m.audio || null });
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
      const scriptAssistedOk754 = Math.min(okCnt, Math.max(0, Number(ekObj._p617ScriptAssistedOk) || 0));
      const regOkCnt754 = Math.max(0, okCnt - scriptAssistedOk754);
      const breakdownLabel754 = scriptAssistedOk754 > 0
        ? `通常正解 ${regOkCnt754}・スクリプト確認で正解 ${scriptAssistedOk754}・誤答 ${wrongCnt}・分からない ${idkCnt}`
        : `正解 ${okCnt}・誤答 ${wrongCnt}・分からない ${idkCnt}`;
      const summaryText = isRo739
        ? (isWeakRev && baseTotal > 0
            ? (scriptAssistedOk754 > 0
                ? `🔥 苦手リベンジ（今回：${breakdownLabel754}）${retryFixedNote776}`
                : `🔥 苦手リベンジ（今回：正解 ${effOk}・誤答 ${wrongCnt}・分からない ${idkCnt}）${retryFixedNote776}`)
            : `📋 今回の内訳：${breakdownLabel754}${retryFixedNote776}`)
        : (isWeakRev && baseTotal > 0
            ? (effRem === 0
                ? `🔥 苦手リベンジ：${baseTotal}/${baseTotal}問 すべて克服！${deltaTag}`
                : `🔥 苦手リベンジ：${effOk}/${baseTotal}問克服（残り${effRem}問：誤答${wrongCnt}＋分からない${idkCnt}が次回また出るよ${deltaTag}）${retryFixedNote776}`)
            : `📋 今回の内訳：${breakdownLabel754}（あと${list.length}問は次で克服しよう）${retryFixedNote776}`);
      return el('div', {
        class: 'p310-miss-review-box',
        style: 'margin-top:8px;padding:10px 12px;border-radius:12px;background:#fff7ed;border:1.5px solid #fdba74;'
      },
        el('div', { class: 'p310-miss-summary', style: 'font-size:0.84rem;font-weight:900;color:#9a3412;margin-bottom:6px;' },
          summaryText,
          list.length > 0 ? el('div', { class: 'p107-miss-only-label', style: 'font-size:0.74rem;font-weight:800;color:#9a3412;margin-top:2px;' }, 'ミスだけ表示（元の問題番号）') : null
        ),
        ...list.map((m, idx) => {
          const origNum = resolveOrigNum107(m, idx);
          const isIdkDisp = !!(m && (m.isIdk || /分からない|わからない/.test(String(m.chosen || ''))));
          const chosenDisp = isIdkDisp ? '（分からない）' : (String((m && m.chosen) || '').trim() || '（未選択）');
          const promptDisp = clipClean107(String((m && m.prompt) || '').trim() || P217_PART_LABELS[m && m.part] || '英検問題', 120);
          const expFullStr = String((m && (m.expFull || m.exp)) || '').trim();
          const expShortStr = expFullStr ? clipClean107(expFullStr, 90) : '';
          const expEl = !expFullStr ? null : (expShortStr !== expFullStr
            ? el('details', { class: 'p107-exp-details', style: 'margin-top:2px;color:#334155;' },
                el('summary', { style: 'cursor:pointer;list-style:none;' }, `💡 ${expShortStr}（全文を見る）`),
                el('div', { style: 'margin-top:3px;padding-left:14px;' }, expFullStr)
              )
            : el('div', { style: 'margin-top:2px;color:#334155;' }, `💡 ${expShortStr}`));
          return el('div', {
            class: 'p310-miss-item',
            style: 'padding:7px 9px;border-radius:9px;background:#ffffff;border:1px solid #fed7aa;margin-top:6px;font-size:0.78rem;line-height:1.45;'
          },
            el('div', { style: 'font-weight:800;color:#1e293b;' }, `${origNum}. ${isIdkDisp ? '🤔 分からない' : '❌ 誤答'}：${promptDisp}`),
            el('div', { style: 'margin-top:2px;color:#475569;' }, `自分の答え：${chosenDisp} ／ `, el('strong', { style: 'color:#15803d;' }, `正解：${m.correct}`)),
            expEl,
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
