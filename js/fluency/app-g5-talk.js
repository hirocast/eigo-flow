// 役割: 小学生〜5級会話マスター道場（Q&A・文章パレット・ロールプレイ・500語単語帳）の描画と操作を担当する
// 公開する関数: window.EigoFlowG5Talk (create, g5AllVocabFlat, updateG5HomeBadge, switchG5Tab, renderG5Qa, submitG5Qa, renderG5Palette, renderG5RoleplayMenu, startG5Roleplay, showG5RpTurn, submitG5RpReply, renderG5VocabBankBase, startG5VocabDrillBase, loadG5VocabDrillItem, checkG5VocabDrill, bindG5TalkEvents)
// 依存先: window.EIGO_FLOW_VOCAB_BANKS, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      $, $$, cleanEn, el, saveData, sfx, soundAllowed, speakNow, stopMicRec, evaluatePronunciation, startMicCapture, requestSpeak, toast, showView, renderHome, kmNormalizeForEval, kmState, kmSyllabifyWord
    } = app;

    /* =========================================================================
     * 9A-3. ELEMENTARY EIKEN 5 CONVERSATION MASTER DOJO & FULL 500+ VOCAB BANK
     * ========================================================================= */

    const G5_PALETTE_FRAMES = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.G5_PALETTE_FRAMES) || [];

    const G5_ROLEPLAY_SCENES = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.G5_ROLEPLAY_SCENES) || [];

    let g5ActiveTab = 'qa';
    let g5QaIdx = 0;
    let g5QaHintStage = 0;
    let g5QaSawModel = false;

    const G5_QA_INTENT_ASK = {
      gq1: '名前を聞かれているよ',
      gq2: '今日の調子を聞かれているよ',
      gq3: '年齢を聞かれているよ',
      gq4: '出身地を聞かれているよ',
      gq5: '今日の曜日を聞かれているよ',
      gq6: '今日の天気を聞かれているよ',
      gq7: '起きる時刻を聞かれているよ',
      gq8: '好きなスポーツを聞かれているよ',
      gq9: '速く泳げるかを聞かれているよ',
      gq10: 'ペットを飼っているかを聞かれているよ',
      gq11: '一番好きな食べ物を聞かれているよ',
      gq12: '好きな教科を聞かれているよ',
      gq13: 'ピアノを弾けるかを聞かれているよ',
      gq14: '住んでいる場所を聞かれているよ',
      gq15: '家族の人数を聞かれているよ',
      gq16: '放課後にすることを聞かれているよ',
      gq17: '犬と猫のどちらが好きかを聞かれているよ',
      gq18: '料理ができるかを聞かれているよ',
      gq19: '好きな色を聞かれているよ',
      gq20: '誕生日の月や日を聞かれているよ',
      gq21: '通学手段を聞かれているよ',
      gq22: '寝る時刻を聞かれているよ',
      gq23: '算数・数学が得意かを聞かれているよ',
      gq24: '好きな季節を聞かれているよ',
      gq25: 'まんがを読むのが好きかを聞かれているよ',
      gq26: '好きな果物を聞かれているよ',
      gq27: '日曜日にしたいことを聞かれているよ',
      gq28: '毎日英語を勉強するかを聞かれているよ',
      gq29: '物を渡されたときのお礼を言おう',
      gq30: '遊びの誘いへの返事をしよう'
    };

    const G5_NON_NAME_WORDS = new Set([
      'fine', 'good', 'great', 'happy', 'ok', 'okay', 'sleepy', 'tired', 'hungry',
      'sad', 'busy', 'sorry', 'well', 'bad', 'sick', 'hot', 'cold', 'warm', 'cool',
      'sunny', 'rainy', 'cloudy', 'from', 'in', 'at', 'on', 'to', 'for', 'not',
      'very', 'so', 'a', 'an', 'the', 'yes', 'no', 'five', 'six', 'seven', 'eight',
      'nine', 'ten', 'eleven', 'twelve', 'years', 'old', 'japan', 'tokyo', 'osaka',
      'kyoto', 'banana', 'apple', 'soccer', 'curry', 'dog', 'cat'
    ]);

    function g5MatchKeyWord(low, key) {
      const k = kmNormalizeForEval(key);
      if (!k) return false;
      const esc = k.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
      return new RegExp('(?:^|\\s)' + esc + '(?:$|\\s)').test(low);
    }

    function g5FirstWordsHint(modelEn) {
      const tokens = String(modelEn || '').trim().split(/\s+/).filter(Boolean);
      if (tokens.length <= 1) return tokens[0] || '';
      const take = tokens.length >= 3 && /^(my|there|i|it|it's|i'm)$/i.test(tokens[0]) ? 2 : 1;
      return tokens.slice(0, take).join(' ') + ' ...';
    }

    function g5PatternFrame(modelEn) {
      const raw = String(modelEn || '').trim();
      if (!raw) return '';
      const punct = /[.!?]$/.test(raw) ? raw.slice(-1) : '.';
      const body = raw.replace(/[.!?]+$/, '').trim();
      if (/\byears old$/i.test(body)) {
        const prefix = body.replace(/\s+\S+\s+years old$/i, '');
        return prefix + ' ___ years old' + punct;
      }
      if (/\bo'clock$/i.test(body)) {
        const prefix = body.replace(/\s+\S+\s+o'clock$/i, '');
        return prefix + " ___ o'clock" + punct;
      }
      const tokens = body.split(/\s+/).filter(Boolean);
      if (tokens.length <= 1) return '___' + punct;
      let take = 1;
      if (tokens.length >= 4 && /^(my name is|i am from|i live in|i go to|i want to|i like to|my favorite)$/i.test(tokens.slice(0, 3).join(' '))) {
        take = 3;
      } else if (tokens.length >= 3 && /^(i'm|i am|it's|it is|i like|i have|i play|i can|i'm from|my name)$/i.test(tokens.slice(0, 2).join(' '))) {
        take = 2;
      } else if (tokens.length >= 3 && /^(i'm|it's|yes,|no,)$/i.test(tokens[0])) {
        take = 1;
      }
      return tokens.slice(0, take).join(' ') + ' ___' + punct;
    }

    function g5ExpandContractions(s) {
      return String(s || '')
        .toLowerCase()
        .replace(/[’`]/g, "'")
        .replace(/\bi'm\b/g, 'i am')
        .replace(/\bmy name's\b/g, 'my name is')
        .replace(/\bit's\b/g, 'it is')
        .replace(/\bthat's\b/g, 'that is')
        .replace(/\bhe's\b/g, 'he is')
        .replace(/\bshe's\b/g, 'she is')
        .replace(/\bwe're\b/g, 'we are')
        .replace(/\bthey're\b/g, 'they are')
        .replace(/\bi've\b/g, 'i have')
        .replace(/\bi'd\b/g, 'i would')
        .replace(/\bdon't\b/g, 'do not')
        .replace(/\bdoesn't\b/g, 'does not')
        .replace(/\bdidn't\b/g, 'did not')
        .replace(/\bcan't\b/g, 'can not')
        .replace(/\bcannot\b/g, 'can not')
        .replace(/\bisn't\b/g, 'is not')
        .replace(/\baren't\b/g, 'are not')
        .replace(/\bwon't\b/g, 'will not')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function g5ExplainVariantDiff(userText, modelEn) {
      const uRaw = String(userText || '').trim();
      const mRaw = String(modelEn || '').trim();
      if (!uRaw || !mRaw) return '';
      const cleanBasic = (s) => s.toLowerCase().replace(/[’`]/g, "'").replace(/[.!?,]/g, '').replace(/\s+/g, ' ').trim();
      if (cleanBasic(uRaw) === cleanBasic(mRaw)) return '';
      if (g5ExpandContractions(uRaw) === g5ExpandContractions(mRaw)) {
        return `💡 表記のちがい：「${uRaw}」とお手本「${mRaw}」は短縮形（I am / I'm など）のちがいだけで、どちらも正しい英語です！`;
      }
      return `💡 お手本とのちがい：あなたの表現「${uRaw}」も自然な正解です（お手本「${mRaw}」は別の言い方の例）。`;
    }

    function evaluateG5QaAnswer(q, rawText) {
      const low = kmNormalizeForEval(rawText);
      const words = low.split(/\s+/).filter(Boolean);
      const ask = G5_QA_INTENT_ASK[q.id] || q.ja;
      const modelEn = (q.helpers && q.helpers[0] && q.helpers[0][1]) || '';
      if (!words.length) return { ok: false, ask, modelEn, reason: 'empty' };

      if (q.id === 'gq1') {
        const m = low.match(/(?:^|\s)(?:my name is|my name s|i am|i m|call me)\s+([a-z][a-z'-]*)/);
        if (!m) return { ok: false, ask, modelEn, reason: 'mismatch' };
        const cand = m[1];
        if (G5_NON_NAME_WORDS.has(cand) || /^\d+$/.test(cand)) {
          return { ok: false, ask, modelEn, reason: 'wrong_intent' };
        }
        return { ok: true, ask, modelEn, reason: 'ok' };
      }

      if (q.id === 'gq2') {
        const moodKeys = ['fine', 'good', 'great', 'happy', 'ok', 'okay', 'well', 'sleepy', 'tired', 'hungry', 'sad', 'bad', 'so so', 'soso', 'not bad', 'wonderful', 'excited', 'busy', 'sick'];
        const ok = moodKeys.some(k => g5MatchKeyWord(low, k));
        return { ok, ask, modelEn, reason: ok ? 'ok' : 'mismatch' };
      }

      if (q.id === 'gq3') {
        const ageRe = /\b(?:\d+|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|years old)\b/;
        const ok = ageRe.test(low);
        return { ok, ask, modelEn, reason: ok ? 'ok' : 'wrong_intent' };
      }

      if (q.id === 'gq4') {
        const hasFromPlace = /\bfrom\s+[a-z]{2,}\b/.test(low);
        const placeKeys = ['japan', 'tokyo', 'osaka', 'kyoto', 'hokkaido', 'chiba', 'kanagawa', 'saitama', 'nagoya', 'fukuoka', 'america', 'canada', 'australia', 'england', 'korea', 'china', 'france'];
        const ok = hasFromPlace || placeKeys.some(k => g5MatchKeyWord(low, k));
        return { ok, ask, modelEn, reason: ok ? 'ok' : 'mismatch' };
      }

      const matched = (q.keys || []).filter(k => g5MatchKeyWord(low, k));
      let ok = matched.length > 0;
      if (ok && (q.id === 'gq8' || q.id === 'gq11' || q.id === 'gq12' || q.id === 'gq26')) {
        const onlyGeneric = matched.every(k => k === 'like' || k === 'favorite');
        if (onlyGeneric && words.length < 3) ok = false;
      }
      return { ok, ask, modelEn, reason: ok ? 'ok' : 'mismatch' };
    }
    let g5PalFrameIdx = 0;
    let g5PalWord = ['curry', 'カレー'];
    let g5RpScene = null;
    let g5RpTurn = 0;

    function g5AllVocabFlat() {
      const out = [];
      const seen = new Set();
      app.EIKEN5_FULL_VOCAB.forEach(c => {
        c.items.forEach(([en, ja]) => {
          const k = en.toLowerCase();
          if (!seen.has(k)) {
            seen.add(k);
            out.push({ en, ja, cat: c.cat, catName: c.name });
          }
        });
      });
      return out;
    }

    function updateG5HomeBadge() {
      const ks = kmState();
      const qaDone = app.G5_RAPID_QA.filter(q => ks.g5QaDone[q.id]).length;
      const rpDone = G5_ROLEPLAY_SCENES.filter(s => ks.g5RoleplayDone[s.id]).length;
      const allV = g5AllVocabFlat();
      const vDone = allV.filter(v => ks.g5VocabDone[v.en.toLowerCase()]).length;
      if ($('g5HomeProgBadge')) $('g5HomeProgBadge').textContent = `即答 ${qaDone}/${app.G5_RAPID_QA.length}・会話 ${rpDone}/${G5_ROLEPLAY_SCENES.length}・単語 ${vDone}/${allV.length}`;
      if ($('g5MasterSummary')) $('g5MasterSummary').textContent = `即答 ${qaDone}/${app.G5_RAPID_QA.length} ｜ 会話 ${rpDone}/${G5_ROLEPLAY_SCENES.length} ｜ 単語 ${vDone}/${allV.length}`;
    }

    function switchG5Tab(tab) {
      stopMicRec();
      g5ActiveTab = tab;
      const isVocabBank = tab === 'vocab';
      $$('.g5-tab').forEach(b => b.classList.toggle('active', b.dataset.g5Tab === tab));
      $('g5TabQa').hidden = tab !== 'qa';
      $('g5TabPalette').hidden = tab !== 'palette';
      $('g5TabRoleplay').hidden = tab !== 'roleplay';
      $('g5TabVocab').hidden = !isVocabBank;
      // #695: When viewing 全単語帳, match heading & hide speaking-specific tabs/hub bar so tabs stay 1 row
      const viewG5 = $('viewG5Talk');
      const heading = $('g5TalkHeading') || (viewG5 && viewG5.querySelector('h2'));
      if (heading) heading.textContent = isVocabBank ? '📖 全単語帳（5〜3級）' : '🟢 基礎英会話（即答・パレット・会話）';
      if ($('g5MasterSummary')) $('g5MasterSummary').hidden = isVocabBank;
      if ($('g5TalkOrderHint')) $('g5TalkOrderHint').hidden = isVocabBank;
      const swDet = $('g5TalkSwitchDetails');
      if (swDet) {
        swDet.hidden = isVocabBank;
        if (tab === 'qa') swDet.open = false;
        else if (!isVocabBank) swDet.open = true;
      }
      if (viewG5 && typeof viewG5.querySelector === 'function') {
        const tabsRow = viewG5.querySelector('.g5-tabs');
        if (tabsRow) tabsRow.hidden = isVocabBank;
        const spHubBar = viewG5.querySelector('.entry-hub-bar[data-entry-hub="speaking-g5talk"]');
        if (spHubBar) spHubBar.hidden = isVocabBank;
      }
      if (tab === 'qa') {
        const intro = $('p528G5TalkIntro');
        const playCard = $('g5QaPlayCard');
        if (intro && playCard) {
          intro.hidden = false;
          playCard.hidden = true;
        } else {
          renderG5Qa();
        }
      }
      if (tab === 'palette') renderG5Palette();
      if (tab === 'roleplay') renderG5RoleplayMenu();
      if (tab === 'vocab') app.renderG5VocabBank();
      updateG5HomeBadge();
    }

    function renderG5QaHelpers(q) {
      const hBox = $('g5QaHelpers');
      if (!hBox) return;
      const modelEn = (q.helpers && q.helpers[0] && q.helpers[0][1]) || '';
      const firstHint = g5FirstWordsHint(modelEn);
      const nodes = [
        el('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-bottom:6px;' },
          el('button', {
            type: 'button', id: 'btnG5HintStep1', class: 'g5-help-chip',
            onclick: () => {
              g5QaHintStage = Math.max(g5QaHintStage, 1);
              if ($('g5QaJa')) $('g5QaJa').hidden = false;
              renderG5QaHelpers(q);
            }
          }, g5QaHintStage >= 1 ? '✅ 1. 日本語の意味' : '1. 🇯🇵 日本語の意味を見る'),
          el('button', {
            type: 'button', id: 'btnG5HintStep2', class: 'g5-help-chip',
            onclick: () => {
              g5QaHintStage = Math.max(g5QaHintStage, 2);
              if ($('g5QaJa')) $('g5QaJa').hidden = false;
              renderG5QaHelpers(q);
            }
          }, g5QaHintStage >= 2 ? '✅ 2. 最初の語' : '2. 💡 最初の語を見る'),
          el('button', {
            type: 'button', id: 'btnG5HintStep3', class: 'g5-help-chip',
            onclick: () => {
              g5QaHintStage = 3;
              g5QaSawModel = true;
              if ($('g5QaJa')) $('g5QaJa').hidden = false;
              renderG5QaHelpers(q);
              if (modelEn) requestSpeak(modelEn);
            }
          }, g5QaHintStage >= 3 ? '✅ 3. 全文の模範' : '3. 📖 全文の模範を見る')
        )
      ];
      if (g5QaHintStage >= 1) {
        nodes.push(el('div', { id: 'g5HintJaText', style: 'font-size:0.82rem;color:#334155;margin:4px 0;' }, `🇯🇵 質問の意味：${q.ja}`));
      }
      if (g5QaHintStage >= 2) {
        nodes.push(el('div', { id: 'g5HintFirstWord', style: 'font-size:0.84rem;font-weight:800;color:#1d4ed8;margin:4px 0;' }, `💡 最初の語：${firstHint}`));
      }
      if (g5QaHintStage >= 3) {
        nodes.push(el('div', { id: 'g5HintModelList', class: 'row', style: 'gap:6px;flex-wrap:wrap;margin-top:6px;' },
          ...q.helpers.map(([jp, en]) => el('button', {
            type: 'button', class: 'g5-help-chip',
            onclick: () => { g5QaSawModel = true; requestSpeak(en); toast(`🔊 「${jp}」→ ${en}`); }
          }, `🔊 ${en}（${jp}）`))
        ));
      }
      hBox.replaceChildren(...nodes);
    }

    function renderG5Qa() {
      const q = app.G5_RAPID_QA[g5QaIdx % app.G5_RAPID_QA.length];
      g5QaHintStage = 0;
      g5QaSawModel = false;
      const ks = kmState();
      const doneCnt = app.G5_RAPID_QA.filter(x => ks.g5QaDone[x.id]).length;
      $('g5QaProg').textContent = `${g5QaIdx + 1} / ${app.G5_RAPID_QA.length} 問（クリア済 ${doneCnt}）`;
      $('g5QaEn').textContent = q.en;
      $('g5QaJa').textContent = `🇯🇵 ${q.ja}`;
      $('g5QaJa').hidden = true;
      const modelEn736 = (q.helpers && q.helpers[0] && q.helpers[0][1]) || '';
      const pat736 = g5PatternFrame(modelEn736);
      if ($('g5QaPatternHint')) {
        $('g5QaPatternHint').textContent = pat736 ? `💡 答え方の型：${pat736}（迷ったら下の「🆘 助け舟」でヒントも開けます）` : '';
      }
      $('g5QaInput').value = '';
      $('g5QaFeedback').hidden = true;
      if ($('g5QaAnswerControls')) $('g5QaAnswerControls').hidden = false;
      if ($('g5QaHelpDetails')) $('g5QaHelpDetails').open = false;
      renderG5QaHelpers(q);
      if (soundAllowed()) speakNow(q.en);
    }

    function submitG5Qa(raw, isVoice) {
      const q = app.G5_RAPID_QA[g5QaIdx % app.G5_RAPID_QA.length];
      const text = cleanEn(raw || '').trim();
      if (!text) { toast('声で話すか、英語を入力してみよう！'); return; }
      const ev = evaluateG5QaAnswer(q, text);
      const ok = ev.ok;
      const assisted = ok && g5QaSawModel;
      const ks = kmState();
      if (ok) {
        ks.g5QaDone[q.id] = true;
        if (!ks.g5QaAssisted || typeof ks.g5QaAssisted !== 'object') ks.g5QaAssisted = {};
        if (assisted) ks.g5QaAssisted[q.id] = true;
        else delete ks.g5QaAssisted[q.id];
        saveData();
        updateG5HomeBadge();
        const doneCnt = app.G5_RAPID_QA.filter(x => ks.g5QaDone[x.id]).length;
        $('g5QaProg').textContent = `${g5QaIdx + 1} / ${app.G5_RAPID_QA.length} 問（クリア済 ${doneCnt}）`;
        sfx.ok();
      } else {
        g5QaSawModel = true;
        sfx.nudge();
      }
      if (ok && $('g5QaAnswerControls')) $('g5QaAnswerControls').hidden = true;
      if (!ok && $('g5QaHelpDetails')) $('g5QaHelpDetails').open = true;
      const fb = $('g5QaFeedback');
      fb.hidden = false;
      const headline = ok
        ? (assisted
            ? `✅ 模範を見て答えられたよ！（次は助け舟なしで挑戦しよう） AI「${q.react}」`
            : `🎉 通じたよ！ AI「${q.react}」`)
        : `❌ 「${text}」はこの質問の答えに合っていないよ。${ev.ask}。「${ev.modelEn}」のように答えよう！`;
      const patFrame736 = g5PatternFrame(ev.modelEn);
      const praiseLine736 = ok
        ? `✨ できたこと：「${ev.ask}」に対して${patFrame736 ? `「${patFrame736}」の型で` : ''}英語で返せました！`
        : '';
      const variantNote736 = ok ? g5ExplainVariantDiff(text, ev.modelEn) : '';
      const detailKids736 = [
        praiseLine736 ? el('div', { class: 'p736-g5-praise', style: 'font-size:0.82rem;font-weight:800;color:#065f46;margin:4px 0;' }, praiseLine736) : null,
        el('div', { style: 'font-size:0.84rem;margin:4px 0;' }, `${isVoice ? '🎙 聞こえた英語' : '⌨️ あなたの返事'}： ${text}`),
        variantNote736 ? el('div', { class: 'p736-g5-variant-note', style: 'font-size:0.78rem;color:#0369a1;background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:5px 8px;margin:4px 0;' }, variantNote736) : null
      ].filter(Boolean);
      fb.replaceChildren(
        el('div', { style: 'font-weight:900;font-size:0.96rem;color:' + (ok ? '#15803d' : '#b91c1c') + ';' }, headline),
        el('div', { class: 'p736-g5-detail-wrap' }, ...detailKids736),
        el('div', { class: 'row g5-qa-next-bar', style: 'margin-top:8px;gap:8px;flex-wrap:wrap;' },
          el('button', { type: 'button', class: 'btn xs', onclick: () => { g5QaSawModel = true; requestSpeak(ev.modelEn); } }, `🔊 お手本：${ev.modelEn}`),
          el('button', { type: 'button', class: 'btn primary g5-qa-next-btn', style: 'margin-left:auto;', onclick: () => { g5QaIdx = (g5QaIdx + 1) % app.G5_RAPID_QA.length; renderG5Qa(); } }, '次の質問へ →')
        )
      );
      if (typeof fb.scrollIntoView === 'function') {
        try { fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
      }
      if (ok && soundAllowed()) speakNow(q.react);
    }

    function renderG5Palette() {
      const fBox = $('g5PalFrames');
      fBox.replaceChildren(...G5_PALETTE_FRAMES.map((fr, idx) => el('button', {
        type: 'button',
        class: 'btn xs' + (idx === g5PalFrameIdx ? ' primary' : ''),
        onclick: () => {
          g5PalFrameIdx = idx;
          const catObj = app.EIKEN5_FULL_VOCAB.find(c => c.cat === fr.cat) || app.EIKEN5_FULL_VOCAB[0];
          g5PalWord = catObj.items[0];
          renderG5Palette();
        }
      }, fr.label)));

      const fr = G5_PALETTE_FRAMES[g5PalFrameIdx];
      const catObj = app.EIKEN5_FULL_VOCAB.find(c => c.cat === fr.cat) || app.EIKEN5_FULL_VOCAB[0];
      if (!catObj.items.some(it => it[0] === g5PalWord[0])) g5PalWord = catObj.items[0];
      const wBox = $('g5PalWords');
      wBox.replaceChildren(...catObj.items.slice(0, 28).map(([en, ja]) => el('button', {
        type: 'button',
        class: 'g5-pal-chip' + (g5PalWord[0] === en ? ' sel' : ''),
        onclick: () => {
          g5PalWord = [en, ja];
          renderG5Palette();
          const [sent] = fr.build(en, ja);
          if (soundAllowed()) speakNow(sent);
        }
      }, `${en}（${ja}）`)));

      const [sent, jp] = fr.build(g5PalWord[0], g5PalWord[1]);
      $('g5PalSentence').textContent = sent;
      $('g5PalJa').textContent = jp;
      $('g5PalType').value = '';
      $('g5PalFeedback').textContent = '';
    }

    function renderG5RoleplayMenu() {
      $('g5RpMenu').hidden = false;
      $('g5RpStage').hidden = true;
      const ks = kmState();
      const grid = $('g5RpGrid');
      grid.replaceChildren(...G5_ROLEPLAY_SCENES.map(sc => {
        const done = !!ks.g5RoleplayDone[sc.id];
        return el('button', {
          type: 'button', class: 'sh-topic-card' + (done ? ' done' : ''),
          onclick: () => startG5Roleplay(sc)
        },
          el('div', { class: 'between', style: 'margin-bottom:3px;' },
            el('strong', { style: 'font-size:0.86rem;' }, sc.title),
            el('span', { class: 'badge ' + (done ? 'ok' : 'muted'), style: 'font-size:0.7rem;' }, done ? '✅ クリア' : '4往復')
          ),
          el('div', { class: 'sub', style: 'font-size:0.76rem;line-height:1.4;' }, sc.desc)
        );
      }));
    }

    function startG5Roleplay(scene) {
      g5RpScene = scene;
      g5RpTurn = 0;
      $('g5RpMenu').hidden = true;
      $('g5RpStage').hidden = false;
      $('g5RpInputArea').hidden = false;
      $('g5RpDoneBox').hidden = true;
      $('g5RpTitle').textContent = scene.title;
      $('g5RpLog').replaceChildren();
      showG5RpTurn();
    }

    function showG5RpTurn() {
      if (!g5RpScene) return;
      if (g5RpTurn >= g5RpScene.turns.length) {
        const ks = kmState();
        ks.g5RoleplayDone[g5RpScene.id] = true;
        saveData();
        updateG5HomeBadge();
        $('g5RpInputArea').hidden = true;
        $('g5RpPromptBox').hidden = true;
        $('g5RpDoneBox').hidden = false;
        sfx.ok();
        return;
      }
      $('g5RpPromptBox').hidden = false;
      const t = g5RpScene.turns[g5RpTurn];
      $('g5RpTurnBadge').textContent = `ターン ${g5RpTurn + 1} / ${g5RpScene.turns.length}`;
      const log = $('g5RpLog');
      log.appendChild(el('div', { class: 'g5-bubble ai' }, el('strong', { style: 'color:#15803d;font-size:0.76rem;display:block;' }, '🧑 相手'), t.aiEn));
      log.scrollTop = log.scrollHeight;
      $('g5RpMission').textContent = String(t.mission || '').replace(/\*\*/g, '');
      $('g5RpAiJa').textContent = `🇯🇵 相手：${t.aiJa}`;
      $('g5RpAiJa').hidden = true;
      $('g5RpInput').value = '';
      $('g5RpHelpers').replaceChildren(...t.helpers.map(([jp, en]) => el('button', {
        type: 'button', class: 'g5-help-chip',
        onclick: () => { requestSpeak(en); toast(`🔊 「${jp}」→ ${en}`); }
      }, `💡 ${jp}（聞く）`)));
      if (soundAllowed()) speakNow(t.aiEn);
    }

    function submitG5RpReply(raw) {
      if (!g5RpScene || g5RpTurn >= g5RpScene.turns.length) return;
      const text = cleanEn(raw || '').trim();
      if (!text) { toast('声で返事するか、英語を入力してみよう！'); return; }
      const t = g5RpScene.turns[g5RpTurn];
      const low = kmNormalizeForEval(text);
      const ok = t.keys.some(k => low.includes(k)) || low.split(/\s+/).filter(Boolean).length >= 2;
      if (!ok) {
        sfx.nudge();
        toast('もうすこし長く話してみよう！黄色い助け舟チップをタップすると英語が聞けるよ');
        return;
      }
      const log = $('g5RpLog');
      log.appendChild(el('div', { class: 'g5-bubble me' }, el('strong', { style: 'color:#065f46;font-size:0.74rem;display:block;' }, '🗣️ あなた'), text));
      log.scrollTop = log.scrollHeight;
      sfx.ok();
      g5RpTurn++;
      setTimeout(() => showG5RpTurn(), 350);
    }

    function renderG5VocabBankBase() {
      const ks = kmState();
      const allV = g5AllVocabFlat();
      const doneAll = allV.filter(v => ks.g5VocabDone[v.en.toLowerCase()]).length;
      $('g5VocabHeader').textContent = `📖 英検5級 全単語図鑑（習得 ${doneAll} / ${allV.length} 語）`;
      const sel = $('g5VocabCatSel');
      if (!sel.options.length) {
        sel.replaceChildren(
          el('option', { value: 'all' }, `🌐 すべてのカテゴリ（全${allV.length}語）`),
          ...app.EIKEN5_FULL_VOCAB.map(c => el('option', { value: c.cat }, c.name))
        );
      }
      sel.value = app.g5VocabCat;
      const q = ($('g5VocabSearch').value || '').trim().toLowerCase();
      const filtered = allV.filter(v => {
        if (app.g5VocabCat !== 'all' && v.cat !== app.g5VocabCat) return false;
        if (q && !v.en.toLowerCase().includes(q) && !v.ja.includes(q)) return false;
        return true;
      });
      const grid = $('g5VocabGrid');
      grid.replaceChildren(...filtered.map(v => {
        const done = !!ks.g5VocabDone[v.en.toLowerCase()];
        const syl = kmSyllabifyWord(v.en);
        return el('button', {
          type: 'button', class: 'g5-vocab-card' + (done ? ' done' : ''),
          onclick: () => requestSpeak(v.en)
        },
          el('div', { class: 'between' },
            el('strong', { style: 'font-size:0.9rem;color:#0f172a;' }, v.en),
            el('span', { style: 'font-size:0.72rem;' }, done ? '✅' : '🔊')
          ),
          el('div', { class: 'sub', style: 'font-size:0.76rem;' }, v.ja),
          syl ? el('div', { style: 'font-size:0.68rem;color:#0369a1;margin-top:2px;' }, syl) : null
        );
      }));
    }

    function startG5VocabDrillBase() {
      const ks = kmState();
      const allV = g5AllVocabFlat().filter(v => app.g5VocabCat === 'all' || v.cat === app.g5VocabCat);
      const sorted = allV.slice().sort((a, b) => ((ks.g5VocabDone[a.en.toLowerCase()] ? 1 : 0) - (ks.g5VocabDone[b.en.toLowerCase()] ? 1 : 0)) || (Math.random() - 0.5));
      app.g5VdQueue = sorted.slice(0, 10);
      app.g5VdIdx = 0;
      $('g5VocabDrillBox').hidden = false;
      loadG5VocabDrillItem();
    }

    function loadG5VocabDrillItem() {
      if (app.g5VdIdx >= app.g5VdQueue.length) {
        $('g5VocabDrillBox').hidden = true;
        toast('🎉 10問単語特訓クリア！');
        app.renderG5VocabBank();
        updateG5HomeBadge();
        return;
      }
      const it = app.g5VdQueue[app.g5VdIdx];
      $('g5VdProg').textContent = `${app.g5VdIdx + 1} / ${app.g5VdQueue.length} 問`;
      $('g5VdJa').textContent = it.ja;
      $('g5VdHint').textContent = '声で言うか、英語スペルを打ってみよう！';
      $('g5VdInput').value = '';
      $('g5VdRes').textContent = '';
      setTimeout(() => { try { $('g5VdInput').focus(); } catch (_) {} }, 30);
    }

    function checkG5VocabDrill(raw) {
      const it = app.g5VdQueue[app.g5VdIdx];
      if (!it) return;
      const ans = kmNormalizeForEval(raw || '');
      const tgt = kmNormalizeForEval(it.en);
      if (!ans) return;
      if (ans === tgt || ans.includes(tgt)) {
        const ks = kmState();
        if (typeof app.p16GetVocabDoneMap === 'function') app.p16GetVocabDoneMap(ks, app.p16VocabGrade)[it.en.toLowerCase()] = true; else ks.g5VocabDone[it.en.toLowerCase()] = true;
        saveData();
        sfx.ok();
        $('g5VdRes').style.color = '#15803d';
        $('g5VdRes').textContent = `⭕ 正解！ ${it.en}（${it.ja}）`;
        if (soundAllowed()) speakNow(it.en);
        app.g5VdIdx++;
        setTimeout(() => loadG5VocabDrillItem(), 650);
      } else {
        sfx.nudge();
        $('g5VdRes').style.color = '#b91c1c';
        $('g5VdRes').textContent = `❌ おしい！ 正解は「${it.en}」だよ（もう1回打つと次へ進めるよ）`;
        if (soundAllowed()) speakNow(it.en);
      }
    }


    function bindG5TalkEvents() {
        if ($('btnOpenG5Talk')) $('btnOpenG5Talk').addEventListener('click', () => { sfx.tap(); showView('viewG5Talk'); switchG5Tab('qa'); });
        if ($('btnOpenG5Vocab')) $('btnOpenG5Vocab').addEventListener('click', () => { sfx.tap(); showView('viewG5Talk'); switchG5Tab('vocab'); });
        $('btnG5BackHome').addEventListener('click', () => { stopMicRec(); showView('viewHome'); renderHome(); });
        $$('.g5-tab').forEach(b => b.addEventListener('click', () => { sfx.tap(); switchG5Tab(b.dataset.g5Tab); }));
        $('btnG5QaReplay').addEventListener('click', () => { const q = app.G5_RAPID_QA[g5QaIdx % app.G5_RAPID_QA.length]; requestSpeak(q.en); });
        $('btnG5QaSlow').addEventListener('click', () => { const q = app.G5_RAPID_QA[g5QaIdx % app.G5_RAPID_QA.length]; requestSpeak(q.en, 0.72); });
        $('btnG5QaShowJa').addEventListener('click', () => { $('g5QaJa').hidden = !$('g5QaJa').hidden; });
        $('btnG5QaLifeboat1').addEventListener('click', () => { requestSpeak('One more time, please.'); setTimeout(() => requestSpeak(app.G5_RAPID_QA[g5QaIdx % app.G5_RAPID_QA.length].en), 1100); });
        $('btnG5QaLifeboat2').addEventListener('click', () => { requestSpeak('Slowly, please.'); setTimeout(() => requestSpeak(app.G5_RAPID_QA[g5QaIdx % app.G5_RAPID_QA.length].en, 0.7), 1100); });
        $('btnG5QaMic').addEventListener('click', () => {
          startMicCapture($('btnG5QaMic'), (tr) => { $('g5QaInput').value = tr; submitG5Qa(tr, true); });
        });
        $('btnG5QaSubmit').addEventListener('click', () => submitG5Qa($('g5QaInput').value, false));
        $('g5QaInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitG5Qa($('g5QaInput').value, false); } });
        $('btnG5PalSpeak').addEventListener('click', () => requestSpeak($('g5PalSentence').textContent));
        $('btnG5PalMic').addEventListener('click', () => {
          const tgt = $('g5PalSentence').textContent;
          startMicCapture($('btnG5PalMic'), (tr) => {
            const ev = evaluatePronunciation(tgt, tr);
            $('g5PalFeedback').style.color = ev.pct >= 75 ? '#15803d' : '#b45309';
            $('g5PalFeedback').textContent = ev.pct >= 75 ? `🎉 バッチリ発音！（${ev.pct}%一致：「${tr}」）` : `🎙 聞こえた英語：「${tr}」（${ev.pct}%）もう1回言ってみよう！`;
            if (ev.pct >= 75) sfx.ok(); else sfx.nudge();
          });
        });
        const checkPalType = () => {
          const tgt = $('g5PalSentence').textContent;
          const ok = kmNormalizeForEval($('g5PalType').value) === kmNormalizeForEval(tgt);
          $('g5PalFeedback').style.color = ok ? '#15803d' : '#b91c1c';
          $('g5PalFeedback').textContent = ok ? `✨ 完璧！「${tgt}」を自分のものにできたね！` : `❌ おしい！お手本：${tgt}`;
          if (ok) { sfx.ok(); if (soundAllowed()) speakNow(tgt); } else sfx.nudge();
        };
        $('btnG5PalCheckType').addEventListener('click', checkPalType);
        const btnStartG5Qa = $('btnP528StartG5Qa');
        if (btnStartG5Qa) {
          btnStartG5Qa.addEventListener('click', () => {
            sfx.tap();
            const swDet735 = $('g5TalkSwitchDetails');
            if (swDet735) { swDet735.open = false; swDet735.hidden = true; }
            if ($('g5TalkOrderHint')) $('g5TalkOrderHint').hidden = true;
            if ($('p528G5TalkIntro')) $('p528G5TalkIntro').hidden = true;
            if ($('g5QaPlayCard')) $('g5QaPlayCard').hidden = false;
            renderG5Qa();
          });
        }
        const btnExitG5Qa = $('btnG5QaExit');
        if (btnExitG5Qa) {
          btnExitG5Qa.addEventListener('click', () => {
            sfx.tap();
            stopMicRec();
            showView('viewHome');
            renderHome();
          });
        }
        $('g5PalType').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); checkPalType(); } });
        $('btnG5RpBack').addEventListener('click', () => { stopMicRec(); renderG5RoleplayMenu(); });
        $('btnG5RpToMenu').addEventListener('click', () => { stopMicRec(); renderG5RoleplayMenu(); });
        $('btnG5RpAgain').addEventListener('click', () => { if (g5RpScene) startG5Roleplay(g5RpScene); });
        $('btnG5RpReplay').addEventListener('click', () => { if (g5RpScene && g5RpScene.turns[g5RpTurn]) requestSpeak(g5RpScene.turns[g5RpTurn].aiEn); });
        $('btnG5RpShowJa').addEventListener('click', () => { $('g5RpAiJa').hidden = !$('g5RpAiJa').hidden; });
        $('btnG5RpMic').addEventListener('click', () => {
          startMicCapture($('btnG5RpMic'), (tr) => { $('g5RpInput').value = tr; submitG5RpReply(tr); });
        });
        $('btnG5RpSend').addEventListener('click', () => submitG5RpReply($('g5RpInput').value));
        $('g5RpInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitG5RpReply($('g5RpInput').value); } });
        $('g5VocabCatSel').addEventListener('change', (e) => { app.g5VocabCat = e.target.value; app.renderG5VocabBank(); });
        $('g5VocabSearch').addEventListener('input', () => app.renderG5VocabBank());
        $('btnG5VocabDrill').addEventListener('click', () => { sfx.tap(); app.startG5VocabDrill(); });
        $('btnG5VdClose').addEventListener('click', () => { $('g5VocabDrillBox').hidden = true; app.renderG5VocabBank(); });
        $('btnG5VdAudio').addEventListener('click', () => { if (app.g5VdQueue[app.g5VdIdx]) requestSpeak(app.g5VdQueue[app.g5VdIdx].en); });
        $('btnG5VdShow').addEventListener('click', () => { if (app.g5VdQueue[app.g5VdIdx]) $('g5VdHint').textContent = `💡 答え： ${app.g5VdQueue[app.g5VdIdx].en}`; });
        $('btnG5VdMic').addEventListener('click', () => {
          startMicCapture($('btnG5VdMic'), (tr) => { $('g5VdInput').value = tr; checkG5VocabDrill(tr); });
        });
        $('btnG5VdSubmit').addEventListener('click', () => checkG5VocabDrill($('g5VdInput').value));
        $('g5VdInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); checkG5VocabDrill($('g5VdInput').value); } });
    }

    return {
      g5AllVocabFlat,
      updateG5HomeBadge,
      switchG5Tab,
      renderG5Qa,
      submitG5Qa,
      renderG5Palette,
      renderG5RoleplayMenu,
      startG5Roleplay,
      showG5RpTurn,
      submitG5RpReply,
      renderG5VocabBankBase,
      startG5VocabDrillBase,
      loadG5VocabDrillItem,
      checkG5VocabDrill,
      bindG5TalkEvents, submitG5Qa, g5PatternFrame, g5ExplainVariantDiff
    };
  }

  global.EigoFlowG5Talk = { create };
})(window);
