/* Eigo Flow: Writing Coach pure declarative rule & message data (split from js/writing-coach.js) */
(function (global) {
  'use strict';

  const SIMPLE_REGEX_RULES = [
    {
      idPrefix: 'rule_travel_to_',
      scope: 'all',
      pattern: '\\btravel\\s+(foreign|many|other|different|new|beautiful|famous|some|Japan|America|Tokyo|Kyoto)\\b',
      flags: 'gi',
      category: '前置詞抜け',
      badGroup: 0,
      replacement: 'travel to $1',
      alternatives: ['travel to $1'],
      reasonJa: '「〜へ旅行する」は travel to 〜（前置詞 to が必要）'
    },
    {
      idPrefix: 'rule_go_to_',
      scope: 'all',
      pattern: '\\bgo\\s+(school|the\\s+park|the\\s+library|the\\s+station|Japan|America|Tokyo|Kyoto)\\b',
      flags: 'gi',
      category: '前置詞抜け',
      badGroup: 0,
      replacement: 'go to $1',
      alternatives: ['go to $1'],
      reasonJa: '「〜へ行く」は go to 〜（前置詞 to が必要）'
    },
    {
      idPrefix: 'rule_listen_to_',
      scope: 'all',
      pattern: '\\blisten\\s+(music|the\\s+radio|songs?|English)\\b',
      flags: 'gi',
      category: '前置詞抜け',
      badGroup: 0,
      replacement: 'listen to $1',
      alternatives: ['listen to $1'],
      reasonJa: '「〜を聞く」は listen to 〜（前置詞 to が必要）'
    },
    {
      idPrefix: 'rule_modal_to_',
      scope: 'all',
      pattern: '\\b(can|will|must|should|could|would)\\s+to\\s+([a-z]{2,})\\b',
      flags: 'gi',
      category: '助動詞の後ろ（基本文法）',
      badGroup: 0,
      replacement: '$1 $2',
      alternatives: ['$1 $2'],
      reasonJa: '助動詞（$1）の後ろに to は不要です。「$1 + 動詞の原形」にしよう'
    },
    {
      idPrefix: 'rule_be_i_',
      scope: 'all',
      pattern: '\\bI\\s+(is|are)\\b',
      flags: 'g',
      category: 'be動詞の一致（基本文法）',
      badGroup: 0,
      replacement: 'I am',
      alternatives: ['I am'],
      reasonJa: '主語が I のときのbe動詞は am を使います（I am 〜）'
    },
    {
      idPrefix: 'rule_be_3sg_',
      scope: 'all',
      pattern: '\\b(he|she|it)\\s+are\\b',
      flags: 'gi',
      category: 'be動詞の一致（基本文法）',
      badGroup: 0,
      replacement: '$1 is',
      alternatives: ['$1 is'],
      reasonJa: '主語が $1（単数）のときのbe動詞は is を使います'
    },
    {
      idPrefix: 'rule_be_plural_',
      scope: 'all',
      pattern: '\\b(we|they|you)\\s+is\\b',
      flags: 'gi',
      category: 'be動詞の一致（基本文法）',
      badGroup: 0,
      replacement: '$1 are',
      alternatives: ['$1 are'],
      reasonJa: '主語が $1 のときのbe動詞は are を使います'
    },
    {
      idPrefix: 'rule_to_ing_',
      scope: 'all',
      pattern: '\\b(want|like|hope|need|plan|try|decide)\\s+to\\s+(go|play|study|visit|eat|watch|read|speak|talk|walk|cook|help|learn|travel|meet|buy|see|enjoy)ing\\b',
      flags: 'gi',
      category: '不定詞（基本文法）',
      badGroup: 0,
      replacement: '$1 to $2',
      alternatives: ['$1 to $2'],
      reasonJa: '「$1 to + 動詞の原形」の形にします（to の後ろに -ing はつけません）'
    },
    {
      idPrefix: 'rule_verb_to_',
      scope: 'all',
      pattern: '\\b(like|love|want|hope)\\s+(travel|play|study|read|eat|go|visit|see|watch|swim|cook|sing|dance|write|learn|help|make|use|live|work)\\b',
      flags: 'gi',
      category: '不定詞（基本文法）',
      badGroup: 0,
      replacement: '$1 to $2L',
      alternatives: ['$1 to $2L'],
      reasonJa: 'like / love / want / hope の後ろに動詞を置くときは「to + 動詞の原形」にします（例: like to travel）'
    },
    {
      idPrefix: 'rule_comma_space_',
      scope: 'all',
      pattern: ',([A-Za-z])',
      flags: 'g',
      category: '句読点・スペース',
      badGroup: 0,
      replacement: ', $1',
      alternatives: [', $1'],
      reasonJa: 'カンマの後ろには半角スペースを1つ入れよう'
    },
    {
      idPrefix: 'rule_lower_i_',
      scope: 'all',
      pattern: "(^|[\\s\"'(])(i)(?=$|[\\s,.!?)\"']|'(?:m|ve|ll|d))",
      flags: 'g',
      category: '大文字・小文字',
      badGroup: 2,
      offsetAfterGroup: 1,
      lengthFixed: 1,
      replacement: 'I',
      alternatives: ['I'],
      reasonJa: '一人称の I は文の途中でも必ず大文字にします'
    },
    {
      idPrefix: 'rule_email_extra_salutation_',
      scope: 'email',
      pattern: '(?:^|\\n)\\s*(Dear\\s+[A-Za-z]+,?|Best\\s+wishes,?|Sincerely,?|Yours\\s+truly,?)',
      flags: 'gi',
      category: 'Eメール不要署名',
      badGroup: 1,
      offsetInMatchOfGroup: 1,
      replacement: '',
      alternatives: [],
      reasonJa: '英検3級Eメールの解答欄には挨拶・結び（Hi / Best wishes）が最初から印刷されているため、本文に書くと15〜25語の語数枠を浪費してしまいます'
    },
    {
      idPrefix: 'rule_opinion_dup_word_',
      scope: 'opinion',
      pattern: '\\b([A-Za-z]+)\\s+\\1\\b',
      flags: 'gi',
      category: '重複・水増し表現',
      badGroup: 0,
      replacement: '$1',
      alternatives: ['$1'],
      reasonJa: '同じ単語「$1」が連続しています。語数稼ぎとみなされたり減点対象になるため1つにしよう'
    }
  ];

  const RULE_MESSAGES = {
    feelThingsCat: '語彙・自然さ',
    feelThingsJa: '「いろいろなことを体験する」は feel より experience（または learn）が自然です',
    threeSgDontCat: '三単現（基本文法）',
    threeSgDontJa: "主語が $1（三人称単数）のときは don't ではなく doesn't（does not）を使います",
    becauseFragCat: '主語＋動詞（文の形）',
    becauseFragJa: '「because + 形容詞」だけでは文になりません。主語とbe動詞（it is など）を補って完全な文にしよう',
    sentBecauseCat: '構成・つなぎ表現',
    sentBecauseJa: '英検3級では Because で単独の文を始めず、「First, / Second,」にすると構成点が満点になります',
    sentAndCat: '構成・つなぎ表現',
    sentAndJa: '文頭の「And,」を「Second,」や「Also,」に変えると英検3級の構成点がアップします',
    sentCapCat: '大文字・小文字',
    sentCapJa: '文の最初の文字は大文字にします',
    emailShortCat: 'Eメール 語数（15〜25語）',
    emailShortBad: '$1語（目安15〜25語より不足）',
    emailShortJa: '英検3級Eメールは15〜25語が目安です（あと$1語ほど足そう）。2つの質問文と短い感想を入れるとちょうど15〜25語になります',
    emailLongBad: '$1語（目安15〜25語より長すぎ）',
    emailLongJa: '目安の15〜25語より大幅に長くなっています。文が長いほど文法ミスの減点リスクが上がるため、25語以内にスッキリまとめよう',
    emailRevQCat: 'Eメール逆質問（2024新形式）',
    emailRevQ0Bad: '質問文（?）が0個',
    emailRevQ1Bad: '質問文（?）が1個のみ',
    emailRevQ0Ja: '2024新形式Eメールでは下線部について2つの質問（?）が必要です。How long 〜? / When 〜? / What kind of 〜? などを2文入れよう',
    emailRevQ1Ja: '質問文（?）が1つだけです。下線部についてもう1つ具体的な質問（When 〜? / Who 〜 with? 等）を足そう',
    opinionWordCat: '意見論述 語数（25〜35語）',
    opinionShortBad: '$1語（目安25〜35語より不足）',
    opinionShortJa: '英検3級の意見論述は25〜35語が目安です（あと$1語ほど足そう）。理由を2文に分けて具体例を1つ足すと安定して満点になります',
    opinionLongBad: '$1語（目安25〜35語より長すぎ）',
    opinionLongJa: '目安の25〜35語より大幅に長くなっています。文が長いほど文法・スペルミスの減点リスクが上がるため、35語前後にスッキリまとめよう',
    opinionClaimCat: '意見論述 主張（構成）',
    opinionClaimBad: '自分の意見（主張）が不明確',
    opinionClaimJa: '最初に自分の立場をはっきり書こう（例：I think (that) 〜. / I do not think (that) 〜. / I like 〜 better.）',
    opinionReasonsCat: '意見論述 理由2つ（構成）',
    opinionTwoReasonsBad: '理由の目印（First, / Second,）が不足',
    opinionTwoReasonsJa: '英検3級の意見論述は理由を2つ書くのが鉄則です。「First, 〜. Second, 〜.」を使うと構成点が満点になります',
    opinionSecondReasonBad: '2つ目の理由（Second,）が不足',
    opinionSecondReasonJa: '1つ目の理由は書けています！もう1つ「Second, 〜.」で別の理由を足すと内容・構成ともに満点になります',
    opinionIntensifierCat: '重複・水増し表現',
    opinionIntensifierBad: 'very / really の使いすぎ（$1回）',
    opinionIntensifierJa: 'very や really を3回以上繰り返すと語彙点が伸びにくくなります。important / useful / fun / exciting など具体的な形容詞に変えよう'
  };

  const payload = { SIMPLE_REGEX_RULES, RULE_MESSAGES };
  global.EigoFlowWritingCoachData = payload;
  if (typeof window !== 'undefined') window.EigoFlowWritingCoachData = payload;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
