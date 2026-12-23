// 役割: 全ステージで「長文がスラスラ読めるようになるための5工程」と今の工程のつながりを自然に伝える共通ガイド
// 公開する関数: window.EigoFlowStageReadingGuide (READING_STEPS, STAGE_GUIDES, getStageGuide, renderForView)
(function (global) {
  'use strict';

  var READING_STEPS = [
    { step: 1, key: 'vocab', short: '①単語', title: '① 単語マスター' },
    { step: 2, key: 'grammar', short: '②構文解説', title: '② 構文解説' },
    { step: 3, key: 'practice', short: '③構文練習', title: '③ 構文練習' },
    { step: 4, key: 'slash', short: '④単文スラッシュ', title: '④ 単文スラッシュ' },
    { step: 5, key: 'reading', short: '⑤長文', title: '⑤ 長文読解' }
  ];

  var STAGE_GUIDES = {
    viewHome: {
      step: 0,
      badge: '長文が読める5工程',
      text: '5工程の順で進めると長文が読めます。'
    },
    viewKotobaFlow: {
      step: 1,
      badge: '工程① 単語マスター',
      text: '長文の単語を先に覚える工程です。'
    },
    kotoba_lv1: {
      step: 1,
      badge: '工程① 単語の意味マスター',
      text: '単語の意味をつかむ工程です。'
    },
    kotoba_bridge: {
      step: 1,
      badge: '工程① 長文の重要単語を先取り',
      text: '読む前に本文の単語を覚える工程です。'
    },
    kotoba_lv2: {
      step: 1,
      badge: '工程① 単語の定着トレーニング',
      text: '単語の意味を瞬時に出す練習です。'
    },
    viewKumon: {
      step: 2,
      badge: '工程②〜③ 構文の理解と練習',
      text: '英文の型を理解して練習します。'
    },
    kumon_explain: {
      step: 2,
      badge: '工程② 構文解説',
      text: '英文のルール（構文）をつかみます。'
    },
    kumon_drill: {
      step: 3,
      badge: '工程③ 構文練習',
      text: '覚えた構文を使って慣れる工程です。'
    },
    kumon_story: {
      step: 5,
      badge: '工程⑤ 長文ストーリー読解',
      text: '単語と構文の仕上げに物語を読みます。'
    },
    viewEiken: {
      step: 5,
      badge: '長文へつながる英検ステージ',
      text: '5工程の積み上げで本番力を鍛えます。'
    },
    eiken_vocab: {
      step: 1,
      badge: '✏️ 短文・会話4択（語彙・文法）',
      text: '短文や会話に合う語彙・文法を選びます。'
    },
    eiken_dialogue: {
      step: 0,
      badge: '💬 会話（A→Bのやり取り）',
      text: '会話の流れを聞いて自然な返答を選びます。'
    },
    eiken_order: {
      step: 3,
      badge: '工程③ 構文・語順練習',
      text: '英語の語順を体で覚える練習です。'
    },
    eiken_reading: {
      step: 5,
      badge: '工程⑤ 長文読解（ゴール）',
      text: '前から意味をつなげて読み切ります。'
    },
    eiken_listening: {
      step: 0,
      badge: '🎧 リスニング（音で前から理解する）',
      text: '音で英文を前から理解する工程です。'
    },
    eiken_writing: {
      step: 0,
      badge: '✍️ 英作文（構文アウトプット）',
      text: '単語と構文で文を組み立てます。'
    },
    eiken_speaking: {
      step: 0,
      badge: '🗣️ 英語即答トレーニング',
      text: '質問に英語でパッと答える練習です。'
    },
    eiken_mock: {
      step: 0,
      badge: '📝 本番模試（総合まとめ）',
      text: '本番形式で総合力を試します。'
    },
    viewShunkan: {
      step: 3,
      badge: '工程③ 構文を瞬時に使う練習',
      text: '基本構文を瞬時に作る練習です。'
    },
    viewTenseMaster: {
      step: 2,
      badge: '工程② 構文解説（時制・過去分詞）',
      text: '時制（いつの話か）を見分けます。'
    },
    viewG5Talk: {
      step: 0,
      badge: '💬 会話（短い英文を前からつかむ）',
      text: '短い会話をテンポよくつかみます。'
    },
    viewPlay: {
      step: 3,
      badge: '工程③ 弱点の構文・表現を集中練習',
      text: '弱点表現を集中的に固めます。'
    },
    viewDojo: {
      step: 1,
      badge: '工程① 単語の形をしっかり定着',
      text: '単語のつづりと形を定着させます。'
    },
    viewFluencyDojo: {
      step: 0,
      badge: '🗣️ 音読・発音（前からスラスラ処理）',
      text: '声に出して前から読む速さを鍛えます。'
    },
    viewPlacementDiag: {
      step: 0,
      badge: '長文ロードマップの現在地チェック',
      text: '今の実力と不足単元を診断します。'
    },
    viewGrowthHub: {
      step: 0,
      badge: '5工程の積み上げを確認',
      text: '5工程の積み上げを振り返ります。'
    },
    viewScore: {
      step: 0,
      badge: '長文読解への成長記録',
      text: 'これまでの学習記録を確認します。'
    },
    viewSummary: {
      step: 0,
      badge: '今回のステップ完了',
      text: '1ステップ完了！読解力が伸びています。'
    },
    viewAiCoach: {
      step: 2,
      badge: '工程② 疑問を解消するサポート',
      text: '疑問を解消して次に進みましょう。'
    }
  };

  function getStageGuide(viewId, subStage) {
    var key = (subStage && STAGE_GUIDES[subStage]) ? String(subStage) : String(viewId || 'viewHome');
    var info = STAGE_GUIDES[key] || STAGE_GUIDES[viewId] || STAGE_GUIDES.viewHome;
    return {
      key: key,
      step: info.step,
      badge: info.badge,
      text: info.text,
      steps: READING_STEPS
    };
  }

  var CIRCLED_TO_NUM542 = { '①': '1. ', '②': '2. ', '③': '3. ', '④': '4. ', '⑤': '5. ' };
  function sanitizeBulletCircledNumbers(text) {
    return String(text || '').replace(/([①②③④⑤])\s*(?!(?:単語|構文|単文|長文|工程|解説|理解確認|実戦確認|〜))/g, function (_m, ch) {
      return CIRCLED_TO_NUM542[ch] || ch;
    });
  }

  function inferHomeActiveStep(opts) {
    if (opts && Number(opts.currentStep) >= 1 && Number(opts.currentStep) <= 5) {
      return Number(opts.currentStep);
    }
    try {
      if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
        var heroBtn = document.querySelector('#viewHome .p85-main-cta, #p85FocusHome .btn.primary');
        var t = heroBtn ? String(heroBtn.textContent || '') : '';
        if (/長文/.test(t)) return 5;
        if (/スラッシュ/.test(t)) return 4;
        if (/並び替え|語順|構文練習/.test(t)) return 3;
        if (/文法|構文|時制/.test(t)) return 2;
      }
    } catch (_) {}
    return 1;
  }

  function buildStepTrailHtml(activeStep) {
    return READING_STEPS.map(function (st, idx) {
      var isCurrent = activeStep > 0 && st.step === activeStep;
      var isDone = activeStep > 0 && st.step < activeStep;
      var pillStyle = isCurrent
        ? 'display:inline-block;padding:1px 6px;border-radius:999px;background:#0284c7;color:#ffffff;font-weight:800;'
        : (isDone
          ? 'display:inline-block;padding:1px 5px;border-radius:999px;background:#e0f2fe;color:#0369a1;font-weight:700;'
          : 'display:inline-block;padding:1px 5px;border-radius:999px;background:#f1f5f9;color:#475569;font-weight:700;');
      var arrow = idx < READING_STEPS.length - 1
        ? '<span style="color:#94a3b8;margin:0 1px;" aria-hidden="true">→</span>'
        : '';
      return '<span class="p496-step-pill' + (isCurrent ? ' is-current' : '') + '" style="' + pillStyle + '">' + st.short + '</span>' + arrow;
    }).join('');
  }

  var SEEN_STORAGE_KEY581 = 'p581_seen_stage_guides';
  var seenStageSteps581 = Object.create(null);

  function loadSeenSteps581() {
    try {
      if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.getItem === 'function') {
        var raw = sessionStorage.getItem(SEEN_STORAGE_KEY581);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            Object.keys(parsed).forEach(function (k) { if (parsed[k]) seenStageSteps581[k] = true; });
          }
        }
      }
    } catch (_) {}
  }

  function hasSeenStep581(stepKey) {
    loadSeenSteps581();
    return Boolean(seenStageSteps581[stepKey]);
  }

  function markStepSeen581(stepKey) {
    seenStageSteps581[stepKey] = true;
    try {
      if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.setItem === 'function') {
        sessionStorage.setItem(SEEN_STORAGE_KEY581, JSON.stringify(seenStageSteps581));
      }
    } catch (_) {}
  }

  function resetSeenGuides() {
    seenStageSteps581 = Object.create(null);
    try {
      if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.removeItem === 'function') {
        sessionStorage.removeItem(SEEN_STORAGE_KEY581);
      }
    } catch (_) {}
  }

  function renderForView(viewId, opts) {
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function' || typeof document.createElement !== 'function') {
      return null;
    }
    var vid = String(viewId || '');
    if (!vid) return null;
    var root = document.getElementById(vid);
    if (!root) return null;

    var subStage = opts && opts.subStage ? String(opts.subStage) : '';
    var info = getStageGuide(vid, subStage);
    var guideId = 'p496StageReadingGuide_' + vid;
    var box = document.getElementById(guideId);
    if (!box) {
      box = document.createElement('div');
      box.id = guideId;
      box.className = 'p496-reading-guide';
    }
    var isHome = vid === 'viewHome';
    var displayStep542 = isHome ? inferHomeActiveStep(opts) : info.step;
    var shouldExpand581 = true;
    if (!isHome && info.step >= 1) {
      var seenKey581 = 'step_' + info.step;
      if (hasSeenStep581(seenKey581)) {
        shouldExpand581 = false;
      } else {
        shouldExpand581 = true;
        markStepSeen581(seenKey581);
      }
    }
    if (typeof box.setAttribute === 'function') {
      box.setAttribute('data-p496-view', vid);
      box.setAttribute('data-p496-stage', info.key);
      box.setAttribute('data-p496-step', String(isHome ? displayStep542 : info.step));
      box.setAttribute('data-p581-expanded', shouldExpand581 ? '1' : '0');
      box.setAttribute('role', 'note');
    }

    box.style.cssText = isHome
      ? 'margin:0 0 6px;padding:5px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;border-left:3px solid #0284c7;font-size:0.72rem;line-height:1.45;color:#334155;'
      : 'margin:0 0 6px;padding:5px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;border-left:3px solid #0284c7;font-size:0.74rem;line-height:1.4;color:#334155;';

    if (isHome) {
      box.innerHTML =
        '<div class="p496-guide-steps" style="display:flex;align-items:center;flex-wrap:wrap;gap:3px;font-size:0.68rem;margin-bottom:3px;">' +
          '<span style="font-weight:800;color:#0369a1;margin-right:3px;">📖 ' + info.badge + '</span>' +
          buildStepTrailHtml(displayStep542) +
        '</div>' +
        '<div class="p496-guide-text" style="color:#334155;font-weight:600;">' + info.text + '</div>';
    } else {
      box.innerHTML =
        '<details class="p496-guide-fold"' + (shouldExpand581 ? ' open' : '') + '>' +
          '<summary class="p496-guide-summary" style="cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:6px;font-weight:800;color:#0369a1;">' +
            '<span>📖 ' + info.badge + '</span>' +
            '<span class="p496-guide-toggle-hint" style="font-size:0.66rem;font-weight:700;color:#64748b;">▸ 工程ガイド</span>' +
          '</summary>' +
          '<div class="p496-guide-steps" style="display:flex;align-items:center;flex-wrap:wrap;gap:3px;font-size:0.68rem;margin:4px 0 3px;">' +
            buildStepTrailHtml(displayStep542) +
          '</div>' +
          '<div class="p496-guide-text" style="color:#334155;font-weight:600;">' + info.text + '</div>' +
        '</details>';
    }

    if (isHome) {
      var homeHost = (typeof document.querySelector === 'function' && document.querySelector('#viewHome .p85-focus-shell'))
        || document.getElementById('p85FocusHome')
        || root;
      var policyEl = document.getElementById('p700HomeStudyPolicy');
      if (policyEl && policyEl.parentNode === homeHost) {
        if (policyEl.nextSibling !== box && typeof homeHost.insertBefore === 'function') {
          homeHost.insertBefore(box, policyEl.nextSibling);
        }
      } else if (box.parentNode !== homeHost) {
        if (homeHost.firstChild && typeof homeHost.insertBefore === 'function') homeHost.insertBefore(box, homeHost.firstChild);
        else if (typeof homeHost.appendChild === 'function') homeHost.appendChild(box);
      }
    } else if (box.parentNode !== root) {
      if (root.firstChild && typeof root.insertBefore === 'function') root.insertBefore(box, root.firstChild);
      else if (typeof root.appendChild === 'function') root.appendChild(box);
    }
    return box;
  }

  global.EigoFlowStageReadingGuide = {
    READING_STEPS: READING_STEPS,
    STAGE_GUIDES: STAGE_GUIDES,
    sanitizeBulletCircledNumbers: sanitizeBulletCircledNumbers,
    inferHomeActiveStep: inferHomeActiveStep,
    getStageGuide: getStageGuide,
    renderForView: renderForView,
    resetSeenGuides: resetSeenGuides
  };
})(typeof window !== 'undefined' ? window : globalThis);
