/* ============================================================================
 * Eigo Flow — Phase 57: Core Grade 5-3 Curriculum & Eiken Exam Banks
 * Extracted from js/app.js for fast modular editing & automated integrity tests.
 * ============================================================================ */
(() => {
  'use strict';
    const STUDY_UNITS = [
  // ==================== 英検5級（全8単元・144問） ====================
  {
  id: 'k5_1', grade: '5', title: 'Unit 5-1：be動詞・代名詞・あいさつ',
  words: [
  ['k5_1_w1', 'student', '生徒'], ['k5_1_w2', 'teacher', '先生'], ['k5_1_w3', 'friend', '友だち'],
  ['k5_1_w4', 'library', '図書館'], ['k5_1_w5', 'classroom', '教室'], ['k5_1_w6', 'quiet', '静かな']
  ],
  idioms: [
  ['k5_1_i1', 'good morning', 'おはよう'], ['k5_1_i2', 'nice to meet you', 'はじめまして'], ['k5_1_i3', 'be from', '〜出身である'],
  ['k5_1_i4', 'be good at', '〜が得意だ'], ['k5_1_i5', 'after school', '放課後に'], ['k5_1_i6', 'junior high', '中学校の']
  ],
  grammar: [
  ['k5_1_g1', 'I am a student.', '私は生徒です。', 'I am + a + 単数名詞'],
  ['k5_1_g2', 'Are you good at tennis?', 'テニスが得意ですか？', 'be動詞の疑問文は Are you ~?'],
  ['k5_1_g3', 'This is not my pen.', 'これは私のペンではありません。', 'be動詞の否定は is not'],
  ['k5_1_g4', 'She is from Canada.', '彼女はカナダ出身です。', '国名の先頭は大文字'],
  ['k5_1_g5', 'That library is very quiet.', 'あの図書館はとても静かです。', 'that + 名詞（あの〜）'],
  ['k5_1_g6', 'They are my good friends.', '彼らは私の良い友だちです。', '複数主語 They + are + 複数名詞']
  ]
  },
  {
  id: 'k5_2', grade: '5', title: 'Unit 5-2：一般動詞・毎日の生活・曜日',
  words: [
  ['k5_2_w1', 'breakfast', '朝食'], ['k5_2_w2', 'dinner', '夕食'], ['k5_2_w3', 'homework', '宿題'],
  ['k5_2_w4', 'usually', 'たいてい'], ['k5_2_w5', 'Wednesday', '水曜日'], ['k5_2_w6', 'weekend', '週末']
  ],
  idioms: [
  ['k5_2_i1', 'play the piano', 'ピアノを弾く'], ['k5_2_i2', 'get up', '起きる'], ['k5_2_i3', 'go to bed', '寝る'],
  ['k5_2_i4', 'at home', '家で'], ['k5_2_i5', 'every day', '毎日'], ['k5_2_i6', 'on Sunday', '日曜日に']
  ],
  grammar: [
  ['k5_2_g1', 'I play the piano every day.', '私は毎日ピアノを弾きます。', '楽器には the をつける'],
  ['k5_2_g2', 'Do you eat breakfast?', 'あなたは朝食を食べますか？', '一般動詞の疑問は Do you ~?'],
  ['k5_2_g3', 'We do not watch TV.', '私たちはテレビを見ません。', '一般動詞の否定は do not'],
  ['k5_2_g4', 'They speak English well.', '彼らは英語を上手に話します。', '言語名は大文字で始める'],
  ['k5_2_g5', 'I have a lot of homework.', '私はたくさん宿題があります。', 'homework に複数形の s は不要'],
  ['k5_2_g6', 'We go to school on Monday.', '私たちは月曜日に学校へ行きます。', '曜日の前は on + 大文字']
  ]
  },
  {
  id: 'k5_3', grade: '5', title: 'Unit 5-3：三単現・複数形・数と量',
  words: [
  ['k5_3_w1', 'science', '理科'], ['k5_3_w2', 'history', '歴史'], ['k5_3_w3', 'kitchen', '台所'],
  ['k5_3_w4', 'umbrella', '傘'], ['k5_3_w5', 'tomato', 'トマト'], ['k5_3_w6', 'animal', '動物']
  ],
  idioms: [
  ['k5_3_i1', 'study hard', '一生懸命勉強する'], ['k5_3_i2', 'a lot of', 'たくさんの'], ['k5_3_i3', 'how many', 'いくつの'],
  ['k5_3_i4', 'every morning', '毎朝'], ['k5_3_i5', 'very much', 'とても'], ['k5_3_i6', 'in Japan', '日本で']
  ],
  grammar: [
  ['k5_3_g1', 'Ken studies science hard.', 'ケンは理科を熱心に勉強します。', '三単現 study → studies'],
  ['k5_3_g2', 'Does he play baseball?', '彼は野球をしますか？', 'Does + 主語 + 動詞の原形'],
  ['k5_3_g3', 'She does not like math.', '彼女は数学が好きではありません。', '三単現の否定は does not + 原形'],
  ['k5_3_g4', 'My brother has two dogs.', '私の兄は犬を2匹飼っています。', '三単現の have は has'],
  ['k5_3_g5', 'How many apples do you want?', 'リンゴがいくつ欲しいですか？', 'How many + 複数名詞'],
  ['k5_3_g6', 'There are three libraries here.', 'ここに図書館が3つあります。', 'There are + 複数名詞']
  ]
  },
  {
  id: 'k5_4', grade: '5', title: 'Unit 5-4：疑問詞（5W1H）と頻出会話',
  words: [
  ['k5_4_w1', 'morning', '朝'], ['k5_4_w2', 'station', '駅'], ['k5_4_w3', 'weather', '天気'],
  ['k5_4_w4', 'birthday', '誕生日'], ['k5_4_w5', 'favorite', 'お気に入りの'], ['k5_4_w6', 'season', '季節']
  ],
  idioms: [
  ['k5_4_i1', 'what time', '何時に'], ['k5_4_i2', 'how old', '何歳'], ['k5_4_i3', 'how much', 'いくら'],
  ['k5_4_i4', 'excuse me', 'すみません'], ['k5_4_i5', 'over there', 'あそこに'], ['k5_4_i6', "you're welcome", 'どういたしまして']
  ],
  grammar: [
  ['k5_4_g1', 'What time do you get up?', '何時に起きますか？', 'What time + do you ~?'],
  ['k5_4_g2', 'Where do you live now?', '今はどこに住んでいますか？', '場所を尋ねる Where'],
  ['k5_4_g3', 'Who is that tall boy?', 'あの背の高い少年は誰ですか？', '人を尋ねる Who'],
  ['k5_4_g4', 'Whose bag is this?', 'これは誰のかばんですか？', '所有を尋ねる Whose + 名詞'],
  ['k5_4_g5', 'When is your birthday?', 'あなたの誕生日はいつですか？', '時を尋ねる When'],
  ['k5_4_g6', 'Which season do you like?', 'どの季節が好きですか？', '選択を尋ねる Which + 名詞']
  ]
  },
  {
  id: 'k5_5', grade: '5', title: 'Unit 5-5：can・命令文・現在進行形',
  words: [
  ['k5_5_w1', 'swim', '泳ぐ'], ['k5_5_w2', 'window', '窓'], ['k5_5_w3', 'carefully', '注意深く'],
  ['k5_5_w4', 'picture', '絵・写真'], ['k5_5_w5', 'music', '音楽'], ['k5_5_w6', 'garden', '庭']
  ],
  idioms: [
  ['k5_5_i1', 'listen to', '〜を聞く'], ['k5_5_i2', 'look at', '〜を見る'], ['k5_5_i3', 'right now', 'ちょうど今'],
  ['k5_5_i4', 'wait for', '〜を待つ'], ['k5_5_i5', 'take a bus', 'バスに乗る'], ['k5_5_i6', 'be late for', '〜に遅れる']
  ],
  grammar: [
  ['k5_5_g1', 'Can you swim very well?', 'とても上手に泳げますか？', 'Can + 主語 + 動詞の原形'],
  ['k5_5_g2', 'He cannot drive a car.', '彼は車を運転できません。', 'cannot + 動詞の原形'],
  ['k5_5_g3', 'Please open the window.', '窓を開けてください。', '丁寧な命令文 Please + 原形'],
  ['k5_5_g4', "Don't run in the hall.", '廊下を走ってはいけません。', '禁止の命令文 Don\'t + 原形'],
  ['k5_5_g5', "Let's play soccer together.", '一緒にサッカーをしましょう。', "Let's + 動詞の原形"],
  ['k5_5_g6', 'I am writing an email now.', '今メールを書いています。', 'be動詞 + ~ing（write → writing）']
  ]
  },
  {
  id: 'k5_6', grade: '5', title: 'Unit 5-6：前置詞・want to・英検5級まとめ',
  words: [
  ['k5_6_w1', 'hospital', '病院'], ['k5_6_w2', 'museum', '博物館'], ['k5_6_w3', 'country', '国'],
  ['k5_6_w4', 'summer', '夏'], ['k5_6_w5', 'guitar', 'ギター'], ['k5_6_w6', 'cookie', 'クッキー']
  ],
  idioms: [
  ['k5_6_i1', 'by train', '電車で'], ['k5_6_i2', 'in front of', '〜の前に'], ['k5_6_i3', 'next to', '〜の隣に'],
  ['k5_6_i4', 'look for', '〜を探す'], ['k5_6_i5', 'come back', '戻ってくる'], ['k5_6_i6', 'of course', 'もちろん']
  ],
  grammar: [
  ['k5_6_g1', 'The park is near the station.', 'その公園は駅の近くにあります。', '位置を表す前置詞 near'],
  ['k5_6_g2', 'Put your bag under the desk.', '机の下にかばんを置きなさい。', '位置を表す前置詞 under'],
  ['k5_6_g3', 'I want to visit Kyoto.', '私は京都を訪れたいです。', 'want to + 動詞の原形'],
  ['k5_6_g4', 'She likes reading books.', '彼女は本を読むことが好きです。', 'like + ~ing（〜することが好き）'],
  ['k5_6_g5', 'What are you looking for?', '何を探しているのですか？', 'What + be + 主語 + ~ing?'],
  ['k5_6_g6', 'Thank you for your help.', '手伝ってくれてありがとう。', '英検5級頻出の感謝表現']
  ]
  },

  {
  id: 'k5_7', grade: '5', title: 'Unit 5-7：複数形・代名詞・数と月',
  words: [
  ['k5_7_w1', 'children', '子どもたち'], ['k5_7_w2', 'people', '人々'], ['k5_7_w3', 'January', '1月'],
  ['k5_7_w4', 'August', '8月'], ['k5_7_w5', 'October', '10月'], ['k5_7_w6', 'twelve', '12']
  ],
  idioms: [
  ['k5_7_i1', 'this morning', '今朝'], ['k5_7_i2', 'every week', '毎週'], ['k5_7_i3', 'at noon', '正午に'],
  ['k5_7_i4', 'at night', '夜に'], ['k5_7_i5', 'on foot', '徒歩で'], ['k5_7_i6', 'by bike', '自転車で']
  ],
  grammar: [
  ['k5_7_g1', 'Many children are playing here.', '多くの子どもたちがここで遊んでいます。', '不規則複数 child → children'],
  ['k5_7_g2', 'His birthday is in August.', '彼の誕生日は8月です。', '月の前は in + 大文字'],
  ['k5_7_g3', 'She goes to school on foot.', '彼女は歩いて学校へ行きます。', '徒歩では on foot'],
  ['k5_7_g4', 'I know them very well.', '私は彼らをよく知っています。', '目的格代名詞 them'],
  ['k5_7_g5', 'Please give me that notebook.', '私にそのノートをください。', 'give + 人 + 物'],
  ['k5_7_g6', 'There is a cat under the chair.', '椅子の下に猫が1匹います。', 'There is + 単数名詞']
  ]
  },
  {
  id: 'k5_8', grade: '5', title: 'Unit 5-8：英検5級 頻出会話・多義語・リスニング対策',
  words: [
  ['k5_8_w1', 'right', '右・正しい'], ['k5_8_w2', 'watch', '腕時計・見る'], ['k5_8_w3', 'spring', '春・バネ'],
  ['k5_8_w4', 'letter', '手紙・文字'], ['k5_8_w5', 'present', 'プレゼント・現在'], ['k5_8_w6', 'sure', 'もちろん']
  ],
  idioms: [
  ['k5_8_i1', 'see you later', 'またあとでね'], ['k5_8_i2', 'how are you', '元気ですか'], ['k5_8_i3', 'here you are', 'はいどうぞ'],
  ['k5_8_i4', 'that sounds good', 'それはいいね'], ['k5_8_i5', 'not at all', 'どういたしまして'], ['k5_8_i6', 'stand up', '立ち上がる']
  ],
  grammar: [
  ['k5_8_g1', 'Here you are. Thank you.', 'はいどうぞ。ありがとう。', '物の受け渡し定番会話'],
  ['k5_8_g2', 'Turn right at the next corner.', '次の角を右に曲がってください。', '命令文の道案内'],
  ['k5_8_g3', 'How much is this watch?', 'この腕時計はいくらですか？', '値段を尋ねる How much'],
  ['k5_8_g4', 'It is five thirty now.', '今5時30分です。', '時刻の表現 It is ~'],
  ['k5_8_g5', 'Can I help you today?', 'いらっしゃいませ（お手伝いしましょうか）。', 'お店での定番フレーズ'],
  ['k5_8_g6', 'Yes, I am fine, thank you.', 'はい、元気です、ありがとう。', 'あいさつの返答']
  ]
  },

  // ==================== 英検4級（全8単元・144問） ====================
  {
  id: 'k4_1', grade: '4', title: 'Unit 4-1：過去形（規則・不規則）と過去進行形',
  words: [
  ['k4_1_w1', 'yesterday', '昨日'], ['k4_1_w2', 'visited', '訪れた'], ['k4_1_w3', 'bought', '買った'],
  ['k4_1_w4', 'brought', '持ってきた'], ['k4_1_w5', 'caught', '捕まえた'], ['k4_1_w6', 'busy', '忙しい']
  ],
  idioms: [
  ['k4_1_i1', 'last night', '昨夜'], ['k4_1_i2', 'last weekend', '先週末'], ['k4_1_i3', 'have a good time', '楽しい時間を過ごす'],
  ['k4_1_i4', 'at that time', 'その時'], ['k4_1_i5', 'stay at home', '家にいる'], ['k4_1_i6', 'take a walk', '散歩をする']
  ],
  grammar: [
  ['k4_1_g1', 'I visited my uncle yesterday.', '昨日おじを訪ねました。', '規則動詞の過去形 -ed'],
  ['k4_1_g2', 'Did you buy a new bag?', '新しいかばんを買いましたか？', 'Did + 主語 + 動詞の原形'],
  ['k4_1_g3', 'She did not go there.', '彼女はそこへ行きませんでした。', '過去否定は did not + 原形'],
  ['k4_1_g4', 'We saw a movie last night.', '昨夜映画を見ました。', '不規則動詞 see → saw'],
  ['k4_1_g5', 'He was reading at eight.', '彼は8時に読書をしていました。', '過去進行形 was/were + ~ing'],
  ['k4_1_g6', 'Were you busy yesterday?', '昨日は忙しかったですか？', 'be動詞の過去疑問文 Were you ~?']
  ]
  },
  {
  id: 'k4_2', grade: '4', title: 'Unit 4-2：未来表現（will / be going to）と助動詞',
  words: [
  ['k4_2_w1', 'tomorrow', '明日'], ['k4_2_w2', 'vacation', '休暇'], ['k4_2_w3', 'arrive', '到着する'],
  ['k4_2_w4', 'concert', 'コンサート'], ['k4_2_w5', 'sunny', '晴れた'], ['k4_2_w6', 'early', '早く']
  ],
  idioms: [
  ['k4_2_i1', 'be going to', '〜するつもりだ'], ['k4_2_i2', 'next week', '来週'], ['k4_2_i3', 'have to', '〜しなければならない'],
  ['k4_2_i4', 'would like to', '〜したい'], ['k4_2_i5', 'shall we', '〜しましょうか'], ['k4_2_i6', 'take care of', '〜の世話をする']
  ],
  grammar: [
  ['k4_2_g1', 'It will be sunny tomorrow.', '明日は晴れるでしょう。', 'will + 動詞の原形（be）'],
  ['k4_2_g2', 'I am going to study math.', '私は数学を勉強する予定です。', 'be going to + 動詞の原形'],
  ['k4_2_g3', 'Will you help me today?', '今日手伝ってくれますか？', '依頼の Will you ~?'],
  ['k4_2_g4', 'You must finish your work.', '仕事を終えなければなりません。', '義務の must + 原形'],
  ['k4_2_g5', 'We have to get up early.', '私たちは早起きしなければなりません。', 'have to + 動詞の原形'],
  ['k4_2_g6', 'May I use your pen?', 'あなたのペンを使ってもいいですか？', '許可を求める May I ~?']
  ]
  },
  {
  id: 'k4_3', grade: '4', title: 'Unit 4-3：不定詞（3用法）と動名詞',
  words: [
  ['k4_3_w1', 'practice', '練習する'], ['k4_3_w2', 'finish', '終える'], ['k4_3_w3', 'enjoy', '楽しむ'],
  ['k4_3_w4', 'decide', '決める'], ['k4_3_w5', 'thirsty', 'のどが渇いた'], ['k4_3_w6', 'doctor', '医者']
  ],
  idioms: [
  ['k4_3_i1', 'want to', '〜したい'], ['k4_3_i2', 'try to', '〜しようとする'], ['k4_3_i3', 'need to', '〜する必要がある'],
  ['k4_3_i4', 'be glad to', '〜してうれしい'], ['k4_3_i5', 'stop talking', '話すのをやめる'], ['k4_3_i6', 'enjoy playing', '〜して楽しむ']
  ],
  grammar: [
  ['k4_3_g1', 'I want to be a doctor.', '私は医者になりたいです。', '名詞的用法（〜すること）'],
  ['k4_3_g2', 'I went to the park to run.', '走るために公園へ行きました。', '副詞的用法（〜するために）'],
  ['k4_3_g3', 'Give me something to drink.', '何か飲むものをください。', '形容詞的用法（飲むための何か）'],
  ['k4_3_g4', 'I am glad to see you.', 'あなたに会えてうれしいです。', '感情の原因を表す不定詞'],
  ['k4_3_g5', 'She enjoys playing tennis.', '彼女はテニスをするのを楽しみます。', 'enjoy + 動名詞(~ing)'],
  ['k4_3_g6', 'He finished cleaning his room.', '彼は部屋の掃除を終えました。', 'finish + 動名詞(~ing)']
  ]
  },
  {
  id: 'k4_4', grade: '4', title: 'Unit 4-4：接続詞（when/if/because）と文型',
  words: [
  ['k4_4_w1', 'because', 'なぜなら'], ['k4_4_w2', 'before', '〜の前に'], ['k4_4_w3', 'hungry', 'お腹がすいた'],
  ['k4_4_w4', 'famous', '有名な'], ['k4_4_w5', 'present', 'プレゼント'], ['k4_4_w6', 'message', 'メッセージ']
  ],
  idioms: [
  ['k4_4_i1', 'think that', '〜だと思う'], ['k4_4_i2', 'show me', '私に見せる'], ['k4_4_i3', 'give him', '彼にあげる'],
  ['k4_4_i4', 'look happy', 'うれしそうに見える'], ['k4_4_i5', 'get tired', '疲れる'], ['k4_4_i6', 'a few', '少しの（数えられる）']
  ],
  grammar: [
  ['k4_4_g1', 'I think that he is kind.', '彼は親切だと思います。', '接続詞 that + 主語 + 動詞'],
  ['k4_4_g2', 'Call me when you get home.', '帰宅したら電話してください。', '接続詞 when（〜するとき）'],
  ['k4_4_g3', 'If it rains, I will stay home.', 'もし雨なら家にいます。', 'if節の中は未来でも現在形'],
  ['k4_4_g4', 'I like her because she is funny.', '彼女は面白いので好きです。', '理由を表す接続詞 because'],
  ['k4_4_g5', 'My father bought me a watch.', '父は私に時計を買ってくれました。', 'buy + 人 + 物（第4文型）'],
  ['k4_4_g6', 'That idea sounds very good.', 'その考えはとても良さそうです。', 'sound + 形容詞（〜に聞こえる）']
  ]
  },
  {
  id: 'k4_5', grade: '4', title: 'Unit 4-5：比較級・最上級・as〜as',
  words: [
  ['k4_5_w1', 'popular', '人気のある'], ['k4_5_w2', 'important', '重要な'], ['k4_5_w3', 'difficult', '難しい'],
  ['k4_5_w4', 'cheaper', 'より安い'], ['k4_5_w5', 'fastest', '最も速い'], ['k4_5_w6', 'mountain', '山']
  ],
  idioms: [
  ['k4_5_i1', 'as tall as', '〜と同じくらい背が高い'], ['k4_5_i2', 'more popular than', '〜より人気がある'], ['k4_5_i3', 'the best', '一番良い'],
  ['k4_5_i4', 'the most', '最も〜'], ['k4_5_i5', 'better than', '〜より良い'], ['k4_5_i6', 'all of', '〜のすべて']
  ],
  grammar: [
  ['k4_5_g1', 'Ken is taller than Mike.', 'ケンはマイクより背が高い。', '比較級 -er + than'],
  ['k4_5_g2', 'This book is more interesting.', 'この本はもっと面白いです。', '長い語は more + 原級'],
  ['k4_5_g3', 'She is the fastest in our class.', '彼女はクラスで一番速い。', '最上級 the -est + in'],
  ['k4_5_g4', 'Math is the most difficult.', '数学が一番難しいです。', '長い語の最上級 the most'],
  ['k4_5_g5', 'He can run as fast as Ken.', '彼はケンと同じくらい速く走れる。', '同等比較 as + 原級 + as'],
  ['k4_5_g6', 'Which do you like better?', 'どちらがより好きですか？', '2つの比較は Which ~ better?']
  ]
  },
  {
  id: 'k4_6', grade: '4', title: 'Unit 4-6：英検4級 頻出会話・案内文・メール',
  words: [
  ['k4_6_w1', 'ticket', '切符・チケット'], ['k4_6_w2', 'corner', '角'], ['k4_6_w3', 'change', '変える・おつり'],
  ['k4_6_w4', 'address', '住所'], ['k4_6_w5', 'invite', '招待する'], ['k4_6_w6', 'reply', '返事をする']
  ],
  idioms: [
  ['k4_6_i1', 'how about', '〜はどうですか'], ['k4_6_i2', 'turn left', '左に曲がる'], ['k4_6_i3', 'go straight', 'まっすぐ行く'],
  ['k4_6_i4', 'hold on', 'ちょっと待って'], ['k4_6_i5', 'pick up', '迎えに行く・拾う'], ['k4_6_i6', 'look forward to', '〜を楽しみに待つ']
  ],
  grammar: [
  ['k4_6_g1', 'How about going to the zoo?', '動物園に行くのはどうですか？', 'How about + ~ing?（提案）'],
  ['k4_6_g2', 'Could you tell me the way?', '道を教えていただけますか？', '丁寧な依頼 Could you ~?'],
  ['k4_6_g3', 'Go straight and turn right.', 'まっすぐ行って右に曲がって。', '道案内の頻出表現'],
  ['k4_6_g4', 'Would you like some tea?', 'お茶はいかがですか？', '丁寧な勧め Would you like ~?'],
  ['k4_6_g5', 'I am looking forward to it.', 'それをとても楽しみにしています。', '英検4級メールの定番結び'],
  ['k4_6_g6', 'Please call me back soon.', 'すぐ折り返し電話してください。', '電話会話の頻出表現']
  ]
  },

  {
  id: 'k4_7', grade: '4', title: 'Unit 4-7：不規則動詞・多義語・ひっかけ対策',
  words: [
  ['k4_7_w1', 'taught', '教えた'], ['k4_7_w2', 'thought', '考えた'], ['k4_7_w3', 'brought', '持ってきた'],
  ['k4_7_w4', 'miss', '乗り遅れる・恋しい'], ['k4_7_w5', 'save', '保存する・助ける'], ['k4_7_w6', 'leave', '出発する・残す']
  ],
  idioms: [
  ['k4_7_i1', 'be born in', '〜で生まれる'], ['k4_7_i2', 'get back', '戻る'], ['k4_7_i3', 'put on', '身につける・着る'],
  ['k4_7_i4', 'take off', '脱ぐ・離陸する'], ['k4_7_i5', 'wake up', '目を覚ます'], ['k4_7_i6', 'be full of', '〜でいっぱいだ']
  ],
  grammar: [
  ['k4_7_g1', 'She taught us math last year.', '彼女は去年私たちに数学を教えた。', 'teach の過去形は taught'],
  ['k4_7_g2', 'I left Tokyo at nine.', '9時に東京を出発しました。', 'leave の過去形は left'],
  ['k4_7_g3', 'Do not miss the last train.', '終電に乗り遅れないで。', 'miss（逃す・乗り遅れる）'],
  ['k4_7_g4', 'Please put on your coat.', 'コートを着てください。', 'put on（着る）↔ take off（脱ぐ）'],
  ['k4_7_g5', 'The box is full of books.', 'その箱は本でいっぱいです。', 'be full of（〜でいっぱい）'],
  ['k4_7_g6', 'He was born in Osaka.', '彼は大阪で生まれました。', 'be born in（〜で生まれる）']
  ]
  },
  {
  id: 'k4_8', grade: '4', title: 'Unit 4-8：長文・掲示板・案内文の頻出語彙',
  words: [
  ['k4_8_w1', 'notice', 'お知らせ・掲示'], ['k4_8_w2', 'schedule', '予定表'], ['k4_8_w3', 'museum', '博物館'],
  ['k4_8_w4', 'volunteer', 'ボランティア'], ['k4_8_w5', 'free', '無料の・自由な'], ['k4_8_w6', 'closed', '閉まった']
  ],
  idioms: [
  ['k4_8_i1', 'for free', '無料で'], ['k4_8_i2', 'open from', '〜から開いている'], ['k4_8_i3', 'each other', 'お互いに'],
  ['k4_8_i4', 'hundreds of', '何百もの'], ['k4_8_i5', 'be sure to', '必ず〜する'], ['k4_8_i6', 'sign up for', '〜に申し込む']
  ],
  grammar: [
  ['k4_8_g1', 'This museum is free for students.', 'この博物館は学生無料です。', '掲示板頻出：free（無料）'],
  ['k4_8_g2', 'The shop is closed on Tuesdays.', 'その店は火曜日定休です。', '曜日＋s＝毎週〜曜日'],
  ['k4_8_g3', 'You can sign up online today.', '今日オンラインで申し込めます。', 'sign up（申し込む）'],
  ['k4_8_g4', 'They helped each other very much.', '彼らはお互いにとても助け合いました。', 'each other（お互いに）'],
  ['k4_8_g5', 'Be sure to bring your ticket.', '必ずチケットを持参してください。', '案内文の Be sure to ~'],
  ['k4_8_g6', 'Hundreds of people came here.', '何百人もの人がここへ来ました。', 'hundreds of + 複数名詞']
  ]
  },

  // ==================== 英検3級（全8単元・144問） ====================
  {
  id: 'k3_1', grade: '3', title: 'Unit 3-1：受け身（受動態）とSVOC文型',
  words: [
  ['k3_1_w1', 'spoken', '話される'], ['k3_1_w2', 'written', '書かれた'], ['k3_1_w3', 'built', '建てられた'],
  ['k3_1_w4', 'invited', '招待された'], ['k3_1_w5', 'invented', '発明された'], ['k3_1_w6', 'language', '言語']
  ],
  idioms: [
  ['k3_1_i1', 'be made of', '〜で作られている'], ['k3_1_i2', 'be known for', '〜で知られている'], ['k3_1_i3', 'be interested in', '〜に興味がある'],
  ['k3_1_i4', 'be surprised at', '〜に驚く'], ['k3_1_i5', 'be covered with', '〜で覆われている'], ['k3_1_i6', 'make me happy', '私を幸せにする']
  ],
  grammar: [
  ['k3_1_g1', 'English is spoken in Australia.', 'オーストラリアでは英語が話されます。', '現在受動態 is/are + 過去分詞'],
  ['k3_1_g2', 'This temple was built in 1600.', 'この寺は1600年に建てられました。', '過去受動態 was/were + 過去分詞'],
  ['k3_1_g3', 'Was this letter written by Ken?', 'この手紙はケンによって書かれましたか？', '受動態の疑問文＋by'],
  ['k3_1_g4', 'I am interested in history.', '私は歴史に興味があります。', 'by以外の前置詞を使う受身熟語'],
  ['k3_1_g5', 'The song makes me happy.', 'その歌は私を幸せにします。', 'make + O + 形容詞（SVOC）'],
  ['k3_1_g6', 'Everyone calls this dog Pochi.', 'みんなこの犬をポチと呼びます。', 'call + O + C（OをCと呼ぶ）']
  ]
  },
  {
  id: 'k3_2', grade: '3', title: 'Unit 3-2：現在完了（経験・継続・完了）',
  words: [
  ['k3_2_w1', 'already', 'すでに'], ['k3_2_w2', 'since', '〜以来'], ['k3_2_w3', 'never', '一度も〜ない'],
  ['k3_2_w4', 'before', '以前に'], ['k3_2_w5', 'foreign', '外国の'], ['k3_2_w6', 'twice', '2回']
  ],
  idioms: [
  ['k3_2_i1', 'have been to', '〜へ行ったことがある'], ['k3_2_i2', 'how long', 'どのくらいの間'], ['k3_2_i3', 'for five years', '5年間'],
  ['k3_2_i4', 'since last year', '去年からずっと'], ['k3_2_i5', 'just finished', 'ちょうど終えた'], ['k3_2_i6', 'not yet', 'まだ〜ない']
  ],
  grammar: [
  ['k3_2_g1', 'I have lived here for ten years.', '私は10年間ここに住んでいます。', '継続用法 have + p.p. + for'],
  ['k3_2_g2', 'She has been to London twice.', '彼女はロンドンへ2回行ったことがある。', '経験用法 has been to'],
  ['k3_2_g3', 'Have you ever seen snow?', '今までに雪を見たことがありますか？', '経験の疑問文 Have you ever ~?'],
  ['k3_2_g4', 'He has already done his work.', '彼はすでに仕事を終えました。', '完了用法 has already + p.p.'],
  ['k3_2_g5', 'I have not read it yet.', '私はまだそれを読んでいません。', '完了否定 not ~ yet'],
  ['k3_2_g6', 'How long have you known him?', '彼とどのくらい知り合いですか？', '継続期間を尋ねる How long']
  ]
  },
  {
  id: 'k3_3', grade: '3', title: 'Unit 3-3：不定詞の応用（It is / ask人to / 疑問詞+to）',
  words: [
  ['k3_3_w1', 'necessary', '必要な'], ['k3_3_w2', 'useful', '役に立つ'], ['k3_3_w3', 'possible', '可能な'],
  ['k3_3_w4', 'advice', '助言'], ['k3_3_w5', 'choose', '選ぶ'], ['k3_3_w6', 'solve', '解決する']
  ],
  idioms: [
  ['k3_3_i1', 'how to', '〜の仕方'], ['k3_3_i2', 'what to', '何を〜すべきか'], ['k3_3_i3', 'where to', 'どこへ〜すべきか'],
  ['k3_3_i4', 'tell him to', '彼に〜するよう言う'], ['k3_3_i5', 'ask her to', '彼女に〜するよう頼む'], ['k3_3_i6', 'too tired to', '疲れすぎて〜できない']
  ],
  grammar: [
  ['k3_3_g1', 'It is important to study English.', '英語を勉強することは大切です。', '形式主語 It is + 形容詞 + to'],
  ['k3_3_g2', 'It is fun for me to cook.', '私にとって料理は楽しいです。', 'It is + 形容詞 + for 人 + to'],
  ['k3_3_g3', 'I know how to use this app.', 'このアプリの使い方を知っています。', '疑問詞 + to 不定詞'],
  ['k3_3_g4', 'She told me to wait here.', '彼女は私にここで待つよう言った。', 'tell + 人 + to 不定詞'],
  ['k3_3_g5', 'I want you to help us.', 'あなたに私たちを手伝ってほしい。', 'want + 人 + to 不定詞'],
  ['k3_3_g6', 'He was too tired to walk.', '彼は疲れすぎて歩けなかった。', 'too ~ to ...（〜すぎて…できない）']
  ]
  },
  {
  id: 'k3_4', grade: '3', title: 'Unit 3-4：関係代名詞（who/which/that）と分詞修飾',
  words: [
  ['k3_4_w1', 'volunteer', 'ボランティア'], ['k3_4_w2', 'festival', '祭り'], ['k3_4_w3', 'painting', '絵画'],
  ['k3_4_w4', 'scientist', '科学者'], ['k3_4_w5', 'neighbor', '近所の人'], ['k3_4_w6', 'novel', '小説']
  ],
  idioms: [
  ['k3_4_i1', 'the girl who', '〜する少女'], ['k3_4_i2', 'the book which', '〜な本'], ['k3_4_i3', 'the man running', '走っている男性'],
  ['k3_4_i4', 'a cake made by', '〜によって作られたケーキ'], ['k3_4_i5', 'a town called', '〜と呼ばれる町'], ['k3_4_i6', 'the song that', '〜という歌']
  ],
  grammar: [
  ['k3_4_g1', 'I have a friend who lives there.', 'そこに住んでいる友だちがいます。', '主格の関係代名詞 who（先行詞＝人）'],
  ['k3_4_g2', 'This is the book which I bought.', 'これが私の買った本です。', '目的格の関係代名詞 which（先行詞＝物）'],
  ['k3_4_g3', 'The boy running over there is Ken.', 'あそこを走っている少年はケンです。', '現在分詞(~ing)の後置修飾'],
  ['k3_4_g4', 'This is a picture painted by her.', 'これは彼女が描いた絵です。', '過去分詞の後置修飾（〜された）'],
  ['k3_4_g5', 'I like the music that he plays.', '彼が演奏する音楽が好きです。', '関係代名詞 that'],
  ['k3_4_g6', 'Look at the dog sleeping now.', '今眠っている犬を見てください。', '名詞 + 現在分詞（〜している名詞）']
  ]
  },
  {
  id: 'k3_5', grade: '3', title: 'Unit 3-5：間接疑問文・so〜that・重要熟語',
  words: [
  ['k3_5_w1', 'wonder', '〜かなと思う'], ['k3_5_w2', 'believe', '信じる'], ['k3_5_w3', 'environment', '環境'],
  ['k3_5_w4', 'culture', '文化'], ['k3_5_w5', 'experience', '経験'], ['k3_5_w6', 'future', '未来']
  ],
  idioms: [
  ['k3_5_i1', 'used to', '以前は〜していた'], ['k3_5_i2', 'had better', '〜したほうがよい'], ['k3_5_i3', 'so busy that', 'とても忙しいので〜'],
  ['k3_5_i4', 'instead of', '〜の代わりに'], ['k3_5_i5', 'depend on', '〜に頼る・次第である'], ['k3_5_i6', 'take part in', '〜に参加する']
  ],
  grammar: [
  ['k3_5_g1', "I don't know where he lives.", '彼がどこに住んでいるか知りません。', '間接疑問文：疑問詞 + 主語 + 動詞'],
  ['k3_5_g2', 'Tell me what you want to do.', '何をしたいか私に教えてください。', '間接疑問文 what + S + V'],
  ['k3_5_g3', 'I wonder if she will come.', '彼女が来るかどうか気になります。', '接続詞 if（〜かどうか）'],
  ['k3_5_g4', 'He was so kind that I cried.', '彼がとても親切なので泣いてしまった。', 'so ~ that ...（とても〜なので…）'],
  ['k3_5_g5', 'I used to play soccer here.', '以前はここでサッカーをしていました。', 'used to + 原形（過去の習慣）'],
  ['k3_5_g6', 'You had better take a rest.', '休んだほうがいいですよ。', 'had better + 原形']
  ]
  },
  {
  id: 'k3_6', grade: '3', title: 'Unit 3-6：英検3級 ライティング＆面接 満点表現',
  words: [
  ['k3_6_w1', 'opinion', '意見'], ['k3_6_w2', 'reason', '理由'], ['k3_6_w3', 'agree', '賛成する'],
  ['k3_6_w4', 'example', '例'], ['k3_6_w5', 'health', '健康'], ['k3_6_w6', 'hobby', '趣味']
  ],
  idioms: [
  ['k3_6_i1', 'in my opinion', '私の意見では'], ['k3_6_i2', 'for example', '例えば'], ['k3_6_i3', 'for these reasons', 'これらの理由で'],
  ['k3_6_i4', 'first of all', 'まず最初に'], ['k3_6_i5', 'thank you for', '〜をありがとう'], ['k3_6_i6', 'I think that', '〜だと思います']
  ],
  grammar: [
  ['k3_6_g1', 'I think that students should read.', '生徒は読書すべきだと思います。', '英検3級英作文：主張の定番文'],
  ['k3_6_g2', 'I have two reasons for this.', 'これには2つの理由があります。', '英検3級英作文：理由導入の型'],
  ['k3_6_g3', 'First, it is good for our health.', '第一に、健康に良いからです。', '英検3級英作文：理由1の型'],
  ['k3_6_g4', 'Second, we can learn new things.', '第二に、新しいことを学べます。', '英検3級英作文：理由2の型'],
  ['k3_6_g5', 'For these reasons, I agree with it.', 'これらの理由で私は賛成です。', '英検3級英作文：結びの定番文'],
  ['k3_6_g6', 'Thank you for your kind email.', '親切なメールをありがとう。', '英検3級Eメール問題の定番冒頭']
  ]
  },
  {
  id: 'k3_7', grade: '3', title: 'Unit 3-7：不規則変化・多義語・接続表現',
  words: [
  ['k3_7_w1', 'chosen', '選ばれた'], ['k3_7_w2', 'broken', '壊れた'], ['k3_7_w3', 'forgotten', '忘れられた'],
  ['k3_7_w4', 'however', 'しかしながら'], ['k3_7_w5', 'therefore', 'それゆえに'], ['k3_7_w6', 'though', '〜だけれども']
  ],
  idioms: [
  ['k3_7_i1', 'by the way', 'ところで'], ['k3_7_i2', 'at first', '最初は'], ['k3_7_i3', 'at last', 'ついに'],
  ['k3_7_i4', 'in addition', 'さらに'], ['k3_7_i5', 'no longer', 'もはや〜ない'], ['k3_7_i6', 'on the other hand', '他方では']
  ],
  grammar: [
  ['k3_7_g1', 'This cup was broken by him.', 'このカップは彼に壊されました。', 'break - broke - broken'],
  ['k3_7_g2', 'I have never forgotten your name.', 'あなたの名前を忘れたことはありません。', 'forget - forgot - forgotten'],
  ['k3_7_g3', 'It rained, however we went out.', '雨が降ったが外出した。', '逆接の however'],
  ['k3_7_g4', 'Though he was tired, he smiled.', '疲れていたけれど彼は笑った。', '譲歩の接続詞 though'],
  ['k3_7_g5', 'You should check it at first.', '最初はそれを確かめるべきです。', 'at first（最初は）'],
  ['k3_7_g6', 'We arrived at the station at last.', 'ついに駅に到着しました。', 'at last（ついに）']
  ]
  },
  {
  id: 'k3_8', grade: '3', title: 'Unit 3-8：長文読解・科学・社会・環境語彙',
  words: [
  ['k3_8_w1', 'protect', '守る・保護する'], ['k3_8_w2', 'reduce', '減らす'], ['k3_8_w3', 'recycle', 'リサイクルする'],
  ['k3_8_w4', 'discover', '発見する'], ['k3_8_w5', 'develop', '発達させる・開発する'], ['k3_8_w6', 'community', '地域社会']
  ],
  idioms: [
  ['k3_8_i1', 'all over the world', '世界中で'], ['k3_8_i2', 'such as', '例えば〜のような'], ['k3_8_i3', 'more and more', 'ますます多くの'],
  ['k3_8_i4', 'be able to', '〜することができる'], ['k3_8_i5', 'in order to', '〜するために'], ['k3_8_i6', 'as a result', 'その結果']
  ],
  grammar: [
  ['k3_8_g1', 'We must protect our environment.', '私たちは環境を守らなければなりません。', '長文読解頻出：protect'],
  ['k3_8_g2', 'People use plastic bags less now.', '今はレジ袋をあまり使わなくなった。', '環境テーマの現在文'],
  ['k3_8_g3', 'This city is known around the world.', 'この街は世界中で知られています。', 'around / all over the world'],
  ['k3_8_g4', 'Many animals live in this forest.', '多くの動物がこの森に住んでいます。', '自然・動物テーマの読解文'],
  ['k3_8_g5', 'We need to save water every day.', '毎日水を節約する必要があります。', 'need to + save（節約する）'],
  ['k3_8_g6', 'More and more tourists visit Japan.', 'ますます多くの観光客が日本を訪れます。', 'more and more + 複数名詞']
  ]
  }
    ];

    const EIKEN_EXAM_DATA = {
  '5': {
  vocab: [
  { id: 'ev5_1', q: 'A: Are you good (   ) soccer?\nB: Yes, I play it every day.', opts: ['at', 'on', 'to', 'of'], ans: 0, exp: '手がかりは前の good と後ろの soccer。熟語 be good at「〜が得意だ」なので at を選びます。', full: 'Are you good at soccer?' },
  { id: 'ev5_2', q: 'My sister (   ) the piano very well.', opts: ['play', 'plays', 'playing', 'to play'], ans: 1, exp: '主語 My sister は三人称単数（he / she / it / 1人の人など）なので plays。', full: 'My sister plays the piano very well.' },
  { id: 'ev5_3', q: 'A: (   ) is your birthday?\nB: It is May 5th.', opts: ['Where', 'Who', 'When', 'Whose'], ans: 2, exp: '日付（いつ）を尋ねているので When。', full: 'When is your birthday?' },
  { id: 'ev5_4', q: 'A: Here you are.\nB: (   )', opts: ["You're welcome.", 'Thank you very much.', 'See you later.', 'Good morning.'], ans: 1, exp: '手がかりは A の Here you are.（はい、どうぞ）。物を渡されたときの返答なので Thank you very much. を選びます。', full: 'Thank you very much.' },
  { id: 'ev5_5', q: 'There (   ) two libraries in this town.', opts: ['is', 'am', 'are', 'be'], ans: 2, exp: '後ろが two libraries（複数）なので are。', full: 'There are two libraries in this town.' },
  { id: 'ev5_6', q: 'A: (   ) you swim?\nB: Yes, I can swim fast.', opts: ['Do', 'Are', 'Can', 'Does'], ans: 2, exp: 'Bが Yes, I can と答えているので Can。', full: 'Can you swim?' },
  { id: 'ev5_7', q: 'Ken is (   ) an email to his friend now.', opts: ['write', 'writes', 'wrote', 'writing'], ans: 3, exp: '考え方：手がかりは now（今）と is。今していることは「is + -ing（現在進行形）」。write は最後の e を取って writing にします。now があるので過去形 wrote は使いません。', full: 'Ken is writing an email to his friend now.' },
  { id: 'ev5_8', q: 'A: How (   ) is this umbrella?\nB: It is 800 yen.', opts: ['many', 'much', 'old', 'tall'], ans: 1, exp: '手がかりは B の 800 yen（800円・値段）。値段を聞くときは How much なので much を選びます。', full: 'How much is this umbrella?' },
  { id: 'ev5_9', q: 'She goes to school (   ) foot every morning.', opts: ['by', 'in', 'on', 'at'], ans: 2, exp: '手がかりは後ろの foot。「徒歩で」は on foot なので on を選びます（乗り物のときは by bus など）。', full: 'She goes to school on foot every morning.' },
  { id: 'ev5_10', q: 'Please (   ) the window. It is hot here.', opts: ['open', 'opens', 'opening', 'to open'], ans: 0, exp: '手がかりは前の Please。「窓を開けてください」と丁寧にお願いする文なので動詞の原形 open を選びます。', full: 'Please open the window.' },
  { id: 'ev5_11', q: 'A: What time do you get up?\nB: I usually get up (   ) six.', opts: ['on', 'in', 'at', 'for'], ans: 2, exp: '手がかりは後ろの six（6時・時刻）。時刻の前には at を置くので at を選びます。', full: 'I usually get up at six.' },
  { id: 'ev5_12', q: 'I want (   ) visit Kyoto next summer.', opts: ['for', 'to', 'at', 'of'], ans: 1, exp: '手がかりは前の want と後ろの visit（動詞の原形）。「〜したい」は want to + 原形 なので to を選びます。', full: 'I want to visit Kyoto next summer.' },
  { id: 'ev5_13', q: 'A: (   ) bag is this?\nB: It is Ken\'s bag.', opts: ['Who', 'Whose', 'Where', 'When'], ans: 1, exp: '手がかりは B の Ken\'s bag（ケンのカバン・持ち主）。「だれの〜」と尋ねるときは Whose を選びます。', full: 'Whose bag is this?' },
  { id: 'ev5_14', q: 'We do not (   ) school on Sundays.', opts: ['go', 'goes', 'go to', 'going'], ans: 2, exp: '手がかりは前の do not と後ろの school。「学校へ行く」は go to school なので go to を選びます。', full: 'We do not go to school on Sundays.' },
  { id: 'ev5_15', q: 'A: How (   ) is your brother?\nB: He is ten years old.', opts: ['old', 'many', 'much', 'long'], ans: 0, exp: '手がかりは B の ten years old（10歳・年齢）。年齢を聞くときは How old を選びます。', full: 'How old is your brother?' },
  { id: 'ev5_16', q: 'My father (   ) a teacher at a junior high school.', opts: ['am', 'are', 'is', 'be'], ans: 2, exp: 'My father は三人称単数（he / she / it / 1人の人など）なので be動詞は is。', full: 'My father is a teacher at a junior high school.' },
  { id: 'ev5_17', q: 'A: (   ) play tennis after school!\nB: Sounds good!', opts: ['Please', "Let's", 'Are', 'Does'], ans: 1, exp: '手がかりは B の Sounds good!（いいね！）と後ろの play（原形）。「〜しよう！」と誘うときは Let\'s を選びます。', full: "Let's play tennis after school!" },
  { id: 'ev5_18', q: 'How many (   ) do you have in your bag?', opts: ['book', 'books', 'a book', 'the book'], ans: 1, exp: '手がかりは前の How many。「いくつ〜」と数を聞くので後ろの名詞は複数形 books にします。', full: 'How many books do you have in your bag?' },
  { id: 'ev5_19', q: 'A: Thank you for your help.\nB: (   )', opts: ["You're welcome.", 'I am fine.', 'See you.', 'Good night.'], ans: 0, exp: '手がかりは A の Thank you for your help.（手伝ってくれてありがとう）。お礼への返答なので You\'re welcome. を選びます。', full: "You're welcome." },
  { id: 'ev5_20', q: 'Does Yumi (   ) math every day?', opts: ['study', 'studies', 'studying', 'studied'], ans: 0, exp: '手がかりは文頭の Does。Does を使う疑問文では動詞の -s/-es を戻して原形 study にします。', full: 'Does Yumi study math every day?' },
  { id: 'ev5_21', q: 'My birthday is (   ) August.', opts: ['on', 'at', 'in', 'to'], ans: 2, exp: '手がかりは後ろの August（8月・月）。月の前には in を置くので in を選びます（曜日のときは on）。', full: 'My birthday is in August.' },
  { id: 'ev5_22', q: 'A: (   ) is the weather today?\nB: It is sunny.', opts: ['Where', 'How', 'Who', 'Which'], ans: 1, exp: '手がかりは B の It is sunny.（晴れです・天気）。天気を尋ねるときは How is the weather? なので How を選びます。', full: 'How is the weather today?' },
  { id: 'ev5_23', q: 'Don\'t (   ) in the library.', opts: ['run', 'runs', 'running', 'to run'], ans: 0, exp: '手がかりは文頭の Don\'t。「〜してはいけない」という禁止の文なので動詞の原形 run を選びます。', full: "Don't run in the library." },
  { id: 'ev5_24', q: 'She likes (   ) comic books at home.', opts: ['read', 'reads', 'reading', 'to reading'], ans: 2, exp: '考え方：手がかりは前の likes。like の後ろに動作を続けるときは -ing 形にして「〜することが好き」にします。', full: 'She likes reading comic books at home.' }
  ],
  order: [
  { id: 'eo5_1', ja: '何時に家を出ますか？', chunks: ['What time', 'do', 'you', 'leave', 'home?'], ans: 'What time do you leave home?', exp: 'What time + do + 主語 + 原形 の語順です。' },
  { id: 'eo5_2', ja: 'あの背の高い少年は誰ですか？', chunks: ['Who', 'is', 'that', 'tall', 'boy?'], ans: 'Who is that tall boy?', exp: 'Who + be動詞 + 主語（that tall boy）。' },
  { id: 'eo5_3', ja: 'ケンは毎日理科を熱心に勉強します。', chunks: ['Ken', 'studies', 'science', 'hard', 'every day.'], ans: 'Ken studies science hard every day.', exp: '主語(Ken)＋動詞(studies)＋目的語(science)＋副詞(hard＝熱心に)＋時(every day＝毎日)。動詞の様子を表す副詞 hard（熱心に）は目的語 science の後ろに置き、時を表す every day（毎日）は文末に置きます。' },
  { id: 'eo5_4', ja: '一緒に公園へ行きましょう。', chunks: ["Let's", 'go', 'to', 'the park', 'together.'], ans: "Let's go to the park together.", exp: "Let's + 動詞の原形 + to + 場所 + together。副詞 together（一緒に）は場所句の後ろ（文末）に置きます。" },
  { id: 'eo5_5', ja: '私は今、かばんを探しています。', chunks: ['I', 'am', 'looking', 'for', 'my bag now.'], ans: 'I am looking for my bag now.', exp: 'be + looking for（〜を探している）+ 名詞。時を表す副詞 now（今）は文末に置きます。' },
  { id: 'eo5_6', ja: '机の下に猫が1匹います。', chunks: ['There', 'is', 'a cat', 'under', 'the desk.'], ans: 'There is a cat under the desk.', exp: 'There is + 単数名詞 + 場所。' },
  { id: 'eo5_7', ja: '彼女は英語をとても上手に話します。', chunks: ['She', 'speaks', 'English', 'very', 'well.'], ans: 'She speaks English very well.', exp: '主語 + 動詞 + 目的語 + 副詞（very well＝とても上手に）。動詞の様子を表す様態の副詞句は目的語の後ろ（文末）に置きます。' },
  { id: 'eo5_8', ja: 'どれがあなたの自転車ですか？', chunks: ['Which', 'is', 'your', 'bicycle?'], ans: 'Which is your bicycle?', exp: '選択を尋ねる Which + is ~?' }
  ],
  reading: [
  {
  id: 'er5_1',
  title: '【掲示板】City Library News',
  passage: 'Welcome to Midori Library!\nOpen: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.\nClosed: Mondays\nNotice: We have a new English book corner on the second floor. Students can borrow five books for two weeks. Please do not eat or drink in the library.',
  questions: [
  { id: 'er5_1a', q: 'When is Midori Library closed?', opts: ['On Sundays', 'On Mondays', 'On Tuesdays', 'Every day'], ans: 1, exp: "【正解の理由】Closed: Mondays とあるので On Mondays が正解。【日本語訳】休館日：月曜日。【考え方】掲示の Open（開館）と Closed（休館）の行を区別し、設問の closed に合う Closed の行を読む。【熟語・構文】be closed（閉まっている）／Tuesday - Sunday（火曜日から日曜日まで）。【バツの理由】0 On Sundays：開館日 Tuesday - Sunday の最後の曜日と取り違えさせる。2 On Tuesdays：開館日の最初の曜日と取り違えさせる。3 Every day：開館時間（9:00 a.m. to 6:00 p.m.）が書かれているので逆の内容。" },
  { id: 'er5_1b', q: 'How many books can students borrow?', opts: ['Two books', 'Three books', 'Five books', 'Six books'], ans: 2, exp: "【正解の理由】Students can borrow five books for two weeks. とあるので Five books が正解。【日本語訳】生徒は本を5冊、2週間借りられます。【考え方】設問の How many books を見たら、本文で books の直前にある数を読む。同じ文の two weeks と区別する。【熟語・構文】can ＋動詞の原形（～できる）／for ＋期間（～の間）。【バツの理由】0 Two books：期間の two weeks と取り違えさせる。1 Three books：本文に出てこない。3 Six books：閉館時刻 6:00 p.m. の6を使ったひっかけ。" }
  ]
  },
  {
  id: 'er5_2',
  title: '【Eメール】From Tom to Yuki',
  passage: 'Hi Yuki,\nHow are you? I am in Hokkaido with my family now. The weather is sunny and cool. We visit a big farm every morning and drink fresh milk. Every afternoon we see many flowers in Furano. I want to buy a nice present for you!\nBest,\nTom',
  questions: [
  { id: 'er5_2a', q: 'Who is Tom in Hokkaido with?', opts: ['His friends', 'His teacher', 'His family', 'Yuki'], ans: 2, exp: "【正解の理由】I am in Hokkaido with my family now. とあるので His family が正解。【日本語訳】私は今、家族と北海道にいます。【考え方】設問の Who … with を見たら、本文で Hokkaido を探し、with の後ろを読む。【熟語・構文】be in ＋場所（～にいる）／with ～（～と一緒に）。【バツの理由】0 His friends：本文に出てこない。1 His teacher：本文に出てこない。3 Yuki：メールの相手で、一緒にはいない。おみやげを買う相手（for you）と取り違えさせる。" },
  { id: 'er5_2b', q: 'What does Tom do every morning?', opts: ['He visits a farm.', 'He sees flowers.', 'He buys a present.', 'He writes to his teacher.'], ans: 0, exp: "【正解の理由】We visit a big farm every morning and drink fresh milk. とあるので He visits a farm. が正解。【日本語訳】私たちは毎朝、大きな農場を訪れて新鮮な牛乳を飲みます。【考え方】設問の every morning を本文で探す。every morning（毎朝）と Every afternoon（毎日午後）の出来事を区別する。【熟語・構文】visit ～（～を訪れる）／every morning（毎朝）。主語が He なので選択肢では三単現の s が付いて visits になる。【バツの理由】1 He sees flowers.：Every afternoon（毎日午後）にすることと取り違えさせる。2 He buys a present.：I want to buy（買いたい）とあり、毎朝していることではない。3 He writes to his teacher.：本文に出てこない。メールを書いていること自体から連想させる。" }
  ]
  },
  {
  id: 'er5_3',
  title: '【短い説明文】Kenta\'s Weekend',
  passage: 'Kenta is a junior high school student. He likes music very much. He plays the guitar in the school club after school. On Saturdays, he usually goes to a music shop near the station with his brother. They listen to new CDs together.',
  questions: [
  { id: 'er5_3a', q: 'What instrument does Kenta play?', opts: ['The piano', 'The guitar', 'The violin', 'The drums'], ans: 1, exp: "【正解の理由】He plays the guitar in the school club after school. とあるので The guitar が正解。【日本語訳】彼は放課後、学校のクラブでギターを弾きます。【考え方】設問の instrument（楽器）を見たら、本文で plays the を探し、その後ろを読む。【熟語・構文】play the ＋楽器（～を演奏する）。主語が He なので plays。【バツの理由】0 The piano：本文に出てこない楽器。2 The violin：本文に出てこない楽器。3 The drums：本文に出てこない。音楽のクラブから連想させる楽器。" },
  { id: 'er5_3b', q: 'Where does Kenta usually go on Saturdays?', opts: ['To the library', 'To the park', 'To a music shop', 'To his friend\'s house'], ans: 2, exp: "【正解の理由】On Saturdays, he usually goes to a music shop near the station with his brother. とあるので To a music shop が正解。【日本語訳】土曜日には、彼はたいてい兄（弟）と駅の近くの音楽店に行きます。【考え方】設問の Saturdays を本文で探し、goes to の後ろを読む。【熟語・構文】go to ～（～へ行く）／on ＋曜日の複数形（毎週～曜日に）。【バツの理由】0 To the library：本文に出てこない。1 To the park：本文に出てこない。3 To his friend's house：本文に出てこない。一緒に行くのは友だちではなく兄（弟）。" }
  ]
  },
  {
  id: 'er5_4',
  title: '【ポスター】Summer Music Festival',
  passage: 'Come to the Summer Music Festival!\nDate: Sunday, July 20\nTime: 1:00 p.m. - 4:00 p.m.\nPlace: Aoba Park Stage\nFree for elementary and junior high school students! Adults: 500 yen. You can listen to five school bands and eat ice cream.',
  questions: [
  { id: 'er5_4a', q: 'How much is it for junior high school students?', opts: ['Free', '200 yen', '500 yen', '1,000 yen'], ans: 0, exp: "【正解の理由】Free for elementary and junior high school students! とあるので Free が正解。【日本語訳】小学生と中学生は無料です！【考え方】設問の junior high school students を本文で探し、その前後にある料金を読む。【熟語・構文】free for ～（～は無料）。【バツの理由】1 200 yen：本文に出てこない金額。2 500 yen：Adults（大人）の料金と取り違えさせる。3 1,000 yen：本文に出てこない金額。" },
  { id: 'er5_4b', q: 'When does the festival start?', opts: ['At 10:00 a.m.', 'At 1:00 p.m.', 'At 4:00 p.m.', 'At 5:00 p.m.'], ans: 1, exp: "【正解の理由】Time: 1:00 p.m. - 4:00 p.m. とあるので、始まりの時刻 At 1:00 p.m. が正解。【日本語訳】時間：午後1時～午後4時。【考え方】設問の start（始まる）を見たら、Time の行の - の左側（始まりの時刻）を読む。右側は終わりの時刻。【熟語・構文】A - B（A から B まで）。【バツの理由】0 At 10:00 a.m.：本文に出てこない時刻。2 At 4:00 p.m.：終わりの時刻と取り違えさせる。3 At 5:00 p.m.：本文に出てこない時刻。" }
  ]
  },
  {
  id: 'er5_5',
  title: '【日記】Mina\'s Pet',
  passage: 'I have a small white rabbit named Mochi. Mochi loves carrots and apples. Every morning before school, I give Mochi fresh water and vegetables. On sunny days, I play with Mochi in our garden. Mochi can jump very high!',
  questions: [
  { id: 'er5_5a', q: 'What kind of animal is Mochi?', opts: ['A dog', 'A cat', 'A rabbit', 'A bird'], ans: 2, exp: "【正解の理由】I have a small white rabbit named Mochi. とあるので A rabbit が正解。【日本語訳】私はモチという名前の小さな白いウサギを飼っています。【考え方】設問の Mochi を本文で探し、named Mochi の前の名詞を読む。【熟語・構文】A named B（B という名前の A）。【バツの理由】0 A dog：本文に出てこない。よくあるペットで迷わせる。1 A cat：本文に出てこない。3 A bird：Mochi can jump very high（とても高く跳べる）から、空を飛ぶ動物を連想させるひっかけ。" },
  { id: 'er5_5b', q: 'When does Mina give Mochi water?', opts: ['Every morning', 'After school', 'Every night', 'Only on Sundays'], ans: 0, exp: "【正解の理由】Every morning before school, I give Mochi fresh water and vegetables. とあるので Every morning が正解。【日本語訳】毎朝学校へ行く前に、私はモチに新鮮な水と野菜をあげます。【考え方】設問の water を本文で探し、その文の時を表すことば（Every morning before school）を読む。【熟語・構文】give ＋人・動物＋物（～に…をあげる）／before school（学校の前に）。【バツの理由】1 After school：before school を after と取り違えさせる。2 Every night：本文に出てこない。3 Only on Sundays：On sunny days（晴れた日）を Sundays と見まちがえさせるひっかけ。" }
  ]
  },
  {
  id: 'er5_6',
  title: '【会話メモ】At the Cafe',
  passage: 'Menu:\nOrange Juice: 300 yen\nHot Tea: 250 yen\nCheese Sandwich: 400 yen\nChocolate Cake: 350 yen\nSpecial Set: Any drink + Cake = 500 yen (Save 100-150 yen!)',
  questions: [
  { id: 'er5_6a', q: 'How much is a Cheese Sandwich?', opts: ['250 yen', '300 yen', '350 yen', '400 yen'], ans: 3, exp: "【正解の理由】Cheese Sandwich: 400 yen とあるので 400 yen が正解。【日本語訳】チーズサンドイッチ：400円。【考え方】メニューは「品名: 値段」の形。設問の Cheese Sandwich と同じ品名を探し、コロンの後ろを読む。【熟語・構文】How much is ～?（～はいくらですか）。【バツの理由】0 250 yen：Hot Tea の値段と取り違えさせる。1 300 yen：Orange Juice の値段と取り違えさせる。2 350 yen：Chocolate Cake の値段と取り違えさせる。" },
  { id: 'er5_6b', q: 'How much is Orange Juice and Chocolate Cake with the Special Set?', opts: ['450 yen', '500 yen', '600 yen', '650 yen'], ans: 1, exp: "【正解の理由】Special Set: Any drink + Cake = 500 yen とあり、Orange Juice は drink に、Chocolate Cake は Cake にあたるので 500 yen が正解。【日本語訳】スペシャルセット：好きな飲み物＋ケーキ＝500円。【考え方】設問に with the Special Set とあるので、別々の値段を足すのではなく、セットの値段を探す。【熟語・構文】any ＋名詞（どの～でも）。【バツの理由】0 450 yen：本文に出てこない金額。セットは割引になるので、さらに安い金額で迷わせる。2 600 yen：Hot Tea（250円）と Chocolate Cake（350円）を足した金額と取り違えさせる。3 650 yen：Orange Juice（300円）と Chocolate Cake（350円）を別々に買ったときの合計で、セットを使わない場合の値段。" }
  ]
  }
  ],
  listening: [
  { id: 'el5_1', scene: 'clock7', audio: ['What time do you eat dinner, Ken?', 'I usually eat dinner at seven.', 'Question: What time does Ken eat dinner?'], script: 'A: What time do you eat dinner, Ken?\nB: I usually eat dinner at seven.\nQ: What time does Ken eat dinner?', scriptJa: 'A：ケン、何時に夕食を食べますか？ / B：たいてい7時に食べます。 / Q：ケンは何時に夕食を食べますか？', opts: ['At six', 'At seven', 'At eight', 'At nine'], ans: 1, exp: 'at seven（7時）と言っています。' },
  { id: 'el5_2', scene: 'map_left', audio: ['Excuse me, where is the post office?', 'Go straight and turn left at the bank.', 'Question: How does the person get to the post office?'], script: 'A: Excuse me, where is the post office?\nB: Go straight and turn left at the bank.\nQ: How does the person get to the post office?', scriptJa: 'A：すみません、郵便局はどこですか？ / B：まっすぐ行って銀行で左に曲がってください。 / Q：郵便局へはどう行きますか？', opts: ['Turn right at the bank.', 'Turn left at the bank.', 'Go back to the station.', 'Cross the park.'], ans: 1, exp: 'turn left at the bank（銀行で左に曲がる）です。' },
  { id: 'el5_3', audio: ['Do you have a brother, Lisa?', 'No, I have two sisters.', 'Question: How many sisters does Lisa have?'], script: 'A: Do you have a brother, Lisa?\nB: No, I have two sisters.\nQ: How many sisters does Lisa have?', scriptJa: 'A：リサ、兄弟（男の子）はいますか？ / B：いいえ、姉妹（女の子）が2人います。 / Q：リサには姉妹が何人いますか？', opts: ['One', 'Two', 'Three', 'None'], ans: 1, exp: 'two sisters（2人の姉妹）と言っています。' },
  { id: 'el5_4', scene: 'tree_boy', audio: ['Look at that boy under the tree. Who is he?', 'Oh, that is my cousin, Mike. He likes reading.', 'Question: Where is Mike?'], script: 'A: Look at that boy under the tree. Who is he?\nB: Oh, that is my cousin, Mike. He likes reading.\nQ: Where is Mike?', scriptJa: 'A：木の下のあの男の子を見て。彼は誰？ / B：ああ、あれはいとこのマイクだよ。 / Q：マイクはどこにいますか？', opts: ['In the library', 'Near the window', 'Under the tree', 'Behind the car'], ans: 2, exp: 'under the tree（木の下）です。' },
  { id: 'el5_5', audio: ['Can you play tennis now, Yumi?', "Sorry, I can't. I always help my mother at home on Sundays.", 'Question: What does Yumi do on Sundays?'], script: "A: Can you play tennis now, Yumi?\nB: Sorry, I can't. I always help my mother at home on Sundays.\nQ: What does Yumi do on Sundays?", scriptJa: 'A：ユミ、今テニスできる？ / B：ごめんね、できないの。日曜日はいつも家でお母さんを手伝っているの。 / Q：ユミは日曜日に何をしますか？', opts: ['Play tennis', 'Go to school', 'Help her mother', 'Visit her uncle'], ans: 2, exp: '1. 会話で "Sorry, I can\'t. I always help my mother at home on Sundays." と言っているため Help her mother が正解。 2. 和訳：ごめんね、できないの。日曜日はいつも家でお母さんを手伝っているの。 3. 探し方：断り（Sorry, I can\'t.）に続く理由の動詞と目的語を聞き取る。 4. 組み立て：always（いつも）＋ help my mother（母を手伝う）＋ at home（家で）＋ on Sundays（日曜日に）。 5. 誤答：Play tennis は誘われた内容で断っている。Go to school / Visit her uncle は会話に出ない。' },
  { id: 'el5_6', audio: ['How much is this red notebook?', 'It is two hundred yen.', 'Question: How much is the notebook?'], script: 'A: How much is this red notebook?\nB: It is two hundred yen.\nQ: How much is the notebook?', scriptJa: 'A：この赤いノートはいくらですか？ / B：200円です。 / Q：ノートはいくらですか？', opts: ['100 yen', '200 yen', '300 yen', '500 yen'], ans: 1, exp: 'two hundred yen（200円）です。' },
  { id: 'el5_7', audio: ['What is your favorite subject, Takashi?', 'I like science best because experiments are fun.', 'Question: What subject does Takashi like best?'], script: 'A: What is your favorite subject, Takashi?\nB: I like science best because experiments are fun.\nQ: What subject does Takashi like best?', scriptJa: 'A：タカシ、一番好きな教科（subject）は何ですか？ / B：理科が一番好きです。 / Q：タカシはどの教科が一番好きですか？', opts: ['Math', 'English', 'History', 'Science'], ans: 3, exp: 'like science best（理科が一番好き）です。' },
  { id: 'el5_8', scene: 'rain_umb', audio: ['How is the weather today?', 'It is raining now, so take your umbrella.', 'Question: What is the weather like today?'], script: 'A: How is the weather today?\nB: It is raining now, so take your umbrella.\nQ: What is the weather like today?', scriptJa: 'A：今日の天気はどうですか？ / B：いま雨が降っています。だから傘を持って行ってください。 / Q：今日の天気は何ですか？', opts: ['Sunny', 'Cloudy', 'Rainy', 'Snowy'], ans: 2, exp: 'It is raining now（雨が降っている）です。' }
  ],
  speaking: [
  { id: 'es5_1', q: 'What day of the week is it today?', model: 'It is Friday today. / It is Monday.', tip: 'It is + 曜日 today. で答えよう。' },
  { id: 'es5_2', q: 'What sport do you like?', model: 'I like soccer. / I like tennis very much.', tip: 'I like + スポーツ名. で即答しよう。' },
  { id: 'es5_3', q: 'How many people are there in your family?', model: 'There are four people in my family.', tip: 'There are + 数字 + people in my family.' },
  { id: 'es5_4', q: 'What time do you usually go to bed?', model: 'I usually go to bed at ten.', tip: 'I usually go to bed at + 時刻.' },
  { id: 'es5_5', q: 'Can you cook dinner?', model: 'Yes, I can. / No, I cannot.', tip: 'Can you ~? には Yes, I can. / No, I cannot.' }
  ]
  },
  '4': {
  vocab: [
  { id: 'ev4_1', q: 'We (   ) a great time at the beach last Sunday.', opts: ['have', 'has', 'had', 'having'], ans: 2, exp: 'last Sunday（先週の日曜日）があるので過去形 had。', full: 'We had a great time at the beach last Sunday.' },
  { id: 'ev4_2', q: 'She enjoys (   ) pictures in her free time.', opts: ['paint', 'to paint', 'painted', 'painting'], ans: 3, exp: '手がかりは前の enjoys。enjoy の後ろに動作を続けるときは -ing 形（動名詞）にして「〜することを楽しむ」にします（to paint は不可）。', full: 'She enjoys painting pictures in her free time.' },
  { id: 'ev4_3', q: 'If it (   ) sunny tomorrow, we will go hiking.', opts: ['is', 'will be', 'was', 'are'], ans: 0, exp: '条件のif（「もし〜なら」）の節の中では未来のことでも現在形（is）を使います（「〜かどうか」のifではwillを使う）。', full: 'If it is sunny tomorrow, we will go hiking.' },
  { id: 'ev4_4', q: 'Mt. Fuji is the (   ) mountain in Japan.', opts: ['high', 'higher', 'highest', 'most high'], ans: 2, exp: '手がかりは前の the と後ろの in Japan（日本で）。3つ以上の中で一番なので最上級 highest にします。', full: 'Mt. Fuji is the highest mountain in Japan.' },
  { id: 'ev4_5', q: 'A: Could you tell me the way to the station?\nB: (   )', opts: ['Sure. Go straight.', 'Yes, I did.', 'You are welcome.', 'Me too.'], ans: 0, exp: 'Could you 〜? で道を尋ねられたら、まず Sure.（いいですよ）で応じて道案内を続けます。Go straight.（まっすぐ進んで）はその案内の一例です。', full: 'Sure. Go straight.' },
  { id: 'ev4_6', q: 'My father (   ) me a new watch for my birthday last year.', opts: ['buy', 'bought', 'buying', 'buys'], ans: 1, exp: 'last year（去年）があるので過去形。buy + 人 + 物 の過去形 bought。', full: 'My father bought me a new watch for my birthday last year.' },
  { id: 'ev4_7', q: 'I am looking forward (   ) seeing you soon.', opts: ['at', 'for', 'to', 'on'], ans: 2, exp: '手がかりは前の looking forward と後ろの seeing。熟語 look forward to -ing「〜を楽しみにする」なので to を選びます。', full: 'I am looking forward to seeing you soon.' },
  { id: 'ev4_8', q: 'You (   ) finish your homework before dinner.', opts: ['must', 'has to', 'having', 'are'], ans: 0, exp: '手がかりは後ろの finish（原形）と主語 You。主語に合わせて形を変えずに「〜しなければならない」と言える must を選びます（You に has to は不可）。', full: 'You must finish your homework before dinner.' },
  { id: 'ev4_9', q: 'Math is (   ) difficult than English for me.', opts: ['much', 'many', 'more', 'most'], ans: 2, exp: '手がかりは後ろの than（〜より）。difficult のように長い形容詞を比べるときは前に more を置きます。', full: 'Math is more difficult than English for me.' },
  { id: 'ev4_10', q: 'Please (   ) on your coat. It is cold outside.', opts: ['put', 'take', 'get', 'look'], ans: 0, exp: '手がかりは It is cold outside.（外は寒い）と後ろの on your coat。「（服を）着る」の put on にするので put を選びます（take off は脱ぐ）。', full: 'Please put on your coat.' },
  { id: 'ev4_11', q: 'A: How about (   ) to the zoo this weekend?\nB: That sounds great!', opts: ['go', 'to go', 'went', 'going'], ans: 3, exp: '手がかりは前の How about。前置詞 about の後ろは動詞を -ing 形にするので going を選びます。', full: 'How about going to the zoo this weekend?' },
  { id: 'ev4_12', q: 'I went to the station to (   ) my aunt.', opts: ['pick up', 'give up', 'wake up', 'stand up'], ans: 0, exp: '手がかりは to the station（駅へ）と後ろの my aunt（おば）。「（人を）迎えに行く」は pick up なので pick up を選びます。', full: 'I went to the station to pick up my aunt.' },
  { id: 'ev4_13', q: 'She (   ) reading a book when I called her.', opts: ['is', 'was', 'were', 'did'], ans: 1, exp: '手がかりは when I called her（電話したとき・過去）と後ろの reading（-ing形）。主語 She に合わせて過去の be 動詞 was を選びます。', full: 'She was reading a book when I called her.' },
  { id: 'ev4_14', q: 'I have to (   ) care of my little brother today.', opts: ['make', 'do', 'take', 'have'], ans: 2, exp: '手がかりは後ろの care of 〜。熟語 take care of「〜の世話をする」なので take を選びます。', full: 'I have to take care of my little brother today.' },
  { id: 'ev4_15', q: 'A: (   ) I open the window?\nB: Yes, please.', opts: ['Will', 'May', 'Must', 'Does'], ans: 1, exp: '手がかりは B の Yes, please.（はい、どうぞ）。「〜してもいいですか？」と許可を求める May I ...? を選びます。', full: 'May I open the window?' },
  { id: 'ev4_16', q: 'This box is (   ) of old photographs.', opts: ['full', 'many', 'much', 'lots'], ans: 0, exp: '手がかりは前の is と後ろの of。熟語 be full of「〜でいっぱいだ」なので full を選びます。', full: 'This box is full of old photographs.' },
  { id: 'ev4_17', q: 'Ken can swim as (   ) as his older brother.', opts: ['fast', 'faster', 'fastest', 'more fast'], ans: 0, exp: '手がかりは空欄をはさむ as ... as。「〜と同じくらい…」を表す as + 元の形 + as なので fast を選びます（faster は不可）。', full: 'Ken can swim as fast as his older brother.' },
  { id: 'ev4_18', q: 'A: (   ) do you like better, dogs or cats?\nB: I like dogs better.', opts: ['What', 'Who', 'Which', 'Where'], ans: 2, exp: '手がかりは後ろの dogs or cats（犬か猫か・2択）。2つの中から選ぶときは Which を選びます。', full: 'Which do you like better, dogs or cats?' },
  { id: 'ev4_19', q: 'He finished (   ) his room before noon.', opts: ['clean', 'to clean', 'cleaned', 'cleaning'], ans: 3, exp: '手がかりは前の finished。finish の後ろに動作を続けるときは -ing 形（動名詞）にして「〜し終える」にします（to clean は不可）。', full: 'He finished cleaning his room before noon.' },
  { id: 'ev4_20', q: 'I think (   ) this movie is very interesting.', opts: ['that', 'what', 'who', 'where'], ans: 0, exp: '手がかりは前の I think と後ろの this movie is ...（主語＋動詞の文）。文をつなぐ接続詞 that を選びます。', full: 'I think that this movie is very interesting.' },
  { id: 'ev4_21', q: 'My aunt was (   ) in Hokkaido in 1985.', opts: ['bear', 'born', 'birth', 'be'], ans: 1, exp: '手がかりは前の was と後ろの in Hokkaido in 1985。「〜で生まれた」は be born in 〜 なので born を選びます。', full: 'My aunt was born in Hokkaido in 1985.' },
  { id: 'ev4_22', q: 'A: Would you like some coffee?\nB: (   )', opts: ['Yes, please.', 'Yes, I do.', 'No, I did not.', 'You are welcome.'], ans: 0, exp: '手がかりは Would you like some coffee?（コーヒーはいかがですか）。勧められたときの丁寧な返事 Yes, please. を選びます。', full: 'Yes, please.' },
  { id: 'ev4_23', q: 'Mr. Smith (   ) us English two years ago.', opts: ['teach', 'teaches', 'taught', 'teaching'], ans: 2, exp: 'two years ago があるので teach の過去形 taught。', full: 'Mr. Smith taught us English two years ago.' },
  { id: 'ev4_24', q: 'Please give me something (   ) drink.', opts: ['for', 'to', 'at', 'of'], ans: 1, exp: '手がかりは前の something と後ろの drink（原形）。「飲むための何か」は something to + 原形 なので to を選びます。', full: 'Please give me something to drink.' }
  ],
  order: [
  { id: 'eo4_1', ja: '何か冷たい飲み物をください。', chunks: ['Give', 'me', 'something', 'cold', 'to drink.'], ans: 'Give me something cold to drink.', exp: 'something + 形容詞 + to 不定詞 の重要語順！' },
  { id: 'eo4_2', ja: '彼はクラスで一番速く走れます。', chunks: ['He', 'can run', 'the fastest', 'in', 'his class.'], ans: 'He can run the fastest in his class.', exp: '最上級 the fastest + in + 範囲。' },
  { id: 'eo4_3', ja: '帰宅したら私に電話してください。', chunks: ['Please', 'call me', 'when', 'you', 'get home.'], ans: 'Please call me when you get home.', exp: '命令文 + when + 主語 + 動詞。' },
  { id: 'eo4_4', ja: '私はあなたに会えてとてもうれしいです。', chunks: ['I am', 'very glad', 'to', 'see', 'you.'], ans: 'I am very glad to see you.', exp: '感情の形容詞 + to 不定詞（原因）。' },
  { id: 'eo4_5', ja: 'この本はあの本と同じくらい面白いです。', chunks: ['This book', 'is', 'as interesting', 'as', 'that one.'], ans: 'This book is as interesting as that one.', exp: 'as + 原級 + as。' },
  { id: 'eo4_6', ja: '彼は部屋の掃除を終えました。', chunks: ['He', 'finished', 'cleaning', 'his', 'room.'], ans: 'He finished cleaning his room.', exp: 'finish + 動名詞(~ing)。' },
  { id: 'eo4_7', ja: '夏と冬ではどちらが好きですか？', chunks: ['Which', 'do you', 'like better,', 'summer', 'or winter?'], ans: 'Which do you like better, summer or winter?', exp: '2つの選択は Which do you like better, A or B?' },
  { id: 'eo4_8', ja: 'お互いに助け合うことが大切です。', chunks: ['It is', 'important', 'to help', 'each', 'other.'], ans: 'It is important to help each other.', exp: 'each other（お互いに）。' }
  ],
  reading: [
  {
  id: 'er4_1',
  title: '【掲示板】School Volunteer Day',
  passage: 'Date: Saturday, October 12 (9:30 a.m. - 12:00 p.m.)\nPlace: Sakura Park (Meet at the South Gate)\nWhat to do: Clean the park and plant flowers.\nNote: Please wear old clothes and bring a bottle of water. Gloves will be given for free. If it rains, we will do it on Sunday, October 13.',
  questions: [
  { id: 'er4_1a', q: 'What do students need to bring?', opts: ['Gloves', 'A bottle of water', 'Flowers', 'Lunch'], ans: 1, exp: "【正解の理由】Please wear old clothes and bring a bottle of water. とあるので A bottle of water が正解。【日本語訳】古い服を着て、水の入ったボトルを1本持ってきてください。【考え方】設問の bring を本文で探す。持ち物を問う問題では、自分で持ってくる物（bring）と配られる物（given）を区別する。【熟語・構文】a bottle of ～（ボトル1本の～）／be given（与えられる）／for free（無料で）。【バツの理由】0 Gloves：Gloves will be given for free.（手袋は無料で配られる）とあるので、持ってくる必要はない。2 Flowers：活動内容の plant flowers（花を植える）を使ったひっかけ。3 Lunch：本文に出てこない。終わりが 12:00 p.m. であることから昼食を連想させる。" },
  { id: 'er4_1b', q: 'What will happen if it rains on October 12?', opts: ['They will clean the school.', 'They will cancel it.', 'They will do it on October 13.', 'They will meet at the North Gate.'], ans: 2, exp: "【正解の理由】If it rains, we will do it on Sunday, October 13. とあるので They will do it on October 13. が正解。【日本語訳】雨が降った場合は、10月13日の日曜日に行います。【考え方】設問の if it rains が本文にそのまま出てくるので、その文のカンマの後ろを読む。If ～, … の文では、条件の後に「どうなるか」が書かれている。【熟語・構文】If ＋主語＋現在形, 主語 will ～（もし～なら、…するだろう）。【バツの理由】0 They will clean the school.：Clean the park の clean を使って、場所を取り違えさせる。1 They will cancel it.：雨の日によくある対応だが、本文では中止ではなく延期。3 They will meet at the North Gate.：集合場所の South Gate と方角を取り違えさせる。" }
  ]
  },
  {
  id: 'er4_2',
  title: '【Eメール】From Emma to Saki',
  passage: 'Dear Saki,\nThank you for inviting me to your birthday party next Sunday! I am very happy to go. Could you tell me how to get to your house from Midori Station? Should I bring anything? My brother made a chocolate cake yesterday, and he can make one for the party.\nSee you soon,\nEmma',
  questions: [
  { id: 'er4_2a', q: 'Why did Emma write this email?', opts: ['To invite Saki to a party', 'To thank Saki for the invitation and ask for directions', 'To sell a chocolate cake', 'To ask about homework'], ans: 1, exp: "【正解の理由】Thank you for inviting me to your birthday party と Could you tell me how to get to your house from Midori Station? の2か所から、To thank Saki for the invitation and ask for directions が正解。【日本語訳】誕生日パーティーに招待してくれてありがとう！…緑駅からあなたの家までの行き方を教えてくれますか。【考え方】Why did ～ write this email?（メールの目的）を問う問題では、最初の文と、お願いや質問をしている疑問文を確認する。【熟語・構文】Thank you for ＋ -ing（～してくれてありがとう）／how to ～（～の仕方）／Could you ～?（～していただけますか）。【バツの理由】0 To invite Saki to a party：招待したのは Saki で、Emma は招待された側。立場の取り違えをねらっている。2 To sell a chocolate cake：本文の chocolate cake を使ったひっかけ。売るとは書かれていない。3 To ask about homework：本文に出てこない。ask（尋ねる）という語だけを使っている。" },
  { id: 'er4_2b', q: 'What can Emma\'s brother do for the party?', opts: ['Play the guitar', 'Take photos', 'Make a chocolate cake', 'Drive a car'], ans: 2, exp: "【正解の理由】My brother made a chocolate cake yesterday, and he can make one for the party. とあり、one は a chocolate cake を指すので Make a chocolate cake が正解。【日本語訳】兄（弟）が昨日チョコレートケーキを作りました。パーティーのためにも1つ作れます。【考え方】設問の can を本文で探す。one は前に出た名詞のくり返しを避けるための語なので、何を指しているかを前の部分で確かめる。【熟語・構文】can ＋動詞の原形（～できる）／one（前に出た名詞の代わり）。【バツの理由】0 Play the guitar：本文に出てこない。パーティーでの出し物を連想させている。1 Take photos：本文に出てこない。パーティーでよくすることを使っている。3 Drive a car：家までの行き方（how to get to your house）から、車で送ることを連想させるひっかけ。" }
  ]
  },
  {
  id: 'er4_3',
  title: '【読み物】A Helpful Dog',
  passage: 'Last winter, Mr. Sato walked his dog, Leo, near a river every morning. One cold day, Mr. Sato slipped on the ice and hurt his leg. He could not stand up. Leo ran to a nearby house and barked loudly. A woman heard Leo and followed him to the river. She called an ambulance, and Mr. Sato was saved.',
  questions: [
  { id: 'er4_3a', q: 'Why couldn\'t Mr. Sato stand up?', opts: ['He was sleeping.', 'He slipped on the ice and hurt his leg.', 'It was too dark.', 'He lost his glasses.'], ans: 1, exp: "【正解の理由】One cold day, Mr. Sato slipped on the ice and hurt his leg. He could not stand up. とあるので He slipped on the ice and hurt his leg. が正解。【日本語訳】ある寒い日、佐藤さんは氷で滑って脚をけがしました。彼は立ち上がれませんでした。【考え方】設問の couldn't stand up は、本文の could not stand up と同じ。その直前の文が理由になっていることを、文の順番から読み取る。【熟語・構文】slip on ～（～で滑る）／stand up（立ち上がる）。【バツの理由】0 He was sleeping.：本文に出てこない。倒れて動けない様子から連想させている。2 It was too dark.：本文に出てこない。every morning や winter から暗さを連想させるが、本文にあるのは寒さ（cold）。3 He lost his glasses.：本文に出てこない。転んだ場面でありそうなことを使っている。" },
  { id: 'er4_3b', q: 'How did the woman know Mr. Sato needed help?', opts: ['Mr. Sato called her.', 'She saw him from her window.', 'Leo ran to her house and barked.', 'A police officer told her.'], ans: 2, exp: "【正解の理由】Leo ran to a nearby house and barked loudly. A woman heard Leo とあるので Leo ran to her house and barked. が正解。【日本語訳】レオは近くの家まで走っていき、大きな声でほえました。女性はレオの声を聞きました。【考え方】設問の the woman を本文で探し、その直前の文を読む。女性が heard（聞いた）のは何だったかを、前の文とつなげて考える。【熟語・構文】run to ～（～へ走っていく）／follow ～（～について行く）。【バツの理由】0 Mr. Sato called her.：本文の called an ambulance（救急車を呼んだ）と取り違えさせる。電話をしたのは女性の方。1 She saw him from her window.：本文では見たのではなく、聞いた（heard）。3 A police officer told her.：本文に警察官は出てこない。ambulance から、緊急時に来る人を連想させる。" }
  ]
  },
  {
  id: 'er4_4',
  title: '【案内文】Science Museum Workshop',
  passage: 'Make Your Own Robot!\nJoin our fun robot workshop on Saturday, November 8, from 10:00 a.m. to 12:30 p.m. at City Science Museum. All materials are provided, so you do not need to bring any tools. The workshop is for students ages 10 to 15. Only 20 seats are available, so please sign up on our website by November 1.',
  questions: [
  { id: 'er4_4a', q: 'What do students need to do by November 1?', opts: ['Buy robot tools', 'Sign up on the website', 'Visit the museum', 'Call their teacher'], ans: 1, exp: "【正解の理由】Only 20 seats are available, so please sign up on our website by November 1. とあるので Sign up on the website が正解。【日本語訳】席は20しかありませんので、11月1日までにウェブサイトで申し込んでください。【考え方】設問の by November 1 を本文で探し、その文の動詞（please sign up）を読む。by ＋日付（～までに）は締め切りを表す。【熟語・構文】sign up（申し込む）／by ＋日付（～までに）／A, so B（A なので B）。【バツの理由】0 Buy robot tools：本文の you do not need to bring any tools（道具を持ってくる必要はない）と逆の内容。2 Visit the museum：会場は博物館だが、行くのは11月8日で、11月1日までにすることではない。3 Call their teacher：本文に出てこない。申し込みの方法として連想させている。" },
  { id: 'er4_4b', q: 'Who can join the workshop?', opts: ['Only adults', 'Children under 9', 'Students ages 10 to 15', 'Anyone over 20'], ans: 2, exp: "【正解の理由】The workshop is for students ages 10 to 15. とあるので Students ages 10 to 15 が正解。【日本語訳】このワークショップは10歳から15歳の生徒が対象です。【考え方】設問の Who can join は対象者を聞いている。本文で for ～（～向けの）を探し、年齢の数字を読む。席の数の20と年齢の数字を区別する。【熟語・構文】for ～（～向けの）／A to B（A から B まで）。【バツの理由】0 Only adults：本文では students が対象なので逆。1 Children under 9：対象年齢の10歳より下で、数字の範囲を取り違えさせる。3 Anyone over 20：Only 20 seats の20を年齢と取り違えさせるひっかけ。" }
  ]
  },
  {
  id: 'er4_5',
  title: '【Eメール】From David to Ren',
  passage: 'Hi Ren,\nHow was your school trip to Nara last week? I heard you saw many deer in Nara Park and visited Todaiji Temple. Did you take a lot of pictures? Next month, our school will have a cultural festival, and my class is going to make curry for visitors. Please come if you have time!\nYour friend,\nDavid',
  questions: [
  { id: 'er4_5a', q: 'Where did Ren go last week?', opts: ['To Kyoto', 'To Nara', 'To David\'s school', 'To Hokkaido'], ans: 1, exp: "【正解の理由】How was your school trip to Nara last week? とあるので To Nara が正解。【日本語訳】先週の奈良への修学旅行はどうでしたか。【考え方】設問の last week を本文で探す。trip to ～（～への旅行）の to の後ろが行き先。【熟語・構文】a trip to ～（～への旅行）／How was ～?（～はどうでしたか）。【バツの理由】0 To Kyoto：奈良と同じく修学旅行先として有名な場所で迷わせるが、本文に出てこない。2 To David's school：David の学校の文化祭（来月）と取り違えさせる。3 To Hokkaido：本文に出てこない。旅行先として有名な場所を使っている。" },
  { id: 'er4_5b', q: 'What is David\'s class going to do next month?', opts: ['Go on a school trip', 'Play music on stage', 'Make curry for visitors', 'Take pictures of deer'], ans: 2, exp: "【正解の理由】my class is going to make curry for visitors とあるので Make curry for visitors が正解。【日本語訳】私のクラスは来てくれた人のためにカレーを作る予定です。【考え方】設問の next month を本文で探し、my class の後ろの動詞を読む。先週の Ren の話と、来月の David の予定を区別する。【熟語・構文】be going to ＋動詞の原形（～する予定だ）／cultural festival（文化祭）。【バツの理由】0 Go on a school trip：Ren が先週行った修学旅行と取り違えさせる。1 Play music on stage：文化祭の出し物として連想させるが、本文に出てこない。3 Take pictures of deer：Ren への質問 Did you take a lot of pictures? と deer を組み合わせたひっかけ。" }
  ]
  },
  {
  id: 'er4_6',
  title: '【読み物】The History of Ice Cream',
  passage: 'Many people love eating ice cream in summer, but do you know how old it is? Over two thousand years ago, people in China mixed snow with milk and rice to make a cold sweet food. Later, travelers brought the idea to Europe. In the 1800s, people invented ice cream machines, so more families could enjoy it at home. Today, there are hundreds of flavors all over the world.',
  questions: [
  { id: 'er4_6a', q: 'What did people in China mix with snow?', opts: ['Sugar and chocolate', 'Milk and rice', 'Apples and honey', 'Tea and lemons'], ans: 1, exp: "【正解の理由】Over two thousand years ago, people in China mixed snow with milk and rice to make a cold sweet food. とあるので Milk and rice が正解。【日本語訳】2000年以上前、中国の人々は冷たくて甘い食べ物を作るために、雪に牛乳と米を混ぜました。【考え方】設問の China と mix … with snow を本文で探し、mix A with B の B を読む。設問では snow が後ろに来ているが、表している関係は本文と同じ。【熟語・構文】mix A with B（A に B を混ぜる）／to ＋動詞の原形（～するために）。【バツの理由】0 Sugar and chocolate：今のアイスクリームの材料を連想させるが、本文に出てこない。2 Apples and honey：sweet food（甘い食べ物）から連想させる材料。3 Tea and lemons：本文に出てこない。冷たい飲み物を連想させる。" },
  { id: 'er4_6b', q: 'Why could more families enjoy ice cream in the 1800s?', opts: ['Because winter became longer', 'Because people invented ice cream machines', 'Because snow became free', 'Because milk became cheaper'], ans: 1, exp: "【正解の理由】In the 1800s, people invented ice cream machines, so more families could enjoy it at home. とあるので Because people invented ice cream machines が正解。【日本語訳】1800年代に人々がアイスクリームを作る機械を発明したので、より多くの家庭が家でアイスクリームを楽しめるようになりました。【考え方】本文は A, so B（A なので B）の形。設問は B（more families could enjoy）の理由を聞いているので、so の前の A を答える。【熟語・構文】A, so B（A なので B）／invent ～（～を発明する）。【バツの理由】0 Because winter became longer：snow（雪）から冬を連想させるが、本文に出てこない。2 Because snow became free：材料の snow を使ったひっかけ。3 Because milk became cheaper：材料の milk と、値段が理由になりそうだという連想を使っている。本文に値段の話はない。" }
  ]
  }
  ],
  listening: [
  { id: 'el4_1', scriptJa: 'A：ケビン、昨日新しい自転車を買いましたか？ / B：いいえ、お店が閉まっていました。明日そこへ行くつもりです。 / Q：ケビンはいつお店へ行きますか？', audio: ['Did you buy a new bicycle yesterday, Kevin?', 'No, I wanted to, but the shop was closed. I will go there tomorrow.', 'Question: When will Kevin go to the shop?'], script: 'A: Did you buy a new bicycle yesterday, Kevin?\nB: No, the shop was closed. I will go there tomorrow.\nQ: When will Kevin go to the shop?', opts: ['Yesterday', 'Today', 'Tomorrow', 'Next week'], ans: 2, exp: 'I will go there tomorrow（明日行く）と言っています。' },
  { id: 'el4_2', scene: 'apples', scriptJa: 'A：このリンゴはいくらですか？ / B：1個200円、3個だと500円です。 / A：3個ください。 / Q：女性はいくら払いますか？', audio: ['Excuse me, how much are these apples?', 'They are two hundred yen each, or three for five hundred yen.', 'Okay, I will take three, please.', 'Question: How much will the woman pay?'], script: 'A: Excuse me, how much are these apples?\nB: They are two hundred yen each, or three for five hundred yen.\nA: Okay, I will take three, please.\nQ: How much will the woman pay?', opts: ['200 yen', '400 yen', '500 yen', '600 yen'], ans: 2, exp: 'three for 500 yen で3つ買いました。' },
  { id: 'el4_3', scriptJa: 'A：メアリー、疲れているみたいだね。夜更かししたの？ / B：はい、数学のテスト勉強を真夜中に終えたんです。 / Q：メアリーはなぜ疲れていますか？', audio: ['You look tired, Mary. Did you stay up late?', 'Yes, I finished studying for my math test at midnight.', 'Question: Why is Mary tired?'], script: 'A: You look tired, Mary. Did you stay up late?\nB: Yes, I finished studying for my math test at midnight.\nQ: Why is Mary tired?', opts: ['She played soccer.', 'She studied until midnight.', 'She cleaned her room.', 'She worked at a shop.'], ans: 1, exp: 'finished studying ... at midnight（真夜中まで勉強した）です。' },
  { id: 'el4_4', scene: 'clock2', scriptJa: 'A：今週の土曜日に博物館へ行きませんか？ / B：2時はどうですか？ / A：2時で大丈夫です。 / Q：2人は何時に行きますか？', audio: ['Shall we go to the museum this Saturday?', 'Sounds good, but I have a piano lesson in the morning. How about two o\'clock?', 'Two o\'clock is fine with me.', 'Question: What time will they go to the museum?'], script: 'A: Shall we go to the museum this Saturday?\nB: Sounds good, but I have a piano lesson in the morning. How about two o\'clock?\nA: Two o\'clock is fine with me.\nQ: What time will they go to the museum?', opts: ['At 9:00', 'At 12:00', 'At 2:00', 'At 4:00'], ans: 2, exp: 'Two o\'clock（2時）で合意しています。' },
  { id: 'el4_5', scene: 'bags', scriptJa: 'A：ケン、どれがあなたのかばんですか？黒いのですか？ / B：いいえ、僕のはドアの隣にある青いかばんです。 / Q：ケンのかばんはどれですか？', audio: ['Which bag is yours, Ken? The black one?', 'No, mine is the blue one next to the door.', 'Question: Which bag is Ken\'s?'], script: 'A: Which bag is yours, Ken? The black one?\nB: No, mine is the blue one next to the door.\nQ: Which bag is Ken\'s?', opts: ['The black one', 'The blue one', 'The red one', 'The white one'], ans: 1, exp: 'the blue one next to the door（ドアの隣の青いかばん）です。' },
  { id: 'el4_6', scriptJa: 'ユミ：ああ大変、ケン。傘を忘れたのに、雨が降ってるよ。 / ケン：心配しないで、ユミ。僕は傘を2本持っているから、1本使っていいよ。 / Q：ケンは何をしますか？', audio: ['Oh no, Ken. I forgot to bring my umbrella, and it is raining.', 'Don\'t worry, Yumi. I have two umbrellas in my locker. You can use one.', 'Question: What will Ken do?'], script: 'Yumi: Oh no, Ken. I forgot my umbrella, and it is raining.\nKen: Don\'t worry, Yumi. I have two umbrellas. You can use one.\nQ: What will Ken do?', opts: ['Buy a new umbrella', 'Lend an umbrella', 'Stay at school', 'Walk in the rain'], ans: 1, exp: '2本あるから1本使っていいよ（貸してあげる）と言っています。' },
  { id: 'el4_7', scriptJa: 'A：夏休みはどこへ行きましたか？ / B：沖縄に行きたかったんですが、家族で長野へ行きました。 / Q：リサはどこへ行きましたか？', audio: ['Where did you go during summer vacation, Lisa?', 'I wanted to visit Okinawa, but my family went to Nagano to see my grandparents.', 'Question: Where did Lisa go?'], script: 'A: Where did you go during summer vacation, Lisa?\nB: I wanted to visit Okinawa, but my family went to Nagano to see my grandparents.\nQ: Where did Lisa go?', opts: ['Okinawa', 'Tokyo', 'Nagano', 'Kyoto'], ans: 2, exp: '沖縄に行きたかった「けれど」、長野に行った（went to Nagano）に注意！' },
  { id: 'el4_8', scene: 'lib_close', scriptJa: 'みなさん、こんにちは。今日、学校の図書館は職員会議のため3時30分に早く閉まります。3時30分までに本を返却してください。 / Q：今日、図書館はなぜ早く閉まりますか？', audio: ['Hello, everyone. Today our school library will close early at three thirty because of a teachers\' meeting. Please return your books before three thirty.', 'Question: Why will the library close early today?'], script: 'Hello, everyone. Today our school library will close early at three thirty because of a teachers\' meeting. Please return your books before three thirty.\nQ: Why will the library close early today?', opts: ['Because it is raining', 'Because of a teachers\' meeting', 'Because of a festival', 'Because it is Sunday'], ans: 1, exp: 'because of a teachers\' meeting（職員会議のため）です。' }
  ],
  speaking: [
  { id: 'es4_1', q: 'What did you do last weekend?', model: 'I played soccer with my friends. / I studied English at home.', tip: '過去形（-ed / 不規則過去）を使って答えよう。' },
  { id: 'es4_2', q: 'What are you going to do next Sunday?', model: 'I am going to visit my grandparents.', tip: 'I am going to + 動詞の原形 で予定を言おう。' },
  { id: 'es4_3', q: 'Which do you like better, summer or winter?', model: 'I like summer better because I like swimming.', tip: 'I like ~ better because ... で理由も添えると完璧。' },
  { id: 'es4_4', q: 'What do you want to be in the future?', model: 'I want to be a teacher. / I want to be a doctor.', tip: 'I want to be a(n) + 職業名.。' },
  { id: 'es4_5', q: 'Do you enjoy reading books?', model: 'Yes, I do. I often read books before sleeping.', tip: 'Yes/No に続けて1文付け足そう。' }
  ]
  },
  '3': {
  vocab: [
  { id: 'ev3_1', q: 'This castle was (   ) about four hundred years ago.', opts: ['build', 'builds', 'building', 'built'], ans: 3, exp: '主語 This castle（城は「建てられる」側）＋直前の was が手がかり。「〜された」の受動態 was + 過去分詞にするため built（build - built - built）。', full: 'This castle was built about four hundred years ago.' },
  { id: 'ev3_2', q: 'My sister has (   ) to Hokkaido three times.', opts: ['gone', 'been', 'went', 'being'], ans: 1, exp: '主語のあとの has＋後ろの to Hokkaido three times（北海道へ3回）が手がかり。「〜へ行ったことがある（経験）」は has been to なので been（gone は「行ってしまって今ここにいない」）。', full: 'My sister has been to Hokkaido three times.' },
  { id: 'ev3_3', q: 'I don\'t know (   ) to use this new camera.', opts: ['what', 'which', 'how', 'who'], ans: 2, exp: '直前の I don\'t know（分からない）＋後ろの to use this new camera（このカメラを使うこと）が手がかり。「〜の仕方・使い方」は how to + 動詞の原形なので how。', full: "I don't know how to use this new camera." },
  { id: 'ev3_4', q: 'Look at the boy (   ) under the big tree.', opts: ['sleep', 'sleeps', 'slept', 'sleeping'], ans: 3, exp: '直前の Look at the boy（その男の子を見て）＋後ろの under the big tree（大きな木の下で）が手がかり → sleeping under the big tree（大きな木の下で眠っている）が後ろから the boy を説明しています（現在分詞の後置修飾）。', full: 'Look at the boy sleeping under the big tree.' },
  { id: 'ev3_5', q: 'I have a friend (   ) lives in Australia.', opts: ['which', 'who', 'what', 'whose'], ans: 1, exp: '直前の先行詞 a friend（人）＋後ろの lives（動詞の主語が抜けている）が手がかり。人を後ろから説明して主語の働きをする関係代名詞は who。', full: 'I have a friend who lives in Australia.' },
  { id: 'ev3_6', q: 'Please tell me (   ) he came to Japan.', opts: ['when did', 'did when', 'when', 'where did'], ans: 2, exp: '直前の Please tell me（私に教えて）＋後ろの he came（主語＋動詞の語順）が手がかり。文の中に疑問文を入れる間接疑問文は「疑問詞＋主語＋動詞」で did を入れないため when。', full: 'Please tell me when he came to Japan.' },
  { id: 'ev3_7', q: 'The news made everyone in the room (   ).', opts: ['happy', 'happily', 'happiness', 'to happy'], ans: 0, exp: '直前の made everyone（みんなを〜な状態にした）が手がかり → 「Oを〜な状態にする」は make + O + 形容詞の形をとるため、副詞 happily ではなく形容詞 happy。', full: 'The news made everyone in the room happy.' },
  { id: 'ev3_8', q: 'We are very (   ) in Japanese history.', opts: ['interest', 'interesting', 'interested', 'to interest'], ans: 2, exp: '直前の We are very（私たち＝興味を感じる人）＋後ろの in Japanese history が手がかり → 「（人が）〜に興味がある」は be interested in の形なので interested。', full: 'We are very interested in Japanese history.' },
  { id: 'ev3_9', q: 'He was (   ) tired that he fell asleep at eight.', opts: ['too', 'very', 'so', 'such'], ans: 2, exp: 'so（とても）＋tired（疲れた）＋that〜（その結果8時に寝た）が手がかり → 原因と結果をつなぐ so（形：so＋形容詞＋that）。', full: 'He was so tired that he fell asleep at eight.' },
  { id: 'ev3_10', q: 'Have you finished your homework (   )?', opts: ['still', 'yet', 'just', 'ever'], ans: 1, exp: '文頭の Have you finished（現在完了の疑問文）＋文末の位置が手がかり → 疑問文の文末で「もう〜しましたか」を表すのは yet。', full: 'Have you finished your homework yet?' },
  { id: 'ev3_11', q: 'We should (   ) plastic bottles to protect nature.', opts: ['recycle', 'forget', 'break', 'drop'], ans: 0, exp: '後ろの plastic bottles to protect nature（自然を守るためにペットボトルを〜）が手がかり → 環境保護の文脈に合う動詞は「リサイクルする」の recycle。', full: 'We should recycle plastic bottles to protect nature.' },
  { id: 'ev3_12', q: 'My mother asked me (   ) clean my room.', opts: ['for', 'to', 'of', 'at'], ans: 1, exp: 'asked me（私に頼んだ）＋to clean（掃除する方向へ）が手がかり → 「人に〜するよう頼む」の to（形：ask＋人＋to 動詞）。', full: 'My mother asked me to clean my room.' },
  { id: 'ev3_13', q: 'How (   ) have you lived in this city?', opts: ['many', 'much', 'long', 'often'], ans: 2, exp: '後ろの have you lived（現在完了＝どれくらい住み続けているか）が手がかり → 期間の「どれくらい長く」を尋ねるときは How long なので long。', full: 'How long have you lived in this city?' },
  { id: 'ev3_14', q: 'This desk is made (   ) wood.', opts: ['of', 'at', 'to', 'for'], ans: 0, exp: '直前の This desk is made（この机は作られている）＋後ろの wood（見てすぐわかる材料：木）が手がかり → 見た目で材料がわかる「〜で作られている」は be made of なので of。', full: 'This desk is made of wood.' },
  { id: 'ev3_15', q: 'I have known Yuki (   ) we were six years old.', opts: ['for', 'since', 'during', 'from'], ans: 1, exp: '前の I have known（ずっと知っている）＋後ろの we were six years old（6歳のとき＝起点）が手がかり → 「〜の時からずっと」と始まりの時点を示す接続詞は since。', full: 'I have known Yuki since we were six years old.' },
  { id: 'ev3_16', q: 'It is easy (   ) him to solve that math problem.', opts: ['of', 'to', 'for', 'with'], ans: 2, exp: 'It（後ろのto solveを指す）＋for him（彼にとって）＋to solve（解くこと）が手がかり → 「彼にとって〜」の for（形：It is＋形容詞＋for 人＋to 動詞）。', full: 'It is easy for him to solve that math problem.' },
  { id: 'ev3_17', q: 'The book (   ) by Mr. Sato became very famous.', opts: ['write', 'wrote', 'writing', 'written'], ans: 3, exp: '直前の The book（本は「書かれる」側）＋後ろの by Mr. Sato（佐藤さんによって）が手がかり。過去分詞の後置修飾で「佐藤さんによって書かれた本」にするため written。', full: 'The book written by Mr. Sato became very famous.' },
  { id: 'ev3_18', q: 'I wonder (   ) it will rain tomorrow.', opts: ['if', 'that', 'what', 'which'], ans: 0, exp: '直前の I wonder（〜かなあと思う）＋後ろの it will rain tomorrow が手がかり → 「〜かどうか」を表す接続詞は if（この if は「もし〜なら」ではないため後ろは will rain のまま）。', full: 'I wonder if it will rain tomorrow.' },
  { id: 'ev3_19', q: 'You had (   ) go to bed early tonight.', opts: ['good', 'well', 'better', 'best'], ans: 2, exp: '直前の You had＋後ろの go to bed early（動詞の原形）が手がかり → 「〜したほうがよい」は had better + 動詞の原形の決まり文句なので better。', full: 'You had better go to bed early tonight.' },
  { id: 'ev3_20', q: 'He was too busy (   ) attend the meeting.', opts: ['for', 'to', 'that', 'so'], ans: 1, exp: 'too busy（忙しすぎて）＋to attend（出席することに届かない）が手がかり → 「〜すぎて…できない」の to（形：too〜to 動詞）。', full: 'He was too busy to attend the meeting.' },
  { id: 'ev3_21', q: 'She took part (   ) the speech contest last month.', opts: ['on', 'at', 'in', 'to'], ans: 2, exp: '直前の took part＋後ろの the speech contest（スピーチ大会）が手がかり → 「〜に参加する」は take part in の3語セットなので in。', full: 'She took part in the speech contest last month.' },
  { id: 'ev3_22', q: 'Kyoto is known (   ) its old temples and shrines.', opts: ['for', 'to', 'at', 'of'], ans: 0, exp: '直前の Kyoto is known（京都は知られている）＋後ろの its old temples（理由・名物）が手がかり → 「〜で有名だ・知られている」は be known for なので for。', full: 'Kyoto is known for its old temples and shrines.' },
  { id: 'ev3_23', q: 'I used (   ) play baseball when I was a child.', opts: ['for', 'to', 'in', 'at'], ans: 1, exp: '直前の I used＋後ろの play baseball when I was a child（子どもの頃の習慣）が手がかり → 「以前はよく〜していた」は used to + 動詞の原形なので to。', full: 'I used to play baseball when I was a child.' },
  { id: 'ev3_24', q: '(   ) it was raining, many people came to the festival.', opts: ['Because', 'Though', 'If', 'When'], ans: 1, exp: '前半 it was raining（雨）と後半 many people came（多くの人が来た）の逆接が手がかり → Though は「〜だけれども（譲歩）」を表す接続詞です。Though it was raining で「雨が降っていたけれども」になります。', full: 'Though it was raining, many people came to the festival.' }
  ],
  order: [
  { id: 'eo3_1', ja: '彼がどこに住んでいるか知っていますか？', chunks: ['Do you', 'know', 'where', 'he', 'lives?'], ans: 'Do you know where he lives?', exp: '間接疑問文：where + 主語(he) + 動詞(lives)。' },
  { id: 'eo3_2', ja: '英語を毎日勉強することは大切です。', chunks: ['It is', 'important', 'to study', 'English', 'every day.'], ans: 'It is important to study English every day.', exp: '形式主語 It is + 形容詞 + to 不定詞。' },
  { id: 'eo3_3', ja: 'これは彼女によって撮られた写真です。', chunks: ['This is', 'a picture', 'taken', 'by', 'her.'], ans: 'This is a picture taken by her.', exp: '過去分詞 taken による後置修飾（〜された写真）。' },
  { id: 'eo3_4', ja: '私は10年間ずっと東京に住んでいます。', chunks: ['I have', 'lived', 'in Tokyo', 'for', 'ten years.'], ans: 'I have lived in Tokyo for ten years.', exp: '現在完了の継続：have + 過去分詞 + for 期間。' },
  { id: 'eo3_5', ja: '先生は私にそこで待つように言いました。', chunks: ['The teacher', 'told', 'me', 'to wait', 'there.'], ans: 'The teacher told me to wait there.', exp: 'tell + 人 + to 不定詞。' },
  { id: 'eo3_6', ja: '私が昨日買った本はとても面白いです。', chunks: ['The book', 'which I', 'bought', 'yesterday', 'is interesting.'], ans: 'The book which I bought yesterday is interesting.', exp: '目的格の関係代名詞 which I bought yesterday。' },
  { id: 'eo3_7', ja: '私は疲れていて歩くことができませんでした。', chunks: ['I was', 'too', 'tired', 'to', 'walk.'], ans: 'I was too tired to walk.', exp: 'too ~ to ...（〜すぎて…できない）。' },
  { id: 'eo3_8', ja: '以前はここによくサッカーをしに来たものです。', chunks: ['I', 'used to', 'come here', 'to play', 'soccer.'], ans: 'I used to come here to play soccer.', exp: 'used to + 原形（以前はよく〜した）。' }
  ],
  reading: [
  {
  id: 'er3_1',
  title: '【Eメール】Eco-Club Project',
  passage: 'Hi Maya,\nOur school Eco-Club is planning a "Zero Waste Week" next month. We want students to bring their own bottles instead of buying plastic ones. Also, we will collect old books and clothes to give them to people who need them. If you are interested in helping us, please come to Room 204 after school on Wednesday.\nBest,\nTaro',
  questions: [
  { id: 'er3_1a', q: 'What does the Eco-Club want students to do?', opts: ['Buy more plastic bottles', 'Bring their own bottles', 'Clean Room 204', 'Write a report about waste'], ans: 1, exp: "【正解の理由】We want students to bring their own bottles instead of buying plastic ones. とあるので Bring their own bottles が正解。【日本語訳】生徒たちにはペットボトルを買う代わりにマイボトルを持ってきてほしいと思っています。【考え方】設問の want students to do と本文の We want students to ~ を結びつけ、to の後ろの動詞（bring）を読む。want A to ~ を使った設問では、to の後ろが答えになる。【熟語・構文】want A to ~（Aに〜してほしい：to 以下の動作をするのは A）／instead of ~ing（〜する代わりに：of の後ろは動名詞）／plastic ones（ones は前に出た bottles のくり返しを避ける語）。【バツの理由】Buy more plastic bottles は instead of buying plastic ones の buying を使ったひっかけで、本文とは逆の内容。Clean Room 204 の Room 204 は、手伝いたい人が集まる場所として出てくるだけで、掃除するとは書かれていない。Write a report about waste は題名の Zero Waste の waste（ごみ）を使ったひっかけで、レポートを書くことは本文にない。" },
  { id: 'er3_1b', q: 'Who will get the old books and clothes?', opts: ['Room 204 students', 'People who need them', 'Teachers at school', 'Maya\'s family'], ans: 1, exp: "【正解の理由】we will collect old books and clothes to give them to people who need them とあるので People who need them が正解。【日本語訳】また、古い本や服を集めて必要としている人たちに届ける予定です。【考え方】設問の old books and clothes を本文で探し、give them to の to の後ろ（受け取る人）を読む。代名詞 them が何を指すかを確認する（2つの them はどちらも old books and clothes）。【熟語・構文】give A to B（AをBにあげる）／people who need them（それらを必要としている人々：who need them が people を後ろから説明する関係代名詞）／to give（あげるために：目的を表す不定詞）。【バツの理由】Room 204 students は、手伝う人の集合場所として出てくる Room 204 を使ったひっかけ。Teachers at school は本文に出てこない。Maya's family は、メールの受取人 Maya と結びつけさせるひっかけで、本や服を受け取るとは書かれていない。" }
  ]
  },
  {
  id: 'er3_2',
  title: '【説明文】Bicycles in the Netherlands',
  passage: 'In the Netherlands, bicycles are a very popular way to travel. There are more bicycles than people in the country! Many cities have special roads just for bicycles, so riding is safe and easy. People of all ages, from young children to older people, use bicycles to go to school, work, or shops. Using bicycles also helps reduce air pollution and keeps people healthy.',
  questions: [
  { id: 'er3_2a', q: 'Why is riding a bicycle safe and easy in the Netherlands?', opts: ['Cars are not allowed anywhere.', 'Many cities have special roads for bicycles.', 'Bicycles are free for everyone.', 'The weather is always warm.'], ans: 1, exp: "【正解の理由】Many cities have special roads just for bicycles, so riding is safe and easy. とあるので Many cities have special roads for bicycles. が正解。【日本語訳】多くの都市に自転車専用の道があるため、安全で簡単に乗ることができます。【考え方】設問の safe and easy を本文で探す。so の前が理由、後ろが結果なので、so の前を読めば Why の答えになる。【熟語・構文】A, so B（前の A が理由、後ろの B がその結果）／just for ~（〜だけのための）／riding（乗ること：動名詞が主語）。【バツの理由】Cars are not allowed anywhere. は「自転車専用道がある」を「車はどこでも禁止」と大げさにしたもので、本文にない。Bicycles are free for everyone. は popular（人気がある）から「無料だから人気」と想像させるひっかけで、本文にない。The weather is always warm. は乗りやすい理由として天気を想像させるひっかけで、本文に天気の話はない。" },
  { id: 'er3_2b', q: 'What is one good point of using bicycles mentioned in the passage?', opts: ['It is faster than airplanes.', 'It helps reduce air pollution.', 'It costs a lot of money.', 'Only children can use them.'], ans: 1, exp: "【正解の理由】Using bicycles also helps reduce air pollution and keeps people healthy. とあるので It helps reduce air pollution. が正解。【日本語訳】自転車を使うことは大気汚染を減らし、人々の健康を保つことにも役立っています。【考え方】good point（良い点）の設問では、also（〜も）や helps など、プラスの効果を表す語がある文を探す。説明文では、最後の文に良い点がまとめられていることが多い。【熟語・構文】help ＋ 動詞の原形（〜するのに役立つ：help reduce）／keep A ＋ 形容詞（Aを〜の状態に保つ：keeps people healthy）／Using bicycles（自転車を使うこと：動名詞の主語は単数扱いなので helps になる）。【バツの理由】It is faster than airplanes. は more bicycles than people の than を使ったひっかけで、飛行機との比較は本文にない。It costs a lot of money. は良い点ではなく、本文にも書かれていない。Only children can use them. は from young children to older people（小さな子どもから高齢者まで）と逆の内容。" }
  ]
  },
  {
  id: 'er3_3',
  title: '【説明文】A Famous Inventor',
  passage: 'Have you ever heard of Momofuku Ando? He is famous for inventing instant noodles in 1958. After World War II, many people in Japan did not have enough food. Ando wanted to make a food that was cheap, delicious, and easy to cook with hot water. It took him a whole year of hard work in a small shed behind his house. Today, instant noodles are eaten all over the world.',
  questions: [
  { id: 'er3_3a', q: 'What did Momofuku Ando want his new food to be?', opts: ['Expensive and sweet', 'Cheap, delicious, and easy to cook', 'Only for children', 'Cold and healthy'], ans: 1, exp: "【正解の理由】Ando wanted to make a food that was cheap, delicious, and easy to cook with hot water. とあるので Cheap, delicious, and easy to cook が正解。【日本語訳】安藤は安くておいしく、お湯で簡単に作れる食べ物を作りたいと考えました。【考え方】設問の want を本文の wanted to make に置きかえて探し、a food の後ろの that 以下（どんな食べ物か）を読む。A, B, and C と3つ並んでいる場合は、3つともそろった選択肢を選ぶ。【熟語・構文】want to ~（〜したい）／a food that was ~（〜である食べ物：that 以下が food を後ろから説明する関係代名詞）／easy to cook（作るのが簡単な：形容詞＋to 不定詞）。【バツの理由】Expensive and sweet は cheap（安い）の反対の expensive（高い）を使ったひっかけ。Only for children は本文にない。安藤が作りたかったのは多くの人のための食べ物。Cold and healthy は hot water（お湯）と反対の cold を使ったひっかけ。" },
  { id: 'er3_3b', q: 'How long did it take him to invent instant noodles?', opts: ['One month', 'Six months', 'One year', 'Ten years'], ans: 2, exp: "【正解の理由】It took him a whole year of hard work とあるので One year が正解。【日本語訳】家の裏の小さな小屋で丸1年間、懸命に研究しました。【考え方】How long did it take ~?（どのくらい時間がかかったか）の設問では、本文で It took ＋ 人 ＋ 時間 の形を探す。a whole year を言いかえたのが One year。【熟語・構文】It takes ＋ 人 ＋ 時間（人が〜するのに時間が…かかる：took は take の過去形）／a whole year（丸1年）。【バツの理由】One month は year と month を取り違えさせるひっかけ。Six months は本文にない期間。Ten years は、本文に年号（1958）や戦後の話が出てくることから長い年月を想像させるひっかけで、10年とはどこにも書かれていない。" }
  ]
  },
  {
  id: 'er3_4',
  title: '【Eメール】Exchange Student Welcome',
  passage: 'Dear Members of the English Club,\nNext Monday, an exchange student named Anna from Australia will visit our school for two weeks. She is interested in Japanese traditional arts such as calligraphy and tea ceremony. We are planning a welcome party in the music room after school on Monday. If you can bring snacks or help decorate the room, please reply to me by this Friday. Let\'s make her stay in Japan unforgettable!\nBest regards,\nMs. Tanaka',
  questions: [
  { id: 'er3_4a', q: 'What is Anna interested in?', opts: ['Japanese sports', 'Japanese traditional arts', 'Australian music', 'Cooking snacks'], ans: 1, exp: "【正解の理由】She is interested in Japanese traditional arts such as calligraphy and tea ceremony. とあるので Japanese traditional arts が正解。【日本語訳】彼女は書道や茶道など日本の伝統文化に興味があります。【考え方】設問の interested in を本文で探し、in の後ろの名詞を読む。such as ~ の後ろは具体例なので、選択肢では具体例をまとめた語（traditional arts）が正解になりやすい。【熟語・構文】be interested in ~（〜に興味がある）／A such as B（BのようなA：B は A の具体例）。【バツの理由】Japanese sports は Japanese だけを合わせたひっかけで、スポーツは本文にない。Australian music は、出身地の from Australia を使ったひっかけ。Cooking snacks は bring snacks（お菓子を持ってくる）の snacks を使ったひっかけで、これは部員に頼んでいること。" },
  { id: 'er3_4b', q: 'What should students do if they want to help?', opts: ['Go to Australia', 'Reply to Ms. Tanaka by Friday', 'Meet Anna at the airport', 'Buy a tea set'], ans: 1, exp: "【正解の理由】If you can bring snacks or help decorate the room, please reply to me by this Friday. とあるので Reply to Ms. Tanaka by Friday が正解。【日本語訳】お菓子を持ってこられる人、または部屋の飾り付けを手伝える人は、今週の金曜日までに返信してください。【考え方】設問の if they want to help と本文の If you can ~ help ~ を結びつけ、カンマの後ろの please ~（してほしいこと）を読む。me は手紙を書いた Ms. Tanaka を指す。【熟語・構文】If ~, please ...（もし〜なら、…してください）／help ＋ 動詞の原形（〜するのを手伝う：help decorate）／by ~（〜までに：期限）。【バツの理由】Go to Australia は、アンナの出身地 Australia を使ったひっかけ。Meet Anna at the airport は、来日する留学生から空港を想像させるひっかけで、本文にない。Buy a tea set は tea ceremony（茶道）の tea を使ったひっかけ。" }
  ]
  },
  {
  id: 'er3_5',
  title: '【説明文】Solar Power in Daily Life',
  passage: 'Today, more and more houses and schools are using solar panels on their roofs. Solar panels turn sunlight into electricity without creating dirty smoke, which helps protect our environment. Even though buying solar panels costs a lot of money at first, families can save money on electricity bills over time. In addition, during natural disasters like earthquakes, solar power can provide electricity when regular power lines stop working. For these reasons, solar energy is becoming very important for our future.',
  questions: [
  { id: 'er3_5a', q: 'What is one problem with solar panels mentioned in the passage?', opts: ['They make dirty smoke.', 'They cost a lot of money at first.', 'They do not work in schools.', 'They cannot be used after earthquakes.'], ans: 1, exp: "【正解の理由】Even though buying solar panels costs a lot of money at first とあるので They cost a lot of money at first. が正解。【日本語訳】最初は購入に多額の費用がかかります（が、家庭は時間をかけて電気代を節約できます）。【考え方】problem（課題）の設問では、Even though や but など逆接の合図の近くを探す。良い点が続く文章の中に、悪い点が1つだけはさまれていることが多い。【熟語・構文】Even though A, B（A ではあるけれども B：A と B は反対の向きの内容）／cost a lot of money（たくさんお金がかかる）／at first（最初は）。【バツの理由】They make dirty smoke. は without creating dirty smoke（汚い煙を出さずに）と逆の内容。They do not work in schools. は houses and schools are using solar panels（家や学校が使っている）と逆。They cannot be used after earthquakes. は、地震のときにも電気を供給できるという本文の内容と逆。" },
  { id: 'er3_5b', q: 'How can solar power help during natural disasters?', opts: ['It stops earthquakes.', 'It repairs power lines.', 'It can provide electricity when power lines stop.', 'It makes roofs stronger.'], ans: 2, exp: "【正解の理由】solar power can provide electricity when regular power lines stop working とあるので It can provide electricity when power lines stop. が正解。【日本語訳】地震などの自然災害時、通常の送電線が止まっても太陽光発電は電気を供給できます。【考え方】設問の natural disasters を本文で探し、その文の主語（solar power）と動詞（can provide）を読む。In addition（さらに）は、新しい良い点を付け足す合図。【熟語・構文】during ~（〜の間に）／A like B（Bのような A：B は具体例）／stop ~ing（〜するのをやめる：stop working で「動かなくなる」）／when ~（〜するとき）。【バツの理由】It stops earthquakes. は本文の stop と earthquakes を組み合わせたひっかけで、地震を止めるとは書かれていない。It repairs power lines. は power lines を使ったひっかけで、修理するとは書かれていない。It makes roofs stronger. は on their roofs の roofs を使ったひっかけ。" }
  ]
  },
  {
  id: 'er3_6',
  title: '【説明文】The Power of Sleep',
  passage: 'Many junior high school students stay up late studying or looking at smartphones. However, scientists have found that getting enough sleep is necessary for both body and mind. While we sleep, our brains organize the information we learned during the day. That is why students who sleep eight hours often remember English words better than those who sleep only five hours. If you want to do well in school and sports, turning off your phone one hour before bed is a great habit.',
  questions: [
  { id: 'er3_6a', q: 'What do our brains do while we sleep?', opts: ['They forget everything.', 'They organize information learned during the day.', 'They make us hungry.', 'They stop working completely.'], ans: 1, exp: "【正解の理由】While we sleep, our brains organize the information we learned during the day. とあるので They organize information learned during the day. が正解。【日本語訳】私たちが眠っている間、脳はその日学んだ情報を整理します。【考え方】設問の while we sleep を本文でそのまま探し、カンマの後ろの主語（our brains）と動詞（organize）を読む。選択肢では we learned が learned だけに縮められている。【熟語・構文】While ~, ...（〜している間に…）／the information we learned（私たちが学んだ情報：information の後ろに「主語＋動詞」を続けて説明する形で、関係代名詞 which/that が省略されている）。【バツの理由】They forget everything. は、remember（覚えている）の反対の forget を使ったひっかけ。They make us hungry. は本文にない。They stop working completely. は「眠ると脳も止まる」と思わせるひっかけで、本文は眠っている間も脳が働いていると述べている。" },
  { id: 'er3_6b', q: 'What habit does the writer recommend before bed?', opts: ['Studying for two more hours', 'Watching videos on a phone', 'Turning off your phone one hour before bed', 'Sleeping only five hours'], ans: 2, exp: "【正解の理由】turning off your phone one hour before bed is a great habit とあるので Turning off your phone one hour before bed が正解。【日本語訳】勉強やスポーツで良い結果を出したいなら、寝る1時間前にスマホの電源を切るのが素晴らしい習慣です。【考え方】設問の habit を本文で探し、is a great habit の前の主語（turning off ~）を読む。recommend（勧める）の設問では、great や If you want to ~ など、筆者の意見を示す合図を探す。【熟語・構文】turn off ~（〈電源〉を切る）／turning off ~（〜を切ること：動名詞が主語）／do well in ~（〜でうまくいく）。【バツの理由】Studying for two more hours は stay up late studying（勉強で夜更かしする）を使ったひっかけで、筆者はむしろ十分な睡眠を勧めている。Watching videos on a phone は、スマホの電源を切ることと逆。Sleeping only five hours は those who sleep only five hours（5時間しか眠らない人）を使ったひっかけで、覚えが悪い側の例として出ている。" }
  ]
  }
  ],
  listening: [
  { id: 'el3_1', scriptJa: 'A：ミカ、カナダに行ったことはありますか？ / B：いいえ、一度もありません。でも兄は2年間トロントに住んでいます。 / Q：誰がトロントに住んでいますか？', audio: ['Have you ever been to Canada, Mika?', 'No, never. But my brother has lived in Toronto for two years.', 'Really? You should visit him someday.', 'Question: Who lives in Toronto?'], script: 'A: Have you ever been to Canada, Mika?\nB: No, never. But my brother has lived in Toronto for two years.\nA: Really? You should visit him someday.\nQ: Who lives in Toronto?', opts: ['Mika', 'Mika\'s brother', 'The boy', 'Mika\'s friend'], ans: 1, exp: 'my brother has lived in Toronto（ミカの兄/弟）です。' },
  { id: 'el3_2', scriptJa: 'A：あそこにあるあの絵を見て。 / B：うん、あれは私たちの学校に通っている生徒が描いたんだよ。 / Q：誰がその絵を描きましたか？', audio: ['Look at that painting over there. It is wonderful!', 'Yes, it was painted by a student who goes to our school.', 'Question: Who painted the picture?'], script: 'A: Look at that painting over there.\nB: Yes, it was painted by a student who goes to our school.\nQ: Who painted the picture?', opts: ['A famous artist', 'A teacher', 'A student at their school', 'A visitor from London'], ans: 2, exp: 'a student who goes to our school（同じ学校の生徒）です。' },
  { id: 'el3_3', scene: 'scarf', scriptJa: 'A：お母さんの誕生日に何を買えばいいか分からないんだ。 / B：暖かいマフラーはどう？青いのが欲しいって言ってたよ。 / Q：2人は何を買いますか？', audio: ['I don\'t know what to buy for Mom\'s birthday.', 'How about a warm scarf? She used to say she wanted a blue one.', 'That\'s a great idea!', 'Question: What will they probably buy for their mother?'], script: 'A: I don\'t know what to buy for Mom\'s birthday.\nB: How about a warm scarf? She used to say she wanted a blue one.\nA: That\'s a great idea!\nQ: What will they probably buy for their mother?', opts: ['A book', 'A blue scarf', 'A watch', 'Flowers'], ans: 1, exp: 'a warm scarf / a blue one（青いマフラー）です。' },
  { id: 'el3_4', scene: 'train_board', scriptJa: 'A：次の京都行きの電車は何時に出ますか？ / B：10時15分発は今出たところなので、次は10時40分発です。 / Q：次の電車は何時に出ますか？', audio: ['Excuse me, could you tell me when the next train for Kyoto leaves?', 'Let\'s see. The ten fifteen train just left, so the next one leaves at ten forty.', 'Thank you.', 'Question: What time does the next train leave?'], script: 'A: Excuse me, could you tell me when the next train for Kyoto leaves?\nB: Let\'s see. The ten fifteen train just left, so the next one leaves at ten forty.\nA: Thank you.\nQ: What time does the next train leave?', opts: ['10:15', '10:30', '10:40', '11:00'], ans: 2, exp: '10:15は出たばかりで、次は10:40（ten forty）です。' },
  { id: 'el3_5', scriptJa: 'A：昨日なぜサッカーの試合に参加しなかったの？ / B：風邪をひいていて、一日中ベッドで寝ていたんだ。 / Q：トムはなぜサッカーをしませんでしたか？', audio: ['Why didn\'t you join the soccer game yesterday, Tom?', 'I had a cold, so I stayed in bed all day. I feel much better now.', 'Question: Why didn\'t Tom play soccer yesterday?'], script: 'A: Why didn\'t you join the soccer game yesterday, Tom?\nB: I had a cold, so I stayed in bed all day. I feel much better now.\nQ: Why didn\'t Tom play soccer yesterday?', opts: ['He had to study.', 'It rained hard.', 'He had a cold.', 'He went to the hospital with his sister.'], ans: 2, exp: 'I had a cold（風邪をひいていた）です。' },
  { id: 'el3_6', scriptJa: 'A：科学博物館への行き方を知っていますか？ / B：はい、先月そこへ行きました。ここからバスに乗れば、たった10分で着きますよ。 / Q：バスで博物館までどのくらいかかりますか？', audio: ['Do you know how to get to the science museum?', 'Yes, I went there last month. If you take the bus from here, it takes only ten minutes.', 'Question: How long does it take to get to the museum by bus?'], script: 'A: Do you know how to get to the science museum?\nB: Yes, I went there last month. If you take the bus from here, it takes only ten minutes.\nQ: How long does it take to get to the museum by bus?', opts: ['5 minutes', '10 minutes', '20 minutes', '30 minutes'], ans: 1, exp: 'only ten minutes（たった10分）です。' },
  { id: 'el3_7', scene: 'recycle_bins', scriptJa: 'みなさん、こんにちは。明日文化祭が始まる前に、すべてのゴミを正しい箱に入れるのを忘れないでください。ビンと缶は青い箱に、紙は緑の箱に入れます。 / Q：生徒は紙ゴミをどこに入れるべきですか？', audio: ['Hello, everyone. Before our school festival starts tomorrow, please remember to put all garbage in the right boxes. Bottles and cans go in the blue boxes, and paper goes in the green boxes.', 'Question: Where should students put paper garbage?'], script: 'Hello, everyone. Before our school festival starts tomorrow, please remember to put all garbage in the right boxes. Bottles and cans go in the blue boxes, and paper goes in the green boxes.\nQ: Where should students put paper garbage?', opts: ['In the red boxes', 'In the blue boxes', 'In the green boxes', 'In their bags'], ans: 2, exp: 'paper goes in the green boxes（緑の箱）です。' },
  { id: 'el3_8', scriptJa: 'A：この数学の問題は難しすぎるよ。 / B：職員室で田中先生に聞いてみたらどう？ / A：うん、そうするよ。 / Q：女の子は次に何をしますか？', audio: ['I have been trying to solve this math problem for thirty minutes, but it is too difficult.', 'Why don\'t you ask Mr. Tanaka? He is still in the teachers\' room.', 'Okay, I will.', 'Question: What will the girl do next?'], script: 'A: I have been trying to solve this math problem for thirty minutes, but it is too difficult.\nB: Why don\'t you ask Mr. Tanaka? He is still in the teachers\' room.\nA: Okay, I will.\nQ: What will the girl do next?', opts: ['Go home now', 'Ask Mr. Tanaka for help', 'Read a comic book', 'Call her friend'], ans: 1, exp: '田中先生に聞きに行く（Ask Mr. Tanaka）です。' }
  ],
  writing: [
  {
  id: 'ew3_1',
  type: 'opinion',
  prompt: 'QUESTION: Do you like to travel to foreign countries?\n（目安：25〜35語／自分の考え＋理由を2つ書こう）',
  model: 'Yes, I like to travel to foreign countries. I have two reasons. First, I can learn about different cultures. Second, I can enjoy delicious food there. Therefore, I want to visit many countries.',
  keywords: ['reason', 'first', 'second', 'because'],
  minWords: 20
  },
  {
  id: 'ew3_2',
  type: 'opinion',
  prompt: 'QUESTION: Do you think students should read more books?\n（目安：25〜35語／自分の考え＋理由を2つ書こう）',
  model: 'Yes, I think students should read more books. First, reading helps us learn many new words and ideas. Second, it is fun to read interesting stories. Therefore, students should read every day.',
  keywords: ['think', 'first', 'second', 'because'],
  minWords: 20
  },
  {
  id: 'ew3_3',
  type: 'email',
  prompt: 'Eメール返信問題：\nAlexからのメール「I heard you joined a new club at school. What club did you join, and why did you choose it?」に15〜25語で返信しよう！',
  model: 'Hi Alex, Thank you for your email. I joined the tennis club. I chose it because I like playing sports outside with my friends. Best, Ken',
  keywords: ['thank', 'joined', 'because', 'club'],
  minWords: 15
  }
  ],
  interview: {
  title: '英検3級 二次面接シミュレーター',
  passage: 'School Gardens\nToday, many schools in Japan have small gardens. Students grow vegetables such as tomatoes and carrots there. Working in the garden is good exercise, and students can also learn about nature. After the vegetables grow, students sometimes cook and eat them together.',
  questions: [
  { id: 'ei3_1', q: 'No.1 (パッセージ問題): According to the passage, why is working in the garden good for students?', model: 'Because it is good exercise, and they can learn about nature.', tip: 'Because ~. でパッセージからそのまま抜き出して答えよう。' },
  { id: 'ei3_2', q: 'No.2 (イラスト想像): What is the student doing in the garden?', model: 'He is watering the vegetables. / She is picking tomatoes.', tip: '現在進行形（He/She is ~ing.）で答えるのが定番！' },
  { id: 'ei3_3', q: 'No.3 (イラスト状況): Where are the baskets? (机の下にある想定)', model: 'They are under the table.', tip: '前置詞（on / under / next to）を正確に！' },
  { id: 'ei3_4', q: 'No.4 (あなた自身): Do you like eating vegetables?', model: 'Yes, I do. My favorite vegetable is tomato. / No, I don\'t. I like meat better.', tip: 'Yes/No ＋ 1文プラスすると高評価！' },
  { id: 'ei3_5', q: 'No.5 (あなた自身): What do you usually do on weekends?', model: 'I usually play soccer with my friends. / I often read books at the library.', tip: 'I usually ~. で普段の習慣を答えよう。' }
  ]
  }
  }
    };

  if (typeof window !== 'undefined') {
    window.EIGO_FLOW_STUDY_UNITS = STUDY_UNITS;
    window.EIGO_FLOW_EIKEN_DATA = EIKEN_EXAM_DATA;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.EIGO_FLOW_STUDY_UNITS = STUDY_UNITS;
    globalThis.EIGO_FLOW_EIKEN_DATA = EIKEN_EXAM_DATA;
  }
})();
