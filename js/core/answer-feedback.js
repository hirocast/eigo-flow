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
    var kids = Array.prototype.slice.call(box.children || []);
    var badge = null;
    var hasSpeedLine = false;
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
    var line = buildAnswerFeedbackText({
      isOk: isOk,
      hasSpeedLine: hasSpeedLine,
      usedScript: usedScript,
      elapsedMs: elapsed627
    });
    if (badge.dataset) badge.dataset.answerFeedbackDone = '1';
    if (!line) {
      badge.hidden = true;
      badge.textContent = '';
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

  global.EigoFlowAnswerFeedback = {
    isFsrsBadgeText: isFsrsBadgeText,
    buildAnswerFeedbackText: buildAnswerFeedbackText,
    dedupeExplanationLines: dedupeExplanationLines,
    dedupeDiagramEntries: dedupeDiagramEntries,
    dedupeListeningFeedback: dedupeListeningFeedback,
    dedupeWrongReasonAgainstExplain: dedupeWrongReasonAgainstExplain,
    refineAnswerFeedback: refineAnswerFeedback,
    stripGenericWrongTemplates: stripGenericWrongTemplates,
    renumberWrongReasonsForDisplay: renumberWrongReasonsForDisplay
  };

  attachAnswerFeedbackObserver();
})(typeof window !== 'undefined' ? window : globalThis);
