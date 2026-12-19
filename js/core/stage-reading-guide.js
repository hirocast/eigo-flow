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
      text: '単語→構文解説→構文練習→単文スラッシュ→長文の順に進めると、無理なく長文がスラスラ読めるようになります。'
    },
    viewKotobaFlow: {
      step: 1,
      badge: '工程① 単語マスター',
      text: '長文に出てくる単語の意味を先に覚える工程です。単語で立ち止まらなくなると、次の構文・長文が一気に読みやすくなります。'
    },
    kotoba_lv1: {
      step: 1,
      badge: '工程① 単語の意味マスター',
      text: 'まずは単語の意味をしっかりつかむ工程です。意味がパッと浮かぶようになると、次の構文練習や長文に集中できます。'
    },
    kotoba_bridge: {
      step: 1,
      badge: '工程① 長文の重要単語を先取り',
      text: 'これから読む長文に出てくる単語を先にマスターする工程です。本文に入る前に知っておくと、内容がスッと頭に入ります。'
    },
    kotoba_lv2: {
      step: 1,
      badge: '工程① 単語の定着トレーニング',
      text: '単語を見て瞬時に意味が出るように固める工程です。反応が速くなるほど、長文を止まらずに読み進められます。'
    },
    viewKumon: {
      step: 2,
      badge: '工程②〜③ 構文の理解と練習',
      text: '英文のしくみ（構文）を1つずつ理解して練習する工程です。文の型が見抜けると、長い英文もかたまりで読めます。'
    },
    kumon_explain: {
      step: 2,
      badge: '工程② 構文解説',
      text: 'まず英文のルール（構文）をつかむ工程です。「誰が・どうする」の型を知っておくと、長文の組み立てが一目で見えます。'
    },
    kumon_drill: {
      step: 3,
      badge: '工程③ 構文練習',
      text: '覚えた構文を自分の手で使って慣れる工程です。型が身につくと、次の単文スラッシュや長文がスラスラ進みます。'
    },
    kumon_story: {
      step: 5,
      badge: '工程⑤ 長文ストーリー読解',
      text: '単語と構文の仕上げとして物語を読む工程です。これまで積み上げた力が「英語のまま読めた！」に変わるゴールです。'
    },
    viewEiken: {
      step: 5,
      badge: '長文へつながる英検ステージ',
      text: '英検の得点は「単語→構文→単文スラッシュ→長文」の積み上げで作ります。今のパートが長文のどこに効くか意識して進めよう。'
    },
    eiken_vocab: {
      step: 1,
      badge: '工程① 単語・熟語（長文の土台）',
      text: '長文や会話の土台になる単語・熟語を固める工程です。語彙が増えるほど、長文のヒントを正確につかめます。'
    },
    eiken_order: {
      step: 3,
      badge: '工程③ 構文・語順練習',
      text: '英語の語順（構文）を体で覚える練習工程です。語順がわかると、長文を返り読みせず前から理解できるようになります。'
    },
    eiken_reading: {
      step: 5,
      badge: '工程⑤ 長文読解（ゴール）',
      text: '単語・構文・単文スラッシュの集大成となる長文工程です。前からかたまりごとに意味をつなげて、スラスラ読み切ろう。'
    },
    eiken_listening: {
      step: 0,
      badge: '🎧 リスニング（音で前から理解する）',
      text: '音のリズムで英文を前からそのまま理解する工程です。返り読みしない処理力が鍛えられ、長文を読む速さにも直結します。'
    },
    eiken_writing: {
      step: 0,
      badge: '✍️ 英作文（構文アウトプット）',
      text: '覚えた単語と構文を使って自分で文を組み立てる工程です。書ける構文は、長文に出てきたときも一瞬で読めます。'
    },
    eiken_mock: {
      step: 0,
      badge: '📝 本番模試（総合まとめ）',
      text: '単語・構文・長文の力を本番形式でまとめて試す仕上げ工程です。身につけた手順どおりに前から読み進めよう。'
    },
    viewShunkan: {
      step: 3,
      badge: '工程③ 構文を瞬時に使う練習',
      text: '基本の構文をパッと組み立てる練習工程です。文の型を反射的に使えるようになると、長文の構造も一瞬で見抜けます。'
    },
    viewTenseMaster: {
      step: 2,
      badge: '工程② 構文解説（時制・過去分詞）',
      text: '「いつ起きたか（時制）」の構文を見分ける工程です。時間の流れがつかめると、長文のストーリー展開が迷わず読めます。'
    },
    viewG5Talk: {
      step: 0,
      badge: '💬 会話（短い英文を前からつかむ）',
      text: '短いやりとりをテンポよく理解する工程です。会話文を前からそのままつかむ力は、そのまま長文やリスニングの土台になります。'
    },
    viewPlay: {
      step: 3,
      badge: '工程③ 弱点の構文・表現を集中練習',
      text: 'つまずきやすい表現を集中的に固める工程です。弱点を1つ消すたびに、長文で止まる回数が減っていきます。'
    },
    viewDojo: {
      step: 1,
      badge: '工程① 単語の形をしっかり定着',
      text: '単語のつづりと見た目を焼き付ける工程です。単語の形を一瞬で見分けられると、長文を読む目が止まらなくなります。'
    },
    viewFluencyDojo: {
      step: 0,
      badge: '🗣️ 音読・発音（前からスラスラ処理）',
      text: '声に出して英文を前からかたまりで処理する工程です。英語の語順のまま理解するスピードがつき、長文がスラスラ読めます。'
    },
    viewPlacementDiag: {
      step: 0,
      badge: '長文ロードマップの現在地チェック',
      text: '長文が読めるようになるまでの現在地を確かめる診断です。足りない単語・構文から順番にムダなく補えます。'
    },
    viewGrowthHub: {
      step: 0,
      badge: '5工程の積み上げを確認',
      text: '単語・構文・単文スラッシュ・長文の積み上げを振り返る画面です。毎日の1ステップが長文をスラスラ読む力につながっています。'
    },
    viewScore: {
      step: 0,
      badge: '長文読解への成長記録',
      text: '単語から長文までの学習記録を確かめる画面です。積み上げた分だけ、長い英文を読むのがラクになっていきます。'
    },
    viewSummary: {
      step: 0,
      badge: '今回のステップ完了',
      text: '1ステップ完了！単語→構文→単文スラッシュ→長文の積み上げが、確実に「スラスラ読める力」につながっています。'
    },
    viewAiCoach: {
      step: 2,
      badge: '工程② 疑問を解消するサポート',
      text: 'わからない単語や構文のモヤモヤを解消する工程です。疑問をつぶしておくと、次の長文がぐっと読みやすくなります。'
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
    if (typeof box.setAttribute === 'function') {
      box.setAttribute('data-p496-view', vid);
      box.setAttribute('data-p496-stage', info.key);
      box.setAttribute('data-p496-step', String(isHome ? displayStep542 : info.step));
      box.setAttribute('role', 'note');
    }

    box.style.cssText = isHome
      ? 'margin:0 0 6px;padding:5px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;border-left:3px solid #0284c7;font-size:0.72rem;line-height:1.45;color:#334155;'
      : 'margin:0 0 8px;padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;border-left:3px solid #0284c7;font-size:0.74rem;line-height:1.45;color:#334155;';

    box.innerHTML =
      '<div class="p496-guide-steps" style="display:flex;align-items:center;flex-wrap:wrap;gap:3px;font-size:0.68rem;margin-bottom:3px;">' +
        '<span style="font-weight:800;color:#0369a1;margin-right:3px;">📖 ' + info.badge + '</span>' +
        buildStepTrailHtml(displayStep542) +
      '</div>' +
      '<div class="p496-guide-text" style="color:#334155;font-weight:600;">' + info.text + '</div>';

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
    renderForView: renderForView
  };
})(typeof window !== 'undefined' ? window : globalThis);
