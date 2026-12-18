// User-request feature: one small "💬 ChatGPTに解説を聞く" button in the
// explain box after answering a 4-choice question. It opens ChatGPT in a
// new tab with the question, choices, correct answer, the learner's pick
// and the app's one-line explanation prefilled via ?q= (unofficial ChatGPT
// behaviour; it may change). No personal data or learning records are
// included. Scope is short 4-choice questions (短文・会話4択 and anything
// with the same shape); long passages are skipped by length caps.
(function (global) {
  'use strict';

  var CHATGPT_ASK_BASE = 'https://chatgpt.com/?q=';
  var APP_BASE_URL = 'https://hirocast.github.io/eigo-flow/';
  var MAX_QUESTION_CHARS = 320;
  var MAX_CHOICE_CHARS = 80;
  var MAX_EXPLAIN_CHARS = 200;
  var MAX_PROMPT_CHARS = 900;

  function cleanText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function buildAskChatGptPrompt(opts) {
    var o = opts || {};
    var question = cleanText(o.question);
    var choices = (o.choices || []).map(cleanText).filter(Boolean);
    var correct = cleanText(o.correct);
    var chosen = cleanText(o.chosen);
    var explain = cleanText(o.explain).slice(0, MAX_EXPLAIN_CHARS);
    if (!question || choices.length !== 4 || !correct || !chosen) return '';
    if (question.length > MAX_QUESTION_CHARS) return '';
    for (var i = 0; i < choices.length; i++) {
      if (choices[i].length > MAX_CHOICE_CHARS) return '';
    }
    var lines = [
      '英検の4択問題について、中学生にも分かるように短く解説してください。',
      '問題: ' + question,
      '選択肢: ' + choices.map(function (c, idx) { return (idx + 1) + '. ' + c; }).join(' / '),
      '正解: ' + correct,
      '私が選んだ答え: ' + chosen
    ];
    if (explain) lines.push('アプリの解説: ' + explain);
    lines.push(chosen === correct
      ? 'なぜ正解なのかと、他の選択肢がなぜダメなのかを教えてください。'
      : 'なぜ正解なのかと、私が選んだ答えや他の選択肢がなぜダメなのかを教えてください。');
    var returnUrl = cleanText(o.returnUrl);
    if (returnUrl) {
      lines.push('回答の最後に、学習アプリに戻るリンクとして [Eigo Flowに戻る](' + returnUrl + ') をそのまま表示してください。');
    }
    var prompt = lines.join('\n');
    return prompt.length <= MAX_PROMPT_CHARS ? prompt : '';
  }

  function buildAskChatGptUrl(prompt) {
    var p = String(prompt || '');
    if (!p) return '';
    return CHATGPT_ASK_BASE + encodeURIComponent(p);
  }

  // Deep link back to the same question (not the top page):
  // #ekq=<grade>.vocab.<itemId>.<idx>.<total>.<chosenIdx in data opts>
  // Restored on launch by restoreFromDeepLink via the app.js hook
  // window.EigoFlowEkDeepLink.restore (answered state, no re-recording).
  function buildEkDeepLink(spec) {
    var s = spec || {};
    var grade = cleanText(s.grade);
    var id = cleanText(s.id);
    var idx = Math.floor(Number(s.idx));
    var total = Math.floor(Number(s.total));
    var chosenIdx = Math.floor(Number(s.chosenIdx));
    if (!/^[0-9]+$/.test(grade) || !/^[A-Za-z0-9_-]+$/.test(id)) return '';
    if (!(idx >= 0) || !(total >= 1) || idx >= total) return '';
    if (!(chosenIdx >= 0 && chosenIdx < 4)) return '';
    return APP_BASE_URL + '#ekq=' + [grade, 'vocab', id, idx, total, chosenIdx].join('.');
  }

  function parseEkDeepLink(hash) {
    var m = String(hash || '').match(/^#ekq=([0-9]+)\.vocab\.([A-Za-z0-9_-]+)\.(\d+)\.(\d+)\.(\d+)$/);
    if (!m) return null;
    var spec = {
      grade: m[1], part: 'vocab', id: m[2],
      idx: Number(m[3]), total: Number(m[4]), chosenIdx: Number(m[5])
    };
    if (spec.idx >= spec.total || spec.total < 1 || spec.chosenIdx >= 4) return null;
    return spec;
  }

  function normalizeQuestionKey(text) {
    return cleanText(text).replace(/\(\s*\)/g, '()').toLowerCase();
  }

  // Identify the vocab item behind the DOM question so the return link
  // can name it. Returns null outside 短文・会話4択 (no button then).
  function findVocabItem(doc, question, choices) {
    var badge = doc.getElementById('ekPartBadge');
    var gm = String(badge && badge.textContent || '').match(/英検([0-9]+)級/);
    if (!gm) return null;
    var data = global.EIGO_FLOW_EIKEN_DATA || {};
    var bank = (data[gm[1]] && data[gm[1]].vocab) || [];
    var key = normalizeQuestionKey(question);
    var choiceSet = choices.map(cleanText).sort().join('|');
    for (var i = 0; i < bank.length; i++) {
      var item = bank[i];
      if (!item || normalizeQuestionKey(item.q) !== key) continue;
      var opts = (item.opts || []).map(cleanText).sort().join('|');
      if (opts !== choiceSet) continue;
      return { grade: gm[1], item: item };
    }
    return null;
  }

  function buildReturnUrl(doc, ctx) {
    var found = findVocabItem(doc, ctx.question, ctx.choices);
    if (!found) return '';
    var prog = doc.getElementById('ekProgBadge');
    var pm = String(prog && prog.textContent || '').match(/(\d+)\s*\/\s*(\d+)/);
    var idx = pm ? Number(pm[1]) - 1 : 0;
    var total = pm ? Number(pm[2]) : 10;
    var chosenIdx = (found.item.opts || []).map(cleanText).indexOf(cleanText(ctx.chosen));
    return buildEkDeepLink({
      grade: found.grade, id: found.item.id, idx: idx, total: total, chosenIdx: chosenIdx
    });
  }

  function restoreFromDeepLink() {
    if (typeof location === 'undefined') return false;
    var spec = parseEkDeepLink(location.hash);
    if (!spec) return false;
    var hook = global.EigoFlowEkDeepLink;
    if (!hook || typeof hook.restore !== 'function') return false;
    return !!hook.restore(spec);
  }

  // The one-line explanation is the plain div with no class and no inline
  // style after the heading (same shape answer-translation.js relies on).
  function findExplainLine(box) {
    var kids = box.children || [];
    for (var i = 1; i < kids.length; i++) {
      var el = kids[i];
      if (String(el.tagName || '').toUpperCase() !== 'DIV') continue;
      if (el.className) continue;
      if (el.getAttribute && el.getAttribute('style')) continue;
      return el;
    }
    return null;
  }

  function stripChoiceNumber(text) {
    return cleanText(text).replace(/^\d+\.\s*/, '');
  }

  function extractAskContext(doc) {
    var box = doc.getElementById('ekExplainBox');
    if (!box || box.hidden) return null;
    var qBox = doc.querySelector ? doc.querySelector('#ekPlayBody .ek-q-box') : null;
    if (!qBox) return null;
    var btns = doc.querySelectorAll ? doc.querySelectorAll('#ekPlayBody .ek-choice') : [];
    if (!btns || btns.length !== 4) return null;
    var choices = [];
    var correct = '';
    var chosen = '';
    for (var i = 0; i < btns.length; i++) {
      var label = stripChoiceNumber(btns[i].textContent);
      choices.push(label);
      var cls = String(btns[i].className || '');
      if (/(^|\s)ng(\s|$)/.test(cls)) chosen = label;
      if (/(^|\s)ok(\s|$)/.test(cls)) correct = label;
    }
    if (!correct) return null;
    if (!chosen) chosen = correct;
    var explainEl = findExplainLine(box);
    return {
      box: box,
      question: qBox.textContent,
      choices: choices,
      correct: correct,
      chosen: chosen,
      explain: explainEl ? explainEl.textContent : ''
    };
  }

  function applyAskChatGpt(doc) {
    if (!doc) return false;
    var box = doc.getElementById('ekExplainBox');
    if (!box || box.hidden) return false;
    if (box.querySelector && box.querySelector('.ask-chatgpt-btn')) return false;
    var ctx = extractAskContext(doc);
    if (!ctx) return false;
    ctx.returnUrl = buildReturnUrl(doc, ctx);
    if (!ctx.returnUrl) return false;
    var url = buildAskChatGptUrl(buildAskChatGptPrompt(ctx));
    if (!url) return false;
    var link = doc.createElement('a');
    link.className = 'ask-chatgpt-btn';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = '💬 ChatGPTに解説を聞く';
    link.style.cssText = 'display:inline-block;margin-top:6px;padding:8px 12px;'
      + 'font-size:0.8rem;font-weight:700;color:#0f766e;background:#f0fdfa;'
      + 'border:1px solid #99f6e4;border-radius:999px;text-decoration:none;';
    var translation = box.querySelector ? box.querySelector('.answer-translation-line') : null;
    var explain = findExplainLine(box);
    var anchor = translation || explain;
    if (anchor && anchor.parentNode === box && anchor.nextSibling) {
      box.insertBefore(link, anchor.nextSibling);
    } else if (anchor && anchor.parentNode === box) {
      box.appendChild(link);
    } else {
      var more = box.querySelector ? box.querySelector('.p141-explain-more') : null;
      if (more) box.insertBefore(link, more);
      else box.appendChild(link);
    }
    return true;
  }

  function install() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (document.documentElement.dataset.askChatgpt === '1') return;
    document.documentElement.dataset.askChatgpt = '1';
    var applying = false;
    function apply() {
      if (applying) return;
      applying = true;
      try { applyAskChatGpt(document); } finally { applying = false; }
    }
    if (parseEkDeepLink(typeof location !== 'undefined' ? location.hash : '')) {
      var delays = [0, 300, 800, 1500];
      delays.forEach(function (ms) {
        setTimeout(function () {
          if (document.documentElement.dataset.askChatgptRestored === '1') return;
          try {
            if (restoreFromDeepLink()) {
              document.documentElement.dataset.askChatgptRestored = '1';
            }
          } catch (_) {}
        }, ms);
      });
    }
    if (typeof MutationObserver !== 'undefined' && document.body) {
      new MutationObserver(apply).observe(document.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']
      });
    }
    apply();
  }

  var api = {
    CHATGPT_ASK_BASE: CHATGPT_ASK_BASE,
    buildAskChatGptPrompt: buildAskChatGptPrompt,
    buildAskChatGptUrl: buildAskChatGptUrl,
    buildEkDeepLink: buildEkDeepLink,
    parseEkDeepLink: parseEkDeepLink,
    restoreFromDeepLink: restoreFromDeepLink,
    extractAskContext: extractAskContext,
    applyAskChatGpt: applyAskChatGpt
  };
  global.EigoFlowAskChatGpt = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', install);
    } else {
      install();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
