// ============================================================================
// Eigo Flow Phase 402 (#653, #657, #664):
// - #653: 3-step reading flow (Vocab/Grammar -> 5 Short Slash Sentences -> Linked Passage)
// - #657: Slash reading chunk display (forward translation) & Speed reading (WPM) timer
// - #664: Single-passage 5-question set (2-3 comprehension + in-passage vocab/grammar + slash/read-aloud)
// Vanilla JS standalone module: offline-safe, localStorage backward-compatible.
// ============================================================================
(function (global) {
  'use strict';

  var BREAK_BEFORE_WORDS = {
    and: 1, but: 1, or: 1, so: 1, because: 1, when: 1, while: 1, if: 1, that: 1,
    which: 1, who: 1, where: 1, after: 1, before: 1, during: 1, until: 1, since: 1,
    in: 1, on: 1, at: 1, to: 1, for: 1, with: 1, from: 1, about: 1, near: 1,
    under: 1, into: 1, by: 1, between: 1, through: 1, without: 1
  };

  var TARGET_WPM_BY_GRADE = { '5': 60, '4': 80, '3': 100 };

  function escapeRegExp(s) {
    return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hasPhraseInPassage(passage, phrase) {
    var hay = String(passage || '').toLowerCase();
    var needle = String(phrase || '').trim().toLowerCase();
    if (!hay || !needle) return false;
    if (hay.indexOf(needle) !== -1) return true;
    // Match "be <idiom>" against inflected forms (am/is/are/was/were/been/'m/'re/'s + rest)
    if (needle.indexOf('be ') === 0) {
      var rest = needle.slice(3).trim();
      if (rest && hay.indexOf(rest) !== -1) return true;
    }
    // Basic stem fallback for inflected verbs/plurals (e.g. visited -> visit, weeks -> week)
    var base = needle.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '');
    return base.length >= 3 && hay.indexOf(base) !== -1;
  }

  function splitLineRespectingAbbrev(line) {
    var safe = String(line || '')
      .replace(/\b(a|p)\.m\./gi, function (m) { return m.replace(/\./g, '\u0000'); })
      .replace(/\b(Mr|Mrs|Ms|Dr|St|Mt|No|vs|etc)\./g, function (m) { return m.replace(/\./g, '\u0000'); });
    return safe
      .split(/(?<=[.!?])\s+/)
      .map(function (s) { return s.replace(/\u0000/g, '.').replace(/\s+/g, ' ').trim(); })
      .filter(function (s) { return /[A-Za-z]{2,}/.test(s); });
  }

  function splitPassageSentences(passage) {
    var out = [];
    String(passage || '').split('\n').forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed) return;
      splitLineRespectingAbbrev(trimmed).forEach(function (s) { out.push(s); });
    });
    return out;
  }

  function alignPassageJaMap(passage, passageJa) {
    var enLines = String(passage || '').split('\n').map(function (s) { return s.trim(); }).filter(function (s) { return /[A-Za-z]{2,}/.test(s); });
    var jaLines = String(passageJa || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    var map = {};
    if (!jaLines.length) return map;
    if (enLines.length === jaLines.length) {
      for (var li = 0; li < enLines.length; li++) {
        var es = splitLineRespectingAbbrev(enLines[li]);
        var js = jaLines[li].split(/(?<=[。！？])\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
        if (es.length === js.length) {
          for (var si = 0; si < es.length; si++) map[normSentKey(es[si])] = js[si];
        } else if (es.length === 1) {
          map[normSentKey(es[0])] = jaLines[li];
        } else {
          for (var si2 = 0; si2 < es.length; si2++) {
            map[normSentKey(es[si2])] = js[si2] || '';
          }
        }
      }
      return map;
    }
    var allEn = splitPassageSentences(passage);
    var allJa = String(passageJa || '').split(/\n+|(?<=[。！？])\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
    for (var i = 0; i < allEn.length && i < allJa.length; i++) {
      map[normSentKey(allEn[i])] = allJa[i];
    }
    return map;
  }

  /**
   * Insert natural "/" slash boundaries for forward reading (スラッシュリーディング).
   */
  function slashSplitSentence(sentence) {
    var clean = String(sentence || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    var tokens = clean.split(' ');
    if (tokens.length <= 4) return clean;
    var out = [];
    var chunkLen = 0;
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      var low = tok.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '');
      var prev = i > 0 ? tokens[i - 1] : '';
      var prevEndsComma = /[,;:]$/.test(prev);
      var remaining = tokens.length - i;
      if (i > 0 && (prevEndsComma || (BREAK_BEFORE_WORDS[low] && chunkLen >= 2 && remaining >= 2))) {
        if (out[out.length - 1] !== '/') {
          out.push('/');
          chunkLen = 0;
        }
      }
      out.push(tok);
      chunkLen += 1;
    }
    return out.join(' ').replace(/\s+\/\s+\/\s+/g, ' / ');
  }

  function slashSplitPassage(passage) {
    return String(passage || '')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map(function (line) {
        var trimmed = line.trim();
        if (!trimmed) return '';
        var sents = splitLineRespectingAbbrev(trimmed);
        if (!sents.length) return trimmed;
        return sents.map(slashSplitSentence).join('  ');
      })
      .join('\n');
  }

  function countEnglishWords(text) {
    var m = String(text || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
    return m ? m.length : 0;
  }

  function computeWpm(passage, elapsedMs) {
    var words = countEnglishWords(passage);
    var sec = Math.max(1, Number(elapsedMs || 0) / 1000);
    return {
      words: words,
      seconds: Math.round(sec * 10) / 10,
      wpm: Math.max(1, Math.round((words * 60) / sec))
    };
  }

  function getTargetWpm(grade) {
    return TARGET_WPM_BY_GRADE[String(grade || '5')] || 80;
  }

  function normSentKey(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  var CHUNK_GLOSS_TERMS = [
    ['welcome to', 'ようこそ〜へ'],
    ['open:', '開館：'],
    ['closed:', '休館：'],
    ['notice:', 'お知らせ：'],
    ['second floor', '2階'],
    ['english book corner', '英語の本コーナー'],
    ['please do not', '〜しないでください'],
    ['eat or drink', '飲食する'],
    ['in the library', '図書館内で'],
    ['five books', '5冊の本'],
    ['two weeks', '2週間'],
    ['borrow', '借りる'],
    ['students', '生徒'],
    ['mondays', '月曜日'],
    ['tuesday', '火曜'],
    ['sunday', '日曜'],
    ['a.m.', '午前'],
    ['p.m.', '午後']
  ];

  function glossSingleChunk538(ch, bw, testedVocabSet) {
    var low = String(ch || '').toLowerCase();
    var found = [];
    for (var i = 0; i < bw.length; i++) {
      if (bw[i] && bw[i].en && bw[i].ja && hasPhraseInPassage(ch, bw[i].en)) {
        var keyEn = String(bw[i].en).trim().toLowerCase();
        var gTxt = (testedVocabSet && testedVocabSet[keyEn]) ? '（本文で確認）' : bw[i].ja;
        if (found.indexOf(gTxt) === -1) found.push(gTxt);
      }
    }
    if (!found.length) {
      for (var ti = 0; ti < CHUNK_GLOSS_TERMS.length; ti++) {
        if (low.indexOf(CHUNK_GLOSS_TERMS[ti][0]) !== -1) {
          if (found.indexOf(CHUNK_GLOSS_TERMS[ti][1]) === -1) found.push(CHUNK_GLOSS_TERMS[ti][1]);
        }
      }
    }
    if (found.length) return found.slice(0, 2).join('・');
    if (/^please\s+do\s+not\b|^don't\b/i.test(low)) return '〜しないでください';
    if (/^please\b/i.test(low)) return '〜してください';
    if (/\bcan\s+not\b|\bcannot\b|\bcan't\b/i.test(low)) return '〜できない';
    if (/\bcan\b/i.test(low)) return '〜できる';
    if (/^because\b/i.test(low)) return 'なぜなら〜';
    if (/^when\b/i.test(low)) return '〜のとき';
    if (/^if\b/i.test(low)) return 'もし〜なら';
    if (/^before\b/i.test(low)) return '〜の前に';
    if (/^after\b/i.test(low)) return '〜のあとで';
    if (/^and\b/i.test(low)) return 'そして〜';
    if (/^but\b/i.test(low)) return 'しかし〜';
    if (/^so\b/i.test(low)) return 'だから〜';
    if (/^for\b/i.test(low)) return '〜のために／〜の間';
    if (/^from\b/i.test(low)) return '〜から';
    if (/^with\b/i.test(low)) return '〜と一緒に';
    if (/^to\b/i.test(low)) return '〜へ／〜すること';
    if (/^near\b/i.test(low)) return '〜の近くで';
    if (/^about\b/i.test(low)) return '〜について';
    if (/^(?:in|on|at)\b/i.test(low)) return '〜で／〜に';
    return '前から意味をとる';
  }

  function buildChunkPairs(slashStr, bridgeWords, testedVocabSet) {
    var chunks = String(slashStr || '').split(/\s*\/\s*/).map(function (c) { return c.trim(); }).filter(Boolean);
    var bw = Array.isArray(bridgeWords) ? bridgeWords : [];
    return chunks.map(function (ch) {
      return { en: ch, ja: glossSingleChunk538(ch, bw, testedVocabSet) };
    });
  }

  function buildChunkJaLine(slashStr, sentJa, bridgeWords, testedVocabSet) {
    var pairs = buildChunkPairs(slashStr, bridgeWords, testedVocabSet);
    var chunkHints = pairs.map(function (p) { return p.ja; }).filter(function (j) { return j && j !== '前から意味をとる'; });
    var prefix = chunkHints.length ? chunkHints.join(' ／ ') : '';
    if (sentJa) {
      return prefix ? ('前から訳す目安：' + prefix + ' ｜ 文訳：' + sentJa) : ('文訳：' + sentJa);
    }
    return prefix ? ('前から訳す目安：' + prefix) : 'かたまりごとに前から意味をつなげて訳そう';
  }

  /**
   * Build up to 5 distinct short slash-reading practice sentences directly grounded in the passage
   * and its linked vocab/grammar so every practiced item reappears in the passage (#653, #657, #724, #733).
   */
  function collectSpoilerTokens535(items) {
    var stopAns = {
      the: 1, and: 1, for: 1, are: 1, was: 1, were: 1, yes: 1, not: 1, his: 1, her: 1,
      she: 1, you: 1, can: 1, will: 1, from: 1, with: 1, this: 1, that: 1, every: 1,
      day: 1, days: 1, books: 1, book: 1, students: 1, student: 1, people: 1, school: 1,
      library: 1, time: 1, years: 1, year: 1, week: 1, weeks: 1, month: 1, months: 1,
      they: 1, them: 1, their: 1, have: 1, has: 1, had: 1, been: 1, into: 1, about: 1,
      very: 1, also: 1, just: 1, only: 1, some: 1, more: 1, most: 1, much: 1, many: 1,
      because: 1, when: 1, where: 1, what: 1, how: 1, who: 1, does: 1, did: 1, gets: 1,
      going: 1, plays: 1, play: 1, visits: 1, visit: 1, buys: 1, buy: 1, takes: 1, take: 1,
      yen: 1
    };
    var seen = {};
    var out = [];
    (items || []).forEach(function (it) {
      if (!it || it._p664StepType === 'vocab' || it._p664StepType === 'slash') return;
      if (!Array.isArray(it.opts) || typeof it.ans !== 'number' || !it.opts[it.ans]) return;
      var raw = String(it.opts[it.ans]).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
      for (var i = 0; i < raw.length; i++) {
        var tok = raw[i];
        if (!tok) continue;
        var isNum = /^\d+$/.test(tok);
        if ((isNum || tok.length >= 3) && !stopAns[tok] && !seen[tok]) {
          seen[tok] = true;
          out.push(tok);
        }
      }
    });
    return out;
  }

  var WEEKDAY_RE541 = /\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b/i;
  var WEEKDAY_RANGE_RE541 = /\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b\s*(?:[-–—~]|to|through)\s*\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b/i;

  function collectTestedVocab535(items) {
    var set = {};
    (items || []).forEach(function (it) {
      if (!it) return;
      var qStr = String(it.q || '');
      if (it._p664StepType === 'vocab' || /本文に出てくる「([^」]+)」/.test(qStr) || /What does\s+["“']([^"”']+)["”']\s+mean/i.test(qStr)) {
        var m = qStr.match(/「([^」]+)」/) || qStr.match(/What does\s+["“']([^"”']+)["”']\s+mean/i);
        if (m && m[1]) set[String(m[1]).trim().toLowerCase()] = true;
      }
    });
    return set;
  }

  function escapeRegex535(str) {
    return String(str || '').replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  }

  function maskSpoilerInText535(text, tokens) {
    var out = String(text || '');
    for (var i = 0; i < tokens.length; i++) {
      out = out.replace(new RegExp('\\b' + escapeRegex535(tokens[i]) + '\\b', 'gi'), '(___)');
    }
    return out;
  }

  function buildShortSlashSentences(passage, bridgeWords, bridgeGrammar, passageId, activeItem, passageQuestions) {
    var rawSents = splitPassageSentences(passage);
    var allQs535 = [];
    if (Array.isArray(passageQuestions)) {
      for (var qi = 0; qi < passageQuestions.length; qi++) {
        if (passageQuestions[qi]) allQs535.push(passageQuestions[qi]);
      }
    }
    if (activeItem && allQs535.indexOf(activeItem) === -1) allQs535.push(activeItem);
    var ansTokens527 = collectSpoilerTokens535(allQs535);
    var testedVocab535 = collectTestedVocab535(allQs535);
    var hasWeekdayAns541 = ansTokens527.some(function (t) { return WEEKDAY_RE541.test(t); });
    var isSpoiler527 = function (sent) {
      if (!ansTokens527.length) return false;
      var low = String(sent || '').toLowerCase();
      if (hasWeekdayAns541 && WEEKDAY_RANGE_RE541.test(low)) return true;
      for (var ai = 0; ai < ansTokens527.length; ai++) {
        if (new RegExp('\\b' + escapeRegex535(ansTokens527[ai]) + '\\b', 'i').test(low)) return true;
      }
      return false;
    };
    var filteredSents = ansTokens527.length ? rawSents.filter(function (st) { return !isSpoiler527(st); }) : rawSents;
    var maskedFallback535 = false;
    var sents;
    if (filteredSents.length >= 3) {
      sents = filteredSents;
    } else if (ansTokens527.length) {
      maskedFallback535 = true;
      sents = rawSents.map(function (st) { return isSpoiler527(st) ? maskSpoilerInText535(st, ansTokens527) : st; });
    } else {
      sents = rawSents;
    }
    var jaRaw = (global.EIGO_FLOW_READING_PASSAGE_JA && passageId && global.EIGO_FLOW_READING_PASSAGE_JA[passageId])
      ? String(global.EIGO_FLOW_READING_PASSAGE_JA[passageId])
      : '';
    var sentToJa = alignPassageJaMap(passage, jaRaw);

    var words = Array.isArray(bridgeWords)
      ? bridgeWords.filter(function (w) { return w && w.en && hasPhraseInPassage(passage, w.en); })
      : [];
    var items = [];
    var usedKeys = {};
    var isUsedOrSub = function (sent) {
      var k = normSentKey(sent);
      if (!k || usedKeys[k]) return true;
      var existing = Object.keys(usedKeys);
      for (var ei = 0; ei < existing.length; ei++) {
        if (existing[ei] === k) return true;
      }
      return false;
    };

    function maskSentJaIfTested761(sent, rawJa) {
      if (maskedFallback535 && String(sent || '').indexOf('(___)') !== -1) {
        return '（大事な語句は本文を読んで確認しよう）';
      }
      var testedInSent757 = [];
      var tvKeys761 = Object.keys(testedVocab535 || {});
      for (var tk761 = 0; tk761 < tvKeys761.length; tk761++) {
        if (tvKeys761[tk761] && hasPhraseInPassage(sent, tvKeys761[tk761])) {
          testedInSent757.push(tvKeys761[tk761]);
        }
      }
      if (testedInSent757.length > 0) {
        return '（文中の「' + testedInSent757.join('・') + '」の意味は本文の問題で問われるよ。チャンク訳を手がかりに推測しよう。）';
      }
      return rawJa || '';
    }

    function maskChunkJaIfTested761(cJa, sent) {
      var out = String(cJa || '');
      if (!Array.isArray(words)) return out;
      words.forEach(function (wd) {
        if (wd && wd.en && wd.ja && testedVocab535[String(wd.en).trim().toLowerCase()] && hasPhraseInPassage(sent, wd.en)) {
          out = out.split(String(wd.ja)).join('（意味は設問で確認）');
        }
      });
      return out;
    }

    // 1. Prioritize distinct sentences that contain linked bridge words (never reuse a sentence)
    for (var i = 0; i < words.length && items.length < 5; i++) {
      var w = words[i];
      var matchedSent = '';
      for (var s = 0; s < sents.length; s++) {
        if (!isUsedOrSub(sents[s]) && hasPhraseInPassage(sents[s], w.en)) {
          matchedSent = sents[s];
          break;
        }
      }
      if (matchedSent) {
        var mk = normSentKey(matchedSent);
        usedKeys[mk] = true;
        var sl = slashSplitSentence(matchedSent);
        var hideMeaning535 = !!(w.en && testedVocab535[String(w.en).trim().toLowerCase()]);
        var safeSentJa761 = maskSentJaIfTested761(matchedSent, sentToJa[mk] || '');
        var cJa535 = maskChunkJaIfTested761(buildChunkJaLine(sl, safeSentJa761, words, testedVocab535), matchedSent);
        items.push({
          en: matchedSent,
          slash: sl,
          chunkPairs: buildChunkPairs(sl, words, testedVocab535),
          sentJa: safeSentJa761,
          chunkJa: cJa535,
          focusEn: w.en,
          focusJa: hideMeaning535 ? '' : (w.ja || ''),
          hideFocusMeaning: hideMeaning535,
          kind: 'vocab'
        });
      }
    }

    // 2. Include grammar construction sentence if still under 5 and not already covered
    if (items.length < 5 && bridgeGrammar && bridgeGrammar.example) {
      var gEx = String(bridgeGrammar.example).trim();
      var gKey = normSentKey(gEx);
      var alreadyCovered = isUsedOrSub(gEx) || Object.keys(usedKeys).some(function (ek) {
        return ek.indexOf(gKey) !== -1 || gKey.indexOf(ek) !== -1;
      });
      if (!alreadyCovered && !isSpoiler527(gEx)) {
        usedKeys[gKey] = true;
        var gsl = slashSplitSentence(gEx);
        var gSentJa761 = maskSentJaIfTested761(gEx, bridgeGrammar.tip || '');
        items.push({
          en: gEx,
          slash: gsl,
          chunkPairs: buildChunkPairs(gsl, words, testedVocab535),
          sentJa: gSentJa761,
          chunkJa: maskChunkJaIfTested761(buildChunkJaLine(gsl, gSentJa761, words, testedVocab535), gEx),
          focusEn: bridgeGrammar.label || '重要構文',
          focusJa: bridgeGrammar.tip || '',
          kind: 'grammar'
        });
      }
    }

    // 3. Fill remaining slots up to 5 from remaining distinct passage sentences
    for (var j = 0; j < sents.length && items.length < 5; j++) {
      if (!isUsedOrSub(sents[j])) {
        var jk = normSentKey(sents[j]);
        usedKeys[jk] = true;
        var jsl = slashSplitSentence(sents[j]);
        var sentJa535 = maskSentJaIfTested761(sents[j], sentToJa[jk] || '');
        var jChunkJa757 = maskChunkJaIfTested761(buildChunkJaLine(jsl, sentJa535, words, testedVocab535), sents[j]);
        items.push({
          en: sents[j],
          slash: jsl,
          chunkPairs: buildChunkPairs(jsl, words, testedVocab535),
          sentJa: sentJa535,
          chunkJa: jChunkJa757,
          focusEn: '',
          focusJa: 'かたまりごとに前から訳す',
          kind: 'sentence'
        });
      }
    }
    return items.slice(0, 5);
  }

  function inferJaPos(ja) {
    var raw = String(ja || '').trim();
    if (!raw) return 'noun';
    var head = raw.split(/[・／/（(]/)[0].trim() || raw;
    if (head.indexOf('〜') !== -1 || head.indexOf('～') !== -1) return 'phrase';
    if (/(?:すること|ている|ていた|れる|られる|する|した|った|んだ|いた|えた|きた|えた)$/.test(head)) return 'verb';
    if (/(?:い|な|の|的|ある|ない)$/.test(head) && !/(?:日|階|駅|店|物|人|本|車|雨|雪|風|海|山|川|森|公園|図書館|天気|誕生日)$/.test(head)) return 'adj';
    if (/(?:る|う|く|ぐ|す|つ|ぬ|ぶ|む)$/.test(head)) return 'verb';
    if (/(?:に|は|で|と|て|よく|すぐ|また|もう)$/.test(head)) return 'adv';
    return 'noun';
  }

  var POS_FALLBACKS745 = {
    phrase: ['〜のそばで', '〜を準備する', '〜について話す', '〜の前に着く'],
    verb: ['返す', '調べる', '準備する', '案内する', '参加する', '申し込む'],
    adj: ['静かな', '便利な', '新しい', '安全な', '必要な', '大切な'],
    adv: ['すぐに', 'ていねいに', '早めに', '時間どおりに', '前もって', '静かに'],
    noun: ['案内所', '入り口', '予定表', '受付', '持ち物', '集合場所']
  };

  function deterministicPickDistractors(pool, excludeJa, count, seedStr, targetPos) {
    var out = [];
    var seen = {};
    var ex = String(excludeJa || '').trim();
    seen[ex] = true;
    var list = Array.isArray(pool) ? pool : [];
    var hash = 0;
    var seed = String(seedStr || ex || 'seed');
    for (var h = 0; h < seed.length; h++) hash = ((hash * 31) + seed.charCodeAt(h)) >>> 0;
    var start = list.length ? (hash % list.length) : 0;
    for (var i = 0; i < list.length && out.length < count; i++) {
      var cand = String(list[(start + i) % list.length] || '').trim();
      if (!cand || seen[cand]) continue;
      if (targetPos && inferJaPos(cand) !== targetPos) continue;
      seen[cand] = true;
      out.push(cand);
    }
    var fallbacks = (targetPos && POS_FALLBACKS745[targetPos]) || POS_FALLBACKS745.noun;
    var fbStart = fallbacks.length ? (hash % fallbacks.length) : 0;
    for (var f = 0; f < fallbacks.length && out.length < count; f++) {
      var fc = fallbacks[(fbStart + f) % fallbacks.length];
      if (!seen[fc]) {
        seen[fc] = true;
        out.push(fc);
      }
    }
    return out;
  }

  function selectContextVocabWords(passage, validWords) {
    var titleLow = String((passage && passage.title) || '').toLowerCase();
    var sents = splitPassageSentences((passage && passage.passage) || '');
    var firstLow = String(sents[0] || '').toLowerCase();
    var isGreetingFirst = /^welcome\s+to\b|^hi\b|^hello\b|^dear\b/.test(firstLow);
    return (validWords || []).slice().sort(function (a, b) {
      function score(w) {
        var enLow = String((w && w.en) || '').trim().toLowerCase();
        var s = 0;
        var inTitle = enLow && titleLow.indexOf(enLow) !== -1;
        var inGreetingOnly = isGreetingFirst && enLow && hasPhraseInPassage(firstLow, enLow) &&
          sents.slice(1).every(function (st) { return !hasPhraseInPassage(st, enLow); });
        if (inTitle) s -= 100;
        if (inGreetingOnly) s -= 60;
        if (enLow.indexOf(' ') !== -1) s += 25;
        var pos = inferJaPos(w && w.ja);
        if (pos === 'phrase') s += 20;
        else if (pos === 'verb' || pos === 'adj' || pos === 'adv') s += 10;
        return s;
      }
      return score(b) - score(a);
    });
  }

  var CONTEXT_DIST_CLUSTERS752 = [
    { re: /発見|気づ|発明|調査|確認|研究|比較|予想|記録|説明/, items: ['予想した', '比較した', '記録した', '説明した', '確認した', '紹介した', '記憶した', '整理した'] },
    { re: /参加|すべ|けが|味見|目を覚ま|出発|練習|挑戦|見学|手伝|準備/, items: ['練習した', '見学した', '出発した', '準備した', '挑戦した', '確認した', '記録した', '紹介した'] },
    { re: /すること$/, items: ['調査すること', '比較すること', '準備すること', '練習すること', '参加すること', '紹介すること', '整理すること', '確認すること'] },
    { re: /訪れ|ジャンプ|起き|手伝|植え|申し込|返|続|飾|守|整理|向上|改善/, items: ['確認する', '準備する', '比較する', '説明する', '記録する', '紹介する', '参加する', '調査する'] },
    { re: /晴れ|無料|特別|小さ|甘|きれい|オレンジ|お気に入り|空いて|おいし|年に一度|人気|即席|伝統|自然|必要|屋上|何百万|重要/, items: ['便利な', '必要な', '大切な', '安全な', '新しい', '静かな', '身近な', '有名な'] },
    { re: /放課後|ふだん|一緒|無料で|いつもの|特に|すでに/, items: ['すぐに', '早めに', '前もって', 'ていねいに', '静かに', '時間どおりに', 'しばしば', 'ゆっくりと'] },
    { re: /[〜～]/, items: ['〜について調べる', '〜を準備する', '〜に参加する', '〜と比べる', '〜の前に着く', '〜のそばで'] }
  ];

  function pickContextDistractors752(excludeJa, pool, count, seedStr, targetPos) {
    var ex = String(excludeJa || '').trim();
    var exHead = ex.split(/[・／/（(]/)[0].trim();
    var out = [];
    var seen = {};
    seen[ex] = true;
    var hash = 0;
    var seed = String(seedStr || ex || 'seed');
    for (var h = 0; h < seed.length; h++) hash = ((hash * 31) + seed.charCodeAt(h)) >>> 0;
    for (var ci = 0; ci < CONTEXT_DIST_CLUSTERS752.length && out.length < count; ci++) {
      var cl = CONTEXT_DIST_CLUSTERS752[ci];
      if (!cl.re.test(ex)) continue;
      var cands = cl.items.filter(function (c) {
        if (!c || seen[c]) return false;
        if (exHead && (c.indexOf(exHead) !== -1 || exHead.indexOf(c) !== -1)) return false;
        if (/発見/.test(ex) && /気づ/.test(c)) return false;
        if (/気づ/.test(ex) && /発見/.test(c)) return false;
        return !targetPos || inferJaPos(c) === targetPos;
      });
      var st = cands.length ? (hash % cands.length) : 0;
      for (var k = 0; k < cands.length && out.length < count; k++) {
        var pick = cands[(st + k) % cands.length];
        if (!seen[pick]) { seen[pick] = true; out.push(pick); }
      }
    }
    if (out.length < count) {
      var extra = deterministicPickDistractors(pool, ex, count, seedStr, targetPos);
      for (var ei = 0; ei < extra.length && out.length < count; ei++) {
        if (!seen[extra[ei]]) { seen[extra[ei]] = true; out.push(extra[ei]); }
      }
    }
    return out;
  }

  function buildVocabCheckQuestion(passage, word, distractorJaPool, suffixIdx) {
    var sents = splitPassageSentences(passage.passage);
    var ctxSent = '';
    for (var i = 0; i < sents.length; i++) {
      if (hasPhraseInPassage(sents[i], word.en)) { ctxSent = sents[i]; break; }
    }
    var seedStr = String(passage.id || '') + ':' + String(word.en || '') + ':' + suffixIdx;
    var targetPos = inferJaPos(word.ja);
    var wrongJas = pickContextDistractors752(word.ja, distractorJaPool, 3, seedStr, targetPos);
    var opts = [word.ja, wrongJas[0], wrongJas[1], wrongJas[2]];
    // Deterministic rotation by passage id hash so correct answer isn't always index 0
    var hash = 0;
    for (var h = 0; h < seedStr.length; h++) hash = ((hash * 31) + seedStr.charCodeAt(h)) >>> 0;
    var ansIdx = hash % 4;
    if (ansIdx !== 0) {
      var tmp = opts[0];
      opts[0] = opts[ansIdx];
      opts[ansIdx] = tmp;
    }
    var beforeCue761 = '';
    var afterCue761 = '';
    if (ctxSent && word.en) {
      var mCue761 = ctxSent.match(new RegExp('\\b' + escapeRegex535(word.en) + '\\b', 'i'));
      if (mCue761 && typeof mCue761.index === 'number') {
        var preWords761 = ctxSent.slice(0, mCue761.index).trim().replace(/^[,.;:!?]+|[,.;:!?]+$/g, '').split(/\s+/).filter(Boolean);
        var postWords761 = ctxSent.slice(mCue761.index + mCue761[0].length).trim().replace(/^[,.;:!?]+|[,.;:!?]+$/g, '').split(/\s+/).filter(Boolean);
        beforeCue761 = preWords761.slice(-3).join(' ');
        afterCue761 = postWords761.slice(0, 3).join(' ').replace(/[,.;:!?]+$/, '');
      }
    }
    var judge761 = (beforeCue761 && afterCue761)
      ? ('「' + beforeCue761 + '」から「' + afterCue761 + '」へつながる流れに合うのは「' + word.ja + '」')
      : (afterCue761
        ? ('後ろの「' + afterCue761 + '」と自然に結びつくのは「' + word.ja + '」')
        : (beforeCue761
          ? ('直前の「' + beforeCue761 + '」を受けて自然に続くのは「' + word.ja + '」')
          : ('文全体の流れから「' + word.ja + '」が自然')));
    var DIST_GLOSS767 = {
      '予想した': 'まだ確かめていないことを見込む意味',
      '比較した': '2つ以上を並べて違いを比べる意味',
      '記録した': 'メモやデータとして書き残す意味',
      '説明した': '理由や内容を相手にわかりやすく伝える意味',
      '確認した': 'すでに決まっていることや事実を確かめる意味',
      '紹介した': '人やモノを相手に取り次ぐ意味',
      '記憶した': '頭の中に覚えておく意味',
      '整理した': 'バラバラなものをきれいにまとめ直す意味',
      '練習した': '上達のためにくり返し取り組む意味',
      '見学した': '場所を訪れて様子を見て回る意味',
      '出発した': '目的地へ向けて出かける意味',
      '準備した': '事前に用意を整える意味',
      '挑戦した': '難しいことに挑む意味',
      '調査すること': '詳しく調べること',
      '比較すること': '2つ以上を並べて比べること',
      '準備すること': '事前に用意を整えること',
      '練習すること': '上達のためにくり返すこと',
      '参加すること': '活動や行事に加わること',
      '紹介すること': '人やモノを伝えること',
      '整理すること': 'まとめ直すこと',
      '確認すること': '事実を確かめること',
      '確認する': 'すでに決まっていることを確かめる意味',
      '準備する': '事前に用意を整える意味',
      '比較する': '2つ以上を並べて比べる意味',
      '説明する': '理由や内容を伝える意味',
      '記録する': '書き残す意味',
      '紹介する': '人やモノを伝える意味',
      '参加する': '活動に加わる意味',
      '調査する': '詳しく調べる意味',
      '便利な': '使い勝手がよい様子',
      '必要な': 'なくてはならない様子',
      '大切な': '価値が高く重んじる様子',
      '安全な': '危険がない様子',
      '新しい': 'できて間もない様子',
      '静かな': '音が少なく落ち着いた様子',
      '身近な': '普段の生活に近い様子',
      '有名な': '多くの人に知られている様子'
    };
    var whyOthers = {};
    var wrongSlot761 = 0;
    for (var oi = 0; oi < opts.length; oi++) {
      if (oi !== ansIdx) {
        var optTxt761 = opts[oi];
        var gloss767 = DIST_GLOSS767[optTxt761] || '';
        if (gloss767) {
          var cue767 = (wrongSlot761 === 0 && afterCue761) ? ('後ろの「' + afterCue761 + '」')
            : ((wrongSlot761 === 1 && beforeCue761) ? ('直前の「' + beforeCue761 + '」')
              : ('文脈（' + (afterCue761 || beforeCue761 || word.en) + '）'));
          whyOthers[oi] = '「' + optTxt761 + '」は' + gloss767 + 'で、' + cue767 + 'の内容と合わず、「' + word.ja + '」が自然です。';
        } else if (afterCue761 && wrongSlot761 === 0) {
          whyOthers[oi] = '「' + optTxt761 + '」だと後ろの「' + afterCue761 + '」と意味が結びつかず、「' + word.ja + '」が自然です。';
        } else if (beforeCue761 && wrongSlot761 === 1) {
          whyOthers[oi] = '「' + beforeCue761 + '」の流れに「' + optTxt761 + '」を当てはめると文意が通らず、「' + word.ja + '」が合います。';
        } else {
          whyOthers[oi] = '「' + optTxt761 + '」は「' + word.en + '」の意味とも本文の前後（' + (afterCue761 || beforeCue761 || '文脈') + '）ともズレており、「' + word.ja + '」が正解です。';
        }
        wrongSlot761++;
      }
    }
    var ctxQuoted752 = ctxSent
      ? '\n「' + ctxSent.replace(new RegExp('\\b' + escapeRegex535(word.en) + '\\b', 'i'), function (m) { return '【' + m + '】'; }) + '」'
      : '';
    return {
      id: passage.id + '_p664_vocab_' + suffixIdx,
      q: '【文脈から語句を判断】次の文の流れから「' + word.en + '」はどのような意味で使われていますか？' + ctxQuoted752,
      opts: opts,
      ans: ansIdx,
      exp: '【手がかり】' + (ctxSent ? '（根拠文：' + ctxSent + '）' : '本文の前後') + ' ／ 【判断】' + judge761 + ' → 【形】「' + word.en + '」＝「' + word.ja + '」。',
      whyOthers: whyOthers,
      passageId: passage.id,
      passageTitle: passage.title,
      passage: passage.passage,
      _part: 'reading',
      _p664StepType: 'vocab'
    };
  }

  function getTestedVocabSetForPassage(passage, bridgeApi) {
    var out = {};
    if (!passage || !bridgeApi || typeof bridgeApi.getBridgeWords !== 'function') return out;
    var bw = bridgeApi.getBridgeWords(passage.id) || [];
    var valid = bw.filter(function (w) { return w && w.en && w.ja && hasPhraseInPassage(passage.passage, w.en); });
    var baseLen = Array.isArray(passage.questions) ? passage.questions.length : 0;
    var vocabNeeded = baseLen <= 2 ? 2 : 1;
    var ranked = selectContextVocabWords(passage, valid);
    for (var i = 0; i < vocabNeeded && i < ranked.length; i++) {
      out[String(ranked[i].en || '').trim().toLowerCase()] = true;
    }
    return out;
  }

  function buildSlashCheckQuestion(passage, bridgeWords, bridgeGrammar) {
    var sents = splitPassageSentences(passage.passage);
    var targetSent = sents.length ? sents[Math.min(1, sents.length - 1)] : '';
    var slashText = slashSplitSentence(targetSent);
    var matchedWord = null;
    if (Array.isArray(bridgeWords)) {
      for (var i = 0; i < bridgeWords.length; i++) {
        if (bridgeWords[i] && bridgeWords[i].en && hasPhraseInPassage(targetSent, bridgeWords[i].en)) {
          matchedWord = bridgeWords[i];
          break;
        }
      }
    }
    var correctLabel = matchedWord
      ? ('「' + matchedWord.en + '（' + matchedWord.ja + '）」のまとまりを前から意味取りしながら音読する')
      : (bridgeGrammar && bridgeGrammar.label
        ? ('「' + bridgeGrammar.label + '」のまとまりを前から順番に訳して音読する')
        : 'スラッシュ（/）の区切りごとに前から順番に意味を取りながら音読する');
    var distractors = [
      '文の最後まで読んでから毎回うしろから逆順に訳し直す',
      'わからない語が1つでもあれば本文の残りを読まずに飛ばす',
      'スラッシュを無視して単語だけを1語ずつバラバラに暗記する'
    ];
    var opts = [distractors[0], correctLabel, distractors[1], distractors[2]];
    var whyOthers = {
      0: '後ろから訳すと時間がかかり長文に追いつけません。',
      2: '1語不明でも前後の文脈から推測して進むのが基本。',
      3: '単語をバラバラでなく意味のかたまりで捉えよう。'
    };
    return {
      id: passage.id + '_p664_slash',
      q: '【スラッシュ／音読仕上げ】次の文を前から訳す読み方として最もよいものは？\n' + slashText,
      opts: opts,
      ans: 1,
      exp: 'スラッシュごとに前から音読すると速読力アップ。',
      whyOthers: whyOthers,
      passageId: passage.id,
      passageTitle: passage.title,
      passage: passage.passage,
      _part: 'reading',
      _p664StepType: 'slash'
    };
  }

  /**
   * Build a ~5-question set for strictly ONE passage (#664):
   * - Existing comprehension questions (2-3)
   * - In-passage vocab/construction check (1-2 so total reaches 5)
   * - Slash reading / read-aloud check (1)
   */
  function buildSinglePassageFiveStepQueue(passage, bridgeApi, gradePassages) {
    if (!passage) return [];
    var baseQs = (passage.questions || []).map(function (q) {
      return Object.assign({}, q, {
        passageId: passage.id,
        passageTitle: passage.title,
        passage: passage.passage,
        _part: 'reading'
      });
    });

    var bridgeWords = (bridgeApi && typeof bridgeApi.getBridgeWords === 'function')
      ? (bridgeApi.getBridgeWords(passage.id) || [])
      : [];
    var validWords = bridgeWords.filter(function (w) { return w && w.en && w.ja && hasPhraseInPassage(passage.passage, w.en); });
    var bridgeGrammar = (bridgeApi && typeof bridgeApi.getBridgeGrammar === 'function')
      ? bridgeApi.getBridgeGrammar(passage.id)
      : null;

    // Collect distractor pool from other passages in the same grade
    var distractorJaPool = [];
    if (Array.isArray(gradePassages) && bridgeApi && typeof bridgeApi.getBridgeWords === 'function') {
      for (var p = 0; p < gradePassages.length; p++) {
        var gp = gradePassages[p];
        if (!gp || gp.id === passage.id) continue;
        var bw = bridgeApi.getBridgeWords(gp.id) || [];
        for (var k = 0; k < bw.length; k++) {
          if (bw[k] && bw[k].ja) distractorJaPool.push(bw[k].ja);
        }
      }
    }

    var queue = baseQs.slice();
    // Target ~5 questions: add 1 vocab/construction Q (or 2 if baseQs <= 2) + 1 slash/read-aloud Q
    var vocabNeeded = baseQs.length <= 2 ? 2 : 1;
    var rankedWords = selectContextVocabWords(passage, validWords);
    for (var v = 0; v < vocabNeeded && v < rankedWords.length; v++) {
      queue.push(buildVocabCheckQuestion(passage, rankedWords[v], distractorJaPool, v + 1));
    }
    queue.push(buildSlashCheckQuestion(passage, validWords, bridgeGrammar));
    return queue;
  }

  /**
   * Render interactive Slash Reading toggle + Speed Reading (WPM) timer bar (#657)
   * and 3-step Short Slash 5-sentence warm-up panel (#653).
   */
  function buildReadingFlowPanels(item, passageEl, opts) {
    var el = opts && opts.el;
    if (!item || !item.passage || typeof el !== 'function') return { flowBar: null, slashBar: null };
    var bridgeApi = opts.bridgeApi || global.EIGO_FLOW_READING_VOCAB_BRIDGE;
    var soundAllowed = opts.soundAllowed || function () { return false; };
    var speakNow = opts.speakNow || function () {};
    var kmState = opts.kmState || function () { return {}; };
    var saveData = opts.saveData || function () {};
    var grade = opts.grade || '5';

    var bridgeWords = (bridgeApi && typeof bridgeApi.getBridgeWords === 'function' && item.passageId)
      ? (bridgeApi.getBridgeWords(item.passageId) || [])
      : [];
    var bridgeGrammar = (bridgeApi && typeof bridgeApi.getBridgeGrammar === 'function' && item.passageId)
      ? bridgeApi.getBridgeGrammar(item.passageId)
      : null;
    var passageQuestions = (opts && Array.isArray(opts.passageQuestions)) ? opts.passageQuestions : null;
    var prepDoneMap = (opts && opts.prepDoneMap && typeof opts.prepDoneMap === 'object') ? opts.prepDoneMap : null;
    var shortSents = buildShortSlashSentences(item.passage, bridgeWords, bridgeGrammar, item.passageId, item, passageQuestions);
    var ks = kmState();
    var slashDoneMap = (ks && ks.readingSlashDone) || {};
    var speedBestMap = (ks && ks.readingSpeedBest) || {};
    var preW = !!(ks && ks.kfCleared && item.passageId && ks.kfCleared['bridge_' + item.passageId + '_lv1']);
    var preG = !!(ks && ks.bridgeGrammarDone && item.passageId && ks.bridgeGrammarDone[item.passageId]);
    var preSlash = !!(item.passageId && (slashDoneMap[item.passageId] || (prepDoneMap && prepDoneMap[item.passageId])));

    // 1. Unified Reading Flow Panel (#653/#724/#733/#135): ①〜③ 単語・構文 → ④ 単文スラッシュ（チャンク訳開閉＋進捗保持） → ⑤ 連動長文
    var slashChecksMap = (ks && ks.readingSlashChecks && typeof ks.readingSlashChecks === 'object') ? ks.readingSlashChecks : {};
    var savedChecks733 = (item.passageId && slashChecksMap[item.passageId] && typeof slashChecksMap[item.passageId] === 'object')
      ? slashChecksMap[item.passageId]
      : {};
    var checkedCount = shortSents.reduce(function (acc, _st, i) { return acc + (savedChecks733[i] ? 1 : 0); }, 0);
    var slashStatusEl = el('span', { style: 'font-size:0.74rem;font-weight:800;color:#0369a1;margin-left:6px;' },
      (preSlash || checkedCount >= shortSents.length) ? '✅ ' + shortSents.length + '文完了' : (checkedCount + '/' + shortSents.length + '文')
    );
    var sentRows = shortSents.map(function (st, idx) {
      var done = !!savedChecks733[idx];
      var jaOpen = false;
      var pairs538 = (Array.isArray(st.chunkPairs) && st.chunkPairs.length)
        ? st.chunkPairs
        : buildChunkPairs(st.slash || st.en, bridgeWords, null);
      var chunkJaNodes538 = [];
      var chunkRowKids538 = [
        el('span', { style: 'font-size:0.82rem;font-weight:900;color:#475569;padding-top:2px;' }, (idx + 1) + '.')
      ];
      pairs538.forEach(function (pair, pi) {
        var jaSpan = el('span', {
          class: 'p538-chunk-ja',
          style: 'display:none;font-size:0.72rem;font-weight:700;color:#0369a1;line-height:1.35;margin-top:2px;'
        }, pair.ja || '前から意味をとる');
        chunkJaNodes538.push(jaSpan);
        chunkRowKids538.push(
          el('span', {
            class: 'p538-chunk-pair',
            style: 'display:inline-flex;flex-direction:column;align-items:flex-start;padding:2px 6px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;'
          },
            el('span', { class: 'p538-chunk-en', style: 'font-size:0.83rem;font-weight:800;color:#0f172a;line-height:1.4;' }, pair.en),
            jaSpan
          )
        );
        if (pi < pairs538.length - 1) {
          chunkRowKids538.push(el('span', { class: 'p538-chunk-sep', style: 'font-size:0.82rem;font-weight:900;color:#0284c7;padding-top:2px;' }, '/'));
        }
      });
      var chunkRowEl538 = el('div', {
        class: 'p538-chunk-ruby-row',
        style: 'display:flex;flex-wrap:wrap;align-items:flex-start;gap:4px;'
      }, ...chunkRowKids538);
      var sentJaBoxTxt538 = st.sentJa
        ? ('文訳：' + st.sentJa)
        : (st.chunkJa || '前からかたまりごとに意味をつなげて訳そう');
      var chunkJaEl = el('div', {
        class: 'p724-chunk-ja-box',
        style: 'display:none;margin-top:5px;padding:5px 8px;border-radius:7px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.76rem;color:#1e293b;line-height:1.5;'
      }, sentJaBoxTxt538);
      var btnJa = el('button', {
        type: 'button',
        class: 'btn xs soft p724-chunk-ja-btn',
        style: 'min-height:44px;padding:6px 12px;font-weight:800;',
        onclick: function () {
          jaOpen = !jaOpen;
          chunkJaNodes538.forEach(function (jn) { if (jn && jn.style) jn.style.display = jaOpen ? 'inline' : 'none'; });
          chunkJaEl.style.display = jaOpen ? 'block' : 'none';
          btnJa.textContent = jaOpen ? '🙈 チャンク訳を隠す' : '👀 チャンク訳を見る';
        }
      }, '👀 チャンク訳を見る');
      var syncSlashCheckState = function () {
        btnCheck.textContent = done ? '✅ 前から訳せた' : '✔ 前から訳せた';
        btnCheck.disabled = done;
        if (btnUndo && btnUndo.style) btnUndo.style.display = done ? 'inline-flex' : 'none';
        if (item.passageId) {
          var ksNow = kmState();
          if (ksNow && typeof ksNow === 'object') {
            if (!ksNow.readingSlashChecks || typeof ksNow.readingSlashChecks !== 'object') ksNow.readingSlashChecks = {};
            if (!ksNow.readingSlashChecks[item.passageId] || typeof ksNow.readingSlashChecks[item.passageId] !== 'object') ksNow.readingSlashChecks[item.passageId] = {};
            if (done) ksNow.readingSlashChecks[item.passageId][idx] = true;
            else delete ksNow.readingSlashChecks[item.passageId][idx];
            if (!global.__EIGO_FLOW_READONLY__) {
              if (!ksNow.readingSlashDone || typeof ksNow.readingSlashDone !== 'object') ksNow.readingSlashDone = {};
              if (checkedCount >= shortSents.length) ksNow.readingSlashDone[item.passageId] = true;
              else delete ksNow.readingSlashDone[item.passageId];
              try { saveData(); } catch (_) {}
            }
          }
        }
        slashStatusEl.textContent = checkedCount >= shortSents.length
          ? '✅ ' + shortSents.length + '文完了！長文へ進もう'
          : (checkedCount + '/' + shortSents.length + '文');
      };
      var btnCheck = el('button', {
        type: 'button',
        class: 'btn xs soft p553-slash-check-btn',
        disabled: done,
        style: 'min-height:44px;padding:6px 12px;font-weight:800;',
        onclick: function () {
          if (done) return;
          done = true;
          checkedCount += 1;
          syncSlashCheckState();
        }
      }, done ? '✅ 前から訳せた' : '✔ 前から訳せた');
      var btnUndo = el('button', {
        type: 'button',
        class: 'btn xs soft p553-slash-undo-btn',
        style: 'min-height:44px;padding:6px 12px;font-weight:800;display:' + (done ? 'inline-flex' : 'none') + ';',
        onclick: function () {
          if (!done) return;
          done = false;
          checkedCount = Math.max(0, checkedCount - 1);
          syncSlashCheckState();
        }
      }, '↩ 取り消す');
      var btnSpk = soundAllowed()
        ? el('button', {
            type: 'button', class: 'btn xs', style: 'min-height:44px;min-width:44px;padding:6px 10px;',
            onclick: function () { speakNow(st.en); }
          }, '🔊')
        : null;
      return el('div', {
        class: 'p653-short-slash-row',
        style: 'padding:6px 8px;border-radius:8px;background:#fff;border:1px solid #bae6fd;margin-top:6px;'
      },
        chunkRowEl538,
        st.focusEn ? el('div', { style: 'font-size:0.74rem;color:#0369a1;margin-top:2px;font-weight:700;' }, st.hideFocusMeaning ? ('🔑 ' + st.focusEn + '（意味は本文を読んで答えよう）') : ('🔑 ' + st.focusEn + (st.focusJa ? '：' + st.focusJa : '') + '（下の長文に再登場）')) : null,
        chunkJaEl,
        el('div', { style: 'display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;' }, btnSpk, btnJa, btnCheck, btnUndo)
      );
    });

    var preBoth596 = !!(preW && preG);
    var preAny596 = !!(preW || preG);
    var preColor596 = preBoth596 ? '#15803d' : (preAny596 ? '#b45309' : '#475569');
    var preLabel596 = preBoth596
      ? '✅ 単語・構文'
      : '①〜③ 単語' + (preW ? '✅' : '未') + '・構文' + (preG ? '✅' : '未');

    var flowBar = el('details', {
      id: 'p653ShortSlashPanel',
      open: !preSlash,
      style: 'margin-bottom:8px;padding:7px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #7dd3fc;font-size:0.78rem;'
    },
      el('summary', { style: 'cursor:pointer;font-weight:900;color:#0c4a6e;min-height:44px;display:flex;align-items:center;flex-wrap:wrap;gap:4px;' },
        '🧭 長文までの流れ：',
        el('span', { class: 'p596-prestudy-step-status', style: 'color:' + preColor596 + ';' }, preLabel596),
        ' → ',
        el('span', { style: 'color:#0284c7;' }, '④ 単文スラッシュ(' + shortSents.length + '文)'),
        ' → ',
        el('span', { style: 'color:#7c3aed;' }, '⑤ 長文1本・今回' + ((opts && Number(opts.queueLen) > 0) ? Number(opts.queueLen) : 5) + '問'),
        slashStatusEl
      ),
      el('div', { style: 'margin-top:4px;font-size:0.74rem;color:#334155;' }, 'チャンク訳を確認→「前から訳せた」で次へ。'),
      el('div', { class: 'p496-slash-purpose-note', style: 'margin-top:3px;font-size:0.72rem;font-weight:700;color:#0369a1;' }, '💡 工程④→⑤：区切り読みで長文も速く読めます。'),
      el('div', null, ...sentRows),
      el('button', {
        type: 'button',
        class: 'btn sm primary p527-prep-done-btn',
        style: 'width:100%;margin-top:8px;min-height:44px;font-weight:900;',
        onclick: function () {
          if (item.passageId) {
            if (prepDoneMap) prepDoneMap[item.passageId] = true;
            var ksDone = kmState();
            if (ksDone && typeof ksDone === 'object' && !global.__EIGO_FLOW_READONLY__) {
              if (!ksDone.readingSlashDone || typeof ksDone.readingSlashDone !== 'object') ksDone.readingSlashDone = {};
              ksDone.readingSlashDone[item.passageId] = true;
              try { saveData(); } catch (_) {}
            }
          }
          flowBar.open = false;
          if (opts && typeof opts.onPrepToggle === 'function') opts.onPrepToggle(false);
          var scrollToPassageTop742 = function () {
            try {
              var stageEl = (typeof document !== 'undefined' && typeof document.getElementById === 'function') ? document.getElementById('ekStageWrap') : null;
              var splitEl = (passageEl && typeof passageEl.closest === 'function') ? passageEl.closest('.ek-split') : null;
              var topEl = (splitEl && splitEl.firstElementChild) || (passageEl && passageEl.parentNode) || passageEl;
              var clearance746 = 76;
              if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
                var hdrs746 = document.querySelectorAll('#p478ReadonlyBanner, .hdr, #ekStickyHdr, header');
                for (var hi = 0; hi < hdrs746.length; hi++) {
                  var hNode = hdrs746[hi];
                  if (!hNode || hNode.hidden || typeof hNode.getBoundingClientRect !== 'function') continue;
                  var rect746 = hNode.getBoundingClientRect();
                  if (rect746 && rect746.height > 0 && rect746.bottom > 0 && rect746.bottom < 260) {
                    clearance746 = Math.max(clearance746, Math.ceil(rect746.bottom) + 12);
                  }
                }
              }
              if (topEl && topEl.style) topEl.style.scrollMarginTop = clearance746 + 'px';
              if (topEl && typeof topEl.scrollIntoView === 'function') {
                topEl.scrollIntoView({ behavior: 'auto', block: 'start' });
              }
              if (stageEl && typeof stageEl.scrollTop === 'number') stageEl.scrollTop = 0;
              if (typeof document !== 'undefined') {
                if (document.documentElement && typeof document.documentElement.scrollTop === 'number') document.documentElement.scrollTop = 0;
                if (document.body && typeof document.body.scrollTop === 'number') document.body.scrollTop = 0;
              }
              if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
            } catch (_) {}
          };
          scrollToPassageTop742();
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(scrollToPassageTop742);
          if (typeof setTimeout === 'function') setTimeout(scrollToPassageTop742, 50);
        }
      }, '📖 予習を終えて本文・設問へ進む →')
    );
    if (flowBar && typeof flowBar.addEventListener === 'function') {
      flowBar.addEventListener('toggle', function () {
        if (opts && typeof opts.onPrepToggle === 'function') opts.onPrepToggle(!!flowBar.open);
      });
    }

    // 2. Slash Display Toggle & Speed Reading (WPM) Bar (#657 / Phase 656 persist across same-passage questions)
    var slashStateMap656 = (global && (global._p656SlashState = global._p656SlashState || {})) || {};
    var slashKey656 = (item && item.passageId) ? String(item.passageId) : '';
    var slashOn = Boolean(slashKey656 && slashStateMap656[slashKey656]);
    var speedStartTs = 0;
    var bestWpm = (item.passageId && speedBestMap[item.passageId]) ? Number(speedBestMap[item.passageId]) : 0;
    var targetWpm = getTargetWpm(grade);
    var totalWords724 = countEnglishWords(item.passage);
    var speedStatus = el('span', {
      id: 'p657SpeedResult',
      style: 'font-size:0.76rem;font-weight:800;color:#0f766e;'
    }, bestWpm > 0 ? ('🏆 ベスト ' + bestWpm + ' WPM（' + totalWords724 + '語・目標' + targetWpm + '）') : (totalWords724 + '語・目標 ' + targetWpm + ' WPM'));

    var renderPassageLines651 = function (targetEl, text, isSlash) {
      if (!targetEl) return;
      var normalized = String(text || '').replace(/\r\n?/g, '\n');
      if (isSlash && typeof targetEl.replaceChildren === 'function' && typeof document !== 'undefined' && document && typeof document.createTextNode === 'function') {
        var lines = normalized.split('\n');
        var nodes = [];
        for (var li = 0; li < lines.length; li++) {
          if (li > 0) nodes.push(document.createTextNode('\n'));
          var lineStr = lines[li];
          if (lineStr) {
            nodes.push(el('div', { class: 'p651-slash-line', style: 'display:block;margin:0;' }, lineStr));
          } else {
            nodes.push(el('div', { class: 'p651-slash-line p651-slash-blank', 'aria-hidden': 'true', style: 'display:block;height:0.6em;' }));
          }
        }
        if (targetEl.style) targetEl.style.whiteSpace = 'normal';
        targetEl.replaceChildren.apply(targetEl, nodes);
        return;
      }
      if (targetEl.style) targetEl.style.whiteSpace = 'pre-line';
      targetEl.textContent = normalized;
    };

    var btnSlash = el('button', {
      id: 'p657SlashToggleBtn',
      type: 'button',
      class: 'btn xs soft',
      style: 'min-height:44px;font-weight:800;',
      onclick: function () {
        slashOn = !slashOn;
        if (slashKey656) slashStateMap656[slashKey656] = slashOn;
        btnSlash.textContent = slashOn ? '📄 通常表示に戻す' : '／ スラッシュ表示';
        if (passageEl) {
          passageEl.dataset.slashMode = slashOn ? '1' : '0';
          var evT662 = passageEl.dataset && passageEl.dataset.p662EvTarget;
          if (evT662) {
            highlightEvidenceInPassage(passageEl, item.passage, evT662);
          } else {
            renderPassageLines651(passageEl, slashOn ? slashSplitPassage(item.passage) : item.passage, slashOn);
          }
        }
      }
    }, slashOn ? '📄 通常表示に戻す' : '／ スラッシュ表示');

    if (slashOn && passageEl) {
      renderPassageLines651(passageEl, slashSplitPassage(item.passage), true);
      passageEl.dataset.slashMode = '1';
    }

    var btnSpeed = el('button', {
      id: 'p657SpeedBtn',
      type: 'button',
      class: 'btn xs soft',
      style: 'min-height:44px;font-weight:800;background:#ecfdf5;border-color:#6ee7b7;color:#065f46;',
      onclick: function () {
        if (!speedStartTs) {
          speedStartTs = Date.now();
          btnSpeed.textContent = '🏁 読み終わり（計測停止）';
          speedStatus.textContent = '⏱️ 計測中… 前からどんどん読もう！';
          return;
        }
        var res = computeWpm(item.passage, Date.now() - speedStartTs);
        speedStartTs = 0;
        btnSpeed.textContent = '⏱️ もう1回速読';
        var beat = res.wpm >= targetWpm ? '🎉 目標達成！' : 'あと少し！';
        speedStatus.textContent = '⏱️ ' + res.seconds + '秒 / ' + res.wpm + ' WPM（' + res.words + '語・' + beat + '）';
        if (item.passageId) {
          var ksS = kmState();
          if (!ksS.readingSpeedBest || typeof ksS.readingSpeedBest !== 'object') ksS.readingSpeedBest = {};
          if (!ksS.readingSpeedBest[item.passageId] || res.wpm > ksS.readingSpeedBest[item.passageId]) {
            ksS.readingSpeedBest[item.passageId] = res.wpm;
            try { saveData(); } catch (_) {}
          }
        }
      }
    }, '⏱️ 速読スタート');

    var slashBar = el('div', {
      id: 'p657SlashSpeedBar',
      style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;'
    }, btnSlash, btnSpeed, speedStatus);

    var setSpeedVisible = function (show) {
      var hide = !show;
      if (btnSpeed) btnSpeed.hidden = hide;
      if (speedStatus) speedStatus.hidden = hide;
    };

    return { flowBar: flowBar, slashBar: slashBar, speedBtn: btnSpeed, speedStatus: speedStatus, setSpeedVisible: setSpeedVisible };
  }

  // Phase 662: Highlight evidence sentence while preserving active slash display mode & line boundaries
  function highlightEvidenceInPassage(passageEl, passageText, targetSentence) {
    if (!passageEl || !passageText || !targetSentence) return false;
    var esc = function (s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    };
    if (passageEl.dataset) passageEl.dataset.p662EvTarget = String(targetSentence);
    var isSlash = Boolean(passageEl.dataset && passageEl.dataset.slashMode === '1');
    if (!isSlash) {
      var safeFull = esc(passageText);
      var safeTarget = esc(targetSentence);
      if (passageEl.style) passageEl.style.whiteSpace = 'pre-line';
      passageEl.innerHTML = safeFull.replace(safeTarget, '<span class="p37-ev-mark">🔍 ' + safeTarget + '</span>');
      return true;
    }
    var slashedFull = slashSplitPassage(passageText).replace(/\r\n?/g, '\n');
    var slashedTarget = slashSplitSentence(targetSentence).trim();
    var lines = slashedFull.split('\n');
    var htmlParts = [];
    var matched = false;
    var normWords = function (s) {
      return String(s || '').toLowerCase().replace(/\s*\/\s*/g, ' ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    };
    var targetNorm = normWords(targetSentence);
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (!ln) {
        htmlParts.push('<div class="p651-slash-line p651-slash-blank" aria-hidden="true" style="display:block;height:0.6em;"></div>');
        continue;
      }
      var safeLn = esc(ln);
      if (!matched && slashedTarget && ln.indexOf(slashedTarget) !== -1) {
        var safeSlashedTarget = esc(slashedTarget);
        safeLn = safeLn.replace(safeSlashedTarget, '<span class="p37-ev-mark">🔍 ' + safeSlashedTarget + '</span>');
        matched = true;
      } else if (!matched && targetNorm && normWords(ln).indexOf(targetNorm) !== -1) {
        safeLn = '<span class="p37-ev-mark">🔍 ' + safeLn + '</span>';
        matched = true;
      }
      htmlParts.push('<div class="p651-slash-line" style="display:block;margin:0;">' + safeLn + '</div>');
    }
    if (passageEl.style) passageEl.style.whiteSpace = 'normal';
    passageEl.innerHTML = htmlParts.join('\n');
    return matched;
  }

  global.EigoFlowReadingSlashFlow = {
    splitPassageSentences: splitPassageSentences,
    alignPassageJaMap: alignPassageJaMap,
    slashSplitSentence: slashSplitSentence,
    slashSplitPassage: slashSplitPassage,
    countEnglishWords: countEnglishWords,
    computeWpm: computeWpm,
    getTargetWpm: getTargetWpm,
    hasPhraseInPassage: hasPhraseInPassage,
    collectSpoilerTokens: collectSpoilerTokens535,
    collectTestedVocab: collectTestedVocab535,
    getTestedVocabSetForPassage: getTestedVocabSetForPassage,
    maskSpoilerInText: maskSpoilerInText535,
    buildShortSlashSentences: buildShortSlashSentences,
    buildChunkPairs: buildChunkPairs,
    buildSinglePassageFiveStepQueue: buildSinglePassageFiveStepQueue,
    buildReadingFlowPanels: buildReadingFlowPanels,
    highlightEvidenceInPassage: highlightEvidenceInPassage
  };
})(typeof window !== 'undefined' ? window : globalThis);
