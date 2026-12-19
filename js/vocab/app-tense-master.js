// 役割: 時制・過去分詞マスター道場（タイムラインSVG・時制クイズ・過去分詞タイピング）のUIと進行を管理する
// 公開する関数: window.EigoFlowTenseMaster (create, TM_PP_LIST, openTenseMaster, bindTenseMasterEvents)
// 依存先: window.EIGO_FLOW_FLUENCY_DATA, window.EigoFlowApp
(function (global) {
  'use strict';

  var TM_PP_LIST = (global.EIGO_FLOW_FLUENCY_DATA && global.EIGO_FLOW_FLUENCY_DATA.TM_PP_LIST) || [];

  function create(app) {
    const {
      $, el, saveData, recordStudyActivity, sfx, stopSpeech,
      requestSpeak, showView, renderHome, kmRecordMistakeLog, kmState
    } = app;

    const TM_SCENES = (global.EIGO_FLOW_FLUENCY_DATA && global.EIGO_FLOW_FLUENCY_DATA.TM_SCENES) || {};
    const TM_QUIZ_BANK = (global.EIGO_FLOW_FLUENCY_DATA && global.EIGO_FLOW_FLUENCY_DATA.TM_QUIZ_BANK) || [];

    let tmCurScene = 'key';
    let tmCurTense = 'pres_perf';
    let tmQuizMode = 'perf';
    let tmQuizList = [];
    let tmQuizIdx = 0;
    let tmQuizAnswered = false;
    let tmPpIdx = 0;
    let tmPpTyped = '';
    let tmPpSolved = false;

    function tmBuildTimelineSvg(kind) {
      const baseAxis = `
        <line x1="36" y1="68" x2="604" y2="68" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
        <polygon points="604,62 618,68 604,74" fill="#94a3b8"/>
        <line x1="170" y1="58" x2="170" y2="78" stroke="#cbd5e1" stroke-width="2"/>
        <line x1="330" y1="58" x2="330" y2="78" stroke="#cbd5e1" stroke-width="2"/>
        <line x1="470" y1="50" x2="470" y2="86" stroke="#0f766e" stroke-width="3"/>
        <text x="170" y="102" text-anchor="middle" font-size="13" font-weight="700" fill="#64748b">さらに前(大過去)</text>
        <text x="330" y="102" text-anchor="middle" font-size="13" font-weight="700" fill="#64748b">過去の1点</text>
        <text x="470" y="104" text-anchor="middle" font-size="14" font-weight="900" fill="#0f766e">今 (NOW)</text>
        <text x="572" y="102" text-anchor="middle" font-size="13" font-weight="700" fill="#64748b">未来</text>
      `;
      let overlay = '';
      if (kind === 'repeat') {
        overlay = `
          <circle cx="380" cy="68" r="8" fill="#146357" opacity="0.55"/>
          <circle cx="425" cy="68" r="8" fill="#146357" opacity="0.75"/>
          <circle cx="470" cy="68" r="10" fill="#146357"/>
          <circle cx="515" cy="68" r="8" fill="#146357" opacity="0.75"/>
          <circle cx="560" cy="68" r="8" fill="#146357" opacity="0.55"/>
          <text x="470" y="34" text-anchor="middle" font-size="14" font-weight="900" fill="#146357">いつも・くり返される事実</text>
        `;
      } else if (kind === 'now_prog') {
        overlay = `
          <circle cx="470" cy="68" r="18" fill="#0ea5e9" opacity="0.22"/>
          <circle cx="470" cy="68" r="10" fill="#0284c7"/>
          <text x="470" y="34" text-anchor="middle" font-size="14" font-weight="900" fill="#0284c7">まさに今、動作の途中！</text>
        `;
      } else if (kind === 'past_dot') {
        overlay = `
          <circle cx="330" cy="68" r="12" fill="#2563eb"/>
          <line x1="395" y1="54" x2="415" y2="82" stroke="#ef4444" stroke-width="3"/>
          <line x1="415" y1="54" x2="395" y2="82" stroke="#ef4444" stroke-width="3"/>
          <text x="330" y="34" text-anchor="middle" font-size="14" font-weight="900" fill="#2563eb">過去の1点だけ（今とは切れている）</text>
        `;
      } else if (kind === 'future_dot') {
        overlay = `
          <path d="M 476 58 Q 525 32 566 58" fill="none" stroke="#0d9488" stroke-width="4" stroke-dasharray="6,4"/>
          <circle cx="572" cy="68" r="11" fill="#0d9488"/>
          <text x="530" y="30" text-anchor="middle" font-size="14" font-weight="900" fill="#0d9488">これから先の未来へ</text>
        `;
      } else if (kind === 'pres_perf') {
        overlay = `
          <circle cx="330" cy="68" r="9" fill="#7c3aed"/>
          <line x1="338" y1="68" x2="454" y2="68" stroke="#7c3aed" stroke-width="8" stroke-linecap="round"/>
          <polygon points="452,58 470,68 452,78" fill="#7c3aed"/>
          <circle cx="470" cy="68" r="11" fill="#7c3aed" opacity="0.25"/>
          <text x="400" y="34" text-anchor="middle" font-size="15" font-weight="900" fill="#6d28d9">過去 → 「今」につながる矢印！</text>
        `;
      } else if (kind === 'pres_perf_prog') {
        overlay = `
          <path d="M 330 68 Q 348 52 366 68 T 402 68 T 438 68 T 466 68" fill="none" stroke="#7c3aed" stroke-width="5" stroke-linecap="round"/>
          <circle cx="470" cy="68" r="10" fill="#7c3aed"/>
          <text x="400" y="34" text-anchor="middle" font-size="14" font-weight="900" fill="#6d28d9">過去から「今」もずっと動作中！</text>
        `;
      } else if (kind === 'past_perf') {
        overlay = `
          <circle cx="170" cy="68" r="9" fill="#d97706"/>
          <line x1="178" y1="68" x2="314" y2="68" stroke="#d97706" stroke-width="8" stroke-linecap="round"/>
          <polygon points="312,58 330,68 312,78" fill="#d97706"/>
          <circle cx="330" cy="68" r="11" fill="#d97706" opacity="0.25"/>
          <text x="250" y="34" text-anchor="middle" font-size="15" font-weight="900" fill="#b45309">さらに前 → 「過去の1点」への矢印！</text>
        `;
      }
      return baseAxis + overlay;
    }

    function updateTmProgBadge() {
      const ks = kmState();
      if (!ks.tenseQuizDone) ks.tenseQuizDone = {};
      const cnt = Object.keys(ks.tenseQuizDone).length;
      if ($('tmProgBadge')) $('tmProgBadge').textContent = `⏱️ 時制マスター ${cnt}/${TM_QUIZ_BANK.length}`;
    }

    const TM_GRADE_META = {
      pres: { grade: '5級', rank: 5 },
      pres_prog: { grade: '5級', rank: 5 },
      past: { grade: '4級', rank: 4 },
      future: { grade: '4級', rank: 4 },
      pres_perf: { grade: '3級', rank: 3 },
      pres_perf_prog: { grade: '3級応用', rank: 3 },
      past_perf: { grade: '準2級', rank: 2 }
    };

    function getTmTargetGrade() {
      const ks = typeof kmState === 'function' ? kmState() : {};
      const g = String((ks && ks.targetGrade) || '5');
      return (g === '5' || g === '4' || g === '3') ? g : '5';
    }

    const TM_GRADE_TENSES = {
      '5': ['pres', 'pres_prog'],
      '4': ['past', 'future'],
      '3': ['pres_perf', 'past']
    };
    const TM_TENSE_NAME = {
      pres: '現在形', pres_prog: '現在進行形', past: '過去形',
      future: '未来', pres_perf: '現在完了', pres_perf_prog: '現在完了進行形', past_perf: '過去完了'
    };

    function getTmGradeSequence(grade) {
      return TM_GRADE_TENSES[grade] || TM_GRADE_TENSES['5'];
    }

    function getDefaultTenseForGrade(grade) {
      return getTmGradeSequence(grade)[0];
    }

    function renderTmTimeline() {
      const tg = getTmTargetGrade();
      const tgRank = Number(tg) || 5;
      const seq = getTmGradeSequence(tg);
      const data = (TM_SCENES[tmCurScene] || TM_SCENES.key)[tmCurTense] || TM_SCENES.key.pres;
      document.querySelectorAll('[data-tm-scene]').forEach(b => b.classList.toggle('active', b.dataset.tmScene === tmCurScene));
      document.querySelectorAll('[data-tm-tense]').forEach(b => {
        const key = b.dataset.tmTense;
        const meta = TM_GRADE_META[key];
        b.classList.toggle('active', key === tmCurTense);
        if (meta) {
          if (!b.dataset.baseLabel) b.dataset.baseLabel = String(b.textContent || '').trim();
          const outOfScope = meta.rank < tgRank;
          b.textContent = `${b.dataset.baseLabel} [${meta.grade}]`;
          b.dataset.tmGrade = meta.grade;
          b.hidden = outOfScope;
          if (b.style) b.style.opacity = outOfScope ? '0.68' : '1';
        }
      });
      const wizBtn = $('btnTmWizardNext');
      if (wizBtn) {
        const seqIdx = seq.indexOf(tmCurTense);
        if (seqIdx >= 0 && seqIdx + 1 < seq.length) {
          const nextKey = seq[seqIdx + 1];
          wizBtn.textContent = `分かった！次は「${TM_TENSE_NAME[nextKey] || nextKey}」を見る →`;
        } else {
          wizBtn.textContent = '分かった！使い分けクイズへ進む →';
        }
      }
      const host = $('tmTabTimeline');
      if (host && typeof document !== 'undefined' && typeof document.createElement === 'function') {
        let guide = $('tmGradeGuide');
        if (!guide) {
          guide = document.createElement('div');
          guide.id = 'tmGradeGuide';
          guide.style.cssText = 'margin:0 0 8px;padding:7px 10px;border-radius:9px;background:#eef2ff;border:1px solid #c7d2fe;font-size:0.78rem;font-weight:800;color:#3730a3;';
          if (typeof host.prepend === 'function') host.prepend(guide);
        }
        const scopeHint = tg === '5'
          ? 'まずは5級範囲の「現在形・現在進行形」から！3級・準2級は後回しでOK'
          : (tg === '4'
            ? 'まずは4級範囲（現在形〜過去形・未来）を固めよう！3級以降は後回しでOK'
            : '3級は「現在完了」が最重要ポイント！');
        guide.textContent = `🎯 今の目標：${tg}級（${scopeHint}）`;
      }
      if ($('tmTimelineSvg')) $('tmTimelineSvg').innerHTML = tmBuildTimelineSvg(data.svg);
      if ($('tmCardLabel')) $('tmCardLabel').textContent = data.label;
      if ($('tmEnLine')) $('tmEnLine').innerHTML = data.en;
      if ($('tmJaLine')) $('tmJaLine').textContent = data.ja;
      if ($('tmPointBox')) $('tmPointBox').textContent = '💡 ' + data.point;
    }

    function startTmQuiz(mode) {
      tmQuizMode = mode || 'perf';
      if ($('btnTmFilterPerf')) $('btnTmFilterPerf').classList.toggle('primary', tmQuizMode === 'perf');
      if ($('btnTmFilterAll')) $('btnTmFilterAll').classList.toggle('primary', tmQuizMode === 'all');
      tmQuizList = tmQuizMode === 'perf' ? TM_QUIZ_BANK.filter(q => q.perf) : TM_QUIZ_BANK.slice();
      tmQuizIdx = 0;
      renderTmQuizItem();
    }

    function tmExplainWrongChoice(q, opt) {
      const o = String(opt || '').toLowerCase().trim();
      const c = String(q.opts[q.ans] || '').toLowerCase().trim();
      if (o === 'have gone' || o === 'has gone') return '「have/has gone to 〜」は『行ってしまって今ここにいない』という意味になるため、「行ったことがある（経験）」には使えません。';
      if (o === 'have been' || o === 'has been') return '「have/has been to 〜」は『行ったことがある（経験）』という意味なので、「行ってしまって今ここにいない」場面には合いません。';
      if (o === 'already' && c === 'yet') return 'already は肯定文で「すでに」を表す語です。疑問文・否定文の文末で「もう／まだ」と言うときは yet を使います。';
      if (o === 'for' && c === 'since') return 'for は「3年間」などの『期間の長さ』に使います。2022 のような『始まりの点』には since を選びます。';
      if (o === 'since' && c === 'for') return 'since は「去年から」などの『始まりの点』に使います。期間の長さには for を選びます。';
      if (o.startsWith('had ') || o === 'had' || o === 'had not') return '「had ＋ 過去分詞（過去完了）」は『過去のある時点よりさらに前』を表す形です。この文の基準点は過去ではないため合いません。';
      if (o.startsWith('have ') || o.startsWith('has ') || o === 'have' || o === 'has' || o === 'have not') {
        if (/yesterday|last |ago|when/i.test(q.full)) return 'yesterday / ago / last 〜 / When のような「明確な過去の1点」を表す語と現在完了（have/has）は一緒に使えません。';
        return '現在完了（have/has）は「過去から今へのつながり」を表す形です。この文の時制（基準点）とズレています。';
      }
      if (/^(did|was|were|went|visited|knew|lost|rained|cooked|talked|played|got|did not)$/.test(o)) {
        return '過去形は「過去の1点だけ（今とは切れている）」を表す形です。この文では過去から今へのつながり・進行・大過去など別の時制が必要です。';
      }
      if (/^(visit|know|lose|get|gets|plays|talks|lives|do|do not|is|are|leaves)$/.test(o)) {
        return '現在形は「いつもの習慣・変わらない事実」を表す形なので、この文の時間（過去・進行中・完了など）には合いません。';
      }
      if (/^(is |am |are ).*ing$/.test(o) || o === 'is getting' || o === 'is raining' || o === 'is living' || o === 'is leaving') {
        return '現在進行形は「まさに今この瞬間の動作」を表す形なので、習慣・過去・完了の場面には合いません。';
      }
      if (o.startsWith('will ')) return 'will は「これから先の未来」を表す形なので、この文の時間には合いません。';
      return `「${opt}」はこの文が表す時間（${q.tag}）のルールと合いません。下の正解ポイントを確認しよう！`;
    }

    function renderTmQuizItem() {
      if (!tmQuizList.length) startTmQuiz('perf');
      const q = tmQuizList[tmQuizIdx % tmQuizList.length];
      tmQuizAnswered = false;
      $('tmQuizCount').textContent = `${(tmQuizIdx % tmQuizList.length) + 1} / ${tmQuizList.length}`;
      $('tmQuizTag').textContent = q.tag;
      $('tmQuizJa').textContent = q.ja;
      $('tmQuizEn').textContent = q.en;
      $('tmQuizExp').hidden = true;
      $('btnTmQuizNext').hidden = true;
      $('btnTmQuizSpeak').hidden = true;
      const optsEl = $('tmQuizOpts');
      optsEl.replaceChildren();
      q.opts.forEach((opt, idx) => {
        const b = el('button', { type: 'button', class: 'tm-opt-btn' }, opt);
        b.addEventListener('click', () => {
          if (tmQuizAnswered) return;
          tmQuizAnswered = true;
          const ok = idx === q.ans;
          b.classList.add(ok ? 'ok' : 'ng');
          if (!ok && optsEl.children[q.ans]) optsEl.children[q.ans].classList.add('ok');
          if (ok) {
            sfx.ok();
            const ks = kmState();
            if (!ks.tenseQuizDone) ks.tenseQuizDone = {};
            ks.tenseQuizDone[q.id] = true;
            recordStudyActivity(q.full.length, 0);
            saveData();
            updateTmProgBadge();
          } else {
            sfx.nudge();
            try {
              if (typeof kmRecordMistakeLog === 'function') {
                kmRecordMistakeLog({
                  mode: 'tense_quiz',
                  unitId: q.id,
                  grade: '3',
                  ja: q.ja,
                  target: q.full,
                  userAns: opt,
                  analysis: { kind: 'major', label: `時制クイズ（${q.tag}）` }
                });
                saveData();
              }
            } catch (_) {}
          }
          $('tmQuizEn').textContent = q.full;
          $('tmQuizExp').hidden = false;
          const correctOpt = q.opts[q.ans];
          if (ok) {
            $('tmQuizExp').innerHTML = `<div style="color:var(--ok);font-weight:900;margin-bottom:4px;">🎉 正解！「${correctOpt}」</div><div>${q.exp}</div>`;
          } else {
            const whyWrong = tmExplainWrongChoice(q, opt);
            $('tmQuizExp').innerHTML =
              `<div style="color:var(--ok);font-weight:900;margin-bottom:3px;">⭕ 正解は「${correctOpt}」</div>` +
              `<div style="margin-bottom:8px;">${q.exp}</div>` +
              `<div style="color:var(--ng);font-weight:900;margin-bottom:4px;">❌「${opt}」が間違いの理由</div>` +
              `<div>${whyWrong}</div>`;
          }
          $('btnTmQuizNext').hidden = false;
          $('btnTmQuizSpeak').hidden = false;
          requestSpeak(q.full, 0.9);
          setTimeout(() => {
            try { $('btnTmQuizNext').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
          }, 60);
        });
        optsEl.appendChild(b);
      });
    }

    function renderTmPpItem() {
      const row = TM_PP_LIST[tmPpIdx % TM_PP_LIST.length];
      const [base, past, pp, ja] = row;
      tmPpTyped = '';
      tmPpSolved = false;
      $('tmPpProg').textContent = `${(tmPpIdx % TM_PP_LIST.length) + 1} / ${TM_PP_LIST.length}`;
      $('tmPpJa').textContent = ja;
      $('tmPpBase').textContent = base;
      $('tmPpPast').textContent = past;
      $('tmPpInputBox').textContent = '_'.repeat(pp.length);
      $('tmPpLenInfo').textContent = `${pp.length}文字の過去分詞`;
      $('tmPpFeedback').textContent = '';
      if ($('btnTmPpEnter')) {
        $('btnTmPpEnter').textContent = '✔ 答え合わせ';
        $('btnTmPpEnter').classList.remove('ready-next');
      }
    }

    function updateTmPpBox() {
      const pp = TM_PP_LIST[tmPpIdx % TM_PP_LIST.length][2];
      const padded = tmPpTyped + '_'.repeat(Math.max(0, pp.length - tmPpTyped.length));
      $('tmPpInputBox').textContent = padded;
    }

    function switchTmTab(tab) {
      document.querySelectorAll('[data-tm-tab]').forEach(b => {
        const on = b.dataset.tmTab === tab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
      document.querySelectorAll('[data-tm-step]').forEach(s => {
        s.classList.toggle('active', s.dataset && s.dataset.tmStep === tab);
      });
      $('tmTabTimeline').hidden = tab !== 'timeline';
      $('tmTabQuiz').hidden = tab !== 'quiz';
      $('tmTabPp').hidden = tab !== 'pp';
      if (tab === 'timeline') renderTmTimeline();
      if (tab === 'quiz' && !tmQuizList.length) startTmQuiz('perf');
      if (tab === 'pp') renderTmPpItem();
    }

    function renderTmGrammarUnitList() {
      const view = $('viewTenseMaster');
      if (!view || typeof document === 'undefined') return null;
      const shell = (view.querySelector && view.querySelector('.tm-shell')) || view;
      const g = String(getTmTargetGrade() || '5');
      const allUnits = (typeof window !== 'undefined' && Array.isArray(window.EIGO_FLOW_STUDY_UNITS))
        ? window.EIGO_FLOW_STUDY_UNITS
        : ((typeof globalThis !== 'undefined' && Array.isArray(globalThis.EIGO_FLOW_STUDY_UNITS)) ? globalThis.EIGO_FLOW_STUDY_UNITS : []);
      const units = allUnits.filter(u => u && String(u.grade) === g);
      if (!units.length) return null;

      let det = document.getElementById('p131GrammarUnitList');
      if (!det) {
        det = document.createElement('details');
        det.id = 'p131GrammarUnitList';
        det.className = 'p131-grammar-unit-list card';
        det.style.cssText = 'margin:8px 0 10px;padding:10px 12px;border-radius:12px;background:#f8fafc;border:1.5px solid #cbd5e1;';
        const tabs = shell.querySelector && shell.querySelector('.tm-tabs');
        if (tabs && tabs.parentNode === shell) shell.insertBefore(det, tabs);
        else shell.appendChild(det);
      }
      det.innerHTML = '';
      const ks = (typeof kmState === 'function') ? (kmState() || {}) : {};
      const passedMap = (ks.passed && typeof ks.passed === 'object') ? ks.passed : {};
      let doneUnits = 0;
      let nextUnitId = '';
      const meta = units.map(u => {
        const stNames = ['words', 'idioms', 'grammar', 'unit_test'];
        let stDone = 0;
        for (let st = 1; st <= 4; st++) { if (passedMap[u.id + '_' + stNames[st - 1]] || passedMap[u.id + '_' + st]) stDone++; }
        const isDone = stDone >= 4;
        if (isDone) doneUnits++;
        else if (!nextUnitId) nextUnitId = u.id;
        return { u, stDone, isDone };
      });

      const sum = document.createElement('summary');
      sum.style.cssText = 'cursor:pointer;font-size:0.86rem;font-weight:900;color:#0f172a;list-style:none;';
      sum.textContent = `📖 英検${g}級 文法単元一覧（${doneUnits}/${units.length}単元クリア・各単元へ入る）`;
      det.appendChild(sum);

      const listWrap = document.createElement('div');
      listWrap.style.cssText = 'margin-top:8px;display:flex;flex-direction:column;gap:6px;';
      meta.forEach(({ u, stDone, isDone }) => {
        const isNext = u.id === nextUnitId;
        const badge = isDone ? '✅ 定着' : (stDone > 0 ? `📝 出題済 ${stDone}/4` : '未挑戦');
        const row = document.createElement('div');
        row.className = 'p131-grammar-unit-row';
        row.style.cssText = `display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:10px;background:${isNext ? '#eff6ff' : '#ffffff'};border:1px solid ${isNext ? '#93c5fd' : '#e2e8f0'};`;
        const lbl = document.createElement('div');
        lbl.style.cssText = 'min-width:0;flex:1;font-size:0.8rem;font-weight:800;color:#1e293b;line-height:1.4;';
        lbl.textContent = `${isNext ? '★ 次はこれ｜' : ''}${u.title}（${badge}）`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn xs soft p131-open-unit-btn';
        if (btn.dataset) btn.dataset.unitId = u.id;
        btn.style.cssText = 'min-height:44px;padding:4px 10px;font-size:0.74rem;font-weight:800;flex-shrink:0;';
        btn.textContent = '▶ この単元へ';
        btn.onclick = () => {
          sfx.tap();
          let opened = false;
          if (typeof window !== 'undefined' && typeof window.openGrammarUnit === 'function') {
            opened = window.openGrammarUnit(u.id, 1) !== false;
          } else if (app && typeof app.startKumonStage === 'function') {
            if (typeof showView === 'function') showView('viewKumon');
            app.startKumonStage(u, 'grammar', false);
            opened = true;
          }
          if (!opened && app && typeof app.toast === 'function') app.toast('この単元は準備中です');
        };
        row.appendChild(lbl);
        row.appendChild(btn);
        listWrap.appendChild(row);
      });
      det.appendChild(listWrap);
      return det;
    }

    function openTenseMaster(initialTab) {
      sfx.tap();
      tmCurTense = getDefaultTenseForGrade(getTmTargetGrade());
      ['tmFreeJumpDetails', 'tmFreeSelectDetails', 'tmQuizFilterDetails'].forEach(id => {
        const d = $(id);
        if (d) d.open = false;
      });
      showView('viewTenseMaster');
      updateTmProgBadge();
      renderTmGrammarUnitList();
      switchTmTab(initialTab || 'timeline');
    }

    function bindTenseMasterEvents() {
      if ($('btnTmBackHome')) $('btnTmBackHome').addEventListener('click', () => { stopSpeech(); renderHome(); showView('viewHome'); });
      if ($('btnTmWizardNext')) $('btnTmWizardNext').addEventListener('click', () => {
        sfx.tap();
        const seq = getTmGradeSequence(getTmTargetGrade());
        const idx = seq.indexOf(tmCurTense);
        if (idx >= 0 && idx + 1 < seq.length) {
          tmCurTense = seq[idx + 1];
          renderTmTimeline();
          const d = (TM_SCENES[tmCurScene] || TM_SCENES.key)[tmCurTense];
          if (d && d.raw) requestSpeak(d.raw, 0.92);
        } else {
          switchTmTab('quiz');
        }
      });
      if ($('btnTmQuizToPp')) $('btnTmQuizToPp').addEventListener('click', () => { sfx.tap(); switchTmTab('pp'); });
      document.querySelectorAll('[data-tm-tab]').forEach(b => b.addEventListener('click', () => { sfx.tap(); switchTmTab(b.dataset.tmTab); }));
      document.querySelectorAll('[data-tm-scene]').forEach(b => b.addEventListener('click', () => {
        sfx.tap(); tmCurScene = b.dataset.tmScene; renderTmTimeline();
        const d = TM_SCENES[tmCurScene][tmCurTense]; if (d) requestSpeak(d.raw, 0.92);
      }));
      document.querySelectorAll('[data-tm-tense]').forEach(b => b.addEventListener('click', () => {
        sfx.tap(); tmCurTense = b.dataset.tmTense; renderTmTimeline();
        const d = TM_SCENES[tmCurScene][tmCurTense]; if (d) requestSpeak(d.raw, 0.92);
      }));
      if ($('btnTmSpeak')) $('btnTmSpeak').addEventListener('click', () => {
        const d = (TM_SCENES[tmCurScene] || TM_SCENES.key)[tmCurTense];
        if (d) requestSpeak(d.raw, 0.9);
      });
      if ($('btnTmFilterPerf')) $('btnTmFilterPerf').addEventListener('click', () => { sfx.tap(); startTmQuiz('perf'); });
      if ($('btnTmFilterAll')) $('btnTmFilterAll').addEventListener('click', () => { sfx.tap(); startTmQuiz('all'); });
      if ($('btnTmQuizNext')) $('btnTmQuizNext').addEventListener('click', () => { sfx.tap(); tmQuizIdx++; renderTmQuizItem(); });
      if ($('btnTmQuizSpeak')) $('btnTmQuizSpeak').addEventListener('click', () => {
        const q = tmQuizList[tmQuizIdx % tmQuizList.length];
        if (q) requestSpeak(q.full, 0.9);
      });
      if ($('btnTmPpSpeak')) $('btnTmPpSpeak').addEventListener('click', () => {
        const row = TM_PP_LIST[tmPpIdx % TM_PP_LIST.length];
        requestSpeak(`${row[0]}, ${row[1].split('/')[0].trim()}, ${row[2]}`, 0.85);
      });
      if ($('btnTmPpHint')) $('btnTmPpHint').addEventListener('click', () => {
        if (tmPpSolved) return;
        const pp = TM_PP_LIST[tmPpIdx % TM_PP_LIST.length][2];
        if (tmPpTyped.length < pp.length) {
          tmPpTyped = pp.slice(0, tmPpTyped.length + 1);
          sfx.tap();
          updateTmPpBox();
        }
      });
      const ppKb = $('tmPpKb');
      if (ppKb) {
        ppKb.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' && e.pointerType !== 'pen' && e.target.closest('.km-flow-key')) e.preventDefault(); });
        ppKb.addEventListener('click', (e) => {
          const btn = e.target.closest('.km-flow-key');
          if (!btn) return;
          const k = btn.dataset.pk;
          const row = TM_PP_LIST[tmPpIdx % TM_PP_LIST.length];
          const pp = row[2];
          if (k === 'ENTER') {
            if (tmPpSolved) {
              sfx.tap(); tmPpIdx++; renderTmPpItem(); return;
            }
            if (tmPpTyped.toLowerCase() === pp.toLowerCase()) {
              tmPpSolved = true;
              sfx.ok();
              $('tmPpFeedback').textContent = `🎉 正解！ ${row[0]} – ${row[1]} – ${pp}`;
              $('btnTmPpEnter').textContent = '次の動詞へ →';
              $('btnTmPpEnter').classList.add('ready-next');
              requestSpeak(`${row[0]}, ${row[1].split('/')[0].trim()}, ${pp}`, 0.88);
              recordStudyActivity(pp.length, 0);
              saveData();
            } else {
              sfx.nudge();
              $('tmPpFeedback').textContent = `💡 おしい！正解は「${pp}」（もう一度打ってみよう）`;
              tmPpTyped = '';
              updateTmPpBox();
            }
            return;
          }
          if (tmPpSolved) return;
          sfx.tap();
          if (k === 'BACKSPACE') {
            tmPpTyped = tmPpTyped.slice(0, -1);
          } else if (tmPpTyped.length < pp.length + 2) {
            tmPpTyped += k;
          }
          updateTmPpBox();
        });
      }
    }

    return {
      TM_PP_LIST,
      openTenseMaster,
      bindTenseMasterEvents
    };
  }

  var api = {
    create: create,
    TM_PP_LIST: TM_PP_LIST
  };
  global.EigoFlowTenseMaster = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowTenseMaster = api;
})(typeof window !== 'undefined' ? window : globalThis);
