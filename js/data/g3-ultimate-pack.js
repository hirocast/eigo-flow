/* Eigo Flow — Phase 62: Grade 3 Ultimate Pack
 * +22 Grade 3 Word Order (eo3_19..eo3_40 -> 40 total)
 * +5 Grade 3 Secondary Interview Cards (ei3_31..ei3_55 -> 8+ cards total)
 * +25 Grade 4 Gap-Elimination Vocab/Grammar MCQs (ev4_46..ev4_70 -> 70 total)
 * +12 Grade 4 Word Order (eo4_19..eo4_30 -> 30 total)
 */
(() => {
  'use strict';

  const g3Order = [
    { id: 'eo3_19', ja: '英語は世界中の多くの国で話されています。', chunks: ['English', 'is spoken', 'in many', 'countries', 'around the world.'], ans: 'English is spoken in many countries around the world.', exp: '受動態：be動詞(is)＋過去分詞(spoken)。' },
    { id: 'eo3_20', ja: 'このお城は約400年前に建てられました。', chunks: ['This castle', 'was built', 'about 400', 'years', 'ago.'], ans: 'This castle was built about 400 years ago.', exp: '過去の受動態：was + built（buildの過去分詞）。' },
    { id: 'eo3_21', ja: '私はもう宿題を終えてしまいました。', chunks: ['I have', 'already', 'finished', 'my', 'homework.'], ans: 'I have already finished my homework.', exp: '現在完了（完了）：have + already + 過去分詞。副詞 already（もう）は助動詞 have と過去分詞 finished の間に置きます。' },
    { id: 'eo3_22', ja: 'あなたは今までに京都を訪れたことがありますか？', chunks: ['Have you', 'ever', 'visited', 'Kyoto', 'before?'], ans: 'Have you ever visited Kyoto before?', exp: '現在完了（経験）：Have you ever + 過去分詞？' },
    { id: 'eo3_23', ja: '彼は10年間ずっと東京に住んでいます。', chunks: ['He has', 'lived', 'in Tokyo', 'for', 'ten years.'], ans: 'He has lived in Tokyo for ten years.', exp: '現在完了（継続）：has + lived + for 期間。' },
    { id: 'eo3_24', ja: '駅へ行く方法を教えていただけますか？', chunks: ['Could you', 'tell me', 'how to', 'get to', 'the station?'], ans: 'Could you tell me how to get to the station?', exp: '疑問詞＋to不定詞：how to get to 〜（〜への行き方）。' },
    { id: 'eo3_25', ja: '私たちが英語を毎日練習することは大切です。', chunks: ['It is', 'important', 'for us', 'to practice', 'English every day.'], ans: 'It is important for us to practice English every day.', exp: 'It is + 形容詞 + for 人 + to 動詞の原形。' },
    { id: 'eo3_26', ja: 'ピアノを弾いているあの少女は私の姉です。', chunks: ['The girl', 'playing', 'the piano', 'is my', 'older sister.'], ans: 'The girl playing the piano is my older sister.', exp: '現在分詞（playing 〜）による名詞の後置修飾。' },
    { id: 'eo3_27', ja: 'これは私の祖母によって作られたケーキです。', chunks: ['This is', 'a cake', 'made by', 'my', 'grandmother.'], ans: 'This is a cake made by my grandmother.', exp: '過去分詞（made by 〜）による名詞の後置修飾。' },
    { id: 'eo3_28', ja: '私はサッカーをするのが大好きな友達がいます。', chunks: ['I have', 'a friend', 'who loves', 'playing', 'soccer.'], ans: 'I have a friend who loves playing soccer.', exp: '主格の関係代名詞 who（先行詞 a friend は単数なので loves）。' },
    { id: 'eo3_29', ja: 'これは私が昨日買った本です。', chunks: ['This is', 'the book', 'which', 'I bought', 'yesterday.'], ans: 'This is the book which I bought yesterday.', exp: '目的格の関係代名詞 which（モノを修飾）。' },
    { id: 'eo3_30', ja: 'この箱は私には重すぎて運べません。', chunks: ['This box', 'is too', 'heavy', 'for me', 'to carry.'], ans: 'This box is too heavy for me to carry.', exp: 'too + 形容詞 + for 人 + to 動詞の原形（〜すぎて…できない）。' },
    { id: 'eo3_31', ja: '母は私に部屋を掃除するように頼みました。', chunks: ['My mother', 'asked me', 'to clean', 'my', 'room.'], ans: 'My mother asked me to clean my room.', exp: 'ask + 人 + to 動詞の原形（人に〜するよう頼む）。' },
    { id: 'eo3_32', ja: '私は来月あなたに会えるのを楽しみにしています。', chunks: ['I am', 'looking', 'forward to', 'seeing you', 'next month.'], ans: 'I am looking forward to seeing you next month.', exp: 'look forward to + 動名詞(~ing)。' },
    { id: 'eo3_33', ja: '美術館が何時に開くか知っていますか？', chunks: ['Do you', 'know', 'what time', 'the museum', 'opens?'], ans: 'Do you know what time the museum opens?', exp: '間接疑問文：what time + 主語(the museum) + 動詞(opens)。' },
    { id: 'eo3_34', ja: 'その映画は私をとても幸せな気分にしました。', chunks: ['The movie', 'made me', 'feel', 'very', 'happy.'], ans: 'The movie made me feel very happy.', exp: 'make + O + 動詞の原形（Oを〜させる）。' },
    { id: 'eo3_35', ja: '私は彼女に何を買うべきか分かりません。', chunks: ['I don\'t', 'know', 'what', 'to buy', 'for her.'], ans: 'I don\'t know what to buy for her.', exp: 'what to + 動詞の原形（何を〜すべきか）。' },
    { id: 'eo3_36', ja: 'ケンは子どものころからずっと野球をしています。', chunks: ['Ken has', 'played', 'baseball', 'since he', 'was a child.'], ans: 'Ken has played baseball since he was a child.', exp: 'since + 過去の文（〜して以来ずっと）。' },
    { id: 'eo3_37', ja: '先生は私たちにテスト中静かにするよう言いました。', chunks: ['The teacher', 'told us', 'to be', 'quiet during', 'the test.'], ans: 'The teacher told us to be quiet during the test.', exp: 'tell + 人 + to be quiet（静かにするよう言う）。' },
    { id: 'eo3_38', ja: 'このリンゴは青森で育てられました。', chunks: ['These apples', 'were', 'grown', 'in', 'Aomori.'], ans: 'These apples were grown in Aomori.', exp: '複数主語の過去受動態：were + grown（growの過去分詞）。' },
    { id: 'eo3_39', ja: '私は姉ほど速く走ることができません。', chunks: ['I cannot', 'run', 'as fast', 'as my', 'sister.'], ans: 'I cannot run as fast as my sister.', exp: '同等比較の否定：not as + 副詞 + as 〜（〜ほど…ではない）。' },
    { id: 'eo3_40', ja: '駅へ歩いていく代わりにバスに乗りましょう。', chunks: ['Let\'s take', 'a bus', 'instead of', 'walking to', 'the station.'], ans: 'Let\'s take a bus instead of walking to the station.', exp: 'instead of + 動名詞（〜する代わりに）。' }
  ];

  const g3InterviewCards = [
    {
      title: '英検3級 二次面接カード6：Local Libraries',
      shortTitle: 'Libraries',
      svg: '<svg viewBox="0 0 360 155" width="100%" style="max-width:360px;display:block;margin:8px auto;border-radius:12px;border:2px solid #cbd5e1;background:#f8fafc;"><rect x="0" y="112" width="360" height="43" fill="#e2e8f0"/><rect x="20" y="16" width="95" height="96" rx="4" fill="#fef3c7" stroke="#d97706" stroke-width="2"/><line x1="20" y1="46" x2="115" y2="46" stroke="#d97706" stroke-width="2"/><line x1="20" y1="78" x2="115" y2="78" stroke="#d97706" stroke-width="2"/><rect x="28" y="22" width="12" height="22" fill="#3b82f6"/><rect x="44" y="20" width="12" height="24" fill="#ef4444"/><rect x="60" y="24" width="12" height="20" fill="#10b981"/><rect x="165" y="72" width="130" height="12" rx="3" fill="#92400e"/><rect x="175" y="84" width="10" height="32" fill="#78350f"/><rect x="275" y="84" width="10" height="32" fill="#78350f"/><circle cx="220" cy="46" r="14" fill="#fde68a" stroke="#475569" stroke-width="2"/><rect x="202" y="60" width="36" height="14" rx="5" fill="#6366f1"/><rect x="242" y="60" width="28" height="12" rx="2" fill="#ffffff" stroke="#334155" stroke-width="1.5"/><text x="20" y="142" font-size="11" fill="#334155" font-weight="bold">Library: A student is reading a book at the table.</text></svg>',
      passage: 'Local Libraries\nToday, many towns in Japan have clean and quiet public libraries. People can borrow not only books, but also magazines and CDs for free. Some libraries hold story-reading events for children on weekends. By visiting local libraries, people of all ages can learn new things and enjoy reading together.',
      questions: [
        { id: 'ei3_31', q: 'No.1 (パッセージ問題): According to the passage, how can people of all ages learn new things and enjoy reading together?', model: 'By visiting local libraries.', tip: '最終文の By visiting local libraries. をそのまま答えれば満点！' },
        { id: 'ei3_32', q: 'No.2 (イラスト状況): Please look at the picture. What is the student doing at the table?', model: 'She is reading a book. / He is studying at the table.', tip: 'イラストの動作は現在進行形（is reading a book）で答えます。' },
        { id: 'ei3_33', q: 'No.3 (イラスト状況): Where are the books on the left?', model: 'They are on the bookshelf.', tip: '前置詞 on（〜の上に）を使って簡潔に答えよう。' },
        { id: 'ei3_34', q: 'No.4 (あなた自身): Do you often go to a library?', model: 'Yes, I do. I often borrow storybooks there. / No, I don\'t. I usually read books at home.', tip: 'Yes/No ＋ 1文付け加えるとコミュニケーション点も満点！' },
        { id: 'ei3_35', q: 'No.5 (あなた自身): What kind of books do you like to read?', model: 'I like to read mystery novels and comic books.', tip: 'I like to read ~. の形で具体的に答えよう。' }
      ]
    },
    {
      title: '英検3級 二次面接カード7：Home Cooking',
      shortTitle: 'Home Cooking',
      svg: '<svg viewBox="0 0 360 155" width="100%" style="max-width:360px;display:block;margin:8px auto;border-radius:12px;border:2px solid #cbd5e1;background:#fff7ed;"><rect x="0" y="108" width="360" height="47" fill="#fed7aa"/><rect x="30" y="64" width="200" height="46" rx="4" fill="#ffffff" stroke="#9a3412" stroke-width="2"/><ellipse cx="95" cy="60" rx="24" ry="8" fill="#475569"/><rect x="118" y="57" width="22" height="5" fill="#1e293b"/><circle cx="170" cy="40" r="14" fill="#fde68a" stroke="#475569" stroke-width="2"/><rect x="152" y="54" width="36" height="22" rx="6" fill="#f97316"/><rect x="260" y="28" width="66" height="82" rx="6" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/><line x1="260" y1="68" x2="326" y2="68" stroke="#0284c7" stroke-width="2"/><text x="20" y="142" font-size="11" fill="#7c2d12" font-weight="bold">Kitchen: A girl is cooking dinner with a frying pan.</text></svg>',
      passage: 'Cooking at Home\nMore and more students are learning how to cook at home these days. Cooking helps them understand the importance of healthy food. When families cook together on weekends, they can talk and enjoy their time in the kitchen. By cooking their own meals, students also become more independent.',
      questions: [
        { id: 'ei3_36', q: 'No.1 (パッセージ問題): According to the passage, how do students become more independent?', model: 'By cooking their own meals.', tip: 'By cooking their own meals. をそのまま抜き出して答えよう。' },
        { id: 'ei3_37', q: 'No.2 (イラスト状況): What is the girl doing in the kitchen?', model: 'She is cooking dinner.', tip: 'She is cooking ~. の現在進行形で即答！' },
        { id: 'ei3_38', q: 'No.3 (イラスト状況): What is on the right side of the kitchen?', model: 'There is a refrigerator.', tip: 'There is a ~.（〜があります）が使えます。' },
        { id: 'ei3_39', q: 'No.4 (あなた自身): Do you like cooking?', model: 'Yes, I do. I sometimes make curry for my family. / No, I don\'t, but I like eating delicious food.', tip: '理由や具体例を1文足すと高得点！' },
        { id: 'ei3_40', q: 'No.5 (あなた自身): What is your favorite dinner menu?', model: 'My favorite dinner menu is hamburger steak and miso soup.', tip: 'My favorite ~ is ... で明確に答えよう。' }
      ]
    },
    {
      title: '英検3級 二次面接カード8：School Cafeterias',
      shortTitle: 'Cafeteria',
      svg: '<svg viewBox="0 0 360 155" width="100%" style="max-width:360px;display:block;margin:8px auto;border-radius:12px;border:2px solid #cbd5e1;background:#f0fdf4;"><rect x="0" y="110" width="360" height="45" fill="#bbf7d0"/><rect x="40" y="72" width="160" height="14" rx="4" fill="#d97706"/><rect x="52" y="86" width="10" height="28" fill="#92400e"/><rect x="178" y="86" width="10" height="28" fill="#92400e"/><circle cx="95" cy="46" r="13" fill="#fde68a" stroke="#475569" stroke-width="2"/><circle cx="150" cy="46" r="13" fill="#fde68a" stroke="#475569" stroke-width="2"/><rect x="78" y="64" width="30" height="8" rx="2" fill="#ffffff" stroke="#334155"/><rect x="134" y="64" width="30" height="8" rx="2" fill="#ffffff" stroke="#334155"/><rect x="245" y="22" width="88" height="46" rx="4" fill="#ffffff" stroke="#15803d" stroke-width="2"/><text x="256" y="42" font-size="11" fill="#15803d" font-weight="bold">TODAY MENU</text><text x="256" y="58" font-size="10" fill="#334155">Curry / Pasta</text><text x="20" y="142" font-size="11" fill="#166534" font-weight="bold">Cafeteria: Two students are eating lunch together.</text></svg>',
      passage: 'School Cafeterias\nMany schools in different countries have large cafeterias where students eat lunch together. Cafeterias offer balanced meals with vegetables, meat, and fruit. Because students can choose their favorite dishes, lunchtime is one of the most popular times of the day. Eating with friends also helps students relax before afternoon classes.',
      questions: [
        { id: 'ei3_41', q: 'No.1 (パッセージ問題): According to the passage, why is lunchtime one of the most popular times of the day?', model: 'Because students can choose their favorite dishes.', tip: 'Because で聞かれたら本文の Because ~ をそのまま答えよう！' },
        { id: 'ei3_42', q: 'No.2 (イラスト状況): What are the two students doing?', model: 'They are eating lunch together.', tip: '複数人なので They are ~ing で答えるのがポイント！' },
        { id: 'ei3_43', q: 'No.3 (イラスト状況): What is on the wall?', model: 'There is a menu board on the wall.', tip: 'メニュー表（a menu / a menu board）をシンプルに伝えよう。' },
        { id: 'ei3_44', q: 'No.4 (あなた自身): Do you eat school lunch or bring a lunch box?', model: 'I eat school lunch every day. It is warm and delicious.', tip: 'どちらか選んで1文感想を足そう。' },
        { id: 'ei3_45', q: 'No.5 (あなた自身): What do you usually do during lunch break?', model: 'I usually talk with my friends and play outside.', tip: 'I usually ~. で普段の行動を答えよう。' }
      ]
    },
    {
      title: '英検3級 二次面接カード9：Smartphones for Study',
      shortTitle: 'Smartphones',
      svg: '<svg viewBox="0 0 360 155" width="100%" style="max-width:360px;display:block;margin:8px auto;border-radius:12px;border:2px solid #cbd5e1;background:#eff6ff;"><rect x="0" y="112" width="360" height="43" fill="#dbeafe"/><rect x="60" y="74" width="220" height="14" rx="4" fill="#64748b"/><circle cx="145" cy="44" r="14" fill="#fde68a" stroke="#475569" stroke-width="2"/><rect x="128" y="58" width="34" height="18" rx="6" fill="#2563eb"/><rect x="182" y="52" width="22" height="32" rx="4" fill="#1e293b"/><rect x="185" y="56" width="16" height="22" fill="#38bdf8"/><rect x="220" y="64" width="44" height="10" rx="2" fill="#ffffff" stroke="#334155"/><text x="20" y="142" font-size="11" fill="#1e3a8a" font-weight="bold">Study Desk: A boy is studying English with his smartphone.</text></svg>',
      passage: 'Smartphones for Study\nToday, many junior high school students use smartphones to help with their studies. With learning apps, students can check new English words and listen to native pronunciation anytime. However, using smartphones too much at night can make students tired. It is important to set rules and use them wisely.',
      questions: [
        { id: 'ei3_46', q: 'No.1 (パッセージ問題): According to the passage, what can students do with learning apps?', model: 'They can check new English words and listen to native pronunciation anytime.', tip: '主語を They にして can check ~ をそのまま答えよう！' },
        { id: 'ei3_47', q: 'No.2 (イラスト状況): What is the boy doing at his desk?', model: 'He is studying English with his smartphone.', tip: 'He is studying ~. の現在進行形で答えます。' },
        { id: 'ei3_48', q: 'No.3 (イラスト状況): What is next to the smartphone?', model: 'There is a notebook next to the smartphone.', tip: 'next to（〜の隣に）を使って答えよう。' },
        { id: 'ei3_49', q: 'No.4 (あなた自身): Do you use a smartphone or tablet to study?', model: 'Yes, I do. I practice English words and listening with an app every day.', tip: '実際の学習習慣をそのまま話すと自然で高評価！' },
        { id: 'ei3_50', q: 'No.5 (あなた自身): What subject do you study the hardest?', model: 'I study English the hardest because I want to pass Eiken Grade 3.', tip: 'because ~ で理由を添えよう！' }
      ]
    },
    {
      title: '英検3級 二次面接カード10：Volunteer Park Cleanup',
      shortTitle: 'Park Cleanup',
      svg: '<svg viewBox="0 0 360 155" width="100%" style="max-width:360px;display:block;margin:8px auto;border-radius:12px;border:2px solid #cbd5e1;background:#ecfdf5;"><rect x="0" y="106" width="360" height="49" fill="#86efac"/><rect x="44" y="54" width="14" height="54" fill="#78350f"/><circle cx="51" cy="42" r="24" fill="#16a34a"/><circle cx="155" cy="54" r="13" fill="#fde68a" stroke="#475569" stroke-width="2"/><rect x="140" y="68" width="30" height="28" rx="6" fill="#0ea5e9"/><circle cx="215" cy="54" r="13" fill="#fde68a" stroke="#475569" stroke-width="2"/><rect x="200" y="68" width="30" height="28" rx="6" fill="#ec4899"/><rect x="265" y="72" width="36" height="36" rx="6" fill="#ffffff" stroke="#0f766e" stroke-width="2"/><text x="272" y="94" font-size="10" fill="#0f766e" font-weight="bold">TRASH</text><text x="20" y="142" font-size="11" fill="#065f46" font-weight="bold">Park: Two students are picking up trash in the park.</text></svg>',
      passage: 'Volunteer Park Cleanup\nEvery month, local residents and students gather at Green Park to pick up trash. Working together in the fresh air is fun, and people can make new friends in their neighborhood. Because everyone helps keep the park clean, families and children can play there safely every day.',
      questions: [
        { id: 'ei3_51', q: 'No.1 (パッセージ問題): According to the passage, why can families and children play in the park safely every day?', model: 'Because everyone helps keep the park clean.', tip: '最終文の Because everyone helps keep the park clean. をそのまま答えよう。' },
        { id: 'ei3_52', q: 'No.2 (イラスト状況): What are the two students doing in the park?', model: 'They are picking up trash.', tip: 'pick up trash（ゴミを拾う）を現在進行形で！' },
        { id: 'ei3_53', q: 'No.3 (イラスト状況): What is on the left side of the picture?', model: 'There is a big tree.', tip: 'There is a big tree. で簡潔に答えよう。' },
        { id: 'ei3_54', q: 'No.4 (あなた自身): Do you like going to parks?', model: 'Yes, I do. I like walking and relaxing in the park on sunny days.', tip: 'Yes/No ＋ 好きな過ごし方を1文足そう。' },
        { id: 'ei3_55', q: 'No.5 (あなた自身): Have you ever joined a volunteer activity?', model: 'Yes, I have. I cleaned my school neighborhood. / No, I haven\'t, but I want to try someday.', tip: 'Have you ever ~? には Yes, I have. / No, I haven\'t. で返答！' }
      ]
    }
  ];

  // Grade 4 Gap-Elimination Vocab/Grammar MCQs (ev4_46..ev4_70 -> 70 total)
  const g4Vocab = [
    { id: 'ev4_46', q: 'Mt. Fuji is the (   ) mountain in Japan.', opts: ['high', 'higher', 'highest', 'most high'], ans: 2, exp: '「日本で一番高い」は最上級 the highest。', full: 'Mt. Fuji is the highest mountain in Japan.' },
    { id: 'ev4_47', q: 'Ken can run (   ) than his older brother.', opts: ['fast', 'faster', 'fastest', 'more fast'], ans: 1, exp: 'than があるので比較級 faster。', full: 'Ken can run faster than his older brother.' },
    { id: 'ev4_48', q: 'Which season do you like (   ), spring or autumn?', opts: ['good', 'better', 'best', 'well'], ans: 1, exp: '2つのうちどちらが好きかは比較級 better。', full: 'Which season do you like better, spring or autumn?' },
    { id: 'ev4_49', q: 'My sister is going (   ) visit Kyoto next weekend.', opts: ['to', 'for', 'at', 'in'], ans: 0, exp: '未来の予定は be going to + 動詞の原形。', full: 'My sister is going to visit Kyoto next weekend.' },
    { id: 'ev4_50', q: 'It (   ) rain tomorrow afternoon.', opts: ['is', 'will', 'does', 'was'], ans: 1, exp: 'rain（原形）の前に置いて未来を表すのは助動詞 will。', full: 'It will rain tomorrow afternoon.' },
    { id: 'ev4_51', q: 'You (   ) finish your homework before watching TV.', opts: ['must', 'are', 'have', 'does'], ans: 0, exp: '「〜しなければならない」は must + 動詞の原形（have なら to が必要）。', full: 'You must finish your homework before watching TV.' },
    { id: 'ev4_52', q: 'Tom has (   ) get up early tomorrow morning.', opts: ['for', 'to', 'at', 'of'], ans: 1, exp: 'have to / has to + 動詞の原形 で「〜しなければならない」を表します（has to get up で「起きなければならない」）。', full: 'Tom has to get up early tomorrow morning.' },
    { id: 'ev4_53', q: 'I enjoyed (   ) with my friends at the beach.', opts: ['swim', 'swam', 'swimming', 'to swim'], ans: 2, exp: 'enjoy の後ろは必ず動名詞（~ing）！', full: 'I enjoyed swimming with my friends at the beach.' },
    { id: 'ev4_54', q: 'She wants (   ) a doctor in the future.', opts: ['be', 'being', 'to be', 'is'], ans: 2, exp: 'want の後ろは to 不定詞（want to be 〜）。', full: 'She wants to be a doctor in the future.' },
    { id: 'ev4_55', q: 'There (   ) many students in the gym now.', opts: ['is', 'are', 'was', 'has'], ans: 1, exp: '後ろが複数形（many students）で現在なので There are。', full: 'There are many students in the gym now.' },
    { id: 'ev4_56', q: 'I was (   ) dinner when you called me last night.', opts: ['cook', 'cooked', 'cooking', 'cooks'], ans: 2, exp: 'was + ~ing（過去進行形）で「〜していた」を表します。was cooking dinner で「夕食を作っていた」になります。', full: 'I was cooking dinner when you called me last night.' },
    { id: 'ev4_57', q: '(   ) it rains tomorrow, we will stay at home.', opts: ['If', 'Before', 'Because', 'So'], ans: 0, exp: 'If は「もし〜なら」を表す接続詞です。If it rains tomorrow で「もし明日雨が降ったら」になります。', full: 'If it rains tomorrow, we will stay at home.' },
    { id: 'ev4_58', q: 'I think (   ) math is very interesting.', opts: ['what', 'that', 'who', 'where'], ans: 1, exp: 'I think that + 文（〜だと思う）。', full: 'I think that math is very interesting.' },
    { id: 'ev4_59', q: 'Please call me (   ) you arrive at the station.', opts: ['when', 'what', 'which', 'who'], ans: 0, exp: 'when は「〜するとき」を表す接続詞です。when you arrive at the station で「駅に着いたとき」になります。', full: 'Please call me when you arrive at the station.' },
    { id: 'ev4_60', q: 'My father gave (   ) a nice bicycle on my birthday.', opts: ['I', 'my', 'me', 'mine'], ans: 2, exp: 'give + 人（目的格 me）+ モノ。', full: 'My father gave me a nice bicycle on my birthday.' },
    { id: 'ev4_61', q: 'Look at that dog! It (   ) very cute.', opts: ['looks', 'watches', 'sees', 'hears'], ans: 0, exp: '「〜のように見える」は look + 形容詞（looks cute）。', full: 'It looks very cute.' },
    { id: 'ev4_62', q: 'I went to the park (   ) play tennis with Ken.', opts: ['for', 'to', 'at', 'by'], ans: 1, exp: 'to + 動詞の原形（不定詞の副詞的用法）で「〜するために」を表します。to play tennis で「テニスをするために」になります。', full: 'I went to the park to play tennis with Ken.' },
    { id: 'ev4_63', q: 'I have a lot of homework (   ) today.', opts: ['do', 'doing', 'to do', 'did'], ans: 2, exp: 'to do（するべき）が後ろから homework を説明しています（不定詞の形容詞的用法）。', full: 'I have a lot of homework to do today.' },
    { id: 'ev4_64', q: 'Could you (   ) me the salt, please?', opts: ['pass', 'passed', 'passing', 'passes'], ans: 0, exp: 'Could you + 動詞の原形（〜していただけますか）。', full: 'Could you pass me the salt, please?' },
    { id: 'ev4_65', q: 'You don\'t (   ) to bring your umbrella. It\'s sunny.', opts: ['must', 'have', 'can', 'will'], ans: 1, exp: 'don\'t have to 〜（〜する必要はない）。', full: 'You don\'t have to bring your umbrella.' },
    { id: 'ev4_66', q: 'This book is (   ) interesting than that one.', opts: ['much', 'more', 'most', 'very'], ans: 1, exp: '長い形容詞（interesting）の比較級は more interesting。', full: 'This book is more interesting than that one.' },
    { id: 'ev4_67', q: 'Soccer is the (   ) popular sport in my class.', opts: ['more', 'most', 'very', 'best'], ans: 1, exp: '長い形容詞（popular）の最上級は the most popular。', full: 'Soccer is the most popular sport in my class.' },
    { id: 'ev4_68', q: 'I stopped (   ) TV and started studying.', opts: ['watch', 'watched', 'watching', 'to watch'], ans: 2, exp: 'stop + ~ing（動名詞）で「〜するのをやめる」を表します。stopped watching TV で「テレビを見るのをやめた」になります（stop to watch は「テレビを見るために立ち止まる」で別意味）。', full: 'I stopped watching TV and started studying.' },
    { id: 'ev4_69', q: 'A: (   ) shall we meet tomorrow?\nB: Let\'s meet at the station.', opts: ['When', 'Where', 'Who', 'Why'], ans: 1, exp: '場所（at the station）で答えているので Where。', full: 'Where shall we meet tomorrow?' },
    { id: 'ev4_70', q: 'A: How (   ) do you play tennis?\nB: Twice a week.', opts: ['long', 'many', 'often', 'much'], ans: 2, exp: '頻度（Twice a week）を尋ねるのは How often。', full: 'How often do you play tennis?' }
  ];

  // Grade 4 Word Order (eo4_19..eo4_30 -> 30 total)
  const g4Order = [
    { id: 'eo4_19', ja: '明日雨が降ったら家にいましょう。', chunks: ['If it', 'rains', 'tomorrow,', 'let\'s stay', 'at home.'], ans: 'If it rains tomorrow, let\'s stay at home.', exp: '条件の接続詞 If（「もし〜なら」）の節の中は未来のことでも現在形（rains）を使います（「〜かどうか」のifとは区別）。' },
    { id: 'eo4_20', ja: '私は友達と英語を勉強するのが好きです。', chunks: ['I like', 'studying', 'English', 'with my', 'friends.'], ans: 'I like studying English with my friends.', exp: 'like + 動名詞（studying）。' },
    { id: 'eo4_21', ja: 'あなたは今夜早く寝なければなりません。', chunks: ['You have', 'to go', 'to bed', 'early', 'tonight.'], ans: 'You have to go to bed early tonight.', exp: 'have to + 動詞の原形（〜しなければならない）。副詞 early（早く）は動詞句 go to bed の後ろに置き、時を表す tonight（今夜）は文末に置きます。' },
    { id: 'eo4_22', ja: 'この部屋には机が3つあります。', chunks: ['There are', 'three', 'desks', 'in this', 'room.'], ans: 'There are three desks in this room.', exp: '複数なので There are 〜。' },
    { id: 'eo4_23', ja: '私は本を買うために本屋へ行きました。', chunks: ['I went', 'to the', 'bookstore', 'to buy', 'a book.'], ans: 'I went to the bookstore to buy a book.', exp: '目的を表す不定詞（to buy）。' },
    { id: 'eo4_24', ja: 'ケンはクラスで一番背が高いです。', chunks: ['Ken is', 'the tallest', 'boy in', 'my', 'class.'], ans: 'Ken is the tallest boy in my class.', exp: '最上級：the + tallest + in 場所・範囲。' },
    { id: 'eo4_25', ja: '夏と冬ではどちらが好きですか？', chunks: ['Which do', 'you like', 'better,', 'summer or', 'winter?'], ans: 'Which do you like better, summer or winter?', exp: '2つの選択を比較するときは Which ~ better, A or B?。' },
    { id: 'eo4_26', ja: '私は将来先生になりたいです。', chunks: ['I want', 'to be', 'a teacher', 'in the', 'future.'], ans: 'I want to be a teacher in the future.', exp: 'want to be 〜（〜になりたい）。' },
    { id: 'eo4_27', ja: '私に塩を取っていただけますか？', chunks: ['Could you', 'pass me', 'the salt,', 'please?'], ans: 'Could you pass me the salt, please?', exp: '丁寧な依頼：Could you + 動詞の原形？' },
    { id: 'eo4_28', ja: '彼は私が電話したとき宿題をしていました。', chunks: ['He was', 'doing his', 'homework', 'when I', 'called.'], ans: 'He was doing his homework when I called.', exp: '過去進行形（was doing）＋ when 過去形。' },
    { id: 'eo4_29', ja: 'あなたは今日傘を持っていく必要はありません。', chunks: ['You don\'t', 'have to', 'bring', 'your umbrella', 'today.'], ans: 'You don\'t have to bring your umbrella today.', exp: 'don\'t have to 〜（〜する必要はない）。' },
    { id: 'eo4_30', ja: '私は音楽を聴くことが楽しいと思います。', chunks: ['I think', 'listening', 'to music', 'is', 'fun.'], ans: 'I think listening to music is fun.', exp: '動名詞主語（listening to music is fun）。' }
  ];

  const exported = { g3Order, g3InterviewCards, g4Vocab, g4Order };
  if (typeof window !== 'undefined') window.EIGO_FLOW_G3_ULTIMATE = exported;
  if (typeof globalThis !== 'undefined') globalThis.EIGO_FLOW_G3_ULTIMATE = exported;
})();
