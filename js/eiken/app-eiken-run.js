// 役割: 英検4択・語順・長文・リスニングの出題進行、結果集計画面、イベントバインドを担当する
// 公開する関数: window.EigoFlowEikenRun (create, loadEikenQuestionBase, finishEikenSessionBase, bindEikenEvents)
// 依存先: window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      getLocalDateStr, $, el, saveData, sfx, soundAllowed, speakNow, speakDialogue, toast, showView, renderHome, kmState, kmGetCurrentGrade, p116GetDailyPrintStats, p116RecordDailyPrintDone, p116BuildPrintStackBar, p116EvaluateKumonGrade, p116QueueRepeatSet, stopEikenTimer, ekPassedMap, startEikenGlobalWeakDrill, p68StartMasteryGapScan, p90ShuffleChoiceQueue, p101StopOverlap, p101PlayOverlapSequence, k13RecordReadingAction, k13EvaluateReadingClear, k13BuildStepBadgeRow, p99BuildEPencilPanel, openEikenStage, p67LaunchConfetti, p67ComputeGrowthStats, p65IsDraftAnswered, p65OpenMockReviewModal, p92BuildReadingBridgePanel, nsSpeakSlow, p20BuildWrongExplain, p41ScoreOfficial16
    } = app;

    function loadEikenQuestionBase() {
      if (typeof window !== 'undefined' && typeof window.eigoFlowHideToast === 'function') window.eigoFlowHideToast();
      if (window._p61PreviewTimer) { clearInterval(window._p61PreviewTimer); window._p61PreviewTimer = null; }
      if (typeof p101StopOverlap === 'function') p101StopOverlap();
      if (typeof app.stopSpeech === 'function') app.stopSpeech();
      const it = app.EK.queue[app.EK.idx];
      app.EK.answered = false;
      app.EK._p98QStartAt = Date.now();
      app.EK._p249QuestionShownAt = app.EK._p98QStartAt;
      app.EK._p628KbdChoiceFocused = false;
      if (typeof window !== 'undefined') {
        window._p627QStartAt = app.EK._p98QStartAt;
        window._p627LastElapsedMs = 0;
      }
      try { if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0); } catch (_) {}
      try { if ($('ekStageWrap')) $('ekStageWrap').scrollTop = 0; if ($('viewEiken')) $('viewEiken').scrollTop = 0; } catch (_) {}
      const isRev220 = !!(app.EK && app.EK._p97InRevenge);
      if ($('ekPrintNumBadge') && typeof p116GetDailyPrintStats === 'function') {
        const st248 = p116GetDailyPrintStats();
        if (!app.EK._p271StartPrintNum) app.EK._p271StartPrintNum = st248.nextNum;
        st248.nextNum = app.EK._p271StartPrintNum;
        const isRo780 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
        $('ekPrintNumBadge').textContent = isRo780 ? '🔒 確認モード（枚数は増えません）' : `📄 今日 ${st248.nextNum}枚目`;
        $('ekPrintNumBadge').hidden = false;
      }
      const baseTot220 = (app.EK && app.EK._p97BaseTotal) || app.EK.queue.length;
      const fixedCnt220 = (app.EK && app.EK._p97FixedIds) ? Object.keys(app.EK._p97FixedIds).length : 0;
      if (isRev220) {
        const revIdx = Math.max(1, (app.EK.idx - baseTot220) + 1);
        const revTot = Math.max(1, app.EK.queue.length - baseTot220);
        $('ekProgBadge').textContent = `🔁 リベンジ ${revIdx}/${revTot}問`;
        $('ekOkCnt').textContent = String(Math.min(baseTot220, app.EK.ok + fixedCnt220));
        $('ekNgCnt').textContent = String(Math.max(0, app.EK.ng - fixedCnt220));
      } else {
        $('ekProgBadge').textContent = `${app.EK.idx + 1} / ${app.EK.queue.length} 問`;
        const sr262 = $('ekOkCnt') && $('ekOkCnt').parentElement && $('ekOkCnt').parentElement.parentElement;
        if (sr262) sr262.hidden = !!(app.EK.kind === 'mock' && !app.EK.submitted);
        const sa751 = Number(app.EK._p617ScriptAssistedOk) || 0;
        $('ekOkCnt').textContent = sa751 > 0 ? `${Math.max(0, app.EK.ok - sa751)}（読解確認 ${sa751}）` : String(app.EK.ok);
        $('ekNgCnt').textContent = String(app.EK.ng);
      }
      app.EK._p654NeedFix = false;
      if (typeof window !== 'undefined') window._p654UnlockEkNext = null;
      if (typeof window !== 'undefined' && typeof window.eigoFlowClearEkStickyBar === 'function') window.eigoFlowClearEkStickyBar();
      const staleSkip654 = typeof document !== 'undefined' && document.getElementById ? document.getElementById('btnEkSkipFix') : null;
      if (staleSkip654 && typeof staleSkip654.remove === 'function') staleSkip654.remove();
      const staleFp129 = typeof document !== 'undefined' && document.getElementById ? document.getElementById('ekFixPromptBanner') : null;
      if (staleFp129 && typeof staleFp129.remove === 'function') staleFp129.remove();
      $('ekExplainBox').hidden = true;
      if ($('ekStageWrap') && $('ekStageWrap').dataset) $('ekStageWrap').dataset.answered = '0';
      $('ekExplainBox').replaceChildren?.();
      $('btnEkNext').hidden = true;
      $('btnEkNext').disabled = false;
      if ($('ekNextStickyBar')) $('ekNextStickyBar').hidden = true;

      const body = $('ekPlayBody');
      body.replaceChildren();
      if ($('ekStageWrap') && $('ekStageWrap').dataset) $('ekStageWrap').dataset.part = (it && it._part) ? String(it._part) : '';
      if (app.EK) app.EK._p620UsedScript = false;
      if ($('ekExplainBox') && $('ekExplainBox').dataset) delete $('ekExplainBox').dataset.scriptUsed;
      if (app.EK && app.EK.kind === 'mock' && !app.EK.submitted && typeof window._p619SavePausedMock === 'function') {
        window._p619SavePausedMock(app.EK);
      }
      if (window._p259) { window._p259.savePartResume(); window._p259.renderResumeBanner(body, loadEikenQuestionBase); }
      if (isRev220) {
        body.appendChild(el('div', { class: 'between', style: 'margin-bottom:8px;padding:7px 10px;border-radius:10px;background:#eef2ff;border:1px solid #a5b4fc;font-size:0.8rem;' },
          el('strong', { style: 'color:#3730a3;' }, '🔁 即時100点リベンジ中（その場で直して100点にしよう！）'),
          el('button', { type: 'button', class: 'btn xs', style: 'background:transparent;border:none;color:#64748b;text-decoration:underline;', onclick: app.finishEikenSession }, 'リベンジをやめて結果へ')
        ));
      }

      const isMockReview = !!(app.EK && app.EK.reviewMode && !app.EK.submitted);
      const backBtn701 = $('btnEkBackMenu');
      if (backBtn701) backBtn701.textContent = (app.EK && app.EK.kind === 'mock' && !app.EK.submitted) ? '⏸ 中断して戻る（自動保存）' : '← 形式選択へ';
      let p65MapBtn = null;
      const p65SyncReviewBar = () => {
        if (!p65MapBtn || !app.EK) return;
        let aCnt = 0, fCnt = 0;
        for (let i = 0; i < app.EK.queue.length; i++) {
          if (p65IsDraftAnswered(i)) aCnt++;
          if (app.EK.flags && app.EK.flags[i]) fCnt++;
        }
        p65MapBtn.textContent = `📋 一覧（解答済み ${aCnt}/${app.EK.queue.length}${fCnt ? ` 🚩${fCnt}` : ''}）`;
      };
      if (isMockReview) {
        const isFlagged = !!(app.EK.flags && app.EK.flags[app.EK.idx]);
        const btnPrev = el('button', {
          type: 'button', class: 'btn xs soft', disabled: app.EK.idx === 0,
          onclick: () => { if (app.EK.idx > 0) { app.EK.idx--; sfx.tap(); app.loadEikenQuestion(); } }
        }, '← 前へ');
        const btnFlag = el('button', {
          type: 'button', class: 'btn xs ' + (isFlagged ? 'primary' : 'soft'),
          style: isFlagged ? 'background:#d97706;border-color:#d97706;' : '',
          onclick: () => {
          app.EK.flags[app.EK.idx] = !app.EK.flags[app.EK.idx];
          const fl = !!app.EK.flags[app.EK.idx];
          btnFlag.className = 'btn xs ' + (fl ? 'primary' : 'soft');
          btnFlag.style.cssText = fl ? 'background:#d97706;border-color:#d97706;' : '';
          btnFlag.textContent = fl ? '🚩 見直し中' : '🚩 見直し';
          p65SyncReviewBar();
          sfx.tap();
          }
        }, isFlagged ? '🚩 見直し中' : '🚩 見直し');
        p65MapBtn = el('button', {
          type: 'button', class: 'btn xs soft',
          onclick: () => { sfx.tap(); p65OpenMockReviewModal(); }
        }, '📋 一覧（解答済み）');
        const btnNextM = el('button', {
          type: 'button', class: 'btn xs primary',
          onclick: () => {
          sfx.tap();
          if (app.EK.idx + 1 < app.EK.queue.length) { app.EK.idx++; app.loadEikenQuestion(); }
          else p65OpenMockReviewModal();
          }
        }, app.EK.idx + 1 < app.EK.queue.length ? '次へ →' : '🏁 確認＆提出');
        p65SyncReviewBar();
        body.appendChild(el('div', { class: 'p65-mock-bar' }, btnPrev, btnFlag, p65MapBtn, btnNextM));
      }

      const isRevenge168 = !!(app.EK && !isMockReview && app.EK.kind !== 'mock' && (app.EK.kind === 'weak' || app.EK._p97InRevenge || app.EK.partKey === 'weak'));
      const solvedMap168 = (typeof kmState === 'function' && kmState() && kmState().eikenSolved) || {};
      const miniHint168 = buildUnseenRevengeMiniHint(it, solvedMap168, isRevenge168);
      if (miniHint168) {
        body.appendChild(el('div', {
          class: 'p168-unseen-revenge-hint',
          style: 'margin-bottom:8px;padding:7px 10px;border-radius:10px;background:#fefce8;border:1px solid #fde047;color:#854d0e;font-size:0.78rem;font-weight:800;line-height:1.45;'
        }, miniHint168));
      }
      const pickReason136 = (it && it._pickReason) || (
        (app.EK && (app.EK.kind === 'weak' || app.EK._p97InRevenge))
          ? '🔥 苦手克服（以前ミスした問題）'
          : (app.EK && String(app.EK.partKey || '').includes('fsrs_due')
            ? '🔁 忘れかけ復習（記憶定着タイミング）'
            : '')
      );
      if (!isMockReview && pickReason136 && app.EK && app.EK.kind !== 'mock') {
        body.appendChild(el('div', {
          class: 'p494-pick-reason',
          style: 'margin-bottom:6px;display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;background:#f1f5f9;border:1px solid #cbd5e1;color:#334155;font-size:0.72rem;font-weight:800;'
        }, `出題理由：${pickReason136}`));
      }
      const isDialogue706 = !!(it && it._part === 'vocab' && /(?:^|\n)\s*A\s*[:：]/.test(String(it.q || '')) && /(?:^|\n|\s)B\s*[:：]/.test(String(it.q || '')));
      if ($('ekPartBadge') && app.EK && app.EK.kind !== 'mock') {
        if (isDialogue706) {
          $('ekPartBadge').textContent = `💬 会話表現 ｜ ${app.EK.grade}級`;
        } else if (it && it._part === 'vocab') {
          $('ekPartBadge').textContent = `✏️ 文法・語彙 ｜ ${app.EK.grade}級`;
        } else if (app.EK.title) {
          $('ekPartBadge').textContent = app.EK.title;
        }
      }
      if (typeof window !== 'undefined' && window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.renderForView === 'function') {
        const sub496 = (app.EK && app.EK.kind === 'mock') ? 'eiken_mock' : (isDialogue706 ? 'eiken_dialogue' : ('eiken_' + String((it && it._part) || 'reading')));
        try { window.EigoFlowStageReadingGuide.renderForView('viewEiken', { subStage: sub496 }); } catch (_) {}
      }

      if (it._part === 'vocab') {
        const qRaw544 = String(it.q || '');
        const tagM544 = qRaw544.match(/^\s*【([^】]+)】\s*/);
        const qTag544 = tagM544 ? tagM544[1] : '';
        const qDisplay544 = tagM544 ? qRaw544.slice(tagM544[0].length) : qRaw544;
        const withTagExp544 = (baseExp) => {
          const b = String(baseExp || '');
          if (!qTag544 || b.includes(qTag544)) return b;
          return b ? `${b}（分野：${qTag544}）` : `分野：${qTag544}`;
        };
        const hasBlank228 = /\(\s*\)|（\s*）|_{2,}/.test(qDisplay544);
        const vocabGuide228 = hasBlank228
          ? '（　）に入る正しい語を1つ選ぼう：'
          : 'もっとも適切な答えを1つ選ぼう：';
        body.appendChild(el('div', { class: 'ek-q-box', style: 'white-space:pre-line;' },
          el('div', { class: 'p228-vocab-guide', style: 'font-size:0.78rem;font-weight:800;color:#4f46e5;margin-bottom:6px;' }, vocabGuide228),
          el('div', null, qDisplay544),
          (isDialogue706 && soundAllowed()) ? el('button', {
            type: 'button',
            class: 'btn xs soft p706-dialogue-audio-btn',
            onclick: () => {
              sfx.tap();
              const spk = qDisplay544.replace(/\(\s*\)|（\s*）|_{2,}/g, ' ... ').replace(/^[AB]\s*[:：]\s*/gm, '').trim();
              if (spk) speakNow(spk);
            }
          }, '🔊 会話を聞く（A→B）') : null
        ));
        const grid = el('div', { class: 'ek-choices' });
        it.opts.forEach((op, oi) => {
          const btn = el('button', {
          type: 'button', class: 'ek-choice',
          onclick: () => {
          if (isMockReview) {
            app.EK.draftAnswers[app.EK.idx] = { choiceIdx: oi };
            [...grid.children].forEach((c, ci) => c.classList.toggle('selected', ci === oi));
            p65SyncReviewBar();
            sfx.tap();
            return;
          }
          if (app.EK.answered) return;
          const isOk = oi === it.ans;
          btn.classList.add(isOk ? 'ok' : 'ng');
          if (!isOk) grid.children[it.ans].classList.add('ok');
          [...grid.children].forEach(c => c.disabled = true);
          const p20Extra = (!isOk && typeof p20BuildWrongExplain === 'function') ? p20BuildWrongExplain(it, op) : '';
          const baseExp544 = withTagExp544(it.exp);
          app.recordEikenAnswer(it, isOk, p20Extra ? (baseExp544 + '\n' + p20Extra) : baseExp544, op);
          if (typeof btnVocabIdk !== 'undefined' && btnVocabIdk) btnVocabIdk.hidden = true;
          if (soundAllowed()) {
            const spkLines = (window.EigoFlowEikenStudy && typeof window.EigoFlowEikenStudy.buildPostAnswerSpeakLines === 'function')
              ? window.EigoFlowEikenStudy.buildPostAnswerSpeakLines(it)
              : (it.full ? [it.full] : []);
            if (spkLines.length) speakNow(spkLines);
          }
          }
          }, `${oi + 1}. ${op}`);
          if (isMockReview && app.EK.draftAnswers[app.EK.idx] && app.EK.draftAnswers[app.EK.idx].choiceIdx === oi) btn.classList.add('selected');
          grid.appendChild(btn);
        });

        const btnVocabIdk = !isMockReview ? el('button', {
          type: 'button', class: 'btn sm soft p260-vocab-idk-btn', style: 'width:100%;margin-top:8px;min-height:44px;font-weight:800;',
          onclick: () => {
          if (app.EK.answered) return;
          if (grid.children[it.ans]) grid.children[it.ans].classList.add('ok');
          [...grid.children].forEach(c => c.disabled = true);
          btnVocabIdk.hidden = true;
          app.EK.idkCount = (app.EK.idkCount || 0) + 1;
          app.recordEikenAnswer(it, false, withTagExp544(it.exp), '（分からない）');
          }
        }, '❓ 分からない（答えと解説を見る）') : null;
        body.appendChild(grid);
        if (btnVocabIdk) body.appendChild(btnVocabIdk);
      } else if (it._part === 'writing') {
        const isEmail = it._wType === 'email' || it.type === 'email';
        const badgeText = isEmail ? '✉️ ライティング（Eメール返信・15〜25語目安）' : '✍️ ライティング（意見論述・25〜35語目安）';
        const qBox = el('div', { class: 'ek-q-box', style: 'white-space:pre-line;' },
          el('div', { style: 'font-size:0.78rem;font-weight:900;color:#7c3aed;margin-bottom:6px;' }, badgeText),
          el('div', { style: 'font-weight:900;font-size:0.98rem;margin-bottom:6px;' }, it.q || it.prompt || ''),
          it.emailBody ? el('div', { style: 'background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;font-size:0.84rem;margin-top:6px;line-height:1.55;' }, it.emailBody) : '',
          it.ja ? el('div', { style: 'font-size:0.78rem;color:#64748b;margin-top:6px;' }, '和訳ヒント：' + it.ja) : ''
        );
        const ta = el('textarea', {
          rows: 5,
          placeholder: isEmail ? 'Thank you for your e-mail. ...（本文のみ 15〜25語）' : 'I think ... First, ... Second, ...（25〜35語）',
          style: 'width:100%;border:2px solid #c4b5fd;border-radius:12px;padding:10px;font-size:0.95rem;margin-top:6px;font-family:inherit;'
        });
        if (isMockReview && app.EK.draftAnswers[app.EK.idx] && typeof app.EK.draftAnswers[app.EK.idx].text === 'string') {
          ta.value = app.EK.draftAnswers[app.EK.idx].text;
        }
        const wcBar = el('div', { style: 'font-size:0.78rem;font-weight:900;color:#475569;margin-top:4px;' }, isEmail ? '本文語数: 0語（目安15〜25語）' : '語数: 0語（目安25〜35語）');
        const syncMockWc = () => {
          const wcInfo = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateWritingWordCount === 'function')
          ? window.EigoFlowGrading.evaluateWritingWordCount(ta.value, isEmail)
          : { countForEval: ta.value.trim() ? ta.value.trim().split(/\s+/).filter(Boolean).length : 0, status: 'ok', min: isEmail ? 15 : 25, max: isEmail ? 25 : 35 };
          wcBar.style.color = wcInfo.status === 'over' ? '#dc2626' : '#475569';
          wcBar.textContent = (isEmail ? `本文語数: ${wcInfo.countForEval}語（目安15〜25語）` : `語数: ${wcInfo.countForEval}語（目安25〜35語）`) + (wcInfo.status === 'over' ? ' ⚠️語数オーバー注意' : '');
          if (isMockReview) {
          app.EK.draftAnswers[app.EK.idx] = { text: ta.value };
          p65SyncReviewBar();
          }
        };
        ta.addEventListener('input', syncMockWc);
        syncMockWc();
        const chips = isEmail
          ? ['Thank you for your e-mail.', 'I like ... because ...', 'Also, ...', 'See you soon!']
          : ['I think that ...', 'I have two reasons.', 'First, ... because ...', 'Second, ...', 'For these reasons, I think ...'];
        const chipRow = el('div', { class: 'row', style: 'gap:5px;flex-wrap:wrap;margin-top:6px;' },
          ...chips.map(c => el('button', {
          type: 'button', class: 'btn xs soft',
          onclick: () => { ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + c + ' '; ta.dispatchEvent(new Event('input')); ta.focus(); }
          }, '+ ' + c))
        );
        const mockSender = String(it.emailFrom || 'Alex').split(/[\s(]/)[0] || 'Alex';
        const taWrapped = isEmail
          ? el('div', { class: 'p65-email-frame', style: 'margin-top:8px;' },
          el('div', { class: 'p65-email-printed' },
            el('span', null, `Hi, ${mockSender},`),
            el('span', { class: 'p65-email-tag' }, '📄 解答用紙に印刷済（語数外）')
          ),
          ta,
          el('div', { class: 'p65-email-printed bottom' },
            el('span', null, 'Best wishes,'),
            el('span', { class: 'p65-email-tag' }, '📄 印刷済（本文のみ15〜25語）')
          )
          )
          : ta;
        const subBtn = isMockReview
          ? el('button', {
          type: 'button', class: 'btn primary', style: 'margin-top:10px;width:100%;',
          onclick: () => {
            app.EK.draftAnswers[app.EK.idx] = { text: ta.value };
            p65SyncReviewBar();
            sfx.tap();
            if (app.EK.idx + 1 < app.EK.queue.length) { app.EK.idx++; app.loadEikenQuestion(); }
            else p65OpenMockReviewModal();
          }
          }, app.EK.idx + 1 < app.EK.queue.length ? '💾 下書き保存して次の問題へ →' : '🏁 見直し一覧・提出へ →')
          : el('button', {
          type: 'button', class: 'btn primary', style: 'margin-top:10px;width:100%;',
          onclick: () => {
            if (app.EK.answered) return;
            const txt = ta.value.trim();
            if (!txt) { wcBar.textContent = '⚠️ 英文を入力してから採点してね！'; wcBar.style.color = '#dc2626'; return; }
            const sc = typeof p41ScoreOfficial16 === 'function' ? p41ScoreOfficial16(txt, isEmail, it) : { content: 3, structure: 3, vocab: 3, grammar: 3, total: 12, advice: [] };
            if (app.EK.partStats && app.EK.partStats.writing) {
              app.EK.partStats.writing.pts = (app.EK.partStats.writing.pts || 0) + sc.total;
              app.EK.partStats.writing.maxPts = (app.EK.partStats.writing.maxPts || 0) + 16;
            }
            const isOk = sc.total >= 11;
            subBtn.disabled = true;
            ta.readOnly = true;
            const summary = `公式4観点採点：${sc.total}/16点（内容${sc.content}・構成${sc.structure}・語彙${sc.vocab}・文法${sc.grammar}）\n` +
              (sc.advice || []).join(' / ') +
              (it.model ? `\n【満点モデル解答】\n${it.model}` : '');
            app.recordEikenAnswer(it, isOk, summary);
          }
          }, '✅ 公式16点満点で採点して次へ');
        body.append(qBox, chipRow, taWrapped, wcBar, subBtn);
      } else if (it._part === 'order') {
        body.appendChild(el('div', { class: 'ek-q-box' }, '日本語の意味になるように語句を並び替えよう：', el('br'), el('strong', { style: 'color:var(--primary);' }, it.ja)));
        const slots = el('div', { class: 'ek-order-slots' }, el('span', { class: 'sub', style: 'font-size:0.82rem;' }, '下の語句をタップして並べてね'));
        const pool = el('div', { class: 'row ek-order-pool', style: 'margin-bottom:10px;flex-wrap:wrap;' });
        const picked = [];
        const og = window.EigoFlowGrading;
        const shuffled = it.chunks.map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5);

        let speakingIdx474 = -1;
        let p654OrderFixMode = false;
        const redrawOrder = () => {
          if (typeof hideOrderWarn === 'function') hideOrderWarn();
          slots.replaceChildren();
          if (!picked.length) {
          slots.appendChild(el('span', { class: 'sub', style: 'font-size:0.82rem;' }, '下の語句をタップして並べてね'));
          } else {
          picked.forEach((pObj, pi) => {
          slots.appendChild(el('button', {
            type: 'button', class: 'ek-chip picked',
            disabled: !!(app.EK.answered && !p654OrderFixMode),
            'data-speaking': speakingIdx474 === pObj.i ? '1' : '0',
            style: speakingIdx474 === pObj.i ? 'background:#dbeafe;border-color:#2563eb;color:#1d4ed8;' : '',
            onclick: () => { if (app.EK.answered && !p654OrderFixMode) return; picked.splice(pi, 1); redrawOrder(); }
          }, '🔊 ' + (og?.formatOrderSlotText?.(pObj.t, pi, picked.length, it.chunks.length, it.ans) || pObj.t)));
          });
          }
          [...pool.children].forEach(b => {
          const used = picked.some(p => p.i === Number(b.dataset.idx));
          b.classList.toggle('used', used);
          b.hidden = used;
          b.disabled = used || (!!app.EK.answered && !p654OrderFixMode);
          });
          if (isMockReview) {
          app.EK.draftAnswers[app.EK.idx] = { built: picked.map(p => p.t).join(' '), pickedIdx: picked.map(p => p.i) };
          p65SyncReviewBar();
          }
        };

        shuffled.forEach(obj => {
          pool.appendChild(el('button', {
          type: 'button', class: 'ek-chip', 'data-idx': obj.i,
          onclick: () => {
          if (app.EK.answered && !p654OrderFixMode) return;
          if (picked.some(p => p.i === obj.i)) return;
          picked.push(obj);
          sfx.tap();
          if (soundAllowed()) speakNow(window.EigoFlowAudioSpeech && window.EigoFlowAudioSpeech.formatChipForTts ? window.EigoFlowAudioSpeech.formatChipForTts(obj.t, it.ans) : obj.t);
          if (soundAllowed()) {
            speakingIdx474 = obj.i;
            orderWarn.textContent = `🔊 再生中: ${obj.t}`;
            orderWarn.hidden = false;
            setTimeout(() => {
              if (speakingIdx474 === obj.i) { speakingIdx474 = -1; redrawOrder(); }
              if (orderWarn.textContent === `🔊 再生中: ${obj.t}`) orderWarn.hidden = true;
            }, 900);
          }
          redrawOrder();
          }
          }, og?.formatOrderChipText?.(obj.t) || obj.t));
        });

        let orderActionRow = null;
        let orderTapHint = null;
        const orderWarn = el('div', { class: 'sub ek-order-warn', role: 'status', 'aria-live': 'polite', hidden: true });
        const showOrderWarn = (msg) => {
          orderWarn.textContent = msg;
          orderWarn.hidden = false;
          sfx.nudge();
          if (typeof app.toast === 'function') app.toast(msg);
        };
        const hideOrderWarn = () => {
          orderWarn.hidden = true;
          orderWarn.textContent = '';
        };
        const lockOrderAfterGrading = (answeredText, isOkAns) => {
          hideOrderWarn();
          slots.classList.add('ek-order-locked');
          pool.classList.add('ek-order-locked');
          if (orderActionRow) orderActionRow.classList.add('ek-order-locked');
          [...slots.children].forEach(c => {
          if (c && String(c.tagName || '').toUpperCase() === 'BUTTON') {
          c.disabled = true;
          if (typeof c.setAttribute === 'function') c.setAttribute('aria-disabled', 'true');
          }
          });
          [...pool.children].forEach(c => {
          if (c && String(c.tagName || '').toUpperCase() === 'BUTTON') {
          c.disabled = true;
          if (typeof c.setAttribute === 'function') c.setAttribute('aria-disabled', 'true');
          }
          });
          btnCheck.disabled = true;
          btnCheck.textContent = '✓ 採点済み';
          btnCheck.classList.remove('primary');
          btnCheck.classList.remove('is-grading');
          btnCheck.classList.add('ek-graded-done');
          if (typeof btnCheck.removeAttribute === 'function') btnCheck.removeAttribute('aria-busy');
          if (typeof btnCheck.setAttribute === 'function') btnCheck.setAttribute('aria-disabled', 'true');
          btnReset.disabled = true;
          btnReset.classList.add('ek-graded-done');
          if (typeof btnReset.setAttribute === 'function') btnReset.setAttribute('aria-disabled', 'true');
          if (orderTapHint) orderTapHint.hidden = true;
          slots.hidden = true;
          pool.hidden = true;
          if (orderActionRow) orderActionRow.hidden = true;
          if (body && typeof body.appendChild === 'function') {
            const prevEcho = typeof body.querySelector === 'function' ? body.querySelector('.ek-order-answered-echo') : null;
            if (prevEcho && typeof prevEcho.remove === 'function') prevEcho.remove();
            const txt544 = String(answeredText || '').trim();
            const echoEl = el('div', {
              class: 'ek-order-answered-echo ' + (isOkAns ? 'is-ok' : 'is-idk'),
              role: 'status'
            }, isOkAns && txt544
              ? `✓ あなたの並べた英文：${txt544}`
              : '❓ 「分からない」を選択（下の解説で語順を確認しよう）');
            if (typeof body.insertBefore === 'function' && slots.parentNode === body) {
              body.insertBefore(echoEl, slots);
            } else {
              body.appendChild(echoEl);
            }
          }
        };
        let orderGradingBusy = false;
        const deferOrderSpeak = (txt) => {
          if (!soundAllowed()) return;
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => speakNow(txt));
          } else {
            speakNow(txt);
          }
        };
        const btnCheck = el('button', {
          type: 'button', class: 'btn primary sm',
          onclick: () => {
          if (orderGradingBusy) return;
          if (app.EK.answered && !p654OrderFixMode) return;
          if (!picked.length) {
          showOrderWarn('⚠️ まだ語句が選ばれていません。下の語句をタップして並べてから答え合わせしてください。');
          return;
          }
          const totalChunks = Array.isArray(it.chunks) ? it.chunks.length : 0;
          if (totalChunks > 0 && picked.length < totalChunks) {
          showOrderWarn(`⚠️ まだ ${totalChunks - picked.length} 個の語句が残っています（${picked.length}/${totalChunks}）。すべて並べてから答え合わせしてください。`);
          return;
          }
          hideOrderWarn();
          orderGradingBusy = true;
          btnCheck.disabled = true;
          if (btnCheck.classList && typeof btnCheck.classList.add === 'function') btnCheck.classList.add('is-grading');
          btnCheck.textContent = '⏳ 判定中…';
          if (typeof btnCheck.setAttribute === 'function') {
            btnCheck.setAttribute('aria-busy', 'true');
            btnCheck.setAttribute('aria-disabled', 'true');
          }
          const pickedTexts = picked.map(p => p.t);
          const built = pickedTexts.join(' ');
          const builtDisp = (og && typeof og.formatOrderSentence === 'function')
            ? og.formatOrderSentence(pickedTexts, it.ans)
            : built;
          const isOk = built.trim() === it.ans.trim();
          try {
          if (p654OrderFixMode) {
            if (isOk) {
              p654OrderFixMode = false;
              if (app.EK) { app.EK._p654FixedIds = app.EK._p654FixedIds || {}; if (it && it.id) app.EK._p654FixedIds[it.id] = true; }
              lockOrderAfterGrading(builtDisp, true);
              deferOrderSpeak(it.ans);
              if (typeof window !== 'undefined' && typeof window._p654UnlockEkNext === 'function') {
                window._p654UnlockEkNext('✨ 正しい語順で並べ直せたよ！次へ進もう！');
              }
            } else {
              btnCheck.disabled = false;
              if (btnCheck.classList && typeof btnCheck.classList.remove === 'function') btnCheck.classList.remove('is-grading');
              if (typeof btnCheck.removeAttribute === 'function') {
                btnCheck.removeAttribute('aria-busy');
                btnCheck.removeAttribute('aria-disabled');
              }
              btnCheck.textContent = '✔ 直しを確認';
              showOrderWarn('⚠️ まだ語順が違うよ！下の正解を見ながら「最初から並べ直す」で直してみよう。');
            }
            return;
          }
          const expectedOrder = Array.isArray(it.chunks) && it.chunks.length === picked.length
          ? it.chunks.slice()
          : String(it.ans || '').trim().split(/\s+/);
          const slotBtns = [...slots.children].filter(c => c && String(c.tagName || '').toUpperCase() === 'BUTTON');
          const fmtTok779 = (tok) => (og && typeof og.formatOrderChipText === 'function') ? (og.formatOrderChipText(tok) || tok) : tok;
          const wrongWords = [];
          slotBtns.forEach((btnEl, pos) => {
          const userTok = String((picked[pos] && picked[pos].t) || '').trim();
          const expTok = String(expectedOrder[pos] || '').trim();
          if (userTok === expTok) {
            btnEl.classList.add('ek-chip-ok');
          } else {
            btnEl.classList.add('ek-chip-ng');
            wrongWords.push(`${pos + 1}番目「${fmtTok779(userTok)}」→ 正しくは「${fmtTok779(expTok)}」`);
          }
          });
          const hasUnifiedDiff665 = !!(window.EigoFlowAnswerFeedback && typeof window.EigoFlowAnswerFeedback.buildOrderDiffAndGlossaryBox === 'function');
          if (!isOk && wrongWords.length && !hasUnifiedDiff665) {
          const diffBox = el('div', { class: 'p243-order-diff', role: 'status' },
            el('strong', null, '🔍 ずれた語句の位置：'),
            el('span', null, wrongWords.join(' ／ '))
          );
          if (typeof slots.insertAdjacentElement === 'function') slots.insertAdjacentElement('afterend', diffBox); else if (body && typeof body.appendChild === 'function') body.appendChild(diffBox);
          }
          it._p665PickedChips = picked.map(p => fmtTok779(p.t));
          app.recordEikenAnswer(it, isOk, `正解：${it.ans}（${it.exp}）`, builtDisp);
          if (isOk) {
            lockOrderAfterGrading(builtDisp, true);
          } else {
            p654OrderFixMode = true;
            btnCheck.disabled = false;
            if (btnCheck.classList && typeof btnCheck.classList.remove === 'function') btnCheck.classList.remove('is-grading');
            if (typeof btnCheck.removeAttribute === 'function') {
              btnCheck.removeAttribute('aria-busy');
              btnCheck.removeAttribute('aria-disabled');
            }
            btnCheck.textContent = '✔ 直しを確認';
            btnReset.textContent = '↩️ 最初から並べ直す';
            if (btnOrderIdk) btnOrderIdk.hidden = true;
            if (btnCheck.classList && typeof btnCheck.classList.remove === 'function') {
              btnCheck.classList.remove('primary');
              if (typeof btnCheck.classList.add === 'function') btnCheck.classList.add('soft');
            }
            if (orderActionRow && !orderActionRow._p631Folded && orderActionRow.parentNode && typeof orderActionRow.parentNode.insertBefore === 'function') {
              orderActionRow._p631Folded = true;
              const retryDet = el('details', {
                id: 'p631OrderRetryDetails',
                class: 'p631-order-retry-details',
                style: 'margin-top:8px;padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;'
              },
                el('summary', { style: 'cursor:pointer;font-size:0.78rem;font-weight:800;color:#475569;' }, '🔁 任意で並べ直して確認する（記録は変わりません）'),
                el('div', { class: 'sub', style: 'font-size:0.74rem;margin:4px 0 6px;' }, '※ このまま下の「次の問題へ」で進めます。確認したい場合だけ並べ直せます。')
              );
              orderActionRow.parentNode.insertBefore(retryDet, orderActionRow);
              if (typeof retryDet.appendChild === 'function') retryDet.appendChild(orderActionRow);
            }
          }
          deferOrderSpeak(it.ans);
          } finally {
            orderGradingBusy = false;
          }
          }
        }, '✔ 答え合わせ');
        const btnReset = el('button', {
          type: 'button', class: 'btn sm',
          onclick: () => { if (!app.EK.answered || p654OrderFixMode) { picked.length = 0; redrawOrder(); } }
        }, 'リセット');
        const btnOrderIdk = !isMockReview ? el('button', {
          type: 'button', class: 'btn sm soft p789-order-idk-btn',
          onclick: () => {
            if (app.EK.answered) return;
            app.EK._p654NeedFix = false;
            lockOrderAfterGrading('', false);
            btnOrderIdk.hidden = true;
            app.EK.idkCount = (app.EK.idkCount || 0) + 1;
            app.recordEikenAnswer(it, false, `正解：${it.ans}（${it.exp}）`, '（分からない）');
            if (soundAllowed()) speakNow(it.ans);
          }
        }, '❓ 分からない（答えと解説を見る）') : null;

        if (isMockReview && app.EK.draftAnswers[app.EK.idx] && Array.isArray(app.EK.draftAnswers[app.EK.idx].pickedIdx)) {
          app.EK.draftAnswers[app.EK.idx].pickedIdx.forEach(idxVal => {
          const found = shuffled.find(o => o.i === idxVal);
          if (found) picked.push(found);
          });
          redrawOrder();
        }
        if (isMockReview) btnCheck.hidden = true;
        orderTapHint = el('div', { class: 'sub p243-order-hint' }, '💡 タップで並べる（全チップ発音🔊対応・1つずつ取り消せます）');
        orderActionRow = el('div', { class: 'row ek-order-actions' }, btnCheck, btnReset, btnOrderIdk);
        body.append(orderTapHint, slots, pool, orderWarn, orderActionRow);
      } else if (it._part === 'reading') {
        const split = el('div', { class: 'ek-reading-split' });
        const bridgeQs541 = (app.EK && Array.isArray(app.EK.queue)) ? app.EK.queue.filter(q => q && q.passageId && q.passageId === it.passageId) : [];
        const bridgePanel = (!isMockReview && typeof p92BuildReadingBridgePanel === 'function') ? p92BuildReadingBridgePanel(it.passageId, { passageQuestions: bridgeQs541 }) : null;
        const readingSents11 = String(it.passage || '').split(/\n+|(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
        const k13BadgeHost = !isMockReview ? el('div', { class: 'k13-reading-badge-host' }) : null;
        let epPanel = null;
        const syncK13Reading = () => {
          if (!k13BadgeHost || typeof k13BuildStepBadgeRow !== 'function') return;
          const rMap = (kmState().readingReadAloudDone) || {};
          const rec = (it.passageId && rMap[it.passageId]) ? rMap[it.passageId] : null;
          k13BadgeHost.replaceChildren(k13BuildStepBadgeRow(rec, !soundAllowed()));
          if (epPanel && typeof epPanel._k13SyncSummary === 'function') epPanel._k13SyncSummary();
        };
        window._k13SyncActiveReadingUi = syncK13Reading;
        epPanel = (!isMockReview && typeof p99BuildEPencilPanel === 'function')
          ? p99BuildEPencilPanel(it.passageId, it.passage, app.EK.grade, syncK13Reading)
          : null;

        let topOverlapRunning = false;
        const topOverlapBtn = (!isMockReview && soundAllowed() && readingSents11.length) ? el('button', {
          type: 'button', class: 'btn xs primary', style: 'font-weight:800;',
          onclick: () => {
          if (topOverlapRunning) {
          p101StopOverlap();
          topOverlapRunning = false;
          topOverlapBtn.textContent = '🗣️ 手順2 重ね音読 (100%→35%)';
          if (epPanel && typeof epPanel._k13Highlight === 'function') epPanel._k13Highlight(-1, 'done');
          return;
          }
          topOverlapRunning = true;
          topOverlapBtn.textContent = '⏹️ 重ね音読を停止';
          if (typeof k13RecordReadingAction === 'function') k13RecordReadingAction(it.passageId, 'heard');
          syncK13Reading();
          p101PlayOverlapSequence(readingSents11, ({ idx, phase, total }) => {
          if (epPanel && typeof epPanel._k13Highlight === 'function') epPanel._k13Highlight(idx, phase);
          if (phase === 'overlap' && typeof k13RecordReadingAction === 'function') {
            k13RecordReadingAction(it.passageId, 'overlapped');
            syncK13Reading();
          } else if (phase === 'done') {
            topOverlapRunning = false;
            topOverlapBtn.textContent = '🗣️ 手順2 重ね音読 (100%→35%)';
            if (typeof k13RecordReadingAction === 'function') {
              const prevR = ((kmState().readingReadAloudDone) || {})[it.passageId] || {};
              k13RecordReadingAction(it.passageId, 'overlapped', { practiceCount: (prevR.practiceCount || 0) + 1 });
            }
            sfx.ok();
            syncK13Reading();
          }
          });
          }
        }, '🗣️ 手順2 重ね音読 (100%→35%)') : null;

        const topActionBar = !isMockReview ? el('div', { class: 'k11-top-action-bar' },
          soundAllowed()
          ? el('button', {
            type: 'button', class: 'btn xs soft',
            onclick: () => {
              if (topOverlapRunning) { p101StopOverlap(); topOverlapRunning = false; if (topOverlapBtn) topOverlapBtn.textContent = '🗣️ 手順2 重ね音読 (100%→35%)'; }
              speakNow(readingSents11.length ? readingSents11 : it.passage.split('\n'));
              if (typeof k13RecordReadingAction === 'function') k13RecordReadingAction(it.passageId, 'heard');
              syncK13Reading();
            }
          }, '🔊 手順1 本文を聞く')
          : el('span', { class: 'k13-master-stamp silent', style: 'margin-left:0;' }, '📖 声なしモード中（音読なしで100%完了可）'),
          topOverlapBtn,
          (soundAllowed() && epPanel) ? el('button', {
          type: 'button', class: 'btn xs soft',
          style: 'background:#f0fdf4;border-color:#86efac;color:#166534;font-weight:800;',
          onclick: () => {
          epPanel.open = true;
          if (epPanel._k13TriggerRa) epPanel._k13TriggerRa();
          else try { epPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
          }
          }, '🎤 手順3 音読確認テスト') : null
        ) : null;
        if (k13BadgeHost) syncK13Reading();

        const readingIntro = !isMockReview
          ? el('div', { class: 'sub p256-reading-intro', style: 'font-size:0.8rem;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:6px 10px;margin-bottom:8px;font-weight:700;' },
          `📖 本文を読んで設問に答えよう（このセット全${app.EK.queue.length}問・音声や音読は答えた後でOK）`
          )
          : null;
        const audioDetails = (!isMockReview && (topActionBar || k13BadgeHost))
          ? el('details', { class: 'p256-reading-audio-details', style: 'margin-bottom:8px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;padding:2px 8px;' },
          el('summary', { style: 'cursor:pointer;font-size:0.8rem;font-weight:800;color:#475569;min-height:44px;display:flex;align-items:center;' }, '🎧 音声・音読トレーニング（解答後でもOK）'),
          el('div', { style: 'padding-bottom:6px;' }, topActionBar, k13BadgeHost)
          )
          : null;
        const passageBoxEl = el('div', { class: 'ek-passage' }, it.passage);
        let syncPrepVisibility527 = () => {};
        const prepDoneMap535 = (app.EK._p535PrepDonePassages = app.EK._p535PrepDonePassages || {});
        const passageQuestions535 = (app.EK.queue || []).filter(q => q && q.passageId && q.passageId === it.passageId);
        const flowPanels402 = (!isMockReview && window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.buildReadingFlowPanels === 'function')
          ? window.EigoFlowReadingSlashFlow.buildReadingFlowPanels(it, passageBoxEl, {
              el,
              bridgeApi: window.EIGO_FLOW_READING_VOCAB_BRIDGE,
              soundAllowed,
              speakNow,
              kmState,
              saveData,
              grade: app.EK.grade,
              queueLen: app.EK.queue.length,
              passageQuestions: passageQuestions535,
              prepDoneMap: prepDoneMap535,
              onPrepToggle: (isOpen) => syncPrepVisibility527(isOpen)
            })
          : { flowBar: null, slashBar: null };
        const readingFinishStage593 = el('div', {
          class: 'p593-reading-finish-stage',
          hidden: !isMockReview
        },
          audioDetails,
          epPanel
        );
        const readingStepLabel593 = !isMockReview
          ? el('span', { class: 'p593-reading-step-label' }, '')
          : null;
        const readingReopenPrepBtn593 = (!isMockReview && (flowPanels402.flowBar || bridgePanel))
          ? el('button', {
              type: 'button',
              class: 'btn xs soft p593-reopen-prep-btn',
              style: 'min-height:32px;padding:2px 8px;font-size:0.74rem;font-weight:700;',
              hidden: true,
              onclick: () => {
                if (flowPanels402.flowBar) flowPanels402.flowBar.open = true;
                syncPrepVisibility527(true);
              }
            }, '📚 予習に戻る')
          : null;
        const readingStepBar593 = !isMockReview
          ? el('div', {
              class: 'p593-reading-step-bar',
              role: 'status',
              'aria-live': 'polite',
              style: 'display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:0.76rem;font-weight:800;color:#334155;background:#eef2ff;border:1px solid #c7d2fe;border-radius:8px;padding:5px 10px;margin-bottom:8px;'
            }, readingStepLabel593, readingReopenPrepBtn593)
          : null;
        const readingPassageStage583 = el('div', { class: 'p583-reading-passage-stage' },
          readingIntro,
          flowPanels402.slashBar,
          passageBoxEl,
          readingFinishStage593
        );
        const left = el('div', null,
          el('div', { class: 'between', style: 'margin-bottom:6px;gap:6px;flex-wrap:wrap;' },
          el('strong', { style: 'font-size:0.9rem;' }, it.passageTitle),
          isMockReview ? el('button', { type: 'button', class: 'btn sm', onclick: () => speakNow(it.passage.split('\n')) }, '🔊 本文を聞く') : null
          ),
          readingStepBar593,
          flowPanels402.flowBar,
          bridgePanel,
          readingPassageStage583
        );
        let syncReadingStage593 = () => {};
        const right = el('div', null, el('div', { class: 'ek-q-box' }, it.q));
        const grid = el('div', { class: 'ek-choices', style: 'grid-template-columns:1fr;' });
        let btnReadIdk = null;
        it.opts.forEach((op, oi) => {
          const btn = el('button', {
          type: 'button', class: 'ek-choice',
          onclick: () => {
          if (isMockReview) {
            app.EK.draftAnswers[app.EK.idx] = { choiceIdx: oi };
            [...grid.children].forEach((c, ci) => c.classList.toggle('selected', ci === oi));
            p65SyncReviewBar();
            sfx.tap();
            return;
          }
          if (app.EK.answered) return;
          const isOk = oi === it.ans;
          btn.classList.add(isOk ? 'ok' : 'ng');
          if (!isOk) grid.children[it.ans].classList.add('ok');
          [...grid.children].forEach(c => c.disabled = true);
          if (btnReadIdk) btnReadIdk.hidden = true;
          app.recordEikenAnswer(it, isOk, it.exp, op);
          syncReadingStage593();
          }
          }, `${oi + 1}. ${op}`);
          if (isMockReview && app.EK.draftAnswers[app.EK.idx] && app.EK.draftAnswers[app.EK.idx].choiceIdx === oi) btn.classList.add('selected');
          grid.appendChild(btn);
        });
        right.appendChild(grid);
        if (!isMockReview) {
          btnReadIdk = el('button', {
          type: 'button', class: 'btn sm soft', style: 'width:100%;margin-top:8px;min-height:44px;',
          onclick: () => {
          if (app.EK.answered) return;
          if (grid.children[it.ans]) grid.children[it.ans].classList.add('ok');
          [...grid.children].forEach(c => c.disabled = true);
          btnReadIdk.hidden = true;
          app.EK.idkCount = (app.EK.idkCount || 0) + 1;
          app.recordEikenAnswer(it, false, it.exp, '（分からない）');
          syncReadingStage593();
          }
          }, '❓ 分からない（答えと解説を見る）');
          right.appendChild(btnReadIdk);
        }
        const prepHoldCard527 = (!isMockReview && flowPanels402.flowBar) ? el('div', {
          class: 'p527-prep-hold-card',
          style: 'padding:14px;border-radius:12px;background:#f0f9ff;border:1px dashed #7dd3fc;color:#0c4a6e;font-size:0.84rem;line-height:1.6;'
        },
          el('div', { style: 'font-weight:900;margin-bottom:6px;' }, '📚 いまは予習ステップ（短文スラッシュ）中'),
          el('div', { class: 'sub', style: 'font-size:0.78rem;' }, '予習を終えて下の「📖 予習を終えて本文・設問へ進む →」を押すと、長文本文と設問が表示され目安タイマーがスタートします。')
        ) : null;
        let readingHold593 = false;
        syncReadingStage593 = () => {
          const answered593 = Boolean(isMockReview || (app.EK && app.EK.answered));
          const hold = Boolean(readingHold593 && !answered593 && prepHoldCard527);
          readingPassageStage583.hidden = hold;
          right.hidden = hold;
          if (prepHoldCard527) prepHoldCard527.hidden = !hold;
          if (flowPanels402.flowBar) flowPanels402.flowBar.hidden = !hold;
          if (bridgePanel) bridgePanel.hidden = !hold;
          readingFinishStage593.hidden = !answered593;
          if (typeof flowPanels402.setSpeedVisible === 'function') {
            flowPanels402.setSpeedVisible(answered593);
          }
          if (readingStepLabel593) {
            readingStepLabel593.textContent = hold
              ? 'いま：① 予習・スラッシュ → ② 本文・設問 → ③ 音読・速読'
              : (answered593
                  ? '✓ ① 予習 → ✓ ② 本文・設問 → いま：③ 音読・速読仕上げ'
                  : '✓ ① 予習 → いま：② 本文・設問 → ③ 音読・速読（解答後）');
          }
          if (readingReopenPrepBtn593) {
            readingReopenPrepBtn593.hidden = hold || answered593;
          }
          if (readingStepBar593 && readingStepBar593.dataset) {
            readingStepBar593.dataset.stage = hold ? 'prep' : (answered593 ? 'finish' : 'question');
          }
        };
        syncPrepVisibility527 = (isOpen) => {
          const hold = Boolean(isOpen && !isMockReview && !app.EK.answered && prepHoldCard527);
          readingHold593 = hold;
          if (!hold && it.passageId) prepDoneMap535[it.passageId] = true;
          syncReadingStage593();
          if (!hold && typeof window !== 'undefined' && typeof window.p527StartReadingGauge === 'function') {
            window.p527StartReadingGauge();
          }
        };
        const rightHost527 = prepHoldCard527 ? el('div', { class: 'p527-reading-q-host' }, prepHoldCard527, right) : right;
        syncPrepVisibility527(Boolean(flowPanels402.flowBar && flowPanels402.flowBar.open));
        split.append(left, rightHost527);
        body.appendChild(split);
      } else if (it._part === 'listening') {
        const isSilent = !!(app.DATA && app.DATA.settings && app.DATA.settings.silentMode);
        it._p617ViewedScriptBeforeAnswer = isSilent;
        const jaGuideRaw = String(it.scriptJa || it.ja || it.exp || '').trim();
        const jaGuideText = jaGuideRaw.replace(/\s*\/\s*/g, '\n');
        const scriptJaEl = el('div', { class: 'sub p465-script-ja', hidden: true, style: 'margin-top:8px;padding-top:8px;border-top:1px dashed #cbd5e1;font-size:0.84rem;color:#334155;white-space:pre-line;line-height:1.55;' },
          jaGuideText ? ('🇯🇵 和訳・内容ポイント：\n' + jaGuideText) : ''
        );
        const hasListeningQ602 = (Array.isArray(it.audio) && it.audio.some(a => /^question:/i.test(String((a && (a.text || a.t)) || a || '')))) || /(?:^|\n)\s*Q\s*:/i.test(String(it.script || ''));
        const isPart1Init = !hasListeningQ602 && /第1部|Part\s*1|応答/i.test(it.part || '');
        const preScript = (isPart1Init && !app.EK.answered) ? String(it.script || '').replace(/(?:\n|\s+)B\s*:[\s\S]*$/i, '\nB: （返答を選ぼう）') : String(it.script || '');
        const scriptBodyEl = el('div', { class: 'p728-script-body', style: 'white-space:pre-line;overflow:visible;max-height:none;text-overflow:clip;' }, '');
        const scriptBox = el('div', { class: 'ek-passage p728-script-box', hidden: true, style: 'margin-bottom:8px;white-space:pre-line;' },
          el('div', { class: 'p668-script-head' }, '📄 文字で見る（スクリプト）'),
          el('div', { class: 'sub p751-script-policy-note', style: 'font-size:0.78rem;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:4px 8px;margin:4px 0 6px;' },
            'ℹ️ スクリプト確認後の回答は「読解で確認」扱いとなり、通常のリスニング正解率・定着記録には数えません（苦手リベンジ対象に残ります）。'),
          scriptBodyEl,
          scriptJaEl
        );
        const helpTipEl = el('div', { class: 'sub', hidden: true, style: 'font-size:0.8rem;color:#0f766e;margin-bottom:8px;font-weight:700;' });
        let helpStage = isSilent ? 1 : 0;
        const btnToggleScript = el('button', {
          type: 'button', class: 'btn sm',
          onclick: () => {
          if (scriptBox.hidden && officialLimit && !isSilent && !app.EK.answered) {
          toast('🎯 本番制限中は解答後にスクリプトを確認できます');
          return;
          }
          scriptBox.hidden = !scriptBox.hidden;
          if (!scriptBox.hidden) {
          if (!app.EK.answered) it._p617ViewedScriptBeforeAnswer = true;
          const fullTxt = app.EK.answered ? String(it.script || '') : (isSilent ? ('🔇 声なしモード中（英文スクリプトを読んで答えを選ぼう）\n\n' + preScript) : preScript);
          scriptBodyEl.textContent = fullTxt;
          if (!app.EK.answered && !isSilent) {
          helpTipEl.textContent = '💡 文字で確認してから、もう一度音声を聞いてみよう';
          helpTipEl.hidden = false;
          }
          }
          btnToggleScript.textContent = scriptBox.hidden ? '📄 スクリプトを見る' : '🙈 スクリプトを隠す';
          }
        }, '📄 スクリプトを見る');

        const scriptText = String(it.script || '');
        const qMatch = scriptText.match(/Question:\s*([^\n]+)/i) || scriptText.match(/([^.\n!?]+\?)\s*$/);
        const qLine = qMatch ? qMatch[1].toLowerCase() : '';
        const p8OptStr = (Array.isArray(it.opts) ? it.opts.join(' ') : '').toLowerCase();
        let p8Hint = '👂 先読みのコツ：選択肢を3秒見て、「誰が・何をするか」を予想してから聞こう！';
        if (qLine) {
          if (/\bwho\b/.test(qLine)) {
          p8Hint = '👤 先読みのコツ：「だれ（Who）」がカギ！登場人物の名前や関係に注目して聞こう。';
          } else if (/\bwhere\b/.test(qLine)) {
          p8Hint = '📍 先読みのコツ：「どこ（Where）」がカギ！場所を表す単語に耳を集中しよう。';
          } else if (/\bhow much\b/.test(qLine)) {
          p8Hint = '💰 先読みのコツ：「値段・金額（How much）」がカギ！金額や割引の言い換えを聞き逃さないようにしよう。';
          } else if (/\bhow many\b/.test(qLine)) {
          p8Hint = '🔢 先読みのコツ：「数・個数（How many）」がカギ！数字や人数・個数の変化に注目して聞こう。';
          } else if (/\bwhat day\b/.test(qLine)) {
          p8Hint = '📅 先読みのコツ：「曜日・日程（What day）」がカギ！予定の変更や曜日の言い換えに気をつけて聞こう。';
          } else if (/\b(when|what time|how long|how old)\b/.test(qLine)) {
          p8Hint = '🕒 先読みのコツ：「時間・時刻（When / What time）」がカギ！時間帯や変更後の時刻を聞き逃さないようにしよう。';
          } else if (/\bwhy\b/.test(qLine)) {
          p8Hint = '💡 先読みのコツ：「理由・目的（Why）」がカギ！because や to〜 のうしろに注目しよう。';
          }
        } else if (/\b(dollars?|yen|\$\d+)\b/.test(p8OptStr)) {
          p8Hint = '💰 先読みのコツ：「値段・金額」がカギ！金額や割引の言い換えを聞き逃さないようにしよう。';
        } else if (/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.test(p8OptStr)) {
          p8Hint = '📅 先読みのコツ：「曜日・日程」がカギ！予定の変更や曜日の言い換えに気をつけて聞こう。';
        } else if (/\b(\d+:\d+|o\'clock|am|pm|morning|afternoon|evening|minutes?|hours?)\b/.test(p8OptStr)) {
          p8Hint = '🕒 先読みのコツ：「時間・時刻」がカギ！時間帯や変更後の時刻を聞き逃さないようにしよう。';
        } else if (/\b\d+\b/.test(p8OptStr)) {
          p8Hint = '🔢 先読みのコツ：「数・数字」がカギ！数字や個数・人数の変化に注目して聞こう。';
        } else if (/\b(library|station|park|school|store|shop|museum|hospital|airport|home|kitchen|restaurant|hotel|room)\b/.test(p8OptStr)) {
          p8Hint = '📍 先読みのコツ：「どこ（Where）」がカギ！場所を表す単語に耳を集中しよう。';
        } else if (/\b(because|for|to\s+[a-z]+)\b/.test(p8OptStr)) {
          p8Hint = '💡 先読みのコツ：「理由・目的（Why）」がカギ！because や to〜 のうしろに注目しよう。';
        }
        let officialLimit = false;
        try { officialLimit = localStorage.getItem('eigo_flow_ls_official_limit') === '1'; } catch (_) {}
        const isPart1 = !hasListeningQ602 && /第1部|Part\s*1/i.test(it.part || '');
        const lisSpec770 = (window.EigoFlowEikenAux && typeof window.EigoFlowEikenAux.getOfficialListeningSpec === 'function')
          ? window.EigoFlowEikenAux.getOfficialListeningSpec(it.grade || app.EK.grade, it.part, hasListeningQ602, it.id)
          : { maxPlays: isPart1 ? 1 : 2, summary: '第1部:1回 / 第2・3部:2回' };
        const maxPlays = lisSpec770.maxPlays;
        let playCount = 0;
        let isPlayingAudio = false;
        let partPill770 = null;
        let displayPart770 = '';

        const btnReplay = el('button', { type: 'button', class: 'btn sm primary' }, '🔊 音声を聞く');
        const btnSlow = el('button', { type: 'button', class: 'btn sm' }, '🐢 ゆっくり聞く');
        const btnFast125 = el('button', { type: 'button', class: 'btn sm soft' }, '🚀 実速1.25x');
        const btnPreview10 = el('button', { type: 'button', class: 'btn sm soft' }, '⏱ 10秒先読み');
        const modeBadge = el('span', { class: 'spk-live-badge', id: 'ekLisModeBadge' }, '');
        const btnLimitToggle = el('button', {
          type: 'button', class: 'btn xs ' + (officialLimit ? 'primary' : 'soft'),
          onclick: () => {
          officialLimit = !officialLimit;
          try { localStorage.setItem('eigo_flow_ls_official_limit', officialLimit ? '1' : '0'); } catch (_) {}
          syncLimitUi();
          if (partPill770 && displayPart770) partPill770.textContent = `🎧 ${displayPart770}${officialLimit ? `（本番${maxPlays}回）` : ''}`;
          toast(officialLimit ? `🎧 本番回数制限 ON（${lisSpec770.summary}）` : '🎧 本番回数制限 OFF（何度でも再生OK）');
          }
        }, officialLimit ? '🎯 本番制限 ON' : '🎯 本番制限 OFF');

        const syncLimitUi = () => {
          btnLimitToggle.className = 'btn xs ' + (officialLimit ? 'primary' : 'soft');
          btnLimitToggle.textContent = officialLimit ? `🎯 本番制限 ON (${maxPlays}回)` : '🎯 本番制限 OFF';
          btnToggleScript.hidden = !!(!isSilent && !app.EK.answered && helpStage < 2);
          if (officialLimit && !isSilent) {
          const rem = Math.max(0, maxPlays - playCount);
          btnReplay.disabled = !isPlayingAudio && rem <= 0;
          btnSlow.disabled = !isPlayingAudio && rem <= 0;
          btnFast125.disabled = rem <= 0;
          modeBadge.textContent = rem > 0 ? `🎯 本番制限 ON（残り${rem}回）` : (isPlayingAudio ? '🎯 本番制限 ON（再生中）' : '🎯 本番制限 ON（再生終了）');
          modeBadge.hidden = false;
          btnReplay.textContent = isPlayingAudio ? '🔊 再生中… ■ 止める' : (rem > 0 ? (playCount === 0 ? `🔊 音声を聞く（残り${rem}回）` : `🔊 もう一度聞く（残り${rem}回）`) : '🔇 本番回数終了');
          btnSlow.textContent = isPlayingAudio ? '■ 止める' : '🐢 ゆっくり聞く';
          } else if (isSilent) {
          btnReplay.disabled = true;
          btnSlow.disabled = true;
          btnFast125.disabled = true;
          modeBadge.textContent = '🔇 声なし（文字で解答）';
          modeBadge.hidden = false;
          btnReplay.textContent = '🔇 声なし中は文字で解答';
          btnSlow.textContent = '🐢 ゆっくり聞く';
          } else {
          btnReplay.disabled = false;
          btnSlow.disabled = false;
          btnFast125.disabled = false;
          modeBadge.textContent = '練習モード（回数制限なし）';
          modeBadge.hidden = false;
          btnReplay.textContent = isPlayingAudio ? '🔊 再生中… ■ 止める' : (playCount === 0 ? '🔊 音声を聞く' : '🔊 もう一度聞く');
          btnSlow.textContent = isPlayingAudio ? '■ 止める' : '🐢 ゆっくり聞く';
          }
        };

        let p460PlayResetTimer = null;
        const playOfficialAudio = (rateOverride, isAutoPlay, noAutoScript) => {
          if (!soundAllowed()) {
          toast('🔇 音OFFモード中です（画面上部の音量ボタンでONにできます）');
          return;
          }
          if (officialLimit && !isSilent && playCount >= maxPlays) {
          toast('本番制限中：この問題の再生回数は終了しました');
          return;
          }
          if (p460PlayResetTimer) { clearTimeout(p460PlayResetTimer); p460PlayResetTimer = null; }
          let countedThisCall = false;
          if (!isAutoPlay) { playCount++; countedThisCall = true; if (typeof window !== 'undefined' && typeof window.p458StartListeningGauge === 'function') window.p458StartListeningGauge(); }
          isPlayingAudio = !isAutoPlay;
          syncLimitUi();
          const isLisDlg = /\bB\s*:/i.test(String(it.script || '')) || (!it.script && Array.isArray(it.audio) && it.audio.filter(x => !/^question:/i.test(String((x && (x.text || x.t)) || x || ''))).length >= 2);
          const defSpkLbl = isLisDlg ? '👩👨 男女2役対話' : '📢 パッセージ（1人の話）';
          const playSrc = (isPart1 && !app.EK.answered && Array.isArray(it.audio) && it.audio.length >= 2) ? [it.audio[0]] : it.audio;
          const totalChars460 = Array.isArray(playSrc) ? playSrc.map(a => typeof a === 'string' ? a : String((a && (a.text || a.t)) || '')).join(' ').length : String(playSrc || '').length;
          if (!isAutoPlay && typeof setTimeout === 'function') {
            p460PlayResetTimer = setTimeout(() => {
              p460PlayResetTimer = null;
              if (isPlayingAudio) { isPlayingAudio = false; syncLimitUi(); }
            }, Math.min(20000, Math.max(3000, totalChars460 * 95)));
          }
          speakDialogue(playSrc, s => {
          if (!app.EK || app.EK.queue?.[app.EK.idx] !== it) return;
          const elB = $('ekSpkLive');
          const isErrMsg118 = /再生できませんでした/.test(String(s || ''));
          const isDoneMsg460 = !s || /再生完了/.test(String(s)) || isErrMsg118;
          const isInitialAutoFail132 = isErrMsg118 && !!isAutoPlay;
          if (isInitialAutoFail132 && countedThisCall) { playCount = Math.max(0, playCount - 1); countedThisCall = false; }
          const hasPreScript635 = !!(typeof preScript === 'string' && preScript.trim());
          const safeMsg132 = String(s || '').replace(/「台本を見る」/g, '「📄 文字で見る（スクリプト）」');
          const errMsg635 = (isErrMsg118 && !isInitialAutoFail132)
            ? (hasPreScript635
                ? (noAutoScript
                    ? '⚠ 音声を再生できませんでした。下のボタンから確認できます'
                    : '⚠ 音声を再生できませんでした。下に「📄 文字で見る（スクリプト）」を表示したので、読んで答えを選ぼう')
                : '⚠ 音声を再生できませんでした。「❓ 分からない（答えと解説を見る）」から答えと解説を確認して次へ進めます')
            : safeMsg132;
          if (elB) elB.textContent = isInitialAutoFail132 ? '🎧 「🔊 音声を聞く」を押して再生しよう' : (errMsg635 || defSpkLbl);
          const scriptHiddenBeforeErr635 = typeof scriptBox === 'undefined' || !scriptBox || scriptBox.hidden;
          if (isErrMsg118 && !isInitialAutoFail132 && hasPreScript635 && typeof scriptBox !== 'undefined' && scriptBox && scriptBox.hidden) {
            if (noAutoScript) {
              helpTipEl.textContent = '⚠ 音声を再生できませんでした。スクリプトを見ると「読解で確認」扱いになり、通常のリスニング正解率には数えません。見ますか？';
              helpTipEl.hidden = false;
            } else {
              helpStage = Math.max(helpStage, 2);
              scriptBodyEl.textContent = app.EK.answered ? String(it.script || '') : preScript;
              scriptBox.hidden = false;
              if (!app.EK.answered) it._p617ViewedScriptBeforeAnswer = true;
              if (app.EK) app.EK._p620UsedScript = true;
              if ($('ekExplainBox') && $('ekExplainBox').dataset) $('ekExplainBox').dataset.scriptUsed = '1';
              btnToggleScript.hidden = false;
              btnToggleScript.textContent = '🙈 スクリプトを隠す';
              helpTipEl.hidden = true;
            }
          }
          const rescue132 = $('p132ScriptRescueBtn');
          if (rescue132) {
            const helpAlreadyScript = typeof btnLisHelp !== 'undefined' && btnLisHelp && /スクリプト/.test(String(btnLisHelp.textContent || ''));
            if (isErrMsg118 && !isInitialAutoFail132 && hasPreScript635 && scriptHiddenBeforeErr635 && !helpAlreadyScript) rescue132.hidden = false;
            else if (!isErrMsg118 || !scriptHiddenBeforeErr635 || helpAlreadyScript || !hasPreScript635) rescue132.hidden = true;
          }
          if (!isDoneMsg460 && !countedThisCall) { playCount++; countedThisCall = true; if (typeof window !== 'undefined' && typeof window.p458StartListeningGauge === 'function') window.p458StartListeningGauge(); }
          if (isDoneMsg460 && p460PlayResetTimer) { clearTimeout(p460PlayResetTimer); p460PlayResetTimer = null; }
          isPlayingAudio = !isDoneMsg460;
          syncLimitUi();
          }, rateOverride);
        };

        btnReplay.onclick = () => { if (isPlayingAudio) { try { speechSynthesis.cancel(); } catch (_) {} if (p460PlayResetTimer) { clearTimeout(p460PlayResetTimer); p460PlayResetTimer = null; } isPlayingAudio = false; syncLimitUi(); return; } playOfficialAudio(); };
        btnFast125.onclick = () => playOfficialAudio(1.25);
        btnSlow.onclick = () => {
          if (isPlayingAudio) { try { speechSynthesis.cancel(); } catch (_) {} if (p460PlayResetTimer) { clearTimeout(p460PlayResetTimer); p460PlayResetTimer = null; } isPlayingAudio = false; syncLimitUi(); return; }
          const slowArr = (isPart1 && !app.EK.answered && Array.isArray(it.audio) && it.audio.length >= 2) ? [it.audio[0]] : it.audio;
          if (!slowArr) return;
          playOfficialAudio(0.75);
        };
        const startPreview10 = () => {
          if (window._p61PreviewTimer) {
          clearInterval(window._p61PreviewTimer);
          window._p61PreviewTimer = null;
          btnPreview10.textContent = '⏱ 10秒先読み';
          if (!app.EK.answered && soundAllowed()) playOfficialAudio();
          return;
          }
          let left = 10;
          btnPreview10.textContent = `⏱ 先読み ${left}秒（タップで今すぐ再生）`;
          window._p61PreviewTimer = setInterval(() => {
          left--;
          if (left <= 0) {
          clearInterval(window._p61PreviewTimer);
          window._p61PreviewTimer = null;
          btnPreview10.textContent = '⏱ 10秒先読み';
          if (!app.EK.answered && soundAllowed()) playOfficialAudio();
          } else {
          btnPreview10.textContent = `⏱ 先読み ${left}秒（タップで今すぐ再生）`;
          }
          }, 1000);
        };
        btnPreview10.onclick = startPreview10;

        const lisMetaRow530 = el('div', { class: 'p530-lis-meta-row' });
        const displayPart = (/第3部/.test(it.part || '') && /^A:/m.test(scriptText)) ? '第2部：会話' : (it.part || '');
        displayPart770 = displayPart;
        if (displayPart) { partPill770 = el('div', { class: 'p17-part-pill' }, `🎧 ${displayPart}${officialLimit ? `（本番${maxPlays}回）` : ''}`); lisMetaRow530.appendChild(partPill770); }
        const pickEl530 = typeof body.querySelector === 'function' ? body.querySelector('.p494-pick-reason') : null;
        if (pickEl530) lisMetaRow530.appendChild(pickEl530);
        const lisTipsFold530 = el('details', { class: 'p530-lis-tips-fold' },
          el('summary', { class: 'btn xs soft p530-lis-tips-summary' }, '💡 先読みのコツ・進め方'),
          el('div', { class: 'p530-lis-tips-body' },
            (app.EK.idx === 0 && !app.EK.answered && !app.EK._p97InRevenge)
              ? el('div', { class: 'sub p259-listening-intro' },
                `🎧 全${app.EK.queue.length}問（${isSilent ? 'スクリプトを見て' : '音声を聞いて'}回答${isMockReview ? '' : '／❓分からないOK'}）`
              )
              : '',
            el('div', { class: 'p8-preread-tip' }, p8Hint)
          )
        );
        lisMetaRow530.appendChild(lisTipsFold530);
        body.appendChild(lisMetaRow530);
        const btnLisHelp = el('button', {
          type: 'button', class: 'btn xs soft',
          onclick: () => {
          if (!app.EK.answered && Date.now() - (app.EK._p249QuestionShownAt || 0) < 650) return;
          if (helpStage === 0 && !isSilent) {
          helpStage = 1;
          if (soundAllowed()) playOfficialAudio(0.75, false, true);
          helpTipEl.textContent = (soundAllowed() ? '🐢 ゆっくり再生しました。' : '🎧 まずは音声を聞き直してみよう。') + 'スクリプトを見ると「読解で確認」扱いになり、通常のリスニング正解率には数えません。見ますか？';
          helpTipEl.hidden = false;
          btnLisHelp.textContent = '📄 文字で見る（スクリプト）※読解確認扱い';
          const r624 = $('p132ScriptRescueBtn');
          if (r624) r624.hidden = true;
          } else if (helpStage <= 1) {
          helpStage = 2;
          scriptBodyEl.textContent = app.EK.answered ? String(it.script || '') : (isSilent ? ('🔇 声なしモード中（英文スクリプトを読んで答えを選ぼう）\n\n' + preScript) : preScript);
          scriptBox.hidden = false;
          if (!app.EK.answered) it._p617ViewedScriptBeforeAnswer = true;
          if (app.EK) app.EK._p620UsedScript = true;
          if ($('ekExplainBox') && $('ekExplainBox').dataset) $('ekExplainBox').dataset.scriptUsed = '1';
          const r624 = $('p132ScriptRescueBtn');
          if (r624) r624.hidden = true;
          btnToggleScript.hidden = false;
          btnToggleScript.textContent = '🙈 スクリプトを隠す';
          helpTipEl.textContent = '💡 文字で確認してから、もう一度聞いてみよう';
          helpTipEl.hidden = false;
          btnLisHelp.textContent = jaGuideText ? '🇯🇵 和訳ポイントを見る' : '🆘 聞き取れないとき';
          } else if (jaGuideText) {
          helpStage = 3;
          scriptBodyEl.textContent = app.EK.answered ? String(it.script || '') : (isSilent ? ('🔇 声なしモード中（英文スクリプトを読んで答えを選ぼう）\n\n' + preScript) : preScript);
          scriptBox.hidden = false;
          if (!app.EK.answered) it._p617ViewedScriptBeforeAnswer = true;
          if (app.EK) app.EK._p620UsedScript = true;
          if ($('ekExplainBox') && $('ekExplainBox').dataset) $('ekExplainBox').dataset.scriptUsed = '1';
          const r624 = $('p132ScriptRescueBtn');
          if (r624) r624.hidden = true;
          scriptJaEl.hidden = false;
          helpTipEl.textContent = '🇯🇵 内容ポイントを表示しました。答えを選んでみよう';
          helpTipEl.hidden = false;
          }
          }
        }, isSilent ? '📄 文字で見る（スクリプト）' : '🆘 聞き取れないとき');

        body.appendChild(el('div', { class: 'ek-q-box' },
          el('div', { class: 'between', style: 'gap:6px;flex-wrap:wrap;' },
          el('span', null, isSilent ? '🔇 文字を読んで正しい答えを選ぼう' : '🎧 音声を聞いて正しい答えを選ぼう'),
          el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;align-items:center;' },
          btnReplay,
          btnLisHelp,
          modeBadge,
          el('button', {
            type: 'button', id: 'p132ScriptRescueBtn', class: 'btn xs soft p132-script-rescue-btn',
            hidden: true,
            style: 'min-height:40px;font-weight:800;border-color:#f59e0b;background:#fffbeb;color:#92400e;',
            onclick: () => {
              helpStage = 2;
              scriptBodyEl.textContent = app.EK.answered ? String(it.script || '') : (isSilent ? ('🔇 声なしモード中（英文スクリプトを読んで答えを選ぼう）\n\n' + preScript) : preScript);
              scriptBox.hidden = false;
              if (!app.EK.answered) it._p617ViewedScriptBeforeAnswer = true;
              if (app.EK) app.EK._p620UsedScript = true;
              if ($('ekExplainBox') && $('ekExplainBox').dataset) $('ekExplainBox').dataset.scriptUsed = '1';
              const r624 = $('p132ScriptRescueBtn');
              if (r624) r624.hidden = true;
              btnToggleScript.hidden = false;
              btnToggleScript.textContent = '🙈 スクリプトを隠す';
              helpTipEl.textContent = '💡 文字で確認して答えを選んでみよう';
              helpTipEl.hidden = false;
            }
          }, '📄 文字で見る（スクリプト）'),
          el('span', { class: 'spk-live-badge', id: 'ekSpkLive' }, (/\bB\s*:/i.test(String(it.script || '')) || (!it.script && Array.isArray(it.audio) && it.audio.filter(x => !/^question:/i.test(String((x && (x.text || x.t)) || x || ''))).length >= 2)) ? '👩👨 男女2役対話' : '📢 パッセージ（1人の話）'),
          el('details', { class: 'ek-lis-opts', style: 'display:inline-block;' },
            el('summary', { class: 'btn xs soft', style: 'cursor:pointer;list-style:none;' }, '⚙️ 速度・本番設定'),
            el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:6px;' },
              btnToggleScript,
              btnSlow,
              btnFast125,
              btnLimitToggle,
              btnPreview10
            )
          )
          )
          )
        ));
        body.appendChild(helpTipEl);
        let svgBox = null;
        const maskListeningSvgSpoilers = (rawSvg) => String(rawSvg || '').replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi, '');
        if (it.scene) {
          svgBox = el('div', { class: 'ek-svg-box' });
          if (it.scene === 'scarf') svgBox.replaceChildren(el('div', { class: 'sub', style: 'padding:12px;font-size:0.84rem;text-align:center;' }, '🎧 音声を聞いて場面をイメージしよう（解答後にイラストを表示します）'));
          else if (window.EigoFlowEikenScene) window.EigoFlowEikenScene.render(svgBox, it.scene, false, maskListeningSvgSpoilers);
          else svgBox.innerHTML = String(it.scene).startsWith('p30_') ? app.ekBuildSvgScene(it.scene) : maskListeningSvgSpoilers(app.ekBuildSvgScene(it.scene));
          body.appendChild(svgBox);
        }
        body.appendChild(scriptBox);
        const revealListeningAfterAnswer = () => {
          if (!app.EK || app.EK.queue?.[app.EK.idx] !== it) return;
          if (svgBox && it.scene) window.EigoFlowEikenScene ? window.EigoFlowEikenScene.render(svgBox, it.scene, true, maskListeningSvgSpoilers) : (svgBox.innerHTML = app.ekBuildSvgScene(it.scene));
          scriptBodyEl.textContent = it.script || '';
          scriptBox.hidden = false;
          if (jaGuideText) scriptJaEl.hidden = !!(it.scriptJa || it.ja);
          if (jaGuideText && it.exp) scriptJaEl.hidden = true;
          btnToggleScript.hidden = false;
          btnToggleScript.textContent = '🙈 スクリプトを隠す';
        };
        const grid = el('div', { class: 'ek-choices' });
        let btnLisIdk = null;
        it.opts.forEach((op, oi) => {
          const btn = el('button', {
          type: 'button', class: 'ek-choice',
          onclick: () => {
          if (isMockReview) {
            app.EK.draftAnswers[app.EK.idx] = { choiceIdx: oi };
            [...grid.children].forEach((c, ci) => c.classList.toggle('selected', ci === oi));
            p65SyncReviewBar();
            sfx.tap();
            return;
          }
          if (app.EK.answered) {
            if (app.EK._p654NeedFix && oi === it.ans) {
              app.EK._p654NeedFix = false;
              app.EK._p654FixedIds = app.EK._p654FixedIds || {};
              if (it && it.id) app.EK._p654FixedIds[it.id] = true;
              btn.disabled = true;
              if (typeof window !== 'undefined' && typeof window._p654UnlockEkNext === 'function') {
                window._p654UnlockEkNext('✨ 正解を選び直せたよ！次へ進もう！');
              }
            }
            return;
          }
          if (window._p61PreviewTimer) { clearInterval(window._p61PreviewTimer); window._p61PreviewTimer = null; }
          const isOk = oi === it.ans;
          btn.classList.add(isOk ? 'ok' : 'ng');
          if (!isOk) grid.children[it.ans].classList.add('ok');
          [...grid.children].forEach((c) => { c.disabled = true; });
          app.EK._p654NeedFix = false;
          if (btnLisIdk) btnLisIdk.hidden = true;
          if (!scriptBox.hidden) { it._p617ViewedScriptBeforeAnswer = true; if (app.EK) app.EK._p620UsedScript = true; }
          revealListeningAfterAnswer();
          app.recordEikenAnswer(it, isOk, it.exp, op);
          }
          }, `${oi + 1}. ${op}`);
          if (isMockReview && app.EK.draftAnswers[app.EK.idx] && app.EK.draftAnswers[app.EK.idx].choiceIdx === oi) btn.classList.add('selected');
          grid.appendChild(btn);
        });
        body.appendChild(grid);
        if (!isMockReview) {
          btnLisIdk = el('button', {
          type: 'button', id: 'btnEkLisIdk', class: 'btn sm soft p89-lis-idk-btn', style: 'width:100%;margin-top:6px;min-height:44px;',
          onclick: () => {
          if (app.EK.answered) return;
          if (window._p61PreviewTimer) { clearInterval(window._p61PreviewTimer); window._p61PreviewTimer = null; }
          if (grid.children[it.ans]) grid.children[it.ans].classList.add('ok');
          [...grid.children].forEach((c) => { c.disabled = true; });
          app.EK._p654NeedFix = false;
          btnLisIdk.hidden = true;
          app.EK.idkCount = (app.EK.idkCount || 0) + 1;
          revealListeningAfterAnswer();
          app.recordEikenAnswer(it, false, it.exp, '（分からない）');
          }
          }, '❓ 分からない（答えと解説を見る）');
          body.appendChild(btnLisIdk);
        }
        syncLimitUi();
        if (soundAllowed()) {
          if (officialLimit) startPreview10();
          else playOfficialAudio(undefined, true);
        }
      }
      const firstChoice = typeof body.querySelector === 'function' ? body.querySelector('.ek-choice') : null;
      if (firstChoice) {
        const nOpt = (typeof body.querySelectorAll === 'function' ? body.querySelectorAll('.ek-choice').length : 0) || 4;
        body.appendChild(el('div', { class: 'sub ek-kbd-hint' }, `⌨️ ${nOpt}択から選ぶ（1〜${nOpt}キー／タップ・矢印キー・Enterで次へ）`));
        if (!isMockReview && typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
          try { document.activeElement.blur(); } catch (_) {}
        }
      }
    }

    function finishEikenSessionBase() {
      const fin = global.EigoFlowEikenFinish && global.EigoFlowEikenFinish.create(app);
      return fin ? fin.finishEikenSessionBase() : undefined;
    }

    function bindEikenEvents() {
      const fin = global.EigoFlowEikenFinish && global.EigoFlowEikenFinish.create(app);
      return fin ? fin.bindEikenEvents() : undefined;
    }

    return {
      loadEikenQuestionBase,
      finishEikenSessionBase,
      bindEikenEvents,
      buildUnseenRevengeMiniHint
    };
  }

  // #168 Step 3: Compact non-spoiler mini-hint for unseen-miss revenge items
  function buildUnseenRevengeMiniHint(item, solvedMap, isRevenge) {
    if (!isRevenge || !item || !item.id) return null;
    if (solvedMap && Number(solvedMap[item.id]) > 0) return null;
    const part = String(item._part || '');
    if (part === 'vocab') {
      const tagM = String(item.q || '').match(/^\s*【([^】]+)】/);
      const cue = (tagM && tagM[1]) || item.grammarPoint || item.category || '';
      return cue
        ? `💡 はじめてのリベンジ・ミニヒント：注目ポイントは「${cue}」。文脈と主語・時制を見て選ぼう`
        : '💡 はじめてのリベンジ・ミニヒント：まだ初挑戦の問題だよ。文脈と主語・時制に注目して1つ選ぼう';
    }
    if (part === 'order') {
      return '💡 はじめてのリベンジ・ミニヒント：まず「だれが（主語）＋どうする（動詞）」のかたまりから並べよう';
    }
    if (part === 'reading') {
      return '💡 はじめてのリベンジ・ミニヒント：設問のキーワードと同じ表現を本文から先に探そう';
    }
    if (part === 'listening') {
      return '💡 はじめてのリベンジ・ミニヒント：だれが・いつ・何をするか（疑問詞と時制）に集中して聞こう';
    }
    return null;
  }

  global.EigoFlowEikenRun = { create, buildUnseenRevengeMiniHint };
})(window);
