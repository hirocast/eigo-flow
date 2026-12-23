/* ============================================================================
 * Eigo Flow — Phase 123-136: Auto-Nav Plugin Registry, Z-kai/Interview Bridge, Streak Shield, mikan 4-Choice, DOM Null Guard & Writing Coach / Weakness Log
 * - Phase 123: K1 / K10 / K14 / K15 / K19 home 1-tap auto-nav wiring.
 * - Phase 124: Live K15 next-set progress & K10 word-milestone progress + silent Slot 4 fallback.
 * - Phase 125: Anti-stuck daily completed-slot memory (localStorage), Studysapuri/Seki-shiki
 *   S9 (Read & Look Up) / S10 (1-Sentence Dictation) / S11 (1-Word/1-Sec Rapid Vocab) home
 *   auto-nav integration, and Anki A4 Leech Card rescue card.
 * - Phase 128: Eiken Grade 3 Writing/Interview daily auto-nav priority insertion.
 * - Phase 129-130: Z-kai compareWritingRevision persistent UI hook & Duolingo live streak shield.
 * - Phase 131: mikan-style 3-second 4-choice vocab time attack & instant missed-word retry auto-nav integration.
 * - Phase 133: Z-kai/Studysapuri Eiken Grade 3 (2024 Email + Opinion) key-phrase cloze bridge auto-nav integration.
 * - Phase 134 Hotfix: Global DOM null/undefined/false guard for Element/DocumentFragment.{append,prepend,replaceChildren,before,after}.
 * - Phase 135: Eiken Grade 3 Secondary Interview (Q2/Q3 Picture + Q4/Q5 Personal) silent-safe instant-response bridge auto-nav integration.
 * - Phase 136: Grade 3 Writing Screen declutter (collapse 30 problem buttons + single primary CTA), zero-API-key direct essay corrector (Offline Eiken 3 rules + LanguageTool Before->After & 1-tap fix chips), persistent Weakness Log, and 1-tap External AI handoff (Gemini / ChatGPT / Share Sheet for Muse etc.).
 * - 100% offline-safe, silent-mode aware, localStorage backward-compatible.
 * ============================================================================ */
(function (global) {
  'use strict';

  // Phase 134 Hotfix: Prevent conditional `cond ? el(...) : null` / `false` / `undefined`
  // passed to native DOM insertion methods from rendering literal "null"/"false"/"undefined" text nodes.
  (function installDomNullGuard() {
    if (typeof global.Element === 'undefined' || global.__eigoFlowDomNullGuardInstalled) return;
    global.__eigoFlowDomNullGuardInstalled = true;
    const filterArgs = (args) => {
      const clean = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === null || a === undefined || a === false) continue;
        clean.push(a);
      }
      return clean;
    };
    const targets = [];
    if (global.Element && global.Element.prototype) targets.push(global.Element.prototype);
    if (global.DocumentFragment && global.DocumentFragment.prototype) targets.push(global.DocumentFragment.prototype);
    ['append', 'prepend', 'replaceChildren', 'before', 'after'].forEach((method) => {
      targets.forEach((proto) => {
        const orig = proto && proto[method];
        if (typeof orig !== 'function') return;
        proto[method] = function (...args) {
          return orig.apply(this, filterArgs(args));
        };
      });
    });
  })();

  const LS_EASY_START_KEY = 'eigo_flow_easy_start_unit';
  const LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';
  const LS_STREAK_SHIELD_KEY = 'eigo_flow_streak_shield_v1';
  const LS_ZKAI_PREV_KEY = 'eigo_flow_zkai_prev_v1';
  const DAILY_QUEST_GOAL = 5;

  const registry = global.EigoFlowAutoNavHooks || (() => {
    const fns = [];
    return {
      register(fn) {
        if (typeof fn === 'function' && !fns.includes(fn)) fns.push(fn);
      },
      list() {
        return fns.slice();
      },
      evaluate(ctx) {
        const out = [];
        for (const fn of fns) {
          try {
            const res = fn(ctx);
            if (res && typeof res.run === 'function' && res.title) out.push(res);
          } catch (_) {}
        }
        const doneCnt = Number(ctx && (ctx.todayPrintDone != null ? ctx.todayPrintDone : ctx.doneCnt)) || 0;
        const ksForQ = (ctx && typeof ctx.getKmState === 'function') ? ctx.getKmState() : null;
        const q = getDailyQuestStatus(doneCnt, ksForQ);
        if (q && q.badgeSuffix) {
          for (const item of out) {
            if (item && typeof item.badge === 'string' && !item.badge.includes(q.badgeSuffix)) {
              item.badge = item.badge + q.badgeSuffix;
            }
          }
        }
        const filtered = (global.EigoFlowExamPhase && typeof global.EigoFlowExamPhase.filterAutoNavCandidates === 'function')
          ? global.EigoFlowExamPhase.filterAutoNavCandidates(out, ctx)
          : out;
        return filtered.sort((a, b) => (Number(b.priority) || 0) - (Number(a.priority) || 0));
      }
    };
  })();

  global.EigoFlowAutoNavHooks = registry;

  function getTodayKey() {
    try {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } catch (_) {
      return 'today';
    }
  }

  function getDayIndex() {
    try {
      const d = new Date();
      return d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate();
    } catch (_) {
      return 0;
    }
  }

  function getDoneIdsToday() {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(LS_DAILY_DONE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.date !== getTodayKey() || !Array.isArray(parsed.doneIds)) return [];
      return parsed.doneIds;
    } catch (_) {
      return [];
    }
  }

  function markDoneToday(id) {
    try {
      if (!id || typeof localStorage === 'undefined') return;
      const cur = getDoneIdsToday();
      if (!cur.includes(id)) cur.push(id);
      localStorage.setItem(LS_DAILY_DONE_KEY, JSON.stringify({ date: getTodayKey(), doneIds: cur }));
    } catch (_) {}
  }

  function isDoneToday(id) {
    return getDoneIdsToday().includes(id);
  }

  function readEasyStart(ctx) {
    try {
      const ks = ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : null;
      if (ks && ks.p120EasyStart && !ks.p120EasyStart.consumed && ks.p120EasyStart.startUnitId) {
        return ks.p120EasyStart;
      }
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_EASY_START_KEY) : '';
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && !parsed.consumed && parsed.startUnitId) return parsed;
    } catch (_) {}
    return null;
  }

  function markEasyStartConsumed(ctx) {
    try {
      const ks = ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : null;
      if (ks && ks.p120EasyStart) ks.p120EasyStart.consumed = true;
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(LS_EASY_START_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed) {
            parsed.consumed = true;
            localStorage.setItem(LS_EASY_START_KEY, JSON.stringify(parsed));
          }
        }
      }
      if (ctx && typeof ctx.saveData === 'function') ctx.saveData();
    } catch (_) {}
  }

  // Self-contained lightweight DOM/TTS/FSRS context so js/study-suite.js modals work directly from auto-nav
  function buildStudyCtx(ctx) {
    function el(tag, attrs) {
      const node = document.createElement(tag);
      if (attrs && typeof attrs === 'object') {
        Object.keys(attrs).forEach((k) => {
          const v = attrs[k];
          if (v === null || v === undefined || v === false) return;
          if (k === 'class') node.className = String(v);
          else if (k === 'style') node.style.cssText = String(v);
          else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
          else node.setAttribute(k, String(v));
        });
      }
      for (let i = 2; i < arguments.length; i++) {
        const ch = arguments[i];
        if (ch === null || ch === undefined || ch === false) continue;
        if (typeof ch === 'string' || typeof ch === 'number') node.appendChild(document.createTextNode(String(ch)));
        else if (ch && ch.nodeType) node.appendChild(ch);
      }
      return node;
    }
    const kmStateFn = () => (ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : {}) || {};
    const saveDataFn = () => { if (ctx && typeof ctx.saveData === 'function') ctx.saveData(); };
    const soundAllowed = () => !(ctx && ctx.silent);
    const speakNow = (text, rate) => {
      try {
        if (!soundAllowed() || typeof speechSynthesis === 'undefined') return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(String(text || ''));
        u.lang = 'en-US';
        u.rate = Number(rate) || 1.0;
        speechSynthesis.speak(u);
      } catch (_) {}
    };
    const p104RecordFsrs = (cardId, isOk, elapsedMs, targetMs, meta) => {
      try {
        const fsrs = global.EigoFlowFSRS;
        const reviewFn = fsrs && (typeof fsrs.review === 'function' ? fsrs.review : fsrs.reviewCard);
        if (typeof reviewFn !== 'function') return;
        const ks = kmStateFn();
        if (!ks.fsrsMap || typeof ks.fsrsMap !== 'object') ks.fsrsMap = {};
        if (!ks.fsrsCards || typeof ks.fsrsCards !== 'object') ks.fsrsCards = {};
        const prev = ks.fsrsMap[cardId] || ks.fsrsCards[cardId] || null;
        const rating = isOk ? ((elapsedMs && targetMs && elapsedMs <= targetMs) ? 4 : 3) : 1;
        const nextCard = Object.assign({}, prev, reviewFn(prev, rating), meta || {});
        ks.fsrsMap[cardId] = nextCard;
        ks.fsrsCards[cardId] = nextCard;
      } catch (_) {}
    };
    return {
      el,
      $: (id) => (typeof document !== 'undefined' ? document.getElementById(id) : null),
      sfx: { tap: () => {}, ok: () => {}, nudge: () => {}, ng: () => {} },
      toast: () => {},
      soundAllowed,
      speakNow,
      kmState: kmStateFn,
      saveData: saveDataFn,
      p104RecordFsrs,
      actions: (ctx && ctx.actions) ? ctx.actions : null,
      p102OpenPronLabModal: null,
      p102DetectConnectedSpeech: null,
      p109BuildWordEpisodeBox: null,
      EIKEN_EXAM_DATA: null
    };
  }

  function pickRotatedStory(tg, offset) {
    const stApi = global.EIGO_FLOW_STORY_READERS;
    if (!stApi || typeof stApi.getStoriesByGrade !== 'function') return null;
    const list = stApi.getStoriesByGrade(tg) || [];
    if (!list.length) return null;
    const idx = (getDayIndex() + (Number(offset) || 0)) % list.length;
    return list[idx];
  }

  function buildK15Card(ctx, tg, done, idOverride) {
    const id = idOverride || 'k15_pattern_drill';
    const ks = ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : null;
    const doneMap = (ks && ks.patternDrillDone) || {};
    const suite = global.EigoFlowKumonSuite;
    const prog = (suite && typeof suite.getPatternProgress === 'function')
      ? suite.getPatternProgress(tg, doneMap)
      : { done: 0, total: (suite && Array.isArray(suite.PATTERN_DRILLS)) ? suite.PATTERN_DRILLS.filter(s => s.grade === tg).length : 9, nextSet: null };
    const nextTitle = prog.nextSet ? prog.nextSet.title : `英検${tg}級 5連変換パターンドリル`;
    return {
      id,
      priority: 55,
      urgent: false,
      badge: `🔁 今日のプリント${done + 1}枚目（${tg}級・${prog.done}/${prog.total}セット完了）`,
      title: `次：${nextTitle}`,
      desc: '1つの基本文を5段階へ連続変換！文法・語順ルールを手と頭で一気に自動化します。',
      cta: '5連変換ドリルをはじめる',
      run: () => {
        markDoneToday(id);
        ctx.actions.openPatternDrill(tg);
      }
    };
  }

  function buildK10Card(ctx, tg, done, idOverride) {
    const id = idOverride || 'k10_story_reader';
    const ks = ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : null;
    const storyMap = (ks && ks.storyReadDone) || {};
    const readIds = Object.keys(storyMap).filter(k => storyMap[k] && storyMap[k].done);
    const stApi = global.EIGO_FLOW_STORY_READERS;
    const ms = (stApi && typeof stApi.getMilestoneProgress === 'function')
      ? stApi.getMilestoneProgress(readIds)
      : null;
    const nextStory = (stApi && typeof stApi.getNextUnreadStory === 'function')
      ? stApi.getNextUnreadStory(tg, readIds)
      : null;
    const nextWords = (nextStory && stApi && typeof stApi.countWords === 'function')
      ? stApi.countWords(nextStory)
      : 0;
    const nextHint = nextStory
      ? ` 次のおすすめ：「${nextStory.titleJa || nextStory.title}」${nextWords ? `（約${nextWords}語）` : ''}`
      : '';
    const msBadge = ms
      ? `累計 ${ms.readWords}語 / 次目標 ${ms.nextMilestone}語`
      : `${tg}級 多読ライブラリー`;
    return {
      id,
      priority: 55,
      urgent: false,
      badge: `📚 今日のプリント${done + 1}枚目（${msBadge}）`,
      title: `英検${tg}級 ストーリー多読（／スラッシュ直読対応）`,
      desc: ms
        ? `現在 ${ms.readStories}/${ms.totalStories}編読了！${nextHint} 英語の語順のまま直読して多読語数を伸ばそう。`
        : '物語を英語の語順のまま直読！累計多読ワード数も加算されます。',
      cta: '多読ストーリーを開く',
      run: () => {
        markDoneToday(id);
        ctx.actions.openStoryLibrary(tg);
      }
    };
  }

  function buildS11RapidVocabCard(ctx, tg, done, idOverride) {
    const id = idOverride || 's11_rapid_vocab';
    const suite = global.EigoFlowStudySuite;
    if (!suite || typeof suite.openRapidVocabModal !== 'function') return null;
    const ks = ctx && typeof ctx.getKmState === 'function' ? ctx.getKmState() : null;
    const totalDone = (ks && ks.rapidVocabTotal) || 0;
    return {
      id,
      priority: 55,
      urgent: false,
      badge: `⚡ 今日のプリント${done + 1}枚目（累計 ${totalDone}語チェック）`,
      title: `英検${tg}級 落下4択・段階ステップ復習（忘れかけ復習）`,
      desc: '8.5秒の落下4択から文字タイルへ段階アップ！声なしでも全判定が記録され、忘れかけた頃に復習として出ます。',
      cta: '高速単語回転をはじめる',
      run: () => {
        markDoneToday(id);
        suite.openRapidVocabModal(buildStudyCtx(ctx), tg);
      }
    };
  }

  function buildMikanTimeAttackCard(ctx, tg, done, idOverride) {
    const id = idOverride || 'mikan_time_attack';
    const suite = global.EigoFlowStudySuite;
    if (!suite || typeof suite.openMikanTimeAttackModal !== 'function') return null;
    return {
      id,
      priority: 55,
      urgent: false,
      badge: `🍊 今日のプリント${done + 1}枚目（3秒4択タイムアタック）`,
      title: `英検${tg}級 3秒4択タイムアタック（10語・0ミスまで即時リトライ）`,
      desc: '英単語を見て3秒以内に正しい意味を4択で即答！間違えた語だけを0ミスになるまでその場でリピートします。',
      cta: '3秒4択タイムアタック開始',
      run: () => {
        markDoneToday(id);
        suite.openMikanTimeAttackModal(buildStudyCtx(ctx), tg);
      }
    };
  }

  function buildWritingBridgeCard(ctx, done, idOverride, priorityOverride) {
    const id = idOverride || 'writing_bridge_g3';
    const suite = global.EigoFlowStudySuite;
    if (!suite || typeof suite.openWritingBridgeModal !== 'function') return null;
    return {
      id,
      priority: typeof priorityOverride === 'number' ? priorityOverride : 55,
      urgent: false,
      badge: `✍️ 今日のプリント${done + 1}枚目（3級英作文・型フレーズ）`,
      title: '英検3級 2024新形式Eメール＆意見論述・満点フレーズ穴埋め（4型）',
      desc: ctx && ctx.silent
        ? '声なしOK！頻出の型フレーズを穴埋めで身につけてから本番英作文へ1タップ接続します。'
        : '2024新形式Eメールと意見論述の満点テンプレートを穴埋め定着！完了後そのまま本番英作文へ進めます。',
      cta: 'ライティング型ブリッジ開始',
      run: () => {
        markDoneToday(id);
        suite.openWritingBridgeModal(buildStudyCtx(ctx), 'all');
      }
    };
  }

  function buildInterviewBridgeCard(ctx, done, idOverride, priorityOverride) {
    const id = idOverride || 'interview_bridge_g3';
    const suite = global.EigoFlowStudySuite;
    if (!suite || typeof suite.openInterviewBridgeModal !== 'function') return null;
    return {
      id,
      priority: typeof priorityOverride === 'number' ? priorityOverride : 55,
      urgent: false,
      badge: `🎙️ 英検3級 今日のプリント${done + 1}枚目（二次面接・即答型ブリッジ）`,
      title: '英検3級 二次面接（イラストQ2/Q3＆個人質問Q4/Q5）即答フレーズ4型',
      desc: ctx && ctx.silent
        ? '声なしOK！イラスト描写とQ4/Q5の満点即答フレーズを穴埋めで定着させ、本番面接に備えます。'
        : 'イラスト描写と個人質問の満点即答フレーズを穴埋め定着！完了後そのまま本番二次面接へ進めます。',
      cta: '二次面接・即答型ブリッジ開始',
      run: () => {
        markDoneToday(id);
        suite.openInterviewBridgeModal(buildStudyCtx(ctx), 'all');
      }
    };
  }

  function buildS9ReadLookUpCard(ctx, tg, done) {
    const suite = global.EigoFlowStudySuite;
    const story = pickRotatedStory(tg, done);
    if (!suite || typeof suite.openReadAndLookUpModal !== 'function' || !story || !Array.isArray(story.sentences) || !story.sentences.length) return null;
    const id = 's9_read_lookup';
    return {
      id,
      priority: 55,
      urgent: false,
      badge: `👀 今日のプリント${done + 1}枚目（見てすぐ話す練習）`,
      title: `Read & Look Up：「${story.title || `英検${tg}級ストーリー`}」`,
      desc: '見て音読→英文を隠して顔を上げて即発話！長文の英文がそのまま口から出る回路を作ります。',
      cta: 'リード＆ルックアップ開始',
      run: () => {
        markDoneToday(id);
        suite.openReadAndLookUpModal(buildStudyCtx(ctx), story.sentences.slice(0, 5), story.title || `英検${tg}級`);
      }
    };
  }

  function buildS10DictationCard(ctx, tg, done) {
    const suite = global.EigoFlowStudySuite;
    const story = pickRotatedStory(tg, done + 1);
    if (!suite || typeof suite.openSentenceDictationModal !== 'function' || !story || !Array.isArray(story.sentences) || !story.sentences.length) return null;
    const id = 's10_dictation';
    const scriptText = story.sentences.slice(0, 4).map(s => s.en).join('\n');
    return {
      id,
      priority: 55,
      urgent: false,
      badge: `✍️ 今日のプリント${done + 1}枚目（1文ディクテーション）`,
      title: `1文ディクテーション：「${story.title || `英検${tg}級ストーリー`}」`,
      desc: '聞き取れなかった音・スペルを一発で可視化！リスニング満点に直結する精聴トレーニングです。',
      cta: 'ディクテーションをはじめる',
      run: () => {
        markDoneToday(id);
        suite.openSentenceDictationModal(buildStudyCtx(ctx), scriptText, story.title || `英検${tg}級`);
      }
    };
  }

  // 1) K1: Kumon-style "Easy 100-Point Start" right after Placement Diagnostic
  registry.register((ctx) => {
    const es = readEasyStart(ctx);
    if (!es || !ctx || !ctx.actions || typeof ctx.actions.startK1EasyStart !== 'function') return null;
    const g = String(es.grade || ctx.tg || '5');
    return {
      id: 'k1_easy_start',
      priority: 95,
      urgent: true,
      badge: `🎯 診断直結・100点スタート（${g === '2p' ? '準2' : g}級）`,
      title: `推奨単元「${es.startUnitTitle || es.startUnitId}」から100点スタート！`,
      desc: es.easyStartReason || '少し易しめの出発点からスラスラ100点を取って学習リズムを作ります。',
      cta: '100点スタート（10問）をはじめる',
      run: () => {
        markEasyStartConsumed(ctx);
        ctx.actions.startK1EasyStart(es);
      }
    };
  });

  // 2) K19: Kumon Promotion Exam when required units are mastered
  registry.register((ctx) => {
    const promo = global.EigoFlowKumonPromotion;
    if (!promo || !ctx || !ctx.actions || typeof ctx.actions.startPromotionExam !== 'function') return null;
    const st = ctx.k19Status;
    if (!st || !st.nextExam || !st.nextExam.readyForExam) return null;
    const nx = st.nextExam;
    return {
      id: 'k19_promotion_exam',
      priority: 85,
      urgent: false,
      badge: `🏅 進級テスト受験OK（現在 ${st.yearsAhead}学年先相当）`,
      title: `${nx.label} 進級テスト（${nx.targetMinutes}分・合格${nx.passRatePct}%）`,
      desc: '時間内に高得点で合格すると「高進度トロフィー」がアンロックされます！',
      cta: `進級テスト（${nx.label}）に挑戦`,
      run: () => ctx.actions.startPromotionExam(nx.grade)
    };
  });

  // 3) A4: Anki Leech Card Rescue (triggers when 3+ high-lapse leech cards accumulate and not rescued today)
  registry.register((ctx) => {
    if (!ctx || isDoneToday('a4_leech_rescue')) return null;
    const fsrs = global.EigoFlowFSRS;
    const ks = typeof ctx.getKmState === 'function' ? ctx.getKmState() : null;
    if (!fsrs || typeof fsrs.getLeechCards !== 'function' || !ks) return null;
    const mergedFsrs = typeof fsrs.mergeFsrsStores === 'function'
      ? fsrs.mergeFsrsStores(ks)
      : Object.assign({}, ks.fsrsCards || {}, ks.fsrsMap || {});
    const leeches = fsrs.getLeechCards(mergedFsrs, { threshold: 3 });
    if (!Array.isArray(leeches) || leeches.length < 3) return null;
    const tg = String(ctx.tg || '3');
    const suite = global.EigoFlowStudySuite;
    const canWeak = ctx.actions && typeof ctx.actions.gWeakRevenge === 'function';
    const canRapid = suite && typeof suite.openRapidVocabModal === 'function';
    if (!canWeak && !canRapid) return null;
    return {
      id: 'a4_leech_rescue',
      priority: 75,
      urgent: false,
      badge: `🩹 何度も間違える問題を克服（${leeches.length}件）`,
      title: `3回以上まちがえた${leeches.length}件をここで突破しよう！`,
      desc: '何度も間違えてしまう問題だけを集めました。ここで一気に得意に変えよう！',
      cta: '苦手な問題をやり直す',
      run: () => {
        markDoneToday('a4_leech_rescue');
        const hasEkWeak93 = (global._p259 && typeof global._p259.buildWeakRevengeQueue === 'function')
          ? ((global._p259.buildWeakRevengeQueue(tg, { commit: false }) || {}).queue || []).length > 0
          : true;
        if (canWeak && hasEkWeak93) ctx.actions.gWeakRevenge(tg);
        else if (canRapid) suite.openRapidVocabModal(buildStudyCtx(ctx), tg);
        else if (canWeak) ctx.actions.gWeakRevenge(tg);
      }
    };
  });

  function buildEiken3WritingCard(ctx, writingDom, done) {
    const runWriting = ctx && ctx.actions && (ctx.actions.writingAuto || ctx.actions.writing);
    if (typeof runWriting !== 'function' || !writingDom) return null;
    const total = Number(writingDom.total) || 0;
    const cleared = Number(writingDom.done) || 0;
    const remain = Math.max(0, total - cleared);
    if (remain <= 0) return null;
    return {
      id: 'eiken3_writing_auto',
      priority: 62,
      urgent: false,
      badge: `✍️ 英検3級 今日のプリント${done + 1}枚目（英作文・Eメール ${cleared}/${total}題）`,
      title: `3級 英作文・Eメール（残り${remain}題・2024新形式）`,
      desc: ctx.silent
        ? '声なしOK！未クリアのEメール・意見論述から1題を自動出題。10大減点チェック＆リライト比較で16/16満点を狙おう。'
        : '2024年新形式のEメール＆意見論述を1日1題ペースで攻略！未クリアの題を自動で開きます。',
      cta: '次の英作文・Eメール（1題）に挑戦',
      run: () => {
        markDoneToday('eiken3_writing_auto');
        runWriting();
      }
    };
  }

  function buildEiken3InterviewCard(ctx, interviewDom, done) {
    const runInterview = ctx && ctx.actions && (ctx.actions.interviewAuto || ctx.actions.interview);
    if (typeof runInterview !== 'function' || !interviewDom) return null;
    const total = Number(interviewDom.total) || 0;
    const cleared = Number(interviewDom.done) || 0;
    const remain = Math.max(0, total - cleared);
    if (remain <= 0) return null;
    return {
      id: 'eiken3_interview_auto',
      priority: 62,
      urgent: false,
      badge: `🎙️ 英検3級 今日のプリント${done + 1}枚目（二次面接 ${cleared}/${total}枚）`,
      title: `3級 二次面接カード（残り${remain}枚・本番5問）`,
      desc: '音声ありモードで本番さながらの二次面接を1枚仕上げよう！音読・イラスト描写・個人質問まで一気通貫。',
      cta: '次の二次面接カード（5問）に挑戦',
      run: () => {
        markDoneToday('eiken3_interview_auto');
        runInterview();
      }
    };
  }

  // 3.5) Phase 128, 133 & 135: Eiken Grade 3 Writing/Interview Bridge (early warm-up) + Writing/Interview daily auto-insertion
  registry.register((ctx) => {
    if (!ctx || String(ctx.tg || '') !== '3' || !ctx.actions) return null;
    const done = Number(ctx.todayPrintDone) || 0;
    if (done < 1) return null;
    if (isDoneToday('eiken3_writing_auto') || isDoneToday('eiken3_interview_auto')) return null;

    const domains = (ctx.g3Breakdown && Array.isArray(ctx.g3Breakdown.domains)) ? ctx.g3Breakdown.domains : [];
    const writingDom = domains.find(d => d && d.id === 'writing');
    const interviewDom = domains.find(d => d && d.id === 'interview');
    const writingCleared = writingDom ? (Number(writingDom.done) || 0) : 0;
    const interviewCleared = interviewDom ? (Number(interviewDom.done) || 0) : 0;
    const hasWriting = !!(writingDom && writingCleared < (Number(writingDom.total) || 0));
    const hasInterview = !!(interviewDom && interviewCleared < (Number(interviewDom.total) || 0));

    // Phase 133: Early Grade 3 writing learners (<3 prompts cleared) warm up with 2024 Email/Opinion key-phrase bridge first
    if (hasWriting && writingCleared < 3 && !isDoneToday('writing_bridge_g3')) {
      const bridgeCard = buildWritingBridgeCard(ctx, done, 'writing_bridge_g3', 63);
      if (bridgeCard) return bridgeCard;
    }

    if (ctx.silent) {
      if (hasWriting) return buildEiken3WritingCard(ctx, writingDom, done);
      if (hasInterview && !isDoneToday('interview_bridge_g3')) {
        return buildInterviewBridgeCard(ctx, done, 'interview_bridge_g3', 62);
      }
      return null;
    }

    const dayIdx = (typeof ctx.dayIndex === 'number' && Number.isFinite(ctx.dayIndex)) ? ctx.dayIndex : getDayIndex();
    const preferInterview = (dayIdx % 2 === 0);
    if (preferInterview) {
      if (hasInterview) {
        if (interviewCleared < 3 && !isDoneToday('interview_bridge_g3')) {
          const ivBridge = buildInterviewBridgeCard(ctx, done, 'interview_bridge_g3', 63);
          if (ivBridge) return ivBridge;
        }
        const ivCard = buildEiken3InterviewCard(ctx, interviewDom, done);
        if (ivCard) return ivCard;
      }
      if (hasWriting) return buildEiken3WritingCard(ctx, writingDom, done);
    } else {
      if (hasWriting) {
        const wrCard = buildEiken3WritingCard(ctx, writingDom, done);
        if (wrCard) return wrCard;
      }
      if (hasInterview) {
        if (interviewCleared < 3 && !isDoneToday('interview_bridge_g3')) {
          const ivBridge = buildInterviewBridgeCard(ctx, done, 'interview_bridge_g3', 63);
          if (ivBridge) return ivBridge;
        }
        return buildEiken3InterviewCard(ctx, interviewDom, done);
      }
    }
    return null;
  });

  // 4) Daily Print Stack Rotation (S9/S10/S11 + mikan + WritingBridge + InterviewBridge + K15 + K10 + K14) with anti-stuck daily memory
  registry.register((ctx) => {
    if (!ctx || !ctx.actions) return null;
    const tg = String(ctx.tg || '3');
    const done = Number(ctx.todayPrintDone) || 0;
    const slot = done % 5;

    // Slot 1: Studysapuri / Seki-shiki / mikan / Grade 3 Writing & Interview Bridge Training
    if (slot === 1 && global.EigoFlowStudySuite) {
      const dayIdx = (typeof ctx.dayIndex === 'number' && Number.isFinite(ctx.dayIndex)) ? ctx.dayIndex : getDayIndex();
      if (ctx.silent) {
        const silentOrder = [
          () => (!isDoneToday('mikan_time_attack') ? buildMikanTimeAttackCard(ctx, tg, done, 'mikan_time_attack') : null),
          () => (!isDoneToday('s11_rapid_vocab') ? buildS11RapidVocabCard(ctx, tg, done, 's11_rapid_vocab') : null)
        ];
        if (tg === '3') {
          silentOrder.push(() => (!isDoneToday('writing_bridge_g3') ? buildWritingBridgeCard(ctx, done, 'writing_bridge_g3', 55) : null));
          silentOrder.push(() => (!isDoneToday('interview_bridge_g3') ? buildInterviewBridgeCard(ctx, done, 'interview_bridge_g3', 55) : null));
        }
        const sStart = dayIdx % silentOrder.length;
        for (let k = 0; k < silentOrder.length; k++) {
          const card = silentOrder[(sStart + k) % silentOrder.length]();
          if (card) return card;
        }
      } else {
        const order = [
          () => (!isDoneToday('s11_rapid_vocab') ? buildS11RapidVocabCard(ctx, tg, done, 's11_rapid_vocab') : null),
          () => (!isDoneToday('mikan_time_attack') ? buildMikanTimeAttackCard(ctx, tg, done, 'mikan_time_attack') : null),
          () => (!isDoneToday('s10_dictation') ? buildS10DictationCard(ctx, tg, done) : null),
          () => (!isDoneToday('s9_read_lookup') ? buildS9ReadLookUpCard(ctx, tg, done) : null)
        ];
        if (tg === '3') {
          order.push(() => (!isDoneToday('writing_bridge_g3') ? buildWritingBridgeCard(ctx, done, 'writing_bridge_g3', 55) : null));
          order.push(() => (!isDoneToday('interview_bridge_g3') ? buildInterviewBridgeCard(ctx, done, 'interview_bridge_g3', 55) : null));
        }
        const startIdx = dayIdx % order.length;
        for (let k = 0; k < order.length; k++) {
          const card = order[(startIdx + k) % order.length]();
          if (card) return card;
        }
      }
    }

    // Slot 2: K15 Pattern Drill (auto-advances to S11 if already done today)
    if (slot === 2 && typeof ctx.actions.openPatternDrill === 'function' && global.EigoFlowKumonSuite) {
      if (!isDoneToday('k15_pattern_drill')) {
        return buildK15Card(ctx, tg, done, 'k15_pattern_drill');
      }
      if (!isDoneToday('s11_rapid_vocab_slot2') && global.EigoFlowStudySuite) {
        return buildS11RapidVocabCard(ctx, tg, done, 's11_rapid_vocab_slot2');
      }
    }

    // Slot 3: K10 Story Reader (auto-advances to K15 if already done today)
    if (slot === 3 && typeof ctx.actions.openStoryLibrary === 'function' && global.EIGO_FLOW_STORY_READERS) {
      if (!isDoneToday('k10_story_reader')) {
        return buildK10Card(ctx, tg, done, 'k10_story_reader');
      }
      if (!isDoneToday('k15_pattern_drill_slot3') && typeof ctx.actions.openPatternDrill === 'function' && global.EigoFlowKumonSuite) {
        return buildK15Card(ctx, tg, done, 'k15_pattern_drill_slot3');
      }
    }

    // Slot 4: K14 Pronunciation & Connected Speech Lab (voice-enabled) OR silent-safe S11/mikan/WritingBridge/InterviewBridge/K10 fallback
    if (slot === 4) {
      if (!ctx.silent && typeof ctx.actions.openPronLab === 'function' && !isDoneToday('k14_pron_lab')) {
        return {
          id: 'k14_pron_lab',
          priority: 55,
          urgent: false,
          badge: `🎙️ K14 今日のプリント${done + 1}枚目（発音＆音声変化ラボ）`,
          title: 'AI発音＆音声変化（リンキング／リダクション）チェック',
          desc: 'ネイティブの音のつながりを可視化して1文発音チェック！リスニング力も同時UP。',
          cta: '発音ラボを開く',
          run: () => {
            markDoneToday('k14_pron_lab');
            ctx.actions.openPronLab();
          }
        };
      }
      if (ctx.silent) {
        if (!isDoneToday('s11_rapid_vocab_silent') && global.EigoFlowStudySuite) {
          return buildS11RapidVocabCard(ctx, tg, done, 's11_rapid_vocab_silent');
        }
        if (!isDoneToday('mikan_time_attack_silent') && global.EigoFlowStudySuite) {
          return buildMikanTimeAttackCard(ctx, tg, done, 'mikan_time_attack_silent');
        }
        if (tg === '3' && !isDoneToday('writing_bridge_g3_silent') && global.EigoFlowStudySuite) {
          return buildWritingBridgeCard(ctx, done, 'writing_bridge_g3_silent', 55);
        }
        if (tg === '3' && !isDoneToday('interview_bridge_g3_silent') && global.EigoFlowStudySuite) {
          return buildInterviewBridgeCard(ctx, done, 'interview_bridge_g3_silent', 55);
        }
        if (!isDoneToday('k10_story_reader_silent') && typeof ctx.actions.openStoryLibrary === 'function' && global.EIGO_FLOW_STORY_READERS) {
          return buildK10Card(ctx, tg, done, 'k10_story_reader_silent');
        }
      }
    }

    return null;
  });

  // --------------------------------------------------------------------------
  // Phase 129-130 (1): Duolingo-Style Daily Print Quest & Live Streak Shield
  // Unified with js/app.js ks.streakShields & DATA.stats.streakDays (1-day miss protection)
  // --------------------------------------------------------------------------
  function parseYmdUtc(ymd) {
    const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function formatYmdUtc(ms) {
    const d = new Date(ms);
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
  }

  function readShieldRecord() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(LS_STREAK_SHIELD_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object') return p;
        }
      }
    } catch (_) {}
    return { shields: 0, lastEarnedDate: '', lastUsedDate: '' };
  }

  function writeShieldRecord(rec) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_STREAK_SHIELD_KEY, JSON.stringify(rec));
      }
    } catch (_) {}
  }

  function getDailyQuestStatus(doneCount, ks) {
    const done = Math.max(0, Number(doneCount) || 0);
    const goal = DAILY_QUEST_GOAL;
    const remaining = Math.max(0, goal - done);
    const completed = done >= goal;
    const saved = readShieldRecord();
    const ksShields = (ks && typeof ks.streakShields === 'number') ? ks.streakShields : 0;
    let shields = Math.max(0, Math.min(2, Math.max(Number(saved.shields) || 0, ksShields)));
    const today = getTodayKey();
    if (completed && saved.lastEarnedDate !== today) {
      shields = Math.min(2, shields + 1);
      writeShieldRecord({ shields, lastEarnedDate: today, lastUsedDate: saved.lastUsedDate || '' });
    } else if (ks && ksShields !== shields) {
      writeShieldRecord({ shields, lastEarnedDate: saved.lastEarnedDate || '', lastUsedDate: saved.lastUsedDate || '' });
    }
    if (ks && typeof ks === 'object') {
      ks.streakShields = shields;
    }
    let badgeSuffix = '';
    if (completed) {
      badgeSuffix = `｜✅ 今日の分クリア（お休みガード${shields}/2）`;
    } else if (remaining <= 2) {
      badgeSuffix = `｜🎯 あと${remaining}枚で今日の分クリア`;
    }
    return { done, goal, remaining, completed, shields, badgeSuffix };
  }

  function consumeStreakShieldIfNeeded(lastStudyDateStr, todayStr, ks) {
    const lastMs = parseYmdUtc(lastStudyDateStr);
    const todayMs = parseYmdUtc(todayStr || getTodayKey());
    if (lastMs === null || todayMs === null) return false;
    const diffDays = Math.round((todayMs - lastMs) / 86400000);
    if (diffDays !== 2) return false;
    const saved = readShieldRecord();
    const ksShields = (ks && typeof ks.streakShields === 'number') ? ks.streakShields : 0;
    const available = Math.max(0, Math.min(2, Math.max(Number(saved.shields) || 0, ksShields)));
    if (available < 1) return false;
    const missedDate = formatYmdUtc(todayMs - 86400000);
    const nextShields = available - 1;
    writeShieldRecord({ shields: nextShields, lastEarnedDate: saved.lastEarnedDate || '', lastUsedDate: missedDate });
    if (ks && typeof ks === 'object') {
      ks.streakShields = nextShields;
      if (!ks.streakFrozenDates || typeof ks.streakFrozenDates !== 'object') ks.streakFrozenDates = {};
      ks.streakFrozenDates[missedDate] = true;
    }
    return true;
  }

  global.EigoFlowDailyQuest = {
    DAILY_QUEST_GOAL,
    getDailyQuestStatus,
    consumeStreakShieldIfNeeded
  };

  // --------------------------------------------------------------------------
  // Phase 129-130 (2): Z-kai compareWritingRevision Before/After Rewrite UI Hook
  // Persists per-prompt last evaluation in localStorage so reloads keep comparison.
  // --------------------------------------------------------------------------
  function loadZkaiPrevMap() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(LS_ZKAI_PREV_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      }
    } catch (_) {}
    return {};
  }

  function saveZkaiPrevMap(map) {
    try {
      if (typeof localStorage === 'undefined') return;
      const keys = Object.keys(map);
      if (keys.length > 30) {
        for (const k of keys.slice(0, keys.length - 30)) delete map[k];
      }
      localStorage.setItem(LS_ZKAI_PREV_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  const zkaiPrevEvalMap = loadZkaiPrevMap();
  const zkaiRoEvalMap = {};

  function evaluateAndCompareWriting(promptKey, text, score, isEmail, item) {
    const promptSig = String((item && (item.id || item.q || item.prompt)) || '').trim().slice(0, 80);
    const key = String(promptKey || promptSig || (isEmail ? 'email_generic' : 'opinion_generic'));
    const isGenericKey = key === 'opinion_generic' || key === 'email_generic';
    const isUnscored = (score === null || score === undefined || !Number.isFinite(Number(score)));
    const grading = global.EigoFlowGrading;
    const zkai = (grading && typeof grading.evaluateWritingZkaiChecklist === 'function')
      ? grading.evaluateWritingZkaiChecklist(text, !!isEmail, item || null)
      : null;
    const currEval = {
      score: isUnscored ? null : Number(score),
      maxScore: 16,
      isUnscored,
      promptSig,
      checklist: zkai ? {
        passedCount: zkai.passedCount,
        totalChecks: zkai.totalChecks,
        traps: { issues: (zkai.traps && Array.isArray(zkai.traps.issues)) ? zkai.traps.issues.slice() : [] },
        checks: Array.isArray(zkai.checks) ? zkai.checks.map(c => ({ id: c.id, ok: !!c.ok, label: c.label })) : []
      } : null,
      text: String(text || '')
    };
    const isRo685 = !!(global && global.__EIGO_FLOW_READONLY__);
    const targetMap685 = isRo685 ? zkaiRoEvalMap : zkaiPrevEvalMap;
    const rawPrev = targetMap685[key] || null;
    const samePrompt = !!(rawPrev && !isGenericKey && (promptSig ? rawPrev.promptSig === promptSig : !rawPrev.promptSig));
    const sameText685 = !!(rawPrev && typeof rawPrev.text === 'string' && rawPrev.text.trim() === currEval.text.trim());
    let prevEval = (rawPrev && samePrompt && !sameText685 && !rawPrev.isUnscored && typeof rawPrev.text === 'string' && rawPrev.text.trim().length > 0) ? rawPrev : null;
    if (prevEval && grading && typeof grading.evaluateWritingZkaiChecklist === 'function') {
      const rePrevZkai = grading.evaluateWritingZkaiChecklist(prevEval.text, !!isEmail, item || null);
      if (rePrevZkai) {
        prevEval = {
          ...prevEval,
          checklist: {
            passedCount: rePrevZkai.passedCount,
            totalChecks: rePrevZkai.totalChecks,
            traps: { issues: (rePrevZkai.traps && Array.isArray(rePrevZkai.traps.issues)) ? rePrevZkai.traps.issues.slice() : [] },
            checks: Array.isArray(rePrevZkai.checks) ? rePrevZkai.checks.map(c => ({ id: c.id, ok: !!c.ok, label: c.label })) : []
          }
        };
      }
    }
    const comparison = (!isUnscored && prevEval && grading && typeof grading.compareWritingRevision === 'function')
      ? grading.compareWritingRevision(prevEval, currEval)
      : null;
    if (!isUnscored && !isGenericKey) {
      targetMap685[key] = currEval;
      if (!isRo685) saveZkaiPrevMap(zkaiPrevEvalMap);
    }
    return { current: currEval, comparison };
  }

  global.EigoFlowZkaiRewriteHelper = {
    evaluateAndCompareWriting,
    resetHistory: () => {
      for (const k of Object.keys(zkaiPrevEvalMap)) delete zkaiPrevEvalMap[k];
      for (const k of Object.keys(zkaiRoEvalMap)) delete zkaiRoEvalMap[k];
      try { if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_ZKAI_PREV_KEY); } catch (_) {}
    }
  };

  function renderZkaiRewriteBoxInto(outEl, taEl, result) {
    if (!outEl || typeof document === 'undefined') return;
    const existing = outEl.querySelector('#p129RewriteCmpBox');
    if (existing) existing.remove();
    const cmp = result && result.comparison;
    const curr = result && result.current;
    const box = document.createElement('div');
    box.id = 'p129RewriteCmpBox';
    box.style.cssText = 'margin-top:8px;padding:8px 10px;border-radius:10px;word-break:break-word;';

    const needsRewrite741 = !!(curr && (curr.isUnscored || (curr.score !== null && curr.score < 16)));
    const addFocusBtn = (label, isPrimary) => {
      if (!taEl) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = isPrimary ? 'btn sm primary' : 'btn sm soft';
      b.style.marginTop = '6px';
      b.textContent = label;
      b.addEventListener('click', () => {
        try {
          taEl.focus();
          if (typeof taEl.scrollIntoView === 'function') taEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (_) {}
      });
      box.appendChild(b);
    };

    const currChecks = curr && curr.checklist && Array.isArray(curr.checklist.checks) ? curr.checklist.checks : [];
    const currOffTopic = currChecks.some(c => c && (c.id === 'topic' || c.id === 'email_q') && !c.ok);
    if (currOffTopic) {
      if (typeof document !== 'undefined' && document.querySelector && document.querySelector('.p472-offtopic-primary')) return;
      box.style.border = '1px solid #fca5a5';
      box.style.background = '#fef2f2';
      box.style.fontSize = '0.75rem';
      box.style.color = '#991b1b';
      const msg = document.createElement('div');
      msg.textContent = '📝 お題に沿っていないため、リライト比較（点数アップ）は参考対象外です。まずお題の言葉を使って書き直そう。';
      box.appendChild(msg);
      addFocusBtn('✏️ お題に沿って書き直す');
      outEl.appendChild(box);
      return;
    }
    if (cmp) {
      const good = !!(cmp.scoreDelta >= 0 && (cmp.reachedFullScore || cmp.improved));
      box.style.border = good ? '1px solid #86efac' : '1px solid #fcd34d';
      box.style.background = good ? '#ecfdf5' : '#fffbeb';
      const title = document.createElement('div');
      title.style.cssText = 'font-size:0.78rem;font-weight:900;color:' + (good ? '#166534' : '#92400e') + ';';
      title.textContent = '🔄 リライト再提出比較：' + cmp.summary;
      box.appendChild(title);
      if (Array.isArray(cmp.resolvedTraps) && cmp.resolvedTraps.length > 0) {
        const resDiv = document.createElement('div');
        resDiv.style.cssText = 'margin-top:4px;font-size:0.74rem;color:#15803d;font-weight:700;';
        resDiv.textContent = '✅ 解消した減点ポイント：' + cmp.resolvedTraps.slice(0, 3).join(' ／ ');
        box.appendChild(resDiv);
      }
      const coachBox111 = (typeof document !== 'undefined' && typeof document.getElementById === 'function')
        ? (document.getElementById('p136CoachResultBox') || document.getElementById('p136CoachBox'))
        : null;
      const coachTxt111 = coachBox111 ? String(coachBox111.textContent || '') : '';
      const uniqueRem111 = Array.isArray(cmp.remainingTraps)
        ? cmp.remainingTraps.filter(t => {
            const s = String(t || '').trim();
            if (!s) return false;
            if (!coachTxt111) return true;
            if (coachTxt111.includes(s)) return false;
            const mWord = s.match(/「([A-Za-z][A-Za-z'-]{1,})」/);
            if (mWord && coachTxt111.includes('「' + mWord[1] + '」')) return false;
            return true;
          })
        : [];
      if (uniqueRem111.length > 0) {
        const remDiv = document.createElement('div');
        remDiv.style.cssText = 'margin-top:4px;font-size:0.74rem;color:#b45309;';
        remDiv.textContent = '🔧 残り修正ポイント（' + uniqueRem111.length + '件）：' + uniqueRem111.join(' ／ ');
        box.appendChild(remDiv);
      }
      if (!cmp.reachedFullScore) addFocusBtn('✏️ 任意：さらに磨いて再提出する');
      outEl.appendChild(box);
    } else if (curr && curr.isUnscored) {
      box.style.border = '1px dashed #93c5fd';
      box.style.background = '#eff6ff';
      box.style.fontSize = '0.75rem';
      box.style.color = '#1e3a8a';
      const msg = document.createElement('div');
      msg.textContent = '🔄 目安語数に達してから再採点すると、同じお題の Before → After を比較できます。';
      box.appendChild(msg);
      addFocusBtn('✏️ 語数を足して書き直す', true);
      outEl.appendChild(box);
    } else if (curr && curr.score !== null && curr.score < 16) {
      box.style.border = '1px dashed #93c5fd';
      box.style.background = '#eff6ff';
      box.style.fontSize = '0.75rem';
      box.style.color = '#1e3a8a';
      const msg = document.createElement('div');
      msg.textContent = '🔄 指摘を直してもう一度採点すると、Before → After のスコア上昇と解消ポイントを確認できます！';
      box.appendChild(msg);
      addFocusBtn('✏️ 満点を目指して書き直す', true);
      outEl.appendChild(box);
    }
    // Phase 380 (#626) & Phase 383 (#648): Show exactly one "次の問題へ ▶" CTA at the bottom of full feedback
    const topNextBtn = document.querySelector('#ekPlayBody .p250-writing-next-btn');
    if (topNextBtn && !outEl.querySelector('.p626-writing-bottom-next')) {
      topNextBtn.hidden = true;
      const botWrap = document.createElement('div');
      botWrap.className = 'p626-writing-bottom-next';
      botWrap.style.cssText = 'margin-top:12px;padding-top:10px;border-top:1px solid #e2e8f0;display:flex;justify-content:flex-end;';
      const botBtn = document.createElement('button');
      botBtn.type = 'button';
      botBtn.className = needsRewrite741 ? 'btn soft' : 'btn primary';
      botBtn.style.cssText = 'min-height:46px;padding:10px 20px;font-weight:900;';
      botBtn.disabled = false;
      botBtn.textContent = '次の問題へ ▶';
      botBtn.addEventListener('click', () => { topNextBtn.click(); });
      if (typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__) {
        const roHint717 = document.createElement('span');
        roHint717.className = 'p717-readonly-next-note';
        roHint717.style.cssText = 'font-size:0.74rem;color:#64748b;font-weight:700;margin-right:auto;align-self:center;';
        roHint717.textContent = '※確認モードのため記録は保存されません（次の問題へ進めます）';
        botWrap.appendChild(roHint717);
      }
      botWrap.appendChild(botBtn);
      outEl.appendChild(botWrap);
    }
  }

  function attachZkaiRewriteObserver() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    const bindBtn = () => {
      const btn = document.getElementById('p41RubricBtn');
      const body = document.getElementById('ekPlayBody');
      if (!btn || !body || btn.dataset.p129Bound) return;
      btn.dataset.p129Bound = '1';
      btn.addEventListener('click', () => {
        setTimeout(() => {
          try {
            const out = document.getElementById('p41RubricOut');
            const ta = body.querySelector('textarea');
            if (!out || out.hidden || !ta) return;
            const txt = String(ta.value || '').trim();
            if (!txt) return;
            const scoreMatch = String(out.textContent || '').match(/(\d+)\s*\/\s*16点/);
            const score = scoreMatch ? Number(scoreMatch[1]) : null;
            const item = global._p60CurrentWritingItem || null;
            const isEmail = item ? item.type === 'email' : (body.textContent.includes('E-MAIL') || body.textContent.includes('メール'));
            const promptKey = (item && (item.id || item.q || item.prompt)) ? String(item.id || item.q || item.prompt).trim().slice(0, 80) : (isEmail ? 'email_generic' : 'opinion_generic');
            const res = evaluateAndCompareWriting(promptKey, txt, score, isEmail, item);
            renderZkaiRewriteBoxInto(out, ta, res);
          } catch (_) {}
        }, 0);
      });
    };
    const startObs = () => {
      if (!document.body) return;
      bindBtn();
      const obs = new MutationObserver(() => bindBtn());
      obs.observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObs, { once: true });
    } else {
      startObs();
    }
  }

  attachZkaiRewriteObserver();

  // #494: Collapsed home resume card (never competes with primary CTA) + 2-step discard guard
  global.EigoFlowHomeResumeFold = {
    buildCard: function (elFn, snap, remTxt, cardClass, onResume, onClear, sfxRef) {
      const remCount = (snap && Number(snap.savedRemaining) > 0)
        ? Number(snap.savedRemaining)
        : Math.max(1, (snap && snap.queueIds ? snap.queueIds.length : 1) - ((snap && snap.idx) || 0));
      const remLabel = remTxt || `あと${remCount}問`;
      const g = snap.grade || '';
      const clearBtn = elFn('button', { type: 'button', class: 'btn xs soft p494-discard-btn' }, '破棄');
      clearBtn.addEventListener('click', () => {
        if (sfxRef) sfxRef.tap();
        if (clearBtn.dataset.confirm !== '1') {
          clearBtn.dataset.confirm = '1';
          clearBtn.textContent = '本当に破棄する？（もう1回タップ）';
          clearBtn.style.color = '#b91c1c';
          return;
        }
        if (onClear) onClear();
      });
      return elFn('details', {
        class: (cardClass || 'p261-home-resume-card') + ' p494-resume-fold',
        style: 'padding:7px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.78rem;color:#475569;'
      },
        elFn('summary', { style: 'cursor:pointer;font-weight:700;color:#334155;' },
          `🔄 途中保存：英検${g}級（${remLabel}・おすすめを続ける場合は不要）`
        ),
        elFn('div', { class: 'row', style: 'gap:8px;margin-top:8px;flex-wrap:wrap;' },
          elFn('button', { type: 'button', class: 'btn soft sm', onclick: () => { if (sfxRef) sfxRef.tap(); if (onResume) onResume(); } }, '▶ 続きから'),
          clearBtn
        )
      );
    }
  };

  global.EigoFlowWritingCoachExt = {
    WEAKNESS_CATEGORY_TIPS: {
      '前置詞抜け': 'travel to / go to / listen to の to 抜けに注意',
      '助動詞の後ろ（基本文法）': 'can/will/must/should の後ろは to なしで動詞の原形',
      '三単現（基本文法）': 'he/she/it の否定は don\'t ではなく doesn\'t',
      'be動詞の一致（基本文法）': 'I am / he・she・it is / we・they・you are を確認',
      '不定詞（基本文法）': 'want/like/hope to の後ろは -ing ではなく動詞の原形',
      'Eメール逆質問（2024新形式）': '下線部への具体的な質問文（?）を必ず2つ入れよう',
      'Eメール不要署名': 'Dear / Best wishes は印刷済みなので本文に書かない',
      'Eメール 語数（15〜25語）': '15〜25語に収めると減点リスクが最小になります',
      '意見論述 語数（25〜35語）': '主張＋理由2つでバランスよくまとめよう',
      '意見論述 主張（構成）': '最初に I think (that) 〜. で立場をはっきり書こう',
      '意見論述 理由2つ（構成）': 'First, 〜. Second, 〜. の2本立てを意識しよう',
      '構成・つなぎ表現': '文頭の Because, / And, は First, / Second, に置き換えよう',
      '大文字・小文字': '文頭の大文字と一人称 I の大文字を見直そう',
      '句読点・スペース': 'カンマの後ろの半角スペースと文末のピリオドを確認'
    },
    localizeLtReasonJa(msg, bad, reps) {
      const raw = String(msg || '').trim();
      const rep = Array.isArray(reps) && reps[0] ? String(reps[0]) : '';
      const b = String(bad || '').trim();
      if (!raw) return '文法・スペルを確認しよう';
      if (/possible spelling mistake|spelling mistake|typo|did you mean/i.test(raw)) {
        return b ? (`「${b}」のスペルを確認しよう` + (rep ? `（候補: ${rep}）` : '')) : 'スペルを確認しよう';
      }
      if (!/[\u3040-\u30ff\u4e00-\u9fff]/.test(raw)) {
        if (/\bmodal\b|after\s+['"]?(?:can|will|must|should|may)\b|base\s+form/i.test(raw)) return '助動詞（can / will など）の後ろは動詞の原形にします';
        if (/article|determiner/i.test(raw)) return '冠詞（a/an/the）を確認しよう';
        if (/uppercase|capital/i.test(raw)) return '大文字・小文字を確認しよう';
        if (/space|whitespace|punctuation/i.test(raw)) return 'スペース・句読点を確認しよう';
        return b && rep ? `「${b}」→「${rep}」が自然です` : '文法・表現を確認しよう';
      }
      return raw;
    },
    classifyLtCategory(msg) {
      const m = String(msg || '').toLowerCase();
      if (/spell|typo|did you mean/.test(m)) return 'スペル';
      if (/\bmodal\b|after\s+['"]?(?:can|will|must|should|may)\b|base\s+form/.test(m)) return '助動詞の後の形';
      if (/subject|agreement|third-person|singular|plural|verb form|doesn't agree/.test(m)) return '主語と動詞の一致';
      if (/space|comma|punctuation|whitespace/.test(m)) return '句読点・スペース';
      if (/capital|uppercase/.test(m)) return '大文字・小文字';
      if (/article|determiner|use ['"]an?['"]|instead of ['"]an?['"]/.test(m)) return '冠詞・文法';
      return '文法・表現';
    },
    extraRules(src) {
      const out = [];
      const add = (re, fn) => { re.lastIndex = 0; let m; while ((m = re.exec(src)) !== null) { out.push(fn(m)); if (m.index === re.lastIndex) re.lastIndex++; } };
      add(/\bI\s+likes\s+(travel|play|study|read|eat|go|visit|see|watch)\b/gi, (m) => ({
        id: 'rule_i_likes_v_' + m.index, category: '主語と動詞の一致', bad: m[0],
        replacement: 'I like to ' + m[1].toLowerCase(), alternatives: ['I like to ' + m[1].toLowerCase(), 'I like ' + m[1].toLowerCase() + 'ing'],
        reasonJa: '主語が I のときは likes ではなく like にし、後ろの動詞は to + 原形にします', offset: m.index, length: m[0].length, source: 'eiken3_rule'
      }));
      add(/\bI\s+like\s+(travel|play|study|read|eat|go|visit|see|watch)\b/gi, (m) => ({
        id: 'rule_i_like_v_' + m.index, category: '動詞の形', bad: m[0],
        replacement: 'I like to ' + m[1].toLowerCase(), alternatives: ['I like to ' + m[1].toLowerCase(), 'I like ' + m[1].toLowerCase() + 'ing'],
        reasonJa: 'like の後ろに動詞を続けるときは to + 原形（例: like to travel）または ~ing にします', offset: m.index, length: m[0].length, source: 'eiken3_rule'
      }));
      add(/\b(can|will|must|should|may)\s+(learns|eats|goes|plays|studies|makes|visits|reads|writes|speaks|helps|likes|wants|sees|watches|takes|gives|uses|buys|meets)\b/gi, (m) => {
        const v = m[2].toLowerCase();
        const base = v === 'studies' ? 'study' : (v === 'goes' ? 'go' : (v === 'watches' ? 'watch' : v.replace(/s$/, '')));
        return {
          id: 'rule_modal_base_' + m.index, category: '助動詞の後の形', bad: m[0],
          replacement: m[1] + ' ' + base, alternatives: [m[1] + ' ' + base],
          reasonJa: `助動詞「${m[1]}」の後は動詞の原形（${base}）にします`, offset: m.index, length: m[0].length, source: 'eiken3_rule'
        };
      });
      add(/\bmany\s+(culuture|culture)\b/gi, (m) => ({
        id: 'rule_many_culture_' + m.index, category: '可算名詞の複数形', bad: m[0],
        replacement: 'many cultures', alternatives: ['many cultures'],
        reasonJa: 'many の後ろは複数形（cultures）にします（つづりも culture）', offset: m.index, length: m[0].length, source: 'eiken3_rule'
      }));
      add(/\bI\s+(likes|loves|wants|hopes|goes|plays|eats)\b/gi, (m) => {
        const base = m[1].toLowerCase() === 'goes' ? 'go' : m[1].toLowerCase().replace(/s$/, '');
        return {
          id: 'rule_i_3sg_' + m.index, category: '主語と動詞の一致', bad: m[0],
          replacement: 'I ' + base, alternatives: ['I ' + base],
          reasonJa: '主語が I のときは動詞に -s を付けません（I ' + base + '）', offset: m.index, length: m[0].length, source: 'eiken3_rule'
        };
      });
      add(/\b(it|this|that)\s+(fun|good|great|nice|interesting|important|delicious|easy|hard|useful|exciting)\b/gi, (m) => ({
        id: 'rule_be_missing_' + m.index, category: 'be動詞抜け', bad: m[0],
        replacement: `${m[1]} is ${m[2]}`, alternatives: [`${m[1]} is ${m[2]}`],
        reasonJa: `「${m[1]}」と形容詞「${m[2]}」の間に be動詞 is が必要です`, offset: m.index, length: m[0].length, source: 'eiken3_rule'
      }));
      add(/\bfoods\s+is\b/gi, (m) => ({
        id: 'rule_foods_is_' + m.index, category: '主語と動詞の一致', bad: m[0],
        replacement: 'food is', alternatives: ['food is', 'the food is', 'foods are'],
        reasonJa: '食べ物全般は単数扱いの food is（複数なら foods are）にします', offset: m.index, length: m[0].length, source: 'eiken3_rule'
      }));
      add(/\b(see|visit|find)\s+(new|nice|good|famous|beautiful|interesting)\s+place\b/gi, (m) => ({
        id: 'rule_place_plural_' + m.index, category: '冠詞・単数複数', bad: m[0],
        replacement: `${m[1]} ${m[2]} places`, alternatives: [`${m[1]} ${m[2]} places`, `${m[1]} a ${m[2]} place`],
        reasonJa: `placeは可算名詞のため places か a ${m[2]} place にします`, offset: m.index, length: m[0].length, source: 'eiken3_rule'
      }));
      const typos = [
        [/\bfreind(ly|s)?\b/gi, (m) => 'friend' + (m[1] || '')],
        [/\bforiegn\b/gi, () => 'foreign'],
        [/\bcountrys\b/gi, () => 'countries'],
        [/\bdelisious\b/gi, () => 'delicious'],
        [/\bbeutiful\b/gi, () => 'beautiful'],
        [/\bculuture\b/gi, () => 'culture'],
        [/\bpeple\b/gi, () => 'people']
      ];
      for (const [re, fix] of typos) {
        add(re, (m) => {
          const rep = fix(m);
          return {
            id: 'rule_spell_' + rep + '_' + m.index, category: 'スペル', bad: m[0],
            replacement: rep, alternatives: [rep],
            reasonJa: `スペルは ${rep} です`, offset: m.index, length: m[0].length, source: 'eiken3_rule'
          };
        });
      }
      return out;
    },
    dedupeIssues(list) {
      const seen = new Set();
      const out = [];
      for (const iss of (Array.isArray(list) ? list : [])) {
        if (!iss) continue;
        const cat = String(iss.category || '').trim();
        const bad = String(iss.bad || '').trim().toLowerCase();
        const isWc = cat.includes('語数');
        const key = isWc ? 'wc' : (cat + '::' + bad + '::' + (iss.offset || 0));
        if (seen.has(key)) continue;
        if (!isWc && bad && out.some((x) => String(x.bad || '').trim().toLowerCase() === bad && String(x.category || '').trim() === cat && (!iss.length || x.offset === iss.offset))) continue;
        seen.add(key);
        out.push(iss);
      }
      return out;
    },
    renderZkaiRewriteBoxInto
  };

})(typeof window !== 'undefined' ? window : globalThis);
