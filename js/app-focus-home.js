// 役割: フォーカスホーム（P85/P116今日のベスト1アクション・今日のプリント束・メニュー/学習ドロワー）の計画算出と描画を担当する
// 公開する関数: window.EigoFlowFocusHome (create, p85ComputeFocusPlan, renderGrade3SprintCard)
// 依存先: window.EigoFlowHomeUx, window.EigoFlowKumonPromotion, window.EigoFlowNumericUnify, window.EigoFlowAutoNav, window.EigoFlowApp
(function (global) {
  'use strict';

  const DEFAULT_EXAM_DATE = "2027-01-15";

  function pad2(n) { return String(n).padStart(2, "0"); }

  function isValidYmd(y, m, d) {
    if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
    if (y < 2020 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function normalizeExamDateStr(raw, nowDate) {
    const now = nowDate && typeof nowDate.getTime === "function" && !Number.isNaN(nowDate.getTime()) ? nowDate : new Date();
    const s = String(raw || "").trim();
    if (!s) return DEFAULT_EXAM_DATE;
    const full = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
    if (full) {
      const y = Number(full[1]), m = Number(full[2]), d = Number(full[3]);
      if (isValidYmd(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
      return DEFAULT_EXAM_DATE;
    }
    const md = s.match(/^(\d{1,2})[-\/](\d{1,2})$/);
    if (md) {
      const m = Number(md[1]), d = Number(md[2]);
      const ny = now.getFullYear(), nm = now.getMonth() + 1, nd = now.getDate();
      const todayUtc = Date.UTC(ny, nm - 1, nd);
      let y = ny;
      if (isValidYmd(y, m, d)) {
        const candUtc = Date.UTC(y, m - 1, d);
        if (candUtc < todayUtc) y = ny + 1;
        if (isValidYmd(y, m, d)) return `${y}-${pad2(m)}-${pad2(d)}`;
      }
      return DEFAULT_EXAM_DATE;
    }
    return DEFAULT_EXAM_DATE;
  }

  function computeExamCountdown(raw, nowDate) {
    const now = nowDate && typeof nowDate.getTime === "function" && !Number.isNaN(nowDate.getTime()) ? nowDate : new Date();
    const rawStr = String(raw || "").trim();
    const examDateStr = normalizeExamDateStr(raw, now);
    const parts = examDateStr.split("-").map(Number);
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const examUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    const daysLeft = Math.round((examUtc - todayUtc) / 86400000);
    const daysLabel = daysLeft > 0 ? `あと ${daysLeft}日` : (daysLeft === 0 ? "🔥 試験当日！" : "受験お疲れさま！");
    const mmdd = examDateStr.slice(5).replace("-", "/");
    const isPast = daysLeft < 0;
    const wasHealed = Boolean(rawStr && rawStr !== examDateStr);
    return {
      examDateStr,
      daysLeft,
      daysLabel,
      mmdd,
      isPast,
      wasHealed,
      badgeText: isPast ? `📅 ${mmdd}（試験日を確認）` : `📅 ${mmdd} まで ${daysLabel}`
    };
  }

  function healExamDateSettings(settings, nowDate) {
    if (!settings || typeof settings !== "object") {
      return { changed: false, examDateStr: DEFAULT_EXAM_DATE };
    }
    const raw = settings.g3ExamDate || settings.examDate;
    const examDateStr = normalizeExamDateStr(raw, nowDate);
    let changed = false;
    if (settings.g3ExamDate !== examDateStr) {
      settings.g3ExamDate = examDateStr;
      changed = true;
    }
    if (settings.examDate && settings.examDate !== examDateStr) {
      settings.examDate = examDateStr;
      changed = true;
    }
    return { changed, examDateStr };
  }

  global.EigoFlowExamDate = { DEFAULT_EXAM_DATE, normalizeExamDateStr, computeExamCountdown, healExamDateSettings };

  function create(app) {
    const {
      getLocalDateStr, KUMON_UNITS, $, el, saveData, sfx, toast, showView, renderHome, kmState, p105GetDueEikenItems, p105StartFsrsDueReview, p117GetPacing, p117OpenPatternDrill, p116GetDailyPrintStats, p116BuildPrintStackBar, p116GetSlowItemsForGrade, p116StartSlowSpeedDrill, p116GetPendingRepeatSet, p116StartRepeatSetDrill, p111OpenRapidVocabModal, p107OpenCoreLogicModal, p106BuildMemoryDashboardBox, startKumonStage, startKumonFastScan, stopEikenTimer, ekWeakMap, ekPassedMap, startEikenPart, p68StartMasteryGapScan, p102OpenPronLabModal, openEikenStage, p67ComputeGrowthStats, p94OpenGrammarBridge, kfGetCategories, startEikenWritingInterview, openKotobaFlow, startKotobaFlowStage, openAiCoach, openTenseMaster, setSimpleUiMode, openSpeakModeForTargetGrade, openEikenMenuForTargetGrade, openSpeedChallengeForTargetGrade, openMistakeLogDialog, openGrowthHubView, p9LaunchDiag
    } = app;

    let p85DrawerOpen = false;

    function p85ComputeFocusPlan(ctx) {
      const { tg, silent, g3WeakCount, fsrsDueCount, pm, listenNeedsAudio, doneCnt, totalParts, actions } = ctx;
      const pluginCands = (window.EigoFlowAutoNavHooks && typeof window.EigoFlowAutoNavHooks.evaluate === 'function')
        ? window.EigoFlowAutoNavHooks.evaluate(ctx)
        : [];
      const topPlugin = pluginCands[0] || null;
      const p468Slot = ((Number(ctx.todayPrintDone) || 0) % 5 + 5) % 5;
      const p468HasRot = !!(topPlugin && (Number(topPlugin.priority) || 0) >= 50);
      const p468AllowWeak = window._p482LastFinishedKind !== 'weak' && (p468Slot === 2 || p468Slot === 4);
      const p468FsrsFirst = (p468Slot === 0) && (fsrsDueCount || 0) > 0 && !!actions.fsrsDueReview;
      const p468FsrsCard = (g) => ({ badge: `🧠 ${g}級 今日の忘れかけ復習（${fsrsDueCount}問）`, urgent: true, title: `忘れる前に「忘れかけ${Math.min(10, fsrsDueCount)}問」を定着！`, desc: '忘れそうな問題だけを自動ピックアップ。', cta: `忘れかけ復習（${Math.min(10, fsrsDueCount)}問）をはじめる`, run: () => actions.fsrsDueReview(g) });
      const p470VocabRev = (g) => (window.EigoFlowVocabRevenge && actions.vocabRevenge) ? window.EigoFlowVocabRevenge.buildVocabRevengeCard(kmState(), g, { run: () => actions.vocabRevenge(g) }) : null;

      const p611EffPartSize = (g, part, baseSz) => {
        const pc = typeof p117GetPacing === 'function' ? p117GetPacing(g) : null;
        let eff = pc ? (part === 'reading' ? pc.readingBatch : (pc.mode === 'recovery' ? pc.batchSize : baseSz)) : baseSz;
        if (window.EigoFlowExamPhase && typeof window.EigoFlowExamPhase.computeAdaptiveBatchSize === 'function' && typeof kmState === 'function') {
          eff = window.EigoFlowExamPhase.computeAdaptiveBatchSize(kmState(), eff, { part });
        }
        return Math.max(1, Number(eff) || baseSz);
      };

      if (tg !== '3') {
        const bG0 = ctx.g54Breakdown || { domains: [], completedDomains: 0, totalDomains: 0, nextBridgePair: null, weakCount: 0 };
        const gPreview = (window._p259 && typeof window._p259.buildWeakRevengeQueue === 'function') ? window._p259.buildWeakRevengeQueue(tg) : null;
        const bG = gPreview ? { ...bG0, weakCount: gPreview.sheetCount, weakTotal: typeof gPreview.totalWeak === 'number' ? gPreview.totalWeak : (Number(gPreview.totalWeakCount || gPreview.sheetCount) || 0) } : { ...bG0, weakTotal: Number(bG0.weakCount) || 0 };
        const listenAudioG = !!(pm[`${tg}_listening_silent`] && !pm[`${tg}_listening_audio`]);
        const nVocabG = p611EffPartSize(tg, 'vocab', 10);
        const nOrderG = p611EffPartSize(tg, 'order', 10);
        const nListenG = p611EffPartSize(tg, 'listening', 10);
        const metaG = {
          vocab: { title: `${tg}級 短文・会話4択（次の${nVocabG}問）`, desc: `未クリア優先で${nVocabG}問ずつ完全制覇しよう！`, cta: `短文・会話4択（${nVocabG}問）をはじめる`, run: () => actions.gPartBatch(tg, 'vocab', 10) },
          order: { title: `${tg}級 語順整序（次の${nOrderG}問）`, desc: `語順の基本を未クリア優先で${nOrderG}問ずつ完全マスター！`, cta: `語順整序（${nOrderG}問）をはじめる`, run: () => actions.gPartBatch(tg, 'order', 10) },
          reading: { title: `${tg}級 長文読解（次の2題セット）`, desc: '掲示・メール・物語を未クリア優先でサクッと読解！', cta: '長文読解（2題）をはじめる', run: () => actions.gPartBatch(tg, 'reading', 6) },
          listening: { title: silent ? `${tg}級 リスニング（声なしスクリプト・次の${nListenG}問）` : `${tg}級 リスニング（次の${nListenG}問）`, desc: silent ? `声なしモード中なので英文スクリプト付きで未クリア${nListenG}問を攻略！` : `本番形式で耳を鍛えながら未クリア${nListenG}問を完全制覇！`, cta: silent ? `スクリプト${nListenG}問を進める` : `リスニング（${nListenG}問）をはじめる`, run: () => actions.gPartBatch(tg, 'listening', 10) },
          gvocab: { title: `${tg}級 重要単語（次の未クリア単元）`, desc: `英検${tg}級の重要語彙を1単元ずつ確実に定着させよう！`, cta: `次の${tg}級単語ステージへ`, run: () => actions.gVocabAuto(tg) }
        };
        let pG = null;
        if (topPlugin && (Number(topPlugin.priority) || 0) >= 90) {
          pG = topPlugin;
        } else if (bG.weakCount > 0) {
          if (!p468AllowWeak) {
            const cG = (bG.domains || []).find(d => d.done < d.total && metaG[d.id]);
            pG = p468FsrsFirst ? p468FsrsCard(tg) : (p468HasRot ? topPlugin : ((fsrsDueCount || 0) > 0 && actions.fsrsDueReview ? p468FsrsCard(tg) : (cG ? { badge: `★ 本線｜${tg}級 ${cG.label}`, urgent: false, title: metaG[cG.id].title, desc: metaG[cG.id].desc, cta: metaG[cG.id].cta, run: metaG[cG.id].run } : null)));
          }
          if (!pG) {
            const revBatchG = Math.min(Number(ctx.revengeBatchSize) || 5, bG.weakCount);
            const totWeakG = Math.max(bG.weakCount, Number(bG.weakTotal) || bG.weakCount);
            pG = { isRevenge: true, badge: `🔥 ${tg}級 今日のリベンジ ${revBatchG}問（苦手の残り全体 ${totWeakG}問）`, urgent: true, title: `🔥 ${tg}級 苦手だけ集中リベンジ`, desc: '前回まちがえた問題から出題します。', cta: `苦手リベンジ（${revBatchG}問）をはじめる`, run: () => actions.gWeakRevenge(tg) };
          }
        } else if (p468AllowWeak && p470VocabRev(tg)) {
          pG = p470VocabRev(tg);
        } else if ((fsrsDueCount || 0) > 0 && actions.fsrsDueReview) {
          pG = p468FsrsCard(tg);
        } else if ((ctx.slowCount || 0) >= 3 && actions.slowSpeedDrill) {
          pG = { badge: `⚡ ${tg}級 標準完成時間スピード仕上げ（${ctx.slowCount}問）`, urgent: false, title: `正解できたけど時間がかかった${Math.min(10, ctx.slowCount)}問をスラスラ自動化！`, desc: '標準完成時間ゲート。時間内に即答できるまで仕上げます。', cta: `スピード仕上げ（${Math.min(10, ctx.slowCount)}問）`, run: () => actions.slowSpeedDrill(tg) };
        } else if (!silent && listenAudioG) {
          pG = { badge: '🔊 自宅・音声あり仕上げ', urgent: false, title: `${tg}級 リスニングを「音声あり」で仕上げよう！`, desc: '音なしで解いたリスニングを本番の音声で聴いて100点を確実にしよう。', cta: '音声ありリスニングをはじめる', run: () => actions.gPartBatch(tg, 'listening', 10) };
        } else if (topPlugin && (Number(topPlugin.priority) || 0) >= 50) {
          pG = topPlugin;
        } else {
          const rgc559G = window.EigoFlowReadingGrammarCycle || null;
          const lastDomG559 = String(window._p570LastFinishedDomain || window._p482LastFinishedKind || '');
          const candsG = (rgc559G && typeof rgc559G.rankReadingFirstDomains === 'function')
            ? rgc559G.rankReadingFirstDomains(bG.domains || [], { silent, lastDomain: lastDomG559 })
            : (bG.domains || []).filter(dom => dom.done < dom.total).sort((x, y) => (x.done / x.total) - (y.done / y.total));
          const nextG = candsG[0];
          const bpG = bG.nextBridgePair;
          const storyCardG = (rgc559G && typeof rgc559G.pickReadingFirstStoryCard === 'function')
            ? rgc559G.pickReadingFirstStoryCard({ tg, todayPrintDone: ctx.todayPrintDone, lastDomain: lastDomG559, actions, ks: typeof kmState === 'function' ? kmState() : {} })
            : null;
          if (storyCardG) {
            pG = storyCardG;
          } else if (bpG && !bpG.vocabDone && nextG && (nextG.id === 'reading' || nextG.id === 'gvocab')) {
            pG = { badge: `📖 ${tg}級 Step 1/3 単語・熟語を先取り`, urgent: false, title: `まず単語${bpG.wordCount}語を予習 → 長文「${bpG.passageTitle}」へ！`, desc: '次の長文に出る単語・熟語を先に覚えると、文法と内容に100%集中できます！', cta: `Step 1：連動単語（${bpG.wordCount}語）を先取り`, run: () => actions.launchBridgeVocab(bpG.vocabCatId) };
          } else if (bpG && bpG.vocabDone && !bpG.grammarDone && bpG.grammarLabel && nextG && (nextG.id === 'reading' || nextG.id === 'gvocab')) {
            pG = { badge: `🔑 ${tg}級 Step 2/3 カギ文法を1分確認`, urgent: false, title: `次は文法「${bpG.grammarLabel}」を確認 → 長文へ！`, desc: `長文「${bpG.passageTitle}」でそのまま使う文法ルールを1分確認してから読解に進みます。`, cta: 'Step 2：カギ文法を確認して長文へ', run: () => p94OpenGrammarBridge(bpG.passageId, () => actions.gReadingTarget(tg, bpG.passageId)) };
          } else if (bpG && bpG.vocabDone && nextG && nextG.id === 'reading') {
            pG = { badge: `✨ ${tg}級 Step 3/3 全部入りの長文に挑戦！（${nextG.done}/${nextG.total}問）`, urgent: false, title: `単語も文法も準備OK！長文「${bpG.passageTitle}」を攻略！`, desc: `予習した${bpG.wordCount}語と文法がそのまま登場します。実戦の中で完全定着させよう！`, cta: 'Step 3：この長文（連動セット）を解く', run: () => actions.gReadingTarget(tg, bpG.passageId) };
          } else if (nextG && metaG[nextG.id]) {
            const m = metaG[nextG.id];
            pG = { badge: `★ おすすめ本線｜${tg}級 ${nextG.label}`, urgent: false, title: m.title, desc: `残り ${nextG.total - nextG.done}${nextG.unit}｜${m.desc}`, cta: m.cta, run: m.run };
          } else {
            pG = { badge: `👑 ${tg}級全${bG.totalDomains || 5}領域100%制覇！仕上げステージ`, urgent: false, title: silent ? `${tg}級 筆記本番模試にチャレンジ！` : `${tg}級 本番完全模試（CSE換算）にチャレンジ！`, desc: '全領域マスター完了！本番と同じ構成で100点満点をチェックしよう！', cta: `${tg}級 本番模試をはじめる`, run: () => actions.gMock(tg) };
          }
        }
        return {
          ...pG,
          alts: [
            { label: `🏆 ${tg}級本番模試`, run: () => actions.gMock(tg) },
            { label: `📚 ${tg}級単語`, run: () => actions.gVocabAuto(tg) }
          ]
        };
      }

      const b91 = ctx.g3Breakdown || { domains: [], completedDomains: 0, totalDomains: 0 };
      const nVocab3 = p611EffPartSize('3', 'vocab', 10);
      const nOrder3 = p611EffPartSize('3', 'order', 10);
      const nListen3 = p611EffPartSize('3', 'listening', 10);
      const domainMeta = {
        vocab: { title: `3級 短文・会話4択（次の${nVocab3}問）`, desc: `受動態・現在完了・関係代名詞を未クリア優先で${nVocab3}問ずつ完全制覇！`, cta: `短文・会話4択（${nVocab3}問）をはじめる`, run: actions.vocabBatch || actions.vocab },
        order: { title: `3級 語順整序（次の${nOrder3}問）`, desc: `4級→3級の語順ギャップを未クリア優先で${nOrder3}問ずつゼロにしよう！`, cta: `語順整序（${nOrder3}問）をはじめる`, run: actions.orderBatch || actions.order },
        reading: { title: '3級 長文読解（次の2題セット）', desc: '掲示・Eメール・説明文を未クリア優先でサクッと読解マスター！', cta: '長文読解（2題）をはじめる', run: actions.readingBatch || actions.reading },
        listening: { title: silent ? `3級 リスニング（声なしスクリプト・次の${nListen3}問）` : `3級 リスニング（次の${nListen3}問）`, desc: silent ? `声なしモード中なので英文スクリプト付きで未クリア${nListen3}問を攻略！` : `本番と同じ回数制限＋10秒先読みで未クリア${nListen3}問を仕上げよう！`, cta: silent ? `スクリプト${nListen3}問を進める` : `リスニング（${nListen3}問）をはじめる`, run: actions.listeningBatch || actions.listening },
        careless: { title: '3級 まちがい直し（次の10問）', desc: '不規則変化・三単現・頻出熟語のうっかりミスを未クリア優先で確認しよう！', cta: 'まちがい直し（10問）をはじめる', run: actions.careless },
        writing: { title: '3級 英作文・Eメール（未クリアの1題）', desc: '全30題を1題ずつ100点制覇！未クリアの題を自動で開きます。', cta: '次の英作文・Eメールに挑戦', run: actions.writingAuto || actions.writing },
        spell: { title: '3級 スペル0ミス道場（次の10語）', desc: '英作文で減点されない重要50語を未クリア優先で10語ずつ完全習得！', cta: 'スペル道場（10語）をはじめる', run: actions.spell },
        interview: { title: '3級 二次面接（未クリアの1枚）', desc: '全10枚（50問）を1枚ずつ合格レベルへ！未クリアカードを自動で開きます。', cta: '次の二次面接カードに挑戦', run: actions.interviewAuto || actions.interview },
        g3vocab: { title: '3級 重要単語814語（次の未クリア単元）', desc: '英検3級の頻出語彙を1単元ずつ確実に定着させよう！', cta: '次の3級単語ステージへ', run: actions.g3VocabAuto || actions.vocabTile }
      };

      let primary = null;
      let primaryId = '';

      if (topPlugin && (Number(topPlugin.priority) || 0) >= 90) {
        primaryId = topPlugin.id || 'plugin_urgent';
        primary = topPlugin;
      } else if (g3WeakCount > 0) {
        if (!p468AllowWeak) {
          if (p468FsrsFirst || ((fsrsDueCount || 0) > 0 && actions.fsrsDueReview && !p468HasRot)) { primaryId = 'fsrs_due'; primary = p468FsrsCard('3'); }
          else if (p468HasRot) { primaryId = topPlugin.id || 'plugin_rot'; primary = topPlugin; }
          else if ((p468Slot === 1) && (actions.g3VocabAuto || actions.vocabTile)) {
            primaryId = 'g3vocab';
            primary = { badge: '★ 本線｜3級 単語', urgent: false, title: '3級 新しい単語へ進む', desc: '苦手の合間に新しい単語も進めます。', cta: '3級 単語をはじめる', run: actions.g3VocabAuto || actions.vocabTile };
          }
          else if (actions.vocabBatch || actions.vocab) { primaryId = 'vocab'; primary = { badge: '★ 本線｜3級 短文・会話4択', urgent: false, title: '3級 新しい短文・会話4択へ進む', desc: '合間に新しい問題も進めます。', cta: '3級 短文・会話4択をはじめる', run: actions.vocabBatch || actions.vocab }; }
        }
        if (!primary) {
          primaryId = 'weak';
          const revBatch3 = Math.min(Number(ctx.revengeBatchSize) || 5, g3WeakCount);
          primary = { isRevenge: true, badge: `🔥 今日のリベンジ ${revBatch3}問（苦手の残り全体 ${Math.max(g3WeakCount, Number(ctx.g3WeakTotal) || g3WeakCount)}問）`, urgent: true, title: '🔥 3級 苦手だけ集中リベンジ', desc: '前回まちがえた問題から出題します。', cta: `苦手リベンジ（${revBatch3}問）をはじめる`, run: actions.weakRevenge };
        }
      } else if (p468AllowWeak && p470VocabRev('3')) {
        primaryId = 'vocab_revenge';
        primary = p470VocabRev('3');
      } else if ((fsrsDueCount || 0) > 0 && actions.fsrsDueReview) {
        primaryId = 'fsrs_due';
        primary = p468FsrsCard('3');
      } else if ((ctx.slowCount || 0) >= 3 && actions.slowSpeedDrill) {
        primaryId = 'slow_speed';
        primary = {
          badge: `⚡ 3級 標準完成時間スピード仕上げ（${ctx.slowCount}問）`,
          urgent: false,
          title: `正解できたけど時間がかかった${Math.min(10, ctx.slowCount)}問をスラスラ自動化！`,
          desc: '標準完成時間ゲート。基準時間内に即答できるよう仕上げます。',
          cta: `スピード仕上げ（${Math.min(10, ctx.slowCount)}問）`,
          run: () => actions.slowSpeedDrill('3')
        };
      } else if (!silent && listenNeedsAudio) {
        primaryId = 'listening';
        primary = {
          badge: '🔊 自宅・音声あり仕上げ',
          urgent: false,
          title: '3級 リスニングを「音声あり」で仕上げよう！',
          desc: '外出先に音なしで解いたリスニングを、本番の音声で聴いて100点を確実にしよう。',
          cta: '音声ありリスニングをはじめる',
          run: actions.listening
        };
      } else if (topPlugin && (Number(topPlugin.priority) || 0) >= 50) {
        primaryId = topPlugin.id || 'plugin_rot';
        primary = topPlugin;
      } else {
        const rgc559 = window.EigoFlowReadingGrammarCycle || null;
        const lastDom570 = String(window._p570LastFinishedDomain || window._p482LastFinishedKind || '');
        const candidates91 = (rgc559 && typeof rgc559.rankReadingFirstDomains === 'function')
          ? rgc559.rankReadingFirstDomains(b91.domains || [], { silent, lastDomain: lastDom570 })
          : (b91.domains || [])
              .filter(dom => dom.done < dom.total && !(silent && dom.needsAudio))
              .sort((a, b) => (a.done / a.total) - (b.done / b.total));
        if (!(rgc559 && typeof rgc559.rankReadingFirstDomains === 'function') && candidates91.length > 1 && lastDom570 && candidates91[0] && candidates91[0].id === lastDom570) {
          candidates91.push(candidates91.shift());
        }
        const nextDom = candidates91[0];
        const bp = b91.nextBridgePair;
        const storyCard3 = (rgc559 && typeof rgc559.pickReadingFirstStoryCard === 'function')
          ? rgc559.pickReadingFirstStoryCard({ tg: '3', todayPrintDone: ctx.todayPrintDone, lastDomain: lastDom570, actions, ks: typeof kmState === 'function' ? kmState() : {} })
          : null;
        if (storyCard3) {
          primaryId = 'story';
          primary = storyCard3;
        } else if (bp && !bp.vocabDone && nextDom && (nextDom.id === 'reading' || nextDom.id === 'g3vocab')) {
          primaryId = 'g3vocab';
          primary = { badge: `📖 Step 1/3 単語・熟語を先取り（${b91.completedDomains}/${b91.totalDomains}領域制覇）`, urgent: false, title: `まず単語${bp.wordCount}語を予習 → 長文「${bp.passageTitle}」へ！`, desc: '次の長文に出る単語・熟語を先に覚えると、文法と内容に100%集中できます！', cta: `Step 1：連動単語（${bp.wordCount}語）を先取り`, run: () => (actions.launchBridgeVocab ? actions.launchBridgeVocab(bp.vocabCatId) : actions.g3VocabAuto()) };
        } else if (bp && bp.vocabDone && !bp.grammarDone && bp.grammarLabel && nextDom && (nextDom.id === 'reading' || nextDom.id === 'g3vocab')) {
          primaryId = 'reading';
          primary = { badge: `🔑 Step 2/3 カギ文法を1分確認（${b91.completedDomains}/${b91.totalDomains}領域制覇）`, urgent: false, title: `次は文法「${bp.grammarLabel}」を確認 → 長文へ！`, desc: `長文「${bp.passageTitle}」でそのまま使う文法ルールを1分確認してから読解に進みます。`, cta: 'Step 2：カギ文法を確認して長文へ', run: () => p94OpenGrammarBridge(bp.passageId, () => (actions.readingTarget ? actions.readingTarget(bp.passageId) : actions.readingBatch())) };
        } else if (bp && bp.vocabDone && nextDom && nextDom.id === 'reading') {
          primaryId = 'reading';
          primary = { badge: `✨ Step 3/3 全部入りの長文に挑戦！（長文 ${nextDom.done}/${nextDom.total}問）`, urgent: false, title: `単語も文法も準備OK！長文「${bp.passageTitle}」を攻略！`, desc: `予習した${bp.wordCount}語と文法がそのまま登場します。実戦の中で完全定着させよう！`, cta: 'Step 3：この長文（連動セット）を解く', run: () => (actions.readingTarget ? actions.readingTarget(bp.passageId) : actions.readingBatch()) };
        } else if (nextDom && domainMeta[nextDom.id]) {
          const meta = domainMeta[nextDom.id];
          primaryId = nextDom.id;
          primary = {
            badge: `★ おすすめ本線｜3級 ${nextDom.label}`,
            urgent: false,
            title: meta.title,
            desc: `残り ${nextDom.total - nextDom.done}${nextDom.unit}｜${meta.desc}`,
            cta: meta.cta,
            run: meta.run
          };
        } else {
          primaryId = 'mock';
          primary = {
            badge: `👑 3級全${b91.totalDomains || 9}領域100%制覇！仕上げステージ`,
            urgent: false,
            title: silent ? '3級 筆記65分 本番模試にチャレンジ！' : '3級 本番完全模試（CSE換算）にチャレンジ！',
            desc: silent ? '声なしOK！本番と同じ65分・見直しフラグ＆振り返りシート付き。' : '全領域マスター完了！本番と同じ構成で100点満点を維持しよう！',
            cta: silent ? '筆記65分模試をはじめる' : '本番完全模試をはじめる',
            run: actions.mock
          };
        }
      }

      const altCandidates = silent
        ? [
            { id: 'writing', label: '✍ 英作文・Eメール', run: actions.writing },
            { id: 'spell', label: '✍️ スペル0ミス道場', run: actions.spell },
            { id: 'mock', label: '🏆 筆記65分模試', run: actions.mock },
            { id: 'careless', label: '⚡ まちがい直し', run: actions.careless }
          ]
        : [
            { id: 'writing', label: '✍ 英作文・Eメール', run: actions.writing },
            { id: 'mock', label: '🏆 本番模試', run: actions.mock },
            { id: 'interview', label: '🎤 二次面接', run: actions.interview },
            { id: 'spell', label: '✍️ スペル0ミス道場', run: actions.spell }
          ];
      const alts = altCandidates.filter(c => c.id !== primaryId).slice(0, 2);

      return { ...primary, alts };
    }

    function renderGrade3SprintCard() {
      const box = $('p50SprintCard');
      if (!box) return;
      const s = app.DATA.settings;
      const ksP51 = kmState();
      const tg = ksP51.targetGrade || s.homeTargetGrade || '3';
      const healedExam = healExamDateSettings(s);
      if (healedExam.changed) saveData();
      const examCountdown = computeExamCountdown(s.g3ExamDate || s.examDate);
      const examDateStr = examCountdown.examDateStr;
      const daysLeft = examCountdown.daysLeft;
      const daysLabel = examCountdown.daysLabel;

      const pm = typeof ekPassedMap === 'function' ? ekPassedMap() : {};
      const wm = typeof ekWeakMap === 'function' ? ekWeakMap() : {};
      const g3WeakPreview = (window._p259 && typeof window._p259.buildWeakRevengeQueue === 'function') ? window._p259.buildWeakRevengeQueue('3') : null;
      const g3WeakRawTotal = Object.keys(wm).filter(k => wm[k] > 0 && /^(?:e[vorlw]3_|cd3_)/.test(k)).length;
      const g3WeakCount = g3WeakPreview ? g3WeakPreview.sheetCount : g3WeakRawTotal;
      const g3WeakTotal = g3WeakPreview && typeof g3WeakPreview.totalWeak === 'number' ? g3WeakPreview.totalWeak : Math.max(g3WeakRawTotal, g3WeakCount);
      const d3 = app.EIKEN_EXAM_DATA['3'] || { vocab: [], order: [], reading: [], listening: [], writing: [] };
      const mwfHome = window.EigoFlowMockWritingFlow;
      const practiceReading3 = (mwfHome && typeof mwfHome.filterOutMockReserved === 'function')
        ? mwfHome.filterOutMockReserved('3', 'reading', d3.reading || [], app.EIKEN_EXAM_DATA)
        : (d3.reading || []);
      const readQCount = practiceReading3.reduce((acc, p) => acc + (p.questions ? p.questions.length : 0), 0);

      const checks = [
        { lbl: '短文4択', ok: !!pm['3_vocab'] },
        { lbl: '語順整序', ok: !!pm['3_order'] },
        { lbl: '長文読解', ok: !!pm['3_reading'] },
        { lbl: 'ライティング', ok: !!pm['3_writing_interview'] },
        { lbl: 'リスニング', ok: !!pm['3_listening'] }
      ];
      const doneCnt = checks.filter(c => c.ok).length;

      const launchG3 = (fn) => {
        if (app.DATA.settings.homeTargetGrade !== '3' || kmState().targetGrade !== '3') {
          app.DATA.settings.homeTargetGrade = '3';
          kmState().targetGrade = '3';
          saveData();
        }
        app.ekGrade = '3';
        sfx.tap();
        fn();
      };

      const startCarelessDrill = (countArg) => launchG3(() => {
        showView('viewEiken');
        const pool = (d3.carelessDrill && d3.carelessDrill.length) ? d3.carelessDrill : ((window.EIGO_FLOW_G3_MASTER && window.EIGO_FLOW_G3_MASTER.carelessDrill) || []);
        if (!pool.length) { startEikenPart('vocab'); return; }
        const nQ = Math.max(1, Number(countArg) || 10);
        const wmLocal = ekWeakMap();
        const smLocal = kmState().eikenSolved || {};
        const ranked = pool.slice().sort((a, b) => {
          const wd = (wmLocal[b.id] || 0) - (wmLocal[a.id] || 0);
          if (wd !== 0) return wd;
          const sd = (smLocal[a.id] || 0) - (smLocal[b.id] || 0);
          return sd !== 0 ? sd : (Math.random() - 0.5);
        });
        const qSet = ranked.slice(0, Math.min(nQ, ranked.length)).map(x => ({ ...x, _part: 'vocab' }));
        stopEikenTimer();
        app.EK = {
          kind: 'part',
          grade: '3',
          partKey: 'g3_careless',
          title: `⚡ 英検3級 ケアレスミス撲滅ドリル（不規則過去分詞＋頻出熟語・${qSet.length}問）`,
          queue: qSet, idx: 0, ok: 0, ng: 0, missed: [], answered: false
        };
        openEikenStage();
      });

      const startWeakOrMixed = () => launchG3(() => {
        showView('viewEiken');
        const built3 = (window._p259 && typeof window._p259.buildWeakRevengeQueue === 'function') ? window._p259.buildWeakRevengeQueue('3', { commit: true }) : { queue: [] };
        const weakItems = built3.queue;
        if (weakItems.length > 0) {
          stopEikenTimer();
          app.EK = {
            kind: 'part',
            grade: '3',
            partKey: 'g3_weak_revenge',
            title: `🔥 英検3級 苦手だけ集中リベンジ（${weakItems.length}問）`,
            queue: weakItems, idx: 0, ok: 0, ng: 0, missed: [], answered: false
          };
          openEikenStage();
        } else {
          const pickRand = (arr, n, part) => (arr || []).slice().sort(() => Math.random() - 0.5).slice(0, n).map(x => ({ ...x, _part: part }));
          const diag = [
            ...pickRand(d3.vocab, 4, 'vocab'),
            ...pickRand(d3.order, 3, 'order'),
            ...pickRand(d3.carelessDrill, 3, 'vocab')
          ];
          if (!diag.length) { startEikenPart('vocab'); return; }
          stopEikenTimer();
          app.EK = {
            kind: 'part',
            grade: '3',
            partKey: 'g3_mixed_diag',
            title: '🎯 英検3級 10問ミックス実力チェック（短文4＋語順3＋ケアレス3）',
            queue: diag, idx: 0, ok: 0, ng: 0, missed: [], answered: false
          };
          openEikenStage();
        }
      });

      const actions = {
        vocab: () => launchG3(() => { showView('viewEiken'); startEikenPart('vocab'); }),
        vocabBatch: () => launchG3(() => { showView('viewEiken'); startEikenPart('vocab', null, { batchSize: p117GetPacing('3').batchSize }); }),
        order: () => launchG3(() => { showView('viewEiken'); startEikenPart('order'); }),
        orderBatch: () => launchG3(() => { showView('viewEiken'); startEikenPart('order', null, { batchSize: p117GetPacing('3').batchSize }); }),
        reading: () => launchG3(() => { showView('viewEiken'); startEikenPart('reading'); }),
        readingBatch: () => launchG3(() => { showView('viewEiken'); startEikenPart('reading', null, { batchSize: p117GetPacing('3').readingBatch }); }),
        readingTarget: (pid) => launchG3(() => { showView('viewEiken'); startEikenPart('reading', null, { batchSize: 6, targetPassageId: pid }); }),
        launchBridgeVocab: (catId) => {
          sfx.tap();
          const pid361 = String(catId || '').startsWith('bridge_') ? String(catId).slice(7) : '';
          if (pid361 && window.EigoFlowReadingGrammarCycle && typeof window.EigoFlowReadingGrammarCycle.setBridgeChain === 'function') {
            const bGram361 = (window.EIGO_FLOW_READING_VOCAB_BRIDGE && typeof window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar === 'function')
              ? window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(pid361)
              : null;
            const goReading361 = () => (tg === '3' ? actions.readingTarget(pid361) : actions.gReadingTarget(tg, pid361));
            window.EigoFlowReadingGrammarCycle.setBridgeChain({
              passageId: pid361,
              grade: tg,
              grammarLabel: (bGram361 && bGram361.label) || '',
              onAfterVocab: () => {
                if (typeof p94OpenGrammarBridge === 'function' && bGram361) p94OpenGrammarBridge(pid361, goReading361);
                else goReading361();
              }
            });
          }
          openKotobaFlow(false);
          if (typeof kfGetCategories === 'function' && typeof startKotobaFlowStage === 'function') {
            const cat = kfGetCategories().find(c => c.id === catId);
            if (cat) startKotobaFlowStage(cat, 1);
          }
        },
        writing: () => launchG3(() => { showView('viewEiken'); startEikenWritingInterview('3'); }),
        writingAuto: () => launchG3(() => { showView('viewEiken'); startEikenWritingInterview('3', 'writing', { autoUnmastered: true }); }),
        writingDaily: (wOpts) => launchG3(() => { showView('viewEiken'); startEikenWritingInterview('3', 'writing', Object.assign({ autoUnmastered: true }, wOpts || {})); }),
        writingQueueItem: (qItem) => launchG3(() => { showView('viewEiken'); startEikenWritingInterview('3', 'writing', { filter: qItem && qItem.type, promptId: qItem && qItem.promptId, pcQueueId: qItem && qItem.id }); }),
        listening: () => launchG3(() => { showView('viewEiken'); startEikenPart('listening'); }),
        listeningBatch: () => launchG3(() => { showView('viewEiken'); startEikenPart('listening', null, { batchSize: p117GetPacing('3').batchSize }); }),
        interview: () => launchG3(() => { showView('viewEiken'); startEikenWritingInterview('3', 'interview'); }),
        interviewAuto: () => launchG3(() => { showView('viewEiken'); startEikenWritingInterview('3', 'interview', { autoUnmastered: true }); }),
        careless: () => startCarelessDrill(10),
        carelessMini: (n) => startCarelessDrill(n || 2),
        weakRevenge: startWeakOrMixed,
        spell: () => { sfx.tap(); if (typeof app.p66StartWritingSpellDojo === 'function') app.p66StartWritingSpellDojo(); },
        mock: () => launchG3(() => { showView('viewEiken'); app.startEikenOfficialFullMock('3', { writtenOnly: !!s.silentMode }); }),
        vocabTile: () => { sfx.tap(); openKotobaFlow(false); },
        vocabRevenge: (g) => { sfx.tap(); openKotobaFlow(false); if (typeof app.startKotobaFlowRevenge === 'function') app.startKotobaFlowRevenge(g || tg); },
        g3VocabAuto: () => actions.gVocabAuto('3'),
        gPartBatch: (g, part, sz) => {
          sfx.tap(); app.ekGrade = g; showView('viewEiken');
          const pc = p117GetPacing(g);
          let effSz = part === 'reading' ? pc.readingBatch : (pc.mode === 'recovery' ? pc.batchSize : sz);
          if (window.EigoFlowExamPhase && typeof window.EigoFlowExamPhase.computeAdaptiveBatchSize === 'function') {
            effSz = window.EigoFlowExamPhase.computeAdaptiveBatchSize(kmState(), effSz, { part });
          }
          startEikenPart(part, null, { batchSize: effSz });
        },
        gReadingTarget: (g, pid) => { sfx.tap(); app.ekGrade = g; showView('viewEiken'); startEikenPart('reading', null, { batchSize: 6, targetPassageId: pid }); },
        gMock: (g) => { sfx.tap(); app.ekGrade = g; showView('viewEiken'); app.startEikenOfficialFullMock(g, { writtenOnly: !!s.silentMode }); },
        gVocabAuto: (g) => {
          sfx.tap(); openKotobaFlow(false);
          if (typeof kfGetCategories === 'function' && typeof startKotobaFlowStage === 'function') {
            const ksKf = kmState(), gCats = kfGetCategories().filter(c => c.grade === g);
            const pick = (window.EigoFlowVocabRevenge?.pickNextVocabStageCat) ? window.EigoFlowVocabRevenge.pickNextVocabStageCat(ksKf, gCats) : (gCats[0] ? { cat: gCats[0], level: 1 } : null);
            if (pick && pick.cat) startKotobaFlowStage(pick.cat, pick.level);
          }
        },
        gWeakRevenge: (g) => {
          sfx.tap(); app.ekGrade = g; showView('viewEiken');
          const builtG = (window._p259 && typeof window._p259.buildWeakRevengeQueue === 'function') ? window._p259.buildWeakRevengeQueue(g, { commit: true }) : { queue: [] };
          const wItems = builtG.queue;
          if (!wItems.length) { startEikenPart('vocab', null, { batchSize: 10 }); return; }
          stopEikenTimer();
          app.EK = { kind: 'part', grade: g, partKey: `g${g}_weak_revenge`, title: `🔥 英検${g}級 苦手リベンジ（${wItems.length}問）`, queue: wItems, idx: 0, ok: 0, ng: 0, missed: [], answered: false };
          openEikenStage();
        },
        fsrsDueReview: (g) => { sfx.tap(); p105StartFsrsDueReview(g || tg); },
        slowSpeedDrill: (g) => { sfx.tap(); p116StartSlowSpeedDrill(g || tg); },
        repeatSetDrill: (g) => { sfx.tap(); p116StartRepeatSetDrill(g || tg); },
        openPatternDrill: (g) => { sfx.tap(); p117OpenPatternDrill(g || tg); },
        openStoryLibrary: (g, opts) => { sfx.tap(); app.p100OpenStoryLibraryModal(g || tg, opts); },
        openDictation: (g) => {
          sfx.tap();
          const gradeKey = String(g || tg || '3');
          const suite = window.EigoFlowStudySuite;
          const stApi = window.EIGO_FLOW_STORY_READERS;
          const stories = (stApi && typeof stApi.getStoriesByGrade === 'function') ? stApi.getStoriesByGrade(gradeKey) : [];
          if (!suite || typeof suite.openSentenceDictationModal !== 'function' || !stories.length) {
            if (typeof toast === 'function') toast('ディクテーションの準備ができませんでした');
            return;
          }
          const ksD = kmState();
          if (!ksD.dictRotIdx || typeof ksD.dictRotIdx !== 'object') ksD.dictRotIdx = {};
          const rotIdx = (Number(ksD.dictRotIdx[gradeKey]) || 0) % stories.length;
          ksD.dictRotIdx[gradeKey] = (rotIdx + 1) % stories.length;
          saveData();
          const picked = stories[rotIdx] || stories[0];
          const scriptText = (picked && Array.isArray(picked.sentences) ? picked.sentences.slice(0, 4).map(x => x.en) : []).join('\n');
          if (!scriptText) return;
          const ctx = (typeof app.p111Ctx === 'function')
            ? app.p111Ctx()
            : { el, $, sfx, toast, soundAllowed: app.soundAllowed || (() => !s.silentMode), speakNow: app.speakNow || (() => {}), saveData, kmState };
          suite.openSentenceDictationModal(ctx, scriptText, picked.title || `英検${gradeKey}級`);
        },
        openPronLab: (g) => {
          sfx.tap();
          const gradeKey = String(g || tg || '3');
          const stApi = window.EIGO_FLOW_STORY_READERS;
          const stories = (stApi && typeof stApi.getStoriesByGrade === 'function') ? stApi.getStoriesByGrade(gradeKey) : [];
          if (!stories.length || typeof p102OpenPronLabModal !== 'function') return;
          const ksL = kmState();
          if (!ksL.k14PronRotIdx || typeof ksL.k14PronRotIdx !== 'object') ksL.k14PronRotIdx = {};
          const dayShift = Math.floor(Date.now() / 86400000);
          const rotIdx = ((Number(ksL.k14PronRotIdx[gradeKey]) || 0) + dayShift) % stories.length;
          ksL.k14PronRotIdx[gradeKey] = ((Number(ksL.k14PronRotIdx[gradeKey]) || 0) + 1) % stories.length;
          saveData();
          const picked = stories[rotIdx] || stories[0];
          const sents = picked && Array.isArray(picked.sentences) ? picked.sentences.slice(0, 5).map(x => x.en) : [];
          if (sents.length) {
            p102OpenPronLabModal(sents, 0, `英検${gradeKey}級 発音＆リンキングラボ（${picked.title || `#${rotIdx + 1}`}）`);
          }
        },
        startK1EasyStart: (es) => {
          sfx.tap();
          const unitId = es && es.startUnitId;
          const unit = unitId ? (KUMON_UNITS || []).find(u => u && u.id === unitId) : null;
          if (unit && typeof startKumonStage === 'function') {
            showView('viewKumon');
            startKumonStage(unit, 'words', false);
            return;
          }
          const g = String((es && es.grade) || tg || '5');
          app.ekGrade = g === '2p' ? '3' : g;
          showView('viewEiken');
          startEikenPart('vocab', null, { batchSize: 10 });
        },
        startPromotionExam: (g) => {
          sfx.tap();
          const gradeKey = String(g || tg || '5');
          app.ekGrade = gradeKey === '2p' ? '3' : gradeKey;
          showView('viewEiken');
          const dG = app.EIKEN_EXAM_DATA[app.ekGrade] || {};
          const pickShuffled = (arr, part, count) => {
            const copy = Array.isArray(arr) ? arr.slice() : [];
            for (let i = copy.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
            }
            return copy.slice(0, count).map(x => ({ ...x, _part: part }));
          };
          const convOrVocab = Array.isArray(dG.conv) && dG.conv.length ? { list: dG.conv, part: 'conv' } : { list: dG.vocab || [], part: 'vocab' };
          const qPool = [
            ...pickShuffled(dG.vocab, 'vocab', 4),
            ...pickShuffled(dG.order, 'order', 3),
            ...pickShuffled(convOrVocab.list, convOrVocab.part, 3)
          ];
          if (!qPool.length) { startEikenPart('vocab', null, { batchSize: 10 }); return; }
          stopEikenTimer();
          app.EK = {
            kind: 'part',
            grade: app.ekGrade,
            partKey: 'k19_promotion_exam',
            title: `🏅 英検${app.ekGrade}級 進級テスト（${qPool.length}問）`,
            queue: qPool, idx: 0, ok: 0, ng: 0, missed: [], answered: false
          };
          openEikenStage();
        },
        exam: () => openEikenMenuForTargetGrade()
      };

      const sessionsP51 = Array.isArray(ksP51.audioModeSessions) ? ksP51.audioModeSessions : [];
      const silentSessCnt = sessionsP51.filter(x => x.silent).length;
      const audioSessCnt = sessionsP51.filter(x => !x.silent).length;
      const listenNeedsAudio = !!(pm['3_listening_silent'] && !pm['3_listening_audio']);

      const g3Breakdown = app.p91ComputeG3MasteryBreakdown(d3);
      const g54Breakdown = tg !== '3' ? app.p93ComputeG54MasteryBreakdown(tg, app.EIKEN_EXAM_DATA[tg] || {}) : null;
      const fsrsDueCount = typeof p105GetDueEikenItems === 'function' ? p105GetDueEikenItems(tg, 50).length : 0;
      const slowCount = typeof p116GetSlowItemsForGrade === 'function' ? p116GetSlowItemsForGrade(tg, 50).length : 0;
      const repeatSet = null;
      const gStats67 = p67ComputeGrowthStats();
      const k19MasteryMap = {};
      ['5', '4', '3'].forEach(g => {
        const gs = gStats67 && gStats67.gradeStats && gStats67.gradeStats[g];
        k19MasteryMap[g] = gs ? Math.round(((Number(gs.pct) || 0) / 100) * 8) : 0;
      });
      const k19Status = (window.EigoFlowKumonPromotion && typeof window.EigoFlowKumonPromotion.computeGradeAheadStatus === 'function')
        ? window.EigoFlowKumonPromotion.computeGradeAheadStatus(app.DATA.settings.learnerSchoolYear || 6, k19MasteryMap, ksP51.promotionPassed || {})
        : null;
      const p117Pacing = p117GetPacing(tg);
      const p116PrintStats = p116GetDailyPrintStats(null, p117Pacing.dailyGoal);
      const p286FormatCoveragePct = (covered, total, rawPct) => {
        if (!total || !covered || covered <= 0) return '0%';
        const p = Number(rawPct) || 0;
        return p <= 0 ? '1%未満' : (p + '%');
      };
      const p286AllowedGrades = tg === '5' ? ['5'] : (tg === '4' ? ['5', '4'] : ['5', '4', '3']);
      let p286DomMasteryInfo = null;
      try {
        let solvedSum = 0;
        let totalSum = 0;
        const ksNow286 = kmState();
        p286AllowedGrades.forEach(g => {
          const snap = (window.EigoFlowMasteryLedger && typeof window.EigoFlowMasteryLedger.computeGradeLedger === 'function')
            ? window.EigoFlowMasteryLedger.computeGradeLedger(ksNow286, g)
            : null;
          const rowGs = snap
            ? { solved: snap.eikenCovered, total: snap.eikenTotal }
            : (gStats67 && gStats67.gradeStats && gStats67.gradeStats[g] ? gStats67.gradeStats[g] : null);
          if (rowGs && Number(rowGs.total) > 0) {
            solvedSum += Math.max(0, Number(rowGs.solved) || 0);
            totalSum += Math.max(1, Number(rowGs.total) || 1);
          }
        });
        if (totalSum > 0) p286DomMasteryInfo = { solved: solvedSum, total: totalSum };
      } catch (_) { p286DomMasteryInfo = null; }
      let reversePlan = null;
      try {
        if (window.EigoFlowHomeUx && typeof window.EigoFlowHomeUx.computePerfectMasteryPrintPlan === 'function') {
          reversePlan = window.EigoFlowHomeUx.computePerfectMasteryPrintPlan(undefined, p286DomMasteryInfo);
        }
      } catch (_) { reversePlan = null; }
      const isRecPacing = p117Pacing.mode === 'recovery';
      const reverseActive = !isRecPacing && !!(reversePlan && daysLeft > 0 && reversePlan.daysLeft > 0 && reversePlan.dailyRecommendedPrints > 0 && reversePlan.dailyRecommendedPrints <= 60);
      const todayGoal = isRecPacing ? p117Pacing.dailyGoal : (reverseActive ? reversePlan.dailyRecommendedPrints : p116PrintStats.goal);
      const todayActualDone = p116PrintStats.done;
      const todayDoneShown = Math.min(p116PrintStats.done, todayGoal);
      const todayGoalMet = todayActualDone >= todayGoal;
      const plan = p85ComputeFocusPlan({
        tg,
        silent: !!s.silentMode,
        g3WeakCount,
        g3WeakTotal,
        fsrsDueCount,
        slowCount,
        repeatSet,
        pm,
        listenNeedsAudio,
        doneCnt,
        totalParts: checks.length,
        g3Breakdown,
        g54Breakdown,
        k19Status,
        todayPrintDone: p116PrintStats.done,
        revengeBatchSize: isRecPacing ? (Number(p117Pacing.batchSize) || 5) : 12,
        examData: app.EIKEN_EXAM_DATA,
        examDateStr,
        getKmState: kmState,
        saveData,
        actions
      });
      // Phase 379 (#611): Align recommended sheet question count with actual adaptive batch size
      if (plan && typeof plan.title === 'string') {
        const p611Part = /短文・会話/.test(plan.title) ? 'vocab' : (/語順整序/.test(plan.title) ? 'order' : (/リスニング/.test(plan.title) ? 'listening' : ''));
        if (p611Part) {
          let eff611 = p117Pacing.mode === 'recovery' ? p117Pacing.batchSize : 10;
          if (window.EigoFlowExamPhase && typeof window.EigoFlowExamPhase.computeAdaptiveBatchSize === 'function') {
            eff611 = window.EigoFlowExamPhase.computeAdaptiveBatchSize(kmState(), eff611, { part: p611Part });
          }
          eff611 = Math.max(1, Number(eff611) || 10);
          if (eff611 !== 10) {
            const swap10 = (str) => String(str || '').replace(/次の10問/g, `次の${eff611}問`).replace(/（10問）/g, `（${eff611}問）`).replace(/10問ずつ/g, `${eff611}問ずつ`).replace(/未クリア10問/g, `未クリア${eff611}問`).replace(/スクリプト10問/g, `スクリプト${eff611}問`);
            plan.title = swap10(plan.title);
            plan.desc = swap10(plan.desc);
            plan.cta = swap10(plan.cta);
          }
        }
      }
      window._p116LatestPlanRun = () => plan.run();
      window._p261RefreshPlan = () => { try { renderHome(); } catch (_) {} };

      const gradeSeg = el('div', { class: 'p85-grade-wrap' },
        el('span', { class: 'p85-grade-lbl' }, '今やる級'),
        el('div', { class: 'p85-grade-seg', role: 'group', 'aria-label': '今やる級を選択' },
          ...['5', '4', '3'].map(g => el('button', {
            type: 'button',
            class: 'p85-grade-btn' + (tg === g ? ' active' : ''),
            'aria-pressed': String(tg === g),
            onclick: () => {
              sfx.tap();
              const changed = tg !== g;
              kmState().targetGrade = g;
              app.DATA.settings.homeTargetGrade = g;
              saveData();
              renderHome();
              if (changed && typeof app.toast === 'function') {
                app.toast(`英検${g}級に切り替えました（おすすめ・進捗%も${g}級用に切り替わります）`);
              }
            }
          }, `${g}級`))
        )
      );

      const modeSeg = el('div', { class: 'p70-mode-seg', role: 'group', 'aria-label': '声あり・声なし切替' },
        el('button', {
          type: 'button',
          class: 'p70-mode-opt' + (!s.silentMode && s.sound ? ' on-voice' : ''),
          'aria-pressed': String(!s.silentMode && !!s.sound),
          onclick: () => { if (window.toggleEigoFlowSilentMode) window.toggleEigoFlowSilentMode(false); }
        }, '🔊 声あり'),
        el('button', {
          type: 'button',
          class: 'p70-mode-opt' + (s.silentMode ? ' on-silent' : ''),
          'aria-pressed': String(!!s.silentMode),
          onclick: () => { if (window.toggleEigoFlowSilentMode) window.toggleEigoFlowSilentMode(true); }
        }, '🤫 声なし')
      );

      const topStrip = el('div', { class: 'p85-top-strip' },
        el('div', { class: 'p85-top-left' },
          gradeSeg,
          el('button', {
            type: 'button',
            id: 'p280ExamDateChip',
            class: 'p50-days-badge p50-days-link',
            'data-exam-chip-mode': tg === '3' ? 'g3-active' : 'g3-ref',
            title: tg === '3' ? 'タップして試験日を確認・変更' : '試験日は3級で設定中です。タップして確認・変更',
            onclick: () => {
              sfx.tap();
              if (!p85DrawerOpen) {
                p85DrawerOpen = true;
                renderGrade3SprintCard();
              }
              setTimeout(() => {
                const det = document.getElementById('p522ExamDateSettings');
                if (det && det.tagName === 'DETAILS') det.open = true;
                const inp = document.getElementById('p228ExamDateInput');
                if (inp) {
                  inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  inp.focus();
                }
              }, 40);
            }
          }, tg === '3'
            ? (examCountdown.isPast ? examCountdown.badgeText : `📅 試験日 ${examCountdown.mmdd} まで ${examCountdown.daysLabel}`)
            : `📅 試験日は3級で設定中（${examCountdown.mmdd}・${examCountdown.daysLabel}）・いまは${tg}級を学習中`)
        ),
        modeSeg
      );

      const p117PacingNote = p117Pacing.mode === 'recovery'
        ? el('div', { class: 'p117-pacing-banner', style: 'margin-bottom:7px;padding:6px 9px;border-radius:10px;background:#fff7ed;border:1.5px solid #fdba74;color:#9a3412;font-size:0.74rem;font-weight:800;' }, `🛟 今日はかるめ（${todayGoal}枚でOK${reversePlan && reversePlan.dailyRecommendedPrints > todayGoal ? `・試験日逆算の通常目安 ${reversePlan.dailyRecommendedPrints}枚は今日はお休み` : ''}）`)
        : null;
      const p116CtaPrefix = reverseActive
        ? (todayDoneShown === 0 ? '▶ 今日のプリントをはじめる：' : '▶ 今日の続きをはじめる：')
        : (p116PrintStats.completed
          ? '▶ 追加練習をする：'
          : `▶ ${p116PrintStats.nextNum}/${p116PrintStats.goal}枚目をはじめる：`);
      const p196FormatCtaLabel = (prefix, rawCta) => {
        const rawStr = String(rawCta || '');
        const rluResume = (window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.getReadLookUpResume === 'function')
          ? window.EigoFlowStudySuite.getReadLookUpResume()
          : null;
        if (rluResume && rawStr.includes('リード＆ルックアップ')) {
          return `▶ リード＆ルックアップの続き（${rluResume.idx + 1}/${rluResume.total}から）`;
        }
        const mikanResHome = (window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.getMikanResume === 'function')
          ? window.EigoFlowStudySuite.getMikanResume(tg)
          : null;
        if (mikanResHome && (rawStr.includes('3秒4択') || String(plan.title || '').includes('3秒4択'))) {
          return `▶ 続きから（${mikanResHome.idx + 1}/${mikanResHome.total}問目）：3秒4択タイムアタック`;
        }
        const cleanCta = (prefix.includes('をはじめる') || prefix.includes('をする') || prefix.includes('もう1枚'))
          ? rawStr.replace(/をはじめる$/, '')
          : rawStr;
        const compactCta = cleanCta.replace(/（(?:次の)?(?:10問|10語|12問|2題|落下4択)）/g, '');
        return `${prefix}${compactCta}`;
      };
      const heroCard = el('div', { class: 'p85-hero-card' },
        p117PacingNote,
        reverseActive ? null : p116BuildPrintStackBar(p116PrintStats),
        el('div', { class: 'p85-hero-badges' },
          el('span', { class: 'p85-hero-badge' + (plan.urgent ? ' urgent' : '') },
            String(plan.badge || '').replace(/(\d+)枚目・/, reverseActive || todayGoalMet ? '' : '$1枚' + '目・').replace(/完全マスター自動ナビ/g, 'おすすめ自動ナビ')),
          s.silentMode ? el('span', { class: 'p85-hero-badge silent' }, '🤫 声なし・無音OK') : null
        ),
        el('h1', { class: 'p85-hero-title' }, todayGoalMet ? '🎉 今日の目標クリア！' : plan.title),
        el('p', { class: 'p85-hero-desc' }, todayGoalMet
          ? '今日は終了してOK！おつかれさま。続けたいときだけ下のボタンから追加練習（任意）へ進めます。'
          : plan.desc),
        el('button', {
          type: 'button',
          class: 'p85-main-cta',
          'data-rec-badge': (plan.isRevenge || /苦手リベンジ|弱点リベンジ/.test(String(plan.cta || '') + String(plan.title || ''))) ? '★ おすすめ' : '★ おすすめ本線',
          'data-goal-met': todayGoalMet ? '1' : '0',
          onclick: () => plan.run()
        }, todayGoalMet ? p196FormatCtaLabel('▶ 追加でもう1枚（任意）：', plan.cta) : p196FormatCtaLabel(p116CtaPrefix, plan.cta)),
        ((() => {
          const mRes = (window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.getMikanResume === 'function')
            ? window.EigoFlowStudySuite.getMikanResume(tg)
            : null;
          if (!mRes) return null;
          const isMikanHero = String(plan.cta || '').includes('3秒4択') || String(plan.title || '').includes('3秒4択');
          if (!isMikanHero) return null;
          return el('div', { class: 'p285-mikan-home-restart-row', style: 'display:flex;justify-content:flex-end;margin-top:6px;' },
            el('button', {
              type: 'button',
              class: 'btn xs soft',
              style: 'min-height:44px;font-size:0.78rem;',
              onclick: () => {
                sfx.tap();
                if (window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.clearMikanResume === 'function') {
                  window.EigoFlowStudySuite.clearMikanResume();
                }
                plan.run();
              }
            }, '最初から')
          );
        })()),
        (() => {
          const vsApi = window.EigoFlowVocabSprint;
          if (!vsApi || typeof vsApi.openHighSpeedVocabSprint !== 'function') return null;
          const vt = typeof vsApi.getTodayVocabTouch === 'function' ? vsApi.getTodayVocabTouch(kmState()) : { todayCount: 0, goal: 100 };
          return el('button', {
            type: 'button',
            id: 'btnHomeVocabSprint',
            class: 'btn soft',
            style: 'width:100%;min-height:44px;margin-top:8px;font-size:0.84rem;font-weight:900;border:1.5px solid #fdba74;background:#fff7ed;color:#9a3412;',
            onclick: () => {
              sfx.tap();
              if (typeof app.p111Ctx === 'function') vsApi.openHighSpeedVocabSprint(app.p111Ctx(), tg, { batchSize: 30 });
            }
          }, `⚡ 隙間時間・高速単語スプリント（${tg}級・30語/約1分｜今日 ${vt.todayCount}/${vt.goal}語）`);
        })(),
        (() => {
          const bdCur = tg === '3' ? g3Breakdown : g54Breakdown;
          const bpCur = bdCur && bdCur.nextBridgePair;
          if (!bpCur || !bpCur.passageId) return null;
          const encCnt = typeof bpCur.grammarEncounters === 'number' ? bpCur.grammarEncounters : 0;
          const encGoal = typeof bpCur.targetEncounters === 'number' ? bpCur.targetEncounters : 3;
          const rgcSum559 = (window.EigoFlowReadingGrammarCycle && typeof window.EigoFlowReadingGrammarCycle.getStoryEncounterSummary === 'function')
            ? window.EigoFlowReadingGrammarCycle.getStoryEncounterSummary(kmState(), tg)
            : null;
          const storyTag559 = (rgcSum559 && rgcSum559.uniqueWords > 0) ? `・多読${rgcSum559.uniqueWords}語` : '';
          const gramTag = (bpCur.grammarLabel ? `${bpCur.grammarLabel}・確認 ${encCnt}/${encGoal}回` : bpCur.passageTitle) + storyTag559;
          return el('button', {
            type: 'button',
            id: 'btnHomeReadingCycle',
            class: 'btn soft',
            style: 'width:100%;min-height:44px;margin-top:6px;font-size:0.82rem;font-weight:900;border:1.5px solid #99f6e4;background:#f0fdfa;color:#115e59;',
            onclick: () => {
              sfx.tap();
              const goRead = () => (tg === '3' ? actions.readingTarget(bpCur.passageId) : actions.gReadingTarget(tg, bpCur.passageId));
              if (!bpCur.vocabDone) {
                actions.launchBridgeVocab(bpCur.vocabCatId);
              } else if (!bpCur.grammarDone && bpCur.grammarLabel && typeof p94OpenGrammarBridge === 'function') {
                p94OpenGrammarBridge(bpCur.passageId, goRead);
              } else {
                goRead();
              }
            }
          }, `📖 連動長文（単語→構文→長文を一気に｜${gramTag}）`);
        })(),
        todayGoalMet
          ? el('details', { class: 'p116-alt-details', style: 'margin-top:8px;' },
              el('summary', { style: 'cursor:pointer;font-size:0.74rem;font-weight:800;color:#64748b;list-style:none;' }, `▸ 追加で練習する（任意・${todayActualDone + 1}枚目）`),
              el('div', { class: 'p85-alt-row', style: 'margin-top:6px;' },
                el('button', { type: 'button', class: 'p85-alt-btn', onclick: () => { sfx.tap(); p117OpenPatternDrill(tg); } }, '🔁 パターンドリル（5連変換）'),
                el('button', { type: 'button', class: 'p85-alt-btn', onclick: () => actions.openDictation(tg) }, `✍️ 1文ディクテーション（${tg}級・約2〜3分）`),
                ...(plan.alts || []).map(a => el('button', {
                  type: 'button',
                  class: 'p85-alt-btn',
                  onclick: () => a.run()
                }, a.label))
              )
            )
          : null
      );

      const todayPillTxt = todayGoalMet
        ? '✅ 今日の目安クリア済み'
        : (reverseActive
          ? `📅 今日 ${todayDoneShown}/${todayGoal}枚（試験日逆算の目安）`
          : `📚 今日のプリント ${todayActualDone}/${todayGoal}枚（次は${todayActualDone + 1}枚目）`);
      const planNote = (tg === '3' && listenNeedsAudio)
        ? el('div', { style: 'margin-top:6px;padding:6px 10px;border-radius:10px;background:#fef3c7;border:1px solid #f59e0b;color:#92400e;font-size:0.74rem;font-weight:800;' },
            '🧭 メモ：リスニングは音なしで実施済み。帰宅後に「🔊 声あり」で仕上げると100点が確実になります！'
          )
        : null;
      let k19BadgeNode = null;
      if (k19Status && window.EigoFlowKumonPromotion && typeof window.EigoFlowKumonPromotion.buildGradeAheadBadgeHtml === 'function') {
        const tmpWrap = document.createElement('div');
        tmpWrap.innerHTML = window.EigoFlowKumonPromotion.buildGradeAheadBadgeHtml(k19Status);
        k19BadgeNode = tmpWrap.firstElementChild;
        if (k19BadgeNode && typeof k19BadgeNode.querySelectorAll === 'function') {
          k19BadgeNode.querySelectorAll('*').forEach(node => {
            if (!node || node.children.length > 0) return;
            const txt = String(node.textContent || '');
            if ((txt.includes('全体の進捗') && reversePlan && typeof reversePlan.overallPct === 'number') || /次の進級テスト|合格ロード|開始〜準備OK|学年設定/.test(txt)) {
              node.style.display = 'none';
            } else if (/｜\s*今日\s*\d+\/\d+枚/.test(txt)) {
              node.textContent = txt.replace(/\s*｜\s*今日\s*\d+\/\d+枚/g, '');
            }
            const curT = String(node.textContent || '');
            const goalM = curT.match(/目標：英検([543])級/);
            if (goalM && goalM[1] !== String(tg)) {
              node.textContent = curT.replace(/目標：英検[543]級/, `今やる級：英検${tg}級（現在地：英検${goalM[1]}級）`);
            }
            if (isRecPacing && curT.includes('逆算：今日 ')) {
              node.textContent = `🛟 今日は回復優先 ${todayGoal}枚（今日 ${todayActualDone}/${todayGoal}枚｜通常目安 ${reversePlan ? reversePlan.dailyRecommendedPrints : 30}枚）`;
            }
          });
        }
      }

      const vocabTouch360 = (window.EigoFlowVocabSprint && typeof window.EigoFlowVocabSprint.getTodayVocabTouch === 'function')
        ? window.EigoFlowVocabSprint.getTodayVocabTouch(kmState())
        : null;
      const growthCard67 = el('div', { class: 'p67-growth-card', style: 'margin-top:0;' },
        el('div', { class: 'p67-growth-pills' },
          el('span', { class: 'p67-g-pill' }, todayPillTxt),
          vocabTouch360
            ? el('span', { class: 'p67-g-pill', id: 'p360VocabTouchPill' }, `⚡ 単語接触 ${vocabTouch360.todayCount}/${vocabTouch360.goal}語`)
            : null,
          reversePlan && typeof reversePlan.overallPct === 'number'
            ? el('span', { class: 'p67-g-pill' }, `🎯 全体の進捗 約${reversePlan.overallPct}%（${tg}級・復習の予測込み）`)
            : null
        ),
        k19BadgeNode,
        (() => {
          const buildGradeRow = (g) => {
            const rawGs = gStats67.gradeStats[g];
            const col = g === '5' ? '#10b981' : (g === '4' ? '#3b82f6' : '#7c3aed');
            const ledgerSnap = (window.EigoFlowMasteryLedger && typeof window.EigoFlowMasteryLedger.computeGradeLedger === 'function')
              ? window.EigoFlowMasteryLedger.computeGradeLedger(kmState(), g)
              : null;
            const gs = ledgerSnap
              ? { solved: ledgerSnap.eikenCovered, total: ledgerSnap.eikenTotal, pct: ledgerSnap.eikenCoveragePct }
              : rawGs;
            const confPct = ledgerSnap ? ledgerSnap.eikenConfirmedPct : 0;
            const confCnt = ledgerSnap ? ledgerSnap.eikenConfirmed : 0;
            const covText = p286FormatCoveragePct(gs.solved, gs.total, gs.pct);
            const confText = p286FormatCoveragePct(confCnt, gs.total, confPct);
            const barWidth = gs.solved > 0 ? Math.max(2, gs.pct) : 0;
            const vocabNote = ledgerSnap && ledgerSnap.vocabTarget > 0
              ? `｜単語 ${ledgerSnap.vocabCovered}/${ledgerSnap.vocabTarget}語`
              : '';
            return el('div', { class: 'p67-m-row' },
              el('span', { class: 'p67-m-lbl' }, `${g}級 出題/定着`),
              el('div', { class: 'p67-m-track' },
                el('div', { class: 'p67-m-fill', style: `width:${barWidth}%;background:${col};` })
              ),
              el('span', { class: 'p67-m-val' }, `出題${covText} (${gs.solved}/${gs.total}) 問・定着${confText}${vocabNote}`)
            );
          };
          const otherGrades = ['5', '4', '3'].filter(g => g !== tg);
          return el('div', { class: 'p67-mastery-bars p85-growth-bars' },
            el('details', { class: 'p196-other-grades-details', style: 'margin-top:4px;' },
              el('summary', { style: 'cursor:pointer;font-size:0.72rem;font-weight:800;color:#64748b;list-style:none;' }, `▸ 級別の出題カバー率・定着率を見る（${tg}級・ほかの級｜復習予測を含まない実数）`),
              el('div', { class: 'p550-pct-diff-note', style: 'font-size:0.68rem;color:#64748b;margin-top:3px;line-height:1.4;' }, '※上の「全体の進捗（復習の予測込み）」は単語・復習プリントも含むため、下の本番出題カバー率より低く表示されます。'),
              el('div', { style: 'margin-top:4px;display:flex;flex-direction:column;gap:4px;' },
                buildGradeRow(tg),
                ...otherGrades.map(buildGradeRow)
              )
            )
          );
        })(),
        planNote,
        app.p100BuildExamRoadmapBox(tg, tg === '3' ? g3Breakdown : g54Breakdown, reversePlan && typeof reversePlan.overallPct === 'number' ? reversePlan.overallPct : null),
        p106BuildMemoryDashboardBox(tg),
        el('div', { class: 'p270-fold-bundle', style: 'margin-top:6px;display:flex;flex-direction:column;gap:6px;' },
          el('div', { class: 'p159-unit-note', style: 'font-size:0.7rem;color:#64748b;' }, '※ここは本番問題の進捗（1枚＝1セット・基礎カード数は履歴に表示）'),
          el('div', { class: 'p270-detail-pills', style: 'display:flex;flex-wrap:wrap;gap:6px;' },
            el('span', { class: 'p67-g-pill' }, `✨ 苦手克服 ${gStats67.conqueredCount}問`),
            el('span', { class: 'p67-g-pill' }, `👑 100点満点 ${gStats67.perfectCount}回`),
            gStats67.g3Best !== null
              ? el('span', { class: 'p67-g-pill' }, `📈 3級模試 ${gStats67.g3First}→${gStats67.g3Best}点${gStats67.g3Gain > 0 ? ` (+${gStats67.g3Gain})` : ''}`)
              : null
          ),
          (window.EigoFlowMasteryLedger && typeof window.EigoFlowMasteryLedger.buildLedgerDetailsNode === 'function')
            ? window.EigoFlowMasteryLedger.buildLedgerDetailsNode(kmState(), tg)
            : null,
          el('div', { class: 'between', style: 'flex-wrap:wrap;gap:6px;' },
            el('button', {
              type: 'button', class: 'btn xs soft',
              style: 'color:#0369a1;border-color:#bae6fd;background:#f0f9ff;font-weight:800;',
              onclick: () => { sfx.tap(); app.p100OpenStoryLibraryModal(tg, { openList: true }); }
            }, '📚 ストーリー多読（対訳＆音声）'),
            el('button', {
              type: 'button', class: 'btn xs soft',
              'data-core-logic-btn': '1',
              style: 'color:#4338ca;border-color:#c7d2fe;background:#eef2ff;font-weight:800;',
              onclick: () => { sfx.tap(); p107OpenCoreLogicModal('grammar'); }
            }, '🧠 文法イメージ図鑑'),
            el('button', {
              type: 'button', class: 'btn xs soft',
              style: 'color:#065f46;border-color:#86efac;background:#ecfdf5;font-weight:800;',
              onclick: () => { sfx.tap(); p111OpenRapidVocabModal(tg); }
            }, '⚡ 1語1秒・高速単語回転'),
            el('button', {
              type: 'button',
              style: 'background:none;border:none;padding:0;color:#047857;font-size:0.74rem;font-weight:800;text-decoration:underline;cursor:pointer;',
              onclick: () => { sfx.tap(); app.p95OpenLearningMethodModal(); }
            }, '💡 なぜホームのボタンを押すだけで伸びる？（4つのしくみ）')
          )
        )
      );

      const g3Mocks = (Array.isArray(ksP51.mockHistory) ? ksP51.mockHistory : []).filter(m => m && m.grade === '3');
      const mockHistSummary = g3Mocks.slice(-5).map(m =>
        `- ${m.date} | ${m.writtenOnly ? '筆記65分模試' : '完全模試'} | ${m.score}点 | CSE ${m.cse}/${m.maxCse}${m.weakest ? ' | 伸びしろ:' + m.weakest : ''}`
      ).join('\n') || '- まだ模試記録なし';

      const copyImprovementReport = global.EigoFlowFocusHomeCards ? global.EigoFlowFocusHomeCards.create(app).buildImprovementReportCopier({ wm, sessionsP51, examDateStr, daysLabel, s, doneCnt, checks, silentSessCnt, audioSessCnt, listenNeedsAudio, mockHistSummary }) : () => {};

      const examDateCtrl = (window.EigoFlowExamDateUi && typeof window.EigoFlowExamDateUi.buildControl === 'function')
        ? window.EigoFlowExamDateUi.buildControl({
            el, sfx, toast, examDateStr, examCountdown, defaultExamDate: DEFAULT_EXAM_DATE,
            todayGoal, fallbackGoal: p116PrintStats.goal, reversePlan,
            inputId: 'p228ExamDateInput', resetBtnId: 'btnP228ResetExamDate', targetGrade: tg,
            onApplyDate: (nextDate, msg) => {
              const norm = normalizeExamDateStr(nextDate);
              app.DATA.settings.g3ExamDate = norm;
              app.DATA.settings.examDate = norm;
              saveData();
              if (typeof toast === 'function' && msg) toast(msg);
              if (typeof renderHome === 'function') renderHome();
              else renderGrade3SprintCard();
            }
          })
        : null;

      const grid = el('div', { class: 'p50-sprint-grid' },
        el('button', { type: 'button', class: 'p50-sprint-btn', onclick: actions.vocabBatch || actions.vocab },
          el('strong', null, '📝 3級 短文・会話4択'),
          el('span', null, `1回10問（収録${d3.vocab.length}問・練習${((window.EigoFlowMockWritingFlow && typeof window.EigoFlowMockWritingFlow.filterOutMockReserved === 'function') ? window.EigoFlowMockWritingFlow.filterOutMockReserved('3', 'vocab', d3.vocab, app.EIKEN_EXAM_DATA) : d3.vocab).length}問）｜受動態・現在完了・関係代名詞`)
        ),
        el('button', { type: 'button', class: 'p50-sprint-btn', onclick: actions.reading },
          el('strong', null, '📖 ③ 3級 長文読解'),
          el('span', null, `練習${practiceReading3.length}題（${readQCount}問）｜掲示・Eメール・説明文`)
        ),
        el('button', { type: 'button', class: 'p50-sprint-btn', onclick: actions.writing },
          el('strong', null, '✍ 3級 英作文・Eメール'),
          el('span', null, `収録${d3.writing.length}題｜本番解答用紙＋16点自動採点`)
        ),
        el('button', { type: 'button', class: 'p50-sprint-btn', onclick: actions.orderBatch || actions.order },
          el('strong', null, '🧩 3級 語順整序'),
          el('span', null, `1回10問（収録${d3.order.length}問・練習${((window.EigoFlowMockWritingFlow && typeof window.EigoFlowMockWritingFlow.filterOutMockReserved === 'function') ? window.EigoFlowMockWritingFlow.filterOutMockReserved('3', 'order', d3.order, app.EIKEN_EXAM_DATA) : d3.order).length}問）｜4級→3級の語順ギャップ克服`)
        ),
        el('button', {
          type: 'button', class: 'p50-sprint-btn',
          style: 'background: linear-gradient(135deg, #fffbeb, #fef3c7); border-color: #f59e0b;',
          onclick: actions.careless
        },
          el('strong', null, '⚡ ケアレスミス撲滅ドリル'),
          el('span', null, `1回10問（収録${(d3.carelessDrill || []).length || 30}問）｜不規則過去分詞＋頻出熟語`)
        ),
        el('button', {
          type: 'button', class: 'p50-sprint-btn',
          style: 'background: linear-gradient(135deg, #fdf2f8, #fce7f3); border-color: #ec4899;',
          onclick: actions.weakRevenge
        },
          el('strong', null, g3WeakCount > 0 ? `🔥 3級 苦手リベンジ（${g3WeakCount}問）` : '🎯 3級 10問ミックス実力チェック'),
          el('span', null, g3WeakCount > 0 ? '間違えた3級問題だけを優先出題' : '短文・語順・ケアレスの総合10問')
        )
      );

      const { g3SubTools, otherModes, pacingBar, mockTrendBar, utilStrip, activeGradePartBar, g3OnlyNotice, otherGradeSummaryText } = (global.EigoFlowFocusHomeCards ? global.EigoFlowFocusHomeCards.create(app).buildDrawerSections({ ksP51, checks, tg, s, actions, d3, gStats67, launchG3, openSpeakModeForTargetGrade, openSpeedChallengeForTargetGrade, g3Mocks, copyImprovementReport, silentSessCnt, audioSessCnt, examDateCtrl, examDateStr }) : {});

      const otherGradeFold522 = tg !== '3'
        ? el('details', {
            id: 'p522OtherGradeDetails',
            class: 'p522-other-grade-details',
            style: 'margin-top:6px;padding:7px 10px;border-radius:10px;background:var(--surface);border:1px solid var(--border);'
          },
            el('summary', {
              style: 'cursor:pointer;font-size:0.76rem;font-weight:800;color:#475569;list-style:none;min-height:36px;display:flex;align-items:center;'
            }, otherGradeSummaryText || `▸ ほかの級のメニューを開く（3級・ほか）`),
            el('div', { style: 'margin-top:6px;' },
              g3OnlyNotice,
              grid,
              g3SubTools
            )
          )
        : null;

      const drawer = el('div', { class: 'p85-drawer', hidden: !p85DrawerOpen },
        el('div', { class: 'p85-drawer-sec' },
          el('h3', { class: 'p85-drawer-sec-title', id: 'p280DrawerPartTitle' }, tg === '3' ? '🎯 英検3級 パート別・特訓メニュー' : `🎯 英検${tg}級 パート別メニュー（いまは${tg}級）`),
          activeGradePartBar,
          tg !== '3' ? otherGradeFold522 : null,
          tg === '3' ? grid : null,
          tg === '3' ? g3SubTools : null
        ),
        el('div', { class: 'p85-drawer-sec' },
          el('h3', { class: 'p85-drawer-sec-title' }, '📚 技能別トレーニング（5級〜3級）'),
          otherModes
        ),
        el('div', { class: 'p85-drawer-sec' },
          el('h3', { class: 'p85-drawer-sec-title' }, '📊 記録・診断・同期・設定'),
          pacingBar,
          mockTrendBar,
          utilStrip
        )
      );

      const moreToggle = el('button', {
        type: 'button',
        class: 'p85-more-toggle',
        'aria-expanded': String(p85DrawerOpen),
        onclick: () => {
          sfx.tap();
          p85DrawerOpen = !p85DrawerOpen;
          drawer.hidden = !p85DrawerOpen;
          moreToggle.setAttribute('aria-expanded', String(p85DrawerOpen));
          moreToggle.firstChild.textContent = p85DrawerOpen ? '📂 ほかの練習・模試・記録をとじる' : '📂 ほかの練習・模試・記録をえらぶ';
          moreToggle.lastChild.textContent = p85DrawerOpen ? '▲' : `技能別（単語・会話・読解・文法）・${tg}級パート別・設定 ▼`;
        }
      },
        el('span', null, p85DrawerOpen ? '📂 ほかの練習・模試・記録をとじる' : '📂 ほかの練習・模試・記録をえらぶ'),
        el('span', { style: 'font-size:0.75rem;color:var(--muted);' }, p85DrawerOpen ? '▲' : `技能別（単語・会話・読解・文法）・${tg}級パート別・設定 ▼`)
      );

      const partSnap261 = (window._p259 && window._p259.getResumeSnapshot) ? window._p259.getResumeSnapshot(tg) : null;
      const partResumeCard261 = (window._p259 && window._p259.buildHomePartResumeCard) ? window._p259.buildHomePartResumeCard(partSnap261, 'p261-home-resume-card', renderHome, sfx) : null;
      const mikanSnap514 = (window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.getMikanResume === 'function')
        ? window.EigoFlowStudySuite.getMikanResume('all') : null;
      const heroShowsMikan514 = !!(heroCard && heroCard.textContent && heroCard.textContent.includes('3秒4択'));
      const mikanResumeCard514 = (mikanSnap514 && !heroShowsMikan514) ? el('details', {
        class: 'p514-mikan-resume-fold p261-home-resume-card',
        style: 'margin:0;padding:8px 12px;border-radius:12px;background:#fff7ed;border:1.5px solid #fdba74;'
      },
        el('summary', { style: 'cursor:pointer;font-size:0.84rem;font-weight:900;color:#9a3412;list-style:none;' },
          `▸ 途中保存（3秒4択・${mikanSnap514.idx + 1}/${mikanSnap514.total}問目）`
        ),
        el('div', { class: 'row', style: 'gap:8px;margin-top:8px;flex-wrap:wrap;' },
          el('button', {
            type: 'button', class: 'btn primary sm',
            onclick: () => {
              sfx.tap();
              if (window.EigoFlowEntryHubs && typeof window.EigoFlowEntryHubs.openVocabHub === 'function') {
                window.EigoFlowEntryHubs.openVocabHub('quick4', mikanSnap514.grade || tg);
              } else if (window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.openMikanTimeAttackModal === 'function' && typeof app.p111Ctx === 'function') {
                window.EigoFlowStudySuite.openMikanTimeAttackModal(app.p111Ctx(), mikanSnap514.grade || tg);
              } else if (typeof toast === 'function') {
                toast('3秒4択を開けませんでした。単語トレーニングから再開してください');
              }
            }
          }, `▶ 続きから再開（${mikanSnap514.idx + 1}/${mikanSnap514.total}問目）`),
          el('button', {
            type: 'button', class: 'btn xs soft',
            onclick: () => {
              sfx.tap();
              if (window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.clearMikanResume === 'function') {
                window.EigoFlowStudySuite.clearMikanResume();
              }
              if (typeof toast === 'function') toast('🗑 3秒4択の途中保存を破棄しました');
              renderHome();
            }
          }, '最初からやり直す')
        )
      ) : null;
      const pausedLoaded262 = (typeof window._p619LoadPausedMock === 'function') ? window._p619LoadPausedMock() : window._p242PausedMock;
      const pausedMock262 = (pausedLoaded262 && !pausedLoaded262.submitted && Array.isArray(pausedLoaded262.queue) && pausedLoaded262.queue.length > 0) ? pausedLoaded262 : null;
      const mockResumeCard262 = pausedMock262 ? el('div', { class: 'p262-home-mock-resume', style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;background:#fef3c7;border:1.5px solid #f59e0b;' },
        el('div', { style: 'font-size:0.84rem;font-weight:900;color:#92400e;' }, `⏸ 模試の続きがあります（${pausedMock262.grade}級・${(pausedMock262.idx || 0) + 1}/${pausedMock262.queue.length}問）`),
        el('div', { class: 'row', style: 'gap:6px;' },
          el('button', { type: 'button', class: 'btn primary sm', onclick: () => { sfx.tap(); showView('viewEiken'); if (typeof window._p242ResumePausedMock === 'function') window._p242ResumePausedMock(); } }, '▶ 続きから'),
          el('button', { type: 'button', class: 'btn xs soft', onclick: () => { sfx.tap(); if (typeof window._p619ClearPausedMock === 'function') window._p619ClearPausedMock(); else window._p242PausedMock = null; renderHome(); } }, '最初からやり直す')
        )
      ) : null;
      box.replaceChildren(el('div', { class: 'p85-focus-shell' }, topStrip, mockResumeCard262, heroCard, partResumeCard261, mikanResumeCard514, growthCard67, moreToggle, drawer));
      if (typeof window !== 'undefined' && window.innerWidth >= 768 && typeof setTimeout === 'function') {
        setTimeout(() => {
          const hv = document.getElementById('viewHome');
          if (!hv || hv.hidden || document.querySelector('.p35-modal-backdrop')) return;
          const activeTag = String((document.activeElement && document.activeElement.tagName) || '').toUpperCase();
          if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
          const mainCta = heroCard.querySelector('.p85-main-cta');
          if (mainCta && typeof mainCta.focus === 'function') {
            try { mainCta.focus({ preventScroll: true }); } catch (_) {}
          }
        }, 0);
      }
    }


    return {
      p85ComputeFocusPlan,
      renderGrade3SprintCard
    };
  }

  global.EigoFlowFocusHome = { create };
})(window);
