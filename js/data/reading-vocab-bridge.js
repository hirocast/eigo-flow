// Phase 92-94: Reading-to-Vocabulary & Grammar Bridge Pack (Grades 5, 4, and 3 — all 49 passages)
// Links every reading passage directly to:
//   1) 6-8 exact passage-matched key words/idioms (Step 1: Vocab pre-teaching)
//   2) 1 key grammar point + verbatim passage example + grammar unitId (Step 2: Grammar pre-check)
// so learners run the optimal cycle: Vocab/Idioms -> Grammar -> Reading -> Targeted Review.
(function () {
  'use strict';

  const READING_VOCAB_BRIDGE = {
    // ===== Grade 5 (15 passages) =====
    er5_1: [
      { en: 'library', ja: '図書館' },
      { en: 'closed', ja: '閉まっている・休館' },
      { en: 'notice', ja: 'お知らせ' },
      { en: 'second floor', ja: '2階' },
      { en: 'borrow', ja: '借りる' },
      { en: 'weeks', ja: '週間' }
    ],
    er5_2: [
      { en: 'weather', ja: '天気' },
      { en: 'sunny', ja: '晴れの' },
      { en: 'visit', ja: '訪れる' },
      { en: 'farm', ja: '農場・牧場' },
      { en: 'fresh', ja: '新鮮な' },
      { en: 'present', ja: 'プレゼント' }
    ],
    er5_3: [
      { en: 'student', ja: '生徒・学生' },
      { en: 'guitar', ja: 'ギター' },
      { en: 'after school', ja: '放課後に' },
      { en: 'usually', ja: 'ふだんは・たいてい' },
      { en: 'station', ja: '駅' },
      { en: 'together', ja: 'いっしょに' }
    ],
    er5_4: [
      { en: 'festival', ja: '祭り・フェスティバル' },
      { en: 'stage', ja: 'ステージ・舞台' },
      { en: 'free', ja: '無料の' },
      { en: 'elementary', ja: '小学校の' },
      { en: 'adults', ja: '大人' },
      { en: 'listen to', ja: '〜を聞く' }
    ],
    er5_5: [
      { en: 'rabbit', ja: 'うさぎ' },
      { en: 'carrots', ja: 'にんじん' },
      { en: 'every morning', ja: '毎朝' },
      { en: 'vegetables', ja: '野菜' },
      { en: 'garden', ja: '庭' },
      { en: 'jump', ja: 'ジャンプする・跳ぶ' }
    ],
    er5_6: [
      { en: 'menu', ja: 'メニュー' },
      { en: 'orange juice', ja: 'オレンジジュース' },
      { en: 'sandwich', ja: 'サンドイッチ' },
      { en: 'chocolate', ja: 'チョコレート' },
      { en: 'special', ja: '特別な' },
      { en: 'save', ja: '節約する・おトクになる' }
    ],
    er5_7: [
      { en: 'welcome', ja: 'ようこそ' },
      { en: 'saturday', ja: '土曜日' },
      { en: 'gym', ja: '体育館' },
      { en: 'piano', ja: 'ピアノ' },
      { en: 'drums', ja: 'ドラム' },
      { en: 'admission', ja: '入場（料）' }
    ],
    er5_8: [
      { en: 'small', ja: '小さい' },
      { en: 'walk', ja: '散歩する・歩く' },
      { en: 'near', ja: '〜の近くに' },
      { en: 'running', ja: '走ること' },
      { en: 'catching', ja: 'キャッチすること' },
      { en: 'always', ja: 'いつも' }
    ],
    er5_9: [
      { en: 'market', ja: '市場・マーケット' },
      { en: 'sweet', ja: '甘い' },
      { en: 'bread', ja: 'パン' },
      { en: 'pretty', ja: 'きれいな・かわいい' },
      { en: 'enjoy', ja: '楽しむ' },
      { en: 'bring', ja: '持ってくる' }
    ],
    er5_10: [
      { en: 'birthday', ja: '誕生日' },
      { en: 'brother', ja: '兄・弟' },
      { en: 'mother', ja: '母' },
      { en: 'house', ja: '家' },
      { en: 'games', ja: 'ゲーム' },
      { en: 'thursday', ja: '木曜日' }
    ],
    er5_11: [
      { en: 'orange', ja: 'オレンジ色の' },
      { en: 'four', ja: '4' },
      { en: 'afternoon', ja: '午後' },
      { en: 'sofa', ja: 'ソファ' },
      { en: 'loves', ja: '大好きである' },
      { en: 'chasing', ja: '追いかけること' }
    ],
    er5_12: [
      { en: 'sundays', ja: '日曜日（ごと）' },
      { en: 'gets up', ja: '起きる' },
      { en: 'helps', ja: '手伝う' },
      { en: 'clean', ja: 'そうじする' },
      { en: 'afternoon', ja: '午後' },
      { en: 'badminton', ja: 'バドミントン' }
    ],
    er5_13: [
      { en: 'supermarket', ja: 'スーパーマーケット' },
      { en: 'sandwiches', ja: 'サンドイッチ' },
      { en: 'kitchen', ja: '台所・キッチン' },
      { en: 'table', ja: 'テーブル' },
      { en: 'lunch', ja: '昼食・ランチ' },
      { en: 'homework', ja: '宿題' }
    ],
    er5_14: [
      { en: 'school lunch', ja: '学校給食' },
      { en: 'curry', ja: 'カレー' },
      { en: 'salad', ja: 'サラダ' },
      { en: 'favorite', ja: 'お気に入りの・大好きな' },
      { en: 'friend', ja: '友だち' },
      { en: 'classroom', ja: '教室' }
    ],
    er5_15: [
      { en: 'friday', ja: '金曜日' },
      { en: 'pandas', ja: 'パンダ' },
      { en: 'elephants', ja: 'ゾウ' },
      { en: 'fruit', ja: 'くだもの' },
      { en: 'take a bus', ja: 'バスに乗る' },
      { en: 'zoo', ja: '動物園' }
    ],

    // ===== Grade 4 (16 passages) =====
    er4_1: [
      { en: 'volunteer', ja: 'ボランティア' },
      { en: 'plant', ja: '植える' },
      { en: 'wear', ja: '着る・身につける' },
      { en: 'clothes', ja: '服' },
      { en: 'gloves', ja: '手袋・軍手' },
      { en: 'for free', ja: '無料で' }
    ],
    er4_2: [
      { en: 'inviting', ja: '招待すること' },
      { en: 'birthday', ja: '誕生日' },
      { en: 'station', ja: '駅' },
      { en: 'should', ja: '〜すべきか・〜したほうがよいか' },
      { en: 'anything', ja: '何か' },
      { en: 'yesterday', ja: 'きのう' }
    ],
    er4_3: [
      { en: 'winter', ja: '冬' },
      { en: 'slipped', ja: 'すべった' },
      { en: 'hurt', ja: 'けがをした・痛めた' },
      { en: 'nearby', ja: '近くの' },
      { en: 'barked', ja: 'ほえた' },
      { en: 'ambulance', ja: '救急車' }
    ],
    er4_4: [
      { en: 'workshop', ja: '体験教室・ワークショップ' },
      { en: 'materials', ja: '材料' },
      { en: 'provided', ja: '用意された・提供された' },
      { en: 'tools', ja: '道具' },
      { en: 'available', ja: '空いている・利用可能な' },
      { en: 'sign up', ja: '申し込む' }
    ],
    er4_5: [
      { en: 'school trip', ja: '修学旅行' },
      { en: 'heard', ja: '聞いた' },
      { en: 'deer', ja: 'シカ' },
      { en: 'temple', ja: 'お寺' },
      { en: 'cultural festival', ja: '文化祭' },
      { en: 'visitors', ja: '来場者・訪問者' }
    ],
    er4_6: [
      { en: 'thousand', ja: '千' },
      { en: 'mixed', ja: '混ぜた' },
      { en: 'travelers', ja: '旅人たち' },
      { en: 'invented', ja: '発明した' },
      { en: 'machines', ja: '機械' },
      { en: 'flavors', ja: '味・フレーバー' }
    ],
    er4_7: [
      { en: 'attention', ja: 'お知らせ・注目' },
      { en: 'closed', ja: '休館・閉まっている' },
      { en: 'return', ja: '返す・返却する' },
      { en: 'entrance', ja: '入り口' },
      { en: 'as usual', ja: 'いつものように' },
      { en: 'cooperation', ja: '協力' }
    ],
    er4_8: [
      { en: 'decided', ja: '決めた・決心した' },
      { en: 'supermarket', ja: 'スーパーマーケット' },
      { en: 'potatoes', ja: 'じゃがいも' },
      { en: 'onions', ja: 'たまねぎ' },
      { en: 'tasted', ja: '味見した・味わった' },
      { en: 'delicious', ja: 'おいしい' }
    ],
    er4_9: [
      { en: 'annual', ja: '年に一度の・恒例の' },
      { en: 'theme', ja: 'テーマ' },
      { en: 'famous', ja: '有名な' },
      { en: 'creates', ja: '作り出す' },
      { en: 'characters', ja: '登場人物・キャラクター' },
      { en: 'mystery', ja: 'ミステリー・推理' },
      { en: 'local', ja: '地元の' }
    ],
    er4_10: [
      { en: 'relay race', ja: 'リレー競走' },
      { en: 'campsite', ja: 'キャンプ場' },
      { en: 'difficult', ja: '難しい・大変な' },
      { en: 'strong', ja: '強い' },
      { en: 'bright', ja: '明るい・輝く' },
      { en: 'quiet', ja: '静かな' }
    ],
    er4_11: [
      { en: 'antarctica', ja: '南極' },
      { en: 'temperatures', ja: '気温' },
      { en: 'clever', ja: 'かしこい・うまい' },
      { en: 'survive', ja: '生き延びる' },
      { en: 'freezing', ja: '凍えるような' },
      { en: 'outside', ja: '外側' },
      { en: 'taking turns', ja: '交代すること' }
    ],
    er4_12: [
      { en: 'vacation', ja: '休み・休暇' },
      { en: 'schedule', ja: 'スケジュール・予定' },
      { en: 'borrow', ja: '借りる' },
      { en: 'student id card', ja: '生徒証' },
      { en: 'host', ja: '主催する・開く' },
      { en: 'needed', ja: '必要な' }
    ],
    er4_13: [
      { en: 'inviting', ja: '招待すること' },
      { en: 'runner', ja: 'ランナー・走る人' },
      { en: 'match', ja: '試合' },
      { en: 'barbecue', ja: 'バーベキュー' },
      { en: 'east gate', ja: '東門' },
      { en: 'vegetables', ja: '野菜' }
    ],
    er4_14: [
      { en: 'especially', ja: '特に' },
      { en: 'beans', ja: '豆' },
      { en: 'bitter', ja: '苦い' },
      { en: 'expensive', ja: '値段が高い' },
      { en: 'machines', ja: '機械' },
      { en: 'cheaper', ja: 'より安い' }
    ],
    er4_15: [
      { en: 'grandmother', ja: '祖母・おばあちゃん' },
      { en: 'woke up', ja: '目を覚ました' },
      { en: 'sleepy', ja: '眠い' },
      { en: 'mountain', ja: '山' },
      { en: 'taught', ja: '教えた' },
      { en: 'promised', ja: '約束した' }
    ],
    er4_16: [
      { en: 'space', ja: '宇宙' },
      { en: 'lasts', ja: '続く（時間がかかる）' },
      { en: 'tickets', ja: 'チケット・入場券' },
      { en: 'arrive', ja: '到着する' },
      { en: 'planetarium', ja: 'プラネタリウム' },
      { en: 'allowed', ja: '許可された' }
    ],

    // ===== Grade 3 (18 passages) =====
    er3_1: [
      { en: 'instead of', ja: '〜の代わりに' },
      { en: 'collect', ja: '集める' },
      { en: 'be interested in', ja: '〜に興味がある' },
      { en: 'plastic', ja: 'プラスチックの' },
      { en: 'waste', ja: 'ごみ・むだ' },
      { en: 'bottle', ja: 'ボトル・水筒' }
    ],
    er3_2: [
      { en: 'popular', ja: '人気のある' },
      { en: 'special', ja: '特別な' },
      { en: 'reduce', ja: '減らす' },
      { en: 'pollution', ja: '汚染・公害' },
      { en: 'healthy', ja: '健康な' },
      { en: 'older', ja: 'より年上の・高齢の' }
    ],
    er3_3: [
      { en: 'famous', ja: '有名な' },
      { en: 'inventing', ja: '発明すること' },
      { en: 'instant', ja: '即席の・すぐできる' },
      { en: 'enough', ja: '十分な' },
      { en: 'delicious', ja: 'おいしい' },
      { en: 'whole', ja: '丸ごとの・全体の' }
    ],
    er3_4: [
      { en: 'exchange', ja: '交換（留学）の' },
      { en: 'traditional', ja: '伝統的な' },
      { en: 'decorate', ja: '飾る・飾りつける' },
      { en: 'reply', ja: '返信する' },
      { en: 'unforgettable', ja: '忘れられない' },
      { en: 'welcome', ja: '歓迎の・歓迎する' }
    ],
    er3_5: [
      { en: 'electricity', ja: '電気' },
      { en: 'protect', ja: '守る・保護する' },
      { en: 'environment', ja: '環境' },
      { en: 'natural', ja: '自然の' },
      { en: 'disasters', ja: '災害' },
      { en: 'provide', ja: '提供する・供給する' },
      { en: 'future', ja: '未来・将来' }
    ],
    er3_6: [
      { en: 'however', ja: 'しかしながら' },
      { en: 'scientists', ja: '科学者たち' },
      { en: 'necessary', ja: '必要な' },
      { en: 'organize', ja: '整理する' },
      { en: 'information', ja: '情報' },
      { en: 'habit', ja: '習慣' }
    ],
    er3_7: [
      { en: 'urban', ja: '都市の・都会の' },
      { en: 'rooftop', ja: '屋上の' },
      { en: 'dangerous', ja: '危険な' },
      { en: 'provide', ja: '提供する' },
      { en: 'chemicals', ja: '化学物質・農薬' },
      { en: 'residents', ja: '住民たち' },
      { en: 'produces', ja: '生産する・作り出す' }
    ],
    er3_8: [
      { en: 'host family', ja: 'ホストファミリー' },
      { en: 'already', ja: 'すでに・もう' },
      { en: 'language', ja: '言語・語学' },
      { en: 'wildlife', ja: '野生動物' },
      { en: 'souvenir', ja: 'おみやげ' },
      { en: 'surfing', ja: 'サーフィン' }
    ],
    er3_9: [
      { en: 'usually', ja: 'ふだんは・通常' },
      { en: 'explore', ja: '探検する・見て回る' },
      { en: 'workshop', ja: '体験教室・ワークショップ' },
      { en: 'entrance', ja: '入場・入り口' },
      { en: 'materials', ja: '材料・資材' },
      { en: 'register', ja: '登録する・申し込む' },
      { en: 'available', ja: '利用可能な・空いている' },
      { en: 'allowed', ja: '許可された' }
    ],
    er3_10: [
      { en: 'noticed', ja: '気づいた' },
      { en: 'suggested', ja: '提案した' },
      { en: 'worried', ja: '心配した' },
      { en: 'neighbors', ja: '近所の人たち' },
      { en: 'rewarding', ja: 'やりがいのある' },
      { en: 'collected', ja: '集めた' },
      { en: 'garbage', ja: 'ごみ' },
      { en: 'proud', ja: '誇りに思う' }
    ],
    er3_11: [
      { en: 'commuting', ja: '通学・通勤すること' },
      { en: 'instrument', ja: '楽器' },
      { en: 'discovered', ja: '発見した' },
      { en: 'accurately', ja: '正確に' },
      { en: 'regularly', ja: '規則正しく・定期的に' },
      { en: 'foreign', ja: '外国の' },
      { en: 'pronunciation', ja: '発音' },
      { en: 'benefits', ja: '利点・恩恵' }
    ],
    er3_12: [
      { en: 'annual', ja: '年に一度の・恒例の' },
      { en: 'novels', ja: '小説' },
      { en: 'including', ja: '〜を含めて' },
      { en: 'offer', ja: '特典・申し出' },
      { en: 'volunteer', ja: 'ボランティア' },
      { en: 'sign up', ja: '申し込む・登録する' }
    ],
    er3_13: [
      { en: 'weekend', ja: '週末' },
      { en: 'elementary', ja: '初級の・小学校の' },
      { en: 'includes', ja: '〜を含む' },
      { en: 'batteries', ja: '電池' },
      { en: 'prepared', ja: '準備された' },
      { en: 'reserve', ja: '予約する' }
    ],
    er3_14: [
      { en: 'excited', ja: 'わくわくした' },
      { en: 'friendly', ja: '親しみやすい・人懐っこい' },
      { en: 'comfortable', ja: '快適な・履きやすい' },
      { en: 'local', ja: '地元の' },
      { en: 'seafood', ja: 'シーフード・海産物' },
      { en: 'be looking forward to', ja: '〜を楽しみにしている' }
    ],
    er3_15: [
      { en: 'joined', ja: '参加した' },
      { en: 'forest', ja: '森・森林' },
      { en: 'sketched', ja: 'スケッチした' },
      { en: 'nervous', ja: '緊張した' },
      { en: 'exhibition', ja: '展示会・展覧会' },
      { en: 'painting', ja: '絵画・絵を描くこと' }
    ],
    er3_16: [
      { en: 'millions', ja: '何百万もの' },
      { en: 'invented', ja: '発明された' },
      { en: 'forward', ja: '前方へ' },
      { en: 'replaced', ja: '取って代わった・交換した' },
      { en: 'developed', ja: '開発された・発展させた' },
      { en: 'convenient', ja: '便利な' },
      { en: 'transportation', ja: '交通手段' }
    ],
    er3_17: [
      { en: 'important', ja: '重要な' },
      { en: 'training', ja: '訓練・トレーニング' },
      { en: 'volunteer', ja: 'ボランティア' },
      { en: 'manners', ja: 'マナー・行儀' },
      { en: 'avoid', ja: '避ける' },
      { en: 'obstacles', ja: '障害物' },
      { en: 'safely', ja: '安全に' }
    ],
    er3_18: [
      { en: 'improve', ja: '向上させる・改善する' },
      { en: 'memory', ja: '記憶力' },
      { en: 'focus', ja: '集中力' },
      { en: 'organize', ja: '整理する' },
      { en: 'experts', ja: '専門家たち' },
      { en: 'recommend', ja: '勧める・推奨する' },
      { en: 'calm', ja: '落ち着いた・穏やかな' },
      { en: 'habit', ja: '習慣' }
    ]
,
    // ===== Phase 430 Bridge Passages (6 passages) =====
    er5_16: [
      { en: "weekends", ja: "週末" },
      { en: "breakfast", ja: "朝食" },
      { en: "homework", ja: "宿題" },
      { en: "subject", ja: "教科" },
      { en: "science", ja: "理科" },
      { en: "weather", ja: "天気" }
    ],
    er5_17: [
      { en: "season", ja: "季節" },
      { en: "festival", ja: "祭り・フェスティバル" },
      { en: "stage", ja: "ステージ・舞台" },
      { en: "hobby", ja: "趣味" },
      { en: "camera", ja: "カメラ" },
      { en: "together", ja: "一緒に" }
    ],
    er4_17: [
      { en: "inviting", ja: "招待すること" },
      { en: "decided to", ja: "〜することに決めた" },
      { en: "borrow", ja: "借りる" },
      { en: "be ready for", ja: "〜の準備ができている" },
      { en: "forget to", ja: "〜するのを忘れる" },
      { en: "be interested in", ja: "〜に興味がある" }
    ],
    er4_18: [
      { en: "be afraid of", ja: "〜をこわがる" },
      { en: "carefully", ja: "注意深く" },
      { en: "be different from", ja: "〜と違う" },
      { en: "picked", ja: "収穫した・つんだ" },
      { en: "be popular with", ja: "〜に人気がある" },
      { en: "be proud of", ja: "〜を誇りに思う" }
    ],
    er3_19: [
      { en: "used to", ja: "以前はよく〜したものだ" },
      { en: "disappeared", ja: "姿を消した" },
      { en: "project", ja: "計画・プロジェクト" },
      { en: "give up", ja: "あきらめる" },
      { en: "be famous for", ja: "〜で有名である" },
      { en: "be able to", ja: "〜できる" }
    ],
    er3_20: [
      { en: "have never been to", ja: "一度も〜へ行ったことがない" },
      { en: "since", ja: "〜以来" },
      { en: "be good at", ja: "〜が得意である・上手である" },
      { en: "how to use", ja: "〜の使い方" },
      { en: "be worried about", ja: "〜を心配する" },
      { en: "be looking forward to", ja: "〜を楽しみにしている" }
    ],
    er5_18: [
      { en: "spring", ja: "春" },
      { en: "flowers", ja: "花" },
      { en: "sandwiches", ja: "サンドイッチ" },
      { en: "taking pictures", ja: "写真を撮っている" },
      { en: "river", ja: "川" },
      { en: "picnic", ja: "ピクニック" }
    ],
    er5_19: [
      { en: "sing", ja: "歌う" },
      { en: "songs", ja: "歌" },
      { en: "games", ja: "ゲーム" },
      { en: "be good at", ja: "〜が得意である・上手である" },
      { en: "notebook", ja: "ノート" },
      { en: "leaves", ja: "出発する" },
      { en: "be late for", ja: "〜に遅れる" }
    ],
    er4_19: [
      { en: "brass band", ja: "吹奏楽部" },
      { en: "gym", ja: "体育館" },
      { en: "be full of", ja: "〜でいっぱいだ" },
      { en: "cookies", ja: "クッキー" },
      { en: "be sure to", ja: "必ず〜する" },
      { en: "visitors", ja: "来場者" },
      { en: "be glad to", ja: "喜んで〜する・〜してうれしい" }
    ],
    er4_20: [
      { en: "swimmer", ja: "泳ぐ人" },
      { en: "finished", ja: "（〜位で）ゴールした・終えた" },
      { en: "be good at", ja: "〜が得意である・上手である" },
      { en: "decided to", ja: "〜することに決めた" },
      { en: "taught", ja: "教えた" },
      { en: "faster than", ja: "〜より速く" },
      { en: "be ready for", ja: "〜の準備ができている" },
      { en: "be proud of", ja: "〜を誇りに思う" }
    ],
    er3_21: [
      { en: "have used", ja: "（ずっと）使ってきた" },
      { en: "carry", ja: "運ぶ" },
      { en: "reduce", ja: "減らす" },
      { en: "be made of", ja: "〜で作られている" },
      { en: "wrap", ja: "包む" },
      { en: "be surprised at", ja: "〜に驚く" },
      { en: "instead of", ja: "〜の代わりに" },
      { en: "be able to", ja: "〜できる" }
    ],
    er3_22: [
      { en: "misses", ja: "〜がいなくてさびしく思う" },
      { en: "won second prize", ja: "2位になった" },
      { en: "so nervous that", ja: "とても緊張していたので" },
      { en: "be afraid of", ja: "〜をこわがる" },
      { en: "in front of", ja: "〜の前で" },
      { en: "have never seen", ja: "一度も見たことがない" },
      { en: "be able to", ja: "〜できる" },
      { en: "which city", ja: "どの都市" }
    ]
  };

  // Phase 94: Key Grammar Point mapped to every reading passage (all 49 passages)
  const READING_GRAMMAR_BRIDGE = {
    // ===== Grade 5 (15 passages) =====
    er5_1: {
      unitId: 'k5_5',
      label: 'can（〜できる）と禁止の命令文',
      example: 'Students can borrow five books',
      tip: '1. can＋動詞の原形で「〜できる」（疑問は Can＋主語＋原形?、否定は cannot＋原形）。2. 禁止の命令文は「Don\'t＋動詞の原形」で「〜してはいけません」（丁寧な掲示では Please do not＋原形＝「〜しないでください」も使います）。',
      points: [
        { label: 'can（〜できる）', example: 'Students can borrow five books', tip: 'can＋動詞の原形で「〜できる」（疑問は Can＋主語＋原形?、否定は cannot＋原形）。' },
        { label: '禁止の命令文（Don\'t / Please do not）', example: 'Please do not eat or drink in the library.', tip: 'Don\'t＋動詞の原形で「〜してはいけません」（丁寧な掲示では Please do not＋原形）。' }
      ]
    },
    er5_2: { unitId: 'k5_6', label: '現在形（習慣）と want to（〜したい）', example: 'We visit a big farm every morning', tip: '毎日の習慣は現在形（visit / drink）、〜したいは want to＋原形で表します。' },
    er5_3: { unitId: 'k5_3', label: '三単現のs（He plays / likes）', example: 'He plays the guitar in the school club', tip: '主語が he / she / 1人の人のとき、今の習慣を表す動詞に s をつけます。' },
    er5_4: { unitId: 'k5_5', label: '命令文（Come to〜）と can', example: 'You can listen to five school bands', tip: '動詞から始まる文は「〜に来てね！」という案内、can で「〜できる」を表します。' },
    er5_5: { unitId: 'k5_5', label: 'can（〜できる）と三単現のs', example: 'Mochi can jump very high!', tip: 'can の後ろは必ず動詞の原形（jump）。Mochi loves の s と比べて確認しよう！' },
    er5_6: { unitId: 'k5_7', label: '数・値段の読み取りと Special Set', example: 'Any drink + Cake = 500 yen', tip: 'メニュー表では「単品価格」と「セット割引（Save）」の数字を正確に比べよう。' },
    er5_7: { unitId: 'k5_5', label: '命令文（Please come）と will', example: 'Students will play the piano', tip: 'これからの予定を表す will＋原形 と、丁寧な案内 Please come を押さえよう。' },
    er5_8: { unitId: 'k5_3', label: '三単現のs と 動名詞（〜すること）', example: 'Pochi loves running and catching a red ball', tip: 'love＋動詞ing で「〜することが大好き」。主語が Pochi なので loves に s がつきます。' },
    er5_9: { unitId: 'k5_5', label: 'can（〜できる）と曜日・時刻の前置詞', example: 'You can buy fresh apples', tip: 'from A to B（AからBまで）、at 11:00 a.m.（時刻は at）と can をセットで確認！' },
    er5_10: { unitId: 'k5_4', label: '疑問文（Can you〜?）と助動詞 can', example: 'Can you come to our house at 2:00 p.m.?', tip: 'Can you〜? で「〜できますか（来られますか）？」と誘う定番フレーズです。' },
    er5_11: { unitId: 'k5_1', label: 'be動詞（is）と所有格（His / our）', example: 'His name is Tama. He is four years old.', tip: '年齢や名前の紹介は be動詞（is）。He→his、We→our のつながりを確認しよう。' },
    er5_12: { unitId: 'k5_3', label: '三単現のs と 曜日の複数形（On Sundays）', example: 'On Sundays, Mika usually gets up at eight', tip: 'On Sundays は「毎週日曜日に」。Mika が主語なので gets / helps / plays に s がつきます。' },
    er5_13: { unitId: 'k5_3', label: 'There are（〜がある）と命令文', example: 'There are some sandwiches and apples', tip: 'There are＋複数形で「〜があります」。Please eat〜 / Do your〜 の命令文も注目！' },
    er5_14: { unitId: 'k5_1', label: 'be動詞 と 時刻の表し方', example: 'Curry is my favorite food!', tip: '「私のお気に入り」は my favorite 〜。場所（in our classroom）と時刻（at twelve thirty）を確認。' },
    er5_15: { unitId: 'k5_6', label: 'want to（〜したい）と be going to', example: 'I want to see the pandas and elephants', tip: 'want to＋原形で「〜したい」、be going to で「〜へ行く予定」を表します。' },

    // ===== Grade 4 (16 passages) =====
    er4_1: { unitId: 'k4_4', label: '接続詞 if（もし〜なら）と命令文', example: 'If it rains, we will do it on Sunday', tip: 'If＋現在形, will〜 で「もし〜なら…します」。雨天時の変更条件を見落とさないで！' },
    er4_2: { unitId: 'k4_2', label: '助動詞（Could you / Should I）と動名詞', example: 'Could you tell me how to get to your house', tip: 'Could you〜? は丁寧な依頼、Should I〜? は「〜すべきですか？」と聞く表現です。' },
    er4_3: { unitId: 'k4_1', label: '過去形（規則・不規則動詞）', example: 'Mr. Sato slipped on the ice and hurt his leg', tip: '物語文は過去形（slipped / ran / heard / called）の連続で出来事の順番を追いましょう。' },
    er4_4: { unitId: 'k4_6', label: '案内文の表現（do not need to〜）', example: 'you do not need to bring any tools', tip: 'do not need to〜 で「〜する必要はない」。持ち物・定員・締切の条件表現に注目！' },
    er4_5: { unitId: 'k4_1', label: '過去の疑問文（How was / Did you）', example: 'How was your school trip to Nara last week?', tip: 'Did you＋原形 で「〜しましたか？」。過去形（heard / saw）と未来（be going to）の切替に注意。' },
    er4_6: { unitId: 'k4_3', label: '不定詞（〜するために）と過去形', example: 'mixed snow with milk and rice to make a cold sweet food', tip: 'to＋動詞の原形で「〜するために（目的）」。歴史の説明文で頻出のパターンです。' },
    er4_7: { unitId: 'k4_2', label: '未来の表現（will be closed / will open）', example: 'The City Library will be closed on Monday', tip: 'will be closed で「休館になります」。日時・例外ルール（still return）を押さえよう。' },
    er4_8: { unitId: 'k4_3', label: '不定詞（decide to / It took 人 時間 to）', example: 'It took him about one hour to make it', tip: 'decide to〜（〜すると決める）、It took 人 時間 to〜（〜するのに時間がかかった）は4級超頻出！' },
    er4_9: { unitId: 'k4_3', label: '不定詞（want to〜）と案内文の条件', example: 'Students who want to listen to his talk need a free ticket', tip: '「〜したい生徒は無料チケットが必要」のように、条件つきの1文を区切って読もう。' },
    er4_10: { unitId: 'k4_4', label: '接続詞 because と過去形の語り', example: 'it was a little difficult because the wind was strong', tip: 'because の後ろに「理由」が来ます。長文の「Why〜?」設問の根拠になりやすい場所！' },
    er4_11: { unitId: 'k4_5', label: '最上級（one of the coldest）と不定詞', example: 'one of the coldest places on Earth', tip: 'one of the＋最上級＋複数名詞で「最も〜なものの1つ」。なぜそうするのか（because）も追おう。' },
    er4_12: { unitId: 'k4_8', label: '掲示文のルール表現（up to / No 〜 is needed）', example: 'Students can borrow up to 5 books for 2 weeks', tip: 'up to 5（最大5冊まで）、No sign-up is needed（申込不要）は掲示問題の大定番！' },
    er4_13: { unitId: 'k4_2', label: '丁寧な誘い（Would you like to〜?）', example: 'Would you like to come with us?', tip: 'Would you like to〜? は「〜しませんか？」。Thank you for 〜ing も一緒に覚えよう。' },
    er4_14: { unitId: 'k4_5', label: '比較級（much cheaper and easier）', example: 'solid chocolate bars became much cheaper and easier', tip: 'much＋比較級で「ずっと〜」。過去（expensive）と今（cheaper）の対比に注目！' },
    er4_15: { unitId: 'k4_3', label: '疑問詞＋to（how to make）と最上級', example: 'her grandmother taught her how to make corn soup', tip: 'how to＋原形で「〜の作り方」。promise to〜（〜すると約束する）も4級重要表現です。' },
    er4_16: { unitId: 'k4_4', label: '接続詞 before と 動名詞主語', example: 'Please arrive 10 minutes before the show starts', tip: 'before＋主語＋動詞で「〜が始まる前に」。Taking photos ... is not allowed（写真撮影禁止）も頻出！' },

    // ===== Grade 3 (18 passages) =====
    er3_1: { unitId: 'k3_4', label: '関係代名詞 who と want 人 to〜', example: 'give them to people who need them', tip: 'people who need them で「それらを必要とする人々」。後ろから名詞を説明する語順に慣れよう！' },
    er3_2: { unitId: 'k3_5', label: '動名詞主語（Using bicycles ...）と比較', example: 'Using bicycles also helps reduce air pollution', tip: '動詞ing が文の先頭に来たら「〜すること」が主語。単数扱いなので helps に s がつきます。' },
    er3_3: { unitId: 'k3_2', label: '現在完了（経験）と受動態', example: 'Have you ever heard of Momofuku Ando?', tip: 'Have you ever＋過去分詞? で「これまでに〜したことがありますか？」。末尾の are eaten（受動態）も確認！' },
    er3_4: { unitId: 'k3_1', label: 'SVOC（make O C）と過去分詞の後置修飾', example: 'an exchange student named Anna from Australia', tip: 'named Anna（アンナという名前の）と、make her stay unforgettable（彼女の滞在を忘れられないものにする）がカギ！' },
    er3_5: { unitId: 'k3_5', label: '接続詞 Even though（〜だけれども）', example: 'Even though buying solar panels costs a lot of money', tip: 'Even though〜 は「〜だけれども（譲歩）」。その直後に筆者の言いたいプラス面が来ます！' },
    er3_6: { unitId: 'k3_4', label: '関係代名詞 who と 接続詞 that', example: 'students who sleep eight hours often remember English words better', tip: 'who sleep eight hours が students を説明。That is why〜（それが〜の理由だ）も超頻出！' },
    er3_7: { unitId: 'k3_2', label: '現在完了 と not only A but also B', example: 'not only produces delicious honey, but also helps city residents', tip: 'not only A but also B（AだけでなくBも）は3級長文の結論パートで大定番の構文です。' },
    er3_8: { unitId: 'k3_2', label: '現在完了（継続・完了：for / already）', example: 'I have been in Sydney for two weeks now!', tip: 'have been in〜 for 期間 で「ずっと〜にいる」、have already＋過去分詞 で「すでに〜した」。' },
    er3_9: { unitId: 'k3_1', label: '受動態（is not allowed / are sold）', example: 'eating is not allowed inside the exhibition halls', tip: 'be動詞＋allowed（許可される）の否定は「禁止」。掲示問題では禁止・条件の受動態が必ず狙われます！' },
    er3_10: { unitId: 'k3_4', label: '関係代名詞 who と make 人 形容詞', example: 'Seeing ducks swim in the cleaner water made me feel proud', tip: 'local neighbors who came to help（手伝いに来てくれた近所の人）と make 人＋原形 の2大構文を確認！' },
    er3_11: { unitId: 'k3_3', label: '関係代名詞 who と 動名詞主語', example: 'students who practice an instrument regularly often develop stronger memory', tip: '長い主語（students who ...）の切れ目を見つけて、動詞（develop）をパッと見抜くのが3級満点のコツ！' },
    er3_12: { unitId: 'k3_1', label: '受動態（will be used to〜）', example: 'All money from the sale will be used to buy new books', tip: 'will be＋過去分詞 で「〜される予定です」。売上金の使い道は掲示設問の定番ターゲット！' },
    er3_13: { unitId: 'k3_1', label: '受動態（will be prepared by〜）と不定詞', example: 'All tools will be prepared by the center', tip: '「道具はセンターが用意してくれる → 何も持参不要」という言い換えを正確に読み取ろう。' },
    er3_14: { unitId: 'k3_5', label: '間接疑問・if（〜かどうか）と SVOC', example: 'Please let me know if there is any food you cannot eat', tip: 'let me know if〜 は「もし〜なら（〜かどうか）教えてね」。Eメール問題の最重要表現！' },
    er3_15: { unitId: 'k3_3', label: '疑問詞＋to（how to mix）と現在完了進行形', example: 'a famous painter taught us how to mix watercolors', tip: 'how to＋原形（〜のやり方）と、末尾の What have you been doing?（ずっとしていたこと）を確認！' },
    er3_16: { unitId: 'k3_1', label: '受動態（was invented / was developed / are loved）', example: 'The first bicycle-like machine was invented in Germany in 1817', tip: '歴史の説明文は受動態（was＋過去分詞）の連続。「いつ・どこで・何がされたか」を整理して読もう！' },
    er3_17: { unitId: 'k3_4', label: '関係代名詞 who と 分詞の後置修飾', example: 'helping people who cannot see well', tip: 'a guide dog wearing a harness（ハーネスをつけた盲導犬）のように、-ing が後ろから名詞を飾る形にも注目！' },
    er3_18: { unitId: 'k3_5', label: '原級比較（as〜as）と動名詞主語', example: 'going to bed on time is just as important as practicing hard', tip: 'as＋形容詞＋as で「〜と同じくらい…」。動名詞主語（Turning off / Reading）とあわせて3級総仕上げ！' }
,
    // ===== Phase 430 Bridge Passages (6 passages) =====
    er5_16: { unitId: "k5_2", label: "一般動詞（get up / eat / do）と曜日の前置詞 on", example: "On Saturday, I get up at eight and eat breakfast", tip: "曜日の前は on、時刻の前は at。and で2つの動作（get up と eat）をつないでいるので、両方の動詞を見落とさないで！" },
    er5_17: { unitId: "k5_8", label: "There is / There are と Let's（〜しよう）", example: "Let's go to the festival together!", tip: "There is＋1つ、There are＋複数で「〜がある」。Let's＋動詞の原形で「一緒に〜しよう」と誘う定番表現です。" },
    er4_17: { unitId: "k4_3", label: "不定詞（decide to / want to / forget to）", example: "so I decided to join the club", tip: "decide to〜（〜すると決める）、forget to〜（〜するのを忘れる）。to の後ろは必ず動詞の原形！" },
    er4_18: { unitId: "k4_2", label: "助動詞＋be（will be / can be / Don't be）", example: "This salad will be popular with the younger students.", tip: "will / can / Don't の後ろは be動詞の原形 be。be afraid of / be popular with / be proud of はこの形でそのまま本文に出てきます。" },
    er3_19: { unitId: "k3_4", label: "関係代名詞 who と used to / be able to", example: "a group of junior high school students who loved nature", tip: "who loved nature が students を後ろから説明。長い主語の切れ目を見つけ、動詞 started をすばやく見抜こう！" },
    er3_20: { unitId: "k3_2", label: "現在完了（経験 never / 継続 since）", example: "I have played the violin since I was seven", tip: "have never been to〜（一度も〜へ行ったことがない）と have played ... since〜（〜からずっと弾いている）の2用法をセットで確認！" },
    er5_18: { unitId: "k5_5", label: "現在進行形（be動詞＋~ing）", example: "My mother is making sandwiches.", tip: "is＋~ing で「今〜している」。家族それぞれの動作（making / taking / running / reading）を、人とセットで読もう！" },
    er5_19: { unitId: "k5_5", label: "命令文（Please〜 / Don't be〜）", example: "Don't be late for the bus!", tip: "Don't＋動詞の原形で「〜しないで」。be動詞の命令文は be をそのまま使います。be late for（〜に遅れる）が本文にそのまま出てきます。" },
    er4_19: { unitId: "k4_2", label: "未来の will（will be full of / will be glad to）", example: "The gym will be full of people, so please come early.", tip: "will の後ろは be の原形。be full of と be glad to の熟語が、will be の形でそのまま本文に出てきます。" },
    er4_20: { unitId: "k4_5", label: "比較級（faster than）", example: "he could swim faster than before", tip: "faster than before（前より速く）は比較級＋than。最下位から3位への変化を、比較の表現で読み取ろう！" },
    er3_21: { unitId: "k3_4", label: "目的格の関係代名詞 which と現在完了", example: "a square piece of cloth which people in Japan have used for more than one thousand years", tip: "which 以下が cloth を後ろから説明しています。which の中に現在完了（have used ... for）が入った長い名詞のかたまりを、1つのまとまりとして読もう！" },
    er3_22: { unitId: "k3_5", label: "so〜that（とても…なので〜）と間接疑問", example: "I was so nervous that I could not speak well.", tip: "so＋形容詞＋that〜で「とても…なので〜」。最後の which city we should visit（間接疑問）も、Eメール問題の定番です！" }
  };

  function inferGrade(passageId) {
    const m = /^er(5|4|3|2p)_/.exec(String(passageId || ''));
    return m ? m[1] : '3';
  }

  function getBridgeWords(passageId) {
    const list = READING_VOCAB_BRIDGE[passageId];
    const g = inferGrade(passageId);
    return Array.isArray(list) ? list.map(x => ({ en: x.en, ja: x.ja, grade: g })) : [];
  }

  function getBridgeGrammar(passageId) {
    const g = READING_GRAMMAR_BRIDGE[passageId];
    return g ? { ...g, passageId } : null;
  }

  const api = {
    READING_VOCAB_BRIDGE,
    READING_GRAMMAR_BRIDGE,
    getBridgeWords,
    getBridgeGrammar
  };
  if (typeof window !== 'undefined') window.EIGO_FLOW_READING_VOCAB_BRIDGE = api;
  if (typeof globalThis !== 'undefined') globalThis.EIGO_FLOW_READING_VOCAB_BRIDGE = api;
})();
