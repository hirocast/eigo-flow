// 役割: 絵・イラストを見て英単語を答える全画面ゲーム（4択→入力・音声の段階ステップ、今日の10問自動選定）
// 公開する関数: window.EigoFlowPictureVocab.{DECK, pickTodayDeck, buildChoices, gradeAnswer, renderPixelCanvas, open, getModeForWord}
// 依存先: window.EIGO_FLOW_PIXEL_ART（任意・144ドット絵再利用）, window.EigoFlowApp（音声/効果音/目標級取得・任意）
(function (global) {
  'use strict';

  var STORAGE_KEY = 'eigo_flow_pic_vocab_v1';
  var RESUME_KEY = 'eigo_flow_pic_vocab_resume_v1';

  function loadResume(targetGrade) {
    if (global.__EIGO_FLOW_READONLY__) return null;
    try {
      if (typeof localStorage === 'undefined') return null;
      var raw = localStorage.getItem(RESUME_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !Array.isArray(d.queueIds) || !(d.idx > 0 && d.idx < d.queueIds.length)) return null;
      if (targetGrade && d.grade && String(d.grade) !== String(targetGrade)) return null;
      return d;
    } catch (_) { return null; }
  }

  function saveResume(sess, targetGrade) {
    if (global.__EIGO_FLOW_READONLY__ || !sess || sess.done || !Array.isArray(sess.queue) || !sess.queue.length) return false;
    var doneIdx = sess.feedback ? Math.min(sess.queue.length, sess.idx + 1) : sess.idx;
    if (doneIdx <= 0 || doneIdx >= sess.queue.length) return false;
    try {
      if (typeof localStorage === 'undefined') return false;
      var payload = {
        grade: String(targetGrade || '5'),
        queueIds: sess.queue.map(function (it) { return it && it.id; }).filter(Boolean),
        idx: doneIdx,
        okCnt: Number(sess.okCnt) || 0,
        missedIds: (sess.missed || []).map(function (it) { return it && it.id; }).filter(Boolean),
        savedAt: Date.now()
      };
      localStorage.setItem(RESUME_KEY, JSON.stringify(payload));
      return true;
    } catch (_) { return false; }
  }

  function clearResume() {
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(RESUME_KEY); } catch (_) {}
  }
  var BATCH_SIZE = 10;

  // 60 copyright-free visual cards (36 reusing EIGO_FLOW_PIXEL_ART + 24 universal non-ZWJ emojis)
  var DECK = [
    { id: 'pv_flower', en: 'flower', ja: '花', grade: '5', cat: '自然', artId: 132, emoji: '🌸' },
    { id: 'pv_duck', en: 'duck', ja: 'アヒル', grade: '5', cat: '動物', artId: 133, emoji: '🦆' },
    { id: 'pv_fish', en: 'fish', ja: '魚', grade: '5', cat: '動物', artId: 134, emoji: '🐟' },
    { id: 'pv_house', en: 'house', ja: '家', grade: '5', cat: '場所', artId: 135, emoji: '🏠', accept: ['home'] },
    { id: 'pv_car', en: 'car', ja: '車', grade: '5', cat: '乗り物', artId: 136, emoji: '🚗' },
    { id: 'pv_snowman', en: 'snowman', ja: '雪だるま', grade: '5', cat: '季節', artId: 137, emoji: '⛄' },
    { id: 'pv_banana', en: 'banana', ja: 'バナナ', grade: '5', cat: '食べ物', artId: 138, emoji: '🍌' },
    { id: 'pv_present', en: 'present', ja: 'プレゼント', grade: '5', cat: '持ち物', artId: 139, emoji: '🎁', accept: ['gift'] },
    { id: 'pv_crown', en: 'crown', ja: '王冠', grade: '4', cat: '持ち物', artId: 140, emoji: '👑' },
    { id: 'pv_umbrella', en: 'umbrella', ja: '傘', grade: '5', cat: '持ち物', artId: 141, emoji: '☂️' },
    { id: 'pv_tree', en: 'tree', ja: '木', grade: '5', cat: '自然', artId: 142, emoji: '🌳' },
    { id: 'pv_treasure', en: 'treasure', ja: '宝物', grade: '3', cat: '持ち物', artId: 143, emoji: '💎' },
    { id: 'pv_strawberry', en: 'strawberry', ja: 'いちご', grade: '5', cat: '食べ物', artId: 1, emoji: '🍓' },
    { id: 'pv_cat', en: 'cat', ja: 'ねこ', grade: '5', cat: '動物', artId: 2, emoji: '🐱' },
    { id: 'pv_star', en: 'star', ja: '星', grade: '5', cat: '自然', artId: 121, emoji: '⭐' },
    { id: 'pv_dog', en: 'dog', ja: 'いぬ', grade: '5', cat: '動物', artId: 110, emoji: '🐶' },
    { id: 'pv_balloon', en: 'balloon', ja: 'ふうせん', grade: '4', cat: '持ち物', artId: 114, emoji: '🎈' },
    { id: 'pv_watermelon', en: 'watermelon', ja: 'すいか', grade: '5', cat: '食べ物', artId: 38, emoji: '🍉' },
    { id: 'pv_orange', en: 'orange', ja: 'オレンジ・みかん', grade: '5', cat: '食べ物', artId: 112, emoji: '🍊' },
    { id: 'pv_grape', en: 'grape', ja: 'ぶどう', grade: '5', cat: '食べ物', artId: 107, emoji: '🍇', accept: ['grapes'] },
    { id: 'pv_cherry', en: 'cherry', ja: 'さくらんぼ', grade: '5', cat: '食べ物', artId: 81, emoji: '🍒', accept: ['cherries'] },
    { id: 'pv_icecream', en: 'ice cream', ja: 'アイスクリーム', grade: '5', cat: '食べ物', artId: 56, emoji: '🍦' },
    { id: 'pv_toast', en: 'bread', ja: 'パン', grade: '5', cat: '食べ物', artId: 119, emoji: '🍞', accept: ['toast'] },
    { id: 'pv_pig', en: 'pig', ja: 'ぶた', grade: '5', cat: '動物', artId: 33, emoji: '🐷' },
    { id: 'pv_sheep', en: 'sheep', ja: 'ひつじ', grade: '5', cat: '動物', artId: 106, emoji: '🐑' },
    { id: 'pv_mouse', en: 'mouse', ja: 'ねずみ', grade: '5', cat: '動物', artId: 118, emoji: '🐭' },
    { id: 'pv_apple', en: 'apple', ja: 'りんご', grade: '5', cat: '食べ物', artId: 32, emoji: '🍎' },
    { id: 'pv_cactus', en: 'desert', ja: 'さばく・サボテン', grade: '3', cat: '自然', artId: 103, emoji: '🌵', accept: ['cactus'] },
    { id: 'pv_snail', en: 'snail', ja: 'かたつむり', grade: '4', cat: '動物', artId: 39, emoji: '🐌' },
    { id: 'pv_bee', en: 'bee', ja: 'みつばち', grade: '4', cat: '動物', artId: 105, emoji: '🐝' },
    { id: 'pv_bus', en: 'bus', ja: 'バス', grade: '5', cat: '乗り物', artId: 120, emoji: '🚌' },
    { id: 'pv_sunflower', en: 'sunflower', ja: 'ひまわり', grade: '4', cat: '自然', artId: 5, emoji: '🌻' },
    { id: 'pv_pizza', en: 'pizza', ja: 'ピザ', grade: '5', cat: '食べ物', artId: 116, emoji: '🍕' },
    { id: 'pv_police', en: 'police', ja: '警察・パトカー', grade: '4', cat: '乗り物', artId: 86, emoji: '🚓', accept: ['police car'] },
    { id: 'pv_crab', en: 'crab', ja: 'かに', grade: '4', cat: '動物', artId: 111, emoji: '🦀' },
    { id: 'pv_candy', en: 'candy', ja: 'キャンディ・あめ', grade: '5', cat: '食べ物', artId: 35, emoji: '🍬' },
    { id: 'pv_school', en: 'school', ja: '学校', grade: '5', cat: '場所', emoji: '🏫' },
    { id: 'pv_library', en: 'library', ja: '図書館', grade: '5', cat: '場所', emoji: '📚' },
    { id: 'pv_hospital', en: 'hospital', ja: '病院', grade: '4', cat: '場所', emoji: '🏥' },
    { id: 'pv_station', en: 'station', ja: '駅', grade: '5', cat: '場所', emoji: '🚉' },
    { id: 'pv_airport', en: 'airport', ja: '空港', grade: '4', cat: '場所', emoji: '✈️' },
    { id: 'pv_mountain', en: 'mountain', ja: '山', grade: '5', cat: '自然', emoji: '🏔️' },
    { id: 'pv_ocean', en: 'ocean', ja: '海', grade: '4', cat: '自然', emoji: '🌊', accept: ['sea'] },
    { id: 'pv_bridge', en: 'bridge', ja: '橋', grade: '4', cat: '場所', emoji: '🌉' },
    { id: 'pv_bicycle', en: 'bicycle', ja: '自転車', grade: '5', cat: '乗り物', emoji: '🚲', accept: ['bike'] },
    { id: 'pv_guitar', en: 'guitar', ja: 'ギター', grade: '5', cat: '持ち物', emoji: '🎸' },
    { id: 'pv_camera', en: 'camera', ja: 'カメラ', grade: '5', cat: '持ち物', emoji: '📷' },
    { id: 'pv_clock', en: 'clock', ja: '時計', grade: '5', cat: '持ち物', emoji: '⏰', accept: ['watch'] },
    { id: 'pv_key', en: 'key', ja: 'カギ', grade: '4', cat: '持ち物', emoji: '🔑' },
    { id: 'pv_letter', en: 'letter', ja: '手紙', grade: '5', cat: '持ち物', emoji: '✉️', accept: ['mail'] },
    { id: 'pv_map', en: 'map', ja: '地図', grade: '4', cat: '持ち物', emoji: '🗺️' },
    { id: 'pv_bag', en: 'bag', ja: 'カバン', grade: '5', cat: '持ち物', emoji: '🎒', accept: ['backpack'] },
    { id: 'pv_shoes', en: 'shoes', ja: 'くつ', grade: '5', cat: '持ち物', emoji: '👟', accept: ['shoe'] },
    { id: 'pv_hat', en: 'hat', ja: 'ぼうし', grade: '5', cat: '持ち物', emoji: '🎩', accept: ['cap'] },
    { id: 'pv_cake', en: 'cake', ja: 'ケーキ', grade: '5', cat: '食べ物', emoji: '🍰' },
    { id: 'pv_kitchen', en: 'kitchen', ja: '台所・キッチン', grade: '4', cat: '場所', emoji: '🍳' },
    { id: 'pv_rain', en: 'rain', ja: '雨', grade: '5', cat: '自然', emoji: '🌧️', accept: ['rainy'] },
    { id: 'pv_sun', en: 'sun', ja: '太陽', grade: '5', cat: '自然', emoji: '☀️', accept: ['sunny'] },
    { id: 'pv_moon', en: 'moon', ja: '月', grade: '5', cat: '自然', emoji: '🌙' },
    { id: 'pv_soccer', en: 'soccer', ja: 'サッカー', grade: '5', cat: 'スポーツ', emoji: '⚽', accept: ['football'] }
  ];

  function loadProgress() {
    try {
      if (typeof localStorage === 'undefined') return {};
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveProgress(prog) {
    if (global.__EIGO_FLOW_READONLY__) return false;
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prog || {}));
      return true;
    } catch (_) {
      return false;
    }
  }

  function normalizeText(str) {
    return String(str || '').toLowerCase().replace(/[^a-z\s]/g, '').replace(/\s+/g, ' ').trim();
  }

  function getModeForWord(item, progress) {
    var rec = progress && item ? progress[item.id] : null;
    var ok = rec ? (Number(rec.ok) || 0) : 0;
    return ok >= 2 ? 'type' : 'choice';
  }

  function gradeAnswer(item, rawInput) {
    if (!item) return false;
    var norm = normalizeText(rawInput);
    if (!norm) return false;
    if (norm === normalizeText(item.en)) return true;
    var alts = Array.isArray(item.accept) ? item.accept : [];
    for (var i = 0; i < alts.length; i++) {
      if (norm === normalizeText(alts[i])) return true;
    }
    return false;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pickTodayDeck(progress, count, targetGrade) {
    var prog = progress && typeof progress === 'object' ? progress : {};
    var n = Math.min(DECK.length, Math.max(1, Number(count) || BATCH_SIZE));
    var g = String(targetGrade || '5');
    var scored = DECK.map(function (item, idx) {
      var rec = prog[item.id] || null;
      var miss = rec ? (Number(rec.miss) || 0) : 0;
      var ok = rec ? (Number(rec.ok) || 0) : 0;
      var lastAt = rec ? (Number(rec.lastAt) || 0) : 0;
      // Priority: 1) previously missed, 2) unseen (target grade first), 3) lower ok & older
      var tier = miss > ok ? 0 : (!rec ? (item.grade === g ? 1 : 2) : 3);
      return { item: item, tier: tier, ok: ok, lastAt: lastAt, jitter: Math.random(), idx: idx };
    });
    scored.sort(function (a, b) {
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (a.ok !== b.ok) return a.ok - b.ok;
      if (a.lastAt !== b.lastAt) return a.lastAt - b.lastAt;
      return a.jitter - b.jitter;
    });
    return scored.slice(0, n).map(function (x) { return x.item; });
  }

  function buildChoices(item, pool) {
    var src = Array.isArray(pool) && pool.length >= 4 ? pool : DECK;
    var sameCat = shuffle(src.filter(function (x) { return x.id !== item.id && x.cat === item.cat; }));
    var others = shuffle(src.filter(function (x) { return x.id !== item.id && x.cat !== item.cat; }));
    var distractors = [];
    var seenEn = {};
    seenEn[normalizeText(item.en)] = true;
    var candidates = sameCat.concat(others);
    for (var i = 0; i < candidates.length && distractors.length < 3; i++) {
      var k = normalizeText(candidates[i].en);
      if (seenEn[k]) continue;
      seenEn[k] = true;
      distractors.push(candidates[i]);
    }
    return shuffle([item].concat(distractors));
  }

  function buildMaskHint(en) {
    return String(en || '').split(' ').map(function (w) {
      if (w.length <= 1) return w;
      return w.charAt(0) + ' ' + new Array(w.length).join('_ ').trim();
    }).join('   ');
  }

  function renderPixelCanvas(canvas, artId) {
    if (!canvas || !artId || !global.EIGO_FLOW_PIXEL_ART) return false;
    var pa = global.EIGO_FLOW_PIXEL_ART;
    if (typeof pa.getArt !== 'function') return false;
    var art = pa.getArt(artId);
    if (!art || !art.grid || !art.W || !art.H) return false;
    var ctx2d = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx2d) return false;
    var size = canvas.width || 160;
    ctx2d.clearRect(0, 0, size, size);
    ctx2d.fillStyle = '#f8fafc';
    ctx2d.fillRect(0, 0, size, size);
    var cellW = size / art.W;
    var cellH = size / art.H;
    var hex = pa.HEX || [];
    for (var i = 0; i < art.grid.length; i++) {
      var v = art.grid[i];
      if (!v) continue;
      var color = typeof v === 'number' ? (hex[v - 1] || '#334155') : String(v);
      var x = i % art.W;
      var y = Math.floor(i / art.W);
      ctx2d.fillStyle = color;
      ctx2d.fillRect(Math.floor(x * cellW), Math.floor(y * cellH), Math.ceil(cellW), Math.ceil(cellH));
    }
    return true;
  }

  function speakWord(word) {
    try {
      if (global.EigoFlowApp && typeof global.EigoFlowApp.speakNow === 'function') {
        global.EigoFlowApp.speakNow(word, 0.96);
        return;
      }
      if (typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance === 'function') {
        var u = new SpeechSynthesisUtterance(word);
        u.lang = 'en-US';
        u.rate = 0.95;
        speechSynthesis.speak(u);
      }
    } catch (_) {}
  }

  function isSoundAllowed() {
    try {
      if (typeof document !== 'undefined') {
        var sb = document.getElementById('btnSound');
        if (sb && sb.getAttribute('aria-pressed') === 'false') return false;
        var silent = document.getElementById('hdrSilentBtn');
        if (silent && silent.getAttribute('aria-pressed') === 'true') return false;
      }
    } catch (_) {}
    return true;
  }

  function playSfx(kind) {
    try {
      if (!isSoundAllowed()) return;
      var sfx = global.EigoFlowApp && global.EigoFlowApp.sfx;
      if (sfx && typeof sfx[kind] === 'function') sfx[kind]();
    } catch (_) {}
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs && typeof attrs === 'object') {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'style') node.style.cssText = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') node[k] = v;
        else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child == null || child === false) continue;
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(document.createTextNode(String(child)));
      } else {
        node.appendChild(child);
      }
    }
    return node;
  }

  function open(opts) {
    if (typeof document === 'undefined' || !document.body) return null;
    var options = opts || {};
    var targetGrade = String(options.grade || (global.EigoFlowApp && global.EigoFlowApp.targetGrade) || '5');
    var progress = loadProgress();
    var dlg = document.getElementById('p226PictureVocabDlg');
    if (!dlg) {
      dlg = el('dialog', { id: 'p226PictureVocabDlg', class: 'dlg ef-fullscreen-sheet' });
      document.body.appendChild(dlg);
    }

    var session = null;
    var activeRecog = null;
    var returnViewId = (global.EigoFlowLeaveGuard && typeof global.EigoFlowLeaveGuard.captureReturnView === 'function')
      ? global.EigoFlowLeaveGuard.captureReturnView()
      : null;

    function closeAndRestore() {
      stopRecog();
      if (typeof dlg.close === 'function') {
        try { dlg.close(); } catch (_) {}
      }
      if (dlg && typeof dlg.removeAttribute === 'function') dlg.removeAttribute('open');
      if (returnViewId && global.EigoFlowLeaveGuard && typeof global.EigoFlowLeaveGuard.restoreReturnView === 'function') {
        global.EigoFlowLeaveGuard.restoreReturnView(returnViewId);
      }
    }

    function requestClose() {
      var ans = (session && !session.done) ? (session.feedback ? session.idx + 1 : session.idx) : 0;
      if (session && !session.done && ans < session.queue.length) {
        var isRo = !!global.__EIGO_FLOW_READONLY__;
        var hasProgress = ans > 0;
        var onLeave = function () { if (hasProgress) saveResume(session, targetGrade); closeAndRestore(); };
        var leaveLbl = hasProgress ? (isRo ? '保存せず閉じる' : '保存して閉じる') : '中断して閉じる';
        if (global.EigoFlowLeaveGuard && typeof global.EigoFlowLeaveGuard.confirmLeave === 'function') {
          global.EigoFlowLeaveGuard.confirmLeave({
            title: '絵を見て英単語を途中で閉じますか？',
            answeredCount: ans,
            totalCount: session.queue.length,
            canResume: hasProgress,
            stayLabel: '問題を続ける',
            leaveLabel: leaveLbl,
            hostDialog: dlg,
            onLeave: onLeave
          });
          return;
        }
        var oldC = document.getElementById('dlgConfirmLeaveSet');
        if (oldC && oldC.remove) oldC.remove();
        var msg = hasProgress
          ? (isRo
              ? ('確認モードのため、ここまでの' + ans + '問は保存されず次回は最初からになります。')
              : ('ここまでの' + ans + '問は保存され、次回 ' + (ans + 1) + '問目から続きを再開できます。'))
          : (isRo
              ? '確認モードのため記録は保存されず、このセットを中断して戻ります。'
              : 'まだ回答前です。中断して戻ると次回は1問目から開始します。');
        var bd = el('div', { id: 'dlgConfirmLeaveSet', class: 'p35-modal-backdrop p539-leave-confirm-backdrop', role: 'dialog', 'aria-modal': 'true' },
          el('div', { class: 'p35-modal-card p242-leave-mock-card' },
            el('h3', { style: 'margin:0 0 8px;font-size:1.02rem;' }, '絵を見て英単語を途中で閉じますか？'),
            el('p', { class: 'p539-leave-msg', style: 'margin:0 0 12px;font-size:0.86rem;line-height:1.55;' }, msg),
            el('div', { class: 'p242-leave-mock-actions' },
              el('button', { type: 'button', id: 'btnLeaveStay', class: 'btn primary', onclick: function () { if (bd.remove) bd.remove(); } }, '問題を続ける'),
              el('button', { type: 'button', id: 'btnLeaveConfirm', class: 'btn soft', onclick: function () { if (bd.remove) bd.remove(); onLeave(); } }, leaveLbl)
            )
          )
        );
        var hostParent = (dlg && dlg.open && typeof dlg.appendChild === 'function') ? dlg : document.body;
        hostParent.appendChild(bd);
        return;
      }
      closeAndRestore();
    }

    function stopRecog() {
      try { if (activeRecog) { activeRecog.abort(); activeRecog = null; } } catch (_) { activeRecog = null; }
    }

    function startSession(customItems, resumeSnap) {
      stopRecog();
      if (resumeSnap && Array.isArray(resumeSnap.queueIds) && resumeSnap.queueIds.length) {
        var byId = {};
        DECK.forEach(function (it) { if (it && it.id) byId[it.id] = it; });
        var rq = resumeSnap.queueIds.map(function (id) { return byId[id]; }).filter(Boolean);
        if (rq.length && resumeSnap.idx < rq.length) {
          session = {
            queue: rq,
            idx: Number(resumeSnap.idx) || 0,
            okCnt: Number(resumeSnap.okCnt) || 0,
            missed: (resumeSnap.missedIds || []).map(function (id) { return byId[id]; }).filter(Boolean),
            feedback: null,
            previewedIds: {},
            done: false
          };
          render();
          return;
        }
      }
      clearResume();
      var queue = Array.isArray(customItems) && customItems.length
        ? shuffle(customItems)
        : pickTodayDeck(progress, BATCH_SIZE, targetGrade);
      session = {
        queue: queue,
        idx: 0,
        okCnt: 0,
        missed: [],
        feedback: null,
        previewedIds: {},
        done: false
      };
      render();
    }

    function isUnseenWord(item) {
      if (!item || !item.id) return false;
      var rec = progress[item.id];
      return !rec || (!(rec.ok > 0) && !(rec.miss > 0) && !rec.seen);
    }

    function getMemoryTip(item) {
      if (!item) return '';
      try {
        var eps = global.WORD_EPISODES || (global.EigoFlowApp && global.EigoFlowApp.WORD_EPISODES);
        var k = String(item.en || '').toLowerCase();
        if (eps && eps[k]) {
          var ep = eps[k];
          var txt = typeof ep === 'string' ? ep : (ep.tip || ep.hook || ep.episode || ep.etym || '');
          if (txt) return '覚え方：' + String(txt).slice(0, 68);
        }
      } catch (_) {}
      return '覚え方：「' + item.ja + '」の絵と音（' + item.en + '）をセットで思い浮かべよう';
    }

    function recordResult(item, isOk) {
      if (!progress[item.id]) progress[item.id] = { ok: 0, miss: 0, lastAt: 0 };
      progress[item.id].seen = true;
      if (isOk) progress[item.id].ok += 1;
      else progress[item.id].miss += 1;
      progress[item.id].lastAt = Date.now();
      saveProgress(progress);
    }

    function submitAnswer(item, isOk, isIdk) {
      if (!session || session.feedback || session.done) return;
      stopRecog();
      if (isOk) {
        session.okCnt += 1;
        playSfx('ok');
      } else {
        session.missed.push(item);
        playSfx('ng');
      }
      recordResult(item, isOk);
      if (isSoundAllowed()) speakWord(item.en);
      session.feedback = {
        ok: isOk,
        idk: !!isIdk,
        item: item
      };
      render();
    }

    function goNext() {
      if (!session) return;
      stopRecog();
      if (session.idx + 1 < session.queue.length) {
        session.idx += 1;
        session.feedback = null;
      } else {
        session.done = true;
        session.feedback = null;
        clearResume();
        playSfx('ok');
      }
      render();
    }

    var PHOTO_FILES = {
      pv_cactus: 'pv_cactus.webp',
      pv_apple: 'pv_apple.webp',
      pv_cat: 'pv_cat.webp',
      pv_dog: 'pv_dog.webp',
      pv_flower: 'pv_flower.webp',
      pv_duck: 'pv_duck.webp',
      pv_fish: 'pv_fish.webp',
      pv_house: 'pv_house.webp',
      pv_tree: 'pv_tree.webp',
      pv_strawberry: 'pv_strawberry.webp',
      pv_watermelon: 'pv_watermelon.webp',
      pv_snowman: 'pv_snowman.webp',
      pv_banana: 'pv_banana.webp',
      pv_balloon: 'pv_balloon.webp',
      pv_orange: 'pv_orange.webp',
      pv_snail: 'pv_snail.webp',
      pv_bee: 'pv_bee.webp',
      pv_bus: 'pv_bus.webp',
      pv_pizza: 'pv_pizza.webp',
      pv_police: 'pv_police.webp',
      pv_school: 'pv_school.webp',
      pv_library: 'pv_library.webp',
      pv_airport: 'pv_airport.webp',
      pv_bicycle: 'pv_bicycle.webp',
      pv_camera: 'pv_camera.webp',
      pv_clock: 'pv_clock.webp',
      pv_rain: 'pv_rain.webp',
      pv_sun: 'pv_sun.webp',
      pv_moon: 'pv_moon.webp',
      pv_car: 'pv_car.webp',
      pv_star: 'pv_star.webp',
      pv_cherry: 'pv_cherry.webp',
      pv_toast: 'pv_toast.webp',
      pv_pig: 'pv_pig.webp',
      pv_crab: 'pv_crab.webp',
      pv_candy: 'pv_candy.webp',
      pv_ocean: 'pv_ocean.webp',
      pv_guitar: 'pv_guitar.webp',
      pv_cake: 'pv_cake.webp',
      pv_kitchen: 'pv_kitchen.webp',
      pv_icecream: 'pv_icecream.webp',
      pv_hospital: 'pv_hospital.webp',
      pv_letter: 'pv_letter.webp',
      pv_bag: 'pv_bag.webp',
      pv_sunflower: 'pv_sunflower.webp',
      pv_present: 'pv_present.webp',
      pv_crown: 'pv_crown.webp',
      pv_umbrella: 'pv_umbrella.webp',
      pv_treasure: 'pv_treasure.webp',
      pv_grape: 'pv_grape.webp',
      pv_sheep: 'pv_sheep.webp',
      pv_mouse: 'pv_mouse.webp',
      pv_station: 'pv_station.webp',
      pv_mountain: 'pv_mountain.webp',
      pv_bridge: 'pv_bridge.webp',
      pv_key: 'pv_key.webp',
      pv_map: 'pv_map.webp',
      pv_shoes: 'pv_shoes.webp',
      pv_hat: 'pv_hat.webp',
      pv_soccer: 'pv_soccer.webp'
    };

    function appendFallbackVisual(wrap, item) {
      if (item.artId && global.EIGO_FLOW_PIXEL_ART) {
        var cv = el('canvas', {
          width: 160,
          height: 160,
          'aria-label': item.ja + 'のイラスト',
          style: 'width:152px;height:152px;border-radius:12px;image-rendering:pixelated;border:1px solid #cbd5e1;background:#ffffff;'
        });
        if (renderPixelCanvas(cv, item.artId)) {
          wrap.appendChild(cv);
        } else {
          wrap.appendChild(el('div', { style: 'font-size:4.6rem;line-height:1.1;' }, item.emoji));
        }
      } else {
        wrap.appendChild(el('div', {
          'aria-label': item.ja + 'のイラスト',
          style: 'font-size:4.8rem;line-height:1.15;padding:14px 0;'
        }, item.emoji));
      }
    }

    function buildVisualBox(item) {
      var wrap = el('div', {
        class: 'p226-visual-box',
        style: 'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;margin:10px auto;padding:14px;border-radius:16px;background:#f8fafc;border:1.5px solid #e2e8f0;max-width:260px;'
      });
      var photoFile = item.img || (PHOTO_FILES[item.id] ? './assets/vocab-img/' + PHOTO_FILES[item.id] : '');
      if (photoFile) {
        var imgEl = el('img', {
          src: photoFile,
          alt: item.ja + 'の写真',
          class: 'p585-vocab-photo',
          loading: 'eager',
          decoding: 'async',
          style: 'width:176px;height:176px;object-fit:cover;border-radius:12px;border:1px solid #cbd5e1;background:#ffffff;'
        });
        imgEl.onerror = function () {
          try {
            if (imgEl.parentNode === wrap) {
              wrap.removeChild(imgEl);
              appendFallbackVisual(wrap, item);
              var pill = wrap.querySelector('span');
              if (pill && wrap.firstChild !== pill) {
                wrap.insertBefore(wrap.lastChild, pill);
              }
            }
          } catch (_) {}
        };
        wrap.appendChild(imgEl);
      } else if (item.artId && global.EIGO_FLOW_PIXEL_ART) {
        var cv = el('canvas', {
          width: 160,
          height: 160,
          'aria-label': item.ja + 'のイラスト',
          style: 'width:152px;height:152px;border-radius:12px;image-rendering:pixelated;border:1px solid #cbd5e1;background:#ffffff;'
        });
        if (renderPixelCanvas(cv, item.artId)) {
          wrap.appendChild(cv);
        } else {
          wrap.appendChild(el('div', { style: 'font-size:4.6rem;line-height:1.1;' }, item.emoji));
        }
      } else {
        wrap.appendChild(el('div', {
          'aria-label': item.ja + 'のイラスト',
          style: 'font-size:4.8rem;line-height:1.15;padding:14px 0;'
        }, item.emoji));
      }
      wrap.appendChild(el('span', {
        style: 'font-size:0.74rem;font-weight:800;color:#475569;background:#e2e8f0;padding:2px 10px;border-radius:999px;'
      }, 'ジャンル：' + item.cat));
      return wrap;
    }

    function render() {
      dlg.innerHTML = '';
      if (global.__EIGO_FLOW_READONLY__ && global.EigoFlowDebugTools && typeof global.EigoFlowDebugTools.syncModalReadonlyBanners === 'function') {
        try { setTimeout(function () { global.EigoFlowDebugTools.syncModalReadonlyBanners(); }, 0); } catch (_) {}
      }

      if (!session) {
        dlg.appendChild(
          el('div', { id: 'p226StartScreen', style: 'text-align:center;padding:12px 6px;' },
            el('div', { style: 'font-size:2.4rem;margin-bottom:4px;' }, '🖼️'),
            el('div', { style: 'font-size:1.18rem;font-weight:900;color:#0f766e;' }, '絵を見て英単語（今日の10問）'),
            el('div', { style: 'font-size:0.86rem;color:#334155;margin-top:10px;line-height:1.65;text-align:left;max-width:520px;margin-left:auto;margin-right:auto;' },
              '絵やイラストを見て英単語を答える練習です。アプリが今日の10問を自動でえらびます（最初は4択・2回正解した単語は入力や音声にステップアップ）。'),
            (function () {
              var saved539 = loadResume(targetGrade);
              return el('div', { style: 'display:flex;flex-direction:column;gap:8px;align-items:center;margin-top:18px;max-width:420px;margin-left:auto;margin-right:auto;' },
                saved539 ? el('button', {
                  type: 'button', id: 'btnP226Resume', class: 'btn primary',
                  style: 'width:100%;min-height:48px;font-weight:900;font-size:1rem;',
                  onclick: function () { playSfx('tap'); startSession(null, saved539); }
                }, '▶ 続きから（' + saved539.idx + '/' + saved539.queueIds.length + '問）') : null,
                el('button', {
                  type: 'button', id: 'btnP226Start', class: saved539 ? 'btn soft' : 'btn primary',
                  style: 'width:100%;min-height:48px;font-weight:900;font-size:1rem;',
                  onclick: function () { playSfx('tap'); startSession(null); }
                }, saved539 ? '最初からやり直す（今日の10問）' : '▶ スタート！（今日の10問）'),
                el('button', {
                  type: 'button', class: 'btn xs soft',
                  style: 'min-height:44px;',
                  onclick: function () { playSfx('tap'); closeAndRestore(); }
                }, 'あとで')
              );
            })()
          )
        );
        return;
      }

      if (session.done) {
        var total = session.queue.length;
        var okCnt = session.okCnt;
        var ratio = total ? okCnt / total : 0;
        var title = ratio === 1
          ? '🎉 パーフェクト！全問クリア！'
          : (ratio >= 0.8 ? '🌟 すごい！しっかり定着しています！' : '👏 よくがんばりました！ミスした語を復習しよう');
        var reviewItems = session.missed.map(function (m) {
          return el('div', {
            style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;font-size:0.84rem;'
          },
            el('span', null, m.emoji + ' ', el('strong', null, m.en), '（' + m.ja + '）'),
            el('button', {
              type: 'button', class: 'btn xs soft',
              onclick: function () { speakWord(m.en); }
            }, '🔊 聞く')
          );
        });
        dlg.appendChild(
          el('div', { id: 'p226ResultScreen', style: 'text-align:center;padding:12px 6px;' },
            el('div', { style: 'font-size:1.16rem;font-weight:900;color:#0f766e;' }, title),
            el('div', { style: 'font-size:0.95rem;font-weight:800;color:#1e293b;margin-top:8px;' },
              'スコア：' + okCnt + ' / ' + total + ' 問正解'),
            global.__EIGO_FLOW_READONLY__
              ? el('div', { style: 'font-size:0.78rem;font-weight:800;color:#475569;margin-top:6px;' }, '🔒 確認モードのため記録は保存されません')
              : el('div', { style: 'font-size:0.78rem;font-weight:700;color:#0f766e;margin-top:6px;' }, '2回正解した単語は次回から入力ステップに進みます'),
            reviewItems.length
              ? el('div', { style: 'display:flex;flex-direction:column;gap:6px;margin-top:12px;text-align:left;max-width:460px;margin-left:auto;margin-right:auto;' },
                  el('div', { style: 'font-size:0.78rem;font-weight:800;color:#9a3412;' }, '復習リスト（' + reviewItems.length + '語）')
                ).appendChild(el('div', { style: 'display:flex;flex-direction:column;gap:5px;' })) && (function () {
                  var box = el('div', { style: 'display:flex;flex-direction:column;gap:6px;margin-top:12px;text-align:left;max-width:460px;margin-left:auto;margin-right:auto;' },
                    el('div', { style: 'font-size:0.78rem;font-weight:800;color:#9a3412;' }, '復習リスト（' + reviewItems.length + '語）')
                  );
                  reviewItems.forEach(function (n) { box.appendChild(n); });
                  return box;
                })()
              : null,
            el('div', { style: 'display:flex;flex-direction:column;gap:8px;align-items:center;margin-top:16px;max-width:420px;margin-left:auto;margin-right:auto;' },
              session.missed.length
                ? el('button', {
                    type: 'button', id: 'btnP226Revenge', class: 'btn primary',
                    style: 'width:100%;min-height:48px;font-weight:900;',
                    onclick: function () { playSfx('tap'); startSession(session.missed); }
                  }, '🔁 ミスした' + session.missed.length + '語だけリベンジ')
                : el('button', {
                    type: 'button', id: 'btnP226Again', class: 'btn primary',
                    style: 'width:100%;min-height:48px;font-weight:900;',
                    onclick: function () { playSfx('tap'); startSession(null); }
                  }, '🚀 次の10問に挑戦'),
              el('button', {
                type: 'button', class: 'btn xs soft',
                style: 'min-height:44px;',
                onclick: function () { playSfx('tap'); closeAndRestore(); }
              }, '閉じる')
            )
          )
        );
        return;
      }

      var cur = session.queue[session.idx];
      var mode = getModeForWord(cur, progress);
      var header = el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;' },
        el('span', { style: 'font-size:0.84rem;font-weight:900;color:#0f766e;' },
          '🖼️ 絵を見て英単語 ' + (session.idx + 1) + ' / ' + session.queue.length),
        el('div', { style: 'display:flex;align-items:center;gap:6px;' },
          el('span', { class: 'p681-pv-status-badge', style: 'font-size:0.74rem;font-weight:800;padding:2px 8px;border-radius:999px;background:#eef2ff;color:#4338ca;' },
            isUnseenWord(cur) ? '初見：覚える→答える' : (mode === 'type' ? '復習・入力/音声' : '復習・4択')),
          el('button', {
            type: 'button', class: 'btn xs soft', 'aria-label': '閉じる',
            style: 'min-height:44px;padding:6px 12px;font-weight:800;',
            onclick: function () { playSfx('tap'); requestClose(); }
          }, '× とじる')
        )
      );

      var visual = buildVisualBox(cur);
      var promptLine = el('div', { style: 'text-align:center;font-size:0.9rem;font-weight:800;color:#334155;margin-bottom:8px;' },
        'この絵を英語で言うと？');

      var answerArea = null;
      var needsPreview681 = !session.feedback && mode === 'choice' && isUnseenWord(cur) && !(session.previewedIds && session.previewedIds[cur.id]);
      if (needsPreview681) {
        promptLine.textContent = 'まずは絵と英語を見て覚えよう';
        answerArea = el('div', {
          id: 'p681PreviewCard',
          style: 'display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:6px;padding:14px;border-radius:14px;background:#f0fdfa;border:1.5px solid #5eead4;max-width:460px;margin-left:auto;margin-right:auto;'
        },
          el('div', { style: 'font-size:0.76rem;font-weight:900;color:#0f766e;' }, '🌱 はじめての単語（覚える → 4択で答える）'),
          el('div', { style: 'font-size:1.5rem;font-weight:900;color:#0f172a;letter-spacing:0.02em;' }, cur.en),
          el('div', { style: 'font-size:1rem;font-weight:800;color:#334155;' }, cur.ja),
          el('div', { class: 'p681-pv-tip', style: 'font-size:0.82rem;color:#0f766e;font-weight:700;text-align:center;line-height:1.45;' }, getMemoryTip(cur)),
          el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%;margin-top:4px;' },
            el('button', {
              type: 'button', class: 'btn sm soft',
              style: 'min-height:44px;font-weight:800;',
              onclick: function () { speakWord(cur.en); }
            }, '🔊 発音を聞く'),
            el('button', {
              type: 'button', id: 'btnP681GotIt', class: 'btn primary',
              style: 'min-height:46px;min-width:170px;font-weight:900;',
              onclick: function () {
                playSfx('tap');
                if (!session.previewedIds) session.previewedIds = {};
                session.previewedIds[cur.id] = true;
                if (!progress[cur.id]) progress[cur.id] = { ok: 0, miss: 0, lastAt: 0 };
                progress[cur.id].seen = true;
                saveProgress(progress);
                render();
              }
            }, '覚えた！問題へ →')
          )
        );
      } else if (!session.feedback) {
        if (mode === 'choice') {
          var choices = buildChoices(cur, DECK);
          var grid = el('div', { class: 'ek-opts', style: 'display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:8px;' });
          choices.forEach(function (ch) {
            grid.appendChild(el('button', {
              type: 'button',
              class: 'btn soft p442-pic-choice',
              style: 'min-height:52px;font-size:1.05rem;font-weight:900;',
              onclick: function () { submitAnswer(cur, ch.id === cur.id, false); }
            }, ch.en));
          });
          var idkRow = el('div', { style: 'text-align:center;margin-top:10px;' },
            el('button', {
              type: 'button', class: 'btn xs soft',
              style: 'min-height:40px;color:#475569;',
              onclick: function () { submitAnswer(cur, false, true); }
            }, 'わからない（答えを見る）')
          );
          var keyHint = el('div', { class: 'p442-key-hint' }, 'キー操作: 1〜4で選択・矢印キー＋Enter');
          answerArea = el('div', null, grid, keyHint, idkRow);
          setTimeout(function () {
            try {
              var firstChoice = dlg.querySelector('.p442-pic-choice');
              if (firstChoice && typeof firstChoice.focus === 'function') firstChoice.focus();
            } catch (_) {}
          }, 30);
        } else {
          var inp = el('input', {
            type: 'text',
            id: 'p226TypeInput',
            autocomplete: 'off',
            autocapitalize: 'none',
            spellcheck: 'false',
            placeholder: '英単語を入力...',
            style: 'width:100%;max-width:340px;min-height:46px;padding:8px 12px;border-radius:12px;border:2px solid #cbd5e1;font-size:1.1rem;font-weight:800;text-align:center;box-sizing:border-box;'
          });
          var doCheck = function () {
            if (!inp.value.trim()) return;
            submitAnswer(cur, gradeAnswer(cur, inp.value), false);
          };
          inp.onkeydown = function (e) { if (e && e.key === 'Enter') { e.preventDefault(); doCheck(); } };
          var SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
          var micBtn = (SpeechRec && isSoundAllowed())
            ? el('button', {
                type: 'button', class: 'btn soft',
                style: 'min-height:44px;font-weight:800;',
                onclick: function () {
                  stopRecog();
                  try {
                    activeRecog = new SpeechRec();
                    activeRecog.lang = 'en-US';
                    activeRecog.interimResults = false;
                    activeRecog.maxAlternatives = 3;
                    micBtn.textContent = '🎤 聞き取り中...';
                    activeRecog.onresult = function (ev) {
                      var res = ev && ev.results && ev.results[0];
                      var matched = false;
                      var heard = '';
                      if (res) {
                        for (var r = 0; r < res.length; r++) {
                          var txt = res[r] && res[r].transcript ? res[r].transcript : '';
                          if (!heard) heard = txt;
                          if (gradeAnswer(cur, txt)) { matched = true; heard = txt; break; }
                        }
                      }
                      inp.value = heard;
                      submitAnswer(cur, matched, false);
                    };
                    activeRecog.onerror = function () { micBtn.textContent = '🎤 声で答える'; };
                    activeRecog.onend = function () { activeRecog = null; };
                    activeRecog.start();
                  } catch (_) { micBtn.textContent = '🎤 声で答える'; }
                }
              }, '🎤 声で答える')
            : null;
          answerArea = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:8px;' },
            el('div', { style: 'font-size:0.86rem;font-weight:800;color:#64748b;letter-spacing:0.08em;' }, 'ヒント：' + buildMaskHint(cur.en)),
            inp,
            el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;' },
              el('button', {
                type: 'button', id: 'btnP226Submit', class: 'btn primary',
                style: 'min-height:46px;min-width:140px;font-weight:900;',
                onclick: doCheck
              }, '答える'),
              micBtn,
              el('button', {
                type: 'button', class: 'btn xs soft',
                style: 'min-height:46px;',
                onclick: function () { submitAnswer(cur, false, true); }
              }, 'わからない')
            )
          );
          setTimeout(function () { try { inp.focus(); } catch (_) {} }, 30);
        }
      } else {
        var fb = session.feedback;
        var fbBg = fb.ok ? '#ecfdf5' : '#fff7ed';
        var fbBd = fb.ok ? '#6ee7b7' : '#fdba74';
        var fbCol = fb.ok ? '#065f46' : '#9a3412';
        var fbMsg = fb.ok
          ? ('⭕ ' + cur.en + '＝' + cur.ja + '、絵を見て答えられたね！')
          : ('💡 正解は ' + cur.en + '（' + cur.ja + '）！絵とセットで覚えよう');
        var isLast = session.idx + 1 >= session.queue.length;
        answerArea = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:8px;' },
          el('div', {
            id: 'p226FeedbackBox',
            style: 'width:100%;max-width:460px;padding:12px 14px;border-radius:12px;background:' + fbBg + ';border:1.5px solid ' + fbBd + ';color:' + fbCol + ';font-size:0.96rem;font-weight:900;text-align:center;'
          }, fbMsg,
            el('div', { class: 'p681-pv-tip', style: 'margin-top:5px;font-size:0.8rem;font-weight:700;color:#334155;' }, getMemoryTip(cur)),
            el('div', { style: 'margin-top:6px;' },
              el('button', {
                type: 'button', class: 'btn xs soft',
                onclick: function () { speakWord(cur.en); }
              }, '🔊 もう一度聞く')
            )
          ),
          el('button', {
            type: 'button', id: 'btnP226Next', class: 'btn primary',
            style: 'width:100%;max-width:460px;min-height:50px;font-size:1.02rem;font-weight:900;',
            onclick: function () { playSfx('tap'); goNext(); }
          }, isLast ? '結果を見る →' : '次の問題へ →')
        );
      }

      dlg.appendChild(el('div', { id: 'p226PlayCard' }, header, visual, promptLine, answerArea));
      if (session.feedback) {
        setTimeout(function () {
          try {
            var nb = dlg.querySelector('#btnP226Next');
            if (nb && typeof nb.focus === 'function') nb.focus();
          } catch (_) {}
        }, 30);
      }
    }

    render();
    if (!dlg._p442KeyBound) {
      dlg._p442KeyBound = true;
      var onPicKey = function (e) {
        if (!dlg.open || !e) return;
        var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea') return;
        var nextBtn = dlg.querySelector('#btnP226Next');
        if (nextBtn && e.key === 'Enter') {
          e.preventDefault();
          nextBtn.click();
          return;
        }
        var btns = Array.prototype.slice.call(dlg.querySelectorAll('.p442-pic-choice'));
        if (!btns.length) return;
        if (/^[1-4]$/.test(e.key)) {
          var idx = Number(e.key) - 1;
          if (btns[idx]) {
            e.preventDefault();
            if (typeof btns[idx].focus === 'function') btns[idx].focus();
            btns[idx].click();
          }
          return;
        }
        if (e.key === 'Enter') {
          var activeChoiceIdx = btns.indexOf(document.activeElement);
          var targetBtn = activeChoiceIdx >= 0 ? btns[activeChoiceIdx] : btns[0];
          if (targetBtn) {
            e.preventDefault();
            targetBtn.click();
          }
          return;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var curIdx = btns.indexOf(document.activeElement);
          var dir = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : -1;
          var nextIdx = curIdx === -1 ? 0 : (curIdx + dir + btns.length) % btns.length;
          if (typeof btns[nextIdx].focus === 'function') btns[nextIdx].focus();
        }
      };
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('keydown', onPicKey);
      } else {
        dlg.addEventListener('keydown', onPicKey);
      }
      dlg.addEventListener('close', function () {
        if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
          document.removeEventListener('keydown', onPicKey);
        }
        dlg.removeEventListener('keydown', onPicKey);
        dlg._p442KeyBound = false;
      }, { once: true });
    }
    if (!dlg.open && typeof dlg.showModal === 'function') dlg.showModal();
    return dlg;
  }

  global.EigoFlowPictureVocab = {
    STORAGE_KEY: STORAGE_KEY,
    DECK: DECK,
    pickTodayDeck: pickTodayDeck,
    buildChoices: buildChoices,
    gradeAnswer: gradeAnswer,
    getModeForWord: getModeForWord,
    renderPixelCanvas: renderPixelCanvas,
    loadResume: loadResume,
    saveResume: saveResume,
    clearResume: clearResume,
    open: open
  };
})(typeof window !== 'undefined' ? window : globalThis);
