/* ============================================================================
 * Eigo Flow — Phase 172: Grade 3 Speaking Finish (二次面接 Q4/Q5 & Eメール逆質問)
 * - 英検3級直前仕上げ: 二次面接の個人質問と、2024年新形式Eメールの
 *   「逆質問（相手に2つ質問する）」を、瞬間発話（3秒で言い始める）で鍛える。
 * - ホーム自動ナビ4枚目（アウトプット枠 slot=3）に3日に1回ローテーション配線。
 * - 声あり: TTSで質問を聞く→声に出して答える→模範確認→自己判定。
 *   声なし: 質問文と型フレームを見て頭の中で組み立てる→模範確認→自己判定。
 * - 成長実感は事実ベース: 累計マスター数（/12）と前回比だけを表示する。
 * - Vanilla JS standalone module: 100% offline-safe, silent-mode aware,
 *   localStorage backward-compatible (new key only, no schema change).
 * ============================================================================ */
(function (global) {
  'use strict';

  var LS_KEY = 'eigo_flow_g3_speaking_finish_v1';
  var LS_DAILY_DONE_KEY = 'eigo_flow_autonav_done_v1';
  var CARD_ID = 'p172_g3_speaking_finish';
  var SESSION_SIZE = 5;

  // 3級語彙・文法の範囲内のみ（現在完了・受動態・不定詞・比較・助動詞まで）。
  // kind: 'interview' = 二次面接Q4/Q5型の個人質問 / 'email' = Eメール逆質問
  var PROMPTS = [
    { id: 'iv1', kind: 'interview', q: 'What do you like to do in your free time?', hint: '自由時間に何をするのが好きですか', frame: 'I like ___ing because ___.', model: 'I like playing soccer because it is fun and I can play with my friends.' },
    { id: 'iv2', kind: 'interview', q: 'Have you ever been to a foreign country?', hint: '外国に行ったことがありますか', frame: 'Yes, I have been to ___. / No, but I want to go to ___.', model: 'Yes, I have been to Australia. I went there with my family last year. / No, I have never been to a foreign country, but I want to go to Australia someday.', models: [{ label: 'Yes', text: 'Yes, I have been to Australia. I went there with my family last year.' }, { label: 'No', text: 'No, I have never been to a foreign country, but I want to go to Australia someday.' }] },
    { id: 'iv3', kind: 'interview', q: 'What is your favorite subject at school? Why?', hint: '好きな教科とその理由', frame: 'My favorite subject is ___ because ___.', model: 'My favorite subject is science because I like doing experiments in class.' },
    { id: 'iv4', kind: 'interview', q: 'Do you think students should use smartphones at school?', hint: '学校でスマホを使うべきだと思いますか', frame: 'Yes, I think so because ___. / No, I don\'t think so because ___.', model: 'Yes, I think so because students can look up new words and study more easily. / No, I don\'t think so because students may not listen to their teachers in class.', models: [{ label: 'Yes', text: 'Yes, I think so because students can look up new words and study more easily.' }, { label: 'No', text: 'No, I don\'t think so because students may not listen to their teachers in class.' }] },
    { id: 'iv5', kind: 'interview', q: 'What do you want to be in the future?', hint: '将来何になりたいですか', frame: 'I want to be a ___ because ___.', model: 'I want to be a nurse because I want to help sick people.' },
    { id: 'iv6', kind: 'interview', q: 'Which do you like better, summer or winter? Why?', hint: '夏と冬、どちらが好きですか。理由も', frame: 'I like ___ better than ___ because ___.', model: 'I like summer better than winter because I can swim in the sea.' },
    { id: 'em1', kind: 'email', q: 'Hi! I\'m going to visit your town next month. I want to see famous places and eat good food. Please tell me about your town. — Emma', hint: 'Emmaに2つ質問しよう（いつ来る？何が好き？）', frame: 'When will you ___? / What kind of ___ do you like?', model: 'When will you come to my town? What kind of food do you like?' },
    { id: 'em2', kind: 'email', q: 'Hello! Our school festival will be held next Saturday. We will sell cakes and juice. Please come and enjoy it! — Ken', hint: 'Kenに2つ質問しよう（何時から？いくら？）', frame: 'What time does ___ start? / How much is ___?', model: 'What time does the festival start? How much is a cake?' },
    { id: 'em3', kind: 'email', q: 'Hi! I started learning the piano last month. It is difficult but fun. I practice every day after school. — Yui', hint: 'Yuiに2つ質問しよう（なぜ始めた？誰に習ってる？）', frame: 'Why did you start ___? / Who teaches you ___?', model: 'Why did you start learning the piano? Who teaches you the piano?' },
    { id: 'em4', kind: 'email', q: 'Hello! I\'m planning a trip to Kyoto with my family. We want to visit old temples. Do you know any good places? — Sam', hint: 'Samに2つ質問しよう（いつ行く？何日いる？）', frame: 'When are you going to ___? / How long will you stay ___?', model: 'When are you going to Kyoto? How long will you stay there?' },
    { id: 'em5', kind: 'email', q: 'Hi! I joined the tennis club at my school. We practice three times a week. I want to be a good player. — Rina', hint: 'Rinaに2つ質問しよう（なぜテニス？試合はいつ？）', frame: 'Why did you choose ___? / When is your next ___?', model: 'Why did you choose tennis? When is your next game?' },
    { id: 'em6', kind: 'email', q: 'Hello! My family got a dog last week. His name is Pochi. He is small and very cute. We take him for a walk every morning. — Tom', hint: 'Tomに2つ質問しよう（何歳？何を食べる？）', frame: 'How old is ___? / What does ___ eat?', model: 'How old is Pochi? What does he eat?' }
  ];

  function todayKey() {
    try {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    } catch (_) { return 'today'; }
  }
  function dayIndex() {
    try {
      var d = new Date();
      return d.getFullYear() * 366 + d.getMonth() * 31 + d.getDate();
    } catch (_) { return 0; }
  }
  function loadState() {
    try {
      if (typeof localStorage === 'undefined') return { mastered: {}, sessions: 0 };
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return { mastered: {}, sessions: 0 };
      var p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return { mastered: {}, sessions: 0 };
      if (!p.mastered || typeof p.mastered !== 'object') p.mastered = {};
      if (typeof p.sessions !== 'number') p.sessions = 0;
      return p;
    } catch (_) { return { mastered: {}, sessions: 0 }; }
  }
  function saveState(st) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(LS_KEY, JSON.stringify(st));
    } catch (_) {}
  }
  function masteredCount(st) {
    return PROMPTS.filter(function (p) { return !!(st.mastered && st.mastered[p.id]); }).length;
  }
  function isDoneToday(id) {
    try {
      if (typeof localStorage === 'undefined') return false;
      var raw = localStorage.getItem(LS_DAILY_DONE_KEY);
      if (!raw) return false;
      var p = JSON.parse(raw);
      return !!(p && p.date === todayKey() && Array.isArray(p.doneIds) && p.doneIds.indexOf(id) !== -1);
    } catch (_) { return false; }
  }
  function markDoneToday(id) {
    try {
      if (typeof localStorage === 'undefined') return;
      var raw = localStorage.getItem(LS_DAILY_DONE_KEY);
      var p = raw ? JSON.parse(raw) : null;
      if (!p || p.date !== todayKey() || !Array.isArray(p.doneIds)) p = { date: todayKey(), doneIds: [] };
      if (p.doneIds.indexOf(id) === -1) p.doneIds.push(id);
      localStorage.setItem(LS_DAILY_DONE_KEY, JSON.stringify(p));
    } catch (_) {}
  }

  // 未マスター優先＋日替わりローテーションで5問選ぶ（純粋関数・テスト可能）
  function pickSession(st, dayIdx) {
    var state = st || loadState();
    var di = (typeof dayIdx === 'number' && isFinite(dayIdx)) ? dayIdx : dayIndex();
    var unmastered = PROMPTS.filter(function (p) { return !(state.mastered && state.mastered[p.id]); });
    var mastered = PROMPTS.filter(function (p) { return !!(state.mastered && state.mastered[p.id]); });
    // Rotate within each group separately: rotating the concatenated pool
    // would skip unmastered prompts at the head on most days (found by the
    // Phase 173 test-runner execution; unmastered must always come first).
    function rotated(arr) {
      if (!arr.length) return arr;
      var start = ((di % arr.length) + arr.length) % arr.length;
      return arr.slice(start).concat(arr.slice(0, start));
    }
    return rotated(unmastered).concat(rotated(mastered)).slice(0, SESSION_SIZE);
  }

  function speak(text) {
    try {
      if (typeof global.speechSynthesis === 'undefined' || typeof global.SpeechSynthesisUtterance === 'undefined') return false;
      global.speechSynthesis.cancel();
      var u = new global.SpeechSynthesisUtterance(String(text || ''));
      u.lang = 'en-US';
      u.rate = 0.92;
      global.speechSynthesis.speak(u);
      return true;
    } catch (_) { return false; }
  }

  function openModal(ctx) {
    if (typeof document === 'undefined') return false;
    var silent = !!(ctx && ctx.silent);
    var st = loadState();
    var beforeCount = masteredCount(st);
    var session = pickSession(st, dayIndex());
    if (!session.length) return false;

    var old = document.getElementById('p172SpeakingFinishModal');
    if (old) old.remove();
    var overlay = document.createElement('div');
    overlay.id = 'p172SpeakingFinishModal';
    overlay.className = 'ef-fullscreen-overlay';
    var card = document.createElement('div');
    card.className = 'ef-fullscreen-card';
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    var idx = 0;
    var saidCount = 0;
    var revealed = false;

    function close() { overlay.remove(); }
    function finish() {
      st.sessions += 1;
      saveState(st);
      markDoneToday(CARD_ID);
      markDoneToday('p143_output_done');
      try {
        if (typeof global.__eigoFlowRecordDailyPrintDone === 'function') global.__eigoFlowRecordDailyPrintDone();
      } catch (_) {}
      var afterCount = masteredCount(st);
      var delta = afterCount - beforeCount;
      card.innerHTML = '';
      var h = document.createElement('div');
      h.style.cssText = 'font-size:1.05rem;font-weight:900;color:#1e1b4b;margin-bottom:8px;';
      h.textContent = '🎙️ 瞬間発話トレーニング完了';
      var body = document.createElement('div');
      body.style.cssText = 'font-size:0.92rem;line-height:1.7;color:#334155;margin-bottom:14px;';
      body.textContent = '今回「言えた」' + saidCount + '/' + session.length + '問。'
        + '累計マスター ' + afterCount + '/' + PROMPTS.length + '問'
        + (delta > 0 ? '（前回より +' + delta + '問）' : '（全問マスターまであと' + (PROMPTS.length - afterCount) + '問）')
        + '。二次面接とEメール逆質問は、型を口に覚えさせるのが近道だよ。';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'ホームに戻る';
      btn.style.cssText = 'width:100%;min-height:48px;border:none;border-radius:12px;background:#4f46e5;color:#fff;font-size:1rem;font-weight:800;cursor:pointer;';
      btn.onclick = close;
      card.appendChild(h);
      card.appendChild(body);
      card.appendChild(btn);
    }

    function render() {
      revealed = false;
      var p = session[idx];
      card.innerHTML = '';

      var hdr = document.createElement('div');
      hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;';
      var title = document.createElement('div');
      title.style.cssText = 'font-size:0.8rem;font-weight:900;color:#4f46e5;';
      title.textContent = (p.kind === 'email' ? '✉️ Eメール逆質問' : '🎙️ 二次面接・個人質問')
        + '（' + (idx + 1) + '/' + session.length + '）';
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = '✕';
      closeBtn.setAttribute('aria-label', '閉じる');
      closeBtn.style.cssText = 'flex-shrink:0;min-width:44px;min-height:44px;border:none;border-radius:10px;background:#f1f5f9;font-size:1rem;cursor:pointer;';
      closeBtn.onclick = close;
      hdr.appendChild(title);
      hdr.appendChild(closeBtn);
      card.appendChild(hdr);

      var qBox = document.createElement('div');
      qBox.style.cssText = 'padding:14px;border-radius:12px;background:#eef2ff;border:1.5px solid #a5b4fc;margin-bottom:10px;';
      var qEn = document.createElement('div');
      qEn.style.cssText = 'font-size:1.08rem;font-weight:800;color:#1e1b4b;line-height:1.5;';
      qEn.textContent = p.q;
      var qJa = document.createElement('div');
      qJa.style.cssText = 'margin-top:6px;font-size:0.82rem;color:#475569;';
      qJa.textContent = p.hint;
      qBox.appendChild(qEn);
      qBox.appendChild(qJa);
      card.appendChild(qBox);

      var frame = document.createElement('div');
      frame.style.cssText = 'padding:10px 12px;border-radius:10px;background:#fffbeb;border:1px solid #fcd34d;font-size:0.9rem;color:#92400e;margin-bottom:12px;';
      frame.textContent = '型：' + p.frame;
      card.appendChild(frame);

      var guide = document.createElement('div');
      guide.style.cssText = 'font-size:0.85rem;color:#475569;margin-bottom:12px;line-height:1.6;';
      guide.textContent = silent
        ? '声なしモード：型を使って、答えを頭の中で組み立ててから模範を見よう。'
        : '3秒以内に言い始めるつもりで、声に出して答えてから模範を見よう。';
      card.appendChild(guide);

      var modelBox = document.createElement('div');
      modelBox.style.cssText = 'display:none;padding:12px;border-radius:12px;background:#ecfdf5;border:1.5px solid #6ee7b7;margin-bottom:12px;';
      var modelLabel = document.createElement('div');
      modelLabel.style.cssText = 'font-size:0.75rem;font-weight:900;color:#065f46;margin-bottom:4px;';
      modelLabel.textContent = p.kind === 'email' ? '模範の質問例' : '模範解答例';
      modelBox.appendChild(modelLabel);
      if (Array.isArray(p.models) && p.models.length > 0) {
        p.models.forEach(function (variant) {
          var vRow = document.createElement('div');
          vRow.className = 'p313-model-variant';
          vRow.style.cssText = 'margin-top:6px;padding:8px 10px;border-radius:10px;background:#ffffff;border:1px solid #a7f3d0;';
          var vTag = document.createElement('span');
          vTag.style.cssText = 'display:inline-block;font-size:0.72rem;font-weight:900;padding:2px 8px;border-radius:999px;margin-bottom:4px;background:' + (variant.label === 'Yes' ? '#dbeafe;color:#1d4ed8;' : '#fee2e2;color:#b91c1c;');
          vTag.textContent = variant.label + '版';
          var vText = document.createElement('div');
          vText.style.cssText = 'font-size:0.96rem;font-weight:700;color:#064e3b;line-height:1.5;';
          vText.textContent = variant.text;
          vRow.appendChild(vTag);
          vRow.appendChild(vText);
          if (!silent) {
            var vSpk = document.createElement('button');
            vSpk.type = 'button';
            vSpk.style.cssText = 'margin-top:6px;min-height:44px;padding:6px 12px;border-radius:10px;border:1px solid #6ee7b7;background:#ecfdf5;color:#065f46;font-size:0.82rem;font-weight:800;cursor:pointer;';
            vSpk.textContent = '🔊 ' + variant.label + '版を聞く';
            vSpk.onclick = function () { speak(variant.text); };
            vRow.appendChild(vSpk);
          }
          modelBox.appendChild(vRow);
        });
      } else {
        var modelText = document.createElement('div');
        modelText.style.cssText = 'font-size:1rem;font-weight:700;color:#064e3b;line-height:1.5;';
        modelText.textContent = p.model;
        modelBox.appendChild(modelText);
      }
      card.appendChild(modelBox);

      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
      card.appendChild(row);

      function addBtn(label, primary, onClick) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.style.cssText = 'flex:1 1 120px;min-height:48px;border-radius:12px;font-size:0.95rem;font-weight:800;cursor:pointer;'
          + (primary
            ? 'border:none;background:#4f46e5;color:#fff;'
            : 'border:1.5px solid #c7d2fe;background:#fff;color:#4338ca;');
        b.onclick = onClick;
        row.appendChild(b);
        return b;
      }

      function showJudgeButtons() {
        row.innerHTML = '';
        addBtn('言えた！', true, function () {
          saidCount += 1;
          st.mastered[p.id] = todayKey();
          saveState(st);
          next();
        });
        addBtn('あと少し', false, function () { next(); });
      }
      function next() {
        idx += 1;
        if (idx >= session.length) finish();
        else render();
      }

      if (!silent) {
        addBtn('🔊 質問を聞く', false, function () { speak(p.q); });
      }
      addBtn('模範を見る', true, function () {
        if (revealed) return;
        revealed = true;
        modelBox.style.display = 'block';
        showJudgeButtons();
      });
    }

    render();
    return true;
  }

  function buildCard(ctx) {
    if (!ctx || !ctx.actions) return null;
    if (String(ctx.tg || '') !== '3') return null;
    var done = Math.max(0, Number(ctx.todayPrintDone) || 0);
    var slot = done % 5;
    if (slot !== 3) return null; // 4枚目（アウトプット枠）のみ
    var di = (typeof ctx.dayIndex === 'number' && isFinite(ctx.dayIndex)) ? ctx.dayIndex : dayIndex();
    if (di % 3 !== 1) return null; // 3日に1回ローテーション
    if (isDoneToday(CARD_ID)) return null;
    var st = loadState();
    var mc = masteredCount(st);
    return {
      id: CARD_ID,
      slotRole: 'output',
      priority: 69,
      urgent: false,
      badge: '🎙️ ' + (done + 1) + '枚目・本番アウトプット（二次面接＆Eメール逆質問・瞬間発話）',
      title: '英検3級 瞬間発話仕上げ（面接Q4/Q5＋逆質問・5問）',
      desc: '3秒で言い始める練習で、本番の「言葉に詰まる」をなくそう。累計マスター ' + mc + '/' + PROMPTS.length + '問。'
        + (ctx.silent ? '声なしでも型フレームで進められるよ。' : '声に出して答えるのが一番効くよ。'),
      cta: '瞬間発話トレーニングをはじめる',
      run: function () { openModal(ctx); }
    };
  }

  function register(reg) {
    if (!reg || typeof reg.register !== 'function' || reg.__p172SpeakingFinishRegistered) return;
    reg.__p172SpeakingFinishRegistered = true;
    reg.register(buildCard);
  }

  if (global.EigoFlowAutoNavHooks && typeof global.EigoFlowAutoNavHooks.register === 'function') {
    register(global.EigoFlowAutoNavHooks);
  } else {
    try {
      Object.defineProperty(global, 'EigoFlowAutoNavHooks', {
        configurable: true,
        enumerable: true,
        get: function () { return undefined; },
        set: function (val) {
          Object.defineProperty(global, 'EigoFlowAutoNavHooks', {
            value: val, writable: true, configurable: true, enumerable: true
          });
          register(val);
        }
      });
    } catch (_) {}
  }

  global.EigoFlowG3SpeakingFinish = {
    VERSION: 'phase172',
    PROMPTS: PROMPTS,
    SESSION_SIZE: SESSION_SIZE,
    CARD_ID: CARD_ID,
    pickSession: pickSession,
    masteredCount: masteredCount,
    buildCard: buildCard,
    openModal: openModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
