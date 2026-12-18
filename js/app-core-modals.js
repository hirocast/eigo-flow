// 役割: 文法図鑑・1語エピソード・隠れ論点解説・復習ダッシュボード・Read&LookUp/高速語彙モーダルを担当する
// 公開する関数: window.EigoFlowCoreModals (create, p111Ctx, p111OpenReadAndLookUpModal, p111OpenSentenceDictationModal, p111OpenRapidVocabModal, p109BuildWordEpisodeBox, p109RenderKfStockTip, p108PickFirstCoreTarget, p108BuildHiddenCoreBox, p107OpenCoreLogicModal, p106OpenLeechModal, p106BuildMemoryDashboardBox)
// 依存先: window.EIGO_FLOW_CORE_LOGIC_DATA, window.EIGO_FLOW_STUDY_SUITE, window.EIGO_FLOW_CORE_WORD_EPISODES, window.EigoFlowFSRS, window.EigoFlowApp
(function (global) {
  'use strict';

  const LS_CORE_QUIZ_SEEN_KEY = 'eigo_flow_core_quiz_seen_v1';
  const LS_GRAMMAR_MISS_NEXTDAY_KEY = 'eigo_flow_grammar_miss_nextday_v1';

  function shuffleSingleQuizChoice(item) {
    if (!item || !Array.isArray(item.opts) || item.opts.length < 2) return item;
    const indexed = item.opts.map((text, idx) => ({ text, isAns: idx === item.ans }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = indexed[i]; indexed[i] = indexed[j]; indexed[j] = tmp;
    }
    const newAns = indexed.findIndex(x => x.isAns);
    return { ...item, opts: indexed.map(x => x.text), ans: newAns >= 0 ? newAns : item.ans };
  }

  function shuffleCoreQuizSet(rawQs, prevAnsSeq, shuffleFn) {
    if (!Array.isArray(rawQs) || !rawQs.length) return [];
    const doOne = (q) => {
      const copy = { q: q.q, opts: q.opts.slice(), ans: q.ans, why: q.why };
      return (typeof shuffleFn === 'function') ? shuffleFn(copy) : shuffleSingleQuizChoice(copy);
    };
    const prevKey = Array.isArray(prevAnsSeq) && prevAnsSeq.length ? prevAnsSeq.join(',') : '';
    let best = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = rawQs.map(doOne);
      best = cand;
      const seq = cand.map(x => x.ans);
      const allSame = seq.length >= 2 && seq.every(v => v === seq[0]);
      const sameAsPrev = prevKey && seq.join(',') === prevKey;
      if (!allSame && !sameAsPrev) return cand;
    }
    // Deterministic fallback: rotate first item if allSame or sameAsPrev still occurred
    if (best && best.length >= 2 && Array.isArray(best[0].opts) && best[0].opts.length >= 2) {
      const it0 = best[0];
      const opts = it0.opts.slice();
      const first = opts.shift();
      opts.push(first);
      const nextAns = (it0.ans - 1 + opts.length) % opts.length;
      best[0] = { ...it0, opts, ans: nextAns };
    }
    return best || [];
  }

  const lastQuizAnsSeqByTheme = {};

  function normalizeQuestionKey(text) {
    return String(text || '').toLowerCase().replace(/[\s\u3000]+/g, ' ').replace(/[.,?!'"()（）【】]/g, '').trim();
  }

  function loadCoreQuizSeen() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_CORE_QUIZ_SEEN_KEY) : null;
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }

  function recordCoreQuizSeen(themeId, items, localDateStr) {
    if (!Array.isArray(items) || !items.length) return [];
    const cur = loadCoreQuizSeen();
    const dStr = String(localDateStr || '');
    const next = cur.slice();
    items.forEach((it, idx) => {
      if (!it || typeof it !== 'object') return;
      const key = normalizeQuestionKey(it.q || it.prompt || it.en || '');
      const id = it.id ? String(it.id) : (String(themeId || 'core') + ':' + idx);
      if (!key && !id) return;
      if (!next.some(x => x && ((key && x.key === key) || (it.id && x.id === id)))) {
        next.push({ id, key, themeId: String(themeId || ''), date: dStr });
      }
    });
    const trimmed = next.slice(-200);
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(LS_CORE_QUIZ_SEEN_KEY, JSON.stringify(trimmed)); } catch (_) {}
    return trimmed;
  }

  function filterPracticeDuplicates(practiceItems, seenOverride) {
    if (!Array.isArray(practiceItems) || !practiceItems.length) return Array.isArray(practiceItems) ? practiceItems : [];
    const seen = Array.isArray(seenOverride) ? seenOverride : loadCoreQuizSeen();
    if (!seen.length) return practiceItems;
    const idSet = new Set();
    const keySet = new Set();
    seen.forEach(s => {
      if (!s) return;
      if (s.id) idSet.add(String(s.id));
      if (s.key) keySet.add(String(s.key));
    });
    const filtered = practiceItems.filter(it => {
      if (!it || typeof it !== 'object') return true;
      if (it.id && idSet.has(String(it.id))) return false;
      const k = normalizeQuestionKey(it.q || it.prompt || it.en || '');
      if (k && keySet.has(k)) return false;
      return true;
    });
    return filtered.length ? filtered : practiceItems;
  }

  function extractGrammarTag(item) {
    if (!item || typeof item !== 'object') return '';
    const raw = item.grammarTag || item.grammar || item.grammarPoint || item.cat || item.category || item.tag || item.topic || '';
    return String(raw || '').trim();
  }

  function loadPracticeGrammarMisses() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_GRAMMAR_MISS_NEXTDAY_KEY) : null;
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }

  function recordPracticeGrammarMiss(item, source, localDateStr) {
    const tag = extractGrammarTag(item);
    if (!tag) return false;
    const dStr = String(localDateStr || '');
    const cur = loadPracticeGrammarMisses();
    const exists = cur.some(x => x && x.tag === tag && x.date === dStr);
    if (!exists) {
      cur.push({ tag, date: dStr, source: String(source || 'eiken'), itemId: String((item && item.id) || '') });
    }
    const trimmed = cur.slice(-100);
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(LS_GRAMMAR_MISS_NEXTDAY_KEY, JSON.stringify(trimmed)); } catch (_) {}
    return true;
  }

  function getNextDayGrammarMisses(todayStr, listOverride) {
    const today = String(todayStr || '');
    const list = Array.isArray(listOverride) ? listOverride : loadPracticeGrammarMisses();
    if (!today || !list.length) return [];
    return list.filter(x => x && x.tag && x.date && String(x.date) < today);
  }

  // Phase 342 (#168 Step 2): Explicit pedagogical prerequisite order per grade for zero-start learners
  const GRADE_PREREQ_GRAMMAR_ORDER = {
    '5': ['articles'],
    '4': ['past_distance', 'modals', 'conjunctions', 'to_vs_ing', 'if_when_present'],
    '3': ['five_patterns', 'comparison', 'passive', 'present_perfect', 'indirect_q', 'participle', 'relative']
  };

  function getPrereqGrammarRank(item) {
    const g = String((item && item.grade) || '').replace(/[^0-9]/g, '');
    const seq = GRADE_PREREQ_GRAMMAR_ORDER[g] || [];
    const idx = seq.indexOf(item && item.id);
    return idx >= 0 ? idx : 999;
  }

  function pickTodayGrammarCore(CL, clearedMap, opts) {
    const list = (CL && Array.isArray(CL.GRAMMAR_CORES)) ? CL.GRAMMAR_CORES : [];
    if (!list.length) return { item: null, reason: '' };
    const cm = (clearedMap && typeof clearedMap === 'object') ? clearedMap : {};
    const o = (opts && typeof opts === 'object') ? opts : {};
    const pref = String(o.preferredCategory || '').trim();
    const targetGrade = String(o.grade || '').replace(/[^0-9]/g, '');

    if (pref) {
      const prefLower = pref.toLowerCase();
      const matched = list.filter(g => {
        const hay = (String(g.title || '') + ' ' + String(g.core || '') + ' ' + String(g.id || '')).toLowerCase();
        return hay.includes(prefLower) || prefLower.split(/[・／\s]/).some(k => k.length >= 2 && hay.includes(k));
      });
      if (matched.length) {
        const chosen = matched.find(g => !cm[g.id]) || matched[0];
        return {
          item: chosen,
          reason: o.reason || ('最近まちがえた「' + chosen.title + '」をここで確認しよう')
        };
      }
    }

    if (targetGrade) {
      const gradeUncleared = list
        .filter(g => String(g.grade || '') === targetGrade && !cm[g.id])
        .sort((a, b) => getPrereqGrammarRank(a) - getPrereqGrammarRank(b))[0];
      if (gradeUncleared) {
        return {
          item: gradeUncleared,
          reason: o.reason || ('英検' + gradeUncleared.grade + '級で未確認の「' + gradeUncleared.title + '」を今日おさえよう')
        };
      }
    }

    const gradeRank = (g) => {
      const n = Number(g.grade);
      if (n === 5) return 1;
      if (n === 4) return 2;
      if (n === 3) return 3;
      return 4;
    };
    const anyUncleared = list
      .filter(g => !cm[g.id])
      .sort((a, b) => (gradeRank(a) - gradeRank(b)) || (getPrereqGrammarRank(a) - getPrereqGrammarRank(b)))[0];
    if (anyUncleared) {
      return {
        item: anyUncleared,
        reason: o.reason || ('未確認の「' + anyUncleared.title + '」を今日1項目だけ確認しよう')
      };
    }

    const oldest = list.slice().sort((a, b) => String(cm[a.id] || '').localeCompare(String(cm[b.id] || '')))[0];
    return {
      item: oldest,
      reason: o.reason || ('前にクリアした「' + oldest.title + '」を1分で復習しよう')
    };
  }

  function create(app) {
    const {
      getLocalDateStr, $, el, saveData, soundAllowed, sfx, speakNow, toast, kmState, p104RecordFsrs, p105StartFsrsDueReview, p90ShuffleChoiceItem, p102DetectConnectedSpeech, p102OpenPronLabModal
    } = app;

    // Phase 107-108: Seki Masao Method Core-Image SVG, 10-Verb Encyclopedia,
    // Hidden-Point W-Explanation (S3), Instant 3Q Reason Quiz (S6), & Miss/Leech Jump (S7)
    // =========================================================================
    // Phase 111: Studysapuri / Seki Masao 4-Skill Suite wrappers (S9/S10/S11 -> js/study-suite.js)
    function p111Ctx() {
      return { el, $, sfx, toast, soundAllowed, speakNow, kmState, saveData, p104RecordFsrs, p102OpenPronLabModal, p102DetectConnectedSpeech, p109BuildWordEpisodeBox, EIKEN_EXAM_DATA: app.EIKEN_EXAM_DATA };
    }
    function p111OpenReadAndLookUpModal(items, title) {
      if (window.EigoFlowStudySuite) window.EigoFlowStudySuite.openReadAndLookUpModal(p111Ctx(), items, title);
    }
    function p111OpenSentenceDictationModal(scriptText, title) {
      if (window.EigoFlowStudySuite) window.EigoFlowStudySuite.openSentenceDictationModal(p111Ctx(), scriptText, title);
    }
    function p111OpenRapidVocabModal(grade) {
      if (window.EigoFlowStudySuite) window.EigoFlowStudySuite.openRapidVocabModal(p111Ctx(), grade);
    }

    // Phase 109 (S8): Stock-Method Word Episode (etymology / memory hook / collocations)
    function p109BuildWordEpisodeBox(textOrWord, compact) {
      const CL = window.EIGO_FLOW_CORE_LOGIC;
      if (!CL || typeof CL.findWordEpisode !== 'function') return null;
      const eps = CL.findWordEpisode(textOrWord);
      if (!eps || !eps.length) return null;
      const ep = eps[0];
      return el('div', {
        class: 'p109-word-ep-box',
        style: 'margin-top:7px;padding:' + (compact ? '7px 9px;' : '9px 11px;') + 'border-radius:10px;background:#f0fdf4;border:1px solid #86efac;font-size:0.75rem;color:#14532d;text-align:left;'
      },
        el('div', { class: 'between', style: 'gap:6px;flex-wrap:wrap;margin-bottom:3px;' },
          el('span', { style: 'font-weight:900;color:#166534;' }, `📖 Stock記憶フック：${ep.w}（${ep.ja}）`),
          el('button', {
            type: 'button',
            style: 'background:none;border:none;padding:0;font-size:0.7rem;font-weight:800;color:#15803d;text-decoration:underline;cursor:pointer;',
            onclick: () => { sfx.tap(); p107OpenCoreLogicModal('word', ep.w); }
          }, '図鑑で詳しく →')
        ),
        el('div', { style: 'line-height:1.45;color:#166534;' }, `🧩 語源の核：${ep.root}`),
        el('div', { style: 'line-height:1.45;color:#334155;margin-top:2px;' }, `💡 ${ep.memoryHook}`),
        el('div', { style: 'display:flex;flex-wrap:wrap;gap:5px;margin-top:5px;' },
          ...(ep.collocations || []).map(c => {
            const idleChipTxt = `🤝 ${c.en}（${c.ja}）${soundAllowed() ? ' 🔊' : ''}`;
            const chipBtn = el('button', {
              type: 'button',
              class: 'p512-colloc-chip',
              style: 'padding:3px 8px;border-radius:99px;background:#ffffff;border:1px solid #86efac;font-size:0.7rem;font-weight:800;color:#14532d;cursor:pointer;'
            }, idleChipTxt);
            chipBtn.dataset.idleLabel = idleChipTxt;
            chipBtn.dataset.playing = '0';
            chipBtn.onclick = () => {
              if (!soundAllowed()) { toast('🤫 声なしモード中'); return; }
              if (chipBtn.dataset.playing === '1') {
                if (typeof app.stopSpeech === 'function') app.stopSpeech();
                else if (typeof speechSynthesis !== 'undefined') { try { speechSynthesis.cancel(); } catch (_) {} }
                chipBtn.dataset.playing = '0';
                chipBtn.classList.remove('is-speaking');
                chipBtn.textContent = idleChipTxt;
                return;
              }
              if (typeof document !== 'undefined' && document.querySelectorAll) {
                document.querySelectorAll('.p512-colloc-chip.is-speaking').forEach(other => {
                  other.dataset.playing = '0';
                  other.classList.remove('is-speaking');
                  if (other.dataset.idleLabel) other.textContent = other.dataset.idleLabel;
                });
              }
              sfx.tap();
              chipBtn.dataset.playing = '1';
              chipBtn.classList.add('is-speaking');
              chipBtn.textContent = `■ 止める（${c.en}）`;
              const resetChip = () => {
                chipBtn.dataset.playing = '0';
                chipBtn.classList.remove('is-speaking');
                chipBtn.textContent = idleChipTxt;
              };
              const timer = setTimeout(resetChip, Math.min(8000, Math.max(1800, String(c.en || '').length * 140)));
              speakNow(c.en, undefined, () => { clearTimeout(timer); resetChip(); });
            };
            return chipBtn;
          })
        )
      );
    }

    function p109RenderKfStockTip(enWord) {
      const fb = $('kfFeedback');
      if (!fb || !fb.parentNode) return;
      let tip = $('kfStockTip');
      if (!tip) {
        tip = el('div', { id: 'kfStockTip', style: 'margin-top:4px;' });
        fb.insertAdjacentElement('afterend', tip);
      }
      tip.innerHTML = '';
      if (!enWord) return;
      const box = p109BuildWordEpisodeBox(enWord, true);
      if (box) tip.appendChild(box);
    }

    function p108PickFirstCoreTarget(text) {
      const CL = window.EIGO_FLOW_CORE_LOGIC;
      if (!CL || typeof CL.findCoreByText !== 'function') return null;
      const hits = CL.findCoreByText(text);
      if (hits.grammar && hits.grammar.length) {
        const g = CL.GRAMMAR_CORES.find(x => x.id === hits.grammar[0]);
        if (g) return { tab: 'grammar', id: g.id, label: `文法：${g.title}`, core: g.core };
      }
      if (hits.preps && hits.preps.length) {
        const p = CL.PREPOSITION_CORES.find(x => x.p === hits.preps[0]);
        if (p) return { tab: 'prep', id: p.p, label: `前置詞 ${p.p}`, core: p.core };
      }
      if (hits.verbs && hits.verbs.length) {
        const v = CL.VERB_CHARACTERS.find(x => x.v === hits.verbs[0]);
        if (v) return { tab: 'verb', id: v.v, label: `動詞 ${v.v}`, core: v.core };
      }
      return null;
    }

    // Phase 108 + 110 (S3 + S7 + S13): Deduplicated Hidden-Point W-explanation + Direct Wrong-Option Core Contrast
    function p108BuildHiddenCoreBox(item, isOk, chosenText) {
      const CL = window.EIGO_FLOW_CORE_LOGIC;
      if (!CL || typeof CL.findCoreByText !== 'function' || !item) return null;
      const ansWord = (Array.isArray(item.opts) && typeof item.ans === 'number')
        ? String(item.opts[item.ans] || '')
        : (typeof item.ans === 'string' ? item.ans : '');
      const ansLow = ansWord.trim().toLowerCase();
      const filledQ = item.q
        ? String(item.q).replace(/\(\s*\)|___+/g, ansWord || ' ')
        : '';
      const isListeningCore = item._part === 'listening';
      const lisPool = isListeningCore ? [item.script || '', Array.isArray(item.audio) ? item.audio.map(a => (a && (a.text || a.t)) || a || '').join(' ') : ''].filter(Boolean).join(' ') : '';
      const enText = isListeningCore ? lisPool : [item.full || '', filledQ, ansWord].filter(Boolean).join(' ');
      if (!enText.trim()) return null;
      const inListeningBody = (tok) => {
        if (!isListeningCore) return true;
        const t = String(tok || '').trim();
        if (!t) return false;
        const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp('\\b' + esc + '\\b', 'i').test(lisPool);
      };
      // #492: Listening & reading test comprehension, not unrelated grammar/pronoun/spelling templates
      if (isListeningCore || item._part === 'reading') return null;
      const isIdk492 = !isOk && (!chosenText || chosenText === '（分からない）' || chosenText === '分からない');
      const chosenLow = isIdk492 ? '' : String(chosenText || '').trim().toLowerCase();
      const inChoicePair = (tok) => {
        const t = String(tok || '').trim().toLowerCase();
        return !!t && (t === ansLow || t === chosenLow);
      };

      // S7 + S13: Direct Wrong-Option vs Right-Option Core Contrast on miss (skip when IDK)
      const contrast = (!isOk && !isIdk492 && chosenText && ansWord && typeof CL.compareWrongVsRight === 'function')
        ? CL.compareWrongVsRight(chosenText, ansWord, enText)
        : null;

      const hits = CL.findCoreByText(enText);
      const chips = [];
      const isG5Item578 = String(item.grade || '') === '5' || /^(?:ev5|eo5|e5|g5)/i.test(String(item.id || ''));
      const isSoThat578 = /\bso\b[\s\S]*\bthat\b/i.test(enText);
      const isVerbLike578 = /\b(?:do|does|did|don't|doesn't|would|i|you|we|they|to)\s+like\b/i.test(enText);
      if (hits.grammar && hits.grammar.length) {
        const gBlocked578 = (gid) => {
          const s = String(gid || '').toLowerCase();
          if (isG5Item578 && /indirect|relative|passive|perfect|participle|subjunctive/.test(s)) return true;
          if (isSoThat578 && /indirect|relative/.test(s)) return true;
          return false;
        };
        const gHit578 = hits.grammar.find(gid => !gBlocked578(gid));
        const g = gHit578 ? CL.GRAMMAR_CORES.find(x => x.id === gHit578) : null;
        if (g) chips.push({ tab: 'grammar', id: g.id, icon: '🧠', title: g.title, core: g.core });
      }
      // S3 precision: prefer a preposition OTHER than the exact answer word so it is genuinely a "hidden point"
      if (hits.preps && hits.preps.length) {
        const validPreps = hits.preps.filter(p => inListeningBody(p) && !(isVerbLike578 && String(p).toLowerCase() === 'like'));
        const pickP = isOk ? validPreps.find(p => p.toLowerCase() !== ansLow) : validPreps.find(inChoicePair);
        if (pickP) {
          const p = CL.PREPOSITION_CORES.find(x => x.p === pickP);
          if (p) chips.push({ tab: 'prep', id: p.p, icon: '🧭', title: `前置詞 ${p.p}`, core: p.core });
        }
      }
      if (hits.verbs && hits.verbs.length) {
        const validVerbs = hits.verbs.filter(inListeningBody);
        const pickV = isOk ? validVerbs.find(v => v.toLowerCase() !== ansLow) : validVerbs.find(inChoicePair);
        if (pickV) {
          const v = CL.VERB_CHARACTERS.find(x => x.v === pickV);
          if (v) chips.push({ tab: 'verb', id: v.v, icon: '🦸', title: `動詞 ${v.v}`, core: v.core });
        }
      }
      if (typeof CL.findWordEpisode === 'function') {
        const epTarget = isListeningCore ? lisPool : (!isOk ? (isIdk492 ? ansWord : [ansWord, chosenText].filter(Boolean).join(' ')) : enText);
        const eps = (epTarget ? CL.findWordEpisode(epTarget) : []).filter(e => e && inListeningBody(e.w));
        if (eps && eps.length) {
          const ep = isOk ? (eps.find(e => e.w.toLowerCase() !== ansLow) || eps[0]) : eps[0];
          const col0 = (ep.collocations && ep.collocations[0]) ? ` ／ 相棒：${ep.collocations[0].en}` : '';
          chips.push({ tab: 'word', id: ep.w, icon: '📖', title: `単語 ${ep.w}`, core: `${ep.root}${col0}` });
        }
      }
      if (!contrast && !chips.length) return null;

      return el('div', {
        class: 'p108-hidden-core-box',
        style: isOk
          ? 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;font-size:0.76rem;color:#312e81;'
          : 'margin-top:8px;padding:9px 11px;border-radius:10px;background:#fffbeb;border:1.5px solid #f59e0b;font-size:0.77rem;color:#78350f;'
      },
        contrast
          ? el('div', { style: 'margin-bottom:8px;padding:8px 10px;border-radius:9px;background:#ffffff;border:1.5px solid #fb7185;' },
              el('div', { style: 'font-weight:900;color:#be123c;margin-bottom:4px;' }, '⚖️ 誤答NG対比（なぜ選んだ選択肢はイメージとズレる？）'),
              el('div', { style: 'font-size:0.75rem;color:#9f1239;line-height:1.45;' }, `❌ あなたの選択「${contrast.wrong}」：${contrast.wrongCore}`),
              el('div', { style: 'font-size:0.75rem;color:#065f46;font-weight:800;line-height:1.45;margin-top:2px;' }, `⭕ 正解「${contrast.right}」：${contrast.rightCore}`),
              el('div', { style: 'font-size:0.74rem;color:#1e293b;margin-top:4px;padding:4px 7px;border-radius:6px;background:#fef3c7;font-weight:700;' }, `💡 決定的な違い：${contrast.diff}`)
            )
          : null,
        chips.length
          ? el('div', null,
              el('div', { style: 'font-weight:900;margin-bottom:5px;' },
                isOk
                  ? '✨ ついでに回収！隠れポイント（1問で2倍定着・タップで図解）'
                  : '🧠 イメージ図解で納得（タップで解説へ）'
              ),
              el('div', { style: 'display:flex;flex-direction:column;gap:5px;' },
                ...chips.slice(0, 1).map(c => el('button', {
                  type: 'button',
                  class: 'ek-explain-diagram-btn',
                  'data-ek-diagram-btn': '1',
                  style: 'text-align:left;padding:6px 9px;border-radius:8px;background:#ffffff;border:1px solid ' + (isOk ? '#c7d2fe' : '#fcd34d') + ';cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;',
                  onclick: () => { sfx.tap(); p107OpenCoreLogicModal(c.tab, c.id); }
                },
                  el('div', { style: 'line-height:1.4;' },
                    el('span', { style: 'font-weight:900;color:#1e1b4b;margin-right:6px;' }, `${c.icon} ${c.title}`),
                    el('span', { style: 'color:#475569;font-size:0.72rem;' }, c.core)
                  ),
                  el('span', { style: 'font-size:0.7rem;font-weight:800;color:#4f46e5;flex-shrink:0;' }, '図解 →')
                ))
              )
            )
          : null
      );
    }

    function p107OpenCoreLogicModal(initialTab, focusId, opts) {
      const CL = window.EIGO_FLOW_CORE_LOGIC;
      if (!CL) { toast('文法イメージデータを読み込み中です'); return; }
      const modalOpts = (opts && typeof opts === 'object') ? opts : {};
      let activeTab = (initialTab === 'prep' || initialTab === 'verb' || initialTab === 'word') ? initialTab : 'grammar';
      const initialFocusWord = (activeTab === 'word' && focusId) ? String(focusId).replace(/^word_/i, '').trim() : '';
      let wordFilter = initialFocusWord;
      let activeQuiz = null; // Phase 108 (S6): inline 3-question reason quiz state
      let showAllGrammarList = Boolean(modalOpts.showAll);
      let selectedGrammarId = focusId || null;
      let dlg = $('p107CoreLogicDlg');
      if (!dlg) {
        dlg = el('dialog', { id: 'p107CoreLogicDlg', class: 'dlg ef-fullscreen-sheet' });
        document.body.appendChild(dlg);
      }

      const getClearedMap = () => {
        const ks = kmState();
        if (!ks.coreQuizCleared || typeof ks.coreQuizCleared !== 'object') ks.coreQuizCleared = {};
        return ks.coreQuizCleared;
      };

      const getQuizScoresMap = () => {
        const ks = kmState();
        if (!ks.coreQuizScores || typeof ks.coreQuizScores !== 'object') ks.coreQuizScores = {};
        return ks.coreQuizScores;
      };

      const saveCoreQuizResult = (themeId, okCount, totalCount) => {
        if (!themeId || !totalCount) return;
        const sm = getQuizScoresMap();
        const prev = (sm[themeId] && typeof sm[themeId] === 'object') ? sm[themeId] : {};
        sm[themeId] = {
          lastOk: okCount,
          bestOk: Math.max(Number(prev.bestOk || 0), okCount),
          total: totalCount,
          attempts: Number(prev.attempts || 0) + 1,
          lastAt: getLocalDateStr(new Date())
        };
      };

      const speakSample = (enText) => {
        sfx.tap();
        const clean = String(enText || '').split('（')[0].trim();
        if (!clean) return;
        if (soundAllowed()) { speakNow(clean); }
        else { toast('🤫 声なしモード中（右上スピーカーで音声ON）'); }
      };

      const startPrepVerbQuiz = (key, title) => {
        const rawQs = (CL.PREP_VERB_QUIZZES && Array.isArray(CL.PREP_VERB_QUIZZES[key])) ? CL.PREP_VERB_QUIZZES[key] : [];
        if (!rawQs.length) { toast('クイズを準備中です'); return; }
        const items = shuffleCoreQuizSet(rawQs, lastQuizAnsSeqByTheme[key], p90ShuffleChoiceItem);
        lastQuizAnsSeqByTheme[key] = items.map(x => x.ans);
        recordCoreQuizSeen(key, items, getLocalDateStr(new Date()));
        activeQuiz = {
          themeId: key,
          title,
          grade: '3',
          items,
          origTotal: items.length,
          missed: [],
          retryingMissed: false,
          idx: 0,
          ok: 0,
          answered: false,
          chosenIdx: -1,
          qStartMs: Date.now(),
          done: false
        };
        render();
      };

      const startCoreQuiz = (g) => {
        const rawQs = (CL.CORE_QUIZZES && Array.isArray(CL.CORE_QUIZZES[g.id])) ? CL.CORE_QUIZZES[g.id] : [];
        if (!rawQs.length) { toast('このテーマのクイズを準備中です'); return; }
        const items = shuffleCoreQuizSet(rawQs, lastQuizAnsSeqByTheme[g.id], p90ShuffleChoiceItem);
        lastQuizAnsSeqByTheme[g.id] = items.map(x => x.ans);
        recordCoreQuizSeen(g.id, items, getLocalDateStr(new Date()));
        activeQuiz = {
          themeId: g.id,
          title: g.title,
          grade: g.grade || '3',
          items,
          origTotal: items.length,
          missed: [],
          retryingMissed: false,
          idx: 0,
          ok: 0,
          answered: false,
          chosenIdx: -1,
          qStartMs: Date.now(),
          done: false
        };
        render();
      };

      const renderQuizView = () => {
        const qz = activeQuiz;
        const wrap = el('div', { style: 'display:flex;flex-direction:column;gap:10px;margin-top:10px;' });
        if (qz.done) {
          const allOk = qz.ok === qz.items.length && (!Array.isArray(qz.missed) || qz.missed.length === 0);
          const totalForLabel = Number(qz.origTotal) || qz.items.length;
          const scoreRec = getQuizScoresMap()[qz.themeId] || null;
          const bestLine = (scoreRec && scoreRec.bestOk > 0)
            ? `（クリア条件：全${totalForLabel}問正解 ／ ベスト：${scoreRec.bestOk}/${totalForLabel}問）`
            : `（クリア条件：全${totalForLabel}問正解）`;
          const goHome = () => {
            sfx.tap();
            activeQuiz = null;
            try { dlg.close(); } catch (_) {}
            try { if (typeof app.renderHome === 'function') app.renderHome(); } catch (_) {}
            try { if (typeof window.renderHome === 'function') window.renderHome(); } catch (_) {}
          };
          const goNextSheet = () => {
            sfx.tap();
            activeQuiz = null;
            try { dlg.close(); } catch (_) {}
            if (typeof window.p116RunNextPrint === 'function') {
              window.p116RunNextPrint();
            } else {
              try { if (typeof app.renderHome === 'function') app.renderHome(); } catch (_) {}
              try { if (typeof window.renderHome === 'function') window.renderHome(); } catch (_) {}
            }
          };
          const retryMissedQuiz = () => {
            sfx.tap();
            const missedQs = (Array.isArray(qz.missed) && qz.missed.length) ? qz.missed.slice() : qz.items.slice();
            activeQuiz = {
              ...qz,
              items: missedQs,
              missed: [],
              retryingMissed: true,
              idx: 0,
              ok: 0,
              answered: false,
              chosenIdx: -1,
              qStartMs: Date.now(),
              done: false
            };
            render();
          };
          const retryQuiz = () => {
            sfx.tap();
            const g = CL.GRAMMAR_CORES.find(x => x.id === qz.themeId);
            if (g) startCoreQuiz(g); else startPrepVerbQuiz(qz.themeId, qz.title);
            if (activeQuiz) activeQuiz.isRetry = true;
          };
          const reviewGuide = () => {
            sfx.tap();
            activeQuiz = null;
            if (CL.GRAMMAR_CORES.some(x => x.id === qz.themeId)) {
              selectedGrammarId = qz.themeId;
              showAllGrammarList = false;
            }
            render();
          };
          const printNote605 = (allOk && qz._printCounted)
            ? '✅ 今日のプリント +1枚完了（ホームの枚数に反映済み）'
            : (allOk && qz.isRetry ? '🔁 復習完了（再挑戦のため今日の枚数には重複加算しません）' : '');
          const missCnt = Array.isArray(qz.missed) ? qz.missed.length : Math.max(0, qz.items.length - qz.ok);
          wrap.appendChild(
            el('div', {
              style: 'padding:16px;border-radius:14px;text-align:center;background:' + (allOk ? '#ecfdf5;border:1.5px solid #34d399;' : '#fffbeb;border:1.5px solid #fbbf24;')
            },
              el('div', { style: 'font-size:1.15rem;font-weight:900;color:' + (allOk ? '#065f46;' : '#92400e;') },
                allOk
                  ? (qz.retryingMissed ? `🎉 間違えた問題をすべて解き直し完了！クリア！` : `🎉 ${qz.items.length}/${qz.items.length} 全問正解！理解チェッククリア！`)
                  : `⚡ 結果：${qz.ok} / ${qz.items.length} 問正解（あと${missCnt}問を直してクリアしよう）`
              ),
              el('div', { style: 'font-size:0.74rem;font-weight:800;color:#475569;margin-top:4px;' }, bestLine),
              printNote605 ? el('div', { class: 'p605-print-counted-note', style: 'font-size:0.76rem;font-weight:800;color:#0f766e;margin-top:4px;' }, printNote605) : null,
              el('div', { style: 'font-size:0.78rem;color:#334155;margin-top:6px;line-height:1.5;' },
                allOk
                  ? `「${qz.title}」の理解確認クリア！このまま次のシートへ進もう。`
                  : `まだ未クリアです。間違えた${missCnt}問を解き直してから完了・次のシートへ進みましょう！`
              ),
              el('div', { style: 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;' },
                allOk
                  ? el('button', {
                      type: 'button', class: 'btn xs',
                      'data-quiz-primary-cta': 'next',
                      style: 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;min-height:44px;padding:0 16px;',
                      onclick: goNextSheet
                    }, '▶ 次のシートへ（次のおすすめへすすむ）')
                  : el('button', {
                      type: 'button', class: 'btn xs',
                      'data-quiz-primary-cta': 'retry-missed',
                      'data-quiz-retry-missed': '1',
                      style: 'background:#d97706;color:#fff;border-color:#d97706;font-weight:900;min-height:44px;padding:0 16px;',
                      onclick: retryMissedQuiz
                    }, `🔁 間違えた${missCnt}問を解き直してクリアする`),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  'data-quiz-retry-btn': '1',
                  style: 'min-height:44px;',
                  onclick: retryQuiz
                }, `🔁 最初から全${totalForLabel}問に挑戦`),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  'data-quiz-review-btn': '1',
                  style: 'min-height:44px;font-weight:800;',
                  onclick: reviewGuide
                }, allOk ? '← 文法イメージ図鑑に戻る' : '📖 説明を読み直す'),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  'data-quiz-secondary-home': '1',
                  style: 'min-height:44px;',
                  onclick: goHome
                }, '🏠 ホームへ戻る')
              )
            )
          );
          return wrap;
        }

        const cur = qz.items[qz.idx];
        wrap.appendChild(
          el('div', { style: 'padding:12px 14px;border-radius:14px;background:#f8fafc;border:1.5px solid #c7d2fe;' },
            el('div', { class: 'between', style: 'margin-bottom:6px;gap:8px;' },
              el('span', { style: 'font-size:0.74rem;font-weight:900;color:#4338ca;' }, `⚡ 即3問・理由確認クイズ：${qz.title}`),
              el('span', { style: 'font-size:0.72rem;font-weight:800;color:#475569;' }, `Q${qz.idx + 1} / ${qz.items.length}`)
            ),
            el('div', { style: 'font-weight:900;font-size:0.88rem;color:#0f172a;line-height:1.55;margin-bottom:10px;' }, cur.q),
            el('div', { style: 'display:flex;flex-direction:column;gap:7px;' },
              ...cur.opts.map((opt, oi) => {
                let st = 'text-align:left;padding:9px 11px;border-radius:10px;background:#fff;border:1.5px solid #cbd5e1;font-size:0.8rem;font-weight:700;color:#0f172a;cursor:pointer;line-height:1.45;';
                if (qz.answered) {
                  if (oi === cur.ans) st = 'text-align:left;padding:9px 11px;border-radius:10px;background:#ecfdf5;border:1.5px solid #10b981;font-size:0.8rem;font-weight:900;color:#065f46;line-height:1.45;';
                  else if (oi === qz.chosenIdx) st = 'text-align:left;padding:9px 11px;border-radius:10px;background:#fff1f2;border:1.5px solid #f43f5e;font-size:0.8rem;font-weight:800;color:#9f1239;line-height:1.45;';
                  else st = 'text-align:left;padding:9px 11px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:0.78rem;color:#94a3b8;line-height:1.45;';
                }
                return el('button', {
                  type: 'button',
                  disabled: qz.answered,
                  style: st,
                  onclick: () => {
                    if (qz.answered) return;
                    const isOk = oi === cur.ans;
                    qz.answered = true;
                    qz.chosenIdx = oi;
                    if (isOk) {
                      qz.ok++;
                      sfx.ok();
                    } else {
                      if (!Array.isArray(qz.missed)) qz.missed = [];
                      if (qz.missed.indexOf(cur) === -1) qz.missed.push(cur);
                      sfx.ng();
                    }
                    const elapsed = Date.now() - (qz.qStartMs || Date.now());
                    if (typeof p104RecordFsrs === 'function') {
                      p104RecordFsrs(`cl:${qz.themeId}:${qz.idx}`, isOk, elapsed, 12000, {
                        domain: 'core_logic',
                        grade: qz.grade,
                        label: `${qz.title} Q${qz.idx + 1}`,
                        understandingOnly: true,
                        countsForMastery: false
                      });
                    }
                    saveData();
                    render();
                  }
                }, `${oi + 1}. ${opt}`);
              })
            ),
            qz.answered
              ? el('div', { style: 'margin-top:10px;padding:9px 11px;border-radius:10px;background:#eef2ff;border-left:4px solid #4f46e5;font-size:0.78rem;color:#1e1b4b;line-height:1.5;' },
                  el('div', { style: 'font-weight:900;margin-bottom:3px;color:' + (qz.chosenIdx === cur.ans ? '#047857;' : '#be123c;') },
                    qz.chosenIdx === cur.ans ? '⭕ 正解！核心イメージが掴めています！' : '❌ おしい！ここが丸暗記ゼロの納得ポイント：'
                  ),
                  el('div', null, `💡 ${cur.why}`),
                  el('div', { style: 'margin-top:8px;text-align:right;' },
                    el('button', {
                      type: 'button', class: 'btn xs',
                      style: 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;',
                      onclick: () => {
                        sfx.tap();
                        if (qz.idx + 1 < qz.items.length) {
                          qz.idx++;
                          qz.answered = false;
                          qz.chosenIdx = -1;
                          qz.qStartMs = Date.now();
                        } else {
                          qz.done = true;
                          const clearedRound = qz.ok === qz.items.length && (!Array.isArray(qz.missed) || qz.missed.length === 0);
                          if (!qz.retryingMissed) saveCoreQuizResult(qz.themeId, qz.ok, qz.items.length);
                          if (clearedRound) {
                            const origTot = Number(qz.origTotal) || qz.items.length;
                            if (qz.retryingMissed) saveCoreQuizResult(qz.themeId, origTot, origTot);
                            const cm = getClearedMap();
                            cm[qz.themeId] = getLocalDateStr(new Date());
                            sfx.ok();
                            if (!qz.isRetry && !qz._printCounted && typeof window.__eigoFlowRecordDailyPrintDone === 'function') {
                              qz._printCounted = true;
                              try { window.__eigoFlowRecordDailyPrintDone(); } catch (_) {}
                            }
                          }
                          saveData();
                        }
                        render();
                      }
                    }, qz.idx + 1 < qz.items.length ? '次の問題へ →' : '結果を見る →')
                  )
                )
              : null
          )
        );
        wrap.appendChild(
          el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;' },
            el('button', {
              type: 'button', class: 'btn xs soft',
              'data-quiz-back-guide': '1',
              style: 'min-height:44px;',
              onclick: () => {
                sfx.tap();
                activeQuiz = null;
                if (CL.GRAMMAR_CORES.some(x => x.id === qz.themeId)) {
                  selectedGrammarId = qz.themeId;
                  showAllGrammarList = false;
                }
                render();
              }
            }, '📖 説明を読み直す'),
            el('span', { style: 'font-size:0.72rem;color:#64748b;font-weight:700;' }, `クリア条件：全${qz.items.length}問正解`)
          )
        );
        return wrap;
      };

      const render = () => {
        const clearedMap = getClearedMap();
        const clearedCnt = CL.GRAMMAR_CORES.filter(g => clearedMap[g.id]).length;
        const tabs = [
          { id: 'grammar', label: `🧠 文法コア (${CL.GRAMMAR_CORES.length})` },
          { id: 'prep', label: `🧭 前置詞SVG (${CL.PREPOSITION_CORES.length})` },
          { id: 'verb', label: `🦸 10大動詞キャラ (${CL.VERB_CHARACTERS.length})` },
          { id: 'word', label: `📖 単語エピソード (${(CL.WORD_EPISODES || []).length})` }
        ];
        const tabBar = el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 12px;' },
          ...tabs.map(t => el('button', {
            type: 'button',
            class: 'btn xs' + (activeTab === t.id ? '' : ' soft'),
            style: activeTab === t.id
              ? 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;'
              : 'background:#f8fafc;color:#334155;border-color:#cbd5e1;font-weight:700;',
            onclick: () => { sfx.tap(); activeQuiz = null; activeTab = t.id; render(); }
          }, t.label))
        );

        const body = el('div', { style: 'display:flex;flex-direction:column;gap:12px;' });
        let focusedCard = null;

        if (activeQuiz) {
          body.appendChild(renderQuizView());
        } else if (activeTab === 'grammar') {
          const picked = pickTodayGrammarCore(CL, clearedMap, modalOpts);
          const scoresMap = getQuizScoresMap();
          const singleTarget = (selectedGrammarId && CL.GRAMMAR_CORES.find(x => x.id === selectedGrammarId)) || picked.item;
          const formatStatusLabel = (g, isCleared, qTotal) => {
            const sr = scoresMap[g.id];
            if (isCleared) return (sr && sr.bestOk) ? `✅ クリア済み（${sr.bestOk}/${sr.total || qTotal}）` : '✅ クリア済み';
            if (sr && typeof sr.lastOk === 'number') {
              const tot = sr.total || qTotal;
              const bestPart = (sr.bestOk > sr.lastOk) ? `・ベスト ${sr.bestOk}/${tot}` : '';
              return `📝 前回 ${sr.lastOk}/${tot}問${bestPart}（全問正解でクリア）`;
            }
            return `⚡ ${qTotal}問クイズ未挑戦（全問正解でクリア）`;
          };

          if (!showAllGrammarList && singleTarget) {
            const srToday = scoresMap[singleTarget.id];
            const todayCleared = !!clearedMap[singleTarget.id];
            const qTotToday = (CL.CORE_QUIZZES && Array.isArray(CL.CORE_QUIZZES[singleTarget.id])) ? CL.CORE_QUIZZES[singleTarget.id].length : 3;
            const prefCat516 = String((modalOpts && modalOpts.preferredCategory) || '').trim();
            const titleHasPref516 = !prefCat516 || String(singleTarget.title || '').includes(prefCat516);
            const reasonLine = (!todayCleared && srToday && typeof srToday.lastOk === 'number')
              ? `「${singleTarget.title}」前回 ${srToday.lastOk}/${srToday.total || qTotToday}問（あと${Math.max(1, (srToday.total || qTotToday) - srToday.lastOk)}問正解でクリア）`
              : (!titleHasPref516
                ? `「${singleTarget.title}」から土台を固めよう（まずは基本の文の組み立てを押さえると応用がラクになります）`
                : (picked.reason || ('「' + singleTarget.title + '」を確認しよう')));
            body.appendChild(
              el('div', {
                id: 'p154TodayGrammarReason',
                style: 'padding:9px 12px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;font-size:0.8rem;font-weight:800;color:#312e81;line-height:1.45;'
              }, '🎯 今日の文法：' + reasonLine)
            );
          } else if (showAllGrammarList) {
            body.appendChild(
              el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;' },
                el('span', { style: 'font-size:0.76rem;font-weight:800;color:#475569;' }, '📋 全' + CL.GRAMMAR_CORES.length + '項目一覧（タップで説明を開く）'),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  style: 'min-height:44px;',
                  onclick: () => { sfx.tap(); showAllGrammarList = false; render(); }
                }, '← 今日の文法1項目に戻る')
              )
            );
            const todayId = picked.item ? picked.item.id : null;
            const ordered = todayId
              ? [picked.item, ...CL.GRAMMAR_CORES.filter(x => x.id !== todayId)]
              : CL.GRAMMAR_CORES.slice();
            const listWrap = el('div', { id: 'p241GrammarCompactList', style: 'display:flex;flex-direction:column;gap:6px;' });
            ordered.forEach(g => {
              const isCleared = !!clearedMap[g.id];
              const isToday = todayId && g.id === todayId;
              const qTotal = (CL.CORE_QUIZZES && Array.isArray(CL.CORE_QUIZZES[g.id])) ? CL.CORE_QUIZZES[g.id].length : 3;
              const sr = scoresMap[g.id];
              const shortStatus = isCleared
                ? '✅ クリア済み'
                : (sr && typeof sr.lastOk === 'number' ? `📝 前回 ${sr.lastOk}/${sr.total || qTotal}` : '未挑戦');
              listWrap.appendChild(
                el('button', {
                  type: 'button',
                  'data-grammar-list-id': g.id,
                  style: 'text-align:left;width:100%;min-height:44px;padding:9px 12px;border-radius:10px;background:' + (isToday ? '#eef2ff' : '#fff') + ';border:1.5px solid ' + (isToday ? '#818cf8' : (isCleared ? '#86efac' : '#cbd5e1')) + ';cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;',
                  onclick: () => { sfx.tap(); selectedGrammarId = g.id; showAllGrammarList = false; render(); }
                },
                  el('span', { style: 'font-size:0.82rem;font-weight:800;color:#1e1b4b;' }, (isToday ? '🎯 今日：' : '') + g.title),
                  el('span', { style: 'display:flex;gap:5px;align-items:center;' },
                    el('span', { style: 'font-size:0.68rem;font-weight:800;padding:2px 7px;border-radius:99px;background:#e0e7ff;color:#3730a3;' }, `英検${g.grade}級`),
                    el('span', {
                      style: isCleared
                        ? 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#dcfce7;color:#166534;'
                        : 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#fef3c7;color:#92400e;'
                    }, shortStatus)
                  )
                )
              );
            });
            body.appendChild(listWrap);
          }
          const itemsToRender = (!showAllGrammarList && singleTarget) ? [singleTarget] : [];
          itemsToRender.forEach(g => {
            const isFocus = focusId && focusId === g.id;
            const isCleared = !!clearedMap[g.id];
            const qList = (CL.CORE_QUIZZES && Array.isArray(CL.CORE_QUIZZES[g.id])) ? CL.CORE_QUIZZES[g.id] : [];
            const hasQuiz = qList.length > 0;
            const qTotal = qList.length || 3;
            const sr = scoresMap[g.id];
            const svgBox = el('div', { style: 'margin:8px 0;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:6px;overflow:hidden;' });
            svgBox.innerHTML = g.svg || '';
            const card = el('div', {
              style: 'padding:12px 14px;border-radius:14px;background:#f8fafc;border:1.5px solid ' + (isFocus ? '#f59e0b' : (isCleared ? '#86efac' : '#e2e8f0')) + ';' + (isFocus ? 'box-shadow:0 0 0 3px rgba(245,158,11,0.22);' : '')
            },
              el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;' },
                el('div', { style: 'font-weight:900;font-size:0.92rem;color:#1e1b4b;' }, g.title),
                el('div', { style: 'display:flex;gap:5px;align-items:center;flex-wrap:wrap;' },
                  el('span', { style: 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#e0e7ff;color:#3730a3;' }, `英検${g.grade}級`),
                  hasQuiz
                    ? el('span', {
                        'data-grammar-quiz-status': g.id,
                        style: isCleared
                          ? 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#dcfce7;color:#166534;'
                          : 'font-size:0.68rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#fef3c7;color:#92400e;'
                      }, formatStatusLabel(g, isCleared, qTotal))
                    : null
                )
              ),
              el('div', { style: 'margin-top:6px;padding:7px 10px;border-radius:9px;background:#eef2ff;border-left:4px solid #4f46e5;font-size:0.8rem;font-weight:800;color:#312e81;' }, `🎯 核心イメージ：${g.core}`),
              svgBox,
              el('div', { style: 'display:flex;flex-direction:column;gap:5px;font-size:0.76rem;line-height:1.5;' },
                el('div', { style: 'padding:6px 9px;border-radius:8px;background:#fff1f2;color:#9f1239;' }, `❌ 丸暗記の罠：${g.trap}`),
                el('div', { style: 'padding:6px 9px;border-radius:8px;background:#ecfdf5;color:#065f46;' }, `💡 なぜそうなるか：${g.why}`),
                el('div', { style: 'padding:6px 9px;border-radius:8px;background:#fffbeb;color:#92400e;font-weight:700;' }, `🎯 本番の見抜き方：${g.examTip}`)
              ),
              el('div', { style: 'margin-top:8px;display:flex;flex-direction:column;gap:5px;' },
                ...(g.branches || []).map(b => el('button', {
                  type: 'button',
                  style: 'text-align:left;padding:7px 10px;border-radius:8px;background:#ffffff;border:1px solid #cbd5e1;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;',
                  onclick: () => speakSample(b.en)
                },
                  el('div', null,
                    el('span', { style: 'display:inline-block;font-size:0.66rem;font-weight:800;padding:1px 6px;border-radius:6px;background:#dbeafe;color:#1e40af;margin-right:6px;' }, b.tag),
                    el('span', { style: 'font-size:0.78rem;font-weight:800;color:#0f172a;' }, b.en),
                    el('div', { style: 'font-size:0.71rem;color:#475569;margin-top:2px;' }, b.ja)
                  ),
                  el('span', { style: 'font-size:0.82rem;flex-shrink:0;' }, soundAllowed() ? '🔊' : '🤫')
                ))
              ),
              hasQuiz
                ? el('div', { style: 'margin-top:9px;display:flex;justify-content:flex-end;' },
                    el('button', {
                      type: 'button', class: 'btn xs',
                      style: isCleared
                        ? 'background:#f0fdf4;color:#166534;border-color:#86efac;font-weight:800;min-height:44px;'
                        : 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;min-height:44px;',
                      onclick: () => { sfx.tap(); startCoreQuiz(g); }
                    }, isCleared
                      ? `🔁 もう1回${qTotal}問クイズ（復習）`
                      : (sr && typeof sr.lastOk === 'number'
                        ? `🔁 もう1回${qTotal}問に挑戦（前回 ${sr.lastOk}/${sr.total || qTotal}）`
                        : `⚡ 即${qTotal}問・理解チェック（全問正解でクリア）`))
                  )
                : null
            );
            if (isFocus) focusedCard = card;
            body.appendChild(card);
          });
          if (!showAllGrammarList && CL.GRAMMAR_CORES.length > 1) {
            body.appendChild(
              el('div', { style: 'display:flex;justify-content:center;margin-top:2px;' },
                el('button', {
                  type: 'button', id: 'btnShowAllGrammarCores', class: 'btn xs soft',
                  style: 'min-height:44px;padding:0 14px;',
                  onclick: () => { sfx.tap(); showAllGrammarList = true; render(); }
                }, '📋 ほかの文法一覧を見る（全' + CL.GRAMMAR_CORES.length + '項目）')
              )
            );
          }
        } else if (activeTab === 'prep') {
          const pCleared = !!clearedMap.prep_core;
          body.appendChild(
            el('div', { class: 'between', style: 'padding:8px 11px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;gap:8px;flex-wrap:wrap;' },
              el('span', { style: 'font-size:0.76rem;font-weight:800;color:#312e81;' }, pCleared ? '✅ 前置詞コア6問クイズ クリア済み！' : '⚡ 前置詞12語の核イメージを6問クイズで即定着'),
              el('button', {
                type: 'button', class: 'btn xs',
                style: 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;',
                onclick: () => { sfx.tap(); startPrepVerbQuiz('prep_core', '前置詞イメージ6問'); }
              }, pCleared ? '🔁 もう1回6問クイズ' : '⚡ 前置詞コア6問クイズ')
            )
          );
          const grid = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(265px,1fr));gap:10px;' });
          CL.PREPOSITION_CORES.forEach(p => {
            const isFocus = focusId && focusId.toLowerCase() === p.p.toLowerCase();
            const svgBox = el('div', { style: 'margin:6px 0;background:#ffffff;border:1px solid #e2e8f0;border-radius:9px;padding:4px;' });
            svgBox.innerHTML = p.svg || '';
            const card = el('div', {
              style: 'padding:10px 12px;border-radius:12px;background:#f8fafc;border:1.5px solid ' + (isFocus ? '#f59e0b' : '#e2e8f0') + ';' + (isFocus ? 'box-shadow:0 0 0 3px rgba(245,158,11,0.22);' : '')
            },
              el('div', { class: 'between', style: 'gap:6px;' },
                el('span', { style: 'font-weight:900;font-size:0.95rem;color:#0f172a;' }, p.p),
                el('span', { style: 'font-size:0.72rem;font-weight:800;color:#4338ca;background:#eef2ff;padding:2px 7px;border-radius:99px;' }, p.core)
              ),
              svgBox,
              el('div', { style: 'font-size:0.73rem;color:#334155;line-height:1.45;margin-bottom:6px;' }, `💡 ${p.why}`),
              el('div', { style: 'display:flex;flex-direction:column;gap:4px;' },
                ...(p.uses || []).map(u => el('button', {
                  type: 'button',
                  style: 'text-align:left;padding:5px 8px;border-radius:7px;background:#fff;border:1px solid #cbd5e1;font-size:0.72rem;color:#0f172a;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px;',
                  onclick: () => speakSample(u)
                },
                  el('span', null, u),
                  el('span', { style: 'font-size:0.75rem;flex-shrink:0;' }, soundAllowed() ? '🔊' : '🤫')
                ))
              )
            );
            if (isFocus) focusedCard = card;
            grid.appendChild(card);
          });
          body.appendChild(grid);
        } else if (activeTab === 'word') {
          const allEps = Array.isArray(CL.WORD_EPISODES) ? CL.WORD_EPISODES : [];
          const targetWordLow = (initialFocusWord || '').toLowerCase();
          const resultsHost = el('div', { class: 'p610-word-results-host' });
          let isComposing = false;
          const clearBtn = el('button', {
            type: 'button',
            class: 'btn xs soft p574-clear-word-filter',
            style: 'flex-shrink:0;min-height:44px;padding:6px 10px;font-weight:800;',
            hidden: !wordFilter.trim(),
            onclick: () => {
              sfx.tap();
              wordFilter = '';
              searchInput.value = '';
              clearBtn.hidden = true;
              renderWordResults();
              try { searchInput.focus(); } catch (_) {}
            }
          }, 'すべて表示');
          const renderWordResults = () => {
            resultsHost.replaceChildren();
            const qLow = wordFilter.trim().toLowerCase();
            const filteredRaw = qLow
              ? allEps.filter(ep => ep.w.toLowerCase().includes(qLow) || ep.ja.includes(qLow) || ep.root.includes(qLow) || ep.memoryHook.includes(qLow))
              : allEps;
            const sortKey = qLow || targetWordLow;
            const filtered = sortKey
              ? filteredRaw.slice().sort((a, b) => {
                  const aLow = a.w.toLowerCase();
                  const bLow = b.w.toLowerCase();
                  const aRank = aLow === sortKey ? 0 : (aLow.startsWith(sortKey) ? 1 : 2);
                  const bRank = bLow === sortKey ? 0 : (bLow.startsWith(sortKey) ? 1 : 2);
                  return aRank - bRank;
                })
              : filteredRaw;
            clearBtn.hidden = !wordFilter.trim();
            if (!filtered.length) {
              resultsHost.appendChild(el('div', { style: 'padding:14px;text-align:center;color:#64748b;font-size:0.8rem;' }, '該当する単語エピソードが見つかりませんでした'));
              return;
            }
            const grid = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:10px;' });
            filtered.forEach(ep => {
              const epLow = ep.w.toLowerCase();
              const isFocus = Boolean(targetWordLow && epLow === targetWordLow);
              const card = el('div', {
                'data-word': ep.w,
                class: isFocus ? 'p574-word-focused' : '',
                style: 'padding:10px 12px;border-radius:12px;background:#f8fafc;border:1.5px solid ' + (isFocus ? '#f59e0b' : '#e2e8f0') + ';' + (isFocus ? 'box-shadow:0 0 0 3px rgba(245,158,11,0.22);' : '')
              },
                el('div', { class: 'between', style: 'gap:6px;' },
                  el('button', {
                    type: 'button',
                    style: 'background:none;border:none;padding:0;font-weight:900;font-size:0.94rem;color:#0f172a;cursor:pointer;',
                    onclick: () => speakSample(ep.w)
                  }, `${ep.w} ${soundAllowed() ? '🔊' : '🤫'}`),
                  el('span', { style: 'font-size:0.72rem;font-weight:800;color:#166534;background:#dcfce7;padding:2px 8px;border-radius:99px;' }, ep.ja)
                ),
                el('div', { style: 'margin-top:5px;padding:5px 8px;border-radius:8px;background:#ecfdf5;border-left:3px solid #10b981;font-size:0.73rem;font-weight:800;color:#065f46;line-height:1.4;' }, `🧩 ${ep.root}`),
                el('div', { style: 'margin-top:4px;font-size:0.72rem;color:#334155;line-height:1.45;' }, `💡 ${ep.memoryHook}`),
                el('div', { style: 'margin-top:6px;display:flex;flex-direction:column;gap:4px;' },
                  ...(ep.collocations || []).map(c => el('button', {
                    type: 'button',
                    style: 'text-align:left;padding:5px 8px;border-radius:7px;background:#fff;border:1px solid #cbd5e1;font-size:0.72rem;color:#0f172a;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px;',
                    onclick: () => speakSample(c.en)
                  },
                    el('span', null, `🤝 ${c.en}（${c.ja}）`),
                    el('span', { style: 'font-size:0.74rem;flex-shrink:0;' }, soundAllowed() ? '🔊' : '🤫')
                  ))
                )
              );
              if (isFocus) focusedCard = card;
              grid.appendChild(card);
            });
            resultsHost.appendChild(grid);
          };
          const searchInput = el('input', {
            type: 'search',
            class: 'p610-word-search-input',
            value: wordFilter,
            placeholder: '🔍 単語・日本語・語源で絞り込み（例: borrow / 環境）',
            style: 'flex:1;min-width:0;box-sizing:border-box;padding:8px 10px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:0.8rem;min-height:44px;',
            oncompositionstart: () => { isComposing = true; },
            oncompositionend: (ev) => {
              isComposing = false;
              wordFilter = ev.target.value;
              renderWordResults();
            },
            oninput: (ev) => {
              wordFilter = ev.target.value;
              if (isComposing || ev.isComposing) return;
              renderWordResults();
            }
          });
          const searchRow = el('div', { style: 'display:flex;gap:6px;align-items:center;' }, searchInput, clearBtn);
          body.appendChild(searchRow);
          body.appendChild(resultsHost);
          renderWordResults();
        } else {
          const vCleared = !!clearedMap.verb_core;
          body.appendChild(
            el('div', { class: 'between', style: 'padding:8px 11px;border-radius:10px;background:#ecfdf5;border:1px solid #86efac;gap:8px;flex-wrap:wrap;' },
              el('span', { style: 'font-size:0.76rem;font-weight:800;color:#065f46;' }, vCleared ? '✅ 10大動詞キャラ6問クイズ クリア済み！' : '⚡ 10大動詞キャラの核を6問クイズで即定着'),
              el('button', {
                type: 'button', class: 'btn xs',
                style: 'background:#059669;color:#fff;border-color:#059669;font-weight:800;',
                onclick: () => { sfx.tap(); startPrepVerbQuiz('verb_core', '10大動詞キャラ6問'); }
              }, vCleared ? '🔁 もう1回6問クイズ' : '⚡ 10大動詞キャラ6問クイズ')
            )
          );
          CL.VERB_CHARACTERS.forEach(v => {
            const isFocus = focusId && focusId.toLowerCase() === v.v.toLowerCase();
            const card = el('div', {
              style: 'padding:12px 14px;border-radius:14px;background:#f8fafc;border:1.5px solid ' + (isFocus ? '#f59e0b' : '#e2e8f0') + ';' + (isFocus ? 'box-shadow:0 0 0 3px rgba(245,158,11,0.22);' : '')
            },
              el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' },
                el('span', { style: 'font-weight:900;font-size:1rem;padding:2px 10px;border-radius:8px;background:#0f172a;color:#fff;letter-spacing:0.03em;' }, v.v.toUpperCase()),
                el('span', { style: 'font-weight:800;font-size:0.84rem;color:#1e293b;' }, v.charName)
              ),
              el('div', { style: 'margin-top:6px;padding:6px 10px;border-radius:8px;background:#ecfdf5;border-left:4px solid #10b981;font-size:0.78rem;font-weight:800;color:#065f46;' }, `コア：${v.core}`),
              el('div', { style: 'margin-top:5px;font-size:0.74rem;color:#334155;line-height:1.45;' }, `💡 ${v.why}`),
              el('div', { style: 'margin-top:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px;' },
                ...(v.phrasals || []).map(ph => el('button', {
                  type: 'button',
                  style: 'text-align:left;padding:7px 9px;border-radius:8px;background:#fff;border:1px solid #cbd5e1;cursor:pointer;',
                  onclick: () => speakSample(ph.en)
                },
                  el('div', { class: 'between', style: 'gap:6px;' },
                    el('span', { style: 'font-weight:900;font-size:0.78rem;color:#0f172a;' }, ph.en),
                    el('span', { style: 'font-size:0.75rem;' }, soundAllowed() ? '🔊' : '🤫')
                  ),
                  el('div', { style: 'font-size:0.72rem;font-weight:700;color:#4338ca;margin-top:1px;' }, ph.ja),
                  el('div', { style: 'font-size:0.69rem;color:#64748b;margin-top:2px;' }, `→ ${ph.logic}`)
                ))
              )
            );
            if (isFocus) focusedCard = card;
            body.appendChild(card);
          });
        }

        dlg.innerHTML = '';
        dlg.appendChild(
          el('div', null,
            el('div', { class: 'between', style: 'gap:8px;flex-wrap:wrap;' },
              el('div', { style: 'font-weight:900;font-size:0.98rem;color:#1e1b4b;' }, '🧠 文法イメージ図鑑（丸暗記ゼロ）'),
              el('div', { style: 'display:flex;align-items:center;gap:6px;' },
                el('span', { style: 'font-size:0.7rem;font-weight:800;padding:2px 8px;border-radius:99px;background:#dcfce7;color:#166534;' }, `🏆 神授業 ${clearedCnt}/${CL.GRAMMAR_CORES.length}`),
                el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: () => { sfx.tap(); dlg.close(); } }, '✕ とじる')
              )
            ),
            el('div', { style: 'font-size:0.73rem;color:#475569;margin-top:4px;line-height:1.45;' }, '「丸暗記の罠 → なぜそうなるか → 本番の見抜き方 → 即3問クイズ」で1つの核から全部つなげて定着。例文タップで音声再生できます。'),
            tabBar,
            body,
            el('div', { style: 'margin-top:12px;text-align:right;' },
              el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: () => { sfx.tap(); dlg.close(); } }, '✕ とじる')
            )
          )
        );
        lastFocusedCard = focusedCard;
        if (dlg.open && !activeQuiz) scrollToFocusedCard();
      };

      let lastFocusedCard = null;
      const scrollToFocusedCard = () => {
        const runScroll = () => {
          try { dlg.scrollTop = 0; } catch (_) {}
          if (lastFocusedCard && typeof lastFocusedCard.scrollIntoView === 'function') {
            try { lastFocusedCard.scrollIntoView({ behavior: 'auto', block: 'start' }); } catch (_) {}
          }
        };
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => requestAnimationFrame(runScroll));
        } else if (typeof setTimeout === 'function') {
          setTimeout(runScroll, 30);
        } else {
          runScroll();
        }
      };

      render();
      if (!dlg.open) dlg.showModal();
      if (!activeQuiz) scrollToFocusedCard();
    }

    function p106OpenLeechModal(grade) {
      const F = window.EigoFlowFSRS;
      if (!F) return;
      const ks = kmState();
      const leeches = F.getLeechCards(ks.fsrsMap || {}, { threshold: 3 });
      let dlg = $('p106LeechDlg');
      if (!dlg) {
        dlg = el('dialog', { id: 'p106LeechDlg', class: 'dlg', style: 'max-width:560px;width:92vw;border-radius:16px;padding:16px;' });
        document.body.appendChild(dlg);
      }
      const listEl = leeches.length
        ? el('div', { style: 'display:flex;flex-direction:column;gap:8px;max-height:55vh;overflow-y:auto;margin:10px 0;' },
            ...leeches.slice(0, 20).map(ent => {
              const rawKey = ent.key.replace(/^(ek:|wf:|km:|fl:|eiken:)/, '');
              const formatLeechLabel = (rawLbl, k) => {
                const s = String(rawLbl || '').trim();
                if (s && !/^(?:[ek]?[vorlw]\d+_|k\d+_\d+|g\d+_)/i.test(s)) return s;
                const km = String(k || s).match(/^k([345])_(\d+)/i);
                if (km) return `英検${km[1]}級 基礎カード（単元${km[2]}）`;
                const em = String(k || s).match(/^e([vorlw])([345])_/i);
                if (em) {
                  const pMap = { v: '短文・会話4択', o: '語句整序', r: '長文読解', l: 'リスニング', w: 'ライティング' };
                  return `英検${em[2]}級 ${pMap[em[1].toLowerCase()] || '実戦問題'}`;
                }
                return '英検の復習問題';
              };
              const label = formatLeechLabel(ent.card.label, rawKey);
              return el('div', {
                style: 'padding:9px 11px;border-radius:10px;background:#fff1f2;border:1px solid #fecdd3;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;'
              },
                el('div', null,
                  el('div', { style: 'font-weight:800;font-size:0.84rem;color:#881337;' }, `🩹 ${label}`),
                  el('div', { style: 'font-size:0.72rem;color:#9f1239;' }, `これまで ${ent.lapses}回ミス`)
                ),
                el('div', { style: 'display:flex;gap:5px;flex-wrap:wrap;' },
                  (() => {
                    const hitC = (typeof p108PickFirstCoreTarget === 'function') ? p108PickFirstCoreTarget(label) : null;
                    return hitC
                      ? el('button', {
                          type: 'button', class: 'btn xs soft',
                          style: 'background:#eef2ff;border-color:#c7d2fe;color:#4338ca;font-weight:800;',
                          onclick: () => { sfx.tap(); dlg.close(); p107OpenCoreLogicModal(hitC.tab, hitC.id); }
                        }, '🧠 イメージ図解')
                      : null;
                  })(),
                  (typeof p102OpenPronLabModal === 'function' && soundAllowed() && ent.card.label)
                    ? el('button', {
                        type: 'button', class: 'btn xs',
                        onclick: () => { sfx.tap(); dlg.close(); p102OpenPronLabModal(ent.card.label, '🩹 要復習 発音ラボ'); }
                      }, '🎙️ 発音で攻略')
                    : null
                )
              );
            })
          )
        : el('div', { style: 'padding:14px;border-radius:10px;background:#ecfdf5;color:#065f46;font-weight:800;margin:10px 0;' },
            '🎉 3回以上まちがえた問題はありません！順調に身についています！');
      const readyCount604 = (typeof window.__p604GetLeechReadyCount === 'function')
        ? window.__p604GetLeechReadyCount(grade || '3', 10)
        : ((typeof window.__p604GetLeechEikenItems === 'function') ? window.__p604GetLeechEikenItems(grade || '3', 10).length : 0);
      const reviewCta604 = leeches.length && typeof p105StartFsrsDueReview === 'function'
        ? (readyCount604 > 0
            ? el('button', {
                type: 'button', class: 'btn primary sm p604-leech-start-btn', style: 'width:100%;margin-top:4px;min-height:44px;',
                onclick: () => { sfx.tap(); dlg.close(); p105StartFsrsDueReview(grade || '3', { fromLeechList: true }); }
              }, `🩹 このリストから復習をはじめる（いま出せる${Math.min(10, readyCount604)}問・最大10問）`)
            : el('div', { style: 'margin-top:6px;' },
                el('button', {
                  type: 'button', class: 'btn soft sm p604-leech-start-btn', disabled: true,
                  style: 'width:100%;min-height:44px;opacity:0.65;cursor:not-allowed;'
                }, '🩹 いま4択で出せる問題はありません（0問）'),
                el('div', { class: 'p604-leech-zero-note', style: 'font-size:0.74rem;color:#64748b;margin-top:4px;text-align:center;' },
                  '上の各カードから「🧠 イメージ図解」「🎙️ 発音で攻略」で復習できます。')
              ))
        : null;
      dlg.replaceChildren(
        el('div', { class: 'between', style: 'margin-bottom:6px;' },
          el('strong', { style: 'font-size:1rem;color:#881337;' }, `🩹 記憶カードの要復習リスト（${leeches.length}件）`),
          el('button', { type: 'button', class: 'btn xs', onclick: () => dlg.close() }, '✕ 閉じる')
        ),
        el('div', { style: 'font-size:0.76rem;color:#475569;' }, `同じ問題で3回以上ミスした項目（全${leeches.length}件・うち4択で今すぐ出せるのは${readyCount604}問）。定着度が低いものから順に並んでいます。`),
        listEl,
        reviewCta604
      );
      if (typeof dlg.showModal === 'function') dlg.showModal();
    }

    // Phase 106 (A8): Memory Retention & Long-Term Stability Dashboard for Home Growth Card
    function p106BuildMemoryDashboardBox(tg) {
      const F = window.EigoFlowFSRS;
      if (!F) return null;
      const ks = kmState();
      const map = ks.fsrsMap || {};
      const examDateStr = (window.EigoFlowExamDate && typeof window.EigoFlowExamDate.normalizeExamDateStr === 'function') ? window.EigoFlowExamDate.normalizeExamDateStr(app.DATA && app.DATA.settings && app.DATA.settings.g3ExamDate) : ((app.DATA && app.DATA.settings && app.DATA.settings.g3ExamDate) || '2027-01-15');
      const now = Date.now();
      const targetDr = Math.round(F.computeDynamicRetention(examDateStr, now) * 100);
      const sum = F.summarizeMap(map, now, targetDr / 100);
      const examPred = F.predictRetentionAt(map, examDateStr);

      if (sum.total === 0) {
        return el('div', {
          class: 'p106-mem-box',
          style: 'margin-top:8px;padding:8px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;font-size:0.74rem;color:#0369a1;font-weight:700;'
        }, `🧠 記憶の定着メモ：解くほど「しっかり定着」が増えていきます（試験日 ${examDateStr}）`);
      }

      const pctLearn = Math.round((sum.learning / sum.total) * 100);
      const pctYoung = Math.round((sum.young / sum.total) * 100);
      const pctMature = Math.max(0, 100 - pctLearn - pctYoung);

      return el('div', {
        class: 'p106-mem-box',
        style: 'margin-top:8px;padding:9px 11px;border-radius:11px;background:#f8fafc;border:1px solid #cbd5e1;'
      },
        el('div', { class: 'between', style: 'margin-bottom:5px;gap:6px;flex-wrap:wrap;' },
          el('span', { style: 'font-size:0.76rem;font-weight:900;color:#0f172a;' }, `🧠 単語カード等の記憶の定着（全${sum.total}件）`),
          el('span', { style: 'font-size:0.72rem;font-weight:800;color:#0369a1;' }, `現在保持率 ${sum.avgRetrievability}% ｜ 試験日(${examDateStr})目標 ${targetDr}% (放置予測 ${examPred}%)`)
        ),
        el('div', { style: 'display:flex;height:9px;border-radius:999px;overflow:hidden;background:#e2e8f0;margin-bottom:6px;' },
          pctMature > 0 ? el('div', { style: `width:${pctMature}%;background:#10b981;`, title: `長期記憶 ${sum.mature}件` }) : null,
          pctYoung > 0 ? el('div', { style: `width:${pctYoung}%;background:#3b82f6;`, title: `定着中 ${sum.young}件` }) : null,
          pctLearn > 0 ? el('div', { style: `width:${pctLearn}%;background:#f59e0b;`, title: `学習中 ${sum.learning}件` }) : null
        ),
        el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;font-size:0.72rem;font-weight:800;color:#334155;align-items:center;' },
          el('span', { style: 'color:#047857;' }, `👑 長期記憶(21日+) ${sum.mature}`),
          el('span', { style: 'color:#1d4ed8;' }, `🌿 定着中 ${sum.young}`),
          el('span', { style: 'color:#b45309;' }, `🌱 学習中 ${sum.learning}`),
          sum.due > 0
            ? el('button', {
                type: 'button', class: 'btn xs',
                style: 'margin-left:auto;background:#e0f2fe;border-color:#38bdf8;color:#0369a1;font-weight:800;',
                onclick: () => { sfx.tap(); p105StartFsrsDueReview(tg || '3'); }
              }, `🧠 忘れかけ(${sum.due}問)`)
            : null,
          sum.leechCount > 0
            ? el('button', {
                type: 'button', class: 'btn xs',
                style: 'background:#ffe4e6;border-color:#fb7185;color:#9f1239;font-weight:800;',
                onclick: () => { sfx.tap(); p106OpenLeechModal(tg || '3'); }
              }, `🩹 記憶カードの要復習(${sum.leechCount}件)`)
            : null
        )
      );
    }


    return {
      p111Ctx,
      p111OpenReadAndLookUpModal,
      p111OpenSentenceDictationModal,
      p111OpenRapidVocabModal,
      p109BuildWordEpisodeBox,
      p109RenderKfStockTip,
      p108PickFirstCoreTarget,
      p108BuildHiddenCoreBox,
      p107OpenCoreLogicModal,
      p106OpenLeechModal,
      p106BuildMemoryDashboardBox
    };
  }

  // Phase 378 (#621): Unified Escape key handler for all modal backdrops / overlays
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !global._p621GlobalModalEscBound) {
    global._p621GlobalModalEscBound = true;
    document.addEventListener('keydown', function (ev) {
      if (!ev || ev.key !== 'Escape' || ev.defaultPrevented) return;
      const backdrops = Array.from(document.querySelectorAll('.p35-modal-backdrop, .ef-fullscreen-overlay'))
        .filter((elNode) => elNode && !elNode.hidden && (!elNode.style || elNode.style.display !== 'none'));
      if (!backdrops.length) return;
      const top = backdrops[backdrops.length - 1];
      const closeBtn = top.querySelector('button[aria-label="閉じる"], button[data-modal-close="1"]')
        || Array.from(top.querySelectorAll('button')).find((b) => /^\s*(?:✕|×|とじる|閉じる|✕\s*とじる|✕\s*閉じる)\s*$/.test(String(b.textContent || '')));
      ev.preventDefault();
      if (closeBtn && typeof closeBtn.click === 'function') {
        closeBtn.click();
      } else if (typeof top.remove === 'function') {
        top.remove();
      }
    });
  }

  global.EigoFlowCoreModals = { create, pickTodayGrammarCore, GRADE_PREREQ_GRAMMAR_ORDER, shuffleCoreQuizSet, normalizeQuestionKey, recordCoreQuizSeen, filterPracticeDuplicates, extractGrammarTag, recordPracticeGrammarMiss, getNextDayGrammarMisses };
})(window);
