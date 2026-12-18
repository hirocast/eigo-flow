// 役割: 英検パート選択メニュー・SVGシーン描画・問題選択・弱点抽出・発音診断ラボ・重ね音読と読了判定を担当する
// 公開する関数: window.EigoFlowEikenCore (create, stopEikenTimer, fmtMmSs, ekBuildSvgSceneBase, ekWeakMap, ekPassedMap, updateEikenHomeBadge, ekGradeLabel, renderEikenMenuBase, startEikenMock, startEikenPart, startEikenGlobalWeakDrill, p68StartMasteryGapScan, p90ShuffleChoiceItem, p90ShuffleChoiceQueue, p98GetStdTimeMs, p102YouGlishUrl, p102DetectConnectedSpeech, p102OpenPronLabModal, p101CalcReadLimitSec, p101StopOverlap, p101PlayOverlapSequence, k13RecordReadingAction, k13EvaluateReadingClear, k13BuildStepBadgeRow)
// 依存先: window.EIGO_FLOW_EIKEN_DATA, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      SPEEDS, $, cleanEn, el, saveData, HAS_TTS, SpeechRecAPI, sfx, soundAllowed, pickEnVoice, buildProsodyParts, stopSpeech, speakNow, stopMicRec, normalizeWords, evaluatePronunciation, toast, showView, kmState, openEikenStage, p67LaunchConfetti
    } = app;

    /* =========================================================================
     * 9B. EIKEN FULL EXAM SUITE (4-CHOICE / ORDER / READING / LISTENING / WRITING & INTERVIEW)
     * ========================================================================= */
    function stopEikenTimer() {
      if (app.ekTimerId) { clearInterval(app.ekTimerId); app.ekTimerId = null; }
      const tb = $('ekTimerBadge');
      if (tb) { tb.hidden = true; tb.classList.remove('urgent'); }
    }

    function fmtMmSs(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = String(Math.floor(s / 60)).padStart(2, '0');
      const r = String(s % 60).padStart(2, '0');
      return `${m}:${r}`;
    }

    function ekBuildTextBoardHtml(key, revealed) {
      if (key === 'train_board') {
        const rows = [
          { time: '10:15', note: revealed ? '発車済 (Left)' : '京都行き (Kyoto)' },
          { time: '10:30', note: '京都行き (Kyoto)' },
          { time: '10:40', note: revealed ? '★ 次の電車 (Next)' : '京都行き (Kyoto)', highlight: !!revealed },
          { time: '11:00', note: '京都行き (Kyoto)' }
        ];
        const trs = rows.map(r => `<tr style="background:${r.highlight ? '#fef9c3' : '#ffffff'};"><td style="padding:6px 10px;border-top:1px solid #cbd5e1;font-weight:900;font-size:0.95rem;color:#0f172a;white-space:nowrap;">${r.time}</td><td style="padding:6px 10px;border-top:1px solid #cbd5e1;font-size:0.86rem;color:${r.highlight ? '#92400e' : '#334155'};font-weight:${r.highlight ? '800' : '600'};">${r.note}</td></tr>`).join('');
        return `<div class="p267-scene-table" data-scene="train_board" style="width:100%;max-width:360px;margin:0 auto;border:1.5px solid #94a3b8;border-radius:12px;overflow:hidden;background:#ffffff;text-align:left;">
          <div style="padding:7px 10px;background:#e0f2fe;color:#0369a1;font-weight:900;font-size:0.84rem;">🚆 KYOTO TRAIN SCHEDULE（2番線・時刻表）</div>
          <table style="width:100%;border-collapse:collapse;"><thead><tr style="background:#f8fafc;"><th style="padding:5px 10px;font-size:0.76rem;color:#475569;text-align:left;">出発時刻</th><th style="padding:5px 10px;font-size:0.76rem;color:#475569;text-align:left;">案内</th></tr></thead><tbody>${trs}</tbody></table>
          <div style="padding:6px 10px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:0.78rem;color:#475569;">${revealed ? '✅ 10:15は発車済、次の電車は 10:40 です。' : '🎧 音声を聞いて、次に出る電車を選ぼう'}</div>
        </div>`;
      }
      if (key === 'lib_close') {
        return `<div class="p267-scene-table" data-scene="lib_close" style="width:100%;max-width:360px;margin:0 auto;border:1.5px solid #94a3b8;border-radius:12px;overflow:hidden;background:#ffffff;text-align:left;">
          <div style="padding:7px 10px;background:#e0f2fe;color:#0369a1;font-weight:900;font-size:0.84rem;">🏫 SCHOOL LIBRARY NOTICE（図書室のお知らせ）</div>
          <div style="padding:10px 12px;font-size:0.92rem;font-weight:800;color:#0f172a;">Close Early: 3:30 p.m.</div>
          <div style="padding:6px 12px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:0.78rem;color:#475569;">${revealed ? '✅ 早く閉まる理由を下の解説で確認しよう。' : '🎧 音声を聞いて、早く閉まる理由を選ぼう'}</div>
        </div>`;
      }
      return '';
    }

    const PRE_ANSWER_HIDDEN_SCENES = new Set(['scarf', 'clock7', 'clock2', 'map_left', 'tree_boy', 'rain_umb', 'bags']);

    function ekRenderListeningScene(box, key, revealed, maskFn) {
      if (!box || !key) return;
      const isRevealed = revealed === true;
      if (box.dataset) box.dataset.sceneRevealed = isRevealed ? '1' : '0';
      const textBoard = ekBuildTextBoardHtml(key, isRevealed);
      if (textBoard) {
        box.innerHTML = textBoard;
        return;
      }
      if (!isRevealed && PRE_ANSWER_HIDDEN_SCENES.has(key)) {
        box.innerHTML = '<div class="sub" style="padding:12px;font-size:0.84rem;text-align:center;">🎧 音声を聞いて場面をイメージしよう（解答後にイラストを表示します）</div>';
        return;
      }
      const fullSvg = (typeof app.ekBuildSvgScene === 'function') ? app.ekBuildSvgScene(key) : ekBuildSvgSceneBase(key);
      if (!fullSvg) {
        box.innerHTML = '<div class="sub" style="padding:10px;font-size:0.84rem;text-align:center;">🎧 音声を聞いて場面をイメージしよう</div>';
        return;
      }
      box.innerHTML = isRevealed ? fullSvg : (typeof maskFn === 'function' ? maskFn(fullSvg) : fullSvg);
    }

    global.EigoFlowEikenScene = {
      buildTextBoardHtml: ekBuildTextBoardHtml,
      render: ekRenderListeningScene
    };

    function ekBuildSvgSceneBase(key) {
      const wrap = (inner, cap) => `<svg viewBox="0 0 360 150" width="360" height="150" role="img" aria-label="${cap}" style="background:#f8fafc;">${inner}</svg>`;
      if (key === 'clock7' || key === 'clock2') {
        const is7 = key === 'clock7';
        // Exact hour-hand geometry from (180,75), r=28: 7:00 = 210deg (166,99), 2:00 = 60deg (204,61)
        const hx = is7 ? 166 : 204, hy = is7 ? 99 : 61;
        const ticks = Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 - 90) * Math.PI / 180;
          const r1 = i % 3 === 0 ? 40 : 43;
          return `<line x1="${(180 + r1 * Math.cos(a)).toFixed(1)}" y1="${(75 + r1 * Math.sin(a)).toFixed(1)}" x2="${(180 + 46 * Math.cos(a)).toFixed(1)}" y2="${(75 + 46 * Math.sin(a)).toFixed(1)}" stroke="#64748b" stroke-width="${i % 3 === 0 ? 2.2 : 1.2}"/>`;
        }).join('');
        return wrap(
          `<rect x="10" y="10" width="340" height="130" rx="14" fill="#eff6ff"/>
           <circle cx="180" cy="75" r="48" fill="#fff" stroke="#1e3a8a" stroke-width="4"/>
           ${ticks}
           <text x="180" y="42" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e3a8a">12</text>
           <text x="215" y="79" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e3a8a">3</text>
           <text x="180" y="114" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e3a8a">6</text>
           <text x="145" y="79" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e3a8a">9</text>
           <line x1="180" y1="75" x2="180" y2="39" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/>
           <line x1="180" y1="75" x2="${hx}" y2="${hy}" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"/>
           <circle cx="180" cy="75" r="4" fill="#ef4444"/>
           <text x="295" y="80" text-anchor="middle" font-size="13" font-weight="bold" fill="#475569">${is7 ? 'Dinner?' : 'Museum?'}</text>`,
          is7 ? 'Clock showing 7:00' : 'Clock showing 2:00'
        );
      }
      if (key === 'map_left') {
        return wrap(
          `<rect x="10" y="10" width="340" height="130" rx="14" fill="#f0fdf4"/>
           <path d="M180 135 L180 70 L60 70 M180 70 L300 70" stroke="#94a3b8" stroke-width="20" fill="none"/>
           <rect x="200" y="24" width="66" height="32" rx="6" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
           <text x="233" y="44" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e40af">BANK</text>
           <rect x="46" y="24" width="76" height="32" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
           <text x="84" y="44" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">POST 〒</text>
           <path d="M180 125 L180 75 L130 75" stroke="#ef4444" stroke-width="4" fill="none" stroke-dasharray="6,4"/>
           <polygon points="124,75 136,68 136,82" fill="#ef4444"/>`,
          'Street map illustration'
        );
      }
      if (key === 'tree_boy') {
        return wrap(
          `<rect x="10" y="10" width="340" height="130" rx="14" fill="#ecfeff"/>
           <rect x="10" y="112" width="340" height="28" rx="6" fill="#86efac"/>
           <rect x="148" y="68" width="20" height="52" fill="#92400e"/>
           <circle cx="158" cy="52" r="34" fill="#22c55e"/>
           <circle cx="195" cy="96" r="10" fill="#fde68a" stroke="#78350f" stroke-width="2"/>
           <rect x="186" y="106" width="18" height="16" rx="4" fill="#3b82f6"/>
           <rect x="206" y="104" width="14" height="12" rx="2" fill="#fff" stroke="#1e293b" stroke-width="1.5"/>
           <text x="275" y="66" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Park Scene</text>`,
          'Boy reading under a tree'
        );
      }
      if (key === 'rain_umb') {
        return wrap(
          `<rect x="10" y="10" width="340" height="130" rx="14" fill="#e2e8f0"/>
           <ellipse cx="140" cy="44" rx="44" ry="20" fill="#64748b"/>
           <ellipse cx="176" cy="48" rx="34" ry="18" fill="#64748b"/>
           <g stroke="#2563eb" stroke-width="2.5" stroke-linecap="round">
             <line x1="118" y1="72" x2="112" y2="92"/><line x1="145" y1="74" x2="139" y2="94"/>
             <line x1="172" y1="72" x2="166" y2="92"/><line x1="196" y1="74" x2="190" y2="94"/>
           </g>
           <path d="M235 96 A30 30 0 0 1 295 96 Z" fill="#ef4444"/>
           <line x1="265" y1="96" x2="265" y2="126" stroke="#1e293b" stroke-width="3"/>`,
          'Rain and umbrella'
        );
      }
      if (key === 'apples') {
        return wrap(
          `<rect x="10" y="10" width="340" height="130" rx="14" fill="#fff7ed"/>
           <circle cx="95" cy="82" r="22" fill="#ef4444"/><circle cx="145" cy="82" r="22" fill="#ef4444"/><circle cx="195" cy="82" r="22" fill="#ef4444"/>
           <rect x="236" y="42" width="96" height="66" rx="8" fill="#fff" stroke="#f59e0b" stroke-width="2.5"/>
           <text x="284" y="66" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">1: 200 yen</text>
           <text x="284" y="90" text-anchor="middle" font-size="12" font-weight="bold" fill="#dc2626">3: 500 yen!</text>`,
          'Apple shop price tag'
        );
      }
      if (key === 'bags') {
        return wrap(
          `<rect x="10" y="10" width="340" height="130" rx="14" fill="#f8fafc"/>
           <rect x="44" y="54" width="54" height="58" rx="8" fill="#1e293b"/>
           <text x="71" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#334155">Black</text>
           <rect x="136" y="54" width="54" height="58" rx="8" fill="#2563eb"/>
           <text x="163" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#1d4ed8">Blue</text>
           <rect x="228" y="24" width="66" height="96" rx="4" fill="#fde68a" stroke="#b45309" stroke-width="2.5"/>
           <circle cx="240" cy="74" r="4" fill="#78350f"/>
           <text x="261" y="134" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">DOOR</text>`,
          'Bags next to the door'
        );
      }
      if (key === 'lib_close' || key === 'train_board') {
        const isLib = key === 'lib_close';
        return wrap(
          `<rect x="24" y="18" width="312" height="114" rx="12" fill="#1e293b"/>
           <text x="180" y="52" text-anchor="middle" font-size="14" font-weight="bold" fill="#38bdf8">${isLib ? 'SCHOOL LIBRARY NOTICE' : 'KYOTO TRAIN SCHEDULE'}</text>
           <text x="180" y="84" text-anchor="middle" font-size="16" font-weight="bold" fill="#fef08a">${isLib ? 'Close Early: 3:30 p.m.' : '10:15 / 10:30 / 10:40 / 11:00'}</text>
           <text x="180" y="112" text-anchor="middle" font-size="11" fill="#cbd5e1">${isLib ? 'Listen carefully for the reason!' : 'Platform 2'}</text>`,
          isLib ? 'Library notice board' : 'Train schedule board'
        );
      }
      if (key === 'scarf') {
        return wrap(
          `<rect x="10" y="10" width="340" height="130" rx="14" fill="#fdf2f8"/>
           <rect x="75" y="42" width="70" height="68" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="2"/>
           <rect x="92" y="56" width="36" height="40" rx="4" fill="#2563eb"/>
           <rect x="104" y="72" width="12" height="32" rx="3" fill="#60a5fa"/>
           <text x="110" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#1d4ed8">Blue Scarf</text>
           <rect x="210" y="42" width="70" height="68" rx="10" fill="#fff" stroke="#cbd5e1" stroke-width="2"/>
           <circle cx="245" cy="76" r="18" fill="#f59e0b"/>
           <text x="245" y="128" text-anchor="middle" font-size="11" font-weight="bold" fill="#92400e">Watch</text>`,
          'Birthday gift ideas'
        );
      }
      if (key === 'recycle_bins') {
        return wrap(
          `<rect x="10" y="10" width="340" height="130" rx="14" fill="#f0fdf4"/>
           <rect x="70" y="44" width="84" height="78" rx="8" fill="#3b82f6"/>
           <text x="112" y="80" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff">BLUE</text>
           <text x="112" y="100" text-anchor="middle" font-size="10" fill="#dbeafe">Bottles &amp; Cans</text>
           <rect x="206" y="44" width="84" height="78" rx="8" fill="#22c55e"/>
           <text x="248" y="80" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff">GREEN</text>
           <text x="248" y="100" text-anchor="middle" font-size="10" fill="#dcfce7">Paper</text>`,
          'Blue and green recycle bins'
        );
      }
      if (key === 'interview_garden') {
        return wrap(
          `<rect x="6" y="6" width="348" height="138" rx="14" fill="#ecfeff"/>
           <circle cx="314" cy="30" r="14" fill="#facc15"/>
           <rect x="6" y="104" width="348" height="40" rx="6" fill="#86efac"/>
           <!-- Garden bed with tomatoes & carrots -->
           <rect x="24" y="96" width="136" height="34" rx="8" fill="#92400e"/>
           <circle cx="52" cy="94" r="8" fill="#ef4444"/><circle cx="76" cy="92" r="8" fill="#ef4444"/>
           <polygon points="108,108 116,88 124,108" fill="#f97316"/><polygon points="132,108 140,88 148,108" fill="#f97316"/>
           <!-- Student watering -->
           <circle cx="186" cy="58" r="11" fill="#fde68a" stroke="#78350f" stroke-width="1.8"/>
           <rect x="176" y="70" width="20" height="30" rx="5" fill="#3b82f6"/>
           <rect x="150" y="76" width="18" height="12" rx="3" fill="#0ea5e9"/>
           <line x1="150" y1="82" x2="132" y2="92" stroke="#38bdf8" stroke-width="3" stroke-dasharray="3,2"/>
           <!-- Table & Baskets UNDER table -->
           <rect x="236" y="72" width="94" height="10" rx="3" fill="#b45309"/>
           <line x1="244" y1="82" x2="244" y2="122" stroke="#78350f" stroke-width="4"/>
           <line x1="322" y1="82" x2="322" y2="122" stroke="#78350f" stroke-width="4"/>
           <rect x="256" y="102" width="24" height="18" rx="4" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>
           <rect x="286" y="102" width="24" height="18" rx="4" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>
           <text x="283" y="64" text-anchor="middle" font-size="10" font-weight="bold" fill="#475569">Table &amp; Baskets</text>`,
          'School garden interview card illustration'
        );
      }
      return '';
    }

    function ekWeakMap() {
      const ks = kmState();
      if (!ks.eikenWeak) ks.eikenWeak = {};
      return ks.eikenWeak;
    }
    function ekPassedMap() {
      const ks = kmState();
      if (!ks.eikenPassed) ks.eikenPassed = {};
      return ks.eikenPassed;
    }

    function p564CountActiveWeak(grade) {
      try {
        const res = p308BuildWeakRevengeQueue(String(grade || app.ekGrade || '3'));
        return res && typeof res.totalWeak === 'number' ? res.totalWeak : 0;
      } catch (_) {
        const wm = ekWeakMap();
        return Object.values(wm).filter(v => v > 0).length;
      }
    }
    function p564CountAllGradesActiveWeak() {
      return ['5', '4', '3'].reduce((acc, g) => acc + p564CountActiveWeak(g), 0);
    }

    function p641BuildGlobalWeakQueue(preferGrade) {
      const wm = ekWeakMap();
      const revFixed = p261GetRevengeFixedTodayMap();
      const weakIds = new Set(Object.entries(wm).filter(([id, c]) => c > 0 && !revFixed[id]).map(([id]) => id));
      const pref = String(preferGrade || app.ekGrade || '3');
      const order = [pref, ...['5', '4', '3'].filter(g => g !== pref)];
      const seen = new Set();
      const all = [];
      let gradeCount = 0;
      const pushIfWeak = (item, part, g) => {
        if (!item || !item.id || seen.has(item.id) || !weakIds.has(item.id)) return;
        seen.add(item.id);
        all.push({ ...item, _part: part, _grade: g });
        if (g === pref) gradeCount++;
      };
      order.forEach(g => {
        const d = app.EIKEN_EXAM_DATA && app.EIKEN_EXAM_DATA[g];
        if (!d) return;
        (d.vocab || []).forEach(x => pushIfWeak(x, 'vocab', g));
        (d.order || []).forEach(x => pushIfWeak(x, 'order', g));
        (d.listening || []).forEach(x => pushIfWeak(x, 'listening', g));
        (d.reading || []).forEach(p => (p.questions || []).forEach(q => {
          pushIfWeak({ ...q, passageId: p.id, passageTitle: p.title, passage: p.passage }, 'reading', g);
        }));
      });
      const queue = all.slice(0, 15);
      const gradeInQueue = queue.filter(x => x._grade === pref).length;
      return { queue, totalAll: all.length, gradeCount, gradeInQueue };
    }
    function p641FormatWeakBtnLabel(gLbl, info) {
      const n = info.queue.length;
      if (n <= 0) return `🔥 ${gLbl} 苦手リベンジ（0問）`;
      if (info.gradeInQueue === n) return `🔥 ${gLbl} 苦手リベンジ（${n}問）`;
      return `🔥 苦手リベンジ（${n}問・うち${gLbl} ${info.gradeInQueue}問）`;
    }

    function updateEikenHomeBadge() {
      const tg = String(kmState().targetGrade || app.ekGrade || '3');
      const gradeCnt = p564CountActiveWeak(tg);
      const allCnt = p564CountAllGradesActiveWeak();
      const gInfo = p641BuildGlobalWeakQueue(tg);
      const gLbl = ekGradeLabel(tg);
      const b1 = $('ekHomeWeakBadge');
      const b2 = $('btnOpenEikenWeak');
      if (b1) b1.textContent = gradeCnt > 0 ? `🔥 ${gLbl}苦手 ${gradeCnt}問` : (allCnt > 0 ? `🔥 全級苦手 ${allCnt}問` : '全5パート完備');
      if (b2) {
        b2.hidden = gInfo.queue.length === 0;
        b2.textContent = p641FormatWeakBtnLabel(gLbl, gInfo);
      }
    }

    function ekGradeLabel(g) {
      const map = { '5': '5級', '4': '4級', '3': '3級', '2p': '準2級', '2': '2級', '1p': '準1級', '1': '1級' };
      return map[g] || `${g}級`;
    }

    function renderEikenMenuBase() {
      if (typeof window !== 'undefined' && typeof window.eigoFlowHideToast === 'function') window.eigoFlowHideToast();
      $('ekMenuWrap').hidden = false;
      $('ekStageWrap').hidden = true;
      $('ekResultWrap').hidden = true;
      if (!app.EIKEN_EXAM_DATA[app.ekGrade]) app.ekGrade = '5';
      document.querySelectorAll('[data-ek-grade]').forEach(b => {
        b.classList.toggle('active', b.dataset.ekGrade === app.ekGrade);
      });
      const d = app.EIKEN_EXAM_DATA[app.ekGrade];
      const gLbl = ekGradeLabel(app.ekGrade);
      const pm = ekPassedMap();
      const wm = ekWeakMap();
      const gInfoMenu = p641BuildGlobalWeakQueue(app.ekGrade);
      const btnW = $('btnEkWeakDrill');
      btnW.hidden = gInfoMenu.queue.length === 0;
      btnW.textContent = p641FormatWeakBtnLabel(gLbl, gInfoMenu);

      const hasWI = Array.isArray(d.writing) && d.writing.length > 0;
      const mwfMenu = window.EigoFlowMockWritingFlow;
      const menuReading = (mwfMenu && typeof mwfMenu.filterOutMockReserved === 'function')
        ? mwfMenu.filterOutMockReserved(app.ekGrade, 'reading', d.reading || [], app.EIKEN_EXAM_DATA)
        : (d.reading || []);
      const menuReadingQ = menuReading.reduce((a, p) => a + ((p.questions && p.questions.length) || 0), 0);
      const parts = [
        (() => {
          const mv = (mwfMenu && typeof mwfMenu.filterOutMockReserved === 'function')
            ? mwfMenu.filterOutMockReserved(app.ekGrade, 'vocab', d.vocab || [], app.EIKEN_EXAM_DATA)
            : (d.vocab || []);
          return { key: 'vocab', title: '① 短文・会話4択', desc: `1回10問（収録${(d.vocab || []).length}問・練習${mv.length}問）｜短文・会話`, fn: () => startEikenPart('vocab', null, { batchSize: 10 }) };
        })(),
        (() => {
          const mo = (mwfMenu && typeof mwfMenu.filterOutMockReserved === 'function')
            ? mwfMenu.filterOutMockReserved(app.ekGrade, 'order', d.order || [], app.EIKEN_EXAM_DATA)
            : (d.order || []);
          return { key: 'order', title: '② 語順整序（並び替え）', desc: `1回10問（収録${(d.order || []).length}問・練習${mo.length}問）｜語句並替`, fn: () => startEikenPart('order', null, { batchSize: 10 }) };
        })(),
        { key: 'reading', title: '③ 長文読解', desc: `掲示・メール・長文 練習${menuReading.length}題（${menuReadingQ}問）`, fn: () => startEikenPart('reading') },
        (() => {
          const menuLis = (mwfMenu && typeof mwfMenu.filterOutMockReserved === 'function')
            ? mwfMenu.filterOutMockReserved(app.ekGrade, 'listening', d.listening || [], app.EIKEN_EXAM_DATA)
            : (d.listening || []);
          const estMin = Math.max(5, Math.round(menuLis.length * 0.4));
          return { key: 'listening', title: '④ リスニングQ&A', desc: `音声で質問に回答 練習${menuLis.length}問（約${estMin}分）`, fn: () => startEikenPart('listening') };
        })(),
        hasWI
          ? { key: 'writing_interview', title: `⑤ ${gLbl} 英作文＆二次面接`, desc: `意見論述・Eメール自動採点(${d.writing.length}題)＋面接`, fn: () => app.startEikenWritingInterview(app.ekGrade) }
          : { key: 'speaking', title: `⑤ ${gLbl} 英語即答トレーニング`, desc: `質問に英語で答える練習 ${(d.speaking || []).length}問`, fn: () => app.startEikenSpeaking(app.ekGrade) }
      ];

      const grid = $('ekPartGrid');
      grid.replaceChildren();
      parts.forEach(p => {
        const passed = !!pm[`${app.ekGrade}_${p.key}`];
        const unitTokens = String(p.desc || '').split(/([（(][^）)]*[）)]|約?\d+(?:問|題|分|枚|語))/).filter(Boolean);
        const descSpan = el('span', null, ...unitTokens.map(tok => (/^(?:[（(][^）)]*[）)]|約?\d+(?:問|題|分|枚|語))$/.test(tok) ? el('span', { class: 'nw-unit' }, tok) : tok)));
        const btn = el('button', {
          type: 'button',
          class: 'eiken-part-btn' + (passed ? ' passed' : ''),
          onclick: () => { sfx.tap(); p.fn(); }
        },
          el('strong', null, (passed ? '💯 ' : '') + p.title),
          descSpan
        );
        grid.appendChild(btn);
      });

      // Official-Duration Full Mock Exam Card
      const ks = kmState();
      if (!ks.mockBest) ks.mockBest = {};
      const minsMap = { '5': 25, '4': 35, '3': 50, '2p': 65, '2': 75, '1p': 90, '1': 100 };
      const best = ks.mockBest[app.ekGrade];
      const mc = $('ekMockCard');
      const pausedMock = (window._p242PausedMock && window._p242PausedMock.grade === app.ekGrade && Array.isArray(window._p242PausedMock.queue) && window._p242PausedMock.queue.length > 0)
        ? window._p242PausedMock : null;
      const isRo780 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
      const resumeBanner = pausedMock ? el('div', { id: 'ekMockResumeBanner', class: 'p242-mock-resume-banner' },
        el('div', null,
          el('strong', null, isRo780
            ? `⏸ 中断中の模試（問${(pausedMock.idx || 0) + 1}/${pausedMock.queue.length}・残り ${fmtMmSs(pausedMock.remainSec || 0)}・確認モードのため非保存）`
            : `⏸ 途中保存中の模試があります（問${(pausedMock.idx || 0) + 1}/${pausedMock.queue.length}・残り ${fmtMmSs(pausedMock.remainSec || 0)}）`),
          el('div', { class: 'sub', style: 'font-size:0.76rem;' }, isRo780
            ? 'この画面内だけで続きから確認できます（確認モードのため記録・苦手リストへは保存されません）。'
            : '続きからそのまま再開できます。解答済みのミスは苦手リストへ記録済みです。')
        ),
        el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;' },
          el('button', {
            type: 'button', class: 'btn primary sm',
            onclick: () => { sfx.tap(); if (typeof window._p242ResumePausedMock === 'function') window._p242ResumePausedMock(); }
          }, '▶ 途中から再開'),
          el('button', {
            type: 'button', class: 'btn soft sm',
            onclick: () => { sfx.tap(); window._p242PausedMock = null; app.renderEikenMenu(); }
          }, '破棄')
        )
      ) : null;
      mc.replaceChildren(
        resumeBanner,
        el('div', null,
          el('strong', { style: 'font-size:0.98rem;' }, `⏱ 英検${gLbl} 通し模擬試験（制限時間 ${minsMap[app.ekGrade] || 50}分・全24問）`),
          el('div', { class: 'p242-mock-role' }, '💡 まずはこれ：短時間で全パートの流れをつかむコンパクト模試（全24問）'),
          el('div', { class: 'sub', style: 'font-size:0.8rem;' },
            `短文4択(8)＋語順整序(4)＋長文読解(6)＋リスニング(6)を本番同様に一気通し！${isRo780 ? '（確認モードのため結果やミスは保存されません）' : '間違えた問題は自動で苦手リストへ蓄積されます。'}` +
            (best ? ` ｜ 自己ベスト：${best.score}点（${best.score >= 60 ? '合格圏' : '挑戦中'}）` : ''))
        ),
        el('button', {
          type: 'button', class: 'btn primary',
          onclick: () => { sfx.tap(); window._p242PausedMock = null; startEikenMock(app.ekGrade); }
        }, `⏱ ${minsMap[app.ekGrade]}分 通し模擬試験を開始`),
        el('div', { class: 'p242-mock-note' }, isRo780
          ? '※ 確認モードのため模試の進行・ミスは保存されません（この画面内でのみ中断・再開を確認できます）。'
          : '※ 模試中に戻ると確認ダイアログが開き、途中保存・再開ができます。解答済みのミスは苦手リストへ記録されます。')
      );
    }

    function startEikenMock(grade) {
      stopEikenTimer();
      const d = app.EIKEN_EXAM_DATA[grade];
      const wm = ekWeakMap();
      const sm = kmState().eikenSolved;
      const pick = (arr, n, partName) => {
        const mapped = arr.map(x => ({ ...x, _part: partName }));
        // Priority: 1) Weak items -> 2) Never-solved items -> 3) Least-solved items
        mapped.sort((a, b) => {
          const wDiff = (wm[b.id] || 0) - (wm[a.id] || 0);
          if (wDiff !== 0) return wDiff;
          const sDiff = (sm[a.id] || 0) - (sm[b.id] || 0);
          if (sDiff !== 0) return sDiff;
          return Math.random() - 0.5;
        });
        return mapped.slice(0, n);
      };
      // Prioritize passages with weak or unsolved questions so all 6 passages rotate without waste!
      const rankedPassages = d.reading.slice().sort((a, b) => {
        const wA = a.questions.reduce((s, q) => s + (wm[q.id] || 0), 0);
        const wB = b.questions.reduce((s, q) => s + (wm[q.id] || 0), 0);
        if (wB !== wA) return wB - wA;
        const sA = a.questions.reduce((s, q) => s + (sm[q.id] || 0), 0);
        const sB = b.questions.reduce((s, q) => s + (sm[q.id] || 0), 0);
        if (sA !== sB) return sA - sB;
        return Math.random() - 0.5;
      });
      const readingPick = [];
      rankedPassages.slice(0, 3).forEach(p => p.questions.forEach(q => readingPick.push({ ...q, passageTitle: p.title, passage: p.passage, _part: 'reading' })));
      const queue = [
        ...pick(d.vocab, 8, 'vocab'),
        ...pick(d.order, 4, 'order'),
        ...readingPick,
        ...pick(d.listening, 6, 'listening')
      ];
      const minsMap = { '5': 25, '4': 35, '3': 50 };
      const totalSec = (minsMap[grade] || 25) * 60;

      app.EK = {
        kind: 'mock',
        grade,
        partKey: 'mock',
        title: `⏱ 英検${grade}級 通し模擬試験`,
        queue, idx: 0, ok: 0, ng: 0, missed: [], answered: false,
        partStats: { vocab: { ok: 0, tot: 0 }, order: { ok: 0, tot: 0 }, reading: { ok: 0, tot: 0 }, writing: { ok: 0, tot: 0, pts: 0, maxPts: 0 }, listening: { ok: 0, tot: 0 } },
        remainSec: totalSec,
        totalSec
      };
      openEikenStage();
      const tb = $('ekTimerBadge');
      if (tb) {
        tb.hidden = false;
        tb.textContent = `⏱ 残り ${fmtMmSs(app.EK.remainSec)}`;
        tb.classList.remove('urgent');
      }
      app.ekTimerId = setInterval(() => {
        if (!app.EK || app.EK.kind !== 'mock') { stopEikenTimer(); return; }
        app.EK.remainSec--;
        if (tb) {
          tb.textContent = `⏱ 残り ${fmtMmSs(app.EK.remainSec)}`;
          tb.classList.toggle('urgent', app.EK.remainSec <= 180);
        }
        if (app.EK.remainSec <= 0) {
          stopEikenTimer();
          // Log remaining unanswered questions to weak list so nothing is wasted!
          const wmNow = ekWeakMap();
          for (let k = app.EK.idx; k < app.EK.queue.length; k++) {
            if (k === app.EK.idx && app.EK.answered) continue;
            const remItem = app.EK.queue[k];
            app.EK.ng++;
            app.EK.missed.push(remItem);
            if (app.EK.partStats[remItem._part]) app.EK.partStats[remItem._part].tot++;
            wmNow[remItem.id] = (wmNow[remItem.id] || 0) + 1;
          }
          saveData();
          updateEikenHomeBadge();
          toast('時間切れ！未解答分も含めて採点＆苦手リストへ登録しました');
          app.finishEikenSession();
        }
      }, 1000);
    }

    function p261GetRevengeFixedTodayMap() {
      try {
        const ks = kmState();
        const dt = new Date(); const today = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
        if (ks && ks.revengeFixedToday && ks.revengeFixedToday.date === today && ks.revengeFixedToday.ids) {
          return ks.revengeFixedToday.ids;
        }
      } catch (_) {}
      return {};
    }

    function startEikenPart(partKey, weakIdsOverride, opts) {
      const d = app.EIKEN_EXAM_DATA[app.ekGrade];
      const wm = ekWeakMap();
      const batchSize = (opts && Number(opts.batchSize) > 0) ? Number(opts.batchSize) : 0;
      let queue = [];
      const mwf = window.EigoFlowMockWritingFlow;
      const epc = window.EigoFlowExamPhase;
      const ksCur = kmState();
      const rawExamDateCur = (app.DATA && app.DATA.settings && (app.DATA.settings.g3ExamDate || app.DATA.settings.examDate)) || '2027-01-15';
      const examDateCur = (window.EigoFlowExamDate && typeof window.EigoFlowExamDate.normalizeExamDateStr === 'function') ? window.EigoFlowExamDate.normalizeExamDateStr(rawExamDateCur) : rawExamDateCur;
      const excludeReserved = !weakIdsOverride && !(opts && opts.includeMockReserved) && mwf && typeof mwf.filterOutMockReserved === 'function';
      if (partKey === 'vocab' || partKey === 'order' || partKey === 'listening') {
        let srcList = excludeReserved ? mwf.filterOutMockReserved(app.ekGrade, partKey, d[partKey] || [], app.EIKEN_EXAM_DATA) : (d[partKey] || []);
        if (!weakIdsOverride && epc && typeof epc.filterQueueForFinalReview === 'function') {
          srcList = epc.filterQueueForFinalReview(srcList, ksCur, null, examDateCur);
        }
        if (!weakIdsOverride && window.EigoFlowCoreModals && typeof window.EigoFlowCoreModals.filterPracticeDuplicates === 'function') {
          srcList = window.EigoFlowCoreModals.filterPracticeDuplicates(srcList);
        }
        queue = srcList.map(x => ({ ...x, _part: partKey }));
      } else if (partKey === 'reading') {
        const smR = ksCur.eikenSolved || {};
        const targetPid = (opts && opts.targetPassageId) ? String(opts.targetPassageId) : "";
        let rawPassages = (excludeReserved && !targetPid) ? mwf.filterOutMockReserved(app.ekGrade, 'reading', d.reading || [], app.EIKEN_EXAM_DATA) : (d.reading || []);
        if (!weakIdsOverride && !targetPid && epc && typeof epc.filterQueueForFinalReview === 'function') {
          rawPassages = epc.filterQueueForFinalReview(rawPassages, ksCur, null, examDateCur);
        }
        const passages = rawPassages.slice().sort((a, b) => {
          if (targetPid) { if (a.id === targetPid && b.id !== targetPid) return -1; if (b.id === targetPid && a.id !== targetPid) return 1; }
          const wA = (a.questions || []).reduce((s, q) => s + (wm[q.id] || 0), 0);
          const wB = (b.questions || []).reduce((s, q) => s + (wm[q.id] || 0), 0);
          if (wB !== wA) return wB - wA;
          const uA = (a.questions || []).filter(q => !(smR[q.id] > 0)).length;
          const uB = (b.questions || []).filter(q => !(smR[q.id] > 0)).length;
          return uB - uA;
        });
        if (!weakIdsOverride && passages.length > 0 && window.EigoFlowReadingSlashFlow && typeof window.EigoFlowReadingSlashFlow.buildSinglePassageFiveStepQueue === 'function') {
          // Phase 402 (#664): 1 reading sheet = strictly 1 passage (~5 questions: comprehension + vocab/grammar + slash)
          queue = window.EigoFlowReadingSlashFlow.buildSinglePassageFiveStepQueue(
            passages[0],
            window.EIGO_FLOW_READING_VOCAB_BRIDGE,
            d.reading || []
          );
        } else {
          passages.forEach(p => {
            (p.questions || []).forEach(q => {
              queue.push({ ...q, passageId: p.id, passageTitle: p.title, passage: p.passage, _part: 'reading' });
            });
          });
        }
      }
      if (weakIdsOverride) {
        queue = queue.filter(x => weakIdsOverride.includes(x.id));
      } else if (partKey !== 'reading') {
        const sm = kmState().eikenSolved || {};
        const slowM = kmState().slowMasterMap || {};
        const fMap105 = kmState().fsrsMap || {};
        const F105 = window.EigoFlowFSRS;
        const now105 = Date.now();
        const isBuried105 = (it) => {
          if (!F105 || !it || !it.id) return 0;
          const c = fMap105['ek:' + it.id];
          return (c && c.siblingKey && F105.isSiblingBuriedToday(fMap105, c.siblingKey, 'ek:' + it.id, now105)) ? 1 : 0;
        };
        queue.sort((a, b) => {
          const wDiff = (wm[b.id] || 0) - (wm[a.id] || 0);
          if (wDiff !== 0) return wDiff;
          const bDiff = isBuried105(a) - isBuried105(b);
          if (bDiff !== 0) return bDiff;
          const aUn = !(sm[a.id] > 0) ? 1 : 0;
          const bUn = !(sm[b.id] > 0) ? 1 : 0;
          if (bUn !== aUn) return bUn - aUn;
          const aSl = slowM[a.id] ? 1 : 0;
          const bSl = slowM[b.id] ? 1 : 0;
          if (bSl !== aSl) return bSl - aSl;
          return (sm[a.id] || 0) - (sm[b.id] || 0);
        });
      }
      // #319: Exclude items already fixed via instant revenge today from same-day new sheets
      if (!weakIdsOverride) {
        const revFixedMap = p261GetRevengeFixedTodayMap();
        const nonRev = queue.filter(x => !(x && x.id && revFixedMap[x.id]));
        if (nonRev.length > 0) queue = nonRev;
      }
      // Deduplicate by question ID so a single session never repeats the same item
      const seenQIds = new Set();
      queue = queue.filter(x => {
        if (!x || !x.id) return true;
        if (seenQIds.has(x.id)) return false;
        seenQIds.add(x.id);
        return true;
      });
      const totalBeforeBatch = queue.length;
      // Ensure A/B dialogue questions appear within first 3 questions of vocab practice
      if (partKey === 'vocab' && !weakIdsOverride && queue.length >= 3) {
        const isDlg = x => !!(x && /^(?:A|B)\s*:/m.test(String(x.q || '')));
        if (!queue.slice(0, 3).some(isDlg)) {
          const dlgIdx = queue.findIndex(isDlg);
          if (dlgIdx >= 3) {
            const [dlgItem] = queue.splice(dlgIdx, 1);
            queue.splice(1, 0, dlgItem);
          }
        }
      }
      if (opts && opts.focusId) {
        const fIdx = queue.findIndex(x => x && x.id === opts.focusId);
        if (fIdx > 0) { const [fIt] = queue.splice(fIdx, 1); queue.unshift(fIt); }
      }
      if (batchSize > 0 && queue.length > batchSize) {
        queue = queue.slice(0, batchSize);
      }
      if (!queue.length) { toast('対象の問題がありません'); return; }

      const names = { vocab: '① 短文・会話4択', order: '② 語順整序', reading: '③ 長文読解', listening: '④ リスニングQ&A' };
      const batchTag = batchSize > 0
        ? (partKey === 'reading'
            ? (queue.length < totalBeforeBatch ? `（今回${queue.length}問・長文セット全${totalBeforeBatch}問から抜粋）` : `（全${queue.length}問）`)
            : `（今回${queue.length}問 / 練習${totalBeforeBatch}問）`)
        : '';
      const ekObj = {
        kind: weakIdsOverride ? 'weak' : 'part',
        grade: app.ekGrade,
        partKey,
        title: (opts && opts.entryTitle) ? opts.entryTitle : (weakIdsOverride ? `🔥 英検${app.ekGrade}級 苦手リベンジ（${queue.length}問）` : `英検${app.ekGrade}級 ${names[partKey] || '苦手リベンジ'}${batchTag}`),
        queue, idx: 0, ok: 0, ng: 0, idkCount: 0, missed: [], answered: false, weakBefore: weakIdsOverride ? countGradeEikenWeak(ekWeakMap(), app.ekGrade) : null
      };
      // Restore mid-session progress if user exited to menu and re-entered
      if (!weakIdsOverride && !batchSize) {
        try {
          const rawRes = localStorage.getItem('eigo_flow_ek_part_resume_v1');
          if (rawRes) {
            const snap = JSON.parse(rawRes);
            if (snap && snap.grade === app.ekGrade && snap.partKey === partKey && Array.isArray(snap.queueIds) && snap.idx > 0 && snap.idx < queue.length) {
              const byId = new Map(queue.map(q => [q.id, q]));
              const restoredQ = snap.queueIds.map(id => byId.get(id)).filter(Boolean);
              if (restoredQ.length === snap.queueIds.length && snap.idx < restoredQ.length) {
                ekObj.queue = restoredQ;
                ekObj.idx = snap.idx;
                ekObj.ok = Number(snap.ok) || 0;
                ekObj.ng = Number(snap.ng) || 0;
                ekObj.idkCount = Number(snap.idkCount) || 0;
                ekObj.missed = (Array.isArray(snap.missedIds) ? snap.missedIds.map(id => byId.get(id)).filter(Boolean) : []);
                ekObj._p310MissDetails = Array.isArray(snap.missDetails) ? snap.missDetails.slice() : [];
                ekObj._p259Resumed = true;
              }
            }
          }
        } catch (_) {}
      }
      app.EK = ekObj;
      openEikenStage();
    }

    // Deep-link restore for the "ChatGPTに解説を聞く" return link
    // (#ekq=<grade>.vocab.<itemId>.<idx>.<total>.<chosenIdx>, built by
    // js/ask-chatgpt.js). Restores the same question at the same position
    // in a fresh set of the same size, already answered with the explain
    // box shown, WITHOUT recording anything (no recordEikenAnswer /
    // saveData), so returning never double-counts learning records.
    // The other questions in the set are same-part fillers; the original
    // set order and ok/ng totals are not reproduced.
    window.EigoFlowEkDeepLink = {
      restore: function (spec) {
        try {
          const s = spec || {};
          const grade = String(s.grade || '');
          const part = String(s.part || '');
          const id = String(s.id || '');
          if (part !== 'vocab' || !app.EIKEN_EXAM_DATA[grade]) return false;
          const bank = app.EIKEN_EXAM_DATA[grade][part] || [];
          const target = bank.find(x => x && x.id === id);
          if (!target || !Array.isArray(target.opts)) return false;
          let total = Math.floor(Number(s.total) || 0);
          if (!(total >= 1)) total = 10;
          total = Math.min(total, bank.length);
          let idx = Math.floor(Number(s.idx) || 0);
          if (idx < 0 || idx >= total) idx = 0;
          const queue = [];
          for (const x of bank) {
            if (queue.length >= total) break;
            if (x.id !== id) queue.push({ ...x, _part: part });
          }
          queue.splice(idx, 0, { ...target, _part: part });
          if (queue.length > total) queue.length = total;
          const chosenIdx = Math.floor(Number(s.chosenIdx));
          const chosenText = (chosenIdx >= 0 && chosenIdx < target.opts.length)
            ? String(target.opts[chosenIdx]) : '';
          const correctText = String(target.opts[target.ans] || '');
          const isOk = !!chosenText && chosenText === correctText;
          app.ekGrade = grade;
          app.EK = {
            kind: 'part', grade, partKey: part,
            title: `英検${grade}級 ① 短文・会話4択（${total}問セット）`,
            queue, idx, ok: isOk ? 1 : 0, ng: isOk ? 0 : 1,
            missed: [], answered: false, _p90Shuffled: true
          };
          showView('viewEiken');
          openEikenStage();
          app.EK.answered = true;
          document.querySelectorAll('#ekPlayBody .ek-choice').forEach(btn => {
            const label = String(btn.textContent || '').replace(/^\s*\d+\.\s*/, '').trim();
            if (label === correctText) btn.classList.add('ok');
            else if (chosenText && label === chosenText) btn.classList.add('ng');
            btn.disabled = true;
          });
          const ex = $('ekExplainBox');
          ex.hidden = false;
          ex.replaceChildren(
            el('div', { style: 'font-weight:800;margin-bottom:4px;color:' + (isOk ? 'var(--ok)' : 'var(--danger)') + ';' }, isOk ? '⭕ 正解！' : '❌ おしい！'),
            el('div', null, target.exp || '')
          );
          $('ekOkCnt').textContent = String(app.EK.ok);
          $('ekNgCnt').textContent = String(app.EK.ng);
          const nextBtn = $('btnEkNext');
          nextBtn.hidden = false;
          if ($('ekNextStickyBar')) $('ekNextStickyBar').hidden = false;
          nextBtn.textContent = idx + 1 < queue.length ? '次の問題へ →' : '結果を見る →';
          return true;
        } catch (_) {
          return false;
        }
      }
    };

    function startEikenGlobalWeakDrill() {
      const info = p641BuildGlobalWeakQueue(app.ekGrade);
      if (!info.queue.length) { toast('いま本番形式の苦手問題はありません！'); return; }
      const gLbl = ekGradeLabel(app.ekGrade);
      const drillTitle = info.gradeInQueue === info.queue.length
        ? `🔥 ${gLbl} 苦手リベンジ`
        : `🔥 苦手リベンジ（うち${gLbl} ${info.gradeInQueue}問）`;
      app.EK = {
        kind: 'global_weak', grade: app.ekGrade, partKey: 'mixed',
        title: drillTitle,
        queue: info.queue, idx: 0, ok: 0, ng: 0, missed: [], answered: false
      };
      showView('viewEiken');
      openEikenStage();
    }

    function p68StartMasteryGapScan(grade) {
      const g = String(grade || '3');
      const d = app.EIKEN_EXAM_DATA[g] || {};
      const ks = kmState();
      const sm = ks.eikenSolved || {};
      const wm = ekWeakMap();
      const seen = new Set();
      const weakItems = [];
      const unsolvedItems = [];
      const pushCandidate = (item, part) => {
        if (!item || !item.id || seen.has(item.id)) return;
        seen.add(item.id);
        const entry = { ...item, _part: part };
        if (wm[item.id] > 0) weakItems.push(entry);
        else if (!(sm[item.id] > 0)) unsolvedItems.push(entry);
      };
      (d.vocab || []).forEach(x => pushCandidate(x, 'vocab'));
      (d.order || []).forEach(x => pushCandidate(x, 'order'));
      (d.reading || []).forEach(p => (p.questions || []).forEach(q => {
        pushCandidate({ ...q, passageTitle: p.title, passage: p.passage }, 'reading');
      }));
      (d.listening || []).forEach(x => pushCandidate(x, 'listening'));

      const combined = [...weakItems, ...unsolvedItems];
      const totalRem = combined.length;
      if (totalRem === 0) {
        if (typeof p67LaunchConfetti === 'function') p67LaunchConfetti();
        sfx.ok();
        toast(`💯 英検${g}級は全問完全理解済み！抜け漏れゼロ達成です！`);
        return;
      }
      const batch = combined.slice(0, 12);
      app.EK = {
        kind: 'gap_scan',
        grade: g,
        partKey: 'mixed',
        title: `🎯 英検${g}級 抜け漏れゼロ・スキャン（残${totalRem}問 → ${batch.length}問）`,
        queue: batch,
        idx: 0,
        ok: 0,
        ng: 0,
        missed: [],
        answered: false
      };
      app.ekGrade = g;
      showView('viewEiken');
      openEikenStage();
    }

    function p90ShuffleChoiceItem(item) {
      if (!item || !Array.isArray(item.opts) || item.opts.length < 2) return item;
      if (typeof item.ans !== 'number' || item.ans < 0 || item.ans >= item.opts.length) return item;
      if (item._part && item._part !== 'vocab' && item._part !== 'reading' && item._part !== 'listening') return item;
      if (window.EigoFlowPlacement && typeof window.EigoFlowPlacement.shuffleChoiceItem === 'function') {
        return window.EigoFlowPlacement.shuffleChoiceItem(item);
      }
      const refGuard = /all of the above|none of the above|both \d|1と2|すべて|上記/i;
      if (item.opts.some(o => refGuard.test(String(o || '')))) return { ...item, opts: item.opts.slice() };
      const indexed = item.opts.map((text, idx) => ({ text, isAns: idx === item.ans }));
      for (let i = indexed.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
      }
      const newAns = indexed.findIndex(x => x.isAns);
      return { ...item, opts: indexed.map(x => x.text), ans: newAns >= 0 ? newAns : item.ans };
    }
    function p90ShuffleChoiceQueue(queue) {
      if (!Array.isArray(queue)) return queue;
      return queue.map(it => p90ShuffleChoiceItem(it));
    }
    window.p90ShuffleChoiceItem = p90ShuffleChoiceItem;

    function p98GetStdTimeMs(part) {
      if (part === 'vocab' || part === 'careless') return 12000;
      if (part === 'order' || part === 'listening') return 20000;
      if (part === 'reading') return 45000;
      return 20000;
    }

    function p102YouGlishUrl(phrase) {
      const q = String(phrase || '').trim().replace(/[^a-zA-Z0-9'\s-]/g, ' ').replace(/\s+/g, ' ').trim();
      return 'https://youglish.com/pronounce/' + encodeURIComponent(q || 'hello') + '/english/us';
    }

    function p102DetectConnectedSpeech(sentence) {
      const raw = String(sentence || '').trim();
      const lower = raw.toLowerCase();
      const tokens = raw.split(/\s+/).filter(Boolean);
      const links = [];
      const linkedParts = [];
      for (let i = 0; i < tokens.length; i++) {
        const cur = tokens[i];
        const next = tokens[i + 1];
        linkedParts.push(cur);
        if (next) {
          const cClean = cur.toLowerCase().replace(/[^a-z']/g, '');
          const nClean = next.toLowerCase().replace(/[^a-z']/g, '');
          const noPunctEnd = !/[,.;:!?]$/.test(cur);
          if (noPunctEnd && cClean.length >= 2 && nClean.length >= 1 &&
              /[bcdfghjklmnpqrstvwxz]e?$/.test(cClean) && !/^(the|to|be|he|she|we|me)$/.test(cClean) &&
              /^[aeiou]/.test(nClean)) {
            links.push(cClean + ' ‿ ' + nClean);
            linkedParts.push('‿');
          } else {
            linkedParts.push(' ');
          }
        }
      }
      const redRules = [
        [/\bwant to\b/i, 'want to（ワナ寄り：tを弱くつなぐ）'],
        [/\bgoing to\b/i, 'going to（ガナ寄り：gを軽く）'],
        [/\bhave to\b/i, 'have to（ハフタ：vがfっぽく）'],
        [/\bhas to\b/i, 'has to（ハスタ：sが澄む）'],
        [/\bused to\b/i, 'used to（ユーストゥ：dを弱く）'],
        [/\bcould you\b/i, 'could you（クッジュ：d+y融合）'],
        [/\bwould you\b/i, 'would you（ウッジュ：d+y融合）'],
        [/\bdid you\b/i, 'did you（ディジュ：d+y融合）'],
        [/\bdon't you\b/i, "don't you（ドンチュ：t+y融合）"],
        [/\ba lot of\b/i, 'a lot of（アララヴ：tが軽く連結）'],
        [/\bkind of\b/i, 'kind of（カインダ：dとof連結）'],
        [/\bout of\b/i, 'out of（アウラヴ：tが軽いラ行寄り）'],
        [/\bgood morning\b/i, 'good morning（グッモーニン：dを止める）'],
        [/\blast year\b/i, 'last year（ラスチヤー：t+y融合）'],
        [/\bnext year\b/i, 'next year（ネクスチヤー：t+y融合）'],
        [/\bdid not\b|\bdidn't\b/i, "didn't（語尾のtを強く弾かず止める）"]
      ];
      const reductions = redRules.filter(([re]) => re.test(lower)).map(([, tip]) => tip);
      const flapSet = new Set(['water','better','letter','little','city','party','pretty','thirty','forty','started','visited','meeting','eating','writing','waiting','saturday','bottle','computer','beautiful','hospital','getting','sitting','putting']);
      const flaps = [...new Set(normalizeWords(raw).filter(w => flapSet.has(w)))];
      return { links: [...new Set(links)], reductions, flaps, linkedText: linkedParts.join('') };
    }

    function p102OpenPronLabModal(sentences, initialIdx, title) {
      const aux = global.EigoFlowEikenAux && global.EigoFlowEikenAux.create(app, { p102YouGlishUrl, p102DetectConnectedSpeech });
      return aux ? aux.p102OpenPronLabModal(sentences, initialIdx, title) : undefined;
    }

    function p101CalcReadLimitSec(wordCount, grade) {
      const targetWpm = String(grade) === '5' ? 70 : (String(grade) === '4' ? 85 : 100);
      const limitSec = Math.max(10, Math.ceil((Math.max(1, wordCount) / targetWpm) * 60));
      return { targetWpm, limitSec };
    }

    function p101StopOverlap() {
      window._p101RunId = (window._p101RunId || 0) + 1;
      if (window._p101Timer) { clearTimeout(window._p101Timer); window._p101Timer = null; }
      stopSpeech();
    }

    function p101PlayOverlapSequence(sentences, onStep) {
      if (!HAS_TTS || !soundAllowed()) return false;
      const list = (sentences || []).map(cleanEn).filter(Boolean);
      if (!list.length) return false;
      p101StopOverlap();
      const myId = window._p101RunId;
      const voice = pickEnVoice();
      const rate = SPEEDS[app.DATA.settings.speedIdx] || 1.0;

      const speakParts = (text, volume, onDone) => {
        if (window._p101RunId !== myId) return;
        const parts = buildProsodyParts(text, rate, 1.0);
        if (!parts.length) { onDone(); return; }
        parts.forEach((p, pi) => {
          const u = new SpeechSynthesisUtterance(p.text);
          u.lang = voice ? voice.lang : 'en-US';
          if (voice) u.voice = voice;
          u.rate = p.rate;
          u.pitch = p.pitch;
          u.volume = volume;
          if (pi === parts.length - 1) {
            u.onend = () => { if (window._p101RunId === myId) onDone(); };
            u.onerror = () => { if (window._p101RunId === myId) onDone(); };
          }
          try { speechSynthesis.speak(u); } catch (_) { if (pi === parts.length - 1) onDone(); }
        });
      };

      const runIdx = (idx) => {
        if (window._p101RunId !== myId) return;
        if (idx >= list.length) {
          if (onStep) onStep({ idx: -1, phase: 'done', total: list.length });
          return;
        }
        if (onStep) onStep({ idx, phase: 'model', total: list.length });
        speakParts(list[idx], 1.0, () => {
          window._p101Timer = setTimeout(() => {
            if (window._p101RunId !== myId) return;
            if (onStep) onStep({ idx, phase: 'overlap', total: list.length });
            speakParts(list[idx], 0.35, () => {
              window._p101Timer = setTimeout(() => runIdx(idx + 1), 450);
            });
          }, 550);
        });
      };
      runIdx(0);
      return true;
    }

    function k13RecordReadingAction(passageId, actionKind, extra, storeKey) {
      if (!passageId) return null;
      const ksS = kmState();
      const key = storeKey || 'readingReadAloudDone';
      if (!ksS[key] || typeof ksS[key] !== 'object') ksS[key] = {};
      const prev = ksS[key][passageId] || {};
      const next = { ...prev, ...(extra || {}), at: Date.now() };
      if (actionKind === 'heard') {
        next.heard = true;
        next.audioCount = (Number(prev.audioCount) || 0) + 1;
        if (!(extra && extra.silent)) next.readAloudMaster = true;
      } else if (actionKind === 'overlapped') {
        next.heard = true;
        next.overlapped = true;
        if (!(extra && extra.silent)) next.readAloudMaster = true;
      } else if (actionKind === 'readAloud') {
        next.heard = true;
        if (!(extra && extra.silent)) next.readAloudMaster = true;
      } else if (actionKind === 'silentDone') {
        next.silentDone = true;
      }
      ksS[key][passageId] = next;
      saveData();
      return next;
    }

    function k13EvaluateReadingClear(rec, isSilent) {
      const r = rec || {};
      const step1 = !!(r.heard || r.overlapped || r.passed || (Number(r.audioCount) || 0) > 0 || (Number(r.practiceCount) || 0) > 0);
      const step2 = !!(r.overlapped || (Number(r.practiceCount) || 0) > 0);
      const step3 = !!(r.passed);
      const hasAudio = step1 || step2 || step3;
      if (isSilent) {
        return {
          isSilent: true,
          step1,
          step2,
          step3,
          hasAudio,
          canClear: true,
          masterStamped: !!(r.readAloudMaster || hasAudio),
          silentCompleted: true,
          badgeText: '📖 サイレント読了'
        };
      }
      return {
        isSilent: false,
        step1,
        step2,
        step3,
        hasAudio,
        canClear: hasAudio,
        masterStamped: hasAudio,
        silentCompleted: !!r.silentDone,
        badgeText: hasAudio ? '🏅 音読マスター印' : '🎧 要音読・音声再生（1回以上でマスター印）'
      };
    }
    window.k13EvaluateReadingClear = k13EvaluateReadingClear;

    function k13BuildStepBadgeRow(rec, isSilent) {
      const ev = k13EvaluateReadingClear(rec, isSilent);
      const stampCls = ev.isSilent ? 'silent' : (ev.masterStamped ? 'mastered' : 'pending');
      return el('div', { class: 'k13-step-bar' },
        el('span', { class: 'k13-step-pill' + (ev.step1 ? ' done' : '') }, `${ev.step1 ? '✅' : '⬜'} ① 聞く`),
        el('span', { style: 'color:#94a3b8;' }, '→'),
        el('span', { class: 'k13-step-pill' + (ev.step2 ? ' done' : '') }, `${ev.step2 ? '✅' : '⬜'} ② 重ねて言う`),
        el('span', { style: 'color:#94a3b8;' }, '→'),
        el('span', { class: 'k13-step-pill' + (ev.step3 ? ' done' : '') }, `${ev.step3 ? '✅' : '⬜'} ③ 音読確認`),
        el('span', { class: 'k13-master-stamp ' + stampCls }, ev.badgeText)
      );
    }


    const P513_BY_GRADE_KEY = 'eigo_flow_ek_part_resume_by_grade_v1';
    function p513ReadByGrade() {
      try {
        const raw = localStorage.getItem(P513_BY_GRADE_KEY);
        const obj = raw ? JSON.parse(raw) : {};
        return (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {};
      } catch (_) { return {}; }
    }
    function p513WriteByGrade(map) {
      try {
        const keys = Object.keys(map || {}).filter(k => map[k] && Array.isArray(map[k].queueIds) && map[k].idx > 0 && map[k].idx < map[k].queueIds.length);
        if (!keys.length) { localStorage.removeItem(P513_BY_GRADE_KEY); return null; }
        const clean = {};
        keys.forEach(k => { clean[k] = map[k]; });
        localStorage.setItem(P513_BY_GRADE_KEY, JSON.stringify(clean));
        keys.sort((a, b) => (Number(clean[b].savedAt) || 0) - (Number(clean[a].savedAt) || 0));
        return clean[keys[0]];
      } catch (_) { return null; }
    }
    function p259ClearPartResume(arg) {
      const force = arg === true;
      const ek = (!force && arg && typeof arg === 'object') ? arg : (!force && app.EK && typeof app.EK === 'object' && Array.isArray(app.EK.queue) ? app.EK : null);
      try {
        const raw = localStorage.getItem('eigo_flow_ek_part_resume_v1');
        const snap = raw ? JSON.parse(raw) : null;
        const byG = p513ReadByGrade();
        if (snap && snap.grade && !byG[String(snap.grade)]) byG[String(snap.grade)] = snap;
        if (ek) {
          const gKey = String(ek.grade || app.ekGrade || '');
          const gSnap = byG[gKey] || (snap && (!snap.grade || String(snap.grade) === gKey) ? snap : null);
          const same = gSnap && (!gSnap.grade || String(gSnap.grade) === gKey) && (!gSnap.partKey || String(gSnap.partKey) === String(ek.partKey || ''));
          if (!same && !ek._p259Resumed) {
            return;
          }
          if (gSnap) {
            global._p296ResumeClearedNote = `✅ ${gSnap.grade || ''}級の途中保存（${gSnap.title || '練習'}）は完了したため整理しました`;
            delete byG[gKey];
          }
          const nextTop = p513WriteByGrade(byG);
          if (nextTop) localStorage.setItem('eigo_flow_ek_part_resume_v1', JSON.stringify(nextTop));
          else localStorage.removeItem('eigo_flow_ek_part_resume_v1');
          return;
        }
        if (snap && snap.grade) {
          delete byG[String(snap.grade)];
          global._p296ResumeClearedNote = `🗑 ${snap.grade}級の途中保存（${snap.title || '練習'}）を破棄しました`;
        } else {
          Object.keys(byG).forEach(k => { delete byG[k]; });
        }
        const remTop = p513WriteByGrade(byG);
        if (remTop) localStorage.setItem('eigo_flow_ek_part_resume_v1', JSON.stringify(remTop));
        else localStorage.removeItem('eigo_flow_ek_part_resume_v1');
      } catch (_) {
        if (!ek) { try { localStorage.removeItem('eigo_flow_ek_part_resume_v1'); localStorage.removeItem(P513_BY_GRADE_KEY); } catch (__) {} }
      }
    };
    function p259SavePartResume() {
      if (window.__EIGO_FLOW_READONLY__) return;
      const ek = app.EK;
      if (!ek || ek.kind === 'mock' || ek.reviewMode || ek._p97InRevenge || !Array.isArray(ek.queue) || !ek.queue.length) return;
      const doneIdx = ek.answered ? Math.min(ek.queue.length, ek.idx + 1) : ek.idx;
      if (doneIdx >= ek.queue.length) { p259ClearPartResume(ek); return; }
      if (doneIdx <= 0) return;
      const ansMap = (ek._p301AnsweredMap && typeof ek._p301AnsweredMap === 'object') ? ek._p301AnsweredMap : {};
      try {
        const prevRaw = localStorage.getItem('eigo_flow_ek_part_resume_v1');
        const prevSnap = prevRaw ? JSON.parse(prevRaw) : null;
        const byG = p513ReadByGrade();
        if (prevSnap && prevSnap.grade && !byG[String(prevSnap.grade)]) byG[String(prevSnap.grade)] = prevSnap;
        const queueIds = ek.queue.map(q => q && q.id).filter(Boolean);
        const savedRemaining = Math.max(1, queueIds.length - doneIdx);
        const payload = {
          kind: ek.kind || 'part', grade: ek.grade || app.ekGrade || '3', partKey: ek.partKey || 'vocab',
          title: ek.title || '', idx: doneIdx, savedRemaining, ok: ek.ok || 0, ng: ek.ng || 0,
          idkCount: ek.idkCount || 0, queueIds,
          missedIds: (ek.missed || []).map(q => q && q.id).filter(Boolean),
          missDetails: Array.isArray(ek._p310MissDetails) ? ek._p310MissDetails.slice() : [],
          elapsedList: Array.isArray(ek._p116ElapsedList) ? ek._p116ElapsedList.slice() : [],
          answeredIds: Object.keys(ansMap).filter(k => ansMap[k]),
          savedAt: Date.now()
        };
        byG[String(payload.grade)] = payload;
        p513WriteByGrade(byG);
        localStorage.setItem('eigo_flow_ek_part_resume_v1', JSON.stringify(payload));
      } catch (_) {}
    }
    function p261GetPartResumeSnapshot(targetGrade) {
      try {
        const tgKey = targetGrade ? String(targetGrade) : '';
        const byG = p513ReadByGrade();
        const raw = localStorage.getItem('eigo_flow_ek_part_resume_v1');
        const rawSnap = raw ? JSON.parse(raw) : null;
        const isValid = (s) => !!(s && Array.isArray(s.queueIds) && s.idx > 0 && s.idx < s.queueIds.length);
        if (tgKey) {
          if (isValid(byG[tgKey])) return byG[tgKey];
          if (isValid(rawSnap) && String(rawSnap.grade || '') === tgKey) return rawSnap;
          return null;
        }
        if (isValid(rawSnap)) return rawSnap;
        const valid = Object.keys(byG).map(k => byG[k]).filter(isValid);
        if (valid.length) {
          valid.sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0));
          return valid[0];
        }
      } catch (_) {}
      return null;
    }
    function p261ResumePartFromSnapshot() {
      const snap = p261GetPartResumeSnapshot();
      if (!snap) return false;
      const g = String(snap.grade || '3');
      const d = app.EIKEN_EXAM_DATA[g] || {};
      const byId = new Map();
      (d.vocab || []).forEach(x => x && x.id && byId.set(x.id, { ...x, _part: 'vocab' }));
      (d.order || []).forEach(x => x && x.id && byId.set(x.id, { ...x, _part: 'order' }));
      (d.listening || []).forEach(x => x && x.id && byId.set(x.id, { ...x, _part: 'listening' }));
      (d.reading || []).forEach(p => (p.questions || []).forEach(q => q && q.id && byId.set(q.id, { ...q, passageId: p.id, passageTitle: p.title, passage: p.passage, _part: 'reading' })));
      (d.carelessDrill || []).forEach(x => x && x.id && byId.set(x.id, { ...x, _part: 'vocab' }));
      const restoredQ = snap.queueIds.map(id => byId.get(id)).filter(Boolean);
      const ansMap301 = {};
      if (Array.isArray(snap.answeredIds)) snap.answeredIds.forEach(id => { if (id) ansMap301[id] = true; });
      for (let i = 0; i < Math.min(snap.idx || 0, restoredQ.length); i++) {
        if (restoredQ[i] && restoredQ[i].id) ansMap301[restoredQ[i].id] = true;
      }
      let resumeIdx = Number(snap.idx) || 0;
      while (resumeIdx < restoredQ.length && restoredQ[resumeIdx] && ansMap301[restoredQ[resumeIdx].id]) {
        resumeIdx++;
      }
      if (!restoredQ.length || resumeIdx >= restoredQ.length) { p259ClearPartResume(true); return false; }
      app.ekGrade = g;
      stopEikenTimer();
      app.EK = {
        kind: snap.kind || 'part', grade: g, partKey: snap.partKey || 'vocab',
        title: snap.title || `英検${g}級 練習`, queue: restoredQ,
        idx: resumeIdx, ok: Number(snap.ok) || 0, ng: Number(snap.ng) || 0,
        idkCount: Number(snap.idkCount) || 0,
        missed: (Array.isArray(snap.missedIds) ? snap.missedIds.map(id => byId.get(id)).filter(Boolean) : []),
        _p310MissDetails: Array.isArray(snap.missDetails) ? snap.missDetails.slice() : [],
        _p116ElapsedList: Array.isArray(snap.elapsedList) ? snap.elapsedList.slice() : [],
        answered: false, _p259Resumed: true, _p259Restored: true, _p301AnsweredMap: ansMap301
      };
      showView('viewEiken');
      openEikenStage();
      return true;
    };
    function p259RenderResumeBanner(body, reloadFn) {
      if (!app.EK || !app.EK._p259Resumed) return;
      body.appendChild(el('div', { class: 'between p259-resume-banner', style: 'margin-bottom:8px;padding:7px 10px;border-radius:10px;background:#ecfeff;border:1px solid #67e8f9;font-size:0.8rem;gap:8px;flex-wrap:wrap;' },
        el('strong', { style: 'color:#0e7490;' }, `🔄 前回の続きから再開（${app.EK.idx + 1}/${app.EK.queue.length}問・正解${app.EK.ok}・ミス${app.EK.ng}）`),
        el('button', {
          type: 'button', class: 'btn xs soft',
          onclick: () => {
            p259ClearPartResume(true);
            app.EK._p259Resumed = false;
            app.EK.idx = 0; app.EK.ok = 0; app.EK.ng = 0; app.EK.idkCount = 0; app.EK.missed = [];
            reloadFn();
          }
        }, '最初からやり直す')
      ));
    };
    function p308BuildWeakRevengeQueue(grade, opts) {
      const g = String(grade || app.ekGrade || '3');
      const dG = (app.EIKEN_EXAM_DATA && app.EIKEN_EXAM_DATA[g]) || {};
      const wmL = ekWeakMap();
      const revFixed = p261GetRevengeFixedTodayMap();
      const allG = [
        ...(dG.vocab || []).map(x => ({ ...x, _part: 'vocab' })),
        ...(dG.order || []).map(x => ({ ...x, _part: 'order' })),
        ...(dG.reading || []).flatMap(p => (p.questions || []).map(q => ({ ...q, passageId: p.id, passageTitle: p.title, passage: p.passage, _part: 'reading' }))),
        ...(g === '3' ? (dG.carelessDrill || []).map(x => ({ ...x, _part: 'vocab' })) : []),
        ...(dG.listening || []).map(x => ({ ...x, _part: 'listening' }))
      ];
      const matched = allG.filter(x => x && x.id && (wmL[x.id] || 0) > 0 && !revFixed[x.id]);
      const pacing = (typeof window.p117GetPacing === 'function') ? window.p117GetPacing(g) : null;
      const isRecovery = !!(pacing && pacing.mode === 'recovery');
      const cap = isRecovery ? Math.max(1, Number(pacing.batchSize) || 5) : 12;
      const lastIds = Array.isArray(global._p308LastRevengeIds) ? global._p308LastRevengeIds : [];
      const lastFirstId = String(global._p308LastRevengeFirstId || '');
      const lastSet = new Set(lastIds);
      const p468Spread = (arr) => {
        const byW = new Map();
        arr.forEach(x => { const w = wmL[x.id] || 0; if (!byW.has(w)) byW.set(w, []); byW.get(w).push(x); });
        const out = [];
        [...byW.keys()].sort((a, b) => b - a).forEach(w => {
          const buckets = new Map();
          byW.get(w).forEach(x => { const k = x._part || 'other'; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(x); });
          const lists = [...buckets.values()];
          let more = true;
          while (more) {
            more = false;
            lists.forEach(l => { if (l.length) { out.push(l.shift()); more = true; } });
          }
        });
        return out;
      };
      const fresh = p468Spread(matched.filter(x => !lastSet.has(x.id)));
      const recent = p468Spread(matched.filter(x => lastSet.has(x.id)));
      if (recent.length > 1 && lastFirstId && recent[0] && recent[0].id === lastFirstId) {
        recent.push(recent.shift());
      }
      const queue = [...fresh, ...recent].slice(0, cap);
      if (opts && opts.commit && queue.length > 0) {
        global._p308LastRevengeIds = queue.map(x => x.id);
        global._p308LastRevengeFirstId = queue[0].id;
      }
      return { queue, totalWeak: matched.length, totalWeakCount: matched.length, sheetCount: queue.length, cap, isRecovery };
    }
    function p259RenderResultActions(acts, score, p97AllFixed, isPerfect, pStatsBtn, gapRemCnt) {
      const ekPart504 = app.EK ? String(app.EK.partKey || '') : '';
      global._p482LastFinishedKind = app.EK ? app.EK.kind : '';
      if (ekPart504 === 'g3_careless') global._p482LastFinishedKind = 'weak';
      const resWrap483 = $('ekResultWrap');
      if (resWrap483 && resWrap483.querySelectorAll) {
        resWrap483.querySelectorAll('.p141-res-more, .p141-extra-actions').forEach(n => n.remove());
      }
      const nextWeakInfo = p308BuildWeakRevengeQueue(app.EK.grade);
      const nextSlot482 = ((Number(pStatsBtn && pStatsBtn.done) || 0) % 5 + 5) % 5;
      const nextIsRevenge = nextWeakInfo.totalWeak > 0 && global._p482LastFinishedKind !== 'weak' && (nextSlot482 === 2 || nextSlot482 === 4);
      const nextKindTag = nextIsRevenge ? `苦手リベンジ（${nextWeakInfo.sheetCount}問）` : '新規';
      const nextPrintLabel = pStatsBtn.completed
        ? `▶ 次のおすすめ（${pStatsBtn.nextNum}枚目・${nextKindTag}）`
        : `▶ 次のプリントへ進む（${pStatsBtn.nextNum}/${pStatsBtn.goal}枚目・${nextKindTag}）`;
      const preferRevengePrimary = (score < 60 && app.EK.missed.length > 0 && !p97AllFixed && !isPerfect && app.EK.kind !== 'gap_scan');
      const hasRemainingMisses614 = (app.EK.missed.length > 0 && !p97AllFixed && !isPerfect && app.EK.kind !== 'gap_scan');
      const nextPrintBtn = el('button', {
        type: 'button',
        class: (hasRemainingMisses614 ? 'btn soft' : 'btn primary') + ' p116-next-print-btn',
        'data-rec-badge': '★ おすすめ',
        style: 'width:100%;font-weight:900;padding:12px 14px;font-size:0.95rem;',
        onclick: () => { sfx.tap(); window.p116RunNextPrint(); }
      }, nextPrintLabel);
      const startRevenge = () => {
        const revQ = app.EK.missed.slice();
        const baseTitle527 = String(app.EK.title || '').replace(/^🔥\s*/, '').replace(/(?:（苦手リベンジ）)+/g, '').trim();
        app.EK = { ...app.EK, kind: 'weak', reviewMode: false, submitted: false, reviewLog: [], draftAnswers: {}, flags: {}, _p271PrintRecorded: false, _p271StartPrintNum: 0, _p97BaseTotal: revQ.length, _p97InRevenge: false, _p97FixedIds: {}, _p301AnsweredMap: {}, _p654NeedFix: false, _p116ElapsedList: [], title: `🔥 ${baseTitle527}（苦手リベンジ）`, queue: revQ, idx: 0, ok: 0, ng: 0, idkCount: 0, missed: [], answered: false };
        openEikenStage();
        if ($('ekPartBadge')) $('ekPartBadge').textContent = `🔁 即時100点リベンジ（${revQ.length}問）`;
      };
      if (preferRevengePrimary || hasRemainingMisses614) {
        acts.appendChild(el('button', {
          type: 'button', class: 'btn primary p614-revenge-primary-btn', style: 'width:100%;font-weight:900;padding:12px 14px;font-size:0.95rem;',
          onclick: startRevenge
        }, `🔥 ミスした${app.EK.missed.length}問だけリベンジする`));
        if (!preferRevengePrimary) {
          acts.appendChild(nextPrintBtn);
        }
      } else {
        acts.appendChild(nextPrintBtn);
        if (app.EK.kind === 'gap_scan' && gapRemCnt > 0 && typeof p68StartMasteryGapScan === 'function') {
          acts.appendChild(el('button', { type: 'button', class: 'btn primary', onclick: () => p68StartMasteryGapScan(app.EK.grade) }, `🎯 次の残り（${gapRemCnt}問）を続けて潰す`));
        }
        if (app.EK.missed.length > 0 && !p97AllFixed && !isPerfect) {
          acts.appendChild(el('button', { type: 'button', class: 'btn ' + (app.EK.kind === 'gap_scan' ? 'soft' : 'primary'), onclick: startRevenge }, `🔥 ミスした${app.EK.missed.length}問だけリベンジする`));
        }
      }
      acts.appendChild(el('button', { type: 'button', class: 'btn soft xs', onclick: app.renderEikenMenu }, '📝 別の形式をえらぶ'));
      const bd310 = $('ekResBreakdown');
      if (bd310 && typeof global._p310BuildMissReview === 'function') {
        const prev310 = bd310.querySelector && bd310.querySelector('.p310-miss-review-box');
        if (prev310) prev310.remove();
        const box310 = global._p310BuildMissReview(app.EK);
        if (box310) { bd310.hidden = false; bd310.appendChild(box310); }
      }
      if (acts && acts.parentNode) {
        const prevHomeRow = acts.parentNode.querySelector && acts.parentNode.querySelector('.p308-result-home-row');
        if (prevHomeRow && prevHomeRow.parentNode) prevHomeRow.parentNode.removeChild(prevHomeRow);
        const homeRow = el('div', { class: 'p308-result-home-row', style: 'margin-top:8px;display:flex;justify-content:center;' },
          el('button', {
            type: 'button',
            class: 'btn soft p308-result-home-btn',
            style: 'min-height:44px;min-width:140px;font-weight:800;font-size:0.86rem;',
            onclick: () => { sfx.tap(); showView('viewHome'); }
          }, '🏠 ホームへ')
        );
        if (acts.nextSibling) acts.parentNode.insertBefore(homeRow, acts.nextSibling);
        else acts.parentNode.appendChild(homeRow);
      }
    };

    function p271BuildSheetPrintSummary(pStats) {
      const done = Math.max(0, Number(pStats && pStats.done) || 0);
      const isRec = Number(pStats && pStats.goal) === 3;
      let goal = Math.max(1, Number(pStats && pStats.goal) || 5);
      let normalNote = '';
      try {
        const rev = (window.EigoFlowKumonPromotion && typeof window.EigoFlowKumonPromotion.computeExamReversePlan === 'function')
          ? window.EigoFlowKumonPromotion.computeExamReversePlan()
          : null;
        if (rev && rev.daysLeft > 0 && rev.dailyRecommendedPrints > 0) {
          if (isRec) normalNote = `（通常ペースなら${rev.dailyRecommendedPrints}枚目安）`;
          else goal = rev.dailyRecommendedPrints;
        }
      } catch (_) {}
      if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) {
        return el('div', { class: 'p271-sheet-print-note', style: 'font-size:0.76rem;font-weight:800;margin-top:4px;color:#0369a1;' }, '🔒 確認モードのため今日の枚数は記録されません');
      }
      const txt = done > goal
        ? `${isRec ? '🛟' : '📅'} 今日 ${done}枚（目標 ${goal}枚達成・このシートで+1枚）`
        : (isRec ? `🛟 今日 ${done}/${goal}枚（今日はかるめ目標・このシートで+1枚）` : `📅 今日 ${done}/${goal}枚（このシートで+1枚）`);
      return el('div', { class: 'p271-sheet-print-note', style: 'font-size:0.76rem;font-weight:800;margin-top:4px;color:#0f766e;' }, txt);
    }
    function p296ConsumeResumeClearedNote() {
      const m = global._p296ResumeClearedNote || '';
      global._p296ResumeClearedNote = '';
      return m;
    }
    function p296BuildHomePartResumeCard(partSnap261, cardClass, refreshFn, sfxRef) {
      if (!partSnap261) {
        const note = p296ConsumeResumeClearedNote();
        return note ? el('div', { class: 'p296-resume-cleared-note', style: 'padding:7px 10px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:0.78rem;color:#166534;font-weight:700;' }, note) : null;
      }
      if (global.EigoFlowHomeResumeFold && typeof global.EigoFlowHomeResumeFold.buildCard === 'function') {
        const remCount539 = (Number(partSnap261.savedRemaining) > 0)
          ? Number(partSnap261.savedRemaining)
          : Math.max(1, partSnap261.queueIds.length - partSnap261.idx);
        const remTxt = `あと${remCount539}問`;
        return global.EigoFlowHomeResumeFold.buildCard(el, partSnap261, remTxt, cardClass, p261ResumePartFromSnapshot, () => { p259ClearPartResume(true); if (refreshFn) refreshFn(); }, sfxRef);
      }
      return null;
    }
    global._p259 = { savePartResume: p259SavePartResume, clearPartResume: p259ClearPartResume, renderResumeBanner: p259RenderResumeBanner, renderResultActions: p259RenderResultActions, getResumeSnapshot: p261GetPartResumeSnapshot, resumeFromSnapshot: p261ResumePartFromSnapshot, getRevengeFixedTodayMap: p261GetRevengeFixedTodayMap, buildSheetPrintSummary: p271BuildSheetPrintSummary, consumeResumeClearedNote: p296ConsumeResumeClearedNote, buildHomePartResumeCard: p296BuildHomePartResumeCard, buildWeakRevengeQueue: p308BuildWeakRevengeQueue };
    return {
      stopEikenTimer,
      fmtMmSs,
      ekBuildSvgSceneBase,
      ekWeakMap,
      ekPassedMap,
      updateEikenHomeBadge,
      ekGradeLabel,
      renderEikenMenuBase,
      startEikenMock,
      startEikenPart,
      startEikenGlobalWeakDrill,
      p68StartMasteryGapScan,
      p90ShuffleChoiceItem,
      p90ShuffleChoiceQueue,
      p98GetStdTimeMs,
      p102YouGlishUrl,
      p102DetectConnectedSpeech,
      p102OpenPronLabModal,
      p101CalcReadLimitSec,
      p101StopOverlap,
      p101PlayOverlapSequence,
      k13RecordReadingAction,
      k13EvaluateReadingClear,
      k13BuildStepBadgeRow
    };
  }

  global.EigoFlowEikenCore = { create };
})(window);
