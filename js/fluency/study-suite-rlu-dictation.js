/* Eigo Flow: Read & Look Up + Post-Listening Dictation module (split from js/study-suite.js) */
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
        missedLines.push({ line: r.line || '', ja: r.ja || '', missedWords: r.missedWords.slice(), pairs: Array.isArray(r.pairs) ? r.pairs.slice() : [], revealed: !!r.revealed });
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
  var DICTATION_STOP_WORDS = {
    'this': 1, 'that': 1, 'with': 1, 'from': 1, 'have': 1, 'will': 1, 'what': 1, 'when': 1, 'where': 1,
    'your': 1, 'they': 1, 'them': 1, 'there': 1, 'their': 1, 'about': 1, 'would': 1, 'could': 1,
    'should': 1, 'very': 1, 'some': 1, 'here': 1, 'into': 1, 'just': 1, 'been': 1, 'were': 1,
    'then': 1, 'than': 1, 'also': 1, 'only': 1
  };
  var DICTATION_SHORT_STOP = {
    'the': 1, 'and': 1, 'for': 1, 'are': 1, 'was': 1, 'not': 1, 'but': 1, 'you': 1, 'she': 1,
    'her': 1, 'his': 1, 'him': 1, 'its': 1, 'our': 1, 'out': 1, 'has': 1, 'had': 1, 'did': 1,
    'can': 1, 'may': 1, 'all': 1, 'who': 1, 'how': 1, 'why': 1, 'too': 1, 'off': 1
  };
  var DICTATION_PROPER_NOUNS = {
    'momo': 1, 'yumi': 1, 'hana': 1, 'saki': 1, 'kato': 1, 'riku': 1, 'daiki': 1, 'kanna': 1,
    'haruto': 1, 'haruka': 1, 'mika': 1, 'miku': 1, 'mio': 1, 'aoi': 1, 'aya': 1, 'kaito': 1,
    'kenta': 1, 'mai': 1, 'mei': 1, 'pochi': 1, 'ren': 1, 'sakura': 1, 'sato': 1, 'sora': 1,
    'tanaka': 1, 'hayashi': 1, 'yui': 1, 'yuta': 1, 'ken': 1, 'kenji': 1, 'yuki': 1, 'taro': 1,
    'mina': 1, 'rina': 1, 'sara': 1, 'daichi': 1, 'emma': 1, 'alex': 1, 'tom': 1, 'sam': 1,
    'lisa': 1, 'anna': 1, 'maya': 1, 'mia': 1, 'lucas': 1, 'chloe': 1, 'ben': 1, 'sarah': 1,
    'wilson': 1, 'wilsons': 1, 'coco': 1, 'mochi': 1, 'amy': 1,
    'tokyo': 1, 'kyoto': 1, 'nagano': 1, 'hokkaido': 1, 'okinawa': 1, 'japan': 1, 'australia': 1,
    'canada': 1, 'london': 1, 'melbourne': 1, 'vancouver': 1, 'sweden': 1, 'copenhagen': 1,
    'singapore': 1, 'egypt': 1, 'fuji': 1, 'kinkaku': 1, 'mr': 1, 'ms': 1, 'mrs': 1
  };

  function isProperNounDictationToken(tokens, idx) {
    if (!Array.isArray(tokens) || idx < 0 || idx >= tokens.length) return false;
    var raw = String(tokens[idx] || '');
    var clean = raw.replace(/[^A-Za-z]/g, '');
    if (!clean) return false;
    var lw = clean.toLowerCase();
    if (DICTATION_PROPER_NOUNS[lw]) return true;
    if (/^[A-Z]/.test(clean)) {
      var prev = idx > 0 ? String(tokens[idx - 1] || '') : '';
      var isSentenceStart = idx === 0 || /[.!?]["'”’)]*$/.test(prev) || /^["'“‘「]/.test(raw);
      if (!isSentenceStart) return true;
    }
    return false;
  }

  function buildDictationCloze(line) {
    var tokens = String(line || '').split(/\s+/).filter(Boolean);
    var candIdxs = [];
    for (var i = 0; i < tokens.length; i++) {
      var clean = tokens[i].replace(/[^A-Za-z]/g, '');
      if (clean.length >= 4 && !DICTATION_STOP_WORDS[clean.toLowerCase()] && !isProperNounDictationToken(tokens, i)) {
        candIdxs.push(i);
      }
    }
    if (!candIdxs.length) {
      for (var j = 0; j < tokens.length; j++) {
        var c3 = tokens[j].replace(/[^A-Za-z]/g, '');
        if (c3.length >= 3 && !DICTATION_SHORT_STOP[c3.toLowerCase()] && !isProperNounDictationToken(tokens, j)) {
          candIdxs.push(j);
        }
      }
    }
    if (!candIdxs.length) {
      for (var m = 0; m < tokens.length; m++) {
        var c2 = tokens[m].replace(/[^A-Za-z]/g, '');
        if (c2.length >= 2 && !isProperNounDictationToken(tokens, m)) candIdxs.push(m);
      }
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
      return buildDictationCloze(line);
    }

    function recordCurrentLine() {
      var line = lines[lineIdx];
      var st = lineStates[lineIdx];
      var cl = buildCloze(line);
      var total = 0, correct = 0, missedWords = [], pairs = [];
      cl.tokens.forEach(function (tk, ti) {
        if (!cl.blankMap[ti]) return;
        var m = tk.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
        if (!m) return;
        total++;
        var rawInput = String(st.values[ti] || '').trim();
        var v = rawInput.toLowerCase();
        var ok = v === m[2].toLowerCase() && (!st.revealed || !!st.correctAtReveal[ti]);
        if (ok) correct++; else missedWords.push(m[2]);
        pairs.push({ target: m[2], userInput: rawInput, ok: ok });
      });
      results[lineIdx] = { line: line, ja: findDictationLineJa(line), total: total, correct: correct, missedWords: missedWords, pairs: pairs, revealed: st.revealed };
    }

    function findDictationLineJa(enLine) {
      var norm = String(enLine || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!norm) return '';
      function scanStories(arr) {
        if (!Array.isArray(arr)) return '';
        for (var si = 0; si < arr.length; si++) {
          var sents = arr[si] && Array.isArray(arr[si].sentences) ? arr[si].sentences : [];
          for (var li = 0; li < sents.length; li++) {
            var sEn = String((sents[li] && sents[li].en) || '').replace(/\s+/g, ' ').trim().toLowerCase();
            if (sEn && (sEn === norm || sEn.indexOf(norm) !== -1 || norm.indexOf(sEn) !== -1)) {
              if (sents[li].ja) return String(sents[li].ja);
            }
          }
        }
        return '';
      }
      try {
        var readers = (typeof window !== 'undefined' && window.EIGO_FLOW_STORY_READERS) ? window.EIGO_FLOW_STORY_READERS : (typeof global !== 'undefined' ? global.EIGO_FLOW_STORY_READERS : null);
        if (readers) {
          var hitR = scanStories(readers.STORIES);
          if (hitR) return hitR;
          if (typeof readers.getStoriesByGrade === 'function') {
            var gList = ['5', '4', '3'];
            for (var gi0 = 0; gi0 < gList.length; gi0++) {
              var hitG = scanStories(readers.getStoriesByGrade(gList[gi0]));
              if (hitG) return hitG;
            }
          }
        }
        var stories = (typeof window !== 'undefined' && window.EIGO_FLOW_STORIES) ? window.EIGO_FLOW_STORIES : null;
        if (stories && typeof stories === 'object') {
          var grades = Object.keys(stories);
          for (var gi = 0; gi < grades.length; gi++) {
            var hitS = scanStories(stories[grades[gi]]);
            if (hitS) return hitS;
          }
        }
        var ekData = (ctx && ctx.EIKEN_EXAM_DATA) || (typeof window !== 'undefined' && window.EIGO_FLOW_EIKEN_DATA) || null;
        if (ekData && typeof ekData === 'object') {
          var gKeys = Object.keys(ekData);
          for (var gk = 0; gk < gKeys.length; gk++) {
            var lis = ekData[gKeys[gk]] && Array.isArray(ekData[gKeys[gk]].listening) ? ekData[gKeys[gk]].listening : [];
            for (var li2 = 0; li2 < lis.length; li2++) {
              var it = lis[li2];
              if (!it || !it.scriptJa) continue;
              var enParts = String(it.script || (Array.isArray(it.audio) ? it.audio.join('\n') : '')).split(/\n+/).map(function (x) { return x.replace(/^[ABQ]\s*[:：]\s*|^Question\s*:\s*/i, '').replace(/\s+/g, ' ').trim(); }).filter(Boolean);
              var jaParts = String(it.scriptJa).split(/\s*\/\s*|\n+/).map(function (x) { return x.replace(/^[ABQ]\s*[:：]\s*/i, '').trim(); }).filter(Boolean);
              for (var pi = 0; pi < enParts.length; pi++) {
                var ep = enParts[pi].toLowerCase();
                if (ep && (ep === norm || ep.indexOf(norm) !== -1 || norm.indexOf(ep) !== -1)) {
                  if (jaParts[pi]) return jaParts[pi];
                  if (jaParts.length === 1) return jaParts[0];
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
      var syllabicMap = { ple: 'プル', ble: 'ブル', tle: 'トル', dle: 'ドル', gle: 'グル', kle: 'クル' };
      cl.tokens.forEach(function (tk, ti) {
        if (!cl.blankMap[ti]) return;
        var m = tk.match(/^([^A-Za-z]*)([A-Za-z]+)([^A-Za-z]*)$/);
        if (!m) return;
        var w = m[2];
        var lw = w.toLowerCase();
        var note = '';
        var sylM = lw.match(/(ple|ble|tle|dle|gle|kle)$/);
        var digM = lw.match(/(oo|ee|ea|ai|oa|ou|ow)/);
        if (/(ted|ded)$/.test(lw) && lw.length >= 5) {
          note = '語尾 -ed は「イド（/ɪd/）」と1音節はっきり発音される点に注目';
        } else if (/(p|k|f|s|sh|ch|x)ed$/.test(lw) && lw.length >= 5) {
          note = '語尾 -ed は息だけの「ト（/t/）」で軽く終わる音';
        } else if (/ed$/.test(lw) && lw.length >= 5) {
          note = '語尾 -ed は「ド（/d/）」で次の語とつながると弱くなりやすい';
        } else if (sylM) {
          note = '語尾 -' + sylM[1] + ' は母音が弱く「' + syllabicMap[sylM[1]] + '」と短くまとまる音';
        } else if (/ing$/.test(lw) && lw.length >= 5) {
          note = '語尾 -ing は軽く抜けやすいため、語幹「' + w.slice(0, -3) + '」の強い音から捉えよう';
        } else if (/(tion|sion)$/.test(lw)) {
          note = '語尾は「ション（/ʃən/）」と軽く落ち、直前の音節が強く読まれる';
        } else if (/gh/.test(lw) || /^(kn|wr)/.test(lw) || /mb$/.test(lw)) {
          note = '読まない文字（黙字）や特殊な読みを含むため、音とつづりをセットで確認';
        } else if (/th/.test(lw)) {
          note = 'th は舌先を歯に軽く当てて息を漏らす音（サ行・ザ行より柔らかい）';
        } else if (digM) {
          note = '母音のまとまり「' + digM[1] + '」の伸びと強勢の位置を手がかりに聞き取ろう';
        } else if (/^(r|l)/.test(lw) || /(br|cr|fr|gr|pr|tr|bl|cl|fl|gl|pl)/.test(lw)) {
          note = '語頭・子音連続の「' + w.slice(0, 2) + '」の立ち上がりをゆっくり再生で確認';
        } else {
          note = '語頭「' + w[0] + '」から語尾「' + w.slice(-2) + '」までの強勢のまとまりを捉えよう';
        }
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
            var diffParts = (Array.isArray(r.pairs) ? r.pairs.filter(function (p) { return !p.ok; }) : []).map(function (p) {
              return p.target + '（' + (p.userInput ? 'あなたの入力：' + p.userInput : '未入力') + '）';
            });
            return el('div', { style: 'text-align:left;padding:8px 10px;border-radius:10px;background:#fff1f2;border:1px solid #fecdd3;margin-top:6px;' },
              el('div', { style: 'font-size:0.82rem;font-weight:800;color:#0f172a;line-height:1.5;' }, r.line),
              r.ja ? el('div', { style: 'font-size:0.75rem;color:#334155;margin-top:2px;line-height:1.45;' }, '🇯🇵 ' + r.ja) : null,
              el('div', { style: 'font-size:0.74rem;font-weight:800;color:#be123c;margin-top:3px;' },
                '聞き漏らし：' + (diffParts.length ? diffParts.join(' ／ ') : r.missedWords.join(' / ')) + (r.revealed ? '（答えを確認した文）' : ''))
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
          if (typeof renderFeedbackBox709 === 'function') renderFeedbackBox709(true);
          if (typeof p104RecordFsrs === 'function') p104RecordFsrs('dict:' + line.slice(0, 32).toLowerCase(), true, 0, 0, { domain: 'dictation', label: line.slice(0, 40) });
          saveData();
        } else if (filled === inputs.length) {
          statusDiv.style.color = '#be123c';
          statusDiv.textContent = '💡 赤枠の単語をもう1回「🐢 ゆっくり聞く」で聞き直してみよう！';
          if (typeof renderFeedbackBox709 === 'function') renderFeedbackBox709(false);
        } else if (typeof renderFeedbackBox709 === 'function') {
          renderFeedbackBox709(false);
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

      var feedbackHost709 = el('div', { class: 'p709-dict-feedback-host' });
      function renderFeedbackBox709(showAllOk) {
        if (typeof feedbackHost709.replaceChildren === 'function') feedbackHost709.replaceChildren(); else { feedbackHost709.innerHTML = ''; if (Array.isArray(feedbackHost709.children)) feedbackHost709.children.length = 0; }
        if (!revealed && !showAllOk) return;
        var stCur = lineStates[lineIdx];
        var linkingNote709 = (typeof p102DetectConnectedSpeech === 'function') ? p102DetectConnectedSpeech(line) : null;
        var lineJa709 = findDictationLineJa(line);
        var blankHints709 = buildBlankListeningHints(cl);
        var cmpItems = revealed ? inputs.map(function (ent) {
          var raw = String(stCur.values[ent.ti] || '').trim();
          var isOk = raw.toLowerCase() === ent.target.toLowerCase() && (!stCur.revealed || !!stCur.correctAtReveal[ent.ti]);
          return isOk
            ? ('⭕ ' + ent.target + '（正解）')
            : ('❌ 正解：' + ent.target + '（' + (raw ? 'あなたの入力：' + raw : '未入力') + '）');
        }) : [];
        feedbackHost709.appendChild(
          el('div', { class: 'p521-dict-reveal-box', style: 'margin-top:8px;padding:9px 11px;border-radius:10px;background:#eef2ff;border:1px solid #c7d2fe;font-size:0.76rem;color:#1e1b4b;line-height:1.55;' },
            cmpItems.length ? el('div', { class: 'p702-dict-compare', style: 'font-weight:900;margin-bottom:4px;color:#0f172a;' }, cmpItems.join(' ／ ')) : null,
            (revealed && stCur.allEmptyAtCheck) ? el('div', { style: 'font-size:0.72rem;color:#64748b;margin-bottom:3px;' }, '※ 未入力のため「分からない」扱いで答えを表示しました。確認したら下から次へ進めます。') : null,
            el('div', { style: 'font-weight:900;margin-bottom:3px;' }, '📖 全文：' + line),
            lineJa709 ? el('div', { class: 'p709-dict-ja', style: 'color:#334155;margin-bottom:4px;' }, '🇯🇵 日本語訳：' + lineJa709) : null,
            (linkingNote709 && linkingNote709.items && linkingNote709.items.length)
              ? el('div', { class: 'p709-dict-linking', style: 'color:#312e81;font-weight:800;' }, '🔗 音声変化：' + linkingNote709.items.slice(0, 3).map(function (x) { return x.label; }).join(' ／ '))
              : null,
            blankHints709.length
              ? el('div', { class: 'p709-dict-point', style: 'color:#4338ca;margin-top:3px;' }, '🎧 聞き取りポイント：' + blankHints709.join(' ／ '))
              : null
          )
        );
      }
      var isReadyNext526 = Boolean(revealed || (inputs.length > 0 && inputs.every(function (ent) { return ent.inp.value.trim().toLowerCase() === ent.target.toLowerCase(); })));
      var btnDictPlay526 = soundAllowed() ? el('button', {
        type: 'button',
        class: (isReadyNext526 ? 'btn xs soft' : 'btn xs primary') + ' p526-dict-play-btn',
        style: isReadyNext526 ? '' : 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;',
        onclick: function () { sfx.tap(); speakNow(line, 1.0); }
      }, '🔊 聞く (1.0x)') : null;
      function checkAndReveal702() {
        var st = lineStates[lineIdx];
        var anyEmpty = false;
        inputs.forEach(function (ent) {
          var raw = String(ent.inp.value || '').trim();
          st.values[ent.ti] = raw;
          if (!raw) anyEmpty = true;
          if (raw.toLowerCase() === ent.target.toLowerCase()) st.correctAtReveal[ent.ti] = true;
        });
        st.allEmptyAtCheck = inputs.length > 0 && inputs.every(function (ent) { return !String(ent.inp.value || '').trim(); });
        if (inputs.some(function (ent) { return !st.correctAtReveal[ent.ti]; })) st.revealed = true;
        revealed = true;
        if (!st.revealed) {
          sfx.ok();
          if (typeof p104RecordFsrs === 'function') p104RecordFsrs('dict:' + line.slice(0, 32).toLowerCase(), true, 0, 0, { domain: 'dictation', label: line.slice(0, 40) });
          saveData();
        } else if (typeof sfx.ng === 'function') {
          sfx.ng();
        }
        render();
      }
      var nextLabel702 = lineIdx < lines.length - 1 ? '次の文へ →' : '結果を見る →';
      var btnDictNext526 = el('button', {
        type: 'button',
        class: (isReadyNext526 ? 'btn xs primary' : 'btn xs soft') + ' p526-dict-next-btn',
        style: isReadyNext526
          ? 'min-height:44px;width:100%;margin-top:8px;background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:900;'
          : 'min-height:40px;margin-top:8px;font-weight:700;',
        onclick: function () {
          sfx.tap();
          var allOkNow = inputs.length > 0 && inputs.every(function (x) { return x.inp.value.trim().toLowerCase() === x.target.toLowerCase(); });
          if (revealed || allOkNow) advance();
          else checkAndReveal702();
        }
      }, isReadyNext526 ? nextLabel702 : '✅ 答え合わせをする');
      var syncDictPrimary526 = function (doneNow) {
        var ready = Boolean(doneNow || revealed);
        if (btnDictPlay526) {
          btnDictPlay526.className = (ready ? 'btn xs soft' : 'btn xs primary') + ' p526-dict-play-btn';
          btnDictPlay526.style = ready ? '' : 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;';
        }
        btnDictNext526.className = (ready ? 'btn xs primary' : 'btn xs soft') + ' p526-dict-next-btn';
        btnDictNext526.style = ready
          ? 'min-height:44px;width:100%;margin-top:8px;background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:900;'
          : 'min-height:40px;margin-top:8px;font-weight:700;';
        btnDictNext526.textContent = ready ? nextLabel702 : '✅ 答え合わせをする';
      };
      inputs.forEach(function (ent) {
        ent.inp.addEventListener('input', function () {
          var allOk = inputs.length > 0 && inputs.every(function (x) { return x.inp.value.trim().toLowerCase() === x.target.toLowerCase(); });
          syncDictPrimary526(allOk);
        });
      });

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
            btnDictPlay526,
            soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: function () { sfx.tap(); speakNow(line, 0.78); } }, '🐢 ゆっくり (0.8x)') : null,
            el('button', { type: 'button', class: 'btn xs soft p526-dict-idk-btn', onclick: function () {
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
            } }, revealed ? '🙈 答えを隠す' : '❓ 分からない（答え＆音声変化を見る）')
          ),
          sentFlow,
          statusDiv,
          btnDictNext526,
          feedbackHost709
        )
      );
      renderFeedbackBox709(isReadyNext526);
      if (soundAllowed() && !revealed) setTimeout(function () { speakNow(line, 0.95); }, 120);
    }

    render();
    if (!dlg.open) dlg.showModal();
  }

  // Phase 131 & 134: mikan-style 3-Second 4-Choice Vocab Time Attack + Instant Missed-Word Retry Loop (+ FSRS Priority)

  global.EigoFlowStudySuite = Object.assign(global.EigoFlowStudySuite || {}, {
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
    isProperNounDictationToken: isProperNounDictationToken,
    buildDictationCloze: buildDictationCloze
  });
})(typeof window !== 'undefined' ? window : globalThis);
