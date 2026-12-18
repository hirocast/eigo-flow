// 役割: 英検3級完全制覇ボード・多アクセント音声切替・3級ライティング16点公式採点・0.5秒タイムアタック・英作文スペル道場・CEFR級登録APIを担当する
// 公開する関数: window.EigoFlowWritingAccent (create, P40_ACCENTS, p40GetAccentPref, p40SetAccentPref, p40ResolveLangAndVoice, p40BuildAccentSelector, p41ScoreOfficial16, p42StartFlashTimeAttack, p48FetchAiMarathonReply, P66_WRITING_SPELLING_50, p66StartWritingSpellDojo)
// 依存先: window.EIGO_FLOW_EIKEN_EXTRA, window.EIGO_FLOW_G3_MASTER, window.EIGO_FLOW_G3_ULTIMATE, window.EIGO_FLOW_G54_FOUNDATION, window.EIGO_FLOW_FLUENCY_DATA, window.EigoFlowGrading, window.EigoFlowKeyboard, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      getLocalDateStr, $, el, getGeminiKey, saveData, sfx, soundAllowed, buildProsodyParts, speakNow, runLocalPrecisionCheck, toast, showView, kmState, p16AllVocabFlat, ekPassedMap, startEikenPart, p67LaunchConfetti, p67RecordConquered, p32AnalyzeWriting
    } = app;

    // PHASE 39: GROWTH HUB "EIKEN 5 -> 4 -> 3 COMPLETE MASTERY BOARD"
    // =========================================================================
    app.wrapFn('renderGrowthHub', (_origRenderGrowthP39) => function() {
        _origRenderGrowthP39.apply(this, arguments);
        const view = $('viewGrowthHub');
        if (!view) return;
        const prev = $('p39MasteryBoard');
        if (prev) prev.remove();

        const ks = kmState();
        const pm = ekPassedMap();
        const mockBest = ks.mockBest || {};
        const gradeData = ['5', '4', '3'].map(g => {
          const vocabTotal = (typeof p16AllVocabFlat === 'function') ? p16AllVocabFlat(g).length : 300;
          const doneMap = g === '3' ? (ks.g3VocabDone || {}) : (g === '4' ? (ks.g4VocabDone || {}) : (ks.g5VocabDone || {}));
          const vocabDone = Object.keys(doneMap).length;
          const vocabPct = vocabTotal ? Math.round((vocabDone / vocabTotal) * 100) : 0;
          const pillars = [
            { label: '短文4択 満点', ok: !!pm[`${g}_vocab`], action: () => { app.ekGrade = g; showView('viewEiken'); app.renderEikenMenu(); startEikenPart('vocab'); } },
            { label: g === '3' ? '長文読解 満点' : '語順整序 満点', ok: !!pm[`${g}_${g === '3' ? 'reading' : 'order'}`], action: () => { app.ekGrade = g; showView('viewEiken'); app.renderEikenMenu(); startEikenPart(g === '3' ? 'reading' : 'order'); } },
            { label: 'リスニング 満点', ok: !!pm[`${g}_listening`], action: () => { app.ekGrade = g; showView('viewEiken'); app.renderEikenMenu(); startEikenPart('listening'); } },
            { label: '模試80点以上', ok: !!(mockBest[g] && mockBest[g].score >= 80), action: () => { app.ekGrade = g; showView('viewEiken'); app.renderEikenMenu(); app.startEikenOfficialFullMock(g); } },
            { label: g === '3' ? `二次面接合格(${ks.ivBestScore || 0}/33)` : `単語80%(${vocabPct}%)`, ok: g === '3' ? ((ks.ivBestScore || 0) >= 19) : (vocabPct >= 80), action: () => { if (g === '3') { app.ekGrade = '3'; showView('viewEiken'); app.startEikenWritingInterview('3'); } else { showView('viewG5Talk'); } } }
          ];
          const doneCnt = pillars.filter(p => p.ok).length;
          const nextTodo = pillars.find(p => !p.ok);
          return { g, pillars, doneCnt, pct: Math.round((doneCnt / pillars.length) * 100), nextTodo };
        });

        const allCleared = gradeData.every(x => x.pct === 100);
        const board = el('details', { id: 'p39MasteryBoard', class: 'p39-mastery-box', style: 'margin-top:10px;' },
          el('summary', { style: 'cursor:pointer;font-weight:900;font-size:0.88rem;color:#3730a3;' }, '👑 英検5級〜3級・5項目チェック詳細を見る'),
          el('div', { class: 'sub', style: 'font-size:0.74rem;margin:6px 0 8px;' }, '※各級の5項目（短文・長文/語順・リスニング・模試・面接/単語）のクリア数です。全体の進捗%とは別の目安です。'),
          ...gradeData.map(gd => el('div', { class: 'p39-grade-row' },
            el('div', { class: 'between', style: 'flex-wrap:wrap;gap:6px;' },
              el('strong', { style: 'font-size:0.86rem;' }, `🎯 英検${gd.g}級：${gd.doneCnt}/5項目クリア`),
              gd.nextTodo ? el('button', {
                type: 'button', class: 'btn xs soft',
                onclick: () => { sfx.tap(); gd.nextTodo.action(); }
              }, `▶ ${gd.g}級の次を埋める：${gd.nextTodo.label}`) : el('span', { style: 'font-size:0.78rem;font-weight:900;color:#15803d;' }, '👑 5項目クリア済み！')
            ),
            el('div', { class: 'p39-pillar-list' },
              ...gd.pillars.map(p => el('span', { class: 'p39-pillar' + (p.ok ? ' ok' : '') }, (p.ok ? '✅ ' : '⬜ ') + p.label))
            )
          ))
        );
        const container = view.querySelector('.card') || view.querySelector('.panel') || view;
        const bottomBar = $('p230GrowthBottomBar');
        if (bottomBar && bottomBar.parentNode === container) container.insertBefore(board, bottomBar);
        else container.appendChild(board);
      });


    // =========================================================================
    // PHASE 40: MULTI-ACCENT ENGLISH VOICE ENGINE (US / UK / AU / RANDOM)
    // =========================================================================
    const P40_ACCENTS = [
      { id: 'US', lang: 'en-US', label: '🇺🇸 US' },
      { id: 'UK', lang: 'en-GB', label: '🇬🇧 UK' },
      { id: 'AU', lang: 'en-AU', label: '🇦🇺 AU' },
      { id: 'MIX', lang: 'MIX', label: '🌍 MIX' }
    ];

    function p40GetAccentPref() {
      const ks = kmState();
      return ks.accentPref || 'US';
    }

    function p40SetAccentPref(id) {
      const ks = kmState();
      ks.accentPref = id;
      saveData();
    }

    function p40ResolveLangAndVoice() {
      const pref = p40GetAccentPref();
      const targetLang = pref === 'MIX'
        ? ['en-US', 'en-GB', 'en-AU'][Math.floor(Math.random() * 3)]
        : (pref === 'UK' ? 'en-GB' : (pref === 'AU' ? 'en-AU' : 'en-US'));
      let chosen = null;
      try {
        if ('speechSynthesis' in window) {
          const vs = window.speechSynthesis.getVoices() || [];
          const exact = vs.filter(v => v.lang && v.lang.toLowerCase().startsWith(targetLang.toLowerCase()));
          if (exact.length) chosen = exact[0];
          else {
            const anyEn = vs.filter(v => /^en/i.test(v.lang || ''));
            if (anyEn.length) chosen = anyEn[0];
          }
        }
      } catch (_) {}
      return { lang: chosen ? chosen.lang : targetLang, voice: chosen };
    }

    // Upgrade pickEnVoice & flSpeakRate to respect accent selector
    app.wrapFn('pickEnVoice', (_origPickEnVoiceP40) => function() {
        const pref = p40GetAccentPref();
        if (pref === 'US') return _origPickEnVoiceP40.apply(this, arguments);
        const r = p40ResolveLangAndVoice();
        return r.voice || _origPickEnVoiceP40.apply(this, arguments);
      });

    app.wrapFn('flSpeakRate', () => function(text, rate) {
        if (!text) return;
        try {
          if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const r = p40ResolveLangAndVoice();
            const parts = buildProsodyParts(text, rate || 1.0, 1.0);
            parts.forEach((p) => {
              const u = new SpeechSynthesisUtterance(p.text);
              u.lang = r.lang;
              if (r.voice) u.voice = r.voice;
              u.rate = p.rate;
              u.pitch = p.pitch;
              window.speechSynthesis.speak(u);
            });
          }
        } catch (_) {}
      });

    function p40BuildAccentSelector(onChange) {
      const cur = p40GetAccentPref();
      const bar = el('span', { class: 'p40-accent-bar', title: '英語音声のアクセント（アメリカ・イギリス・オーストラリア・ランダム）を切替' });
      P40_ACCENTS.forEach(a => {
        bar.appendChild(el('button', {
          type: 'button',
          class: 'p40-accent-btn' + (cur === a.id ? ' active' : ''),
          onclick: () => {
            p40SetAccentPref(a.id);
            sfx.tap();
            bar.querySelectorAll('.p40-accent-btn').forEach((b, i) => b.classList.toggle('active', P40_ACCENTS[i].id === a.id));
            if (typeof onChange === 'function') onChange(a.id);
          }
        }, a.label));
      });
      return bar;
    }

    // Mount accent selector into Listening exam bar & Fluency Dojo
    app.wrapFn('loadEikenQuestion', (_origLoadEkP40) => function() {
        _origLoadEkP40.apply(this, arguments);
        const lisBar = $('p33LisBar');
        if (lisBar && !lisBar.querySelector('.p40-accent-bar')) {
          lisBar.appendChild(p40BuildAccentSelector());
        }
      });

    app.wrapFn('renderFluencyDojo', (_origFlP40) => function() {
        _origFlP40.apply(this, arguments);
        const badge = $('flProgBadge');
        if (badge && badge.parentNode && !$('p40FlAccentWrap')) {
          const wrap = el('span', { id: 'p40FlAccentWrap', style: 'margin-left:6px;' }, p40BuildAccentSelector());
          badge.parentNode.appendChild(wrap);
        }
      });

    // =========================================================================
    // PHASE 41: GRADE 3 WRITING 16 PROMPTS + OFFICIAL 16-PT 4-CRITERIA RUBRIC
    // =========================================================================
    const P41_EXTRA_WRITING = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P41_EXTRA_WRITING) || [];
    const P60_EXTRA_WRITING = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P60_EXTRA_WRITING) || [];

    try {
      if (app.EIKEN_EXAM_DATA['3'] && Array.isArray(app.EIKEN_EXAM_DATA['3'].writing)) {
        const seenW = new Set(app.EIKEN_EXAM_DATA['3'].writing.map(x => x.id));
        [...P41_EXTRA_WRITING, ...P60_EXTRA_WRITING].forEach(w => {
          if (!seenW.has(w.id)) { seenW.add(w.id); app.EIKEN_EXAM_DATA['3'].writing.push(w); }
        });
      }
      const g3m = window.EIGO_FLOW_G3_MASTER;
      if (g3m && app.EIKEN_EXAM_DATA['3']) {
        const d3m = app.EIKEN_EXAM_DATA['3'];
        const mergeById = (dst, src) => {
          if (!Array.isArray(dst) || !Array.isArray(src)) return;
          const seen = new Set(dst.map(x => x.id));
          src.forEach(item => { if (item && item.id && !seen.has(item.id)) { seen.add(item.id); dst.push(item); } });
        };
        mergeById(d3m.vocab, g3m.vocab);
        mergeById(d3m.reading, g3m.reading);
        mergeById(d3m.listening, g3m.listening);
        d3m.carelessDrill = Array.isArray(g3m.carelessDrill) ? g3m.carelessDrill : [];
      }
      const g3u = window.EIGO_FLOW_G3_ULTIMATE;
      if (g3u) {
        const mergeByIdU = (dst, src) => {
          if (!Array.isArray(dst) || !Array.isArray(src)) return;
          const seen = new Set(dst.map(x => x.id));
          src.forEach(item => { if (item && item.id && !seen.has(item.id)) { seen.add(item.id); dst.push(item); } });
        };
        if (app.EIKEN_EXAM_DATA['3']) {
          mergeByIdU(app.EIKEN_EXAM_DATA['3'].order, g3u.g3Order);
          if (Array.isArray(app.EIKEN_EXAM_DATA['3'].interviewCards) && Array.isArray(g3u.g3InterviewCards)) {
            g3u.g3InterviewCards.forEach(card => {
              if (card && card.shortTitle && !app.EIKEN_EXAM_DATA['3'].interviewCards.some(x => x.shortTitle === card.shortTitle)) {
                app.EIKEN_EXAM_DATA['3'].interviewCards.push(card);
              }
            });
          }
        }
        if (app.EIKEN_EXAM_DATA['4']) {
          mergeByIdU(app.EIKEN_EXAM_DATA['4'].vocab, g3u.g4Vocab);
          mergeByIdU(app.EIKEN_EXAM_DATA['4'].order, g3u.g4Order);
        }
      }
      const g54 = window.EIGO_FLOW_G54_FOUNDATION;
      if (g54) {
        const mergeByIdF = (dst, src) => {
          if (!Array.isArray(dst) || !Array.isArray(src)) return;
          const seen = new Set(dst.map(x => x.id));
          src.forEach(item => { if (item && item.id && !seen.has(item.id)) { seen.add(item.id); dst.push(item); } });
        };
        if (app.EIKEN_EXAM_DATA['4']) {
          mergeByIdF(app.EIKEN_EXAM_DATA['4'].reading, g54.g4Reading);
          mergeByIdF(app.EIKEN_EXAM_DATA['4'].listening, g54.g4Listening);
        }
        if (app.EIKEN_EXAM_DATA['5']) {
          mergeByIdF(app.EIKEN_EXAM_DATA['5'].vocab, g54.g5Vocab);
          mergeByIdF(app.EIKEN_EXAM_DATA['5'].reading, g54.g5Reading);
          mergeByIdF(app.EIKEN_EXAM_DATA['5'].order, g54.g5Order);
          mergeByIdF(app.EIKEN_EXAM_DATA['5'].listening, g54.g5Listening);
        }
      }
    } catch (_) {}

    function p41ScoreOfficial16(txt, isEmail, itemOpt) {
      const clean = String(txt || '').trim();
      const words = clean.match(/[A-Za-z0-9]+(?:'[A-Za-z]+)?/g) || [];
      const wc = words.length;
      const low = clean.toLowerCase();
      const sents = clean.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 2);
      const normWords = words.map(w => w.toLowerCase().replace(/[^a-z']/g, '')).filter(Boolean);
      const uniq = new Set(normWords);
      const p32 = (typeof p32AnalyzeWriting === 'function') ? p32AnalyzeWriting(clean) : { issues: [] };
      const hasLowerI = /(^|\s)i(\s|'|[.!?]|$)/.test(clean);

      // Topic Relevance check (prevents off-topic text from getting full Content marks)
      const stopWords = new Set(['that','this','with','from','have','will','would','should','could','what','which','where','when','about','your','they','them','their','there','these','those','been','were','does','make','many','more','some','very','much','into','than','then','also','just','like','good','best','think','email','reply','write','question','reasons','words','please','hello','thank','friend','answer']);
      let promptSource = '';
      if (itemOpt) {
        promptSource = [itemOpt.q, itemOpt.prompt, itemOpt.emailBody].filter(Boolean).join(' ');
      } else {
        const qBox = document.querySelector('#ekPlayBody .ek-q-box');
        if (qBox) promptSource = qBox.textContent || '';
      }
      const promptTokens = new Set(
        (promptSource.toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !stopWords.has(w))
      );
      let topicHits = 0;
      if (promptTokens.size > 0) {
        uniq.forEach(w => {
          if (promptTokens.has(w)) topicHits++;
          else {
            // stem prefix match (e.g., study/studying, book/books)
            for (const pt of promptTokens) {
              if (w.length >= 4 && pt.length >= 4 && (w.startsWith(pt.slice(0, 4)) || pt.startsWith(w.slice(0, 4)))) {
                topicHits++;
                break;
              }
            }
          }
        });
      }
      const offTopic = promptTokens.size >= 3 && topicHits === 0;

      // Anti-copy-paste duplicate sentence detection
      const normSents = sents.map(s => s.toLowerCase().replace(/[^a-z\s]/g, '').trim());
      const hasDupSent = normSents.length >= 2 && new Set(normSents).size < normSents.length;

      // Basic Subject+Verb check across sentences
      const verbRe = /\b(am|is|are|was|were|be|have|has|had|do|does|did|will|can|could|should|would|may|might|must|think|like|love|want|need|go|went|make|made|get|got|use|used|play|study|read|eat|visit|enjoy|help|learn|know|feel|live|work|see|watch|buy|give|take|keep|find|try|hope|agree|believe|prefer|recommend|spend|save|protect|improve|talk|speak|meet|join|start|finish)\b|[a-z]{3,}(ed|ing)\b/i;
      const validSvSents = sents.filter(s => verbRe.test(s)).length;
      const weakSv = sents.length > 0 && validSvSents < Math.ceil(sents.length * 0.6);

      // Phase 65: Strict official word-count band (E-mail body 15-25w / Opinion 25-35w)
      const wcMeta = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateWritingWordCount === 'function')
        ? window.EigoFlowGrading.evaluateWritingWordCount(clean, isEmail)
        : { countForEval: wc, min: isEmail ? 15 : 25, max: isEmail ? 25 : 35, hardMax: isEmail ? 28 : 40, status: 'ok', hasPrintedGreeting: false, hasPrintedSignoff: false };
      const effWc = wcMeta.countForEval;

      // 1. Content (0-4)
      let content = 1;
      if (isEmail) {
        if (effWc >= 15 && sents.length >= 2) content = 4;
        else if (effWc >= 10) content = 3;
        else if (effWc >= 5) content = 2;
      } else {
        if (effWc >= 25 && sents.length >= 3) content = 4;
        else if (effWc >= 18) content = 3;
        else if (effWc >= 10) content = 2;
      }
      if (wcMeta.status === 'over') content = Math.min(content, 3);
      if (offTopic) content = Math.min(content, 2);
      if (hasDupSent) content = Math.max(1, content - 1);

      // 2. Structure (0-4)
      const hasFirstMarker = /\bfirst\b/i.test(clean);
      const hasSecondMarker = /\bsecond\b/i.test(clean);
      const connHits = isEmail
        ? (['thank', 'because', 'also', 'see you', 'soon', 'hope', '?', '!'].filter(k => low.includes(k)).length + (sents.length >= 2 ? 1 : 0))
        : (['first', 'second', 'because', 'also', 'reason', 'for these reasons', 'think', 'example'].filter(k => low.includes(k)).length);
      let structure = (!isEmail && hasFirstMarker && hasSecondMarker && sents.length >= 3)
        ? 4
        : (connHits >= 3 ? 4 : (connHits >= 2 ? 3 : (connHits >= 1 ? 2 : 1)));
      if (hasDupSent) structure = Math.max(1, structure - 1);

      // 3. Vocabulary (0-4)
      const diversity = wc > 0 ? uniq.size / wc : 0;
      const alphaRatio = wc > 0 ? normWords.length / wc : 0;
      let vocab = (uniq.size >= 14 && diversity >= 0.55) ? 4 : (uniq.size >= 10 ? 3 : (uniq.size >= 6 ? 2 : 1));
      if (alphaRatio < 0.7 || hasDupSent) vocab = Math.max(1, vocab - 1);

      // Phase 60: E-mail 2-question coverage & mid-sentence capitalization check
      const missedEmailQs = (isEmail && itemOpt && Array.isArray(itemOpt.qChecks))
        ? itemOpt.qChecks.filter(qc => !qc.keys.some(k => low.includes(k)))
        : [];
      if (missedEmailQs.length > 0) content = Math.min(content, missedEmailQs.length >= 2 ? 2 : 3);
      const emailQMarks = isEmail ? (clean.match(/\?/g) || []).length : 2;
      if (isEmail && emailQMarks < 2) {
        content = Math.min(content, emailQMarks === 0 ? 2 : 3);
      }
      const hasMidLower = /[.!?]\s+[a-z]/.test(clean);
      const localPrec = (typeof runLocalPrecisionCheck === 'function') ? runLocalPrecisionCheck(clean) : [];

      const trapRes68 = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateWritingGrammarTraps === 'function')
        ? window.EigoFlowGrading.evaluateWritingGrammarTraps(clean)
        : { issues: [], trapCount: 0 };

      // 4. Grammar (0-4)
      let grammar = 4;
      if (hasLowerI) grammar--;
      if (hasMidLower) grammar = Math.max(1, grammar - 1);
      if (p32.issues.length > 0 || localPrec.length > 0) grammar = Math.max(1, grammar - 1);
      if (trapRes68.trapCount > 0) grammar = Math.max(1, grammar - 1);
      if (trapRes68.trapCount >= 2) grammar = Math.max(1, grammar - 1);
      if (clean && (!/^[A-Z]/.test(clean) || (!isEmail && !/[.!?]$/.test(clean)) || (isEmail && !/[.!?,]$/.test(clean)))) grammar = Math.max(1, grammar - 1);
      const p448Errs = [];
      if (/\blike\s+travel\b/i.test(clean)) p448Errs.push('⚠️ "like travel" は "like traveling" または "like to travel" にしよう！');
      if (/\bsee\s+new\s+place\b(?!s)/i.test(clean)) p448Errs.push('⚠️ "new place" は "new places" または "a new place" にしよう！');
      if (p448Errs.length) grammar = Math.max(1, grammar - p448Errs.length);
      if (weakSv) grammar = Math.max(1, grammar - 1);
      if (wc < 5) grammar = 1;

      const total = content + structure + vocab + grammar;
      const advice = [];
      if (offTopic) advice.push('⚠️ お題のキーワードに触れていません！質問に直接答える単語を本文に入れよう。');
      if (missedEmailQs.length > 0) advice.push('⚠️ メールの2つの質問のうち「' + missedEmailQs.map(x => x.label).join('・') + '」への回答が抜けている可能性があります！');
      if (isEmail && emailQMarks < 2) {
        advice.push(emailQMarks === 0
          ? '⚠️ 相手への逆質問（?）が0個です！下線部について質問文（?）を2つ入れよう。'
          : '⚠️ 相手への逆質問（?）が1個です！もう1つ質問文（?）を足そう。');
      }
      if (hasMidLower) advice.push('⚠️ 2文目以降の文頭が小文字です！ピリオドの後は必ず大文字で始めよう。');
      if (hasDupSent) advice.push('⚠️ 同じ文の繰り返しがあります。別の理由や表現に言い換えよう！');
      if (wcMeta.status === 'over') advice.push(`⚠️ 語数オーバー（${isEmail ? '本文' : ''}${effWc}語）：本番目安の${wcMeta.min}〜${wcMeta.max}語以内に簡潔にまとめよう！`);
      if (isEmail && (wcMeta.hasPrintedGreeting || wcMeta.hasPrintedSignoff)) advice.push('💡 Hi/Best wishesは本番解答用紙に印刷済のため、本文だけで15〜25語数える習慣をつけよう！');
      if (content < 4 && !offTopic && wcMeta.status !== 'over') advice.push(isEmail ? '2つの質問すべてに1文ずつ答えて本文15〜25語にしよう！' : '意見＋理由2つで25〜35語を目指そう！');
      if (structure < 4) {
        if (isEmail) {
          advice.push('Thank you for your e-mail. や Also, / See you soon! を入れて自然な返信構成にしよう！');
        } else if (!hasFirstMarker || !hasSecondMarker) {
          advice.push('First, 〜 / Second, 〜 を入れると構成が満点に！');
        } else {
          advice.push('主張→理由1→理由2の3文構成を意識すると構成が満点に！');
        }
      }
      if (vocab < 4) advice.push('同じ単語の繰り返しを減らし、useful / exciting / enjoy などを混ぜよう！');
      if (weakSv) advice.push('主語＋動詞（I think / It is / We can 等）の文の形を各文にしっかり入れよう！');
      if (p448Errs.length > 0) advice.push(...p448Errs);
      if (trapRes68.issues.length > 0) advice.push(...trapRes68.issues.slice(0, 2));
      const hasCapOrPunctErr = hasLowerI || hasMidLower || (clean && (!/^[A-Z]/.test(clean) || (!isEmail && !/[.!?]$/.test(clean)) || (isEmail && !/[.!?,]$/.test(clean))));
      if (grammar < 4 && !weakSv) {
        const gTip = p32.issues[0]
          || localPrec[0]
          || (hasLowerI ? '一人称の I は必ず大文字にしよう！' : (hasCapOrPunctErr ? '文頭の大文字と文末のピリオドを確認しよう！' : (trapRes68.issues.length ? '' : '動詞の形（三単現の -s や時制）とスペルを確認しよう！')));
        if (gTip) advice.push(gTip);
      }
      const topicKeywords = Array.from(promptTokens).slice(0, 4);
      if (wc < 5 || /\.{2,}|…/.test(clean)) {
        return {
          content: 1, structure: 1, vocab: 1, grammar: 1, total: 4,
          offTopic, topicKeywords, effWc, minWords: wcMeta.min,
          advice: ['⚠️ 英文が未完成または短すぎます。「...」を埋め、英語の文を書いてから採点しよう！']
        };
      }
      if (!advice.length) advice.push('💯 英検3級公式4観点すべて満点基準クリア（お題適合・文構造もOK）！本番でも自信を持って書けます！');
      return { content, structure, vocab, grammar, total, advice, offTopic, topicKeywords, effWc, minWords: wcMeta.min };
    }

    app.wrapFn('startEikenWritingInterview', (_origStartWIP41) => function(grade) {
        _origStartWIP41.apply(this, arguments);
        const mountRubric = () => {
          const body = $('ekPlayBody');
          if (!body || $('p41RubricBtn')) return;
          const ta = body.querySelector('textarea');
          if (!ta) return;
          // #168 Step 3: First-time writing compact 3-step template guide (non-blocking, output-first)
          const ks168 = typeof kmState === 'function' ? kmState() : {};
          const isFirstWriter168 = !(ks168 && ((ks168.writingDrafts && Object.keys(ks168.writingDrafts).length > 0) || Number(ks168.writingBestScore || 0) > 0));
          if (isFirstWriter168 && !$('p168FirstWritingGuide')) {
            const isEmail168 = window._p60CurrentWritingItem
              ? window._p60CurrentWritingItem.type === 'email'
              : (body.textContent.includes('E-MAIL') || body.textContent.includes('メール'));
            const guide168 = el('div', {
              id: 'p168FirstWritingGuide',
              style: 'margin:6px 0;padding:8px 10px;border-radius:10px;background:#f5f3ff;border:1px solid #c4b5fd;color:#4c1d95;font-size:0.78rem;font-weight:800;line-height:1.45;'
            }, isEmail168
              ? '✉️ はじめてのEメール（3ステップの型）：① あいさつ＋返答 → ② 相手の2つの質問に答える → ③ 結びのひと言（15〜25語目安）'
              : '✍️ はじめての英作文（3ステップの型）：① I think ...（立場）→ ② First, ...（理由1）→ ③ Second, ...（理由2）の3文で25〜35語を目指そう！');
            if (ta.parentNode) ta.parentNode.insertBefore(guide168, ta);
          }
          const out = el('div', { id: 'p41RubricOut', class: 'p41-rubric-box', hidden: true });
          const btn = el('button', {
            id: 'p41RubricBtn', type: 'button', class: 'btn sm soft', style: 'margin-top:6px;',
            onclick: () => {
              const txt = ta.value.trim();
              if (window.EigoFlowGrading && typeof window.EigoFlowGrading.validateWritingInput === 'function') {
                const v = window.EigoFlowGrading.validateWritingInput(txt);
                if (!v.ok) { toast(v.message); return; }
              } else if (!txt) { toast('先に英文を書いてみよう！'); return; }
              const isEmail = window._p60CurrentWritingItem
                ? window._p60CurrentWritingItem.type === 'email'
                : (body.textContent.includes('E-MAIL') || body.textContent.includes('メール'));
              const sc = p41ScoreOfficial16(txt, isEmail, window._p60CurrentWritingItem || null);
              const zkai = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateWritingZkaiChecklist === 'function')
                ? window.EigoFlowGrading.evaluateWritingZkaiChecklist(txt, isEmail, window._p60CurrentWritingItem || null)
                : null;
              const minW309 = Number(sc.minWords) || (isEmail ? 15 : 25);
              const effW309 = Number(sc.effWc) || (txt ? txt.split(/\s+/).length : 0);
              const isTooShort309 = effW309 < minW309;
              const zkaiTopicNg = !!(zkai && Array.isArray(zkai.checks) && zkai.checks.some(c => (c.id === 'topic' || c.id === 'email_q') && !c.ok));
              const isOffTopic309 = !!sc.offTopic || zkaiTopicNg;
              const kwList309 = (Array.isArray(sc.topicKeywords) && sc.topicKeywords.length) ? sc.topicKeywords.slice(0, 3).join(' / ') : 'お題のキーワード';
              const headNode309 = isTooShort309
                ? el('div', { class: 'p309-writing-warn-head' },
                    el('strong', { style: 'color:#b45309;font-size:0.94rem;display:block;' }, `⚠️ まず${minW309}語まで書こう（いま${effW309}語）`),
                    el('div', { style: 'font-size:0.78rem;color:#64748b;margin-top:2px;' }, `参考スコア：${sc.total} / 16点（語数不足・目安${minW309}語未満のため参考表示）`)
                  )
                : (isOffTopic309
                    ? el('div', { class: 'p309-writing-warn-head' },
                        el('strong', { style: 'color:#b91c1c;font-size:0.94rem;display:block;' }, `⚠️ お題に合っていません。まずお題の言葉（${kwList309}）を使って書き直そう`)
                      )
                    : el('strong', { style: 'color:#166534;font-size:0.9rem;' }, `🏆 英検3級 公式4観点スコア：${sc.total} / 16点（${sc.total >= 14 ? '満点圏💯' : (sc.total >= 11 ? '合格圏🎉' : 'あと少し🔥')}）`));
              out.hidden = false;
              if (isOffTopic309) {
                if (typeof document !== 'undefined' && (document.getElementById('p136CoachBox') || document.getElementById('p136CoachResultBox'))) {
                  out.hidden = true;
                  out.replaceChildren();
                } else {
                  out.replaceChildren(headNode309);
                }
              } else {
              out.replaceChildren(
                headNode309,
                el('div', { class: 'p41-rubric-grid' },
                  el('div', { class: 'p41-rubric-cell' }, el('span', null, '内容'), el('strong', null, `${sc.content}/4`)),
                  el('div', { class: 'p41-rubric-cell' }, el('span', null, '構成'), el('strong', null, `${sc.structure}/4`)),
                  el('div', { class: 'p41-rubric-cell' }, el('span', null, '語彙'), el('strong', null, `${sc.vocab}/4`)),
                  el('div', { class: 'p41-rubric-cell' }, el('span', null, '文法'), el('strong', null, `${sc.grammar}/4`))
                ),
                el('div', { style: 'font-size:0.78rem;color:#334155;word-break:break-word;' }, '💡 満点アドバイス：' + sc.advice.join(' ／ ')),
                zkai ? el('div', { style: 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;word-break:break-word;' },
                  el('div', { style: 'font-size:0.76rem;font-weight:900;color:#1e293b;margin-bottom:4px;' },
                    `📋 減点ゼロ5項目チェック（${zkai.passedCount}/${zkai.totalChecks}）`
                  ),
                  el('div', { style: 'display:flex;flex-wrap:wrap;gap:4px;' },
                    ...zkai.checks.map(c => el('span', {
                      style: `font-size:0.72rem;padding:2px 7px;border-radius:999px;font-weight:700;max-width:100%;word-break:break-word;background:${c.ok ? '#dcfce7' : '#fef3c7'};color:${c.ok ? '#166534' : '#92400e'};`
                    }, `${c.ok ? '✅' : '⬜'} ${c.label}`))
                  ),
                  (zkai.paraphraseTips && zkai.paraphraseTips.length > 0)
                    ? el('div', { style: 'margin-top:6px;font-size:0.75rem;color:#4338ca;font-weight:700;word-break:break-word;' },
                        '💎 言い換え（パラフレーズ）提案：' + zkai.paraphraseTips.join(' ｜ ')
                      )
                    : null
                ) : null
              );
              }
              const fbAct309 = body.querySelector('.p250-writing-fb-actions');
              if (fbAct309 && out.parentNode) {
                if (out.nextSibling) out.parentNode.insertBefore(fbAct309, out.nextSibling);
                else out.parentNode.appendChild(fbAct309);
              }
              if (isTooShort309 || isOffTopic309) sfx.nudge(); else sfx.ok();
            }
          }, '🏆 公式16点満点（4観点）オフライン精密採点');
          const paperItems = [
            '語数が目安の範囲内に収まっている',
            '質問すべてに正面から答えている（Eメールは2つの質問の両方）',
            '文頭の1文字目と一人称の I がすべて大文字になっている',
            '三単現の -s・複数形の -s・冠詞 a / an のミスがない',
            '過去・現在・未来の時制が文脈どおりに統一されている',
            '文末のピリオド / ? 忘れやスペルミスがない'
          ];
          const paperStatus = el('div', { class: 'p68-paper-status' }, '0 / 6 確認済み（紙に書いた答案も見直そう）');
          const paperCheckboxes = [];
          const syncPaperStatus = () => {
            const cnt = paperCheckboxes.filter(c => c.checked).length;
            paperStatus.classList.toggle('done', cnt === paperItems.length);
            if (cnt === paperItems.length) {
              paperStatus.textContent = '💯 6 / 6 完了！0ミス防波堤クリア！本番満点レベル！';
              sfx.ok();
            } else {
              paperStatus.textContent = `${cnt} / ${paperItems.length} 確認済み（あと${paperItems.length - cnt}項目チェックしよう）`;
            }
          };
          const p68PaperBox = el('details', { id: 'p68PaperCheck', class: 'p68-paper-check' },
            el('summary', null, '📝 手書き過去問 30秒0ミス点検（本番紙テスト用チェック）'),
            el('div', { class: 'p68-paper-list' },
              ...paperItems.map(labelTxt => {
                const cb = el('input', { type: 'checkbox', onchange: syncPaperStatus });
                paperCheckboxes.push(cb);
                return el('label', { class: 'p68-paper-item' }, cb, el('span', null, labelTxt));
              })
            ),
            paperStatus
          );
          ta.parentNode.append(btn, out, p68PaperBox);
        };
        setTimeout(mountRubric, 50);
        const body = $('ekPlayBody');
        if (body && !body._p41Obs) {
          body._p41Obs = new MutationObserver(() => setTimeout(mountRubric, 25));
          body._p41Obs.observe(body, { childList: true });
        }
      });

    // =========================================================================
    // PHASE 42: 10-Q 0.5s TIME ATTACK + INTERVIEW PARDON/SILENCE + HOME POLISH
    // =========================================================================
    function p42StartFlashTimeAttack() {
      const existing = $('p42TaModal');
      if (existing) existing.remove();
      const pool = app.FL_FLASH_ITEMS.slice().sort(() => Math.random() - 0.5).slice(0, 10);
      let idx = 0;
      let times = [];
      let qStart = 0;
      let revealed = false;

      const backdrop = el('div', { id: 'p42TaModal', class: 'p35-modal-backdrop' });
      const card = el('div', { class: 'p35-modal-card' });
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);

      const close = () => {
        backdrop.remove();
        if (typeof app.renderGrade3SprintCard === 'function') app.renderGrade3SprintCard();
      };

      const render = () => {
        card.replaceChildren();
        if (idx >= pool.length) {
          const avgMs = Math.round(times.reduce((a, b) => a + b, 0) / Math.max(1, times.length));
          const avgSec = (avgMs / 1000).toFixed(2);
          const rank = avgMs <= 500 ? '👑 Sランク（0.5秒以内・ネイティブ英語脳！）'
            : (avgMs <= 1000 ? '🔥 Aランク（1.0秒以内・超高速！）'
            : (avgMs <= 2000 ? '👍 Bランク（2.0秒以内・あと少しで英語脳！）' : '💪 Cランク（毎日挑戦して0.5秒を目指そう！）'));
          try {
            const ks = kmState();
            if (!ks.flashBestAvgMs || avgMs < ks.flashBestAvgMs) {
              ks.flashBestAvgMs = avgMs;
            }
            const today = getLocalDateStr(new Date());
            if (!ks.dailyHistory) ks.dailyHistory = {};
            ks.dailyHistory[today] = (ks.dailyHistory[today] || 0) + 10;
            saveData();
          } catch (_) {}
          sfx.ok();
          card.append(
            el('div', { style: 'text-align:center;padding:10px 0;' },
              el('div', { style: 'font-size:2.4rem;' }, avgMs <= 500 ? '👑' : '⚡'),
              el('h3', { style: 'margin:4px 0;' }, '10問連続 0.5秒タイムアタック結果'),
              el('div', { style: 'font-size:1.5rem;font-weight:900;color:#b45309;margin:6px 0;' }, `平均 ${avgSec} 秒 / 問`),
              el('div', { style: 'font-weight:900;color:#0f766e;margin-bottom:12px;' }, rank),
              el('div', { style: 'display:flex;flex-direction:column;gap:8px;width:100%;' },
                el('button', {
                  type: 'button', class: 'btn primary', style: 'width:100%;min-height:48px;font-weight:900;',
                  onclick: () => {
                    sfx.tap();
                    close();
                    if (typeof window.p116RunNextPrint === 'function') window.p116RunNextPrint();
                    else if (typeof showView === 'function') showView('viewHome');
                  }
                }, '▶ 次のおすすめへ進む'),
                el('button', { type: 'button', class: 'btn soft', style: 'width:100%;min-height:44px;', onclick: () => { close(); p42StartFlashTimeAttack(); } }, '🔥 もう1回挑戦'),
                el('button', { type: 'button', class: 'btn soft', style: 'width:100%;min-height:44px;', onclick: () => { sfx.tap(); close(); if (typeof showView === 'function') showView('viewHome'); } }, '🏠 ホームへ戻る')
              )
            )
          );
          return;
        }

        const it = pool[idx];
        revealed = false;
        qStart = Date.now();
        const prog = el('div', { class: 'p35-prog' }, ...pool.map((_, i) => el('span', { class: i < idx ? 'done' : (i === idx ? 'cur' : '') })));
        const ansBox = el('div', { hidden: true, style: 'background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:10px;margin:8px 0;font-weight:900;color:#166534;' }, `💬 ${it.en}`);
        const timeBadge = el('div', { style: 'font-size:0.84rem;font-weight:900;color:#b45309;min-height:20px;' });
        const nextBtn = el('button', {
          type: 'button', class: 'btn primary', hidden: true, style: 'width:100%;margin-top:8px;',
          onclick: () => { idx++; sfx.tap(); render(); }
        }, idx === pool.length - 1 ? '🏆 検定結果を見る' : '次の問題へ →');

        card.append(
          el('div', { class: 'between' },
            el('strong', { style: 'color:#b45309;' }, `⚡ 0.5秒英語脳タイムアタック (${idx + 1}/10)`),
            el('button', { type: 'button', class: 'btn xs', onclick: close }, '✕')
          ),
          prog,
          el('div', { style: 'font-size:1.18rem;font-weight:900;margin:10px 0;color:#0f172a;' }, `🗣️ 「${it.ja}」`),
          el('button', {
            type: 'button', class: 'btn primary', style: 'width:100%;background:linear-gradient(135deg,#f59e0b,#ea580c);border:none;',
            onclick: () => {
              if (revealed) return;
              revealed = true;
              const dt = Math.max(50, Date.now() - qStart);
              times.push(dt);
              ansBox.hidden = false;
              timeBadge.textContent = `⏱ 反応タイム：${(dt / 1000).toFixed(2)}秒 ${dt <= 500 ? '🔥 0.5秒突破！' : ''}`;
              app.flSpeakRate(it.en, 1.1);
              sfx.ok();
              nextBtn.hidden = false;
            }
          }, '⚡ 英語で言えた！ストップ＆答え確認'),
          ansBox, timeBadge, nextBtn
        );
      };

      render();
    }

    // Mount 10-Q Time Attack banner in Fluency 'flash' tab
    app.wrapFn('renderFluencyDojo', (_origFlP42) => function() {
        _origFlP42.apply(this, arguments);
        const body = $('flBody');
        if (!body || app.flTab !== 'flash' || $('p42TaBanner')) return;
        const best = kmState().flashBestAvgMs;
        const banner = el('div', { id: 'p42TaBanner', class: 'p42-ta-banner' },
          el('div', { class: 'between', style: 'flex-wrap:wrap;gap:8px;' },
            el('div', null,
              el('strong', { style: 'color:#92400e;font-size:0.88rem;' }, '🏆 10問連続 0.5秒英語脳タイムアタック検定'),
              el('div', { class: 'sub', style: 'font-size:0.76rem;' },
                '平均0.50秒以内でSランク認定！' + (best ? ` ｜ 自己ベスト：平均 ${(best / 1000).toFixed(2)}秒` : '')
              )
            ),
            el('button', {
              type: 'button', class: 'btn xs primary', style: 'background:#d97706;border:none;',
              onclick: () => { sfx.tap(); p42StartFlashTimeAttack(); }
            }, '⚡ 10問検定スタート ▶')
          )
        );
        body.insertBefore(banner, body.firstChild);
      });

    // Upgrade Phase 38 Interview Rehearsal with "Pardon? (0-penalty repeat)" + 5-sec silence helper
    app.wrapFn('p38StartFullInterviewRehearsal', (_origP38Start) => function(ivCard) {
        _origP38Start.apply(this, arguments);
        const modal = $('p38IvModal');
        if (!modal) return;
        let silTimer = null;
        const enhanceStep = () => {
          if (silTimer) { clearTimeout(silTimer); silTimer = null; }
          const card = modal.querySelector('.p35-modal-card');
          if (!card || card.querySelector('.p42-pardon-btn')) return;
          const qBox = card.querySelector('.ek-q-box');
          if (!qBox || !card.textContent.includes('質問 Q')) return;
          const qText = qBox.textContent.replace(/^🗣️\s*面接官:\s*"?|"?$/g, '');
          const helperLine = el('div', { style: 'font-size:0.76rem;color:#b45309;font-weight:800;margin-top:6px;', hidden: true },
            '💡 5秒経過：詰まったらまず "Well, let me see..." や "I think..." で声を出そう！'
          );
          const pardonBtn = el('button', {
            type: 'button', class: 'btn xs soft p42-pardon-btn', style: 'margin-top:6px;',
            onclick: () => {
              app.flSpeakRate("Could you say that again, please?", 1.0);
              setTimeout(() => app.flSpeakRate(qText, 0.92), 1600);
              helperLine.hidden = false;
              helperLine.textContent = '⭕ ナイス聞き返し！英検3級は1回目の自然な聞き返しなら減点ゼロです！';
            }
          }, '🙋 聞き返す（Could you say that again?）');
          qBox.parentNode.insertBefore(pardonBtn, qBox.nextSibling);
          qBox.parentNode.insertBefore(helperLine, pardonBtn.nextSibling);
          silTimer = setTimeout(() => { helperLine.hidden = false; }, 5000);
        };
        const obs = new MutationObserver(() => setTimeout(enhanceStep, 20));
        obs.observe(modal, { childList: true, subtree: true });
        enhanceStep();
      });


    // =========================================================================
    // PHASE 47: 0.5s EN->EN DIALOGUE REFLEX (100 TOTAL)
    // =========================================================================
    const P47_REFLEX_ITEMS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P47_REFLEX_ITEMS) || [];
    try {
      const seenFl47 = new Set(app.FL_FLASH_ITEMS.map(x => String(x.en || '').toLowerCase().trim()));
      P47_REFLEX_ITEMS.forEach(it => {
        const k = it.en.toLowerCase().trim();
        if (!seenFl47.has(k)) { seenFl47.add(k); app.FL_FLASH_ITEMS.push(it); }
      });
    } catch (_) {}

    // =========================================================================
    // PHASE 48: ARCHITECTURE UPGRADE (Phys-KB Auto-Collapse + Opt-in AI Bridge + C1 Expansion API)
    // =========================================================================
    // 48-A: iPad Physical Keyboard Auto-Collapse (delegated to js/keyboard.js)
    if (window.EigoFlowKeyboard && typeof window.EigoFlowKeyboard.setupPhysKbAutoCollapse === 'function') {
      window.EigoFlowKeyboard.setupPhysKbAutoCollapse();
    }

    // 48-B: Opt-in Gemini AI Native Conversation Bridge (Zero-Crash Fallback to Offline Engine)
    async function p48FetchAiMarathonReply(userText, history) {
      try {
        const apiKey = typeof getGeminiKey === 'function' ? getGeminiKey() : '';
        if (!apiKey) return null;
        const histText = (history || []).slice(-6).map(h => (h.who === 'you' ? 'Learner: ' : 'Partner: ') + h.text).join('\n');
        const prompt = `You are a friendly native English conversation partner chatting with a Japanese learner (Eiken Grade 5-3 to fluency level).
Respond naturally in 2 short sentences (under 35 words total):
1. React warmly to what they said (and answer their question if they asked one!).
2. Ask ONE engaging follow-up question to keep the 15-minute conversation going.
Do not use Japanese. Output plain English only.

Conversation so far:
${histText}
Learner just said: "${userText}"`;
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        if (!res.ok) return null;
        const data = await res.json();
        const text = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text || '').trim();
        if (!text) return null;
        return {
          spoken: text,
          display: text,
          hint: '答えたあとに "Because ..." と "How about you?" を足して続けよう！',
          feedback: '✨ AIネイティブからリアルタイム返答が届きました！'
        };
      } catch (_) {
        return null;
      }
    }

    // 48-C: CEFR A1 -> C1 Seamless Grade Expansion Registry (Ready for Grade Pre-2 -> 1)
    window.RELAYTOWN_GRADE_ROADMAP = {
      '5':  { cefr: 'A1', label: '英検5級', status: 'complete', vocabTarget: 600 },
      '4':  { cefr: 'A1+', label: '英検4級', status: 'complete', vocabTarget: 1300 },
      '3':  { cefr: 'A2', label: '英検3級', status: 'complete', vocabTarget: 2000 },
      '2p': { cefr: 'A2+', label: '英検準2級', status: 'ready_for_expansion', vocabTarget: 3600 },
      '2':  { cefr: 'B1', label: '英検2級', status: 'ready_for_expansion', vocabTarget: 5100 },
      '1p': { cefr: 'B2', label: '英検準1級', status: 'ready_for_expansion', vocabTarget: 7500 },
      '1':  { cefr: 'C1', label: '英検1級', status: 'ready_for_expansion', vocabTarget: 10000 }
    };
    window.registerRelayTownGradeData = function(gradeKey, payload) {
      if (!gradeKey || !payload) return false;
      if (!app.EIKEN_EXAM_DATA[gradeKey]) {
        app.EIKEN_EXAM_DATA[gradeKey] = { vocab: [], order: [], reading: [], listening: [], writing: [], speaking: [], interview: null, interviewCards: [] };
      }
      ['vocab', 'order', 'reading', 'listening', 'writing', 'speaking', 'interviewCards'].forEach(k => {
        if (Array.isArray(payload[k])) {
          const cur = Array.isArray(app.EIKEN_EXAM_DATA[gradeKey][k]) ? app.EIKEN_EXAM_DATA[gradeKey][k] : [];
          const seen = new Set(cur.map(x => x && (x.id || x.shortTitle || x.title)));
          payload[k].forEach(it => {
            const key = it && (it.id || it.shortTitle || it.title);
            if (!key || !seen.has(key)) cur.push(it);
          });
          app.EIKEN_EXAM_DATA[gradeKey][k] = cur;
        }
      });
      if (payload.interview && typeof payload.interview === 'object' && !Array.isArray(payload.interview)) {
        app.EIKEN_EXAM_DATA[gradeKey].interview = payload.interview;
      }
      if (payload.mockSpec && typeof app.P33_OFFICIAL_MOCK_SPEC === 'object') {
        app.P33_OFFICIAL_MOCK_SPEC[gradeKey] = payload.mockSpec;
      }
      if (window.RELAYTOWN_GRADE_ROADMAP[gradeKey]) {
        window.RELAYTOWN_GRADE_ROADMAP[gradeKey].status = 'active';
      }
      return true;
    };


    // Phase 50: Grade 3 Written Exam 100-Point Sprint & Restaurant Silent Mode Card
    // Phase 66-C: Eiken Grade 3 Writing & Irregular Past-Participle Spelling 0-Miss Dojo (50 words)
    const P66_WRITING_SPELLING_50 = [
      { w: 'because', ja: 'なぜなら〜だから', hint: 'I like it ___ it is fun.', hintJa: '楽しいので私はそれが好きです。' },
      { w: 'important', ja: '重要な・大切な', hint: 'English is very ___.', hintJa: '英語はとても大切です。' },
      { w: 'different', ja: '異なった・いろいろな', hint: 'We can learn ___ cultures.', hintJa: '私たちは異なった文化を学べます。' },
      { w: 'environment', ja: '環境', hint: 'We should protect the ___.', hintJa: '私たちは環境を守るべきです。' },
      { w: 'interesting', ja: 'おもしろい・興味深い', hint: 'Reading books is ___.', hintJa: '本を読むことはおもしろいです。' },
      { w: 'favorite', ja: 'お気に入りの', hint: 'My ___ subject is science.', hintJa: '私のお気に入りの教科は理科です。' },
      { w: 'exercise', ja: '運動・運動する', hint: 'It is good ___ for us.', hintJa: 'それは私たちにとって良い運動です。' },
      { w: 'language', ja: '言語', hint: 'I want to learn a foreign ___.', hintJa: '私は外国の言語を学びたいです。' },
      { w: 'country', ja: '国', hint: 'I want to visit another ___.', hintJa: '私は別の国を訪れたいです。' },
      { w: 'foreign', ja: '外国の', hint: 'I can talk with ___ people.', hintJa: '私は外国の人々と話せます。' },
      { w: 'convenient', ja: '便利な', hint: 'Smartphones are very ___.', hintJa: 'スマートフォンはとても便利です。' },
      { w: 'useful', ja: '役に立つ', hint: 'Computers are ___ for study.', hintJa: 'コンピュータは勉強に役に立ちます。' },
      { w: 'delicious', ja: 'おいしい', hint: 'The food there is ___.', hintJa: 'そこの食べ物はおいしいです。' },
      { w: 'weekend', ja: '週末', hint: 'I play tennis on the ___.', hintJa: '私は週末にテニスをします。' },
      { w: 'together', ja: '一緒に', hint: 'We can eat dinner ___.', hintJa: '私たちは一緒に夕食を食べられます。' },
      { w: 'beautiful', ja: '美しい', hint: 'The park has ___ flowers.', hintJa: 'その公園には美しい花が咲いています。' },
      { w: 'everyone', ja: 'みんな・だれでも', hint: '___ can enjoy the event.', hintJa: 'みんなそのイベントを楽しめます。' },
      { w: 'sometimes', ja: 'ときどき', hint: 'I ___ go to the library.', hintJa: '私はときどき図書館へ行きます。' },
      { w: 'usually', ja: 'たいてい・ふだん', hint: 'I ___ study after dinner.', hintJa: '私はたいてい夕食のあとに勉強します。' },
      { w: 'believe', ja: '信じる・思う', hint: 'I ___ that it is good.', hintJa: '私はそれが良いと信じます。' },
      { w: 'experience', ja: '経験', hint: 'It will be a good ___.', hintJa: 'それは良い経験になるでしょう。' },
      { w: 'knowledge', ja: '知識', hint: 'Books give us a lot of ___.', hintJa: '本は私たちに多くの知識を与えてくれます。' },
      { w: 'friendly', ja: '親切な・親しみやすい', hint: 'People there are very ___.', hintJa: 'そこの人々はとても親切です。' },
      { w: 'healthy', ja: '健康な', hint: 'Vegetables keep us ___.', hintJa: '野菜は私たちを健康な状態に保ちます。' },
      { w: 'popular', ja: '人気のある', hint: 'Soccer is very ___ in Japan.', hintJa: 'サッカーは日本でとても人気があります。' },
      { w: 'comfortable', ja: '快適な', hint: 'This room is very ___.', hintJa: 'この部屋はとても快適です。' },
      { w: 'necessary', ja: '必要な', hint: 'Sleep is ___ for students.', hintJa: '睡眠は生徒にとって必要です。' },
      { w: 'expensive', ja: '値段が高い', hint: 'That bag is too ___.', hintJa: 'あのかばんは値段が高すぎます。' },
      { w: 'vacation', ja: '休暇・休み', hint: 'During summer ___, I travel.', hintJa: '夏の休暇のあいだ、私は旅行します。' },
      { w: 'library', ja: '図書館', hint: 'I often study at the ___.', hintJa: '私はよく図書館で勉強します。' },
      { w: 'hospital', ja: '病院', hint: 'She works at a ___.', hintJa: '彼女は病院で働いています。' },
      { w: 'museum', ja: '博物館・美術館', hint: 'We visited a history ___.', hintJa: '私たちは歴史博物館を訪れました。' },
      { w: 'science', ja: '科学・理科', hint: 'I am interested in ___.', hintJa: '私は科学に興味があります。' },
      { w: 'history', ja: '歴史', hint: 'We can learn Japanese ___.', hintJa: '私たちは日本の歴史を学べます。' },
      { w: 'culture', ja: '文化', hint: 'I want to know their ___.', hintJa: '私は彼らの文化を知りたいです。' },
      { w: 'nature', ja: '自然', hint: 'We should enjoy ___.', hintJa: '私たちは自然を楽しむべきです。' },
      { w: 'future', ja: '未来・将来', hint: 'It will help me in the ___.', hintJa: 'それは将来私の役に立つでしょう。' },
      { w: 'reason', ja: '理由', hint: 'I have two ___s.', hintJa: '私には2つの理由があります。' },
      { w: 'second', ja: '2番目に', hint: '___, it is good for health.', hintJa: '2番目に、それは健康に良いです。' },
      { w: 'example', ja: '例', hint: 'For ___, we can save water.', hintJa: '例として、私たちは水を節約できます。' },
      { w: 'written', ja: '書かれた（writeの過去分詞）', hint: 'This book was ___ in English.', hintJa: 'この本は英語で書かれました。' },
      { w: 'spoken', ja: '話される（speakの過去分詞）', hint: 'English is ___ in many countries.', hintJa: '英語は多くの国で話されています。' },
      { w: 'broken', ja: '壊れた（breakの過去分詞）', hint: 'The window was ___.', hintJa: 'その窓は壊れていました。' },
      { w: 'chosen', ja: '選ばれた（chooseの過去分詞）', hint: 'She was ___ as captain.', hintJa: '彼女はキャプテンに選ばれました。' },
      { w: 'forgotten', ja: '忘れた（forgetの過去分詞）', hint: 'I have ___ my umbrella.', hintJa: '私は傘を忘れてしまいました。' },
      { w: 'taught', ja: '教えた（teachの過去/過去分詞）', hint: 'He ___ me how to swim.', hintJa: '彼は私に泳ぎ方を教えてくれました。' },
      { w: 'bought', ja: '買った（buyの過去/過去分詞）', hint: 'I ___ a new notebook.', hintJa: '私は新しいノートを買いました。' },
      { w: 'brought', ja: '持ってきた（bringの過去/過去分詞）', hint: 'She ___ some cookies.', hintJa: '彼女はクッキーをいくつか持ってきてくれました。' },
      { w: 'caught', ja: '捕まえた（catchの過去/過去分詞）', hint: 'He ___ the ball easily.', hintJa: '彼はそのボールを簡単に捕まえました。' },
      { w: 'thought', ja: '思った（thinkの過去/過去分詞）', hint: 'I ___ it was great.', hintJa: '私はそれがすばらしいと思いました。' }
    ];

    // Phase 389 (#594, #630, #632): Expand spell dojo pool to 250 words, filter to mastered words gradually, 5 Qs/set
    const P632_SPELL_SET_SIZE = 5;
    const P594_TARGET_POOL_SIZE = 250;

    function p594BuildExpandedSpellPool() {
      const seen = new Set();
      const out = [];
      let orderIdx = 0;
      const banks = (typeof window !== 'undefined' && window.EIGO_FLOW_VOCAB_BANKS) || {};
      const gradeSpecs = [
        { key: 'EIKEN5_FULL_VOCAB', grade: '5', tier: 1, limit: 100 },
        { key: 'EIKEN4_FULL_VOCAB', grade: '4', tier: 2, limit: 70 },
        { key: 'EIKEN3_FULL_VOCAB', grade: '3', tier: 3, limit: 80 }
      ];
      // #631: Assign canonical learning order index (5級 -> 4級 -> 3級) first, then ensure all P66 core 50 are included
      for (const spec of gradeSpecs) {
        let addedForGrade = 0;
        for (const cat of (banks[spec.key] || [])) {
          for (const raw of (cat.items || [])) {
            if (out.length >= (P594_TARGET_POOL_SIZE - P66_WRITING_SPELLING_50.length) || addedForGrade >= spec.limit) break;
            const en = String(Array.isArray(raw) ? raw[0] : (raw && raw.en) || '').trim().toLowerCase();
            const ja = String(Array.isArray(raw) ? raw[1] : (raw && raw.ja) || '').trim();
            if (!/^[a-z]{3,12}$/.test(en) || !ja || seen.has(en)) continue;
            seen.add(en);
            out.push({
              w: en,
              ja,
              hint: '',
              hintJa: '',
              hasExample: false,
              tier: en.length <= 5 && spec.tier === 1 ? 1 : spec.tier,
              grade: spec.grade,
              orderIdx: orderIdx++
            });
            addedForGrade++;
          }
          if (out.length >= (P594_TARGET_POOL_SIZE - P66_WRITING_SPELLING_50.length) || addedForGrade >= spec.limit) break;
        }
      }
      for (const it of P66_WRITING_SPELLING_50) {
        const lw = String(it.w || '').trim().toLowerCase();
        if (!lw || seen.has(lw)) continue;
        seen.add(lw);
        out.push({
          ...it,
          w: lw,
          tier: lw.length <= 6 ? 2 : 3,
          grade: '3',
          orderIdx: orderIdx++
        });
      }
      return out;
    }

    function p594CollectMasteredWordSet(ks) {
      const set = new Set();
      if (!ks || typeof ks !== 'object') return set;
      const addKeys = (obj) => {
        if (!obj || typeof obj !== 'object') return;
        for (const [k, v] of Object.entries(obj)) {
          if (!v) continue;
          const lw = String(k).trim().toLowerCase().replace(/^[a-z0-9_]+:/, '');
          if (/^[a-z]{2,20}$/.test(lw)) set.add(lw);
        }
      };
      addKeys(ks.g5VocabDone);
      addKeys(ks.g4VocabDone);
      addKeys(ks.g3VocabDone);
      addKeys(ks.scanned);
      addKeys(ks.spellMastered);
      if (ks.kotobaMastery && typeof ks.kotobaMastery === 'object') {
        for (const [k, v] of Object.entries(ks.kotobaMastery)) {
          if (v && (typeof v === 'number' ? v >= 1 : (v.level >= 1 || v.ok >= 1 || v === true))) {
            const lw = String(k).trim().toLowerCase().replace(/^[a-z0-9_]+:/, '');
            if (/^[a-z]{2,20}$/.test(lw)) set.add(lw);
          }
        }
      }
      return set;
    }

    function p594BuildSpellDojoQueue(ks, weakMap, setSize = P632_SPELL_SET_SIZE) {
      const pool = p594BuildExpandedSpellPool();
      const spMastered = (ks && ks.spellMastered) || {};
      const learnedSet = p594CollectMasteredWordSet(ks);
      const sortFn = (a, b) => {
        const wd = (weakMap && weakMap[b.w] ? weakMap[b.w] : 0) - (weakMap && weakMap[a.w] ? weakMap[a.w] : 0);
        if (wd !== 0) return wd;
        const md = (spMastered[a.w] ? 1 : 0) - (spMastered[b.w] ? 1 : 0);
        if (md !== 0) return md;
        const td = (a.tier || 2) - (b.tier || 2);
        if (td !== 0) return td;
        const od = (a.orderIdx !== undefined ? a.orderIdx : 9999) - (b.orderIdx !== undefined ? b.orderIdx : 9999);
        if (od !== 0) return od;
        return a.w.length - b.w.length;
      };
      const learnedPool = pool.filter(it => learnedSet.has(it.w));
      let candidates;
      let onlyMastered = false;
      let scopeNote = '';
      if (learnedPool.length >= setSize) {
        onlyMastered = true;
        candidates = learnedPool.slice().sort(sortFn);
        scopeNote = `習得済み単語から段階出題（対象${learnedPool.length}語／全${pool.length}語・1回${setSize}問）`;
      } else if (learnedPool.length > 0) {
        const learnedW = new Set(learnedPool.map(x => x.w));
        const basicPad = pool.filter(it => !learnedW.has(it.w)).sort(sortFn);
        candidates = [...learnedPool.slice().sort(sortFn), ...basicPad];
        scopeNote = `習得済み${learnedPool.length}語＋基礎レベルから${setSize}問出題（単語学習で対象が自動で増えます）`;
      } else {
        candidates = pool.slice().sort(sortFn);
        scopeNote = `まずは基礎レベルから${setSize}問スタート（全${pool.length}語・単語学習で習得した語を優先出題）`;
      }
      return {
        queue: candidates.slice(0, setSize),
        poolSize: pool.length,
        learnedCount: learnedPool.length,
        onlyMastered,
        scopeNote
      };
    }

    if (typeof window !== 'undefined') {
      window.EigoFlowWritingAccentSpellHelper = {
        SET_SIZE: P632_SPELL_SET_SIZE,
        TARGET_POOL_SIZE: P594_TARGET_POOL_SIZE,
        buildExpandedPool: p594BuildExpandedSpellPool,
        buildQueue: p594BuildSpellDojoQueue
      };
    }

    function p66StartWritingSpellDojo() {
      const existing = $('p66SpellModal');
      if (existing) existing.remove();
      const weakKey = 'eigo_flow_p66_spell_weak';
      let weakMap = {};
      try { weakMap = JSON.parse(localStorage.getItem(weakKey) || '{}') || {}; } catch (_) { weakMap = {}; }
      const saveWeak = () => { try { localStorage.setItem(weakKey, JSON.stringify(weakMap)); } catch (_) {} };

      const ksSpInit = kmState();
      const plan594 = p594BuildSpellDojoQueue(ksSpInit, weakMap, P632_SPELL_SET_SIZE);
      const queue = plan594.queue;

      let idx = 0, ok = 0, ng = 0;
      let spellDoneRecorded = false;
      const missed = [];
      const prevFocus = document.activeElement;
      const backdrop = el('div', {
        id: 'p66SpellModal',
        class: 'p35-modal-backdrop ef-fullscreen-overlay',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': '英作文スペル0ミス道場'
      });
      const card = el('div', { class: 'p35-modal-card ef-fullscreen-card' });
      const onSpellModalKey = (ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          close();
          return;
        }
        if (ev.key === 'Tab') {
          const focusables = Array.from(card.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
            .filter(elItem => !elItem.hidden && elItem.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        }
      };
      let onSpellTypeKey = null;
      const onSpellDocKey = (ev) => {
        if (typeof onSpellTypeKey === 'function') onSpellTypeKey(ev);
      };
      const close = () => {
        document.removeEventListener('keydown', onSpellModalKey);
        document.removeEventListener('keydown', onSpellDocKey);
        onSpellTypeKey = null;
        backdrop.remove();
        if (prevFocus && typeof prevFocus.focus === 'function') {
          try { prevFocus.focus(); } catch (_) {}
        }
      };
      document.addEventListener('keydown', onSpellModalKey);
      document.addEventListener('keydown', onSpellDocKey);
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);

      const render = () => {
        onSpellTypeKey = null;
        card.replaceChildren();
        if (idx >= queue.length) {
          const score = Math.round((ok / queue.length) * 100);
          sfx.ok();
          // #570: Mark spell dojo finished so Home rotation never repeats spell back-to-back
          window._p482LastFinishedKind = 'spell';
          window._p570LastFinishedDomain = 'spell';
          if (!spellDoneRecorded) {
            spellDoneRecorded = true;
            if (!(typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__)) {
              try {
                const ksDone = kmState();
                const todayKey = getLocalDateStr(new Date());
                if (!ksDone.dailyPrintHistory || typeof ksDone.dailyPrintHistory !== 'object') ksDone.dailyPrintHistory = {};
                ksDone.dailyPrintHistory[todayKey] = (Number(ksDone.dailyPrintHistory[todayKey]) || 0) + 1;
                saveData();
              } catch (_) {}
            }
          }
          // #584 / #699: Unified review list — only show authentic example/collocation (never repeat bare word as "例: word")
          const exApi699 = (typeof window !== 'undefined' && window.EigoFlowVocabExample && typeof window.EigoFlowVocabExample.getExample === 'function')
            ? window.EigoFlowVocabExample
            : null;
          const spellReviewWords584 = queue.map((item) => {
            const hasHintSent = Boolean(item.hint && item.hasExample !== false && !/を表す英単語を入力しよう/.test(item.hint));
            let sent = hasHintSent ? String(item.hint).replace(/___+/, item.w).trim() : '';
            let jaNote = hasHintSent ? String(item.hintJa || '') : '';
            if (!sent && exApi699) {
              const exObj = exApi699.getExample(item.w, item.ja || '');
              if (exObj && exObj.hasExample !== false && exObj.en && exObj.en.toLowerCase() !== String(item.w || '').toLowerCase()) {
                sent = exObj.en;
                jaNote = exObj.ja || '';
              }
            }
            const isValidEx = Boolean(sent && sent.toLowerCase() !== String(item.w || '').toLowerCase());
            return {
              id: 'spell:' + item.w,
              en: item.w,
              ja: item.ja || item.hintJa || '',
              ex: isValidEx ? (jaNote ? `${sent}（${jaNote}）` : sent) : ''
            };
          });
          const missedIds584 = missed.map((x) => 'spell:' + x.w);
          const reviewList584 = typeof window.p546BuildVocabReviewList === 'function'
            ? window.p546BuildVocabReviewList(spellReviewWords584, missedIds584, {
                el,
                className: 'p546-vocab-review-list p584-spell-review-list',
                speakNow,
                soundAllowed
              })
            : null;
          card.append(
            el('div', { style: 'text-align:center;padding:8px 0;' },
              el('div', { style: 'font-size:2.2rem;' }, score === 100 ? '💯' : '✍️'),
              el('h3', { style: 'margin:4px 0;' }, `英作文スペル0ミス道場：${score}点（${ok}/${queue.length}語）`),
              el('div', { class: 'sub', style: 'font-size:0.84rem;margin:6px 0 12px;' },
                missed.length ? `ミスした単語（次回優先出題）：${missed.map(x => x.w).join(', ')}` : '全問一発スペル完璧！次の形式へ進みましょう！'
              ),
              el('div', { style: 'display:flex;flex-direction:column;gap:8px;width:100%;' },
                el('button', {
                  type: 'button', class: 'btn primary p585-next-rec-btn', style: 'width:100%;min-height:48px;font-weight:900;font-size:0.96rem;',
                  onclick: () => {
                    sfx.tap();
                    close();
                    if (typeof window.p116RunNextPrint === 'function') window.p116RunNextPrint();
                    else if (typeof showView === 'function') showView('viewHome');
                    else if (typeof app.renderHome === 'function') app.renderHome();
                  }
                }, '▶ 次のおすすめへ進む'),
                el('button', {
                  type: 'button', class: 'btn soft', style: 'width:100%;min-height:44px;font-weight:700;',
                  onclick: () => { sfx.tap(); close(); p66StartWritingSpellDojo(); }
                }, `🔁 もう${queue.length}語チャレンジ`),
                el('button', {
                  type: 'button', class: 'btn soft p585-home-btn', style: 'width:100%;min-height:44px;font-weight:700;',
                  onclick: () => {
                    sfx.tap();
                    close();
                    if (typeof showView === 'function') showView('viewHome');
                    else if (typeof app.renderHome === 'function') app.renderHome();
                  }
                }, '🏠 ホームへ戻る')
              ),
              reviewList584
            )
          );
          return;
        }
        const cur = queue[idx];
        let solved = false;
        let firstAttemptDone = false;
        // #582: Suppress OS soft keyboard (iOS/Android) with inputmode="none" + readOnly, accept in-app keyboard + PC physical keyboard
        const inp = el('input', {
          type: 'text', class: 'p66-spell-inp',
          inputmode: 'none',
          readOnly: true,
          placeholder: '下のキーボードまたはPCキーで入力',
          autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false'
        });
        const fb = el('div', { style: 'font-size:0.84rem;font-weight:800;min-height:22px;margin-top:8px;' });
        const diffHost = el('div', { class: 'p243-spell-diff', hidden: true });
        const btnAction = el('button', { type: 'button', class: 'btn primary p602-spell-check-btn', style: 'width:100%;min-height:44px;margin-top:8px;' }, '✅ スペル判定する');
        const btnNextWord = el('button', {
          type: 'button',
          class: 'btn primary p602-spell-next-btn',
          style: 'width:100%;min-height:46px;margin-top:8px;font-weight:900;',
          hidden: true,
          onclick: () => { idx++; sfx.tap(); render(); }
        }, idx + 1 < queue.length ? '次の単語へ →' : '🏆 結果を見る');
        const btnSkipNext = el('button', {
          type: 'button', id: 'btnSpellSkipNext', class: 'btn soft',
          style: 'width:100%;min-height:44px;margin-top:6px;',
          hidden: true,
          onclick: () => { idx++; sfx.tap(); render(); }
        }, idx + 1 < queue.length ? '書き直さずに次の単語へ →' : '🏆 結果を見る');

        const kbdLetterBtns = [];
        const syncKbdDisabled = () => {
          kbdLetterBtns.forEach((b) => { b.disabled = solved; });
        };

        const renderSpellCharDiff = (typed, expected) => {
          diffHost.replaceChildren();
          const maxLen = Math.max(typed.length, expected.length);
          const rowUser = el('div', { class: 'p243-diff-row' }, el('span', { class: 'p243-diff-lbl' }, '入力：'));
          const rowExp = el('div', { class: 'p243-diff-row' }, el('span', { class: 'p243-diff-lbl' }, '正解：'));
          for (let ci = 0; ci < maxLen; ci++) {
            const uCh = typed[ci] || '·';
            const eCh = expected[ci] || '·';
            const match = typed[ci] === expected[ci];
            rowUser.appendChild(el('span', { class: match ? 'p243-ch-ok' : 'p243-ch-ng' }, uCh));
            rowExp.appendChild(el('span', { class: match ? 'p243-ch-ok' : 'p243-ch-exp' }, eCh));
          }
          diffHost.append(rowUser, rowExp);
          diffHost.hidden = false;
        };

        const exFallback699 = (!cur.hint || cur.hasExample === false || /を表す英単語を入力しよう/.test(cur.hint))
          && typeof window !== 'undefined' && window.EigoFlowVocabExample && typeof window.EigoFlowVocabExample.getExample === 'function'
          ? window.EigoFlowVocabExample.getExample(cur.w, cur.ja || '')
          : null;
        const canMaskFallback699 = Boolean(
          exFallback699 && exFallback699.hasExample !== false && !exFallback699.isCollocation && exFallback699.en
          && new RegExp('\\b' + String(cur.w || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(exFallback699.en)
        );
        if (canMaskFallback699) {
          cur.hint = exFallback699.en.replace(new RegExp('\\b' + String(cur.w || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), '_____');
          cur.hintJa = exFallback699.ja || cur.hintJa || '';
          cur.hasExample = true;
        }
        const hasRealExample693 = Boolean(cur.hint && cur.hasExample !== false && !/を表す英単語を入力しよう/.test(cur.hint));
        const fullSentence = String(cur.hint || '').replace(/___+/, cur.w).trim() || cur.w;
        const doCheck = () => {
          if (solved) { idx++; sfx.tap(); render(); return; }
          const val = inp.value.trim().toLowerCase();
          if (!val) { fb.style.color = '#b45309'; fb.textContent = '⚠️ スペルを入力してから判定してね'; return; }
          if (val === cur.w) {
            // #568: Play chime & queue full-sentence TTS immediately before synchronous storage writes
            sfx.ok();
            if (soundAllowed()) speakNow(fullSentence);
            solved = true;
            syncKbdDisabled();
            btnSkipNext.hidden = true;
            if (!firstAttemptDone) {
              firstAttemptDone = true;
              ok++;
              const ksSp = kmState();
              if (!ksSp.spellMastered) ksSp.spellMastered = {};
              ksSp.spellMastered[cur.w] = true;
              // #638: Unify Spell Dojo progress with Vocab 5-stage framework (Stage 5 = no-hint spelling)
              if (typeof window !== 'undefined' && window.EigoFlowVocabRevenge && typeof window.EigoFlowVocabRevenge.recordVocabHit === 'function') {
                window.EigoFlowVocabRevenge.recordVocabHit(ksSp, { en: cur.w, ja: cur.ja, grade: cur.grade || '3' }, { level: 5, isFirstTry: true, inContext: true, isReview: true });
              }
              saveData();
              let spellConquered = 0;
              if (weakMap[cur.w] > 0) {
                weakMap[cur.w] = Math.max(0, weakMap[cur.w] - 1);
                if (weakMap[cur.w] === 0) {
                  delete weakMap[cur.w];
                  spellConquered = p67RecordConquered('spell_' + cur.w);
                  saveData();
                  p67LaunchConfetti();
                }
              }
              saveWeak();
              fb.style.color = '#15803d';
              fb.textContent = spellConquered > 0
                ? `✨ 苦手克服 計${spellConquered}問（${cur.w}）`
                : `⭕ 完璧！ ${cur.w}（${cur.ja}）`;
            } else {
              diffHost.hidden = true;
              fb.style.color = '#15803d';
              fb.textContent = `⭕ 書き直し成功！ ${cur.w}（${cur.ja}）`;
            }
            btnAction.disabled = true;
            btnAction.hidden = true;
            btnNextWord.hidden = false;
          } else {
            sfx.nudge();
            if (soundAllowed()) speakNow(fullSentence);
            if (!firstAttemptDone) {
              firstAttemptDone = true;
              ng++;
              missed.push(cur);
              weakMap[cur.w] = (weakMap[cur.w] || 0) + 1;
              saveWeak();
              // #638: Sync Spell Dojo miss with Vocab 5-stage framework (Stage 5)
              if (typeof window !== 'undefined' && window.EigoFlowVocabRevenge && typeof window.EigoFlowVocabRevenge.recordVocabMiss === 'function') {
                window.EigoFlowVocabRevenge.recordVocabMiss(kmState(), { en: cur.w, ja: cur.ja, grade: cur.grade || '3' }, { level: 5 });
                saveData();
              }
            }
            fb.style.color = '#dc2626';
            fb.textContent = `❌ おしい！ 正解：${cur.w} — 下のキーボードで正しく書き直して覚えよう！`;
            renderSpellCharDiff(val, cur.w);
            inp.value = '';
            inp.placeholder = `もう一度「${cur.w[0]}${'_'.repeat(Math.max(1, cur.w.length - 1))}」を入力してね`;
            btnAction.textContent = '🔁 書き直して再判定';
            btnSkipNext.hidden = false;
          }
        };
        btnAction.onclick = doCheck;

        // #582: Dedicated in-app QWERTY keyboard (a-z, backspace, check) + PC physical keyboard support
        const appendSpellChar = (ch) => {
          if (solved) return;
          if (inp.value.length >= 24) return;
          inp.value += ch;
        };
        const deleteSpellChar = () => {
          if (solved) return;
          inp.value = inp.value.slice(0, -1);
        };
        onSpellTypeKey = (e) => {
          if (e.metaKey || e.ctrlKey || e.altKey) return;
          if (e.key === 'Enter') {
            e.preventDefault();
            doCheck();
            return;
          }
          if (solved) return;
          if (e.key === 'Backspace') {
            e.preventDefault();
            deleteSpellChar();
          } else if (/^[a-zA-Z]$/.test(e.key)) {
            e.preventDefault();
            appendSpellChar(e.key.toLowerCase());
          }
        };
        const kbdRows582 = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
        const kbdWrap582 = el('div', {
          class: 'p582-spell-kbd',
          role: 'group',
          'aria-label': 'スペル入力キーボード',
          style: 'display:flex;flex-direction:column;gap:5px;margin-top:8px;width:100%;user-select:none;-webkit-user-select:none;'
        },
          ...kbdRows582.map((rowStr, rIdx) => {
            const rowKids = rowStr.split('').map((ch) => {
              const b = el('button', {
                type: 'button',
                class: 'btn soft p582-key',
                'data-spell-key': ch,
                style: 'flex:1;min-width:0;min-height:44px;padding:0;font-size:0.95rem;font-weight:800;text-transform:lowercase;',
                onclick: () => { sfx.tap(); appendSpellChar(ch); }
              }, ch);
              kbdLetterBtns.push(b);
              return b;
            });
            if (rIdx === 2) {
              const delBtn = el('button', {
                type: 'button',
                class: 'btn soft p582-key p582-key-del',
                'data-spell-key': 'backspace',
                'aria-label': '1文字削除',
                style: 'flex:1.45;min-width:0;min-height:44px;padding:0;font-size:0.95rem;font-weight:900;',
                onclick: () => { sfx.tap(); deleteSpellChar(); }
              }, '⌫');
              kbdLetterBtns.push(delBtn);
              rowKids.push(delBtn);
            }
            return el('div', {
              class: 'p582-kbd-row',
              style: 'display:flex;gap:4px;width:100%;' + (rIdx === 1 ? 'padding:0 10px;box-sizing:border-box;' : '')
            }, ...rowKids);
          })
        );

        const exactUnderscores = '_'.repeat(Math.max(1, cur.w.length - 1));
        card.append(
          el('div', { class: 'between', style: 'margin-bottom:4px;gap:6px;flex-wrap:wrap;' },
            el('strong', { style: 'color:#0e7490;' }, `✍️ スペル道場・Lv.5統合（${idx + 1} / ${queue.length}語・ミス ${ng}回）`),
            el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: close }, '✕ とじる')
          ),
          el('div', { class: 'sub p594-spell-scope', style: 'font-size:0.74rem;margin-bottom:4px;color:#475569;' }, plan594.scopeNote),
          el('div', { class: 'p700-spell-lv-label', style: 'font-size:0.78rem;font-weight:800;color:#0e7490;margin-bottom:6px;' }, 'Lv.5：聞いてスペルを打とう！'),
          el('div', { class: 'p66-spell-box' },
            el('div', { class: hasRealExample693 ? '' : 'p693-spell-meaning', style: 'font-size:1.08rem;font-weight:900;color:#0f172a;' }, hasRealExample693 ? `例文：${cur.hint}` : `意味：${cur.ja}`),
            (hasRealExample693 && cur.hintJa) ? el('div', { class: 'p549-spell-hint-ja', style: 'font-size:0.9rem;color:#0f766e;margin-top:5px;font-weight:800;' }, `和訳：${cur.hintJa}`) : null,
            el('div', { style: 'font-size:0.78rem;color:#64748b;margin-top:6px;' }, `頭文字ヒント：${cur.w[0]}${exactUnderscores}（全${cur.w.length}文字）`),
            !((app.DATA && app.DATA.settings && app.DATA.settings.silentMode)) ? el('button', {
              type: 'button', class: 'btn xs soft', style: 'margin-top:6px;',
              onclick: () => speakNow(fullSentence)
            }, hasRealExample693 ? '🔊 例文を発音' : '🔊 単語を発音') : null
          ),
          inp, fb, diffHost, kbdWrap582, btnAction, btnNextWord, btnSkipNext
        );
      };
      render();
    }


    return {
      P40_ACCENTS,
      p40GetAccentPref,
      p40SetAccentPref,
      p40ResolveLangAndVoice,
      p40BuildAccentSelector,
      p41ScoreOfficial16,
      p42StartFlashTimeAttack,
      p48FetchAiMarathonReply,
      P66_WRITING_SPELLING_50,
      p66StartWritingSpellDojo
    };
  }

  global.EigoFlowWritingAccent = { create };
})(window);
