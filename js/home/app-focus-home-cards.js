// 役割: フォーカスホームのドロワー内メニュー・模試推移・学習レポートコピー・ユーティリティ帯の描画を担当する
// 公開する関数: window.EigoFlowFocusHomeCards (create)
// 依存先: window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      getLocalDateStr, $, el, sfx, toast, kmState, p68StartMasteryGapScan, startKumonFastScan,
      openTenseMaster, openAiCoach, openMistakeLogDialog, openGrowthHubView, setSimpleUiMode, p9LaunchDiag
    } = app;

    function buildImprovementReportCopier(ctx) {
      const { wm, sessionsP51, examDateStr, daysLabel, s, doneCnt, checks, silentSessCnt, audioSessCnt, listenNeedsAudio, mockHistSummary } = ctx;
      const copyImprovementReport = () => {
        const weakList = Object.entries(wm)
          .filter(([k, v]) => v > 0 && /^e[vorlw]3_/.test(k))
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([k, v]) => `- ${k}（ミス${v}回）`)
          .join('\n') || '- なし（現在苦手ゼロ！）';
        const recentLogs = sessionsP51.slice(-10).map(x =>
          `- ${x.date} | ${x.grade}級 ${x.part} | ${x.score}点(${x.ok}/${x.total}) | ${x.silent ? '🤫音なし' : '🔊音声あり'}`
        ).join('\n') || '- まだ記録なし';
        const report = [
          `# Eigo Flow 学習＆アプリ改善レポート（${getLocalDateStr(new Date())}）`,
          `- 目標：英検3級 筆記100点合格（試験日：${examDateStr} / ${daysLabel}）`,
          `- 現在の学習モード：${s.silentMode ? '🤫 声なし・無音モード' : '🔊 音声ありモード'}`,
          `- 3級 満点達成：${doneCnt}/${checks.length}（${checks.map(c => (c.ok ? '✅' : '⬜') + c.lbl).join(' / ')}）`,
          `- 学習環境バランス：🤫音なし ${silentSessCnt}回 ／ 🔊音声あり ${audioSessCnt}回`,
          listenNeedsAudio ? '- ⚠️ 計画メモ：リスニングは音なし（スクリプト読解）で実施済み。自宅で「音声あり」の再挑戦が必要。' : '- リスニング音声確認：OKまたは未実施',
          '',
          '## 3級 模試スコア＆CSE推移（直近5回）',
          mockHistSummary,
          '',
          '## 直近の学習セッション（音なし／音声あり記録）',
          recentLogs,
          '',
          '## 3級 苦手問題トップ10（今後の重点復習＆アプリ改善ポイント）',
          weakList,
          '',
          '※このレポートをGeminiに貼ると、合格までの個別学習計画とアプリのピンポイント改善に活用できます。'
        ].join('\n');
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(report).then(() => {
              toast('📋 学習＆改善レポートをコピーしました！Geminiに貼って相談できます');
            }).catch(() => toast('コピーに失敗しました。ブラウザの権限を確認してください'));
          } else {
            toast('クリップボード非対応ブラウザです');
          }
        } catch (_) {
          toast('コピーできませんでした');
        }
      };
      return copyImprovementReport;
    }

    function buildDrawerSections(ctx) {
      const {
        ksP51, checks, tg, s, actions, d3, gStats67, launchG3, openSpeakModeForTargetGrade,
        openSpeedChallengeForTargetGrade, g3Mocks, copyImprovementReport, silentSessCnt, audioSessCnt, examDateCtrl, examDateStr
      } = ctx;
      const flashBestMs69 = (ksP51.flashBestAvgMs && Number(ksP51.flashBestAvgMs) > 0) ? Number(ksP51.flashBestAvgMs) : null;
      const flashBestLabel69 = flashBestMs69
        ? `⚡ 0.5秒即答: ${(flashBestMs69 / 1000).toFixed(2)}秒${flashBestMs69 <= 500 ? ' (👑S)' : (flashBestMs69 <= 1000 ? ' (🔥A)' : '')}`
        : '⚡ 0.5秒即答テスト';

      const gradeRemByGrade = {};
      ['5', '4', '3'].forEach(g => {
        const rawGs = gStats67.gradeStats[g];
        const ledgerSnap = (window.EigoFlowMasteryLedger && typeof window.EigoFlowMasteryLedger.computeGradeLedger === 'function')
          ? window.EigoFlowMasteryLedger.computeGradeLedger(kmState(), g)
          : null;
        const gs = ledgerSnap
          ? { solved: ledgerSnap.eikenCovered, total: ledgerSnap.eikenTotal }
          : rawGs;
        gradeRemByGrade[g] = Math.max(0, (gs && gs.total ? gs.total : 0) - (gs && gs.solved ? gs.solved : 0));
      });
      const makeGapBtn = (g) => {
        const rem = gradeRemByGrade[g] || 0;
        return el('button', {
          type: 'button',
          class: 'p68-gap-btn' + (rem === 0 ? ' done' : ''),
          onclick: () => { sfx.tap(); p68StartMasteryGapScan(g); }
        }, rem === 0 ? `💯 ${g}級制覇` : `▶ ${g}級 残${rem}問`);
      };
      const otherGradesList = ['5', '4', '3'].filter(g => g !== tg);
      const otherGradeSummaryText = `▼ ほかの級のメニューを開く（${otherGradesList.map(g => `${g}級 残${gradeRemByGrade[g]}問`).join('・')}）`;

      const g3SubTools = el('div', { class: 'p50-check-strip' },
        ...checks.map(c => el('span', { class: 'p50-chk-pill' + (c.ok ? ' done' : '') }, (c.ok ? '✅ ' : '⬜ ') + c.lbl)),
        el('button', {
          type: 'button',
          class: 'btn xs primary',
          'data-mock-grade': '3',
          onclick: actions.mock
        }, s.silentMode ? '🏆 3級 筆記65分模試' : '🏆 3級 本番完全模試'),
        el('button', { type: 'button', class: 'btn xs', onclick: actions.listening }, s.silentMode ? '📄 3級リスニング（スクリプト・60問・約24分）' : '🎧 3級リスニング（60問・約24分）'),
        el('button', {
          type: 'button', class: 'btn xs soft',
          style: 'background:#ecfeff;border-color:#06b6d4;color:#0e7490;',
          onclick: actions.spell
        }, (() => {
          const sh = window.EigoFlowWritingAccentSpellHelper;
          const setSz = (sh && Number(sh.SET_SIZE)) || 5;
          const totalW = (sh && typeof sh.buildExpandedPool === 'function')
            ? sh.buildExpandedPool().length
            : ((sh && Number(sh.TARGET_POOL_SIZE)) || 245);
          return `✍️ 英作文スペル道場（1回${setSz}問・全${totalW}語）`;
        })()),
        el('button', {
          type: 'button', class: 'btn xs soft p69-flash-pill',
          onclick: () => { sfx.tap(); if (typeof app.p42StartFlashTimeAttack === 'function') app.p42StartFlashTimeAttack(); }
        }, flashBestLabel69),
        ...(tg === '3' ? ['5', '4', '3'] : otherGradesList).map(makeGapBtn),
        el('button', {
          type: 'button', class: 'btn xs soft',
          onclick: () => launchG3(() => { startKumonFastScan(['4'], '英検4級 抜け漏れ確認'); })
        }, '⚡ 4級 抜け漏れ確認')
      );

      const otherModes = el('div', { class: 'p85-quick-grid' },
        el('button', {
          type: 'button', class: 'p85-quick-btn',
          onclick: () => {
            sfx.tap();
            if (window.EigoFlowEntryHubs) window.EigoFlowEntryHubs.openVocabHub('stages', tg);
            else actions.vocabTile();
          }
        }, '📚 単語トレーニング', el('span', null, '5段階・3秒4択・高速回転・全単語帳')),
        el('button', {
          type: 'button', class: 'p85-quick-btn', id: 'btnDrawerVocabSprint',
          onclick: () => {
            sfx.tap();
            if (window.EigoFlowVocabSprint && typeof window.EigoFlowVocabSprint.openHighSpeedVocabSprint === 'function' && typeof app.p111Ctx === 'function') {
              window.EigoFlowVocabSprint.openHighSpeedVocabSprint(app.p111Ctx(), tg, { batchSize: 30 });
            } else {
              actions.vocabTile();
            }
          }
        }, '⚡ 高速単語スプリント（30語）', el('span', null, `英検${tg}級・約1分｜4択連続（制限なし・5秒・3秒から選択）・復習期限順`)),
        el('button', { type: 'button', class: 'p85-quick-btn', onclick: openSpeakModeForTargetGrade }, '🗣️ スピーキング・英会話', el('span', null, '瞬間英作文・基礎英会話・ペラペラ（約2〜3分）／3級二次面接（約5分）・声なしOK')),
        el('button', { type: 'button', class: 'p85-quick-btn', onclick: actions.exam }, '📝 英検テスト（5級〜3級）', el('span', null, '4択・語順・長文・リスニング・英作文')),
        el('button', { type: 'button', class: 'p85-quick-btn', onclick: () => actions.openStoryLibrary(tg, { openList: true }) }, '📖 多読ライブラリー（読解）', el('span', null, '5〜3級36編・対訳＆音声付き')),
        el('button', { type: 'button', class: 'p85-quick-btn', id: 'btnDrawerDictation', onclick: () => actions.openDictation(tg) }, '✍️ 1文ディクテーション', el('span', null, `英検${tg}級・約2〜3分｜聞き取り＆穴埋め精聴`)),
        el('button', {
          type: 'button', class: 'p85-quick-btn',
          onclick: () => {
            sfx.tap();
            if (window.EigoFlowEntryHubs) window.EigoFlowEntryHubs.openGrammarHub('tense');
            else openTenseMaster('timeline');
          }
        }, '🧠 文法・時制マスター', el('span', null, '時制タイムライン・文法イメージ図鑑')),
        el('button', { type: 'button', class: 'p85-quick-btn', onclick: openSpeedChallengeForTargetGrade }, '⚡ 英単語タイピング', el('span', null, 'スコアチャレンジ・早打ち練習'))
      );

      const ivCardCnt = Array.isArray(d3.interviewCards) ? d3.interviewCards.length : 0;
      const pacingBar = el('div', {
        style: 'padding:7px 10px;border-radius:10px;background:rgba(124,58,237,0.06);border:1px solid rgba(124,58,237,0.18);font-size:0.74rem;color:#4c1d95;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;'
      },
        el('strong', null, '⏱ 筆記65分ペース配分：'),
        el('span', null, '短文10分 → 長文15分 → 意見15分 → Eメール15分 → 見直し10分'),
        el('span', { style: 'color:#6d28d9;font-weight:700;' }, `｜🎤 面接${ivCardCnt}枚収録`)
      );

      const recentMocks = g3Mocks.slice(-8);
      const mockTrendBar = recentMocks.length > 0
        ? el('div', {
            style: 'padding:7px 10px;border-radius:10px;background:var(--surface);border:1px solid var(--border);font-size:0.74rem;'
          },
            el('div', { class: 'between', style: 'margin-bottom:5px;gap:6px;flex-wrap:wrap;' },
              el('strong', { style: 'color:#5b21b6;' }, `📈 3級 模試スコア推移（直近${recentMocks.length}回）`),
              el('span', { style: 'color:var(--muted);font-weight:700;' },
                `最新：${recentMocks[recentMocks.length - 1].score}点（CSE ${recentMocks[recentMocks.length - 1].cse}/${recentMocks[recentMocks.length - 1].maxCse}）｜最高：${Math.max(...recentMocks.map(x => x.score))}点`
              )
            ),
            el('div', { style: 'display:flex;align-items:flex-end;gap:6px;height:44px;padding-top:4px;' },
              ...recentMocks.map(m => {
                const h = Math.max(8, Math.round((m.score / 100) * 34));
                const col = m.score >= 90 ? '#10b981' : (m.score >= 60 ? '#8b5cf6' : '#f59e0b');
                return el('div', { style: 'flex:1;min-width:26px;max-width:52px;display:flex;flex-direction:column;align-items:center;gap:2px;' },
                  el('span', { style: 'font-size:0.65rem;font-weight:800;color:var(--ink);' }, `${m.score}`),
                  el('div', { style: `width:100%;height:${h}px;border-radius:4px 4px 2px 2px;background:${col};` }),
                  el('span', { style: 'font-size:0.6rem;color:var(--muted);' }, (m.date || '').slice(5))
                );
              })
            )
          )
        : null;

      const p85DevOn = (() => { try { return /[?&]dev=1(?:&|$)/.test(String(location.search || '')); } catch (_) { return false; } })();

      const diagDraftSummary = (() => {
        try {
          if (window.EigoFlowDiagClinic && typeof window.EigoFlowDiagClinic.getDiagDraftSummary === 'function') {
            return window.EigoFlowDiagClinic.getDiagDraftSummary();
          }
          const raw = localStorage.getItem('eigo_flow_placement_diag_draft_v1');
          if (!raw) return null;
          const d = JSON.parse(raw);
          if (d && Array.isArray(d.history) && d.history.length > 0 && d.history.length < (d.totalQ || 12)) {
            return { answered: d.history.length, totalQ: d.totalQ || 12 };
          }
        } catch (_) {}
        return null;
      })();
      const diagBtnLabel = diagDraftSummary
        ? `🎯 精密レベル診断（${diagDraftSummary.answered}問回答済み・続きから）`
        : '🎯 精密レベル診断（12問・約3分）';

      const utilStrip = el('div', { class: 'p50-check-strip' },
        el('button', {
          type: 'button', id: 'btnHomePlacementDiag', class: 'btn xs soft',
          onclick: () => {
            sfx.tap();
            try {
              const targetEl = $('p214DiagRoot') || $('p9DiagInline');
              if (typeof p9LaunchDiag === 'function' && targetEl) {
                p9LaunchDiag(targetEl);
                return;
              }
            } catch (_) {}
            if (typeof toast === 'function') toast('診断を読み込めませんでした。もう一度お試しください');
          }
        }, diagBtnLabel),
        el('button', { type: 'button', class: 'btn xs soft', onclick: copyImprovementReport }, '📋 学習＆改善レポートコピー'),
        el('button', {
          type: 'button', id: 'btnHomeFbSync', class: 'btn xs soft',
          disabled: (typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__),
          title: (typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__) ? '確認モードのため同期は無効です' : '',
          onclick: () => {
            if ((typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__)) return;
            const fb = window.eigoFlowFirebaseSync;
            if (fb && fb.isConfigured()) {
              if (fb.isSignedIn()) fb.syncNow();
              else fb.signIn();
            } else if ($('navSettings')) {
              $('navSettings').click();
            }
          }
        }, (typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__) ? '🔒 Google同期（確認モードでは無効）' : ((window.eigoFlowFirebaseSync && window.eigoFlowFirebaseSync.isSignedIn()) ? '☁️ Google同期中' : ((window.eigoFlowFirebaseSync && window.eigoFlowFirebaseSync.isConfigured()) ? '🔑 Googleで同期' : '🔑 Google同期(設定)'))),
        el('button', {
          type: 'button', id: 'btnP85GhSync', class: 'btn xs soft',
          'data-dev-only': '1', hidden: !p85DevOn,
          onclick: () => {
            if (typeof window.eigoFlowSyncNow === 'function') {
              const hasTok = (() => { try { return !!localStorage.getItem('eigo_flow_gh_sync_token'); } catch (_) { return false; } })();
              if (hasTok) window.eigoFlowSyncNow();
              else if ($('navSettings')) $('navSettings').click();
            } else if ($('navSettings')) {
              $('navSettings').click();
            }
          }
        }, '☁️ 端末間同期'),
        el('button', {
          type: 'button', class: 'btn xs soft',
          onclick: () => { if (typeof window.forceEigoFlowUpdate === 'function') window.forceEigoFlowUpdate(); }
        }, `🔄 最新版に更新 (${window.EIGO_FLOW_VERSION})`),
        el('button', { type: 'button', class: 'btn xs soft', 'data-dev-only': '1', hidden: !p85DevOn, onclick: () => { sfx.tap(); openAiCoach('live'); } }, '🤖 AI先生'),
        el('button', { type: 'button', class: 'btn xs soft', onclick: openMistakeLogDialog }, '📊 学習履歴・間違いログ'),
        el('button', { type: 'button', class: 'btn xs soft', onclick: openGrowthHubView }, '📊 成長ダッシュボード'),
        el('button', { type: 'button', class: 'btn xs soft', onclick: () => { if ($('navSettings')) $('navSettings').click(); } }, '👤 設定・セーブ切替'),
        el('button', { type: 'button', id: 'btnP85ClassicMenu', class: 'btn xs', 'data-dev-only': '1', hidden: !p85DevOn, onclick: () => { sfx.tap(); setSimpleUiMode(false); } }, '📂 従来のフルメニュー'),
        el('span', { class: 'p50-chk-pill' }, `🤫音なし${silentSessCnt}回 / 🔊音あり${audioSessCnt}回`),
        examDateCtrl ? el('details', {
          id: 'p522ExamDateSettings',
          class: 'p522-exam-date-details',
          style: 'width:100%;margin-top:4px;padding:6px 9px;border-radius:10px;background:var(--surface);border:1px solid var(--border);'
        },
          el('summary', {
            style: 'cursor:pointer;font-size:0.75rem;font-weight:800;color:#475569;list-style:none;min-height:36px;display:flex;align-items:center;'
          }, `⚙️ 試験日・詳細設定（現在：${examDateStr || '2027-01-15'}）`),
          el('div', { style: 'margin-top:6px;' }, examDateCtrl)
        ) : null
      );

      const activeGradePartBar = tg !== '3' ? el('div', {
        id: 'p280ActiveGradePartBar',
        style: 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;'
      },
        el('button', { type: 'button', class: 'btn xs primary', onclick: () => { sfx.tap(); actions.gPartBatch(tg, 'vocab', 10); } }, `📝 ${tg}級 短文・会話4択`),
        el('button', { type: 'button', class: 'btn xs soft', onclick: () => { sfx.tap(); actions.gPartBatch(tg, 'order', 10); } }, `🧩 ${tg}級 語順整序`),
        el('button', { type: 'button', class: 'btn xs soft', onclick: () => { sfx.tap(); actions.gPartBatch(tg, 'reading', 6); } }, `📖 ${tg}級 長文読解`),
        el('button', { type: 'button', class: 'btn xs soft', onclick: () => { sfx.tap(); actions.gPartBatch(tg, 'listening', 10); } }, s.silentMode ? `📄 ${tg}級リスニング（スクリプト）` : `🎧 ${tg}級 リスニング`),
        el('button', { type: 'button', class: 'btn xs soft', 'data-mock-grade': tg, onclick: () => { sfx.tap(); actions.gMock(tg); } }, `🏆 ${tg}級 本番フル模試`),
        makeGapBtn(tg)
      ) : null;
      const g3OnlyNotice = tg !== '3' ? el('div', {
        id: 'p280G3OnlyNotice',
        style: 'font-size:0.72rem;font-weight:700;color:var(--muted);margin:4px 0 6px;'
      }, `📌 以下は3級の特訓メニュー（いまは${tg}級を選択中）`) : null;
      // #700: Mount 1-line study priority policy on Home initial display without touching FREEZE app-focus-home.js
      if (typeof setTimeout === 'function' && typeof document !== 'undefined') {
        const policyTg700 = tg;
        setTimeout(() => {
          try {
            const host = document.querySelector('#viewHome .p85-focus-shell') || document.getElementById('p85FocusHome');
            if (!host) return;
            const vr = window.EigoFlowVocabRevenge;
            const pol = (vr && typeof vr.getStudyPriorityPolicy === 'function')
              ? vr.getStudyPriorityPolicy(kmState(), policyTg700)
              : null;
            const phaseText = pol && pol.phase === 'full-score'
              ? '満点仕上げ（Lv.3〜5重点）'
              : '合格点狙い（Lv.1〜2重点）';
            const lineText = `🧭 学習方針：まず合格点を最速で→届いたら満点仕上げ（いま：${phaseText}）`;
            let pEl = document.getElementById('p700HomeStudyPolicy');
            const heroCardEl = host.querySelector('.p85-hero-card') || host.firstElementChild;
            if (!pEl) {
              pEl = el('div', {
                id: 'p700HomeStudyPolicy',
                style: 'font-size:0.75rem;font-weight:800;color:#0369a1;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:6px 10px;margin:0 0 6px;line-height:1.4;'
              }, lineText);
              if (heroCardEl) host.insertBefore(pEl, heroCardEl);
              else host.appendChild(pEl);
            } else {
              pEl.textContent = lineText;
              if (heroCardEl && pEl.nextSibling !== heroCardEl) host.insertBefore(pEl, heroCardEl);
            }
            if (window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.renderForView === 'function') {
              window.EigoFlowStageReadingGuide.renderForView('viewHome');
            }
            // #597: Show upcoming 5-sheet mainline breakdown on Home
            const rgc597 = window.EigoFlowReadingGrammarCycle;
            if (rgc597 && typeof rgc597.buildUpcomingFiveSlots === 'function') {
              const pStats597 = (typeof app.p116GetDailyPrintStats === 'function') ? app.p116GetDailyPrintStats() : null;
              const todayDone597 = pStats597 ? Number(pStats597.done) || 0 : 0;
              const ks597 = kmState();
              const weakMap597 = (ks597 && ks597.eikenWeak) || {};
              const hasWeak597 = Object.values(weakMap597).some(v => Number(v) > 0);
              const slots597 = rgc597.buildUpcomingFiveSlots({
                todayPrintDone: todayDone597,
                hasWeak: hasWeak597,
                hasFsrs: false,
                silent: !!(s && s.silentMode)
              });
              const todayGoal597 = pStats597 ? (Number(pStats597.goal) || 5) : 5;
              const qPrefix597 = todayGoal597 < 5
                ? `📋 次の5枚予定（今日の目標は最初の${todayGoal597}枚・${todayGoal597 + 1}枚目以降は任意）：`
                : `📋 次の5枚（今日の目標${todayGoal597}枚の内訳）：`;
              const qText597 = qPrefix597 + slots597.map((it, idx) => `${idx === 0 ? '▶' : ''}${it.index}.${it.label}`).join(' → ');
              let qEl = document.getElementById('p597UpcomingQueue');
              if (!qEl) {
                qEl = el('div', {
                  id: 'p597UpcomingQueue',
                  style: 'font-size:0.74rem;font-weight:700;color:#334155;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:5px 10px;margin:4px 0 6px;line-height:1.45;'
                }, qText597);
                if (heroCardEl && heroCardEl.nextSibling) host.insertBefore(qEl, heroCardEl.nextSibling);
                else host.appendChild(qEl);
              } else {
                qEl.textContent = qText597;
              }
              // #735/#737/#742: Fold all secondary resume cards, extra CTA buttons (sprint/reading cycle/alt details), pacing banner, print stack chips & upcoming queue into a clean details toggle so the initial viewport focuses on 1 primary CTA without duplicate numbers
              if (heroCardEl) {
                let det735 = document.getElementById('p735HomeMoreDetails');
                if (!det735) {
                  det735 = el('details', {
                    id: 'p735HomeMoreDetails',
                    style: 'margin:6px 0;padding:5px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.74rem;'
                  },
                    el('summary', { style: 'cursor:pointer;font-weight:800;color:#475569;list-style:none;' }, '📊 くわしい数字・続きから再開を見る'),
                    el('div', { id: 'p735HomeMoreBody', style: 'margin-top:6px;display:flex;flex-direction:column;gap:6px;' })
                  );
                  if (heroCardEl.nextSibling) host.insertBefore(det735, heroCardEl.nextSibling);
                  else host.appendChild(det735);
                }
                const body735 = det735.querySelector('#p735HomeMoreBody');
                const foldNodes = [qEl];
                host.querySelectorAll('.p262-home-mock-resume, .p261-home-resume-card, .p117-pacing-banner, .p116-print-stack, #btnHomeVocabSprint, #btnHomeReadingCycle, .p116-alt-details').forEach(n => {
                  if (n && n !== heroCardEl && n !== det735 && !det735.contains(n)) foldNodes.push(n);
                });
                foldNodes.forEach(n => { if (n && body735 && n.parentNode !== body735) body735.appendChild(n); });
                // #75: Move pre-CTA settings strip out of top hero area & turn drawer sections into exclusive 1-open accordion
                organizeHomeHeroAndDrawer(host, { tg, silent: !!(s && s.silentMode) });
                // Deduplicate repeated revenge count between hero badge/sub and main CTA
                const mainCta737 = heroCardEl.querySelector('.p85-main-cta');
                const heroBadge737 = heroCardEl.querySelector('.p85-hero-badge');
                const heroSub742 = heroCardEl.querySelector('.p85-hero-sub');
                const ctaRevMatch742 = mainCta737 ? String(mainCta737.textContent || '').match(/リベンジ（(\d+)問）/) : null;
                if (ctaRevMatch742) {
                  if (heroBadge737) {
                    heroBadge737.textContent = String(heroBadge737.textContent || '')
                      .replace(/（?苦手の残り全体\s*\d+問）?/g, '')
                      .replace(/・?今日のリベンジ\s*\d+問/g, '')
                      .replace(/[・｜|]\s*$/, '')
                      .trim() || 'おすすめ';
                  }
                  if (heroSub742) {
                    const subClean742 = String(heroSub742.textContent || '')
                      .replace(/（?苦手の残り全体\s*\d+問）?/g, '')
                      .replace(/・?今日のリベンジ\s*\d+問/g, '')
                      .replace(/\s*[・｜|]\s*$/, '')
                      .trim();
                    if (subClean742 !== String(heroSub742.textContent || '').trim()) {
                      heroSub742.textContent = subClean742;
                    }
                  }
                }
              }
            }
          } catch (_) {}
        }, 0);
      }
      return { g3SubTools, otherModes, pacingBar, mockTrendBar, utilStrip, activeGradePartBar, g3OnlyNotice, otherGradeSummaryText };
    }

    return {
      buildImprovementReportCopier,
      buildDrawerSections
    };
  }

  function organizeHomeHeroAndDrawer(host, opts) {
    if (!host || typeof host.querySelector !== 'function' || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    const o = opts || {};
    const tg = String(o.tg || '5');
    const silent = !!o.silent;
    const det735 = host.querySelector('#p735HomeMoreDetails');
    const topStrip = host.querySelector('.p85-top-strip');
    if (topStrip && !host.querySelector('#p75HomeQuickSettings')) {
      const quickDet = document.createElement('details');
      quickDet.id = 'p75HomeQuickSettings';
      quickDet.className = 'p75-home-quick-settings';
      quickDet.style.cssText = 'margin:6px 0;padding:5px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.74rem;';
      const quickSum = document.createElement('summary');
      quickSum.style.cssText = 'cursor:pointer;font-weight:800;color:#475569;list-style:none;min-height:36px;display:flex;align-items:center;';
      quickSum.textContent = `⚙️ 級・試験日・声の切替（いま：${tg}級・${silent ? '声なし' : '声あり'}）`;
      const quickBody = document.createElement('div');
      quickBody.className = 'p75-home-quick-body';
      quickBody.style.cssText = 'margin-top:6px;';
      quickDet.appendChild(quickSum);
      quickDet.appendChild(quickBody);
      quickBody.appendChild(topStrip);
      if (det735 && det735.parentNode) {
        det735.parentNode.insertBefore(quickDet, det735.nextSibling);
      } else {
        host.appendChild(quickDet);
      }
    }
    const drawer = host.querySelector('.p85-drawer');
    if (drawer && typeof drawer.querySelectorAll === 'function') {
      const secs = Array.from(drawer.querySelectorAll('.p85-drawer-sec'));
      const folds = [];
      secs.forEach((sec, idx) => {
        if (!sec || sec.tagName === 'DETAILS' || (sec.parentNode && sec.parentNode.className && String(sec.parentNode.className).includes('p75-drawer-sec-fold'))) return;
        const titleEl = typeof sec.querySelector === 'function' ? sec.querySelector('.p85-drawer-sec-title') : null;
        const det = document.createElement('details');
        det.className = 'p75-drawer-sec-fold';
        det.dataset.p75SecIdx = String(idx);
        if (idx === 0) det.open = true;
        det.style.cssText = 'margin:6px 0;padding:8px 10px;border-radius:12px;background:var(--surface,#fff);border:1px solid var(--border,#cbd5e1);';
        const sum = document.createElement('summary');
        sum.className = 'p75-drawer-sec-summary';
        sum.style.cssText = 'cursor:pointer;font-weight:900;font-size:0.86rem;color:#1e293b;list-style:none;min-height:40px;display:flex;align-items:center;justify-content:space-between;';
        if (titleEl) {
          if (titleEl.id) sum.id = titleEl.id;
          sum.textContent = `▸ ${String(titleEl.textContent || '').trim()}`;
          if (titleEl.parentNode) titleEl.parentNode.removeChild(titleEl);
        } else {
          sum.textContent = `▸ メニュー ${idx + 1}`;
        }
        const body = document.createElement('div');
        body.className = 'p75-drawer-sec-body';
        body.style.cssText = 'margin-top:8px;';
        while (sec.firstChild) body.appendChild(sec.firstChild);
        det.appendChild(sum);
        det.appendChild(body);
        if (sec.parentNode) sec.parentNode.replaceChild(det, sec);
        folds.push(det);
      });
      const allFolds = folds.length ? folds : Array.from(drawer.querySelectorAll('details.p75-drawer-sec-fold'));
      allFolds.forEach((det) => {
        if (!det || det._p75AccordionBound || typeof det.addEventListener !== 'function') return;
        det._p75AccordionBound = true;
        det.addEventListener('toggle', () => {
          if (!det.open) return;
          allFolds.forEach((other) => {
            if (other && other !== det && other.open) other.open = false;
          });
        });
      });
      const examDet = drawer.querySelector('#p522ExamDateSettings');
      if (examDet && typeof examDet.addEventListener === 'function' && !examDet._p75ParentSync) {
        examDet._p75ParentSync = true;
        examDet.addEventListener('toggle', () => {
          if (examDet.open && typeof examDet.closest === 'function') {
            const parentFold = examDet.closest('details.p75-drawer-sec-fold');
            if (parentFold && !parentFold.open) parentFold.open = true;
          }
        });
      }
    }
  }

  global.EigoFlowFocusHomeCards = { create, organizeHomeHeroAndDrawer };
})(window);
