/* Eigo Flow — Adaptive Placement Diagnostic Engine (Phase 89 + Phase 120 K1 Easy 100-Point Start)
 * 12-question adaptive placement test directly drawing from the main Eiken curriculum banks
 * with unit-slot & 4-skill stratification (Grammar, Vocab, Reading, Conversation),
 * recent-ID rotation, Kumon-style "Easy 100-Point Start" unit optimizer, and automatic weak-list integration.
 */
(function () {
  'use strict';

  const SKILL_LABELS = {
    grammar: '文法',
    vocab: '語彙・熟語',
    reading: '読解',
    conversation: '会話'
  };

  const GRADE_ORDER = ['5', '4', '3', '2p'];
  const GRADE_TO_LEVEL = { '5': 0, '4': 1, '3': 2, '2p': 3 };

  // Phase 120 (K1): Ordered Kumon unit ladder per grade for "Easy 100-Point Start" calculation
  const KUMON_UNIT_LADDER = {
    '5': [
      { id: 'k5_1', title: 'Unit 5-1 be動詞（I am / You are / He is）' },
      { id: 'k5_2', title: 'Unit 5-2 一般動詞の基本（I play / Do you ...?）' },
      { id: 'k5_3', title: 'Unit 5-3 三単現の s（He plays / Does she ...?）' },
      { id: 'k5_4', title: 'Unit 5-4 助動詞 can と命令文' },
      { id: 'k5_5', title: 'Unit 5-5 現在進行形（be + -ing）' },
      { id: 'k5_6', title: 'Unit 5-6 疑問詞（What / Who / Where / When / How many）' },
      { id: 'k5_7', title: 'Unit 5-7 代名詞・複数形・場所の前置詞' },
      { id: 'k5_8', title: 'Unit 5-8 日常会話・基礎語彙まとめ' }
    ],
    '4': [
      { id: 'k4_1', title: 'Unit 4-1 一般動詞の過去形（規則・不規則）' },
      { id: 'k4_2', title: 'Unit 4-2 未来表現（will / be going to）' },
      { id: 'k4_3', title: 'Unit 4-3 不定詞（to + 動詞の原形）と動名詞' },
      { id: 'k4_4', title: 'Unit 4-4 比較級・最上級・as...as' },
      { id: 'k4_5', title: 'Unit 4-5 There is / are と助動詞 must / should' },
      { id: 'k4_6', title: 'Unit 4-6 接続詞（when / because / if / that）' },
      { id: 'k4_7', title: 'Unit 4-7 重要熟語・会話表現' },
      { id: 'k4_8', title: 'Unit 4-8 長文読解（メール・掲示・物語）' }
    ],
    '3': [
      { id: 'k3_1', title: 'Unit 3-1 受動態（be + 過去分詞）' },
      { id: 'k3_2', title: 'Unit 3-2 現在完了（継続 for / since）' },
      { id: 'k3_3', title: 'Unit 3-3 現在完了（経験・完了 ever / already / yet）' },
      { id: 'k3_4', title: 'Unit 3-4 関係代名詞（who / which / that）' },
      { id: 'k3_5', title: 'Unit 3-5 分詞の後置修飾（-ing / 過去分詞）' },
      { id: 'k3_6', title: 'Unit 3-6 間接疑問文とSVOC（make / tell）' },
      { id: 'k3_7', title: 'Unit 3-7 頻出熟語・会話表現まとめ' },
      { id: 'k3_8', title: 'Unit 3-8 英検3級長文・英作文仕上げ' }
    ]
  };

  // Phase 120 (K1): Map diagnostic unitSlots to exact Kumon unit index (0..7)
  const KUMON_START_UNIT_MAP = {
    g5_s3: 2, '5_basic_v': 2, g5_wh: 5, '5_wh': 5, g5_adj: 6, g5_verb: 1, '5_vocab': 6, g5_conv: 7, '5_conv': 7, g5_read: 7, '5_read': 7,
    g4_past: 0, '4_past': 0, g4_comp: 3, '4_comp': 3, g4_idiom: 6, '4_idiom': 6, g4_inf: 2, '4_inf_ger': 2, g4_conv: 6, '4_conv': 6, g4_read: 7, '4_read': 7,
    g3_passive: 0, '3_passive': 0, g3_perf: 1, '3_perf': 1, g3_rel: 3, '3_rel': 3, g3_idiom: 6, '3_idiom': 6, g3_conv: 6, '3_conv': 6, g3_read: 7, '3_read': 7
  };

  // Fallback & short-reading curated pool (24 questions: 6 per grade)
  const QUESTIONS = [
    // ==================== GRADE 5 (level 0, 6 questions) ====================
    {
      id: 'pd_5_g1', grade: '5', level: 0, skill: 'grammar', unitSlot: 'g5_s3',
      q: 'Ken (   ) soccer after school every day.',
      opts: ['play', 'plays', 'playing', 'is play'],
      ans: 1,
      explain: '主語が Ken（三人称単数）で毎日の習慣なので、動詞に -s をつけて plays にします。'
    },
    {
      id: 'pd_5_g2', grade: '5', level: 0, skill: 'grammar', unitSlot: 'g5_wh',
      q: '(   ) is your birthday? — It is in May.',
      opts: ['Where', 'Who', 'When', 'What'],
      ans: 2,
      explain: '「5月です」と時期を答えているので、いつをたずねる When を使います。'
    },
    {
      id: 'pd_5_v1', grade: '5', level: 0, skill: 'vocab', unitSlot: 'g5_adj',
      q: 'I am very (   ). Can I have some water?',
      opts: ['thirsty', 'heavy', 'tall', 'early'],
      ans: 0,
      explain: '水がほしいので「のどがかわいた（thirsty）」が正解です。'
    },
    {
      id: 'pd_5_v2', grade: '5', level: 0, skill: 'vocab', unitSlot: 'g5_verb',
      q: 'My father (   ) dinner for our family on Sundays.',
      opts: ['drinks', 'cooks', 'rides', 'listens'],
      ans: 1,
      explain: '夕食を「作る・料理する」は cooks dinner です。'
    },
    {
      id: 'pd_5_c1', grade: '5', level: 0, skill: 'conversation', unitSlot: 'g5_conv',
      q: 'A: How many books do you have?  B: (   )',
      opts: ['I have three.', 'Yes, I do.', 'At seven.', 'In the park.'],
      ans: 0,
      explain: 'How many ...?（いくつ？）には数を表す I have three. で答えます。'
    },
    {
      id: 'pd_5_r1', grade: '5', level: 0, skill: 'reading', unitSlot: 'g5_read',
      q: '【メモ】Library Hours: Mon–Fri 9:00–17:00 / Closed on Sat & Sun.\n土曜日に図書館は開いていますか？',
      opts: ['はい、17時まで開いています', 'いいえ、休みです', '午前中だけ開いています', '日曜日だけ開いています'],
      ans: 1,
      explain: 'Closed on Sat & Sun.（土日は休館）なので「いいえ、休みです」が正解です。'
    },

    // ==================== GRADE 4 (level 1, 6 questions) ====================
    {
      id: 'pd_4_g1', grade: '4', level: 1, skill: 'grammar', unitSlot: 'g4_past',
      q: 'We (   ) to the zoo with our friends last Sunday.',
      opts: ['go', 'goes', 'went', 'going'],
      ans: 2,
      explain: 'last Sunday（先週の日曜日）と過去を表す語があるので、go の過去形 went を使います。'
    },
    {
      id: 'pd_4_g2', grade: '4', level: 1, skill: 'grammar', unitSlot: 'g4_comp',
      q: 'Mt. Fuji is (   ) than any other mountain in Japan.',
      opts: ['high', 'higher', 'highest', 'more high'],
      ans: 1,
      explain: 'than（〜よりも）があるので比較級 higher を使います。'
    },
    {
      id: 'pd_4_v1', grade: '4', level: 1, skill: 'vocab', unitSlot: 'g4_idiom',
      q: 'Please (   ) your coat. It is very cold outside.',
      opts: ['put on', 'turn off', 'look for', 'get up'],
      ans: 0,
      explain: '外が寒いのでコートを「着る（put on）」が正解です。'
    },
    {
      id: 'pd_4_v2', grade: '4', level: 1, skill: 'vocab', unitSlot: 'g4_inf',
      q: 'Yumi wants (   ) a doctor in the future.',
      opts: ['become', 'to become', 'becoming', 'became'],
      ans: 1,
      explain: 'want to + 動詞の原形で「〜したい」を表します。'
    },
    {
      id: 'pd_4_c1', grade: '4', level: 1, skill: 'conversation', unitSlot: 'g4_conv',
      q: 'A: Shall I carry your bag?  B: (   )',
      opts: ['Yes, please. Thank you.', 'No, I did not.', 'You are welcome.', 'See you tomorrow.'],
      ans: 0,
      explain: 'Shall I ...?（〜しましょうか？）の申し出には Yes, please. Thank you. で受けます。'
    },
    {
      id: 'pd_4_r1', grade: '4', level: 1, skill: 'reading', unitSlot: 'g4_read',
      q: '【メール】"I will visit Kyoto next week because my aunt lives there. I want to take many photos."\nなぜ京都へ行きますか？',
      opts: ['学校で試合があるから', 'おばが住んでいるから', 'カメラを買うため', '友達と住むため'],
      ans: 1,
      explain: 'because my aunt lives there（おばがそこに住んでいるから）と明記されています。'
    },

    // ==================== GRADE 3 (level 2, 6 questions) ====================
    {
      id: 'pd_3_g1', grade: '3', level: 2, skill: 'grammar', unitSlot: 'g3_passive',
      q: 'This temple (   ) more than 300 years ago.',
      opts: ['built', 'was built', 'is building', 'has built'],
      ans: 1,
      explain: 'お寺は「建てられた」という受動態＋過去なので was built を使います。'
    },
    {
      id: 'pd_3_g2', grade: '3', level: 2, skill: 'grammar', unitSlot: 'g3_perf',
      q: 'I have (   ) in Tokyo since I was five years old.',
      opts: ['live', 'living', 'lived', 'to live'],
      ans: 2,
      explain: 'have + 過去分詞（lived）＋ since で「5歳のときからずっと住んでいる」という現在完了の継続を表します。'
    },
    {
      id: 'pd_3_v1', grade: '3', level: 2, skill: 'vocab', unitSlot: 'g3_rel',
      q: 'The girl (   ) is playing the piano over there is my sister.',
      opts: ['which', 'who', 'where', 'what'],
      ans: 1,
      explain: '先行詞が The girl（人）なので、主格の関係代名詞 who を使います。'
    },
    {
      id: 'pd_3_v2', grade: '3', level: 2, skill: 'vocab', unitSlot: 'g3_idiom',
      q: 'I am looking forward (   ) you again next summer.',
      opts: ['to see', 'seeing', 'to seeing', 'saw'],
      ans: 2,
      explain: 'look forward to + 動名詞（-ing）で「〜するのを楽しみに待つ」の頻出熟語です。'
    },
    {
      id: 'pd_3_c1', grade: '3', level: 2, skill: 'conversation', unitSlot: 'g3_conv',
      q: 'A: Could you tell me how to get to the station?  B: (   )',
      opts: ['Go straight and turn left at the bank.', 'I went there yesterday.', 'It takes two books.', 'Yes, I am a student.'],
      ans: 0,
      explain: '駅への行き方をたずねられているので、道案内（まっすぐ行って銀行で左折）が正解です。'
    },
    {
      id: 'pd_3_r1', grade: '3', level: 2, skill: 'reading', unitSlot: 'g3_read',
      q: '【掲示】"Green Park Music Event: Free for students under 15. Bring your student ID. If it rains, the event will be held in the gym."\n雨のときはどうなりますか？',
      opts: ['中止になる', '体育館で行われる', '入場料が必要になる', '翌週に延期される'],
      ans: 1,
      explain: 'If it rains, the event will be held in the gym.（雨なら体育館で開催）とあります。'
    },

    // ==================== GRADE PRE-2 (level 3, 6 questions) ====================
    {
      id: 'pd_2p_g1', grade: '2p', level: 3, skill: 'grammar', unitSlot: 'g2p_subj',
      q: 'If I (   ) enough time, I would learn to play the violin.',
      opts: ['have', 'had', 'will have', 'am having'],
      ans: 1,
      explain: '現在の事実に反する仮定法過去なので、If節の動詞は過去形 had を使います。'
    },
    {
      id: 'pd_2p_g2', grade: '2p', level: 3, skill: 'grammar', unitSlot: 'g2p_part',
      q: 'The book (   ) by that young author became a bestseller.',
      opts: ['write', 'writing', 'written', 'wrote'],
      ans: 2,
      explain: '「その若い作家によって書かれた本」という受動の意味の後置修飾なので過去分詞 written です。'
    },
    {
      id: 'pd_2p_v1', grade: '2p', level: 3, skill: 'vocab', unitSlot: 'g2p_word',
      q: 'We need to (   ) the amount of plastic waste to protect the ocean.',
      opts: ['reduce', 'borrow', 'invite', 'arrive'],
      ans: 0,
      explain: '海を守るためにプラスチックごみの量を「減らす（reduce）」が正解です。'
    },
    {
      id: 'pd_2p_v2', grade: '2p', level: 3, skill: 'vocab', unitSlot: 'g2p_idiom',
      q: 'Despite the heavy rain, the outdoor concert was not (   ).',
      opts: ['put off', 'taken care of', 'made up of', 'run out of'],
      ans: 0,
      explain: '大雨にもかかわらずコンサートは「延期されなかった（put off）」が文脈に合います。'
    },
    {
      id: 'pd_2p_c1', grade: '2p', level: 3, skill: 'conversation', unitSlot: 'g2p_conv',
      q: 'A: Do you mind if I open the window?  B: (   ) It is a bit warm in here.',
      opts: ['Not at all. Go ahead.', 'Yes, please open it.', 'I am afraid I do.', 'Never mind about him.'],
      ans: 0,
      explain: 'Do you mind if ...?（〜しても気にしますか？）に許可するときは「全く気にしません（Not at all.）」と答えます。'
    },
    {
      id: 'pd_2p_r1', grade: '2p', level: 3, skill: 'reading', unitSlot: 'g2p_read',
      q: '【短文】"Although solar energy is clean, storing electricity for cloudy days remains a challenge for many cities."\nこの文の要点はどれですか？',
      opts: ['太陽光発電は空気を汚す', '曇りの日のための蓄電が課題になっている', 'どの都市でも蓄電問題は解決済みだ', '太陽光発電は夜だけ使える'],
      ans: 1,
      explain: 'storing electricity for cloudy days remains a challenge（曇りの日の蓄電が課題として残っている）が要点です。'
    }
  ];

  const TOTAL_QUESTIONS = 12;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function classifySkill(item) {
    const q = String(item.q || '');
    const exp = String(item.exp || item.explain || '');
    const opts = Array.isArray(item.opts) ? item.opts : [];
    // Conversation: dialogue turn A:/B: where the blank is a full response or conversational phrase
    if (/(?:^|\n)\s*A:/.test(q) && /\bB:\s*\(\s*\)/.test(q)) {
      return 'conversation';
    }
    if (/(?:^|\n)\s*A:/.test(q) && /\bB:/.test(q) && opts.some(o => /\s/.test(String(o).trim()) && /[.!?]$/.test(String(o).trim()))) {
      return 'conversation';
    }
    // Grammar: explicit grammar rule keywords in explanation or inflectional verb forms in options
    if (/過去形|過去分詞|現在完了|受動態|関係代名詞|不定詞|動名詞|比較級|最上級|三単現|三人称|疑問詞|仮定法|分詞|助動詞|進行形|be動詞|冠詞|複数形|間接疑問|接続詞|時制|命令文|there is|there are/i.test(exp)) {
      return 'grammar';
    }
    if (opts.length === 4) {
      const stems = opts.map(o => String(o).toLowerCase().replace(/(ing|ed|es|s)$/, '').trim());
      const uniqueStems = new Set(stems.filter(Boolean));
      if (uniqueStems.size <= 2) return 'grammar';
    }
    return 'vocab';
  }

  function detectUnitSlot(grade, skill, item) {
    const exp = String(item.exp || item.explain || '');
    if (skill === 'conversation') return `${grade}_conv`;
    if (skill === 'reading') return `${grade}_read`;
    if (/現在完了|since|for|ever|already|yet/i.test(exp)) return `${grade}_perf`;
    if (/受動態|過去分詞/.test(exp)) return `${grade}_passive`;
    if (/関係代名詞|先行詞/.test(exp)) return `${grade}_rel`;
    if (/比較級|最上級|than/.test(exp)) return `${grade}_comp`;
    if (/不定詞|動名詞|want to|enjoy/.test(exp)) return `${grade}_inf_ger`;
    if (/過去形|last |yesterday|ago/.test(exp)) return `${grade}_past`;
    if (/仮定法/.test(exp)) return `${grade}_subj`;
    if (/三単現|三人称|be動詞|進行形/.test(exp)) return `${grade}_basic_v`;
    if (/疑問詞|When|Where|Who|What|How/.test(exp)) return `${grade}_wh`;
    if (/熟語|前置詞/.test(exp)) return `${grade}_idiom`;
    return `${grade}_${skill}`;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  // Phase 90: Non-destructive 4-choice option shuffle keeping ans index synced
  function shuffleChoiceItem(item) {
    if (!item || !Array.isArray(item.opts) || item.opts.length < 2) return item;
    if (typeof item.ans !== 'number' || item.ans < 0 || item.ans >= item.opts.length) return item;
    const refGuard = /all of the above|none of the above|both \d|1と2|すべて|上記/i;
    if (item.opts.some(o => refGuard.test(String(o || '')))) {
      return { ...item, opts: item.opts.slice() };
    }
    const srcWhy = (item.whyOthers && typeof item.whyOthers === 'object' && !Array.isArray(item.whyOthers)) ? item.whyOthers : null;
    const indexed = item.opts.map((text, idx) => ({
      text,
      isAns: idx === item.ans,
      why: srcWhy ? srcWhy[idx] : undefined
    }));
    const mixed = shuffle(indexed);
    const newAns = mixed.findIndex(x => x.isAns);
    const out = {
      ...item,
      opts: mixed.map(x => x.text),
      ans: newAns >= 0 ? newAns : item.ans
    };
    if (srcWhy) {
      const newWhy = {};
      mixed.forEach((x, newIdx) => {
        if (x.why !== undefined && newIdx !== out.ans) newWhy[newIdx] = x.why;
      });
      out.whyOthers = newWhy;
    }
    return out;
  }

  // Build a stratified pool combining main curriculum Eiken banks + curated short-reading anchors
  function buildSessionPool(eikenData, recentIds) {
    const recentSet = new Set(Array.isArray(recentIds) ? recentIds : []);
    const pool = [];
    const seenIds = new Set();

    if (eikenData && typeof eikenData === 'object') {
      for (const g of GRADE_ORDER) {
        const bank = eikenData[g];
        const vocabArr = (bank && Array.isArray(bank.vocab)) ? bank.vocab : [];
        const valid = vocabArr.filter(it =>
          it && it.id && it.q && Array.isArray(it.opts) && it.opts.length === 4 &&
          typeof it.ans === 'number' && it.ans >= 0 && it.ans < 4
        );
        // Prefer unseen main-bank items over recently asked ones
        const fresh = shuffle(valid.filter(it => !recentSet.has(it.id)));
        const stale = shuffle(valid.filter(it => recentSet.has(it.id)));
        const ordered = [...fresh, ...stale];

        for (const it of ordered) {
          if (seenIds.has(it.id)) continue;
          seenIds.add(it.id);
          const skill = classifySkill(it);
          pool.push({
            id: it.id,
            grade: g,
            level: GRADE_TO_LEVEL[g],
            skill,
            unitSlot: detectUnitSlot(g, skill, it),
            q: it.q,
            opts: it.opts.slice(),
            ans: it.ans,
            explain: it.exp || it.explain || (it.full ? `正解の英文：${it.full}` : '正解の形を確認しよう。'),
            fromMainBank: true
          });
        }
      }
    }

    // Always include curated short-reading items (keeps test ~2 min) & fill any missing skill/grade gaps
    for (const q of QUESTIONS) {
      if (seenIds.has(q.id)) continue;
      const hasMainForSkill = pool.some(p => p.grade === q.grade && p.skill === q.skill);
      if (q.skill === 'reading' || !hasMainForSkill) {
        seenIds.add(q.id);
        pool.push({ ...q, fromMainBank: false });
      }
    }

    return pool.map(q => shuffleChoiceItem(q));
  }

  function updateEstimate(estLevel, questionLevel, isCorrect, isDontKnow) {
    if (isCorrect) {
      const step = questionLevel >= Math.round(estLevel) ? 0.65 : 0.4;
      return clamp(estLevel + step, 0, 3);
    }
    const drop = isDontKnow ? 0.8 : 0.65;
    return clamp(estLevel - drop, 0, 3);
  }

  function pickNextQuestion(history, estLevel, customPool) {
    const sourcePool = (Array.isArray(customPool) && customPool.length) ? customPool : QUESTIONS;
    const usedIds = new Set((history || []).map(h => h.id));
    const usedSlots = new Set((history || []).map(h => h.unitSlot).filter(Boolean));
    const remaining = sourcePool.filter(q => !usedIds.has(q.id));
    if (!remaining.length) return null;

    const askedCount = (history || []).length;
    const skillCounts = { grammar: 0, vocab: 0, reading: 0, conversation: 0 };
    const gradeCounts = { '5': 0, '4': 0, '3': 0, '2p': 0 };
    for (const h of (history || [])) {
      if (skillCounts[h.skill] !== undefined) skillCounts[h.skill]++;
      if (gradeCounts[h.grade] !== undefined) gradeCounts[h.grade]++;
    }

    // Target level: adaptive with boundary verification in later turns
    let targetLevel = Math.round(clamp(estLevel, 0, 3));
    if (askedCount === 0) {
      targetLevel = 1; // Always start at Grade 4 middle ground
    } else if (askedCount >= 7) {
      const curGrade = GRADE_ORDER[targetLevel];
      const belowLevel = Math.max(0, targetLevel - 1);
      const belowGrade = GRADE_ORDER[belowLevel];
      if (targetLevel > 0 && gradeCounts[belowGrade] < 2) {
        targetLevel = belowLevel;
      } else if (gradeCounts[curGrade] < 3) {
        targetLevel = targetLevel;
      }
    }

    let best = null;
    let bestScore = Infinity;
    for (const q of remaining) {
      const levelDist = Math.abs(q.level - targetLevel);
      const skillPenalty = (skillCounts[q.skill] || 0) * 0.45;
      const slotPenalty = (q.unitSlot && usedSlots.has(q.unitSlot)) ? 0.6 : 0;
      const mainBonus = q.fromMainBank ? -0.15 : 0;
      const score = levelDist * 2.2 + skillPenalty + slotPenalty + mainBonus;
      if (score < bestScore) {
        bestScore = score;
        best = q;
      }
    }
    return best;
  }

  // Phase 120 (K1) + Phase 254 (#267): Compute Easy 100-Point Start unit without recommending an all-correct unit
  function computeEasyStartPoint(history, recGrade) {
    const g = KUMON_UNIT_LADDER[recGrade] ? recGrade : '5';
    const ladder = KUMON_UNIT_LADDER[g];
    const list = Array.isArray(history) ? history : [];
    const missedInGrade = list.filter(h => h && h.grade === g && !h.ok);
    const slotStats = {};
    for (const h of list) {
      if (!h || !h.unitSlot) continue;
      if (!slotStats[h.unitSlot]) slotStats[h.unitSlot] = { ok: 0, miss: 0 };
      if (h.ok) slotStats[h.unitSlot].ok++;
      else slotStats[h.unitSlot].miss++;
    }
    const acedUnitIdxSet = new Set();
    for (const [slot, st] of Object.entries(slotStats)) {
      if (st.ok > 0 && st.miss === 0 && KUMON_START_UNIT_MAP[slot] !== undefined) {
        const mappedIdx = KUMON_START_UNIT_MAP[slot];
        acedUnitIdxSet.add(mappedIdx);
        // Phase 387 (#671): Present perfect spans both 3級② and 3級③
        if (g === '3' && (slot === 'g3_perf' || slot === '3_perf')) acedUnitIdxSet.add(2);
      }
    }
    const allCorrect = list.length > 0 && list.every(h => h && h.ok);
    let earliestMissIdx = -1;
    for (const m of missedInGrade) {
      const mapped = m.unitSlot && KUMON_START_UNIT_MAP[m.unitSlot] !== undefined ? KUMON_START_UNIT_MAP[m.unitSlot] : -1;
      if (mapped >= 0 && (earliestMissIdx === -1 || mapped < earliestMissIdx)) earliestMissIdx = mapped;
    }
    let startIdx = allCorrect
      ? (ladder.length - 1)
      : (earliestMissIdx > 0 ? earliestMissIdx - 1 : (earliestMissIdx === 0 ? 0 : 0));
    // Avoid picking a unit whose mapped slot was 100% answered correctly in this diagnostic
    if (!allCorrect && acedUnitIdxSet.has(startIdx)) {
      const altIdx = ladder.findIndex((_, idx) => !acedUnitIdxSet.has(idx));
      if (altIdx >= 0) startIdx = altIdx;
    }
    const startUnit = ladder[startIdx] || ladder[0];
    const preMasteredUnitIds = ladder.slice(0, startIdx).map(u => u.id);
    const easyStartReason = allCorrect
      ? `診断で全問正解のため、基礎単元はスキップして「${startUnit.title}」の満点仕上げからスタートします。`
      : (earliestMissIdx > 0
          ? `つまずき始めた「${ladder[earliestMissIdx].title}」の1つ手前から始めることで、最初の1週間をスラスラ100点のリズムで突破できます。`
          : `まずは「${startUnit.title}」からスラスラ100点を連発して、毎日の学習リズムと自信を一気に作りましょう。`);
    return {
      grade: g,
      allCorrect,
      startUnitId: startUnit.id,
      startUnitIndex: startIdx,
      startUnitTitle: startUnit.title,
      preMasteredUnitIds,
      easyStartReason,
      firstWeekGoal: '初週目標：1日5枚を時間内100点（A評価）でテンポよく進める'
    };
  }

  function evaluateResult(history) {
    const list = Array.isArray(history) ? history : [];
    const total = list.length;
    const correctCount = list.filter(h => h.ok).length;
    const dontKnowCount = list.filter(h => h.dontKnow).length;
    const accuracyPct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const gradeStats = {};
    for (const g of GRADE_ORDER) {
      const items = list.filter(h => h.grade === g);
      const ok = items.filter(h => h.ok).length;
      gradeStats[g] = {
        total: items.length,
        ok,
        pct: items.length > 0 ? Math.round((ok / items.length) * 100) : null
      };
    }

    const skillStats = {};
    for (const sk of Object.keys(SKILL_LABELS)) {
      const items = list.filter(h => h.skill === sk);
      const ok = items.filter(h => h.ok).length;
      skillStats[sk] = {
        key: sk,
        label: SKILL_LABELS[sk],
        total: items.length,
        ok,
        pct: items.length > 0 ? Math.round((ok / items.length) * 100) : null
      };
    }

    const g5 = gradeStats['5'];
    const g4 = gradeStats['4'];
    const g3 = gradeStats['3'];
    const g2p = gradeStats['2p'];

    const g5Solid = g5.total === 0 ? (g4.total > 0 && g4.pct >= 60) : (g5.pct >= 67);
    const g4Solid = g4.total === 0 ? (g3.total > 0 && g3.pct >= 60) : (g4.pct >= 75);
    const g3Solid = g3.total > 0 && g3.pct >= 80;
    const g2pGood = g2p.total > 0 && g2p.pct >= 60;

    let recGrade = '5';
    let cefr = 'A1';
    let reachedPre2 = false;
    let headline = '';
    let advice = '';

    const gLbl = (g) => (g === '2p' ? '準2級' : `${g}級`);
    const missedItems = list.filter(h => h && !h.ok);
    const wrongCount = list.filter(h => h && !h.ok && !h.dontKnow).length;
    const missedPairLabels = [];
    const seenPairs = new Set();
    for (const m of missedItems) {
      const skLbl = SKILL_LABELS[m.skill] || m.skill || '問題';
      const lbl = `${gLbl(m.grade)}の${skLbl}`;
      if (!seenPairs.has(lbl)) { seenPairs.add(lbl); missedPairLabels.push(lbl); }
    }
    const missGroundText = missedPairLabels.length
      ? `今回落とした「${missedPairLabels.join('・')}」を中心に補強しましょう。`
      : (total > 0 && wrongCount === 0 && dontKnowCount === 0
          ? '全問正解のため、基礎単元のやり直しは不要です。'
          : '出題された範囲はよく解けています。');

    let reasonLine = '';
    if (!g5Solid) {
      recGrade = '5';
      cefr = 'Pre-A1〜A1';
      headline = '英検5級から基礎を固めよう！';
      reasonLine = g5.total > 0
        ? `5級が ${g5.ok}/${g5.total}問（${g5.pct}%）のため、まず英検5級の土台を固めます。`
        : '基礎問題で取りこぼしがあるため、まず英検5級の土台を固めます。';
      advice = `${reasonLine} ${missGroundText}`;
    } else if (!g4Solid) {
      recGrade = '4';
      cefr = 'A1';
      headline = '5級はクリア！次は「英検4級」を完璧に！';
      reasonLine = g2pGood
        ? `準2級も ${g2p.ok}/${g2p.total}問 解けていますが、4級が ${g4.ok}/${g4.total}問（${g4.pct}%）のため、まず4級の穴を埋めます。`
        : `5級はクリアしつつ、4級が ${g4.ok}/${g4.total}問（${g4.pct}%）のため、4級の抜け漏れをゼロにします。`;
      advice = `${reasonLine} ${missGroundText}`;
    } else if (!g3Solid) {
      recGrade = '3';
      cefr = 'A1+〜A2';
      headline = '4級までクリア！いよいよ「英検3級 100点」へ！';
      reasonLine = g3.total > 0
        ? `4級まで安定しており、3級が ${g3.ok}/${g3.total}問（${g3.pct}%）のため、3級の仕上げに進みます。`
        : '4級まで安定しているため、3級の仕上げに進みます。';
      advice = `${reasonLine} ${missGroundText}`;
    } else {
      recGrade = '3';
      reachedPre2 = g2pGood;
      cefr = g2pGood ? 'A2+〜B1' : 'A2';
      headline = g2pGood
        ? 'すごい！英検3級クリア＆準2級レベルに到達！'
        : 'すばらしい！英検3級の実力あり！100点満点仕上げへ！';
      reasonLine = g2pGood
        ? `3級 ${g3.ok}/${g3.total}問・準2級 ${g2p.ok}/${g2p.total}問 と高正答率です。本アプリの本番目標（英検3級 満点合格）に合わせて3級の仕上げ演習を推奨します。`
        : `3級 ${g3.ok}/${g3.total}問（${g3.pct}%）と安定した実力です。`;
      advice = `${reasonLine} ${missGroundText}`;
    }

    const easyStart = computeEasyStartPoint(list, recGrade);
    advice = `${advice} 【🎯 100点スタート地点】「${easyStart.startUnitTitle}」から始めよう — ${easyStart.easyStartReason}`;

    const askedSkills = Object.values(skillStats).filter(s => s.total > 0);
    askedSkills.sort((a, b) => (a.pct - b.pct) || (b.total - a.total));
    const minPct = askedSkills.length ? askedSkills[0].pct : 100;
    const weakestSkills = minPct < 100 ? askedSkills.filter(s => s.pct === minPct) : [];
    const weakestSkill = weakestSkills.length ? weakestSkills[0] : null;
    const weakestSkillText = weakestSkills.length > 1
      ? `${weakestSkills.map(s => s.label).join('・')}（ともに${minPct}%）`
      : (weakestSkill ? `${weakestSkill.label}（${weakestSkill.pct}%）` : '');

    return {
      recGrade,
      cefr,
      reachedPre2,
      accuracyPct,
      total,
      correctCount,
      wrongCount,
      dontKnowCount,
      gradeStats,
      skillStats,
      headline,
      reasonLine,
      advice,
      weakestSkill,
      weakestSkills,
      weakestSkillText,
      easyStart
    };
  }

  const api = {
    SKILL_LABELS,
    GRADE_ORDER,
    KUMON_UNIT_LADDER,
    KUMON_START_UNIT_MAP,
    QUESTIONS,
    TOTAL_QUESTIONS,
    classifySkill,
    detectUnitSlot,
    shuffleChoiceItem,
    buildSessionPool,
    updateEstimate,
    pickNextQuestion,
    computeEasyStartPoint,
    evaluateResult
  };
  if (typeof window !== 'undefined') window.EigoFlowPlacement = api;
  if (typeof globalThis !== 'undefined') globalThis.EigoFlowPlacement = api;
})();
