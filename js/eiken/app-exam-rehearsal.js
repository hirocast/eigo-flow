// 役割: 英検公式フル模試・リスニング本番モード・パターン置換・15分マラソン・読解WPM測定・二次面接フルリハーサルを担当する
// 公開する関数: window.EigoFlowExamRehearsal (create, P33_OFFICIAL_MOCK_SPEC, startEikenOfficialFullMock, stopP34MarathonTimer, p34PickNextPrompt, p34BuildDynamicReply, startP34Marathon, finishP34Marathon, p35SyncStreakShield, p37HighlightEvidence, p38StartFullInterviewRehearsalBase)
// 依存先: window.EIGO_FLOW_EIKEN_DATA, window.EIGO_FLOW_EIKEN_EXTRA, window.EIGO_FLOW_FLUENCY_DATA, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      getLocalDateStr, $, el, getGeminiKey, saveData, sfx, soundAllowed, evaluatePronunciation, startMicCapture, showView, kmState, p25CalcStreakDays, stopEikenTimer, ekWeakMap, ekGradeLabel, openEikenStage
    } = app;

    // PHASE 33: OFFICIAL-LENGTH FULL EIKEN MOCK (50/65/60 Qs) + ORDER EXPANSION (54 Qs) + LISTENING EXAM MODE
    // =========================================================================
    const P33_EXTRA_ORDER = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P33_EXTRA_ORDER) || {};

    try {
      ['5', '4', '3'].forEach(g => {
        if (app.EIKEN_EXAM_DATA[g] && Array.isArray(app.EIKEN_EXAM_DATA[g].order)) {
          const existing = new Set(app.EIKEN_EXAM_DATA[g].order.map(x => x.id));
          P33_EXTRA_ORDER[g].forEach(it => {
            if (!existing.has(it.id)) app.EIKEN_EXAM_DATA[g].order.push(it);
          });
        }
      });
    } catch (_) {}

    const P33_OFFICIAL_MOCK_SPEC = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P33_OFFICIAL_MOCK_SPEC) || {};

    function startEikenOfficialFullMock(grade, opts) {
      const writtenOnly = !!(opts && opts.writtenOnly);
      stopEikenTimer();
      const d = app.EIKEN_EXAM_DATA[grade];
      const spec = P33_OFFICIAL_MOCK_SPEC[grade] || P33_OFFICIAL_MOCK_SPEC['5'];
      if (!(opts && opts.confirmed)) {
        const mockMinsPre = writtenOnly ? (grade === '3' ? 65 : Math.max(25, (spec.mins || 50) - 25)) : (spec.mins || 45);
        const totalQPre = (spec.vocab || 0) + (spec.order || 0) + (spec.readingQ || spec.reading * 5 || 0) + (spec.writing || 0) + (writtenOnly ? 0 : (spec.listening || 0));
        const pausedLoaded = (typeof window._p619LoadPausedMock === 'function') ? window._p619LoadPausedMock() : window._p242PausedMock;
        const pausedSame = (pausedLoaded && pausedLoaded.grade === grade && !pausedLoaded.submitted && Array.isArray(pausedLoaded.queue)) ? pausedLoaded : null;
        if ($('ekMenu')) $('ekMenu').hidden = true;
        if ($('ekResultWrap')) $('ekResultWrap').hidden = true;
        if ($('ekStageWrap')) $('ekStageWrap').hidden = false;
        if ($('ekTimerBadge')) $('ekTimerBadge').hidden = true;
        if ($('ekExplainBox')) $('ekExplainBox').hidden = true;
        if ($('btnEkNext')) $('btnEkNext').hidden = true;
        if ($('ekPartBadge')) $('ekPartBadge').textContent = `🎓 英検${ekGradeLabel(grade)} 本番模試`;
        if ($('ekProgBadge')) $('ekProgBadge').textContent = '開始前確認';
        const scoreRowPre = $('ekOkCnt') && $('ekOkCnt').parentElement && $('ekOkCnt').parentElement.parentElement;
        if (scoreRowPre) scoreRowPre.hidden = true;
        const bodyPre = $('ekPlayBody');
        if (bodyPre) {
          bodyPre.replaceChildren(el('div', { class: 'ek-q-box p262-mock-start-card', style: 'text-align:center;padding:14px 16px;display:flex;flex-direction:column;gap:8px;align-items:center;' },
            el('div', { style: 'font-size:1.15rem;font-weight:900;' }, `🎓 ${ekGradeLabel(grade)} 本番模試`),
            el('div', { style: 'font-size:0.98rem;font-weight:800;color:#4f46e5;' }, `${totalQPre}問・${mockMinsPre}分${writtenOnly ? '（筆記のみ）' : ''}`),
            el('div', { class: 'sub', style: 'font-size:0.82rem;line-height:1.5;margin:0;' }, '途中でやめても、続きから再開できます。採点は最後にまとめて出ます。'),
            pausedSame ? el('button', {
              type: 'button', class: 'btn primary', style: 'width:100%;max-width:340px;min-height:44px;font-weight:900;',
              onclick: () => { sfx.tap(); if (typeof window._p242ResumePausedMock === 'function') window._p242ResumePausedMock(); }
            }, `▶ 続きから再開（${(pausedSame.idx || 0) + 1}/${pausedSame.queue.length}問）`) : null,
            el('div', { class: 'p619-mock-start-actions', style: 'display:flex;gap:8px;width:100%;max-width:340px;justify-content:center;flex-wrap:wrap;margin-top:2px;' },
              el('button', {
                type: 'button', class: pausedSame ? 'btn soft' : 'btn primary', style: 'flex:1;min-width:150px;min-height:44px;font-weight:900;',
                onclick: () => {
                  sfx.tap();
                  if (typeof window._p619ClearPausedMock === 'function') window._p619ClearPausedMock();
                  else window._p242PausedMock = null;
                  startEikenOfficialFullMock(grade, Object.assign({}, opts || {}, { confirmed: true }));
                }
              }, pausedSame ? '最初からやり直す' : '模試をはじめる'),
              el('button', {
                type: 'button', class: 'btn ghost', style: 'min-width:110px;min-height:44px;',
                onclick: () => { sfx.tap(); if (typeof app.renderHome === 'function') app.renderHome(); showView('viewHome'); }
              }, 'やめておく')
            )
          ));
        }
        return;
      }
      const wm = ekWeakMap();
      const sm = kmState().eikenSolved || {};
      const seenKey = 'eigo_flow_mock_seen_' + grade;
      let mockSeen = {};
      try { mockSeen = JSON.parse(localStorage.getItem(seenKey) || '{}') || {}; } catch (_) { mockSeen = {}; }
      const mwf = window.EigoFlowMockWritingFlow;
      const reservedSet = (partName) => {
        if (!mwf || typeof mwf.getMockReservedIds !== 'function') return null;
        const r = mwf.getMockReservedIds(grade, app.EIKEN_EXAM_DATA);
        const ids = (partName === 'reading') ? r.reading : (r[partName] || []);
        return ids.length ? new Set(ids) : null;
      };
      const pick = (arr, n, partName) => {
        if (!n || !arr || !arr.length) return [];
        const resSet = reservedSet(partName);
        const unseenCnt = arr.filter(x => !mockSeen[x.id]).length;
        if (unseenCnt < Math.min(n, arr.length)) {
          arr.forEach(x => { delete mockSeen[x.id]; });
        }
        const mapped = arr.map(x => ({ ...x, _part: partName }));
        mapped.sort((a, b) => {
          const uDiff = (mockSeen[a.id] ? 1 : 0) - (mockSeen[b.id] ? 1 : 0);
          if (uDiff !== 0) return uDiff;
          if (resSet) {
            const rDiff = (resSet.has(String(b.id)) ? 1 : 0) - (resSet.has(String(a.id)) ? 1 : 0);
            if (rDiff !== 0) return rDiff;
          }
          const wDiff = (wm[b.id] || 0) - (wm[a.id] || 0);
          if (wDiff !== 0) return wDiff;
          const sDiff = (sm[a.id] || 0) - (sm[b.id] || 0);
          if (sDiff !== 0) return sDiff;
          return Math.random() - 0.5;
        });
        const chosen = mapped.slice(0, Math.min(n, mapped.length));
        chosen.forEach(x => { mockSeen[x.id] = 1; });
        return chosen;
      };
      const readingPick = [];
      if (spec.reading > 0 && d.reading && d.reading.length) {
        const unseenPassages = d.reading.filter(p => !mockSeen[p.id]);
        if (unseenPassages.length < 3) {
          d.reading.forEach(p => { delete mockSeen[p.id]; });
        }
        const rankedPassages = d.reading.slice().sort((a, b) => {
          const uDiff = (mockSeen[a.id] ? 1 : 0) - (mockSeen[b.id] ? 1 : 0);
          if (uDiff !== 0) return uDiff;
          const wA = a.questions.reduce((s, q) => s + (wm[q.id] || 0), 0);
          const wB = b.questions.reduce((s, q) => s + (wm[q.id] || 0), 0);
          if (wB !== wA) return wB - wA;
          return Math.random() - 0.5;
        });
        // Phase 66-B: Grade 3 reading 3A (Notice) -> 3B (E-mail) -> 3C (Essay) progression balance
        let orderedPassages = rankedPassages;
        if (grade === '3') {
          const classifyR = (p) => {
            const txt = `${p.title || ''} ${p.passage || ''}`;
            if (/From:|To:|Subject:|Dear\s+[A-Z]|Best wishes|E-?mail/i.test(txt)) return 'email';
            if (/Notice|Poster|Schedule|Event|Club|Library|Museum|Open:|Hours:|Date:|Place:|案内|掲示/i.test(txt)) return 'notice';
            return 'essay';
          };
          const bNotice = rankedPassages.filter(p => classifyR(p) === 'notice');
          const bEmail = rankedPassages.filter(p => classifyR(p) === 'email');
          const bEssay = rankedPassages.filter(p => classifyR(p) === 'essay');
          const used = new Set();
          const balanced = [];
          const pushFirst = (arr) => { const x = arr.find(p => !used.has(p.id)); if (x) { used.add(x.id); balanced.push(x); } };
          pushFirst(bNotice);
          pushFirst(bEmail);
          pushFirst(bEssay);
          rankedPassages.forEach(p => { if (!used.has(p.id)) { used.add(p.id); balanced.push(p); } });
          orderedPassages = balanced;
        }
        for (const p of orderedPassages) {
          mockSeen[p.id] = 1;
          for (const q of p.questions) {
            if (readingPick.length >= spec.reading) break;
            readingPick.push({ ...q, passageTitle: p.title, passage: p.passage, _part: 'reading' });
          }
          if (readingPick.length >= spec.reading) break;
        }
      }
      const writingPick = [];
      if (spec.writing > 0 && Array.isArray(d.writing) && d.writing.length) {
        const pickOneWriting = (list, wType) => {
          if (!list.length) return;
          let pool = list.filter(x => !mockSeen[x.id]);
          if (!pool.length) { list.forEach(x => { delete mockSeen[x.id]; }); pool = list; }
          const chosen = pool[Math.floor(Math.random() * pool.length)];
          mockSeen[chosen.id] = 1;
          writingPick.push({ ...chosen, _part: 'writing', _wType: wType });
        };
        pickOneWriting(d.writing.filter(w => (w.type || 'opinion') !== 'email'), 'opinion');
        pickOneWriting(d.writing.filter(w => w.type === 'email'), 'email');
      }
      // Phase 66-B: Grade 3 Official Part 1 (15 short) + Part 2 (5 dialogue) strict split
      let vocabPick = [];
      if (grade === '3' && spec.vocab === 20 && Array.isArray(d.vocab)) {
        const isDlg = (x) => /(?:^|\n)\s*(?:A|B|Boy|Girl|Man|Woman|Clerk|Teacher|Student):/i.test(x.q || '') || x.sub === 'dialogue';
        const dlgPool = d.vocab.filter(isDlg);
        const shortPool = d.vocab.filter(x => !isDlg(x));
        const dPicked = pick(dlgPool, Math.min(5, dlgPool.length), 'vocab');
        const sPicked = pick(shortPool, Math.max(0, 20 - dPicked.length), 'vocab');
        vocabPick = [...sPicked, ...dPicked];
      } else {
        vocabPick = pick(d.vocab, spec.vocab, 'vocab');
      }
      const queue = [
        ...vocabPick,
        ...pick(d.order, spec.order, 'order'),
        ...readingPick,
        ...writingPick,
        ...(writtenOnly ? [] : pick(d.listening, spec.listening, 'listening'))
      ];
      try { localStorage.setItem(seenKey, JSON.stringify(mockSeen)); } catch (_) {}
      const mockMins = writtenOnly ? (grade === '3' ? 65 : Math.max(25, (spec.mins || 50) - 25)) : spec.mins;
      const totalSec = mockMins * 60;
      app.EK = {
        kind: 'mock',
        isOfficialFull: true,
        writtenOnly,
        grade,
        partKey: writtenOnly ? 'official_written_mock' : 'official_mock',
        title: writtenOnly
          ? `🏆 英検${ekGradeLabel(grade)} 筆記本番模試（${mockMins}分・声なし対応）`
          : `🏆 英検${ekGradeLabel(grade)} ${spec.label}`,
        queue, idx: 0, ok: 0, ng: 0, missed: [], answered: false,
        reviewMode: true,
        draftAnswers: {},
        flags: {},
        submitted: false,
        partStats: { vocab: { ok: 0, tot: 0 }, order: { ok: 0, tot: 0 }, reading: { ok: 0, tot: 0 }, writing: { ok: 0, tot: 0, pts: 0, maxPts: 0 }, listening: { ok: 0, tot: 0 } },
        partTimeSec: { vocab: 0, order: 0, reading: 0, writing: 0, listening: 0 },
        remainSec: totalSec,
        totalSec
      };
      openEikenStage();
      const tb = $('ekTimerBadge');
      if (tb) {
        tb.hidden = false;
        tb.classList.remove('warn');
        const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        tb.textContent = `⏱ 残り時間 ${fmt(app.EK.remainSec)}`;
        app.ekTimerId = setInterval(() => {
          if (!app.EK || app.EK.kind !== 'mock') { stopEikenTimer(); return; }
          app.EK.remainSec = Math.max(0, app.EK.remainSec - 1);
          const curItem = app.EK.queue && app.EK.queue[app.EK.idx];
          if (curItem && curItem._part && app.EK.partTimeSec && typeof app.EK.partTimeSec[curItem._part] === 'number') {
            app.EK.partTimeSec[curItem._part] += 1;
          }
          tb.textContent = `⏱ 残り時間 ${fmt(app.EK.remainSec)}`;
          tb.classList.toggle('warn', app.EK.remainSec <= 180);
          if (app.EK.remainSec === 0) {
            stopEikenTimer();
            if (app.EK.reviewMode && !app.EK.submitted && typeof app.p65SubmitMockReview === 'function') app.p65SubmitMockReview();
            else app.finishEikenSession();
          }
        }, 1000);
      }
    }

    // Hook renderEikenMenu to add Official-Length Full Mock button + Mock History strip
    app.wrapFn('renderEikenMenu', (_origRenderEikenMenuP33) => function() {
        _origRenderEikenMenuP33.apply(this, arguments);
        const mc = $('ekMockCard');
        if (!mc) return;
        const spec = P33_OFFICIAL_MOCK_SPEC[app.ekGrade];
        if (!spec) return;
        const ks = kmState();
        if (!Array.isArray(ks.mockHistory)) ks.mockHistory = [];
        const gradeHist = ks.mockHistory.filter(h => h.grade === app.ekGrade).slice(-5);

        const roleGuide = app.ekGrade === '5'
          ? '🎯 仕上げ用：本番と同じ50問・45分で実戦チェック（5級は本番規定どおり長文読解なし・短文20＋整序5＋リスニング25）'
          : `🎯 仕上げ用：本番と同じ問題数・${spec.mins}分で実戦チェック（通し模試に慣れてから挑戦）`;
        const wrap = el('div', { style: 'width:100%;margin-top:8px;' },
          el('div', { class: 'p242-mock-role p242-mock-role-full' }, roleGuide),
          el('div', { class: 'p33-mock-btns' },
            el('button', {
              type: 'button', class: 'btn primary', style: 'background:linear-gradient(135deg,#4f46e5,#7c3aed);border:none;',
              onclick: () => { sfx.tap(); window._p242PausedMock = null; startEikenOfficialFullMock(app.ekGrade); }
            }, `🏆 ${spec.label}（${spec.mins}分）`)
          ),
          el('div', { class: 'sub', style: 'font-size:0.76rem;margin-top:4px;' }, spec.desc),
          el('div', { class: 'sub p701-mock-notice', style: 'font-size:0.75rem;margin-top:3px;color:#475569;' }, '※ 本番形式のため、解答してもその場で正誤は出ません。最後にまとめて採点します。'),
          gradeHist.length ? el('div', { class: 'p33-hist-strip' },
            el('span', { style: 'color:#475569;font-weight:800;' }, '📈 直近模試：'),
            ...gradeHist.map(h => el('span', { class: 'p33-hist-chip' },
              `${h.full ? '🏆フル' : '⚡時短'}${h.silent ? '🤫' : '🔊'} ${h.score}点 (${h.date.slice(5)})`
            ))
          ) : null
        );
        mc.appendChild(wrap);
      });

    // Hook finishEikenSession to persist mockHistory
    app.wrapFn('finishEikenSession', (_origFinishEkP33) => function() {
        _origFinishEkP33.apply(this, arguments);
        try {
          if (app.EK && app.EK.kind === 'mock') {
            const ks = kmState();
            if (!Array.isArray(ks.mockHistory)) ks.mockHistory = [];
            const total = app.EK.queue.length;
            const score = total > 0 ? Math.round((app.EK.ok / total) * 100) : 0;
            ks.mockHistory.push({
              grade: app.EK.grade,
              full: !!app.EK.isOfficialFull,
              score,
              ok: app.EK.ok,
              total,
              silent: !!(app.DATA && app.DATA.settings && (app.DATA.settings.silentMode || !app.DATA.settings.sound)),
              date: getLocalDateStr(new Date())
            });
            if (ks.mockHistory.length > 20) ks.mockHistory = ks.mockHistory.slice(-20);
            saveData();
          }
        } catch (_) {}
      });

    // Phase 235 (#166/#221): 重複していた上部リスニングバー(p33LisBar)は廃止し、app-eiken-run.js の単一音声コントロールへ統一
    app.wrapFn('loadEikenQuestion', (_origRenderEkItemP33) => function() { return _origRenderEkItemP33.apply(this, arguments); });

    // =========================================================================
    // PHASE 34: 15-MIN NATIVE TALK MARATHON + PATTERN SLOT-SWAP DRILL + 30 LINKING QUIZZES
    // =========================================================================
    // 34-A: Expand P28_LINK_QUIZ from 15 -> 30 items
    const P34_EXTRA_LINK_QUIZ = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P34_EXTRA_LINK_QUIZ) || [];
    try {
      const seenL = new Set(app.P28_LINK_QUIZ.map(x => x.audio));
      P34_EXTRA_LINK_QUIZ.forEach(q => { if (!seenL.has(q.audio)) app.P28_LINK_QUIZ.push(q); });
    } catch (_) {}

    // 34-B: Pattern Slot-Swap Drill (18 Core English Brain Patterns x 4 Variations = 72 Utterances)
    const P34_SLOT_PATTERNS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P34_SLOT_PATTERNS) || [];

    let p34SlotOpen = false;
    let p34SlotPatIdx = 0;
    let p34SlotVarIdx = 0;
    let p34SlotReveal = false;

    // 34-C: 15-Min Native Talk Marathon (3 / 5 / 15 min) inside Rally Tab
    const P34_MARATHON_PHASES = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P34_MARATHON_PHASES) || [];

    const P34_MARATHON_HELPERS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P34_MARATHON_HELPERS) || [];

    let p34Marathon = {
      active: false,
      targetMin: 5,
      startMs: 0,
      phaseIdx: 0,
      turnCount: 0,
      totalWords: 0,
      qBackCount: 0,
      timerId: null,
      lastFeedback: '',
      currentQ: '',
      currentHint: '',
      askedSet: new Set(),
      history: []
    };

    function stopP34MarathonTimer() {
      if (p34Marathon.timerId) { clearInterval(p34Marathon.timerId); p34Marathon.timerId = null; }
    }

    function p34PickNextPrompt(phaseIdx) {
      const ph = P34_MARATHON_PHASES[phaseIdx % P34_MARATHON_PHASES.length];
      const fresh = ph.prompts.filter(p => !p34Marathon.askedSet.has(p.q));
      const pool = fresh.length ? fresh : ph.prompts;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      p34Marathon.askedSet.add(picked.q);
      return picked;
    }

    function p34BuildDynamicReply(userText, curPhaseIdx) {
      const low = userText.toLowerCase();
      const wc = userText.split(/\s+/).filter(Boolean).length;
      const askedBack = userText.includes('?') || /\b(how about you|what about you|and you|do you|have you|did you|what's your|what is your|which do you|where are you|where would you)\b/i.test(low);
      const hasReason = /\b(because|since|so that|for example|first|second|actually)\b/i.test(low);
      const ph = P34_MARATHON_PHASES[curPhaseIdx % P34_MARATHON_PHASES.length];

      // 1. Answer user's question back naturally!
      let reaction = '';
      if (askedBack && ph.partnerAnswers && ph.partnerAnswers.length) {
        reaction = ph.partnerAnswers[p34Marathon.turnCount % ph.partnerAnswers.length] + ' ';
      }

      // 2. Topic-aware dynamic follow-up (deepening conversation on same turn before switching)
      const topicFollowups = [
        { re: /\b(ramen|sushi|curry|pizza|pasta|cake|chocolate|food|eat|cook|breakfast|lunch|dinner|coffee|tea)\b/i,
          r: "Ooh, that sounds delicious!", fq: "How often do you have it, or do you have a favorite spot for it?", hint: "I eat it about once a week! My favorite place is ... How about you?" },
        { re: /\b(soccer|baseball|basketball|tennis|swim|run|sport|club|team|gym|practice)\b/i,
          r: "That's awesome—staying active feels great!", fq: "How long have you been doing that, and what's the fun part?", hint: "I've been doing it for ... years. The best part is ... Do you play?" },
        { re: /\b(music|song|band|singer|guitar|piano|movie|anime|game|book|manga|youtube|netflix)\b/i,
          r: "Oh nice, I love talking about entertainment!", fq: "What makes it so special to you? Would you recommend it to a beginner?", hint: "I love it because ... You should definitely try it! What do you like?" },
        { re: /\b(travel|trip|tokyo|kyoto|osaka|japan|america|usa|london|australia|beach|mountain|train)\b/i,
          r: "Wow, that sounds like an amazing place!", fq: "What's the best memory or thing you'd want to do there?", hint: "I really want to ... there because ... Have you ever been there?" },
        { re: /\b(english|study|school|class|teacher|homework|eiken|test|exam|friend)\b/i,
          r: "That's really impressive!", fq: "What's the hardest part, and how do you keep yourself motivated?", hint: "The hardest part is ..., so I try to ... How do you stay motivated?" }
      ];

      // Trigger a dynamic follow-up on odd turns or when user gave a short answer without 'because'
      if (p34Marathon.turnCount % 2 === 1) {
        for (const tf of topicFollowups) {
          if (tf.re.test(low)) {
            return {
              spoken: (reaction || (tf.r + ' ')) + tf.fq,
              display: (reaction || (tf.r + ' ')) + tf.fq,
              hint: tf.hint,
              feedback: askedBack ? '🌟 質問返しに相手が返答＋話題を深掘りしました！' : '💬 あなたの話題キーワードを拾って深掘り質問が来ました！'
            };
          }
        }
        if (!hasReason && wc < 10) {
          const askWhy = (reaction || "Interesting! ") + "Could you tell me a bit more—why do you think so, or can you give an example?";
          return {
            spoken: askWhy,
            display: askWhy,
            hint: "Well, because ... For example, ... What do you think?",
            feedback: '💡 理由（because）や具体例（for example）を足して15語以上を目指そう！'
          };
        }
      }

      // Advance phase every 2 turns cleanly across all 6 phases
      if (p34Marathon.turnCount % 2 === 0) {
        p34Marathon.phaseIdx = (p34Marathon.phaseIdx + 1) % P34_MARATHON_PHASES.length;
      }
      const nextPr = p34PickNextPrompt(p34Marathon.phaseIdx);
      const bridge = reaction || (wc >= 12 ? "That's super interesting—thanks for sharing! " : "Nice! ");
      return {
        spoken: bridge + nextPr.q,
        display: bridge + nextPr.q,
        hint: nextPr.hint,
        feedback: askedBack ? '🌟 ナイス質問返し！相手が答えて新しい話題へ進みました！' : '👍 スムーズに往復中！最後に How about you? を足してみよう！'
      };
    }

    function startP34Marathon(mins) {
      stopP34MarathonTimer();
      p34Marathon = {
        active: true, targetMin: mins, startMs: Date.now(),
        phaseIdx: 0, turnCount: 0, totalWords: 0, qBackCount: 0,
        timerId: null, lastFeedback: '', currentQ: '', currentHint: '',
        askedSet: new Set(), history: []
      };
      const firstPr = p34PickNextPrompt(0);
      p34Marathon.currentQ = firstPr.q;
      p34Marathon.currentHint = firstPr.hint;
      p34Marathon.history.push({ who: 'partner', text: firstPr.q });
      if (soundAllowed()) app.flSpeakRate(firstPr.q, 1.05);
      p34Marathon.timerId = setInterval(() => {
        const elT = $('p34MarTimer');
        if (!elT || !p34Marathon.active) { stopP34MarathonTimer(); return; }
        const sec = Math.floor((Date.now() - p34Marathon.startMs) / 1000);
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        elT.textContent = `⏱ ${mm}:${ss} / ${String(p34Marathon.targetMin).padStart(2, '0')}:00`;
      }, 1000);
      app.renderFluencyDojo();
    }

    function finishP34Marathon() {
      stopP34MarathonTimer();
      const elapsedSec = Math.max(1, Math.floor((Date.now() - p34Marathon.startMs) / 1000));
      const wpm = Math.round((p34Marathon.totalWords / elapsedSec) * 60);
      const turns = p34Marathon.turnCount;
      const qBack = p34Marathon.qBackCount;
      p34Marathon.active = false;
      p34Marathon.lastFeedback = `🏅 ${Math.floor(elapsedSec/60)}分${elapsedSec%60}秒 達成！ 往復:${turns}回 / 累計:${p34Marathon.totalWords}語 / 質問返し:${qBack}回 / ペース:${wpm} WPM`;
      try {
        const ks = kmState();
        if (!Array.isArray(ks.fluencyLogs)) ks.fluencyLogs = [];
        ks.fluencyLogs.push({
          mode: 'marathon_' + p34Marathon.targetMin + 'm',
          turns, words: p34Marathon.totalWords, qBack, wpm, sec: elapsedSec,
          date: getLocalDateStr(new Date())
        });
        if (ks.fluencyLogs.length > 80) ks.fluencyLogs = ks.fluencyLogs.slice(-80);
        const today = getLocalDateStr(new Date());
        if (!ks.dailyHistory) ks.dailyHistory = {};
        ks.dailyHistory[today] = (ks.dailyHistory[today] || 0) + Math.max(1, turns);
        saveData();
      } catch (_) {}
      sfx.ok();
      app.renderFluencyDojo();
    }

    // Hook renderFluencyDojo for Pattern Slot-Swap (in 'flash') & 15-Min Marathon (in 'rally')
    app.wrapFn('renderFluencyDojo', (_origFlP34) => function() {
        _origFlP34.apply(this, arguments);
        const body = $('flBody');
        if (!body) return;

        // 1. Pattern Slot-Swap Drill in 'flash' tab
        if (app.flTab === 'flash' && !$('p34SlotBox')) {
          const pat = P34_SLOT_PATTERNS[p34SlotPatIdx % P34_SLOT_PATTERNS.length];
          const v = pat.vars[p34SlotVarIdx % pat.vars.length];
          const box = el('div', { id: 'p34SlotBox', class: 'p34-box', hidden: !p34SlotOpen },
            el('div', { class: 'between' },
              el('strong', { style: 'color:#4338ca;font-size:0.88rem;' }, `🔄 瞬間パターン置換ドリル（18骨格×4変形＝72発話）`),
              el('button', {
                type: 'button', class: 'btn xs ' + (p34SlotOpen ? 'primary' : 'soft'),
                onclick: () => { p34SlotOpen = !p34SlotOpen; sfx.tap(); app.renderFluencyDojo(); }
              }, p34SlotOpen ? '閉じる' : '開いて練習 ▶')
            )
          );
          if (p34SlotOpen) {
            const micFb = el('div', { style: 'font-size:0.78rem;font-weight:800;margin-top:6px;color:#4338ca;' });
            box.appendChild(el('div', { class: 'p34-slot-card' },
              el('div', { class: 'between', style: 'font-size:0.78rem;color:#6366f1;font-weight:900;' },
                el('span', null, `${pat.icon} パターン ${(p34SlotPatIdx % P34_SLOT_PATTERNS.length) + 1}/${P34_SLOT_PATTERNS.length}：${pat.frame}`),
                el('span', null, `変形 ${(p34SlotVarIdx % pat.vars.length) + 1}/4`)
              ),
              el('div', { style: 'font-size:1.05rem;font-weight:900;margin:8px 0;color:#1e293b;' }, `🎯 ${v.cue}`),
              p34SlotReveal ? el('div', { style: 'font-size:1.02rem;font-weight:900;color:#0f766e;background:#f0fdfa;padding:8px 10px;border-radius:10px;margin-bottom:8px;' }, `💬 ${v.en}`) : null,
              el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;' },
                el('button', {
                  type: 'button', class: 'btn xs primary',
                  onclick: () => { p34SlotReveal = true; app.flSpeakRate(v.en, 1.05); app.renderFluencyDojo(); }
                }, '🔊 答え＆お手本'),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  onclick: () => {
                    sfx.tap();
                    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                    if (!SR) { micFb.textContent = '※このブラウザは音声認識非対応です。声に出して確認しよう！'; return; }
                    try {
                      const rec = new SR();
                      rec.lang = 'en-US';
                      micFb.textContent = '🎤 聞いています… 0.5秒で発話！';
                      rec.onresult = (ev) => {
                        const said = (ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
                        const norm = s => s.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim().split(/\s+/).filter(Boolean);
                        const tw = norm(v.en), sw = new Set(norm(said));
                        const hit = tw.filter(w => sw.has(w)).length;
                        const pct = tw.length ? Math.round((hit / tw.length) * 100) : 0;
                        p34SlotReveal = true;
                        micFb.textContent = `🎤 「${said}」 → 一致率 ${pct}% ${pct >= 75 ? '🔥 ネイティブ級！' : '💪 もう一回！'}`;
                        if (pct >= 75) sfx.ok();
                      };
                      rec.onerror = () => { micFb.textContent = '🎤 音声を取得できませんでした。再試行してください。'; };
                      rec.start();
                    } catch (_) { micFb.textContent = '🎤 マイク起動エラー'; }
                  }
                }, '🎤 マイク判定'),
                el('button', {
                  type: 'button', class: 'btn xs',
                  onclick: () => {
                    p34SlotReveal = false;
                    p34SlotVarIdx++;
                    if (p34SlotVarIdx >= pat.vars.length) { p34SlotVarIdx = 0; p34SlotPatIdx++; }
                    sfx.tap();
                    app.renderFluencyDojo();
                  }
                }, '次の変形へ →'),
                el('button', {
                  type: 'button', class: 'btn xs',
                  onclick: () => { p34SlotReveal = false; p34SlotVarIdx = 0; p34SlotPatIdx++; sfx.tap(); app.renderFluencyDojo(); }
                }, '別パターン ↻')
              ),
              micFb
            ));
          }
          body.appendChild(box);
        }

        // 2. 15-Min Native Talk Marathon in 'rally' tab
        if (app.flTab === 'rally' && !$('p34MarathonBox')) {
          const mBox = el('div', { id: 'p34MarathonBox', class: 'p34-marathon-box' });
          if (!p34Marathon.active) {
            mBox.append(
              el('div', { class: 'between' },
                el('strong', { style: 'color:#0f766e;font-size:0.9rem;' }, '⏱️ 15分ノンストップ英会話チャレンジ（目標③直結）')
              ),
              el('div', { class: 'sub', style: 'font-size:0.78rem;margin:4px 0 8px;' },
                '挨拶→日常→趣味→食と旅→意見交換→結びの6フェーズをノンストップ自動進行！初対面のネイティブと詰まらず話し続ける実戦マラソンです。'
              ),
              p34Marathon.lastFeedback ? el('div', { style: 'background:#fff;border:1px solid #5eead4;border-radius:10px;padding:7px 10px;font-size:0.8rem;font-weight:900;color:#0f766e;margin-bottom:8px;' }, p34Marathon.lastFeedback) : null,
              el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;' },
                el('button', { type: 'button', class: 'btn xs soft', onclick: () => { sfx.tap(); startP34Marathon(3); } }, '🔥 3分スプリント'),
                el('button', { type: 'button', class: 'btn xs soft', onclick: () => { sfx.tap(); startP34Marathon(5); } }, '🚀 5分ミドル'),
                el('button', { type: 'button', class: 'btn xs primary', onclick: () => { sfx.tap(); startP34Marathon(15); } }, '🏆 15分ネイティブ完全制覇')
              )
            );
          } else {
            const curQ = p34Marathon.currentQ || P34_MARATHON_PHASES[0].prompts[0].q;
            const curHint = p34Marathon.currentHint || P34_MARATHON_PHASES[0].prompts[0].hint;
            const pr = { q: curQ, hint: curHint };
            const sec = Math.floor((Date.now() - p34Marathon.startMs) / 1000);
            const mm = String(Math.floor(sec / 60)).padStart(2, '0');
            const ss = String(sec % 60).padStart(2, '0');
            const inp = el('textarea', {
              rows: 2, placeholder: '英語で返答＋最後に質問返し(How about you?等)を入れてみよう！マイク入力もOK',
              style: 'width:100%;border:1.5px solid #5eead4;border-radius:10px;padding:8px;font-size:0.88rem;margin-top:6px;'
            });
            const statusLine = el('div', { style: 'font-size:0.76rem;font-weight:800;color:#0f766e;margin-top:4px;' },
              `往復: ${p34Marathon.turnCount}回 ｜ 累計: ${p34Marathon.totalWords}語 ｜ 質問返し: ${p34Marathon.qBackCount}回 ｜ 既出プール: ${p34Marathon.askedSet.size}/60問`
            );
            const submitTurn = () => {
              const txt = inp.value.trim();
              if (!txt) return;
              const wc = txt.split(/\s+/).filter(Boolean).length;
              p34Marathon.turnCount++;
              p34Marathon.totalWords += wc;
              if (txt.includes('?') || /\b(how about|what about|do you|have you|did you|and you|what's your)\b/i.test(txt)) {
                p34Marathon.qBackCount++;
              }
              p34Marathon.history.push({ who: 'you', text: txt });
              const applyReply = (reply) => {
                p34Marathon.currentQ = reply.display;
                p34Marathon.currentHint = reply.hint;
                p34Marathon.lastFeedback = reply.feedback;
                p34Marathon.history.push({ who: 'partner', text: reply.display });
                if (p34Marathon.history.length > 8) p34Marathon.history = p34Marathon.history.slice(-8);
                sfx.ok();
                if (soundAllowed()) app.flSpeakRate(reply.spoken, 1.06);
                app.renderFluencyDojo();
              };
              const hasAiKey = typeof getGeminiKey === 'function' && !!getGeminiKey();
              if (p34Marathon.useAi && hasAiKey && typeof app.p48FetchAiMarathonReply === 'function') {
                p34Marathon.lastFeedback = '✨ AIネイティブが返答を考えています...';
                app.renderFluencyDojo();
                app.p48FetchAiMarathonReply(txt, p34Marathon.history).then(aiRep => {
                  applyReply(aiRep || p34BuildDynamicReply(txt, p34Marathon.phaseIdx));
                }).catch(() => {
                  applyReply(p34BuildDynamicReply(txt, p34Marathon.phaseIdx));
                });
              } else {
                applyReply(p34BuildDynamicReply(txt, p34Marathon.phaseIdx));
              }
            };

            const recentHist = (p34Marathon.history || []).slice(-4);
            mBox.append(
              el('div', { class: 'between' },
                el('strong', { style: 'color:#0f766e;font-size:0.88rem;' }, `🎙️ ${p34Marathon.targetMin}分マラソン進行中（${p34Marathon.useAi ? '✨AI対話ON' : 'オフライン動的対話'}）`),
                (typeof getGeminiKey === 'function' && getGeminiKey()) ? el('button', {
                  type: 'button', class: 'btn xs ' + (p34Marathon.useAi ? 'primary' : 'soft'),
                  onclick: () => { p34Marathon.useAi = !p34Marathon.useAi; sfx.tap(); app.renderFluencyDojo(); }
                }, p34Marathon.useAi ? '✨ AI対話: ON' : '🤖 AI対話: OFF') : '',
                el('span', { id: 'p34MarTimer', style: 'font-weight:900;color:#0f766e;font-size:0.88rem;' }, `⏱ ${mm}:${ss} / ${String(p34Marathon.targetMin).padStart(2, '0')}:00`)
              ),
              el('div', { class: 'p34-phase-pills' },
                ...P34_MARATHON_PHASES.map((p, idx) => el('span', {
                  class: 'p34-phase-pill ' + (idx === p34Marathon.phaseIdx ? 'active' : (idx < p34Marathon.phaseIdx ? 'done' : ''))
                }, p.name))
              ),
              recentHist.length > 1 ? el('div', { style: 'background:#f0fdfa;border:1px solid #ccfbf1;border-radius:10px;padding:7px;margin-top:4px;max-height:110px;overflow-y:auto;font-size:0.75rem;' },
                ...recentHist.slice(0, -1).map(h => el('div', { style: 'margin-bottom:3px;color:' + (h.who === 'you' ? '#1d4ed8;font-weight:700;' : '#334155;') }, (h.who === 'you' ? '🧑 You: ' : '🗣️ Partner: ') + h.text))
              ) : '',
              el('div', { style: 'background:#fff;border:1px solid #99f6e4;border-radius:12px;padding:10px;margin-top:4px;' },
                el('div', { style: 'font-weight:900;color:#0f172a;font-size:0.95rem;' }, `🗣️ Partner: "${pr.q}"`),
                p34Marathon.lastFeedback ? el('div', { style: 'font-size:0.74rem;font-weight:800;color:#0f766e;margin-top:3px;' }, p34Marathon.lastFeedback) : '',
                el('div', { style: 'font-size:0.76rem;color:#64748b;margin-top:4px;' }, `💡 返答ヒント: ${pr.hint}`)
              ),
              inp,
              el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:6px;' },
                el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(pr.q, 1.05) }, '🔊 もう一度聞く'),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  onclick: () => {
                    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                    if (!SR) { inp.placeholder = '音声認識非対応のため直接入力してね'; return; }
                    try {
                      const rec = new SR();
                      rec.lang = 'en-US';
                      rec.onresult = (ev) => {
                        const said = (ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
                        inp.value = (inp.value.trim() ? inp.value.trim() + ' ' : '') + said;
                      };
                      rec.start();
                    } catch (_) {}
                  }
                }, '🎤 マイクで話す'),
                el('button', { type: 'button', class: 'btn xs primary', onclick: submitTurn }, '送信して次へ →'),
                el('button', { type: 'button', class: 'btn xs', onclick: finishP34Marathon }, '🏁 終了して記録')
              ),
              statusLine,
              el('div', { style: 'font-size:0.72rem;font-weight:800;color:#0f766e;margin-top:8px;' }, '🆘 沈黙回避＆質問返しカンペ（タップで挿入＋音声）'),
              el('div', { class: 'p34-helper-chips' },
                ...P34_MARATHON_HELPERS.map(h => el('button', {
                  type: 'button', class: 'p34-helper-chip',
                  onclick: () => {
                    inp.value = (inp.value.trim() ? inp.value.trim() + ' ' : '') + h;
                    app.flSpeakRate(h, 1.05);
                  }
                }, '+ ' + h))
              )
            );
          }
          body.insertBefore(mBox, body.firstChild);
        }
      });

    // =========================================================================
    // PHASE 35: 1-MIN ENGLISH BRAIN WARMUP (5-Q MIX) + STREAK SHIELD
    // =========================================================================
    function p35SyncStreakShield() {
      const ks = kmState();
      const streak = typeof p25CalcStreakDays === 'function' ? p25CalcStreakDays() : 0;
      if (typeof ks.streakShields !== 'number') ks.streakShields = 0;
      const earnedTier = Math.floor(streak / 3);
      if (typeof ks.lastShieldTier !== 'number') ks.lastShieldTier = 0;
      if (earnedTier > ks.lastShieldTier && ks.streakShields < 2) {
        ks.streakShields = Math.min(2, ks.streakShields + (earnedTier - ks.lastShieldTier));
        ks.lastShieldTier = earnedTier;
        saveData();
      }
      return ks.streakShields;
    }

    // =========================================================================
    // PHASE 37: READING WPM SPEED TRACKER + AUTOMATIC EVIDENCE SENTENCE HIGHLIGHT
    // =========================================================================
    let p37ReadStartMs = 0;
    let p37LastPassageTitle = '';
    const P37_TARGET_WPM = { '5': 60, '4': 80, '3': 100 };
    const P583_RELAXED_WPM = { '5': 40, '4': 55, '3': 65 };

    function p37HighlightEvidence(passageEl, item) {
      if (!passageEl || !item || !item.passage) return;
      const ansText = (item.opts && item.opts[item.ans]) || '';
      const rawExp = String(item.exp || '');
      const mCore = rawExp.match(/【正解の理由】([^【]+)/);
      const expCore = mCore ? mCore[1].trim() : rawExp.replace(/【バツの理由】[\s\S]*$/, '').replace(/【考え方】[\s\S]*$/, '');
      const stop = new Set(['the','and','for','that','this','with','from','have','will','are','was','were','his','her','they','she','you','not','but','can','into','about','very','more','than','some','many']);
      const kws = (ansText + ' ' + expCore)
        .toLowerCase().match(/[a-z]{3,}/g) || [];
      const uniq = [...new Set(kws.filter(w => !stop.has(w)))];
      if (!uniq.length) return;
      const expCoreLow = expCore.toLowerCase();
      const sentences = item.passage.split(/(?<=[.!?])\s+|\n+/);
      let bestIdx = -1, bestScore = 0;
      sentences.forEach((s, idx) => {
        const trimmed = s.trim();
        const low = trimmed.toLowerCase();
        let sc = uniq.reduce((sum, w) => sum + (low.includes(w) ? 1 : 0), 0);
        if (trimmed.length >= 6 && expCoreLow && expCoreLow.includes(low)) sc += 100;
        if (sc > bestScore) { bestScore = sc; bestIdx = idx; }
      });
      if (bestIdx >= 0 && bestScore > 0) {
        const target = sentences[bestIdx].trim();
        if (target.length > 5 && item.passage.includes(target)) {
          if (typeof window !== 'undefined' && window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.highlightEvidenceInPassage === 'function') {
            window.EigoFlowReadingSlashFlow.highlightEvidenceInPassage(passageEl, item.passage, target);
          } else {
            const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const safeFull = esc(item.passage);
            const safeTarget = esc(target);
            passageEl.innerHTML = safeFull.replace(safeTarget, `<span class="p37-ev-mark">🔍 ${safeTarget}</span>`);
          }
        }
      }
    }

    function p441StopTargetGauge() {
      if (typeof window !== 'undefined' && window._p441GaugeTimer) {
        clearInterval(window._p441GaugeTimer);
        window._p441GaugeTimer = null;
      }
    }

    function p441MountTargetGauge(body, part) {
      const item = arguments[2];
      p441StopTargetGauge();
      const prev = $('p441TargetGauge');
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
      if (!body || !app.EK || app.EK.kind === 'mock' || app.EK.reviewMode || app.EK.answered) return;
      let stdMs = (typeof app.p98GetStdTimeMs === 'function')
        ? app.p98GetStdTimeMs(part)
        : ((part === 'vocab' || part === 'careless') ? 12000 : (part === 'reading' ? 45000 : 20000));
      let relaxedMs583 = 0;
      if (part === 'reading' && item && item.passage) {
        const wc527 = (typeof window !== 'undefined' && window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.countEnglishWords === 'function')
          ? window.EigoFlowReadingSlashFlow.countEnglishWords(item.passage)
          : String(item.passage).trim().split(/\s+/).filter(Boolean).length;
        const wpm527 = P37_TARGET_WPM[app.EK.grade] || 80;
        const relWpm583 = P583_RELAXED_WPM[app.EK.grade] || 55;
        if (wc527 > 0 && wpm527 > 0) {
          const practicalSec583 = Math.max(15, Math.round((wc527 / wpm527) * 60));
          stdMs = practicalSec583 * 1000;
          relaxedMs583 = Math.max(practicalSec583 + 15, Math.round((wc527 / relWpm583) * 60)) * 1000;
        }
      }
      const isFollowupReadingQ656 = Boolean(
        part === 'reading' && item && item.passageId && app.EK && Array.isArray(app.EK.queue) && app.EK.idx > 0 &&
        app.EK.queue.slice(0, app.EK.idx).some(q => q && q.passageId === item.passageId)
      );
      if (isFollowupReadingQ656) {
        stdMs = 20000;
        relaxedMs583 = 35000;
      }
      if (!stdMs || stdMs <= 0) return;
      const targetSec = Math.round(stdMs / 1000);
      const relaxedSec583 = relaxedMs583 > stdMs ? Math.round(relaxedMs583 / 1000) : 0;
      const prefix527 = part === 'reading' ? (isFollowupReadingQ656 ? '根拠を探す目安' : '本文を読む目安') : '目安';
      const prefixDisp662 = isFollowupReadingQ656 ? `${prefix527}（設問ごと）` : prefix527;
      const waitForAudio458 = part === 'listening' && (typeof soundAllowed !== 'function' || soundAllowed());
      const prepPanel527 = (part === 'reading' && typeof body.querySelector === 'function') ? body.querySelector('#p653ShortSlashPanel') : null;
      const waitForPrep527 = !!(prepPanel527 && prepPanel527.open);
      const waitStart527 = waitForAudio458 || waitForPrep527;
      if (app.EK) { app.EK._p458FrozenElapsedMs = null; app.EK._p612LastOk = undefined; }
      let startAt = waitStart527 ? null : (app.EK._p98QStartAt || Date.now());
      let frozen464 = false;
      const tierPair583 = relaxedSec583 ? `本番${targetSec}秒／ゆったり${relaxedSec583}秒` : `${targetSec}秒`;
      const initLabel527 = waitForAudio458
        ? `${prefixDisp662} ${targetSec}秒（再生開始で計測）`
        : (waitForPrep527
          ? `${prefixDisp662} ${tierPair583}（予習終了で計測開始）`
          : (relaxedSec583
            ? `${prefixDisp662} 本番${targetSec}秒（残り ${targetSec}秒）｜ゆったり${relaxedSec583}秒`
            : `${prefixDisp662} ${targetSec}秒（残り ${targetSec}秒）`));
      const label = el('div', { class: 'p441-tg-label' }, initLabel527);
      const fill = el('div', { class: 'p441-tg-fill', style: 'width:100%' });
      const track = el('div', { class: 'p441-tg-track' }, fill);
      const gaugeAttrs583 = { id: 'p441TargetGauge', class: 'p441-tg-wrap', 'data-target-sec': String(targetSec) };
      if (relaxedSec583) gaugeAttrs583['data-relaxed-sec'] = String(relaxedSec583);
      const gauge = el('div', gaugeAttrs583, label, track);
      body.insertBefore(gauge, body.firstChild);

      const freezeAtAnswer458 = (isOk612) => {
        p441StopTargetGauge();
        if (frozen464) return;
        frozen464 = true;
        const isWrong612 = (isOk612 === false) || !!(app.EK && app.EK._p612LastOk === false);
        if (startAt) {
          const elMs = Math.max(1000, Date.now() - startAt);
          if (app.EK) app.EK._p458FrozenElapsedMs = elMs;
          const elSec = Math.max(1, Math.round(elMs / 1000));
          if (isWrong612) {
            label.textContent = `${prefix527}（解答 ${elSec}秒）`;
          } else if (relaxedSec583) {
            if (elSec <= targetSec) label.textContent = `${prefix527} 本番${targetSec}秒クリア！🌟（解答 ${elSec}秒）`;
            else if (elSec <= relaxedSec583) label.textContent = `${prefix527} ゆったり${relaxedSec583}秒クリア！👏（解答 ${elSec}秒）`;
            else label.textContent = `${prefix527}（解答 ${elSec}秒・最後まで読めた！📖）`;
          } else {
            label.textContent = `${prefix527} ${targetSec}秒（解答 ${elSec}秒）`;
          }
        } else if (waitStart527 && app.EK) {
          app.EK._p458FrozenElapsedMs = 0;
        }
      };
      if (typeof window !== 'undefined') window._p458FreezeTargetGauge = freezeAtAnswer458;

      const tick = () => {
        if (!gauge.isConnected || (app.EK && app.EK.answered)) {
          freezeAtAnswer458();
          return;
        }
        if (!startAt) return;
        const elapsed = Math.max(0, Date.now() - startAt);
        const barMaxMs583 = relaxedMs583 > stdMs ? relaxedMs583 : stdMs;
        const remBarMs583 = Math.max(0, barMaxMs583 - elapsed);
        const pct = Math.max(0, Math.min(100, (remBarMs583 / barMaxMs583) * 100));
        fill.style.width = pct.toFixed(1) + '%';
        if (elapsed <= stdMs) {
          gauge.classList.remove('is-over');
          const remSec = Math.max(0, Math.ceil((stdMs - elapsed) / 1000));
          label.textContent = relaxedSec583
            ? `${prefix527} 本番${targetSec}秒（残り ${remSec}秒）｜ゆったり${relaxedSec583}秒`
            : `${prefix527} ${targetSec}秒（残り ${remSec}秒）`;
        } else if (relaxedMs583 > stdMs && elapsed <= relaxedMs583) {
          gauge.classList.remove('is-over');
          const remRelaxSec583 = Math.max(0, Math.ceil((relaxedMs583 - elapsed) / 1000));
          label.textContent = `${prefix527} ゆったり${relaxedSec583}秒（残り ${remRelaxSec583}秒・本番${targetSec}秒の次の目標）`;
        } else {
          gauge.classList.add('is-over');
          const overBase583 = relaxedSec583 || targetSec;
          const elSec = Math.max(overBase583 + 1, Math.round(elapsed / 1000));
          label.textContent = relaxedSec583
            ? `${prefix527} ゆったり${relaxedSec583}秒を過ぎました（経過 ${elSec}秒・じっくり読んでOK！）`
            : `${prefix527} ${targetSec}秒を過ぎました（経過 ${elSec}秒・ゆっくりOK）`;
        }
      };

      const startTimer458 = () => {
        const wpmBar739 = $('p37WpmBar');
        if (wpmBar739 && wpmBar739.hidden) wpmBar739.hidden = false;
        if (startAt && window._p441GaugeTimer) return;
        if (app.EK && app.EK.answered) return;
        if (!startAt) {
          startAt = Date.now();
          if (app.EK) app.EK._p98QStartAt = startAt;
          if (typeof window !== 'undefined') window._p627QStartAt = startAt;
        }
        tick();
        if (typeof window !== 'undefined' && !window._p441GaugeTimer) {
          window._p441GaugeTimer = setInterval(tick, 200);
        }
      };

      if (typeof window !== 'undefined') {
        window.p458StartListeningGauge = waitForAudio458 ? startTimer458 : null;
        window.p527StartReadingGauge = waitForPrep527 ? startTimer458 : null;
      }
      if (waitForPrep527 && prepPanel527 && typeof prepPanel527.addEventListener === 'function') {
        prepPanel527.addEventListener('toggle', () => {
          if (!prepPanel527.open) startTimer458();
        });
      }
      if (!waitStart527) startTimer458();
      body.querySelectorAll('.ek-choice').forEach(btn => {
        btn.addEventListener('click', () => { freezeAtAnswer458(); }, { once: true });
      });
    }


    app.wrapFn('loadEikenQuestion', (_origRenderEkP37) => function() {
        _origRenderEkP37.apply(this, arguments);
        try {
          const it = app.EK && app.EK.queue && app.EK.queue[app.EK.idx];
          const part = it && (it._part || app.EK.partKey);
          const body = $('ekPlayBody');
          if (!it || !body) { p441StopTargetGauge(); return; }
          p441MountTargetGauge(body, part, it);
          if (part !== 'reading' || !it.passage) return;
          if ($('p37WpmBar')) return;
          const wc = (window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.countEnglishWords === 'function')
            ? window.EigoFlowReadingSlashFlow.countEnglishWords(it.passage)
            : it.passage.trim().split(/\s+/).filter(Boolean).length;
          const targetWpm = P37_TARGET_WPM[app.EK.grade] || 80;
          const relaxedWpm583 = P583_RELAXED_WPM[app.EK.grade] || 55;
          const isSamePassage627 = !!(p37LastPassageTitle && p37LastPassageTitle === it.passageTitle);
          p37LastPassageTitle = it.passageTitle;
          p37ReadStartMs = (app.EK && app.EK._p98QStartAt) || Date.now();
          const targetSec527 = Math.max(15, Math.round((wc / targetWpm) * 60));
          const relaxedSec583 = Math.max(targetSec527 + 15, Math.round((wc / relaxedWpm583) * 60));
          const relaxedWpmDisp621 = Math.max(1, Math.round((wc / relaxedSec583) * 60));
          const targetWpmDisp621 = Math.max(1, Math.round((wc / targetSec527) * 60));
          const wpmStatus = el('span', { id: 'p37WpmStatus' }, `📖 本文 ${wc}語 ｜ 読む目安：ゆったり約${relaxedSec583}秒（1分あたり約${relaxedWpmDisp621}語） ／ 本番約${targetSec527}秒（目安ペース：1分あたり約${targetWpmDisp621}語）`);
          const evBtn = el('button', {
            id: 'p37EvBtn',
            type: 'button',
            class: 'btn xs soft p441-ev-in-explain',
            onclick: () => {
              const pEl = body.querySelector('.ek-passage');
              p37HighlightEvidence(pEl, it);
              sfx.tap();
            }
          }, '🔍 根拠文をハイライト');
          // #34: Keep evidence highlight button hidden before answering; insert it inside #ekExplainBox after answering.
          const prepPanel739 = typeof body.querySelector === 'function' ? body.querySelector('#p653ShortSlashPanel') : null;
          const bar = el('div', { id: 'p37WpmBar', class: 'p37-wpm-bar', hidden: !!(prepPanel739 && prepPanel739.open) }, wpmStatus);
          body.insertBefore(bar, body.firstChild);

          // Measure reading pace & auto-highlight when any choice is clicked
          body.querySelectorAll('.ek-choice').forEach(btn => {
            btn.addEventListener('click', () => {
              const elapsedMs = Math.max(100, Date.now() - ((app.EK && app.EK._p98QStartAt) || p37ReadStartMs));
              if (typeof window !== 'undefined') window._p627LastElapsedMs = elapsedMs;
              const secDisplay = (elapsedMs / 1000).toFixed(1);
              const secForWpm = Math.max(3, elapsedMs / 1000);
              const rawWpm = Math.round((wc / secForWpm) * 60);
              const isChoiceWrong612 = !!(app.EK && app.EK._p612LastOk === false) || !!(btn.classList && typeof btn.classList.contains === 'function' && btn.classList.contains('ng'));
              const isUnrealisticPace649 = rawWpm > 300 || isSamePassage627;
              const clearGaugePraise612 = () => {
                const tgEl = body.querySelector && body.querySelector('#p441TargetGauge .p441-tg-label');
                const pfx662 = isSamePassage627 ? '根拠を探す目安（設問ごと）' : '本文を読む目安';
                if (tgEl) tgEl.textContent = `${pfx662}（解答 ${Math.max(1, Math.round(elapsedMs / 1000))}秒）`;
              };
              if (isChoiceWrong612) {
                clearGaugePraise612();
                wpmStatus.textContent = `⏱ 解答時間：${secDisplay}秒（本文${wc}語・不正解のため読解速度は記録対象外）`;
              } else if (isUnrealisticPace649) {
                clearGaugePraise612();
                const reasonNote = isSamePassage627
                  ? '同本文の続き設問のため速度は参考値'
                  : '短時間解答のため読解速度は測定対象外';
                wpmStatus.textContent = `⚡ 解答時間：${secDisplay}秒（本文${wc}語・${reasonNote}）`;
              } else if (rawWpm >= targetWpm) {
                wpmStatus.textContent = `🌟 本番目標クリア！ この設問の読解ペース: 1分あたり約${rawWpm}語（本文${wc}語 ÷ ${secDisplay}秒｜本番 約${targetWpm}語/分 達成🔥）`;
              } else if (rawWpm >= relaxedWpm583) {
                wpmStatus.textContent = `👏 ゆったり目標クリア！ この設問の読解ペース: 1分あたり約${rawWpm}語（本文${wc}語 ÷ ${secDisplay}秒｜ゆったり 約${relaxedWpm583}語/分 達成・次は本番 約${targetWpm}語/分）`;
              } else {
                wpmStatus.textContent = `📖 じっくり読めた！ この設問の読解ペース: 1分あたり約${rawWpm}語（本文${wc}語 ÷ ${secDisplay}秒｜まずはゆったり 約${relaxedWpm583}語/分を目指そう）`;
              }
              const pEl = body.querySelector('.ek-passage');
              p37HighlightEvidence(pEl, it);
              setTimeout(() => {
                const expBox = $('ekExplainBox');
                if (expBox && !expBox.hidden && !$('p37EvBtn')) {
                  const wrap = el('div', { class: 'p441-ev-wrap' }, evBtn);
                  expBox.insertBefore(wrap, expBox.firstChild);
                } else if (!$('p37EvBtn') && bar.isConnected) {
                  bar.appendChild(evBtn);
                }
              }, 0);
              try {
                if (!isChoiceWrong612 && !isUnrealisticPace649) {
                  const ks = kmState();
                  if (!ks.readingWpmBest) ks.readingWpmBest = {};
                  if (!ks.readingWpmBest[app.EK.grade] || rawWpm > ks.readingWpmBest[app.EK.grade]) {
                    ks.readingWpmBest[app.EK.grade] = rawWpm;
                    saveData();
                  }
                }
              } catch (_) {}
            }, { once: true });
          });
        } catch (_) {}
      });

    // =========================================================================
    // PHASE 38: GRADE 3 INTERVIEW FULL OFFICIAL REHEARSAL (33 PTS / CSE 550)
    // =========================================================================
    function p38StartFullInterviewRehearsalBase(ivCard) {
      const existing = $('p38IvModal');
      if (existing) existing.remove();
      const iv = ivCard || (app.EIKEN_EXAM_DATA['3'] && app.EIKEN_EXAM_DATA['3'].interviewCards && app.EIKEN_EXAM_DATA['3'].interviewCards[0]);
      if (!iv) return;

      const stages = [
        { kind: 'enter', title: '① 入室＆あいさつ', prompt: 'Hello! May I have your card, please? Please have a seat. How are you today?', model: 'Hello! Here you are. Thank you. I am fine, thank you.' },
        { kind: 'silent', title: '② 20秒黙読（パッセージ確認）', passage: iv.passage },
        { kind: 'read', title: '③ パッセージ音読（5点満点）', passage: iv.passage },
        ...iv.questions.map((q, i) => ({ kind: 'q', qIdx: i, cardClosed: i >= 3, title: `④ 質問 Q${i + 1}${i >= 3 ? '（カード伏せ・本番形式）' : ''}（5点満点）`, q: q.q, model: q.model, tip: q.tip })),
        { kind: 'exit', title: '⑤ 退室あいさつ', prompt: 'This is the end of the test. May I have the card back, please? Goodbye!', model: 'Here you are. Thank you very much. Goodbye!' }
      ];

      let step = 0;
      let scores = { read: 0, readViaMic: false, qTotal: 0, qCount: 0, qAnswered: 0, attitude: 0 };
      let silentTimer = null;

      const backdrop = el('div', { id: 'p38IvModal', class: 'p35-modal-backdrop ef-fullscreen-overlay' });
      const card = el('div', { class: 'p35-modal-card ef-fullscreen-card' });
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);

      const close = () => { if (silentTimer) clearInterval(silentTimer); backdrop.remove(); };

      const render = () => {
        if (silentTimer) { clearInterval(silentTimer); silentTimer = null; }
        card.replaceChildren();
        if (step >= stages.length) {
          const total33 = Math.min(33, scores.read + scores.qTotal + scores.attitude);
          const cse = Math.min(550, Math.round(280 + (total33 / 33) * 270));
          const pass = total33 >= 19;
          try {
            const ks = kmState();
            let ivChanged = false;
            if (!ks.ivBestScore || total33 > ks.ivBestScore) {
              ks.ivBestScore = total33;
              ivChanged = true;
            }
            if (pass) {
              if (!ks.ivMastered) ks.ivMastered = {};
              const ivKey = (iv && iv.shortTitle) || ('card_' + (window._p12IvIdx || 0));
              if (!ks.ivMastered[ivKey]) {
                ks.ivMastered[ivKey] = true;
                ivChanged = true;
              }
            }
            if (ivChanged) saveData();
          } catch (_) {}
          sfx.ok();
          card.append(
            el('div', { style: 'text-align:center;padding:10px 0;' },
              el('div', { style: 'font-size:2.4rem;' }, pass ? '🏆' : '🔥'),
              el('h3', { style: 'margin:4px 0;' }, '英検3級 二次面接 本番リハーサル結果'),
              el('div', { style: 'font-size:1.4rem;font-weight:900;color:' + (pass ? '#15803d' : '#c2410c') + ';margin:6px 0;' }, `${total33} / 33点（予測CSE ${cse} / 550）`),
              el('div', { style: 'font-weight:900;margin-bottom:10px;color:' + (pass ? '#166534' : '#b45309') + ';' },
                total33 >= 30 ? '💯 満点レベル！本番一発合格確実！' : (pass ? '🎉 二次試験 合格ライン（19点）突破！' : '💪 あと少し！模範解答を声に出してリベンジしよう！')
              ),
              el('div', { class: 'sub', style: 'font-size:0.84rem;margin-bottom:4px;' },
                `音読：${scores.read}/5点${scores.read > 0 && !scores.readViaMic ? '（自己採点）' : ''} ｜ Q&A：${scores.qTotal}/25点 ｜ アティチュード：${scores.attitude}/3点`
              ),
              el('div', { class: 'sub', style: 'font-size:0.74rem;margin-bottom:12px;color:#64748b;' },
                '※アティチュード＝音読＋Q&A回答数で算出 ／ CSE＝英検共通スコア（3級二次550点満点・合格目安353点前後）'
              ),
              el('button', { type: 'button', class: 'btn primary', style: 'width:100%;', onclick: close }, '面接画面へ戻る')
            )
          );
          return;
        }

        const st = stages[step];
        card.append(
          el('div', { class: 'between', style: 'margin-bottom:8px;' },
            el('strong', { style: 'color:#b45309;' }, `🎤 3級二次 本番リハーサル — ${st.title} (${step + 1}/${stages.length})`),
            el('button', { type: 'button', class: 'btn xs', onclick: close }, '✕')
          )
        );

        const fb = el('div', { style: 'font-size:0.82rem;font-weight:800;margin-top:8px;color:#0f766e;' });
        const nextBtn = el('button', {
          type: 'button', class: 'btn primary', style: 'width:100%;margin-top:10px;',
          onclick: () => { step++; sfx.tap(); render(); }
        }, step === stages.length - 1 ? '🏆 結果スコアカードを見る' : '次のステップへ →');

        if (st.kind === 'enter' || st.kind === 'exit') {
          if (soundAllowed()) setTimeout(() => app.flSpeakRate(st.prompt, 1.0), 120);
          nextBtn.disabled = true;
          const modelBox = el('div', { class: 'sub', hidden: true, style: 'font-size:0.82rem;margin:6px 0;padding:8px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;' }, `💡 返答例: ${st.model}`);
          const toggleModelBtn = el('button', {
            type: 'button', class: 'btn xs soft', 'aria-expanded': 'false',
            onclick: () => {
              modelBox.hidden = !modelBox.hidden;
              toggleModelBtn.textContent = modelBox.hidden ? '👀 返答例を見る' : '🙈 返答例を閉じる';
              toggleModelBtn.setAttribute('aria-expanded', String(!modelBox.hidden));
              sfx.tap();
            }
          }, '👀 返答例を見る');
          const markGreetDone = (label) => {
            nextBtn.disabled = false;
            fb.textContent = `✅ ${label} — 次のステップへ進めます！`;
            sfx.ok();
          };
          fb.textContent = '🗣️ まず声に出して返答してみよう（声が出せない時は「声なしで確認した」を押してください）';
          card.append(
            el('div', { class: 'ek-q-box' }, `🗣️ 面接官: "${st.prompt}"`),
            el('div', { class: 'row', style: 'gap:6px;margin-top:8px;flex-wrap:wrap;' },
              el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(st.prompt, 1.0) }, '🔊 面接官をもう一度'),
              toggleModelBtn,
              el('button', { type: 'button', class: 'btn xs soft', onclick: () => app.flSpeakRate(st.model, 1.0) }, '🔊 返答例を聞く')
            ),
            modelBox,
            el('div', { class: 'row', style: 'gap:6px;margin-top:8px;flex-wrap:wrap;' },
              el('button', { type: 'button', class: 'btn sm primary', onclick: () => markGreetDone('声に出して返答できた！') }, '✅ 声に出して返答した'),
              el('button', { type: 'button', class: 'btn sm soft', onclick: () => markGreetDone('声なしで返答を確認した') }, '🤫 声なしで確認した')
            ),
            fb,
            nextBtn
          );
        } else if (st.kind === 'silent') {
          let sec = 20;
          nextBtn.disabled = true;
          nextBtn.textContent = '⏱ 20秒黙読が終わると進めます（残り 20 秒）';
          const tEl = el('div', { style: 'font-size:1.1rem;font-weight:900;color:#b45309;margin-bottom:8px;' }, '⏱ 黙読タイマー：残り 20 秒');
          silentTimer = setInterval(() => {
            sec--;
            if (sec <= 0) {
              clearInterval(silentTimer); silentTimer = null;
              tEl.textContent = '🔔 20秒終了！音読へ進みましょう！';
              nextBtn.disabled = false;
              nextBtn.textContent = '次のステップへ →';
              sfx.ok();
            } else {
              tEl.textContent = `⏱ 黙読タイマー：残り ${sec} 秒`;
              nextBtn.textContent = `⏱ 黙読中…（残り ${sec} 秒）`;
            }
          }, 1000);
          card.append(tEl, el('div', { class: 'ek-passage' }, st.passage), nextBtn);
        } else if (st.kind === 'read') {
          let micReadPts = 0;
          const selfChecks = [
            { label: 'タイトルから最後まで声に出して読んだ', checked: false },
            { label: '大きくつっかえずに読めた', checked: false },
            { label: '面接官に聞こえる声量・自然な区切りで読めた', checked: false }
          ];
          const syncReadScore = () => {
            const cCnt = selfChecks.filter(x => x.checked).length;
            const selfPts = cCnt === 3 ? 5 : (cCnt === 2 ? 4 : (cCnt === 1 ? 2 : 0));
            scores.read = Math.max(micReadPts, selfPts);
            nextBtn.disabled = !(micReadPts > 0 || cCnt > 0);
            if (!micReadPts) fb.textContent = scores.read > 0 ? `📋 自己採点（音読）：${scores.read}/5点（マイク音読でさらに精密判定できます）` : '⚠️ マイク音読、または声に出して読んだ後に自己チェックを1つ以上入れると次へ進めます';
          };
          const micBtn = el('button', {
            type: 'button', class: 'btn primary sm mic-btn',
            onclick: () => {
              const readStartMs = Date.now();
              startMicCapture(micBtn, (tr) => {
                const ev = evaluatePronunciation(st.passage, tr);
                const elapsedSec = Math.max(1.5, (Date.now() - readStartMs) / 1000);
                const wc = String(tr || '').trim().split(/\s+/).filter(Boolean).length;
                const wpm = Math.round((wc / elapsedSec) * 60);
                const pts = ev.pct >= 85 ? 5 : (ev.pct >= 65 ? 4 : (ev.pct >= 45 ? 3 : (ev.pct >= 20 ? 2 : 1)));
                micReadPts = Math.max(micReadPts, pts);
                scores.readViaMic = true;
                scores.read = Math.max(scores.read, micReadPts);
                nextBtn.disabled = false;
                fb.textContent = `🎤 音読判定：${pts}/5点（一致率 ${ev.pct}% ・ ${wpm} WPM${wpm >= 100 ? ' 🚀 自然なテンポ！' : ''}）`;
                sfx.ok();
              });
            }
          }, '🎤 マイクで本番音読スタート');
          const selfBox = el('div', { style: 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:0.8rem;' },
            el('div', { style: 'font-weight:800;margin-bottom:4px;color:#334155;' }, '🤫 マイクなし／声出し自己チェック（チェック数で採点）：'),
            ...selfChecks.map(sc => {
              const cb = el('input', { type: 'checkbox', onchange: () => { sc.checked = cb.checked; syncReadScore(); sfx.tap(); } });
              return el('label', { style: 'display:flex;align-items:center;gap:6px;margin:3px 0;cursor:pointer;' }, cb, sc.label);
            })
          );
          syncReadScore();
          card.append(
            el('div', { class: 'ek-passage', style: 'margin-bottom:8px;' }, st.passage),
            el('div', { class: 'row', style: 'gap:6px;' },
              micBtn,
              el('button', { type: 'button', class: 'btn sm soft', onclick: () => app.flSpeakRate(st.passage, 0.95) }, '🔊 お手本音読')
            ),
            selfBox,
            fb, nextBtn
          );
        } else if (st.kind === 'q') {
          if (soundAllowed()) setTimeout(() => app.flSpeakRate(st.q, 1.0), 120);
          let qScored = false;
          let silentReviewed = false;
          let lastPts = 0;
          let followUpTriggered = false;
          nextBtn.disabled = true;
          const syncQNextGate = () => {
            nextBtn.disabled = !(qScored || silentReviewed || inp.value.trim().length > 0);
          };
          const inp = el('input', {
            type: 'text', placeholder: 'マイクで話すか、ここに英語で回答を入力（声なしは下の確認ボタンで進行）',
            style: 'width:100%;padding:8px 10px;border:1.5px solid #cbd5e1;border-radius:10px;margin-top:8px;font-size:0.86rem;',
            oninput: syncQNextGate
          });
          const followBox = el('div', { hidden: true, style: 'margin-top:8px;padding:9px 11px;border-radius:10px;background:#fffbeb;border:1.5px solid #f59e0b;' });
          const followPromptEl = el('div', { style: 'font-weight:900;color:#92400e;font-size:0.86rem;margin-bottom:6px;' });
          const followInp = el('input', {
            type: 'text', placeholder: '切り返しへの追加回答（例：Because it is very fun.）',
            style: 'width:100%;padding:7px 9px;border:1.5px solid #fcd34d;border-radius:8px;font-size:0.84rem;'
          });
          const scoreReply = (tr, isFollowUp) => {
            const combined = isFollowUp ? `${inp.value.trim()} ${tr.trim()}`.trim() : tr.trim();
            const ev = evaluatePronunciation(st.model.split('/')[0], combined);
            const strictEv = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateInterviewResponse === 'function')
              ? window.EigoFlowGrading.evaluateInterviewResponse(st.qIdx, st.q, st.model, combined, ev.pct)
              : { pts: combined ? 3 : 0, reason: '' };
            // Q4/Q5 official 2-stage examiner follow-up when initial answer is short Yes/No
            if (st.cardClosed && !isFollowUp && !followUpTriggered && combined) {
              const lowC = combined.toLowerCase();
              const wcC = combined.split(/\s+/).filter(Boolean).length;
              if (wcC <= 6 && (/\byes\b/.test(lowC) || /\bno\b/.test(lowC))) {
                followUpTriggered = true;
                const fuQ = /\bno\b/.test(lowC) ? 'Why not?' : 'Please tell me more.';
                followPromptEl.textContent = `🗣️ 面接官（本番切り返し）: "${fuQ}"`;
                followBox.hidden = false;
                if (soundAllowed()) app.flSpeakRate(fuQ, 1.0);
                fb.textContent = '💡 面接官から切り返し質問が来ました！続けて理由や詳細を1文話して採点しよう！';
                return;
              }
            }
            if (!qScored) {
              scores.qTotal += strictEv.pts;
              scores.qCount++;
              if (strictEv.pts > 0) scores.qAnswered++;
              lastPts = strictEv.pts;
              qScored = true;
            } else if (strictEv.pts > lastPts) {
              scores.qTotal += (strictEv.pts - lastPts);
              if (lastPts === 0 && strictEv.pts > 0) scores.qAnswered++;
              lastPts = strictEv.pts;
            }
            scores.attitude = Math.min(3, (scores.read > 0 ? 1 : 0) + (scores.qAnswered >= 4 ? 2 : (scores.qAnswered >= 2 ? 1 : 0)));
            fb.textContent = `${strictEv.pts >= 4 ? '✅' : (strictEv.pts > 0 ? '💡' : '❌')} 厳格採点：${strictEv.pts}/5点（${strictEv.reason}）｜ 模範例: ${st.model}`;
            syncQNextGate();
            if (strictEv.pts >= 4) sfx.ok(); else sfx.nudge();
          };
          const followMicBtn = el('button', {
            type: 'button', class: 'btn xs primary mic-btn',
            onclick: () => startMicCapture(followMicBtn, (tr) => { followInp.value = tr; scoreReply(tr, true); })
          }, '🎤 切り返しにマイク回答');
          const followGradeBtn = el('button', {
            type: 'button', class: 'btn xs soft',
            onclick: () => scoreReply(followInp.value || '', true)
          }, '📝 切り返し込みで採点');
          followBox.append(followPromptEl, followInp, el('div', { class: 'row', style: 'gap:6px;margin-top:6px;' }, followMicBtn, followGradeBtn));

          const micBtn = el('button', {
            type: 'button', class: 'btn primary sm mic-btn',
            onclick: () => startMicCapture(micBtn, (tr) => { inp.value = tr; scoreReply(tr, false); })
          }, '🎤 マイクで回答');
          const origNext = nextBtn.onclick;
          nextBtn.onclick = () => {
            if (!qScored) {
              const combinedVal = followBox.hidden ? inp.value.trim() : `${inp.value.trim()} ${followInp.value.trim()}`.trim();
              if (combinedVal) scoreReply(combinedVal, true);
              else {
                scores.qCount++;
                scores.attitude = Math.min(3, (scores.read > 0 ? 1 : 0) + (scores.qAnswered >= 4 ? 2 : (scores.qAnswered >= 2 ? 1 : 0)));
                qScored = true;
              }
            }
            origNext();
          };
          const cardVisualEl = st.cardClosed
            ? el('div', { class: 'p65-card-flipped' }, '🙈 カードを裏返してください（本番ルール：Q4・Q5はカードを見ずに面接官を見て回答します）')
            : (iv.svg ? (() => { const d = el('div', { class: 'ek-svg-box', style: 'max-height:170px;overflow:hidden;' }); d.innerHTML = iv.svg; return d; })() : null);
          card.append(
            cardVisualEl,
            el('div', { class: 'ek-q-box', style: 'margin-top:6px;' }, `🗣️ 面接官: "${st.q}"`),
            inp,
            followBox,
            el('div', { class: 'row', style: 'gap:6px;margin-top:8px;flex-wrap:wrap;' },
              el('button', { type: 'button', class: 'btn sm soft', onclick: () => app.flSpeakRate(st.q, 1.0) }, '🔊 質問をもう一度'),
              micBtn,
              el('button', { type: 'button', class: 'btn sm soft', onclick: () => { if (inp.value.trim()) scoreReply(followBox.hidden ? inp.value : followInp.value, !followBox.hidden); else fb.textContent = '⚠️ まずマイクで話すか英語を入力してください（声なしは「声なしで模範解答を確認」を押せます）'; } }, '📝 採点する'),
              el('button', { type: 'button', class: 'btn sm soft', onclick: () => { silentReviewed = true; fb.textContent = `🤫 声なし確認（0点扱い）｜ 模範解答例: ${st.model}`; syncQNextGate(); sfx.tap(); } }, '🤫 声なしで模範解答を確認')
            ),
            fb, nextBtn
          );
        }
      };

      render();
    }

    // Hook startEikenWritingInterview to inject Full Rehearsal Launcher button on Interview tab
    app.wrapFn('startEikenWritingInterview', (_origStartEikenWI38) => function(grade) {
        _origStartEikenWI38.apply(this, arguments);
        const injectBar = () => {
          const body = $('ekPlayBody');
          if (!body || $('p38RehearsalBar')) return;
          if (!body.textContent.includes('パッセージ音読カード')) return;
          const d = app.EIKEN_EXAM_DATA['3'];
          const ivCards = (d && Array.isArray(d.interviewCards) && d.interviewCards.length) ? d.interviewCards : [d && d.interview];
          const curIv = ivCards[(window._p12IvIdx || 0) % ivCards.length];
          const best = kmState().ivBestScore;
          const bar = el('div', { id: 'p38RehearsalBar', class: 'p38-rehearsal-bar' },
            el('div', { class: 'between', style: 'flex-wrap:wrap;gap:8px;' },
              el('div', null,
                el('strong', { style: 'color:#9a3412;font-size:0.9rem;' }, '🏆 英検3級 二次面接「本番フル通しリハーサル」'),
                el('div', { class: 'sub', style: 'font-size:0.76rem;' },
                  '入室→挨拶→20秒黙読→音読→Q1〜Q5→退室→33点＆CSE550点自動判定！' + (best ? ` ｜ 自己ベスト：${best}/33点` : '')
                )
              ),
              el('button', {
                type: 'button', class: 'btn primary sm', style: 'background:#ea580c;border:none;',
                onclick: () => { sfx.tap(); app.p38StartFullInterviewRehearsal(curIv); }
              }, '🎤 本番フル通し開始 ▶')
            )
          );
          body.insertBefore(bar, body.firstChild);
        };
        setTimeout(injectBar, 40);
        const body = $('ekPlayBody');
        if (body && !body._p38Obs) {
          body._p38Obs = new MutationObserver(() => setTimeout(injectBar, 20));
          body._p38Obs.observe(body, { childList: true });
        }
      });

    // =========================================================================

    return {
      P33_OFFICIAL_MOCK_SPEC,
      startEikenOfficialFullMock,
      stopP34MarathonTimer,
      p34PickNextPrompt,
      p34BuildDynamicReply,
      startP34Marathon,
      finishP34Marathon,
      p35SyncStreakShield,
      p37HighlightEvidence,
      p38StartFullInterviewRehearsalBase
    };
  }

  global.EigoFlowExamRehearsal = { create };
})(window);
