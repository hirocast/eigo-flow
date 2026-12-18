// ============================================================================
// Eigo Flow Phase 111, 125, 131, 132, 133, 134 & 135: Studysapuri / Seki Masao, mikan & Z-kai Training Suite
// S9: Read & Look Up (all 49 reading passages + 36 stories)
// S10: Post-Listening 1-Sentence Cloze Dictation (connected speech reveal)
// S11: Seki Masao 1-Word / 1-Second Rapid Vocab Rotation (+ FSRS)
// Phase 125: Added continuous K3 "▶ 次のプリントへ進む" completion CTA for zero-hesitation flow
// Phase 131: mikan-style 3-Second 4-Choice Vocab Time Attack + Instant Missed-Word Retry Loop
// Phase 132: Grade-accurate buildVocabPool (EIKEN5/4/3_FULL_VOCAB + SCORE_PHRASES + sentence filter)
// Phase 133: Z-kai/Studysapuri Eiken Grade 3 (2024 New Format Email + Opinion) Writing Bridge Cloze
// Phase 134: FSRS weakness-prioritized vocab selection for mikan 4-choice & S11 rapid vocab
// Phase 135: Eiken Grade 3 Secondary Interview (Q2/Q3 Picture + Q4/Q5 Personal) Silent-Safe Frame Bridge
// ============================================================================
(function (global) {
  'use strict';

  function makeMask(en) {
    return String(en || '').split(/\s+/).map(function (w) {
      var m = w.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
      if (!m) return w;
      var len = Math.max(1, Math.min(5, m[2].length - 1));
      var under = '';
      for (var i = 0; i < len; i++) under += '_';
      return m[1] + m[2][0] + under + m[3];
    }).join(' ');
  }

  function shuffleArr(arr) {
    var out = Array.isArray(arr) ? arr.slice() : [];
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function isSentenceLike(str) {
    var s = String(str || '').trim();
    if (!s) return true;
    if (/[?!]$/.test(s)) return true;
    var words = s.split(/\s+/);
    if (words.length >= 5) return true;
    if (/\.$/.test(s) && words.length >= 2) return true;
    return false;
  }

  function buildVocabPool(EIKEN_EXAM_DATA) {
    var pool = [], seen = {};
    function addWord(en, ja, g) {
      var clean = String(en || '').trim();
      var jaClean = String(ja || '').trim();
      var key = clean.toLowerCase();
      if (!clean || !jaClean || seen[key] || isSentenceLike(clean)) return;
      seen[key] = true;
      pool.push({ en: clean, ja: jaClean, grade: String(g || '3') });
    }
    function addFullVocabCats(catList, grade) {
      if (!Array.isArray(catList)) return;
      catList.forEach(function (catObj) {
        if (!catObj) return;
        if (Array.isArray(catObj.items)) {
          catObj.items.forEach(function (pair) {
            if (Array.isArray(pair)) addWord(pair[0], pair[1], grade);
            else if (pair && typeof pair === 'object') addWord(pair.en || pair.w, pair.ja, pair.grade || grade);
          });
        } else if (catObj.en || catObj.w) {
          addWord(catObj.en || catObj.w, catObj.ja, catObj.grade || grade);
        }
      });
    }

    var vb = global.EIGO_FLOW_VOCAB_BANKS || {};
    var hasStructured = !!(vb.EIKEN5_FULL_VOCAB || vb.EIKEN4_FULL_VOCAB || vb.EIKEN3_FULL_VOCAB);
    addFullVocabCats(vb.EIKEN5_FULL_VOCAB, '5');
    addFullVocabCats(vb.EIKEN4_FULL_VOCAB, '4');
    addFullVocabCats(vb.EIKEN3_FULL_VOCAB, '3');

    if (vb.SCORE_PHRASES && typeof vb.SCORE_PHRASES === 'object') {
      [['e5', '5'], ['e4', '4'], ['e3', '3']].forEach(function (entry) {
        var list = vb.SCORE_PHRASES[entry[0]];
        if (!Array.isArray(list)) return;
        list.forEach(function (it) {
          if (Array.isArray(it)) addWord(it[0], it[1], entry[1]);
          else if (it && typeof it === 'object') addWord(it.en || it.w || it.phrase, it.ja, entry[1]);
        });
      });
    }

    if (!hasStructured) {
      Object.keys(vb).forEach(function (k) {
        if (Array.isArray(vb[k])) {
          vb[k].forEach(function (it) {
            if (it && typeof it === 'object') addWord(it.en || it.w, it.ja, it.grade || '5');
          });
        }
      });
    }

    if (EIKEN_EXAM_DATA) {
      ['5', '4', '3'].forEach(function (g) {
        var d = EIKEN_EXAM_DATA[g] || {};
        (d.reading || []).forEach(function (r) {
          (r.vocab || []).forEach(function (v) { addWord(v.en || v.w, v.ja, g); });
        });
      });
    }

    var CL = global.EIGO_FLOW_CORE_LOGIC;
    if (CL && Array.isArray(CL.WORD_EPISODES)) {
      CL.WORD_EPISODES.forEach(function (ep) { addWord(ep.w, ep.ja, ep.grade || '3'); });
    }
    return pool;
  }

  // Phase 134: FSRS weakness-prioritized vocab selection (weak/due -> unseen -> learning -> mature)
  function prioritizeVocabByFsrs(candidates, fsrsCards, limit, nowMs) {
    var src = Array.isArray(candidates) ? candidates.filter(function (w) { return w && w.en; }) : [];
    var n = Math.min(src.length, Math.max(0, Number(limit) || 10));
    if (!n) {
      return { items: [], stats: { weakCount: 0, unseenCount: 0, reviewCount: 0 } };
    }
    var cards = (fsrsCards && typeof fsrsCards === 'object') ? fsrsCards : {};
    var now = (typeof nowMs === 'number' && Number.isFinite(nowMs)) ? nowMs : Date.now();
    var DAY_MS = 86400000;

    function resolveDue(card) {
      if (!card) return Infinity;
      if (typeof card.nextDue === 'number' && Number.isFinite(card.nextDue)) return card.nextDue;
      if (typeof card.dueAt === 'number' && Number.isFinite(card.dueAt)) return card.dueAt;
      if (typeof card.due === 'number' && Number.isFinite(card.due)) return card.due;
      if (typeof card.lastAt === 'number' && typeof card.s === 'number') {
        return card.lastAt + Math.max(0, card.s) * DAY_MS;
      }
      return Infinity;
    }

    function lookupCard(wordObj) {
      var key = String(wordObj.en || '').trim().toLowerCase();
      if (!key) return null;
      var wf = cards['wf:' + key];
      var wd = cards['word:' + key];
      if (wf && wd) {
        var wfL = Number(wf.lapses) || 0;
        var wdL = Number(wd.lapses) || 0;
        if (wfL !== wdL) return wfL > wdL ? wf : wd;
        var wfS = Number(wf.s) || 0;
        var wdS = Number(wd.s) || 0;
        return wfS <= wdS ? wf : wd;
      }
      return wf || wd || null;
    }

    var weakDue = [];
    var unseen = [];
    var learning = [];
    var mature = [];

    for (var i = 0; i < src.length; i++) {
      var w = src[i];
      var card = lookupCard(w);
      if (!card) {
        unseen.push(w);
        continue;
      }
      var lapses = Number(card.lapses) || 0;
      var stability = (typeof card.s === 'number' && Number.isFinite(card.s)) ? card.s : 0;
      var dueAt = resolveDue(card);
      var isDue = dueAt <= now;
      var lastAgain = Number(card.lastGrade) === 1;
      if (isDue || lapses > 0 || lastAgain) {
        weakDue.push({ word: w, lapses: lapses, isDue: isDue, lastAgain: lastAgain, s: stability, dueAt: dueAt });
      } else if (stability < 7) {
        learning.push({ word: w, s: stability, dueAt: dueAt });
      } else {
        mature.push(w);
      }
    }

    weakDue.sort(function (a, b) {
      if (b.lapses !== a.lapses) return b.lapses - a.lapses;
      if (b.lastAgain !== a.lastAgain) return (b.lastAgain ? 1 : 0) - (a.lastAgain ? 1 : 0);
      if (b.isDue !== a.isDue) return (b.isDue ? 1 : 0) - (a.isDue ? 1 : 0);
      if (a.s !== b.s) return a.s - b.s;
      return a.dueAt - b.dueAt;
    });
    learning.sort(function (a, b) {
      if (a.s !== b.s) return a.s - b.s;
      return a.dueAt - b.dueAt;
    });

    var unseenShuffled = shuffleArr(unseen);
    var matureShuffled = shuffleArr(mature);

    var selected = [];
    var weakCount = 0;
    var unseenCount = 0;
    var reviewCount = 0;

    if (weakDue.length > 0 && unseenShuffled.length > 0) {
      var maxWeak = Math.min(weakDue.length, Math.max(1, Math.ceil(n * 0.7)));
      for (var wi = 0; wi < maxWeak && selected.length < n; wi++) {
        selected.push(weakDue[wi].word);
        weakCount++;
      }
      for (var ui = 0; ui < unseenShuffled.length && selected.length < n; ui++) {
        selected.push(unseenShuffled[ui]);
        unseenCount++;
      }
      for (var wr = maxWeak; wr < weakDue.length && selected.length < n; wr++) {
        selected.push(weakDue[wr].word);
        weakCount++;
      }
    } else {
      for (var wj = 0; wj < weakDue.length && selected.length < n; wj++) {
        selected.push(weakDue[wj].word);
        weakCount++;
      }
      for (var uj = 0; uj < unseenShuffled.length && selected.length < n; uj++) {
        selected.push(unseenShuffled[uj]);
        unseenCount++;
      }
    }

    for (var li = 0; li < learning.length && selected.length < n; li++) {
      selected.push(learning[li].word);
      reviewCount++;
    }
    for (var mi = 0; mi < matureShuffled.length && selected.length < n; mi++) {
      selected.push(matureShuffled[mi]);
      reviewCount++;
    }

    return {
      items: selected,
      stats: { weakCount: weakCount, unseenCount: unseenCount, reviewCount: reviewCount }
    };
  }

  // Phase 298 (#387): Synonymous Japanese distractor exclusion
  var SYNONYM_JA_CLUSTERS = [
    ['すぐに', 'すぐ', '素早く', 'すばやく', '速く', '早く', '急速に', '直ちに', 'ただちに'],
    ['打つ', '叩く', 'たたく', '殴る', 'なぐる'],
    ['急ぐ', '慌てる', '急いで', '素早く'],
    ['許す', '赦す', '認める'],
    ['見る', '眺める', '見つめる', '見守る'],
    ['歩く', '歩む', '散歩する'],
    ['走る', '駆ける', '疾走する'],
    ['作る', '創る', '造る', '製作する'],
    ['買う', '購入する'],
    ['売る', '販売する'],
    ['聞く', '尋ねる', '聴く'],
    ['話す', '語る', '喋る', 'しゃべる', 'おしゃべりする'],
    ['助ける', '救う', '手伝う'],
    ['大きい', '大きな', '巨大な'],
    ['小さい', '小さな', 'わずかな'],
    ['美しい', 'きれいな', '綺麗'],
    ['嬉しい', 'うれしい', '楽しい', '幸せな'],
    ['悲しい', 'かなしい', '寂しい'],
    ['難しい', 'むずかしい', '困難な'],
    ['簡単な', 'やさしい', '易しい'],
    ['重要な', '大切な', '大事な'],
    ['有名な', '名高い'],
    ['始める', '開始する', 'スタートする'],
    ['終わる', '終える', '終了する', '完了する']
  ];

  function normalizeVocabJaTokens(ja) {
    var s = String(ja || '').trim()
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/〜/g, '');
    if (!s) return [];
    var parts = s.split(/[・、／/，,s]+/).map(function (t) { return t.trim(); }).filter(Boolean);
    return parts.length ? parts : [s];
  }

  function areSynonymousVocabJa(jaA, jaB) {
    var a = String(jaA || '').trim();
    var b = String(jaB || '').trim();
    if (!a || !b) return false;
    if (a === b) return true;
    var tA = normalizeVocabJaTokens(a);
    var tB = normalizeVocabJaTokens(b);
    for (var i = 0; i < tA.length; i++) {
      if (tB.indexOf(tA[i]) !== -1) return true;
    }
    for (var c = 0; c < SYNONYM_JA_CLUSTERS.length; c++) {
      var cl = SYNONYM_JA_CLUSTERS[c];
      var hitA = tA.some(function (tok) { return cl.indexOf(tok) !== -1; });
      if (!hitA) continue;
      var hitB = tB.some(function (tok) { return cl.indexOf(tok) !== -1; });
      if (hitB) return true;
    }
    return false;
  }

  // Phase 131 (mikan): Pure 4-choice option generator & 3-second time-attack evaluator
  function buildMikan4ChoiceRound(pool, targetWord) {
    if (!targetWord || !targetWord.ja) return null;
    var correctJa = String(targetWord.ja).trim();
    var targetGrade = String(targetWord.grade || '');
    var opts = [correctJa];
    var optionEnMap = {};
    optionEnMap[correctJa] = { en: String(targetWord.en || '').trim(), ja: correctJa };
    var allList = Array.isArray(pool) ? pool : [];
    var sameGrade = shuffleArr(allList.filter(function (w) {
      return w && w.ja && String(w.ja).trim() !== correctJa && String(w.grade || '') === targetGrade && !areSynonymousVocabJa(w.ja, correctJa);
    }));
    var anyGrade = shuffleArr(allList.filter(function (w) {
      return w && w.ja && String(w.ja).trim() !== correctJa && !areSynonymousVocabJa(w.ja, correctJa);
    }));
    var cands = sameGrade.concat(anyGrade);
    for (var i = 0; i < cands.length && opts.length < 4; i++) {
      var candJa = String(cands[i].ja).trim();
      if (!candJa || opts.indexOf(candJa) !== -1) continue;
      var dupSyn = opts.some(function (existing) { return areSynonymousVocabJa(candJa, existing); });
      if (dupSyn) continue;
      opts.push(candJa);
      optionEnMap[candJa] = { en: String(cands[i].en || '').trim(), ja: candJa };
    }
    if (opts.length < 4) {
      var fallbackCands = shuffleArr(allList.filter(function (w) {
        return w && w.ja && String(w.ja).trim() !== correctJa;
      }));
      for (var k = 0; k < fallbackCands.length && opts.length < 4; k++) {
        var fbJa = String(fallbackCands[k].ja).trim();
        if (fbJa && opts.indexOf(fbJa) === -1) {
          opts.push(fbJa);
          optionEnMap[fbJa] = { en: String(fallbackCands[k].en || '').trim(), ja: fbJa };
        }
      }
    }
    return {
      word: targetWord,
      correctJa: correctJa,
      options: shuffleArr(opts),
      optionEnMap: optionEnMap
    };
  }

  function evaluateMikanAttempt(isCorrect, elapsedMs, timeLimitMs) {
    var limit = (typeof timeLimitMs === 'number' && timeLimitMs > 0) ? timeLimitMs : 3000;
    var elapsed = Math.max(0, Number(elapsedMs) || 0);
    var timedOut = elapsed > limit;
    var passed = !!(isCorrect && !timedOut);
    var fastMastery = !!(passed && elapsed <= Math.round(limit * 0.5));
    return { passed: passed, timedOut: timedOut, fastMastery: fastMastery, elapsedMs: elapsed, timeLimitMs: limit };
  }

  // Phase 181: 3-second 4-choice UX. Learners met the quiz with no
  // explanation, wrong answers flashed for 950ms, and the result never
  // listed the missed words. Pure helpers so CI can verify the timings,
  // the intro wording and the missed-word summary without a browser.
  var MIKAN_INTRO_TEXT = '英単語を見て、3秒以内に正しい意味を4択からタップ。全10語で、間違えた語だけ最後にもう一度出ます。声なしでもOKです。';
  function mikanFeedbackDelayMs(passed) {
    // Correct: long enough to register the fact. Wrong/timeout: long
    // enough to actually read en = ja before auto-advancing.
    return passed ? 900 : 2400;
  }
  function summarizeMikanMissed(missed) {
    var seen = {}, out = [];
    (Array.isArray(missed) ? missed : []).forEach(function (w) {
      if (!w || !w.en || !w.ja) return;
      var key = String(w.en).toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push({ en: String(w.en), ja: String(w.ja) });
    });
    return out;
  }
  function mikanPickPillText(stats) {
    if (!stats) return '';
    var parts = [];
    if (stats.weakCount > 0) parts.push('🔥 苦手・復習 ' + stats.weakCount + '語');
    if (stats.unseenCount > 0) parts.push('🆕 初めて ' + stats.unseenCount + '語');
    if (stats.reviewCount > 0) parts.push('🔄 定着確認 ' + stats.reviewCount + '語');
    return parts.length ? ('今日の10語：' + parts.join(' ／ ')) : '';
  }


  // Phase 178: finishing Read & Look Up must advance today's print count.
  // The completion screen existed, but nothing recorded the print, so the
  // auto-nav bundle showed the same count after completion (Phase 176
  // strict audit). One session records exactly once via the shared
  // __eigoFlowRecordDailyPrintDone hook (registered by study-order.js),
  // whether the learner spoke aloud or finished in silent mode.
  function createReadLookUpPrintSession() {
    return { recorded: false, printCount: null };
  }
  function recordReadLookUpPrintOnce(session, recordPrint) {
    if (!session) return { already: false, printCount: null };
    if (session.recorded) return { already: true, printCount: session.printCount };
    session.recorded = true;
    session.printCount = null;
    if (typeof recordPrint === 'function') {
      try {
        var n = recordPrint();
        if (typeof n === 'number' && isFinite(n)) session.printCount = n;
      } catch (_) {}
    }
    return { already: false, printCount: session.printCount };
  }

  var LS_RLU_RESUME_KEY = 'eigo_flow_read_lookup_resume_v1';

  function getLocalDateKey(d) {
    var dt = d instanceof Date ? d : new Date();
    var y = dt.getFullYear();
    var m = String(dt.getMonth() + 1).padStart(2, '0');
    var day = String(dt.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function clearReadLookUpResume() {
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_RLU_RESUME_KEY); } catch (_) {}
  }

  function saveReadLookUpResume(stateObj) {
    if (!stateObj || typeof stateObj !== 'object') { clearReadLookUpResume(); return null; }
    var idx = Number(stateObj.idx) || 0;
    var total = Number(stateObj.total) || 0;
    if (idx <= 0 || total <= 0 || idx >= total) { clearReadLookUpResume(); return null; }
    var payload = {
      title: String(stateObj.title || ''),
      total: total,
      idx: idx,
      okCnt: Math.max(0, Number(stateObj.okCnt) || 0),
      date: String(stateObj.date || getLocalDateKey())
    };
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(LS_RLU_RESUME_KEY, JSON.stringify(payload)); } catch (_) {}
    return payload;
  }

  function getReadLookUpResume(todayOverride) {
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(LS_RLU_RESUME_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return null;
      var today = String(todayOverride || getLocalDateKey());
      if (obj.date !== today) return null;
      var idx = Number(obj.idx) || 0;
      var total = Number(obj.total) || 0;
      if (idx <= 0 || total <= 0 || idx >= total) return null;
      return obj;
    } catch (_) { return null; }
  }

  function openReadAndLookUpModal(ctx, items, title) {
    var el = ctx.el, $ = ctx.$, sfx = ctx.sfx, toast = ctx.toast;
    var soundAllowed = ctx.soundAllowed, speakNow = ctx.speakNow;
    var saveData = ctx.saveData, p104RecordFsrs = ctx.p104RecordFsrs;
    var p102OpenPronLabModal = ctx.p102OpenPronLabModal;

    var list = (Array.isArray(items) ? items : []).map(function (x) {
      return typeof x === 'string'
        ? { en: x.trim(), ja: '' }
        : { en: String((x && x.en) || '').trim(), ja: String((x && x.ja) || '').trim() };
    }).filter(function (x) { return x.en; });
    if (!list.length) { toast('練習できる英文がありません'); return; }

    var savedResume = getReadLookUpResume();
    var resumedFrom = (savedResume && savedResume.total === list.length && (!savedResume.title || !title || savedResume.title === String(title)))
      ? savedResume
      : null;
    var idx = resumedFrom ? resumedFrom.idx : 0;
    var step = 1;
    var okCnt = resumedFrom ? Math.min(resumedFrom.okCnt || resumedFrom.idx, resumedFrom.idx) : 0;
    var showResumeNotice = !!resumedFrom;
    var printSession = createReadLookUpPrintSession();
    var dlg = $('p111ReadLookUpDlg');
    if (!dlg) {
      dlg = el('dialog', { id: 'p111ReadLookUpDlg', class: 'dlg ef-fullscreen-sheet' });
      document.body.appendChild(dlg);
    }

    function render() {
      dlg.innerHTML = '';
      if (idx >= list.length) {
        clearReadLookUpResume();
        recordReadLookUpPrintOnce(printSession, function () {
          if (typeof global.__eigoFlowRecordDailyPrintDone === 'function') {
            return global.__eigoFlowRecordDailyPrintDone();
          }
          return null;
        });
        dlg.appendChild(
          el('div', { style: 'text-align:center;padding:14px 6px;' },
            el('div', { style: 'font-size:1.15rem;font-weight:900;color:#065f46;' }, '🎉 リード＆ルックアップ完了！（' + okCnt + ' / ' + list.length + ' 文クリア）'),
            printSession.printCount !== null
              ? el('div', { class: 'p178-print-line', style: 'font-size:0.84rem;font-weight:900;color:#065f46;margin-top:6px;' }, '✅ 今日のプリントは' + printSession.printCount + '枚完了しました')
              : null,
            el('div', { style: 'font-size:0.78rem;color:#334155;margin-top:6px;line-height:1.5;' }, '「見て音読 → 英文を隠して顔上げ即発話」の2段階回路で、会話でとっさに口から出る英語回路が強化されました！'),
            el('div', { style: 'display:flex;flex-direction:column;gap:8px;align-items:center;margin-top:14px;' },
              typeof global.p116RunNextPrint === 'function'
                ? el('button', { type: 'button', class: 'btn primary', style: 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;', onclick: function () { sfx.tap(); dlg.close(); global.p116RunNextPrint(); } }, '★ おすすめ本線 ▶ 次のプリントへ進む')
                : null,
              el('div', { style: 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;' },
                el('button', { type: 'button', class: 'btn xs soft', style: 'font-weight:700;', onclick: function () { sfx.tap(); clearReadLookUpResume(); idx = 0; step = 1; okCnt = 0; showResumeNotice = false; printSession = createReadLookUpPrintSession(); render(); } }, '🔁 もう1周する'),
                el('button', { type: 'button', class: 'btn xs soft', onclick: function () { sfx.tap(); dlg.close(); if (typeof global.__eigoFlowRefreshHome === 'function') global.__eigoFlowRefreshHome(); } }, '閉じる')
              )
            )
          )
        );
        return;
      }

      var cur = list[idx];
      var stepPill = el('div', { style: 'display:flex;gap:6px;margin:8px 0 10px;font-size:0.7rem;font-weight:800;flex-wrap:wrap;' },
        el('span', { style: 'padding:2px 8px;border-radius:99px;' + (step === 1 ? 'background:#2563eb;color:#fff;' : 'background:#e2e8f0;color:#475569;') }, '① Read（見て音読）'),
        el('span', { style: 'padding:2px 8px;border-radius:99px;' + (step === 2 ? 'background:#d97706;color:#fff;' : 'background:#e2e8f0;color:#475569;') }, '② Look Up（隠して発話）'),
        el('span', { style: 'padding:2px 8px;border-radius:99px;' + (step === 3 ? 'background:#059669;color:#fff;' : 'background:#e2e8f0;color:#475569;') }, '③ 答え合わせ')
      );

      var cardBody;
      if (step === 1) {
        cardBody = el('div', { style: 'padding:14px;border-radius:12px;background:#f8fafc;border:1.5px solid #bfdbfe;' },
          el('div', { style: 'font-size:0.74rem;font-weight:800;color:#1d4ed8;margin-bottom:6px;' }, '👀 ステップ1：まずは英文を見ながら1回声に出して（または心の中で）読もう'),
          el('div', { style: 'font-size:1.02rem;font-weight:900;color:#0f172a;line-height:1.55;' }, cur.en),
          cur.ja ? el('div', { style: 'font-size:0.78rem;color:#475569;margin-top:6px;' }, '🇯🇵 ' + cur.ja) : null,
          el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;' },
            soundAllowed()
              ? el('button', { type: 'button', class: 'btn xs soft', onclick: function () { sfx.tap(); speakNow(cur.en); } }, '🔊 お手本を聞く')
              : null,
            el('button', {
              type: 'button', class: 'btn xs',
              style: 'background:#d97706;color:#fff;border-color:#d97706;font-weight:800;',
              onclick: function () { sfx.tap(); step = 2; render(); }
            }, '🙈 英文を隠して発話へ（Look Up） →')
          )
        );
      } else if (step === 2) {
        cardBody = el('div', { style: 'padding:14px;border-radius:12px;background:#fffbeb;border:1.5px solid #fbbf24;' },
          el('div', { style: 'font-size:0.74rem;font-weight:900;color:#b45309;margin-bottom:6px;' }, '🙈 ステップ2：顔を上げて、英文を見ずに瞬時に口に出そう！'),
          cur.ja
            ? el('div', { style: 'font-size:0.96rem;font-weight:900;color:#0f172a;line-height:1.5;padding:8px 10px;border-radius:8px;background:#fff;border:1px solid #fde68a;' }, '🇯🇵 ' + cur.ja)
            : el('div', { style: 'font-size:0.9rem;font-weight:800;color:#78350f;letter-spacing:0.04em;padding:8px 10px;border-radius:8px;background:#fff;border:1px solid #fde68a;font-family:monospace;' }, makeMask(cur.en)),
          cur.ja ? el('div', { style: 'font-size:0.74rem;color:#92400e;margin-top:6px;font-family:monospace;' }, 'ヒント：' + makeMask(cur.en)) : null,
          el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;' },
            (soundAllowed() && typeof p102OpenPronLabModal === 'function')
              ? el('button', {
                  type: 'button', class: 'btn xs soft',
                  style: 'background:#eef2ff;border-color:#a5b4fc;color:#3730a3;font-weight:800;',
                  onclick: function () { sfx.tap(); p102OpenPronLabModal([cur.en], 0, '👀 Look Up 発音チェック'); }
                }, '🎙️ AI発音＆録音チェック')
              : null,
            el('button', {
              type: 'button', class: 'btn xs',
              style: 'background:#059669;color:#fff;border-color:#059669;font-weight:800;',
              onclick: function () { sfx.tap(); step = 3; if (soundAllowed()) speakNow(cur.en); render(); }
            }, '👀 英文を表示して答え合わせ →')
          )
        );
      } else {
        cardBody = el('div', { style: 'padding:14px;border-radius:12px;background:#ecfdf5;border:1.5px solid #34d399;' },
          el('div', { style: 'font-size:0.74rem;font-weight:900;color:#065f46;margin-bottom:6px;' }, '✅ ステップ3：正解英文と一致した？'),
          el('div', { style: 'font-size:1.02rem;font-weight:900;color:#0f172a;line-height:1.55;' }, cur.en),
          cur.ja ? el('div', { style: 'font-size:0.78rem;color:#334155;margin-top:5px;' }, '🇯🇵 ' + cur.ja) : null,
          el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;' },
            el('button', {
              type: 'button', class: 'btn xs',
              style: 'background:#059669;color:#fff;border-color:#059669;font-weight:800;',
              onclick: function () {
                sfx.ok(); okCnt++;
                if (typeof p104RecordFsrs === 'function') p104RecordFsrs('rlu:' + cur.en.slice(0, 32).toLowerCase(), true, 0, 0, { domain: 'read_lookup', label: cur.en.slice(0, 40) });
                if (typeof global.__eigoFlowRecordTodayQuestion === 'function') global.__eigoFlowRecordTodayQuestion();
                idx++; step = 1; showResumeNotice = false;
                if (idx < list.length) {
                  saveReadLookUpResume({ title: title || '', total: list.length, idx: idx, okCnt: okCnt });
                } else {
                  clearReadLookUpResume();
                }
                saveData(); render();
              }
            }, '⭕ スラスラ言えた！（次へ）'),
            el('button', {
              type: 'button', class: 'btn xs soft',
              style: 'color:#b45309;border-color:#fcd34d;background:#fffbeb;font-weight:800;',
              onclick: function () {
                sfx.tap();
                if (typeof p104RecordFsrs === 'function') p104RecordFsrs('rlu:' + cur.en.slice(0, 32).toLowerCase(), false, 0, 0, { domain: 'read_lookup', label: cur.en.slice(0, 40) });
                saveData(); step = 1; render();
              }
            }, '🔁 もう1回この文を練習')
          )
        );
      }

      dlg.appendChild(
        el('div', null,
          el('div', { class: 'between', style: 'gap:8px;' },
            el('div', { style: 'font-weight:900;font-size:0.94rem;color:#0f172a;' }, '👀 リード＆ルックアップ（' + (title || '瞬間発話') + '）'),
            el('div', { style: 'display:flex;align-items:center;gap:6px;' },
              el('span', { style: 'font-size:0.72rem;font-weight:800;color:#475569;' }, (idx + 1) + ' / ' + list.length),
              el('button', {
                type: 'button', class: 'btn xs soft',
                onclick: function () {
                  sfx.tap();
                  if (idx > 0 && idx < list.length) {
                    saveReadLookUpResume({ title: title || '', total: list.length, idx: idx, okCnt: okCnt });
                    if (typeof toast === 'function') toast('💾 ' + (idx + 1) + '/' + list.length + 'から再開できるよう保存しました（今日 +' + okCnt + '問記録）');
                  }
                  dlg.close();
                  if (typeof global.__eigoFlowRefreshHome === 'function') global.__eigoFlowRefreshHome();
                }
              }, '✕')
            )
          ),
          showResumeNotice
            ? el('div', { id: 'p158ResumeNotice', style: 'margin:6px 0 2px;padding:6px 10px;border-radius:8px;background:#eef2ff;border:1px solid #c7d2fe;font-size:0.74rem;font-weight:800;color:#312e81;' }, '📌 前回の続き（' + (idx + 1) + '/' + list.length + '）から再開しました')
            : null,
          stepPill,
          cardBody
        )
      );
    }

    render();
    if (!dlg.open) dlg.showModal();
  }

  // Phase 174: dictation finish helpers (pure, regression-tested).
  // A session must end on a result screen, never silently loop to line 1,
  // and completion must advance today's print count exactly once.
  function summarizeDictationResults(results) {
    var list = Array.isArray(results) ? results.filter(Boolean) : [];
    var total = 0, correct = 0, missedLines = [];
    list.forEach(function (r) {
      total += Number(r.total) || 0;
      correct += Number(r.correct) || 0;
      if (r.missedWords && r.missedWords.length) {
        missedLines.push({ line: r.line || '', missedWords: r.missedWords.slice(), revealed: !!r.revealed });
      }
    });
    return {
      total: total, correct: correct,
      rate: total ? Math.round((correct / total) * 100) : 0,
      missedLines: missedLines, lineCount: list.length
    };
  }
  function dictationLocalDateKey(d) {
    var dt = (d && typeof d.getFullYear === 'function') ? d : new Date();
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }
  function recordDailyPrintOnce(ks, dateKey) {
    if (!ks || typeof ks !== 'object' || global.__EIGO_FLOW_READONLY__) return null;
    if (!ks.dailyPrintHistory || typeof ks.dailyPrintHistory !== 'object') ks.dailyPrintHistory = {};
    ks.dailyPrintHistory[dateKey] = (Number(ks.dailyPrintHistory[dateKey]) || 0) + 1;
    return ks.dailyPrintHistory[dateKey];
  }

  // S10: Post-Listening 1-Sentence Cloze Dictation Modal
  function openSentenceDictationModal(ctx, scriptText, title) {
    var el = ctx.el, $ = ctx.$, sfx = ctx.sfx, toast = ctx.toast;
    var soundAllowed = ctx.soundAllowed, speakNow = ctx.speakNow;
    var saveData = ctx.saveData, p104RecordFsrs = ctx.p104RecordFsrs;
    var kmState = ctx.kmState;
    var p102DetectConnectedSpeech = ctx.p102DetectConnectedSpeech;

    var lines = String(scriptText || '')
      .split(/\n+/)
      .map(function (l) {
        return l.replace(/^(?:No\.\s*\d+|Question|Q|A|B|Boy|Girl|Man|Woman|Mother|Father|Teacher|Student|Clerk|Waiter)\s*[:：]\s*/i, '').trim();
      })
      .filter(function (l) { return l.split(/\s+/).length >= 4 && /[A-Za-z]/.test(l); });
    if (!lines.length) { toast('ディクテーション対象の英文が見つかりませんでした'); return; }

    var stopWords = { 'this': 1, 'that': 1, 'with': 1, 'from': 1, 'have': 1, 'will': 1, 'what': 1, 'when': 1, 'where': 1, 'your': 1, 'they': 1, 'them': 1, 'there': 1, 'their': 1, 'about': 1, 'would': 1, 'could': 1, 'should': 1, 'very': 1, 'some': 1, 'here': 1, 'into': 1, 'just': 1, 'been': 1, 'were': 1, 'then': 1, 'than': 1, 'also': 1, 'only': 1 };
    var lineIdx = 0, revealed = false;
    var lineStates = lines.map(function () { return { values: {}, revealed: false, correctAtReveal: {} }; });
    var results = [];
    var finished = false, printRecorded = false, todayPrintCount = null;
    var dlg = $('p111DictationDlg');
    if (!dlg) {
      dlg = el('dialog', { id: 'p111DictationDlg', class: 'dlg ef-fullscreen-sheet' });
      document.body.appendChild(dlg);
    }

    function buildCloze(line) {
      var tokens = line.split(/\s+/);
      var candIdxs = [];
      for (var i = 0; i < tokens.length; i++) {
        var clean = tokens[i].replace(/[^A-Za-z]/g, '');
        if (clean.length >= 4 && !stopWords[clean.toLowerCase()]) candIdxs.push(i);
      }
      var pickCount = Math.min(3, Math.max(1, Math.floor(tokens.length / 4)));
      var blankMap = {};
      var picked = 0;
      for (var k = 0; k < candIdxs.length && picked < pickCount; k++) {
        var si = Math.floor((k * candIdxs.length) / pickCount);
        var ti = candIdxs[Math.min(candIdxs.length - 1, si)];
        if (!blankMap[ti]) { blankMap[ti] = true; picked++; }
      }
      return { tokens: tokens, blankMap: blankMap };
    }

    function recordCurrentLine() {
      var line = lines[lineIdx];
      var st = lineStates[lineIdx];
      var cl = buildCloze(line);
      var total = 0, correct = 0, missedWords = [];
      cl.tokens.forEach(function (tk, ti) {
        if (!cl.blankMap[ti]) return;
        var m = tk.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
        if (!m) return;
        total++;
        var v = String(st.values[ti] || '').trim().toLowerCase();
        var ok = v === m[2].toLowerCase() && (!st.revealed || !!st.correctAtReveal[ti]);
        if (ok) correct++; else missedWords.push(m[2]);
      });
      results[lineIdx] = { line: line, total: total, correct: correct, missedWords: missedWords, revealed: st.revealed };
    }

    function findDictationLineJa(enLine) {
      var norm = String(enLine || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!norm) return '';
      try {
        var stories = (typeof window !== 'undefined' && window.EIGO_FLOW_STORIES) ? window.EIGO_FLOW_STORIES : null;
        if (stories && typeof stories === 'object') {
          var grades = Object.keys(stories);
          for (var gi = 0; gi < grades.length; gi++) {
            var arr = Array.isArray(stories[grades[gi]]) ? stories[grades[gi]] : [];
            for (var si = 0; si < arr.length; si++) {
              var sents = arr[si] && Array.isArray(arr[si].sentences) ? arr[si].sentences : [];
              for (var li = 0; li < sents.length; li++) {
                var sEn = String((sents[li] && sents[li].en) || '').replace(/\s+/g, ' ').trim().toLowerCase();
                if (sEn && (sEn === norm || sEn.indexOf(norm) !== -1 || norm.indexOf(sEn) !== -1)) {
                  return String(sents[li].ja || '');
                }
              }
            }
          }
        }
      } catch (_) {}
      return '';
    }

    function buildBlankListeningHints(cl) {
      var hints = [];
      cl.tokens.forEach(function (tk, ti) {
        if (!cl.blankMap[ti]) return;
        var m = tk.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
        if (!m) return;
        var w = m[2];
        var lw = w.toLowerCase();
        var note = '語頭「' + w[0] + '」と母音の強弱を意識して聞き取ろう';
        if (/(ed|d|t)$/.test(lw)) note = '語尾の t/d は弱く発音されやすいので前後のつながりで捉えよう';
        else if (/(ing|in)$/.test(lw)) note = '語尾の -ing は軽く抜けるため語幹の強い音に注目しよう';
        else if (/th/.test(lw)) note = 'th の摩擦音は弱くなりやすいので文脈とセットで聞き取ろう';
        else if (/(r|l)/.test(lw)) note = 'r/l の音と直後の母音のつながりをゆっくり再生で確認しよう';
        hints.push(w + '：' + note);
      });
      return hints;
    }

    function finishSession() {
      recordCurrentLine();
      finished = true;
      if (!printRecorded) {
        printRecorded = true;
        var sum521 = summarizeDictationResults(results);
        var answeredBlanks521 = Math.max(0, Number(sum521 && sum521.total) || 0);
        try {
          var ks = typeof kmState === 'function' ? kmState() : null;
          var dKey = dictationLocalDateKey(new Date());
          if (ks && Object.keys(ks).length) {
            todayPrintCount = recordDailyPrintOnce(ks, dKey);
            if (answeredBlanks521 > 0) {
              if (!ks.dailyHistory || typeof ks.dailyHistory !== 'object') ks.dailyHistory = {};
              ks.dailyHistory[dKey] = (Number(ks.dailyHistory[dKey]) || 0) + answeredBlanks521;
            }
            if (typeof window !== 'undefined' && window.DATA && window.DATA.stats && answeredBlanks521 > 0) {
              if (window.DATA.stats.todayDate !== dKey) {
                window.DATA.stats.todayDate = dKey;
                window.DATA.stats.todayCount = 0;
              }
              window.DATA.stats.todayCount = Math.max((Number(window.DATA.stats.todayCount) || 0) + answeredBlanks521, Number(ks.dailyHistory && ks.dailyHistory[dKey]) || 0);
              window.DATA.stats.totalSolved = (Number(window.DATA.stats.totalSolved) || 0) + answeredBlanks521;
            }
            if (typeof saveData === 'function') saveData();
          }
        } catch (_) {}
        results.forEach(function (r) {
          if (r && r.missedWords.length && typeof p104RecordFsrs === 'function') {
            p104RecordFsrs('dict:' + r.line.slice(0, 32).toLowerCase(), false, 0, 0, { domain: 'dictation', label: r.line.slice(0, 40) });
          }
        });
      }
      sfx.ok();
      render();
    }

    function advance() {
      if (lineIdx < lines.length - 1) {
        recordCurrentLine();
        lineIdx++;
        revealed = false;
        render();
        try {
          if (dlg && typeof dlg.scrollTop === 'number') dlg.scrollTop = 0;
          if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
        } catch (_) {}
      } else {
        finishSession();
      }
    }

    function renderResult() {
      var sum = summarizeDictationResults(results);
      var missedEls = sum.missedLines.length
        ? sum.missedLines.map(function (r) {
            return el('div', { style: 'text-align:left;padding:8px 10px;border-radius:10px;background:#fff1f2;border:1px solid #fecdd3;margin-top:6px;' },
              el('div', { style: 'font-size:0.82rem;font-weight:800;color:#0f172a;line-height:1.5;' }, r.line),
              el('div', { style: 'font-size:0.74rem;font-weight:800;color:#be123c;margin-top:2px;' },
                '聞き漏らし：' + r.missedWords.join(' / ') + (r.revealed ? '（答えを見た文）' : ''))
            );
          })
        : [el('div', { style: 'font-size:0.84rem;font-weight:800;color:#065f46;margin-top:8px;' }, '間違えた文はありません。全ての空欄を自力で聞き取れました。')];
      var missedBox = el('div', null);
      missedEls.forEach(function (n) { missedBox.appendChild(n); });
      dlg.innerHTML = '';
      dlg.appendChild(
        el('div', { style: 'padding:8px 2px;' },
          el('div', { style: 'text-align:center;font-size:1.08rem;font-weight:900;color:#1e1b4b;' }, '✍️ ディクテーション完了'),
          el('div', { style: 'text-align:center;font-size:0.92rem;font-weight:900;color:#065f46;margin-top:8px;' },
            '正答率 ' + sum.rate + '%（空欄 ' + sum.correct + ' / ' + sum.total + '語・全' + sum.lineCount + '文）'),
          todayPrintCount !== null
            ? el('div', { style: 'text-align:center;font-size:0.8rem;font-weight:800;color:#475569;margin-top:4px;' },
                '今日のプリントは ' + todayPrintCount + '枚 完了しました')
            : null,
          el('div', { style: 'font-size:0.8rem;font-weight:900;color:#334155;margin-top:14px;' }, '間違えた文'),
          missedBox,
          el('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:16px;' },
            typeof global.p116RunNextPrint === 'function'
              ? el('button', { type: 'button', class: 'btn primary', style: 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;', onclick: function () { sfx.tap(); dlg.close(); global.p116RunNextPrint(); } }, '★ おすすめ本線 ▶ 次のプリントへ進む')
              : null,
            el('button', { type: 'button', class: typeof global.p116RunNextPrint === 'function' ? 'btn soft p521-dict-home-btn' : 'btn primary p521-dict-home-btn', style: 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;', onclick: function () {
              sfx.tap();
              dlg.close();
              if (typeof window !== 'undefined' && typeof window.renderHome === 'function') window.renderHome();
            } }, '🏠 ホームへ戻る'),
            el('button', { type: 'button', class: 'btn xs soft', style: 'min-height:44px;font-weight:700;', onclick: function () {
              sfx.tap();
              lineIdx = 0; revealed = false; finished = false; results = [];
              lineStates = lines.map(function () { return { values: {}, revealed: false, correctAtReveal: {} }; });
              render();
            } }, 'もう1回最初から練習する')
          )
        )
      );
    }

    function render() {
      if (finished) { renderResult(); return; }
      var line = lines[lineIdx];
      var cl = buildCloze(line);
      var inputs = [];
      var statusDiv = el('div', { style: 'margin-top:8px;font-size:0.78rem;font-weight:800;color:#475569;' }, '🎧 音声を聞いて、空欄の英単語をタイプしよう（音声変化で聞き漏らした箇所が一発で分かります）');

      function checkAll() {
        if (revealed) return;
        var allOk = true, filled = 0;
        for (var i = 0; i < inputs.length; i++) {
          var ent = inputs[i];
          lineStates[lineIdx].values[ent.ti] = ent.inp.value;
          var v = ent.inp.value.trim().toLowerCase();
          if (v) filled++;
          if (v === ent.target.toLowerCase()) {
            ent.inp.style.borderColor = '#10b981';
            ent.inp.style.background = '#ecfdf5';
          } else {
            allOk = false;
            if (v) { ent.inp.style.borderColor = '#f43f5e'; ent.inp.style.background = '#fff1f2'; }
          }
        }
        if (allOk && inputs.length) {
          sfx.ok();
          statusDiv.style.color = '#065f46';
          statusDiv.textContent = '🎉 完璧！音声変化も含めて100%聞き取れました！' + (lineIdx < lines.length - 1 ? '「次の文へ」で進もう！' : '「結果を見る」で完了！');
          if (typeof p104RecordFsrs === 'function') p104RecordFsrs('dict:' + line.slice(0, 32).toLowerCase(), true, 0, 0, { domain: 'dictation', label: line.slice(0, 40) });
          saveData();
        } else if (filled === inputs.length) {
          statusDiv.style.color = '#be123c';
          statusDiv.textContent = '💡 赤枠の単語をもう1回「🐢 ゆっくり聞く」で聞き直してみよう！';
        }
      }

      var sentFlow = el('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:12px;border-radius:12px;background:#f8fafc;border:1.5px solid #cbd5e1;font-size:0.94rem;font-weight:800;line-height:1.9;' });
      cl.tokens.forEach(function (tk, ti) {
        if (cl.blankMap[ti]) {
          var m = tk.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
          if (m) {
            if (m[1]) sentFlow.appendChild(el('span', null, m[1]));
            var ph = m[2][0] + (new Array(Math.max(3, m[2].length)).join('_'));
            var inp = el('input', {
              type: 'text', placeholder: ph,
              autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
              style: 'width:' + Math.max(66, m[2].length * 11 + 18) + 'px;padding:3px 7px;border-radius:7px;border:2px solid #6366f1;font-size:0.88rem;font-weight:800;color:#0f172a;background:#fff;'
            });
            if (revealed) { inp.value = m[2]; inp.style.borderColor = '#10b981'; inp.style.background = '#ecfdf5'; }
            else if (lineStates[lineIdx].values[ti]) { inp.value = lineStates[lineIdx].values[ti]; }
            inp.addEventListener('input', checkAll);
            inputs.push({ inp: inp, target: m[2], ti: ti });
            sentFlow.appendChild(inp);
            if (m[3]) sentFlow.appendChild(el('span', null, m[3]));
            return;
          }
        }
        sentFlow.appendChild(el('span', null, tk));
      });

      var linkingNote = (revealed && typeof p102DetectConnectedSpeech === 'function') ? p102DetectConnectedSpeech(line) : null;
      var lineJa521 = revealed ? findDictationLineJa(line) : '';
      var blankHints521 = revealed ? buildBlankListeningHints(cl) : [];

      dlg.innerHTML = '';
      dlg.appendChild(
        el('div', null,
          el('div', { class: 'between', style: 'gap:8px;margin-bottom:8px;' },
            el('div', { style: 'font-weight:900;font-size:0.94rem;color:#1e1b4b;' }, '✍️ 1文ディクテーション（' + (title || 'リスニング仕上げ') + '｜約2〜3分）'),
            el('div', { style: 'display:flex;align-items:center;gap:6px;' },
              el('span', { style: 'font-size:0.72rem;font-weight:800;color:#475569;' }, '文 ' + (lineIdx + 1) + ' / ' + lines.length),
              el('button', { type: 'button', class: 'btn xs soft', 'aria-label': '閉じる', style: 'min-height:44px;padding:6px 12px;font-weight:800;', onclick: function () { sfx.tap(); dlg.close(); if (typeof window !== 'undefined' && typeof window.renderHome === 'function') window.renderHome(); } }, '✕ とじる')
            )
          ),
          el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;' },
            soundAllowed() ? el('button', { type: 'button', class: 'btn xs', style: 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;', onclick: function () { sfx.tap(); speakNow(line, 1.0); } }, '🔊 聞く (1.0x)') : null,
            soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: function () { sfx.tap(); speakNow(line, 0.78); } }, '🐢 ゆっくり (0.8x)') : null,
            el('button', { type: 'button', class: 'btn xs soft', onclick: function () {
              sfx.tap();
              if (!revealed) {
                var st = lineStates[lineIdx];
                inputs.forEach(function (ent) {
                  st.values[ent.ti] = ent.inp.value;
                  if (ent.inp.value.trim().toLowerCase() === ent.target.toLowerCase()) st.correctAtReveal[ent.ti] = true;
                });
                if (inputs.some(function (ent) { return !st.correctAtReveal[ent.ti]; })) st.revealed = true;
              }
              revealed = !revealed; render();
            } }, revealed ? '🙈 答えを隠す' : '💡 答え＆音声変化を見る'),
            el('button', { type: 'button', class: 'btn xs', style: 'min-height:44px;background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:900;', onclick: function () { sfx.tap(); advance(); } }, lineIdx < lines.length - 1 ? '次の文へ →' : '結果を見る →')
          ),
          sentFlow,
          statusDiv,
          revealed
            ? el('div', { class: 'p521-dict-reveal-box', style: 'margin-top:8px;padding:9px 11px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;font-size:0.76rem;color:#1e1b4b;line-height:1.55;' },
                el('div', { style: 'font-weight:900;margin-bottom:3px;' }, '📖 全文：' + line),
                lineJa521 ? el('div', { style: 'color:#334155;margin-bottom:4px;' }, '🇯🇵 和訳：' + lineJa521) : null,
                (linkingNote && linkingNote.items && linkingNote.items.length)
                  ? el('div', { style: 'color:#312e81;font-weight:800;' }, '🔗 音声変化：' + linkingNote.items.slice(0, 3).map(function (x) { return x.label; }).join(' ／ '))
                  : null,
                blankHints521.length
                  ? el('div', { style: 'color:#4338ca;margin-top:3px;' }, '🎧 聞き取りポイント：' + blankHints521.join(' ／ '))
                  : null
              )
            : null
        )
      );
      if (soundAllowed() && !revealed) setTimeout(function () { speakNow(line, 0.95); }, 120);
    }

    render();
    if (!dlg.open) dlg.showModal();
  }

  // Phase 131 & 134: mikan-style 3-Second 4-Choice Vocab Time Attack + Instant Missed-Word Retry Loop (+ FSRS Priority)
  function isUnseenVocabWord(wordObj, mergedFsrs) {
    if (!wordObj || !wordObj.en) return false;
    var map = mergedFsrs && typeof mergedFsrs === 'object' ? mergedFsrs : {};
    var k = String(wordObj.en).trim().toLowerCase();
    var c1 = map['wf:' + k];
    var c2 = map['word:' + k];
    var seen1 = !!(c1 && ((c1.reps || 0) > 0 || c1.lastReview || c1.lastAt));
    var seen2 = !!(c2 && ((c2.reps || 0) > 0 || c2.lastReview || c2.lastAt));
    return !seen1 && !seen2;
  }

  var LS_MIKAN_RESUME_KEY = 'eigo_flow_mikan_resume_v1';

  function saveMikanResume(snap) {
    try {
      if (!snap || !Array.isArray(snap.queue) || !snap.queue.length) return;
      var payload = {
        version: 1,
        grade: String(snap.grade || '3'),
        round: Math.max(1, Number(snap.round) || 1),
        idx: Math.max(0, Math.min(Number(snap.idx) || 0, snap.queue.length - 1)),
        total: snap.queue.length,
        okCnt: Math.max(0, Number(snap.okCnt) || 0),
        missed: Array.isArray(snap.missed) ? snap.missed.map(function (w) {
          return { en: w.en, ja: w.ja, ex: w.ex || '', grade: w.grade || '' };
        }) : [],
        queue: snap.queue.map(function (w) {
          return {
            en: w.en,
            ja: w.ja,
            ex: w.ex || '',
            grade: w.grade || '',
            _p278NeedsPreview: !!w._p278NeedsPreview,
            _p278UntimedFirst: !!w._p278UntimedFirst
          };
        }),
        pickStats: snap.pickStats || null,
        startedAt: Number(snap.startedAt) || Date.now(),
        initialTotal: Math.max(1, Number(snap.initialTotal) || snap.queue.length),
        initialOkCnt: (typeof snap.initialOkCnt === 'number') ? snap.initialOkCnt : null,
        initialMissedCount: Math.max(0, Number(snap.initialMissedCount) || 0),
        totalMissedCount: Math.max(0, Number(snap.totalMissedCount) || 0),
        hadUntimedFirst: !!snap.hadUntimedFirst,
        hadTimeout: !!snap.hadTimeout,
        savedAt: Date.now()
      };
      if (typeof localStorage !== 'undefined') localStorage.setItem(LS_MIKAN_RESUME_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function getMikanResume(grade) {
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(LS_MIKAN_RESUME_KEY);
      if (!raw) return null;
      var p = JSON.parse(raw);
      if (!p || !Array.isArray(p.queue) || !p.queue.length) return null;
      if (typeof p.idx !== 'number' || p.idx < 0 || p.idx >= p.queue.length) return null;
      if (grade && String(grade) !== 'all' && String(p.grade) !== String(grade)) return null;
      return p;
    } catch (_) {
      return null;
    }
  }

  function clearMikanResume() {
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(LS_MIKAN_RESUME_KEY);
    } catch (_) {}
  }

  function buildMikanFinalResultCopy(session, totalSec) {
    var sec = Math.max(1, Number(totalSec) || 1);
    var initTotal = Math.max(1, Number(session && session.initialTotal) || (session && session.queue ? session.queue.length : 10));
    var initOk = (session && typeof session.initialOkCnt === 'number')
      ? session.initialOkCnt
      : (session ? Number(session.okCnt) || 0 : 0);
    var initMissed = Math.max(0, Number(session && session.initialMissedCount) || Math.max(0, initTotal - initOk));
    var totalMiss = Math.max(initMissed, Number(session && session.totalMissedCount) || 0);
    var roundNum = Math.max(1, Number(session && session.round) || 1);
    var hadUntimed = !!(session && session.hadUntimedFirst);
    var hadTimeout = !!(session && session.hadTimeout);

    var isTrueZeroMiss = roundNum === 1 && totalMiss === 0 && !hadTimeout && (!session || !Array.isArray(session.missed) || session.missed.length === 0);
    var isAllWithin3Sec = isTrueZeroMiss && !hadUntimed;

    var title = isTrueZeroMiss
      ? '🎉 0ミス完全突破！（' + initTotal + '/' + initTotal + '問）'
      : '🎉 リトライで全問クリア！（初回 ' + initOk + '/' + initTotal + '問・リトライ ' + initMissed + '語）';

    var desc = isAllWithin3Sec
      ? '3秒以内で全問即答できました！忘れかけた頃に復習できるよう記録しました。'
      : (isTrueZeroMiss && hadUntimed
          ? '初回確認の単語を含め、全問ノーミスでクリアできました！次は3秒以内即答にも挑戦しよう。'
          : '間違えた・時間切れの ' + initMissed + '語 をリトライで克服しました！忘れかけた頃に復習できるよう記録しました。');

    var statsLine = '📊 正解 ' + initOk + '/' + initTotal + '問・リトライ ' + initMissed + '語・' + sec + '秒';
    return {
      isTrueZeroMiss: isTrueZeroMiss,
      isAllWithin3Sec: isAllWithin3Sec,
      title: title,
      desc: desc,
      statsLine: statsLine,
      initialOkCnt: initOk,
      initialTotal: initTotal,
      initialMissedCount: initMissed
    };
  }

  function openMikanTimeAttackModal(ctx, initialGrade, opts) {
    var el = ctx.el, $ = ctx.$, sfx = ctx.sfx, toast = ctx.toast;
    var soundAllowed = ctx.soundAllowed, speakNow = ctx.speakNow;
    var kmState = ctx.kmState, saveData = ctx.saveData, p104RecordFsrs = ctx.p104RecordFsrs;
    var EIKEN_EXAM_DATA = ctx.EIKEN_EXAM_DATA;

    var pool = buildVocabPool(EIKEN_EXAM_DATA);
    if (pool.length < 4) { toast('4択タイムアタック用の単語データが不足しています'); return; }

    var selGrade = initialGrade || '3';
    var TIME_LIMIT_MS = 3000;
    var BATCH_SIZE = 10;
    var timerId = null;
    var fbTimeoutId = null;
    var session = null;
    var batchPrintRecorded = false;
    var confirmLeave = false;

    var dlg = $('p131MikanTimeAttackDlg');
    if (!dlg) {
      dlg = el('dialog', { id: 'p131MikanTimeAttackDlg', class: 'dlg ef-fullscreen-sheet' });
      document.body.appendChild(dlg);
    }

    function clearTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      if (fbTimeoutId !== null) {
        clearTimeout(fbTimeoutId);
        fbTimeoutId = null;
      }
    }

    function persistCurrentSession(overrideIdx) {
      if (!session || session.done || !Array.isArray(session.queue) || !session.queue.length) return;
      var saveIdx = (typeof overrideIdx === 'number') ? overrideIdx : session.idx;
      if (saveIdx >= session.queue.length) return;
      saveMikanResume({
        grade: selGrade,
        round: session.round,
        idx: saveIdx,
        okCnt: session.okCnt,
        missed: session.missed,
        queue: session.queue,
        pickStats: session.pickStats,
        startedAt: session.startedAt,
        initialTotal: session.initialTotal,
        initialOkCnt: session.initialOkCnt,
        initialMissedCount: session.initialMissedCount,
        totalMissedCount: session.totalMissedCount,
        hadUntimedFirst: session.hadUntimedFirst,
        hadTimeout: session.hadTimeout
      });
    }

    if (opts && opts.forceFresh) {
      clearMikanResume();
    } else {
      var savedSnap = getMikanResume(selGrade);
      if (savedSnap) {
        session = {
          round: savedSnap.round || 1,
          queue: savedSnap.queue,
          pickStats: savedSnap.pickStats || null,
          idx: savedSnap.idx || 0,
          okCnt: savedSnap.okCnt || 0,
          missed: Array.isArray(savedSnap.missed) ? savedSnap.missed : [],
          startedAt: savedSnap.startedAt || Date.now(),
          qStartAt: Date.now(),
          feedback: null,
          done: false,
          initialTotal: savedSnap.initialTotal || savedSnap.queue.length,
          initialOkCnt: (typeof savedSnap.initialOkCnt === 'number') ? savedSnap.initialOkCnt : null,
          initialMissedCount: savedSnap.initialMissedCount || 0,
          totalMissedCount: savedSnap.totalMissedCount || 0,
          hadUntimedFirst: !!savedSnap.hadUntimedFirst,
          hadTimeout: !!savedSnap.hadTimeout
        };
      }
    }

    dlg.onclose = function () {
      clearTimer();
      if (session && !session.done) {
        persistCurrentSession(session.feedback ? Math.min(session.idx + 1, session.queue.length - 1) : session.idx);
      }
      refreshHomeAfterMikan();
    };

    function startRound(customQueue, roundNum) {
      clearTimer();
      confirmLeave = false;
      var prev = session;
      var queue;
      var pickStats = null;
      var isRetry = Array.isArray(customQueue) && customQueue.length && (roundNum || 1) > 1;
      if (Array.isArray(customQueue) && customQueue.length) {
        queue = shuffleArr(customQueue).map(function (item) {
          return Object.assign({}, item, { _p278NeedsPreview: false, _p278UntimedFirst: false });
        });
      } else {
        batchPrintRecorded = false;
        var filtered = pool.filter(function (x) { return selGrade === 'all' || x.grade === selGrade; });
        if (!filtered.length) filtered = pool;
        var ks = typeof kmState === 'function' ? kmState() : {};
        var mergedFsrs = (global.EigoFlowFSRS && typeof global.EigoFlowFSRS.mergeFsrsStores === 'function') ? global.EigoFlowFSRS.mergeFsrsStores(ks) : Object.assign({}, (ks && ks.fsrsCards) || {}, (ks && ks.fsrsMap) || {});
        var picked = (global.EigoFlowVocabSprint && typeof global.EigoFlowVocabSprint.pickVocabBatchByProgress === 'function'
          ? global.EigoFlowVocabSprint.pickVocabBatchByProgress
          : prioritizeVocabByFsrs)(filtered, mergedFsrs, BATCH_SIZE);
        queue = picked.items.map(function (item) {
          var unseen = isUnseenVocabWord(item, mergedFsrs);
          return Object.assign({}, item, { _p278NeedsPreview: unseen, _p278UntimedFirst: unseen });
        });
        pickStats = picked.stats;
      }
      session = {
        round: roundNum || 1,
        queue: queue,
        initialQueue: (prev && isRetry && Array.isArray(prev.initialQueue)) ? prev.initialQueue : queue.slice(),
        initialMissedIds: (prev && isRetry && prev.initialMissedIds) ? prev.initialMissedIds : {},
        pickStats: pickStats,
        idx: 0,
        okCnt: 0,
        missed: [],
        startedAt: (prev && isRetry) ? prev.startedAt : Date.now(),
        qStartAt: Date.now(),
        feedback: null,
        done: false,
        initialTotal: (prev && isRetry) ? prev.initialTotal : queue.length,
        initialOkCnt: (prev && isRetry) ? prev.initialOkCnt : null,
        initialMissedCount: (prev && isRetry) ? prev.initialMissedCount : 0,
        totalMissedCount: (prev && isRetry) ? prev.totalMissedCount : 0,
        hadUntimedFirst: (prev && isRetry) ? prev.hadUntimedFirst : queue.some(function (it) { return !!it._p278UntimedFirst; }),
        hadTimeout: (prev && isRetry) ? prev.hadTimeout : false
      };
      persistCurrentSession();
      render();
    }

    function submitAnswer(chosenJa, forcedTimeout) {
      if (!session || session.done || session.feedback) return;
      clearTimer();
      var cur = session.queue[session.idx];
      var rawElapsed = forcedTimeout ? (TIME_LIMIT_MS + 100) : (Date.now() - session.qStartAt);
      var elapsed = (cur._p278UntimedFirst && !forcedTimeout) ? Math.min(rawElapsed, TIME_LIMIT_MS - 100) : rawElapsed;
      var isCorrect = !forcedTimeout && chosenJa === cur.ja;
      var ev = evaluateMikanAttempt(isCorrect, elapsed, TIME_LIMIT_MS);
      if (ev.timedOut) session.hadTimeout = true;
      if (ev.passed) {
        session.okCnt++;
        sfx.ok();
      } else {
        session.missed.push(cur);
        if (session.initialMissedIds) session.initialMissedIds[cur.id || cur.en] = true;
        session.totalMissedCount = (session.totalMissedCount || 0) + 1;
        (sfx.ng || sfx.nudge || sfx.tap)();
      }
      if (typeof p104RecordFsrs === 'function') {
        p104RecordFsrs('wf:' + cur.en.toLowerCase(), ev.passed, ev.elapsedMs, TIME_LIMIT_MS, {
          domain: 'vocab_mikan_4choice',
          grade: cur.grade,
          label: cur.en,
          siblingKey: 'word:' + cur.en.toLowerCase()
        });
      }
      var ks = kmState();
      ks.rapidVocabTotal = (ks.rapidVocabTotal || 0) + 1;
      if (ev.passed && cur && cur.en) {
        if (!ks.kotobaMastery || typeof ks.kotobaMastery !== 'object') ks.kotobaMastery = {};
        var kmGrade = String(cur.grade || selGrade || '3');
        if (kmGrade === '5' || kmGrade === '4' || kmGrade === '3') {
          var kmKey = 'g' + kmGrade + ':' + String(cur.en).trim().toLowerCase();
          ks.kotobaMastery[kmKey] = (Number(ks.kotobaMastery[kmKey]) || 0) + 1;
        }
      }
      saveData();
      if (typeof global.__eigoFlowRecordTodayQuestion === 'function') {
        global.__eigoFlowRecordTodayQuestion();
      }

      if (session.idx + 1 < session.queue.length) {
        persistCurrentSession(session.idx + 1);
      }

      var round298 = cur && cur._p131Round;
      var chosenEn298 = (round298 && round298.optionEnMap && chosenJa && round298.optionEnMap[chosenJa])
        ? String(round298.optionEnMap[chosenJa].en || '')
        : '';
      session.feedback = {
        passed: ev.passed,
        timedOut: ev.timedOut,
        chosenJa: chosenJa,
        chosenEn: chosenEn298,
        correctEn: cur.en,
        correctJa: cur.ja
      };
      render();

      if (ev.passed) {
        fbTimeoutId = setTimeout(function () {
          fbTimeoutId = null;
          advanceMikanQuestion();
        }, mikanFeedbackDelayMs(true));
      }
    }

    function advanceMikanQuestion() {
      clearTimer();
      if (!session) return;
      if (session.idx + 1 < session.queue.length) {
        session.idx++;
        session.feedback = null;
        session.qStartAt = Date.now();
        persistCurrentSession();
      } else {
        session.done = true;
        session.feedback = null;
        if (session.round === 1 && session.initialOkCnt === null) {
          session.initialOkCnt = session.okCnt;
          session.initialMissedCount = session.missed.length;
        }
        clearMikanResume();
        if (!batchPrintRecorded) {
          batchPrintRecorded = true;
          try {
            var ksD = typeof kmState === 'function' ? kmState() : null;
            if (ksD && !global.__EIGO_FLOW_READONLY__) {
              var dNow = new Date();
              var dKey = dNow.getFullYear() + '-' + String(dNow.getMonth() + 1).padStart(2, '0') + '-' + String(dNow.getDate()).padStart(2, '0');
              if (!ksD.dailyPrintHistory || typeof ksD.dailyPrintHistory !== 'object') ksD.dailyPrintHistory = {};
              ksD.dailyPrintHistory[dKey] = (Number(ksD.dailyPrintHistory[dKey]) || 0) + 1;
              if (typeof saveData === 'function') saveData();
            }
          } catch (_) {}
        }
        sfx.ok();
      }
      render();
    }

    function buildFsrsPillText(stats) {
      return mikanPickPillText(stats);
    }

    // Phase 181 & 285: closing the result or leaving mid-session must refresh
    // home so bundle count and "続きから" CTA stay accurate immediately.
    var suppressHomeRefresh = false;
    function refreshHomeAfterMikan() {
      if (suppressHomeRefresh) return;
      if (!session) return;
      if (!session.done || batchPrintRecorded) {
        var btn = document.getElementById('btnBrandHome');
        if (btn) btn.click();
      }
    }

    function render() {
      clearTimer();
      dlg.innerHTML = '';
      if (!session) {
        // Phase 181: one-line explanation before the timer starts, so a
        // first-time learner is never ambushed by a 3-second countdown.
        dlg.appendChild(
          el('div', { style: 'text-align:center;padding:12px 4px;' },
            el('div', { style: 'font-size:1.15rem;font-weight:900;color:#9a3412;' }, '🍊 3秒4択タイムアタック'),
            el('div', { class: 'p181-mikan-intro', style: 'font-size:0.88rem;color:#334155;margin-top:10px;line-height:1.6;text-align:left;' }, MIKAN_INTRO_TEXT),
            el('div', { style: 'display:flex;flex-direction:column;gap:8px;align-items:center;margin-top:16px;' },
              el('button', {
                type: 'button', class: 'btn primary', style: 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;',
                onclick: function () { sfx.tap(); startRound(null, 1); }
              }, '★ おすすめ本線 ▶ スタート（全10語）'),
              el('button', { type: 'button', class: 'btn xs soft', style: 'min-height:44px;', onclick: function () { sfx.tap(); dlg.close(); } }, 'あとで')
            )
          )
        );
        return;
      }

      if (confirmLeave && !session.done) {
        dlg.appendChild(
          el('div', { class: 'p285-mikan-leave-sheet', style: 'text-align:center;padding:16px 8px;' },
            el('div', { style: 'font-size:1.05rem;font-weight:900;color:#0f172a;margin-bottom:8px;' }, '⏸ 続きは保存されます。ホームに戻りますか？'),
            el('div', { style: 'font-size:0.84rem;color:#334155;margin-bottom:16px;line-height:1.5;' },
              '現在 ' + (session.idx + 1) + ' / ' + session.queue.length + '問目です。ホームの「続きから」ボタンから同じ問題へ戻れます。'
            ),
            el('div', { style: 'display:flex;flex-direction:column;gap:8px;' },
              el('button', {
                type: 'button', class: 'btn primary', style: 'width:100%;min-height:44px;font-weight:900;',
                onclick: function () {
                  sfx.tap();
                  persistCurrentSession();
                  confirmLeave = false;
                  dlg.close();
                }
              }, 'ホームに戻る（続きを保存）'),
              el('button', {
                type: 'button', class: 'btn soft', style: 'width:100%;min-height:44px;font-weight:800;',
                onclick: function () {
                  sfx.tap();
                  confirmLeave = false;
                  session.qStartAt = Date.now();
                  render();
                }
              }, '続ける'),
              el('button', {
                type: 'button', class: 'btn xs soft', style: 'min-height:44px;color:#64748b;',
                onclick: function () {
                  sfx.tap();
                  clearMikanResume();
                  confirmLeave = false;
                  session = null;
                  startRound(null, 1);
                }
              }, '最初からやり直す')
            )
          )
        );
        return;
      }

      if (session.done) {
        var totalSec = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
        var zeroMiss = session.missed.length === 0;
        var finalCopy = zeroMiss ? buildMikanFinalResultCopy(session, totalSec) : null;
        var allWords546 = (session.initialQueue && session.initialQueue.length) ? session.initialQueue : session.queue;
        var missedIds546 = Array.isArray(session.initialMissedIds)
          ? session.initialMissedIds
          : session.missed.map(function (m) { return m.id || m.en; });
        var reviewList546 = typeof global.p546BuildVocabReviewList === 'function'
          ? global.p546BuildVocabReviewList(allWords546, missedIds546, { el: el, className: 'p546-mikan-word-list', speakNow: speakNow, soundAllowed: soundAllowed })
          : null;
        dlg.appendChild(
          el('div', { class: 'p285-mikan-result', style: 'text-align:center;padding:12px 4px;' },
            el('div', { style: 'font-size:1.12rem;font-weight:900;color:' + (zeroMiss ? '#065f46' : '#b45309') + ';' },
              zeroMiss
                ? finalCopy.title
                : '🍊 Round ' + session.round + ' 完了（正解 ' + session.okCnt + ' / ' + session.queue.length + '語）'
            ),
            zeroMiss
              ? el('div', { class: 'p285-mikan-stats-line', style: 'font-size:0.84rem;font-weight:800;color:#0f766e;background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:6px 10px;margin-top:8px;display:inline-block;' }, finalCopy.statsLine)
              : null,
            el('div', { style: 'font-size:0.82rem;color:#334155;margin-top:8px;line-height:1.5;' },
              zeroMiss
                ? finalCopy.desc
                : '間違えた・時間切れの ' + session.missed.length + '語 だけを今すぐリトライして克服しよう！'
            ),
            summarizeMikanMissed(session.missed).length
              ? el('div', { class: 'p181-mikan-missed', style: 'text-align:left;margin-top:12px;padding:10px 12px;border-radius:12px;background:#fff7ed;border:1.5px solid #fdba74;' },
                  el('div', { style: 'font-size:0.8rem;font-weight:900;color:#9a3412;margin-bottom:6px;' }, '📝 間違えた単語（' + summarizeMikanMissed(session.missed).length + '語）'),
                  ...summarizeMikanMissed(session.missed).map(function (w) {
                    return el('div', { style: 'font-size:0.88rem;color:#0f172a;line-height:1.7;' },
                      el('strong', null, w.en), ' ＝ ' + w.ja);
                  })
                )
              : null,
            reviewList546,
            el('div', { style: 'display:flex;flex-direction:column;gap:8px;align-items:center;margin-top:14px;' },
              !zeroMiss
                ? el('button', {
                    type: 'button', class: 'btn primary', style: 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;',
                    onclick: function () { sfx.tap(); startRound(session.missed, session.round + 1); }
                  }, '★ おすすめ本線 🔁 間違えた' + session.missed.length + '語だけ即時リトライ！')
                : (typeof global.p116RunNextPrint === 'function'
                    ? el('button', { type: 'button', class: 'btn primary', style: 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;', onclick: function () { sfx.tap(); clearMikanResume(); suppressHomeRefresh = true; dlg.close(); global.p116RunNextPrint(); } }, '★ おすすめ本線 ▶ 次のおすすめへ進む')
                    : null),
              el('div', { style: 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;width:100%;' },
                el('button', { type: 'button', class: 'btn xs soft', style: 'min-height:44px;font-weight:700;', onclick: function () { sfx.tap(); clearMikanResume(); session = null; startRound(null, 1); } }, '🍊 もう10語やる'),
                el('button', { type: 'button', class: 'btn xs soft', style: 'min-height:44px;', onclick: function () { sfx.tap(); clearMikanResume(); dlg.close(); } }, 'ホームへ戻る')
              )
            )
          )
        );
        return;
      }

      var cur = session.queue[session.idx];
      if (cur._p278NeedsPreview && !session.feedback) {
        dlg.appendChild(
          el('div', { class: 'p278-zero-start-preview' },
            el('div', { class: 'between', style: 'margin-bottom:8px;gap:6px;' },
              el('span', { style: 'font-size:0.78rem;font-weight:900;color:#047857;' }, '🌱 はじめての単語（' + (session.idx + 1) + ' / ' + session.queue.length + '）'),
              el('button', { type: 'button', class: 'btn xs soft', style: 'min-height:44px;', onclick: function () { sfx.tap(); clearTimer(); confirmLeave = true; render(); } }, '✕ やめる')
            ),
            el('div', { style: 'padding:20px 14px;border-radius:14px;background:#ecfdf5;border:2px solid #6ee7b7;text-align:center;margin-bottom:14px;' },
              el('div', { style: 'font-size:0.76rem;font-weight:800;color:#065f46;margin-bottom:6px;' }, 'まずは意味と音を1回確認 → すぐ4択で試そう（初回は時間制限なし）'),
              el('div', { style: 'font-size:1.8rem;font-weight:900;color:#0f172a;letter-spacing:0.02em;' }, cur.en),
              el('div', { style: 'font-size:1.15rem;font-weight:900;color:#047857;margin-top:8px;' }, cur.ja),
              cur.ex ? el('div', { style: 'font-size:0.84rem;color:#334155;margin-top:8px;line-height:1.5;' }, '例: ' + cur.ex) : null,
              soundAllowed()
                ? el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:10px;min-height:44px;', onclick: function () { sfx.tap(); speakNow(cur.en, 0.95); } }, '🔊 発音を聞く')
                : el('div', { style: 'font-size:0.74rem;color:#065f46;margin-top:8px;' }, '🔇 声なしOK・形と意味を見たら次へ進もう')
            ),
            el('button', {
              type: 'button',
              class: 'btn primary',
              style: 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;',
              onclick: function () {
                sfx.tap();
                cur._p278NeedsPreview = false;
                session.qStartAt = Date.now();
                render();
              }
            }, '★ おすすめ本線 ▶ 確認した！すぐ4択で試す')
          )
        );
        if (soundAllowed()) setTimeout(function () { speakNow(cur.en, 0.95); }, 50);
        return;
      }
      var qRound = cur._p131Round || buildMikan4ChoiceRound(pool, cur);
      cur._p131Round = qRound;

      var barInitWidth = session.feedback ? (session.feedback.passed ? '100%' : '0%') : '100%';
      var barInitBg = session.feedback ? (session.feedback.passed ? '#10b981' : '#ef4444') : '#ea580c';
      var barFill = el('div', { style: 'height:100%;width:' + barInitWidth + ';background:' + barInitBg + ';transition:width 0.1s linear;border-radius:99px;' });
      var secLabel = el('span', { style: 'font-size:0.74rem;font-weight:900;color:' + (session.feedback ? '#475569' : (cur._p278UntimedFirst ? '#047857' : '#c2410c')) + ';' }, session.feedback ? '⏸ 確認中' : (cur._p278UntimedFirst ? '🌱 初回・時間制限なし' : '3.0秒'));
      var fsrsPillText = buildFsrsPillText(session.pickStats);

      dlg.appendChild(
        el('div', null,
          el('div', { class: 'between', style: 'margin-bottom:4px;gap:6px;' },
            el('span', { style: 'font-size:0.78rem;font-weight:900;color:#c2410c;' }, '🍊 3秒4択（R' + session.round + '｜' + (session.idx + 1) + ' / ' + session.queue.length + '）'),
            el('div', { style: 'display:flex;align-items:center;gap:6px;' },
              secLabel,
              el('button', { type: 'button', class: 'btn xs soft', onclick: function () {
                sfx.tap();
                if (session && !session.done && Array.isArray(session.queue) && session.idx < session.queue.length) {
                  var nextIdx = (session.feedback && session.idx + 1 < session.queue.length) ? (session.idx + 1) : session.idx;
                  persistCurrentSession(nextIdx);
                  if (typeof toast === 'function') toast('💾 途中まで保存しました（次は' + (nextIdx + 1) + '/' + session.queue.length + '問目）。ホームから続きを再開できます');
                }
                dlg.close();
                if (typeof window !== 'undefined' && typeof window.renderHome === 'function') window.renderHome();
              } }, '✕')
            )
          ),
          fsrsPillText
            ? el('div', { style: 'font-size:0.69rem;font-weight:800;color:#9a3412;background:#ffedd5;padding:3px 8px;border-radius:99px;display:inline-block;margin-bottom:6px;' }, fsrsPillText)
            : null,
          el('div', { style: 'height:7px;width:100%;background:#ffedd5;border-radius:99px;overflow:hidden;margin-bottom:10px;' }, barFill),
          el('div', { style: 'padding:18px 12px;border-radius:14px;background:#fff7ed;border:2px solid #fdba74;text-align:center;margin-bottom:10px;' },
            el('div', { style: 'font-size:1.7rem;font-weight:900;color:#0f172a;letter-spacing:0.02em;' }, cur.en),
            soundAllowed()
              ? el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:6px;', onclick: function () { sfx.tap(); speakNow(cur.en, 1.05); } }, '🔊 発音を聞く')
              : el('div', { style: 'font-size:0.72rem;color:#9a3412;margin-top:4px;' }, '🔇 声なしOK・3秒以内に正しい意味をタップ！')
          ),
          el('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;' },
            ...(qRound ? qRound.options : [cur.ja]).map(function (opt) {
              var bg = '#ffffff', bd = '#cbd5e1', col = '#0f172a';
              if (session.feedback) {
                if (opt === session.feedback.correctJa) { bg = '#ecfdf5'; bd = '#10b981'; col = '#065f46'; }
                else if (opt === session.feedback.chosenJa) { bg = '#fff1f2'; bd = '#f43f5e'; col = '#be123c'; }
              }
              return el('button', {
                type: 'button',
                class: 'btn',
                disabled: !!session.feedback,
                style: 'padding:11px 8px;font-size:0.86rem;font-weight:800;border-radius:11px;background:' + bg + ';border:1.5px solid ' + bd + ';color:' + col + ';word-break:break-word;',
                onclick: function () { submitAnswer(opt, false); }
              }, opt);
            })
          ),
          el('div', {
            class: 'p131-feedback-slot',
            style: 'margin-top:8px;min-height:44px;display:flex;align-items:center;justify-content:center;overflow:hidden;text-align:center;font-size:0.8rem;font-weight:900;line-height:1.25;color:' + (session.feedback ? (session.feedback.passed ? '#065f46' : '#be123c') : 'transparent') + ';'
          },
            session.feedback
              ? (session.feedback.passed
                  ? '⭕ 即答クリア！ ' + session.feedback.correctEn + ' ＝ ' + session.feedback.correctJa
                  : (session.feedback.timedOut
                      ? '⏱️ 時間切れ！ ' + session.feedback.correctEn + ' ＝ ' + session.feedback.correctJa + '（あとで即時リトライ）'
                      : '❌ ' + session.feedback.correctEn + ' ＝ ' + session.feedback.correctJa + '（選んだ「' + session.feedback.chosenJa + '」' + (session.feedback.chosenEn ? ('＝ ' + session.feedback.chosenEn) : '') + '）'))
              : '\u00A0'
          ),
          (session.feedback && !session.feedback.passed)
            ? el('button', {
                type: 'button',
                id: 'btnMikanNext',
                class: 'btn primary',
                style: 'width:100%;min-height:44px;margin-top:8px;font-weight:900;',
                onclick: function () { sfx.tap(); advanceMikanQuestion(); }
              }, session.idx + 1 < session.queue.length ? '▶ 次の問題へ' : '▶ 結果を見る')
            : null
        )
      );

      if (!session.feedback) {
        if (soundAllowed()) setTimeout(function () { speakNow(cur.en, 1.05); }, 50);
        if (!cur._p278UntimedFirst) timerId = setInterval(function () {
          if (!session || session.done || session.feedback || !dlg.open) {
            clearTimer();
            return;
          }
          var rem = Math.max(0, TIME_LIMIT_MS - (Date.now() - session.qStartAt));
          barFill.style.width = Math.round((rem / TIME_LIMIT_MS) * 100) + '%';
          secLabel.textContent = (rem / 1000).toFixed(1) + '秒';
          if (rem <= 0) {
            submitAnswer('', true);
          }
        }, 100);
      }
    }

    render();
    if (!dlg.open) dlg.showModal();
  }

  global.EigoFlowStudySuite = Object.assign(global.EigoFlowStudySuite || {}, {
    VERSION: '1.5.0',
    makeMask: makeMask,
    shuffleArr: shuffleArr,
    buildVocabPool: buildVocabPool,
    isUnseenVocabWord: isUnseenVocabWord,
    prioritizeVocabByFsrs: prioritizeVocabByFsrs,
    areSynonymousVocabJa: areSynonymousVocabJa,
    buildMikan4ChoiceRound: buildMikan4ChoiceRound,
    evaluateMikanAttempt: evaluateMikanAttempt,
    MIKAN_INTRO_TEXT: MIKAN_INTRO_TEXT,
    mikanFeedbackDelayMs: mikanFeedbackDelayMs,
    summarizeMikanMissed: summarizeMikanMissed,
    mikanPickPillText: mikanPickPillText,
    openReadAndLookUpModal: openReadAndLookUpModal,
    saveReadLookUpResume: saveReadLookUpResume,
    getReadLookUpResume: getReadLookUpResume,
    clearReadLookUpResume: clearReadLookUpResume,
    createReadLookUpPrintSession: createReadLookUpPrintSession,
    recordReadLookUpPrintOnce: recordReadLookUpPrintOnce,
    openSentenceDictationModal: openSentenceDictationModal,
    summarizeDictationResults: summarizeDictationResults,
    recordDailyPrintOnce: recordDailyPrintOnce,
    dictationLocalDateKey: dictationLocalDateKey,
    saveMikanResume: saveMikanResume,
    getMikanResume: getMikanResume,
    clearMikanResume: clearMikanResume,
    buildMikanFinalResultCopy: buildMikanFinalResultCopy,
    openMikanTimeAttackModal: openMikanTimeAttackModal
  });
})(typeof window !== 'undefined' ? window : globalThis);
