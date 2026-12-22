/* Eigo Flow: Core-logic lookup & comparison functions (split from js/data/core-logic.js) */
(function (global) {
  'use strict';

  function svgWrap(inner, label) {
    return `<svg viewBox="0 0 340 118" width="100%" height="118" role="img" aria-label="${label}" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;display:block;max-width:360px;">${inner}</svg>`;
  }


  var _data = global.EIGO_FLOW_CORE_LOGIC_DATA || {};
  function hydrateSvg(list) {
    if (!Array.isArray(list)) return [];
    return list.map(function (item) {
      if (item && Array.isArray(item.svgArgs) && !item.svg) {
        return Object.assign({}, item, { svg: svgWrap(item.svgArgs[0], item.svgArgs[1]) });
      }
      return item;
    });
  }

  var GRAMMAR_CORES = hydrateSvg(_data.GRAMMAR_CORES);
  var PREPOSITION_CORES = hydrateSvg(_data.PREPOSITION_CORES);
  var VERB_CHARACTERS = Array.isArray(_data.VERB_CHARACTERS) ? _data.VERB_CHARACTERS : [];
  var CORE_QUIZZES = _data.CORE_QUIZZES || {};
  var CORE_PRACTICE_QUIZZES = _data.CORE_PRACTICE_QUIZZES || {};
  var WORD_EPISODES = Array.isArray(_data.WORD_EPISODES) ? _data.WORD_EPISODES : [];
  var PREP_VERB_QUIZZES = _data.PREP_VERB_QUIZZES || {};
  var CONFUSION_PAIRS = Array.isArray(_data.CONFUSION_PAIRS) ? _data.CONFUSION_PAIRS : [];

  function findCoreByText(text) {
    var low = String(text || '').toLowerCase();
    var hits = { grammar: [], preps: [], verbs: [] };
    if (/\b(have|has)\s+(been|lived|visited|seen|finished|known|studied|had|done|gone|written|eaten|played|already|just|ever|never)\b/.test(low)) hits.grammar.push('present_perfect');
    if (/\b(could|would)\s+you\b|\byesterday\b|\blast\s+(week|year|month|night)\b|\bago\b/.test(low)) hits.grammar.push('past_distance');
    if (/\b(enjoy|finish|stop|practice)\s+\w+ing\b|\b(want|hope|decide|plan)\s+to\b/.test(low)) hits.grammar.push('to_vs_ing');
    if (/\b(must|should|may|might|could|would|can)\b/.test(low)) hits.grammar.push('modals');
    if (/\b(is|are|was|were)\s+(made|spoken|written|built|used|known|loved|interested|born|cleaned|painted|called|invited)\b/.test(low)) hits.grammar.push('passive');
    if (/\b(who|which|that)\s+(is|are|was|were|can|has|have|i|he|she|we|they|my)\b/.test(low)) hits.grammar.push('relative');
    if (/\b(if|when)\b.*\bwill\b/.test(low)) hits.grammar.push('if_when_present');
    if (/\b(more|most)\s+[a-z]+|\b[a-z]+er\s+than\b|\bthe\s+[a-z]+est\b|\bas\s+[a-z]+\s+as\b/.test(low)) hits.grammar.push('comparison');
    if (/\b(interesting|interested|exciting|excited|surprising|surprised)\b|\b(boy|girl|man|woman|picture|book|language)\s+[a-z]+(ing|ed|en)\b/.test(low)) hits.grammar.push('participle');
    if (/\b(makes?|made|call(?:s|ed)?|keep(?:s)?|kept)\s+(me|him|her|us|them|it|the\s+[a-z]+)\s+[a-z]+/.test(low)) hits.grammar.push('five_patterns');
    if (/\b(because|although|though)\b|,\s*so\b/.test(low)) hits.grammar.push('conjunctions');
    if (/\b(know|tell|ask)\b.*\b(what|where|when|how|who)\s+(to\s+[a-z]+|[a-z]+\s+[a-z]+)/.test(low)) hits.grammar.push('indirect_q');
    for (var i = 0; i < PREPOSITION_CORES.length; i++) {
      var p = PREPOSITION_CORES[i].p;
      if (new RegExp('\\b' + p.replace(/\s+/g, '\\s+') + '\\b').test(low)) hits.preps.push(p);
    }
    for (var j = 0; j < VERB_CHARACTERS.length; j++) {
      var v = VERB_CHARACTERS[j].v;
      if (new RegExp('\\b' + v + '\\b').test(low)) hits.verbs.push(v);
    }
    return hits;
  }

  // Phase 108 (S6): 3-question reason-focused micro-quizzes per grammar core (8 themes x 3 = 24 Qs)

  function wordEpisodeForms(wLow) {
    if (wLow === 'be') return ['be', 'am', 'is', 'are', 'was', 'were', 'been', 'being'];
    var forms = [wLow];
    if (wLow === 'speak') forms.push('spoke', 'spoken');
    if (/ie$/.test(wLow)) forms.push(wLow.slice(0, -2) + 'ying');
    else if (/e$/.test(wLow) && wLow.length > 2) forms.push(wLow.slice(0, -1) + 'ing');
    if (/[^aeiou]y$/.test(wLow)) forms.push(wLow.slice(0, -1) + 'ies', wLow.slice(0, -1) + 'ied');
    if (/[^aeiou][aeiou][^aeiouwxy]$/.test(wLow)) {
      var dbl = wLow + wLow.slice(-1);
      forms.push(dbl + 'ed', dbl + 'ing');
    }
    return forms;
  }

  function findWordEpisode(textOrWord) {
    var low = String(textOrWord || '').toLowerCase();
    if (!low.trim()) return [];
    var exact = [];
    var inflected = [];
    for (var i = 0; i < WORD_EPISODES.length; i++) {
      var ep = WORD_EPISODES[i];
      var wLow = String(ep.w || '').toLowerCase();
      if (!wLow) continue;
      var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
      if (/\.$/.test(wLow)) {
        if (new RegExp('(?:^|[^a-z])' + esc(wLow) + '(?:$|[^a-z])').test(low)) exact.push(ep);
        continue;
      }
      if (new RegExp('\\b' + esc(wLow) + '\\b').test(low)) { exact.push(ep); continue; }
      if (wLow === 'be') {
        if (/\b(?:am|is|are|was|were|been|being)\b/.test(low)) inflected.push(ep);
        continue;
      }
      if (wLow.length < 3) continue;
      var alt = wordEpisodeForms(wLow).map(esc).join('|');
      if (new RegExp('\\b(?:' + alt + ')(?:s|es|ed|d|ing|al)?\\b').test(low)) inflected.push(ep);
    }
    return exact.concat(inflected);
  }


  // Phase 110 (S4/S6): Preposition & 10-Verb Character instant reason quizzes (6 + 6 = 12 Qs)

  function compareWrongVsRight(wrongOpt, rightOpt, fullText) {
    var wRaw = String(wrongOpt || '').trim();
    var rRaw = String(rightOpt || '').trim();
    if (!wRaw || !rRaw || wRaw.toLowerCase() === rRaw.toLowerCase()) return null;
    var wLow = wRaw.toLowerCase();
    var rLow = rRaw.toLowerCase();

    // 1. Direct known confusion pairs
    for (var i = 0; i < CONFUSION_PAIRS.length; i++) {
      var cp = CONFUSION_PAIRS[i];
      var reA = new RegExp('\\b' + cp.a + '\\b');
      var reB = new RegExp('\\b' + cp.b + '\\b');
      if (reA.test(wLow) && reB.test(rLow)) {
        return { wrong: wRaw, right: rRaw, wrongCore: cp.aCore, rightCore: cp.bCore, diff: cp.diff, jumpTab: 'grammar', jumpId: null };
      }
      if (reB.test(wLow) && reA.test(rLow)) {
        return { wrong: wRaw, right: rRaw, wrongCore: cp.bCore, rightCore: cp.aCore, diff: cp.diff, jumpTab: 'grammar', jumpId: null };
      }
    }

    // 1b. Time / condition clause (if / when): present tense vs future "will" (#117)
    var fullLow = String(fullText || '').toLowerCase();
    var wHasWill = /\bwill\b/.test(wLow);
    var rHasWill = /\bwill\b/.test(rLow);
    if (/\b(?:if|when)\b/.test(fullLow) && (wHasWill !== rHasWill)) {
      if (wHasWill && !rHasWill) {
        return {
          wrong: wRaw, right: rRaw,
          wrongCore: `「${wRaw}」は未来形（will）。if / when の条件・時を表す節の中では使えません`,
          rightCore: `「${rRaw}」は現在形。if / when 節の中では未来のことでも現在形を使います`,
          diff: '条件（if〜）や時（when〜）の節の中では、未来の話でも will を使わず現在形にします！',
          jumpTab: 'grammar', jumpId: 'if_when_present'
        };
      }
      return {
        wrong: wRaw, right: rRaw,
        wrongCore: `「${wRaw}」は現在形。主節（結果の文）で未来の予定を表すには will が必要です`,
        rightCore: `「${rRaw}」は未来形（will）。if / when 節の後ろの主節では未来に will を使います`,
        diff: 'if / when 節の中は現在形、後ろの主節（〜するつもり）では will を使い分けます！',
        jumpTab: 'grammar', jumpId: 'if_when_present'
      };
    }

    // 2. to V vs -ing contrast
    var wIsTo = /\bto\s+[a-z]+/.test(wLow) || wLow === 'to';
    var rIsTo = /\bto\s+[a-z]+/.test(rLow) || rLow === 'to';
    var wIsIng = /\b[a-z]{2,}ing\b/.test(wLow);
    var rIsIng = /\b[a-z]{2,}ing\b/.test(rLow);
    if ((wIsTo && rIsIng) || (wIsIng && rIsTo)) {
      return {
        wrong: wRaw, right: rRaw,
        wrongCore: wIsTo ? 'to＝これから向かう「未来の矢印」' : '-ing＝今まさにやっている「リアル・反復」',
        rightCore: rIsTo ? 'to＝これから向かう「未来の矢印」' : '-ing＝今まさにやっている「リアル・反復」',
        diff: 'enjoy / finish / stop はリアルな行動(-ing)、want / hope / decide は未来の矢印(to)！',
        jumpTab: 'grammar', jumpId: 'to_vs_ing'
      };
    }

    // 3. Preposition vs Preposition contrast
    var pW = null, pR = null;
    for (var pi = 0; pi < PREPOSITION_CORES.length; pi++) {
      var pc = PREPOSITION_CORES[pi];
      if (wLow === pc.p || new RegExp('^' + pc.p + '\\b').test(wLow)) pW = pc;
      if (rLow === pc.p || new RegExp('^' + pc.p + '\\b').test(rLow)) pR = pc;
    }
    if (pW && pR && pW.p !== pR.p) {
      return {
        wrong: wRaw, right: rRaw,
        wrongCore: `「${pW.p}」＝${pW.core}`,
        rightCore: `「${pR.p}」＝${pR.core}`,
        diff: `この文脈が求めるイメージは「${pW.core}」ではなく「${pR.core}」の ${pR.p}！`,
        jumpTab: 'prep', jumpId: pR.p
      };
    }

    // 4. 10-Verb Character vs Verb contrast
    var vW = null, vR = null;
    for (var vi = 0; vi < VERB_CHARACTERS.length; vi++) {
      var vc = VERB_CHARACTERS[vi];
      if (new RegExp('\\b' + vc.v + '(?:s|ed|ing)?\\b').test(wLow)) vW = vc;
      if (new RegExp('\\b' + vc.v + '(?:s|ed|ing)?\\b').test(rLow)) vR = vc;
    }
    if (vW && vR && vW.v !== vR.v) {
      return {
        wrong: wRaw, right: rRaw,
        wrongCore: `${vW.v}＝${vW.core}`,
        rightCore: `${vR.v}＝${vR.core}`,
        diff: `${vW.v} のキャラではなく、「${vR.core}」の ${vR.v} がピッタリはまる場面！`,
        jumpTab: 'verb', jumpId: vR.v
      };
    }

    // 5. Stock Word Episode contrast
    var epW = findWordEpisode(wLow)[0] || null;
    var epR = findWordEpisode(rLow)[0] || null;
    if (epR && (!epW || epW.w !== epR.w)) {
      return {
        wrong: wRaw, right: rRaw,
        wrongCore: epW ? `${epW.ja}（${epW.root}）` : `「${wRaw}」はこの文脈のイメージと不一致`,
        rightCore: `${epR.ja}（${epR.root}）`,
        diff: epR.memoryHook,
        jumpTab: 'word', jumpId: epR.w
      };
    }
    return null;
  }


  function isTautologyCue(txt, w, ja) {
    var s = String(txt || '').trim();
    if (!s) return true;
    var norm = function (v) {
      return String(v || '').replace(/[\s　・：:＝=→\-－（）()「」『』、。!！?？]/g, '').toLowerCase();
    };
    var ns = norm(s);
    if (!ns) return true;
    var nw = norm(w);
    var nja = norm(ja);
    if (ns === nw || ns === nja || ns === nw + nja || ns === nja + nw) return true;
    var stripped = s
      .replace(/^(?:覚え方|成り立ち|ヒント|ポイント)[：:\s]*/i, '')
      .replace(/(?:の意味|という意味|のこと|を表す|を指す)[。！!]?$/g, '')
      .trim();
    var nst = norm(stripped);
    return !nst || nst === nw || nst === nja || nst === nw + nja || nst === nja + nw;
  }

  function formatWordMemoryCue(ep) {
    if (!ep) return { root: '', hook: '', hasCue: false };
    var rawRoot = String(ep.root || '').trim();
    var rawHook = String(ep.memoryHook || '')
      .replace(/Stock記憶フック[：:]?/g, '覚え方')
      .replace(/Stock単語として、?/g, '')
      .replace(/Stock単語/g, '重要単語')
      .trim();
    var root = isTautologyCue(rawRoot, ep.w, ep.ja) ? '' : rawRoot;
    var hook = isTautologyCue(rawHook, ep.w, ep.ja) ? '' : rawHook;
    if (root && hook && root === hook) hook = '';
    return { root: root, hook: hook, hasCue: !!(root || hook) };
  }

  global.EIGO_FLOW_CORE_LOGIC = {
    VERSION: '1.0.0',
    GRAMMAR_CORES: GRAMMAR_CORES,
    PREPOSITION_CORES: PREPOSITION_CORES,
    VERB_CHARACTERS: VERB_CHARACTERS,
    CORE_QUIZZES: CORE_QUIZZES,
    CORE_PRACTICE_QUIZZES: CORE_PRACTICE_QUIZZES,
    WORD_EPISODES: WORD_EPISODES,
    findCoreByText: findCoreByText,
    PREP_VERB_QUIZZES: PREP_VERB_QUIZZES,
    findWordEpisode: findWordEpisode,
    formatWordMemoryCue: formatWordMemoryCue,
    compareWrongVsRight: compareWrongVsRight
  };
})(typeof window !== 'undefined' ? window : globalThis);

