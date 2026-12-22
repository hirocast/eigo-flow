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
      const norm639 = (v) => String(v || '').replace(/[\s　・：:＝=→\-－（）()「」『』、。!！?？]/g, '').toLowerCase();
      const cue = typeof CL.formatWordMemoryCue === 'function' ? CL.formatWordMemoryCue(ep) : (() => {
        const r = String(ep.root || '').trim();
        const h = String(ep.memoryHook || '').replace(/Stock記憶フック[：:]?/g, '覚え方').replace(/Stock単語として、?/g, '').replace(/Stock単語/g, '重要単語').trim();
        const nw = norm639(ep.w), nj = norm639(ep.ja), np = nw + nj, nr = nj + nw;
        const ok = (s) => { const n = norm639(s); return !!n && n !== nw && n !== nj && n !== np && n !== nr; };
        const rr = ok(r) ? r : '', hh = ok(h) ? h : '';
        return { root: rr, hook: hh, hasCue: !!(rr || hh) };
      })();
      const colls = Array.isArray(ep.collocations) ? ep.collocations : [];
      if (!cue.hasCue && !colls.length) return null;
      return el('div', {
        class: 'p109-word-ep-box',
        style: 'margin-top:7px;padding:' + (compact ? '7px 9px;' : '9px 11px;') + 'border-radius:10px;background:#f0fdf4;border:1px solid #86efac;font-size:0.75rem;color:#14532d;text-align:left;'
      },
        el('div', { class: 'between', style: 'gap:6px;flex-wrap:wrap;margin-bottom:3px;' },
          el('span', { style: 'font-weight:900;color:#166534;' }, cue.hasCue ? `💡 覚え方：${ep.w}（${ep.ja}）` : `🤝 よく使う表現：${ep.w}（${ep.ja}）`),
          el('button', {
            type: 'button',
            style: 'background:none;border:none;padding:0;font-size:0.7rem;font-weight:800;color:#15803d;text-decoration:underline;cursor:pointer;',
            onclick: () => { sfx.tap(); p107OpenCoreLogicModal('word', ep.w); }
          }, '図鑑で詳しく →')
        ),
        cue.root ? el('div', { style: 'line-height:1.45;color:#166534;' }, `🧩 成り立ち：${cue.root}`) : null,
        cue.hook ? el('div', { style: 'line-height:1.45;color:#334155;margin-top:2px;' }, `💡 ${cue.hook}`) : null,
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
                    ' ',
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
      const mod = global.EigoFlowCoreLogicModal;
      if (!mod || typeof mod.create !== 'function') return;
      const api = mod.create(app, { lastQuizAnsSeqByTheme, recordCoreQuizSeen, shuffleCoreQuizSet, pickTodayGrammarCore });
      return api.p107OpenCoreLogicModal(initialTab, focusId, opts);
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
