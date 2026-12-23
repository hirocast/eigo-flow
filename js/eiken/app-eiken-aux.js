// 役割: 英検1文タップ音読パネル・文法ブリッジモーダル・発音診断ラボモーダルの補助UIを担当する
// 公開する関数: window.EigoFlowEikenAux (create)
// 依存先: window.EIGO_FLOW_READING_VOCAB_BRIDGE, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app, deps) {
    const d = deps || {};
    const {
      SPEEDS, KUMON_UNITS, $, cleanEn, el, saveData, HAS_TTS, SpeechRecAPI, sfx, soundAllowed,
      pickEnVoice, buildProsodyParts, stopSpeech, speakNow, stopMicRec, normalizeWords,
      evaluatePronunciation, toast, renderHome, kmState, p116VerifyReadAloudMatch, p111OpenReadAndLookUpModal,
      p101CalcReadLimitSec, p101StopOverlap,
      p101PlayOverlapSequence, k13RecordReadingAction, k13EvaluateReadingClear, k13BuildStepBadgeRow,
      p67LaunchConfetti
    } = app;
    const p96BuildGrammarMiniQuiz = d.p96BuildGrammarMiniQuiz || (() => []);
    const p102YouGlishUrl = d.p102YouGlishUrl || (() => "");
    const p102DetectConnectedSpeech = d.p102DetectConnectedSpeech || (() => ({ links: [], reductions: [], flaps: [], linkedText: "" }));
    const p102OpenPronLabModalRef = (...args) => (app.p102OpenPronLabModal || p102OpenPronLabModal)(...args);

    function p99BuildEPencilPanel(passageId, passageText, grade, onStateChange) {
      const sents = (window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.splitPassageSentences === 'function')
        ? window.EigoFlowReadingSlashFlow.splitPassageSentences(passageText)
        : String(passageText || '').replace(/\b(a|p)\.m\./gi, m => m.replace(/\./g, '\u0000')).replace(/\b(Mr|Mrs|Ms|Dr|St|Mt|No|vs|etc)\./g, m => m.replace(/\./g, '\u0000')).split(/\n+|(?<=[.!?])\s+/).map(s => s.replace(/\u0000/g, '.').trim()).filter(Boolean);
      if (!sents.length) return null;
      const wordsTotal = (window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.countEnglishWords === 'function')
        ? window.EigoFlowReadingSlashFlow.countEnglishWords(passageText)
        : String(passageText || '').trim().split(/\s+/).filter(Boolean).length;
      const { targetWpm, limitSec } = p101CalcReadLimitSec(wordsTotal, grade);
      const ks99 = kmState();
      const rec = (ks99.readingReadAloudDone && passageId) ? ks99.readingReadAloudDone[passageId] : null;
      let practiceCnt = (rec && rec.practiceCount) || 0;
      let isPassed = !!(rec && rec.passed);
      let overlapRunning = false;
      let raStart = 0;
      let raTicker = null;
      const sentBtns = [];

      const summaryLabel = () => {
        const curR = ((kmState().readingReadAloudDone) || {})[passageId] || rec;
        const pOk = !!(curR && curR.passed);
        return `🎧 1文タップ音読＆確認テスト（全${sents.length}文${pOk ? '・💮音読合格' : (curR && curR.bestWpm ? `・${curR.bestWpm} WPM` : '')}）`;
      };
      const summaryEl = el('summary', { style: 'cursor:pointer;font-weight:800;font-size:0.8rem;color:#0369a1;' }, summaryLabel());
      const phaseBanner = el('div', { style: 'font-size:0.74rem;font-weight:800;color:#475569;margin-top:6px;padding:5px 8px;border-radius:8px;background:#fff;border:1px solid #e0f2fe;' },
        `手順1 🗣️続けて言いましょう（お手本→小音量重ね読み）→ 手順2 練習(${practiceCnt}回) → 手順3 ⏱️${limitSec}秒以内に音読合格！`
      );
      const highlightSent = (idx, phase) => {
        sentBtns.forEach((b, bi) => {
          if (bi === idx && phase === 'model') {
            b.style.background = '#e0f2fe'; b.style.borderColor = '#0284c7';
          } else if (bi === idx && phase === 'overlap') {
            b.style.background = '#d1fae5'; b.style.borderColor = '#059669';
          } else {
            b.style.background = '#fff'; b.style.borderColor = '#bae6fd';
          }
        });
      };

      const overlapBtn = soundAllowed() ? el('button', {
        type: 'button', class: 'btn xs soft',
        style: 'background:#ecfdf5;border-color:#6ee7b7;color:#065f46;font-weight:800;',
        onclick: () => {
          if (overlapRunning) {
            p101StopOverlap();
            overlapRunning = false;
            overlapBtn.textContent = '🗣️ 続けて言いましょう（2回・小音量重ね）';
            highlightSent(-1, 'done');
            phaseBanner.textContent = '⏹️ 停止しました。準備ができたら音読確認テストへ！';
            return;
          }
          overlapRunning = true;
          overlapBtn.textContent = '⏹️ 続けて言いましょうを停止';
          if (passageId) k13RecordReadingAction(passageId, 'heard');
          if (typeof onStateChange === 'function') onStateChange();
          p101PlayOverlapSequence(sents, ({ idx, phase, total }) => {
            highlightSent(idx, phase);
            if (phase === 'model') {
              phaseBanner.textContent = `👂 1回目（お手本を聞く）: 文 ${idx + 1} / ${total}`;
            } else if (phase === 'overlap') {
              if (passageId) k13RecordReadingAction(passageId, 'overlapped');
              if (typeof onStateChange === 'function') onStateChange();
              phaseBanner.textContent = `🗣️ 2回目（小音量ガイドに重ねて発音！）: 文 ${idx + 1} / ${total}`;
            } else {
              overlapRunning = false;
              overlapBtn.textContent = '🗣️ 続けて言いましょう（2回・小音量重ね）';
              practiceCnt++;
              if (passageId) k13RecordReadingAction(passageId, 'overlapped', { practiceCount: practiceCnt });
              sfx.ok();
              if (typeof onStateChange === 'function') onStateChange();
              phaseBanner.textContent = `✨ オーバーラッピング完了！（練習 ${practiceCnt}回目）次は下の「音読確認テスト」に挑戦しよう！`;
            }
          });
        }
      }, '🗣️ 続けて言いましょう（2回・小音量重ね）') : null;

      const barFill = el('div', { style: 'height:100%;width:100%;background:#0284c7;transition:width 0.1s linear;' });
      const barWrap = el('div', { style: 'height:7px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin-top:6px;display:none;' }, barFill);
      const statusEl = el('div', { style: 'font-size:0.76rem;color:#0369a1;margin-top:5px;font-weight:800;' },
        isPassed
          ? `💮 音読確認 合格ずみ！（ベスト ${rec.bestWpm} WPM / 目標 ${limitSec}秒以内）`
          : `⏱️ 音読確認テスト目標：${limitSec}秒以内（${wordsTotal}語・${targetWpm} WPM）`
      );
      let raRecog = null;
      let raSpokenFinal = '';
      let raSpokenInterim = '';
      let raUsingSpeech = false;
      const raBtn = soundAllowed() ? el('button', {
        type: 'button', class: 'btn xs primary',
        onclick: () => {
          if (!raStart) {
            if (overlapRunning) { p101StopOverlap(); overlapRunning = false; if (overlapBtn) overlapBtn.textContent = '🗣️ 続けて言いましょう（2回・小音量重ね）'; }
            raStart = Date.now();
            raSpokenFinal = '';
            raSpokenInterim = '';
            raUsingSpeech = false;
            try {
              const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
              if (SR) {
                raRecog = new SR();
                raRecog.lang = 'en-US';
                raRecog.continuous = true;
                raRecog.interimResults = true;
                raRecog.onresult = (ev) => {
                  let fin = '';
                  let intr = '';
                  for (let ri = 0; ri < ev.results.length; ri++) {
                    const tr = ev.results[ri][0] ? ev.results[ri][0].transcript : '';
                    if (ev.results[ri].isFinal) fin += ' ' + tr;
                    else intr += ' ' + tr;
                  }
                  raSpokenFinal = fin.trim();
                  raSpokenInterim = intr.trim();
                };
                raRecog.onerror = () => { raUsingSpeech = false; };
                raRecog.start();
                raUsingSpeech = true;
              }
            } catch (_) { raRecog = null; raUsingSpeech = false; }
            barWrap.style.display = 'block';
            barFill.style.width = '100%';
            barFill.style.background = '#0284c7';
            raBtn.textContent = '⏹️ 読み終わった！（合否判定）';
            raTicker = setInterval(() => {
              const elSec = (Date.now() - raStart) / 1000;
              const rem = Math.max(0, limitSec - elSec);
              const pct = Math.max(0, Math.min(100, (rem / limitSec) * 100));
              barFill.style.width = pct + '%';
              barFill.style.background = rem <= 0 ? '#dc2626' : (pct < 25 ? '#d97706' : '#0284c7');
              const micTag = raUsingSpeech ? '🎤音声検証中' : '⏱️自己計測';
              statusEl.textContent = rem > 0
                ? `${micTag}… 残り ${rem.toFixed(1)}秒（目標 ${limitSec}秒以内）`
                : `⏰ 制限時間オーバー（+${(elSec - limitSec).toFixed(1)}秒）最後まで読み切ろう！`;
            }, 100);
          } else {
            if (raTicker) { clearInterval(raTicker); raTicker = null; }
            if (raRecog) { try { raRecog.stop(); } catch (_) {} raRecog = null; }
            const sec = Math.max(0.5, (Date.now() - raStart) / 1000);
            raStart = 0;
            const wpm = Math.round((wordsTotal / Math.max(1, sec)) * 60);
            const spokenAll = (raSpokenFinal + ' ' + raSpokenInterim).trim();
            const ver = p116VerifyReadAloudMatch(spokenAll, sents.join(' '), sec, limitSec, wordsTotal);
            const passedNow = raUsingSpeech ? ver.passedWithSpeech : ver.passedTimerOnly;
            practiceCnt++;
            const ksS = kmState();
            if (!ksS.readingReadAloudDone) ksS.readingReadAloudDone = {};
            const prev = ksS.readingReadAloudDone[passageId] || {};
            const bestWpm = Math.max(prev.bestWpm || 0, passedNow ? wpm : (prev.bestWpm || 0));
            isPassed = !!(prev.passed || passedNow);
            if (passageId) {
              ksS.readingReadAloudDone[passageId] = {
                ...prev,
                bestWpm, lastWpm: wpm, passed: isPassed,
                heard: true,
                readAloudMaster: true,
                bestSec: prev.bestSec ? Math.min(prev.bestSec, sec) : sec,
                limitSec, practiceCount: practiceCnt,
                lastMatchPct: raUsingSpeech ? ver.matchPct : null,
                at: Date.now()
              };
            }
            saveData();
            if (typeof onStateChange === 'function') onStateChange();
            raBtn.textContent = '▶️ もう一回 音読確認テスト';
            if (passedNow) {
              sfx.ok();
              p67LaunchConfetti();
              statusEl.style.color = '#047857';
              const vTag = raUsingSpeech ? `・🎤音声一致 ${ver.matchPct}%` : '・タイマー自己計測';
              statusEl.textContent = `💮 音読確認 合格！（${sec.toFixed(1)}秒 / 目標${limitSec}秒以内・${wpm} WPM${vTag}）`;
              summaryEl.textContent = `🎧 1文タップ音読＆確認テスト（全${sents.length}文・💮音読合格）`;
            } else if (ver.tooFast) {
              sfx.nudge();
              statusEl.style.color = '#dc2626';
              statusEl.textContent = `⚠️ 終了が早すぎます（${sec.toFixed(1)}秒）。最後まで声に出して読んでから押そう！`;
            } else if (raUsingSpeech && !ver.speechVerified) {
              sfx.nudge();
              statusEl.style.color = '#dc2626';
              statusEl.textContent = `🎤 声の認識が不十分でした（一致率 ${ver.matchPct}%／合格50%以上）。はっきり声に出して再挑戦しよう！`;
            } else {
              sfx.nudge();
              statusEl.style.color = '#b45309';
              statusEl.textContent = `🔁 あと${(sec - limitSec).toFixed(1)}秒！（${sec.toFixed(1)}秒 / ${wpm} WPM・練習${practiceCnt}回目）「続けて言いましょう」で練習してリベンジ！`;
            }
          }
        }
      }, `🎤 音読確認テスト（${limitSec}秒以内）`) : null;

      const detailsEl = el('details', { style: 'margin-top:8px;padding:7px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;' },
        summaryEl,
        phaseBanner,
        el('div', { class: 'row', style: 'gap:6px;margin-top:7px;flex-wrap:wrap;' },
          overlapBtn,
          raBtn,
          el('button', {
            type: 'button', class: 'btn xs soft',
            style: 'background:#eef2ff;border-color:#a5b4fc;color:#3730a3;font-weight:800;',
            onclick: () => { p101StopOverlap(); p102OpenPronLabModalRef(sents, 0, '長文 発音診断＆音声変化ラボ'); }
          }, '🎤 発音診断＆リンキング'),
          el('button', {
            type: 'button', class: 'btn xs soft',
            style: 'background:#fffbeb;border-color:#fcd34d;color:#92400e;font-weight:800;',
            onclick: () => { p101StopOverlap(); p111OpenReadAndLookUpModal(sents, '長文 リード＆ルックアップ'); }
          }, '👀 リード＆ルックアップ')
        ),
        barWrap,
        statusEl,
        el('div', { style: 'display:flex;flex-direction:column;gap:5px;margin-top:7px;' },
          ...sents.map((s, idx) => {
            const b = el('button', {
              type: 'button',
              style: 'text-align:left;padding:6px 8px;border-radius:8px;background:#fff;border:1px solid #bae6fd;color:#0f172a;font-size:0.8rem;line-height:1.45;cursor:pointer;',
              onclick: () => {
                if (overlapRunning) { p101StopOverlap(); overlapRunning = false; if (overlapBtn) overlapBtn.textContent = '🗣️ 続けて言いましょう（2回・小音量重ね）'; }
                highlightSent(idx, 'model');
                if (soundAllowed()) {
                  speakNow(s);
                  if (passageId) k13RecordReadingAction(passageId, 'heard');
                  if (typeof onStateChange === 'function') onStateChange();
                }
              }
            }, `${soundAllowed() ? '🔊' : '📖'} ${idx + 1}. ${s}`);
            sentBtns.push(b);
            return b;
          })
        )
      );
      detailsEl._k13Highlight = highlightSent;
      detailsEl._k13SyncSummary = () => { summaryEl.textContent = summaryLabel(); };
      detailsEl._k13TriggerRa = () => { if (raBtn) raBtn.click(); };
      return detailsEl;
    }

    function p94OpenGrammarBridge(passageId, onContinueReading) {
      const api = window.EIGO_FLOW_READING_VOCAB_BRIDGE;
      if (!passageId || !api || typeof api.getBridgeGrammar !== 'function') { if (onContinueReading) onContinueReading(); return; }
      const g = api.getBridgeGrammar(passageId);
      if (!g) { if (onContinueReading) onContinueReading(); return; }
      const old = $('p94GrammarModal'); if (old) old.remove();
      const unit = (typeof KUMON_UNITS !== 'undefined') ? KUMON_UNITS.find(u => u.id === g.unitId) : null;
      const filterRelatedExamples582 = (rows, gf) => {
        if (!Array.isArray(rows) || !rows.length) return [];
        const fTxt = `${(gf && gf.label) || ''} ${(gf && gf.tip) || ''} ${(gf && gf.example) || ''}`;
        const isProhib = /禁止|do not|don't/i.test(fTxt);
        const rules = [
          { on: /\bcan\b|できる/i, match: /\b(?:can|cannot|can't|could)\b/i },
          isProhib
            ? { on: /禁止|do not|don't/i, match: /(?:^|\s)(?:don't|do not)\b|禁止/i }
            : { on: /命令文|please/i, match: /(?:^|\s)(?:please|don't|do not)\b|命令文/i },
          { on: /進行形|~ing|〜ing/i, match: /進行形|~ing|\b(?:am|is|are|was|were)\s+\w+ing\b/i },
          { on: /let's|しましょう/i, match: /\blet's\b/i },
          { on: /過去形|過去/i, match: /過去|\b(?:did|was|were|went|saw|visited|played)\b/i },
          { on: /未来|\bwill\b|going to/i, match: /\b(?:will|going to)\b|未来/i },
          { on: /不定詞|want to/i, match: /不定詞|\bto\s+[a-z]+/i },
          { on: /動名詞/i, match: /動名詞|\w+ing\b/i },
          { on: /比較|最上級/i, match: /比較|最上級|\b(?:more|most|than|est)\b/i },
          { on: /現在完了/i, match: /現在完了|\b(?:have|has)\s+(?:been|visited|lived|known|seen|finished|eaten|studied)\b/i },
          { on: /受動態|受け身/i, match: /受動態|受け身|\b(?:is|are|was|were)\s+\w+(?:ed|en|built|made|spoken|written)\b/i },
          { on: /関係代名詞/i, match: /関係代名詞|\b(?:which|who|that)\b/i },
          { on: /接続詞|\bbecause\b|\bwhen\b|\bif\b/i, match: /接続詞|\b(?:because|when|if|that)\b/i },
          { on: /there is|there are/i, match: /\bthere\s+(?:is|are|was|were)\b/i }
        ];
        const active = rules.filter(r => r.on.test(fTxt));
        if (!active.length) return rows.slice(0, 2);
        const matched = rows.filter(row => {
          const rTxt = `${row[1] || ''} ${row[2] || ''} ${row[3] || ''}`;
          return active.some(r => r.match.test(rTxt));
        });
        return (matched.length ? matched : rows).slice(0, 3);
      };
      const examples = (unit && Array.isArray(unit.grammar)) ? filterRelatedExamples582(unit.grammar, g) : [];
      const quiz = p96BuildGrammarMiniQuiz(unit, 2, g);
      const backdrop = el('div', { id: 'p94GrammarModal', class: 'p35-modal-backdrop ef-fullscreen-overlay' });
      backdrop.style.cssText = 'position:fixed;inset:0;z-index:9990;background:#f8fafc;display:flex;justify-content:center;align-items:flex-start;overflow-y:auto;padding:12px;';
      const card = el('div', { class: 'p35-modal-card ef-fullscreen-card' });
      card.style.cssText = 'width:100%;max-width:720px;min-height:calc(100vh - 24px);box-shadow:none;';
      const close = (skipFallback) => {
        backdrop.remove();
        if (skipFallback) return;
        const kfView = $('viewKotobaFlow');
        if (kfView && !kfView.hidden) {
          const kfPlay = $('kfPlay');
          const kfClear = $('kfClear');
          const kfLobby = $('kfLobby');
          const allSubHidden = (!kfPlay || kfPlay.hidden) && (!kfClear || kfClear.hidden) && (!kfLobby || kfLobby.hidden);
          if (allSubHidden) {
            if (kfClear && $('kfClearTitle') && $('kfClearTitle').textContent) kfClear.hidden = false;
            else if (typeof app.showView === 'function') { app.showView('viewHome'); if (typeof renderHome === 'function') renderHome(); }
          }
        }
      };
      const markDone = () => {
        if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) return;
        const ksG = kmState();
        if (!ksG.bridgeGrammarDone) ksG.bridgeGrammarDone = {};
        ksG.bridgeGrammarDone[passageId] = true;
        saveData();
      };
      const finishAndGo = () => { markDone(); sfx.ok(); close(true); if (onContinueReading) onContinueReading(); else renderHome(); };
      let qIdx = 0, solved = 0, picked = [], status = 'idle';
      const quizHost = el('div', { style: 'margin-bottom:10px;' });
      const ctaBtn = el('button', { type: 'button', class: 'btn primary', style: 'flex:1;', onclick: finishAndGo }, '');
      const skipBtn = el('button', {
        type: 'button', class: 'btn xs',
        style: 'background:transparent;border:none;color:#64748b;font-size:0.74rem;text-decoration:underline;margin-top:4px;',
        onclick: finishAndGo
      }, '解説だけ確認して長文へ進む');
      const syncFooter = () => {
        const allDone = !quiz.length || solved >= quiz.length;
        ctaBtn.disabled = !allDone;
        ctaBtn.style.opacity = allDone ? '1' : '0.55';
        ctaBtn.textContent = allDone
          ? (onContinueReading ? '🚀 構文クリア！▶ 短文スラッシュ・長文へ' : '✅ 完了！長文に戻る')
          : `🔒 上のミニ・アウトプットを解くと解放（残り${quiz.length - solved}問）`;
        skipBtn.style.display = allDone ? 'none' : 'inline-block';
      };
      const renderQuiz = () => {
        quizHost.innerHTML = '';
        if (!quiz.length) { syncFooter(); return; }
        const cur = quiz[Math.min(qIdx, quiz.length - 1)];
        const allDone = solved >= quiz.length;
        const box = el('div', { style: 'padding:10px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;' });
        box.append(
          el('div', { class: 'between', style: 'margin-bottom:6px;' },
            el('strong', { style: 'color:#065f46;font-size:0.86rem;' }, allDone ? '🎉 ミニ・アウトプット 2問クリア！' : `✍️ 確認ミニ・アウトプット（${qIdx + 1} / ${quiz.length}問）`),
            el('span', { style: 'font-size:0.72rem;font-weight:800;color:#047857;background:#d1fae5;padding:2px 7px;border-radius:999px;' }, allDone ? '準備OK' : '1タップ語順')
          )
        );
        if (allDone) {
          box.append(
            el('div', { style: 'font-size:0.82rem;color:#065f46;line-height:1.5;' }, '自分の手で英文を組み立てられました！このまま長文で同じ文法を見つけてみよう。'),
            ...quiz.map(q => el('div', { style: 'margin-top:5px;padding:5px 8px;border-radius:8px;background:#fff;border:1px solid #a7f3d0;font-size:0.8rem;' },
              el('strong', { style: 'color:#0f172a;' }, '⭕ ' + q.en),
              el('span', { style: 'color:#64748b;margin-left:6px;font-size:0.75rem;' }, q.ja)
            ))
          );
          quizHost.appendChild(box);
          syncFooter();
          return;
        }
        const tray = el('div', { style: 'min-height:40px;padding:7px 9px;border-radius:9px;background:#fff;border:2px dashed #6ee7b7;display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 8px;' });
        if (!picked.length) {
          tray.appendChild(el('span', { style: 'font-size:0.78rem;color:#94a3b8;' }, '下の単語をタップして英文を作ろう'));
        } else {
          picked.forEach((tokIdx, pos) => {
            tray.appendChild(el('button', {
              type: 'button', class: 'btn xs',
              style: 'background:#4f46e5;color:#fff;border:none;font-weight:800;padding:4px 9px;',
              disabled: status === 'ok',
              onclick: () => { picked.splice(pos, 1); status = 'idle'; renderQuiz(); }
            }, cur.shuffled[tokIdx]));
          });
        }
        if (cur.endPunct) tray.appendChild(el('span', { style: 'font-weight:900;color:#0f172a;margin-left:2px;' }, cur.endPunct));
        const bank = el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;' });
        cur.shuffled.forEach((tok, idx) => {
          const used = picked.includes(idx);
          bank.appendChild(el('button', {
            type: 'button', class: 'btn xs',
            style: used ? 'opacity:0.35;background:#e2e8f0;color:#64748b;border:1px solid #cbd5e1;padding:5px 10px;' : 'background:#fff;color:#0f172a;border:1px solid #94a3b8;font-weight:800;padding:5px 10px;',
            disabled: used || status === 'ok',
            onclick: () => {
              if (soundAllowed() && typeof speakNow === 'function') speakNow(tok);
              picked.push(idx);
              status = 'idle';
              renderQuiz();
            }
          }, tok));
        });
        const ready = picked.length === cur.answer.length;
        const actions = el('div', { class: 'row', style: 'gap:6px;' },
          el('button', { type: 'button', class: 'btn xs soft', disabled: !picked.length || status === 'ok', onclick: () => { picked = []; status = 'idle'; renderQuiz(); } }, '🔄 リセット'),
          el('button', {
            type: 'button', class: 'btn xs primary', style: 'flex:1;',
            disabled: !ready || status === 'ok',
            onclick: () => {
              const built = picked.map(i => cur.shuffled[i]).join(' ');
              if (built === cur.answer.join(' ')) {
                sfx.ok();
                if (qIdx + 1 >= quiz.length) {
                  solved = quiz.length;
                  markDone();
                } else {
                  status = 'ok';
                  solved = Math.max(solved, qIdx + 1);
                }
              } else {
                sfx.ng();
                status = 'ng';
              }
              renderQuiz();
            }
          }, '✅ 答え合わせ')
        );
        box.append(
          el('div', { style: 'font-weight:900;font-size:0.9rem;color:#0f172a;' }, cur.ja),
          tray, bank, actions
        );
        if (status === 'ok') {
          box.appendChild(el('div', { style: 'margin-top:8px;padding:8px 10px;border-radius:9px;background:#fff;border:1px solid #34d399;font-size:0.82rem;' },
            el('div', { style: 'font-weight:900;color:#047857;' }, '⭕ 正解！ ' + cur.en),
            cur.hint ? el('div', { style: 'font-size:0.76rem;color:#475569;margin-top:2px;' }, '💡 ' + cur.hint) : null,
            el('div', { class: 'row', style: 'gap:6px;margin-top:6px;' },
              soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: () => speakNow(cur.en) }, '🔊 聞く') : null,
              el('button', {
                type: 'button', class: 'btn xs primary', style: 'flex:1;',
                onclick: () => { qIdx++; picked = []; status = 'idle'; renderQuiz(); }
              }, `▶ 次の問題へ（${qIdx + 2} / ${quiz.length}問）`)
            )
          ));
        } else if (status === 'ng') {
          box.appendChild(el('div', { style: 'margin-top:8px;padding:8px 10px;border-radius:9px;background:#fffbeb;border:1px solid #fcd34d;font-size:0.82rem;' },
            el('div', { style: 'font-weight:900;color:#b45309;' }, '❌ 惜しい！語順を見直してみよう'),
            cur.hint ? el('div', { style: 'font-size:0.77rem;color:#78350f;margin-top:2px;' }, '💡 ヒント：' + cur.hint) : null,
            el('button', {
              type: 'button', class: 'btn xs soft', style: 'margin-top:6px;',
              onclick: () => { picked = []; status = 'idle'; renderQuiz(); }
            }, '🔄 もう一回チャレンジ')
          ));
        }
        quizHost.appendChild(box);
        syncFooter();
      };
      const bridgeWords612 = (typeof api.getBridgeWords === 'function') ? (api.getBridgeWords(passageId) || []) : [];
      const ks605 = (typeof kmState === 'function' ? kmState() : null) || {};
      const preW605 = !!(ks605.kfCleared && ks605.kfCleared['bridge_' + passageId + '_lv1']);
      const step2ReasonText = bridgeWords612.length === 0
        ? '💡 この長文の新出単語はないため、Step 2（カギ文法）から始めます。'
        : (preW605
          ? '✅ Step 1（連動単語）は確認済みのため、構文確認・練習へ進みます。'
          : '💡 連動単語は未完了です（長文予習から先に単語マスターも可能）。');
      card.append(
        el('div', { class: 'between', style: 'margin-bottom:6px;' },
          el('strong', { style: 'color:#6d28d9;font-size:0.93rem;' }, '🔑 Step 2/3 カギ文法（30秒確認 → 2問アウトプット）'),
          el('button', { type: 'button', class: 'btn xs', 'aria-label': '閉じる', onclick: close }, '✕')
        ),
        el('div', { class: 'p612-step2-reason', style: 'margin-bottom:8px;padding:6px 10px;border-radius:9px;background:#eef2ff;border:1px solid #c7d2fe;color:#3730a3;font-size:0.78rem;font-weight:800;' }, step2ReasonText),
        el('div', { id: 'p725GrammarPatternLine', style: 'margin-bottom:8px;padding:7px 10px;border-radius:9px;background:#fefce8;border:1.5px solid #fde047;color:#713f12;font-size:0.8rem;font-weight:900;' }, `📐 今回の型（${g.label}）：${g.tip}`),
        ...(Array.isArray(g.points) && g.points.length
          ? g.points.map((pt, pIdx) => el('div', { class: 'p582-grammar-point-card', style: 'padding:8px 11px;border-radius:12px;background:#f5f3ff;border:1px solid #c4b5fd;margin-bottom:8px;' },
              el('div', { style: 'font-weight:900;font-size:0.92rem;color:#4c1d95;' }, `項目${pIdx + 1}：${pt.label}`),
              el('div', { style: 'font-size:0.82rem;color:#334155;margin-top:3px;' }, pt.tip),
              el('div', { style: 'margin-top:6px;padding:6px 9px;border-radius:8px;background:#fff;border:1px solid #ddd6fe;font-size:0.82rem;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;' },
                el('div', null,
                  el('span', { style: 'font-size:0.73rem;font-weight:800;color:#6d28d9;margin-right:6px;' }, '📖 実例：'),
                  el('strong', { style: 'color:#0f172a;' }, pt.example)
                ),
                soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: () => speakNow(pt.example) }, '🔊 実例を聞く') : null
              )
            ))
          : [el('div', { class: 'p582-grammar-point-card', style: 'padding:8px 11px;border-radius:12px;background:#f5f3ff;border:1px solid #c4b5fd;margin-bottom:8px;' },
              el('div', { style: 'font-weight:900;font-size:0.95rem;color:#4c1d95;' }, g.label),
              el('div', { style: 'font-size:0.82rem;color:#334155;margin-top:3px;' }, g.tip),
              el('div', { style: 'margin-top:6px;padding:6px 9px;border-radius:8px;background:#fff;border:1px solid #ddd6fe;font-size:0.82rem;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;' },
                el('div', null,
                  el('span', { style: 'font-size:0.73rem;font-weight:800;color:#6d28d9;margin-right:6px;' }, '📖 実例：'),
                  el('strong', { style: 'color:#0f172a;' }, g.example)
                ),
                soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: () => speakNow(g.example) }, '🔊 実例を聞く') : null
              )
            )]),
        examples.length ? el('details', { class: 'p612-grammar-examples', style: 'margin-bottom:8px;' },
          el('summary', { style: 'cursor:pointer;font-size:0.78rem;font-weight:800;color:#475569;padding:4px 0;' }, `📘 同じ文法の定番例文を見る（${unit ? unit.title : ''}・${examples.length}文）`),
          el('div', { style: 'margin-top:5px;' },
            ...examples.map(row => el('div', {
              style: 'padding:6px 9px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;margin-bottom:5px;font-size:0.81rem;cursor:pointer;',
              onclick: () => { if (soundAllowed()) speakNow(row[1]); }
            }, el('strong', null, row[1]), el('div', { style: 'font-size:0.75rem;color:#64748b;' }, row[2])))
          )
        ) : null,
        quizHost,
        el('div', { class: 'p612-grammar-footer', style: 'text-align:center;' },
          el('div', { class: 'row', style: 'gap:8px;' }, ctaBtn),
          skipBtn
        )
      );
      renderQuiz();
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);
    }

    function p102OpenPronLabModal(sentences, initialIdx, title) {
      const list = (sentences || []).map(s => String(s || '').trim()).filter(Boolean);
      if (!list.length) return;
      const old = $('p102PronModal'); if (old) old.remove();
      const backdrop = el('div', { id: 'p102PronModal', class: 'p35-modal-backdrop ef-fullscreen-overlay' });
      const card = el('div', { class: 'p35-modal-card ef-fullscreen-card' });
      let idx = Math.max(0, Math.min(list.length - 1, Number(initialIdx) || 0));
      let branch = ''; // '' (入口分岐) | 'voice' (声あり) | 'silent' (声なし)
      let voiceStep = 1; // 1: お手本 | 2: 重ねて言う | 3: マイク診断 | 4: 聞き比べて次文へ
      let listening = false;
      let lastSpoken = '';
      let lastEval = null;
      let autoRec = null;
      let autoRecStream = null;
      let autoChunks = [];
      let autoAudioUrl = '';
      const clearAutoAudio = () => {
        if (autoAudioUrl) { try { URL.revokeObjectURL(autoAudioUrl); } catch (_) {} autoAudioUrl = ''; }
      };
      const stopAutoRec = () => {
        try {
          if (autoRec && autoRec.state === 'recording') autoRec.stop();
        } catch (_) {}
        if (autoRecStream) {
          try { autoRecStream.getTracks().forEach(t => t.stop()); } catch (_) {}
          autoRecStream = null;
        }
      };
      const startAutoRec = async () => {
        if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined')) return;
        try {
          clearAutoAudio();
          autoChunks = [];
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          autoRecStream = stream;
          const recObj = new MediaRecorder(stream);
          autoRec = recObj;
          recObj.ondataavailable = (e) => { if (e.data && e.data.size > 0) autoChunks.push(e.data); };
          recObj.onstop = () => {
            try { stream.getTracks().forEach(t => t.stop()); } catch (_) {}
            if (autoRecStream === stream) autoRecStream = null;
            if (autoChunks.length > 0) {
              clearAutoAudio();
              const blob = new Blob(autoChunks, { type: recObj.mimeType || 'audio/webm' });
              autoAudioUrl = URL.createObjectURL(blob);
              render();
            }
          };
          recObj.start();
        } catch (_) {}
      };
      const stopAll = () => { stopMicRec(); stopAutoRec(); p101StopOverlap(); listening = false; };
      const close = () => { stopAll(); clearAutoAudio(); backdrop.remove(); };

      const MIC_UNAVAILABLE_MSG = '🔇 マイク不可：「声なし完了」でOK';
      const render = () => {
        card.innerHTML = '';
        const cur = list[idx];
        const cs = p102DetectConnectedSpeech(cur);
        const recLiveEl = el('div', { id: 'p722PronPlaybackGuide', style: 'font-size:0.8rem;color:#475569;margin-top:6px;min-height:20px;' },
          lastSpoken
            ? `🎙️ 認識結果：「${lastSpoken}」`
            : (SpeechRecAPI
              ? '💡 録音して聞き比べ可能（任意）'
              : '⚠️ このブラウザは音声認識非対応です（Chrome/Safari推奨）。お手本音声と録音再生を活用できます。')
        );
        const micBtn = SpeechRecAPI ? el('button', {
          type: 'button',
          class: 'btn sm ' + (listening ? 'danger' : 'primary'),
          style: 'flex:1;',
          onclick: () => {
            if (listening) { stopMicRec(); stopAutoRec(); listening = false; render(); return; }
            stopAll();
            listening = true;
            lastSpoken = '';
            lastEval = null;
            startAutoRec();
            render();
            try {
              const rec = new SpeechRecAPI();
              app.activeRec = rec;
              rec.lang = 'en-US';
              rec.interimResults = true;
              rec.maxAlternatives = 5;
              rec.onresult = (ev) => {
                let txt = '';
                const altBuckets = ['', '', '', '', ''];
                for (let i = 0; i < ev.results.length; i++) {
                  const res = ev.results[i];
                  txt += res[0].transcript + ' ';
                  for (let a = 0; a < Math.min(5, res.length); a++) {
                    altBuckets[a] += res[a].transcript + ' ';
                  }
                }
                lastSpoken = txt.trim();
                const alts = altBuckets.map(x => x.trim()).filter(Boolean);
                const isFin = ev.results[ev.results.length - 1] && ev.results[ev.results.length - 1].isFinal;
                if (isFin) {
                  lastEval = evaluatePronunciation(cur, alts.length ? alts : lastSpoken);
                  listening = false;
                  app.activeRec = null;
                  stopAutoRec();
                  voiceStep = 4;
                  if (lastEval.pct === 100) { sfx.ok(); p67LaunchConfetti(); }
                  else if (lastEval.pct >= 70) sfx.ok();
                  else sfx.nudge();
                  render();
                } else {
                  recLiveEl.textContent = `🎙️ 聞き取り中（自動録音中）：「${lastSpoken}」...`;
                }
              };
              rec.onerror = () => {
                listening = false;
                app.activeRec = null;
                stopAutoRec();
                window._p241PronMicErr = MIC_UNAVAILABLE_MSG;
                render();
              };
              rec.onend = () => {
                stopAutoRec();
                if (listening) {
                  listening = false;
                  app.activeRec = null;
                  if (lastSpoken && !lastEval) {
                    lastEval = evaluatePronunciation(cur, lastSpoken);
                    voiceStep = 4;
                  }
                  render();
                }
              };
              rec.start();
            } catch (_) {
              listening = false;
              app.activeRec = null;
              stopAutoRec();
              window._p241PronMicErr = MIC_UNAVAILABLE_MSG;
              render();
            }
          }
        }, listening ? '⏹️ 聞き取り停止' : '🎤 マイクで発音診断（自動録音つき）') : null;

        const csBox = (cs.links.length || cs.reductions.length || cs.flaps.length) ? el('div', {
          style: 'padding:8px 10px;border-radius:10px;background:#fefce8;border:1px solid #fde047;margin-bottom:10px;font-size:0.78rem;color:#713f12;'
        },
          el('div', { style: 'font-weight:900;margin-bottom:4px;' }, '🎵 この文の音声変化（ネイティブっぽく通じるコツ）'),
          cs.links.length ? el('div', { style: 'margin-bottom:3px;' }, '🔗 リンキング（音をつなぐ）：' + cs.links.join(' ／ ')) : null,
          cs.reductions.length ? el('div', { style: 'margin-bottom:3px;' }, '💨 音の融合・弱形：' + cs.reductions.join(' ／ ')) : null,
          cs.flaps.length ? el('div', null, '⚡ フラップT（tを軽いラ行寄りに）：' + cs.flaps.join(', ')) : null
        ) : null;

        let diagBox = null;
        if (lastEval) {
          const missed = lastEval.details.filter(d => !d.ok).map(d => d.w);
          const uniqMissed = [...new Set(missed)];
          // Detect 2-word phrases containing missed words (for YouGlish idiom/linking lookup)
          const phraseTargets = [];
          for (let i = 0; i < lastEval.details.length - 1; i++) {
            if (!lastEval.details[i].ok && !lastEval.details[i + 1].ok) {
              phraseTargets.push(lastEval.details[i].w + ' ' + lastEval.details[i + 1].w);
            }
          }
          diagBox = el('div', {
            style: 'margin-top:8px;padding:10px 12px;border-radius:12px;background:' + (lastEval.pct === 100 ? '#ecfdf5;border:1px solid #34d399;' : '#fff7ed;border:1px solid #fdba74;')
          },
            el('div', { style: 'font-weight:900;font-size:0.9rem;color:' + (lastEval.pct === 100 ? '#047857;' : '#c2410c;') },
              lastEval.pct === 100
                ? `💮 認識率 100%（${lastEval.hit}/${lastEval.total}語）ネイティブに通じる発音！`
                : `🎯 認識率 ${lastEval.pct}%（${lastEval.hit}/${lastEval.total}語クリア）— 赤い単語をタップして確認しよう`
            ),
            el('div', { style: 'display:flex;flex-wrap:wrap;gap:5px;margin-top:7px;' },
              ...lastEval.details.map(d => el('button', {
                type: 'button',
                style: 'padding:4px 8px;border-radius:8px;font-size:0.8rem;font-weight:800;cursor:pointer;border:1px solid ' + (d.skippedProper ? '#cbd5e1;background:#f1f5f9;color:#475569;' : (d.ok ? '#6ee7b7;background:#d1fae5;color:#065f46;' : '#fca5a5;background:#fee2e2;color:#991b1b;')),
                onclick: () => { if (soundAllowed()) speakNow(d.w, 0.75); }
              }, d.skippedProper ? ('⚪ ' + d.w + '（固有名詞）') : ((d.ok ? '🟢 ' : '🔴 ') + d.w)))
            ),
            uniqMissed.length ? el('div', { style: 'margin-top:9px;padding-top:8px;border-top:1px dashed #fdba74;' },
              el('div', { style: 'font-size:0.75rem;font-weight:800;color:#9a3412;margin-bottom:5px;' }, '🎬 認識されなかった単語・熟語を1タップでYouGlish（リアル英語動画）確認：'),
              el('div', { style: 'display:flex;flex-wrap:wrap;gap:5px;' },
                ...phraseTargets.slice(0, 3).map(ph => el('a', {
                  href: p102YouGlishUrl(ph), target: '_blank', rel: 'noopener noreferrer',
                  class: 'btn xs', style: 'background:#4f46e5;color:#fff;border:none;text-decoration:none;font-weight:800;'
                }, `🎬 熟語: "${ph}" ↗`)),
                ...uniqMissed.slice(0, 6).map(w => el('a', {
                  href: p102YouGlishUrl(w), target: '_blank', rel: 'noopener noreferrer',
                  class: 'btn xs soft', style: 'text-decoration:none;color:#9a3412;border-color:#fdba74;background:#fff;font-weight:800;'
                }, `🎬 "${w}" ↗`))
              )
            ) : null
          );
        }

        const quickYgPhrase = cs.links.length ? cs.links[0].replace(' ‿ ', ' ') : '';
        const modeTag = branch || 'choose';
        if (card.setAttribute) card.setAttribute('data-pron-branch', modeTag);

        const headerRow = el('div', { class: 'between', style: 'margin-bottom:8px;gap:6px;' },
          el('strong', { style: 'color:#4f46e5;font-size:0.95rem;' }, `🎤 発音診断ラボ（${idx + 1} / ${list.length}文）`),
          el('div', { class: 'row', style: 'gap:6px;align-items:center;' },
            branch ? el('button', {
              type: 'button',
              class: 'btn xs soft p554-branch-switch-btn',
              onclick: () => {
                stopAll();
                branch = branch === 'voice' ? 'silent' : 'voice';
                if (branch === 'voice' && voiceStep < 1) voiceStep = 1;
                render();
              }
            }, branch === 'voice' ? '🤫 声なしに切替' : '🔊 声ありに切替') : null,
            el('button', { type: 'button', class: 'btn xs', onclick: close }, '✕')
          )
        );

        const sentenceCard = el('div', { style: 'padding:12px;border-radius:12px;background:#eef2ff;border:1px solid #c7d2fe;margin-bottom:8px;' },
          el('div', { style: 'font-weight:900;font-size:1rem;color:#1e1b4b;line-height:1.55;' }, cs.linkedText),
          el('div', { style: 'font-size:0.72rem;color:#4338ca;margin-top:4px;' }, '※「‿」は息を止めずに音をつなげるポイントです')
        );

        const navRow = list.length > 1 ? el('div', { class: 'between', style: 'margin-top:12px;padding-top:8px;border-top:1px solid #e2e8f0;' },
          el('button', { type: 'button', class: 'btn xs soft', disabled: idx === 0, onclick: () => { stopAll(); clearAutoAudio(); idx--; voiceStep = 1; lastSpoken = ''; lastEval = null; render(); } }, '← 前の文'),
          el('span', { style: 'font-size:0.76rem;color:#64748b;font-weight:700;' }, `${idx + 1} / ${list.length} 文`),
          el('button', { type: 'button', class: 'btn xs soft', disabled: idx >= list.length - 1, onclick: () => { stopAll(); clearAutoAudio(); idx++; voiceStep = 1; lastSpoken = ''; lastEval = null; render(); } }, '次の文 →')
        ) : null;

        // 入口: 声あり / 声なしの1回分岐
        if (!branch) {
          const preferSilent = !soundAllowed();
          const chooseBox = el('div', {
            id: 'p554PronBranchGate',
            style: 'margin-top:10px;padding:12px;border-radius:12px;background:#f8fafc;border:1px solid #cbd5e1;'
          },
            el('div', { style: 'font-weight:900;font-size:0.9rem;color:#0f172a;margin-bottom:4px;' }, 'いまの環境に合わせて練習方法を選んでね'),
            el('div', { style: 'font-size:0.76rem;color:#475569;margin-bottom:10px;line-height:1.5;' },
              preferSilent
                ? 'いま「声なしモード」なので、声なしの黙読チェックがおすすめです。'
                : '声が出せるときは「声あり」、静かな場所では「声なし」を選べます。'
            ),
            el('div', { style: 'display:grid;gap:8px;' },
              el('button', {
                type: 'button',
                class: 'btn ' + (preferSilent ? 'soft' : 'primary'),
                'data-pron-branch-pick': 'voice',
                style: 'width:100%;min-height:48px;font-weight:900;font-size:0.92rem;text-align:left;padding:10px 14px;',
                onclick: () => { branch = 'voice'; voiceStep = soundAllowed() ? 1 : 3; render(); }
              }, preferSilent ? '🔊 声ありで練習（マイク診断）' : '🔊 声ありで練習（マイク診断） — おすすめ'),
              el('button', {
                type: 'button',
                class: 'btn ' + (preferSilent ? 'primary' : 'soft'),
                'data-pron-branch-pick': 'silent',
                style: 'width:100%;min-height:48px;font-weight:900;font-size:0.92rem;text-align:left;padding:10px 14px;',
                onclick: () => { branch = 'silent'; render(); }
              }, preferSilent ? '🤫 声なしで練習（黙読チェック） — おすすめ' : '🤫 声なしで練習（黙読チェック）')
            )
          );
          card.append(
            headerRow,
            title ? el('div', { style: 'font-size:0.75rem;color:#64748b;margin-bottom:6px;' }, title) : null,
            sentenceCard,
            chooseBox
          );
          return;
        }

        // 声なし分岐: 黙読チェック（pron-lab-finish.js）を主軸にし、余計な音声ボタンは折りたたむ
        if (branch === 'silent') {
          const silentMoreItems = [
            soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: () => speakNow(cur) }, '👂 お手本') : null,
            soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: () => speakNow(cur, 0.75) }, '🐢 ゆっくり(0.75x)') : null,
            quickYgPhrase ? el('a', { href: p102YouGlishUrl(quickYgPhrase), target: '_blank', rel: 'noopener noreferrer', class: 'btn xs soft', style: 'text-decoration:none;color:#4f46e5;font-weight:800;' }, `🎬 YouGlish: "${quickYgPhrase}" ↗`) : null
          ].filter(Boolean);
          const silentMore = silentMoreItems.length ? el('details', { class: 'p554-pron-more', style: 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;' },
            el('summary', { style: 'font-size:0.78rem;font-weight:800;color:#475569;cursor:pointer;' }, '⚙️ その他（お手本・外部動画）'),
            el('div', { class: 'row', style: 'gap:6px;margin-top:8px;flex-wrap:wrap;' }, ...silentMoreItems)
          ) : null;
          card.append(
            headerRow,
            title ? el('div', { style: 'font-size:0.75rem;color:#64748b;margin-bottom:6px;' }, title) : null,
            sentenceCard,
            csBox,
            silentMore,
            navRow
          );
          return;
        }

        // 声あり分岐: 4ステップの1本道ウィザード（お手本 → 重ねて言う → マイク診断 → 聞き比べて次文へ）
        const hasRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined');
        let selfRec = null, selfChunks = [], selfUrl = '';
        const selfBtn = hasRec ? el('button', {
          type: 'button', class: 'btn xs soft',
          onclick: async () => {
            if (selfRec && selfRec.state === 'recording') {
              selfRec.stop();
              selfBtn.textContent = '⏺️ 自分の声を録音して聞き比べ';
              return;
            }
            stopAll();
            try {
              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              selfChunks = [];
              selfRec = new MediaRecorder(stream);
              selfRec.ondataavailable = (e) => { if (e.data && e.data.size > 0) selfChunks.push(e.data); };
              selfRec.onstop = () => {
                stream.getTracks().forEach(t => t.stop());
                if (selfUrl) { try { URL.revokeObjectURL(selfUrl); } catch (_) {} }
                const blob = new Blob(selfChunks, { type: selfRec.mimeType || 'audio/webm' });
                selfUrl = URL.createObjectURL(blob);
                const audio = new Audio(selfUrl);
                audio.play().catch(() => {});
                recLiveEl.textContent = '🔊 自分の録音音声を再生中… お手本と聴き比べてみよう！';
              };
              selfRec.start();
              selfBtn.textContent = '⏹️ 録音終了→すぐ再生';
              recLiveEl.textContent = '⏺️ 録音中… 英文を読み終えたら「録音終了→すぐ再生」を押してね';
            } catch (_) {
              recLiveEl.textContent = '⚠️ マイクの許可が必要です（ブラウザ設定を確認してください）';
            }
          }
        }, '⏺️ 録音して聞き比べ') : null;

        const playMyBtn = (autoAudioUrl || hasRec) ? el('button', {
          type: 'button',
          id: 'p633PlayMyVoiceBtn',
          class: 'btn sm soft',
          disabled: !autoAudioUrl,
          style: autoAudioUrl
            ? 'min-height:44px;background:#ecfdf5;border-color:#10b981;color:#065f46;font-weight:800;'
            : 'min-height:44px;background:#f8fafc;border-color:#cbd5e1;color:#64748b;font-weight:700;',
          onclick: () => {
            if (!autoAudioUrl) return;
            try {
              const audio = new Audio(autoAudioUrl);
              audio.play().catch(() => {});
              recLiveEl.textContent = '🔊 診断時に録音した自分の声を再生中… お手本と聴き比べてみよう！';
            } catch (_) {}
          }
        }, autoAudioUrl ? '🔊 自分の録音を再生' : '🔊 録音を再生（診断後に聞き比べ可）') : null;

        const stepTitles = {
          1: 'ステップ 1/4：まずお手本を聞こう',
          2: 'ステップ 2/4：続けて声に出してみよう',
          3: 'ステップ 3/4：マイクで発音を診断しよう',
          4: 'ステップ 4/4：結果を聞き比べて次へ進もう'
        };
        const stepBox = el('div', {
          id: 'p554VoiceWizardStep',
          'data-voice-step': String(voiceStep),
          style: 'padding:12px;border-radius:12px;background:#f8fafc;border:1px solid #cbd5e1;margin-bottom:8px;'
        },
          el('div', { style: 'font-weight:900;font-size:0.86rem;color:#1e293b;margin-bottom:8px;' }, stepTitles[voiceStep] || stepTitles[1])
        );

        if (voiceStep === 1) {
          stepBox.append(
            el('button', {
              type: 'button',
              class: 'btn primary',
              style: 'width:100%;min-height:46px;font-weight:900;font-size:0.94rem;',
              onclick: () => {
                if (soundAllowed()) speakNow(cur);
                voiceStep = 2;
                render();
              }
            }, '👂 お手本を聞く'),
            el('div', { class: 'row', style: 'justify-content:flex-end;margin-top:6px;' },
              el('button', { type: 'button', class: 'btn xs soft', onclick: () => { voiceStep = 3; render(); } }, 'すぐマイク診断へ →')
            )
          );
        } else if (voiceStep === 2) {
          stepBox.append(
            el('button', {
              type: 'button',
              class: 'btn primary',
              style: 'width:100%;min-height:46px;font-weight:900;font-size:0.94rem;',
              onclick: () => {
                if (soundAllowed()) p101PlayOverlapSequence([cur], null);
                voiceStep = 3;
                render();
              }
            }, '🗣️ 続けて言う（2回）'),
            el('div', { class: 'between', style: 'margin-top:6px;gap:6px;' },
              soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: () => speakNow(cur) }, '👂 もう一度お手本') : el('span', null, ''),
              el('button', { type: 'button', class: 'btn xs soft', onclick: () => { voiceStep = 3; render(); } }, 'マイク診断へ進む →')
            )
          );
        } else if (voiceStep === 3) {
          if (micBtn) {
            micBtn.style.width = '100%';
            micBtn.style.minHeight = '46px';
            micBtn.style.fontWeight = '900';
          }
          stepBox.append(
            el('div', { style: 'display:grid;gap:8px;' }, micBtn, playMyBtn),
            recLiveEl,
            window._p241PronMicErr ? el('div', { class: 'row', style: 'margin-top:6px;' },
              el('button', { type: 'button', class: 'btn xs soft', onclick: () => { branch = 'silent'; render(); } }, '🤫 声なしチェックに切り替える')
            ) : null
          );
        } else {
          // Step 4: 診断結果 + 録音再生 + 次の文へ（または再診断）
          const nextSentenceBtn = idx < list.length - 1 ? el('button', {
            type: 'button',
            class: 'btn primary',
            style: 'width:100%;min-height:46px;font-weight:900;font-size:0.94rem;',
            onclick: () => { stopAll(); clearAutoAudio(); idx++; voiceStep = 1; lastSpoken = ''; lastEval = null; render(); }
          }, `次の文へ進む（${idx + 2} / ${list.length}）→`) : null;
          stepBox.append(
            el('div', { style: 'display:grid;gap:8px;' },
              nextSentenceBtn,
              playMyBtn,
              el('button', {
                type: 'button',
                class: 'btn xs soft',
                onclick: () => { lastEval = null; lastSpoken = ''; voiceStep = 3; render(); }
              }, '🎤 もう一度診断する')
            ),
            recLiveEl
          );
        }

        const moreItems = [
          soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: () => speakNow(cur, 0.75) }, '🐢 ゆっくり(0.75x)') : null,
          quickYgPhrase ? el('a', { href: p102YouGlishUrl(quickYgPhrase), target: '_blank', rel: 'noopener noreferrer', class: 'btn xs soft', style: 'text-decoration:none;color:#4f46e5;font-weight:800;' }, `🎬 YouGlish: "${quickYgPhrase}" ↗`) : null,
          selfBtn
        ].filter(Boolean);

        const moreDetails = moreItems.length ? el('details', {
          class: 'p554-pron-more',
          style: 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;'
        },
          el('summary', { style: 'font-size:0.78rem;font-weight:800;color:#475569;cursor:pointer;' }, '⚙️ その他（ゆっくり再生・外部動画・手動録音）'),
          el('div', { class: 'row', style: 'gap:6px;margin-top:8px;flex-wrap:wrap;' }, ...moreItems)
        ) : null;

        card.append(
          headerRow,
          title ? el('div', { style: 'font-size:0.75rem;color:#64748b;margin-bottom:6px;' }, title) : null,
          window._p241PronMicErr ? el('div', { class: 'mic-fallback-notice', style: 'margin-bottom:8px;' }, window._p241PronMicErr) : null,
          sentenceCard,
          csBox,
          stepBox,
          diagBox,
          moreDetails,
          navRow
        );
      };

      render();
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);
    }

    return {
      p99BuildEPencilPanel,
      p94OpenGrammarBridge,
      p102OpenPronLabModal
    };
  }

  const OFFICIAL_LISTENING_PLAYS = {
    '5': { part1: 2, part2: 2, part3: 2, summary: '5級は全3部2回' },
    '4': { part1: 2, part2: 2, part3: 2, summary: '4級は全3部2回' },
    '3': { part1: 1, part2: 2, part3: 2, summary: '3級は第1部:1回 / 第2・3部:2回' },
    '2p': { part1: 1, part2: 1, part3: 1, summary: '準2級は全3部1回' }
  };

  function getOfficialListeningSpec(grade, part, hasQuestion, itemId) {
    let g = String(grade || '').toLowerCase().replace(/^eiken/, '').trim();
    if (!OFFICIAL_LISTENING_PLAYS[g] && itemId) {
      const m = String(itemId).match(/^el(2p|[345])_/i);
      if (m) g = m[1].toLowerCase();
    }
    const row = OFFICIAL_LISTENING_PLAYS[g] || OFFICIAL_LISTENING_PLAYS['3'];
    const pStr = String(part || '');
    const isP1 = !hasQuestion && /第1部|Part\s*1/i.test(pStr);
    const isP2 = /第2部|Part\s*2/i.test(pStr);
    const isP3 = /第3部|Part\s*3/i.test(pStr);
    const maxPlays = isP1 ? row.part1 : (isP2 ? row.part2 : (isP3 ? row.part3 : row.part2));
    return { grade: OFFICIAL_LISTENING_PLAYS[g] ? g : '3', maxPlays, summary: row.summary };
  }

  global.EigoFlowEikenAux = { create, OFFICIAL_LISTENING_PLAYS, getOfficialListeningSpec };
})(window);
