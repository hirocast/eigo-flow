/* ============================================================================
 * Eigo Flow — Phase 57 + 65 + 68 + 121 + 128: Pure English Grading, Strict-Case & Z-kai Writing Engine
 * Shared by js/app.js (runtime) and scripts/check.mjs (automated unit tests).
 * ============================================================================ */
(() => {
  'use strict';

  function cleanEn(s) {
    return String(s || '')
      .replace(/[’‘`]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[—–]/g, '-')
      .replace(/\u3000/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeForEval(s) {
    let t = cleanEn(s).toLowerCase()
      .replace(/[.,!?;:]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const exactSubs = [
      [/\bi'm\b/g, 'i am'],
      [/\byou're\b/g, 'you are'],
      [/\bwe're\b/g, 'we are'],
      [/\bthey're\b/g, 'they are'],
      [/\bisn't\b/g, 'is not'],
      [/\baren't\b/g, 'are not'],
      [/\bwasn't\b/g, 'was not'],
      [/\bweren't\b/g, 'were not'],
      [/\bdon't\b/g, 'do not'],
      [/\bdoesn't\b/g, 'does not'],
      [/\bdidn't\b/g, 'did not'],
      [/\bcan't\b/g, 'can not'],
      [/\bcannot\b/g, 'can not'],
      [/\bwon't\b/g, 'will not'],
      [/\bwouldn't\b/g, 'would not'],
      [/\bshouldn't\b/g, 'should not'],
      [/\bcouldn't\b/g, 'could not'],
      [/\bmustn't\b/g, 'must not'],
      [/\bhaven't\b/g, 'have not'],
      [/\bhasn't\b/g, 'has not'],
      [/\bhadn't\b/g, 'had not'],
      [/\bi've\b/g, 'i have'],
      [/\byou've\b/g, 'you have'],
      [/\bwe've\b/g, 'we have'],
      [/\bthey've\b/g, 'they have'],
      [/\bi'll\b/g, 'i will'],
      [/\byou'll\b/g, 'you will'],
      [/\bhe'll\b/g, 'he will'],
      [/\bshe'll\b/g, 'she will'],
      [/\bit'll\b/g, 'it will'],
      [/\bwe'll\b/g, 'we will'],
      [/\bthey'll\b/g, 'they will'],
      [/\blet's\b/g, 'let us'],
      [/\b(he|she|it|that|there|what|who|where|here)'s\s+(been|done|gone|lived|known|finished|visited|studied|seen|had|made|written|built|never|ever|already|just)\b/g, '$1 has $2'],
      [/\b(he|she|it|that|there|what|who|where|here)'s\b/g, '$1 is']
    ];
    for (const [re, rep] of exactSubs) t = t.replace(re, rep);
    return t.replace(/\s+/g, ' ').trim();
  }

  function checkStrictCase(userAns, targetAns) {
    const uClean = cleanEn(userAns);
    const tClean = cleanEn(targetAns);
    if (!uClean || !tClean) return false;
    if (/^[A-Z]/.test(tClean) && !/^[A-Z]/.test(uClean)) return false;
    const tWords = tClean.replace(/[.,!?;:]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    const uWords = uClean.replace(/[.,!?;:]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    const uSet = new Set(uWords);
    for (const tw of tWords) {
      if (/[A-Z]/.test(tw)) {
        const baseCap = tw.split("'")[0];
        if (!uSet.has(tw) && !uSet.has(baseCap)) return false;
      }
    }
    return true;
  }

  function evaluateAnswer(userRaw, targetRaw) {
    const userAns = cleanEn(userRaw);
    const targetAns = cleanEn(targetRaw);
    const exactMatch = userAns === targetAns;
    const wordsMatch = exactMatch || (normalizeForEval(userAns) === normalizeForEval(targetAns));
    const caseOnlyMiss = !exactMatch && wordsMatch && !checkStrictCase(userAns, targetAns);
    const pass = exactMatch || (wordsMatch && !caseOnlyMiss);
    return { exactMatch, wordsMatch, caseOnlyMiss, pass };
  }

  function countEnglishWords(text) {
    const m = String(text || '').match(/[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*/g);
    return m ? m.length : 0;
  }

  function validateWritingInput(rawText) {
    const clean = cleanEn(rawText);
    if (!clean) {
      return { ok: false, reason: 'empty', message: '先に英文を入力してください' };
    }
    if (/\.{2,}|…/.test(clean)) {
      return { ok: false, reason: 'template_incomplete', message: 'テンプレートの「...」の部分を英語で書き直してから採点してください' };
    }
    const enWords = (clean.match(/[A-Za-z]{2,}|\b[AI]\b/g) || []).length;
    const hasJa = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/.test(clean);
    if (enWords === 0 || (hasJa && enWords < 3)) {
      return { ok: false, reason: 'not_english', message: '日本語ではなく英語の文を入力してから採点してください' };
    }
    return { ok: true, reason: '', message: '' };
  }

  function evaluateWritingWordCount(rawText, isEmail) {
    const clean = cleanEn(rawText);
    const rawWords = countEnglishWords(clean);
    let body = clean;
    let hasPrintedGreeting = false;
    let hasPrintedSignoff = false;
    if (isEmail && body) {
      const greetRe = /^(?:hi|hello|dear)\b[^\n.!?]*[,!.]?\s*/i;
      if (greetRe.test(body)) {
        hasPrintedGreeting = true;
        body = body.replace(greetRe, '').trim();
      }
      const signRe = /\s*(?:best wishes|best regards|your friend|yours|sincerely|love),?\s*(?:[a-z]+)?\.?$/i;
      if (signRe.test(body)) {
        hasPrintedSignoff = true;
        body = body.replace(signRe, '').trim();
      }
    }
    const bodyWords = countEnglishWords(body);
    const min = isEmail ? 15 : 25;
    const max = isEmail ? 25 : 35;
    const hardMax = isEmail ? 28 : 40;
    const countForEval = isEmail ? bodyWords : rawWords;
    let status = 'ok';
    if (countForEval < min) status = 'under';
    else if (countForEval > hardMax) status = 'over';
    else if (countForEval > max) status = 'warn_over';
    return {
      rawWords,
      bodyWords,
      countForEval,
      min,
      max,
      hardMax,
      status,
      hasPrintedGreeting,
      hasPrintedSignoff
    };
  }

  function evaluateInterviewResponse(qIndex, qText, modelText, userText, pronPct) {
    const clean = cleanEn(userText);
    if (!clean) return { pts: 0, reason: '無回答（0点）：まずは一言でも声に出して答えよう！' };
    const low = clean.toLowerCase();
    const wc = clean.split(/\s+/).filter(Boolean).length;
    const qLow = String(qText || '').toLowerCase();
    const pct = Number(pronPct) || 0;

    if (wc === 1 && /^(yes|no|yeah|nope|ok|okay)\.?$/.test(low)) {
      return { pts: 1, reason: 'Yes/Noのみ（1点）：文で続けて理由や詳細を話そう！' };
    }

    // Phase 663: exact/normalized match against any slash-separated model answer earns full 5/5
    const normIv663 = (s) => cleanEn(s).toLowerCase()
      .replace(/\b(i)'m\b/g, '$1 am')
      .replace(/\b(he|she|it|that|there|where)'s\b/g, '$1 is')
      .replace(/\b(you|we|they)'re\b/g, '$1 are')
      .replace(/\bcan't\b/g, 'cannot')
      .replace(/\bwon't\b/g, 'will not')
      .replace(/\b(isn|aren|wasn|weren|don|doesn|didn)'t\b/g, '$1 not')
      .replace(/[.,!?;:"'()]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
    const userNorm663 = normIv663(clean);
    const modelAlts663 = String(modelText || '').split(/[\/\n]/).map(normIv663).filter(Boolean);
    if (userNorm663 && modelAlts663.some(a => a === userNorm663)) {
      return { pts: 5, reason: '模範解答どおりにしっかり答えられました！（満点）' };
    }

    if (qIndex === 0) {
      // Q1: passage Why/How question
      const needsWhy = /\bwhy\b/.test(qLow);
      const needsHow = /\bhow\b/.test(qLow);
      const hasWhyCue = /\b(because|to\s+[a-z]+|so\s+that|for)\b/.test(low);
      const hasHowCue = /\b(by\s+[a-z]+ing|by\s+|using|with)\b/.test(low);
      const cueOk = (!needsWhy || hasWhyCue) && (!needsHow || hasHowCue);
      if ((pct >= 65 && cueOk) || (wc >= 5 && cueOk && pct >= 40)) return { pts: 5, reason: 'Q1満点基準クリア（パッセージ根拠・答え方OK）' };
      if (wc >= 4 && (cueOk || pct >= 45)) return { pts: 4, reason: needsWhy && !hasWhyCue ? '内容はOK！Because ... で始めると満点！' : 'よく答えられました！主語や細部をもう一歩正確に！' };
      return { pts: 2, reason: 'パッセージの該当文を Because / By ~ing で言い換えて答えよう' };
    }

    if (qIndex === 1 || qIndex === 2) {
      // Q2/Q3: picture description (progressive/future when model uses it; state/location otherwise)
      const mLow663 = String(modelText || '').toLowerCase();
      const modelNeedsProgOrFuture663 = !mLow663 || /\b(am|is|are)\s+[a-z]+ing\b|\bgoing\s+to\b|\bwill\b|[a-z]{3,}ing\b/.test(mLow663);
      if (modelNeedsProgOrFuture663) {
        const hasProgOrFuture = /\b(am|is|are)\s+[a-z]+ing\b|\bgoing\s+to\b|\bwill\b|[a-z]{3,}ing\b/.test(low);
        if (wc >= 4 && hasProgOrFuture && pct >= 45) return { pts: 5, reason: 'イラスト描写OK（時制・文構造クリア）' };
        if (wc >= 4 && (hasProgOrFuture || pct >= 45)) return { pts: 4, reason: '伝わる回答！主語＋is/are ~ing（または be going to）を意識すると満点！' };
        if (wc >= 2) return { pts: 3, reason: '主語＋動詞（He is ~ing / She is going to ~）のフル文で答えよう' };
        return { pts: 2, reason: 'もう少し詳しくイラストの動作を文で説明しよう' };
      }
      const hasStateVerb663 = /\b(am|is|are|was|were|have|has|there\s+(?:is|are)|can|do|does)\b/.test(low);
      if (wc >= 4 && hasStateVerb663 && pct >= 45) return { pts: 5, reason: 'イラスト描写OK（位置・状態の文構造クリア）' };
      if (wc >= 4 && (hasStateVerb663 || pct >= 45)) return { pts: 4, reason: '伝わる回答！主語＋be動詞＋位置・状態（in / on / under など）を正確に言うと満点！' };
      if (wc >= 2) return { pts: 3, reason: '主語＋be動詞（They are ... / It is ...）のフル文で答えよう' };
      return { pts: 2, reason: 'もう少し詳しくイラストの様子を文で説明しよう' };
    }

    // Q4/Q5: card-closed personal questions (including follow-up combined text)
    const hasVerb = /\b(am|is|are|was|were|have|has|do|does|did|like|love|want|go|play|study|watch|read|visit|eat|think|can|will|would|enjoy|use)\b/.test(low);
    if (wc >= 7 && hasVerb) return { pts: 5, reason: '自分の意見＋理由・詳細までしっかり回答（満点！）' };
    if (wc >= 4 && hasVerb) return { pts: 4, reason: '文で答えられました！もう1文理由を足すと確実に満点！' };
    if (wc >= 2) return { pts: 2, reason: '主語＋動詞のフル文で、理由も1つ添えよう' };
    return { pts: 1, reason: '短い語句のみ：主語＋動詞の文で答えよう' };
  }

  // Phase 121 (Z-kai Writing Zero-Deduction): High-frequency Eiken Grade 3 spelling mistakes
  const COMMON_SPELLING_TRAPS = [
    ['becuase', 'because'],
    ['becouse', 'because'],
    ['beacuse', 'because'],
    ['freind', 'friend'],
    ['freinds', 'friends'],
    ['studing', 'studying'],
    ['tommorow', 'tomorrow'],
    ['tomorow', 'tomorrow'],
    ['diffrent', 'different'],
    ['diferent', 'different'],
    ['beautifull', 'beautiful'],
    ['beutiful', 'beautiful'],
    ['wonderfull', 'wonderful'],
    ['usefull', 'useful'],
    ['helpfull', 'helpful'],
    ['carefull', 'careful'],
    ['colorfull', 'colorful'],
    ['peacefull', 'peaceful'],
    ['frend', 'friend'],
    ['restarant', 'restaurant'],
    ['favorit', 'favorite'],
    ['excercise', 'exercise'],
    ['enjoied', 'enjoyed'],
    ['intresting', 'interesting'],
    ['importent', 'important'],
    ['enviroment', 'environment'],
    ['langauge', 'language'],
    ['pepole', 'people'],
    ['fovorite', 'favorite'],
    ['favarite', 'favorite'],
    ['thier', 'their'],
    ['wich', 'which'],
    ['writting', 'writing'],
    ['begining', 'beginning'],
    ['beleive', 'believe'],
    ['exersize', 'exercise'],
    ['helthy', 'healthy'],
    ['vacaton', 'vacation'],
    ['foriegn', 'foreign'],
    ['foregin', 'foreign'],
    ['delicius', 'delicious'],
    ['delicous', 'delicious'],
    ['peple', 'people'],
    ['poeple', 'people'],
    ['countires', 'countries'],
    ['cuture', 'culture'],
    ['visite', 'visit'],
    ['travle', 'travel'],
    ['intrested', 'interested'],
    ['frends', 'friends'],
    ['studet', 'student'],
    ['techer', 'teacher'],
    ['scool', 'school'],
    ['famly', 'family'],
    ['usally', 'usually'],
    ['alwys', 'always'],
    ['speek', 'speak'],
    ['lisen', 'listen'],
    ['becuse', 'because'],
    ['realy', 'really'],
    ['finaly', 'finally'],
    ['definately', 'definitely'],
    ['seperate', 'separate'],
    ['goverment', 'government'],
    ['knowlege', 'knowledge'],
    ['exciteing', 'exciting'],
    ['diffcult', 'difficult'],
    ['improtant', 'important']
  ];

  // Phase 121 (Z-kai Paraphrase Bank): Upgrade repeated basic words for 4/4 Vocabulary score
  const PARAPHRASE_SUGGESTIONS = {
    good: 'good の連発 → useful（役に立つ）/ helpful（助けになる）/ wonderful（素晴らしい）に言い換えよう',
    fun: 'fun の連発 → exciting（ワクワクする）/ enjoyable（楽しい）/ interesting（面白い）に言い換えよう',
    like: 'like の連発 → enjoy（楽しむ）/ love（大好きだ）/ be interested in（興味がある）に言い換えよう',
    very: 'very の連発 → really / so / a lot に言い換えると語彙点が伸びます',
    many: 'many の連発 → a lot of / various（さまざまな）/ different に言い換えよう'
  };

  function evaluateWritingGrammarTraps(rawText) {
    const clean = cleanEn(rawText);
    const issues = [];
    if (!clean) return { issues, trapCount: 0 };

    // 1. be動詞＋一般動詞原形の衝突 (I am like, He is play, We are enjoy 等)
    const beVerbTrap = clean.match(/\b(?:I\s+am|He\s+is|She\s+is|It\s+is|You\s+are|We\s+are|They\s+are)\s+(?:like|love|play|want|make|use|need|eat|study|watch|visit|go|do|live|work|help|read|write|speak|enjoy|have|think|know|buy|see|come|take|give|get)\b/gi);
    if (beVerbTrap) {
      issues.push(`⚠️ be動詞＋一般動詞「${beVerbTrap[0]}」：一般動詞の文では am/is/are を入れません（例: I like / He plays）。`);
    }

    // 2. 三単現の -s 忘れ (文頭・接続詞直後の He/She/It + 原形動詞)
    const thirdPersonTrap = clean.match(/(?:^|[.!?]\s+|\b(?:because|so|and|but|when|if|that)\s+)(?:He|She|It)\s+(?:like|love|play|want|make|use|need|eat|study|watch|visit|go|do|live|work|help|read|write|speak|enjoy|have)\b/gi);
    if (thirdPersonTrap) {
      issues.push(`⚠️ 三単現のs確認「${thirdPersonTrap[0].trim()}」：He/She/It の現在形は動詞に -s/-es（have→has）をつけます。`);
    }

    // 3. 複数形忘れ (two/three/four/five/many/several + 頻出可算名詞単数)
    const pluralTrap = clean.match(/\b(?:two|three|four|five|many|several)\s+(?:reason|book|friend|student|animal|country|place|thing|day|year|hour|minute|way|idea|dog|cat|car|tree|club|class|game|movie|song|sport|subject|teacher|school|store|shop|park|city|town)\b/gi);
    if (pluralTrap) {
      issues.push(`⚠️ 複数形-s確認「${pluralTrap[0]}」：two/many などの後ろは複数形（reasons / friends 等）にします。`);
    }

    // 4. 過去表現＋現在形の時制ズレ (yesterday / last ... / ago があるのに現在形)
    const sentences = clean.split(/(?<=[.!?])\s+/);
    for (const s of sentences) {
      if (/\b(?:yesterday|last\s+(?:week|year|month|weekend|sunday|saturday|night|summer|winter)|ago)\b/i.test(s)) {
        const presMatch = s.match(/\b(?:I|We|They|You|He|She)\s+(?:go|eat|visit|play|see|buy|have|make|am|is|are)\b/i);
        if (presMatch) {
          issues.push(`⚠️ 時制のズレ「${presMatch[0]}」：yesterday / last 〜 / ago がある文は過去形（went / visited / was 等）にそろえます。`);
          break;
        }
      }
    }

    // 5. 冠詞 a / an ミス (a useful / a university / an hour 等は誤検知除外)
    const aVowelTrap = clean.match(/\ba\s+(?!uni|use|usu|eu|one|once)[aeiou][a-z]+/gi);
    if (aVowelTrap) {
      issues.push(`⚠️ 冠詞 a/an「${aVowelTrap[0]}」：母音の音で始まる語の前は an にします（例: an apple）。`);
    }
    const anConsTrap = clean.match(/\ban\s+(?!hour|honest|honor|heir)[bcdfghjklmnpqrstvwxyz][a-z]+/gi);
    if (anConsTrap) {
      issues.push(`⚠️ 冠詞 a/an「${anConsTrap[0]}」：子音で始まる語の前は a にします（例: a book）。`);
    }

    // 6. Phase 121 (Z-kai): 未来表現＋現在/過去形の時制ズレ (tomorrow / next week 等があるのに will / going to / want to / plan to 等が無い)
    for (const s of sentences) {
      if (/\b(?:tomorrow|next\s+(?:week|month|year|weekend|sunday|saturday|summer|winter))\b/i.test(s)) {
        const hasFutureForm = /\b(?:will|'ll|going\s+to|want\s+to|plan\s+to|hope\s+to|would\s+like\s+to|can|should|am\s+[a-z]+ing|is\s+[a-z]+ing|are\s+[a-z]+ing)\b/i.test(s);
        if (!hasFutureForm) {
          issues.push('⚠️ 未来の時制確認：tomorrow / next 〜 がある文は will や be going to を使って未来形にそろえます。');
          break;
        }
      }
    }

    // 7. Phase 121 (Z-kai): 前置詞の直後に動詞原形（動名詞 -ing 忘れ）
    const prepVerbTrap = clean.match(/\b(?:good\s+at|interested\s+in|thank\s+you\s+for|thanks\s+for|look\s+forward\s+to|without|before|after|by)\s+(?:play|read|write|study|eat|go|visit|watch|make|use|swim|run|cook|speak|listen|help|invite|send|buy|travel)\b/gi);
    if (prepVerbTrap) {
      issues.push(`⚠️ 前置詞＋動名詞「${prepVerbTrap[0]}」：前置詞の後ろに動詞を置くときは -ing 形（playing / inviting 等）にします。`);
    }

    // 8. Phase 121 (Z-kai): 不可算名詞への a / an / -s / many 誤用
    const uncountableTrap = clean.match(/\b(?:a\s+(?:homework|music|fun|news|money|water|information|advice)|an\s+(?:information|advice)|many\s+(?:homework|money|water|music|information|advice)|(?:homeworks|musics|informations|advices))\b/gi);
    if (uncountableTrap) {
      issues.push(`⚠️ 不可算名詞の注意「${uncountableTrap[0]}」：homework / music / advice / information / money 等は a や -s、many をつけません（much / a lot of を使う）。`);
    }

    // 9. Phase 121 (Z-kai): 二重接続詞（Because ..., so ... / Although ..., but ... / Though ..., but ...）
    for (const s of sentences) {
      if (/\bbecause\b[^.!?]+\bso\b/i.test(s)) {
        issues.push('⚠️ 二重接続詞（Because 〜, so ...）：英語では because と so を同じ1文に同時に入れません。どちらか1つだけにしよう。');
        break;
      }
      if (/\b(?:although|though)\b[^.!?]+\bbut\b/i.test(s)) {
        issues.push('⚠️ 二重接続詞（Although/Though 〜, but ...）：英語では although/though と but を同時に使いません。どちらか1つだけにしよう。');
        break;
      }
    }

    // 10. Phase 121 (Z-kai): 英検3級 頻出スペルミス自動検出（Phase 380 #626: 全件検出して件数不一致を解消）
    const lowerWords = clean.toLowerCase().replace(/[^a-z'\s]/g, ' ').split(/\s+/).filter(Boolean);
    const wordSet = new Set(lowerWords);
    const extraSpellTraps = [['freind', 'friend'], ['freinds', 'friends']];
    const seenTypos = new Set();
    for (const [typo, fixed] of [...COMMON_SPELLING_TRAPS, ...extraSpellTraps]) {
      if (wordSet.has(typo) && !seenTypos.has(typo)) {
        seenTypos.add(typo);
        issues.push(`⚠️ スペルミス検出「${typo}」→ 正しくは「${fixed}」です。提出前の見直しで減点ゼロにしよう！`);
      }
    }
    // Phase 387 (#670): Sync with local dictionary spell check so trapCount and 残り修正 always match スペル確認
    if (typeof globalThis !== 'undefined' && typeof globalThis.__eigoFlowLocalPrecCheck === 'function') {
      try {
        const localIssues670 = globalThis.__eigoFlowLocalPrecCheck(clean) || [];
        for (const li of localIssues670) {
          const m = String(li || '').match(/スペル確認「([^」]+)」：もしかして「([^」]+)」/);
          if (m) {
            const lw = m[1].toLowerCase();
            if (!seenTypos.has(lw)) {
              seenTypos.add(lw);
              issues.push(`⚠️ スペルミス検出「${m[1]}」→ 正しくは「${m[2]}」です。提出前の見直しで減点ゼロにしよう！`);
            }
          }
        }
      } catch (_) {}
    }

    return { issues, trapCount: issues.length };
  }

  // Phase 121 (Z-kai): Comprehensive Zero-Deduction Pre-Submit Checklist & Paraphrase Optimizer
  function evaluateWritingZkaiChecklist(rawText, isEmail, item) {
    const clean = cleanEn(rawText);
    const wc = evaluateWritingWordCount(clean, !!isEmail);
    const traps = evaluateWritingGrammarTraps(clean);
    const low = clean.toLowerCase();
    const sents = clean ? clean.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 2) : [];

    // Paraphrase check: flag basic words used >= 2 times
    const tokens = low.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
    const freq = {};
    for (const tk of tokens) freq[tk] = (freq[tk] || 0) + 1;
    const paraphraseTips = [];
    for (const [word, tip] of Object.entries(PARAPHRASE_SUGGESTIONS)) {
      if ((freq[word] || 0) >= 2) paraphraseTips.push(tip);
    }

    // E-mail 2-question coverage or Opinion topic relevance check
    let emailQuestionsCovered = wc.countForEval >= 5;
    const missedQuestions = [];
    if (isEmail && item && Array.isArray(item.qChecks) && item.qChecks.length > 0) {
      for (const qc of item.qChecks) {
        const hit = Array.isArray(qc.keys) && qc.keys.some(k => low.includes(String(k).toLowerCase()));
        if (!hit) {
          emailQuestionsCovered = false;
          missedQuestions.push(qc.label || '質問');
        }
      }
    } else if (!isEmail && emailQuestionsCovered) {
      const promptSrc = item ? [item.q, item.prompt].filter(Boolean).join(' ') : '';
      const stopW = new Set(['that','this','with','from','have','will','would','should','could','what','which','where','when','about','your','they','them','their','there','these','those','been','were','does','make','many','more','some','very','much','into','than','then','also','just','like','good','best','think','write','question','reasons','words','please']);
      const pTokens = (promptSrc.toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !stopW.has(w));
      if (pTokens.length >= 3) {
        const uTokens = new Set(tokens.filter(w => w.length >= 4));
        let hits = 0;
        for (const pt of pTokens) {
          for (const ut of uTokens) {
            if (ut === pt || ut.startsWith(pt.slice(0, 4)) || pt.startsWith(ut.slice(0, 4))) { hits++; break; }
          }
          if (hits > 0) break;
        }
        if (hits === 0) emailQuestionsCovered = false;
      }
    }

    // Opinion structure check (First / Second or two distinct reasons)
    const hasOpinionStructure = isEmail
      ? sents.length >= 2
      : (/\bfirst\b/i.test(clean) && /\bsecond\b/i.test(clean)) || (/\bbecause\b/i.test(clean) && sents.length >= 3);

    const hasProperCapsAndPunct = clean.length > 0 && /^[A-Z]/.test(clean) && /[.!?]$/.test(clean) && !/[.!?]\s+[a-z]/.test(clean) && !/(^|[\s"'(])i(?:'m|'ve|'ll|'d)?(?=$|[\s,.!?)"'])/.test(clean);

    const checks = [
      { id: 'word_count', ok: wc.status === 'ok', label: isEmail ? (wc.status === 'ok' ? '本文語数クリア' : '本文語数を調整') : (wc.status === 'ok' ? '語数クリア' : '語数を調整') },
      { id: 'structure', ok: hasOpinionStructure, label: isEmail ? '返信構成（2文以上）' : '論理構成（意見＋First/Second）' },
      { id: 'email_q', ok: emailQuestionsCovered, label: isEmail ? (emailQuestionsCovered ? '2つの質問すべて回答OK' : `回答漏れ注意：${missedQuestions.join('・')}`) : 'お題適合チェック' },
      { id: 'caps_punct', ok: hasProperCapsAndPunct, label: '文頭大文字・一人称I・文末ピリオド' },
      { id: 'zero_traps', ok: traps.trapCount === 0, label: traps.trapCount === 0 ? '10大減点トラップ 0件クリア' : `減点トラップ ${traps.trapCount}件検出` }
    ];

    const passedCount = checks.filter(c => c.ok).length;
    return {
      passedCount,
      totalChecks: checks.length,
      readyForFullScore: passedCount === checks.length,
      wc,
      traps,
      checks,
      paraphraseTips,
      missedQuestions
    };
  }

  // Phase 128 (Z-kai Revision Loop): Compare Before/After writing revision scores & resolved grammar traps
  function compareWritingRevision(prevResult, nextResult) {
    const prev = (prevResult && typeof prevResult === 'object') ? prevResult : {};
    const next = (nextResult && typeof nextResult === 'object') ? nextResult : {};

    const extractScore = (r) => {
      if (typeof r.score === 'number' && Number.isFinite(r.score)) return r.score;
      if (typeof r.total === 'number' && Number.isFinite(r.total)) return r.total;
      if (typeof r.passedCount === 'number' && Number.isFinite(r.passedCount)) return r.passedCount;
      return 0;
    };
    const extractMaxScore = (r) => {
      if (typeof r.maxScore === 'number' && r.maxScore > 0) return r.maxScore;
      if (typeof r.max === 'number' && r.max > 0) return r.max;
      if (typeof r.totalChecks === 'number' && r.totalChecks > 0 && typeof r.score !== 'number' && typeof r.total !== 'number') return r.totalChecks;
      return 16;
    };
    const extractTraps = (r) => {
      if (r.traps && Array.isArray(r.traps.issues)) return r.traps.issues.map(String);
      if (r.checklist && r.checklist.traps && Array.isArray(r.checklist.traps.issues)) return r.checklist.traps.issues.map(String);
      if (Array.isArray(r.issues)) return r.issues.map(String);
      return [];
    };
    const extractChecks = (r) => {
      if (Array.isArray(r.checks)) return r.checks;
      if (r.checklist && Array.isArray(r.checklist.checks)) return r.checklist.checks;
      return [];
    };

    const prevScore = extractScore(prev);
    const nextScore = extractScore(next);
    const maxScore = Math.max(extractMaxScore(prev), extractMaxScore(next));
    const scoreDelta = nextScore - prevScore;

    const prevTraps = extractTraps(prev);
    const nextTraps = extractTraps(next);
    const trapKey = (s) => String(s || '').replace(/「[^」]*」/g, '').trim();
    const prevTrapKeys = new Set(prevTraps.map(trapKey));
    const nextTrapKeys = new Set(nextTraps.map(trapKey));

    const resolvedTraps = prevTraps.filter(t => !nextTrapKeys.has(trapKey(t)));
    const remainingTraps = nextTraps.slice();
    const newTraps = nextTraps.filter(t => !prevTrapKeys.has(trapKey(t)));

    const prevChecks = extractChecks(prev);
    const nextChecks = extractChecks(next);
    const prevCheckMap = {};
    for (const c of prevChecks) {
      if (c && c.id) prevCheckMap[c.id] = !!c.ok;
    }
    const newlyPassedChecks = nextChecks.filter(c => c && c.id && c.ok && prevCheckMap[c.id] === false);
    const remainingChecks = nextChecks.filter(c => c && !c.ok);

    const improved = scoreDelta > 0 || (scoreDelta === 0 && (resolvedTraps.length > 0 || newlyPassedChecks.length > 0));
    const reachedFullScore = nextScore >= maxScore && remainingTraps.length === 0 && remainingChecks.length === 0;
    const deltaSign = scoreDelta >= 0 ? `+${scoreDelta}` : `${scoreDelta}`;
    const scoreLabel = `${prevScore}/${maxScore} → ${nextScore}/${maxScore} (${deltaSign}点)`;

    let summary = '';
    if (reachedFullScore) {
      summary = `🎉 リライト満点達成！${scoreLabel}（解消トラップ ${resolvedTraps.length}件）`;
    } else if (scoreDelta > 0) {
      summary = `✨ リライトでスコアアップ！${scoreLabel}（解消トラップ ${resolvedTraps.length}件／残り課題 ${remainingTraps.length}件）`;
    } else if (scoreDelta < 0) {
      summary = resolvedTraps.length > 0
        ? `📝 点数は下がったけれど、直った所は${resolvedTraps.length}件あります（${scoreLabel}）`
        : `📝 前回より点数が下がりました（${scoreLabel}）。指摘箇所を確認して書き直そう！`;
    } else if (resolvedTraps.length > 0) {
      summary = `👍 減点トラップを${resolvedTraps.length}件解消しました！（${scoreLabel}）`;
    } else if (remainingTraps.length > 0) {
      summary = `📝 まだ${remainingTraps.length}件の減点ポイントが残っています。指摘箇所を直して再提出しよう！`;
    } else {
      summary = `✅ 再提出を確認しました（${scoreLabel}）。さらに語彙の言い換えや構成を磨こう！`;
    }

    const nextActions = [
      ...remainingTraps,
      ...remainingChecks.map(c => c.label).filter(Boolean)
    ];

    return {
      prevScore,
      nextScore,
      maxScore,
      scoreDelta,
      scoreLabel,
      improved,
      reachedFullScore,
      resolvedTraps,
      remainingTraps,
      newTraps,
      newlyPassedChecks,
      remainingChecks,
      nextActions,
      summary
    };
  }


  const ORDER_PROPER_WORDS = new Set([
    'I', "I'm", "I've", "I'll", "I'd",
    'English', 'Japanese', 'French', 'Spanish', 'Chinese', 'Math', 'Science',
    'Japan', 'America', 'American', 'Canada', 'Australia', 'England', 'Britain', 'London', 'Paris',
    'Tokyo', 'Kyoto', 'Osaka', 'Hokkaido', 'Aomori', 'Okinawa', 'Ehime', 'Sapporo', 'Nara', 'New',
    'Ken', 'Yuki', 'Mary', 'Tom', 'Mike', 'Lisa', 'Sato', 'Tanaka', 'Suzuki', 'Emma', 'John', 'Kate', 'Bob', 'Sam', 'Amy', 'Taro', 'Hanako', 'Mika', 'Rina', 'Kenta', 'Emi',
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
    'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
    'Mr', 'Mr.', 'Ms', 'Ms.', 'Mrs', 'Mrs.', 'Dr', 'Dr.', 'Mt', 'Mt.', 'TV', 'PC', 'CD', 'AI', 'Eiken', 'Eco-Club', 'Midori'
  ]);

  function formatOrderChipText(rawChunk) {
    let s = String(rawChunk || '').trim().replace(/[.?!]+$/, '');
    if (!s) return '';
    const m = s.match(/^([A-Za-z][A-Za-z'-.]*)(.*)$/);
    if (m) {
      const first = m[1];
      const rest = m[2];
      if (/^[A-Z]/.test(first) && !ORDER_PROPER_WORDS.has(first) && !ORDER_PROPER_WORDS.has(first.replace(/[.?!]+$/, ''))) {
        s = first.charAt(0).toLowerCase() + first.slice(1) + rest;
      }
    }
    return s;
  }

  function formatOrderSlotText(rawChunk, index, totalPicked, totalChunks, fullAns) {
    let s = formatOrderChipText(rawChunk);
    if (!s) return '';
    if (index === 0) {
      s = s.charAt(0).toUpperCase() + s.slice(1);
    }
    if (totalPicked > 0 && index === totalPicked - 1 && totalChunks > 0 && totalPicked === totalChunks) {
      const pm = String(fullAns || '').trim().match(/([.?!])$/);
      s += pm ? pm[1] : '.';
    }
    return s;
  }

  function formatOrderSentence(chunks, fullAns) {
    const arr = Array.isArray(chunks) ? chunks.filter(c => String(c || '').trim().length > 0) : [];
    if (!arr.length) return '';
    return arr.map((c, i) => formatOrderSlotText(c, i, arr.length, arr.length, fullAns)).join(' ');
  }

  function buildOfflineSpellingCoachIssues(text) {
    const raw = String(text || '');
    const out = [];
    for (const [wrongW, rightW] of COMMON_SPELLING_TRAPS) {
      const re = new RegExp('\\b' + wrongW + '\\b', 'gi');
      let m;
      while ((m = re.exec(raw)) !== null) {
        const rep = /^[A-Z]/.test(m[0]) ? (rightW[0].toUpperCase() + rightW.slice(1)) : rightW;
        out.push({
          id: 'rule_spell_' + wrongW + '_' + m.index,
          category: 'スペル',
          bad: m[0],
          replacement: rep,
          alternatives: [rep],
          reasonJa: 'スペルミス（減点対象）：「' + m[0] + '」→ 正しくは「' + rep + '」です',
          offset: m.index,
          length: m[0].length,
          source: 'eiken3_rule'
        });
        if (!re.global) break;
      }
    }
    return out;
  }

  function hasGrammarErr(a, b) {
    const all = [].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : []);
    return all.some((x) => !/スペル|綴り|語彙|語数|spell|typo/i.test(String(x || '')));
  }

  function classifyWritingIssues741(arr) {
    if (!Array.isArray(arr)) { const n = Number(arr) || 0; return { spell: 0, grammar: n, total: n }; }
    let spell = 0, grammar = 0;
    arr.forEach((x) => {
      const k = String((x && x.category) || '') + ' ' + String((x && x.id) || '');
      if (/スペル|綴り|語彙|spell|typo/i.test(k)) spell++;
      else if (!/語数|構成|内容|逆質問|word_count|second_reason|opinion_claim|reverse_q/i.test(k)) grammar++;
    });
    return { spell, grammar, total: arr.length };
  }

  function buildWritingCriterionBasis747(text, isEmail, issuesOrCount) {
    const s = String(text || '').trim();
    const words = s.match(/[A-Za-z]+(?:[-'][A-Za-z]+)*/g) || [];
    const wcNum = words.length;
    const uniqRatio = wcNum > 0 ? (new Set(words.map((w) => w.toLowerCase())).size / wcNum) : 0;
    const qMarks = (s.match(/\?/g) || []).length;
    const sents = s.split(/[.!?]+/).map((x) => x.trim()).filter(Boolean).length;
    const hasReason = /\b(because|first|second|also|so)\b/i.test(s);
    const hasTwoR = sents >= 3 && ((/\bfirst\b/i.test(s) && /\bsecond\b/i.test(s)) || /\b(second|also|in addition)\b/i.test(s));
    const hasGreet = /\b(thank you|hi|hello|dear)\b/i.test(s);
    const hasOpinion = /\b(i think|i agree|i disagree|i like|i prefer|i want)\b/i.test(s);
    const minW = isEmail ? 15 : 25;
    const maxW = isEmail ? 25 : 35;
    const inRange = wcNum >= minW && wcNum <= maxW;
    const cls = classifyWritingIssues741(issuesOrCount);
    return [
      {
        label: '内容',
        text: isEmail
          ? (qMarks >= 2 ? ('質問への返答と逆質問（' + qMarks + 'つ）が揃っています') : '質問への返答と逆質問を2つ入れよう')
          : (hasOpinion && hasReason && hasTwoR && wcNum >= minW
              ? '自分の立場と理由が明確に書けています'
              : (wcNum < minW
                  ? (hasTwoR
                      ? ('いま' + wcNum + '語（目安' + minW + '〜' + maxW + '語）。語数が足りないため、具体例や理由の補足を足そう')
                      : ('いま' + wcNum + '語（目安' + minW + '〜' + maxW + '語）。語数が足りないため、理由を2つに増やそう'))
                  : (hasTwoR ? '立場（I think...）をはっきり書こう' : '立場（I think...）と理由2つを入れよう')))
      },
      {
        label: '構成',
        text: isEmail
          ? (hasGreet && sents >= 3 ? 'あいさつ→返答→逆質問の流れが自然です' : 'あいさつ・返答・逆質問の順で書こう')
          : (sents >= 3 && hasReason && hasTwoR ? '立場→理由の3文構成で整理されています' : 'First / Second を使って3文でまとめよう')
      },
      {
        label: '語彙',
        text: cls.spell > 0
          ? ('スペルミスが' + cls.spell + '件あります（語彙で減点対象）')
          : (inRange
              ? (wcNum + '語で目安内' + (uniqRatio >= 0.65 ? '・語句の偏りも少なめです' : 'です'))
              : ('スペルミスなし・' + (uniqRatio >= 0.65 ? '語句の偏りも少なめです' : '同じ語句の繰り返しを減らそう')))
      },
      {
        label: '文法',
        text: cls.grammar === 0 ? '文法の誤りは検出されませんでした' : ('文法の修正ポイントが' + cls.grammar + '件あります')
      }
    ];
  }

  function syncWritingRubricDom747(out, text, isEmail, issuesOrCount) {
    if (!out || out.hidden) return;
    const cls = classifyWritingIssues741(issuesOrCount);
    if (typeof out.querySelectorAll === 'function') {
      let sum = 0, chg = false;
      out.querySelectorAll('.p41-rubric-cell').forEach((c) => {
        const sp = c.querySelector && c.querySelector('span');
        const st = c.querySelector && c.querySelector('strong');
        const lbl = sp ? String(sp.textContent || '').trim() : '';
        const m = st && String(st.textContent || '').match(/^(\d+)\s*\/\s*4$/);
        let v = m ? Number(m[1]) : 0;
        if (lbl === '語彙' && cls.spell > 0 && m && (!c.dataset || !c.dataset.p741SpellSynced)) {
          const nv = Math.max(1, Math.min(3, v - Math.min(2, cls.spell)));
          if (nv < v) { v = nv; st.textContent = v + '/4'; chg = true; }
          if (c.dataset) c.dataset.p741SpellSynced = '1';
        }
        if (lbl === '文法' && cls.grammar === 0 && m && v < 4 && (!c.dataset || !c.dataset.p747GrammarSynced)) {
          v = 4;
          st.textContent = '4/4';
          chg = true;
          if (c.dataset) c.dataset.p747GrammarSynced = '1';
        }
        sum += v;
      });
      if (chg && sum > 0) {
        const hs = out.querySelectorAll('strong, div');
        for (let i = 0; i < hs.length; i++) {
          const h = hs[i];
          if (h && /\/\s*16点/.test(String(h.textContent || '')) && (!h.children || !h.children.length)) {
            h.textContent = String(h.textContent).replace(/\d+\s*\/\s*16点/, sum + ' / 16点');
            break;
          }
        }
      }
      // Collapse secondary advice line when primary next step is already shown (avoid 3 competing next steps)
      const hasPrimaryWarn = !!(out.querySelector && out.querySelector('.p309-writing-warn-head'));
      if (hasPrimaryWarn || cls.total > 0) {
        out.querySelectorAll('div').forEach((d) => {
          const t = String((d && d.textContent) || '');
          if (d && t.startsWith('💡 満点アドバイス：') && (!d.children || !d.children.length)) {
            d.hidden = true;
          }
        });
      }
    }
    const old = typeof out.querySelector === 'function' ? out.querySelector('.p717-rubric-basis') : null;
    if (old && typeof old.remove === 'function') old.remove();
    const box = document.createElement('div');
    box.className = 'p717-rubric-basis';
    box.style.cssText = 'margin-top:6px;padding:7px 9px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;font-size:0.74rem;line-height:1.5;color:#334155;';
    buildWritingCriterionBasis747(text, isEmail, issuesOrCount).forEach((b) => {
      const row = document.createElement('div'), strong = document.createElement('strong');
      strong.style.cssText = 'color:#0f172a;margin-right:4px;';
      strong.textContent = b.label + '：';
      row.appendChild(strong);
      row.appendChild(document.createTextNode ? document.createTextNode(b.text) : (() => { const sp = document.createElement('span'); sp.textContent = b.text; return sp; })());
      box.appendChild(row);
    });
    out.appendChild(box);
    if (cls.total === 0 && typeof out.querySelectorAll === 'function') {
      out.querySelectorAll('div').forEach((d) => {
        if (d && d !== box && String(d.textContent || '').includes('公式4観点すべて満点基準クリア')) d.hidden = true;
      });
    }
  }

  const api = {
    cleanEn,
    normalizeForEval,
    checkStrictCase,
    evaluateAnswer,
    evaluateWritingWordCount,
    validateWritingInput,
    evaluateInterviewResponse,
    evaluateWritingGrammarTraps,
    evaluateWritingZkaiChecklist,
    compareWritingRevision,
    formatOrderChipText,
    formatOrderSlotText,
    formatOrderSentence,
    buildOfflineSpellingCoachIssues,
    hasGrammarErr,
    classifyWritingIssues741,
    buildWritingCriterionBasis747,
    syncWritingRubricDom747,
    COMMON_SPELLING_TRAPS,
    PARAPHRASE_SUGGESTIONS
  };
  if (typeof window !== 'undefined') window.EigoFlowGrading = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowGrading = api;
})();
