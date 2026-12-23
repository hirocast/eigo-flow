// 役割: 英検即答スピーキング・3級ライティング（Eメール/意見英作文）・二次面接練習の進行と採点を担当する
// 公開する関数: window.EigoFlowEikenOutput (create, startEikenSpeaking, startEikenWritingInterviewBase)
// 依存先: window.EigoFlowWritingCoach, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      $, el, saveData, sfx, soundAllowed, speakNow, evaluatePronunciation, startMicCapture, runLocalPrecisionCheck, runOnlineLanguageToolCheck, runGeminiWritingGrader, toast, kmState, ekPassedMap, ekGradeLabel, nsSpeakSlow, p32AnalyzeWriting
    } = app;

    function startEikenSpeaking(grade) {
      app.EK = null;
      const items = app.EIKEN_EXAM_DATA[grade].speaking;
      let idx = 0;
      $('ekMenuWrap').hidden = true;
      $('ekStageWrap').hidden = false;
      $('ekResultWrap').hidden = true;
      $('ekPartBadge').textContent = `英検${grade}級 英語即答トレーニング`;
      if (typeof window !== 'undefined' && window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.renderForView === 'function') {
        try { window.EigoFlowStageReadingGuide.renderForView('viewEiken', { subStage: 'eiken_speaking' }); } catch (_) {}
      }
      if (typeof window !== 'undefined' && typeof window.eigoFlowClearEkStickyBar === 'function') window.eigoFlowClearEkStickyBar();
      if ($('ekNextStickyBar')) $('ekNextStickyBar').hidden = true;
      $('ekExplainBox').hidden = true;
      $('btnEkNext').hidden = true;

      const renderSpk = () => {
        const it = items[idx];
        $('ekProgBadge').textContent = `${idx + 1} / ${items.length} 問`;
        $('ekOkCnt').textContent = String(idx + 1);
        $('ekNgCnt').textContent = '0';
        const body = $('ekPlayBody');
        body.replaceChildren();
        body.appendChild(el('div', { class: 'ek-q-box' },
          el('div', { class: 'between' },
            el('strong', null, `Q: ${it.q}`),
            el('button', { type: 'button', class: 'btn sm primary', onclick: () => speakNow(it.q) }, '🔊 質問を聞く')
          ),
          el('div', { class: 'sub', style: 'font-size:0.82rem;margin-top:6px;' }, `💡 ヒント：${it.tip}`)
        ));
        const ta = el('textarea', { class: 'ek-write-area', placeholder: '自分の英語の答えをタイプしてみよう（声に出して練習もOK）' });
        const modelBox = el('div', { class: 'ek-explain', hidden: true },
          el('strong', null, '模範解答例：'), el('span', null, it.model),
          el('div', { style: 'margin-top:6px;' }, el('button', { type: 'button', class: 'btn sm', onclick: () => speakNow(it.model) }, '🔊 お手本を聞く'))
        );
        const micRes = el('div', { class: 'ek-explain', hidden: true });
        const btnMic = el('button', {
          type: 'button', class: 'btn sm soft mic-btn',
          onclick: () => startMicCapture(btnMic, (tr) => {
            ta.value = tr;
            const ev = evaluatePronunciation(it.model.split('/')[0], tr);
            micRes.hidden = false;
            micRes.replaceChildren(
              el('strong', null, `🎤 音声認識結果：「${tr}」`),
              el('div', { style: 'margin-top:4px;font-size:0.84rem;' }, tr.split(/\s+/).length >= 3 ? '⭕ 英語としてしっかり聞き取れました！模範解答と比べてみよう。' : '💡 もう少し長い文で話してみよう！')
            );
          })
        }, '🎤 マイクで発話テスト');
        body.append(ta, micRes, el('div', { class: 'row', style: 'margin-top:8px;' }, btnMic,
          el('button', { type: 'button', class: 'btn primary sm', onclick: () => { modelBox.hidden = false; if (soundAllowed()) speakNow(it.model); } }, '✨ 模範解答を見る・聞く'),
          el('button', {
            type: 'button', class: 'btn sm',
            onclick: () => {
              if (idx + 1 < items.length) { idx++; renderSpk(); }
              else { ekPassedMap()[`${grade}_speaking`] = true; saveData(); app.renderEikenMenu(); toast('英語即答トレーニング完了！'); }
            }
          }, idx + 1 < items.length ? '次の質問へ →' : '💯 完了して戻る')
        ), modelBox);
        if (soundAllowed()) speakNow(it.q);
      };
      renderSpk();
    }

    function startEikenWritingInterviewBase(grade, initialTab, opts) {
      app.EK = null;
      const d = app.EIKEN_EXAM_DATA[grade];
      $('ekMenuWrap').hidden = true;
      $('ekStageWrap').hidden = false;
      $('ekResultWrap').hidden = true;
      $('ekPartBadge').textContent = `英検${ekGradeLabel(grade)} ライティング＆二次面接`;
      if (typeof window !== 'undefined' && window.EigoFlowStageReadingGuide && typeof window.EigoFlowStageReadingGuide.renderForView === 'function') {
        try { window.EigoFlowStageReadingGuide.renderForView('viewEiken', { subStage: 'eiken_writing' }); } catch (_) {}
      }
      $('ekProgBadge').textContent = '実践トレーニング';
      const scoreRowWi = $('ekOkCnt') && $('ekOkCnt').parentElement && $('ekOkCnt').parentElement.parentElement;
      if (scoreRowWi) scoreRowWi.hidden = true;
      if ($('ekOkCnt')) $('ekOkCnt').textContent = '0';
      if ($('ekNgCnt')) $('ekNgCnt').textContent = '0';
      if (typeof window !== 'undefined' && typeof window.eigoFlowClearEkStickyBar === 'function') window.eigoFlowClearEkStickyBar();
      if ($('ekNextStickyBar')) $('ekNextStickyBar').hidden = true;
      $('ekExplainBox').hidden = true;
      $('btnEkNext').hidden = true;

      let tab = (initialTab === 'interview') ? 'interview' : 'writing';
      const ksWi = kmState();
      const wmMap = ksWi.writingMastered || {};
      let wIdx = 0;
      let ivMode = 'start';
      let wFilter = (opts && (opts.filter === 'email' || opts.filter === 'opinion')) ? opts.filter : 'all';
      const shortMode = !!(opts && opts.shortMode);
      const pcQueueId = (opts && opts.pcQueueId) ? String(opts.pcQueueId) : '';
      if (opts && opts.promptId && Array.isArray(d.writing) && d.writing.length) {
        const pIdx = d.writing.findIndex(item => item && String(item.id) === String(opts.promptId));
        if (pIdx >= 0) wIdx = pIdx;
      } else if (Array.isArray(d.writing) && d.writing.length) {
        const unIdx = d.writing.findIndex((item, ii) => !wmMap[item.id || (`g${grade}_w_${ii}`)]);
        if (unIdx >= 0) wIdx = unIdx;
      }
      if (tab === 'interview' && opts && opts.autoUnmastered) {
        const ivCards = Array.isArray(d.interviewCards) && d.interviewCards.length ? d.interviewCards : [d.interview];
        const ivm = ksWi.ivMastered || {};
        const unIv = ivCards.findIndex((c, ci) => !ivm[(c && c.shortTitle) || `card_${ci}`]);
        if (unIv >= 0) window._p12IvIdx = unIv;
      }

      const renderWI = () => {
        const body = $('ekPlayBody');
        body.replaceChildren();
        const tabRow = el('div', { class: 'row', style: 'margin-bottom:10px;gap:6px;flex-wrap:wrap;' },
          el('button', { type: 'button', class: 'btn sm ' + (tab === 'writing' ? 'primary' : ''), onclick: () => { tab = 'writing'; renderWI(); } }, '✍ ライティング（自動採点）'),
          el('button', { type: 'button', class: 'btn sm ' + (tab === 'interview' ? 'primary' : ''), onclick: () => { tab = 'interview'; renderWI(); } }, '🎤 二次面接シミュレーター')
        );

        if (tab === 'writing') {
          const opinionCount = d.writing.filter(x => x.type !== 'email').length;
          const emailCount = d.writing.filter(x => x.type === 'email').length;
          const filterRow = (opinionCount > 0 && emailCount > 0)
            ? el('div', { class: 'row', style: 'margin-bottom:6px;gap:6px;flex-wrap:wrap;' },
                el('button', { type: 'button', class: 'btn xs ' + (wFilter === 'all' ? 'primary' : ''), onclick: () => { wFilter = 'all'; renderWI(); } }, `すべて (${d.writing.length})`),
                el('button', { type: 'button', class: 'btn xs ' + (wFilter === 'opinion' ? 'primary' : ''), onclick: () => { wFilter = 'opinion'; const fi = d.writing.findIndex(x => x.type !== 'email'); if (fi >= 0) wIdx = fi; renderWI(); } }, `💬 意見論述 (${opinionCount})`),
                el('button', { type: 'button', class: 'btn xs ' + (wFilter === 'email' ? 'primary' : ''), onclick: () => { wFilter = 'email'; const fi = d.writing.findIndex(x => x.type === 'email'); if (fi >= 0) wIdx = fi; renderWI(); } }, `📧 Eメール (${emailCount})`)
              )
            : null;
          let opNo = 0, emNo = 0;
          const indexedWriting = d.writing.map((item, ii) => ({
            item, ii,
            label: item.type === 'email' ? `📧 メール${++emNo}` : `💬 意見${++opNo}`
          })).filter(x => wFilter === 'all' || (wFilter === 'email' ? x.item.type === 'email' : x.item.type !== 'email'));
          if (!indexedWriting.some(x => x.ii === wIdx) && indexedWriting.length) wIdx = indexedWriting[0].ii;
          const w = d.writing[wIdx];
          window._p60CurrentWritingItem = w;
          if ($('ekPrintNumBadge') && typeof window.p116GetDailyPrintStats === 'function') {
            const st464 = window.p116GetDailyPrintStats();
            const isRo780 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
            $('ekPrintNumBadge').textContent = isRo780 ? '🔒 確認モード（枚数は増えません）' : `📄 今日 ${st464.nextNum}枚目`;
            $('ekPrintNumBadge').hidden = false;
          }
          const probRow = el('div', { class: 'row', style: 'margin-bottom:8px;gap:4px;flex-wrap:wrap;' },
            indexedWriting.map(({ item, ii, label }) => el('button', {
              type: 'button', class: 'btn xs ' + (ii === wIdx ? 'soft' : ''),
              onclick: () => { wIdx = ii; renderWI(); }
            }, label))
          );
          if (w.type === 'email' && w.emailBody) {
            body.appendChild(el('div', { class: 'p19-email-card' },
              el('div', { class: 'p19-email-hdr' },
                el('span', null, `📧 From: ${w.emailFrom || 'Friend'}`),
                el('span', null, `件名: ${w.emailSubject || 'Hello!'}`)
              ),
              el('div', { class: 'p19-email-body' }, w.emailBody),
              el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:8px;', onclick: () => speakNow(w.emailBody) }, '🔊 相手のメールを聞く')
            ));
          }
          const isMailPrompt = w.type === 'email';
          const P667_PROMPT_JA = {
            'do you like to travel to foreign countries?': '外国へ旅行するのは好きですか？',
            'do you think students should read more books?': '生徒はもっと本を読むべきだと思いますか？',
            'do you think students should use tablets or computers at school?': '生徒は学校でタブレットやパソコンを使うべきだと思いますか？',
            'which do you like better, summer or winter?': '夏と冬では、どちらのほうが好きですか？',
            'do you like to cook for your family?': '家族のために料理をするのは好きですか？',
            'do you want to live in a big city in the future?': '将来、大都市に住みたいですか？',
            'do you think students should read e-books instead of paper books?': '生徒は紙の本のかわりに電子書籍を読むべきだと思いますか？',
            'do you think junior high school students should wear school uniforms?': '中学生は学校の制服を着るべきだと思いますか？',
            'do you think it is important for students to learn english?': '生徒が英語を学ぶことは大切だと思いますか？',
            'which do you like better, studying alone or studying with friends?': '1人で勉強するのと友だちと勉強するのでは、どちらが好きですか？',
            'do you like to visit zoos or aquariums?': '動物園や水族館へ行くのは好きですか？',
            'do you think students should help with housework at home?': '生徒は家で家事を手伝うべきだと思いますか？',
            'what is your favorite season of the year?': '1年の中で一番好きな季節は何ですか？',
            'do you think people should use bicycles more often?': '人々はもっとひんぱんに自転車を使うべきだと思いますか？',
            'do you prefer watching movies at a theater or at home?': '映画館と家では、どちらで映画を見るほうが好きですか？',
            'do you think high school students should use smartphones during class for studying?': '高校生は授業中に勉強のためスマートフォンを使うべきだと思いますか？',
            'do you think it is better for people to live in a big city or in the countryside?': '人々は都会と田舎のどちらに住むほうがよいと思いますか？'
          };
          const qLine667 = String(w.prompt || '').split('\n')[0].replace(/^QUESTION:\s*/i, '').trim().toLowerCase();
          const promptJa667 = w.promptJa || P667_PROMPT_JA[qLine667] || '';
          body.appendChild(el('div', {
            class: 'p309-writing-intro',
            style: 'font-size:0.78rem;font-weight:800;color:#334155;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:7px 10px;margin-bottom:8px;'
          }, isMailPrompt
            ? '📝 1回1題・目安15〜25語・15分・返信メール本文（逆質問2つ・タイマーは押さなくても書けます）｜2形式：意見文25〜35語／Eメール15〜25語'
            : '📝 1回1題・目安25〜35語・15分・意見＋理由2つ（タイマーは押さなくても書けます）｜2形式：意見文25〜35語／Eメール15〜25語'));
          if (!isMailPrompt) {
            body.appendChild(el('div', {
              class: 'p667-writing-how-guide',
              style: 'font-size:0.76rem;color:#1e3a8a;background:#eff6ff;border:1px solid #bfdbfe;border-radius:9px;padding:6px 10px;margin-bottom:8px;line-height:1.5;'
            }, '✏️ 書き方の型：① 主張（I think ... / Yes, I do. で自分の考え）→ ② First, ...（理由1）→ ③ Second, ...（理由2）'));
          }
          body.appendChild(el('div', { class: 'ek-q-box', style: 'white-space:pre-line;' }, w.prompt));
          const P691_EMAIL_JA = {
            ew3_3: '「学校で新しい部活動に入ったと聞きました。何部に入りましたか？また、なぜその部を選びましたか？」',
            ew3_9: '「もうすぐ夏休みですね。休みの間にどこへ行きたいですか？そこで何をしたいですか？」',
            ew3_10: '「学校で勉強をがんばっているそうですね。一番好きな教科は何ですか？なぜ好きですか？」',
            ew3_11: '「元気ですか？週末は普段何をしますか？誰と一緒に過ごしますか？」',
            ew3_12: '「来月、日本へ行く予定です。おすすめの日本食は何ですか？なぜおすすめですか？」',
            ew3_24: '「日本の学校に興味があります。学校で普段どんな給食を食べますか？一番好きなメニューは何ですか？」',
            ew3_25: '「毎日音楽を聴くのが大好きです。どんな音楽が好きですか？普段いつ聴きますか？」',
            ew3_26: '「家でかわいい猫を飼っています。ペットを飼っていますか（または飼いたいですか）？なぜその動物が好きですか？」',
            ew3_27: '「学校で運動会があるそうですね。どの競技が好きですか？どんな準備をしていますか？」',
            ew3_28: '「あなたが住んでいる町についてもっと知りたいです。一番好きな場所はどこですか？そこで何ができますか？」',
            ew3_29: '「もうすぐ冬休みですね。お正月は普段どう過ごしますか？どんな特別な食べ物を食べますか？」',
            ew3_30: '「英語が得意ですね。学校以外でどう練習していますか？将来、英語を使って何をしたいですか？」'
          };
          const emailJa691 = isMailPrompt ? (w.emailBodyJa || P691_EMAIL_JA[w.id] || '') : '';
          if (promptJa667) {
            body.appendChild(el('div', {
              class: 'p667-writing-prompt-ja',
              style: 'font-size:0.82rem;font-weight:800;color:#0f172a;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:9px;padding:6px 10px;margin:-4px 0 8px;'
            }, `🇯🇵 お題の訳：${promptJa667}`));
          } else if (emailJa691) {
            body.appendChild(el('details', {
              class: 'p691-email-ja-details',
              style: 'margin:-4px 0 8px;padding:6px 10px;border-radius:9px;background:#f0fdf4;border:1px solid #bbf7d0;'
            },
              el('summary', { style: 'cursor:pointer;font-size:0.78rem;font-weight:800;color:#166534;' }, '🇯🇵 お題・相手のメールの日本語訳を見る'),
              el('div', { style: 'margin-top:4px;font-size:0.8rem;color:#0f172a;line-height:1.5;' }, emailJa691)
            ));
          }
          if (isMailPrompt) {
            body.appendChild(el('div', {
              class: 'sub p250-reverse-q-guide',
              style: 'font-size:0.78rem;font-weight:800;color:#1e40af;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:7px 10px;margin-bottom:8px;'
            }, '💡 逆質問とは：相手のメール内容について、自分から疑問文（?）を2つ聞くこと（例：How long 〜? / When 〜?）'));
          }
          let writingExamMode = false;
          try { writingExamMode = localStorage.getItem('eigo_flow_writing_exam_mode') === '1'; } catch (_) {}
          const ta = el('textarea', {
            class: 'ek-write-area',
            placeholder: isMailPrompt
              ? 'ここに返信メールの本文だけを書こう（Hi, と Best wishes, は解答用紙に印刷済み）'
              : 'ここに英語で書いてみよう（意見＋理由2つ）'
          });
          const wcEl = el('div', { class: 'sub p320-wc-hidden', hidden: true, style: 'display:none;' },
            isMailPrompt ? '現在の本文語数：0 語' : '現在の語数：0 語'
          );
          const chkWords = el('span', { class: 'ns-wchk-pill' }, isMailPrompt ? '⬜ 本文 15〜25語' : '⬜ 語数 25〜35語');
          const chkConn = el('span', { class: 'ns-wchk-pill' }, isMailPrompt ? '⬜ 返信フレーズ・2文以上' : '⬜ つなぎ表現 (First/Second等)');
          const chkCap = el('span', { class: 'ns-wchk-pill' }, '⬜ 文頭大文字＆文末ピリオド');
          const chkRevQ = isMailPrompt ? el('span', { class: 'ns-wchk-pill p691-revq-pill' }, '⬜ 逆質問 0/2（?を2つ）') : null;
          const chkNoErr = el('span', { class: 'ns-wchk-pill' }, '⬜ 減点ミスなし (小文字i等)');
          const liveChkBar = el('div', { class: 'ns-write-checks' }, chkWords, chkConn, ...(chkRevQ ? [chkRevQ] : []), chkCap, chkNoErr);
          const updateLiveWriteChecks = () => {
            const txt = ta.value.trim();
            const isMail = isMailPrompt;
            const wcInfo = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateWritingWordCount === 'function')
              ? window.EigoFlowGrading.evaluateWritingWordCount(txt, isMail)
              : { rawWords: txt ? txt.split(/\s+/).length : 0, bodyWords: txt ? txt.split(/\s+/).length : 0, countForEval: txt ? txt.split(/\s+/).length : 0, min: isMail ? 15 : 25, max: isMail ? 25 : 35, hardMax: isMail ? 28 : 40, status: 'ok', hasPrintedGreeting: false, hasPrintedSignoff: false };
            const words = wcInfo.countForEval;
            const tplNote626 = (words === 0 && txt.length > 0) ? '（型の未完成部分・挨拶は語数に含まれません）' : '';
            wcEl.textContent = isMail
              ? `現在の本文語数：${words} 語${(wcInfo.hasPrintedGreeting || wcInfo.hasPrintedSignoff) ? '（挨拶・結びは印刷済みのため除外）' : tplNote626}`
              : `現在の語数：${words} 語${tplNote626}`;
            const low = txt.toLowerCase();
            const okW = wcInfo.status === 'ok';
            const sentCount = txt.split(/[.!?]+/).filter(s => s.trim().length > 2).length;
            const okC = isMail
              ? (sentCount >= 2 && /(thank|because|also|see you|soon|hope|!|\?)/i.test(low))
              : ((w.keywords || ['first', 'second', 'because']).filter(k => low.includes(k)).length >= 2);
            const hasMidLower = /[.!?]\s+[a-z]/.test(txt);
            const hasEndPunct = /[.!?,]$/.test(txt) && (isMail ? /[.!?]/.test(txt) : /[.!?]$/.test(txt));
            const qChecks = (isMail && Array.isArray(w.qChecks)) ? w.qChecks : null;
            const qHitCount = qChecks ? qChecks.filter(qc => qc.keys.some(k => low.includes(k))).length : (sentCount >= 2 ? 2 : sentCount);
            const okCap = isMail
              ? (qHitCount >= 2 && sentCount >= 2 && /^[A-Z]/.test(txt) && !hasMidLower && hasEndPunct)
              : (/^[A-Z]/.test(txt) && !hasMidLower && /[.!?]$/.test(txt));
            const p32Diag = (typeof p32AnalyzeWriting === 'function') ? p32AnalyzeWriting(txt) : { issues: [] };
            const hasLowerI = /(^|[\s"'(])i(?:'m|'ve|'ll|'d)?(?=$|[\s,.!?)"'])/.test(txt);
            const okNoErr = txt.length > 0 && !hasLowerI && !hasMidLower && !/\s{2,}/.test(txt) && p32Diag.issues.length === 0 && wcInfo.status !== 'over';
            chkWords.classList.toggle('ok', okW);
            if (wcInfo.status === 'over') chkWords.textContent = `⚠ 語数オーバー ${words}語`;
            else if (wcInfo.status === 'warn_over') chkWords.textContent = `⚠ やや多め ${words}語`;
            else chkWords.textContent = (okW ? '✅ ' : '⬜ ') + (isMail ? `本文 ${words}語` : `語数 ${words}語`);
            chkConn.classList.toggle('ok', okC);
            chkConn.textContent = (okC ? '✅ ' : '⬜ ') + (isMail ? '返信構成OK' : 'つなぎ表現OK');
            if (chkRevQ) {
              const qMarksLive = (txt.match(/\?/g) || []).length;
              const okRevQ = qMarksLive >= 2;
              chkRevQ.classList.toggle('ok', okRevQ);
              chkRevQ.textContent = (okRevQ ? '✅ ' : '⬜ ') + `逆質問 ${qMarksLive}/2（?を2つ）`;
            }
            chkCap.classList.toggle('ok', okCap);
            chkCap.textContent = (okCap ? '✅ ' : '⬜ ') + (isMail ? `2質問回答(${qHitCount}/2)・大文字` : (hasMidLower ? '⚠ 途中の文頭が小文字' : '大文字・ピリオドOK'));
            chkNoErr.classList.toggle('ok', okNoErr);
            if (hasLowerI) chkNoErr.textContent = '⚠ 小文字の i に注意';
            else if (hasMidLower) chkNoErr.textContent = '⚠ 文頭は大文字に';
            else if (wcInfo.hasPrintedGreeting || wcInfo.hasPrintedSignoff) chkNoErr.textContent = '💡 Hi/Best wishesは印刷済み';
            else if (p32Diag.issues.length > 0) chkNoErr.textContent = '⚠ ' + p32Diag.issues[0];
            else chkNoErr.textContent = (okNoErr ? '✅ ' : '⬜ ') + '減点ミスなし';
          };
          const tplText = isMailPrompt
            ? ["Thank you for your e-mail.", "I ... .", "Do you ...?", "When ...?", "See you soon!"].join(String.fromCharCode(10))
            : ["I think ... . I have two reasons.", "First, it is ... because ... .", "Second, I can ... ."].join(String.fromCharCode(10));
          const phraseBox = el('div', { class: 'ns-phrase-box', hidden: true },
            el('div', { style: 'font-weight:900;' }, '💡 タップで英文にそのまま入る万能理由フレーズ'),
            el('div', { class: 'ns-phrase-chips' },
              ...[
                'I have two reasons.',
                'First, it is very fun.',
                'Second, it is useful for me.',
                'because I can learn a lot.',
                'It is good for my health.',
                'I can make many friends.',
                ...(isMailPrompt ? ['Thank you for your e-mail.', 'Do you ...?', 'When ...?', 'How about you?', 'See you soon!'] : [])
              ].map(ph => el('button', {
                type: 'button', class: 'ns-phrase-chip',
                onclick: () => {
                  ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + ph;
                  updateLiveWriteChecks();
                  try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
                  sfx.tap();
                }
              }, '+ ' + ph))
            )
          );
          const btnPhrases = el('button', {
            type: 'button', class: 'btn xs',
            onclick: () => { phraseBox.hidden = !phraseBox.hidden; sfx.tap(); }
          }, '💡 万能フレーズ集');
          const btnExamMode = el('button', {
            type: 'button', class: 'btn xs ' + (writingExamMode ? 'primary' : 'soft'),
            onclick: () => {
              writingExamMode = !writingExamMode;
              try { localStorage.setItem('eigo_flow_writing_exam_mode', writingExamMode ? '1' : '0'); } catch (_) {}
              syncWritingExamMode();
              sfx.tap();
              toast(writingExamMode ? '🎯 本番試験モード ON（補助・語数表示を隠して実力測定！）' : '📝 練習モード ON（テンプレート＆リアルタイム確認あり）');
            }
          }, writingExamMode ? '🎯 本番モード ON' : '🎯 本番モード OFF');
          const btnInsertTplSingle = el('button', {
            type: 'button', class: 'btn xs soft', style: 'margin-top:6px;',
            onclick: () => {
              ta.value = tplText;
              updateLiveWriteChecks();
              try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
              sfx.tap();
            }
          }, '📝 この型を入力欄に入れる');
          const syncWritingExamMode = () => {
            btnExamMode.className = 'btn xs ' + (writingExamMode ? 'primary' : 'soft');
            btnExamMode.textContent = writingExamMode ? '🎯 本番モード ON' : '🎯 本番モード OFF';
            btnInsertTplSingle.hidden = writingExamMode;
            btnPhrases.hidden = writingExamMode;
            if (writingExamMode) phraseBox.hidden = true;
            liveChkBar.hidden = writingExamMode;
            wcEl.hidden = writingExamMode;
          };
          const writeToolbar = el('div', { class: 'ns-write-toolbar' }, btnExamMode, btnPhrases);
          const hintDetails309 = el('details', {
            class: 'p309-writing-hint',
            style: 'margin:6px 0 8px;padding:8px 10px;border-radius:10px;background:#fefce8;border:1px solid #fde047;'
          },
            el('summary', { style: 'cursor:pointer;font-size:0.8rem;font-weight:800;color:#854d0e;' }, '💡 書き方ヒント・型を見る'),
            el('div', { style: 'margin-top:6px;font-size:0.78rem;white-space:pre-line;background:#ffffff;border:1px solid #fde68a;border-radius:8px;padding:7px 9px;color:#1e293b;' }, tplText),
            btnInsertTplSingle
          );
          syncWritingExamMode();
          body.append(hintDetails309, phraseBox, liveChkBar);
          const fb = el('div', { class: 'ek-explain', hidden: true });
          ta.addEventListener('input', updateLiveWriteChecks);
          const onlineBox = el('div', { class: 'ek-explain', hidden: true, style: 'background:#f0fdf4;border-color:#86efac;' });
          const gradeWriting = () => {
            const txt = ta.value.trim();
            if (window.EigoFlowGrading && typeof window.EigoFlowGrading.validateWritingInput === 'function') {
              const v = window.EigoFlowGrading.validateWritingInput(txt);
              if (!v.ok) { toast(v.message); return; }
            }
            const words = txt ? txt.split(/\s+/).length : 0;
            const localIssues = runLocalPrecisionCheck(txt);
            const isMail = w.type === 'email';
            const low = txt.toLowerCase();
            let pts = 0;
            const tips = [];
            const wcInfo = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateWritingWordCount === 'function')
              ? window.EigoFlowGrading.evaluateWritingWordCount(txt, isMail)
              : { countForEval: words, min: isMail ? 15 : 25, max: isMail ? 25 : 35, hardMax: isMail ? 28 : 40, status: words >= (w.minWords || 15) ? 'ok' : 'under', hasPrintedGreeting: false, hasPrintedSignoff: false };
            if (wcInfo.status === 'ok') { pts += 30; tips.push(`⭕ 語数クリア（目安内）`); }
            else if (wcInfo.status === 'warn_over') { pts += 25; tips.push(`⚠ やや語数多め（${wcInfo.countForEval}語 / 目安${wcInfo.min}〜${wcInfo.max}語）`); }
            else if (wcInfo.status === 'over') { pts += 15; tips.push(`⚠ 語数オーバー（${wcInfo.countForEval}語 / 目安${wcInfo.min}〜${wcInfo.max}語以内に収めよう）`); }
            else tips.push(`⚠ 語数不足（${isMail ? '本文' : ''}${wcInfo.countForEval}語 / ${wcInfo.min}語以上書こう）`);
            if (isMail && (wcInfo.hasPrintedGreeting || wcInfo.hasPrintedSignoff)) {
              tips.push('💡 Hi/Best wishesは本番解答用紙に印刷済のため、本文のみで15〜25語書こう');
            }
            if (isMail && Array.isArray(w.qChecks) && w.qChecks.length === 2) {
              const missedQ = w.qChecks.filter(qc => !qc.keys.some(k => low.includes(k)));
              if (missedQ.length === 0) { pts += 20; tips.push('⭕ 2つの質問すべてに回答OK'); }
              else {
                pts += missedQ.length === 1 ? 10 : 0;
                tips.push(`⚠ 質問の答え漏れ注意：${missedQ.map(x => x.label).join('・')}に触れよう`);
              }
            } else if (!isMail) {
              const hasR1 = /(first|one reason|because)/.test(low);
              const hasR2 = /(second|also|another)/.test(low);
              if (hasR1 && hasR2) { pts += 20; tips.push('⭕ 理由2つの構成（First / Second等）OK'); }
              else {
                pts += hasR1 ? 10 : 0;
                tips.push('💡 理由を2つ（First, ... / Second, ...）書くと満点構成に！');
              }
            } else {
              const kwHit = w.keywords.filter(k => low.includes(k)).length;
              if (kwHit >= 2) { pts += 20; tips.push('⭕ メール定番表現OK'); }
              else tips.push('💡 Hi / Thank you / Best wishes などの表現を入れよう');
            }
            const hasMidLower = /[.!?]\s+[a-z]/.test(txt);
            const endPunctOk = isMail ? (/[.!?]/.test(txt) && /[.!?,]$/.test(txt)) : /[.!?]$/.test(txt);
            if (/^[A-Z]/.test(txt) && !hasMidLower && endPunctOk) { pts += 20; tips.push('⭕ 全文の大文字・ピリオドOK'); }
            else tips.push(hasMidLower ? '⚠ 2文目以降の文頭が小文字になっています（必ず大文字に！）' : '⚠ 文頭は大文字、文末にはピリオド(.)を');
            const mailQMarks = isMail ? (txt.match(/\?/g) || []).length : 2;
            if (isMail && mailQMarks < 2) {
              tips.push(mailQMarks === 0
                ? '⚠ 相手への逆質問（?）が0個です（2つ必要）'
                : '⚠ 相手への逆質問（?）が1個です（あと1つ必要）');
            }
            if (localIssues.length === 0 && (!isMail || mailQMarks >= 2)) { pts += 30; tips.push('⭕ 減点ミス・スペル異常なし'); }
            else {
              const qPen = isMail ? Math.max(0, (2 - mailQMarks) * 10) : 0;
              pts += Math.max(0, 30 - localIssues.length * 10 - qPen);
            }

            const zkaiGate309 = (window.EigoFlowGrading && typeof window.EigoFlowGrading.evaluateWritingZkaiChecklist === 'function')
              ? window.EigoFlowGrading.evaluateWritingZkaiChecklist(txt, isMail, w)
              : null;
            const isOffTopic309 = !!(zkaiGate309 && Array.isArray(zkaiGate309.checks) && zkaiGate309.checks.some(c => (c.id === 'topic' || c.id === 'email_q') && !c.ok));
            const isTooShort309 = wcInfo.countForEval < wcInfo.min;
            const mwf = window.EigoFlowMockWritingFlow;
            const preChk = (mwf && typeof mwf.checkWritingPreSubmit === 'function')
              ? mwf.checkWritingPreSubmit(txt, w, { shortMode })
              : null;
            if (isOffTopic309) {
              tips.unshift('📋 提出前チェック: 形はそろっていますが、お題に沿っていないため未完成です');
            } else if (isTooShort309) {
              tips.unshift(`📋 提出前チェック: 語数が不足しています（いま${wcInfo.countForEval}語・目安${wcInfo.min}語〜）`);
            } else if (preChk && !preChk.ok && preChk.missing.length) {
              tips.unshift(`📋 提出前チェック: ${preChk.missing.join(' / ')}`);
            } else if (preChk && preChk.ok) {
              tips.unshift(`✅ 提出前チェックOK（${preChk.structureLabel}）`);
            }
            if (!isOffTopic309 && !isTooShort309 && pcQueueId && mwf && typeof mwf.completePcQueueItem === 'function' && ((preChk && preChk.ok) || pts >= 80)) {
              if (mwf.completePcQueueItem(kmState(), pcQueueId)) {
                saveData();
                tips.push('💻 PC引き継ぎキューから完了済みに移動しました');
              }
            }
            if (isOffTopic309) {
              pts = Math.min(pts, 60);
              tips.length = 0;
              tips.push('お題のキーワードを使って、質問に直接答える文に書き直してみよう。');
            }
            if (isTooShort309) pts = Math.min(pts, 50);
            if (pts === 100 && !isOffTopic309 && !isTooShort309) {
              ekPassedMap()['3_writing_interview'] = true;
              const ksW = kmState();
              if (!ksW.writingMastered) ksW.writingMastered = {};
              ksW.writingMastered[w.id || (`g${grade}_w_${wIdx}`)] = true;
              saveData();
              sfx.ok();
            } else sfx.nudge();
            const curPos = indexedWriting.findIndex(x => x.ii === wIdx);
            const nextEntry = indexedWriting.length > 1
              ? indexedWriting[(curPos + 1 + indexedWriting.length) % indexedWriting.length]
              : null;
            const fbHead309 = isTooShort309
              ? `⚠️ まず${wcInfo.min}語まで書こう（いま${wcInfo.countForEval}語）`
              : (isOffTopic309
                  ? '⚠️ お題に合っていません。まずお題のキーワードを使って書き直そう'
                  : `📋 補助・基本チェック達成度：${pts}%（本番評価は下の公式4観点・16点満点スコアを確認）`);
            fb.hidden = false;
            const hasCoach472 = !!(typeof document !== 'undefined' && (document.getElementById('p136CoachBox') || document.getElementById('p136CoachResultBox')));
            fb.replaceChildren(
              (isOffTopic309 || hasCoach472) ? null : el('strong', { style: `font-size:0.95rem;color:${(isTooShort309 || isOffTopic309) ? '#b91c1c' : 'inherit'};` }, fbHead309),
              isOffTopic309 ? null : (hasCoach472 ? null : el('div', { style: 'margin:6px 0;' }, tips.join(' / '))),
              ...((isOffTopic309 || hasCoach472) ? [] : localIssues.map(iss => el('div', { class: 'lt-issue' }, iss))),
              el('div', { class: 'p728-writing-model', style: 'margin-top:8px;' }, el('strong', null, `模範解答例（${String(w.model || '').trim().split(/\s+/).filter(Boolean).length}語）：`), w.model),
              el('div', { class: 'row p250-writing-fb-actions', style: 'margin-top:10px;gap:8px;flex-wrap:wrap;align-items:center;' },
                el('button', { type: 'button', class: 'btn sm', onclick: () => speakNow(w.model) }, '🔊 模範解答を聞く'),
                nextEntry ? el('button', {
                  type: 'button',
                  class: 'btn primary p250-writing-next-btn',
                  style: 'margin-left:auto;min-height:48px;padding:10px 20px;font-weight:900;',
                  onclick: () => {
                    sfx.tap();
                    wIdx = nextEntry.ii;
                    renderWI();
                    if (typeof window.scrollTo === 'function') window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }, '次の問題へ ▶') : null
              )
            );
          };
          const btnOnlineLT = el('button', {
            type: 'button', class: 'btn sm soft',
            onclick: async () => {
              const txt = ta.value.trim();
              if (!txt) { toast('先に英文を入力してください'); return; }
              onlineBox.hidden = false;
              onlineBox.textContent = '🌐 オンライン精密文法・スペルチェック中...';
              try {
                const matches = await runOnlineLanguageToolCheck(txt);
                onlineBox.replaceChildren(
                  el('strong', null, matches.length ? `🌐 精密添削：${matches.length}件の修正ポイントが見つかりました` : '🌐 精密添削：文法・スペルミスは見つかりませんでした！完璧です！'),
                  ...matches.map(m => el('div', { class: 'lt-issue' },
                    el('strong', { style: 'color:#b91c1c;' }, `「${m.bad}」`), ' → ', m.msg,
                    m.reps ? el('div', { style: 'color:#15803d;font-weight:750;' }, `修正候補：${m.reps}`) : ''
                  ))
                );
              } catch (e) {
                onlineBox.textContent = '⚠ オフラインまたは通信エラーのためオンライン添削に接続できませんでした（上の即時採点をご利用ください）。';
              }
            }
          }, '🌐 オンライン精密文法・スペル添削');

          const btnAiGrade = el('button', {
            type: 'button', class: 'btn sm',
            onclick: async () => {
              const txt = ta.value.trim();
              if (!txt) { toast('先に英文を入力してください'); return; }
              onlineBox.hidden = false;
              onlineBox.textContent = '✨ AI先生が英検3級基準（16点満点）で添削中...';
              try {
                const reply = await runGeminiWritingGrader(w.prompt, txt);
                onlineBox.replaceChildren(
                  el('strong', null, '✨ AI先生 精密添削レポート'),
                  el('div', { style: 'white-space:pre-line;margin-top:6px;' }, reply)
                );
              } catch (e) {
                if (e.message === 'NO_KEY') {
                  onlineBox.textContent = '💡 AI添削は「⚙️ 設定」でキー登録（精密添削は不要）。';
                } else {
                  onlineBox.textContent = `⚠ AI添削エラー（${e.message}）。APIキーや通信状態を確認してください。`;
                }
              }
            }
          }, '✨ AI先生 16点満点添削');

          const senderFirst = String(w.emailFrom || 'Alex').split(/[\s(]/)[0] || 'Alex';
          const writeInputEl = isMailPrompt
            ? el('div', { class: 'p65-email-frame' },
                el('div', { class: 'p65-email-printed' },
                  el('span', null, `Hi, ${senderFirst},`),
                  el('span', { class: 'p65-email-tag' }, '📄 解答用紙に印刷済（語数外）')
                ),
                ta,
                el('div', { class: 'p65-email-printed bottom' },
                  el('span', null, 'Best wishes,'),
                  el('span', { class: 'p65-email-tag' }, '📄 印刷済（本文のみ15〜25語）')
                )
              )
            : ta;
          const optionsDetails556 = el('details', {
            id: 'p556WritingOptionsAccordion',
            class: 'p556-writing-options',
            style: 'margin-top:12px;padding:8px 10px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;'
          },
            el('summary', { style: 'min-height:44px;display:flex;align-items:center;font-size:0.84rem;font-weight:800;color:#475569;cursor:pointer;' }, '⚙️ 別の問題・二次面接・本番モードをえらぶ'),
            el('div', { style: 'margin-top:8px;' }, tabRow, filterRow, probRow, writeToolbar)
          );
          body.append(writeInputEl, wcEl, el('div', { class: 'row', style: 'margin-bottom:6px;' },
            el('button', { type: 'button', class: 'btn primary sm', onclick: gradeWriting }, '📝 即時採点（文法＋スペル）'),
            btnOnlineLT,
            btnAiGrade
          ), fb, onlineBox, optionsDetails556);
        } else {
          body.appendChild(tabRow);
          const ivCards = Array.isArray(d.interviewCards) && d.interviewCards.length ? d.interviewCards : [d.interview];
          if (typeof window._p12IvIdx !== 'number') window._p12IvIdx = 0;
          const iv = ivCards[window._p12IvIdx % ivCards.length];
          if (ivMode === 'start') {
            const ksIv = kmState();
            const best = ksIv.ivBestScore || 0;
            const ivmMap = ksIv.ivMastered || {};
            const masteredCnt = ivCards.filter((c, ci) => !!ivmMap[(c && c.shortTitle) || `card_${ci}`]).length;
            const startCard = el('div', { id: 'p252IvStartCard', class: 'ek-q-box', style: 'padding:14px;border-radius:14px;background:#fff7ed;border:1.5px solid #fdba74;' },
              el('div', { style: 'font-size:1.02rem;font-weight:900;color:#9a3412;margin-bottom:6px;' }, `🎤 英検3級 二次面接（全${ivCards.length}枚・本番リハーサル9ステップ）`),
              el('div', { class: 'sub', style: 'font-size:0.84rem;margin-bottom:8px;color:#7c2d12;' },
                `⏱ 所要時間：約3〜5分 ｜ クリア：${masteredCnt}/${ivCards.length}枚` + (best ? ` ｜ 自己ベスト：${best}/33点` : '')
              ),
              el('div', { style: 'font-size:0.82rem;font-weight:700;color:#0f766e;background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:8px 10px;margin-bottom:10px;' },
                '🎙 マイク推奨・声なし（文字入力／自己チェック）でも最後までOK'
              ),
              el('div', { class: 'sub', style: 'font-size:0.8rem;line-height:1.55;margin-bottom:12px;' },
                el('div', null, '🏆 本番フル通し：入室→20秒黙読→音読→Q1〜Q5→退室まで33点採点'),
                el('div', null, `🗂 カード別練習：全${ivCards.length}枚のカードから選んで音読・Q&Aを個別練習`)
              ),
              el('button', {
                type: 'button', class: 'btn primary', style: 'width:100%;min-height:44px;background:#ea580c;border:none;margin-bottom:8px;',
                onclick: () => { sfx.tap(); if (typeof app.p38StartFullInterviewRehearsal === 'function') app.p38StartFullInterviewRehearsal(iv); }
              }, '🎤 本番フル通し開始 ▶'),
              el('button', {
                type: 'button', class: 'btn soft', style: 'width:100%;min-height:44px;',
                onclick: () => { ivMode = 'card'; sfx.tap(); renderWI(); }
              }, `🗂 カードを選んで個別練習（全${ivCards.length}枚）`)
            );
            body.appendChild(startCard);
            return;
          }
          body.appendChild(el('div', { class: 'between', style: 'margin-bottom:8px;gap:6px;flex-wrap:wrap;' },
            el('button', {
              type: 'button', class: 'btn xs soft',
              onclick: () => { ivMode = 'start'; sfx.tap(); renderWI(); }
            }, '← 面接スタート画面へ'),
            el('span', { class: 'sub', style: 'font-size:0.78rem;' }, '🎙 マイク推奨・声なしでも練習OK')
          ));
          if (ivCards.length > 1) {
            body.appendChild(el('div', { class: 'row', style: 'margin-bottom:10px;gap:6px;flex-wrap:wrap;' },
              ivCards.map((c, ci) => el('button', {
                type: 'button',
                class: 'btn sm ' + (ci === (window._p12IvIdx % ivCards.length) ? 'soft' : ''),
                onclick: () => { window._p12IvIdx = ci; sfx.tap(); renderWI(); }
              }, `🎤 カード${ci + 1}：${c.shortTitle || '面接'}`))
            ));
          }
          const passPronBox = el('div', { class: 'ek-explain', hidden: true, style: 'margin-bottom:10px;' });
          const btnPassMic = el('button', {
            type: 'button', class: 'btn sm primary mic-btn',
            onclick: () => startMicCapture(btnPassMic, (tr) => {
              const ev = evaluatePronunciation(iv.passage, tr);
              passPronBox.hidden = false;
              passPronBox.replaceChildren(
                el('strong', null, `🎤 音読・発音スコア：${ev.pct}点（${ev.hit} / ${ev.total} 語認識）`),
                el('div', { class: 'sub', style: 'font-size:0.78rem;margin:4px 0;' }, `認識された英文：${tr}`),
                el('div', null, ...ev.details.map(d => el('span', { class: 'pron-word ' + (d.ok ? 'hit' : 'miss') }, d.w)))
              );
            }, () => {
              passPronBox.hidden = false;
              passPronBox.replaceChildren(
                el('div', { class: 'sub', style: 'font-size:0.8rem;color:#0f766e;font-weight:700;' }, '🔇 マイクが使えないときは「🔇 声なしで黙読完了」ボタンで次へ進めます。')
              );
            })
          }, '🎤 マイクで音読・発音判定');
          const btnPassSilent678 = el('button', {
            type: 'button', class: 'btn sm soft p678-iv-pass-silent-btn',
            onclick: () => {
              sfx.ok();
              passPronBox.hidden = false;
              passPronBox.replaceChildren(
                el('strong', { style: 'color:#15803d;' }, '✅ 声なしで黙読確認完了！下の Q1〜Q5 に進もう')
              );
              btnPassSilent678.textContent = '✅ 黙読完了';
            }
          }, '🔇 声なしで黙読完了');
          const p318BuildInterviewIllustBox = (cardObj) => {
            let rawSvg = (cardObj && typeof cardObj.svg === 'string' && cardObj.svg.includes('<svg'))
              ? cardObj.svg.trim()
              : (typeof app.ekBuildSvgScene === 'function' ? app.ekBuildSvgScene('interview_garden') : '');
            if (!rawSvg || !rawSvg.includes('<svg')) return null;
            if (!/xmlns=/.test(rawSvg)) {
              rawSvg = rawSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
            }
            rawSvg = rawSvg.replace(/<text\b[^>]*>[^<]*イラストを見て[^<]*<\/text>/gi, '');
            const cardLabel678 = (cardObj && (cardObj.title || cardObj.shortTitle)) ? String(cardObj.title || cardObj.shortTitle) : '';
            const altText = cardLabel678 ? `${cardLabel678} のイラスト` : '二次面接カードのイラスト';
            const captionText678 = cardLabel678 ? `🖼️ ${cardLabel678}（上のイラストを見て No.2・No.3 に答えよう）` : '🖼️ 上のイラストを見て No.2・No.3 に答えよう';
            const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(rawSvg);
            return el('figure', { class: 'ek-svg-box p318-iv-illust-box', style: 'margin:0 0 12px 0;text-align:center;' },
              el('img', {
                class: 'ek-iv-illust-img',
                src: dataUri,
                alt: altText,
                style: 'width:100%;max-width:420px;height:auto;display:block;margin:0 auto;border-radius:10px;'
              }),
              el('figcaption', { class: 'sub p678-iv-caption', style: 'font-size:0.78rem;margin-top:6px;line-height:1.4;' }, captionText678)
            );
          };
          body.appendChild(el('div', { class: 'between', style: 'margin-bottom:6px;' },
            el('strong', null, '手順1 パッセージ音読カード（20秒黙読→マイクで発音判定！）'),
            el('div', { class: 'row' },
              el('button', { type: 'button', class: 'btn sm', onclick: () => speakNow(iv.passage) }, '🔊 お手本音読'),
              el('button', { type: 'button', class: 'btn sm', onclick: () => { if (typeof nsSpeakSlow === 'function') nsSpeakSlow(iv.passage); } }, '🐢 ゆっくり'),
              (() => {
                let tLeft = 20;
                let tId = null;
                const bT = el('button', {
                  type: 'button', class: 'btn sm soft',
                  onclick: () => {
                    if (tId) { clearInterval(tId); tId = null; tLeft = 20; bT.textContent = '⏱ 20秒黙読'; return; }
                    tLeft = 20;
                    bT.textContent = '⏱ 黙読中 20秒';
                    sfx.tap();
                    tId = setInterval(() => {
                      tLeft--;
                      if (tLeft <= 0) {
                        clearInterval(tId);
                        tId = null;
                        bT.textContent = '🎤 20秒終了！音読しよう';
                        sfx.ok();
                      } else {
                        bT.textContent = `⏱ 黙読中 ${tLeft}秒`;
                      }
                    }, 1000);
                  }
                }, '⏱ 20秒黙読');
                return bT;
              })(),
              btnPassMic,
              btnPassSilent678
            )
          ));
          body.appendChild(passPronBox);
          body.appendChild(el('div', { class: 'ek-passage', style: 'margin-bottom:12px;' }, iv.passage));
          const ivIllustBox = p318BuildInterviewIllustBox(iv);
          if (ivIllustBox) body.appendChild(ivIllustBox);
          iv.questions.forEach(q => {
            const ansBox = el('div', { class: 'sub', hidden: true, style: 'margin-top:6px;padding:8px;background:#fff;border-radius:8px;' },
              el('strong', null, '模範解答：'), q.model, el('br'), el('span', { style: 'font-size:0.78rem;' }, `💡 ${q.tip}`)
            );
            const syncModelBtn = () => {
              const opened = !ansBox.hidden;
              btnModel.textContent = opened ? '🙈 模範解答を閉じる' : '👀 模範解答を見る（声に出してから）';
              btnModel.setAttribute('aria-expanded', String(opened));
            };
            const btnModel = el('button', {
              type: 'button', class: 'btn sm soft', 'aria-expanded': 'false',
              onclick: () => {
                ansBox.hidden = !ansBox.hidden;
                syncModelBtn();
                if (!ansBox.hidden && soundAllowed()) speakNow(q.model);
              }
            }, '👀 模範解答を見る（声に出してから）');
            const silentInput678 = el('input', {
              type: 'text',
              class: 'p678-iv-text-input',
                            placeholder: '⌨️ 声なしで英語を入力（Enterで模範解答と比較）',
              autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
              style: 'flex:1;min-width:180px;min-height:40px;padding:6px 10px;border:1.5px solid #cbd5e1;border-radius:8px;font-size:0.84rem;background:#fff;'
            });
            const submitSilentInput678 = () => {
              const typed = String(silentInput678.value || '').trim();
              ansBox.hidden = false;
              syncModelBtn();
              const prev = ansBox.querySelector ? ansBox.querySelector('.mic-iv-res') : null;
              if (prev && typeof prev.remove === 'function') prev.remove();
              if (typed) {
                const ev = evaluatePronunciation(q.model.split('/')[0], typed);
                ansBox.prepend(el('div', { class: 'mic-iv-res p678-iv-typed-res', style: 'margin-bottom:6px;padding:6px 8px;border-radius:8px;background:#f0fdf4;border:1px solid #86efac;' },
                  el('strong', null, `⌨️ あなたの入力：「${typed}」`),
                  el('span', { style: 'margin-left:8px;font-weight:800;color:#15803d;' }, `一致度 ${ev.pct}%`)
                ));
              } else {
                ansBox.prepend(el('div', { class: 'mic-iv-res p678-iv-silent-done', style: 'margin-bottom:6px;padding:6px 8px;border-radius:8px;background:#f0fdfa;border:1px solid #5eead4;color:#0f766e;font-weight:700;' },
                  '✅ 声なしで自己確認完了（模範解答と見比べて次へ進もう）'
                ));
              }
              btnSilentDone678.textContent = '✅ 声なしで完了済み';
              sfx.ok();
            };
            if (typeof silentInput678.addEventListener === 'function') {
              silentInput678.addEventListener('keydown', (e) => {
                if (e && e.key === 'Enter') {
                  if (typeof e.preventDefault === 'function') e.preventDefault();
                  submitSilentInput678();
                }
              });
            }
            const btnSilentDone678 = el('button', {
              type: 'button',
              class: 'btn sm soft p678-iv-silent-done-btn',
              style: 'min-height:40px;font-weight:700;',
              onclick: submitSilentInput678
            }, '🔇 声なしで完了');
            const silentRow678 = el('div', {
              class: 'row p678-iv-silent-row',
              style: 'margin-top:8px;gap:6px;flex-wrap:wrap;align-items:center;'
            }, silentInput678, btnSilentDone678);
            const card = el('div', { class: 'ek-q-box', style: 'margin-bottom:8px;font-size:0.94rem;' },
              el('div', { class: 'between' },
                el('span', null, q.q),
                el('div', { class: 'row' },
                  el('button', { type: 'button', class: 'btn sm', onclick: () => speakNow(q.q) }, '🔊 質問を聞く'),
                  (() => {
                    const bm = el('button', {
                      type: 'button', class: 'btn sm primary mic-btn',
                      onclick: () => startMicCapture(bm, (tr) => {
                        const ev = evaluatePronunciation(q.model.split('/')[0], tr);
                        ansBox.hidden = false;
                        syncModelBtn();
                        const prev = ansBox.querySelector ? ansBox.querySelector('.mic-iv-res') : null;
                        if (prev && typeof prev.remove === 'function') prev.remove();
                        ansBox.prepend(el('div', { class: 'mic-iv-res', style: 'margin-bottom:6px;padding:6px 8px;border-radius:8px;background:#f0fdf4;border:1px solid #86efac;' },
                          el('strong', null, `🎤 あなたの回答：「${tr}」`),
                          el('span', { style: 'margin-left:8px;font-weight:800;color:#15803d;' }, `一致度 ${ev.pct}%`)
                        ));
                      }, () => {
                        if (typeof silentInput678.focus === 'function') {
                          try { silentInput678.focus(); } catch (_) {}
                        }
                      })
                    }, '🎤 声で答える');
                    return bm;
                  })(),
                  btnModel
                )
              ),
              silentRow678,
              ansBox
            );
            body.appendChild(card);
          });
        }
      };
      renderWI();
    }


    return {
      startEikenSpeaking,
      startEikenWritingInterviewBase
    };
  }

  global.EigoFlowEikenOutput = { create };
})(window);
