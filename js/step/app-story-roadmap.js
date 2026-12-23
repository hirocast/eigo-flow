// 役割: 英検5〜3級の習得率集計・合格ロードマップ・多読ストーリーズ＆発音/要約モーダル・学習法ガイドを担当する
// 公開する関数: window.EigoFlowStoryRoadmap (create, p93ComputeG54MasteryBreakdown, p91ComputeG3MasteryBreakdown, p100BuildExamRoadmapBox, p100OpenStoryLibraryModal, p95OpenLearningMethodModal)
// 依存先: window.EIGO_FLOW_STORY_READERS, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      $, el, saveData, sfx, soundAllowed, speakNow, kmState, p111OpenReadAndLookUpModal, ekWeakMap, p90ShuffleChoiceQueue, p102OpenPronLabModal, p101CalcReadLimitSec, p101StopOverlap, p101PlayOverlapSequence, k13EvaluateReadingClear, k13BuildStepBadgeRow, p67LaunchConfetti, kfGetCategories
    } = app;

    function p93ComputeG54MasteryBreakdown(grade, dG) {
      const ks = kmState();
      const sm = ks.eikenSolved || {};
      const wm = ekWeakMap();
      const isMastered = (id) => !!(id && (sm[id] || 0) > 0 && !(wm[id] > 0));
      const vocabArr = dG.vocab || [];
      const orderArr = dG.order || [];
      const readingQs = (dG.reading || []).flatMap(p => p.questions || []);
      const listenArr = dG.listening || [];
      const kfCats = (typeof kfGetCategories === 'function') ? kfGetCategories().filter(c => c.grade === grade) : [];
      const kfClr = ks.kfCleared || {};
      const domains = [
        { id: 'vocab', label: '短文・会話4択', unit: '問', done: vocabArr.filter(x => isMastered(x.id)).length, total: vocabArr.length, needsAudio: false },
        { id: 'order', label: '語順整序', unit: '問', done: orderArr.filter(x => isMastered(x.id)).length, total: orderArr.length, needsAudio: false },
        { id: 'reading', label: '長文読解', unit: '問', done: readingQs.filter(x => isMastered(x.id)).length, total: readingQs.length, needsAudio: false },
        { id: 'listening', label: 'リスニング', unit: '問', done: listenArr.filter(x => isMastered(x.id)).length, total: listenArr.length, needsAudio: false },
        { id: 'gvocab', label: `${grade}級単語コース`, unit: '単元', done: kfCats.filter(c => !!(kfClr[c.id + '_lv3'] || kfClr[c.id + '_lv4'] || kfClr[c.id + '_lv5'])).length, total: kfCats.length, needsAudio: false }
      ].filter(dom => dom.total > 0);
      let nextBridgePair = (window.EigoFlowReadingGrammarCycle && typeof window.EigoFlowReadingGrammarCycle.pickNextBridgePair === 'function')
        ? window.EigoFlowReadingGrammarCycle.pickNextBridgePair(dG.reading || [], ks, isMastered, window.EIGO_FLOW_READING_VOCAB_BRIDGE)
        : null;
      if (!nextBridgePair) {
        for (const p of (dG.reading || [])) {
          if (!(p.questions || []).some(q => !isMastered(q.id))) continue;
          const bWords = (window.EIGO_FLOW_READING_VOCAB_BRIDGE && window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(p.id)) || [];
          if (bWords.length >= 4) {
            const bGram = (window.EIGO_FLOW_READING_VOCAB_BRIDGE && typeof window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar === 'function') ? window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(p.id) : null;
            nextBridgePair = { passageId: p.id, passageTitle: String(p.title || p.id).replace(/^【[^】]+】\s*/, ''), vocabCatId: 'bridge_' + p.id, vocabDone: !!kfClr['bridge_' + p.id + '_lv1'], grammarDone: !!(ks.bridgeGrammarDone && ks.bridgeGrammarDone[p.id]), grammarLabel: (bGram && bGram.label) || '', wordCount: bWords.length };
            break;
          }
        }
      }
      const completedDomains = domains.filter(dom => dom.done >= dom.total).length;
      const weakRe = new RegExp('^e[vorl]' + grade + '_');
      const weakCount = Object.keys(wm).filter(k => wm[k] > 0 && weakRe.test(k)).length;
      return { domains, completedDomains, totalDomains: domains.length, nextBridgePair, weakCount };
    }

    // Phase 91: Compute true per-item mastery across all 9 Grade 3 domains
    function p91ComputeG3MasteryBreakdown(d3) {
      const ks = kmState();
      const sm = ks.eikenSolved || {};
      const wm = ekWeakMap();
      const isMastered = (id) => !!(id && (sm[id] || 0) > 0 && !(wm[id] > 0));

      const vocabArr = d3.vocab || [];
      const orderArr = d3.order || [];
      const readingQs = (d3.reading || []).flatMap(p => p.questions || []);
      const listenArr = d3.listening || [];
      const carelessArr = (d3.carelessDrill && d3.carelessDrill.length)
        ? d3.carelessDrill
        : ((window.EIGO_FLOW_G3_MASTER && window.EIGO_FLOW_G3_MASTER.carelessDrill) || []);
      const writingArr = d3.writing || [];
      const wmMap = ks.writingMastered || {};
      const spArr = (typeof app.P66_WRITING_SPELLING_50 !== 'undefined') ? app.P66_WRITING_SPELLING_50 : [];
      const spMap = ks.spellMastered || {};
      const ivCards = Array.isArray(d3.interviewCards) && d3.interviewCards.length ? d3.interviewCards : (d3.interview ? [d3.interview] : []);
      const ivMap = ks.ivMastered || {};
      const g3KfCats = (typeof kfGetCategories === 'function') ? kfGetCategories().filter(c => c.grade === '3') : [];
      const kfClr = ks.kfCleared || {};

      const domains = [
        { id: 'vocab', label: '短文・会話4択', unit: '問', done: vocabArr.filter(x => isMastered(x.id)).length, total: vocabArr.length, needsAudio: false },
        { id: 'order', label: '語順整序', unit: '問', done: orderArr.filter(x => isMastered(x.id)).length, total: orderArr.length, needsAudio: false },
        { id: 'reading', label: '長文読解', unit: '問', done: readingQs.filter(x => isMastered(x.id)).length, total: readingQs.length, needsAudio: false },
        { id: 'listening', label: 'リスニング', unit: '問', done: listenArr.filter(x => isMastered(x.id)).length, total: listenArr.length, needsAudio: false },
        { id: 'careless', label: 'ケアレス撲滅', unit: '問', done: carelessArr.filter(x => isMastered(x.id)).length, total: carelessArr.length, needsAudio: false },
        { id: 'writing', label: '英作文・Eメール', unit: '題', done: writingArr.filter((x, i) => !!wmMap[x.id || ('g3_w_' + i)]).length, total: writingArr.length, needsAudio: false },
        { id: 'spell', label: 'スペル0ミス道場', unit: '語', done: spArr.filter(x => !!spMap[x.w]).length, total: spArr.length, needsAudio: false },
        { id: 'interview', label: '二次面接カード', unit: '枚', done: ivCards.filter((c, i) => !!ivMap[(c && c.shortTitle) || ('card_' + i)]).length, total: ivCards.length, needsAudio: true },
        { id: 'g3vocab', label: '3級単語コース', unit: '単元', done: g3KfCats.filter(c => !!(kfClr[c.id + '_lv3'] || kfClr[c.id + '_lv4'] || kfClr[c.id + '_lv5'])).length, total: g3KfCats.length, needsAudio: false }
      ].filter(dom => dom.total > 0);

      let nextBridgePair = (window.EigoFlowReadingGrammarCycle && typeof window.EigoFlowReadingGrammarCycle.pickNextBridgePair === 'function')
        ? window.EigoFlowReadingGrammarCycle.pickNextBridgePair(d3.reading || [], ks, isMastered, window.EIGO_FLOW_READING_VOCAB_BRIDGE)
        : null;
      if (!nextBridgePair) {
        for (const p of (d3.reading || [])) {
          if (!(p.questions || []).some(q => !isMastered(q.id))) continue;
          const bWords = (window.EIGO_FLOW_READING_VOCAB_BRIDGE && window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(p.id)) || [];
          if (bWords.length >= 4) {
            const bGram = (window.EIGO_FLOW_READING_VOCAB_BRIDGE && typeof window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar === 'function') ? window.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(p.id) : null;
            nextBridgePair = { passageId: p.id, passageTitle: String(p.title || p.id).replace(/^【[^】]+】\s*/, ''), vocabCatId: 'bridge_' + p.id, vocabDone: !!kfClr['bridge_' + p.id + '_lv1'], grammarDone: !!(ks.bridgeGrammarDone && ks.bridgeGrammarDone[p.id]), grammarLabel: (bGram && bGram.label) || '', wordCount: bWords.length };
            break;
          }
        }
      }
      const completedDomains = domains.filter(dom => dom.done >= dom.total).length;
      return { domains, completedDomains, totalDomains: domains.length, nextBridgePair };
    }

    // Phase 95: In-app guide explaining why following Eigo Flow reliably builds mastery
    function p100BuildExamRoadmapBox(tg, gradeBreakdown, overallPctOpt) {
      const now = new Date();
      // 残日数はローカル日付の0時差で統一（他画面と同じ数え方）
      const examDateStr = (window.EigoFlowExamDate && typeof window.EigoFlowExamDate.normalizeExamDateStr === 'function') ? window.EigoFlowExamDate.normalizeExamDateStr(app.DATA && app.DATA.settings && app.DATA.settings.g3ExamDate) : ((app.DATA && app.DATA.settings && app.DATA.settings.g3ExamDate) || '2027-01-15');
      const ep = String(examDateStr).split('-').map(Number);
      const examMid = new Date(ep[0] || 2027, (ep[1] || 1) - 1, ep[2] || 15).getTime();
      const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const daysLeft = Math.max(0, Math.round((examMid - todayMid) / 86400000));
      const domains = (gradeBreakdown && Array.isArray(gradeBreakdown.domains)) ? gradeBreakdown.domains : [];
      const totalItems = domains.reduce((s, d) => s + (Number(d.total) || 0), 0);
      const doneItems = domains.reduce((s, d) => s + (Number(d.done) || 0), 0);
      const remItems = Math.max(0, totalItems - doneItems);
      const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
      // #587: 全体進捗%と連動するビジュアル学習の道のり（現在地・済んだ単元・これからの単元）
      const pathPct = (typeof overallPctOpt === 'number' && Number.isFinite(overallPctOpt))
        ? Math.max(0, Math.min(100, Math.round(overallPctOpt)))
        : pct;
      const pathSteps587 = [
        { key: 'base', icon: '🌱', label: '基礎' },
        { key: 'vocab', icon: '📘', label: '語彙・語順' },
        { key: 'read', icon: '📖', label: '読解・聴解' },
        { key: 'practice', icon: '✍️', label: '実践仕上げ' },
        { key: 'goal', icon: '🏆', label: '合格圏' }
      ];
      const curStepIdx = pathPct >= 100 ? 4 : Math.min(4, Math.floor(pathPct / 20));
      const curStepLabel = pathSteps587[curStepIdx].label;
      const learningPath587 = el('div', {
        class: 'p587-learning-path',
        'data-path-pct': String(pathPct),
        'data-current-step': String(curStepIdx + 1),
        style: 'margin-top:8px;padding:8px;border-radius:10px;background:#ffffff;border:1px solid #e2e8f0;'
      },
        el('div', { class: 'between', style: 'gap:6px;flex-wrap:wrap;margin-bottom:6px;font-size:0.74rem;font-weight:800;color:#0f172a;' },
          el('span', null, `🗺️ ${tg}級 学習の道のり（現在地：${curStepLabel}）`),
          el('span', { style: 'color:#0369a1;' }, `全体 ${pathPct}%`)
        ),
        el('div', { style: 'position:relative;height:6px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin-bottom:8px;' },
          el('div', { class: 'p587-path-fill', style: `height:100%;width:${pathPct}%;background:linear-gradient(90deg,#10b981,#3b82f6);border-radius:999px;transition:width 0.3s ease;` })
        ),
        el('div', {
          class: 'p587-path-nodes',
          style: 'display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;text-align:center;'
        },
          ...pathSteps587.map((st, i) => {
            const isDone = pathPct >= 100 || i < curStepIdx;
            const isCur = pathPct < 100 && i === curStepIdx;
            const state = isDone ? 'done' : (isCur ? 'current' : 'upcoming');
            const dotBg = isDone ? '#10b981' : (isCur ? '#2563eb' : '#e2e8f0');
            const dotCol = (isDone || isCur) ? '#ffffff' : '#64748b';
            const ringStyle = isCur ? 'box-shadow:0 0 0 3px #bfdbfe;' : '';
            return el('div', {
              class: `p587-path-node is-${state}`,
              'data-step-state': state,
              style: 'display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;'
            },
              el('span', {
                style: `width:26px;height:26px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-size:0.76rem;font-weight:900;background:${dotBg};color:${dotCol};${ringStyle}`
              }, isDone ? '✓' : (isCur ? '📍' : String(i + 1))),
              el('span', {
                style: `font-size:0.65rem;line-height:1.2;font-weight:${isCur ? '900' : '700'};color:${isCur ? '#1d4ed8' : (isDone ? '#047857' : '#64748b')};word-break:keep-all;`
              }, st.label),
              isCur
                ? el('span', { style: 'font-size:0.6rem;font-weight:900;color:#1d4ed8;background:#dbeafe;padding:1px 4px;border-radius:999px;' }, 'いまここ')
                : el('span', { style: 'font-size:0.6rem;color:' + (isDone ? '#059669' : '#94a3b8') + ';' }, isDone ? '済' : 'これから')
            );
          })
        )
      );
      const ks100 = kmState();
      const slowCnt = Object.keys(ks100.slowMasterMap || {}).length;
      const storyDone = Object.keys(ks100.storyReadDone || {}).filter(id => ks100.storyReadDone[id] && ks100.storyReadDone[id].done).length;
      const storyTotal = (window.EIGO_FLOW_STORY_READERS && window.EIGO_FLOW_STORY_READERS.STORIES) ? window.EIGO_FLOW_STORY_READERS.STORIES.length : 9;
      const studyDaysBudget = Math.max(1, daysLeft - 14);
      const dailyTarget = remItems > 0 ? Math.max(1, Math.ceil(remItems / studyDaysBudget)) : 0;
      const estDaysAt15 = remItems > 0 ? Math.ceil(remItems / 15) : 0;
      const estBuffer = Math.max(0, daysLeft - estDaysAt15);
      const statusText = totalItems === 0
        ? `🗓️ 本番まであと ${daysLeft}日 ｜ ${tg}級の新規出題はこれからです`
        : (remItems === 0
          ? `📚 ${tg}級の新規は一通り出題済み・復習が残っています（本番まであと${daysLeft}日）`
          : `🗓️ 本番まであと ${daysLeft}日 ｜ 未出題 ${remItems}問`);
      const coveragePill = totalItems > 0
        ? `新規の出題済み ${pct}% (${doneItems}/${totalItems})`
        : `新規未着手（これから出題）`;
      return el('div', { style: 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.75rem;color:#334155;' },
        el('div', { style: 'font-weight:800;color:#0f172a;line-height:1.45;' }, statusText),
        learningPath587,
        el('div', { style: 'margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;' },
          el('span', { style: 'padding:2px 7px;border-radius:999px;background:#e0e7ff;color:#3730a3;font-weight:800;' }, coveragePill),
          slowCnt > 0 ? el('span', { style: 'padding:2px 7px;border-radius:999px;background:#fef3c7;color:#92400e;font-weight:800;' }, `⚡ スピード仕上げ候補 ${slowCnt}問`) : null,
          el('span', { style: 'padding:2px 7px;border-radius:999px;background:#ecfdf5;color:#065f46;font-weight:800;' }, `📚 多読 ${storyDone}/${storyTotal}編`)
        )
      );
    }

    function p100OpenStoryLibraryModal(initialGrade, opts) {
      const api = window.EIGO_FLOW_STORY_READERS;
      if (!api || !Array.isArray(api.STORIES)) return;
      const old = $('p100StoryModal'); if (old) old.remove();
      const backdrop = el('div', { id: 'p100StoryModal', class: 'p35-modal-backdrop' });
      const card = el('div', { class: 'p35-modal-card' });
      const onStoryEsc = (ev) => {
        if (ev && ev.key === 'Escape') {
          ev.preventDefault();
          close();
        }
      };
      let p443Closed = false;
      const onStoryPop = () => {
        if (p443Closed) return;
        close(true);
      };
      const close = (fromPop) => {
        if (p443Closed) return;
        p443Closed = true;
        if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
          document.removeEventListener('keydown', onStoryEsc);
        }
        if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
          window.removeEventListener('popstate', onStoryPop);
        }
        p101StopOverlap();
        backdrop.remove();
        if (!fromPop && typeof history !== 'undefined' && history.state && history.state.eigoModal === 'p100StoryModal' && typeof history.back === 'function') {
          try { history.back(); } catch (_) {}
        }
      };
      if (typeof history !== 'undefined' && typeof history.pushState === 'function') {
        try { history.pushState({ eigoModal: 'p100StoryModal' }, ''); } catch (_) {}
      }
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('popstate', onStoryPop);
      }
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('keydown', onStoryEsc);
      }
      let curGrade = String(initialGrade || (app.DATA && app.DATA.settings && app.DATA.settings.targetGrade) || '3');
      if (!['5', '4', '3'].includes(curGrade)) curGrade = '3';
      const ksInit = kmState();
      const doneInit = (ksInit && ksInit.storyReadDone) || {};
      const listInit = api.getStoriesByGrade(curGrade) || [];
      let activeStory = (opts && opts.openList)
        ? null
        : (listInit.find(st => !(doneInit[st.id] && doneInit[st.id].done)) || listInit[0] || null);
      let showJa = false;
      let slashOn = false;
      let toolsOpen = false;
      let raStart = 0;
      const hintUsedMap655 = {};
      const wizardStepMap657 = {};
      const roSessionDone734 = {};
      const refOpenMap657 = {};

      const calcEstMin = (wc) => Math.max(1, Math.round((Number(wc) || 80) / 100));

      const p445IsReadonly = () => {
        try {
          return /[?&]readonly=1\b/.test(String((typeof location !== 'undefined' && location.search) || ''));
        } catch (_) { return false; }
      };
      const p445BuildModalPosBar = (g) => {
        const readTxt = (id) => {
          try {
            const node = (typeof document !== 'undefined' && typeof document.getElementById === 'function')
              ? document.getElementById(id)
              : null;
            return node ? String(node.textContent || '').trim() : '';
          } catch (_) { return ''; }
        };
        const ov = readTxt('gposOverall') || '🎯 全体 確認中…';
        const td = readTxt('gposToday');
        const dy = readTxt('gposDays');
        const parts = [`📖 多読ストーリー（${g}級）`, ov, td, dy].filter(Boolean);
        return el('div', { class: 'p445-modal-posbar', 'data-p445-posbar': '1' }, parts.join(' ｜ '));
      };

      const render = () => {
        card.innerHTML = '';
        card.append(p445BuildModalPosBar(curGrade));
        const ksS = kmState();
        if (!ksS.storyReadDone) ksS.storyReadDone = {};
        const persistedDoneMap734 = ksS.storyReadDone;
        const isRo734 = p445IsReadonly();
        const completedIds = Object.keys(persistedDoneMap734).filter(id => persistedDoneMap734[id] && persistedDoneMap734[id].done);
        const totalWordsRead = completedIds.reduce((s, id) => s + (Number(persistedDoneMap734[id] && persistedDoneMap734[id].words) || 0), 0);
        const doneMap = isRo734 ? roSessionDone734 : persistedDoneMap734;
        const ms = typeof api.getMilestoneProgress === 'function'
          ? api.getMilestoneProgress(completedIds)
          : { readStories: completedIds.length, totalStories: api.STORIES.length, readWords: totalWordsRead, libraryTotalWords: totalWordsRead, nextMilestone: 1000, pct: 0 };

        if (!activeStory) {
          const list = api.getStoriesByGrade(curGrade) || [];
          const nextStory = list.find(st => !(persistedDoneMap734[st.id] && persistedDoneMap734[st.id].done)) || list[0] || null;
          const nextEstMin = nextStory ? calcEstMin(api.countWords(nextStory)) : 1;
          card.append(
            el('div', { class: 'between', style: 'margin-bottom:8px;gap:6px;' },
              el('strong', { style: 'color:#0369a1;font-size:1.02rem;' }, '📖 多読ライブラリー'),
              el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'flex-shrink:0;min-height:44px;padding:6px 12px;font-weight:800;', onclick: close }, '✕ とじる')
            ),
            el('div', { class: 'k10-gauge-box', style: 'margin-bottom:10px;padding:8px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;' },
              el('div', { class: 'between', style: 'font-size:0.78rem;color:#0369a1;font-weight:800;margin-bottom:4px;flex-wrap:wrap;gap:4px;' },
                el('span', null, `📖 累計多読：${ms.readWords}語 / 次目標 ${ms.nextMilestone}語（${ms.pct}%）`),
                el('span', null, `読了 ${ms.readStories}/${ms.totalStories}編`)
              ),
              el('div', { style: 'height:7px;border-radius:999px;background:#e0f2fe;overflow:hidden;' },
                el('div', { style: `height:100%;width:${ms.pct}%;background:#0284c7;transition:width 0.3s ease;` })
              )
            ),
            nextStory ? el('button', {
              type: 'button',
              id: 'p264NextStoryBtn',
              class: 'btn primary',
              style: 'width:100%;min-height:48px;font-size:0.95rem;font-weight:900;margin-bottom:10px;text-align:left;padding:10px 14px;border-radius:12px;',
              onclick: () => { activeStory = nextStory; showJa = false; raStart = 0; sfx.tap(); render(); }
            }, `▶ 次はこれ：${nextStory.title}（約${nextEstMin}分）`) : null,
            el('div', { class: 'row', style: 'gap:6px;margin-bottom:10px;flex-wrap:wrap;' },
              ...['5', '4', '3'].map(g => el('button', {
                type: 'button',
                class: 'btn xs ' + (curGrade === g ? 'primary' : 'soft'),
                style: 'min-height:44px;padding:0 12px;',
                onclick: () => { curGrade = g; sfx.tap(); render(); }
              }, `英検${g}級`))
            ),
            ...list.map(st => {
              const wc = api.countWords(st);
              const estMin = calcEstMin(wc);
              const rec = persistedDoneMap734[st.id];
              const isDone = !!(rec && rec.done);
              let badgeTxt = `約${estMin}分`;
              let badgeStyle = 'background:#e0f2fe;color:#0369a1;';
              if (isDone) {
                badgeTxt = `✅ 読了（約${estMin}分）`;
                badgeStyle = (rec && (rec.readAloudMaster || rec.passed))
                  ? 'background:#fef3c7;color:#92400e;border:1px solid #f59e0b;'
                  : 'background:#d1fae5;color:#065f46;';
              } else if (rec && rec.quizPassed) {
                badgeTxt = `🎧 練習中（約${estMin}分）`;
                badgeStyle = 'background:#eef2ff;color:#3730a3;';
              }
              return el('div', {
                style: `padding:10px 12px;border-radius:12px;background:${isDone ? '#f0fdf4' : '#f8fafc'};border:1px solid ${isDone ? '#86efac' : '#cbd5e1'};margin-bottom:8px;cursor:pointer;`,
                onclick: () => { activeStory = st; showJa = false; raStart = 0; sfx.tap(); render(); }
              },
                el('div', { class: 'between', style: 'gap:6px;flex-wrap:wrap;' },
                  el('strong', { style: 'font-size:0.9rem;color:#0f172a;' }, st.title),
                  el('span', { style: `font-size:0.74rem;font-weight:800;padding:2px 8px;border-radius:999px;${badgeStyle}` }, badgeTxt)
                ),
                el('div', { style: 'font-size:0.78rem;color:#475569;margin-top:2px;' }, `${st.titleJa} ｜ 🔑 ${st.theme}`)
              );
            })
          );
          return;
        }

        const st = activeStory;
        const wc = api.countWords(st);
        const estMin = calcEstMin(wc);
        if (isRo734 && !roSessionDone734[st.id] && persistedDoneMap734[st.id]) roSessionDone734[st.id] = { ...persistedDoneMap734[st.id] };
        const rec = doneMap[st.id];
        const { targetWpm, limitSec } = p101CalcReadLimitSec(wc, st.grade);
        let practiceCnt = (rec && rec.practiceCount) || 0;
        let overlapOn = false;
        let overlapCurIdx = 0;
        let overlapPausedAt = null;
        let raTicker = null;
        const sentNodes = [];
        const qShuffled = (typeof p90ShuffleChoiceQueue === 'function') ? p90ShuffleChoiceQueue([st.quiz])[0] : st.quiz;
        let qAnswered = !!(rec && rec.done);
        const qFeedback = el('div', { style: 'margin-top:6px;font-size:0.8rem;' });
        const quizSection = el('div', { id: 'p264StoryQuizBox', style: 'padding:10px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;' });

        const findNextStory = () => {
          const gradeList = api.getStoriesByGrade(st.grade) || [];
          const curIdx = gradeList.findIndex(x => x.id === st.id);
          for (let offset = 1; offset <= gradeList.length; offset++) {
            const cand = gradeList[(curIdx + offset) % gradeList.length];
            if (cand && cand.id !== st.id && !(doneMap[cand.id] && doneMap[cand.id].done)) return cand;
          }
          if (curIdx >= 0 && curIdx + 1 < gradeList.length) return gradeList[curIdx + 1];
          return null;
        };

        const doneBox = el('div', {
          id: 'p282StoryDoneBox',
          style: 'display:none;margin-top:10px;padding:12px;border-radius:12px;background:linear-gradient(135deg,#ecfdf5,#d1fae5);border:1.5px solid #10b981;flex-direction:column;gap:8px;'
        });

        const barFill = el('div', { style: 'height:100%;width:100%;background:#0284c7;transition:width 0.1s linear;' });
        const barWrap = el('div', { style: 'height:7px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin-top:5px;display:none;' }, barFill);
        const raStatus = el('div', { id: 'p282StoryStatus', style: 'font-size:0.78rem;color:#0369a1;margin-top:6px;font-weight:800;' },
          rec && rec.done
            ? `✅ 読了ずみ（全${st.sentences.length}文・${wc}語）`
            : `⏱️ 本文を読む目安：ゆったり約${Math.max(25, Math.round(wc * 0.9))}秒 ／ 本番約${Math.max(15, Math.round(wc * 0.45))}秒（全${st.sentences.length}文・${wc}語）`
        );

        let hearPlaying518 = false;
        let hearRunId518 = 0;
        let audioFailed649 = false;
        let audioFailReason652 = '';
        const stopHear518 = () => {
          if (!hearPlaying518) return false;
          hearPlaying518 = false;
          hearRunId518++;
          p101StopOverlap();
          try { if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
          return true;
        };

        const primaryBtn = el('button', {
          type: 'button',
          id: 'p264StoryPrimaryBtn',
          class: 'btn primary',
          style: 'width:100%;min-height:48px;font-size:0.96rem;font-weight:900;border-radius:12px;'
        });
        const audioFallbackBtn649 = el('button', {
          type: 'button',
          id: 'p649StoryAudioFallbackBtn',
          class: 'btn xs soft',
          hidden: true,
          style: 'width:100%;min-height:44px;font-size:0.84rem;font-weight:800;border-radius:10px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;',
          onclick: () => {
            stopHear518();
            audioFailed649 = false;
            audioFailReason652 = '';
            const prev = doneMap[st.id] || {};
            doneMap[st.id] = { ...prev, audioFallback: true, silentDone: true, words: wc, at: Date.now() };
            wizardStep61 = 2;
            saveData();
            updatePrimaryButton();
            sfx.tap();
            raStatus.textContent = '';
          }
        }, '📖 音声なしで本文へ進む');
        const ruleLine = el('div', {
          id: 'p282StoryRuleLine',
          style: 'font-size:0.74rem;font-weight:800;color:#0f766e;background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:5px 8px;margin-bottom:8px;'
        });

        const renderDoneBox = (scrollInto) => {
          const curRec = doneMap[st.id] || {};
          if (!curRec.done) {
            doneBox.style.display = 'none';
            doneBox.innerHTML = '';
            raStatus.style.display = '';
            return;
          }
          raStatus.style.display = 'none';
          raStatus.textContent = '';
          if (typeof qFeedback !== 'undefined' && qFeedback) {
            const wasHint655 = Boolean(curRec.quizHintAssisted);
            qFeedback.innerHTML = '';
            qFeedback.appendChild(el('div', { style: wasHint655 ? 'color:#0369a1;font-weight:900;' : 'color:#047857;font-weight:900;' },
              wasHint655 ? '📖 ヒントを見て正解！（次はヒントなしで挑戦しよう）' : '⭕ クイズ正解！'));
          }
          doneBox.style.display = 'flex';
          doneBox.innerHTML = '';
          const rgc559 = (typeof window !== 'undefined' && window.EigoFlowReadingGrammarCycle) ? window.EigoFlowReadingGrammarCycle : null;
          const wordEps559 = (typeof window !== 'undefined' && window.EIGO_FLOW_CORE_LOGIC && Array.isArray(window.EIGO_FLOW_CORE_LOGIC.WORD_EPISODES)) ? window.EIGO_FLOW_CORE_LOGIC.WORD_EPISODES : [];
          let encInfo559 = null;
          try {
            encInfo559 = (rgc559 && typeof rgc559.recordStoryEncounters === 'function')
              ? rgc559.recordStoryEncounters(ksS, st, wordEps559, saveData)
              : null;
          } catch (_) {}
          const nextSt = findNextStory();
          const isAudioFallbackOnly649 = Boolean(curRec.audioFallback && !curRec.heard);
          const isQuizHintOnly650 = Boolean(curRec.quizHintAssisted);
          doneBox.append(
            el('div', { class: 'p744-done-praise', style: isQuizHintOnly650 ? 'font-size:0.88rem;font-weight:900;color:#0369a1;' : 'font-size:0.9rem;font-weight:900;color:#047857;' },
              isQuizHintOnly650 ? '📖 ヒントを見て正解！（次はヒントなしで挑戦しよう）' : '⭕ クイズ正解！'),
            (qShuffled && qShuffled.exp) ? el('div', { class: 'p744-done-exp', style: 'font-size:0.8rem;color:#334155;' }, qShuffled.exp) : null,
            el('div', { style: 'font-size:0.9rem;font-weight:900;color:#065f46;' },
              (isAudioFallbackOnly649 && isQuizHintOnly650)
                ? `📖 ヒントあり・音声なしで本文確認完了！（全${st.sentences.length}文・${wc}語｜次はヒントなしで挑戦しよう）`
                : (isQuizHintOnly650
                  ? `📖 ヒントありで完了！（全${st.sentences.length}文・${wc}語｜次はヒントなしで挑戦しよう）`
                  : (isAudioFallbackOnly649
                    ? `📖 本文で確認完了！（音声なしで全${st.sentences.length}文・${wc}語を確認しました）`
                    : `✅ 読了！全${st.sentences.length}文・${wc}語を読みました`))),
            isRo734 ? el('div', { class: 'p734-ro-no-count', style: 'font-size:0.75rem;font-weight:800;color:#475569;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;padding:5px 8px;' }, '🔒 確認モードのため読了数には加算されません') : null,
            (encInfo559 && encInfo559.words && encInfo559.words.length)
              ? el('div', { class: 'p559-story-encounter-note', style: 'font-size:0.75rem;font-weight:800;color:#0f766e;background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:5px 8px;' }, (p445IsReadonly() ? `👀 出会った語彙 ${encInfo559.words.length}語・構文「${st.theme}」（閲覧モードのため記録されません）` : `📝 出会った語彙 ${encInfo559.words.length}語・構文「${st.theme}」を復習リストへ記録`))
              : null,
            nextSt
              ? el('button', {
                  type: 'button',
                  id: 'p282NextStoryBtn',
                  class: 'btn primary',
                  style: 'width:100%;min-height:48px;font-size:0.92rem;font-weight:900;border-radius:10px;',
                  onclick: () => {
                    p101StopOverlap();
                    if (raTicker) clearInterval(raTicker);
                    activeStory = nextSt;
                    showJa = false;
                    raStart = 0;
                    sfx.tap();
                    render();
                  }
                }, `▶ 次の話へ：${nextSt.title}`)
              : el('div', { style: 'font-size:0.8rem;color:#047857;font-weight:800;' }, '🎉 この級の全ストーリーを読み切りました！'),
            el('button', {
              type: 'button',
              id: 'p282BackToListBtn',
              class: 'btn xs soft',
              style: 'min-height:44px;align-self:flex-start;',
              onclick: () => {
                p101StopOverlap();
                if (raTicker) clearInterval(raTicker);
                activeStory = null;
                sfx.tap();
                render();
              }
            }, '一覧へ')
          );
          if (scrollInto && typeof doneBox.scrollIntoView === 'function') {
            doneBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        };

        const isQuizUnlocked596 = (curRec) => !soundAllowed() || Boolean(curRec && (curRec.overlapped || curRec.audioFallback || curRec.silentDone || curRec.done));
        let renderQuizSection596 = null;
        let wizardStep61 = wizardStepMap657[st.id] || null;
        let syncWizardView61 = null;

        const computeDefaultWizardStep61 = (curRec) => {
          const rec = curRec || {};
          if (!soundAllowed()) return (rec.silentDone || rec.done) ? 2 : 1;
          if (rec.done || rec.overlapped || rec.audioFallback) return 3;
          if (rec.silentDone) return 3;
          if (rec.heard) return 2;
          return 1;
        };

        const wizardBanner61 = el('div', {
          id: 'p561StoryWizardHeader',
          class: 'p561-story-wizard-header',
          style: 'font-size:0.82rem;font-weight:900;color:#0f766e;background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:7px 10px;margin:4px 0;'
        });

        const stepStrip = el('div', {
          class: 'p573-story-steps',
          style: 'display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 4px;'
        });

        const renderStepStrip = (curRec) => {
          stepStrip.innerHTML = '';
          const activeStep = wizardStep61 || computeDefaultWizardStep61(curRec);
          const mkStepBtn = (label, done, active, onClick, locked) => el('button', {
            type: 'button',
            class: 'btn xs ' + (done ? 'soft' : (active ? 'primary' : 'soft')),
            'aria-disabled': locked ? 'true' : null,
            'aria-current': active ? 'step' : null,
            style: 'min-height:44px;padding:4px 10px;font-size:0.74rem;font-weight:800;flex:1 1 92px;'
              + (done ? 'background:#dcfce7;border-color:#86efac;color:#166534;' : (locked ? 'opacity:0.6;' : '')),
            onclick: onClick
          }, (done ? '✅ ' : (locked ? '🔒 ' : '')) + label);
          if (!soundAllowed()) {
            stepStrip.append(
              mkStepBtn('① 本文を読む', Boolean(curRec.silentDone || curRec.done), activeStep === 1, () => {
                wizardStep61 = 1;
                sfx.tap();
                if (typeof syncWizardView61 === 'function') syncWizardView61(doneMap[st.id] || {});
                renderStepStrip(doneMap[st.id] || {});
              }),
              mkStepBtn('② 内容チェック', Boolean(curRec.quizPassed), activeStep === 2, () => {
                wizardStep61 = 2;
                sfx.tap();
                if (typeof syncWizardView61 === 'function') syncWizardView61(doneMap[st.id] || {});
                renderStepStrip(doneMap[st.id] || {});
              })
            );
            return;
          }
          const quizOpen = isQuizUnlocked596(curRec);
          const onStep2Click744 = () => {
            if (audioFailed649 && !curRec.heard && !curRec.audioFallback) {
              sfx.nudge();
              audioFailReason652 = '⚠️ 音声が再生できていません。「🔊 もう一度聞く」か「📖 音声なしで本文へ進む」を選んでください';
              updatePrimaryButton();
              return;
            }
            wizardStep61 = 2;
            sfx.tap();
            if (hearPlaying518) { stopHear518(); hlStorySent(-1, 'done'); }
            updatePrimaryButton();
          };
          const step2Btn744 = ((curRec.audioFallback || (curRec.done && curRec.silentDone)) && !curRec.heard)
            ? mkStepBtn('② 読んで確認', true, activeStep === 2, onStep2Click744)
            : mkStepBtn('② 重ねて言う', Boolean(curRec.overlapped), activeStep === 2, onStep2Click744);
          stepStrip.append(
            mkStepBtn('① 聞く', Boolean(curRec.heard), activeStep === 1, () => {
              wizardStep61 = 1;
              sfx.tap();
              if (overlapOn) { p101StopOverlap(); overlapOn = false; hlStorySent(-1, 'done'); }
              if (hearPlaying518) { stopHear518(); hlStorySent(-1, 'done'); }
              updatePrimaryButton();
            }),
            step2Btn744,
            mkStepBtn('③ 内容チェック', Boolean(curRec.quizPassed), activeStep === 3, () => {
              if (!quizOpen) {
                sfx.nudge();
                if (typeof window !== 'undefined' && typeof window.eigoFlowToast === 'function') window.eigoFlowToast('まず① 聞く → ② 重ねて言うの順で進めよう！');
                return;
              }
              wizardStep61 = 3;
              sfx.tap();
              if (typeof syncWizardView61 === 'function') syncWizardView61(doneMap[st.id] || {});
              renderStepStrip(doneMap[st.id] || {});
            }, !quizOpen)
          );
        };

        const updatePrimaryButton = () => {
          const curRec = doneMap[st.id] || {};
          if (!wizardStep61) wizardStep61 = computeDefaultWizardStep61(curRec);
          renderStepStrip(curRec);
          if (typeof renderQuizSection596 === 'function') renderQuizSection596(curRec);
          if (typeof syncWizardView61 === 'function') syncWizardView61(curRec);
          if (primaryBtn) primaryBtn.className = curRec.done ? 'btn sm soft' : 'btn primary';
          if (ruleLine) ruleLine.hidden = Boolean(curRec.done);
          if (!soundAllowed()) {
            primaryBtn.textContent = curRec.done ? '📖 もう1回読む' : '✅ 読めた（内容チェックへ）';
            ruleLine.textContent = curRec.done
              ? '次の操作：もう一度読むか「▶ 次の話へ」を押そう'
              : '読み方：① 本文を読む → ② 下の内容チェック正解 で完了';
            return;
          }
          if (hearPlaying518) {
            primaryBtn.textContent = '⏹️ 聞くのを止める';
            ruleLine.textContent = '読み方：いま①「🔊 まず聞く」再生中 → ②「🎤 重ねて言う」→ ③ 内容チェック';
            return;
          }
          const step1Lbl731 = curRec.heard ? '①聞く完了' : '①聞く（未実施）';
          if (overlapOn) {
            primaryBtn.textContent = '⏹️ 重ねて言うを止める';
            ruleLine.textContent = `読み方：${step1Lbl731} → いま②「🎤 重ねて言う」進行中 → ③ 内容チェック`;
            return;
          }
          if (audioFallbackBtn649) {
            audioFallbackBtn649.hidden = !(audioFailed649 && !curRec.heard && !curRec.audioFallback && !curRec.done);
          }
          if (curRec.done) {
            primaryBtn.textContent = '🔁 もう1回聞く';
            ruleLine.textContent = '次の操作：もう一度聞くか「▶ 次の話へ」を押そう';
            ruleLine.hidden = true;
          } else if (curRec.audioFallback && !curRec.heard) {
            primaryBtn.textContent = '✅ 本文を確認した（内容チェックへ）';
            ruleLine.textContent = wizardStep61 === 3
              ? '音声なし代替：下の内容チェックに答えよう（聞けた記録には含みません）'
              : '音声なし代替：下の本文を確認したら「✅ 本文を確認した（内容チェックへ）」を押そう';
          } else if (audioFailed649 && !curRec.heard) {
            primaryBtn.textContent = '🔊 もう一度聞く';
            ruleLine.textContent = audioFailReason652 || '⚠️ 音声が再生できませんでした。「🔊 もう一度聞く」か「📖 音声なしで本文へ進む」を選んでください';
            raStatus.textContent = '';
          } else if (overlapPausedAt) {
            primaryBtn.textContent = `🎤 重ねて言うを再開（文${overlapPausedAt}で停止中）`;
            ruleLine.textContent = `読み方：${step1Lbl731} → いま②「🎤 重ねて言うを再開」→ ③ 内容チェック`;
          } else if (wizardStep61 === 2 && !curRec.overlapped) {
            primaryBtn.textContent = '🎤 重ねて言う';
            ruleLine.textContent = curRec.heard
              ? '読み方：①聞く完了 → いま②「🎤 重ねて言う」→ ③ 下の内容チェック正解 で読了'
              : '読み方：①聞く（未実施） → いま②「🎤 重ねて言う」を押して開始 → ③ 内容チェック';
          } else if (!curRec.heard || wizardStep61 === 1) {
            primaryBtn.textContent = curRec.heard ? '🔁 もう1回聞く' : '🔊 まず聞く';
            ruleLine.textContent = '読み方：いま①「🔊 まず聞く」→ ②「🎤 重ねて言う」→ ③ 下の内容チェック正解 で読了';
          } else if (!curRec.overlapped) {
            primaryBtn.textContent = '🎤 重ねて言う';
            ruleLine.textContent = '読み方：①聞く完了 → いま②「🎤 重ねて言う」→ ③ 下の内容チェック正解 で読了';
          } else {
            primaryBtn.textContent = '✅ 読めた（内容チェックへ）';
            ruleLine.textContent = '読み方：①聞く・②重ねて言う完了 → いま③「✅ 読めた（内容チェックへ）」に正解 で読了';
          }
        };

        const recordStoryAudio = (kind, extra) => {
          const prev = doneMap[st.id] || {};
          const next = { ...prev, words: wc, at: Date.now(), ...(extra || {}) };
          if (kind === 'heard') {
            audioFailed649 = false;
            audioFailReason652 = '';
            next.heard = true;
            next.audioFallback = false;
            next.audioCount = (Number(prev.audioCount) || 0) + 1;
          } else if (kind === 'overlapped') {
            next.overlapped = true;
            next.readAloudMaster = true;
          } else if (kind === 'readAloud') {
            next.overlapped = true;
            next.readAloudMaster = true;
          }
          if (next.quizPassed && next.readAloudMaster) next.done = true;
          doneMap[st.id] = next;
          if (kind === 'heard' && soundAllowed() && !next.overlapped && !next.done) wizardStep61 = 2;
          else if ((kind === 'overlapped' || kind === 'readAloud') && soundAllowed()) wizardStep61 = 3;
          saveData();
          updatePrimaryButton();
          renderDoneBox(false);
          return next;
        };

        const hlStorySent = (idx, phase) => {
          sentNodes.forEach((b, bi) => {
            if (bi === idx && phase === 'model') { b.style.background = '#e0f2fe'; b.style.borderColor = '#0284c7'; }
            else if (bi === idx && phase === 'overlap') { b.style.background = '#d1fae5'; b.style.borderColor = '#059669'; }
            else { b.style.background = '#f8fafc'; b.style.borderColor = '#cbd5e1'; }
          });
        };

        const runStoryOverlap = (onDoneCb) => {
          const totalSents = st.sentences.length;
          if (overlapOn) {
            p101StopOverlap();
            overlapOn = false;
            overlapPausedAt = Math.min(totalSents, Math.max(1, overlapCurIdx + 1));
            hlStorySent(-1, 'done');
            updatePrimaryButton();
            raStatus.textContent = `⏸️ 文 ${overlapPausedAt}/${totalSents} で止めました（最後まで終えると読了になります）`;
            return;
          }
          overlapOn = true;
          overlapCurIdx = 0;
          overlapPausedAt = null;
          updatePrimaryButton();
          p101PlayOverlapSequence(st.sentences.map(x => x.en), ({ idx, phase, total }) => {
            if (!overlapOn) return;
            if (typeof idx === 'number' && idx >= 0) overlapCurIdx = idx;
            hlStorySent(idx, phase);
            if (phase === 'model') {
              raStatus.textContent = `👂 お手本: 文 ${idx + 1} / ${total}`;
            } else if (phase === 'overlap') {
              raStatus.textContent = `🎤 ガイドに重ねて言おう: 文 ${idx + 1} / ${total}`;
            } else {
              overlapOn = false;
              overlapPausedAt = null;
              practiceCnt++;
              const saved = recordStoryAudio('overlapped', { practiceCount: practiceCnt });
              sfx.ok();
              if (saved.done) {
                p67LaunchConfetti();
                raStatus.textContent = `✅ 読了！全${totalSents}文・${wc}語を読み切りました`;
                renderDoneBox(true);
              } else {
                raStatus.textContent = '✨ 重ねて言う完了！下の「1問内容チェック」に正解すると読了になります！';
              }
              if (onDoneCb) onDoneCb();
            }
          });
        };

        primaryBtn.onclick = () => {
          const curRec = doneMap[st.id] || {};
          if (!soundAllowed()) {
            const next = { ...curRec, silentDone: true, words: wc, at: Date.now() };
            if (next.quizPassed) next.done = true;
            doneMap[st.id] = next;
            wizardStep61 = 2;
            saveData();
            updatePrimaryButton();
            sfx.tap();
            raStatus.textContent = '📖 音なしで読めました！下の「1問内容チェック」に答えよう。';
            if (typeof quizSection.scrollIntoView === 'function') quizSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            return;
          }
          if (overlapOn || overlapPausedAt) {
            runStoryOverlap();
            return;
          }
          if (hearPlaying518) {
            stopHear518();
            hlStorySent(-1, 'done');
            updatePrimaryButton();
            raStatus.textContent = '⏸️ 途中で止めました（最後まで聞くと「🎤 重ねて言う」に進めます）';
            return;
          }
          if (curRec.audioFallback && !curRec.heard && !curRec.done) {
            wizardStep61 = 3;
            updatePrimaryButton();
            sfx.tap();
            if (typeof quizSection.scrollIntoView === 'function') quizSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            return;
          }
          if ((curRec.quizPassed || wizardStep61 === 2) && !curRec.overlapped && !curRec.done) {
            runStoryOverlap();
            return;
          }
          if (!curRec.heard || wizardStep61 === 1) {
            if (typeof window !== 'undefined' && window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function') {
              hearPlaying518 = true;
              const myRun = ++hearRunId518;
              updatePrimaryButton();
              const sents = st.sentences.map(x => x.en);
              const playNext518 = (si) => {
                if (!hearPlaying518 || myRun !== hearRunId518) return;
                if (si >= sents.length) {
                  hearPlaying518 = false;
                  hlStorySent(-1, 'done');
                  recordStoryAudio('heard');
                  raStatus.textContent = '✨ 最後まで聞けました！次は「🎤 重ねて言う」を押そう！';
                  return;
                }
                hlStorySent(si, 'model');
                raStatus.textContent = `👂 まず聞く：文 ${si + 1} / ${sents.length}`;
                try {
                  const u = new window.SpeechSynthesisUtterance(sents[si]);
                  u.lang = 'en-US';
                  u.onend = () => playNext518(si + 1);
                  u.onerror = () => {
                    if (!hearPlaying518 || myRun !== hearRunId518) return;
                    hearPlaying518 = false;
                    audioFailed649 = true;
                    audioFailReason652 = '⚠️ 音声が途中で止まりました。「🔊 もう一度聞く」か「📖 音声なしで本文へ進む」を選んでください';
                    hlStorySent(-1, 'done');
                    updatePrimaryButton();
                  };
                  window.speechSynthesis.speak(u);
                } catch (_) {
                  hearPlaying518 = false;
                  audioFailed649 = true;
                  audioFailReason652 = '⚠️ 音声が再生できませんでした。「🔊 もう一度聞く」か「📖 音声なしで本文へ進む」を選んでください';
                  updatePrimaryButton();
                }
              };
              try { window.speechSynthesis.cancel(); } catch (_) {}
              playNext518(0);
            } else {
              speakNow(st.sentences.map(x => x.en));
              recordStoryAudio('heard');
              raStatus.textContent = '👂 お手本を再生中… 聞き終わったら「🎤 重ねて言う」を押そう！';
            }
          } else if (!curRec.overlapped) {
            runStoryOverlap();
          } else {
            if (!curRec.done) {
              sfx.tap();
              raStatus.textContent = '✅ 下の「1問内容チェック」に答えると読了になります！';
              if (typeof quizSection.scrollIntoView === 'function') quizSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
              speakNow(st.sentences.map(x => x.en));
              raStatus.textContent = '👂 復習再生中…';
            }
          }
        };
        updatePrimaryButton();

        const raBtn = soundAllowed() ? el('button', {
          type: 'button', class: 'btn xs soft',
          style: 'background:#f0fdf4;border-color:#86efac;color:#166534;font-weight:800;',
          onclick: () => {
            if (!raStart) {
              if (overlapOn) { p101StopOverlap(); overlapOn = false; updatePrimaryButton(); }
              raStart = Date.now();
              barWrap.style.display = 'block';
              raBtn.textContent = '⏹️ 読み終わった！（判定）';
              raTicker = setInterval(() => {
                const elSec = (Date.now() - raStart) / 1000;
                const rem = Math.max(0, limitSec - elSec);
                const pct = Math.max(0, Math.min(100, (rem / limitSec) * 100));
                barFill.style.width = pct + '%';
                barFill.style.background = rem <= 0 ? '#dc2626' : (pct < 25 ? '#d97706' : '#0284c7');
                raStatus.textContent = rem > 0 ? `⏱️ 音読タイム計測中… 残り ${rem.toFixed(1)}秒` : `⏰ 時間オーバー（+${(elSec - limitSec).toFixed(1)}秒）最後まで読もう！`;
              }, 100);
            } else {
              if (raTicker) { clearInterval(raTicker); raTicker = null; }
              const sec = Math.max(2, (Date.now() - raStart) / 1000);
              raStart = 0;
              const wpm = Math.round((wc / sec) * 60);
              const passedNow = sec <= limitSec;
              practiceCnt++;
              const prev = doneMap[st.id] || {};
              recordStoryAudio('readAloud', {
                done: true,
                bestWpm: Math.max(prev.bestWpm || 0, wpm),
                passed: !!(prev.passed || passedNow),
                practiceCount: practiceCnt
              });
              raBtn.textContent = '⏱️ もう一度タイム計測';
              if (passedNow) {
                sfx.ok(); p67LaunchConfetti();
                raStatus.style.color = '#047857';
                raStatus.textContent = `💮 スピード合格！（${sec.toFixed(1)}秒 / 目標${limitSec}秒以内・${wpm} WPM）`;
              } else {
                sfx.nudge();
                raStatus.style.color = '#b45309';
                raStatus.textContent = `🔁 あと${(sec - limitSec).toFixed(1)}秒！（${sec.toFixed(1)}秒 / ${wpm} WPM）もう一回挑戦しよう！`;
              }
            }
          }
        }, `⏱️ スピード計測（${limitSec}秒以内）`) : null;

        const soundOffNotice = !soundAllowed() ? el('button', {
          type: 'button',
          id: 'p264SoundOffNotice',
          class: 'btn xs soft',
          style: 'width:100%;min-height:44px;margin-top:6px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;font-weight:800;',
          onclick: () => {
            if (app.DATA && app.DATA.settings) {
              app.DATA.settings.sound = true;
              app.DATA.settings.silentMode = false;
              app.DATA.settings.audioConsent = true;
              saveData();
              if (typeof app.applySettingsUI === 'function') app.applySettingsUI();
              if (typeof app.renderHome === 'function') app.renderHome();
              else if (typeof window !== 'undefined' && typeof window.__eigoFlowRefreshHome === 'function') window.__eigoFlowRefreshHome();
            }
            if (doneMap[st.id] && doneMap[st.id].quizPassed) {
              wizardStepMap657[st.id] = 3;
            } else if ((doneMap[st.id] && doneMap[st.id].silentDone) || wizardStep61 >= 2) {
              doneMap[st.id] = { ...(doneMap[st.id] || {}), silentDone: true };
              wizardStepMap657[st.id] = 3;
            }
            if (typeof app.toast === 'function') app.toast('🔊「声あり」に切り替えました（英語音声ON）');
            sfx.tap();
            render();
          }
        }, '🔇 いま音OFFです。タップで音ありにできます') : null;

        const toggleJaBtn = el('button', {
          type: 'button',
          id: 'p264ToggleJaBtn',
          class: 'btn xs soft',
          style: 'min-height:44px;flex-shrink:0;',
          onclick: () => { p101StopOverlap(); showJa = !showJa; sfx.tap(); render(); }
        }, showJa ? '🇯🇵 訳を隠す' : '🇯🇵 訳を見る');

        function p455FindStoryEvidence(st, qObj) {
          const sents = (st && Array.isArray(st.sentences)) ? st.sentences : [];
          if (!sents.length) return null;
          const ansText = (qObj && Array.isArray(qObj.opts) && typeof qObj.ans === "number" && qObj.opts[qObj.ans]) ? String(qObj.opts[qObj.ans]) : "";
          const ref = (ansText + " " + String((qObj && qObj.exp) || "") + " " + String((qObj && qObj.q) || "")).toLowerCase();
          const stop = new Set(["the","and","for","that","this","with","from","have","are","was","were","she","her","his","they","you","what","when","where","who","why","how","does","did","not","into","about"]);
          const kws = ref.split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !stop.has(w));
          const jaKws = String((qObj && qObj.exp) || "").replace(/[「」『』（）()、。！？・\s]/g, " ").split(/\s+/).filter(w => w.length >= 2);
          let best = sents[0];
          let bestSc = -1;
          for (const snt of sents) {
            const enLow = String((snt && snt.en) || "").toLowerCase();
            const jaTxt = String((snt && snt.ja) || "");
            let sc = 0;
            for (const k of kws) if (enLow.includes(k)) sc += 3;
            for (const jk of jaKws) if (jk.length >= 2 && jaTxt.includes(jk)) sc += 2;
            if (sc > bestSc) { bestSc = sc; best = snt; }
          }
          return best && best.en ? { en: String(best.en), ja: String(best.ja || "") } : null;
        }
        if (typeof window !== "undefined") window.p455FindStoryEvidence = p455FindStoryEvidence;

        function p650MaskHintSpoiler(text, ansText) {
          let out = String(text || '');
          const stop650 = new Set(['the','and','for','that','this','with','from','have','are','was','were','she','her','his','they','you','your','its','our','not','but','into','about','at','in','on','to','of','by','a','an','is','it','he','we']);
          const ansWords = String(ansText || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w && (w.length >= 3 || /^\d+$/.test(w)) && !stop650.has(w));
          const numMap650 = { zero:'0', one:'1', two:'2', three:'3', four:'4', five:'5', six:'6', seven:'7', eight:'8', nine:'9', ten:'10', eleven:'11', twelve:'12' };
          for (const w of ansWords) {
            const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            out = out.replace(new RegExp(`\\b${esc}\\b`, 'gi'), '＿＿＿');
            if (numMap650[w]) {
              out = out.replace(new RegExp(`(?<!\\d)${numMap650[w]}(?!\\d)`, 'g'), '＿＿');
            }
          }
          return out;
        }
        if (typeof window !== "undefined") window.p650MaskHintSpoiler = p650MaskHintSpoiler;

        function p655MaskJaHintSpoiler(jaText, qObj, ansText) {
          const raw = String(jaText || '');
          if (!raw) return '';
          let out = p650MaskHintSpoiler(raw, ansText);
          const expStr = String((qObj && qObj.exp) || '');
          const jaTokens = [];
          const parenRe = /[（(「『]([^）)「」『』]{2,30})[）)」』]/g;
          let pm;
          while ((pm = parenRe.exec(expStr)) !== null) {
            const inner = pm[1].trim();
            if (inner.length >= 2 && !/^[A-Za-z0-9\s.,!?-]+$/.test(inner)) jaTokens.push(inner);
          }
          const chunkRe = /[\u30A0-\u30FFー]{2,}|[\u4E00-\u9FFF]{2,}|[\u4E00-\u9FFF][\u3040-\u309F]{1,2}[\u4E00-\u9FFF\u30A0-\u30FFー]+/g;
          const stopJa = new Set(['本文', '正解', '内容', '問題', '確認', '答え', '表現', '意味', '理由', '説明', '英語', '日本語']);
          let cm;
          while ((cm = chunkRe.exec(expStr)) !== null) {
            if (!stopJa.has(cm[0])) jaTokens.push(cm[0]);
          }
          jaTokens.sort((a, b) => b.length - a.length);
          for (const tk of jaTokens) {
            if (out.includes(tk)) out = out.split(tk).join('＿＿＿');
          }
          if (out === raw) return '（答えの根拠になる文の訳は、解答後に表示されます）';
          return out;
        }
        if (typeof window !== "undefined") window.p655MaskJaHintSpoiler = p655MaskJaHintSpoiler;
        let qUsedHint650 = Boolean(typeof hintUsedMap655 !== 'undefined' && typeof st !== 'undefined' && st && hintUsedMap655[st.id]);

        renderQuizSection596 = (curRec) => {
          quizSection.innerHTML = '';
          const unlocked = isQuizUnlocked596(curRec);
          if (!unlocked) {
            quizSection.append(
              el('div', { class: 'p596-quiz-locked', style: 'font-weight:800;font-size:0.82rem;color:#475569;' }, '🔒 ③ 内容チェックは「① 聞く → ② 重ねて言う」を終えるとひらきます')
            );
            return;
          }
          if (curRec && curRec.quizPassed) {
            if (!qFeedback.children || !qFeedback.children.length) {
              const wasHint744 = Boolean(curRec.quizHintAssisted);
              qFeedback.appendChild(el('div', { style: wasHint744 ? 'color:#0369a1;font-weight:900;' : 'color:#047857;font-weight:900;' },
                wasHint744 ? '📖 ヒントを見て正解！（次はヒントなしで挑戦しよう）' : '⭕ クイズ正解！'));
              qFeedback.appendChild(el('div', { style: 'color:#334155;margin-top:2px;' }, qShuffled.exp));
            }
            quizSection.append(qFeedback);
            return;
          }
          quizSection.append(
            el('div', { style: 'font-weight:900;font-size:0.86rem;color:#065f46;margin-bottom:6px;' }, '📝 1問内容チェック：' + qShuffled.q),
            el('div', { style: 'display:grid;grid-template-columns:1fr;gap:6px;' },
              ...qShuffled.opts.map((op, oi) => el('button', {
                type: 'button', class: 'btn xs soft', style: 'text-align:left;padding:9px 10px;min-height:44px;',
                onclick: () => {
                  if (qAnswered && doneMap[st.id] && doneMap[st.id].done) return;
                  const ok = oi === qShuffled.ans;
                  if (ok) {
                    sfx.ok();
                    const prev = doneMap[st.id] || {};
                    const prevBest = prev.bestWpm || 0;
                    const isSil = !soundAllowed();
                    doneMap[st.id] = {
                      ...prev,
                      done: true,
                      silentDone: isSil ? true : prev.silentDone,
                      readAloudMaster: isSil ? prev.readAloudMaster : true,
                      quizPassed: true,
                      quizHintAssisted: qUsedHint650 ? true : false,
                      words: wc,
                      bestWpm: prevBest,
                      at: Date.now()
                    };
                    saveData();
                    qAnswered = true;
                    if (!isSil && !qUsedHint650) p67LaunchConfetti();
                    updatePrimaryButton();
                    qFeedback.innerHTML = '';
                    qFeedback.appendChild(el('div', { style: qUsedHint650 ? 'color:#0369a1;font-weight:900;' : 'color:#047857;font-weight:900;' },
                      qUsedHint650 ? '📖 ヒントを見て正解！（次はヒントなしで挑戦しよう）' : '⭕ クイズ正解！'));
                    qFeedback.appendChild(el('div', { style: 'color:#334155;margin-top:2px;' }, qShuffled.exp));
                    renderDoneBox(true);
                  } else {
                    sfx.ng();
                    qAnswered = false;
                    qUsedHint650 = true;
                    hintUsedMap655[st.id] = true;
                    qFeedback.innerHTML = '';
                    qFeedback.appendChild(el('div', { style: 'color:#b45309;font-weight:900;' }, '❌ おしい！答えのキーワードを隠したヒントを見て、もう一回選んでみよう'));
                    const ev455 = p455FindStoryEvidence(st, qShuffled);
                    if (ev455) {
                      const ansTxt650 = (qShuffled.opts && qShuffled.opts[qShuffled.ans]) || '';
                      const maskedEn = p650MaskHintSpoiler(ev455.en, ansTxt650);
                      const maskedJa = ev455.ja ? p655MaskJaHintSpoiler(ev455.ja, qShuffled, ansTxt650) : '';
                      qFeedback.appendChild(el('div', { class: 'p455-story-wrong-hint', style: 'margin-top:4px;padding:6px 8px;border-radius:8px;background:#fffbeb;border:1px solid #fcd34d;color:#78350f;line-height:1.5;' },
                        el('div', { style: 'font-weight:800;' }, `📖 本文のヒント：${maskedEn}`),
                        maskedJa ? el('div', { style: 'font-size:0.76rem;color:#92400e;margin-top:2px;' }, `（訳）${maskedJa}`) : null
                      ));
                    }
                  }
                }
              }, op))
            ),
            qFeedback
          );
        };
        renderQuizSection596(doneMap[st.id] || {});

        const evRef655 = p455FindStoryEvidence(st, st.quiz);
        const ansTxtRef655 = (st.quiz && Array.isArray(st.quiz.opts) && typeof st.quiz.ans === 'number' && st.quiz.opts[st.quiz.ans]) ? String(st.quiz.opts[st.quiz.ans]) : '';
        const sentTextPairs655 = [];

        const sentPanel61 = el('div', { id: 'p561StorySentPanel', class: 'p561-story-sent-panel' },
          el('div', { class: 'between', style: 'margin:10px 0 6px;gap:8px;align-items:center;flex-wrap:wrap;' },
            el('span', { style: 'font-size:0.76rem;color:#475569;font-weight:700;' }, soundAllowed() ? '💡 英文をタップすると、その1文だけ音声を再生します' : '💡 英文をタップすると、その文をハイライトします'),
            toggleJaBtn
          ),
          el('div', { style: 'display:flex;flex-direction:column;gap:6px;margin:6px 0 12px;' },
            ...st.sentences.map((row, idx) => {
              const displayEn = (slashOn && typeof api.toSlashReading === 'function') ? api.toSlashReading(row.en) : row.en;
              const isEvRow655 = Boolean(evRef655 && row.en === evRef655.en);
              const enLineEl = el('div', { style: 'font-weight:800;font-size:0.9rem;color:#0f172a;line-height:1.5;' }, `${soundAllowed() ? '🔊' : '📖'} ${idx + 1}. ${displayEn}`);
              const jaLineEl = showJa ? el('div', { style: 'font-size:0.8rem;color:#475569;margin-top:4px;' }, row.ja) : null;
              sentTextPairs655.push({
                isEv: isEvRow655,
                idx,
                enEl: enLineEl,
                jaEl: jaLineEl,
                rawEn: `${soundAllowed() ? '🔊' : '📖'} ${idx + 1}. ${displayEn}`,
                maskedEn: `${soundAllowed() ? '🔊' : '📖'} ${idx + 1}. ${p650MaskHintSpoiler(displayEn, ansTxtRef655)}`,
                rawJa: row.ja,
                maskedJa: p655MaskJaHintSpoiler(row.ja, st.quiz, ansTxtRef655)
              });
              const sb = el('button', {
                type: 'button',
                style: 'text-align:left;padding:10px 12px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;cursor:pointer;',
                onclick: () => {
                  if (overlapOn) { p101StopOverlap(); overlapOn = false; updatePrimaryButton(); }
                  hlStorySent(idx, 'model');
                  if (soundAllowed()) {
                    speakNow(row.en);
                    recordStoryAudio('heard');
                  }
                }
              },
                enLineEl,
                jaLineEl
              );
              sentNodes.push(sb);
              return sb;
            })
          )
        );

        const backToQuizBtn657 = el('button', {
          type: 'button',
          id: 'p657BackToQuizBtn',
          class: 'btn xs primary',
          style: 'width:100%;min-height:44px;margin-top:8px;font-weight:800;',
          onclick: () => {
            refOpenMap657[st.id] = false;
            const rf = $('p561StoryRefText');
            if (rf) rf.open = false;
            sfx.tap();
            if (quizSection && typeof quizSection.scrollIntoView === 'function') {
              quizSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          }
        }, '⬆️ 質問に戻る');
        const refTextBody61 = el('div', { id: 'p561StoryRefTextBody', style: 'margin-top:6px;' });
        const toolsDetails61 = el('details', { class: 'p242-story-tools', id: 'p242StoryTools', style: 'margin-top:10px;', open: toolsOpen, ontoggle: (ev) => { toolsOpen = !!(ev && ev.currentTarget && ev.currentTarget.open); } },
          el('summary', { class: 'p242-story-tools-summary' }, '🛠️ 追加トレーニング（スラッシュ / 発音診断 / スピード計測）'),
          el('div', { class: 'p242-story-tools-body' },
            el('button', {
              type: 'button', class: 'btn xs soft',
              onclick: () => { p101StopOverlap(); toolsOpen = true; showJa = !showJa; sfx.tap(); render(); }
            }, showJa ? '🇯🇵 日本語訳を隠す' : '🇯🇵 日本語訳を表示'),
            el('button', {
              type: 'button', class: 'btn xs ' + (slashOn ? 'primary' : 'soft'),
              'aria-pressed': String(slashOn),
              onclick: () => { p101StopOverlap(); toolsOpen = true; slashOn = !slashOn; sfx.tap(); render(); }
            }, slashOn ? '／ スラッシュ直読: ON' : '／ スラッシュ直読: OFF'),
            raBtn,
            el('button', {
              type: 'button', class: 'btn xs soft',
              style: 'background:#eef2ff;border-color:#a5b4fc;color:#3730a3;font-weight:800;',
              onclick: () => { p101StopOverlap(); p102OpenPronLabModal(st.sentences.map(x => x.en), 0, st.title); }
            }, '🎤 発音診断＆リンキング'),
            el('button', {
              type: 'button', class: 'btn xs soft',
              style: 'background:#fffbeb;border-color:#fcd34d;color:#92400e;font-weight:800;',
              onclick: () => { p101StopOverlap(); p111OpenReadAndLookUpModal(st.sentences, st.title); }
            }, '👀 リード＆ルックアップ')
          )
        );

        const sentHost61 = el('div', { id: 'p561StorySentHost' }, sentPanel61);

        syncWizardView61 = (curRec) => {
          const rec = curRec || {};
          const step = wizardStep61 || computeDefaultWizardStep61(rec);
          wizardStepMap657[st.id] = step;
          const isVoice = soundAllowed();
          const isQuizStep = isVoice ? (step === 3) : (step === 2);
          if (card && card.dataset) card.dataset.storyWizardStep = String(step);
          if (primaryBtn) primaryBtn.hidden = Boolean(isQuizStep && !rec.done);
          if (wizardBanner61) wizardBanner61.hidden = Boolean(isQuizStep && rec.done);
          if (backToQuizBtn657) backToQuizBtn657.hidden = Boolean(rec.done);
          if (isVoice) {
            wizardBanner61.textContent = step === 1
              ? 'ステップ 1/3：まずは英文を最後まで聞こう'
              : (step === 2
                ? ((rec.audioFallback && !rec.heard)
                  ? 'ステップ 2/3：本文を読んで確認しよう（読めたら内容チェックへ）'
                  : 'ステップ 2/3：お手本に重ねて声に出そう')
                : 'ステップ 3/3：下の1問内容チェックから1つ選んで答えよう');
          } else {
            wizardBanner61.textContent = step === 1
              ? 'ステップ 1/2：まずは本文を読んでみよう'
              : 'ステップ 2/2：下の1問内容チェックから1つ選んで答えよう';
          }
          quizSection.hidden = Boolean(!isQuizStep || rec.done);
          const refFold = $('p561StoryRefText') || (card.children && Array.from(card.children).find(c => c && c.id === 'p561StoryRefText'));
          if (refFold) refFold.hidden = !isQuizStep;
          sentHost61.hidden = isQuizStep;
          if (isQuizStep && sentPanel61.parentNode !== refTextBody61) {
            refTextBody61.innerHTML = '';
          refTextBody61.appendChild(sentPanel61);
          refTextBody61.appendChild(backToQuizBtn657);
          } else if (!isQuizStep && sentPanel61.parentNode !== sentHost61) {
            sentHost61.appendChild(sentPanel61);
          }
          const maskRefNow655 = isQuizStep && !rec.done;
          for (const pair of sentTextPairs655) {
            if (!pair.isEv) continue;
            if (pair.enEl) pair.enEl.textContent = maskRefNow655 ? pair.maskedEn : pair.rawEn;
            if (pair.jaEl) pair.jaEl.textContent = maskRefNow655 ? pair.maskedJa : pair.rawJa;
          }
        };

        card.append(
          el('div', { class: 'between', style: 'margin-bottom:6px;gap:6px;' },
            el('strong', { style: 'font-size:0.95rem;color:#0f172a;' }, `📖 ${st.title}`),
            el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'flex-shrink:0;min-height:44px;padding:6px 12px;font-weight:800;', onclick: () => { stopHear518(); if (raTicker) clearInterval(raTicker); close(); } }, '✕ とじる')
          ),
          el('div', { style: 'font-size:0.78rem;color:#475569;margin-bottom:4px;' }, `${st.titleJa} ｜ 🔑 ${st.theme} ｜ 約${estMin}分`),
          ruleLine,
          stepStrip,
          wizardBanner61,
          el('div', { class: 'k11-top-action-bar', style: 'display:flex;flex-direction:column;gap:6px;' },
            primaryBtn,
            audioFallbackBtn649,
            soundOffNotice
          ),
          doneBox,
          barWrap,
          raStatus,
          sentHost61,
          quizSection,
          el('details', {
            id: 'p561StoryRefText',
            class: 'p561-story-ref-fold',
            open: Boolean(refOpenMap657[st.id]),
            style: 'margin:6px 0;padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;',
            ontoggle: (ev) => {
              const isOpen = Boolean(ev && ev.currentTarget && ev.currentTarget.open);
              refOpenMap657[st.id] = isOpen;
              if (isOpen && !(doneMap[st.id] && doneMap[st.id].done)) {
                qUsedHint650 = true;
                hintUsedMap655[st.id] = true;
              }
            }
          },
            el('summary', { style: 'cursor:pointer;font-size:0.78rem;font-weight:800;color:#475569;list-style:none;min-height:36px;display:flex;align-items:center;' }, '📖 本文を見直す'),
            refTextBody61
          ),
          toolsDetails61
        );
        if (doneMap[st.id] && doneMap[st.id].done) {
          renderDoneBox(false);
        }
        syncWizardView61(doneMap[st.id] || {});
      };

      render();
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);
    }
    function p95OpenLearningMethodModal() {
      const old = $('p95MethodModal'); if (old) old.remove();
      const backdrop = el('div', { id: 'p95MethodModal', class: 'p35-modal-backdrop' });
      const card = el('div', { class: 'p35-modal-card', style: 'width:min(540px,100%);max-height:86vh;overflow-y:auto;' });
      const close = () => backdrop.remove();
      const items = [
        { icon: '📖', title: '① 単語・熟語 → ② 文法（確認＋2問アウトプット） → ③ 長文', desc: '次の長文に出る単語を覚え、カギ文法を30秒確認→2問だけ語順で組み立ててから読むから、「さっき自分で作った文法と単語がそのまま読めた！」が毎回起きて定着します（全49長文対応）。' },
        { icon: '🔀', title: '選択肢は毎回シャッフルで「本当の実力」だけが残る', desc: '同じ問題が出ても4択の並び順が毎回変わるため、「右上だったな」という場所の暗記を防ぎ、本番の初見問題でも迷わず正解できる力がつきます。' },
        { icon: '🧭', title: 'ホームの1ボタンを毎日押すだけで全範囲を抜け漏れゼロ', desc: '1回10問（長文2題）の集中しやすい量に自動分割し、短文・語順・長文・リスニング・英作文・スペル・面接・単語まで全領域の残数を自動で回します。' },
        { icon: '🔥', title: 'まちがえた問題だけ自動リベンジ＆克服を見える化', desc: 'ミスした問題や関連文法だけを自動で優先出題。「前できなかった問題ができるようになった！」瞬間を成長メーターに記録します。' }
      ];
      card.append(
        el('div', { class: 'between', style: 'margin-bottom:8px;' },
          el('strong', { style: 'color:#065f46;font-size:0.98rem;' }, '✨ このアプリを信じて進めるだけで伸びる4つのしくみ'),
          el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: close }, '✕ とじる')
        ),
        el('p', { style: 'font-size:0.82rem;color:#475569;margin:0 0 10px;' }, 'Eigo Flow は学習科学にもとづき、迷わず最短で100点レベルに届くよう設計されています。毎日ホームの「今やること」を1タップするだけで大丈夫です！'),
        ...items.map(it => el('div', { style: 'padding:9px 11px;border-radius:11px;background:#f8fafc;border:1px solid #e2e8f0;margin-bottom:8px;' },
          el('div', { style: 'font-weight:900;font-size:0.86rem;color:#0f172a;' }, `${it.icon} ${it.title}`),
          el('div', { style: 'font-size:0.79rem;color:#475569;margin-top:3px;line-height:1.5;' }, it.desc)
        )),
        el('button', { type: 'button', class: 'btn primary', style: 'width:100%;margin-top:4px;', onclick: close }, 'よし、今日も1セット進める！')
      );
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);
    }


    return {
      p93ComputeG54MasteryBreakdown,
      p91ComputeG3MasteryBreakdown,
      p100BuildExamRoadmapBox,
      p100OpenStoryLibraryModal,
      p95OpenLearningMethodModal
    };
  }

  global.EigoFlowStoryRoadmap = { create };
})(window);
