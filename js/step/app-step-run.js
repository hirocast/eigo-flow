// 役割: ステップアップ英文のホーム最適提案・進級マップ・診断/問題進行・結果画面・イベント/キー操作を担当する
// 公開する関数: window.EigoFlowKumonRun (create, updateTodayBestCard, kmFindNextTarget, updateKumonHomeCard, updateKumonKbVisibilityUI, kmGradeStats, renderKumonMap, buildKumonQueue, kmUnitItems, startKumonStage, startKumonScaffold, startKumonPromoTest, startKumonDiagnostic, startKumonFastScan, startKumonGlobalWeakDrill, openKumonTestStage, loadKumonItem, advanceKumonNext, finishKumonRun, getKumonTyper, bindKumonRunEvents, handleKumonKeydown)
// 依存先: window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      KUMON_UNITS, $, cleanEn, el, saveData, soundAllowed, sfx, speakNow, requestSpeak, toast, closeDlg, showView, computeMasks, createTypingController, applySettingsUI, updateDojoKbVisibilityUI, renderHome, renderShunkanLobby, startShunkanDrill, openShunkanFreeTopic, updateScoreKbVisibilityUI, processKumonItemResult, revealGuideKumonAnswer, audioHintKumonAnswer, submitKumonAnswer, hintKumonAnswer, kmState, kmGradeRank, kmIsStageProvisional, kmGoalProgress, selectTargetGrade, kmIsStagePassed, kmIsUnitMastered, kmIsGradeUnitsAllMastered, kmIsUnitUnlocked, kmIsStageUnlocked, kmGetCurrentGrade, kmSyllabifyWord, kmAllItems, kmGetDueItems, startKumonSrsReview, ekWeakMap, ekPassedMap, startEikenMock, startEikenPart, startEikenGlobalWeakDrill, k8BuildUnitEPencilBox, startEikenSpeaking, startEikenWritingInterview, focusActiveTypingInput, syncKmFlowKbForItem
    } = app;

        function updateTodayBestCard() {
      const ks = kmState();
      const tg = ks.targetGrade || '5';
      const gp = kmGoalProgress(tg);
      document.querySelectorAll('[data-home-target]').forEach(b => {
        b.classList.toggle('primary', b.dataset.homeTarget === tg);
      });
      if ($('homeGoalBarVer')) $('homeGoalBarVer').style.width = gp.verifiedPct + '%';
      if ($('homeGoalBarProv')) $('homeGoalBarProv').style.width = gp.provPct + '%';
      if ($('homeGoalBarLeft')) {
        $('homeGoalBarLeft').textContent = `🎯 英検${tg}級 100点到達度：${gp.totalPct}%（あと ${gp.remainPct}%）`;
      }
      if ($('homeGoalBarRight')) {
        $('homeGoalBarRight').textContent = `💯 本合格 ${gp.verifiedPct}%` + (gp.provPct > 0 ? ` ＋ 🏷 仮合格 ${gp.provPct}%` : '');
      }

      const due = kmGetDueItems();
      const weakIds = Object.entries(ks.weak || {}).filter(([, c]) => c > 0);
      const ekWeakIds = Object.entries(ekWeakMap()).filter(([, c]) => c > 0);
      const lowerGrades = ['5', '4', '3'].filter(g => kmGradeRank(g) < kmGradeRank(tg));
      const remLowerScan = lowerGrades.length ? kmAllItems().filter(x => lowerGrades.includes(x.grade) && x.stage === 'grammar' && !ks.scanned[x.id]).length : 0;
      const next = kmFindNextTarget();

      const tagEl = $('todayBestTag');
      const titleEl = $('todayBestTitle');
      const descEl = $('todayBestDesc');
      const btnEl = $('btnTodayBest');
      const btnSrs = $('btnKmHomeSrs');
      if (btnSrs) {
        btnSrs.hidden = due.length === 0;
        btnSrs.textContent = `🧠 忘れかけ復習（${due.length}問）`;
      }
      if (!titleEl || !btnEl) return;

      if (ks.goalMode === '' && tg === '5' && Object.keys(ks.passed).length === 0 && Object.keys(ks.scanned).length === 0) {
        tagEl.textContent = '✨ はじめてガイド';
        titleEl.textContent = 'まずは上の「目標級（5級 / 4級 / 3級）」を選ぼう！';
        descEl.textContent = '目標級を選ぶだけで、下の級の仮合格スキップや抜け漏れ高速確認を自動セットし、最適な問題を出題します。';
        btnEl.textContent = '▶ 英検5級から始める！';
        app.todayBestAction = () => { app.kmViewGrade = '5'; showView('viewKumon'); startKumonStage(KUMON_UNITS[0], 'words', false); };
        return;
      }

      if (due.length > 0) {
        tagEl.textContent = '🧠 今日の復習（最優先）';
        titleEl.textContent = `ちょうど忘れかけの ${due.length}問 を今復習しよう！（約2分）`;
        descEl.textContent = '1日後→3日後→7日後→14日後のベストタイミングで思い出すと、試験当日まで忘れにくい長期記憶になります。';
        btnEl.textContent = `🧠 忘れかけ復習を始める（${Math.min(10, due.length)}問）`;
        app.todayBestAction = startKumonSrsReview;
      } else if (weakIds.length > 0) {
        tagEl.textContent = '🔥 弱点ゼロ化（最優先）';
        titleEl.textContent = `苦手な ${weakIds.length}問 だけ集中的に潰そう！`;
        descEl.textContent = 'ミスした問題をノーミスでクリアすると苦手リストから消え、実力が一気に安定します。';
        btnEl.textContent = `🔥 苦手集中特訓を始める（${weakIds.length}問）`;
        app.todayBestAction = startKumonGlobalWeakDrill;
      } else if (ekWeakIds.length > 0) {
        tagEl.textContent = '📝 本番形式リベンジ（最優先）';
        titleEl.textContent = `英検本番形式で間違えた ${ekWeakIds.length}問 をリベンジ！`;
        descEl.textContent = '4択・長文・リスニング・模試で落とした問題だけ解き直して100点を目指そう。';
        btnEl.textContent = `🔥 本番形式リベンジ（${ekWeakIds.length}問）`;
        app.todayBestAction = startEikenGlobalWeakDrill;
      } else if (ks.goalMode === 'fast_scan' && remLowerScan > 0) {
        tagEl.textContent = `⚡ 英検${tg}級への抜け漏れ確認中`;
        titleEl.textContent = `下の級の抜け漏れ高速確認（残り最短 ${remLowerScan} 問）`;
        descEl.textContent = `1問クリアするごとに到達度（現在${gp.totalPct}%）がプラスで伸びていきます！完了すると自動で英検${tg}級へ進みます。`;
        btnEl.textContent = `⚡ 抜け漏れ高速確認をつづける`;
        app.todayBestAction = () => startKumonFastScan(lowerGrades, lowerGrades.map(g => g + '級').join('＋') + ' 抜け漏れ確認');
      } else if (next.kind === 'stage') {
        tagEl.textContent = '✨ 今日のベストメニュー';
        titleEl.textContent = `次は「${next.unit.title}（${app.KM_STAGE_NAMES[next.stage]}）」`;
        descEl.textContent = '100点満点で次のステップが解放されます。経験者は「⚡ 抜け漏れ高速確認」で一気に駆け上がるのもOK！';
        btnEl.textContent = `▶ ${next.unit.title.split('：')[0]} に挑戦！`;
        app.todayBestAction = () => { app.kmViewGrade = next.unit.grade; showView('viewKumon'); startKumonStage(next.unit, next.stage, false); };
      } else if (next.kind === 'promo') {
        tagEl.textContent = '🎓 進級チャンス！';
        titleEl.textContent = `英検${next.grade}級 進級模擬テストに挑戦しよう！`;
        descEl.textContent = '全単元クリア済みです！本番記憶テストで100点を取って上の級へ昇格しよう。';
        btnEl.textContent = `🎓 英検${next.grade}級 進級テストへ`;
        app.todayBestAction = () => { app.kmViewGrade = next.grade; showView('viewKumon'); startKumonPromoTest(next.grade); };
      } else {
        // Target grade's Kumon foundation is mastered! Next: build true speaking/output mastery (Instant -> Pattern -> Free Speaking) -> Eiken Exam!
        const tgGramIds = kmAllItems().filter(x => x.grade === tg && x.stage === 'grammar').map(x => x.id);
        const remInst = tgGramIds.filter(id => !ks.shunkanMastered[id]).length;
        const tgPats = (app.SHUNKAN_PATTERNS[tg] || []);
        const remPat = tgPats.filter(p => !ks.patternMastered[p.id]).length;
        const tgTopics = (app.SHUNKAN_FREE_TOPICS[tg] || []);
        const remFree = tgTopics.filter(t => !ks.freeSpeakDone[t.id]).length;
        if (remInst > 0) {
          tagEl.textContent = `⚡ 英検${tg}級 瞬間英作文マスターフェーズ`;
          titleEl.textContent = `基礎完了！次は「英検${tg}級 瞬間英作文」（残り ${remInst} 文）`;
          descEl.textContent = `知識を「口から瞬時に出る力」へ仕上げよう！全${tgGramIds.length}文を時間内クリアして真の${tg}級マスターへ！`;
          btnEl.textContent = `⚡ 英検${tg}級 瞬間英作文をスタート！`;
          app.todayBestAction = () => { app.setShGrade(tg); showView('viewShunkan'); renderShunkanLobby(); startShunkanDrill('instant'); };
          return;
        }
        if (remPat > 0) {
          tagEl.textContent = `🔀 英検${tg}級 パターン組み替えフェーズ`;
          titleEl.textContent = `丸暗記を卒業！次は「パターン組み替え」（残り ${remPat} 問）`;
          descEl.textContent = `肯定・否定・疑問・時制変換を自在に操れるようにして、${tg}級の文法を使いこなそう！`;
          btnEl.textContent = `🔀 パターン組み替えをスタート！`;
          app.todayBestAction = () => { app.setShGrade(tg); showView('viewShunkan'); renderShunkanLobby(); startShunkanDrill('pattern'); };
          return;
        }
        if (remFree > 0) {
          const nextTopic = tgTopics.find(t => !ks.freeSpeakDone[t.id]);
          tagEl.textContent = `💬 英検${tg}級 自由スピーキング仕上げ`;
          titleEl.textContent = `${tg}級の表現を使って自由に話そう！（残り ${remFree} テーマ）`;
          descEl.textContent = `5級レベルに逃げず、${tg}級の文法を自分の会話で使いこなして「👑 真の${tg}級マスター」を完成させよう！`;
          btnEl.textContent = `💬 自由スピーキングに挑戦！`;
          app.todayBestAction = () => { app.setShGrade(tg); showView('viewShunkan'); renderShunkanLobby(); if (nextTopic) openShunkanFreeTopic(nextTopic); };
          return;
        }
        // Output mastery complete! Now guide through Eiken Exam Parts -> Full Mock Exam!
        const pm = ekPassedMap();
        const ekParts = [
          { key: 'vocab', label: '短文・会話4択', run: () => { app.ekGrade = tg; showView('viewEiken'); startEikenPart('vocab'); } },
          { key: 'order', label: '語順整序（並び替え）', run: () => { app.ekGrade = tg; showView('viewEiken'); startEikenPart('order'); } },
          { key: 'reading', label: '長文読解', run: () => { app.ekGrade = tg; showView('viewEiken'); startEikenPart('reading'); } },
          { key: 'listening', label: '🎧 リスニングQ&A（男女2役・SVG付）', run: () => { app.ekGrade = tg; showView('viewEiken'); startEikenPart('listening'); } },
          tg === '3'
            ? { key: 'writing_interview', label: '3級 英作文＆二次面接', run: () => { app.ekGrade = '3'; showView('viewEiken'); startEikenWritingInterview('3'); } }
            : { key: 'speaking', label: `${tg}級 英語即答トレーニング`, run: () => { app.ekGrade = tg; showView('viewEiken'); startEikenSpeaking(tg); } }
        ];
        const nextEk = ekParts.find(p => !pm[`${tg}_${p.key}`]);
        if (nextEk) {
          tagEl.textContent = `📝 英検${tg}級 本番実戦フェーズ`;
          titleEl.textContent = `基礎完了！次は「${nextEk.label}」で本番力を仕上げよう`;
          descEl.textContent = `英検${tg}級の単語・熟語・文法はクリア済みです。本番形式を全パート制覇して合格を確実にしよう！`;
          btnEl.textContent = `📝 ${nextEk.label} を開始！`;
          app.todayBestAction = nextEk.run;
        } else {
          const bestMock = ks.mockBest && ks.mockBest[tg];
          tagEl.textContent = bestMock && bestMock.score === 100 ? `👑 英検${tg}級 100点完全制覇！` : `⏱ 英検${tg}級 最終仕上げ！`;
          titleEl.textContent = bestMock && bestMock.score === 100
            ? `英検${tg}級は全パート＆通し模試100点達成済み！`
            : `制限時間つきの「英検${tg}級 通し模擬試験」で最終チェック！`;
          descEl.textContent = bestMock
            ? `通し模試の自己ベスト：${bestMock.score}点（${bestMock.score >= 60 ? '合格圏突破' : '挑戦中'}）。本番と同じ時間で100点を目指そう！`
            : 'すべての基礎単元・本番パートを完了しました！本番制限時間の通し模試で実力を証明しよう。';
          btnEl.textContent = `⏱ 英検${tg}級 通し模擬試験を開始！`;
          app.todayBestAction = () => { app.ekGrade = tg; showView('viewEiken'); startEikenMock(tg); };
        }
      }
    }

    function kmFindNextTarget() {
      const ks = kmState();
      const tg = ks.targetGrade || '5';
      const maxR = kmGradeRank(tg);
      const grades = ['5', '4', '3'].filter(g => kmGradeRank(g) <= maxR);
      // Skip provisionally completed stages in lower grades when finding the active frontier
      for (const g of grades) {
        const units = KUMON_UNITS.filter(u => u.grade === g);
        for (const u of units) {
          for (const st of app.KM_STAGE_ORDER) {
            if (!kmIsStagePassed(u.id, st) && !kmIsStageProvisional(u.id, st)) {
              return { kind: 'stage', unit: u, stage: st };
            }
          }
        }
        if (!ks.gradePassed[g] && kmGradeRank(g) >= maxR) return { kind: 'promo', grade: g };
      }
      // If target grade done but provisional stages remain, suggest verifying them
      for (const g of grades) {
        const units = KUMON_UNITS.filter(u => u.grade === g);
        for (const u of units) {
          for (const st of app.KM_STAGE_ORDER) {
            if (!kmIsStagePassed(u.id, st)) return { kind: 'stage', unit: u, stage: st };
          }
        }
        if (!ks.gradePassed[g]) return { kind: 'promo', grade: g };
      }
      return { kind: 'complete' };
    }

    function updateKumonHomeCard() {
      const ks = kmState();
      const curG = kmGetCurrentGrade();
      const gNames = { '5': '🟢 英検5級', '4': '🔵 英検4級', '3': '🟣 英検3級' };
      const masteredUnits = KUMON_UNITS.filter(u => kmIsUnitMastered(u.id)).length;
      if ($('kmHomeGradeBadge')) {
        $('kmHomeGradeBadge').textContent = ks.gradePassed['3'] ? '👑 中学英語マスター認定！' : `現在の級：${gNames[curG]}`;
      }
      if ($('kmHomeProgBadge')) {
        $('kmHomeProgBadge').textContent = `${masteredUnits} / ${KUMON_UNITS.length} 単元 100点合格`;
      }
      const next = kmFindNextTarget();
      const btnCont = $('btnKmContinue');
      const desc = $('kmHomeNextDesc');
      if (next.kind === 'stage') {
        if (btnCont) btnCont.textContent = `▶ ${next.unit.title.split('：')[0]} ${app.KM_STAGE_NAMES[next.stage]} に挑戦！`;
        if (desc) desc.textContent = `つぎの課題：${next.unit.title}（${app.KM_STAGE_NAMES[next.stage]}）— 全問100点で次が解放されます！`;
      } else if (next.kind === 'promo') {
        if (btnCont) btnCont.textContent = `🎓 英検${next.grade}級 進級テストに挑戦！`;
        if (desc) desc.textContent = `英検${next.grade}級の全単元を100点合格しました！進級テストに合格して上の級へ進もう！`;
      } else {
        if (btnCont) btnCont.textContent = '👑 全級マスター！進級マップを見る';
        if (desc) desc.textContent = '英検5級〜3級の全単元・全進級テストを100点合格しました！';
      }

      const weakIds = Object.entries(ks.weak).filter(([, c]) => c > 0).map(([id]) => id);
      const btnW = $('btnKmWeakDrill');
      if (btnW) {
        btnW.hidden = weakIds.length === 0;
        btnW.textContent = `🔥 苦手集中特訓（${weakIds.length}問）`;
      }
    }

    function updateKumonKbVisibilityUI() {
      const w = $('kmKbWrap');
      const b = $('btnKmKbToggle');
      if (w) w.hidden = !app.dojoKbVisible;
      if (b) b.textContent = `⌨️ 画面キーボード: ${app.dojoKbVisible ? 'ON' : 'OFF'}`;
    }

    function kmGradeStats(grade) {
      const ks = kmState();
      const units = KUMON_UNITS.filter(u => u.grade === grade);
      const totalStages = units.length * app.KM_STAGE_ORDER.length;
      let passedStages = 0;
      units.forEach(u => {
        app.KM_STAGE_ORDER.forEach(st => {
          if (kmIsStagePassed(u.id, st)) passedStages++;
        });
      });
      const promoPassed = !!ks.gradePassed[grade];
      const pct = totalStages > 0 ? Math.round((passedStages / totalStages) * 100) : 0;
      return { units, totalStages, passedStages, promoPassed, pct };
    }

    function renderKumonMap() {
      $('kmMapWrap').hidden = false;
      $('kmTestWrap').hidden = true;
      const ks = kmState();
      document.querySelectorAll('[data-km-grade]').forEach(b => {
        b.classList.toggle('active', b.dataset.kmGrade === app.kmViewGrade);
      });
      document.querySelectorAll('[data-km-target]').forEach(b => {
        b.classList.toggle('primary', b.dataset.kmTarget === ks.targetGrade);
      });

      // Phase 557 (#68): 最上部に「▶ 次はこれ」主ボタン1本を配置
      const nextBox = $('kmNextMainBox');
      const nextT = kmFindNextTarget();
      if (nextBox) {
        let nextLabel = '';
        let nextSub = '';
        let nextFn = null;
        if (nextT && nextT.kind === 'promo') {
          nextLabel = `▶ 次はこれ：英検${nextT.grade}級 進級模擬テスト`;
          nextSub = `英検${nextT.grade}級の全単元クリア済み！仕上げテストへ進めます`;
          nextFn = () => { sfx.tap(); startKumonPromoTest(nextT.grade); };
        } else if (nextT && nextT.unit) {
          const stName = (app.KM_STAGE_NAMES && app.KM_STAGE_NAMES[nextT.stage]) || nextT.stage;
          nextLabel = `▶ 次はこれ：${nextT.unit.title}（${stName}）`;
          nextSub = `英検${nextT.unit.grade}級の現在地からそのまま進められます`;
          nextFn = () => { sfx.tap(); startKumonStage(nextT.unit, nextT.stage, false); };
        } else {
          nextLabel = `▶ 次はこれ：英検${app.kmViewGrade}級 進級模擬テスト`;
          nextSub = '全単元マスター済み！総仕上げに挑戦できます';
          nextFn = () => { sfx.tap(); startKumonPromoTest(app.kmViewGrade); };
        }
        nextBox.replaceChildren(
          el('div', { style: 'font-size:0.78rem;font-weight:800;color:#065f46;margin-bottom:6px;' }, '⭐ 単元マップの本線（迷ったらこれ1本）'),
          el('button', {
            type: 'button',
            id: 'btnKmNextMain',
            class: 'btn primary',
            style: 'width:100%;min-height:48px;font-weight:900;font-size:0.96rem;',
            onclick: nextFn
          }, nextLabel),
          el('div', { style: 'font-size:0.76rem;color:#475569;margin-top:6px;' }, nextSub)
        );
      }

      // Render Fast-Scan Gap Check launcher buttons with live remaining counts
      const scanBtns = $('kmScanBtns');
      if (scanBtns) {
        scanBtns.replaceChildren();
        const countRemMin = (grades) => kmAllItems().filter(x => grades.includes(x.grade) && x.stage === 'grammar' && !ks.scanned[x.id]).length;
        const scopes = [
          { key: '5', label: '🟢 5級 最短スキャン', grades: ['5'] },
          { key: '4', label: '🔵 4級 最短スキャン', grades: ['4'] },
          { key: '54', label: '🚀 5級＋4級 通し（3級準備）', grades: ['5', '4'] },
          { key: '3', label: '🟣 3級 最短スキャン', grades: ['3'] }
        ];
        scopes.forEach(sc => {
          const rem = countRemMin(sc.grades);
          const minTot = sc.grades.length * 48;
          scanBtns.appendChild(el('button', {
            type: 'button',
            class: 'btn sm ' + (sc.key === '54' ? 'primary' : ''),
            onclick: () => { sfx.tap(); startKumonFastScan(sc.grades, sc.label); }
          }, rem === 0 ? `💯 ${sc.label}（確認済）` : `⚡ ${sc.label}（最短${rem}/${minTot}問）`));
        });
        const scannedCnt = Object.keys(ks.scanned).length;
        if (scannedCnt > 0) {
          scanBtns.appendChild(el('button', {
            type: 'button', class: 'btn sm',
            onclick: () => {
              ks.scanned = {};
              saveData();
              renderKumonMap();
              toast('抜け漏れ高速確認の進捗をリセットしました');
            }
          }, '確認済みをリセット'));
        }
      }

      // Eiken Readiness Meter
      const gs = kmGradeStats(app.kmViewGrade);
      const rBox = $('kmReadinessBox');
      rBox.replaceChildren();
      let rCls = 'kumon-readiness';
      let statusLabel = '🌱 スタート前（単語から始めよう）';
      const shGrIds = kmAllItems().filter(x => x.grade === app.kmViewGrade && x.stage === 'grammar').map(x => x.id);
      const shInstDone = shGrIds.filter(id => ks.shunkanMastered[id]).length;
      const shPatArr = (typeof app.SHUNKAN_PATTERNS !== 'undefined' && app.SHUNKAN_PATTERNS[app.kmViewGrade]) ? app.SHUNKAN_PATTERNS[app.kmViewGrade] : [];
      const shPatDone = shPatArr.filter(p => ks.patternMastered[p.id]).length;
      const shFreeArr = (typeof app.SHUNKAN_FREE_TOPICS !== 'undefined' && app.SHUNKAN_FREE_TOPICS[app.kmViewGrade]) ? app.SHUNKAN_FREE_TOPICS[app.kmViewGrade] : [];
      const shFreeDone = shFreeArr.filter(t => ks.freeSpeakDone[t.id]).length;
      const speakingAllMastered = (shInstDone >= shGrIds.length) && (shPatDone >= shPatArr.length) && (shFreeDone >= shFreeArr.length);
      if (gs.promoPassed && gs.pct === 100 && speakingAllMastered) {
        rCls += ' master100';
        statusLabel = `👑 真の英検${app.kmViewGrade}級マスター（知識＋瞬間英作文＋自由会話100%！）`;
      } else if (gs.promoPassed && gs.pct === 100) {
        rCls += ' pass60';
        statusLabel = `⚡ 基礎100%！瞬間英作文(${shInstDone}/${shGrIds.length})・組み替え(${shPatDone}/${shPatArr.length})・自由会話(${shFreeDone}/${shFreeArr.length})で👑完全制覇！`;
      } else if (gs.pct >= 70) {
        rCls += ' pass60';
        statusLabel = `✅ 英検${app.kmViewGrade}級 合格圏突破（合格目安60%超え！満点まであと少し）`;
      } else if (gs.pct >= 40) {
        statusLabel = `📈 合格ライン（60%）接近中（単元テスト100点で仕上げよう）`;
      } else if (gs.pct > 0) {
        statusLabel = `📘 基礎固め中（単語→熟語→文法→単元テストの順で定着）`;
      }
      rBox.className = rCls;
      rBox.appendChild(el('div', { class: 'kumon-readiness-top' },
        el('strong', { style: 'font-size:0.9rem;' }, `📊 英検${app.kmViewGrade}級 単元達成：${gs.pct}% ｜ 🎯 目標(${ks.targetGrade}級)ゴール到達度：${kmGoalProgress(ks.targetGrade).totalPct}%`),
        el('span', { class: 'badge ' + (gs.promoPassed ? 'ok' : (gs.pct >= 70 ? 'ok' : 'muted')) }, statusLabel)
      ));
      rBox.appendChild(el('div', { class: 'kumon-readiness-bar' },
        el('div', { class: 'kumon-readiness-fill', style: `width:${gs.pct}%;` }),
        el('div', { class: 'kumon-readiness-mark60', title: '英検合格ライン目安（60%）' })
      ));
      rBox.appendChild(el('div', { class: 'kumon-readiness-foot' },
        el('span', null, `${gs.passedStages} / ${gs.totalStages} ステージ100点合格（全${gs.units.length * 18}問カバー）`),
        el('span', null, '赤線＝英検合格目安60% ／ 100%＝満点マスター')
      ));

      const list = $('kmUnitList');
      list.replaceChildren();
      const activeUnitIdx = gs.units.findIndex(u => !kmIsUnitMastered(u.id));
      const focusIdx = activeUnitIdx >= 0 ? activeUnitIdx : Math.max(0, gs.units.length - 1);
      const winStart = Math.max(0, focusIdx - 1);
      const winEnd = Math.min(gs.units.length - 1, focusIdx + 1);
      const extraUnitRows = [];
      gs.units.forEach((u, uIdx) => {
        const unlocked = kmIsUnitUnlocked(u);
        const mastered = kmIsUnitMastered(u.id);
        const stagesRow = el('div', { class: 'kumon-stages' });
        app.KM_STAGE_ORDER.forEach(st => {
          const passed = kmIsStagePassed(u.id, st);
          const stUnlocked = kmIsStageUnlocked(u, st);
          const itemRows = st === 'unit_test'
            ? [...u.words, ...u.idioms, ...u.grammar]
            : (u[st] || []);
          const weakCnt = itemRows.filter(r => (ks.weak[r[0]] || 0) > 0).length;
          const isProv = kmIsStageProvisional(u.id, st);
          const isFastTrack = st === 'unit_test' && !passed && stUnlocked && !kmIsStagePassed(u.id, 'grammar');
          let cls = 'stage-pill';
          let icon = '🔒 ';
          if (passed) { cls += ' pass'; icon = '💯 '; }
          else if (isProv) { cls += ' skip'; icon = '🏷 仮:'; }
          else if (isFastTrack) { cls += ' skip'; icon = '⚡ '; }
          else if (stUnlocked && weakCnt > 0) { cls += ' weak'; icon = '🔥 '; }
          else if (stUnlocked) { cls += ' next'; icon = (st === 'unit_test' ? '📝 ' : '▶ '); }
          const label = isFastTrack && !isProv ? '飛び級テスト' : app.KM_STAGE_NAMES[st];
          stagesRow.appendChild(el('button', {
            type: 'button', class: cls, disabled: !stUnlocked,
            onclick: () => { sfx.tap(); startKumonStage(u, st, false); }
          }, icon + label + (weakCnt > 0 && !passed && !isFastTrack ? ` (苦手${weakCnt})` : '')));
        });

        const rowNode = el('div', { class: 'kumon-unit-row' + (!unlocked ? ' locked' : '') + (mastered ? ' mastered' : '') },
          el('div', null,
            el('strong', null, (mastered ? '👑 ' : (!unlocked ? '🔒 ' : '📘 ')) + u.title),
            el('div', { class: 'sub', style: 'font-size:0.76rem;' },
              mastered ? '単語・熟語・文法・記憶単元テストすべて100点合格！'
                : (unlocked ? '単語 → 熟語 → 文法 → 単元テスト（記憶再現）を100点合格しよう' : '前の単元を100点合格すると解放されます'))
          ),
          stagesRow,
          (typeof k8BuildUnitEPencilBox === 'function') ? k8BuildUnitEPencilBox(u) : null
        );
        if (app.kmFreeMode || gs.units.length <= 3 || (uIdx >= winStart && uIdx <= winEnd)) {
          list.appendChild(rowNode);
        } else {
          extraUnitRows.push(rowNode);
        }
      });
      if (extraUnitRows.length > 0) {
        list.appendChild(el('details', { id: 'kmAllUnitsAccordion', class: 'p557-km-all-units' },
          el('summary', { class: 'p557-km-other-summary' }, `📋 ほかの単元をすべて見る（残り${extraUnitRows.length}単元・全${gs.units.length}単元）`),
          el('div', { style: 'margin-top:8px;display:grid;gap:8px;' }, ...extraUnitRows)
        ));
      }

      // Grade Promotion Mock Test Card
      const promo = $('kmPromoCard');
      promo.replaceChildren();
      const allDone = kmIsGradeUnitsAllMastered(app.kmViewGrade);
      const promoPassed = !!ks.gradePassed[app.kmViewGrade];
      const canTakePromo = app.kmFreeMode || allDone;
      promo.className = 'kumon-promo-card' + (canTakePromo ? ' unlocked' : '');
      const nextGradeLabel = app.kmViewGrade === '5' ? '英検4級へ昇格！' : (app.kmViewGrade === '4' ? '英検3級へ昇格！' : '英検5〜3級 100点マスター認定！');
      promo.appendChild(el('div', null,
        el('strong', null, (promoPassed ? '🎓 100点合格済み！' : '🎓 ') + `英検${app.kmViewGrade}級 進級模擬テスト（本番記憶形式・総合15問）`),
        el('div', { class: 'sub', style: 'font-size:0.8rem;' },
          promoPassed ? `100点満点達成！（${nextGradeLabel}）`
            : (canTakePromo ? `60点以上で英検合格圏、100点満点で${nextGradeLabel}（苦手問題が優先出題）`
              : `英検${app.kmViewGrade}級の全8単元（単元テストまで）を100点合格すると解放されます`))
      ));
      promo.appendChild(el('button', {
        type: 'button', class: 'btn soft sm', disabled: !canTakePromo,
        onclick: () => { sfx.tap(); startKumonPromoTest(app.kmViewGrade); }
      }, promoPassed ? '🔄 進級テストをもう一度' : '🎓 進級模擬テストに挑戦'));
    }

    const kumonTyper = createTypingController({
      compact: false,
      boxEl: () => $('kmTypingBox'),
      inputEl: () => $('kmTouchInput'),
      imeEl: () => $('kmImeAlert'),
      wpmEl: () => null,
      accEl: () => null,
      fingerEl: () => $('kmFingerHint'),
      kbEl: () => $('kmKb'),
      onHint: () => {
        if (app.KM) app.KM.curHadMiss = true;
      },
      onMiss: (st) => {
        if (!app.KM) return;
        const isCopyPractice = !!(app.KM.isPractice && !app.KM.enterSubmit && !app.KM.recallMode && !app.KM.scaffoldMode);
        if (isCopyPractice && st && st.miss <= 2) {
          const fb = $('kmFeedback');
          if (fb) fb.textContent = `💡 おしい！そのまま正しい文字を打ち直せばOK（やり直し猶予 ${3 - st.miss}回）`;
          return;
        }
        app.KM.curHadMiss = true;
      },
      onComplete: ({ chars }) => {
        if (!app.KM || app.KM.finished || app.KM.itemDone) return;
        processKumonItemResult(app.KM.queue[app.KM.idx], chars);
      }
    });

    function buildKumonQueue(items) {
      const ks = kmState();
      return items.slice().sort((a, b) => (ks.weak[b.id] || 0) - (ks.weak[a.id] || 0));
    }

    function kmUnitItems(unit, stage) {
      if (stage === 'unit_test') {
        const ks = kmState();
        const pool = [];
        app.KM_CONTENT_STAGES.forEach(st => {
          (unit[st] || []).forEach(r => {
            pool.push({ id: r[0], en: r[1], ja: r[2], note: r[3] || '', unitId: unit.id, grade: unit.grade, stage: st });
          });
        });
        // Prioritize: 1) weak items -> 2) ALL unconfirmed grammar items of this unit -> 3) words/idioms balance (up to 8 Qs)
        const weak = pool.filter(x => (ks.weak[x.id] || 0) > 0).sort((a, b) => (ks.weak[b.id] || 0) - (ks.weak[a.id] || 0));
        const picked = [];
        const used = new Set();
        weak.slice(0, 6).forEach(x => { picked.push(x); used.add(x.id); });
        // Ensure every unscanned grammar item in this unit is actually verified by recall!
        const unscannedGram = pool.filter(x => x.stage === 'grammar' && !ks.scanned[x.id] && !used.has(x.id));
        unscannedGram.forEach(x => {
          if (picked.length < 8) { picked.push(x); used.add(x.id); }
        });
        // Fill up to at least 6 questions with balanced grammar/idioms/words
        ['grammar', 'idioms', 'words'].forEach(st => {
          const cands = pool.filter(x => x.stage === st && !used.has(x.id)).sort(() => Math.random() - 0.5);
          for (let i = 0; i < 2 && picked.length < 6 && i < cands.length; i++) {
            picked.push(cands[i]);
            used.add(cands[i].id);
          }
        });
        pool.filter(x => !used.has(x.id)).forEach(x => { if (picked.length < 6) { picked.push(x); used.add(x.id); } });
        return picked;
      }
      return (unit[stage] || []).map(r => ({
        id: r[0], en: r[1], ja: r[2], note: r[3] || '', unitId: unit.id, grade: unit.grade, stage
      }));
    }

    function startKumonStage(unit, stage, weakOnly) {
      const ks = kmState();
      const raw = kmUnitItems(unit, stage);
      let items = weakOnly ? raw.filter(x => (ks.weak[x.id] || 0) > 0) : raw;
      if (!items.length) items = raw;
      const queue = buildKumonQueue(items);
      const isRecallTest = stage === 'unit_test';
      const isPractice = !isRecallTest && !weakOnly;

      app.KM = {
        kind: weakOnly ? 'weak_drill' : 'stage',
        unit, stage, grade: unit.grade,
        recallMode: isRecallTest,
        isPractice,
        origTotal: queue.length,
        practiceCleanIds: new Set(),
        retryCount: 0,
        title: `${unit.title.split('：')[0]} ${app.KM_STAGE_NAMES[stage]}`,
        queue, idx: 0, cleanCount: 0, missedItems: [], curHadMiss: false, itemDone: false, finished: false
      };
      const needGuide = isPractice && !app.kmGuideSeen.has(unit.id) && !kmIsStagePassed(unit.id, stage) && app.UNIT_GUIDES[unit.id];
      openKumonTestStage(needGuide);
    }

    function startKumonScaffold(unit, stage) {
      const items = kmUnitItems(unit, stage);
      const queue = buildKumonQueue(items);
      app.KM = {
        kind: 'scaffold',
        unit, stage, grade: unit.grade,
        recallMode: false,
        scaffoldMode: true,
        isPractice: true,
        origTotal: queue.length,
        practiceCleanIds: new Set(),
        retryCount: 0,
        title: `🪜 ${unit.title.split('：')[0]} ${app.KM_STAGE_NAMES[stage]}（半自力・頭文字ステップ）`,
        queue, idx: 0, cleanCount: 0, missedItems: [], curHadMiss: false, itemDone: false, finished: false
      };
      openKumonTestStage(false);
    }

    function startKumonPromoTest(grade) {
      const ks = kmState();
      const allG = kmAllItems().filter(x => x.grade === grade);
      const weak = allG.filter(x => (ks.weak[x.id] || 0) > 0).sort((a, b) => (ks.weak[b.id] || 0) - (ks.weak[a.id] || 0));
      const picked = [];
      const used = new Set();
      weak.slice(0, 8).forEach(x => { picked.push(x); used.add(x.id); });
      // Balance remaining slots across words, idioms, grammar
      app.KM_CONTENT_STAGES.forEach(st => {
        const cands = allG.filter(x => x.stage === st && !used.has(x.id)).sort(() => Math.random() - 0.5);
        for (let i = 0; i < 5 && picked.length < 15 && i < cands.length; i++) {
          picked.push(cands[i]);
          used.add(cands[i].id);
        }
      });
      allG.filter(x => !used.has(x.id)).sort(() => Math.random() - 0.5).forEach(x => {
        if (picked.length < 15) { picked.push(x); used.add(x.id); }
      });

      app.KM = {
        kind: 'promo',
        unit: null, stage: null, grade,
        recallMode: true,
        title: `🎓 英検${grade}級 進級模擬テスト`,
        queue: picked, idx: 0, cleanCount: 0, missedItems: [], curHadMiss: false, itemDone: false, finished: false
      };
      openKumonTestStage();
    }

    function startKumonDiagnostic(targetGrade) {
      const ks = kmState();
      const tg = targetGrade || ks.targetGrade || '3';
      // Determine which grades to diagnose:
      // Target 5 -> diagnose Grade 5 (8 Qs)
      // Target 4 -> diagnose Grade 5 (8 Qs) so holes in 5 are found before 4
      // Target 3 -> diagnose Grade 5 + Grade 4 (16 Qs) so holes in 5 & 4 are found before 3
      const diagGrades = tg === '3' ? ['5', '4'] : ['5'];
      const queue = [];
      diagGrades.forEach(g => {
        KUMON_UNITS.filter(u => u.grade === g).forEach(u => {
          // Pick 1 representative core grammar item from the unit
          const row = u.grammar[0] || u.idioms[0] || u.words[0];
          if (row) {
            queue.push({
              id: row[0], en: row[1], ja: row[2], note: `${u.title}（代表チェック）`,
              unitId: u.id, grade: u.grade, stage: 'grammar', unitTitle: u.title
            });
          }
        });
      });
      app.KM = {
        kind: 'diagnostic',
        unit: null, stage: null, grade: tg,
        diagGrades,
        recallMode: true,
        title: `🎯 英検${tg}級向け 実力診断テスト（全${queue.length}単元チェック）`,
        queue, idx: 0, cleanCount: 0, missedItems: [], passedUnitIds: [], curHadMiss: false, itemDone: false, finished: false
      };
      showView('viewKumon');
      openKumonTestStage();
    }

        function startKumonFastScan(grades, label) {
      const ks = kmState();
      const useRecall = $('kmScanRecall') ? $('kmScanRecall').checked : true;
      // Top-down minimum-question queue: start with ONLY unconfirmed grammar (writing) items!
      // Mastered grammar auto-skips contained & unit-level words/idioms; missed grammar triggers automatic drilldown.
      const allGram = kmAllItems().filter(x => grades.includes(x.grade) && x.stage === 'grammar');
      const weakSubs = kmAllItems().filter(x => grades.includes(x.grade) && x.stage !== 'grammar' && (ks.weak[x.id] || 0) > 0);
      let queue = [...weakSubs, ...allGram.filter(x => !ks.scanned[x.id])];
      if (!queue.length) {
        queue = allGram.slice();
      }
      app.KM = {
        kind: 'fast_scan',
        unit: null, stage: null, grade: grades[0],
        scanGrades: grades,
        scanLabel: label || '抜け漏れ高速確認',
        recallMode: useRecall,
        title: `⚡ 抜け漏れ高速確認（${label || '最短スキャン'}）`,
        queue, idx: 0, cleanCount: 0, missedItems: [], autoMasteredUnits: 0, inferredSkipped: 0,
        drilledUnits: new Set(),
        curHadMiss: false, itemDone: false, finished: false, autoAdvTimer: null
      };
      showView('viewKumon');
      openKumonTestStage();
    }

        function startKumonGlobalWeakDrill() {
      const ks = kmState();
      const weakItems = kmAllItems().filter(x => (ks.weak[x.id] || 0) > 0);
      if (!weakItems.length) { toast('いま苦手リストの問題はありません！'); return; }
      const queue = buildKumonQueue(weakItems).slice(0, 12);
      app.KM = {
        kind: 'global_weak',
        unit: null, stage: null, grade: kmGetCurrentGrade(),
        recallMode: false,
        title: '🔥 苦手問題 集中特訓',
        queue, idx: 0, cleanCount: 0, missedItems: [], curHadMiss: false, itemDone: false, finished: false
      };
      showView('viewKumon');
      openKumonTestStage();
    }

    function openKumonTestStage(showGuideFirst) {
      $('kmMapWrap').hidden = true;
      $('kmTestWrap').hidden = false;
      $('kmResultBox').hidden = true;
      $('kmGuideCard').hidden = true;
      $('kmStageBox').hidden = false;
      $('kmTestBadge').textContent = app.KM.title;
      if ($('btnKmScanPause')) $('btnKmScanPause').hidden = app.KM.kind !== 'fast_scan';
      if ($('btnKmShowGuide')) $('btnKmShowGuide').hidden = !(app.KM.unit && app.UNIT_GUIDES[app.KM.unit.id] && !app.KM.recallMode);
      $('kmModeBadge').textContent = app.KM.scaffoldMode
        ? '🪜 半自力ステップ（頭文字ヒント・ミスのみ再出題）'
        : (app.KM.recallMode
          ? '🧠 本番記憶テスト（見本なし・100点合格）'
          : ((app.KM.kind === 'weak_drill' || app.KM.kind === 'global_weak')
            ? '🔥 苦手集中特訓'
            : '✍️ 初見インプット練習（ミスした問題だけ再出題）'));
      kumonTyper.rebuildKb();
      updateKumonKbVisibilityUI();
      if (showGuideFirst && app.KM.unit && app.UNIT_GUIDES[app.KM.unit.id]) {
        if (typeof window !== 'undefined' && window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.renderForView === 'function') {
          try { window.EigoFlowStageReadingGuide.renderForView('viewKumon', { subStage: 'kumon_explain' }); } catch (_) {}
        }
        app.kmRenderUnitGuide(app.KM.unit, () => loadKumonItem());
      } else {
        loadKumonItem();
      }
    }

    function loadKumonItem() {
      if (typeof window !== 'undefined' && window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.renderForView === 'function') {
        try { window.EigoFlowStageReadingGuide.renderForView('viewKumon', { subStage: 'kumon_drill' }); } catch (_) {}
      }
      const it = app.KM.queue[app.KM.idx];
      const ks = kmState();
      app.KM.curHadMiss = false;
      app.KM.curMissAnalysis = null;
      app.KM.itemDone = false;
      const kmLv692 = app.KM.recallMode ? 'Lv.5' : (app.KM.scaffoldMode ? 'Lv.4' : (it.stage === 'words' || it.stage === 'idioms' ? 'Lv.3' : 'Lv.4'));
      $('kmProgBadge').textContent = `${kmLv692} ｜ ${app.KM.idx + 1} / ${app.KM.queue.length} 問`;
      if ($('kmPrintNumBadge') && typeof app.p116GetDailyPrintStats === 'function') {
        const st248 = app.p116GetDailyPrintStats();
        const isRo429 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
        $('kmPrintNumBadge').textContent = isRo429 ? '🔒 確認モード（枚数は増えません）' : `📄 今日 ${st248.nextNum}枚目`;
        $('kmPrintNumBadge').hidden = false;
      }
      if ($('kmTestGoalBadge')) { const gp = kmGoalProgress(kmState().targetGrade); $('kmTestGoalBadge').textContent = `🎯 目標(${gp.tg}級) ${gp.totalPct}%`; }
      $('kmCleanCnt').textContent = String(app.KM.cleanCount);
      $('kmMissCnt').textContent = String(app.KM.missedItems.length);
      $('kmJa').textContent = it.ja;
      if (app.KM.recallMode) {
        $('kmHintNote').textContent = it.stage === 'words'
          ? '🧠 純粋記憶テスト（音声・頭文字なし）：日本語からスペルを自力で書こう！'
          : `🧠 純粋英作文テスト（音声・頭文字なし）：${it.note || '日本語から正しい語順・文法で自力作文しよう！'}`;
      } else if (app.KM.scaffoldMode) {
        const syl = it.stage === 'words' ? kmSyllabifyWord(it.en) : '';
        $('kmHintNote').textContent = it.note
          ? `🪜 半自力ステップ：${it.note}`
          : (syl ? `🪜 半自力ステップ（音の区切り数：${syl.split('・').length}拍）` : '🪜 半自力ステップ：頭文字を手がかりに思い出して打とう！');
      } else {
        const syl = it.stage === 'words' ? kmSyllabifyWord(it.en) : '';
        $('kmHintNote').textContent = it.note
          ? `💡 ${it.note}`
          : (it.stage === 'words'
            ? (syl ? `🔤 つづりの区切り： ${syl}（声に出してリズムで覚えよう）` : '🔤 単語の音とつづりをセットで覚えよう')
            : (it.stage === 'idioms' ? '🔗 熟語・チャンクをかたまりで覚えよう' : '💡 文法ルールを意識して打とう'));
      }
      $('kmWeakTag').hidden = !(ks.weak[it.id] > 0);
      if (typeof syncKmFlowKbForItem === 'function') syncKmFlowKbForItem();
      $('btnKmNext').hidden = true;
      $('kmFeedback').textContent = app.KM.recallMode
        ? '本番記憶テスト：ヒント・音声なしで自力正解すれば100点！（短縮形・句読点のゆれOK）'
        : 'ミスした問題だけ最後にもう1回練習します（全問やり直しなし！）';

      app.KM.enterSubmit = (app.KM.kind === 'promo' || app.KM.kind === 'diagnostic' || app.KM.kind === 'fast_scan' || app.KM.kind === 'srs_review' || app.KM.stage === 'unit_test' || app.KM.scaffoldMode);
      const maskStep = (app.KM.recallMode || app.KM.scaffoldMode) ? (it.stage === 'words' ? 3 : 5) : 1;

      if (app.KM.enterSubmit) {
        $('kmTypingBox').hidden = true;
        $('kmRealtimeBar').hidden = true;
        $('kmAnswerWrap').hidden = false;
        if ($('kmRecallHintRow')) $('kmRecallHintRow').hidden = !(app.KM.recallMode || app.KM.scaffoldMode);
        $('kmFeedback').textContent = app.KM.scaffoldMode
          ? '🪜 頭文字を手がかりに思い出して打とう（次のレベルではヒントなし）｜ Enter確定'
          : (app.KM.recallMode
            ? '🧠 見本なしで思い出して打とう！Enterで確定（短縮形OK／困ったら下のヒントボタン）'
            : '✍️ Backspaceで訂正OK！打ち終わったら Enter で確定（Tab: 1文字ヒント / Shift+Space: 音声）');
        const enClean = cleanEn(it.en);
        if (window.EigoFlowKumonSuite && typeof window.EigoFlowKumonSuite.buildFadeHint === 'function') {
          const fadeLv = app.KM.recallMode ? 4 : (app.KM.scaffoldMode ? 3 : (app.KM.idx >= 2 && app.KM.cleanCount >= 2 ? 2 : 1));
          const fInfo = window.EigoFlowKumonSuite.buildFadeHint(enClean, fadeLv);
          $('kmAnswerGuide').textContent = `${fInfo.label}： ${fInfo.hintText}`;
        } else if (app.KM.scaffoldMode) {
          const scMasks = computeMasks(enClean, [], 5);
          const scGuide = [...enClean].map((ch, idx) => (ch === ' ' ? ' ' : (scMasks[idx] ? '_' : ch))).join('');
          $('kmAnswerGuide').textContent = `🪜 頭文字ヒント： ${scGuide}`;
        } else {
          $('kmAnswerGuide').textContent = app.KM.recallMode
            ? `🧠 自力英作文（${enClean.split(/\s+/).length}語）— 音声・頭文字なしで入力しよう`
            : `見本： ${enClean}`;
        }
        const inp = $('kmAnswerInput');
        inp.value = '';
        inp.disabled = false;
        inp.classList.remove('ok', 'ng');
        $('kmAnswerDiff').hidden = true;
        $('btnKmSubmit').disabled = false;
        setTimeout(() => { try { inp.focus(); } catch (_) {} }, 30);
      } else {
        $('kmTypingBox').hidden = false;
        $('kmRealtimeBar').hidden = false;
        $('kmAnswerWrap').hidden = true;
        $('kmFeedback').textContent = '👀 答えを見ながら打ってつづりを覚えよう（次のレベルでは隠れるよ）｜ Tab: 1文字ヒント / Shift+Space: 音声';
        kumonTyper.load(it.en, [], maskStep);
      }
      // Pure recall tests suppress auto-audio so learners don't pass by dictation; practice modes still auto-play audio
      if (soundAllowed() && !(app.KM.enterSubmit && (app.KM.recallMode || app.KM.scaffoldMode))) {
        speakNow(it.en, app.KM.kind === 'fast_scan' ? 1.2 : null);
      }
    }

    function advanceKumonNext() {
      if (!app.KM || app.KM.finished) return;
      if (app.KM.autoAdvTimer) { clearTimeout(app.KM.autoAdvTimer); app.KM.autoAdvTimer = null; }
      if (app.KM.idx + 1 < app.KM.queue.length) {
        app.KM.idx++;
        loadKumonItem();
      } else {
        finishKumonRun();
      }
    }

    function finishKumonRun() {
      setTimeout(() => { if (typeof window.eigoFlowAutoSync === 'function') window.eigoFlowAutoSync('kumon_' + (app.KM && app.KM.kind ? app.KM.kind : 'run')); }, 300);
      app.KM.finished = true;
      const total = app.KM.queue.length;
      const practiceDoneAll = !!(app.KM.isPractice && app.KM.practiceCleanIds && app.KM.practiceCleanIds.size >= (app.KM.origTotal || total));
      const score = practiceDoneAll ? 100 : (total > 0 ? Math.round((app.KM.cleanCount / total) * 100) : 0);
      const isPerfect = practiceDoneAll || (score === 100 && app.KM.missedItems.length === 0);
      const ks = kmState();

      $('kmStageBox').hidden = true;
      $('kmResultBox').hidden = false;
      const hero = $('kmResHero');
      hero.classList.toggle('win', isPerfect || (app.KM.kind === 'promo' && score >= 60));
      $('kmResScore').textContent = `${score}点！`;
      $('kmResScore').classList.toggle('perfect', isPerfect);

      if (app.KM.autoAdvTimer) { clearTimeout(app.KM.autoAdvTimer); app.KM.autoAdvTimer = null; }
      if (app.KM.kind === 'srs_review') {
        if (isPerfect) sfx.ok(); else sfx.nudge();
        hero.classList.toggle('win', isPerfect || score >= 80);
        $('kmResBadge').textContent = isPerfect ? '🧠 忘れかけ復習 100点！しっかり定着！' : '🧠 忘れかけ復習 完了！';
        $('kmResMsg').textContent = isPerfect
          ? '全問ノーミスで思い出せました！次回の復習間隔がさらに伸び（1日→3日→7日→14日→30日）、試験当日まで忘れにくくなります。'
          : `${app.KM.cleanCount} / ${total} 問ノーミス。ミスした ${app.KM.missedItems.length} 問は復習間隔をリセットしたので、今すぐ集中特訓しておこう！`;
      } else if (app.KM.kind === 'fast_scan') {
        const scannedNow = app.KM.cleanCount + app.KM.missedItems.length;
        const pctNow = scannedNow > 0 ? Math.round((app.KM.cleanCount / scannedNow) * 100) : 0;
        $('kmResScore').textContent = `${pctNow}点！`;
        $('kmResScore').classList.toggle('perfect', scannedNow > 0 && app.KM.missedItems.length === 0);
        hero.classList.toggle('win', app.KM.missedItems.length === 0 || pctNow >= 80);
        if (app.KM.missedItems.length === 0) sfx.ok(); else sfx.nudge();
        $('kmResBadge').textContent = app.KM.missedItems.length === 0
          ? `⚡ 抜け漏れゼロ！${scannedNow}問ノーミス走破！`
          : `⚡ 高速確認完了！抜け漏れ ${app.KM.missedItems.length} 問を検出`;
        $('kmResMsg').textContent = app.KM.recallMode
          ? `実出題 ${scannedNow}問（ノーミス ${app.KM.cleanCount}問 ／ 抜け漏れ ${app.KM.missedItems.length}問）＋ 書きOKにより下位問題 ${app.KM.inferredSkipped || 0}問を自動スキップ！（自動100点合格 ${app.KM.autoMasteredUnits || 0}単元）`
          : `見本あり練習として ${scannedNow}問を完了しました（本合格の自動認定は記憶モードON時のみ行われます）。`;
      } else if (app.KM.kind === 'diagnostic') {
        sfx.ok();
        // Mark diagnostic-passed units as PROVISIONAL (水色・仮合格), never full passed (緑・本合格)!
        (app.KM.passedUnitIds || []).forEach(uid => {
          app.KM_STAGE_ORDER.forEach(st => {
            if (!ks.passed[`${uid}_${st}`]) ks.provisional[`${uid}_${st}`] = true;
          });
        });
        ks.diagDone = true;
        ks.targetGrade = app.KM.grade;
        if (kmGradeRank(app.KM.grade) > kmGradeRank(ks.diagUnlockedGrade)) {
          ks.diagUnlockedGrade = app.KM.grade;
        }
        saveData();
        applySettingsUI();
        const skippedCnt = (app.KM.passedUnitIds || []).length;
        const holeCnt = app.KM.missedItems.length;
        hero.classList.add('win');
        $('kmResBadge').textContent = `🎯 実力診断完了！${skippedCnt}単元を「仮合格（水色）」で飛び級！`;
        $('kmResMsg').textContent = holeCnt === 0
          ? `代表チェックを通過した${skippedCnt}単元を「仮合格（水色）」にして英検${app.KM.grade}級を解放しました！残りの文法も「抜け漏れ高速確認」で本合格（💯）へ昇格できます。`
          : `${skippedCnt}単元を「仮合格（水色）」で飛び級し、穴が見つかった ${holeCnt} 単元を優先復習対象に絞りました！`;
      } else if (isPerfect) {
        sfx.ok();
        if ((app.KM.kind === 'stage' || app.KM.kind === 'scaffold') && app.KM.unit) {
          if (app.KM.stage === 'unit_test') {
            // Fast-track skip: passing ④ unit_test at 100 pts auto-passes ①②③ & marks all unit items scanned!
            app.KM_STAGE_ORDER.forEach(st => {
              ks.passed[`${app.KM.unit.id}_${st}`] = true;
              delete ks.provisional[`${app.KM.unit.id}_${st}`];
            });
            [...app.KM.unit.words, ...app.KM.unit.idioms, ...app.KM.unit.grammar].forEach(r => { ks.scanned[r[0]] = true; });
            saveData();
          } else if (app.KM.scaffoldMode) {
            // Practice stages (①②③) are officially mastered after completing the Semi-Independent Recall Step!
            ks.passed[`${app.KM.unit.id}_${app.KM.stage}`] = true;
            delete ks.provisional[`${app.KM.unit.id}_${app.KM.stage}`];
            saveData();
          }
        } else if (app.KM.kind === 'promo') {
          ks.gradePassed[app.KM.grade] = true;
          if (app.KM.grade === '5') app.kmViewGrade = '4';
          else if (app.KM.grade === '4') app.kmViewGrade = '3';
          saveData();
        }
        applySettingsUI();
        const isInputStepOnly = (app.KM.kind === 'stage' && app.KM.stage !== 'unit_test' && !app.KM.scaffoldMode);
        $('kmResBadge').textContent = app.KM.kind === 'promo'
          ? '👑 進級模擬テスト100点満点！合格確実レベル！'
          : (app.KM.scaffoldMode
            ? '💯 100点満点合格！（定着確認クリア）'
            : (isInputStepOnly ? '✍️ ステップ1/2：インプット完了！' : '💯 100点満点合格！'));
        $('kmResMsg').textContent = app.KM.kind === 'promo'
          ? (app.KM.grade === '3' ? 'おめでとう！英検5級〜3級の全範囲を記憶から100点マスターしました！' : `おめでとう！英検${app.KM.grade}級を完全制覇し、英検${app.KM.grade === '5' ? '4' : '3'}級へ昇格しました！`)
          : (app.KM.scaffoldMode
            ? '頭文字ヒントから全問しっかり思い出せました！記憶が定着したので次のステージへ進みましょう！'
            : (isInputStepOnly
              ? '見本を見ながら全問クリア！次は「半自力ステップ（頭文字ヒント）」で記憶から思い出して仕上げよう！'
              : '全問ノーミスで完璧にマスターしました！次のステップへ進みましょう！'));
      } else if (app.KM.kind !== 'diagnostic' && app.KM.kind !== 'fast_scan' && app.KM.kind !== 'srs_review' && app.KM.kind === 'promo' && score >= 60) {
        if ($('kmResultBox')) $('kmResultBox').setAttribute('data-p149-band', 'pass');
        sfx.ok();
        $('kmResBadge').textContent = '🎉 英検合格圏（60点以上）突破！あと少しで100点進級';
        $('kmResMsg').textContent = `${app.KM.cleanCount} / ${total} 問ノーミス（${score}点）。英検の合格目安（60%前後）はクリアしています！ミスした ${app.KM.missedItems.length} 問を集中特訓して100点進級を目指そう！`;
      } else if (app.KM.kind !== 'diagnostic' && app.KM.kind !== 'fast_scan' && app.KM.kind !== 'srs_review') {
        sfx.nudge();
        if (score >= 80) {
          if ($('kmResultBox')) $('kmResultBox').setAttribute('data-p149-band', 'near_perfect');
          $('kmResBadge').textContent = '🔥 あと少しで100点合格！';
          $('kmResMsg').textContent = `${app.KM.cleanCount} / ${total} 問ノーミス（${score}点）。ミスした ${app.KM.missedItems.length} 問を集中特訓して100点を目指そう！`;
        } else if (score >= 60) {
          if ($('kmResultBox')) $('kmResultBox').setAttribute('data-p149-band', 'pass');
          $('kmResBadge').textContent = '🎉 合格ライン（60%以上）突破！次は100点を目指そう';
          $('kmResMsg').textContent = `${app.KM.cleanCount} / ${total} 問ノーミス（${score}点）。ミスした ${app.KM.missedItems.length} 問を集中特訓して100点を目指そう！`;
        } else if (score >= 40) {
          if ($('kmResultBox')) $('kmResultBox').setAttribute('data-p149-band', 'near_pass');
          $('kmResBadge').textContent = '🔥 あと少しで合格ライン！ミスを復習しよう';
          $('kmResMsg').textContent = `${app.KM.cleanCount} / ${total} 問ノーミス（${score}点）。ミスした ${app.KM.missedItems.length} 問を集中特訓しよう！`;
        } else {
          if ($('kmResultBox')) $('kmResultBox').setAttribute('data-p149-band', 'review_first');
          $('kmResBadge').textContent = `📖 まずはミスした${app.KM.missedItems.length}問を見直そう`;
          $('kmResMsg').textContent = `${app.KM.cleanCount} / ${total} 問ノーミス（${score}点）。まずはミスした ${app.KM.missedItems.length} 問を1問ずつ確認しよう！`;
        }
      }

      const weakWrap = $('kmWeakReviewWrap');
      const chips = $('kmWeakChips');
      chips.replaceChildren();
      if (app.KM.missedItems.length > 0) {
        weakWrap.hidden = false;
        const weakSilent = !soundAllowed();
        app.KM.missedItems.forEach(x => {
          const cb = el('button', {
            type: 'button', class: 'score-chip',
            onclick: () => {
              [...chips.children].forEach(c => c.classList.remove('k8-ep-chip-active'));
              cb.classList.add('k8-ep-chip-active');
              if (soundAllowed()) requestSpeak(x.en);
            }
          }, `${weakSilent ? '📖' : '🔊'} ${x.en}（${x.ja}）`);
          chips.appendChild(cb);
        });
      } else {
        weakWrap.hidden = true;
      }

      const acts = $('kmResActions');
      let resEpWrap = $('kmResEPencilWrap');
      if (!resEpWrap && acts && acts.parentNode) {
        resEpWrap = el('div', { id: 'kmResEPencilWrap', style: 'margin-top:10px;' });
        acts.parentNode.insertBefore(resEpWrap, acts);
      }
      if (resEpWrap) {
        resEpWrap.replaceChildren();
        if (app.KM.unit && typeof k8BuildUnitEPencilBox === 'function') {
          const epBox = k8BuildUnitEPencilBox(app.KM.unit, { titlePrefix: '復習用 ' });
          if (epBox) resEpWrap.appendChild(epBox);
        }
        resEpWrap.hidden = !resEpWrap.children.length;
      }
      acts.replaceChildren();
      if (!isPerfect && app.KM.missedItems.length > 0) {
        acts.appendChild(el('button', {
          type: 'button', class: 'btn primary',
          onclick: () => {
            app.KM = {
              kind: 'weak_drill', unit: app.KM.unit, stage: app.KM.stage, grade: app.KM.grade,
              recallMode: false,
              title: `🔥 ${app.KM.title}（苦手集中・見本あり確認）`,
              queue: app.KM.missedItems.slice(), idx: 0, cleanCount: 0, missedItems: [], curHadMiss: false, itemDone: false, finished: false
            };
            openKumonTestStage();
          }
        }, `🔥 ミスした${app.KM.missedItems.length}問だけ集中特訓する`));
      }

      if (app.KM.kind === 'stage' && app.KM.unit && !isPerfect) {
        acts.appendChild(el('button', { type: 'button', class: 'btn gold', onclick: () => startKumonStage(app.KM.unit, app.KM.stage, false) }, '🔄 100点テストに再挑戦'));
      } else if (app.KM.kind === 'weak_drill' && app.KM.unit) {
        acts.appendChild(el('button', { type: 'button', class: 'btn primary', onclick: () => startKumonStage(app.KM.unit, app.KM.stage, false) }, '💯 本番100点テストに挑戦！'));
      } else if (app.KM.kind === 'weak_drill' && !app.KM.unit) {
        acts.appendChild(el('button', { type: 'button', class: 'btn primary', onclick: () => startKumonPromoTest(app.KM.grade) }, `🎓 英検${app.KM.grade}級 進級模擬テストに再挑戦！`));
      } else if (app.KM.kind === 'promo' && !isPerfect) {
        acts.appendChild(el('button', { type: 'button', class: 'btn gold', onclick: () => startKumonPromoTest(app.KM.grade) }, '🔄 進級模擬テストに再挑戦'));
      }

      if (app.KM.kind === 'fast_scan') {
        const remAfter = kmAllItems().filter(x => (app.KM.scanGrades || []).includes(x.grade) && x.stage === 'grammar' && !ks.scanned[x.id]).length;
        if (remAfter > 0) {
          acts.appendChild(el('button', {
            type: 'button', class: 'btn gold',
            onclick: () => startKumonFastScan(app.KM.scanGrades, app.KM.scanLabel)
          }, `⚡ 残り${remAfter}問の高速確認をつづける →`));
        } else {
          const next = kmFindNextTarget();
          if (next.kind === 'stage') {
            acts.appendChild(el('button', {
              type: 'button', class: 'btn primary',
              onclick: () => { app.kmViewGrade = next.unit.grade; startKumonStage(next.unit, next.stage, false); }
            }, `🚀 抜け漏れ確認完了！次へ進む（${next.unit.title.split('：')[0]}）→`));
          } else {
            acts.appendChild(el('button', {
              type: 'button', class: 'btn primary',
              onclick: () => { app.ekGrade = ks.targetGrade || '3'; showView('viewEiken'); startEikenMock(app.ekGrade); }
            }, `⏱ 英検${ks.targetGrade || '3'}級 通し模擬試験へ進む →`));
          }
        }
      } else if (app.KM.kind === 'diagnostic') {
        const next = kmFindNextTarget();
        if (next.kind === 'stage') {
          acts.appendChild(el('button', {
            type: 'button', class: 'btn primary',
            onclick: () => { app.kmViewGrade = next.unit.grade; startKumonStage(next.unit, next.stage, false); }
          }, `🚀 最短ルートで進む（${next.unit.title.split('：')[0]}）→`));
        }
        acts.appendChild(el('button', {
          type: 'button', class: 'btn gold',
          onclick: () => { app.kmViewGrade = app.KM.grade; renderKumonMap(); }
        }, `🟣 英検${app.KM.grade}級のマップを開く`));
      } else if (isPerfect) {
        if (app.KM.kind === 'stage' && app.KM.unit && app.KM.stage !== 'unit_test' && !app.KM.scaffoldMode) {
          // Always flow directly into Semi-Independent Recall Step (single clear button, zero hesitation!)
          acts.appendChild(el('button', {
            type: 'button', class: 'btn primary',
            onclick: () => {
              startKumonScaffold(app.KM.unit, app.KM.stage);
              if (typeof focusActiveTypingInput === 'function') focusActiveTypingInput();
            }
          }, '🪜 次へ：半自力ステップ（頭文字で思い出す）→'));
        } else {
          const next = kmFindNextTarget();
          if (next.kind === 'stage') {
            acts.appendChild(el('button', {
              type: 'button', class: 'btn primary',
              onclick: () => {
                app.kmViewGrade = next.unit.grade;
                startKumonStage(next.unit, next.stage, false);
                if (typeof focusActiveTypingInput === 'function') focusActiveTypingInput();
              }
            }, `🚀 次へ進む（${next.unit.title.split('：')[0]} ${app.KM_STAGE_NAMES[next.stage]}）→`));
          } else if (next.kind === 'promo') {
            acts.appendChild(el('button', {
              type: 'button', class: 'btn primary',
              onclick: () => {
                app.kmViewGrade = next.grade;
                startKumonPromoTest(next.grade);
                if (typeof focusActiveTypingInput === 'function') focusActiveTypingInput();
              }
            }, `🎓 英検${next.grade}級 進級模擬テストへ進む →`));
          }
        }
      }

      acts.appendChild(el('button', { type: 'button', class: 'btn', onclick: renderKumonMap }, '🗺 進級マップへ戻る'));
    }


    function bindKumonRunEvents() {
        // Kumon Step-Up Mastery Events
        $('btnKmContinue').addEventListener('click', () => {
          sfx.tap();
          const next = kmFindNextTarget();
          showView('viewKumon');
          if (next.kind === 'stage') { app.kmViewGrade = next.unit.grade; startKumonStage(next.unit, next.stage, false); }
          else if (next.kind === 'promo') { app.kmViewGrade = next.grade; startKumonPromoTest(next.grade); }
          else { app.kmViewGrade = '3'; renderKumonMap(); }
        });
        $('btnKmWeakDrill').addEventListener('click', () => { sfx.tap(); startKumonGlobalWeakDrill(); });
        $('btnTodayBest').addEventListener('click', () => {
          sfx.tap();
          if (!app.todayBestAction) updateTodayBestCard();
          if (app.todayBestAction) app.todayBestAction();
        });
        $('btnKmHomeSrs').addEventListener('click', () => {
          sfx.tap();
          startKumonSrsReview();
        });
        $('btnKmHomeScan').addEventListener('click', () => {
          sfx.tap();
          startKumonFastScan(['5', '4'], '5級＋4級 通し（3級準備）');
        });
        $('btnKmScanPause').addEventListener('click', () => {
          if (app.KM && app.KM.kind === 'fast_scan' && !app.KM.finished) {
            sfx.tap();
            finishKumonRun();
          }
        });
        $('btnKmHomeDiag').addEventListener('click', () => {
          sfx.tap();
          const ks = kmState();
          startKumonDiagnostic(ks.targetGrade || '5');
        });
        $('btnKmDiagStart').addEventListener('click', () => {
          sfx.tap();
          const ks = kmState();
          startKumonDiagnostic(ks.targetGrade || '5');
        });
        document.querySelectorAll('[data-km-target], [data-home-target]').forEach(btn => {
          btn.addEventListener('click', () => {
            sfx.tap();
            const tg = btn.dataset.kmTarget || btn.dataset.homeTarget;
            selectTargetGrade(tg);
          });
        });
        $('btnGoalChoiceScan').addEventListener('click', () => {
          sfx.tap();
          const ks = kmState();
          const tg = app.pendingTargetGrade || ks.targetGrade || '3';
          ks.goalMode = 'fast_scan';
          ks.targetGrade = tg;
          ks.diagUnlockedGrade = tg;
          ks.diagDone = true;
          saveData();
          closeDlg('dlgGoalSetup');
          const lowerGrades = ['5', '4', '3'].filter(g => kmGradeRank(g) < kmGradeRank(tg));
          startKumonFastScan(lowerGrades, lowerGrades.map(g => g + '級').join('＋') + ' 抜け漏れ確認');
        });
        $('btnGoalChoiceProv').addEventListener('click', () => {
          sfx.tap();
          const ks = kmState();
          const tg = app.pendingTargetGrade || ks.targetGrade || '3';
          ks.goalMode = 'provisional';
          ks.targetGrade = tg;
          ks.diagUnlockedGrade = tg;
          ks.diagDone = true;
          // Mark lower unpassed stages as provisional (completely separate from ks.passed!)
          const lowerGrades = ['5', '4', '3'].filter(g => kmGradeRank(g) < kmGradeRank(tg));
          KUMON_UNITS.filter(u => lowerGrades.includes(u.grade)).forEach(u => {
            app.KM_STAGE_ORDER.forEach(st => {
              if (!ks.passed[`${u.id}_${st}`]) ks.provisional[`${u.id}_${st}`] = true;
            });
          });
          saveData();
          closeDlg('dlgGoalSetup');
          app.kmViewGrade = tg;
          updateKumonHomeCard();
          updateTodayBestCard();
          // Start immediately with the first optimal stage of the target grade!
          const firstUnit = KUMON_UNITS.find(u => u.grade === tg);
          if (firstUnit) {
            showView('viewKumon');
            startKumonStage(firstUnit, 'words', false);
          }
        });
        $('btnKmMap').addEventListener('click', () => {
          sfx.tap();
          app.kmViewGrade = kmGetCurrentGrade();
          showView('viewKumon');
          renderKumonMap();
        });
        $('btnKmHome').addEventListener('click', () => { renderHome(); showView('viewHome'); });
        $('btnKmBackMap').addEventListener('click', () => { if (app.KM && app.KM.autoAdvTimer) clearTimeout(app.KM.autoAdvTimer); renderKumonMap(); });
        $('kmFreeUnlock').addEventListener('change', e => { app.kmFreeMode = e.target.checked; renderKumonMap(); });
        document.querySelectorAll('[data-km-grade]').forEach(btn => {
          btn.addEventListener('click', () => { app.kmViewGrade = btn.dataset.kmGrade; renderKumonMap(); });
        });
        $('btnKmSubmit').addEventListener('click', submitKumonAnswer);
        if ($('btnKmRevealGuide')) $('btnKmRevealGuide').addEventListener('click', revealGuideKumonAnswer);
        if ($('btnKmAudioHint')) $('btnKmAudioHint').addEventListener('click', () => audioHintKumonAnswer());
        if ($('btnKmCharHint')) $('btnKmCharHint').addEventListener('click', hintKumonAnswer);
        $('kmAnswerInput').addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            if (app.KM && app.KM.itemDone) advanceKumonNext();
            else submitKumonAnswer();
          }
        });
        $('btnKmSpeak').addEventListener('click', () => {
          if (app.KM && app.KM.queue[app.KM.idx]) {
            if (app.KM.enterSubmit && app.KM.recallMode && !app.KM.itemDone) audioHintKumonAnswer();
            else requestSpeak(app.KM.queue[app.KM.idx].en);
          }
        });
        $('btnKmSlow').addEventListener('click', () => {
          if (app.KM && app.KM.queue[app.KM.idx]) {
            if (app.KM.enterSubmit && app.KM.recallMode && !app.KM.itemDone) audioHintKumonAnswer(0.7);
            else requestSpeak(app.KM.queue[app.KM.idx].en, 0.7);
          }
        });
        $('btnKmHint').addEventListener('click', () => kumonTyper.hintOneChar());
        $('btnKmNext').addEventListener('click', advanceKumonNext);
        if ($('btnKmShowGuide')) $('btnKmShowGuide').addEventListener('click', () => {
          if (app.KM && app.KM.unit && app.UNIT_GUIDES[app.KM.unit.id]) {
            app.kmRenderUnitGuide(app.KM.unit, () => {
              try { if (app.KM.enterSubmit) $('kmAnswerInput').focus(); } catch (_) {}
            });
          }
        });
        $('btnKmKbToggle').addEventListener('click', () => {
          app.dojoKbVisible = !app.dojoKbVisible;
          updateDojoKbVisibilityUI();
          updateScoreKbVisibilityUI();
          updateKumonKbVisibilityUI();
        });
        kumonTyper.bindBridge();
  
    }

    function handleKumonKeydown(e, aid, isTypingBridge) {
          // 0B) KUMON STEP-UP MASTERY VIEW
          if (!$('viewKumon').hidden && app.KM && !$('kmTestWrap').hidden) {
            if ($('kmGuideCard') && !$('kmGuideCard').hidden) {
              if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); $('btnKmGuideStart').click(); }
              return true;
            }
            if (app.KM.finished) return true;
            const it = app.KM.queue[app.KM.idx];
            if (!it) return true;
            if (e.isComposing || e.key === 'Process' || /^[ぁ-んァ-ヶ一-龠Ａ-Ｚａ-ｚ０-９]$/.test(e.key)) {
              $('kmImeAlert').hidden = false; return true;
            } else if (e.key.length === 1) {
              $('kmImeAlert').hidden = true;
            }
            if (app.KM.itemDone) {
              if (e.key === 'Enter') { e.preventDefault(); advanceKumonNext(); return true; }
              if (e.key === ' ') { e.preventDefault(); $('btnKmSpeak').click(); return true; }
              return true;
            }
            if (app.KM.enterSubmit) {
              if (e.key === ' ' && e.shiftKey) { e.preventDefault(); $('btnKmSpeak').click(); return true; }
              if (e.key === 'Tab') { e.preventDefault(); hintKumonAnswer(); return true; }
              if (e.key === 'Escape') { e.preventDefault(); $('kmAnswerInput').value = ''; $('kmAnswerInput').focus(); return true; }
              if (e.key === 'Enter') { e.preventDefault(); submitKumonAnswer(); return true; }
              if (aid !== 'kmAnswerInput' && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
                $('kmAnswerInput').focus();
              }
              return true;
            }
            if (e.key === 'Escape') { e.preventDefault(); loadKumonItem(); return true; }
            if (e.key === 'Tab') { e.preventDefault(); kumonTyper.hintOneChar(); return true; }
            if (e.key === ' ' && e.shiftKey) { e.preventDefault(); $('btnKmSpeak').click(); return true; }
            if (!isTypingBridge && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
              e.preventDefault();
              kumonTyper.handleChar(e.key);
            }
            return true;
          }
  
      return false;
    }

    return {
      updateTodayBestCard,
      kmFindNextTarget,
      updateKumonHomeCard,
      updateKumonKbVisibilityUI,
      kmGradeStats,
      renderKumonMap,
      buildKumonQueue,
      kmUnitItems,
      startKumonStage,
      startKumonScaffold,
      startKumonPromoTest,
      startKumonDiagnostic,
      startKumonFastScan,
      startKumonGlobalWeakDrill,
      openKumonTestStage,
      loadKumonItem,
      advanceKumonNext,
      finishKumonRun,
      getKumonTyper: () => kumonTyper,
      bindKumonRunEvents,
      handleKumonKeydown
    };
  }

  global.EigoFlowKumonRun = { create };
})(window);
