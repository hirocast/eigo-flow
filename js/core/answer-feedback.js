// User-request fix: keep the answer feedback as simple as possible.
// The explain box used to show the internal FSRS badge
// ("🧠 忘却曲線で定着（即答マスター）: 次回 6日後 / 安定度 7日") up front,
// while the answer time only appeared when the learner was slower than the
// standard time (or had been slow before). A fast first-time correct answer
// therefore showed internal metrics with no fact the learner can act on.
// This plugin replaces that badge (app.js untouched) with one short line:
// the answer time as a fact plus a brief motivating phrase. Internal
// metrics (次回◯日後 / 安定度◯日 / 即答マスター) never reach the front;
// when an answer-time line already exists, the badge is removed entirely.
(function (global) {
  'use strict';

  var questionStartedAt = 0;
  var lastQuestionSignature = '';

  function isFsrsBadgeText(text) {
    var t = String(text || '');
    return /(FSRS記憶定着|忘却曲線で定着|記憶定着)/.test(t) && /次回[^/]*\/\s*安定度/.test(t);
  }

  function buildAnswerFeedbackText(opts) {
    var o = opts || {};
    if (o.hasSpeedLine) return '';
    if (o.usedScript) return o.isOk ? '📖 文字で確認して正解！' : '';
    var sec = (typeof o.elapsedMs === 'number' && o.elapsedMs > 0 && o.elapsedMs < 300000)
      ? o.elapsedMs / 1000
      : 0;
    if (!sec) return '';
    var shown = sec.toFixed(1);
    if (o.isOk && sec >= 1.0 && sec <= 5) return '⚡ ' + shown + '秒で即答！';
    if (o.isOk) return '⏱️ ' + shown + '秒で正解！';
    return '⏱️ ' + shown + '秒で回答。次で取り返そう！';
  }

  // #684: Remove duplicate identical explanation blocks (e.g. repeated phrase notes) inside #ekExplainBox
  function dedupeExplanationLines(box) {
    if (!box || !box.children || box.children.length < 2) return 0;
    var seen = {};
    var removed = 0;
    var kids = Array.prototype.slice.call(box.children);
    for (var i = 0; i < kids.length; i++) {
      var node = kids[i];
      if (!node || node.hidden) continue;
      var cls = String(node.className || '');
      if (cls.indexOf('p268-explain-body') === -1 && cls.indexOf('distractor-why-line') === -1) continue;
      var norm = String(node.textContent || '').replace(/\s+/g, ' ').trim();
      if (norm.length < 12) continue;
      if (seen[norm]) {
        node.hidden = true;
        removed++;
      } else {
        seen[norm] = true;
      }
    }
    return removed;
  }

  // #729: Consolidate duplicate diagram entry points inside #ekExplainBox to a single entry
  function dedupeDiagramEntries(box) {
    if (!box || typeof box.querySelectorAll !== 'function') return 0;
    var candidates = Array.prototype.slice.call(box.querySelectorAll('.ek-explain-diagram-btn, [data-ek-diagram-btn], details'));
    var keptPrimary = false;
    var hiddenCnt = 0;
    for (var i = 0; i < candidates.length; i++) {
      var node = candidates[i];
      if (!node || node.hidden) continue;
      var cls = String(node.className || '');
      if (cls.indexOf('p141-explain-more') !== -1) continue;
      var isDiagBtn = cls.indexOf('ek-explain-diagram-btn') !== -1 || (node.getAttribute && node.getAttribute('data-ek-diagram-btn') === '1');
      var isDiagDetails = String(node.tagName || '').toUpperCase() === 'DETAILS' && /図解/.test(String(node.textContent || ''));
      if (!isDiagBtn && !isDiagDetails) continue;
      if (!keptPrimary) {
        keptPrimary = true;
      } else {
        node.hidden = true;
        hiddenCnt++;
      }
    }
    return hiddenCnt;
  }

  // #10/#12: Deduplicate listening answer & evidence text between heading/listening-point and compare card
  function dedupeListeningFeedback(box) {
    if (!box || typeof box.querySelector !== 'function') return 0;
    var changed = 0;
    if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
      var playBody675 = document.getElementById('ekPlayBody');
      if (playBody675 && typeof playBody675.querySelectorAll === 'function') {
        var sBoxes675 = Array.prototype.slice.call(playBody675.querySelectorAll('.p728-script-box'));
        var keptScriptBox675 = false;
        var primaryScriptNorm675 = '';
        for (var si675 = 0; si675 < sBoxes675.length; si675++) {
          var sb675 = sBoxes675[si675];
          if (!sb675 || sb675.hidden) continue;
          if (!keptScriptBox675) {
            keptScriptBox675 = true;
            var sBody675 = typeof sb675.querySelector === 'function' ? sb675.querySelector('.p728-script-body') : null;
            primaryScriptNorm675 = String((sBody675 ? sBody675.textContent : sb675.textContent) || '').replace(/\s+/g, ' ').trim();
          } else {
            sb675.hidden = true;
            changed++;
          }
        }
        var sJaNodes675 = Array.prototype.slice.call(playBody675.querySelectorAll('.p465-script-ja'));
        for (var sj675 = 0; sj675 < sJaNodes675.length; sj675++) {
          if (sJaNodes675[sj675] && !sJaNodes675[sj675].hidden) {
            sJaNodes675[sj675].hidden = true;
            changed++;
          }
        }
        if (primaryScriptNorm675.length >= 16 && box.children) {
          var exKids675 = Array.prototype.slice.call(box.children);
          for (var ek675 = 0; ek675 < exKids675.length; ek675++) {
            var en675 = exKids675[ek675];
            if (!en675 || en675.hidden) continue;
            var eCls675 = String(en675.className || '');
            if (eCls675.indexOf('p268-result-heading') !== -1 || eCls675.indexOf('p547-meta-notice-row') !== -1) continue;
            var eNorm675 = String(en675.textContent || '').replace(/^📄\s*文字で見る（スクリプト）\s*/, '').replace(/\s+/g, ' ').trim();
            if (eNorm675 === primaryScriptNorm675) {
              en675.hidden = true;
              changed++;
            }
          }
        }
      }
    }
    var heading = box.querySelector('.p268-result-heading');
    var headingHasAns = heading && /正解は/.test(String(heading.textContent || ''));
    var lpNode = box.querySelector('.p650-listening-point');
    var lpCore = lpNode ? String(lpNode.textContent || '').replace(/^🎧\s*聞き取りポイント[^：]*：/, '').replace(/\s*→\s*正解「[^」]*」\s*$/, '').replace(/\s+/g, ' ').trim() : '';
    var lpHead = lpCore.length >= 16 ? lpCore.slice(0, 16) : '';
    var compareCard = box.querySelector('.ek-compare-card');
    if (!compareCard || !compareCard.children) return 0;
    var kids = Array.prototype.slice.call(compareCard.children);
    var chosenText = '';
    var correctText = '';
    for (var i = 0; i < kids.length; i++) {
      var t = String(kids[i].textContent || '').trim();
      var mPick = t.match(/(?:選んだ答え：[「『]?|❌[「『])([^」』]+)[」』]?(?:が間違いの理由)?/);
      if (mPick) chosenText = mPick[1].trim();
      var mAns = t.match(/⭕\s*正解：[「『]?([^」』]+)[」』]?/);
      if (mAns) {
        correctText = mAns[1].trim();
        if (headingHasAns && !kids[i].hidden) {
          kids[i].hidden = true;
          changed++;
        }
        continue;
      }
      if (lpCore && lpCore.length >= 10 && !kids[i].hidden) {
        var norm = t.replace(/\s+/g, ' ').trim();
        var bodyOnly = norm.replace(/^❌「[^」]+」が間違いの理由：\s*/, '');
        var looksDupExp = norm.indexOf(lpCore) !== -1
          || lpCore.indexOf(bodyOnly) !== -1
          || (lpHead && bodyOnly.indexOf(lpHead) !== -1)
          || (/1\.\s*/.test(bodyOnly) && /(?:2\.|3\.)\s*/.test(bodyOnly));
        if (looksDupExp) {
          if (chosenText) {
            var evRaw465 = lpCore.replace(/\s*\d+\.\s*[\s\S]*$/, '').split(/[。！？]/)[0].trim();
            var evClip465 = evRaw465.length > 64 ? (evRaw465.slice(0, 63) + '…') : evRaw465;
            if (evClip465) {
              kids[i].textContent = '❌ 選んだ「' + chosenText + '」は音声の内容（' + evClip465 + '）と合いません。';
            } else {
              kids[i].textContent = '❌ 選んだ答え：「' + chosenText + '」';
              kids[i].hidden = true;
            }
          } else {
            kids[i].hidden = true;
          }
          changed++;
        }
      }
    }
    return changed;
  }

  // #108: Hide wrong-reason lines that merely repeat .p268-explain-body verbatim
  function normForDup108(text) {
    return String(text || '')
      .replace(/^❌\s*[「『][^」』]+[」』]\s*が間違いの理由[：:]\s*/, '')
      .replace(/^💡\s*/, '')
      .replace(/[「」『』（）()、。・.,!?\s]/g, '')
      .toLowerCase();
  }

  function dedupeWrongReasonAgainstExplain(box) {
    if (!box || typeof box.querySelectorAll !== 'function') return 0;
    var expNodes = Array.prototype.slice.call(box.querySelectorAll('.p268-explain-body'));
    var expNorms = [];
    for (var i = 0; i < expNodes.length; i++) {
      if (!expNodes[i] || expNodes[i].hidden) continue;
      var en = normForDup108(expNodes[i].textContent || '');
      if (en.length >= 12) expNorms.push(en);
    }
    if (expNorms.length === 0) return 0;
    var hiddenCnt = 0;
    var compareCard = typeof box.querySelector === 'function' ? box.querySelector('.ek-compare-card') : null;
    var candidates = [];
    if (compareCard && compareCard.children) {
      candidates = candidates.concat(Array.prototype.slice.call(compareCard.children));
    }
    var whyNodes = Array.prototype.slice.call(box.querySelectorAll('.distractor-why-line'));
    candidates = candidates.concat(whyNodes);
    for (var j = 0; j < candidates.length; j++) {
      var node = candidates[j];
      if (!node || node.hidden) continue;
      var t = String(node.textContent || '').trim();
      var cls = String(node.className || '');
      var isWrongReason = /^❌\s*[「『][^」』]+[」』]\s*が間違いの理由[：:]/.test(t) || cls.indexOf('distractor-why-line') !== -1;
      if (!isWrongReason) continue;
      var rn = normForDup108(t);
      if (rn.length < 12) continue;
      var isDup = false;
      for (var k = 0; k < expNorms.length; k++) {
        var base = expNorms[k];
        if (rn === base || (rn.length >= 18 && base.indexOf(rn) !== -1) || (base.length >= 18 && rn.indexOf(base) !== -1)) {
          isDup = true;
          break;
        }
      }
      if (isDup) {
        node.hidden = true;
        hiddenCnt++;
      }
    }
    return hiddenCnt;
  }

  function hasVisibleContent724(node) {
    if (!node || node.hidden) return false;
    if (!node.children || node.children.length === 0) {
      return String(node.textContent || '').trim().length > 0;
    }
    for (var i = 0; i < node.children.length; i++) {
      if (hasVisibleContent724(node.children[i])) return true;
    }
    return false;
  }

  function hideEmptyExplainBands(box) {
    if (!box || typeof box.querySelectorAll !== 'function') return 0;
    var hiddenCount = 0;
    var chips = Array.prototype.slice.call(box.querySelectorAll('.p547-meta-chip, .p217-saved-notice'));
    for (var ci = 0; ci < chips.length; ci++) {
      var ch = chips[ci];
      if (!ch || ch.hidden) continue;
      if (!String(ch.textContent || '').trim()) {
        ch.hidden = true;
        hiddenCount++;
      }
    }
    var targets = ['.ek-compare-card', '.p547-meta-notice-row', '.p268-explain-body', '.p465-lis-full-ja', '.p689-order-ja-line', '.distractor-why-line'];
    for (var ti = 0; ti < targets.length; ti++) {
      var list = Array.prototype.slice.call(box.querySelectorAll(targets[ti]));
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        if (!el || el.hidden) continue;
        if (!hasVisibleContent724(el)) {
          el.hidden = true;
          hiddenCount++;
        }
      }
    }
    return hiddenCount;
  }

  function refineAnswerFeedback(nowMs) {
    if (typeof document === 'undefined') return false;
    var box = document.getElementById('ekExplainBox');
    var play = document.getElementById('ekPlayBody');
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    if (!box || box.hidden) {
      if (play) {
        var rawPlay = String(play.textContent || '');
        var sig = rawPlay.length > 400 ? (rawPlay.slice(0, 200) + '|' + rawPlay.slice(-200)) : rawPlay;
        if (sig && sig !== lastQuestionSignature) {
          lastQuestionSignature = sig;
          questionStartedAt = now;
        }
      }
      return false;
    }
    dedupeExplanationLines(box);
    dedupeDiagramEntries(box);
    dedupeListeningFeedback(box);
    dedupeWrongReasonAgainstExplain(box);
    hideEmptyExplainBands(box);
    var kids = Array.prototype.slice.call(box.children || []);
    var badge = null;
    var hasSpeedLine = false;
    var hasPraiseChip = !!(typeof box.querySelector === 'function' && box.querySelector('.p586-praise-chip'));
    var isOk = false;
    for (var i = 0; i < kids.length; i++) {
      var text = String(kids[i].textContent || '');
      // Issue #135: 比較カードの「⭕ 正解：「…」」で不正解を正解と誤判定しない。
      // 正誤は見出し（⭕ 正解！／❌ おしい！）だけで判定する。
      if (/❌\s*おしい/.test(text)) isOk = false;
      else if (/⭕[^「]*正解！/.test(text)) isOk = true;
      // #600: Recognise compact Phase 371 (#588) speed badges (⏱ X秒・初見クリア！ / ⏱ X秒（目標Y秒） / ⚡ X秒・スラスラ正解！)
      // so the answer-feedback plugin never renders a second duplicate time line alongside p98SpeedMsg.
      if (/解答時間|秒でスラスラ正解|秒・スラスラ正解|秒・初見クリア|秒で思い出せた|秒で正解|秒（目標|^[⏱⚡🧠]\s*\d/.test(text.trim())) hasSpeedLine = true;
      if (isFsrsBadgeText(text) && !(kids[i].dataset && kids[i].dataset.answerFeedbackDone)) {
        badge = kids[i];
      }
    }
    if (box.querySelector && typeof box.insertBefore === 'function') {
      var cmp465 = box.querySelector('.ek-compare-card');
      var anchor465 = box.querySelector('.distractor-why-line') || box.querySelector('.ek-lockin-box');
      if (cmp465 && anchor465 && cmp465.parentNode === box && anchor465.parentNode === box && cmp465 !== anchor465) {
        var cIdx = Array.prototype.indexOf.call(box.children || [], cmp465);
        var aIdx = Array.prototype.indexOf.call(box.children || [], anchor465);
        if (cIdx > aIdx) box.insertBefore(cmp465, anchor465);
      }
    }
    if (!badge) return false;
    var usedScript = !!(box.dataset && box.dataset.scriptUsed === '1');
    var elapsed627 = (typeof global._p627LastElapsedMs === 'number' && global._p627LastElapsedMs > 0)
      ? global._p627LastElapsedMs
      : ((typeof global._p627QStartAt === 'number' && global._p627QStartAt > 0 && now >= global._p627QStartAt)
          ? (now - global._p627QStartAt)
          : (questionStartedAt ? now - questionStartedAt : 0));
    var line = (isOk && hasPraiseChip) ? '' : buildAnswerFeedbackText({
      isOk: isOk,
      hasSpeedLine: hasSpeedLine,
      usedScript: usedScript,
      elapsedMs: elapsed627
    });
    if (badge.dataset) badge.dataset.answerFeedbackDone = '1';
    if (!line) {
      badge.hidden = true;
      badge.textContent = '';
      hideEmptyExplainBands(box);
      return true;
    }
    badge.textContent = line;
    badge.className = (badge.className ? badge.className + ' ' : '') + 'answer-feedback-line';
    return true;
  }

  function attachAnswerFeedbackObserver() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
    var target = document.body || document.documentElement;
    if (!target) return;
    var scheduled = false;
    var obs = new MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      setTimeout(function () {
        scheduled = false;
        try { refineAnswerFeedback(); } catch (_) {}
      }, 0);
    });
    obs.observe(target, { childList: true, subtree: true });
    try { refineAnswerFeedback(); } catch (_) {}
  }


  // Phase 439 (#20): Remap 0-based 【バツの理由】 entries to 1-based displayed choice numbers & strip unrelated generic templates
  var GENERIC_TEMPLATE_RE = /単語帳では「単語→意味」だけでなく「意味→単語」も[^。]*。?|音は拾えても、意味が近い別の選択肢に引かれた可能性があります。?/g;

  function stripGenericWrongTemplates(text) {
    return String(text || '').replace(GENERIC_TEMPLATE_RE, '').replace(/\s{2,}/g, ' ').trim();
  }

  function renumberWrongReasonsForDisplay(exp, displayedOpts) {
    var s = stripGenericWrongTemplates(exp);
    var opts = Array.isArray(displayedOpts) ? displayedOpts.map(function (o) { return String(o || '').trim(); }) : [];
    var idx = s.indexOf('【バツの理由】');
    if (idx === -1) return s;
    var head = s.slice(0, idx + '【バツの理由】'.length);
    var tail = s.slice(idx + '【バツの理由】'.length);
    tail = tail.replace(/(^|[\s。])([0-3])\s+([^：:\n]{1,80})([：:])/g, function (m, sep, numStr, optText, colon) {
      var trimmed = String(optText || '').trim();
      var found = -1;
      for (var i = 0; i < opts.length; i++) {
        if (opts[i] === trimmed || (trimmed.length >= 3 && opts[i].indexOf(trimmed) !== -1)) {
          found = i;
          break;
        }
      }
      if (found >= 0) return sep + (found + 1) + '. ' + trimmed + colon;
      return sep + trimmed + colon;
    });
    return (head + tail).replace(/\s{2,}/g, ' ').trim();
  }

  // Phase 659: Beginner-friendly 1-line grammar glossary & order answer diff card
  var GRAMMAR_TERM_GLOSSARY_659 = [
    ['原形', '辞書に載っているそのままの形（-s や -ed をつけない）'],
    ['助動詞', '動詞の前に置いて「〜するつもり（will）」「〜できる（can）」などの意味を足す語'],
    ['動名詞', '動詞に -ing をつけて「〜すること」にする形'],
    ['不定詞', 'to＋動詞の原形で「〜すること／〜するために／〜するための」を表す形'],
    ['三単現', '主語が「私・あなた以外の1人（1つ）」で現在の文のとき、動詞に -s/-es をつけるルール'],
    ['過去分詞', 'have＋過去分詞や be＋過去分詞（受け身）で使う動詞の3番目の形'],
    ['受動態', '「be動詞＋過去分詞」で「〜される」を表す形'],
    ['現在進行形', '「be動詞＋動詞の-ing形」で「いま〜しているところ」を表す形'],
    ['現在完了', '「have/has＋過去分詞」で「ずっと〜している／〜したことがある／〜したところ」を表す形'],
    ['比較級', '「2つのもの」を比べて「より〜」を表す形（-er や more）'],
    ['最上級', '「3つ以上の中」で「いちばん〜」を表す形（the -est や the most）'],
    ['関係代名詞', 'who / which / that などで後ろから前の名詞をくわしく説明するつなぎの語'],
    ['過去形', '「〜した」と過去のことを表す動詞の形（-ed をつけるか不規則に変化）'],
    ['前置詞', 'in / on / at / for など、場所や時を表す名詞の前に置く語'],
    ['疑問詞', 'what / who / where / when / why / how など、質問の先頭に置く語'],
    ['接続詞', 'and / but / because / when / if など、文と文をつなぐ語'],
    ['副詞', 'always / often / very など、動詞や形容詞をくわしくする語'],
    ['形容詞', 'big / happy / interesting など、名詞の様子を説明する語'],
    ['主語', '文の主役（「〜は」「〜が」にあたる語）'],
    ['目的語', '動詞の動作を受ける対象（「〜を」「〜に」にあたる語）']
  ];

  function extractGrammarGlossaryNotes(text, maxItems) {
    var s = String(text || '');
    if (!s) return [];
    var limit = typeof maxItems === 'number' && maxItems > 0 ? maxItems : 3;
    var found = [];
    for (var i = 0; i < GRAMMAR_TERM_GLOSSARY_659.length; i++) {
      var term = GRAMMAR_TERM_GLOSSARY_659[i][0];
      var note = GRAMMAR_TERM_GLOSSARY_659[i][1];
      if (s.indexOf(term) === -1) continue;
      if (s.indexOf(term + '＝') !== -1 || s.indexOf(term + '（') !== -1) continue;
      found.push({ term: term, note: note });
      if (found.length >= limit) break;
    }
    return found;
  }

  function normOrderToken659(tok) {
    return String(tok || '').trim().toLowerCase()
      .replace(/^[.,!?;:'"]+|[.,!?;:'"]+$/g, '')
      .replace(/\s+/g, ' ');
  }

  function splitChosenByChunks665(rawChosen, expectedTokens) {
    var words = String(rawChosen || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var multiPool = [];
    for (var c = 0; c < expectedTokens.length; c++) {
      var nw = normOrderToken659(expectedTokens[c]).split(' ').filter(Boolean);
      if (nw.length >= 2) multiPool.push({ len: nw.length, norm: nw.join(' '), used: false });
    }
    if (!multiPool.length) return words;
    multiPool.sort(function (a, b) { return b.len - a.len; });
    var out = [];
    var i = 0;
    while (i < words.length) {
      var matchedLen = 0;
      for (var p = 0; p < multiPool.length; p++) {
        var cand = multiPool[p];
        if (cand.used || i + cand.len > words.length) continue;
        var seg = words.slice(i, i + cand.len).join(' ');
        if (normOrderToken659(seg) === cand.norm) {
          cand.used = true;
          matchedLen = cand.len;
          out.push(seg);
          break;
        }
      }
      if (matchedLen > 0) {
        i += matchedLen;
      } else {
        out.push(words[i]);
        i += 1;
      }
    }
    return out;
  }

  function computeOrderWordDiff(chosenText, correctAns, chunks, userChips) {
    var rawChosen = String(chosenText || '').trim();
    var isBlank = !rawChosen || /分からない|わからない|未選択/.test(rawChosen);
    var expectedTokens = (Array.isArray(chunks) && chunks.length)
      ? chunks.map(function (c) { return String(c || '').trim(); }).filter(Boolean)
      : String(correctAns || '').trim().split(/\s+/).filter(Boolean);
    if (isBlank) {
      return { isBlank: true, userTokens: [], expectedTokens: expectedTokens, diffs: [] };
    }
    var userTokens = (Array.isArray(userChips) && userChips.length)
      ? userChips.map(function (c) { return String(c || '').trim(); }).filter(Boolean)
      : splitChosenByChunks665(rawChosen, expectedTokens);
    var maxLen = Math.max(userTokens.length, expectedTokens.length);
    var diffs = [];
    for (var i = 0; i < maxLen; i++) {
      var u = userTokens[i] || '';
      var e = expectedTokens[i] || '';
      if (normOrderToken659(u) !== normOrderToken659(e)) {
        diffs.push({ pos: i + 1, user: u || '（なし）', expected: e || '（なし）' });
      }
    }
    return { isBlank: false, userTokens: userTokens, expectedTokens: expectedTokens, diffs: diffs };
  }

  function buildOrderDiffAndGlossaryBox(elFn, item, isOk, chosenText, explainText, opts) {
    if (typeof elFn !== 'function' || !item || item._part !== 'order' || isOk) return null;
    var diff = computeOrderWordDiff(chosenText, item.ans, item.chunks, item._p665PickedChips);
    var combinedExp = [item.exp || '', explainText || ''].join(' ');
    var glossary = extractGrammarGlossaryNotes(combinedExp, 3);
    var children = [];

    if (diff.isBlank) {
      children.push(elFn('div', { class: 'p659-order-yours', style: 'margin-bottom:4px;color:#475569;font-weight:700;' }, '📝 あなたの並び：（分からない／未並べ）'));
    } else {
      var userSpans = diff.userTokens.map(function (tok, idx) {
        var expTok = diff.expectedTokens[idx] || '';
        var same = normOrderToken659(tok) === normOrderToken659(expTok);
        return elFn('span', {
          class: same ? 'p659-tok is-same' : 'p659-tok is-diff',
          style: same
            ? 'display:inline-block;margin:2px 4px 2px 0;padding:1px 6px;border-radius:6px;background:#dcfce7;color:#166534;font-weight:700;'
            : 'display:inline-block;margin:2px 4px 2px 0;padding:1px 6px;border-radius:6px;background:#fee2e2;color:#991b1b;font-weight:800;text-decoration:underline;'
        }, (idx + 1) + '. ' + tok);
      });
      children.push(elFn('div', { class: 'p659-order-yours', style: 'margin-bottom:4px;' },
        elFn('span', { style: 'font-weight:800;color:#334155;margin-right:4px;' }, '📝 あなたの並び：'),
        ...userSpans
      ));
    }

    var diffPosSet = {};
    for (var d = 0; d < diff.diffs.length; d++) diffPosSet[diff.diffs[d].pos - 1] = true;
    var ansSpans = diff.expectedTokens.map(function (tok, idx) {
      var highlight = diff.isBlank || !!diffPosSet[idx];
      return elFn('span', {
        class: highlight ? 'p659-tok is-ans-diff' : 'p659-tok is-ans-same',
        style: highlight
          ? 'display:inline-block;margin:2px 4px 2px 0;padding:1px 6px;border-radius:6px;background:#dbeafe;color:#1e40af;font-weight:800;'
          : 'display:inline-block;margin:2px 4px 2px 0;padding:1px 6px;border-radius:6px;background:#f1f5f9;color:#334155;font-weight:700;'
      }, (idx + 1) + '. ' + tok);
    });
    children.push(elFn('div', { class: 'p659-order-correct', style: 'margin-bottom:4px;' },
      elFn('span', { style: 'font-weight:800;color:#0f172a;margin-right:4px;' }, '⭕ 正解の並び：'),
      ...ansSpans
    ));

    if (!diff.isBlank && diff.diffs.length) {
      var diffSummary = diff.diffs.slice(0, 4).map(function (x) {
        return x.pos + '番目「' + x.user + '」→「' + x.expected + '」';
      }).join(' ／ ');
      children.push(elFn('div', { class: 'p659-order-diff-summary', style: 'font-size:0.78rem;color:#991b1b;font-weight:700;margin-top:2px;' }, '🔍 違う位置：' + diffSummary));
    }

    if (glossary.length && !(opts && opts.omitGlossary)) {
      children.push(elFn('div', { class: 'p659-grammar-glossary', style: 'margin-top:6px;padding-top:6px;border-top:1px dashed #cbd5e1;font-size:0.78rem;color:#1e3a8a;line-height:1.5;' },
        elFn('div', { style: 'font-weight:800;margin-bottom:2px;' }, '📘 用語の1行メモ'),
        ...glossary.map(function (g) {
          return elFn('div', { class: 'p659-glossary-item' }, '・' + g.term + '＝' + g.note);
        })
      ));
    }

    return elFn('div', {
      class: 'p659-order-diff-box',
      style: 'margin:6px 0;padding:8px 10px;border-radius:8px;background:#f8fafc;border:1px solid #cbd5e1;font-size:0.8rem;line-height:1.55;'
    }, ...children);
  }

  global.EigoFlowAnswerFeedback = {
    isFsrsBadgeText: isFsrsBadgeText,
    buildAnswerFeedbackText: buildAnswerFeedbackText,
    dedupeExplanationLines: dedupeExplanationLines,
    dedupeDiagramEntries: dedupeDiagramEntries,
    dedupeListeningFeedback: dedupeListeningFeedback,
    dedupeWrongReasonAgainstExplain: dedupeWrongReasonAgainstExplain,
    hideEmptyExplainBands: hideEmptyExplainBands,
    refineAnswerFeedback: refineAnswerFeedback,
    stripGenericWrongTemplates: stripGenericWrongTemplates,
    renumberWrongReasonsForDisplay: renumberWrongReasonsForDisplay,
    extractGrammarGlossaryNotes: extractGrammarGlossaryNotes,
    computeOrderWordDiff: computeOrderWordDiff,
    buildOrderDiffAndGlossaryBox: buildOrderDiffAndGlossaryBox,
    buildOrderGlossaryBox: function buildOrderGlossaryBox(elFn, item, isOk, explainText) {
      if (typeof elFn !== 'function' || !item || item._part !== 'order' || isOk) return null;
      var combinedExp = [item.exp || '', explainText || ''].join(' ');
      var glossary = extractGrammarGlossaryNotes(combinedExp, 3);
      if (!glossary.length) return null;
      return elFn('div', { class: 'p659-grammar-glossary p698-order-glossary', style: 'margin:6px 0;padding:6px 10px;border-radius:8px;background:#f8fafc;border:1px dashed #cbd5e1;font-size:0.78rem;color:#1e3a8a;line-height:1.5;' },
        elFn('div', { style: 'font-weight:800;margin-bottom:2px;' }, '📘 用語の1行メモ'),
        ...glossary.map(function (g) {
          return elFn('div', { class: 'p659-glossary-item' }, '・' + g.term + '＝' + g.note);
        })
      );
    }
  };

  attachAnswerFeedbackObserver();

  // Phase 705: Word-specific 1-line spelling memory tip (WORD_EPISODES first, structural phonics/chunk fallback)
  function buildSpellMemoryTip705(word) {
    var lw = String(word || '').trim().toLowerCase();
    if (!lw) return '';
    try {
      var CL = (typeof window !== 'undefined' && window.EIGO_FLOW_CORE_LOGIC)
        ? window.EIGO_FLOW_CORE_LOGIC
        : (typeof global !== 'undefined' ? global.EIGO_FLOW_CORE_LOGIC : null);
      var eps = CL && Array.isArray(CL.WORD_EPISODES) ? CL.WORD_EPISODES : [];
      for (var i = 0; i < eps.length; i++) {
        var ep = eps[i];
        if (ep && String(ep.w || '').toLowerCase() === lw) {
          if (ep.root && ep.memoryHook) return '💡 覚え方：' + ep.root + '（' + ep.memoryHook + '）';
          if (ep.root) return '💡 覚え方：' + ep.root;
          if (ep.memoryHook) return '💡 覚え方：' + ep.memoryHook;
        }
      }
    } catch (_) {}
    var dblM = lw.match(/([a-z])\1/);
    var digM = lw.match(/(ou|au|ea|ee|oo|ai|oa|ie|ei|ow|ew|ue|ui)/);
    var sufM = lw.match(/^(.{2,}?)(tion|sion|ment|ful|less|ness|able|ple|ble|tle|dle|ing|er|or|ly)$/);
    if (/gh/.test(lw) || /^(kn|wr)/.test(lw) || /mb$/.test(lw)) {
      return '💡 覚え方：「' + lw + '」は読まない文字（黙字）を含むため、音とつづりの塊をセットで覚えよう';
    }
    if (dblM) return '💡 覚え方：「' + lw + '」は同じ文字「' + dblM[1] + dblM[1] + '」が2つ続くのがポイント';
    if (sufM) return '💡 覚え方：「' + sufM[1] + ' + ' + sufM[2] + '」の2つの塊に分けて覚えるとつづりやすい';
    if (digM) return '💡 覚え方：「' + lw + '」の中の母音ペア「' + digM[1] + '」を1つの音のかたまりとして覚えよう';
    if (/^[a-z]*[aeiou][bcdfghjklmnpqrstvwxyz]e$/.test(lw) && lw.length >= 4) {
      return '💡 覚え方：「' + lw + '」は語尾の読まない e（マジックe）で前の母音をアルファベット読みにする形';
    }
    var chunks = lw.replace(/([aeiouy]+)([^aeiouy]+)(?=[aeiouy])/g, '$1-$2');
    return '💡 覚え方：音の区切り「' + chunks + '」のリズムで頭からつづりを組み立てよう';
  }
  if (typeof global !== 'undefined') global.EigoFlowBuildSpellMemoryTip = buildSpellMemoryTip705;
  if (typeof window !== 'undefined') window.EigoFlowBuildSpellMemoryTip = buildSpellMemoryTip705;
})(typeof window !== 'undefined' ? window : globalThis);
