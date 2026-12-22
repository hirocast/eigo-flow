// 役割: 単語系6入口・スピーキング系5入口・文法入口の統合ハブバー描画と旧入口互換リダイレクトを提供する
// 公開する関数: window.EigoFlowEntryHubs (registerActions, openVocabHub, openSpeakingHub, openGrammarHub, resolveLegacyRoute, handleHashRoute, renderHubBars, ENTRY_CONSOLIDATION_MAP)
// 依存先: window.EigoFlowStudySuite, window.EigoFlowPhase148, js/app.js (registerActions経由)
(function (global) {
  'use strict';

  var actions = {};

  // #639 & #647: Unified short format names & 4-choice role catalog (zero trademarks)
  var VOCAB_FORMAT_CATALOG = [
    { key: 'stages', shortName: '絵あわせ単語', category: '4択→入力', role: '5段階でじっくり定着＋ドット絵完成（学習順）' },
    { key: 'sprint', shortName: 'スピード4択', category: '大量4択', role: '30〜50語を制限なし→5秒→3秒で大量反復（1日100語向け）' },
    { key: 'quick4', shortName: '3秒4択', category: '即答4択', role: '10語のピンポイント即答タイムアタック' },
    { key: 'rapid', shortName: '落下4択', category: '段階ステップ4択', role: '8.5秒落下4択→文字タイルで段階定着' },
    { key: 'spell', shortName: 'スペル道場', category: 'タイピング', role: '習得済み単語を1回5問ずつ段階タイピング' }
  ];

  var QUESTION_FORMAT_NAMES = {
    vocab_stages: '絵あわせ単語',
    vocab_sprint: 'スピード4択',
    vocab_quick4: '3秒4択',
    vocab_rapid: '落下4択',
    vocab_spell: 'スペル道場',
    listening: 'リスニング応答',
    order: '語順ならべ',
    reading_linked: '連動長文',
    reading_story: 'ストーリー多読',
    writing: '英作文道場',
    grammar: '時制マスター'
  };

  var ENTRY_CONSOLIDATION_MAP = {
    vocab: {
      hubTitle: '📚 単語トレーニング',
      legacyCount: 6,
      consolidatedModes: [
        { mode: 'stages', label: '🎨 絵あわせ単語（5段階）', shortName: '絵あわせ単語', role: '5段階でじっくり定着＋ドット絵完成', oldNames: ['たんご（4択→入力）', 'スモールステップ英単語', '3級単語814語', '5段階練習'] },
        { mode: 'sprint', label: '⚡ スピード4択（30〜50語）', shortName: 'スピード4択', role: '制限なし→5秒→3秒で大量反復', oldNames: ['高速単語スプリント'] },
        { mode: 'quick4', label: '🍊 3秒4択（10語即答）', shortName: '3秒4択', role: '10語ピンポイント即答チェック', oldNames: ['3秒4択', '3秒4択タイムアタック'] },
        { mode: 'rapid', label: '⚡ 落下4択（段階ステップ）', shortName: '落下4択', role: '8.5秒落下4択→文字タイルで段階定着', oldNames: ['1語1秒フラッシュ', '1語1秒・高速単語回転'] },
        { mode: 'bank', label: '📖 全単語帳（5〜3級）', shortName: '全単語帳', role: '5〜3級の語彙一覧と音声確認', oldNames: ['5級 全570語図鑑', '完全単語図鑑'] },
        { mode: 'spell', label: '✍️ スペル道場（5問）', shortName: 'スペル道場', role: '習得済み250語を5問ずつ段階タイピング', oldNames: ['英作文スペル0ミス道場(50語)', '英作文スペル50語'] },
        { mode: 'picture', label: '🖼️ 絵を見て英単語（10問）', shortName: '絵を見て英単語', role: '絵・イラストを見て4択→入力で即答（今日の10問を自動選定）', oldNames: [] },
        { mode: 'gallery', label: '🎨 ごほうび図鑑', shortName: 'ごほうび図鑑', role: '144ドット絵コレクション', oldNames: ['ごほうび図鑑（144ドット絵）'] }
      ]
    },
    speaking: {
      hubTitle: '🗣️ スピーキング・英会話',
      legacyCount: 5,
      consolidatedModes: [
        { mode: 'shunkan', label: '⚡ 瞬間英作文', oldNames: ['瞬間英作文＆自由スピーキング'] },
        { mode: 'g5talk', label: '🟢 基礎英会話', oldNames: ['5級・英会話マスター道場'] },
        { mode: 'fluency', label: '🔥 ペラペラ道場', oldNames: ['ペラペラ道場', '0.5秒脳'] },
        { mode: 'instant', label: '💬 2ステップ発話', oldNames: ['即答英会話'] },
        { mode: 'interview', label: '🎤 3級 二次面接', oldNames: ['3級 二次面接（全10枚）'] }
      ]
    },
    grammar: {
      hubTitle: '🧠 文法・時制マスター',
      legacyCount: 2,
      consolidatedModes: [
        { mode: 'tense', label: '⏱️ 時制・過去分詞マスター', oldNames: ['時制・完了形マスター'] },
        { mode: 'core', label: '🧠 文法イメージ図鑑', oldNames: ['文法イメージ図鑑'] }
      ]
    }
  };

  var LEGACY_ROUTE_ALIASES = {
    vocab: { hub: 'vocab', mode: 'stages' },
    kotoba: { hub: 'vocab', mode: 'stages' },
    words: { hub: 'vocab', mode: 'stages' },
    'vocab-g3': { hub: 'vocab', mode: 'stages' },
    kf: { hub: 'vocab', mode: 'stages' },
    mikan: { hub: 'vocab', mode: 'quick4' },
    quick4: { hub: 'vocab', mode: 'quick4' },
    'vocab-4choice': { hub: 'vocab', mode: 'quick4' },
    sprint: { hub: 'vocab', mode: 'sprint' },
    'vocab-sprint': { hub: 'vocab', mode: 'sprint' },
    'rapid-vocab': { hub: 'vocab', mode: 'rapid' },
    rapid: { hub: 'vocab', mode: 'rapid' },
    'vocab-bank': { hub: 'vocab', mode: 'bank' },
    g5vocab: { hub: 'vocab', mode: 'bank' },
    wordbank: { hub: 'vocab', mode: 'bank' },
    spell: { hub: 'vocab', mode: 'spell' },
    'writing-spell': { hub: 'vocab', mode: 'spell' },
    gallery: { hub: 'vocab', mode: 'gallery' },
    'pixel-art': { hub: 'vocab', mode: 'gallery' },
    art: { hub: 'vocab', mode: 'gallery' },

    speaking: { hub: 'speaking', mode: 'auto' },
    speak: { hub: 'speaking', mode: 'auto' },
    talk: { hub: 'speaking', mode: 'auto' },
    shunkan: { hub: 'speaking', mode: 'shunkan' },
    'instant-comp': { hub: 'speaking', mode: 'shunkan' },
    g5talk: { hub: 'speaking', mode: 'g5talk' },
    'basic-talk': { hub: 'speaking', mode: 'g5talk' },
    fluency: { hub: 'speaking', mode: 'fluency' },
    perapera: { hub: 'speaking', mode: 'fluency' },
    flash: { hub: 'speaking', mode: 'fluency' },
    'instant-speaking': { hub: 'speaking', mode: 'instant' },
    'step-speak': { hub: 'speaking', mode: 'instant' },
    interview: { hub: 'speaking', mode: 'interview' },
    'g3-interview': { hub: 'speaking', mode: 'interview' },

    tense: { hub: 'grammar', mode: 'tense' },
    grammar: { hub: 'grammar', mode: 'tense' },
    'core-logic': { hub: 'grammar', mode: 'core' },
    'grammar-guide': { hub: 'grammar', mode: 'core' },

    story: { hub: 'reading', mode: 'story' },
    reading: { hub: 'reading', mode: 'story' },

    exam: { hub: 'exam', mode: 'menu' },
    eiken: { hub: 'exam', mode: 'menu' },

    typing: { hub: 'typing', mode: 'score' },
    speed: { hub: 'typing', mode: 'score' }
  };

  function resolveLegacyRoute(rawHashOrAlias) {
    var clean = String(rawHashOrAlias || '').trim();
    if (clean.charAt(0) === '#') clean = clean.slice(1);
    var qIdx = clean.indexOf('?');
    var eqIdx = clean.indexOf('=');
    var cutIdx = -1;
    if (qIdx >= 0 && eqIdx >= 0) cutIdx = Math.min(qIdx, eqIdx);
    else cutIdx = Math.max(qIdx, eqIdx);
    if (cutIdx >= 0) clean = clean.slice(0, cutIdx);
    clean = clean.trim().toLowerCase();
    if (!clean) return null;
    return LEGACY_ROUTE_ALIASES[clean] || null;
  }

  function currentGrade(explicitGrade) {
    if (explicitGrade) return String(explicitGrade);
    if (typeof actions.getTargetGrade === 'function') {
      return String(actions.getTargetGrade() || '5');
    }
    return '5';
  }

  function makeEl(doc, tag, props, children) {
    var node = doc.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (k === 'class') node.className = v;
        else if (k === 'onclick' && typeof v === 'function') node.addEventListener('click', v);
        else node.setAttribute(k, String(v));
      });
    }
    if (Array.isArray(children)) {
      children.forEach(function (ch) {
        if (ch === null || ch === undefined || ch === false) return;
        if (typeof ch === 'string' || typeof ch === 'number') {
          node.appendChild(doc.createTextNode(String(ch)));
        } else {
          node.appendChild(ch);
        }
      });
    }
    return node;
  }

  function buildBar(doc, hubId, items, activeKey) {
    var buttons = items.map(function (item) {
      var isActive = item.key === activeKey;
      var cls = 'entry-hub-btn' + (isActive ? ' active' : '');
      return makeEl(doc, 'button', {
        type: 'button',
        class: cls,
        'aria-pressed': isActive ? 'true' : 'false',
        'data-hub-item': item.key,
        onclick: item.onClick
      }, [item.label]);
    });
    return makeEl(doc, 'div', {
      class: 'entry-hub-bar',
      role: 'navigation',
      'aria-label': '関連メニューの切り替え',
      'data-entry-hub': hubId
    }, buttons);
  }

  function upsertBarAfterHeader(container, hubId, barNode) {
    if (!container || typeof container.querySelector !== 'function') return;
    var old = container.querySelector('.entry-hub-bar[data-entry-hub="' + hubId + '"]');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var header = container.querySelector('.between');
    if (header && header.parentNode) {
      header.parentNode.insertBefore(barNode, header.nextSibling);
    } else if (container.firstChild) {
      container.insertBefore(barNode, container.firstChild);
    } else {
      container.appendChild(barNode);
    }
  }

  function openVocabHub(mode, grade) {
    var m = mode || 'stages';
    var g = currentGrade(grade);
    if (m === 'sprint') {
      if (typeof actions.openVocabSprint === 'function') {
        actions.openVocabSprint(g);
      } else if (global.EigoFlowVocabSprint && typeof global.EigoFlowVocabSprint.openHighSpeedVocabSprint === 'function' && global.EigoFlowApp && typeof global.EigoFlowApp.p111Ctx === 'function') {
        global.EigoFlowVocabSprint.openHighSpeedVocabSprint(global.EigoFlowApp.p111Ctx(), g, { batchSize: 30 });
      }
    } else if (m === 'quick4' && typeof actions.openMikanQuiz === 'function') {
      actions.openMikanQuiz(g);
    } else if (m === 'rapid' && typeof actions.openRapidVocab === 'function') {
      actions.openRapidVocab(g);
    } else if (m === 'bank' && typeof actions.openFullVocabBank === 'function') {
      actions.openFullVocabBank(g);
      renderHubBars({ vocab: 'bank' });
    } else if (m === 'spell' && typeof actions.openSpellDojo === 'function') {
      actions.openSpellDojo();
    } else if (m === 'picture' && global.EigoFlowPictureVocab && typeof global.EigoFlowPictureVocab.open === 'function') {
      global.EigoFlowPictureVocab.open({ grade: g });
    } else if (m === 'gallery' && typeof actions.openGallery === 'function') {
      actions.openGallery();
      var stSecG = (typeof document !== 'undefined' ? document.getElementById('kfStagesSection') : null);
      var galSecG = (typeof document !== 'undefined' ? document.getElementById('kfGallerySection') : null);
      if (stSecG) stSecG.hidden = true;
      if (galSecG) galSecG.hidden = false;
      renderHubBars({ vocab: 'gallery' });
    } else if (typeof actions.openVocabStages === 'function') {
      actions.openVocabStages();
      var stSecS = (typeof document !== 'undefined' ? document.getElementById('kfStagesSection') : null);
      var galSecS = (typeof document !== 'undefined' ? document.getElementById('kfGallerySection') : null);
      if (stSecS) stSecS.hidden = false;
      if (galSecS) galSecS.hidden = true;
      renderHubBars({ vocab: 'stages' });
    }
  }

  function openSpeakingHub(mode, grade) {
    var m = mode || 'auto';
    var g = currentGrade(grade);
    if (m === 'auto') {
      m = g === '5' ? 'g5talk' : 'shunkan';
    }
    if (m === 'g5talk' && typeof actions.openG5Talk === 'function') {
      actions.openG5Talk('qa');
      renderHubBars();
    } else if (m === 'fluency' && typeof actions.openFluency === 'function') {
      actions.openFluency('flash');
      renderHubBars();
    } else if (m === 'instant' && typeof actions.openInstantSpeaking === 'function') {
      actions.openInstantSpeaking(g);
    } else if (m === 'interview' && typeof actions.openG3Interview === 'function') {
      actions.openG3Interview();
    } else if (typeof actions.openShunkan === 'function') {
      actions.openShunkan(g);
      renderHubBars();
    }
  }

  function openGrammarHub(mode) {
    var m = mode || 'tense';
    if (m === 'core' && typeof actions.openCoreLogic === 'function') {
      actions.openCoreLogic('grammar');
    } else if (typeof actions.openTenseMaster === 'function') {
      actions.openTenseMaster('timeline');
      renderHubBars();
    }
  }

  function handleHashRoute(hashStr) {
    var route = resolveLegacyRoute(hashStr);
    if (!route) return false;
    var g = currentGrade();
    if (route.hub === 'vocab') {
      openVocabHub(route.mode, g);
    } else if (route.hub === 'speaking') {
      openSpeakingHub(route.mode, g);
    } else if (route.hub === 'grammar') {
      openGrammarHub(route.mode);
    } else if (route.hub === 'reading' && typeof actions.openStoryLibrary === 'function') {
      actions.openStoryLibrary(g);
    } else if (route.hub === 'exam' && typeof actions.openEikenMenu === 'function') {
      actions.openEikenMenu(g);
    } else if (route.hub === 'typing' && typeof actions.openTypingChallenge === 'function') {
      actions.openTypingChallenge(g);
    } else {
      return false;
    }
    try {
      if (typeof history !== 'undefined' && typeof location !== 'undefined' && typeof history.replaceState === 'function') {
        history.replaceState(null, '', String(location.pathname || '') + String(location.search || ''));
      }
    } catch (_) {}
    return true;
  }

  function vocabItems() {
    return [
      { key: 'stages', label: '🎨 絵あわせ単語（5段階）', onClick: function () { openVocabHub('stages'); } },
      { key: 'sprint', label: '⚡ スピード4択（30〜50語）', onClick: function () { openVocabHub('sprint'); } },
      { key: 'quick4', label: '🍊 3秒4択（10語即答）', onClick: function () { openVocabHub('quick4'); } },
      { key: 'rapid', label: '⚡ 落下4択（段階ステップ）', onClick: function () { openVocabHub('rapid'); } },
      { key: 'bank', label: '📖 全単語帳（5〜3級）', onClick: function () { openVocabHub('bank'); } },
      { key: 'spell', label: '✍️ スペル道場（5問）', onClick: function () { openVocabHub('spell'); } },
      { key: 'picture', label: '🖼️ 絵を見て英単語（10問）', onClick: function () { openVocabHub('picture'); } },
      { key: 'gallery', label: '🎨 ごほうび図鑑', onClick: function () { openVocabHub('gallery'); } }
    ];
  }

  function buildVocabRoleGuide(doc) {
    var guide = doc.createElement('div');
    guide.className = 'p639-vocab-role-guide';
    guide.style.cssText = 'font-size:0.72rem;color:#475569;margin:4px 0 8px;line-height:1.45;';
    guide.textContent = '💡 出題形式の使い分け：絵あわせ単語＝学習順でじっくり5段階｜スピード4択＝30〜50語を制限なし→3秒で大量反復｜3秒4択＝10語即答｜落下4択（段階ステップ）＝単語の定着度で8.5秒4択・文字タイル・入力が自動切替｜スペル道場＝習得済み5問';
    return guide;
  }

  function renderHubBars(activeOverrides) {
    if (typeof document === 'undefined') return;
    var doc = document;
    var activeVocab = (activeOverrides && activeOverrides.vocab) || 'stages';

    var kfLobby = doc.getElementById('kfLobby');
    if (kfLobby) {
      var oldAcc = kfLobby.querySelector('#p558VocabOtherFormats');
      if (oldAcc && oldAcc.parentNode) oldAcc.parentNode.removeChild(oldAcc);
      var oldVocab = kfLobby.querySelector('.entry-hub-bar[data-entry-hub="vocab"]');
      if (oldVocab && oldVocab.parentNode) oldVocab.parentNode.removeChild(oldVocab);
      var oldGuide = kfLobby.querySelector('.p639-vocab-role-guide');
      if (oldGuide && oldGuide.parentNode) oldGuide.parentNode.removeChild(oldGuide);
      var vocabBar = buildBar(doc, 'vocab', vocabItems(), activeVocab);
      var vocabGuide = buildVocabRoleGuide(doc);
      var otherAcc = doc.createElement('details');
      otherAcc.id = 'p558VocabOtherFormats';
      otherAcc.className = 'p558-kf-accordion';
      var otherSum = doc.createElement('summary');
      otherSum.className = 'p558-kf-accordion-summary';
      otherSum.textContent = '📂 ほかの形式・ごほうび図鑑をえらぶ（8形式）';
      var otherBody = doc.createElement('div');
      otherBody.style.cssText = 'margin-top:8px;';
      otherBody.appendChild(vocabBar);
      otherBody.appendChild(vocabGuide);
      otherAcc.appendChild(otherSum);
      otherAcc.appendChild(otherBody);
      kfLobby.appendChild(otherAcc);
    }

    var g5TabVocab = doc.getElementById('g5TabVocab');
    if (g5TabVocab) {
      var oldBank = g5TabVocab.querySelector('.entry-hub-bar[data-entry-hub="vocab-bank"]');
      if (oldBank && oldBank.parentNode) oldBank.parentNode.removeChild(oldBank);
      var bankBar = buildBar(doc, 'vocab-bank', vocabItems(), 'bank');
      if (bankBar && bankBar.style) {
        bankBar.style.flexWrap = 'wrap';
        bankBar.style.overflowX = 'visible';
      }
      if (g5TabVocab.firstChild) g5TabVocab.insertBefore(bankBar, g5TabVocab.firstChild);
      else g5TabVocab.appendChild(bankBar);
    }

    var speakingItems = function () {
      return [
        { key: 'shunkan', label: '⚡ 瞬間英作文（約2〜3分・声なしOK）', onClick: function () { openSpeakingHub('shunkan'); } },
        { key: 'g5talk', label: '🟢 基礎英会話（約2〜3分・声なしOK）', onClick: function () { openSpeakingHub('g5talk'); } },
        { key: 'fluency', label: '🔥 ペラペラ道場（約2〜3分・声なしOK）', onClick: function () { openSpeakingHub('fluency'); } },
        { key: 'instant', label: '💬 2ステップ発話（約2〜3分・声なしOK）', onClick: function () { openSpeakingHub('instant'); } },
        { key: 'interview', label: '🎤 3級 二次面接（約5分・声なしOK）', onClick: function () { openSpeakingHub('interview'); } }
      ];
    };
    var buildSpeakingGuide = function () {
      var note = doc.createElement('div');
      note.className = 'p528-speaking-guide';
      note.style.cssText = 'font-size:0.72rem;color:#475569;margin:4px 0 8px;line-height:1.45;';
      note.textContent = '💡 全メニュー：マイク任意・声なし代替（キーボード入力／確認モード）対応・開始前案内つき';
      return note;
    };

    var viewShunkan = doc.getElementById('viewShunkan');
    if (viewShunkan) {
      var shHubSlot = doc.getElementById('p283ShHubBarSlot');
      var shBar = buildBar(doc, 'speaking-shunkan', speakingItems(), 'shunkan');
      if (shHubSlot) {
        shHubSlot.innerHTML = '';
        shHubSlot.appendChild(shBar);
        shHubSlot.appendChild(buildSpeakingGuide());
      } else {
        upsertBarAfterHeader(viewShunkan, 'speaking-shunkan', shBar);
      }
    }
    var viewG5Talk = doc.getElementById('viewG5Talk');
    if (viewG5Talk) {
      var spG5Bar = buildBar(doc, 'speaking-g5talk', speakingItems(), 'g5talk');
      var vocabTabEl = doc.getElementById('g5TabVocab');
      if (vocabTabEl && !vocabTabEl.hidden) spG5Bar.hidden = true;
      var g5HubSlot = doc.getElementById('g5TalkHubSlot');
      if (g5HubSlot) {
        var oldSpG5 = viewG5Talk.querySelector('.entry-hub-bar[data-entry-hub="speaking-g5talk"]');
        if (oldSpG5 && oldSpG5.parentNode) oldSpG5.parentNode.removeChild(oldSpG5);
        g5HubSlot.innerHTML = '';
        g5HubSlot.appendChild(spG5Bar);
      } else {
        upsertBarAfterHeader(viewG5Talk, 'speaking-g5talk', spG5Bar);
      }
    }
    var viewFluencyDojo = doc.getElementById('viewFluencyDojo');
    if (viewFluencyDojo) {
      var flCard = viewFluencyDojo.querySelector('.card') || viewFluencyDojo;
      var flHubBar = buildBar(doc, 'speaking-fluency', speakingItems(), 'fluency');
      var flTabsEl = doc.getElementById('flTabFlash') && doc.getElementById('flTabFlash').parentNode;
      flHubBar.hidden = !flTabsEl || Boolean(flTabsEl.hidden);
      upsertBarAfterHeader(flCard, 'speaking-fluency', flHubBar);
    }

    var viewTenseMaster = doc.getElementById('viewTenseMaster');
    if (viewTenseMaster) {
      var tmShell = viewTenseMaster.querySelector('.tm-shell') || viewTenseMaster;
      var grammarBar = buildBar(doc, 'grammar-tense', [
        { key: 'tense', label: '⏱️ 時制・過去分詞マスター', onClick: function () { openGrammarHub('tense'); } },
        { key: 'core', label: '🧠 文法イメージ図鑑', onClick: function () { openGrammarHub('core'); } }
      ], 'tense');
      upsertBarAfterHeader(tmShell, 'grammar-tense', grammarBar);
    }
  }

  function registerActions(handlers) {
    actions = Object.assign({}, actions, handlers || {});
  }

  var api = {
    registerActions: registerActions,
    openVocabHub: openVocabHub,
    openSpeakingHub: openSpeakingHub,
    openGrammarHub: openGrammarHub,
    resolveLegacyRoute: resolveLegacyRoute,
    handleHashRoute: handleHashRoute,
    renderHubBars: renderHubBars,
    ENTRY_CONSOLIDATION_MAP: ENTRY_CONSOLIDATION_MAP,
    VOCAB_FORMAT_CATALOG: VOCAB_FORMAT_CATALOG,
    QUESTION_FORMAT_NAMES: QUESTION_FORMAT_NAMES
  };

  if (typeof window !== 'undefined') window.EigoFlowEntryHubs = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowEntryHubs = api;
})(typeof window !== 'undefined' ? window : globalThis);
