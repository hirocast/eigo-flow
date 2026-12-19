// 役割: ステップアップ英文の解答判定・進捗/解除計算・間隔復習（SR）・プリント目標管理・弱点/低速救済ロジックを担当する
// 公開する関数: window.EigoFlowKumonCore (create, KM_MISTAKE_META, KM_CONTENT_STAGES, KM_STAGE_ORDER, KM_STAGE_NAMES, UNIT_GUIDES, KM_SRS_DAYS, kmState, kmGoalProgress, selectTargetGrade, kmAllItems, kmRenderUnitGuideBase, kmRecordSrsBase, kmGetDueItems, startKumonSrsReview, p104RecordFsrs, p116GetDailyPrintStats, p116RecordDailyPrintDone, p116EvaluateKumonGrade, p116VerifyReadAloudMatch, p106BuildLeechRescueBox 他)
// 依存先: window.EIGO_FLOW_STAGE_DATA, window.EigoFlowFSRS, window.EigoFlowKumonSuite, window.EigoFlowApp
(function (global) {
  'use strict';

  const KM_MISTAKE_META = {
    idk:        { icon: '❓', name: '分からない（未習）', color: '#64748b' },
    timeout:    { icon: '⏱', name: '未回答（時間切れ）', color: '#475569' },
    article:    { icon: '🟡', name: '冠詞（a/an/the）抜け・違い', color: '#b45309' },
    inflection: { icon: '🟡', name: '語尾（s/es/ed）ミス', color: '#b45309' },
    typo:       { icon: '🟡', name: '1文字スペルミス', color: '#b45309' },
    hint:       { icon: '💡', name: 'ヒント使用', color: '#0369a1' },
    choice:     { icon: '🔴', name: '選択ミス（語彙・意味・文法）', color: '#b91c1c' },
    major:      { icon: '🔴', name: '語順・語彙ミス', color: '#b91c1c' }
  };

  const KM_CONTENT_STAGES = ['words', 'idioms', 'grammar'];
  const KM_STAGE_ORDER = ['words', 'idioms', 'grammar', 'unit_test'];
  const KM_STAGE_NAMES = { words: '① 単語', idioms: '② 熟語', grammar: '③ 文法', unit_test: '④ 単元テスト' };

  const UNIT_GUIDES = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.UNIT_GUIDES) || {};

  const KM_SRS_DAYS = [1, 3, 7, 14, 30];

  function create(app) {
    const {
      getLocalDateStr, KUMON_UNITS, $, cleanEn, el, saveData, recordStudyActivity, soundAllowed, sfx, speakNow, p103ExpandTextToTokenSet, requestSpeak, toast, openDlg, showView, computeMasks, applySettingsUI, renderHome, p109BuildWordEpisodeBox, p108PickFirstCoreTarget, p107OpenCoreLogicModal, updateTodayBestCard, updateKumonHomeCard, renderKumonMap, startKumonStage, openKumonTestStage, advanceKumonNext, stopEikenTimer, ekWeakMap, p102OpenPronLabModal, openEikenStage, ekFindRelatedUnit, focusActiveTypingInput, renderGrade3SprintCard
    } = app;

    function processKumonItemResult(it, chars) {
      if (!app.KM || app.KM.finished || !it || app.KM.itemDone) return;
      app.KM.itemDone = true;
      const ks = kmState();
      if (app.KM.curHadMiss) {
        if (app.KM.isPractice) {
          // Zero-waste practice: requeue ONLY this missed item at the end (no full-stage restart!)
          app.KM.retryCount = (app.KM.retryCount || 0) + 1;
          let addedRetry = false;
          if (app.KM.queue.length < (app.KM.origTotal || 6) * 3) {
            app.KM.queue.push({ ...it, _retry: true });
            addedRetry = true;
          }
          if (!app.KM.missedItems.some(m => m.id === it.id)) app.KM.missedItems.push(it);
          if (addedRetry && $('kmProgBadge')) {
            $('kmProgBadge').textContent = `${app.KM.idx + 1} / ${app.KM.queue.length} 問`;
          }
          sfx.nudge();
          $('kmFeedback').textContent = addedRetry
            ? `🔁 ミスした1問をあとでもう一度出すよ（全${app.KM.queue.length}問・他の問題はやり直し不要） Enter で次へ`
            : '🔁 おしい！この問題だけ最後にもう1回練習します（他の問題はやり直し不要） Enter で次へ';
        } else {
          const missAn = app.KM.curMissAnalysis;
          const isMinorMiss = !!(missAn && missAn.tier === 'minor');
          // Credit any words/idioms the learner ALREADY wrote accurately in their answer
          if (missAn && missAn.matchedWords && missAn.matchedWords.size > 0) {
            kmAllItems().forEach(sub => {
              if (sub.grade === it.grade && (sub.stage === 'words' || sub.stage === 'idioms') && !ks.scanned[sub.id]) {
                const subWords = kmNormalizeForEval(sub.en).split(' ').filter(Boolean);
                if (subWords.length > 0 && subWords.every(w => missAn.matchedWords.has(w))) {
                  ks.scanned[sub.id] = true;
                  app.KM.inferredSkipped = (app.KM.inferredSkipped || 0) + 1;
                }
              }
            });
          }
          // In diagnostic, a minor miss (e.g. missing 'a'/'the') still credits words/idioms as provisional
          if (app.KM.kind === 'diagnostic' && isMinorMiss && it.unitId) {
            ['words', 'idioms'].forEach(st => {
              if (!ks.passed[`${it.unitId}_${st}`]) ks.provisional[`${it.unitId}_${st}`] = true;
            });
          }
          app.KM.missedItems.push(it);
          ks.weak[it.id] = (ks.weak[it.id] || 0) + 1;
          app.kmRecordSrs(it.id, false);
          sfx.nudge();
          if (isMinorMiss) {
            $('kmFeedback').textContent = `🟡 ${missAn.label} 単語・語順はOKなので単元全体の覚え直しはせず、この1文だけピンポイント復習に登録しました。Enter で次へ`;
          } else {
            $('kmFeedback').textContent = app.KM.enterSubmit
              ? '❌ 不正解（またはヒント使用）→ 苦手リストに登録しました。正解を確認して Enter で次へ'
              : '💡 クリア！（ミスあり → 苦手リストに登録しました）Enter で次へ';
          }
        }
      } else {
        app.KM.cleanCount++;
        if (app.KM.isPractice && app.KM.practiceCleanIds) app.KM.practiceCleanIds.add(it.id);
        if (app.KM.recallMode) {
          ks.scanned[it.id] = true;
          app.kmRecordSrs(it.id, true);
        } else {
          // Copy-typing / scaffold practice schedules initial 1-day recall review without faking long-term mastery
          const nowTs = Date.now();
          if (!ks.srs[it.id]) ks.srs[it.id] = { box: 0, nextDue: nowTs + 86400000, lastAt: nowTs };
        }
        if (app.KM.kind === 'diagnostic' && it.unitId) app.KM.passedUnitIds.push(it.unitId);
        if (ks.weak[it.id] > 0) {
          ks.weak[it.id] = Math.max(0, ks.weak[it.id] - 1);
          if (ks.weak[it.id] === 0) delete ks.weak[it.id];
        }
        sfx.ok();
        $('kmFeedback').textContent = '✨ 完璧！ Enter で次へ進もう';
      }
      recordStudyActivity(chars, 0);
      saveData();
      applySettingsUI();
      $('kmCleanCnt').textContent = String(app.KM.cleanCount);
      $('kmMissCnt').textContent = String(app.KM.missedItems.length);
      if ($('kmTestGoalBadge')) { const gp = kmGoalProgress(kmState().targetGrade); $('kmTestGoalBadge').textContent = `🎯 目標(${gp.tg}級) ${gp.totalPct}%`; }

      if (app.KM.kind === 'fast_scan') {
        const uObj = KUMON_UNITS.find(u => u.id === it.unitId);
        if (!app.KM.curHadMiss && app.KM.recallMode) {
          ks.scanned[it.id] = true;
          if (it.stage === 'grammar') {
            const lowSent = ' ' + it.en.toLowerCase().replace(/[^a-z0-9'\s]/g, ' ') + ' ';
            kmAllItems().forEach(sub => {
              if (sub.grade === it.grade && (sub.stage === 'words' || sub.stage === 'idioms') && !ks.scanned[sub.id]) {
                const subLow = sub.en.toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').trim();
                if (subLow && lowSent.includes(' ' + subLow + ' ')) {
                  ks.scanned[sub.id] = true;
                  app.KM.inferredSkipped = (app.KM.inferredSkipped || 0) + 1;
                }
              }
            });
          }
          if (uObj && !kmIsUnitMastered(uObj.id)) {
            const allGramOk = uObj.grammar.every(r => ks.scanned[r[0]] && !(ks.weak[r[0]] > 0));
            const drilled = app.KM.drilledUnits && app.KM.drilledUnits.has(uObj.id);
            const allSubOk = [...uObj.words, ...uObj.idioms].every(r => ks.scanned[r[0]] && !(ks.weak[r[0]] > 0));
            if ((allGramOk && !drilled) || (allGramOk && allSubOk)) {
              [...uObj.words, ...uObj.idioms, ...uObj.grammar].forEach(r => {
                if (!ks.scanned[r[0]]) { ks.scanned[r[0]] = true; app.KM.inferredSkipped = (app.KM.inferredSkipped || 0) + 1; }
              });
              KM_STAGE_ORDER.forEach(st => { ks.passed[`${uObj.id}_${st}`] = true; delete ks.provisional[`${uObj.id}_${st}`]; });
              app.KM.autoMasteredUnits = (app.KM.autoMasteredUnits || 0) + 1;
              if (kmIsGradeUnitsAllMastered(uObj.grade)) ks.gradePassed[uObj.grade] = true;
              toast(`⚡ ${uObj.title.split('：')[0]} 書き完璧！下位問題を自動スキップし100点合格！`);
            }
          }
          saveData();
          applySettingsUI();
          $('btnKmNext').hidden = false;
          $('btnKmNext').textContent = app.KM.idx + 1 < app.KM.queue.length ? '⚡ 自動で次へ...' : '結果を見る →';
          if (app.KM.autoAdvTimer) clearTimeout(app.KM.autoAdvTimer);
          app.KM.autoAdvTimer = setTimeout(() => {
            if (app.KM && !app.KM.finished && app.KM.kind === 'fast_scan' && app.KM.itemDone) advanceKumonNext();
          }, 320);
        } else {
          const isMinorMiss = !!(app.KM.curMissAnalysis && app.KM.curMissAnalysis.tier === 'minor');
          if (it.stage === 'grammar' && uObj && !isMinorMiss) {
            if (!app.KM.drilledUnits) app.KM.drilledUnits = new Set();
            if (!app.KM.drilledUnits.has(uObj.id)) {
              app.KM.drilledUnits.add(uObj.id);
              const existingIds = new Set(app.KM.queue.map(q => q.id));
              const subItems = [];
              ['idioms', 'words'].forEach(st => {
                (uObj[st] || []).forEach(r => {
                  if (!ks.scanned[r[0]] && !existingIds.has(r[0])) {
                    subItems.push({ id: r[0], en: r[1], ja: r[2], note: `${uObj.title.split('：')[0]} 原因深掘り`, unitId: uObj.id, grade: uObj.grade, stage: st });
                  }
                });
              });
              if (subItems.length) {
                app.KM.queue.splice(app.KM.idx + 1, 0, ...subItems);
                toast(`🔍 ${uObj.title.split('：')[0]} で根本ミス検出 → 未確認の単語・熟語 ${subItems.length}問だけ深掘りします`);
              }
            }
          } else if (it.stage === 'grammar' && uObj && isMinorMiss) {
            toast(`🟡 ${app.KM.curMissAnalysis.label} 単元の単語やり直しはスキップし、この1文だけ復習登録しました`);
          }
          // On miss in fast_scan, pause so learner can see & hear the correct answer before pressing Enter
          $('btnKmNext').hidden = false;
          $('btnKmNext').textContent = app.KM.idx + 1 < app.KM.queue.length ? '確認して次へ (Enter) →' : '結果を見る (Enter) →';
          if (soundAllowed()) speakNow(it.en);
        }
      } else {
        $('btnKmNext').hidden = false;
        $('btnKmNext').textContent = app.KM.idx + 1 < app.KM.queue.length ? '次の問題へ (Enter) →' : '結果を見る (Enter) →';
        if (soundAllowed()) speakNow(it.en);
      }
    }

    function kmNormalizeForEval(s) {
      let t = cleanEn(s || '').toLowerCase()
        .replace(/[’‘`]/g, "'")
        .replace(/[.,!?;:]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      // Expand unambiguous standard contractions symmetrically
      const exactSubs = [
        [/\bi'm\b/g, 'i am'],
        [/\byou're\b/g, 'you are'],
        [/\bwe're\b/g, 'we are'],
        [/\bthey're\b/g, 'they are'],
        [/\bisn't\b/g, 'is not'],
        [/\baren't\b/g, 'are not'],
        [/\bwasn't\b/g, 'was not'],
        [/\bweren't\b/g, 'were not'],
        [/\bdon't\b/g, 'do not'],
        [/\bdoesn't\b/g, 'does not'],
        [/\bdidn't\b/g, 'did not'],
        [/\bcan't\b/g, 'can not'],
        [/\bcannot\b/g, 'can not'],
        [/\bwon't\b/g, 'will not'],
        [/\bwouldn't\b/g, 'would not'],
        [/\bshouldn't\b/g, 'should not'],
        [/\bcouldn't\b/g, 'could not'],
        [/\bmustn't\b/g, 'must not'],
        [/\bhaven't\b/g, 'have not'],
        [/\bhasn't\b/g, 'has not'],
        [/\bhadn't\b/g, 'had not'],
        [/\bi've\b/g, 'i have'],
        [/\byou've\b/g, 'you have'],
        [/\bwe've\b/g, 'we have'],
        [/\bthey've\b/g, 'they have'],
        [/\bi'll\b/g, 'i will'],
        [/\byou'll\b/g, 'you will'],
        [/\bhe'll\b/g, 'he will'],
        [/\bshe'll\b/g, 'she will'],
        [/\bit'll\b/g, 'it will'],
        [/\bwe'll\b/g, 'we will'],
        [/\bthey'll\b/g, 'they will'],
        [/\blet's\b/g, 'let us'],
        // Context-aware 's (has + past participle vs is)
        [/\b(he|she|it|that|there|what|who|where|here)'s\s+(been|done|gone|lived|known|finished|visited|studied|seen|had|made|written|built|never|ever|already|just)\b/g, '$1 has $2'],
        [/\b(he|she|it|that|there|what|who|where|here)'s\b/g, '$1 is']
      ];
      exactSubs.forEach(([re, rep]) => { t = t.replace(re, rep); });
      return t.replace(/\s+/g, ' ').trim();
    }


    function kmLevenshtein1(a, b) {
      if (a === b) return 0;
      if (Math.abs(a.length - b.length) > 1) return 2;
      const m = a.length, n = b.length;
      const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
      for (let j = 1; j <= n; j++) dp[0][j] = j;
      for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
          let cost = Math.min(
            dp[i - 1][j] + 1,
            dp[i][j - 1] + 1,
            dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
          );
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
            cost = Math.min(cost, dp[i - 2][j - 2] + 1);
          }
          dp[i][j] = cost;
        }
      }
      return dp[m][n];
    }

    function kmAnalyzeAnswerDiff(userAns, targetAns) {
      const uNorm = kmNormalizeForEval(userAns);
      const tNorm = kmNormalizeForEval(targetAns);
      const uWords = uNorm ? uNorm.split(' ').filter(Boolean) : [];
      const tWords = tNorm ? tNorm.split(' ').filter(Boolean) : [];
      const ARTICLES = new Set(['a', 'an', 'the']);

      // LCS word alignment to find which target words the learner accurately produced
      const m = uWords.length, n = tWords.length;
      const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          dp[i][j] = (uWords[i] === tWords[j]) ? (dp[i + 1][j + 1] + 1) : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      const matchedWords = new Set();
      const missingWords = [];
      const extraWords = [];
      let i = 0, j = 0;
      while (i < m && j < n) {
        if (uWords[i] === tWords[j]) {
          matchedWords.add(tWords[j]);
          i++; j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
          extraWords.push(uWords[i]);
          i++;
        } else {
          missingWords.push(tWords[j]);
          j++;
        }
      }
      while (i < m) { extraWords.push(uWords[i]); i++; }
      while (j < n) { missingWords.push(tWords[j]); j++; }

      // Case 1: Article-only difference (a / an / the missing, extra, or swapped)
      const uNoArt = uWords.filter(w => !ARTICLES.has(w));
      const tNoArt = tWords.filter(w => !ARTICLES.has(w));
      if (uNoArt.length > 0 && uNoArt.join(' ') === tNoArt.join(' ')) {
        const artDetail = missingWords.length
          ? `冠詞「${missingWords.join(' / ')}」の入れ忘れ`
          : `冠詞（a / an / the）の使い分け`;
        return {
          tier: 'minor',
          kind: 'article',
          label: `${artDetail}だけおしい！`,
          matchedWords, missingWords, extraWords
        };
      }

      // Case 2: Same word count with exactly 1 differing word (single-word or sentence: inflection or 1-char typo)
      if (m === n && m >= 1) {
        const diffs = [];
        for (let k = 0; k < m; k++) {
          if (uWords[k] !== tWords[k]) diffs.push([uWords[k], tWords[k]]);
        }
        if (diffs.length === 1) {
          const [uw, tw] = diffs[0];
          if (uw + 's' === tw || uw + 'es' === tw || tw + 's' === uw || tw + 'es' === uw ||
              uw + 'd' === tw || uw + 'ed' === tw || tw + 'd' === uw || tw + 'ed' === uw ||
              uw + 'n' === tw || uw + 'en' === tw || tw + 'n' === uw || tw + 'en' === uw) {
            return {
              tier: 'minor',
              kind: 'inflection',
              label: `語尾の変化（「${uw}」→「${tw}」）だけおしい！`,
              matchedWords, missingWords, extraWords
            };
          }
          if (Math.max(uw.length, tw.length) >= 3 && kmLevenshtein1(uw, tw) === 1) {
            return {
              tier: 'minor',
              kind: 'typo',
              label: `1文字スペルミス（「${uw}」→「${tw}」）だけおしい！`,
              matchedWords, missingWords, extraWords
            };
          }
        }
      }

      return {
        tier: 'major',
        kind: 'major',
        label: '',
        matchedWords, missingWords, extraWords
      };
    }



    function kmIsUnansweredInput(raw) {
      const s = String(raw == null ? '' : raw).trim();
      if (!s) return true;
      return /^(?:[（(]?s*(?:未入力|未回答|時間切れ|タイムアップ)[^）)]*[）)]?|[-—ー]+)$/i.test(s)
        || /(?:未入力|時間切れ|タイムアップ)/.test(s);
    }

    function kmIsIdkInput(raw) {
      const s = String(raw == null ? '' : raw).trim();
      if (!s) return false;
      return /(?:分からない|わからない|わからなかった|\bidk\b)/i.test(s);
    }

    function kmIsChoiceMistakeMode(mode) {
      const m = String(mode == null ? '' : mode).trim().toLowerCase();
      return /^(?:eiken_vocab|eiken_reading|eiken_listening|eiken_mock|eiken_order|mikan|vocab_4choice|picture_vocab)$/.test(m);
    }

    function kmClassifyMistakeEntry(rec) {
      const r = rec || {};
      const rawAns = String(r.userAns == null ? '' : r.userAns).trim();
      const rawTarget = String(r.target == null ? '' : r.target).trim();
      if (kmIsIdkInput(rawAns)) {
        return { kind: 'idk', label: KM_MISTAKE_META.idk.name, missingWords: [] };
      }
      if (kmIsUnansweredInput(rawAns)) {
        return { kind: 'timeout', label: KM_MISTAKE_META.timeout.name, missingWords: [] };
      }
      const isChoiceMode = kmIsChoiceMistakeMode(r.mode);
      const anal = r.analysis || (rawTarget ? kmAnalyzeAnswerDiff(rawAns, rawTarget) : null);
      if (r.usedHint && (!anal || anal.tier !== 'minor')) {
        return { kind: 'hint', label: 'ヒントを使って解答', missingWords: [] };
      }
      if (anal && anal.kind && anal.kind !== 'major' && KM_MISTAKE_META[anal.kind]) {
        if (isChoiceMode && anal.kind === 'typo') {
          return { kind: 'choice', label: KM_MISTAKE_META.choice.name, missingWords: [] };
        }
        return {
          kind: anal.kind,
          label: anal.label || KM_MISTAKE_META[anal.kind].name,
          missingWords: Array.isArray(anal.missingWords) ? anal.missingWords.slice(0, 6) : []
        };
      }
      if (r.kind && r.kind !== 'major' && KM_MISTAKE_META[r.kind]) {
        if (isChoiceMode && r.kind === 'typo') {
          return { kind: 'choice', label: KM_MISTAKE_META.choice.name, missingWords: [] };
        }
        return { kind: r.kind, label: r.label || KM_MISTAKE_META[r.kind].name, missingWords: Array.isArray(r.missingWords) ? r.missingWords : [] };
      }
      return {
        kind: isChoiceMode ? 'choice' : 'major',
        label: isChoiceMode ? KM_MISTAKE_META.choice.name : ((anal && anal.label) || KM_MISTAKE_META.major.name),
        missingWords: (anal && Array.isArray(anal.missingWords)) ? anal.missingWords.slice(0, 6) : []
      };
    }

    function kmRecordMistakeLog({ mode, unitId, grade, ja, target, userAns, analysis, usedHint }) {
      const ks = kmState();
      const cls = kmClassifyMistakeEntry({ mode, target, userAns, analysis, usedHint });
      const kind = cls.kind;
      const label = cls.label;
      const missingWords = cls.missingWords;
      ks.mistakeStats[kind] = (ks.mistakeStats[kind] || 0) + 1;
      ks.mistakeLogs.unshift({
        at: Date.now(),
        mode: mode || 'kumon',
        unitId: unitId || '',
        grade: String(grade || ks.targetGrade || '5'),
        ja: String(ja || ''),
        target: cleanEn(target || ''),
        userAns: cleanEn(userAns || '') || '(未入力)',
        kind,
        label,
        missingWords
      });
      if (ks.mistakeLogs.length > 5000) ks.mistakeLogs.length = 5000;
    }

    function revealGuideKumonAnswer() {
      if (!app.KM || app.KM.finished || !app.KM.enterSubmit || app.KM.itemDone) return;
      const it = app.KM.queue[app.KM.idx];
      if (!it) return;
      const enClean = cleanEn(it.en);
      const maskStep = it.stage === 'words' ? 3 : 5;
      const masks = computeMasks(enClean, [], maskStep);
      const guideTxt = [...enClean].map((ch, idx) => (ch === ' ' ? ' ' : (masks[idx] ? '_' : ch))).join('');
      $('kmAnswerGuide').textContent = `💡 頭文字ヒント： ${guideTxt}`;
      if (app.KM.recallMode) {
        app.KM.curHadMiss = true;
        $('kmFeedback').textContent = '💡 頭文字ヒントを表示しました（自力再現のため復習対象になります）';
      }
      sfx.tap();
      try { $('kmAnswerInput').focus(); } catch (_) {}
    }

    function audioHintKumonAnswer(rate) {
      if (!app.KM || app.KM.finished || !app.KM.queue[app.KM.idx]) return;
      const it = app.KM.queue[app.KM.idx];
      requestSpeak(it.en, rate);
      if (app.KM.enterSubmit && app.KM.recallMode && !app.KM.itemDone) {
        app.KM.curHadMiss = true;
        $('kmFeedback').textContent = '🔊 音声ヒントを使用しました（自力再現のため復習対象になります）';
      }
      try { if (app.KM.enterSubmit && !app.KM.itemDone) $('kmAnswerInput').focus(); } catch (_) {}
    }

    function submitKumonAnswer() {
      if (!app.KM || app.KM.finished || !app.KM.enterSubmit || app.KM.itemDone) return;
      const it = app.KM.queue[app.KM.idx];
      if (!it) return;
      const inp = $('kmAnswerInput');
      const raw = inp ? inp.value : '';
      const norm = (s) => cleanEn(s).trim().replace(/\s+/g, ' ');
      const userAns = norm(raw);
      const targetAns = norm(it.en);
      if (!userAns) {
        toast('英語を入力してから Enter を押してください');
        return;
      }
      const evalRes = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateAnswer === 'function')
        ? window.EigoFlowGrading.evaluateAnswer(userAns, targetAns)
        : { exactMatch: userAns === targetAns, caseOnlyMiss: false, pass: userAns === targetAns || kmNormalizeForEval(userAns) === kmNormalizeForEval(targetAns) };
      const exactMatch = evalRes.exactMatch;
      const caseOnlyMiss = evalRes.caseOnlyMiss;
      const flexMatch = evalRes.pass;
      const hadPriorHint = !!app.KM.curHadMiss;
      if (!flexMatch) app.KM.curHadMiss = true;
      app.KM.curMissAnalysis = (!flexMatch && !hadPriorHint) ? kmAnalyzeAnswerDiff(userAns, targetAns) : null;
      if (!flexMatch || hadPriorHint) {
        const modeMap = { fast_scan: '抜け漏れ高速確認', diagnostic: '実力診断', srs_review: '忘れかけ復習', promo: '進級テスト', stage: '単元テスト', weak_drill: '苦手特訓', global_weak: '苦手集中特訓' };
        kmRecordMistakeLog({
          mode: modeMap[app.KM.kind] || app.KM.kind || '英作文',
          unitId: it.unitId || '',
          grade: it.grade || app.KM.grade || '5',
          ja: it.ja || '',
          target: targetAns,
          userAns: userAns,
          analysis: app.KM.curMissAnalysis || (!flexMatch ? kmAnalyzeAnswerDiff(userAns, targetAns) : null),
          usedHint: hadPriorHint
        });
      }
      inp.disabled = true;
      inp.classList.remove('ok', 'ng');
      inp.classList.add(!app.KM.curHadMiss ? 'ok' : 'ng');
      const btnSub = $('btnKmSubmit');
      if (btnSub) btnSub.disabled = true;

      const diff = $('kmAnswerDiff');
      if (diff) {
        if (!flexMatch) {
          diff.hidden = false;
          const nodes = [];
          if (caseOnlyMiss) {
            nodes.push(el('div', { style: 'color:#dc2626;font-weight:800;margin-bottom:4px;' },
              '⚠️ 大文字ミス！文頭・I・固有名詞など大文字で書く場所は ⇧ Shift を使って大文字で入力しよう。'));
          } else if (app.KM.curMissAnalysis && app.KM.curMissAnalysis.tier === 'minor') {
            nodes.push(el('div', { style: 'color:#b45309;font-weight:800;margin-bottom:4px;' },
              `🟡 ${app.KM.curMissAnalysis.label}（単語・語順は理解済み！単元丸ごとの覚え直しは不要です）`));
          }
          nodes.push(el('div', null, el('strong', { style: 'color:#b91c1c;' }, 'あなたの入力：'), userAns));
          nodes.push(el('div', null, el('strong', { style: 'color:#15803d;' }, '正解：'), targetAns));
          diff.replaceChildren(...nodes);
        } else if (!exactMatch) {
          diff.hidden = false;
          diff.replaceChildren(
            el('div', null, el('strong', { style: 'color:#15803d;' }, '⭕ 正解！（短縮形・大文字・句読点の表記ゆれOK） 標準表記：'), targetAns)
          );
        } else {
          diff.hidden = true;
        }
      }
      processKumonItemResult(it, targetAns.length);
    }

    function hintKumonAnswer() {
      if (!app.KM || app.KM.finished || !app.KM.enterSubmit || app.KM.itemDone) return;
      const it = app.KM.queue[app.KM.idx];
      const inp = $('kmAnswerInput');
      if (!it || !inp) return;
      const target = cleanEn(it.en);
      const cur = inp.value;
      // Find first differing/missing index and reveal 1 char
      let pos = 0;
      while (pos < cur.length && pos < target.length && cur[pos] === target[pos]) pos++;
      inp.value = target.slice(0, Math.min(target.length, pos + 1));
      app.KM.curHadMiss = true;
      sfx.tap();
      inp.focus();
    }

    /* =========================================================================
     * 9C. KUMON-STYLE STEP-UP MASTERY ENGINE (100% Pass & Weak-Item Drill)
     * ========================================================================= */

    function kmState() {
      if (!app.DATA.kumon) app.DATA.kumon = { passed: {}, gradePassed: {}, weak: {}, targetGrade: '5', diagDone: false, diagUnlockedGrade: '5' };
      if (!app.DATA.kumon.passed) app.DATA.kumon.passed = {};
      if (!app.DATA.kumon.gradePassed) app.DATA.kumon.gradePassed = {};
      if (!app.DATA.kumon.weak) app.DATA.kumon.weak = {};
      if (!app.DATA.kumon.targetGrade) app.DATA.kumon.targetGrade = '5';
      if (!app.DATA.kumon.diagUnlockedGrade) app.DATA.kumon.diagUnlockedGrade = '5';
      if (!app.DATA.kumon.scanned) app.DATA.kumon.scanned = {};
      if (!app.DATA.kumon.srs) app.DATA.kumon.srs = {};
      if (!app.DATA.kumon.fsrsMap || typeof app.DATA.kumon.fsrsMap !== 'object') app.DATA.kumon.fsrsMap = {};
      if (!app.DATA.kumon.provisional) app.DATA.kumon.provisional = {};
      if (!app.DATA.kumon.goalMode) app.DATA.kumon.goalMode = '';
      if (!app.DATA.kumon.eikenSolved) app.DATA.kumon.eikenSolved = {};
      if (!app.DATA.kumon.shunkanMastered) app.DATA.kumon.shunkanMastered = {};
      if (!app.DATA.kumon.patternMastered) app.DATA.kumon.patternMastered = {};
      if (!app.DATA.kumon.freeSpeakDone) app.DATA.kumon.freeSpeakDone = {};
      if (!app.DATA.kumon.repeatDone) app.DATA.kumon.repeatDone = {};
      if (!app.DATA.kumon.g5VocabDone) app.DATA.kumon.g5VocabDone = {};
      if (!app.DATA.kumon.g4VocabDone) app.DATA.kumon.g4VocabDone = {};
      if (!app.DATA.kumon.g3VocabDone) app.DATA.kumon.g3VocabDone = {};
      if (!app.DATA.kumon.dailyHistory || typeof app.DATA.kumon.dailyHistory !== 'object') app.DATA.kumon.dailyHistory = {};
      if (!Array.isArray(app.DATA.kumon.fluencyLogs)) app.DATA.kumon.fluencyLogs = [];
      if (!app.DATA.kumon.flSrs || typeof app.DATA.kumon.flSrs !== 'object') app.DATA.kumon.flSrs = {};
      if (!app.DATA.kumon.g5QaDone) app.DATA.kumon.g5QaDone = {};
      if (!app.DATA.kumon.g5RoleplayDone) app.DATA.kumon.g5RoleplayDone = {};
      if (!Array.isArray(app.DATA.kumon.aiCoachLogs)) app.DATA.kumon.aiCoachLogs = [];
      if (!Array.isArray(app.DATA.kumon.aiDrillQueue)) app.DATA.kumon.aiDrillQueue = [];
      if (!Array.isArray(app.DATA.kumon.mistakeLogs)) app.DATA.kumon.mistakeLogs = [];
      if (!app.DATA.kumon.kfCleared || typeof app.DATA.kumon.kfCleared !== 'object') app.DATA.kumon.kfCleared = {};
      if (!app.DATA.kumon.kfArts || typeof app.DATA.kumon.kfArts !== 'object') app.DATA.kumon.kfArts = {};
      if (!app.DATA.kumon.mistakeStats || typeof app.DATA.kumon.mistakeStats !== 'object') {
        app.DATA.kumon.mistakeStats = { article: 0, inflection: 0, typo: 0, hint: 0, major: 0 };
      }
      return app.DATA.kumon;
    }

    function kmGradeRank(g) { return g === '3' ? 3 : (g === '4' ? 2 : 1); }

    function kmIsStageProvisional(unitId, stage) {
      return !kmIsStagePassed(unitId, stage) && !!kmState().provisional[`${unitId}_${stage}`];
    }

    function kmGoalProgress(targetGrade) {
      const ks = kmState();
      const tg = targetGrade || ks.targetGrade || '5';
      const maxR = kmGradeRank(tg);
      const grades = ['5', '4', '3'].filter(g => kmGradeRank(g) <= maxR);
      const units = KUMON_UNITS.filter(u => grades.includes(u.grade));
      // Granular item-level progress: each unit has 18 content items + 1 unit_test (total 19 weights per unit) + 1 promo per grade
      let totalWeight = 0;
      let verWeight = 0;
      let provWeight = 0;
      units.forEach(u => {
        // 18 content items (6 words + 6 idioms + 6 grammar)
        ['words', 'idioms', 'grammar'].forEach(st => {
          const stPassed = kmIsStagePassed(u.id, st);
          const stProv = kmIsStageProvisional(u.id, st);
          (u[st] || []).forEach(r => {
            totalWeight += 1;
            if (stPassed || ks.scanned[r[0]]) verWeight += 1;
            else if (stProv) provWeight += 1;
          });
        });
        // unit_test weight = 2
        totalWeight += 2;
        if (kmIsStagePassed(u.id, 'unit_test')) verWeight += 2;
        else if (kmIsStageProvisional(u.id, 'unit_test')) provWeight += 2;
      });
      grades.forEach(g => {
        totalWeight += 4;
        if (ks.gradePassed[g]) verWeight += 4;
        else if (kmGradeRank(g) < maxR && (ks.goalMode === 'provisional' || kmIsGradeUnitsAllMastered(g))) provWeight += 4;
      });
      // True Grade Mastery requires speaking/output mastery of the target grade:
      // Instant Composition (48) + Pattern Transformation (24) + Grade-Level Free Speaking (6 x 3 = 18)
      const tgGramIds = kmAllItems().filter(x => x.grade === tg && x.stage === 'grammar').map(x => x.id);
      const tgPats = (typeof app.SHUNKAN_PATTERNS !== 'undefined' && app.SHUNKAN_PATTERNS[tg]) ? app.SHUNKAN_PATTERNS[tg] : [];
      const tgTopics = (typeof app.SHUNKAN_FREE_TOPICS !== 'undefined' && app.SHUNKAN_FREE_TOPICS[tg]) ? app.SHUNKAN_FREE_TOPICS[tg] : [];
      totalWeight += tgGramIds.length + tgPats.length + tgTopics.length * 3;
      verWeight += tgGramIds.filter(id => ks.shunkanMastered[id]).length;
      verWeight += tgPats.filter(p => ks.patternMastered[p.id]).length;
      verWeight += tgTopics.filter(t => ks.freeSpeakDone[t.id]).length * 3;
      const verifiedPct = totalWeight > 0 ? Math.round((verWeight / totalWeight) * 100) : 0;
      const totalPct = totalWeight > 0 ? Math.min(100, Math.round(((verWeight + provWeight) / totalWeight) * 100)) : 0;
      const provPct = Math.max(0, totalPct - verifiedPct);
      const remainPct = Math.max(0, 100 - totalPct);
      return { tg, grades, verifiedPct, provPct, totalPct, remainPct };
    }
    function selectTargetGrade(tg, opts) {
      const ks = kmState();
      const lowerGrades = ['5', '4', '3'].filter(g => kmGradeRank(g) < kmGradeRank(tg));
      const hasUnresolvedLower = lowerGrades.some(g =>
        KUMON_UNITS.filter(u => u.grade === g).some(u =>
          KM_STAGE_ORDER.some(st => !kmIsStagePassed(u.id, st) && !kmIsStageProvisional(u.id, st))
        )
      );
      ks.targetGrade = tg;
      if (ks.p120EasyStart && ks.p120EasyStart.grade && String(ks.p120EasyStart.grade) !== String(tg)) {
        delete ks.p120EasyStart;
        try { localStorage.removeItem('eigo_flow_easy_start_unit'); } catch (_) {}
      }
      saveData();

      if (hasUnresolvedLower) {
        app.pendingTargetGrade = tg;
        const lowerLabel = lowerGrades.map(g => `英検${g}級`).join('・');
        $('dlgGoalDesc').textContent = `目標を「英検${tg}級」に設定しました！まだ確認が終わっていない下の級（${lowerLabel}）をどう進めますか？どちらを選んでも進捗はマイナスにならず、プラスで積み上がります。`;
        if (!(opts && opts.silent) && !window.__EIGO_FLOW_READONLY__) openDlg('dlgGoalSetup');
      } else {
        if (kmGradeRank(tg) > kmGradeRank(ks.diagUnlockedGrade)) {
          ks.diagUnlockedGrade = tg;
          saveData();
        }
        app.kmViewGrade = tg;
        renderKumonMap();
        updateKumonHomeCard();
        updateTodayBestCard();
        toast(`目標を英検${tg}級に設定しました！`);
      }
    }

    function kmIsStagePassed(unitId, stage) {
      return !!kmState().passed[`${unitId}_${stage}`];
    }

    function kmIsUnitMastered(unitId) {
      return KM_STAGE_ORDER.every(st => kmIsStagePassed(unitId, st));
    }

    function kmIsGradeUnitsAllMastered(grade) {
      return KUMON_UNITS.filter(u => u.grade === grade).every(u => kmIsUnitMastered(u.id));
    }

    function kmIsGradeUnlocked(grade) {
      const ks = kmState();
      if (app.kmFreeMode || grade === '5') return true;
      if (kmGradeRank(grade) <= kmGradeRank(ks.diagUnlockedGrade)) return true;
      if (grade === '4') return !!ks.gradePassed['5'];
      if (grade === '3') return !!ks.gradePassed['4'];
      return false;
    }

    function kmIsUnitUnlocked(unit) {
      const ks = kmState();
      if (app.kmFreeMode) return true;
      if (!kmIsGradeUnlocked(unit.grade)) return false;
      // After diagnostic, all units in unlocked grades are accessible so students can fix holes or skip efficiently
      if (ks.diagDone) return true;
      const sameGrade = KUMON_UNITS.filter(u => u.grade === unit.grade);
      const idx = sameGrade.findIndex(u => u.id === unit.id);
      if (idx <= 0) return true;
      return kmIsUnitMastered(sameGrade[idx - 1].id);
    }

    function kmIsStageUnlocked(unit, stage) {
      if (app.kmFreeMode) return true;
      if (!kmIsUnitUnlocked(unit)) return false;
      // Fast-track skip: ④ 単元テスト is ALWAYS unlocked on any unlocked unit!
      if (stage === 'unit_test') return true;
      const idx = KM_STAGE_ORDER.indexOf(stage);
      if (idx <= 0) return true;
      return kmIsStagePassed(unit.id, KM_STAGE_ORDER[idx - 1]);
    }

    function kmGetCurrentGrade() {
      const ks = kmState();
      if (ks.targetGrade && kmGradeRank(ks.targetGrade) > 1 && ks.diagDone) return ks.targetGrade;
      if (ks.gradePassed['4']) return '3';
      if (ks.gradePassed['5']) return '4';
      return ks.targetGrade || '5';
    }


    const WORD_SYLLABLES = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.WORD_SYLLABLES) || {};

    function kmSyllabifyWord(word) {
      const clean = String(word || '').trim();
      if (!clean || clean.includes(' ')) return '';
      const low = clean.toLowerCase();
      if (WORD_SYLLABLES[low]) return WORD_SYLLABLES[low];
      if (clean.length < 5) return '';
      // Lightweight vowel-cluster syllabification fallback for longer single words
      const parts = clean.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?=[^aeiouy]))?/gi);
      if (parts && parts.length >= 2) {
        const joined = parts.join('');
        const tail = clean.slice(joined.length);
        if (tail) parts[parts.length - 1] += tail;
        if (parts.length >= 2 && parts[parts.length - 1].length === 1) {
          parts[parts.length - 2] += parts.pop();
        }
        if (parts.length >= 2) return parts.join('・');
      }
      return '';
    }

    const kmGuideSeen = new Set();

    function kmRenderUnitGuideBase(unit, onProceed) {
      const g = unit ? UNIT_GUIDES[unit.id] : null;
      if (!g) { if (onProceed) onProceed(); return; }
      $('kmGuideTitle').textContent = unit.title;
      $('kmGuideSummary').textContent = g.summary;
      const ul = $('kmGuidePoints');
      ul.replaceChildren(...g.points.map(p => el('li', null, p)));
      const cmp = $('kmGuideCompare');
      cmp.replaceChildren(
        el('div', { class: 'km-guide-cmp-box' },
          el('div', { style: 'font-weight:900;color:#0369a1;margin-bottom:2px;' }, g.cmpA[0]),
          el('div', { class: 'sub', style: 'font-size:0.78rem;' }, g.cmpA[1])
        ),
        el('div', { class: 'km-guide-cmp-box' },
          el('div', { style: 'font-weight:900;color:#0f766e;margin-bottom:2px;' }, g.cmpB[0]),
          el('div', { class: 'sub', style: 'font-size:0.78rem;' }, g.cmpB[1])
        )
      );
      $('kmGuideCard').hidden = false;
      $('kmStageBox').hidden = true;
      const finishGuide = () => {
        kmGuideSeen.add(unit.id);
        $('kmGuideCard').hidden = true;
        $('kmStageBox').hidden = false;
        if (onProceed) onProceed();
        if (typeof focusActiveTypingInput === 'function') focusActiveTypingInput();
      };
      $('btnKmGuideStart').onclick = finishGuide;
      $('btnKmGuideSkip').onclick = finishGuide;
    }

    function kmAllItems() {
      const out = [];
      KUMON_UNITS.forEach(u => {
        KM_CONTENT_STAGES.forEach(st => {
          (u[st] || []).forEach(row => {
            out.push({ id: row[0], en: row[1], ja: row[2], note: row[3] || '', unitId: u.id, grade: u.grade, stage: st });
          });
        });
      });
      return out;
    }

    // Phase 104-105: Unified spaced-repetition (SR) DSR recording helper (A1/A2/A5/A6/A7)
    function p104RecordFsrs(cardKey, isOk, elapsedMs, stdMs, meta) {
      const F = window.EigoFlowFSRS;
      if (!F || !cardKey) return null;
      const ks = kmState();
      if (!ks.fsrsMap || typeof ks.fsrsMap !== 'object') ks.fsrsMap = {};
      const now = Date.now();
      const prev = ks.fsrsMap[cardKey] || null;
      const m = meta || {};
      const examDateStr = (window.EigoFlowExamDate && typeof window.EigoFlowExamDate.normalizeExamDateStr === 'function') ? window.EigoFlowExamDate.normalizeExamDateStr(app.DATA && app.DATA.settings && app.DATA.settings.g3ExamDate) : ((app.DATA && app.DATA.settings && app.DATA.settings.g3ExamDate) || '2027-01-15');
      const grade = F.autoGrade(isOk, elapsedMs, stdMs, { usedHint: !!m.usedHint });
      const next = F.review(prev, grade, now, {
        cardKey,
        domain: m.domain || 'general',
        grade: m.grade || '',
        label: m.label || '',
        siblingKey: m.siblingKey || '',
        examDateStr,
        fuzz: true
      });
      ks.fsrsMap[cardKey] = next;
      const gradeNames = { 1: '再強化', 2: 'じっくり定着', 3: '順調定着', 4: '即答マスター' };
      const capTag = next.examCapped ? '・🎯本番直前調整' : '';
      return {
        card: next,
        grade,
        badge: `🧠 記憶定着（${gradeNames[grade] || '定着'}${capTag}）: 次回 ${F.formatIntervalJa(next.intervalDays)} / 安定度 ${next.s}日`
      };
    }

    function p604BuildEikenPoolById(primaryGrade) {
      const grades = [String(primaryGrade || '3'), '5', '4', '3'].filter((v, i, a) => a.indexOf(v) === i);
      const poolById = {};
      grades.forEach(g => {
        const d = (app.EIKEN_EXAM_DATA && app.EIKEN_EXAM_DATA[g]) || {};
        (d.vocab || []).forEach(x => { if (x && x.id && !poolById[x.id]) poolById[x.id] = { ...x, _part: 'vocab', _grade: g }; });
        (d.order || []).forEach(x => { if (x && x.id && !poolById[x.id]) poolById[x.id] = { ...x, _part: 'order', _grade: g }; });
        (d.carelessDrill || []).forEach(x => { if (x && x.id && !poolById[x.id]) poolById[x.id] = { ...x, _part: 'vocab', _grade: g }; });
        (d.listening || []).forEach(x => { if (x && x.id && !poolById[x.id]) poolById[x.id] = { ...x, _part: 'listening', _grade: g }; });
        (d.reading || []).forEach(p => {
          (p.questions || []).forEach(q => {
            if (q && q.id && !poolById[q.id]) poolById[q.id] = { ...q, passageId: p.id, passageTitle: p.title, passage: p.passage, _part: 'reading', _grade: g };
          });
        });
      });
      return poolById;
    }

    // #604: Collect playable Eiken items directly from the leech list (ignoring nextDue) so the review count & launch always match
    function p604GetLeechEikenItems(grade, limit) {
      const F = window.EigoFlowFSRS;
      if (!F || typeof F.getLeechCards !== 'function') return [];
      const ks = kmState();
      const map = ks.fsrsMap || {};
      const g = String(grade || '3');
      const maxN = Number(limit) || 10;
      const leeches = F.getLeechCards(map, { threshold: 3 }) || [];
      if (!leeches.length) return [];
      const poolById = p604BuildEikenPoolById(g);
      const out = [];
      const seen = {};
      leeches.forEach(ent => {
        if (out.length >= maxN || !ent || !ent.key) return;
        const rawId = String(ent.key).replace(/^(ek:|eiken:)/, '');
        if (!rawId || seen[rawId] || !poolById[rawId]) return;
        seen[rawId] = true;
        const item136 = poolById[rawId];
        if (item136._grade && kmGradeRank(item136._grade) > kmGradeRank(g)) return;
        const reason136 = (item136._grade && String(item136._grade) !== g)
          ? `🩹 ${item136._grade}級の基礎復習（何度もつまずいた問題）`
          : '🩹 要復習（何度もつまずいた問題）';
        out.push({ ...item136, _leechLapses: ent.lapses || 0, _pickReason: reason136 });
      });
      return out;
    }
    window.__p604GetLeechEikenItems = p604GetLeechEikenItems;
    window.__p604GetLeechReadyCount = (grade, limit) => {
      const a = p604GetLeechEikenItems(grade, limit);
      return a.length || p105GetDueEikenItems(grade, limit).length;
    };

    // Phase 105 (A3/A5/A7): Collect SR due Eiken items for grade, sorted by lowest Retrievability with Sibling Burying
    function p105GetDueEikenItems(grade, limit) {
      const F = window.EigoFlowFSRS;
      if (!F) return [];
      const ks = kmState();
      const map = ks.fsrsMap || {};
      const g = String(grade || '3');
      const maxN = Number(limit) || 10;
      const examDateStr = (window.EigoFlowExamDate && typeof window.EigoFlowExamDate.normalizeExamDateStr === 'function') ? window.EigoFlowExamDate.normalizeExamDateStr(app.DATA && app.DATA.settings && app.DATA.settings.g3ExamDate) : ((app.DATA && app.DATA.settings && app.DATA.settings.g3ExamDate) || '2027-01-15');
      let picked = F.selectDueCardKeys(map, {
        nowMs: Date.now(),
        prefix: 'ek:',
        grade: g,
        limit: maxN,
        examDateStr
      });
      const poolById = p604BuildEikenPoolById(g);
      const maxRank = kmGradeRank(g);
      const mapPicked = (arr) => {
        const res = [];
        const seen = {};
        (arr || []).forEach(ent => {
          if (res.length >= maxN || !ent || !ent.key) return;
          const rawId = ent.key.slice(3);
          if (!rawId || seen[rawId]) return;
          const it = poolById[rawId];
          if (!it) return;
          // #136: Never leak higher-grade (out-of-scope) items into lower-grade review (e.g. G3 into G5)
          if (it._grade && kmGradeRank(it._grade) > maxRank) return;
          seen[rawId] = true;
          const reason = (it._grade && String(it._grade) !== g)
            ? `🔁 ${it._grade}級の基礎復習（忘れかけ）`
            : '🔁 忘れかけ復習（記憶定着タイミング）';
          res.push({ ...it, _fsrsR: Math.round(ent.r * 100), _pickReason: reason });
        });
        return res;
      };
      let out = mapPicked(picked);
      if (!out.length && maxRank > 1) {
        // #604 + #136: Only fall back to lower/foundation grades (rank <= target grade), never higher grades
        const fallbackPicked = F.selectDueCardKeys(map, {
          nowMs: Date.now(),
          prefix: 'ek:',
          limit: maxN * 3,
          examDateStr
        });
        out = mapPicked(fallbackPicked);
      }
      return out;
    }

    function p105StartFsrsDueReview(grade, opts) {
      const g = String(grade || '3');
      const fromLeech = !!(opts && opts.fromLeechList);
      let dueItems = fromLeech ? p604GetLeechEikenItems(g, 10) : p105GetDueEikenItems(g, 10);
      if (fromLeech && !dueItems.length) {
        dueItems = p105GetDueEikenItems(g, 10);
      }
      if (!dueItems.length) {
        if (!fromLeech && typeof startKumonSrsReview === 'function' && kmGetDueItems().length > 0) {
          startKumonSrsReview();
          return;
        }
        toast(fromLeech
          ? 'このリストに4択で今すぐ出せる問題はありません（各カードの図解・発音から復習できます）'
          : 'いま復習タイミングの問題はありません！');
        return;
      }
      app.ekGrade = (dueItems[0] && dueItems[0]._grade) || g;
      showView('viewEiken');
      stopEikenTimer();
      app.EK = {
        kind: fromLeech ? 'weak' : 'part',
        grade: app.ekGrade,
        partKey: fromLeech ? `g${app.ekGrade}_leech_review` : `g${app.ekGrade}_fsrs_due`,
        title: fromLeech
          ? `🩹 要復習リストから復習（${dueItems.length}問）`
          : `🧠 英検${app.ekGrade}級 今日の忘れかけ復習（${dueItems.length}問）`,
        queue: dueItems,
        idx: 0, ok: 0, ng: 0, missed: [], answered: false
      };
      openEikenStage();
    }

    // ==================== Phase 116: Kumon Zero-Hesitation Print Stack (K3), Strict Repeat (K6), A/B/C/D Time Gate (K7), Speech-Verified Read-Aloud (K12) ====================
    const P116_DAILY_PRINT_GOAL = 5;

    function p117GetPacing(grade) {
      const ks = kmState();
      const g = String(grade || ks.targetGrade || '3');
      const slowCnt = typeof p116GetSlowItemsForGrade === 'function' ? p116GetSlowItemsForGrade(g, 50).length : 0;
      const weakCnt = Object.values(ekWeakMap()).filter(c => c > 0).length;
      if (window.EigoFlowKumonSuite && typeof window.EigoFlowKumonSuite.computeDynamicPacing === 'function') {
        return window.EigoFlowKumonSuite.computeDynamicPacing(ks.audioModeSessions || [], slowCnt, weakCnt);
      }
      return { mode: 'normal', batchSize: 10, readingBatch: 6, dailyGoal: P116_DAILY_PRINT_GOAL, badge: '📘 標準ペース', note: '' };
    }
    function p117OpenPatternDrill(grade) {
      if (!window.EigoFlowKumonSuite) return;
      const g = String(grade || kmState().targetGrade || '3');
      const ks = kmState();
      if (!ks.patternDrillDone) ks.patternDrillDone = {};
      window.EigoFlowKumonSuite.openPatternDrillModal(g, {
        getDoneMap: () => ks.patternDrillDone,
        onAudio: (en) => { if (soundAllowed()) speakNow(en); },
        onSetComplete: (setObj) => {
          ks.patternDrillDone[setObj.id] = { at: Date.now(), grade: setObj.grade };
          p116RecordDailyPrintDone();
          saveData();
          try { renderHome(); } catch (_) {}
        }
      });
    }
    window.p117GetPacing = p117GetPacing;
    window.p117OpenPatternDrill = p117OpenPatternDrill;
    window.p107OpenCoreLogicModal = p107OpenCoreLogicModal;

    function p116GetDailyPrintStats(todayStr, goalOverride) {
      const ks = kmState();
      const t = todayStr || getLocalDateStr(new Date());
      const map = ks.dailyPrintHistory || {};
      const done = Math.max(0, Number(map[t]) || 0);
      const goal = Number(goalOverride) || (typeof p117GetPacing === 'function' ? p117GetPacing().dailyGoal : P116_DAILY_PRINT_GOAL);
      return { today: t, done, goal, remaining: Math.max(0, goal - done), completed: done >= goal, nextNum: done + 1 };
    }

    function p116RecordDailyPrintDone() {
      const ks = kmState();
      const t = getLocalDateStr(new Date());
      if (window.__EIGO_FLOW_READONLY__) return p116GetDailyPrintStats(t);
      if (!ks.dailyPrintHistory) ks.dailyPrintHistory = {};
      ks.dailyPrintHistory[t] = (Number(ks.dailyPrintHistory[t]) || 0) + 1;
      saveData();
      return p116GetDailyPrintStats(t);
    }

    function p116BuildPrintStackBar(stats) {
      const st = stats || p116GetDailyPrintStats();
      const slots = [];
      for (let i = 1; i <= st.goal; i++) {
        const isDone = i <= st.done;
        const isCurr = !st.completed && i === st.done + 1;
        slots.push(el('span', {
          class: 'p116-print-slot' + (isDone ? ' done' : (isCurr ? ' curr' : '')),
          style: isDone
            ? 'display:inline-flex;align-items:center;gap:2px;padding:3px 7px;border-radius:999px;background:#d1fae5;color:#065f46;font-size:0.7rem;font-weight:900;border:1px solid #6ee7b7;'
            : (isCurr
              ? 'display:inline-flex;align-items:center;gap:2px;padding:3px 8px;border-radius:999px;background:#1d4ed8;color:#fff;font-size:0.7rem;font-weight:900;box-shadow:0 2px 6px rgba(29,78,216,0.28);'
              : 'display:inline-flex;align-items:center;gap:2px;padding:3px 7px;border-radius:999px;background:#f1f5f9;color:#64748b;font-size:0.7rem;font-weight:700;border:1px solid #cbd5e1;')
        }, isDone ? `💮${i}枚目` : (isCurr ? `▶${i}枚目` : `○${i}枚目`)));
      }
      if (st.done > st.goal) {
        slots.push(el('span', {
          class: 'p116-print-slot done extra',
          style: 'display:inline-flex;align-items:center;gap:2px;padding:3px 7px;border-radius:999px;background:#fef3c7;color:#92400e;font-size:0.7rem;font-weight:900;border:1px solid #fcd34d;'
        }, `✨追加 +${st.done - st.goal}枚`));
      }
      const headerTxt = st.done > st.goal
        ? `💮 今日 ${st.done}枚完了！（目標 ${st.goal}枚＋追加 ${st.done - st.goal}枚・次は ${st.nextNum}枚目）`
        : (st.completed
          ? `💮 今日の目標 ${st.done}/${st.goal}枚クリア！今日はこれで完了`
          : `📚 今日のプリント（${st.done}/${st.goal}枚 完了 — 次は ${st.nextNum}枚目・押すだけ！）`);
      return el('div', {
        class: 'p116-print-stack',
        style: 'margin-bottom:8px;padding:7px 9px;border-radius:11px;background:#f8fafc;border:1.5px solid #cbd5e1;'
      },
        el('div', { style: 'font-size:0.74rem;font-weight:900;color:#1e293b;margin-bottom:5px;' }, headerTxt),
        el('div', { style: 'display:flex;flex-wrap:wrap;gap:5px;align-items:center;' }, ...slots)
      );
    }

    function p116EvaluateKumonGrade(scorePct, avgMs, stdMs) {
      const sc = Number(scorePct) || 0;
      const aMs = Number(avgMs) || 0;
      const sMs = Math.max(1000, Number(stdMs) || 15000);
      const withinTime = aMs <= 0 || aMs <= sMs;
      if (sc >= 100 && withinTime) {
        return {
          grade: 'A',
          withinTime: true,
          badge: '💮 A評価（100点・標準時間内クリア！）',
          desc: '正確さもスピードも自動化レベル！このまま次のプリントへ進もう。',
          color: '#065f46', bg: '#ecfdf5', border: '#6ee7b7'
        };
      }
      if (sc >= 100 && !withinTime) {
        return {
          grade: 'B',
          withinTime: false,
          badge: '⏱️ B評価（100点・スピード仕上げ推奨）',
          desc: `全問正解！平均 ${(aMs / 1000).toFixed(1)}秒（目標 ${(sMs / 1000).toFixed(0)}秒以内）のため、自動スピード仕上げに登録しました。`,
          color: '#0369a1', bg: '#f0f9ff', border: '#7dd3fc'
        };
      }
      if (sc >= 90) {
        return {
          grade: 'B',
          withinTime,
          badge: '👍 B評価（90点以上・あと一歩でA評価）',
          desc: '惜しいミスをその場で潰して100点自動化へ！',
          color: '#0369a1', bg: '#f0f9ff', border: '#7dd3fc'
        };
      }
      if (sc >= 80) {
        return {
          grade: 'C',
          withinTime,
          badge: '🔁 C評価（80%台・反復で定着させよう）',
          desc: '解ける問題が増えてきました。もう1周すると一気にスラスラになります。',
          color: '#92400e', bg: '#fffbeb', border: '#fcd34d'
        };
      }
      return {
        grade: 'D',
        withinTime,
        badge: '🔥 D評価（80%未満・苦手リベンジ対象）',
        desc: '間違えた問題だけを「苦手リベンジ」でピンポイント克服しよう！',
        color: '#991b1b', bg: '#fef2f2', border: '#fca5a5'
      };
    }

    function p116CollectPoolById(grade) {
      const g = String(grade || '3');
      const d = app.EIKEN_EXAM_DATA[g] || {};
      const poolById = {};
      (d.vocab || []).forEach(x => { if (x && x.id) poolById[x.id] = { ...x, _part: 'vocab' }; });
      (d.order || []).forEach(x => { if (x && x.id) poolById[x.id] = { ...x, _part: 'order' }; });
      (d.carelessDrill || []).forEach(x => { if (x && x.id) poolById[x.id] = { ...x, _part: 'vocab' }; });
      (d.listening || []).forEach(x => { if (x && x.id) poolById[x.id] = { ...x, _part: 'listening' }; });
      (d.reading || []).forEach(p => {
        (p.questions || []).forEach(q => {
          if (q && q.id) poolById[q.id] = { ...q, passageId: p.id, passageTitle: p.title, passage: p.passage, _part: 'reading' };
        });
      });
      return poolById;
    }

    function p116GetSlowItemsForGrade(grade, limit) {
      const ks = kmState();
      const slowM = ks.slowMasterMap || {};
      const g = String(grade || '3');
      const poolById = p116CollectPoolById(g);
      const entries = Object.entries(slowM)
        .filter(([id, meta]) => meta && String(meta.grade || g) === g && poolById[id])
        .sort((a, b) => (Number(b[1].ms) || 0) - (Number(a[1].ms) || 0));
      return entries.slice(0, Number(limit) || 10).map(([id]) => poolById[id]);
    }

    function p116StartSlowSpeedDrill(grade) {
      const g = String(grade || '3');
      const items = p116GetSlowItemsForGrade(g, 10);
      if (!items.length) {
        toast('現在スピード仕上げが必要な問題はありません！');
        return;
      }
      app.ekGrade = g;
      showView('viewEiken');
      stopEikenTimer();
      app.EK = {
        kind: 'part',
        grade: g,
        partKey: `g${g}_slow_speed`,
        title: `⚡ 英検${g}級 標準完成時間・スピード仕上げプリント（${items.length}問）`,
        queue: items,
        idx: 0, ok: 0, ng: 0, missed: [], answered: false
      };
      openEikenStage();
    }

    // Phase 284 (#351): 全問セットやり直しは廃止し、苦手リベンジへ一本化。
    // 既存localStorageデータ（repeatSetMap）は破壊せず後方互換を維持しつつ、表示・出題には使わない。
    function p116QueueRepeatSet(_grade, _title, _ids) {
      return false;
    }

    function p116GetPendingRepeatSet(_grade, _allowSameDay) {
      return null;
    }

    function p116StartRepeatSetDrill(_grade) {
      toast('間違えた問題は「苦手リベンジ」からピンポイントで復習できます！');
      return false;
    }

    function p116VerifyReadAloudMatch(spokenText, targetText, sec, limitSec, wordsTotal) {
      const targetClean = String(targetText || '').toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').trim();
      const targetWords = targetClean.split(/\s+/).filter(Boolean);
      const spokenClean = String(spokenText || '').toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').trim();
      const spokenSet = (typeof p103ExpandTextToTokenSet === 'function')
        ? p103ExpandTextToTokenSet(spokenClean)
        : new Set(spokenClean.split(/\s+/).filter(Boolean));
      const totalW = Math.max(1, targetWords.length);
      let matched = 0;
      targetWords.forEach(w => {
        if (spokenSet.has(w) || spokenSet.has(w.replace(/'s$|s$/, ''))) matched++;
      });
      const matchPct = Math.round((matched / totalW) * 100);
      const minHumanSec = Math.max(3, Math.floor((Math.max(1, Number(wordsTotal) || totalW) / 260) * 60));
      const tooFast = Number(sec) < minHumanSec;
      const withinLimit = Number(sec) <= Number(limitSec);
      const speechVerified = matchPct >= 50;
      return {
        matchPct,
        matched,
        totalW,
        minHumanSec,
        tooFast,
        withinLimit,
        speechVerified,
        passedWithSpeech: withinLimit && !tooFast && speechVerified,
        passedTimerOnly: withinLimit && !tooFast
      };
    }

    window.p116EvaluateKumonGrade = p116EvaluateKumonGrade;
    window.p116VerifyReadAloudMatch = p116VerifyReadAloudMatch;
    window.p116GetDailyPrintStats = p116GetDailyPrintStats;
    window.p116RunNextPrint = function p116RunNextPrint() {
      try { if (typeof window._p261RefreshPlan === 'function') window._p261RefreshPlan(); } catch (_) {}
      try { renderGrade3SprintCard(); } catch (_) {}
      if (typeof window._p116LatestPlanRun === 'function') {
        window._p116LatestPlanRun();
      } else {
        showView('viewHome');
      }
    };

    // Phase 106 (A4): Leech (Lapses >= 3) instant alternative-approach rescue box
    function p106BuildLeechRescueBox(item, fsrsCard, grade) {
      const F = window.EigoFlowFSRS;
      if (!F || !fsrsCard || !F.isLeech(fsrsCard, 3)) return null;
      const g = String(grade || (app.EK && app.EK.grade) || '3');
      const ansText = item && (item.full || (typeof item.ans === 'string' ? item.ans : (Array.isArray(item.opts) ? item.opts[item.ans] : '')));
      const distractors = (item && Array.isArray(item.opts) && typeof item.ans === 'number')
        ? item.opts.filter((_, idx) => idx !== item.ans).slice(0, 3)
        : [];
      const relUnit = (item && (item._part === 'vocab' || item._part === 'order') && typeof ekFindRelatedUnit === 'function')
        ? ekFindRelatedUnit(g, item)
        : null;
      const box = el('div', {
        class: 'p106-leech-box',
        style: 'margin-top:8px;padding:9px 11px;border-radius:10px;background:#fff1f2;border:1.5px solid #fda4af;font-size:0.78rem;color:#881337;'
      },
        el('div', { style: 'font-weight:900;margin-bottom:4px;' }, `🩹 何度も間違える問題（${fsrsCard.lapses}回ミス）— 別の見方で覚えよう！`),
        null,
        (typeof p109BuildWordEpisodeBox === 'function' ? p109BuildWordEpisodeBox([ansText, item && item.q].filter(Boolean).join(' '), true) : null),
        el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;' },
          (ansText && typeof p102OpenPronLabModal === 'function' && soundAllowed())
            ? el('button', {
                type: 'button', class: 'btn xs',
                style: 'background:#ffe4e6;border-color:#fb7185;color:#9f1239;font-weight:800;',
                onclick: () => { sfx.tap(); p102OpenPronLabModal(String(ansText), '🩹 要復習 発音ラボ'); }
              }, '🎙️ 発音＆リンキングで耳と口から定着')
            : el('span', { style: 'font-size:0.74rem;font-weight:700;color:#9f1239;' }, '🤫 声なし対策：正解の英文を頭の中で3回チャンク音読しよう'),
          relUnit
            ? el('button', {
                type: 'button', class: 'btn xs soft',
                style: 'font-weight:800;',
                onclick: () => { sfx.tap(); showView('viewKumon'); startKumonStage(relUnit, 'grammar', false); }
              }, `🔑 関連文法「${relUnit.title}」を30秒確認`)
            : null,
          (() => {
            const hitCore = (typeof p108PickFirstCoreTarget === 'function')
              ? p108PickFirstCoreTarget([ansText, item && item.q].filter(Boolean).join(' '))
              : null;
            return hitCore
              ? el('button', {
                  type: 'button', class: 'btn xs soft',
                  style: 'background:#eef2ff;border-color:#c7d2fe;color:#4338ca;font-weight:800;',
                  onclick: () => { sfx.tap(); p107OpenCoreLogicModal(hitCore.tab, hitCore.id); }
                }, `🧠 イメージ図解で攻略（${hitCore.label}）`)
              : null;
          })()
        )
      );
      return box;
    }

    // Phase 106 (A4): Dedicated Leech Rescue Modal from Home Memory Dashboard
    // =========================================================================

    function kmRecordSrsBase(itemId, isClean) {
      const ks = kmState();
      const now = Date.now();
      const cur = ks.srs[itemId] || { box: 0, nextDue: now };
      const fsrsRes = p104RecordFsrs('km:' + itemId, !!isClean, 0, 0, { domain: 'kumon' });
      if (isClean) {
        const nextBox = Math.min(KM_SRS_DAYS.length - 1, (cur.box || 0) + 1);
        const days = fsrsRes ? fsrsRes.card.intervalDays : KM_SRS_DAYS[nextBox];
        ks.srs[itemId] = { box: nextBox, nextDue: fsrsRes ? fsrsRes.card.nextDue : (now + days * 86400000), lastAt: now };
      } else {
        ks.srs[itemId] = { box: 0, nextDue: fsrsRes ? fsrsRes.card.nextDue : now, lastAt: now };
      }
    }

    function kmGetDueItems() {
      const ks = kmState();
      const now = Date.now();
      const all = kmAllItems();
      const due = [];
      all.forEach(it => {
        const rec = ks.srs[it.id];
        if (rec && rec.nextDue <= now) {
          due.push({ ...it, _overdue: now - rec.nextDue, _box: rec.box || 0 });
        }
      });
      due.sort((a, b) => (a._box - b._box) || (b._overdue - a._overdue));
      return due;
    }

    function startKumonSrsReview() {
      const due = kmGetDueItems();
      if (!due.length) { toast('いま復習タイミングの問題はありません！'); return; }
      app.KM = {
        kind: 'srs_review',
        unit: null, stage: null, grade: due[0].grade,
        recallMode: true,
        title: `🧠 今日の忘れかけ復習（${Math.min(10, due.length)}問）`,
        queue: due.slice(0, 10), idx: 0, cleanCount: 0, missedItems: [],
        curHadMiss: false, itemDone: false, finished: false, autoAdvTimer: null
      };
      showView('viewKumon');
      openKumonTestStage();
    }

    return {
      KM_MISTAKE_META,
      KM_CONTENT_STAGES,
      KM_STAGE_ORDER,
      KM_STAGE_NAMES,
      UNIT_GUIDES,
      KM_SRS_DAYS,
      kmGuideSeen,
      processKumonItemResult,
      kmNormalizeForEval,
      kmAnalyzeAnswerDiff,
      kmClassifyMistakeEntry,
      kmRecordMistakeLog,
      revealGuideKumonAnswer,
      audioHintKumonAnswer,
      submitKumonAnswer,
      hintKumonAnswer,
      kmState,
      kmGradeRank,
      kmIsStageProvisional,
      kmGoalProgress,
      selectTargetGrade,
      kmIsStagePassed,
      kmIsUnitMastered,
      kmIsGradeUnitsAllMastered,
      kmIsGradeUnlocked,
      kmIsUnitUnlocked,
      kmIsStageUnlocked,
      kmGetCurrentGrade,
      kmSyllabifyWord,
      kmRenderUnitGuideBase,
      kmAllItems,
      p104RecordFsrs,
      p105GetDueEikenItems,
      p105StartFsrsDueReview,
      p117GetPacing,
      p117OpenPatternDrill,
      p116GetDailyPrintStats,
      p116RecordDailyPrintDone,
      p116BuildPrintStackBar,
      p116EvaluateKumonGrade,
      p116GetSlowItemsForGrade,
      p116StartSlowSpeedDrill,
      p116QueueRepeatSet,
      p116GetPendingRepeatSet,
      p116StartRepeatSetDrill,
      p116VerifyReadAloudMatch,
      p106BuildLeechRescueBox,
      kmRecordSrsBase,
      kmGetDueItems,
      startKumonSrsReview
    };
  }

  global.EigoFlowKumonCore = {
    create,
    KM_MISTAKE_META,
    KM_CONTENT_STAGES,
    KM_STAGE_ORDER,
    KM_STAGE_NAMES,
    UNIT_GUIDES,
    KM_SRS_DAYS
  };
})(window);
