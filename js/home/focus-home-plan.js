/* Eigo Flow: Focus Home Plan computation module (split from js/app-focus-home.js) */
(function (global) {
  'use strict';

  function create(app) {
    const {
      getLocalDateStr, KUMON_UNITS, $, el, saveData, sfx, toast, showView, renderHome, kmState, p105GetDueEikenItems, p105StartFsrsDueReview, p117GetPacing, p117OpenPatternDrill, p116GetDailyPrintStats, p116BuildPrintStackBar, p116GetSlowItemsForGrade, p116StartSlowSpeedDrill, p116GetPendingRepeatSet, p116StartRepeatSetDrill, p111OpenRapidVocabModal, p107OpenCoreLogicModal, p106BuildMemoryDashboardBox, startKumonStage, startKumonFastScan, stopEikenTimer, ekWeakMap, ekPassedMap, startEikenPart, p68StartMasteryGapScan, p102OpenPronLabModal, openEikenStage, p67ComputeGrowthStats, p94OpenGrammarBridge, kfGetCategories, startEikenWritingInterview, openKotobaFlow, startKotobaFlowStage, openAiCoach, openTenseMaster, setSimpleUiMode, openSpeakModeForTargetGrade, openEikenMenuForTargetGrade, openSpeedChallengeForTargetGrade, openMistakeLogDialog, openGrowthHubView, p9LaunchDiag
    } = app;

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
      const p468FsrsCard = (g) => { const c = Math.min(10, fsrsDueCount), n = Math.min(3, c); return { badge: `🧠 ${g}級 忘れかけ復習`, urgent: true, title: '忘れる前に「忘れかけ復習」を定着！', desc: fsrsDueCount > c ? `忘れかけ全${fsrsDueCount}問のうち今日分は${c}問、まず${n}問から復習します。` : `忘れかけ${c}問のうち、まず${n}問から復習します。`, cta: `忘れかけ復習（まず${n}問）をはじめる`, run: () => actions.fsrsDueReview(g) }; };
      const p470VocabRev = (g) => (window.EigoFlowVocabRevenge && actions.vocabRevenge) ? window.EigoFlowVocabRevenge.buildVocabRevengeCard(kmState(), g, { run: () => actions.vocabRevenge(g) }) : null;

      const p611EffPartSize = (g, part, baseSz) => {
        const pc = typeof p117GetPacing === 'function' ? p117GetPacing(g) : null;
        let eff = pc ? (part === 'reading' ? pc.readingBatch : (pc.mode === 'recovery' ? pc.batchSize : baseSz)) : baseSz;
        if (window.EigoFlowExamPhase && typeof window.EigoFlowExamPhase.computeAdaptiveBatchSize === 'function' && typeof kmState === 'function') {
          eff = window.EigoFlowExamPhase.computeAdaptiveBatchSize(kmState(), eff, { part });
        }
        return Math.max(1, Number(eff) || baseSz);
      };

      const _rm = d => d && Number.isFinite(d.total - d.done) ? `残り ${Math.max(0, d.total - d.done)}${d.unit || '問'}｜` : '';
      if (tg !== '3') {
        const bG0 = ctx.g54Breakdown || { domains: [], completedDomains: 0, totalDomains: 0, nextBridgePair: null, weakCount: 0 };
        const gPreview = (window._p259 && typeof window._p259.buildWeakRevengeQueue === 'function') ? window._p259.buildWeakRevengeQueue(tg) : null;
        const bG = gPreview ? { ...bG0, weakCount: gPreview.sheetCount ?? (gPreview.queue ? gPreview.queue.length : 0), weakTotal: typeof gPreview.totalWeak === 'number' ? gPreview.totalWeak : (Number(gPreview.totalWeakCount || gPreview.sheetCount) || 0) } : { ...bG0, weakTotal: Number(bG0.weakCount) || 0 };
        const listenAudioG = !!(pm[`${tg}_listening_silent`] && !pm[`${tg}_listening_audio`]);
        const nVocabG = p611EffPartSize(tg, 'vocab', 10);
        const nOrderG = p611EffPartSize(tg, 'order', 10);
        const nListenG = p611EffPartSize(tg, 'listening', 10);
        const _mgT = (window.EigoFlowCoreUiData && window.EigoFlowCoreUiData.FOCUS_META_G_TPL) || {};
        const _fmt = (s, n) => String(s || '').replace(/\{tg\}/g, tg).replace(/\{n\}/g, n);
        const _mkG = (k, n, run) => ({ title: _fmt(_mgT[k] && _mgT[k].title, n), desc: _fmt(_mgT[k] && _mgT[k].desc, n), cta: _fmt(_mgT[k] && _mgT[k].cta, n), run });
        const metaG = {
          vocab: _mkG('vocab', nVocabG, () => actions.gPartBatch(tg, 'vocab', 10)),
          order: _mkG('order', nOrderG, () => actions.gPartBatch(tg, 'order', 10)),
          reading: _mkG('reading', 0, () => actions.gPartBatch(tg, 'reading', 6)),
          listening: { title: _fmt(_mgT.listening && _mgT.listening[silent ? 'titleSilent' : 'titleOn'], nListenG), desc: _fmt(_mgT.listening && _mgT.listening[silent ? 'descSilent' : 'descOn'], nListenG), cta: _fmt(_mgT.listening && _mgT.listening[silent ? 'ctaSilent' : 'ctaOn'], nListenG), run: () => actions.gPartBatch(tg, 'listening', 10) },
          gvocab: _mkG('gvocab', 0, () => actions.gVocabAuto(tg))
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
            pG = { badge: `★ おすすめ本線｜${tg}級 ${nextG.label}`, urgent: false, title: m.title, desc: _rm(nextG) + m.desc, cta: m.cta, run: m.run };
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
      const _dmT = (window.EigoFlowCoreUiData && window.EigoFlowCoreUiData.FOCUS_DOMAIN_META_TPL) || {};
      const _fmtD = (s, n) => String(s || '').replace(/\{n\}/g, n);
      const _mkD = (k, n, run) => ({ title: _fmtD(_dmT[k] && _dmT[k].title, n), desc: _fmtD(_dmT[k] && _dmT[k].desc, n), cta: _fmtD(_dmT[k] && _dmT[k].cta, n), run });
      const domainMeta = {
        vocab: _mkD('vocab', nVocab3, actions.vocabBatch || actions.vocab),
        order: _mkD('order', nOrder3, actions.orderBatch || actions.order),
        reading: _mkD('reading', 0, actions.readingBatch || actions.reading),
        listening: { title: _fmtD(_dmT.listening && _dmT.listening[silent ? 'titleSilent' : 'titleOn'], nListen3), desc: _fmtD(_dmT.listening && _dmT.listening[silent ? 'descSilent' : 'descOn'], nListen3), cta: _fmtD(_dmT.listening && _dmT.listening[silent ? 'ctaSilent' : 'ctaOn'], nListen3), run: actions.listeningBatch || actions.listening },
        careless: _mkD('careless', 0, actions.careless),
        writing: _mkD('writing', 0, actions.writingAuto || actions.writing),
        spell: _mkD('spell', 0, actions.spell),
        interview: _mkD('interview', 0, actions.interviewAuto || actions.interview),
        g3vocab: _mkD('g3vocab', 0, actions.g3VocabAuto || actions.vocabTile)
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
            desc: _rm(nextDom) + meta.desc,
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


    return { p85ComputeFocusPlan };
  }

  global.EigoFlowFocusHomePlan = { create };
})(typeof window !== 'undefined' ? window : globalThis);
