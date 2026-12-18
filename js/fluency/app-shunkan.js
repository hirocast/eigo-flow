// 役割: 瞬間英作文・パターン組み替え・自由スピーキング道場（#viewShunkan）の進行と添削を担当する
// 公開する関数: window.EigoFlowShunkan (create, SHUNKAN_PATTERNS, SHUNKAN_FREE_TOPICS, getShGrade, setShGrade, resetShunkan, stopShunkanTimer, updateShunkanHomeBadge, renderShunkanLobby, startShunkanDrill, openShunkanFreeTopic, bindShunkanEvents)
// 依存先: window.EIGO_FLOW_VOCAB_BANKS, window.EigoFlowApp
(function (global) {
  'use strict';

  var SHUNKAN_PATTERNS = (global.EIGO_FLOW_VOCAB_BANKS && global.EIGO_FLOW_VOCAB_BANKS.SHUNKAN_PATTERNS) || {};
  var SHUNKAN_FREE_TOPICS = (global.EIGO_FLOW_VOCAB_BANKS && global.EIGO_FLOW_VOCAB_BANKS.SHUNKAN_FREE_TOPICS) || {};

  var SHUNKAN_DRAFT_KEY = 'eigo_flow_shunkan_draft_v1';

  function normalizeDiffWord(word) {
    return String(word || '').toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
  }

  function buildShunkanDiffTokens(userText, targetText) {
    var uWords = String(userText || '').trim().split(/\s+/).filter(Boolean);
    var tWords = String(targetText || '').trim().split(/\s+/).filter(Boolean);
    var uNorm = uWords.map(normalizeDiffWord);
    var tNorm = tWords.map(normalizeDiffWord);
    var m = uNorm.length;
    var n = tNorm.length;
    var dp = Array.from({ length: m + 1 }, function () { return new Array(n + 1).fill(0); });
    for (var i = m - 1; i >= 0; i--) {
      for (var j = n - 1; j >= 0; j--) {
        if (uNorm[i] && uNorm[i] === tNorm[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
        else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var uMatched = new Array(m).fill(false);
    var tMatched = new Array(n).fill(false);
    var ii = 0, jj = 0;
    while (ii < m && jj < n) {
      if (uNorm[ii] && uNorm[ii] === tNorm[jj]) {
        uMatched[ii] = true;
        tMatched[jj] = true;
        ii++; jj++;
      } else if (dp[ii + 1][jj] >= dp[ii][jj + 1]) {
        ii++;
      } else {
        jj++;
      }
    }
    var userTokens = uWords.map(function (w, idx) { return { text: w, matched: uMatched[idx] }; });
    var targetTokens = tWords.map(function (w, idx) { return { text: w, matched: tMatched[idx] }; });
    var mismatchCount = userTokens.filter(function (x) { return !x.matched; }).length
      + targetTokens.filter(function (x) { return !x.matched; }).length;
    return { userTokens: userTokens, targetTokens: targetTokens, mismatchCount: mismatchCount };
  }

  function getSafeStorage(storage) {
    if (storage) return storage;
    try { return global.localStorage || null; } catch (_) { return null; }
  }

  function saveShunkanDraft(state, storage) {
    var ls = getSafeStorage(storage);
    if (!ls || !state || !Array.isArray(state.queue) || state.queue.length === 0) return false;
    var nextIdx = state.answered ? (Number(state.idx) || 0) + 1 : (Number(state.idx) || 0);
    if (nextIdx >= state.queue.length) {
      clearShunkanDraft(ls);
      return false;
    }
    var payload = {
      version: 1,
      savedAt: Date.now(),
      mode: state.mode || 'instant',
      grade: String(state.grade || '5'),
      unitId: String(state.unitId || ''),
      limitSec: Number(state.limitSec) || 0,
      queue: state.queue,
      idx: nextIdx,
      ok: Number(state.ok) || 0,
      ng: Number(state.ng) || 0,
      missed: Array.isArray(state.missed) ? state.missed : []
    };
    try {
      ls.setItem(SHUNKAN_DRAFT_KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadShunkanDraft(storage) {
    var ls = getSafeStorage(storage);
    if (!ls) return null;
    try {
      var raw = ls.getItem(SHUNKAN_DRAFT_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.queue) || parsed.queue.length === 0) return null;
      var idx = Number(parsed.idx);
      if (!Number.isFinite(idx) || idx < 0 || idx >= parsed.queue.length) return null;
      return {
        version: 1,
        savedAt: Number(parsed.savedAt) || 0,
        mode: parsed.mode || 'instant',
        grade: String(parsed.grade || '5'),
        unitId: String(parsed.unitId || ''),
        limitSec: Number(parsed.limitSec) || 0,
        queue: parsed.queue,
        idx: idx,
        ok: Number(parsed.ok) || 0,
        ng: Number(parsed.ng) || 0,
        missed: Array.isArray(parsed.missed) ? parsed.missed : []
      };
    } catch (_) {
      return null;
    }
  }

  function clearShunkanDraft(storage) {
    var ls = getSafeStorage(storage);
    if (!ls) return;
    try { ls.removeItem(SHUNKAN_DRAFT_KEY); } catch (_) {}
  }


  const P457_SHUNKAN_ALTS = {
    k3_4_g1: [
      "I have a friend that lives there.",
      "I have a friend living there.",
      "I have a friend who is living there.",
      "I have a friend that is living there."
    ],
    k3_4_g2: ["This is the book that I bought.", "This is the book I bought."],
    k3_4_g3: [
      "The boy who is running over there is Ken.",
      "The boy that is running over there is Ken.",
      "The boy who runs over there is Ken.",
      "The boy that runs over there is Ken."
    ],
    k3_4_g4: [
      "This is a picture which she drew.",
      "This is the picture which she drew.",
      "This is a picture that she drew.",
      "This is the picture that she drew.",
      "This is a picture she drew.",
      "This is the picture she drew.",
      "This is a picture which was painted by her.",
      "This is a picture that was painted by her.",
      "This is the picture painted by her.",
      "This is a picture which she painted.",
      "This is the picture which she painted."
    ],
    k3_4_g5: ["I like the music which he plays.", "I like the music he plays."],
    k3_4_g6: ["Look at the dog which is sleeping now.", "Look at the dog that is sleeping now."]
  };

  function p457MatchShunkanAnswer(q, cleaned, normFn) {
    const raw = String(cleaned || "").trim();
    if (!raw || !q || !q.ans) return { ok: false, isAlt: false };
    const norm = typeof normFn === "function" ? normFn : (t) => String(t || "").trim().toLowerCase().replace(/[^a-z0-9'\s]/g, "").replace(/\s+/g, " ");
    const normUser = norm(raw);
    const normTarget = norm(q.ans);
    if (normUser === normTarget) return { ok: true, isAlt: false };
    const alts = [];
    if (Array.isArray(q.alts)) alts.push(...q.alts);
    if (q.id && Array.isArray(P457_SHUNKAN_ALTS[q.id])) alts.push(...P457_SHUNKAN_ALTS[q.id]);
    if (/\bwhich\b/i.test(q.ans)) alts.push(q.ans.replace(/\bwhich\b/gi, "that"));
    if (/\bthat\b/i.test(q.ans)) alts.push(q.ans.replace(/\bthat\b/gi, "which"));
    for (const a of alts) {
      if (normUser === norm(a)) return { ok: true, isAlt: true, matched: a };
    }
    return { ok: false, isAlt: false };
  }
  if (typeof global !== "undefined") global.p457MatchShunkanAnswer = p457MatchShunkanAnswer;

  function pickDefaultShunkanUnit(units, grade, ks) {
    const g = String(grade || '5');
    const gUnits = (Array.isArray(units) ? units : []).filter(u => u && String(u.grade) === g);
    const repMap = (ks && ks.repeatDone && typeof ks.repeatDone === 'object') ? ks.repeatDone : {};
    const masMap = (ks && ks.shunkanMastered && typeof ks.shunkanMastered === 'object') ? ks.shunkanMastered : {};
    for (let i = 0; i < gUnits.length; i++) {
      const u = gUnits[i];
      const rows = Array.isArray(u.grammar) ? u.grammar : [];
      if (!rows.length) continue;
      const repeatDone = rows.filter(r => repMap[r[0]]).length;
      const masteredCount = rows.filter(r => masMap[r[0]]).length;
      if (masteredCount < rows.length) {
        return {
          unitId: u.id,
          unitTitle: u.title,
          isMix: false,
          repeatDone,
          masteredCount,
          totalCount: rows.length
        };
      }
    }
    return {
      unitId: '',
      unitTitle: `英検${g}級 全体ミックス`,
      isMix: true,
      repeatDone: 0,
      masteredCount: 0,
      totalCount: 0
    };
  }

  function create(app) {
    const {
      KUMON_UNITS, $, $$, cleanEn, el, saveData, recordStudyActivity,
      soundAllowed, sfx, speakNow, stopMicRec, evaluatePronunciation,
      startMicCapture, runOnlineLanguageToolCheck, requestSpeak, toast,
      showView, computeMasks, applySettingsUI, renderHome,
      kmNormalizeForEval, kmAnalyzeAnswerDiff, kmRecordMistakeLog,
      kmState, kmGetCurrentGrade, kmAllItems, kmRecordSrs
    } = app;

    let shGrade = '5';
    let shLimitSec = 0;
    let shUnitId = '';
    let shUnitExplicit = false;
    let SH = null;
    let shTimerId = null;
    let shPlayTimerId = null;

    function stopShunkanTimer() {
      if (shTimerId) { clearInterval(shTimerId); shTimerId = null; }
    }

    function isDrillInProgress() {
      return !!(SH && Array.isArray(SH.queue) && SH.queue.length > 0 && $('shDrillWrap') && !$('shDrillWrap').hidden && (!$('shSummaryPanel') || $('shSummaryPanel').hidden));
    }

    function persistShunkanProgress(showSavedToast) {
      if (!isDrillInProgress()) return false;
      const saved = saveShunkanDraft(SH);
      if (saved && showSavedToast && typeof toast === 'function') {
        toast('💾 途中経過を保存しました。続きから再開できます');
      }
      return saved;
    }

    function formatShunkanDrillTitle(mode, grade, unitId, limitSec, queueLen) {
      const uObj = unitId ? KUMON_UNITS.find(u => u.id === unitId) : null;
      const scopeTag = uObj ? uObj.title.split('：')[0] : `英検${grade}級 全体`;
      const secTag = limitSec === 0 ? '♾無制限' : `${limitSec}秒`;
      return mode === 'repeat'
        ? `🎧 口慣らし音読（${scopeTag}・${queueLen}文）`
        : (mode === 'instant'
          ? `⚡ 瞬間英作文（${scopeTag}・${secTag}）`
          : `🔀 英検${grade}級 パターン組み替え`);
    }

    function resumeShunkanDraft() {
      const draft = loadShunkanDraft();
      if (!draft) { renderShunkanLobby(); return; }
      shGrade = draft.grade || '5';
      shLimitSec = Number(draft.limitSec) || 0;
      shUnitId = draft.unitId || '';
      SH = {
        mode: draft.mode,
        grade: shGrade,
        unitId: shUnitId,
        limitSec: draft.mode === 'repeat' ? 0 : shLimitSec,
        queue: draft.queue,
        idx: draft.idx,
        ok: draft.ok,
        ng: draft.ng,
        answered: false,
        practicing: false,
        usedHint: false,
        startMs: 0,
        leftSec: draft.mode === 'repeat' ? 0 : shLimitSec,
        missed: draft.missed.slice()
      };
      $('shLobbyWrap').hidden = true;
      $('shFreeWrap').hidden = true;
      $('shDrillWrap').hidden = false;
      $('shSummaryPanel').hidden = true;
      $('shDrillTitle').textContent = formatShunkanDrillTitle(SH.mode, SH.grade, SH.unitId, SH.limitSec, SH.queue.length);
      loadShunkanQuestion();
    }

    function renderShunkanResumeBanner() {
      const lobby = $('shLobbyWrap');
      if (!lobby) return;
      const existing = $('shResumeCard');
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      const draft = loadShunkanDraft();
      if (!draft) return;
      const modeLabel = draft.mode === 'repeat'
        ? '🎧 口慣らし音読'
        : (draft.mode === 'pattern' ? '🔀 パターン組み替え' : '⚡ 瞬間英作文');
      const isDiffGrade777 = String(draft.grade || '') !== String(shGrade || '');
      const card = el('div', { id: 'shResumeCard', class: 'card sh-resume-card' },
        el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;' },
          el('strong', { style: 'font-size:0.94rem;color:#0369a1;' }, `⏸ 途中の練習があります（${modeLabel}・英検${draft.grade}級）`),
          el('span', { class: 'badge ok' }, `${draft.idx + 1} / ${draft.queue.length} 問目から`)
        ),
        isDiffGrade777 ? el('div', { class: 'sub p777-sh-grade-diff-note', style: 'font-size:0.76rem;color:#475569;margin-top:4px;line-height:1.45;' },
          `※以前「英検${draft.grade}級」で途中保存した練習です（下の緑ボタンは現在の学習級・英検${shGrade}級）。`
        ) : null,
        el('div', { class: 'sh-resume-actions' },
          el('button', {
            type: 'button',
            id: 'btnShResumeDraft',
            class: 'btn soft',
            style: 'flex:1;',
            onclick: () => { sfx.tap(); resumeShunkanDraft(); }
          }, `▶ 続きから（英検${draft.grade}級・${draft.idx + 1} / ${draft.queue.length}）`),
          el('button', {
            type: 'button',
            id: 'btnShDiscardDraft',
            class: 'btn sm',
            onclick: () => { sfx.tap(); clearShunkanDraft(); renderShunkanLobby(); }
          }, '最初から')
        )
      );
      lobby.insertBefore(card, lobby.firstChild);
    }

    function updateShunkanHomeBadge() {
      const ks = kmState();
      const tg = ks.targetGrade || '5';
      const gramIds = kmAllItems().filter(x => x.grade === tg && x.stage === 'grammar').map(x => x.id);
      const done = gramIds.filter(id => ks.shunkanMastered[id]).length;
      if ($('shHomeProgBadge')) $('shHomeProgBadge').textContent = `${tg}級 瞬間英作文 ${done} / ${gramIds.length}`;
    }

    function renderShunkanLobby() {
      stopShunkanTimer();
      stopMicRec();
      $('shLobbyWrap').hidden = false;
      $('shDrillWrap').hidden = true;
      $('shFreeWrap').hidden = true;
      $$('.sh-grade-btn').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shGrade === shGrade)));
      $$('.sh-sec-btn').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.shSec) === shLimitSec)));
      const ksNow = kmState();
      const gUnits = KUMON_UNITS.filter(u => u.grade === shGrade);
      if (shUnitId && !gUnits.some(u => u.id === shUnitId)) {
        shUnitId = '';
        shUnitExplicit = false;
      }
      const autoRec = pickDefaultShunkanUnit(KUMON_UNITS, shGrade, ksNow);
      if (!shUnitExplicit) {
        shUnitId = autoRec.unitId;
      }
      const unitSel = $('shUnitSelect');
      if (unitSel) {
        unitSel.replaceChildren(
          el('option', { value: '' }, `🌐 英検${shGrade}級 全体ミックス（全48文・8問ランダム）`),
          ...gUnits.map(u => {
            const gRows = u.grammar || [];
            const rCnt = gRows.filter(r => ksNow.repeatDone[r[0]]).length;
            const mCnt = gRows.filter(r => ksNow.shunkanMastered[r[0]]).length;
            return el('option', { value: u.id }, `${u.title}（音読 ${rCnt}/${gRows.length}・瞬間 ${mCnt}/${gRows.length}）`);
          })
        );
        unitSel.value = shUnitId;
      }
      const activeUnit = shUnitId ? gUnits.find(u => u.id === shUnitId) : null;
      const activeRows = activeUnit && Array.isArray(activeUnit.grammar) ? activeUnit.grammar : [];
      const activeRepDone = activeRows.filter(r => ksNow.repeatDone && ksNow.repeatDone[r[0]]).length;
      const activeMasDone = activeRows.filter(r => ksNow.shunkanMastered && ksNow.shunkanMastered[r[0]]).length;
      const needRepeatFirst = !!(activeUnit && activeRepDone < activeRows.length);
      if ($('p283CurrentScopeSummary')) {
        $('p283CurrentScopeSummary').textContent = activeUnit
          ? `🎯 いまの練習範囲（英検${shGrade}級・単元別）：${activeUnit.title}（音読 ${activeRepDone}/${activeRows.length}・瞬間 ${activeMasDone}/${activeRows.length}）`
          : `🎯 いまの練習範囲（英検${shGrade}級・全体ミックス）：全48文から8問ランダム`;
      }
      if ($('btnP283StartTodaySpeak')) {
        $('btnP283StartTodaySpeak').textContent = needRepeatFirst
          ? `▶ 今日のスピーキングをはじめる（口慣らし音読${activeRows.length}文 → 瞬間英作文）`
          : (activeUnit
            ? `▶ 今日のスピーキングをはじめる（${activeUnit.title.split('：')[0]}・瞬間英作文）`
            : `▶ 今日のスピーキングをはじめる（英検${shGrade}級 全体ミックス8問）`);
      }

      const ks = kmState();
      const gLabel = { '5': '🟢 英検5級', '4': '🔵 英検4級', '3': '🟣 英検3級' }[shGrade];
      const gramIds = kmAllItems().filter(x => x.grade === shGrade && x.stage === 'grammar').map(x => x.id);
      const instDone = gramIds.filter(id => ks.shunkanMastered[id]).length;
      const pats = SHUNKAN_PATTERNS[shGrade] || [];
      const patDone = pats.filter(p => ks.patternMastered[p.id]).length;
      const topics = SHUNKAN_FREE_TOPICS[shGrade] || [];
      const freeDone = topics.filter(t => ks.freeSpeakDone[t.id]).length;

      const tot = gramIds.length + pats.length + topics.length;
      const doneTot = instDone + patDone + freeDone;
      const pct = tot > 0 ? Math.round((doneTot / tot) * 100) : 0;

      $('shGradeTitle').textContent = `${gLabel} 瞬間英作文＆自由スピーキング 達成度`;
      $('shMasteryPct').textContent = `${pct}%${pct === 100 ? ' 👑完全制覇！' : ''}`;
      $('shMasteryBar').style.width = `${pct}%`;
      $('shStatInstant').textContent = `⚡ 瞬間英作文：${instDone} / ${gramIds.length}`;
      $('shStatPattern').textContent = `🔀 パターン組み替え：${patDone} / ${pats.length}`;
      $('shStatFree').textContent = `💬 自由スピーキング：${freeDone} / ${topics.length}`;

      const grid = $('shFreeTopicGrid');
      grid.replaceChildren();
      topics.forEach(t => {
        const isDone = !!ks.freeSpeakDone[t.id];
        grid.appendChild(el('button', {
          type: 'button',
          class: 'sh-topic-card' + (isDone ? ' done' : ''),
          onclick: () => openShunkanFreeTopic(t)
        },
          el('div', { class: 'between', style: 'margin-bottom:3px;' },
            el('strong', { style: 'font-size:0.86rem;' }, t.title),
            el('span', { class: 'badge ' + (isDone ? 'ok' : 'muted'), style: 'font-size:0.7rem;' }, isDone ? '✅ 達成' : '未挑戦')
          ),
          el('div', { class: 'sub', style: 'font-size:0.76rem;line-height:1.4;' }, t.qJa)
        ));
      });
      renderShunkanResumeBanner();
      updateShunkanHomeBadge();
    }

    function startShunkanDrill(mode, overrideUnitId) {
      const ks = kmState();
      const targetUid = typeof overrideUnitId === 'string' ? overrideUnitId : shUnitId;
      let pool = [];
      let limitCount = 8;
      if (mode === 'repeat' || mode === 'instant') {
        let items = kmAllItems().filter(x => x.grade === shGrade && x.stage === 'grammar');
        if (targetUid) {
          items = items.filter(x => x.unitId === targetUid);
          limitCount = items.length;
        }
        pool = items.map(x => ({
          id: x.id, ja: x.ja, ans: x.en, tip: x.note || '', unitId: x.unitId, base: '', mission: ''
        }));
        if (!targetUid && mode === 'instant') {
          // Priority: 1) weak -> 2) not yet shunkanMastered -> 3) random
          pool.sort((a, b) => {
            const wDiff = (ks.weak[b.id] || 0) - (ks.weak[a.id] || 0);
            if (wDiff !== 0) return wDiff;
            const mDiff = (ks.shunkanMastered[a.id] ? 1 : 0) - (ks.shunkanMastered[b.id] ? 1 : 0);
            if (mDiff !== 0) return mDiff;
            return Math.random() - 0.5;
          });
        } else if (!targetUid && mode === 'repeat') {
          pool.sort((a, b) => ((ks.repeatDone[a.id] ? 1 : 0) - (ks.repeatDone[b.id] ? 1 : 0)) || (Math.random() - 0.5));
        }
      } else {
        pool = (SHUNKAN_PATTERNS[shGrade] || []).slice().sort((a, b) => {
          const mDiff = (ks.patternMastered[a.id] ? 1 : 0) - (ks.patternMastered[b.id] ? 1 : 0);
          if (mDiff !== 0) return mDiff;
          return Math.random() - 0.5;
        });
      }
      const queue = pool.slice(0, limitCount);
      const uObj = targetUid ? KUMON_UNITS.find(u => u.id === targetUid) : null;
      const scopeTag = uObj ? uObj.title.split('：')[0] : `英検${shGrade}級 全体`;
      const secTag = shLimitSec === 0 ? '♾無制限' : `${shLimitSec}秒`;
      clearShunkanDraft();
      SH = {
        mode, grade: shGrade, unitId: targetUid, limitSec: mode === 'repeat' ? 0 : shLimitSec,
        queue, idx: 0, ok: 0, ng: 0, answered: false, practicing: false, usedHint: false,
        startMs: 0, leftSec: mode === 'repeat' ? 0 : shLimitSec, missed: []
      };
      $('shLobbyWrap').hidden = true;
      $('shFreeWrap').hidden = true;
      $('shDrillWrap').hidden = false;
      $('shSummaryPanel').hidden = true;
      $('shDrillTitle').textContent = mode === 'repeat'
        ? `🎧 口慣らし音読（${scopeTag}・${queue.length}文）`
        : (mode === 'instant'
          ? `⚡ 瞬間英作文（${scopeTag}・${secTag}）`
          : `🔀 英検${shGrade}級 パターン組み替え`);
      loadShunkanQuestion();
    }

    function loadShunkanQuestion() {
      stopShunkanTimer();
      stopMicRec();
      if (!SH || SH.idx >= SH.queue.length) { finishShunkanDrill(); return; }
      const q = SH.queue[SH.idx];
      SH.answered = false;
      SH.practicing = false;
      SH.usedHint = false;
      SH.startMs = Date.now();
      SH.leftSec = SH.limitSec;
      saveShunkanDraft(SH);

      $('shDrillProg').textContent = `${SH.idx + 1} / ${SH.queue.length}`;
      $('shOkCnt').textContent = String(SH.ok);
      $('shNgCnt').textContent = String(SH.ng);
      const isRepeat = SH.mode === 'repeat';
      const shPatternCue457 = (!isRepeat && !q.mission && q.tip) ? `🎯 使う型：${q.tip}` : '';
      $('shMissionPill').hidden = !(q.mission || isRepeat || shPatternCue457);
      $('shMissionPill').textContent = isRepeat ? '🎧 Step 0：お手本を聞いて声に出してマネしよう！' : (q.mission || shPatternCue457);
      $('shBaseLine').hidden = !(q.base || isRepeat);
      $('shBaseLine').textContent = isRepeat ? q.ans : (q.base ? `元の文： ${q.base}` : '');
      $('shBaseLine').style.fontSize = isRepeat ? '1.16rem' : '0.86rem';
      $('shBaseLine').style.color = isRepeat ? '#0369a1' : '';
      $('shJaText').textContent = q.ja;
      $('shHintLine').textContent = isRepeat
        ? (q.tip
            ? `💡 ${q.tip} ｜ ① 聞く → ② 声でリピート判定（または音読） → ③ 言えたら次へ`
            : '① 聞く → ② 声でリピート判定（または音読） → ③ 言えたら次へ')
        : '🎙 声で即答 または ⌨️ タイピング入力（Enterで確定）';
      $('shResultPanel').hidden = true;
      $('shSummaryPanel').hidden = true;

      $('btnShRepeatAudio').hidden = !isRepeat;
      $('btnShRepeatDone').hidden = !isRepeat;
      $('btnShRepeatDone').disabled = false;
      $('btnShRevealHint').hidden = isRepeat;
      $('btnShSkip').hidden = isRepeat;
      $('shTypeRow').hidden = isRepeat;
      $('btnShMic').textContent = isRepeat ? '② 🎙 声でリピート判定' : '🎙 声で即答する（マイク）';

      const inp = $('shInput');
      inp.value = '';
      inp.placeholder = 'キーボード即答もOK（Backspace訂正OK・Enterで確定）';
      inp.disabled = false;
      inp.classList.remove('ok', 'ng');
      $('btnShSubmit').disabled = false;
      $('btnShSubmit').textContent = '✔ 判定 (Enter)';
      $('btnShMic').disabled = false;
      $('btnShRevealHint').disabled = false;
      $('btnShSkip').disabled = false;

      // Start timer (or calm unlimited mode when limitSec === 0)
      const fill = $('shTimerFill');
      fill.classList.remove('warn');
      fill.style.width = '100%';
      if (SH.limitSec === 0) {
        $('shTimerTxt').textContent = isRepeat ? '🎧 口慣らし中' : '♾ 無制限';
      } else {
        $('shTimerTxt').textContent = `${SH.limitSec.toFixed(1)}s`;
        shTimerId = setInterval(() => {
          if (!SH || SH.answered) { stopShunkanTimer(); return; }
          const elapsed = (Date.now() - SH.startMs) / 1000;
          SH.leftSec = Math.max(0, SH.limitSec - elapsed);
          const pct = Math.max(0, (SH.leftSec / SH.limitSec) * 100);
          $('shTimerTxt').textContent = `${SH.leftSec.toFixed(1)}s`;
          fill.style.width = `${pct}%`;
          fill.classList.toggle('warn', pct <= 35);
          if (SH.leftSec <= 0) {
            stopShunkanTimer();
            $('shTimerTxt').textContent = '0.0s (時間超過)';
          }
        }, 100);
      }
      if (isRepeat) {
        if (soundAllowed()) speakNow(q.ans);
      } else {
        setTimeout(() => { try { inp.focus(); } catch (_) {} }, 30);
      }
    }

    function evaluateShunkanAnswer(rawAnswer, isVoice, opts) {
      if (!SH || SH.answered) return;
      const isRevealOnly = !!(opts && opts.revealedAnswer);
      stopShunkanTimer();
      stopMicRec();
      const q = SH.queue[SH.idx];
      if (!q) return;
      const elapsedSec = Math.max(0.1, (Date.now() - SH.startMs) / 1000);
      const inTime = (SH.limitSec === 0) ? true : (elapsedSec <= SH.limitSec + (isVoice ? 2.0 : 0.2));
      const cleaned = cleanEn(rawAnswer || '').trim();
      const match457 = p457MatchShunkanAnswer(q, cleaned, kmNormalizeForEval);
      const pron = isVoice ? evaluatePronunciation(q.ans, cleaned) : null;
      const textOk = cleaned.length > 0 && (match457.ok || (isVoice && pron && pron.pct >= 85));
      const isMasterHit = textOk && !SH.usedHint && inTime;

      SH.answered = true;
      const ks = kmState();
      const inp = $('shInput');
      inp.disabled = true;
      $('btnShSubmit').disabled = true;
      $('btnShMic').disabled = true;
      $('btnShRevealHint').disabled = true;
      $('btnShSkip').disabled = true;

      if (textOk) {
        SH.ok++;
        inp.classList.add('ok');
        if (SH.mode === 'repeat') {
          ks.repeatDone[q.id] = true;
        } else if (isMasterHit) {
          if (SH.mode === 'instant') {
            ks.shunkanMastered[q.id] = true;
            ks.scanned[q.id] = true;
            kmRecordSrs(q.id, true);
            if (ks.weak[q.id] > 0) { ks.weak[q.id] = Math.max(0, ks.weak[q.id] - 1); if (ks.weak[q.id] === 0) delete ks.weak[q.id]; }
          } else {
            ks.patternMastered[q.id] = true;
          }
        }
        sfx.ok();
      } else {
        SH.ng++;
        SH.missed.push(q);
        inp.classList.add('ng');
        if (SH.mode === 'instant') {
          ks.weak[q.id] = (ks.weak[q.id] || 0) + 1;
          kmRecordSrs(q.id, false);
        }
        kmRecordMistakeLog({
          mode: SH.mode === 'pattern' ? 'パターン組み替え' : '瞬間英作文',
          unitId: q.unitId || '',
          grade: SH.grade || '5',
          ja: q.ja || q.prompt || '',
          target: q.ans || '',
          userAns: cleaned || (isRevealOnly ? '(答えを確認)' : '(時間切れ/未入力)'),
          analysis: cleaned ? kmAnalyzeAnswerDiff(cleaned, q.ans || '') : null,
          usedHint: !!SH.usedHint
        });
        sfx.nudge();
      }
      if (textOk && cleaned.length > 0) recordStudyActivity(cleaned.length, 0);
      saveData();
      applySettingsUI();
      updateShunkanHomeBadge();

      $('shOkCnt').textContent = String(SH.ok);
      $('shNgCnt').textContent = String(SH.ng);
      $('shResultPanel').hidden = false;
      $('shResStatus').style.color = isMasterHit ? 'var(--ok)' : (textOk ? '#0369a1' : (isRevealOnly ? '#b45309' : 'var(--danger)'));
      $('shResStatus').textContent = match457.isAlt
        ? `⭕ 自然な英語で正解！（意味は合っています・${elapsedSec.toFixed(1)}秒・今回の型だと：${q.ans}）`
        : (isMasterHit
        ? `⚡ 瞬間マスター！（${elapsedSec.toFixed(1)}秒・${isVoice ? '声で即答' : 'タイプ即答'}）`
        : (textOk
          ? `⭕ 正解！（${elapsedSec.toFixed(1)}秒${!inTime ? '・次は時間内を目指そう！' : ''}${SH.usedHint ? '・次はヒントなしで！' : ''}）`
          : (isRevealOnly
            ? '👀 答えを確認（復習リストに追加しました・声に出して覚えよう）'
            : '❌ もう一息！声に出してマネして覚えよう')));
      saveShunkanDraft(SH);

      const renderDiffNode = (tokens, highlightClass) => {
        const frag = [];
        tokens.forEach((tk, idx) => {
          if (idx > 0) frag.push(' ');
          if (tk.matched) frag.push(tk.text);
          else frag.push(el('span', { class: highlightClass }, tk.text));
        });
        return frag;
      };

      if (!textOk) {
        const diff = buildShunkanDiffTokens(cleaned, q.ans);
        const diffBox = el('div', { class: 'sh-diff-box', id: 'shDiffBox' },
          cleaned
            ? el('div', { class: 'sh-diff-row' },
                el('span', { class: 'sh-diff-label' }, isVoice ? '🎙 あなたの発話：' : '⌨️ あなたの入力：'),
                ...renderDiffNode(diff.userTokens, 'sh-diff-miss')
              )
            : el('div', { class: 'sh-diff-row sub' }, '（未入力／答えを確認）'),
          el('div', { class: 'sh-diff-row' },
            el('span', { class: 'sh-diff-label', style: 'color:#166534;' }, '✅ 正解：'),
            ...renderDiffNode(diff.targetTokens, 'sh-diff-want')
          )
        );
        const practiceMsg = el('div', { id: 'shPracticeMsg', class: 'sh-practice-msg', hidden: true });
        const practiceStrip = SH.mode !== 'repeat'
          ? el('div', { class: 'sh-practice-strip', id: 'shPracticeStrip' },
              el('button', {
                type: 'button',
                id: 'btnShRetryType',
                class: 'btn soft sm',
                onclick: () => enableShunkanPracticeMode(false)
              }, '🔁 正解をマネして入力'),
              el('button', {
                type: 'button',
                id: 'btnShRetryMic',
                class: 'btn soft sm',
                onclick: () => enableShunkanPracticeMode(true)
              }, '🎙 声でマネして練習'),
              practiceMsg
            )
          : null;
        $('shResDetail').replaceChildren(
          diffBox,
          q.tip ? el('div', { class: 'sub', style: 'font-size:0.8rem;margin-top:6px;' }, `💡 ポイント：${q.tip}`) : null,
          practiceStrip
        );
      } else {
        $('shResDetail').replaceChildren(
          cleaned ? el('div', null, el('strong', null, isVoice ? '🎙 認識された英語：' : '⌨️ あなたの入力：'), cleaned) : null,
          el('div', { style: 'font-size:1rem;font-weight:900;color:#15803d;margin-top:3px;' }, `✅ 正解：${q.ans}`),
          q.tip ? el('div', { class: 'sub', style: 'font-size:0.8rem;margin-top:2px;' }, `💡 ポイント：${q.tip}`) : null
        );
      }
      $('btnShNext').textContent = SH.idx + 1 < SH.queue.length ? '次の問題へ (Enter) →' : '結果を見る (Enter) →';
      if (soundAllowed()) speakNow(q.ans);
    }

    function evaluateShunkanPractice(rawAnswer, isVoice) {
      if (!SH || !SH.answered || !SH.practicing) return;
      const q = SH.queue[SH.idx];
      if (!q) return;
      const cleaned = cleanEn(rawAnswer || '').trim();
      if (!cleaned) return;
      const normUser = kmNormalizeForEval(cleaned);
      const normTarget = kmNormalizeForEval(q.ans);
      const pron = isVoice ? evaluatePronunciation(q.ans, cleaned) : null;
      const ok = normUser === normTarget || (isVoice && pron && pron.pct >= 80);
      const msgEl = $('shPracticeMsg');
      if (msgEl) {
        msgEl.hidden = false;
        msgEl.style.color = ok ? 'var(--ok)' : '#b45309';
        msgEl.textContent = ok
          ? '🎉 ナイス！正解をそのままマネできました（Enterで次の問題へ）'
          : `👍 もう一息！「${cleaned}」→ 正解を見ながらもう一度マネしてみよう`;
      }
      if (ok) {
        SH.practicing = false;
        $('shInput').disabled = true;
        $('shInput').classList.remove('ng');
        $('shInput').classList.add('ok');
        $('btnShSubmit').disabled = true;
        sfx.ok();
      } else {
        sfx.nudge();
      }
    }

    function enableShunkanPracticeMode(startVoice) {
      if (!SH || !SH.answered) return;
      SH.practicing = true;
      const inp = $('shInput');
      inp.disabled = false;
      inp.value = '';
      inp.classList.remove('ok', 'ng');
      inp.placeholder = '正解を見ながらマネして入力（スコアは変わりません）';
      $('btnShSubmit').disabled = false;
      $('btnShSubmit').textContent = '✔ 練習チェック';
      if (startVoice) {
        const micBtn = $('btnShRetryMic') || $('btnShMic');
        startMicCapture(micBtn, (tr) => {
          inp.value = tr;
          evaluateShunkanPractice(tr, true);
        });
      } else {
        try { inp.focus(); } catch (_) {}
      }
    }

    function finishShunkanDrill() {
      stopShunkanTimer();
      stopMicRec();
      clearShunkanDraft();
      $('shResultPanel').hidden = true;
      $('shSummaryPanel').hidden = false;
      const tot = SH.queue.length || 1;
      const pct = Math.round((SH.ok / tot) * 100);
      if (SH.mode === 'repeat') {
        $('shSumScore').textContent = `🎧 口慣らし完了！（${tot}文）`;
        $('shSumBadge').textContent = '✨ 口が英語のリズムに慣れました！';
        $('shSumMsg').textContent = 'このまま同じ文で「⚡ 瞬間英作文（まずは時間無制限）」に挑戦すると、スッと口から出てきます！';
        const acts = $('shSumActions');
        acts.replaceChildren(
          el('button', {
            type: 'button', class: 'btn primary',
            onclick: () => startShunkanDrill('instant', SH.unitId)
          }, '⚡ このまま同じ範囲の瞬間英作文へ進む →'),
          el('button', { type: 'button', class: 'btn', onclick: renderShunkanLobby }, '← 道場メニューへ戻る')
        );
        return;
      }
      $('shSumScore').textContent = `${pct}点！（${SH.ok} / ${tot} 問正解）`;
      $('shSumBadge').textContent = pct === 100 ? '👑 完璧な反射スピード！' : '⚡ 瞬間英作文トレーニング完了';
      const nextSecHint = SH.limitSec === 0 ? '次は「🌱 10秒」や「⚡ 6秒」にスピードアップしてみよう！' : (SH.limitSec > 3 ? '次はさらに短い制限時間に挑戦しよう！' : '3秒ネイティブ反射レベルです！自由スピーキングも仕上げよう！');
      $('shSumMsg').textContent = pct === 100
        ? `素晴らしい！日本語から英語へスムーズに変換できています。${nextSecHint}`
        : `ミスした ${SH.missed.length} 問は次回優先して出題されます。もう1周回すと口が勝手に動くようになります！`;
      const acts = $('shSumActions');
      acts.replaceChildren(
        SH.missed.length > 0 ? el('button', {
          type: 'button', class: 'btn primary',
          onclick: () => {
            SH.queue = SH.missed.slice();
            SH.idx = 0; SH.ok = 0; SH.ng = 0; SH.missed = [];
            $('shSummaryPanel').hidden = true;
            loadShunkanQuestion();
          }
        }, `🔥 ミスした${SH.missed.length}問だけ即リベンジ`) : null,
        el('button', { type: 'button', class: 'btn gold', onclick: () => startShunkanDrill(SH.mode, SH.unitId) }, '🔄 もう1セットつづける'),
        el('button', { type: 'button', class: 'btn', onclick: renderShunkanLobby }, '← 道場メニューへ戻る')
      );
    }

    let activeFreeTopic = null;
    function openShunkanFreeTopic(topic) {
      stopShunkanTimer();
      stopMicRec();
      activeFreeTopic = topic;
      $('shLobbyWrap').hidden = true;
      $('shDrillWrap').hidden = true;
      $('shFreeWrap').hidden = false;
      $('shFreeBadge').textContent = `💬 英検${shGrade}級 自由スピーキング`;
      $('shFreeThemeTitle').textContent = `${topic.title}（目標：${topic.minWords}語以上）`;
      $('shFreeQuestionEn').textContent = topic.qEn;
      $('shFreeQuestionJa').textContent = topic.qJa;
      $('shFreeTextarea').value = '';
      $('shFreeFeedback').hidden = true;
      const wBox = $('shFreeWeapons');
      wBox.replaceChildren(...topic.weapons.map(w => el('button', {
        type: 'button', class: 'sh-weapon-chip',
        onclick: () => requestSpeak(w.replace(/~/g, 'something'))
      }, `🔊 ${w}`)));
      if (soundAllowed()) speakNow(topic.qEn);
    }

    async function evaluateFreeSpeaking() {
      if (!activeFreeTopic) return;
      const text = ($('shFreeTextarea').value || '').trim();
      if (!text) { toast('まずマイクで話すか、英語を入力してみよう！'); return; }
      const words = text.split(/\s+/).filter(Boolean);
      const low = text.toLowerCase();
      const usedExprs = activeFreeTopic.checks.filter(c => low.includes(c));
      const wordOk = words.length >= activeFreeTopic.minWords;
      const fb = $('shFreeFeedback');
      fb.hidden = false;
      const localIssues = (typeof runLocalGrammarCheck === 'function') ? runLocalGrammarCheck(text) : [];

      const minExprs = shGrade === '3' ? 2 : 1;
      const exprOk = usedExprs.length >= minExprs;
      const passed = wordOk && exprOk;
      if (passed) {
        const ks = kmState();
        ks.freeSpeakDone[activeFreeTopic.id] = true;
        saveData();
        applySettingsUI();
        sfx.ok();
      } else {
        sfx.nudge();
      }

      const statusText = passed
        ? `👑 英検${shGrade}級レベル達成！${shGrade}級の文法を使って自分の言葉で話せました！（${words.length}語・${shGrade}級表現 ${usedExprs.length}個）`
        : (!exprOk
          ? `⚠️ ${wordOk ? '語数はOKですが、今の内容だと下の級（5級レベル）の表現中心です！' : `語数（${words.length}/${activeFreeTopic.minWords}語）と${shGrade}級表現がもう少し！`} 上の${shGrade}級表現チップをあと ${minExprs - usedExprs.length} 個混ぜて言い直してみよう！`
          : `💬 ${shGrade}級表現はバッチリ！あと ${activeFreeTopic.minWords - words.length} 語ほど足して（目標 ${activeFreeTopic.minWords}語以上）仕上げよう！`);

      fb.replaceChildren(
        el('div', { style: 'font-size:0.98rem;font-weight:900;margin-bottom:6px;color:' + (passed ? 'var(--ok)' : '#b45309') + ';' }, statusText),
        usedExprs.length
          ? el('div', { style: 'font-size:0.84rem;color:#065f46;font-weight:800;margin-bottom:6px;' }, `✨ 使えた${shGrade}級表現（${usedExprs.length}/${minExprs}個クリア）： ${usedExprs.map(x => `"${x.trim()}"`).join(' / ')}`)
          : el('div', { style: 'font-size:0.84rem;color:#b91c1c;font-weight:800;margin-bottom:6px;' }, `🎯 達成条件：上の「${shGrade}級の表現チップ」を最低 ${minExprs} 個使って話そう！（5級レベルの言い換えだけでは達成になりません）`),
        localIssues.length
          ? el('div', { style: 'padding:8px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;font-size:0.82rem;margin-bottom:8px;' },
              el('strong', null, '🔎 端末内チェックのアドバイス：'),
              ...localIssues.slice(0, 4).map(n => el('div', null, `・${n}`))
            )
          : el('div', { style: 'font-size:0.82rem;color:#15803d;margin-bottom:8px;' }, '✅ 端末内チェック完了：基本ルールの指摘は0件です（精密オンライン添削は未実行）。'),
        el('div', { id: 'shFreeOnlineBox', style: 'margin-bottom:8px;' },
          el('button', {
            type: 'button', class: 'btn sm',
            onclick: async () => {
              const box = $('shFreeOnlineBox');
              if (!box) return;
              if (!navigator.onLine) {
                box.replaceChildren(el('div', { class: 'sub', style: 'font-size:0.8rem;color:#b45309;' }, '⚠️ オフラインのためオンライン添削は実行できませんでした。'));
                return;
              }
              box.replaceChildren(el('div', { class: 'sub', style: 'font-size:0.8rem;' }, '🌐 LanguageToolへ英文を送信して精密チェック中...'));
              try {
                const ltMatches = await runOnlineLanguageToolCheck(text);
                if (Array.isArray(ltMatches) && ltMatches.length > 0) {
                  box.replaceChildren(
                    el('div', { style: 'padding:8px 10px;border-radius:10px;background:#eff6ff;border:1px solid #93c5fd;font-size:0.82rem;' },
                      el('strong', null, `🌐 オンライン精密添削（指摘 ${ltMatches.length}件）：`),
                      ...ltMatches.slice(0, 4).map(m => el('div', null, `・「${m.bad}」${m.msg}${m.reps ? ` → 候補: ${m.reps}` : ''}`))
                    )
                  );
                } else {
                  box.replaceChildren(el('div', { style: 'font-size:0.82rem;color:#15803d;font-weight:700;' }, '🌐 オンライン精密添削完了：指摘0件でした！'));
                }
              } catch (err) {
                box.replaceChildren(el('div', { style: 'font-size:0.8rem;color:#b91c1c;' }, '⚠️ オンライン添削の通信に失敗しました（時間をおいて再試行してください）。'));
              }
            }
          }, '🌐 オンライン精密文法チェック（英文を外部送信）')
        ),
        el('div', { style: 'padding:9px 11px;border-radius:10px;background:#f0fdf4;border:1px solid #86efac;font-size:0.86rem;' },
          el('strong', { style: 'color:#166534;' }, '🌟 モデル解答例：'),
          el('div', { style: 'margin:3px 0 6px;font-weight:800;' }, activeFreeTopic.model),
          el('button', { type: 'button', class: 'btn sm', onclick: () => requestSpeak(activeFreeTopic.model) }, '🔊 モデル解答を聞いてマネしよう')
        )
      );
    }


    function getShGrade() { return shGrade; }
    function setShGrade(g) { shGrade = String(g || '5'); shUnitExplicit = false; }
    function resetShunkan() { SH = null; }

    function bindShunkanEvents() {
      if ($('btnOpenShunkan')) $('btnOpenShunkan').addEventListener('click', () => {
        sfx.tap();
        shGrade = kmState().targetGrade || kmGetCurrentGrade() || '5';
        showView('viewShunkan');
        renderShunkanLobby();
      });
      if ($('btnQuickShunkanDrill')) $('btnQuickShunkanDrill').addEventListener('click', () => {
        sfx.tap();
        shGrade = kmState().targetGrade || kmGetCurrentGrade() || '5';
        showView('viewShunkan');
        renderShunkanLobby();
        startShunkanDrill('instant');
      });
      $('btnShBackHome').addEventListener('click', () => { persistShunkanProgress(true); stopShunkanTimer(); stopMicRec(); showView('viewHome'); renderHome(); });
      $$('.sh-grade-btn').forEach(b => b.addEventListener('click', () => { shGrade = b.dataset.shGrade; shUnitExplicit = false; sfx.tap(); renderShunkanLobby(); }));
      $$('.sh-sec-btn').forEach(b => b.addEventListener('click', () => { shLimitSec = Number(b.dataset.shSec); sfx.tap(); renderShunkanLobby(); }));
      if ($('shUnitSelect')) $('shUnitSelect').addEventListener('change', (e) => { shUnitExplicit = true; shUnitId = e.target.value || ''; renderShunkanLobby(); });
      if ($('btnP283StartTodaySpeak')) $('btnP283StartTodaySpeak').addEventListener('click', () => {
        sfx.tap();
        const ksClick = kmState();
        const gU = KUMON_UNITS.filter(u => u.grade === shGrade);
        const curU = shUnitId ? gU.find(u => u.id === shUnitId) : null;
        const rows = curU && Array.isArray(curU.grammar) ? curU.grammar : [];
        const repCnt = rows.filter(r => ksClick.repeatDone && ksClick.repeatDone[r[0]]).length;
        const startMode = (curU && repCnt < rows.length) ? 'repeat' : 'instant';
        startShunkanDrill(startMode, shUnitId);
      });
      if ($('btnStartShRepeat')) $('btnStartShRepeat').addEventListener('click', () => { sfx.tap(); startShunkanDrill('repeat'); });
      if ($('btnShRepeatAudio')) $('btnShRepeatAudio').addEventListener('click', () => { if (SH && SH.queue[SH.idx]) requestSpeak(SH.queue[SH.idx].ans); });
      if ($('btnShRepeatDone')) $('btnShRepeatDone').addEventListener('click', () => {
        if (!SH || SH.mode !== 'repeat' || SH.answered) return;
        const q = SH.queue[SH.idx];
        if (!q) return;
        SH.answered = true;
        const doneBtn = $('btnShRepeatDone');
        if (doneBtn) doneBtn.disabled = true;
        const ks = kmState();
        ks.repeatDone[q.id] = true;
        SH.ok++;
        $('shOkCnt').textContent = String(SH.ok);
        saveData();
        sfx.ok();
        $('shHintLine').textContent = '✅ ナイス音読！次の文へ進むよ…';
        if (typeof toast === 'function') toast('✅ 言えた！ 次の文へ');
        const currentSession = SH;
        setTimeout(() => {
          if (SH !== currentSession || !SH || SH.mode !== 'repeat') return;
          SH.idx++;
          loadShunkanQuestion();
        }, 420);
      });
      $('btnStartShInstant').addEventListener('click', () => { sfx.tap(); startShunkanDrill('instant'); });
      $('btnStartShPattern').addEventListener('click', () => { sfx.tap(); startShunkanDrill('pattern'); });
      $('btnShExitDrill').addEventListener('click', () => { sfx.tap(); persistShunkanProgress(true); renderShunkanLobby(); });
      $('btnShExitFree').addEventListener('click', () => { sfx.tap(); renderShunkanLobby(); });
      const warnShunkanBlank = () => {
        const msg = '⚠️ 英語を入力してから判定してください（答えだけ見たいときは「👀 答えを見る」）';
        if ($('shHintLine')) $('shHintLine').textContent = msg;
        if (typeof toast === 'function') toast('⚠️ 英語を入力してから判定してください');
        sfx.nudge();
        try { $('shInput').focus(); } catch (_) {}
      };
      $('btnShSubmit').addEventListener('click', () => {
        if (SH && SH.answered && SH.practicing) {
          if (!($('shInput').value || '').trim()) { warnShunkanBlank(); return; }
          evaluateShunkanPractice($('shInput').value, false);
        } else {
          if (!($('shInput').value || '').trim()) { warnShunkanBlank(); return; }
          evaluateShunkanAnswer($('shInput').value, false);
        }
      });
      $('shInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          e.stopPropagation();
          if (SH && SH.answered && SH.practicing) {
            if (($('shInput').value || '').trim()) evaluateShunkanPractice($('shInput').value, false);
            else { SH.idx++; loadShunkanQuestion(); }
          } else if (SH && SH.answered) {
            SH.idx++;
            loadShunkanQuestion();
          } else {
            if (!($('shInput').value || '').trim()) { warnShunkanBlank(); return; }
            evaluateShunkanAnswer($('shInput').value, false);
          }
        }
      });
      $('btnShMic').addEventListener('click', () => {
        if (!SH || SH.answered) return;
        startMicCapture($('btnShMic'), (tr) => {
          $('shInput').value = tr;
          evaluateShunkanAnswer(tr, true);
        });
      });
      $('btnShRevealHint').addEventListener('click', () => {
        if (!SH || SH.answered) return;
        const q = SH.queue[SH.idx];
        if (!q) return;
        SH.usedHint = true;
        const clean = cleanEn(q.ans);
        const masks = computeMasks(clean, [], 5);
        const guide = [...clean].map((c, i) => c === ' ' ? ' ' : (masks[i] ? '_' : c)).join('');
        $('shHintLine').textContent = `💡 頭文字ヒント： ${guide}`;
        sfx.tap();
      });
      $('btnShSkip').addEventListener('click', () => { if (SH && !SH.answered) evaluateShunkanAnswer('', false, { revealedAnswer: true }); });
      $('btnShPlayModel').addEventListener('click', () => {
        if (!SH || !SH.queue[SH.idx]) return;
        const btn = $('btnShPlayModel');
        if (!soundAllowed() && typeof toast === 'function') {
          toast('🔇 音声がミュートになっています（上部の音ボタンでONにできます）');
        }
        requestSpeak(SH.queue[SH.idx].ans);
        if (btn) {
          btn.classList.add('is-playing');
          btn.textContent = '🔊 再生中...';
          if (shPlayTimerId) clearTimeout(shPlayTimerId);
          shPlayTimerId = setTimeout(() => {
            btn.classList.remove('is-playing');
            btn.textContent = '🔊 正解を聞く（シャドーイング）';
            shPlayTimerId = null;
          }, 1600);
        }
      });
      $('btnShNext').addEventListener('click', () => { if (SH && SH.answered) { SH.idx++; loadShunkanQuestion(); } });
      $('btnShFreeSpeakQ').addEventListener('click', () => { if (activeFreeTopic) requestSpeak(activeFreeTopic.qEn); });
      $('btnShFreeClear').addEventListener('click', () => { $('shFreeTextarea').value = ''; $('shFreeFeedback').hidden = true; });
      $('btnShFreeMic').addEventListener('click', () => {
        startMicCapture($('btnShFreeMic'), (tr) => {
          const ta = $('shFreeTextarea');
          ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + tr;
        });
      });
      $('btnShFreeEval').addEventListener('click', evaluateFreeSpeaking);
    }

    return {
      SHUNKAN_PATTERNS,
      SHUNKAN_FREE_TOPICS,
      getShGrade,
      setShGrade,
      resetShunkan,
      stopShunkanTimer,
      updateShunkanHomeBadge,
      renderShunkanLobby,
      startShunkanDrill,
      openShunkanFreeTopic,
      bindShunkanEvents
    };
  }

  var api = {
    create: create,
    SHUNKAN_PATTERNS: SHUNKAN_PATTERNS,
    SHUNKAN_FREE_TOPICS: SHUNKAN_FREE_TOPICS,
    SHUNKAN_DRAFT_KEY: SHUNKAN_DRAFT_KEY,
    pickDefaultShunkanUnit: pickDefaultShunkanUnit,
    buildShunkanDiffTokens: buildShunkanDiffTokens,
    saveShunkanDraft: saveShunkanDraft,
    loadShunkanDraft: loadShunkanDraft,
    clearShunkanDraft: clearShunkanDraft
  };
  global.EigoFlowShunkan = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowShunkan = api;
})(typeof window !== 'undefined' ? window : globalThis);
