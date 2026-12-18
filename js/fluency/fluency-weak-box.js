// 役割: 成長ハブ内のカスタム弱点リベンジテスト（p6RenderCustomWeakBox）を担当する
// 公開する関数: window.EigoFlowFluencyWeakBox (create)
// 依存先: window.EigoFlowFluencyGrowth, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app, deps) {
    const {
      $, el, svgEl, getLocalDateStr, getTodayStr, sfx, saveData, soundAllowed, speakNow, pickEnVoice, evaluatePronunciation, startMicCapture, toast, showView, kmState, kmGoalProgress, kmIsUnitMastered, kmGetDueItems, KUMON_UNITS, ekWeakMap, startPlay, openKotobaFlow, openTenseMaster, openEikenMenuForTargetGrade, SpeechRecAPI
    } = app;
    const { computeGrowthWeakSummary, nsRecordOvercome } = deps;

    function p6RenderCustomWeakBox() {
      const wrap = $('p6CustomWrap');
      if (!wrap) return;
      const ks = kmState();
      const wm = typeof ekWeakMap === 'function' ? ekWeakMap() : {};
      const tg = String(ks.targetGrade || '3');
      const weakSum = computeGrowthWeakSummary(ks, wm);
      const uniqueMisses = weakSum.uniqueMisses;
      const ekWeakCnt = weakSum.ekWeakCount;

      wrap.replaceChildren();
      if (uniqueMisses.length === 0) {
        wrap.appendChild(el('div', { class: 'p6-custom-box' },
          el('div', { style: 'font-weight:900;color:#9a3412;font-size:0.92rem;' }, '🔥 あなた専用・弱点ゼロ復習テスト'),
          el('div', { class: 'sub', style: 'font-size:0.8rem;margin-top:4px;' }, 'まだミス履歴がありません！問題を解いて間違えた問題が溜まると、ここにあなた専用の弱点リベンジテストが自動生成されます。')
        ));
        return;
      }

      const p303LooksLikeExp = (txt) => /が正解|で正解|は正解|正解は|と言っています|と述べています|が適切|を選びます|の使い方|の過去形|の現在完了|の比較級|の最上級|（＝|なので[「『]|を表すので/.test(String(txt || ''));
      const p303FindEikenItem = (m) => {
        if (!m || !m.unitId || !app.EIKEN_EXAM_DATA) return null;
        const uid = String(m.unitId);
        const grades = [];
        if (m.grade && app.EIKEN_EXAM_DATA[m.grade]) grades.push(String(m.grade));
        ['5', '4', '3', '2p'].forEach(g => { if (!grades.includes(g) && app.EIKEN_EXAM_DATA[g]) grades.push(g); });
        for (const g of grades) {
          const bank = app.EIKEN_EXAM_DATA[g];
          for (const key of ['vocab', 'order', 'listening', 'carelessDrill']) {
            const arr = Array.isArray(bank[key]) ? bank[key] : [];
            const hit = arr.find(x => x && String(x.id) === uid);
            if (hit) return { item: hit, part: key };
          }
          const reads = Array.isArray(bank.reading) ? bank.reading : [];
          for (const rd of reads) {
            if (rd && String(rd.id) === uid) return { item: rd, part: 'reading' };
            const qs = Array.isArray(rd && rd.qs) ? rd.qs : [];
            const qHit = qs.find(x => x && String(x.id) === uid);
            if (qHit) return { item: qHit, part: 'reading' };
          }
        }
        return null;
      };

      let curIdx = 0;
      let cleared = 0;
      let answeredCount = 0;
      let printCounted = false;
      const countedIdx = new Set();
      const box = el('div', { class: 'p6-custom-box' });

      const getTodayKeyLocal = () => (typeof getTodayStr === 'function' ? getTodayStr() : getLocalDateStr(new Date()));

      const recordRevengeQuestion = (idx) => {
        if (countedIdx.has(idx)) return;
        countedIdx.add(idx);
        answeredCount++;
        const tKey = getTodayKeyLocal();
        if (!ks.dailyHistory || typeof ks.dailyHistory !== 'object') ks.dailyHistory = {};
        ks.dailyHistory[tKey] = (Number(ks.dailyHistory[tKey]) || 0) + 1;
        if (app.data && app.data.stats) {
          if (app.data.stats.todayDate !== tKey) {
            app.data.stats.todayDate = tKey;
            app.data.stats.todayCount = 0;
          }
          app.data.stats.todayCount = Math.max((Number(app.data.stats.todayCount) || 0) + 1, ks.dailyHistory[tKey]);
          app.data.stats.totalAnswered = (Number(app.data.stats.totalAnswered) || 0) + 1;
        }
        saveData();
      };

      const recordRevengePrintOnce = () => {
        if (printCounted) return;
        printCounted = true;
        if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) return;
        const tKey = getTodayKeyLocal();
        if (!ks.dailyPrintHistory || typeof ks.dailyPrintHistory !== 'object') ks.dailyPrintHistory = {};
        ks.dailyPrintHistory[tKey] = (Number(ks.dailyPrintHistory[tKey]) || 0) + 1;
        saveData();
      };

      const renderLobby = () => {
        const batchCnt = ekWeakCnt > 0 ? Math.min(5, ekWeakCnt, uniqueMisses.length) : Math.min(5, uniqueMisses.length);
        const basicWeakCnt = Object.values(ks.weak || {}).filter(v => (Number(v) || 0) > 0).length;
        const titleText = ekWeakCnt > 0
          ? (batchCnt === ekWeakCnt
              ? `🔥 ${tg}級 今日のリベンジ ${batchCnt}問`
              : `🔥 ${tg}級 今日のリベンジ ${batchCnt}問（苦手の残り全体 ${ekWeakCnt}問）`)
          : `🔥 今日のリベンジ ${batchCnt}問（過去の間違い ${uniqueMisses.length}問）`;
        const batchRuleText = batchCnt < 5
          ? `1回最大5問（いま残る本番苦手が${batchCnt}問のため、今回はこの${batchCnt}問で完了・基礎カードの要復習${basicWeakCnt}問は別枠）`
          : `1回5問ずつ出題（本番苦手の残り${ekWeakCnt}問から5問を出題・基礎カードの要復習${basicWeakCnt}問は別枠）`;
        const subText = ekWeakCnt > 0
          ? `${batchRuleText} ｜ 内訳：いま残る本番苦手 ${ekWeakCnt}問 ／ 過去の間違い記録 ${weakSum.mistakeLogTotal}件（重複なし${uniqueMisses.length}問・解決済み含む） ／ 基礎カードの要復習 ${basicWeakCnt}問`
          : `1回最大5問出題。間違いノート重複除外${uniqueMisses.length}問からまず${batchCnt}問に取り組みます（過去の間違い記録 ${weakSum.mistakeLogTotal}件・基礎カードの要復習${basicWeakCnt}問は別枠）。`;
        const pStats763 = (typeof app.p116GetDailyPrintStats === 'function')
          ? app.p116GetDailyPrintStats()
          : (() => {
              const tKey = getTodayKeyLocal();
              const done = Number((ks.dailyPrintHistory && ks.dailyPrintHistory[tKey]) || 0);
              const goal = Math.max(1, Number((app.data && app.data.settings && app.data.settings.dailyPrintGoal) || 5));
              return { done, goal };
            })();
        const goalMet763 = !!(pStats763 && Number(pStats763.done) >= Math.max(1, Number(pStats763.goal) || 5));
        box.replaceChildren(
          el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;' },
            el('div', null,
              el('div', { style: 'font-weight:900;color:#9a3412;font-size:0.94rem;' }, titleText),
              el('div', { class: 'sub', style: 'font-size:0.78rem;margin-top:2px;' }, subText)
            ),
            el('button', {
              type: 'button',
              class: goalMet763 ? 'btn sm soft' : 'btn sm primary',
              'data-goal-met': goalMet763 ? '1' : '0',
              onclick: () => { curIdx = 0; cleared = 0; answeredCount = 0; printCounted = false; countedIdx.clear(); sfx.tap(); renderQuestion(); }
            }, goalMet763 ? '🔄 任意でリベンジ開始（今日の目安クリア済み）' : '🔥 リベンジ開始！')
          )
        );
      };

      const renderQuestion = () => {
        if (curIdx >= uniqueMisses.length) {
          recordRevengePrintOnce();
          const btnRefresh = el('button', {
            type: 'button', class: 'btn sm primary', style: 'min-height:44px;flex:1;',
            onclick: () => {
              sfx.tap();
              if (typeof global.__eigoFlowRefreshHome === 'function') global.__eigoFlowRefreshHome();
              if (typeof app.renderGrowthHub === 'function') app.renderGrowthHub();
            }
          }, '🔄 成長画面を更新して閉じる');
          const btnHome = el('button', {
            type: 'button', class: 'btn sm soft', style: 'min-height:44px;',
            onclick: () => {
              sfx.tap();
              if (typeof global.__eigoFlowRefreshHome === 'function') global.__eigoFlowRefreshHome();
              if (typeof showView === 'function') showView('home');
            }
          }, '🏠 ホームへ');
          box.replaceChildren(
            el('div', { class: 'p303-revenge-result' },
              el('div', { style: 'font-weight:900;color:#15803d;font-size:1.02rem;' }, `🎉 弱点リベンジ完了！（${cleared}/${uniqueMisses.length}問 正解）`),
              el('div', { style: 'font-size:0.84rem;font-weight:800;color:#0f172a;margin-top:6px;' }, `📊 今日の学習記録に反映済み：+${answeredCount}問 ／ プリント +1枚`),
              el('div', { class: 'sub', style: 'font-size:0.8rem;margin:4px 0 10px;' }, '昨日までの弱点が確実に強みに変わりました！'),
              el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;' }, btnRefresh, btnHome)
            )
          );
          return;
        }
        const m = uniqueMisses[curIdx];
        const found = p303FindEikenItem(m);
        const isLastQ = curIdx + 1 >= uniqueMisses.length;
        const fb = el('div', { style: 'margin-top:8px;font-size:0.82rem;font-weight:800;line-height:1.5;', hidden: true });
        const expBox = el('div', { style: 'margin-top:6px;font-size:0.8rem;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;line-height:1.5;', hidden: true });
        const btnNext = el('button', {
          type: 'button', class: 'btn sm primary', style: 'width:100%;margin-top:8px;min-height:44px;', hidden: true,
          onclick: () => { curIdx++; sfx.tap(); renderQuestion(); }
        }, isLastQ ? '結果を見る →' : '次の弱点問題へ →');

        // 4-choice mode when original Eiken item has opts (#402)
        if (found && found.item && Array.isArray(found.item.opts) && found.item.opts.length >= 2 && typeof found.item.ans === 'number') {
          const orig = found.item;
          const isListen = found.part === 'listening';
          const isPart1 = isListen && /第1部/.test(String(orig.part || ''));
          let qPrompt = String(orig.q || '').trim();
          if (!qPrompt && isListen) {
            const firstLine = String(orig.script || '').split(/\r?\n/).map(l => l.trim()).find(Boolean) || '';
            qPrompt = isPart1 && firstLine ? firstLine : '🔊 音声ヒントを聞いて正しい答えを選ぼう';
          }
          if (!qPrompt) qPrompt = p303LooksLikeExp(m.ja) ? '正しい選択肢を選ぼう' : String(m.ja || '正しい選択肢を選ぼう');
          const hintAudioText = isListen
            ? (Array.isArray(orig.audio) ? (isPart1 ? orig.audio[0] : orig.audio.join(' ')) : String(orig.audio || ''))
            : '';
          const postAudioText = String(orig.full || orig.opts[orig.ans] || m.target || '');
          const postExpText = String(orig.exp || m.exp || '').trim();

          let answered = false;
          const optBtns = [];
          const finishChoice = (chosenIdx) => {
            if (answered) return;
            answered = true;
            recordRevengeQuestion(curIdx);
            optBtns.forEach((b, idx) => {
              b.disabled = true;
              if (idx === orig.ans) {
                b.style.background = '#dcfce7';
                b.style.borderColor = '#16a34a';
                b.style.color = '#166534';
              } else if (idx === chosenIdx) {
                b.style.background = '#fee2e2';
                b.style.borderColor = '#dc2626';
                b.style.color = '#991b1b';
              }
            });
            btnIdk.hidden = true;
            fb.hidden = false;
            const correctText = String(orig.opts[orig.ans] || m.target || '');
            if (chosenIdx === orig.ans) {
              cleared++;
              const ov = typeof nsRecordOvercome === 'function' ? nsRecordOvercome(1) : 1;
              fb.style.color = '#15803d';
              fb.textContent = `🎉 弱点リベンジ達成！（累計 ${ov}問克服）正解：${correctText}`;
              sfx.ok();
            } else if (chosenIdx < 0) {
              fb.style.color = '#0369a1';
              fb.textContent = `💡 正解は「${correctText}」です。ポイントを確認して次へ進もう！`;
              sfx.tap();
            } else {
              fb.style.color = '#b91c1c';
              fb.textContent = `❌ おしい！正解は「${correctText}」です。`;
              sfx.nudge();
            }
            if (postExpText) {
              expBox.hidden = false;
              expBox.textContent = `💡 解説：${postExpText}`;
            }
            btnNext.hidden = false;
            if (typeof speakNow === 'function' && postAudioText) speakNow(postAudioText);
          };

          const optsWrap = el('div', { style: 'display:grid;gap:8px;margin-top:10px;' });
          orig.opts.forEach((optText, idx) => {
            const b = el('button', {
              type: 'button', class: 'btn sm soft p303-revenge-opt',
              style: 'width:100%;min-height:44px;text-align:left;justify-content:flex-start;padding:10px 12px;font-weight:800;border:1.5px solid #cbd5e1;',
              onclick: () => finishChoice(idx)
            }, `${idx + 1}. ${optText}`);
            optBtns.push(b);
            optsWrap.appendChild(b);
          });
          const btnIdk = el('button', {
            type: 'button', class: 'btn sm soft p303-revenge-idk',
            style: 'width:100%;min-height:44px;margin-top:8px;',
            onclick: () => finishChoice(-1)
          }, '❓ 分からない（答えを見る）');

          box.replaceChildren(
            el('div', { class: 'between' },
              el('span', { class: 'fl-scene-tag' }, `弱点リベンジ ${curIdx + 1}/${uniqueMisses.length}`),
              hintAudioText ? el('button', { type: 'button', class: 'btn xs', onclick: () => { if (typeof speakNow === 'function') speakNow(hintAudioText); } }, '🔊 音声ヒント') : null
            ),
            el('div', { style: 'font-weight:900;font-size:1rem;color:#0f172a;margin-top:8px;line-height:1.5;' }, qPrompt),
            m.userAns ? el('div', { class: 'p6-prev-miss' }, `前回のミス：「${m.userAns}」`) : null,
            optsWrap,
            btnIdk,
            fb,
            expBox,
            btnNext
          );
          return;
        }

        // Input mode (Kumon or legacy entries without opts): mask leaked explanation text before answer (#402)
        const leakedExp = p303LooksLikeExp(m.ja);
        const promptDisplay = leakedExp
          ? '🔊 音声ヒントを聞いて正しい英語を入力しよう（または「分からない」で確認）'
          : m.ja;
        const postExpText = String(m.exp || (leakedExp ? m.ja : '')).trim();
        const inp = el('input', {
          type: 'text',
          style: 'width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:16px;font-weight:800;box-sizing:border-box;margin-top:8px;',
          placeholder: '正しい英語を入力しよう'
        });
        const finishInput = (isIdk) => {
          const u = inp.value.trim().toLowerCase().replace(/[.!?]+$/g, '');
          if (!isIdk && !u.length) {
            fb.hidden = false;
            fb.style.color = '#b45309';
            fb.textContent = '⚠️ 英語を入力してから答え合わせしてください。';
            sfx.nudge();
            try { inp.focus(); } catch (_) {}
            return;
          }
          recordRevengeQuestion(curIdx);
          const t = String(m.target).trim().toLowerCase().replace(/[.!?]+$/g, '');
          const isOk = !isIdk && u === t;
          inp.disabled = true;
          btnCheck.hidden = true;
          btnIdk.hidden = true;
          btnNext.hidden = false;
          fb.hidden = false;
          if (isOk) {
            cleared++;
            const ov = typeof nsRecordOvercome === 'function' ? nsRecordOvercome(1) : 1;
            fb.style.color = '#15803d';
            fb.textContent = `🎉 弱点リベンジ達成！（累計 ${ov}問克服）正解：${m.target}`;
            sfx.ok();
          } else if (isIdk) {
            fb.style.color = '#0369a1';
            fb.textContent = `💡 正解は「${m.target}」です。声に出して覚えよう！`;
            sfx.tap();
          } else {
            fb.style.color = '#b91c1c';
            fb.textContent = `❌ おしい！正解は「${m.target}」です。声に出して覚えよう！`;
            sfx.nudge();
          }
          if (postExpText) {
            expBox.hidden = false;
            expBox.textContent = `💡 解説：${postExpText}`;
          }
          if (typeof speakNow === 'function') speakNow(m.target);
        };
        const btnCheck = el('button', {
          type: 'button', class: 'btn sm primary', style: 'width:100%;margin-top:8px;min-height:44px;',
          onclick: () => finishInput(false)
        }, '✔ 答え合わせ');
        const btnIdk = el('button', {
          type: 'button', class: 'btn sm soft p303-revenge-idk', style: 'width:100%;margin-top:8px;min-height:44px;',
          onclick: () => finishInput(true)
        }, '❓ 分からない（答えを見る）');

        box.replaceChildren(
          el('div', { class: 'between' },
            el('span', { class: 'fl-scene-tag' }, `弱点リベンジ ${curIdx + 1}/${uniqueMisses.length}`),
            el('button', { type: 'button', class: 'btn xs', onclick: () => { if (typeof speakNow === 'function') speakNow(m.target); } }, '🔊 音声ヒント')
          ),
          el('div', { style: 'font-weight:900;font-size:1rem;color:#0f172a;margin-top:8px;line-height:1.5;' }, promptDisplay),
          m.userAns ? el('div', { class: 'p6-prev-miss' }, `前回のミス：「${m.userAns}」`) : null,
          inp,
          btnCheck,
          btnIdk,
          fb,
          expBox,
          btnNext
        );
      };

      renderLobby();
      wrap.appendChild(box);
    }

    return { p6RenderCustomWeakBox };
  }

  global.EigoFlowFluencyWeakBox = { create };
})(typeof window !== 'undefined' ? window : globalThis);
