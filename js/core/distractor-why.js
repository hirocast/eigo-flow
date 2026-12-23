// User-request fix: say why the other choices do not fit, briefly.
// The one-line explanation (exp) only justified the correct answer, so a
// learner could not tell why e.g. "every" was wrong in
// "She has been to London ( ) times." (several). Question data carries no
// per-distractor notes (measured 0 across the data packs), so this plugin
// adds short, fact-only usage notes for frequent closed-class distractors
// (quantifiers, prepositions, question words, conjunctions, auxiliaries).
// Unknown choices get no note at all -- never a meaningless template.
// Front stays simple: at most three short lines, grouped by shared reason;
// on a wrong answer the chosen choice comes first.
(function (global) {
  'use strict';

  // word -> [groupKey, short factual usage note]
  var DISTRACTOR_NOTES = {
    // quantifiers: countable / uncountable / singular is the whole point
    much: ['much', '名詞の前では不可算用（How much・比較級も）'],
    little: ['uncountable', '数えられない名詞用'],
    many: ['plural', '複数名詞用'],
    few: ['plural', '複数名詞用'],
    several: ['plural', '複数名詞用'],
    every: ['every', '単数名詞の前（every time）'],
    each: ['each', '単数名詞の前（each day）'],
    some: ['some', '肯定文の「いくらか」'],
    any: ['any', '疑問・否定の「いくらか」／肯定の「どれでも」'],
    all: ['all', '全体・全部を表す'],
    both: ['both', '2つとも、の意味'],
    either: ['either', 'どちらか一方'],
    neither: ['neither', 'どちらも〜ない'],
    none: ['none', '1つも〜ない'],
    another: ['another', 'もう1つの・別の（単数）'],
    other: ['other', 'ほかの（複数名詞の前。the等があれば単数可）'],
    others: ['others', 'ほかの人・もの（代名詞）'],
    more: ['more', '比較級（thanとセット）'],
    most: ['most', '最上級（theとセット）'],
    less: ['less', '〜ほど…でない（形容詞・副詞・不可算の比較）'],
    least: ['least', '最も…でない（形容詞・副詞・不可算の最上級）'],
    // prepositions
    at: ['at', '時刻やピンポイントの場所'],
    on: ['on', '曜日・日付・表面'],
    in: ['in', '月・季節・広い空間の中'],
    to: ['to', '方向・到達点（〜へ）／to＋動詞の原形'],
    for: ['for', '期間の長さ・〜のために'],
    of: ['of', '〜の（所属・部分）'],
    by: ['by', '手段・〜によって・期限'],
    with: ['with', '〜と一緒に・道具'],
    from: ['from', '出発点（〜から）'],
    about: ['about', '〜について・およそ'],
    into: ['into', '中へ入る動き'],
    over: ['over', '〜の上に・超えて'],
    under: ['under', '〜の下に'],
    before: ['before', '〜の前に（時・場所）'],
    after: ['after', '〜の後に'],
    during: ['during', '〜の間（特定の期間）'],
    through: ['through', '〜を通り抜けて'],
    between: ['between', '2つの間'],
    among: ['among', '3つ以上の間'],
    against: ['against', '〜に反対して・もたれて'],
    without: ['without', '〜なしで'],
    since: ['since', '〜以来（過去の時点から）'],
    until: ['until', '〜までずっと'],
    // question words (default to basic interrogative meanings; relative-clause terms only when exp explicitly uses them, #563)
    who: ['who', 'だれ（人）'],
    whose: ['whose', 'だれの〜（持ち主）'],
    where: ['where', 'どこ（場所）'],
    when: ['when', 'いつ（時）'],
    which: ['which', 'どれ・どちら（選択）'],
    what: ['what', '何'],
    why: ['why', 'なぜ（理由）'],
    how: ['how', 'どのように・どれくらい'],
    // conjunctions
    because: ['because', '理由（〜だから）'],
    though: ['though', '譲歩（〜だけれども）'],
    although: ['although', '譲歩（〜だけれども）'],
    if: ['if', '条件（もし〜なら）'],
    while: ['while', '〜している間・一方で'],
    so: ['so', '結果（だから）／so＋形容詞＋that'],
    but: ['but', '逆接（しかし）'],
    and: ['and', '並列（そして・〜と）'],
    or: ['or', '選択（または）'],
    that: ['that', '節をつなぐ・あの'],
    than: ['than', '比較の相手（〜より）'],
    as: ['as', '〜として・同じくらい'],
    unless: ['unless', '〜でない限り'],
    // auxiliaries / modals: subject and tense agreement is the point
    am: ['be1', '主語Iのbe動詞（現在）'],
    is: ['be3', '主語が3人称単数（現在）'],
    are: ['bepl', '主語がyou・複数（現在）'],
    was: ['be3past', '主語がI・3人称単数（過去）'],
    were: ['beplpast', '主語がyou・複数（過去）'],
    do: ['do', '一般動詞の疑問・否定（主語が複数など）'],
    does: ['does', '一般動詞の疑問・否定（主語が3人称単数）'],
    did: ['did', '一般動詞の疑問・否定（過去）'],
    have: ['have', '現在形（I・you・複数の主語）'],
    has: ['has', '現在形（he・she・単数の主語）'],
    had: ['had', '過去形（過去の出来事）'],
    will: ['will', '未来（〜するつもり・だろう）'],
    would: ['would', '仮定・丁寧な依頼'],
    can: ['can', '可能（〜できる）'],
    could: ['could', '過去の可能・丁寧な依頼'],
    must: ['must', '義務（〜しなければならない）'],
    should: ['should', '助言（〜すべき）'],
    may: ['may', '許可・推量（〜かもしれない）'],
    might: ['might', '弱い推量（〜かもしれない）'],
    // frequency / aspect adverbs
    always: ['always', 'いつも（100%）'],
    usually: ['usually', 'ふだんは'],
    often: ['often', 'よく・しばしば'],
    sometimes: ['sometimes', 'ときどき'],
    never: ['never', '決して〜ない'],
    already: ['already', 'すでに（肯定文）'],
    yet: ['yet', '否定文：まだ／疑問文：もう'],
    still: ['still', 'まだ〜している'],
    just: ['just', 'ちょうど・今しがた'],
    ever: ['ever', '今までに（疑問文・最上級）']
  };

  function normalizeChoice(text) {
    return String(text || '').replace(/^\d+\.\s*/, '').trim();
  }

  // Grade 5/4 or sentence-initial WH questions must never leak 3rd-grade relative pronouns/adverbs (#551)
  var BASIC_WH_NOTES = {
    who: ['who', 'だれ（人）'],
    where: ['where', 'どこ（場所）'],
    when: ['when', 'いつ（時）'],
    which: ['which', 'どれ・どちら（選択）']
  };

  function isBasicWhContext(opts) {
    var o = opts || {};
    var g = String(o.grade || '').trim();
    if (g === '5' || g === '4') return true;
    var q = String(o.questionText || '').trim();
    if (q && /^(?:[AB]:\s*)?(?:\(\s*\)|_{2,})\s+/.test(q)) return true;
    return false;
  }

  var activeWhCtx551 = null;

  function distractorNote(choice, opts) {
    var key = normalizeChoice(choice).toLowerCase();
    if (isBasicWhContext(opts || activeWhCtx551) && BASIC_WH_NOTES[key]) {
      var b = BASIC_WH_NOTES[key];
      return { word: normalizeChoice(choice), group: b[0], note: b[1] };
    }
    var entry = DISTRACTOR_NOTES[key];
    if (!entry) return null;
    return { word: normalizeChoice(choice), group: entry[0], note: entry[1] };
  }

  // Dynamic verb-form elimination notes when choices are verb inflections (e.g., read/reads/reading/to reading) (#551)
  function verbFormNote(choice, correct) {
    var c = normalizeChoice(choice).toLowerCase();
    var ans = normalizeChoice(correct).toLowerCase();
    if (!c || !ans) return null;
    if (/^to\s+[a-z]+ing$/.test(c)) {
      return { word: normalizeChoice(choice), group: 'to_ing', note: 'to の後ろは動詞の原形にする（to＋-ing は不可）' };
    }
    if (/^[a-z]{3,}ing$/.test(ans)) {
      var stem = ans.replace(/ing$/, '');
      if (c === stem || c === stem + 'e' || c === stem + 's' || c === stem + 'es') {
        return { word: normalizeChoice(choice), group: 'bare_vs_ing', note: '動詞の原形・s形（前の is / like などに合わせるには -ing 形にする）' };
      }
      if (c === ans) {
        return { word: normalizeChoice(choice), group: 'ing_ans', note: '動詞の -ing 形（「〜すること／〜している」を表す）' };
      }
      if (c === 'wrote' && ans === 'writing') {
        return { word: normalizeChoice(choice), group: 'past_vs_ing', note: 'write の過去形（now などの「今」を表す語や is がある文では使わない）' };
      }
    }
    // Phase 721: General verb-inflection contrast (to+V / -ing / -s / -ed / bare) when choice & correct share a stem
    var toM = c.match(/^to\s+([a-z]{2,})$/);
    if (toM && (ans === toM[1] || ans.indexOf(toM[1]) === 0 || toM[1].indexOf(ans.replace(/(?:s|es|ed|ing)$/, '')) === 0)) {
      return { word: normalizeChoice(choice), group: 'to_inf_' + toM[1], note: 'to不定詞の形（この空欄では形が合わない）' };
    }
    var baseAns = ans.replace(/^to\s+/, '').replace(/(?:ies|es|s|ied|ed|ing)$/, '');
    var baseC = c.replace(/^to\s+/, '').replace(/(?:ies|es|s|ied|ed|ing)$/, '');
    if (baseAns.length >= 3 && baseC === baseAns && c !== ans) {
      if (/ing$/.test(c)) return { word: normalizeChoice(choice), group: 'v_ing_' + baseC, note: '動詞の -ing 形（進行形・動名詞の場ではないため形が合わない）' };
      if (/(?:s|es)$/.test(c)) return { word: normalizeChoice(choice), group: 'v_s_' + baseC, note: '三単現の -s 形（主語や前の助動詞と形が合わない）' };
      if (/(?:ed|d)$/.test(c)) return { word: normalizeChoice(choice), group: 'v_ed_' + baseC, note: '過去形（この文の時制・形と合わない）' };
      return { word: normalizeChoice(choice), group: 'v_bare_' + baseC, note: '動詞の原形（この文の主語・時制と形が合わない）' };
    }
    return null;
  }

  var _p721VocabGlossCache = null;
  var _P721_CORE_GLOSS = {
    name: '名前', day: '日・曜日', time: '時間', year: '年', week: '週', month: '月',
    hour: '時間（1時間）', book: '本', pen: 'ペン', bag: 'かばん', desk: '机', chair: 'いす',
    room: '部屋', house: '家', home: '家', school: '学校', class: '授業・クラス',
    old: '古い・〜歳の', tall: '背が高い', long: '長い', big: '大きい', small: '小さい',
    new: '新しい', good: 'よい', bad: '悪い', hot: '暑い・熱い', cold: '寒い・冷たい',
    warm: '暖かい', cool: '涼しい', sunny: '晴れの', rainy: '雨の', cloudy: 'くもりの',
    snowy: '雪の', happy: 'うれしい', sad: '悲しい', busy: '忙しい', free: 'ひまな・無料の'
  };

  function lookupVocabGloss721(word) {
    if (!_p721VocabGlossCache) {
      _p721VocabGlossCache = Object.assign({}, _P721_CORE_GLOSS);
      try {
        var cl = global.EIGO_FLOW_CORE_LOGIC;
        if (cl && Array.isArray(cl.WORD_EPISODES)) {
          for (var i = 0; i < cl.WORD_EPISODES.length; i++) {
            var ep = cl.WORD_EPISODES[i];
            if (ep && ep.w && ep.ja) {
              var k = String(ep.w).trim().toLowerCase();
              if (k && !_p721VocabGlossCache[k]) _p721VocabGlossCache[k] = String(ep.ja).trim();
            }
          }
        }
        var vb = global.EIGO_FLOW_VOCAB_BANKS;
        if (vb && typeof vb === 'object') {
          ['EIKEN5_FULL_VOCAB', 'EIKEN4_FULL_VOCAB', 'EIKEN3_FULL_VOCAB'].forEach(function (bk) {
            var bank = vb[bk];
            if (!bank || typeof bank !== 'object') return;
            Object.keys(bank).forEach(function (cat) {
              var arr = bank[cat];
              if (!Array.isArray(arr)) return;
              for (var j = 0; j < arr.length; j++) {
                var row = arr[j];
                if (Array.isArray(row) && row[0] && row[1]) {
                  var wk = String(row[0]).trim().toLowerCase();
                  if (wk && !_p721VocabGlossCache[wk]) _p721VocabGlossCache[wk] = String(row[1]).trim();
                } else if (row && row.en && row.ja) {
                  var wk2 = String(row.en).trim().toLowerCase();
                  if (wk2 && !_p721VocabGlossCache[wk2]) _p721VocabGlossCache[wk2] = String(row.ja).trim();
                }
              }
            });
          });
        }
      } catch (_) {}
    }
    var lw = String(word || '').trim().toLowerCase().replace(/[.!?]+$/, '');
    if (!lw) return '';
    if (_p721VocabGlossCache[lw]) return _p721VocabGlossCache[lw];
    if (lw.endsWith('ies') && lw.length > 4 && _p721VocabGlossCache[lw.slice(0, -3) + 'y']) return _p721VocabGlossCache[lw.slice(0, -3) + 'y'];
    if (lw.endsWith('es') && lw.length > 4 && _p721VocabGlossCache[lw.slice(0, -2)]) return _p721VocabGlossCache[lw.slice(0, -2)];
    if (lw.endsWith('s') && lw.length > 3 && _p721VocabGlossCache[lw.slice(0, -1)]) return _p721VocabGlossCache[lw.slice(0, -1)];
    if (lw.endsWith('ed') && lw.length > 4) {
      if (_p721VocabGlossCache[lw.slice(0, -2)]) return _p721VocabGlossCache[lw.slice(0, -2)];
      if (_p721VocabGlossCache[lw.slice(0, -1)]) return _p721VocabGlossCache[lw.slice(0, -1)];
    }
    if (lw.endsWith('ing') && lw.length > 5) {
      if (_p721VocabGlossCache[lw.slice(0, -3)]) return _p721VocabGlossCache[lw.slice(0, -3)];
      if (_p721VocabGlossCache[lw.slice(0, -3) + 'e']) return _p721VocabGlossCache[lw.slice(0, -3) + 'e'];
    }
    return '';
  }

  function vocabMeaningNote(choice, correct) {
    var norm = normalizeChoice(choice);
    if (!norm || /\s/.test(norm.replace(/^(?:a|an|the)\s+/i, ''))) return null;
    var lookupTarget = norm.replace(/^(?:a|an|the)\s+/i, '');
    var ja = lookupVocabGloss721(lookupTarget);
    if (!ja) return null;
    var corrNorm = normalizeChoice(correct);
    var corrLookup = corrNorm ? corrNorm.replace(/^(?:a|an|the)\s+/i, '') : '';
    var corrJa = (corrLookup && !/\s/.test(corrLookup)) ? lookupVocabGloss721(corrLookup) : '';
    var note = corrJa
      ? ('「' + ja + '」という意味。ここは「' + corrJa + '（' + corrNorm + '）」が合う')
      : ('「' + ja + '」という意味で、この文の手がかりと合わない');
    return {
      word: norm,
      group: 'vocab_' + norm.toLowerCase(),
      note: note
    };
  }

  // Build at most maxLines short lines. Chosen (wrong) choice first;
  // distractors sharing a reason are grouped ("much / little：...").
  function buildDistractorWhyLines(opts) {
    var o = opts || {};
    var choices = (o.choices || []).map(normalizeChoice).filter(Boolean);
    var correct = normalizeChoice(o.correct);
    var chosen = normalizeChoice(o.chosen);
    var maxLines = typeof o.maxLines === 'number' ? o.maxLines : 3;
    var alreadyExplained = {};
    (o.alreadyExplained || []).forEach(function (w) {
      alreadyExplained[normalizeChoice(w).toLowerCase()] = true;
    });
    var ordered = choices.filter(function (c) {
      return c.toLowerCase() !== correct.toLowerCase();
    });
    ordered.sort(function (a, b) {
      var aFirst = chosen && a.toLowerCase() === chosen.toLowerCase() ? 0 : 1;
      var bFirst = chosen && b.toLowerCase() === chosen.toLowerCase() ? 0 : 1;
      return aFirst - bFirst;
    });
    var groups = [];
    var byGroup = {};
    ordered.forEach(function (choice) {
      if (alreadyExplained[choice.toLowerCase()]) return;
      var found = distractorNote(choice, o) || verbFormNote(choice, correct) || vocabMeaningNote(choice, correct);
      if (!found) return;
      if (!byGroup[found.group]) {
        byGroup[found.group] = { words: [], note: found.note };
        groups.push(byGroup[found.group]);
      }
      byGroup[found.group].words.push(found.word);
    });
    return groups.slice(0, maxLines).map(function (g) {
      return '✕ ' + g.words.join(' / ') + '：' + g.note;
    });
  }

  function readChoices() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return null;
    var nodes = document.querySelectorAll('#ekPlayBody .ek-choice');
    if (!nodes || nodes.length === 0) nodes = document.querySelectorAll('.ek-choice');
    if (!nodes || nodes.length < 2) return null;
    var choices = [];
    var correct = '';
    var chosen = '';
    Array.prototype.forEach.call(nodes, function (node) {
      var text = normalizeChoice(node.textContent);
      if (!text) return;
      choices.push(text);
      var cls = String(node.className || '');
      if (/(^|\s)ok(\s|$)/.test(cls)) {
        correct = text;
        if (!chosen) chosen = text;
      }
      if (/(^|\s)ng(\s|$)/.test(cls)) chosen = text;
    });
    if (!correct || choices.length < 2) return null;
    return { choices: choices, correct: correct, chosen: chosen };
  }

  function collectVisibleExplainText723(box) {
    if (!box) return '';
    if (!box.children || box.children.length === 0) return String(box.textContent || '');
    var out = [];
    var walk = function (node) {
      if (!node || node.hidden) return;
      var cls = String(node.className || '');
      if (cls.indexOf('distractor-why-line') !== -1) return;
      var tag = String(node.tagName || '').toUpperCase();
      if (tag === 'DETAILS' && !node.open) return;
      if (cls.indexOf('p141-explain-more') !== -1 && !node.open) return;
      if (!node.children || node.children.length === 0) {
        var t = String(node.textContent || '').trim();
        if (t) out.push(t);
        return;
      }
      for (var i = 0; i < node.children.length; i++) walk(node.children[i]);
    };
    for (var k = 0; k < box.children.length; k++) walk(box.children[k]);
    return out.join('\n');
  }

  function refineDistractorWhy() {
    if (typeof document === 'undefined') return false;
    var box = document.getElementById('ekExplainBox');
    if (!box || box.hidden) return false;
    if (box.querySelector && box.querySelector('.p738-listening-why-box')) return false;
    var state = readChoices();
    if (!state) return false;
    var visibleText723 = collectVisibleExplainText723(box);
    var already = [];
    if (state.chosen && state.chosen.toLowerCase() !== state.correct.toLowerCase() &&
        (visibleText723.indexOf('「' + state.chosen + '」が間違いの理由') >= 0 ||
         visibleText723.indexOf('なぜ「' + state.chosen + '」はNG') >= 0)) {
      already.push(state.chosen);
    }
    var signature = state.choices.join('|') + '=>' + state.correct + '/' + state.chosen + (already.length ? ':A' : ':V');
    var existing = null;
    if (box.querySelectorAll) {
      var candList = box.querySelectorAll('.distractor-why-line');
      for (var ci = 0; ci < candList.length; ci++) {
        var cNode = candList[ci];
        if (cNode && String(cNode.className || '').indexOf('p676-reading-detail') === -1) {
          existing = cNode;
          break;
        }
      }
    } else if (box.querySelector) {
      var singleCand = box.querySelector('.distractor-why-line');
      if (singleCand && String(singleCand.className || '').indexOf('p676-reading-detail') === -1) {
        existing = singleCand;
      }
    }
    if (existing && existing.dataset && existing.dataset.distractorWhySig === signature) return false;
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var isWrong = state.chosen && state.chosen.toLowerCase() !== state.correct.toLowerCase();
    var qNode = document.querySelector ? (document.querySelector('#ekPlayBody .ek-q-box') || document.querySelector('.ek-q-box')) : null;
    var qText = qNode ? String(qNode.textContent || '') : '';
    var curGrade = '';
    try {
      if (global.app && global.app.EK && global.app.EK.grade) curGrade = String(global.app.EK.grade);
      else if (global.app && global.app.ekGrade) curGrade = String(global.app.ekGrade);
    } catch (_) {}
    var ctx551 = { questionText: qText, grade: curGrade };
    var lines = buildDistractorWhyLines({
      choices: state.choices,
      correct: state.correct,
      chosen: isWrong ? state.chosen : '',
      alreadyExplained: already,
      questionText: qText,
      grade: curGrade,
      maxLines: 3
    });
    activeWhCtx551 = ctx551;
    var correctInfo = distractorNote(state.correct);
    activeWhCtx551 = null;
    if (!correctInfo) correctInfo = verbFormNote(state.correct, state.correct);
    var heading579 = box.querySelector ? box.querySelector('.p268-result-heading') : null;
    var headingHasAns579 = !!(heading579 && state.correct && String(heading579.textContent || '').toLowerCase().indexOf(state.correct.toLowerCase()) >= 0);
    if (correctInfo && lines.length > 0 && !headingHasAns579) {
      lines = lines.concat(['⭕ ' + correctInfo.word + '：' + correctInfo.note]);
    }
    if (lines.length === 0) return false;
    var node = document.createElement('div');
    node.className = 'distractor-why-line';
    node.style.cssText = 'margin-top:6px;font-size:0.8rem;line-height:1.5;color:#475569;';
    node.textContent = lines.join('\n');
    if (node.style) node.style.whiteSpace = 'pre-line';
    if (node.dataset) node.dataset.distractorWhySig = signature;
    var lockBox459 = typeof box.querySelector === 'function' ? box.querySelector('.ek-lockin-box') : null;
    var more = typeof box.querySelector === 'function' ? box.querySelector('.p141-explain-more') : null;
    var isIdk738 = !!(typeof heading579 !== 'undefined' && heading579 && /大丈夫、ここで覚えよう/.test(String(heading579.textContent || '')));
    if (typeof isWrong !== 'undefined' && !isWrong && !isIdk738 && more) {
      var moreBody609 = typeof more.querySelector === 'function' ? (more.querySelector('.p141-explain-more-body') || more) : more;
      if (typeof moreBody609.appendChild === 'function') moreBody609.appendChild(node);
      else box.appendChild(node);
    } else {
      var anchor459 = (lockBox459 && lockBox459.parentNode === box) ? lockBox459 : ((more && more.parentNode === box) ? more : null);
      if (anchor459 && typeof box.insertBefore === 'function') {
        box.insertBefore(node, anchor459);
      } else {
        box.appendChild(node);
      }
    }
    var cmpCard465 = typeof box.querySelector === 'function' ? box.querySelector('.ek-compare-card') : null;
    if (cmpCard465 && cmpCard465.parentNode === box && typeof box.insertBefore === 'function') {
      box.insertBefore(cmpCard465, node);
    }
    return true;
  }

  function cleanupEmptyExplainMore(doc) {
    var d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d) return false;
    var box = d.getElementById('ekExplainBox');
    if (!box || box.hidden || !box.querySelector) return false;
    var more = box.querySelector('.p141-explain-more');
    if (!more) return false;
    var body = more.querySelector ? more.querySelector('.p141-explain-more-body') : null;
    if (!body || !body.children) return false;
    // #679: Move reading problem-specific detail (.p676-reading-detail) into the collapsible body
    // so opening「もっとくわしい解説」always displays real explanation text instead of only buttons.
    var readingDetail = box.querySelector('.p676-reading-detail');
    if (readingDetail && readingDetail.parentNode === box) {
      if (body.firstChild && typeof body.insertBefore === 'function') body.insertBefore(readingDetail, body.firstChild);
      else if (typeof body.appendChild === 'function') body.appendChild(readingDetail);
    }
    var kids = Array.prototype.slice.call(body.children);
    var hasSubstantive = kids.some(function (ch) {
      if (!ch) return false;
      var tag = String(ch.tagName || '').toUpperCase();
      if (tag === 'BUTTON') return false;
      var cls = String(ch.className || '');
      if (cls.indexOf('ek-explain-audio') !== -1 || cls.indexOf('ek-lockin-box') !== -1 || cls.indexOf('p244-back-passage-btn') !== -1) return false;
      if (ch.getAttribute && ch.getAttribute('data-ek-audio-btn') === '1') return false;
      var txt = String(ch.textContent || '').replace(/🔊|■|📄|英語を聞く|会話をAから聞く|もう一度聞く|止める|本文・根拠を見直す|\s+/g, '');
      return txt.length > 0;
    });
    if (hasSubstantive) {
      if (more.hidden) more.hidden = false;
      if (more.removeAttribute) more.removeAttribute('data-p687-empty');
      return false;
    }
    for (var i = 0; i < kids.length; i++) {
      if (more.parentNode === box && box.insertBefore) box.insertBefore(kids[i], more);
      else box.appendChild(kids[i]);
    }
    // #687: Keep the empty details node hidden instead of removing it so kumon-promotion's
    // MutationObserver does not recreate & detach it in an infinite loop.
    more.hidden = true;
    if (more.setAttribute) more.setAttribute('data-p687-empty', '1');
    return true;
  }

  function attachDistractorWhyObserver() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    var target = document.body || document.documentElement;
    if (!target) return;
    var scheduled = false;
    var obs = new MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      setTimeout(function () {
        scheduled = false;
        try { refineDistractorWhy(); cleanupEmptyExplainMore(document); } catch (_) {}
      }, 0);
    });
    obs.observe(target, { childList: true, subtree: true });
    try { refineDistractorWhy(); cleanupEmptyExplainMore(document); } catch (_) {}
  }

  var READING_STOPWORDS = {
    the: 1, and: 1, for: 1, with: 1, from: 1, that: 1, this: 1, they: 1, them: 1, their: 1,
    have: 1, has: 1, had: 1, will: 1, would: 1, can: 1, could: 1, should: 1, are: 1, was: 1,
    were: 1, been: 1, being: 1, not: 1, but: 1, you: 1, your: 1, our: 1, his: 1, her: 1,
    she: 1, him: 1, its: 1, who: 1, what: 1, when: 1, where: 1, why: 1, how: 1, all: 1,
    some: 1, any: 1, many: 1, much: 1, more: 1, most: 1, very: 1, only: 1, also: 1, just: 1,
    into: 1, onto: 1, over: 1, under: 1, about: 1, after: 1, before: 1, because: 1, while: 1,
    there: 1, here: 1, than: 1, then: 1, does: 1, did: 1, doing: 1, make: 1, makes: 1, made: 1,
    take: 1, takes: 1, took: 1, give: 1, gives: 1, gave: 1, get: 1, gets: 1, got: 1, one: 1
  };

  function extractEnglishTokens(text) {
    var raw = String(text || '').match(/[A-Za-z0-9][A-Za-z0-9':.-]*/g) || [];
    var out = [];
    var seen = {};
    for (var i = 0; i < raw.length; i++) {
      var clean = raw[i].replace(/^['.:-]+|['.:-]+$/g, '');
      if (!clean) continue;
      var low = clean.toLowerCase();
      if (!/\d/.test(clean) && (low.length < 3 || READING_STOPWORDS[low])) continue;
      if (seen[low]) continue;
      seen[low] = true;
      out.push({ raw: clean, low: low, isNum: /\d/.test(clean) });
    }
    return out;
  }

  function findReadingEvidenceSentence(item) {
    if (!item) return '';
    if (item.evidence && String(item.evidence).trim()) return String(item.evidence).trim();
    var passage = String(item.passage || '').trim();
    if (!passage) return '';
    var parts = passage.split(/(?<=[.!?])\s+|\n+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length >= 10; });
    if (!parts.length) return '';
    var expToks = extractEnglishTokens(item.exp || '');
    var ansOpt = (Array.isArray(item.opts) && typeof item.ans === 'number' && item.opts[item.ans]) ? String(item.opts[item.ans]) : '';
    var ansToks = extractEnglishTokens(ansOpt);
    var best = '';
    var bestScore = 0;
    for (var i = 0; i < parts.length; i++) {
      var low = parts[i].toLowerCase();
      var score = 0;
      for (var j = 0; j < expToks.length; j++) {
        if (low.indexOf(expToks[j].low) >= 0) score += expToks[j].isNum ? 5 : 3;
      }
      for (var k = 0; k < ansToks.length; k++) {
        if (low.indexOf(ansToks[k].low) >= 0) score += ansToks[k].isNum ? 4 : 2;
      }
      if (score > bestScore) {
        bestScore = score;
        best = parts[i];
      }
    }
    return bestScore > 0 ? best : '';
  }

  var READING_WHY_OTHERS_BY_ID = {
    er3_1a: { 0: '本文は instead of buying plastic ones（ペットボトルを買う代わりに）と言っており逆です。', 2: 'Room 204 は水曜放課後の集合場所で、掃除するとは書かれていません。', 3: 'ゴミのレポートを書くという記述は本文にありません。' },
    er3_1b: { 0: 'Room 204 は手伝いたい人が集まる教室で、受け取る人ではありません。', 2: '学校の先生に渡すとは書かれていません。', 3: 'Maya はメールの宛先ですが、Maya の家族に渡すという記述はありません。' },
    er3_2a: { 0: '車が全面禁止とは書かれていません（専用道路があるという説明です）。', 2: '自転車が無料だという記述は本文にありません。', 3: '天気がいつも暖かいという話は本文に出てきません。' },
    er3_2b: { 0: '飛行機より速いという記述は本文にありません。', 2: 'お金がたくさんかかることは利点ではなく、本文にもありません。', 3: '本文は People of all ages（あらゆる年齢の人）が使うと述べており逆です。' },
    er3_3a: { 0: '本文は cheap（安い）と述べており、高価で甘いとは逆です。', 2: '子ども専用という記述はなく、食料が足りない多くの人々向けです。', 3: '本文は with hot water（お湯で調理）とあり、冷たい食べ物ではありません。' },
    er3_3b: { 0: '1か月（one month）ではなく a whole year（丸1年）です。', 1: '6か月（six months）ではなく a whole year（丸1年）です。', 3: '10年（ten years）という記述は本文にありません。' },
    er3_4a: { 0: '本文が挙げているのは書道や茶道などの伝統文化で、スポーツではありません。', 2: 'Anna はオーストラリア出身で音楽室で歓迎会をしますが、オーストラリア音楽に興味があるとは書かれていません。', 3: 'お菓子を持参するのは部員への依頼で、Anna の興味ではありません。' },
    er3_4b: { 0: 'オーストラリアから来るのは Anna であり、生徒が行くわけではありません。', 2: '空港へ迎えに行くという指示は本文にありません。', 3: '茶道具を買うようには書かれていません（お菓子持参か飾り付けの手伝いです）。' },
    er3_5a: { 0: '本文は without creating dirty smoke（汚い煙を出さずに）とあり逆です。', 2: '本文冒頭で houses and schools are using solar panels とあり学校でも使われています。', 3: '本文は地震などの災害時に電力を供給できると述べており逆です。' },
    er3_5b: { 0: '地震そのものを止める力は書かれていません。', 1: '送電線を修理するのではなく、送電線が止まったときに電気を供給します。', 3: '屋根を強くするという記述は本文にありません。' },
    er3_6a: { 0: '本文は日中に学んだ情報を整理して記憶しやすくすると述べており逆です。', 2: 'お腹が空くという記述は本文にありません。', 3: '完全に止まるのではなく、睡眠中に情報を整理します。' },
    er3_6b: { 0: 'あと2時間夜更かしして勉強することは推奨されていません。', 1: '寝る前にスマホで動画を見るのではなく、1時間前に電源を切ることを勧めています。', 3: '5時間睡眠は8時間睡眠より記憶が劣る例として挙げられており逆です。' },
    er3_11a: { 0: '本文は several different parts of the brain work together（脳の複数の部分が連携する）と述べており、1か所だけ使われるというのは逆です。', 2: '音を聴くのを止めるのではなく、聴覚や運動など複数の領域が同時に働きます。', 3: '楽譜の読み方を忘れるという記述は本文にありません。' }
  };

  function hasWordOrStemInText(hayLow, wordLow) {
    if (!hayLow || !wordLow) return false;
    if (hayLow.indexOf(wordLow) !== -1) return true;
    var stems = [];
    if (wordLow.length >= 5 && /ies$/.test(wordLow)) stems.push(wordLow.slice(0, -3) + 'y');
    if (wordLow.length >= 5 && /ing$/.test(wordLow)) {
      stems.push(wordLow.slice(0, -3));
      stems.push(wordLow.slice(0, -3) + 'e');
    }
    if (wordLow.length >= 4 && /ed$/.test(wordLow)) {
      stems.push(wordLow.slice(0, -2));
      stems.push(wordLow.slice(0, -1));
    }
    if (wordLow.length >= 4 && /es$/.test(wordLow)) stems.push(wordLow.slice(0, -2));
    if (wordLow.length >= 4 && /s$/.test(wordLow)) stems.push(wordLow.slice(0, -1));
    for (var i = 0; i < stems.length; i++) {
      var st = stems[i];
      if (st.length >= 3 && hayLow.indexOf(st) !== -1) return true;
    }
    return false;
  }

  function buildReadingDistractorDetail(item) {
    if (!item || !Array.isArray(item.opts) || item.opts.length < 2) {
      return { lines: [], evidence: '', guide: '' };
    }
    var evidence = findReadingEvidenceSentence(item);
    var shortEv = evidence.length > 96 ? evidence.slice(0, 95) + '…' : evidence;
    var passageLow = String(item.passage || '').toLowerCase();
    var evLow = evidence.toLowerCase();
    var ansIdx = typeof item.ans === 'number' ? item.ans : -1;
    var correctOpt = (ansIdx >= 0 && item.opts[ansIdx]) ? String(item.opts[ansIdx]) : '';
    var wrongs = [];
    for (var i = 0; i < item.opts.length; i++) {
      if (i !== ansIdx) wrongs.push({ oi: i, opt: String(item.opts[i] || '') });
    }
    var customMap = item.whyOthers || (item.id && READING_WHY_OTHERS_BY_ID[item.id]) || null;
    var reasons = [];
    var usedReasonText = {};
    var missingTemplateIdx = 0;
    for (var w = 0; w < wrongs.length; w++) {
      var x = wrongs[w];
      var customWhy = (customMap && customMap[x.oi]) ? String(customMap[x.oi]).trim() : '';
      var reason = '';
      if (customWhy) {
        reason = customWhy;
      } else {
        var toks = extractEnglishTokens(x.opt);
        var missing = [];
        var inPassage = [];
        var otherPlace = [];
        for (var t = 0; t < toks.length; t++) {
          var tk = toks[t];
          var inP = passageLow ? hasWordOrStemInText(passageLow, tk.low) : false;
          var inE = evLow ? hasWordOrStemInText(evLow, tk.low) : false;
          if (passageLow && !inP) {
            missing.push(tk.raw);
          } else if (inP) {
            inPassage.push(tk.raw);
            if (evLow && !inE) otherPlace.push(tk.raw);
          }
        }
        var hasContraCue = /\b(only|never|cannot|can't|don't|doesn't|didn't|stop|stops|stopped|without|no longer)\b/i.test(x.opt);
        if (inPassage.length > 0 && (hasContraCue || missing.length === 0)) {
          if (otherPlace.length > 0 && !hasContraCue) {
            reason = '「' + otherPlace.slice(0, 2).join(' / ') + '」は本文の別箇所に出る語句で、この設問の答え（' + correctOpt + '）とは別内容です。';
          } else if (shortEv) {
            reason = '本文の「' + inPassage.slice(0, 2).join(' / ') + '」に触れていますが、根拠文「' + shortEv + '」の内容と逆または条件が異なります。';
          } else {
            reason = '本文に出る語句を含みますが、正解（' + correctOpt + '）とは内容・条件が食い違います。';
          }
        } else if (missing.length > 0 && passageLow) {
          var missStr = missing.slice(0, 2).join(' / ');
          if (missingTemplateIdx === 0) {
            reason = '本文に「' + missStr + '」に相当する記述が見当たりません（正解は「' + correctOpt + '」）。';
          } else if (missingTemplateIdx === 1 && shortEv) {
            reason = '「' + missStr + '」は根拠文「' + shortEv + '」の内容と一致せず、本文の主張は「' + correctOpt + '」です。';
          } else {
            reason = '選択肢「' + x.opt + '」の要素（' + missStr + '）は本文から読み取れません。根拠文と見比べて確認しよう。';
          }
          missingTemplateIdx++;
        } else if (shortEv) {
          reason = '「' + x.opt + '」は根拠文「' + shortEv + '」の主語・条件と食い違います（本文は「' + correctOpt + '」）。';
        } else {
          reason = '「' + x.opt + '」は本文の記述と合わず、正解は「' + correctOpt + '」です。';
        }
        if (usedReasonText[reason]) {
          reason = '「' + x.opt + '」は本文の根拠（' + (shortEv || correctOpt) + '）と内容が異なります。';
        }
      }
      usedReasonText[reason] = true;
      reasons.push('・(' + (x.oi + 1) + ') ' + x.opt + '：' + reason);
    }
    var guide = shortEv ? ('根拠文「' + shortEv + '」と見比べて確認しよう。') : '';
    return { lines: reasons, evidence: evidence, guide: guide };
  }

  function extractChosenBatsuReason(exp, opts, chosenText) {
    var s = String(exp || '');
    var chosen = String(chosenText || '').trim();
    if (!s || !chosen) return '';
    var m = s.match(/【バツの理由】([^【]+)/);
    if (!m) return '';
    var sec = m[1].trim();
    var idx = sec.indexOf(chosen);
    if (idx < 0) {
      var lowSec = sec.toLowerCase();
      idx = lowSec.indexOf(chosen.toLowerCase());
    }
    if (idx < 0) return '';
    var start = idx + chosen.length;
    var end = sec.length;
    if (Array.isArray(opts)) {
      for (var i = 0; i < opts.length; i++) {
        var op = String(opts[i] || '').trim();
        if (!op || op === chosen) continue;
        var pos = sec.indexOf(op, start);
        if (pos >= start) {
          var prev = sec.slice(Math.max(start, pos - 3), pos);
          var adj = /[0-3]\s+$/.test(prev) ? pos - prev.match(/[0-3]\s+$/)[0].length : pos;
          if (adj < end) end = adj;
        }
      }
    }
    var raw = sec.slice(start, end).trim();
    raw = raw.replace(/^[：:\s]+/, '').replace(/^は[、,\s]*/, '').trim();
    return raw;
  }

  function buildChosenReadingWrongReason(item, chosenText, correctOpt) {
    if (!item || typeof item !== 'object') return '';
    var exp = String(item.exp || '');
    var chosen = String(chosenText || '').trim();
    var hasChosen = !!(chosen && chosen !== '（分からない）');
    var ansOpt = String(correctOpt || (Array.isArray(item.opts) && typeof item.ans === 'number' ? item.opts[item.ans] : '') || '').trim();
    var mCore = exp.match(/【正解の理由】([^【]+)/);
    var expCore = mCore ? mCore[1].trim() : '';
    var mJa = exp.match(/【日本語訳】([^【]+)/);
    var expJa = mJa ? mJa[1].trim() : '';
    var batsuWhy = hasChosen ? extractChosenBatsuReason(exp, item.opts, chosen) : '';
    if (batsuWhy) {
      var out = '選んだ「' + chosen + '」が×の理由：' + batsuWhy;
      if (expCore) out += ' ／ 正解の根拠：' + expCore;
      if (expJa) out += '（訳：' + expJa + '）';
      return out;
    }
    var passage = String(item._passage || item.passage || '');
    var detail = buildReadingDistractorDetail(Object.assign({}, item, { passage: passage }));
    var matchedLine = '';
    if (hasChosen && detail && Array.isArray(detail.lines)) {
      for (var i = 0; i < detail.lines.length; i++) {
        if (detail.lines[i].indexOf(chosen) >= 0) {
          matchedLine = detail.lines[i].replace(/^・\(\d+\)\s*/, '');
          break;
        }
      }
    }
    if (matchedLine) {
      var res = matchedLine;
      if (expCore) res += ' ／ 正解の根拠：' + expCore;
      else if (detail && detail.evidence) res += ' ／ 本文の根拠：「' + detail.evidence + '」';
      if (expJa) res += '（訳：' + expJa + '）';
      return res;
    }
    if (expCore) {
      return (hasChosen ? '選んだ「' + chosen + '」は違います。' + expCore : expCore) + (expJa ? '（訳：' + expJa + '）' : '');
    }
    if (detail && detail.evidence) {
      return (hasChosen ? '選んだ「' + chosen + '」は本文と一致しません。' : '') + '本文の根拠：「' + detail.evidence + '」' + (ansOpt ? '（正解：' + ansOpt + '）' : '');
    }
    return '';
  }

  var ENG_NUM_WORDS_738 = {
    zero: 0, none: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
    twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90
  };

  function extractNumbers738(text) {
    var s = String(text || '').toLowerCase().replace(/,/g, '');
    var out = [];
    var seen = {};
    var add = function (num, raw) {
      if (!isFinite(num) || seen[num]) return;
      seen[num] = true;
      out.push({ num: num, raw: raw });
    };
    var dm = s.match(/\b\d+(?:\.\d+)?\b/g) || [];
    for (var i = 0; i < dm.length; i++) add(Number(dm[i]), dm[i]);
    var tokens = s.replace(/-/g, ' ').match(/\b[a-z]+\b/g) || [];
    for (var t = 0; t < tokens.length; t++) {
      var w = tokens[t];
      if (ENG_NUM_WORDS_738[w] === undefined) continue;
      var val = ENG_NUM_WORDS_738[w];
      var span = [w];
      var k = t + 1;
      if (k < tokens.length && ENG_NUM_WORDS_738[tokens[k]] !== undefined && val >= 20 && val < 100 && ENG_NUM_WORDS_738[tokens[k]] < 10) {
        val += ENG_NUM_WORDS_738[tokens[k]];
        span.push(tokens[k]);
        k++;
      }
      if (k < tokens.length && tokens[k] === 'hundred') {
        val *= 100;
        span.push('hundred');
        k++;
        if (k < tokens.length && tokens[k] === 'and') { span.push('and'); k++; }
        if (k < tokens.length && ENG_NUM_WORDS_738[tokens[k]] !== undefined && ENG_NUM_WORDS_738[tokens[k]] < 100) {
          val += ENG_NUM_WORDS_738[tokens[k]];
          span.push(tokens[k]);
          k++;
          if (k < tokens.length && ENG_NUM_WORDS_738[tokens[k]] !== undefined && ENG_NUM_WORDS_738[tokens[k]] < 10) {
            val += ENG_NUM_WORDS_738[tokens[k]];
            span.push(tokens[k]);
            k++;
          }
        }
      } else if (k < tokens.length && tokens[k] === 'thousand') {
        val *= 1000;
        span.push('thousand');
        k++;
      }
      add(val, span.join(' '));
      t = k - 1;
    }
    return out;
  }

  function findScriptClause738(clauses, needle) {
    var low = String(needle || '').toLowerCase();
    if (!low) return '';
    for (var i = 0; i < clauses.length; i++) {
      if (clauses[i].toLowerCase().indexOf(low) >= 0) {
        var c = clauses[i].replace(/^[A-Z]\s*:\s*/, '').trim();
        return c.length > 52 ? c.slice(0, 51) + '…' : c;
      }
    }
    return '';
  }

  function buildListeningDistractorDetail(item) {
    if (!item || !Array.isArray(item.opts) || item.opts.length < 2) {
      return { lines: [] };
    }
    var ansIdx = typeof item.ans === 'number' ? item.ans : -1;
    var correctOpt = (ansIdx >= 0 && item.opts[ansIdx]) ? String(item.opts[ansIdx]).trim() : '';
    var rawScript = String(item.script || '').trim();
    var bodyScript = rawScript.replace(/\s*\/?\s*Q\s*:[\s\S]*$/i, '').trim() || rawScript;
    var clauses = bodyScript.split(/\s*\/\s*|\n+|(?<=[.!?])\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var bodyLow = bodyScript.toLowerCase();
    var scriptNums = extractNumbers738(bodyScript);
    var scriptNumMap = {};
    for (var sn = 0; sn < scriptNums.length; sn++) scriptNumMap[scriptNums[sn].num] = scriptNums[sn].raw;
    var hasUnitCue = /\b(?:each|one\s+[a-z]+|per|a\s+bag|single)\b/i.test(bodyScript);
    var customMap = item.whyOthers || null;
    var lines = [];
    for (var i = 0; i < item.opts.length; i++) {
      if (i === ansIdx) continue;
      var opt = String(item.opts[i] || '').trim();
      if (!opt) continue;
      var customWhy = (customMap && customMap[i]) ? String(customMap[i]).trim() : '';
      var reason = '';
      if (customWhy) {
        reason = customWhy;
      } else {
        var isPrice = /\b(?:yen|dollars?)\b|\$|円|ドル/i.test(opt);
        var isTime = /\b(?:o'clock|a\.m\.|p\.m\.|noon|midnight)\b|\d{1,2}:\d{2}|^at\s+(?:\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i.test(opt);
        var optNums = extractNumbers738(opt);
        if (isPrice && optNums.length > 0) {
          var pVal = optNums[0].num;
          if (scriptNumMap[pVal]) {
            var pClause = findScriptClause738(clauses, scriptNumMap[pVal]);
            var isUnitClause = /\b(?:each|one\s+[a-z]+|single|regular|usually|normally|before|was)\b/i.test(pClause);
            if (isUnitClause) {
              reason = '1つ分・通常価格など別条件の金額（' + pClause + '）で、実際に払う「' + correctOpt + '」とは異なります。';
            } else {
              reason = '音声の別箇所（' + (pClause || scriptNumMap[pVal]) + '）に出る金額で、設問の答え「' + correctOpt + '」とは異なります。';
            }
          } else {
            var isCalcTrap = false;
            if (hasUnitCue) {
              for (var k = 0; k < scriptNums.length; k++) {
                var u = scriptNums[k].num;
                if (u >= 10 && (pVal === u * 2 || pVal === u * 3 || pVal === u * 4)) {
                  isCalcTrap = true;
                  break;
                }
              }
            }
            if (isCalcTrap) {
              reason = '単価から計算させるひっかけ金額で、音声の条件での合計「' + correctOpt + '」とは異なります。';
            } else {
              reason = 'この金額は音声に出てきません（音声で言われているのは「' + correctOpt + '」）。';
            }
          }
        } else if (isTime && optNums.length > 0) {
          var tVal = optNums[0].num;
          if (scriptNumMap[tVal]) {
            var tClause = findScriptClause738(clauses, scriptNumMap[tVal]);
            reason = '音声の別箇所（' + (tClause || scriptNumMap[tVal]) + '）に出る時刻で、設問の答え「' + correctOpt + '」とは異なります。';
          } else {
            reason = 'この時刻は音声に出てきません（音声では「' + correctOpt + '」と言っています）。';
          }
        } else if (optNums.length > 0 && /^(?:at\s+)?(?:zero|none|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|\d+)(?:\s+(?:minutes?|hours?|days?|weeks?|months?|years?|times?|people|books?|sisters?|brothers?))?\.?$/i.test(opt)) {
          var nVal = optNums[0].num;
          if (scriptNumMap[nVal]) {
            var nClause = findScriptClause738(clauses, scriptNumMap[nVal]);
            reason = '音声の別箇所（' + (nClause || scriptNumMap[nVal]) + '）に出る数量で、設問の答え「' + correctOpt + '」とは異なります。';
          } else {
            reason = 'この数量は音声に出てきません（音声では「' + correctOpt + '」と言っています）。';
          }
        } else {
          var toks = extractEnglishTokens(opt);
          var inScr = [];
          var missScr = [];
          for (var ti = 0; ti < toks.length; ti++) {
            if (bodyLow && hasWordOrStemInText(bodyLow, toks[ti].low)) inScr.push(toks[ti].raw);
            else missScr.push(toks[ti].raw);
          }
          if (inScr.length > 0) {
            var mClause = findScriptClause738(clauses, inScr[0]);
            var negCue = /\b(?:no|not|sorry|can't|cannot|won't|closed|instead|but|yesterday|before|other|another)\b/i.test(mClause);
            if (negCue && mClause) {
              reason = '「' + inScr.slice(0, 2).join(' / ') + '」は音声に出ますが、否定・変更や別の予定（' + mClause + '）の内容です。';
            } else if (mClause) {
              reason = '「' + inScr.slice(0, 2).join(' / ') + '」は音声の別箇所（' + mClause + '）に出ますが、設問の答え「' + correctOpt + '」とは異なります。';
            } else {
              reason = '音声に出る語を含みますが、設問の答え「' + correctOpt + '」とは内容が異なります。';
            }
          } else if (missScr.length > 0) {
            reason = '「' + missScr.slice(0, 2).join(' / ') + '」の内容は音声に出てきません（正解は「' + correctOpt + '」）。';
          } else {
            reason = '会話の内容や質問の意図と合わず、正解は「' + correctOpt + '」です。';
          }
        }
      }
      lines.push('・(' + (i + 1) + ') ' + opt + '：' + reason);
    }
    return { lines: lines };
  }

  global.EigoFlowDistractorWhy = {
    DISTRACTOR_NOTES: DISTRACTOR_NOTES,
    READING_WHY_OTHERS_BY_ID: READING_WHY_OTHERS_BY_ID,
    distractorNote: distractorNote,
    buildDistractorWhyLines: buildDistractorWhyLines,
    buildReadingDistractorDetail: buildReadingDistractorDetail,
    buildListeningDistractorDetail: buildListeningDistractorDetail,
    extractChosenBatsuReason: extractChosenBatsuReason,
    buildChosenReadingWrongReason: buildChosenReadingWrongReason,
    refineDistractorWhy: refineDistractorWhy,
    cleanupEmptyExplainMore: cleanupEmptyExplainMore
  };

  attachDistractorWhyObserver();
})(typeof window !== 'undefined' ? window : globalThis);
