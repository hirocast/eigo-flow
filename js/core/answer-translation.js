/* Eigo Flow — full-sentence JA translations & reasoning after answering (4-choice & listening) */
(function (global) {
  'use strict';

  var _atData = global.EigoFlowAnswerTranslationData || {};
  var ANSWER_TRANSLATIONS = _atData.ANSWER_TRANSLATIONS || {};
  var LISTENING_QUESTION_TRANSLATIONS = _atData.LISTENING_QUESTION_TRANSLATIONS || {};
  var ANSWER_REASONING_HINTS = _atData.ANSWER_REASONING_HINTS || {};

  function lookupListeningQuestionJa(qEn) {
    var key = String(qEn || '').replace(/\s+/g, ' ').trim();
    if (!key) return '';
    if (Object.prototype.hasOwnProperty.call(LISTENING_QUESTION_TRANSLATIONS, key)) {
      return LISTENING_QUESTION_TRANSLATIONS[key];
    }
    var lower = key.toLowerCase();
    var keys = Object.keys(LISTENING_QUESTION_TRANSLATIONS);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === lower) return LISTENING_QUESTION_TRANSLATIONS[keys[i]];
    }
    return '';
  }

  function stripPromptGuide(text) {
    return String(text || '')
      .replace(/^\s*（\s*）に入る正しい語を1つ選ぼう：\s*/u, '')
      .replace(/^\s*もっとも適切な答えを1つ選ぼう：\s*/u, '')
      .replace(/^\s*日本語の意味になるように語句を並び替えよう：\s*/u, '')
      .replace(/\s*🔊\s*会話を聞く（A→B）\s*/gu, ' ');
  }

  function normalizeQuestionText(text) {
    return stripPromptGuide(text).replace(/\(\s*\)|___+/g, '()').replace(/\s+/g, ' ').trim();
  }

  function extractQuestionText(qBox) {
    if (!qBox) return '';
    if (qBox.children && qBox.children.length > 0) {
      var parts = [];
      for (var i = 0; i < qBox.children.length; i++) {
        var child = qBox.children[i];
        var tag = String(child && child.tagName || '').toUpperCase();
        var cls = String(child && child.className || '');
        if (tag === 'BUTTON' || cls.indexOf('p228-vocab-guide') >= 0 || cls.indexOf('p706-dialogue-audio-btn') >= 0) continue;
        parts.push(String(child && child.textContent || ''));
      }
      var joined = parts.join(' ').trim();
      if (joined) return joined;
    }
    return String(qBox.textContent || '');
  }

  function lookupAnswerTranslation(questionText) {
    var key = normalizeQuestionText(questionText);
    if (Object.prototype.hasOwnProperty.call(ANSWER_TRANSLATIONS, key)) {
      return ANSWER_TRANSLATIONS[key];
    }
    var prefixes = ['【不規則過去分詞】', '【頻出熟語】'];
    for (var i = 0; i < prefixes.length; i++) {
      var pk = prefixes[i] + key;
      if (Object.prototype.hasOwnProperty.call(ANSWER_TRANSLATIONS, pk)) {
        return ANSWER_TRANSLATIONS[pk];
      }
    }
    return '';
  }

  function deriveReasoningPath(questionText, expText, answerText) {
    var q = normalizeQuestionText(questionText);
    var exp = String(expText || '').trim();
    if (!q) return '';
    if (Object.prototype.hasOwnProperty.call(ANSWER_REASONING_HINTS, q)) {
      return ANSWER_REASONING_HINTS[q];
    }
    // Skip if the existing explanation already states a concrete arrow-based reasoning chain
    if (exp.indexOf('→') >= 0 && exp.length >= 24) return '';

    // 0. Meaning-breakdown rules for core idioms & constructions (#543)
    if (/\bIt\s+is\s+[a-z]+\s+\(\)\s+[a-z]+\s+to\b/i.test(q)) {
      return 'It（後ろの to 以下を指す）＋「人（〜にとって）」＋「to＋動詞（〜すること）」の組み立てが手がかり → 「〜にとって」を表す for を選ぶ（形：It is ＋ 形容詞 ＋ for 人 ＋ to 動詞）。';
    }
    if (/\btoo\s+[a-z]+\s+\(\)\s+[a-z]+/i.test(q) || (/\(\)\s+[a-z]+\s+(?:for\s+\w+\s+)?to\b/i.test(q) && /too/i.test(exp + ' ' + String(answerText || '')))) {
      return '「too＋形容詞（〜すぎる）」＋「to＋動詞（…することへ届かない）」の意味のつながりが手がかり → 「〜すぎて…できない」を作る too 〜 to 構文。';
    }
    if (/\(\)\s+[a-z]+\s+that\b/i.test(q) && /\bso\b/i.test(exp + ' ' + String(answerText || ''))) {
      return '「so（とても）＋形容詞」＋「that〜（その結果…）」という原因→結果のつながりが手がかり → so を選ぶ（形：so ＋ 形容詞 ＋ that 文）。';
    }
    if (/\benough\s+\(\)\s+[a-z]+/i.test(q) || /\(\)\s+to\s+[a-z]+/i.test(q) && /enough/i.test(exp)) {
      return '「形容詞＋enough（十分に〜）」＋「to＋動詞（…するだけの）」の意味のつながりが手がかり → 「…するのに十分〜だ」を作る enough to 構文。';
    }

    // 0b. Clear clue -> reasoning -> answer paths for core Grade 5/4 dialogue & gerund items (#551)
    if (/\bweather\b/i.test(q) && /\b(?:sunny|cloudy|rainy|snowy|warm|cool|hot|cold)\b/i.test(q) && /\(\)\s+is\s+the\s+weather/i.test(q)) {
      return 'Bが「晴れ・雨など天気の様子」を答えているのが手がかり → 「どうですか（様子・状態）」を尋ねる How を選ぶ（Where＝場所／Who＝人／Which＝どれ）。';
    }
    if (/\b(?:like|likes|enjoy|enjoys|finish|finished|practice|practices)\s+\(\)/i.test(q)) {
      return '直前の動詞（like / enjoy 等）の後ろに「〜すること」を続けたいのが手がかり → 動詞に -ing をつけた形を選ぶ（原形・s形・to＋-ing は置けない）。';
    }

    // 1. Passive voice with be + () + by / location
    if (/\b(?:is|are|was|were)\s+\(\)/.test(q)) {
      if (/\bby\b/i.test(q)) {
        return 'be動詞の後ろ＋後ろの by 〜（〜によって）が手がかり → 主語は「〜される側」→ 受け身（be＋過去分詞）を選ぶ。';
      }
      if (/受動態|過去分詞/.test(exp)) {
        return 'be動詞の後ろで主語が「〜される側」になる文脈が手がかり → 受け身（be＋過去分詞）を選ぶ。';
      }
    }
    // 2. Participle post-modifier: Noun + () + by ...
    if (/[A-Za-z]+\s+\(\)\s+by\b/.test(q)) {
      return '名詞の直後＋後ろの by 〜 が手がかり → 「〜された」の受け身を表す過去分詞を選ぶ（-ing は「〜している側」）。';
    }
    // 3. Present perfect: have/has + ()
    if (/\b(?:have|has|haven't|hasn't)\s+(?:ever\s+|never\s+|already\s+)?\(\)/i.test(q)) {
      return 'have / has の後ろが手がかり → 現在完了（have / has＋過去分詞）の形を選ぶ。';
    }
    // 4. Fixed frequent idioms -> handled by lookupIdiomChunkCard (#566/#563: memorize as chunk + word breakdown + multiple examples, no forced derivation)
    if (lookupIdiomChunkCard(q, exp)) return '';

    // 5. Comparative / Superlative
    if (/\(\)\s+than\b/i.test(q) || (/\bthan\b/i.test(q) && /比較級/.test(exp))) {
      return validateExplanationAgainstQuestion('後ろの than（〜より）が手がかり → 2つを比べる比較級（-er / more 〜）を選ぶ。', q, answerText);
    }
    if (/\bthe\s+\(\)\b/i.test(q) && /最上級/.test(exp)) {
      var scopeNote = /\b(?:in|of)\b/i.test(q) ? '（＋範囲を表す in / of）' : '';
      return validateExplanationAgainstQuestion('空所の前の the' + scopeNote + 'が手がかり → 3つ以上で一番を表す最上級（-est / most 〜）を選ぶ。', q, answerText);
    }
    // 5b. Question-word + to-infinitive / Indirect question
    if (/\bknow\s+\(\)\s+to\s+[a-z]+/i.test(q)) {
      return validateExplanationAgainstQuestion('know の後ろの「疑問詞＋to＋動詞の原形」が手がかり → 文脈に合う疑問詞（what / how 等）を選ぶ。', q, answerText);
    }
    if ((/\b(?:Do you know|Could you tell me|Can you tell me|I don't know)\s+\(\)/i.test(q) && !/\(\)\s+to\b/i.test(q)) || /間接疑問文/.test(exp)) {
      if (/\bopens\b/i.test(q)) {
        return validateExplanationAgainstQuestion('後ろの opens（開く）が手がかり → 開く時刻を聞いているので what time を選ぶ（補足：間接疑問文）。', q, answerText);
      }
      return validateExplanationAgainstQuestion('Do you know / Could you tell me などの後ろが手がかり → 聞いている内容に合う疑問詞＋「主語＋動詞」の語順を選ぶ（補足：間接疑問文）。', q, answerText);
    }
    // 6. Gerund vs Infinitive trigger verbs (quote actual matched verb from q)
    var mGerund = q.match(/\b(enjoy|enjoys|enjoyed|finish|finished|practice|practiced|stop|stopped|mind)\s+\(\)/i);
    if (mGerund) {
      return validateExplanationAgainstQuestion('直前の動詞（' + mGerund[1] + '）が手がかり → 後ろには動名詞（-ing）をとる。', q, answerText);
    }
    var mInf = q.match(/\b(want|wants|wanted|hope|hopes|decide|decided|plan|planned|need|needs)\s+\(\)/i);
    if (mInf) {
      return validateExplanationAgainstQuestion('直前の動詞（' + mInf[1] + '）が手がかり → 後ろには to＋動詞の原形（不定詞）をとる。', q, answerText);
    }
    // 7. Relative pronouns
    if (/関係代名詞/.test(exp)) {
      var relS = String(answerText || '') + ' ' + exp;
      var isW = /\bwho\b/i.test(relS) || (/人/.test(exp) && !/\bwhich\b/i.test(relS));
      var isC = /\bwhich\b/i.test(relS) && !isW;
      return validateExplanationAgainstQuestion(isW
        ? '前の名詞（先行詞）が「人」なのが手がかり → 人を説明する関係代名詞 who（または that）を使う。'
        : (isC
          ? '前の名詞（先行詞）が「モノ・動物」なのが手がかり → モノを説明する関係代名詞 which（または that）を使う。'
          : '前の名詞（先行詞）を後ろから説明する関係代名詞 that（または省略）を使う。'), q, answerText);
    }
    // 8. Time-marker clues
    var mPast = q.match(/\b(yesterday|last\s+(?:night|week|month|year|Sunday|Monday)|ago)\b/i);
    if (mPast && /過去/.test(exp)) return validateExplanationAgainstQuestion('文中の過去の目印（' + mPast[1] + '）が手がかり → 過去形を選ぶ。', q, answerText);
    var mFut = q.match(/\b(tomorrow|next\s+(?:week|month|year|Sunday))\b/i);
    if (mFut && /未来|will|going to/.test(exp)) {
      var aFut = /\b(?:will|won't|going\s+to|'ll)\b/i.test(String(answerText || ''));
      if (!aFut && /\b(?:if|when|before|after|until)\b/i.test(q) && /現在形/.test(exp)) return '時・条件の節の中なので未来のことでも現在形を選ぶ。';
      if (aFut) return validateExplanationAgainstQuestion('文中の未来の目印（' + mFut[1] + '）が手がかり → 未来を表す形（will / be going to）を選ぶ。', q, answerText);
    }
    // 9. Dialogue response clues
    if (/^A:\s*/.test(q) && /B:\s*/.test(q)) {
      var bPart = q.split(/B:\s*/)[1] || '';
      if (/\bBecause\b/i.test(bPart)) return validateExplanationAgainstQuestion('Bの返答が Because（なぜなら〜）で始まっているのが手がかり → 理由を尋ねる Why を選ぶ。', q, answerText);
      if (/\b(?:times?\s+a|every\s+day|twice|once)\b/i.test(bPart)) return validateExplanationAgainstQuestion('Bの返答が頻度（回数）を答えているのが手がかり → 頻度を尋ねる How often を選ぶ。', q, answerText);
      if (/\b(?:hours?|minutes?|years?|months?|days?|for\s+\d)/i.test(bPart) && /How\s+long|long/i.test(exp)) {
        return validateExplanationAgainstQuestion('Bの返答が期間・長さを答えているのが手がかり → 長さを尋ねる How long を選ぶ。', q, answerText);
      }
      if (/\b(?:Mine|Hers|His|'s)\b/.test(bPart) && /Whose/i.test(exp)) {
        return validateExplanationAgainstQuestion('Bの返答が「だれのものか」を答えているのが手がかり → 所有を尋ねる Whose を選ぶ。', q, answerText);
      }
    }
    return '';
  }

  function validateExplanationAgainstQuestion(hintText, questionText, answerText) {
    var h = String(hintText || '').trim();
    if (!h) return '';
    var q = normalizeQuestionText(questionText || '');
    var combined = (q + ' ' + String(answerText || '')).toLowerCase();
    var qLow = q.toLowerCase();
    // Guard: never emit template hints citing cue words absent from the actual question/answer
    var rules = [
      [/\bthan\b/, /\bthan\b/, false],
      [/未来の目印|tomorrow|soon/, /\b(?:tomorrow|next\s+(?:week|month|year|sunday|monday|tuesday|wednesday|thursday|friday|saturday|summer|winter|spring|fall)|soon)\b/, false],
      [/過去の目印|yesterday/, /\b(?:yesterday|last\s+(?:night|week|month|year|sunday|monday|tuesday|wednesday|thursday|friday|saturday|summer|winter)|ago)\b/, false],
      [/後ろの\s*by/, /\bby\b/, false],
      [/have\s*\/\s*has\s*の後ろ/, /\b(?:have|has|haven't|hasn't)\b/, false],
      [/Because（なぜなら/, /\bbecause\b/, false],
      [/範囲を表す\s*in\s*\/\s*of/, /\b(?:in|of)\b/, false],
      [/空所の前の\s*the/, /\bthe\b/, false],
      [/→\s*will\s*を選ぶ/, /\b(?:will|won't|going\s+to)\b/, true]
    ];
    for (var i = 0; i < rules.length; i++) {
      var hRe = rules[i][0];
      var targetRe = rules[i][1];
      var allowAns = rules[i][2];
      if (hRe.test(h)) {
        var hay = allowAns ? combined : qLow;
        if (!targetRe.test(hay)) return '';
      }
    }
    return h;
  }

  var IDIOM_CHUNK_CARDS = [
    { re: /\blooking?\s+forward\s+(?:to\s*\(\)|\(\)\s*seeing|to\s+\w+ing)/i, chunk: 'look forward to 〜ing（〜するのを楽しみにする）', breakdown: 'look（見る）＋ forward（前へ）＋ to（〜の方へ）＝「前を向いて楽しみに待つ」', examples: ['I am looking forward to seeing you soon.（もうすぐあなたに会えるのを楽しみにしています）', 'We look forward to visiting Kyoto.（京都を訪れるのを楽しみにしています）'] },
    { re: /\binterested\s+\(\)|\b(?:is|are|was|were)\s+(?:very\s+)?\(\)\s+in\b/i, require: /\binterested\b/i, chunk: 'be interested in 〜（〜に興味がある）', breakdown: 'be interested（興味を持っている）＋ in（〜の中に）＝「〜の世界に興味が向いている」', examples: ['My sister is interested in Japanese history.（姉は日本の歴史に興味があります）', 'Are you interested in music?（音楽に興味がありますか？）'] },
    { re: /\bgood\s+\(\)\s*(?:soccer|playing|math|english|swimming|\w+ing)/i, chunk: 'be good at 〜（〜が得意だ）', breakdown: 'be good（上手である）＋ at（〜という分野で）＝「〜が得意」', examples: ['She is good at playing the violin.（彼女はバイオリンを弾くのが得意です）', 'Ken is good at soccer.（ケンはサッカーが得意です）'] },
    { re: /\bproud\s+\(\)/i, chunk: 'be proud of 〜（〜を誇りに思う）', breakdown: 'be proud（誇らしく思う）＋ of（〜について）＝「〜を誇りに思う」', examples: ['We are proud of our hometown.（私たちは故郷を誇りに思っています）', 'She is proud of her basketball team.（彼女はバスケ部を誇りに思っています）'] },
    { re: /\bsurprised\s+\(\)/i, chunk: 'be surprised at 〜（〜に驚く）', breakdown: 'be surprised（驚かされた）＋ at（〜を見て・聞いて）＝「〜に驚く」', examples: ['Everyone was surprised at his high score.（みんな彼の高い点数に驚きました）', 'We were surprised at the big news.（私たちはその大きな知らせに驚きました）'] },
    { re: /\b(?:famous|known)\s+\(\)/i, chunk: 'be famous for 〜（〜で有名だ）', breakdown: 'be famous（有名である）＋ for（〜の理由で）＝「〜があることで有名」', examples: ['Kyoto is famous for its old temples.（京都は古いお寺で有名です）', 'Hokkaido is famous for delicious ramen.（北海道はおいしいラーメンで有名です）'] },
    { re: /\bfull\s+\(\)|\b\(\)\s+of\s+old\s+photographs/i, require: /\bfull\b/i, chunk: 'be full of 〜（〜でいっぱいだ）', breakdown: 'be full（いっぱいである）＋ of（〜で）＝「〜で満ちている」', examples: ['The park was full of people.（公園は人々でいっぱいでした）', 'This box is full of old photos.（この箱は古い写真でいっぱいです）'] },
    { re: /\bmade\s+\(\)\s*(?:wood|milk|paper|plastic|glass)/i, chunk: 'be made of / from 〜（〜で作られている）', breakdown: 'be made（作られている）＋ of（見た目で分かる材料）／ from（姿が変わる原料）', examples: ['This desk is made of wood.（この机は木でできています）', 'Cheese is made from milk.（チーズは牛乳から作られます）'] },
    { re: /\btakes?\s+(?:good\s+)?care\s+\(\)|\b\(\)\s+care\s+of\b/i, chunk: 'take care of 〜（〜の世話をする・大切にする）', breakdown: 'take（とる）＋ care（気配り）＋ of（〜の）＝「〜の世話をする」', examples: ['She takes care of her little brother.（彼女は弟の世話をしています）', 'We should take care of our planet.（私たちは地球を大切にすべきです）'] },
    { re: /\bget\s+ready\s+\(\)/i, chunk: 'get ready for 〜（〜の準備をする）', breakdown: 'get ready（準備できた状態になる）＋ for（〜に向けて）＝「〜の準備をする」', examples: ["Let's get ready for the English test!（英語のテストの準備をしよう！）", 'I got ready for school early.（早く学校の準備をしました）'] },
    { re: /\bdifferent\s+\(\)/i, chunk: 'be different from 〜（〜と違う）', breakdown: 'be different（違っている）＋ from（〜から離れて）＝「〜とは違う」', examples: ['My answer was different from yours.（私の答えはあなたのと違いました）', 'Japanese schools are different from American ones.（日本の学校はアメリカのと違います）'] },
    { re: /\(\)\s+of\s+(?:coffee|taking|tea)/i, require: /\binstead\b/i, chunk: 'instead of 〜（〜の代わりに）', breakdown: 'instead（代わりに）＋ of（〜の）＝「〜の代わりに」', examples: ['I drank tea instead of coffee.（コーヒーの代わりにお茶を飲みました）', "Let's walk instead of taking a taxi.（タクシーに乗る代わりに歩きましょう）"] },
    { re: /\bin\s+\(\)\s+of\s+the\b/i, require: /\bfront\b/i, chunk: 'in front of 〜（〜の前に）', breakdown: 'in（〜に）＋ front（正面）＋ of（〜の）＝「〜の正面に」', examples: ['There is a big tree in front of the library.（図書館の前に大きな木があります）', 'Meet me in front of the station.（駅の前で会いましょう）'] },
    { re: /\bafraid\s+\(\)/i, chunk: 'be afraid of 〜（〜を恐れる・怖がる）', breakdown: 'be afraid（怖がっている）＋ of（〜が）＝「〜を怖がる」', examples: ["Don't be afraid of making mistakes!（間違いを恐れないで！）", 'He is afraid of big dogs.（彼は大きな犬を怖がっています）'] },
    { re: /\bused\s+\(\)\s*(?:play|be|live|go)|\b\(\)\s+to\s+be\s+a\b/i, require: /\bused\b/i, chunk: 'used to ＋ 動詞の原形（以前はよく〜した）', breakdown: 'used（昔していた）＋ to 動詞 ＝「今は違うが以前は〜だった」', examples: ['I used to play baseball when I was a child.（子供のころ、よく野球をしていました）', 'My grandfather used to be a math teacher.（祖父は以前、数学の先生でした）'] },
    { re: /\btook\s+part\s+\(\)|\btake\s+part\s+\(\)/i, chunk: 'take part in 〜（〜に参加する）', breakdown: 'take（とる）＋ part（役割）＋ in（〜の中で）＝「〜に参加する」', examples: ['She took part in the speech contest.（彼女はスピーチコンテストに参加しました）', 'Many students took part in the festival.（多くの生徒がお祭りに参加しました）'] },
    { re: /\bwait(?:ing|ed|s)?\s+(?:for\b|\(\))/i, chunk: 'wait for 〜（〜を待つ）', breakdown: 'wait（待つ）＋ for（〜を求めて）＝「〜が来るのを待つ」', examples: ['Please wait for me at the station.（駅で私を待っていてください）', 'She is waiting for the bus.（彼女はバスを待っています）'] },
    { re: /\bwhat\s+time\b[\s\S]*\bleave\s+home\b|\bleave\s+home\b/i, chunk: 'What time do / does 〜 leave home?（何時に家を出ますか？）', breakdown: 'What time（何時に）＋ leave（出発する・出る）＋ home（家）＝「何時に家を出る？」', examples: ['What time do you leave home every morning?（毎朝何時に家を出ますか？）', 'Yuta leaves home at seven thirty.（ユウタは7時半に家を出ます）'] },
    { re: /\blisten(?:ing|ed|s)?\s+(?:to\b|\(\))/i, chunk: 'listen to 〜（〜を聴く）', breakdown: 'listen（耳を傾ける）＋ to（〜の方へ）＝「〜に耳を傾けて聴く」', examples: ['I listen to music every night.（毎晩音楽を聴きます）', 'Please listen to your teacher.（先生の話を聴いてください）'] },
    { re: /\blook(?:ing|ed|s)?\s+for\b/i, chunk: 'look for 〜（〜を探す）', breakdown: 'look（見る）＋ for（〜を求めて）＝「〜を求めて見回す → 探す」', examples: ['I am looking for my keys.（鍵を探しています）', 'What are you looking for?（何を探しているのですか？）'] },
    { re: /\b(?:get|gets|got|getting)\s+(?:\(\)|up\b)/i, require: /\b(?:get|gets|got|getting)\s+up\b|起きる/i, chunk: 'get up（起きる）', breakdown: 'get（状態になる）＋ up（体を上へ起こす）＝「ベッドから起きる」', examples: ['I usually get up at six thirty.（私はふだん6時半に起きます）', 'She got up early this morning.（彼女は今朝早く起きました）'] },
    { re: /\bso\b[\s\S]*\b(?:that\b|\(\))|(?:^|\s)\(\)\s+\w+\s+that\b/i, require: /\bso\b[\s\S]*\bthat\b|とても〜なので/i, chunk: 'so ＋ 形容詞/副詞 ＋ that 〜（とても〜なので…）', breakdown: 'so（とても〜）＋ that（その結果…）＝「原因→結果」を一息でつなぐ形', examples: ['He was so tired that he went to bed early.（彼はとても疲れていたので早く寝ました）', 'This box is so heavy that I cannot carry it.（この箱はとても重いので運べません）'] },
    { re: /\bhow\s+(?:to\b|\(\))|(?:^|\s)\(\)\s+to\s+(?:use|make|cook|play|swim|get|read|write|solve|speak)\b/i, require: /\bhow\s+to\b|〜のしかた|〜する方法/i, chunk: 'how to ＋ 動詞の原形（〜のしかた・〜する方法）', breakdown: 'how（どうやって）＋ to 動詞（〜すること）＝「どうやって〜するか → 〜のしかた」', examples: ['Do you know how to use this camera?（このカメラの使い方を知っていますか？）', 'She taught me how to make curry.（彼女はカレーの作り方を教えてくれました）'] },
    { re: /\bhow\s+(?:\(\)|many\b)/i, require: /\bhow\s+many\b|いくつ|何人/i, chunk: 'How many ＋ 複数名詞（いくつ・何人）', breakdown: 'How（どれくらい）＋ many（たくさんの）＝「どれくらいたくさん → いくつ」', examples: ['How many books do you have?（本を何冊持っていますか？）', 'How many students are there in your class?（クラスに生徒は何人いますか？）'] }
  ];

  function lookupIdiomChunkCard(questionText, expText) {
    var q = normalizeQuestionText(questionText);
    var combined = q + ' ' + String(expText || '');
    if (!q && !expText) return null;
    for (var i = 0; i < IDIOM_CHUNK_CARDS.length; i++) {
      var card = IDIOM_CHUNK_CARDS[i];
      if (!card.re.test(q)) continue;
      if (card.require && !card.require.test(combined)) continue;
      return card;
    }
    if (/looking forward to|wait for|leave home/i.test(combined)) {
      for (var j = 0; j < IDIOM_CHUNK_CARDS.length; j++) {
        if (IDIOM_CHUNK_CARDS[j].re.test(combined)) return IDIOM_CHUNK_CARDS[j];
      }
    }
    return null;
  }

  function lookupAnswerReasoning(questionText, expText, answerText) {
    return deriveReasoningPath(questionText, expText, answerText);
  }

  // Insert translation right after plain explanation div (heading -> time -> exp -> translation -> reasoning).
  function findExplainLine(box) {
    var kids = box.children || [];
    for (var i = 1; i < kids.length; i++) {
      var el = kids[i];
      if (String(el.tagName || '').toUpperCase() !== 'DIV') continue;
      if (String(el.className || '').indexOf('p268-explain-body') >= 0) return el;
    }
    for (var j = 1; j < kids.length; j++) {
      var el2 = kids[j];
      if (String(el2.tagName || '').toUpperCase() !== 'DIV') continue;
      if (el2.className) continue;
      if (el2.getAttribute && el2.getAttribute('style')) continue;
      return el2;
    }
    return null;
  }

  function applyAnswerTranslation(doc) {
    if (!doc) return false;
    var box = doc.getElementById('ekExplainBox');
    if (!box || box.hidden) return false;
    if (box.querySelector && box.querySelector('.answer-translation-line')) return false;
    var qBox = doc.querySelector ? doc.querySelector('#ekPlayBody .ek-q-box') : null;
    if (!qBox) return false;
    var ja = lookupAnswerTranslation(extractQuestionText(qBox));
    if (!ja) return false;
    var explain = findExplainLine(box);
    if (explain) {
      var normJa = function (s) { return String(s || '').replace(/[\s「」『』（）()、。？！?!]/g, ''); };
      var normExp = normJa(explain.textContent);
      var normTrans = normJa(ja);
      if (normTrans.length >= 6 && normExp.indexOf(normTrans) !== -1) return false;
    }
    var line = doc.createElement('div');
    line.className = 'answer-translation-line';
    line.style.cssText = 'margin-top:4px;font-size:0.85rem;color:#334155;';
    line.textContent = '🇯🇵 ' + ja;
    var heading579 = box.querySelector ? box.querySelector('.p268-result-heading') : null;
    if (heading579 && heading579.parentNode === box && heading579.nextSibling) {
      box.insertBefore(line, heading579.nextSibling);
    } else if (heading579 && heading579.parentNode === box) {
      box.appendChild(line);
    } else if (explain && explain.parentNode === box && explain.nextSibling) {
      box.insertBefore(line, explain.nextSibling);
    } else if (explain && explain.parentNode === box) {
      box.appendChild(line);
    } else {
      var more = box.querySelector ? box.querySelector('.p141-explain-more') : null;
      if (more) box.insertBefore(line, more);
      else box.appendChild(line);
    }
    return true;
  }

  function applyAnswerReasoning(doc) {
    if (!doc) return false;
    var box = doc.getElementById('ekExplainBox');
    if (!box || box.hidden) return false;
    if (box.querySelector && (box.querySelector('.answer-reasoning-line') || box.querySelector('.answer-idiom-card'))) return false;
    var qBox = doc.querySelector ? doc.querySelector('#ekPlayBody .ek-q-box') : null;
    if (!qBox) return false;
    var qText = extractQuestionText(qBox);
    var explain = findExplainLine(box);
    var expText = explain ? String(explain.textContent || '') : '';
    var trLine = box.querySelector ? box.querySelector('.answer-translation-line') : null;
    var anchor = explain || trLine;

    function insertAfterAnchor(node) {
      if (anchor && anchor.parentNode === box && anchor.nextSibling) {
        box.insertBefore(node, anchor.nextSibling);
      } else if (anchor && anchor.parentNode === box) {
        box.appendChild(node);
      } else {
        var cmp = box.querySelector ? box.querySelector('.ek-compare-card, .p141-explain-more') : null;
        if (cmp) box.insertBefore(node, cmp);
        else box.appendChild(node);
      }
    }

    // #566 & #563: Fixed idioms & set expressions -> memorize as chunk + breakdown + multiple examples (no forced derivation)
    var idiomCard = lookupIdiomChunkCard(qText, expText);
    if (idiomCard) {
      var card = doc.createElement('div');
      card.className = 'answer-idiom-card';
      card.style.cssText = 'margin-top:6px;padding:7px 10px;border-radius:8px;background:rgba(15,118,110,0.07);border-left:3px solid #0f766e;font-size:0.83rem;line-height:1.55;';
      var titleEl = doc.createElement('div');
      titleEl.style.cssText = 'font-weight:800;color:#0f766e;margin-bottom:2px;';
      titleEl.textContent = '📌 形ごと覚える表現：' + idiomCard.chunk;
      card.appendChild(titleEl);
      var bdEl = doc.createElement('div');
      bdEl.style.cssText = 'color:#334155;margin-bottom:4px;';
      bdEl.textContent = '成り立ち：' + idiomCard.breakdown;
      card.appendChild(bdEl);
      if (idiomCard.examples && idiomCard.examples.length) {
        for (var ei = 0; ei < idiomCard.examples.length; ei++) {
          var exEl = doc.createElement('div');
          exEl.style.cssText = 'font-size:0.81rem;color:#475569;padding-left:6px;';
          exEl.textContent = '・例文' + (ei + 1) + '：' + idiomCard.examples[ei];
          card.appendChild(exEl);
        }
      }
      insertAfterAnchor(card);
      return true;
    }

    if (expText.indexOf('手がかり') !== -1 && expText.indexOf('→') !== -1) return false;
    var headEl = box.querySelector ? box.querySelector('.p268-result-heading') : null;
    var headM = headEl ? String(headEl.textContent || '').match(/「([^」]+)」/) : null;
    var hint = deriveReasoningPath(qText, expText, headM ? headM[1] : '');
    if (!hint) return false;
    var line = doc.createElement('div');
    line.className = 'answer-reasoning-line';
    line.style.cssText = 'margin-top:4px;padding:6px 9px;border-radius:8px;background:rgba(20,99,87,0.07);border-left:3px solid #146357;font-size:0.83rem;line-height:1.5;';
    line.textContent = '🧭 考え方の道筋：' + hint;
    insertAfterAnchor(line);
    return true;
  }

  function install() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (document.documentElement.dataset.answerTranslation === '1') return;
    document.documentElement.dataset.answerTranslation = '1';
    var applying = false;
    function apply() {
      if (applying) return;
      applying = true;
      try {
        applyAnswerTranslation(document);
        applyAnswerReasoning(document);
      } finally { applying = false; }
    }
    if (typeof MutationObserver !== 'undefined' && document.body) {
      new MutationObserver(apply).observe(document.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']
      });
    }
    apply();
  }

  var api = {
    ANSWER_TRANSLATIONS: ANSWER_TRANSLATIONS,
    ANSWER_REASONING_HINTS: ANSWER_REASONING_HINTS,
    IDIOM_CHUNK_CARDS: IDIOM_CHUNK_CARDS,
    LISTENING_QUESTION_TRANSLATIONS: LISTENING_QUESTION_TRANSLATIONS,
    normalizeQuestionText: normalizeQuestionText,
    extractQuestionText: extractQuestionText,
    lookupAnswerTranslation: lookupAnswerTranslation,
    lookupIdiomChunkCard: lookupIdiomChunkCard,
    lookupAnswerReasoning: lookupAnswerReasoning,
    deriveReasoningPath: deriveReasoningPath,
    validateExplanationAgainstQuestion: validateExplanationAgainstQuestion,
    lookupListeningQuestionJa: lookupListeningQuestionJa,
    applyAnswerTranslation: applyAnswerTranslation,
    applyAnswerReasoning: applyAnswerReasoning
  };
  global.EigoFlowAnswerTranslation = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', install);
    } else {
      install();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
