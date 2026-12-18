// 役割: AI先生ハブ（Bridgeコード連動・アプリ内Gemini先生・MCP共有同期）の状態管理とイベント制御を担当する
// 公開する関数: window.EigoFlowAiCoach (create, updateAiHomeBadge, applyAiSyncPayload, openAiCoach, switchAiTab, bindAiCoachEvents)
// 依存先: window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      KUMON_UNITS, $, $$, getGeminiKey, setGeminiKey, clearGeminiKey,
      cleanEn, normEn, el, saveData, recordStudyActivity, sfx,
      stopSpeech, stopMicRec, startMicCapture, requestSpeak, toast,
      showView, renderHome, kmNormalizeForEval, kmState, kmIsStagePassed,
      kmAllItems, kmGetDueItems
    } = app;

    let aiLiveHistory = [];
    let aiCurrentDrill = null;
    let aiMcpFileHandle = null;
    let aiLiveBusy = false;

    function aiCollectStudentSnapshot(gradeOverride) {
      const ks = kmState();
      const tg = (gradeOverride && gradeOverride !== 'auto') ? gradeOverride : (ks.targetGrade || '5');
      const gradeUnits = KUMON_UNITS.filter(u => u.grade === tg);
      const unpassedUnits = gradeUnits.filter(u => !kmIsStagePassed(u.id, 'unit_test')).map(u => `${u.id}:${u.title}`);
      const dueItems = kmGetDueItems().slice(0, 10).map(it => ({ id: it.id, en: it.en, ja: it.ja }));
      const weakEntries = Object.entries(ks.weak || {}).filter(([, c]) => c > 0).slice(0, 8);
      const allItemsMap = {};
      kmAllItems().forEach(it => { allItemsMap[it.id] = it; });
      const weakItems = weakEntries.map(([id]) => allItemsMap[id]).filter(Boolean).map(it => ({ id: it.id, en: it.en, ja: it.ja }));
      const g5VocabCount = Object.keys(ks.g5VocabDone || {}).length;
      const g5QaCount = Object.keys(ks.g5QaDone || {}).length;
      const g5RpCount = Object.keys(ks.g5RoleplayDone || {}).length;
      const totalG5Vocab = (Array.isArray(app.EIKEN5_FULL_VOCAB))
        ? app.EIKEN5_FULL_VOCAB.reduce((s, c) => s + (c.items || c.words || []).length, 0) : 570;
      const sampleVocab = (Array.isArray(app.EIKEN5_FULL_VOCAB))
        ? app.EIKEN5_FULL_VOCAB.slice(0, 6).map(c => `${c.name}: ${(c.items || c.words || []).slice(0, 8).map(w => w[0]).join(', ')}`).join(' / ')
        : 'apple, dog, play, like, school';
      return {
        profileName: (app.STORE.profiles && app.STORE.profiles[app.STORE.activeProfileId] && app.STORE.profiles[app.STORE.activeProfileId].name) || '学習者',
        targetGrade: tg,
        unpassedUnits,
        dueItems,
        weakItems,
        g5Progress: { vocab: g5VocabCount, totalVocab: totalG5Vocab, qa: g5QaCount, roleplay: g5RpCount },
        sampleVocab,
        drillQueueCount: (ks.aiDrillQueue || []).length,
        mistakeStats: ks.mistakeStats || { article: 0, inflection: 0, typo: 0, hint: 0, major: 0 },
        recentMistakes: (ks.mistakeLogs || []).slice(0, 8).map(m => ({
          mode: m.mode, grade: m.grade, ja: m.ja, userAns: m.userAns, target: m.target, kind: m.kind, label: m.label
        }))
      };
    }

    function updateAiHomeBadge() {
      const badge = $('aiHomeStatusBadge');
      if (!badge) return;
      const ks = kmState();
      const qLen = (ks.aiDrillQueue || []).length;
      const hasKey = !!getGeminiKey();
      const parts = [];
      parts.push(hasKey ? '✨ API接続可' : '🔗 無料ブリッジ対応');
      if (qLen > 0) parts.push(`⚡ 特訓キュー ${qLen}問`);
      badge.textContent = parts.join(' ｜ ');
    }

    function aiEncodeSyncCode(obj) {
      const json = JSON.stringify(obj);
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      bytes.forEach(b => { bin += String.fromCharCode(b); });
      const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return 'RTAI1:' + b64;
    }

    function aiDecodeSyncPayload(rawText) {
      const txt = String(rawText || '').trim();
      if (!txt) throw new Error('コードが空です');
      const m = txt.match(/RTAI1:([A-Za-z0-9_-]+)/);
      if (m) {
        let b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const json = new TextDecoder().decode(bytes);
        return JSON.parse(json);
      }
      const jsonMatch = txt.match(/\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
      throw new Error('RTAI1:コード または JSON が見つかりませんでした');
    }

    function applyAiSyncPayload(rawOrObj) {
      const ks = kmState();
      let payload;
      try {
        payload = (typeof rawOrObj === 'string') ? aiDecodeSyncPayload(rawOrObj) : rawOrObj;
      } catch (e) {
        return { ok: false, message: '⚠️ 読み込みエラー: ' + e.message };
      }
      if (!payload || typeof payload !== 'object') {
        return { ok: false, message: '⚠️ 有効なデータ形式ではありません。' };
      }
      const now = Date.now();
      let masteredCnt = 0;
      let reviewCnt = 0;
      let drillCnt = 0;
      let vocabCnt = 0;

      const allItems = kmAllItems();
      const findItemByEn = (enText) => {
        const n = normEn(enText);
        if (!n) return null;
        return allItems.find(it => normEn(it.en) === n) || null;
      };

      const masteredList = Array.isArray(payload.mastered) ? payload.mastered : [];
      masteredList.forEach(entry => {
        const en = typeof entry === 'string' ? entry : (entry && entry.en);
        if (!en) return;
        const matched = findItemByEn(en);
        if (matched) {
          ks.scanned[matched.id] = true;
          ks.srs[matched.id] = { box: 2, nextDue: now + 3 * 86400000, lastAt: now };
          if (ks.weak[matched.id]) delete ks.weak[matched.id];
        }
        masteredCnt++;
      });

      const reviewList = Array.isArray(payload.review) ? payload.review : [];
      reviewList.forEach(entry => {
        const en = typeof entry === 'string' ? entry : (entry && entry.en);
        const ja = (entry && entry.ja) ? String(entry.ja) : 'AI会話で復習したい表現';
        if (!en) return;
        const matched = findItemByEn(en);
        if (matched) {
          ks.weak[matched.id] = (ks.weak[matched.id] || 0) + 1;
          ks.srs[matched.id] = { box: 0, nextDue: now, lastAt: now };
        }
        if (!ks.aiDrillQueue.some(q => normEn(q.en) === normEn(en))) {
          ks.aiDrillQueue.push({ en: cleanEn(en), ja, reason: 'AI先生からの復習指定', addedAt: now });
          drillCnt++;
        }
        reviewCnt++;
      });

      const drillList = Array.isArray(payload.drill) ? payload.drill : [];
      drillList.forEach(entry => {
        if (!entry || !entry.en) return;
        if (!ks.aiDrillQueue.some(q => normEn(q.en) === normEn(entry.en))) {
          ks.aiDrillQueue.push({ en: cleanEn(entry.en), ja: entry.ja || 'AI先生からの特訓', reason: entry.reason || 'AI特訓キュー', addedAt: now });
          drillCnt++;
        }
      });

      const vocabList = Array.isArray(payload.vocab) ? payload.vocab : [];
      vocabList.forEach(w => {
        const key = String(w || '').trim().toLowerCase();
        if (key) { ks.g5VocabDone[key] = true; vocabCnt++; }
      });

      ks.aiCoachLogs.unshift({
        at: now,
        source: payload.source || 'bridge',
        note: String(payload.note || 'AI英会話レッスン完了').slice(0, 160),
        masteredCnt, reviewCnt, drillCnt, vocabCnt
      });
      if (ks.aiCoachLogs.length > 30) ks.aiCoachLogs.length = 30;

      recordStudyActivity(Math.max(10, (masteredCnt + reviewCnt) * 12), 0);
      saveData();
      updateAiHomeBadge();
      renderAiMcpQueue();
      return {
        ok: true,
        message: `✅ 同期完了！ 習得 ${masteredCnt}件 ／ 復習追加 ${reviewCnt}件 ／ 特訓キュー +${drillCnt}問 ／ 単語 ${vocabCnt}語`
      };
    }

    function buildAiBridgePrompt() {
      const mode = $('aiBridgeMode') ? $('aiBridgeMode').value : 'kids5';
      const gradeOv = $('aiBridgeGrade') ? $('aiBridgeGrade').value : 'auto';
      const topic = $('aiBridgeTopic') ? $('aiBridgeTopic').value.trim() : '';
      const snap = aiCollectStudentSnapshot(gradeOv);

      const modeDesc = {
        kids5: '小学生向けの英検5級英会話レッスン（1ターン1〜2文のやさしい英語、英検5級の語彙570語と基礎文法のみ使用）',
        weak: '弱点文法と忘れかけ復習を会話の中で自然に引き出す集中コーチング',
        talk: `英検${snap.targetGrade}級の語彙・文法範囲で自由自在に話すフリートーク`,
        roleplay: `英検${snap.targetGrade}級レベルのリアル場面ロールプレイ（カフェ注文・道案内・学校生活など）`
      }[mode] || '英会話レッスン';

      const dueStr = snap.dueItems.length
        ? snap.dueItems.map(x => `- ${x.en}（${x.ja}）`).join('\n')
        : '- なし（新しい基本表現からスタート）';
      const unpassedStr = snap.unpassedUnits.length
        ? snap.unpassedUnits.slice(0, 6).join(' / ')
        : '全単元クリア済み（応用スピーキング）';
      const ms = snap.mistakeStats || {};
      const mistakeSummary = `冠詞抜け ${ms.article || 0}回 / 語尾(s・ed) ${ms.inflection || 0}回 / 1文字スペル ${ms.typo || 0}回 / ヒント使用 ${ms.hint || 0}回 / 語順・語彙 ${ms.major || 0}回`;
      const recentMistakeStr = (snap.recentMistakes && snap.recentMistakes.length)
        ? snap.recentMistakes.slice(0, 5).map(m => `- 「${m.userAns}」→ 正解「${m.target}」（${m.label}）`).join('\n')
        : '- まだ記録なし';

      return [
        `あなたは小学生・中学生向けのやさしい英語コーチです。学習アプリ「RelayTown」のフロントエンド先生として振る舞ってください。`,
        ``,
        `【学習者データ（RelayTownから自動出力）】`,
        `- 目標級: 英検${snap.targetGrade}級`,
        `- 今回の形式: ${modeDesc}`,
        topic ? `- 希望トピック: ${topic}` : `- 希望トピック: 学習者が興味を持ちやすい身近な話題`,
        `- 未合格の文法単元: ${unpassedStr}`,
        `- 今日の復習リスト（会話に混ぜて確認したい表現）:\n${dueStr}`,
        `- 英検5級進捗: 単語 ${snap.g5Progress.vocab}/${snap.g5Progress.totalVocab}語・即答 ${snap.g5Progress.qa}/30・会話 ${snap.g5Progress.roleplay}/6`,
        `- 間違い方の傾向: ${mistakeSummary}`,
        `- 直近の間違い実例（このクセを意識して優しく指導）:\n${recentMistakeStr}`,
        ``,
        `【指導ルール（厳守）】`,
        `1. 使う英語は必ず「英検${snap.targetGrade}級以下」の語彙・文法に厳密に限定する（高校レベルや難しい熟語は禁止）。`,
        `2. 1回の返答は英語1〜2文の短い会話にする。日本語訳は学習者が困った時だけ添える。`,
        `3. 学習者が少し間違えてもまず褒めてから、自然な言い方を1つだけ優しく示す。`,
        `4. 学習者が「終わり」「まとめ」と言ったら、最後にアプリへ取り込むためのJSONを以下の形式で1つだけ出力する：`,
        '```json',
        '{ "source": "gemini_bridge", "mastered": ["言えた英文"], "review": [{"en": "復習したい英文", "ja": "日本語訳"}], "vocab": ["使った単語"], "note": "今日のひとこと" }',
        '```',
        ``,
        `準備ができたら、まずは明るいあいさつと簡単な1問目の英語の質問から始めてください！`
      ].join('\n');
    }

    function refreshAiBridgePrompt() {
      const out = $('aiBridgePromptOut');
      if (out) out.value = buildAiBridgePrompt();
    }

    // --- TAB B: IN-APP AI TEACHER (GEMINI API + FUNCTION CALLING) ---
    function refreshAiLiveUiStatus() {
      const hasKey = !!getGeminiKey();
      const badge = $('aiLiveKeyBadge');
      if (badge) {
        badge.textContent = hasKey ? '✅ APIキー設定済（無料枠/有料枠）' : '⚠️ APIキー未設定（オフライン体験可）';
        badge.className = hasKey ? 'badge ok' : 'badge';
      }
      const modeSel = $('aiLiveEngineMode');
      if (modeSel && !hasKey && modeSel.value === 'api') {
        // Keep selectable, user can switch to offline or enter key
      }
    }

    function appendAiChatBubble(role, text, opts) {
      const feed = $('aiLiveChat');
      if (!feed) return;
      const div = document.createElement('div');
      div.className = 'ai-msg ' + role;
      if (role === 'tool') {
        div.textContent = text;
        feed.appendChild(div);
        feed.scrollTop = feed.scrollHeight;
        return;
      }
      const mainP = document.createElement('div');
      mainP.style.whiteSpace = 'pre-wrap';
      mainP.textContent = text;
      div.appendChild(mainP);

      if (role === 'bot' && opts && opts.enSpeak) {
        const bar = document.createElement('div');
        bar.className = 'row';
        bar.style.marginTop = '6px';
        bar.style.gap = '6px';
        const b1 = el('button', { type: 'button', class: 'btn xs' }, '🔊 聞く');
        b1.addEventListener('click', () => requestSpeak(opts.enSpeak, 0.92));
        const b2 = el('button', { type: 'button', class: 'btn xs' }, '🐢 ゆっくり');
        b2.addEventListener('click', () => requestSpeak(opts.enSpeak, 0.72));
        bar.appendChild(b1);
        bar.appendChild(b2);
        if (opts.jaHint) {
          const bJa = el('button', { type: 'button', class: 'btn xs' }, '🇯🇵 日本語ヒント');
          const jaDiv = el('div', { class: 'sub', style: 'margin-top:4px;font-size:0.82rem;color:#475569;' }, opts.jaHint);
          jaDiv.hidden = true;
          bJa.addEventListener('click', () => { jaDiv.hidden = !jaDiv.hidden; });
          bar.appendChild(bJa);
          div.appendChild(bar);
          div.appendChild(jaDiv);
        } else {
          div.appendChild(bar);
        }
      }
      feed.appendChild(div);
      feed.scrollTop = feed.scrollHeight;
    }

    function showAiInlineDrill(en, ja, reason) {
      aiCurrentDrill = { en: cleanEn(en), ja: ja || '声またはタイプで練習しよう', reason: reason || 'AI先生からの即席特訓' };
      $('aiDrillReason').textContent = aiCurrentDrill.reason;
      $('aiDrillJa').textContent = aiCurrentDrill.ja;
      $('aiDrillEn').textContent = aiCurrentDrill.en;
      $('aiDrillInput').value = '';
      $('aiDrillFeedback').textContent = '';
      $('aiLiveDrillCard').hidden = false;
      requestSpeak(aiCurrentDrill.en, 0.88);
    }

    function executeAiToolCall(name, args) {
      const ks = kmState();
      if (name === 'get_student_progress') {
        const snap = aiCollectStudentSnapshot('auto');
        appendAiChatBubble('tool', `📊 アプリから学習データ取得（英検${snap.targetGrade}級・復習${snap.dueItems.length}件）`);
        return snap;
      }
      if (name === 'launch_typing_drill') {
        const en = cleanEn(args && args.en);
        const ja = (args && args.ja) || 'AI先生からの特訓文';
        const reason = (args && args.reason) || '会話の中で出てきた重要表現を定着させよう！';
        if (en) {
          showAiInlineDrill(en, ja, reason);
          if (!ks.aiDrillQueue.some(q => normEn(q.en) === normEn(en))) {
            ks.aiDrillQueue.push({ en, ja, reason, addedAt: Date.now() });
            saveData();
            updateAiHomeBadge();
            renderAiMcpQueue();
          }
          appendAiChatBubble('tool', `⚡ 特訓カードを出題しました: "${en}"`);
          return { status: 'displayed', en, ja };
        }
        return { status: 'error', reason: 'missing en' };
      }
      if (name === 'record_learning_update') {
        const payload = {
          source: 'gemini_live_tool',
          mastered: Array.isArray(args && args.mastered_en) ? args.mastered_en : [],
          review: (args && args.review_en) ? [{ en: args.review_en, ja: (args && args.review_ja) || '復習表現' }] : [],
          vocab: Array.isArray(args && args.vocab_words) ? args.vocab_words : [],
          note: (args && args.summary) || 'アプリ内AI先生レッスン'
        };
        const res = applyAiSyncPayload(payload);
        appendAiChatBubble('tool', res.message);
        return { status: res.ok ? 'saved' : 'error', summary: res.message };
      }
      if (name === 'lookup_grade5_vocab') {
        const kw = String((args && args.keyword) || '').trim().toLowerCase();
        const matches = [];
        if (Array.isArray(app.EIKEN5_FULL_VOCAB)) {
          app.EIKEN5_FULL_VOCAB.forEach(cat => {
            (cat.items || cat.words || []).forEach(w => {
              if (!kw || cat.name.toLowerCase().includes(kw) || w[0].toLowerCase().includes(kw) || w[1].includes(kw)) {
                if (matches.length < 20) matches.push({ en: w[0], ja: w[1], category: cat.name });
              }
            });
          });
        }
        appendAiChatBubble('tool', `📖 英検5級570語バンクを参照（${matches.length}語ヒット）`);
        return { matches };
      }
      return { status: 'unknown_tool' };
    }

    const AI_LIVE_TOOL_DECLARATIONS = [
      {
        name: 'get_student_progress',
        description: 'RelayTownアプリから学習者の現在の目標級、未合格単元、忘れかけ復習の要復習アイテム、5級習得状況を取得する。',
        parameters: { type: 'OBJECT', properties: {} }
      },
      {
        name: 'launch_typing_drill',
        description: '学習者が会話でつまずいた表現や覚えてほしい重要フレーズを、アプリ画面上の「即席特訓カード」として今すぐ出題する。',
        parameters: {
          type: 'OBJECT',
          properties: {
            en: { type: 'STRING', description: '練習させる英語フレーズ（英検5級〜3級レベル）' },
            ja: { type: 'STRING', description: '日本語の意味' },
            reason: { type: 'STRING', description: 'なぜこの文を練習するか（小学生にもわかる短い理由）' }
          },
          required: ['en', 'ja']
        }
      },
      {
        name: 'record_learning_update',
        description: '会話中に上手に言えた英文を習得済みに、復習したい英文を復習リスト＆特訓キューに保存する。',
        parameters: {
          type: 'OBJECT',
          properties: {
            mastered_en: { type: 'ARRAY', items: { type: 'STRING' }, description: '上手に言えた英文リスト' },
            review_en: { type: 'STRING', description: '復習に追加する英文' },
            review_ja: { type: 'STRING', description: '復習に追加する英文の日本語訳' },
            vocab_words: { type: 'ARRAY', items: { type: 'STRING' }, description: '会話で使えた英単語' },
            summary: { type: 'STRING', description: 'レッスンの短いまとめ' }
          }
        }
      },
      {
        name: 'lookup_grade5_vocab',
        description: '英検5級の全570語バンクからカテゴリやキーワードで語彙を検索し、5級の範囲内の単語を確認する。',
        parameters: {
          type: 'OBJECT',
          properties: {
            keyword: { type: 'STRING', description: '検索キーワード（英語・日本語・カテゴリ名）' }
          }
        }
      }
    ];

    function buildAiLiveSystemPrompt() {
      const focus = $('aiLiveFocus') ? $('aiLiveFocus').value : 'kids5';
      const snap = aiCollectStudentSnapshot(focus === 'kids5' ? '5' : 'auto');
      return `あなたは英語学習アプリ「RelayTown」に内蔵された、やさしくて明るい英会話の先生です。
現在の学習者の目標は「英検${snap.targetGrade}級」です。
【絶対ルール】
1. 使う英語は必ず英検${snap.targetGrade}級以下のやさしい単語と文法に限定する。
2. 1回の返答は「短い英語1〜2文」を基本とし、必要な時だけカッコ書きで短い日本語ヒントを添える。
3. 学習者がつまずいたり「英語でどう言うの？」と聞いた時は、積極的に launch_typing_drill ツールを呼び出して、画面上に即席特訓カードを出題する。
4. 学習者が上手に答えられた時や「まとめて記録」と言った時は、record_learning_update ツールを呼び出してアプリの学習履歴と復習リストへ保存する。
5. 最初の返答や進捗確認には get_student_progress を活用してよい。
未合格単元: ${snap.unpassedUnits.slice(0, 4).join(', ') || 'なし'}
今日の忘れかけ復習: ${snap.dueItems.slice(0, 4).map(x => x.en).join(' / ') || 'なし'}
間違い方の傾向: 冠詞抜け${(snap.mistakeStats && snap.mistakeStats.article) || 0}回 / 語尾${(snap.mistakeStats && snap.mistakeStats.inflection) || 0}回 / スペル${(snap.mistakeStats && snap.mistakeStats.typo) || 0}回 / 語順・語彙${(snap.mistakeStats && snap.mistakeStats.major) || 0}回
直近の誤答例: ${(snap.recentMistakes || []).slice(0, 3).map(m => `${m.userAns}=>${m.target}(${m.kind})`).join(' / ') || 'なし'}`;
    }

    function runOfflineAiTeacher(userText) {
      const low = String(userText || '').toLowerCase();
      const snap = aiCollectStudentSnapshot('5');
      if (low.includes('まとめ') || low.includes('記録') || low.includes('finish')) {
        executeAiToolCall('record_learning_update', {
          mastered_en: ['I like apples.'],
          review_en: 'Do you play soccer after school?',
          review_ja: '放課後にサッカーをしますか？',
          vocab_words: ['apple', 'soccer', 'school'],
          summary: 'オフライン模擬AI先生レッスン完了'
        });
        const en = 'Great job today! I saved your progress to RelayTown. See you next time!';
        appendAiChatBubble('bot', en, { enSpeak: en, jaHint: '今日もよくがんばったね！RelayTownに記録を保存したよ。またね！' });
        requestSpeak(en, 0.9);
        return;
      }
      if (low.includes('どう言う') || low.includes('hint') || low.includes('わからない') || low.includes('help')) {
        const sample = (snap.dueItems && snap.dueItems[0]) || { en: 'I like sushi very much.', ja: '私はお寿司がとても好きです。' };
        executeAiToolCall('launch_typing_drill', {
          en: sample.en,
          ja: sample.ja,
          reason: 'まずはこの1文を声かタイプで打ってみよう！（オフライン模擬ツール連動）'
        });
        const en = `Let's practice this sentence together! Try saying: "${sample.en}"`;
        appendAiChatBubble('bot', en, { enSpeak: en, jaHint: `この文を一緒に練習しよう！「${sample.ja}」` });
        return;
      }
      const replies = [
        { en: 'Nice! What food do you like?', ja: 'いいね！どんな食べ物が好き？', drill: { en: 'I like curry and rice.', ja: '私はカレーライスが好きです。' } },
        { en: 'Sounds fun! Do you have any pets?', ja: '楽しそうだね！ペットは飼っている？', drill: { en: 'I have a cute dog.', ja: '私はかわいい犬を飼っています。' } },
        { en: 'Awesome! What do you do after school?', ja: 'すごいね！放課後は何をするの？', drill: { en: 'I play games with my friends.', ja: '友達とゲームをします。' } }
      ];
      const pick = replies[aiLiveHistory.length % replies.length];
      aiLiveHistory.push({ role: 'user', parts: [{ text: userText }] });
      aiLiveHistory.push({ role: 'model', parts: [{ text: pick.en }] });
      if (aiLiveHistory.length === 4) {
        executeAiToolCall('launch_typing_drill', { en: pick.drill.en, ja: pick.drill.ja, reason: '会話で使ってみよう！' });
      }
      appendAiChatBubble('bot', pick.en, { enSpeak: pick.en, jaHint: pick.ja });
      requestSpeak(pick.en, 0.9);
    }

    async function sendAiLiveMessage(userText) {
      const txt = String(userText || '').trim();
      if (!txt || aiLiveBusy) return;
      appendAiChatBubble('user', txt);
      if ($('aiLiveInput')) $('aiLiveInput').value = '';

      const engineMode = $('aiLiveEngineMode') ? $('aiLiveEngineMode').value : 'api';
      const apiKey = getGeminiKey();
      if (engineMode === 'offline' || !apiKey) {
        if (engineMode === 'api' && !apiKey) {
          appendAiChatBubble('tool', 'ℹ️ APIキー未設定のため「オフライン模擬AI先生」で応答しました（上の🔑ボタンから無料APIキーを設定できます）');
        }
        runOfflineAiTeacher(txt);
        return;
      }

      aiLiveBusy = true;
      const sendBtn = $('btnAiLiveSend');
      if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = '考え中...'; }

      try {
        aiLiveHistory.push({ role: 'user', parts: [{ text: txt }] });
        const model = ($('aiLiveModel') && $('aiLiveModel').value) || 'gemini-3.5-flash-lite';
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

        for (let step = 0; step < 3; step++) {
          const body = {
            systemInstruction: { parts: [{ text: buildAiLiveSystemPrompt() }] },
            contents: aiLiveHistory.slice(-16),
            tools: [{ functionDeclarations: AI_LIVE_TOOL_DECLARATIONS }]
          };
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          if (!res.ok) {
            const errTxt = await res.text().catch(() => '');
            throw new Error(`HTTP ${res.status} ${errTxt.slice(0, 120)}`);
          }
          const data = await res.json();
          const cand = data.candidates && data.candidates[0];
          const parts = (cand && cand.content && cand.content.parts) || [];
          aiLiveHistory.push({ role: 'model', parts });

          const fnCalls = parts.filter(p => p.functionCall);
          const textParts = parts.filter(p => p.text).map(p => p.text).join('\n').trim();

          if (textParts) {
            const enOnly = textParts.replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim() || textParts;
            appendAiChatBubble('bot', textParts, { enSpeak: enOnly });
            requestSpeak(enOnly, 0.9);
          }

          if (fnCalls.length === 0) break;

          const fnResponseParts = fnCalls.map(fc => {
            const out = executeAiToolCall(fc.functionCall.name, fc.functionCall.args || {});
            return { functionResponse: { name: fc.functionCall.name, response: { result: out } } };
          });
          aiLiveHistory.push({ role: 'user', parts: fnResponseParts });
        }
      } catch (e) {
        appendAiChatBubble('tool', '⚠️ Gemini API通信エラー: ' + e.message + '（無料枠レート制限やキーを確認してください）');
      } finally {
        aiLiveBusy = false;
        if (sendBtn) { sendBtn.disabled = false; sendBtn.textContent = '送信'; }
      }
    }

    function resetAiLiveSession() {
      aiLiveHistory = [];
      if ($('aiLiveChat')) $('aiLiveChat').innerHTML = '';
      if ($('aiLiveDrillCard')) $('aiLiveDrillCard').hidden = true;
      const greet = 'Hello! I am your AI English teacher. What do you like to do after school?';
      appendAiChatBubble('bot', greet, { enSpeak: greet, jaHint: 'こんにちは！AI英語先生だよ。放課後は何をするのが好き？' });
      refreshAiLiveUiStatus();
    }

    // --- TAB C: MCP / SHARED STATE SYNC ---
    function buildMcpExportEnvelope() {
      return {
        schema: 'relaytown_mcp_state_v1',
        exportedAt: new Date().toISOString(),
        activeProfileId: app.STORE.activeProfileId,
        snapshot: aiCollectStudentSnapshot('auto'),
        store: app.STORE
      };
    }

    function renderAiMcpQueue() {
      const box = $('aiMcpQueueBox');
      if (!box) return;
      const ks = kmState();
      const q = ks.aiDrillQueue || [];
      if (q.length === 0) {
        box.innerHTML = '<span class="sub">現在、外部AI / MCPから予約された特訓キューはありません。</span>';
        return;
      }
      box.innerHTML = '';
      const head = el('div', { class: 'between', style: 'margin-bottom:6px;' },
        el('strong', {}, `⚡ AI特訓キュー（${q.length}問）`),
        (() => {
          const b = el('button', { type: 'button', class: 'btn xs primary' }, '▶ 最初の1問を特訓カードで開く');
          b.addEventListener('click', () => {
            switchAiTab('live');
            showAiInlineDrill(q[0].en, q[0].ja, q[0].reason || 'MCP / AI特訓キュー');
          });
          return b;
        })()
      );
      box.appendChild(head);
      q.slice(0, 5).forEach((item, idx) => {
        const row = el('div', { class: 'between', style: 'padding:4px 0;border-top:1px solid #f1f5f9;' },
          el('span', {}, `${idx + 1}. ${item.en}（${item.ja}）`),
          (() => {
            const rm = el('button', { type: 'button', class: 'btn xs' }, '✓ 完了');
            rm.addEventListener('click', () => {
              ks.aiDrillQueue.splice(idx, 1);
              saveData();
              updateAiHomeBadge();
              renderAiMcpQueue();
            });
            return rm;
          })()
        );
        box.appendChild(row);
      });
    }

    function refreshAiMcpConfig() {
      const out = $('aiMcpConfigOut');
      if (!out) return;
      const scriptPath = ($('aiMcpScriptInput') && $('aiMcpScriptInput').value.trim()) || '/path/to/relaytown_mcp_server.py';
      const statePath = ($('aiMcpPathInput') && $('aiMcpPathInput').value.trim()) || '/path/to/relaytown_state.json';
      const cfg = {
        mcpServers: {
          relaytown: {
            command: 'python3',
            args: [scriptPath],
            env: {
              RELAYTOWN_STATE_PATH: statePath
            }
          }
        }
      };
      out.value = JSON.stringify(cfg, null, 2);
    }

    function importMcpJsonObject(obj) {
      if (!obj || typeof obj !== 'object') throw new Error('JSON形式が正しくありません');
      const ks = kmState();
      let importedDrills = 0;
      let importedLogs = 0;

      // Support both full MCP envelope and direct store export
      const srcStore = obj.store || (obj.profiles ? obj : null);
      if (srcStore && srcStore.profiles && srcStore.profiles[app.STORE.activeProfileId]) {
        const remoteKumon = (srcStore.profiles[app.STORE.activeProfileId].kumon) || {};
        if (Array.isArray(remoteKumon.aiDrillQueue)) {
          remoteKumon.aiDrillQueue.forEach(item => {
            if (item && item.en && !ks.aiDrillQueue.some(q => normEn(q.en) === normEn(item.en))) {
              ks.aiDrillQueue.push(item);
              importedDrills++;
            }
          });
        }
        if (remoteKumon.srs && typeof remoteKumon.srs === 'object') {
          Object.keys(remoteKumon.srs).forEach(k => {
            const r = remoteKumon.srs[k];
            const l = ks.srs[k];
            if (!l || (r.lastAt || 0) > (l.lastAt || 0)) ks.srs[k] = r;
          });
        }
        if (remoteKumon.fsrsMap && typeof remoteKumon.fsrsMap === 'object') {
          if (!ks.fsrsMap || typeof ks.fsrsMap !== 'object') ks.fsrsMap = {};
          Object.keys(remoteKumon.fsrsMap).forEach(k => {
            const r = remoteKumon.fsrsMap[k];
            const l = ks.fsrsMap[k];
            if (r && (!l || (r.lastAt || 0) > (l.lastAt || 0))) ks.fsrsMap[k] = r;
          });
        }
        if (remoteKumon.g5VocabDone && typeof remoteKumon.g5VocabDone === 'object') {
          Object.assign(ks.g5VocabDone, remoteKumon.g5VocabDone);
        }
        if (Array.isArray(remoteKumon.aiCoachLogs)) {
          importedLogs = remoteKumon.aiCoachLogs.length;
          const seen = new Set(ks.aiCoachLogs.map(x => x.at));
          remoteKumon.aiCoachLogs.forEach(lg => {
            if (lg && !seen.has(lg.at)) ks.aiCoachLogs.unshift(lg);
          });
          if (ks.aiCoachLogs.length > 30) ks.aiCoachLogs.length = 30;
        }
      } else if (obj.mastered || obj.review || obj.drill) {
        return applyAiSyncPayload(obj);
      }

      saveData();
      updateAiHomeBadge();
      renderAiMcpQueue();
      return { ok: true, message: `✅ 外部AIファイルと同期完了（新規特訓キュー +${importedDrills}問・履歴 ${importedLogs}件確認）` };
    }

    function switchAiTab(tabName) {
      ['bridge', 'live', 'mcp'].forEach(t => {
        const panel = $('aiTab' + t.charAt(0).toUpperCase() + t.slice(1));
        const btn = $('aiTabBtn' + t.charAt(0).toUpperCase() + t.slice(1));
        if (panel) panel.hidden = (t !== tabName);
        if (btn) btn.classList.toggle('active', t === tabName);
      });
      if (tabName === 'bridge') refreshAiBridgePrompt();
      if (tabName === 'live') {
        refreshAiLiveUiStatus();
        if ($('aiLiveChat') && $('aiLiveChat').children.length === 0) resetAiLiveSession();
      }
      if (tabName === 'mcp') {
        renderAiMcpQueue();
        refreshAiMcpConfig();
      }
    }

    function openAiCoach(tabName) {
      const ks = kmState();
      if ($('aiCoachHeaderBadge')) $('aiCoachHeaderBadge').textContent = `目標: 英検${ks.targetGrade || '5'}級`;
      showView('viewAiCoach');
      switchAiTab(tabName || 'bridge');
    }

    function bindAiCoachEvents() {
      // AI Coach Hub (A / B / C)
      $('btnOpenAiBridge').addEventListener('click', () => openAiCoach('bridge'));
      $('btnOpenAiLive').addEventListener('click', () => openAiCoach('live'));
      $('btnOpenAiMcp').addEventListener('click', () => openAiCoach('mcp'));
      $('btnAiBackHome').addEventListener('click', () => { stopMicRec(); stopSpeech(); renderHome(); showView('viewHome'); });
      $$('.ai-tab').forEach(btn => btn.addEventListener('click', () => switchAiTab(btn.dataset.aiTab)));

      // Tab A: Bridge
      ['aiBridgeMode', 'aiBridgeGrade', 'aiBridgeTopic'].forEach(id => {
        $(id).addEventListener('input', refreshAiBridgePrompt);
        $(id).addEventListener('change', refreshAiBridgePrompt);
      });
      $('btnAiRefreshPrompt').addEventListener('click', () => { refreshAiBridgePrompt(); toast('最新の学習状態で更新しました'); });
      $('btnAiCopyPrompt').addEventListener('click', async () => {
        refreshAiBridgePrompt();
        try {
          await navigator.clipboard.writeText($('aiBridgePromptOut').value);
          toast('指導プロンプトをコピーしました！Gemini や Muse に貼り付けてください');
        } catch (_) {
          $('aiBridgePromptOut').select();
          document.execCommand('copy');
          toast('指導プロンプトをコピーしました！');
        }
      });
      $('btnAiImportCode').addEventListener('click', () => {
        const res = applyAiSyncPayload($('aiBridgeImportInput').value);
        $('aiBridgeImportStatus').textContent = res.message;
        if (res.ok) { $('aiBridgeImportInput').value = ''; sfx.ok(); }
      });
      $('btnAiImportSample').addEventListener('click', () => {
        const sample = aiEncodeSyncCode({
          source: 'sample_test',
          mastered: ['I like apples.'],
          review: [{ en: 'Do you play soccer after school?', ja: '放課後にサッカーをしますか？' }],
          vocab: ['apple', 'soccer'],
          note: 'サンプル動作テスト'
        });
        $('aiBridgeImportInput').value = sample;
        const res = applyAiSyncPayload(sample);
        $('aiBridgeImportStatus').textContent = res.message + '（テストコード反映済み）';
        sfx.ok();
      });

      // Tab B: In-App AI Teacher
      $('btnAiLiveKeySetup').addEventListener('click', () => {
        $('aiLiveKeyBox').hidden = !$('aiLiveKeyBox').hidden;
        if (!$('aiLiveKeyBox').hidden) $('aiLiveKeyInput').value = getGeminiKey();
      });
      $('btnAiLiveKeyClose').addEventListener('click', () => { $('aiLiveKeyBox').hidden = true; });
      $('btnAiLiveKeySave').addEventListener('click', () => {
        const k = $('aiLiveKeyInput').value.trim();
        if (k) { setGeminiKey(k); toast('Gemini APIキーを保存しました'); }
        else { clearGeminiKey(); toast('APIキーを削除しました'); }
        if ($('setGeminiKey')) $('setGeminiKey').value = k;
        $('aiLiveKeyBox').hidden = true;
        refreshAiLiveUiStatus();
        updateAiHomeBadge();
      });
      $('btnAiLiveReset').addEventListener('click', resetAiLiveSession);
      $('btnAiLiveSend').addEventListener('click', () => sendAiLiveMessage($('aiLiveInput').value));
      $('aiLiveInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); sendAiLiveMessage($('aiLiveInput').value); }
      });
      $('btnAiLiveMic').addEventListener('click', () => {
        startMicCapture($('btnAiLiveMic'), (tr) => { $('aiLiveInput').value = tr; sendAiLiveMessage(tr); });
      });
      $('btnAiQuickRepeat').addEventListener('click', () => sendAiLiveMessage('One more time, please.'));
      $('btnAiQuickHint').addEventListener('click', () => sendAiLiveMessage('英語でどう言うの？ヒントと特訓カードを出してください。'));
      $('btnAiQuickFinish').addEventListener('click', () => sendAiLiveMessage('今日のレッスンをまとめて、習得と復習をアプリに記録してください。'));

      // Inline Drill Card
      $('btnAiDrillClose').addEventListener('click', () => { $('aiLiveDrillCard').hidden = true; });
      $('btnAiDrillSpeak').addEventListener('click', () => { if (aiCurrentDrill) requestSpeak(aiCurrentDrill.en, 0.85); });
      $('btnAiDrillMic').addEventListener('click', () => {
        startMicCapture($('btnAiDrillMic'), (tr) => { $('aiDrillInput').value = tr; $('btnAiDrillCheck').click(); });
      });
      $('btnAiDrillCheck').addEventListener('click', () => {
        if (!aiCurrentDrill) return;
        const ans = $('aiDrillInput').value.trim();
        if (!ans) return;
        const ok = kmNormalizeForEval(ans) === kmNormalizeForEval(aiCurrentDrill.en);
        if (ok) {
          sfx.ok();
          $('aiDrillFeedback').textContent = '🎉 完璧！言えた＆打てたね！（習得記録に反映しました）';
          const ks = kmState();
          ks.aiDrillQueue = (ks.aiDrillQueue || []).filter(q => normEn(q.en) !== normEn(aiCurrentDrill.en));
          recordStudyActivity(aiCurrentDrill.en.length, 0);
          saveData();
          updateAiHomeBadge();
          renderAiMcpQueue();
        } else {
          sfx.ng();
          $('aiDrillFeedback').textContent = `💡 おしい！お手本: ${aiCurrentDrill.en}`;
          requestSpeak(aiCurrentDrill.en, 0.8);
        }
      });
      $('aiDrillInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('btnAiDrillCheck').click(); }
      });

      // Tab C: MCP / Shared File Sync
      ['aiMcpScriptInput', 'aiMcpPathInput'].forEach(id => $(id).addEventListener('input', refreshAiMcpConfig));
      $('btnAiMcpCopyConfig').addEventListener('click', async () => {
        refreshAiMcpConfig();
        try {
          await navigator.clipboard.writeText($('aiMcpConfigOut').value);
          toast('MCP設定JSONをコピーしました');
        } catch (_) {
          $('aiMcpConfigOut').select();
          document.execCommand('copy');
          toast('MCP設定JSONをコピーしました');
        }
      });
      $('btnAiMcpExportJson').addEventListener('click', async () => {
        const jsonStr = JSON.stringify(buildMcpExportEnvelope(), null, 2);
        if (aiMcpFileHandle && aiMcpFileHandle.createWritable) {
          try {
            const w = await aiMcpFileHandle.createWritable();
            await w.write(jsonStr);
            await w.close();
            $('aiMcpSyncStatus').textContent = '✅ 同期ファイルへ直接保存済 (' + new Date().toLocaleTimeString() + ')';
            toast('同期ファイルへ直接書き出しました');
            return;
          } catch (_) {}
        }
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'relaytown_state.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        $('aiMcpSyncStatus').textContent = '💾 relaytown_state.json を書き出しました';
      });
      $('btnAiMcpLinkFile').addEventListener('click', async () => {
        if (window.showOpenFilePicker) {
          try {
            const [handle] = await window.showOpenFilePicker({
              types: [{ description: 'RelayTown State JSON', accept: { 'application/json': ['.json'] } }]
            });
            aiMcpFileHandle = handle;
            const file = await handle.getFile();
            const text = await file.text();
            if (text.trim()) {
              const res = importMcpJsonObject(JSON.parse(text));
              $('aiMcpSyncStatus').textContent = '🔗 リンク済: ' + handle.name + ' ｜ ' + res.message;
            } else {
              $('aiMcpSyncStatus').textContent = '🔗 リンク済: ' + handle.name;
            }
            toast('同期ファイルをリンクしました');
            return;
          } catch (e) {
            if (e && e.name === 'AbortError') return;
          }
        }
        toast('このブラウザでは下の「書き出す / 読み込む」ボタンで同期できます');
      });
      $('btnAiMcpImportJson').addEventListener('click', () => $('aiMcpFileInput').click());
      $('aiMcpFileInput').addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const txt = await f.text();
          const res = importMcpJsonObject(JSON.parse(txt));
          $('aiMcpSyncStatus').textContent = res.message;
          sfx.ok();
        } catch (err) {
          $('aiMcpSyncStatus').textContent = '⚠️ 読み込み失敗: ' + err.message;
        }
        e.target.value = '';
      });
    }

    return {
      updateAiHomeBadge,
      applyAiSyncPayload,
      openAiCoach,
      switchAiTab,
      bindAiCoachEvents
    };
  }

  var api = { create: create };
  global.EigoFlowAiCoach = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowAiCoach = api;
})(typeof window !== 'undefined' ? window : globalThis);
