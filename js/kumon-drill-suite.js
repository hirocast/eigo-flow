// ==================== Eigo Flow Phase 117 & 124: Kumon Core Suite (K15 135-Step Pattern Drills, K16 4-Stage Writing Fading, K18 Dynamic Pacing) ====================
(function (global) {
  'use strict';

  // K15: 27 Progressive Pattern-Transformation Sets (5 steps each = 135 micro-step items across Grades 5 / 4 / 3)
  const PATTERN_DRILLS = [
    // --- Grade 5 (9 sets x 5 = 45 steps) ---
    {
      id: 'pat_g5_be', grade: '5', title: 'be動詞 5連変換（肯定→否定→疑問→複数→過去入門）', unitId: 'k5_1',
      steps: [
        { tag: '① 基本（肯定）', jp: 'ケンは生徒です。', en: 'Ken is a student.', focus: 'is' },
        { tag: '② 否定にする', jp: 'ケンは生徒ではありません。', en: 'Ken is not a student.', focus: 'not' },
        { tag: '③ 疑問にする', jp: 'ケンは生徒ですか？', en: 'Is Ken a student?', focus: 'Is' },
        { tag: '④ 主語を複数にする', jp: '彼らは生徒です。', en: 'They are students.', focus: 'are' },
        { tag: '⑤ 複数の疑問にする', jp: '彼らは生徒ですか？', en: 'Are they students?', focus: 'Are' }
      ]
    },
    {
      id: 'pat_g5_do', grade: '5', title: '一般動詞（I/you）5連変換', unitId: 'k5_2',
      steps: [
        { tag: '① 基本（肯定）', jp: 'あなたは毎日テニスをします。', en: 'You play tennis every day.', focus: 'play' },
        { tag: '② 否定にする', jp: 'あなたは毎日テニスをしません。', en: 'You do not play tennis every day.', focus: 'do not' },
        { tag: '③ 疑問にする', jp: 'あなたは毎日テニスをしますか？', en: 'Do you play tennis every day?', focus: 'Do' },
        { tag: '④ 目的語を変える', jp: 'あなたは毎日サッカーをしますか？', en: 'Do you play soccer every day?', focus: 'soccer' },
        { tag: '⑤ 疑問詞をつける', jp: 'あなたはいつテニスをしますか？', en: 'When do you play tennis?', focus: 'When' }
      ]
    },
    {
      id: 'pat_g5_3s', grade: '5', title: '三単現の s 5連変換（he/she）', unitId: 'k5_3',
      steps: [
        { tag: '① 基本（肯定）', jp: '彼女は英語を勉強します。', en: 'She studies English.', focus: 'studies' },
        { tag: '② 否定にする', jp: '彼女は英語を勉強しません。', en: 'She does not study English.', focus: 'does not' },
        { tag: '③ 疑問にする', jp: '彼女は英語を勉強しますか？', en: 'Does she study English?', focus: 'Does' },
        { tag: '④ 主語を変える', jp: 'トムは英語を勉強しますか？', en: 'Does Tom study English?', focus: 'Tom' },
        { tag: '⑤ 疑問詞をつける', jp: '彼女は何を勉強しますか？', en: 'What does she study?', focus: 'What' }
      ]
    },
    {
      id: 'pat_g5_can', grade: '5', title: '助動詞 can 5連変換', unitId: 'k5_4',
      steps: [
        { tag: '① 基本（肯定）', jp: '彼は速く泳げます。', en: 'He can swim fast.', focus: 'can' },
        { tag: '② 否定にする', jp: '彼は速く泳げません。', en: 'He cannot swim fast.', focus: 'cannot' },
        { tag: '③ 疑問にする', jp: '彼は速く泳げますか？', en: 'Can he swim fast?', focus: 'Can' },
        { tag: '④ 動詞を変える', jp: '彼は速く走れますか？', en: 'Can he run fast?', focus: 'run' },
        { tag: '⑤ 依頼にする', jp: '私を手伝ってくれますか？', en: 'Can you help me?', focus: 'help' }
      ]
    },
    {
      id: 'pat_g5_ing', grade: '5', title: '現在進行形（be + -ing）5連変換', unitId: 'k5_5',
      steps: [
        { tag: '① 基本（肯定）', jp: '彼女は今本を読んでいます。', en: 'She is reading a book now.', focus: 'reading' },
        { tag: '② 否定にする', jp: '彼女は今本を読んでいません。', en: 'She is not reading a book now.', focus: 'not' },
        { tag: '③ 疑問にする', jp: '彼女は今本を読んでいますか？', en: 'Is she reading a book now?', focus: 'Is' },
        { tag: '④ 主語を複数に', jp: '彼らは今本を読んでいます。', en: 'They are reading books now.', focus: 'are' },
        { tag: '⑤ 疑問詞をつける', jp: '彼女は今何をしていますか？', en: 'What is she doing now?', focus: 'What' }
      ]
    },
    {
      id: 'pat_g5_wh', grade: '5', title: '疑問詞（Where/Whose/How many）5連変換', unitId: 'k5_6',
      steps: [
        { tag: '① Where + is', jp: '駅はどこですか？', en: 'Where is the station?', focus: 'Where' },
        { tag: '② Where + do', jp: 'あなたはどこに住んでいますか？', en: 'Where do you live?', focus: 'live' },
        { tag: '③ Where + does', jp: 'ケンはどこに住んでいますか？', en: 'Where does Ken live?', focus: 'does' },
        { tag: '④ Whose', jp: 'これはだれのバッグですか？', en: 'Whose bag is this?', focus: 'Whose' },
        { tag: '⑤ How many', jp: 'ペンを何本持っていますか？', en: 'How many pens do you have?', focus: 'How many' }
      ]
    },
    {
      id: 'pat_g5_imp', grade: '5', title: "命令文・禁止・誘い（Don't / Let's）5連変換", unitId: 'k5_7',
      steps: [
        { tag: '① 基本の命令文', jp: '窓を開けなさい。', en: 'Open the window.', focus: 'Open' },
        { tag: '② 丁寧にする', jp: '窓を開けてください。', en: 'Please open the window.', focus: 'Please' },
        { tag: '③ 禁止にする', jp: 'ここで走ってはいけません。', en: 'Do not run here.', focus: 'Do not' },
        { tag: '④ 誘いにする', jp: '一緒にサッカーをしましょう。', en: "Let's play soccer together.", focus: "Let's" },
        { tag: '⑤ be動詞の命令文', jp: '図書館では静かにしなさい。', en: 'Be quiet in the library.', focus: 'Be' }
      ]
    },
    {
      id: 'pat_g5_prep', grade: '5', title: '前置詞（at / on / in / by）5連変換', unitId: 'k5_8',
      steps: [
        { tag: '① 時刻の at', jp: '私は7時に起きます。', en: 'I get up at seven.', focus: 'at' },
        { tag: '② 曜日の on', jp: '私は日曜日にテニスをします。', en: 'I play tennis on Sunday.', focus: 'on' },
        { tag: '③ 季節・月の in', jp: '私は夏に泳ぎます。', en: 'I swim in summer.', focus: 'in' },
        { tag: '④ 場所の in', jp: '私の兄は大阪に住んでいます。', en: 'My brother lives in Osaka.', focus: 'in' },
        { tag: '⑤ 手段の by', jp: '私はバスで学校へ行きます。', en: 'I go to school by bus.', focus: 'by' }
      ]
    },
    {
      id: 'pat_g5_pron', grade: '5', title: '代名詞（所有格・目的格 me/him/her）5連変換', unitId: 'k5_8',
      steps: [
        { tag: '① 所有格 my', jp: 'これは私の新しい自転車です。', en: 'This is my new bike.', focus: 'my' },
        { tag: '② 目的格 him', jp: '私は彼をよく知っています。', en: 'I know him very well.', focus: 'him' },
        { tag: '③ 目的格 her', jp: 'ケンは彼女を助けます。', en: 'Ken helps her.', focus: 'her' },
        { tag: '④ 目的格 me', jp: '私にあなたの写真を見せてください。', en: 'Please show me your picture.', focus: 'me' },
        { tag: '⑤ 所有格 their', jp: '私は彼らの学校が好きです。', en: 'I like their school.', focus: 'their' }
      ]
    },
    // --- Grade 4 (9 sets x 5 = 45 steps) ---
    {
      id: 'pat_g4_past', grade: '4', title: '一般動詞の過去形 5連変換', unitId: 'k4_1',
      steps: [
        { tag: '① 基本（肯定）', jp: '彼女は昨日京都を訪れました。', en: 'She visited Kyoto yesterday.', focus: 'visited' },
        { tag: '② 否定にする', jp: '彼女は昨日京都を訪れませんでした。', en: 'She did not visit Kyoto yesterday.', focus: 'did not' },
        { tag: '③ 疑問にする', jp: '彼女は昨日京都を訪れましたか？', en: 'Did she visit Kyoto yesterday?', focus: 'Did' },
        { tag: '④ 疑問詞をつける', jp: '彼女は昨日どこを訪れましたか？', en: 'Where did she visit yesterday?', focus: 'Where' },
        { tag: '⑤ 不規則動詞に変える', jp: '彼女は昨日京都へ行きました。', en: 'She went to Kyoto yesterday.', focus: 'went' }
      ]
    },
    {
      id: 'pat_g4_fut', grade: '4', title: '未来表現（will / be going to）5連変換', unitId: 'k4_2',
      steps: [
        { tag: '① will 肯定', jp: '明日は晴れるでしょう。', en: 'It will be sunny tomorrow.', focus: 'will' },
        { tag: '② will 否定', jp: '明日は晴れないでしょう。', en: 'It will not be sunny tomorrow.', focus: 'will not' },
        { tag: '③ will 疑問', jp: '明日は晴れるでしょうか？', en: 'Will it be sunny tomorrow?', focus: 'Will' },
        { tag: '④ be going to 肯定', jp: '私は明日勉強するつもりです。', en: 'I am going to study tomorrow.', focus: 'going to' },
        { tag: '⑤ be going to 疑問', jp: 'あなたは明日勉強するつもりですか？', en: 'Are you going to study tomorrow?', focus: 'Are' }
      ]
    },
    {
      id: 'pat_g4_inf', grade: '4', title: '不定詞（to + 動詞の原形）5連変換', unitId: 'k4_3',
      steps: [
        { tag: '① want to（名詞的）', jp: '私は英語を話したいです。', en: 'I want to speak English.', focus: 'want to' },
        { tag: '② 否定にする', jp: '私はそれをしたくありません。', en: 'I do not want to do it.', focus: 'do not' },
        { tag: '③ 目的（〜するために）', jp: '彼は勉強するために図書館へ行きました。', en: 'He went to the library to study.', focus: 'to study' },
        { tag: '④ 形容詞的用法', jp: '私は読む本がたくさんあります。', en: 'I have many books to read.', focus: 'to read' },
        { tag: '⑤ It is ... to', jp: '英語を話すことは楽しいです。', en: 'It is fun to speak English.', focus: 'It is' }
      ]
    },
    {
      id: 'pat_g4_comp', grade: '4', title: '比較級・最上級・as...as 5連変換', unitId: 'k4_4',
      steps: [
        { tag: '① 原級（基本）', jp: 'ケンは背が高いです。', en: 'Ken is tall.', focus: 'tall' },
        { tag: '② 比較級にする', jp: 'ケンはトムより背が高いです。', en: 'Ken is taller than Tom.', focus: 'taller than' },
        { tag: '③ 最上級にする', jp: 'ケンはクラスで一番背が高いです。', en: 'Ken is the tallest in his class.', focus: 'the tallest' },
        { tag: '④ 同等比較 as...as', jp: 'ケンはトムと同じくらい背が高いです。', en: 'Ken is as tall as Tom.', focus: 'as tall as' },
        { tag: '⑤ more を使う比較', jp: 'この本はあの本よりおもしろいです。', en: 'This book is more interesting than that one.', focus: 'more interesting' }
      ]
    },
    {
      id: 'pat_g4_there', grade: '4', title: 'There is / are 5連変換', unitId: 'k4_5',
      steps: [
        { tag: '① 単数肯定', jp: '机の上にペンが1本あります。', en: 'There is a pen on the desk.', focus: 'There is' },
        { tag: '② 複数肯定', jp: '机の上にペンが3本あります。', en: 'There are three pens on the desk.', focus: 'There are' },
        { tag: '③ 否定にする', jp: '机の上にペンはありません。', en: 'There are not any pens on the desk.', focus: 'any' },
        { tag: '④ 疑問にする', jp: '机の上にペンはありますか？', en: 'Are there any pens on the desk?', focus: 'Are there' },
        { tag: '⑤ 過去にする', jp: '昨日公園に犬が1匹いました。', en: 'There was a dog in the park yesterday.', focus: 'There was' }
      ]
    },
    {
      id: 'pat_g4_conj', grade: '4', title: '接続詞（when / because / if / that）5連変換', unitId: 'k4_6',
      steps: [
        { tag: '① when（〜のとき）', jp: '家に帰ったとき、私は手を洗います。', en: 'When I come home, I wash my hands.', focus: 'When' },
        { tag: '② because（なぜなら）', jp: '疲れていたので早く寝ました。', en: 'I went to bed early because I was tired.', focus: 'because' },
        { tag: '③ if（もし〜なら）', jp: '明日雨なら家にいます。', en: 'If it rains tomorrow, I will stay home.', focus: 'rains' },
        { tag: '④ think that', jp: '彼は親切だと思います。', en: 'I think that he is kind.', focus: 'that' },
        { tag: '⑤ know that', jp: '彼女が日本出身だと知っています。', en: 'I know that she is from Japan.', focus: 'know' }
      ]
    },
    {
      id: 'pat_g4_ger', grade: '4', title: '動名詞（enjoy / finish / 前置詞 + -ing）5連変換', unitId: 'k4_7',
      steps: [
        { tag: '① enjoy + -ing', jp: '私は本を読むことを楽しみます。', en: 'I enjoy reading books.', focus: 'reading' },
        { tag: '② finish + -ing', jp: '彼女は宿題を終えました。', en: 'She finished doing her homework.', focus: 'doing' },
        { tag: '③ 主語の -ing', jp: '写真を撮ることは楽しいです。', en: 'Taking pictures is fun.', focus: 'Taking' },
        { tag: '④ 前置詞 + -ing', jp: '手伝ってくれてありがとう。', en: 'Thank you for helping me.', focus: 'helping' },
        { tag: '⑤ be good at + -ing', jp: 'ケンは料理をするのが得意です。', en: 'Ken is good at cooking.', focus: 'cooking' }
      ]
    },
    {
      id: 'pat_g4_aux', grade: '4', title: '助動詞（must / have to / should / May I）5連変換', unitId: 'k4_8',
      steps: [
        { tag: '① must（義務）', jp: 'あなたは今勉強しなければなりません。', en: 'You must study now.', focus: 'must' },
        { tag: '② have to に言い換え', jp: '私は早く起きなければなりません。', en: 'I have to get up early.', focus: 'have to' },
        { tag: '③ don\'t have to（不要）', jp: 'あなたはそこへ行く必要はありません。', en: 'You do not have to go there.', focus: 'do not have to' },
        { tag: '④ should（助言）', jp: 'あなたはもっと水を飲むべきです。', en: 'You should drink more water.', focus: 'should' },
        { tag: '⑤ May I（許可）', jp: 'あなたのペンを使ってもいいですか？', en: 'May I use your pen?', focus: 'May I' }
      ]
    },
    {
      id: 'pat_g4_pastprog', grade: '4', title: '過去進行形＆SVC（look / become）5連変換', unitId: 'k4_7',
      steps: [
        { tag: '① was + -ing', jp: '私は昨日8時に勉強していました。', en: 'I was studying at eight yesterday.', focus: 'was studying' },
        { tag: '② were + -ing', jp: '彼らはその時サッカーをしていました。', en: 'They were playing soccer then.', focus: 'were playing' },
        { tag: '③ 過去進行の疑問', jp: 'あなたはその時何をしていましたか？', en: 'What were you doing then?', focus: 'were you' },
        { tag: '④ look + 形容詞', jp: '彼女は今日とてもうれしそうに見えます。', en: 'She looks very happy today.', focus: 'looks' },
        { tag: '⑤ become + 名詞', jp: '私は将来先生になりたいです。', en: 'I want to become a teacher in the future.', focus: 'become' }
      ]
    },
    // --- Grade 3 (9 sets x 5 = 45 steps) ---
    {
      id: 'pat_g3_pass', grade: '3', title: '受動態（be + 過去分詞）5連変換', unitId: 'k3_1',
      steps: [
        { tag: '① 能動態（基準）', jp: 'トムはこの歌を書きます。', en: 'Tom writes this song.', focus: 'writes' },
        { tag: '② 現在受動態', jp: 'この歌はトムによって書かれます。', en: 'This song is written by Tom.', focus: 'is written' },
        { tag: '③ 過去受動態', jp: 'この歌はトムによって書かれました。', en: 'This song was written by Tom.', focus: 'was written' },
        { tag: '④ 受動態の否定', jp: 'この歌はトムによって書かれませんでした。', en: 'This song was not written by Tom.', focus: 'was not' },
        { tag: '⑤ 受動態の疑問', jp: 'この歌はトムによって書かれましたか？', en: 'Was this song written by Tom?', focus: 'Was' }
      ]
    },
    {
      id: 'pat_g3_perf_cont', grade: '3', title: '現在完了（継続 have + 過去分詞）5連変換', unitId: 'k3_2',
      steps: [
        { tag: '① 基本（for）', jp: '私は5年間東京に住んでいます。', en: 'I have lived in Tokyo for five years.', focus: 'have lived' },
        { tag: '② since に変える', jp: '私は2021年から東京に住んでいます。', en: 'I have lived in Tokyo since 2021.', focus: 'since' },
        { tag: '③ 主語を三人称に', jp: '彼女は5年間東京に住んでいます。', en: 'She has lived in Tokyo for five years.', focus: 'has lived' },
        { tag: '④ 否定にする', jp: '彼女は5年間東京に住んでいません。', en: 'She has not lived in Tokyo for five years.', focus: 'has not' },
        { tag: '⑤ How long 疑問', jp: 'あなたはどのくらい東京に住んでいますか？', en: 'How long have you lived in Tokyo?', focus: 'How long' }
      ]
    },
    {
      id: 'pat_g3_perf_exp', grade: '3', title: '現在完了（経験・完了）5連変換', unitId: 'k3_3',
      steps: [
        { tag: '① 経験（肯定）', jp: '私は一度京都へ行ったことがあります。', en: 'I have been to Kyoto once.', focus: 'have been' },
        { tag: '② 経験（疑問 ever）', jp: 'あなたは京都へ行ったことがありますか？', en: 'Have you ever been to Kyoto?', focus: 'ever' },
        { tag: '③ 経験（否定 never）', jp: '私は一度も京都へ行ったことがありません。', en: 'I have never been to Kyoto.', focus: 'never' },
        { tag: '④ 完了（already）', jp: '私はすでに宿題を終えました。', en: 'I have already finished my homework.', focus: 'already' },
        { tag: '⑤ 完了（yet 疑問）', jp: 'もう宿題を終えましたか？', en: 'Have you finished your homework yet?', focus: 'yet' }
      ]
    },
    {
      id: 'pat_g3_rel', grade: '3', title: '関係代名詞（who / which / that）5連変換', unitId: 'k3_4',
      steps: [
        { tag: '① 人・主格 who', jp: '英語を話す少年を知っています。', en: 'I know a boy who speaks English.', focus: 'who' },
        { tag: '② 物・主格 which', jp: 'これは日本で作られた時計です。（which を使って）', en: 'This is a watch which was made in Japan.', alts: ['This is a watch made in Japan.'], focus: 'which' },
        { tag: '③ 目的格（省略あり）', jp: 'これは私が昨日買った本です。', en: 'This is the book I bought yesterday.', focus: 'I bought' },
        { tag: '④ 人・主格を主語に', jp: 'あそこで走っている少女はユキです。', en: 'The girl who is running over there is Yuki.', focus: 'who is' },
        { tag: '⑤ that で言い換え', jp: 'これは私を幸せにする歌です。', en: 'This is a song that makes me happy.', focus: 'that' }
      ]
    },
    {
      id: 'pat_g3_part', grade: '3', title: '分詞の後置修飾（-ing / 過去分詞）5連変換', unitId: 'k3_5',
      steps: [
        { tag: '① 現在分詞（能動）', jp: 'ギターを弾いている少年を見て。', en: 'Look at the boy playing the guitar.', focus: 'playing' },
        { tag: '② 過去分詞（受動）', jp: 'これは英語で書かれた手紙です。', en: 'This is a letter written in English.', focus: 'written' },
        { tag: '③ 言語の受動修飾', jp: 'カナダで話されている言語は英語とフランス語です。', en: 'The languages spoken in Canada are English and French.', focus: 'spoken' },
        { tag: '④ 場所付き現在分詞', jp: 'ベンチに座っている女性は私の母です。', en: 'The woman sitting on the bench is my mother.', focus: 'sitting' },
        { tag: '⑤ 作られた過去分詞', jp: '私は父が作ったケーキが好きです。', en: 'I like the cake made by my father.', focus: 'made' }
      ]
    },
    {
      id: 'pat_g3_ind', grade: '3', title: '間接疑問文＆SVOC（語順の罠）5連変換', unitId: 'k3_6',
      steps: [
        { tag: '① 直接疑問（基準）', jp: '彼はどこに住んでいますか？', en: 'Where does he live?', focus: 'does' },
        { tag: '② 間接疑問（肯定語順）', jp: '彼がどこに住んでいるか知っていますか？', en: 'Do you know where he lives?', focus: 'he lives' },
        { tag: '③ 間接疑問（what）', jp: '彼女が何を買ったか教えてください。', en: 'Please tell me what she bought.', focus: 'she bought' },
        { tag: '④ SVOC（make + O + C）', jp: 'この音楽は私を元気にします。', en: 'This music makes me happy.', focus: 'makes me' },
        { tag: '⑤ tell + 人 + to', jp: '先生は私たちに静かにするよう言いました。', en: 'The teacher told us to be quiet.', focus: 'told us to' }
      ]
    },
    {
      id: 'pat_g3_tooto', grade: '3', title: 'too...to / so...that / enough to 5連変換', unitId: 'k3_7',
      steps: [
        { tag: '① too ... to', jp: 'この箱は重すぎて運べません。', en: 'This box is too heavy to carry.', focus: 'too' },
        { tag: '② so ... that can\'t', jp: 'この箱はとても重いので運べません。', en: 'This box is so heavy that I cannot carry it.', focus: 'so' },
        { tag: '③ 過去形の too...to', jp: '私は疲れすぎて歩けませんでした。', en: 'I was too tired to walk.', focus: 'too tired' },
        { tag: '④ enough to', jp: 'ケンはその棚に手が届くほど背が高いです。', en: 'Ken is tall enough to reach the shelf.', focus: 'enough to' },
        { tag: '⑤ so ... that can', jp: '彼女はとても速く走るので勝てます。', en: 'She runs so fast that she can win.', focus: 'that' }
      ]
    },
    {
      id: 'pat_g3_ask', grade: '3', title: 'want/ask + 人 + to ＆ It is ... for 人 to 5連変換', unitId: 'k3_8',
      steps: [
        { tag: '① want + 人 + to', jp: '私はあなたにここへ来てほしいです。', en: 'I want you to come here.', focus: 'want you to' },
        { tag: '② ask + 人 + to', jp: '彼女は私に窓を開けるよう頼みました。', en: 'She asked me to open the window.', focus: 'asked me to' },
        { tag: '③ It is ... for 人 to', jp: '私が英語を話すことは重要です。', en: 'It is important for me to speak English.', focus: 'for me to' },
        { tag: '④ how to + 動詞', jp: '私はその機械の使い方を知っています。', en: 'I know how to use the machine.', focus: 'how to' },
        { tag: '⑤ what to + 動詞', jp: '次に何をすべきか教えてください。', en: 'Please tell me what to do next.', focus: 'what to' }
      ]
    },
    {
      id: 'pat_g3_eiken_write', grade: '3', title: '英検3級ライティング黄金構文 5連変換', unitId: 'k3_8',
      steps: [
        { tag: '① 意見表明', jp: '私は読書が好きです。2つの理由があります。', en: 'I like reading books. I have two reasons.', focus: 'two reasons' },
        { tag: '② 理由1（First）', jp: '第一に、本から新しいことを学べるからです。', en: 'First, I can learn new things from books.', focus: 'First' },
        { tag: '③ 具体例（For example）', jp: 'たとえば、私は歴史の本を読むのが好きです。', en: 'For example, I enjoy reading history books.', focus: 'For example' },
        { tag: '④ 理由2（Second）', jp: '第二に、家で簡単にリラックスできるからです。', en: 'Second, it is easy to relax at home.', focus: 'Second' },
        { tag: '⑤ 結び（So）', jp: 'だから、私はもっと多くの本を読みたいです。', en: 'So I want to read more books.', focus: 'So' }
      ]
    }
  ];

  function getPatternProgress(grade, doneMap) {
    const g = String(grade || '3');
    const sets = PATTERN_DRILLS.filter(s => s.grade === g);
    const dm = doneMap || {};
    const done = sets.filter(s => !!dm[s.id]).length;
    const total = sets.length;
    const nextSet = sets.find(s => !dm[s.id]) || sets[0] || null;
    return {
      grade: g,
      done,
      total,
      pct: total ? Math.round((done / total) * 100) : 0,
      nextSet
    };
  }

  function buildFadeHint(enText, level, focusWord) {
    const clean = String(enText || '').trim();
    const lv = Math.max(1, Math.min(4, Number(level) || 1));
    const words = clean.split(/\s+/).filter(Boolean);
    if (lv === 1) return { level: 1, label: '🪜 Lv1 視写（見本を見ながら）', hintText: clean, hiddenCount: 0 };
    if (lv === 4) return { level: 4, label: '🧠 Lv4 自力全文（ヒントなし）', hintText: `（全 ${words.length}語を自力で入力しよう）`, hiddenCount: words.length };
    const focusLow = String(focusWord || '').toLowerCase().trim();
    if (lv === 2) {
      let targetIdx = -1;
      if (focusLow) targetIdx = words.findIndex(w => w.toLowerCase().replace(/[^a-z']/g, '') === focusLow.split(/\s+/)[0]);
      if (targetIdx < 0) {
        let maxLen = 0;
        words.forEach((w, idx) => { const core = w.replace(/[^a-zA-Z']/g, ''); if (core.length > maxLen) { maxLen = core.length; targetIdx = idx; } });
      }
      const masked = words.map((w, idx) => {
        if (idx !== targetIdx) return w;
        const punc = w.match(/[.?!,]+$/);
        const core = w.replace(/[.?!,]+$/, '');
        return '_'.repeat(Math.max(3, core.length)) + (punc ? punc[0] : '');
      }).join(' ');
      return { level: 2, label: '🪜 Lv2 1語穴埋め（カギ語だけ隠す）', hintText: masked, hiddenCount: 1 };
    }
    const masked3 = words.map(w => {
      const punc = w.match(/[.?!,]+$/);
      const core = w.replace(/[.?!,]+$/, '');
      if (core.length <= 1) return w;
      return core[0] + '_'.repeat(core.length - 1) + (punc ? punc[0] : '');
    }).join(' ');
    return { level: 3, label: '🪜 Lv3 頭文字骨格（ほぼ自力）', hintText: masked3, hiddenCount: words.length };
  }

  function computeDynamicPacing(audioModeSessions, slowCount, weakCount) {
    const list = Array.isArray(audioModeSessions) ? audioModeSessions.filter(x => x && typeof x.score === 'number') : [];
    const recent = list.slice(-3);
    const avgScore = recent.length ? Math.round(recent.reduce((s, x) => s + Number(x.score || 0), 0) / recent.length) : null;
    const lastTwoLow = recent.length >= 2 && recent.slice(-2).every(x => Number(x.score || 0) < 70);
    const sc = Number(slowCount) || 0;
    const wc = Number(weakCount) || 0;
    if (lastTwoLow || (avgScore !== null && avgScore < 65)) {
      return { mode: 'recovery', batchSize: 5, readingBatch: 3, dailyGoal: 3, avgScore, badge: '🛟 今日はかるめペース（5問×3枚）', note: '少し難しめが続いたので、今日は5問ずつ×3枚でムリなく進めよう（終わったら休んでOK）' };
    }
    if (avgScore !== null && avgScore >= 90 && sc < 5 && wc <= 2) {
      return { mode: 'boost', batchSize: 10, readingBatch: 6, dailyGoal: 5, avgScore, badge: '🚀 絶好調ペース（10問×5枚）', note: `直近平均 ${avgScore}点！すごい集中力です。このまま10問×5枚ペースで一気に先取りしよう！` };
    }
    return { mode: 'normal', batchSize: 10, readingBatch: 6, dailyGoal: 5, avgScore, badge: '📘 標準ペース（10問×5枚）', note: 'ちょうど良いペースです。1日5枚のプリントをコツコツ進めよう！' };
  }

  function isSilentModeEnabled() {
    try {
      return typeof global.localStorage !== 'undefined' && global.localStorage.getItem('eigo_flow_silent_mode') === '1';
    } catch (_) {
      return false;
    }
  }

  function estimateSpeechDurationMs(text) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1500, Math.min(8000, words * 420 + 700));
  }

  function waitForSpeechThen(text, onDone, opts) {
    const cfg = opts || {};
    const doneCb = typeof onDone === 'function' ? onDone : function () {};
    let cancelled = false;
    let finished = false;
    let timerId = null;
    let intervalId = null;

    function cleanup() {
      if (timerId !== null) { clearTimeout(timerId); timerId = null; }
      if (intervalId !== null) { clearInterval(intervalId); intervalId = null; }
    }
    function finish() {
      if (cancelled || finished) return;
      finished = true;
      cleanup();
      doneCb();
    }
    function cancel() {
      cancelled = true;
      cleanup();
    }

    const silent = typeof cfg.silent === 'boolean' ? cfg.silent : isSilentModeEnabled();
    const audioTriggered = cfg.audioTriggered !== false;
    const silentDelayMs = typeof cfg.silentDelayMs === 'number' ? cfg.silentDelayMs : 750;

    if (silent || !audioTriggered) {
      timerId = setTimeout(finish, silentDelayMs);
      return cancel;
    }

    const ss = cfg.speechSynthesis !== undefined ? cfg.speechSynthesis : (typeof global.speechSynthesis !== 'undefined' ? global.speechSynthesis : null);
    const estMs = typeof cfg.estimatedMs === 'number' ? cfg.estimatedMs : estimateSpeechDurationMs(text);
    const maxWaitMs = typeof cfg.maxWaitMs === 'number' ? cfg.maxWaitMs : Math.max(estMs + 3000, 7000);
    const pollMs = typeof cfg.pollMs === 'number' ? cfg.pollMs : 120;
    const minGraceMs = typeof cfg.minGraceMs === 'number' ? cfg.minGraceMs : 360;
    const settleTicks = typeof cfg.settleTicks === 'number' ? cfg.settleTicks : 2;

    if (!ss) {
      timerId = setTimeout(finish, estMs);
      return cancel;
    }

    const startAt = Date.now();
    let sawSpeaking = !!(ss.speaking || ss.pending);
    let idleTicks = 0;

    intervalId = setInterval(function () {
      if (cancelled || finished) { cleanup(); return; }
      const elapsed = Date.now() - startAt;
      const active = !!(ss.speaking || ss.pending);
      if (active) {
        sawSpeaking = true;
        idleTicks = 0;
        if (elapsed >= maxWaitMs) finish();
        return;
      }
      if (sawSpeaking) {
        idleTicks++;
        if (idleTicks >= settleTicks || elapsed >= maxWaitMs) finish();
        return;
      }
      if (elapsed >= minGraceMs && elapsed >= estMs) {
        finish();
      } else if (elapsed >= maxWaitMs) {
        finish();
      }
    }, pollMs);

    return cancel;
  }

  const P307_PROPER_NOUNS = new Set([
    'I', 'Ken', 'Tom', 'Yuki', 'Mika', 'Lisa', 'Amy', 'Emma', 'Paul', 'Haru', 'Emi', 'Kenji', 'Mike',
    'Kyoto', 'Tokyo', 'Osaka', 'Japan', 'Japanese', 'Canada', 'America', 'Australia', 'English', 'French',
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
    'January', 'February', 'March', 'April', 'June', 'July', 'August', 'September', 'October', 'November', 'December'
  ]);

  function normalizeOrderChipToken(rawToken, idx, totalLen) {
    let t = String(rawToken || '').trim();
    if (typeof totalLen !== 'number' || idx === totalLen - 1) {
      t = t.replace(/[.?!]+$/, '');
    }
    if (!t) return '';
    if (idx === 0) {
      if (t === 'I' || /^I['’]/.test(t)) return t;
      const base = t.replace(/['’].*$/, '');
      if (P307_PROPER_NOUNS.has(t) || P307_PROPER_NOUNS.has(base)) return t;
      return t.charAt(0).toLowerCase() + t.slice(1);
    }
    return t;
  }

  function extractEndPunct(en) {
    const m = String(en || '').trim().match(/([.?!]+)$/);
    return m ? m[1] : '';
  }

  function formatPlacedChipText(chipText, placedIdx) {
    const t = String(chipText || '');
    if (!t || placedIdx !== 0) return t;
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function formatAssembledOrderText(selectedTokens, endPunct) {
    if (!Array.isArray(selectedTokens) || !selectedTokens.length) return '';
    const joined = selectedTokens.map((tok, idx) => formatPlacedChipText(typeof tok === 'string' ? tok : tok.text, idx)).join(' ').trim();
    return endPunct ? (joined + endPunct) : joined;
  }

  function openPatternDrillModal(grade, opts) {
    const o = opts || {};
    const g = String(grade || '3');
    const sets = PATTERN_DRILLS.filter(s => s.grade === g);
    if (!sets.length) return;
    const doneMap = (o.getDoneMap ? o.getDoneMap() : {}) || {};
    let currentSet = sets.find(s => !doneMap[s.id]) || sets[0];
    if (o.setId) { const found = PATTERN_DRILLS.find(s => s.id === o.setId); if (found) currentSet = found; }
    const old = document.getElementById('p117PatternModal');
    if (old) old.remove();
    const overlay = document.createElement('div');
    overlay.id = 'p117PatternModal';
    overlay.className = 'ef-fullscreen-overlay';
    const card = document.createElement('div');
    card.className = 'ef-fullscreen-card';
    overlay.appendChild(card);

    let stepIdx = 0, fadeLv = 2, hintOpen = false, selectedTokens = [], chipPool = [], stepLocked = false;
    let lastWrongBuilt = null, lastWrongMsg = '', wrongDiffIdx = -1;
    let cancelPendingAdvance = null;
    function speakPatternChip(chipText, fullEn) {
      const chipEl = arguments[2];
      if (isSilentModeEnabled()) return;
      const spoken = (global.EigoFlowAudioSpeech && typeof global.EigoFlowAudioSpeech.formatChipForTts === 'function')
        ? global.EigoFlowAudioSpeech.formatChipForTts(chipText, fullEn)
        : String(chipText || '').replace(/[.,?!;:]+$/, '').trim();
      if (!spoken) return;
      if (typeof o.onAudio === 'function') o.onAudio(spoken);
      else if (typeof global.speakNow === 'function') global.speakNow(spoken);
      if (chipEl && chipEl.dataset) {
        chipEl.dataset.speaking = '1';
        chipEl.style.boxShadow = '0 0 0 2px #2563eb';
        setTimeout(() => { if (chipEl.dataset) chipEl.dataset.speaking = '0'; chipEl.style.boxShadow = ''; }, 900);
      }
    }
    function clearPendingAdvance() {
      if (typeof cancelPendingAdvance === 'function') {
        try { cancelPendingAdvance(); } catch (_) {}
        cancelPendingAdvance = null;
      }
    }
    function tokenize(en) { return String(en || '').trim().split(/\s+/).filter(Boolean); }
    function shuffleArr(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function formatSetChipLabel(title) {
      let t = String(title || '').replace(/\s*5連変換.*$/, '').trim();
      t = t.replace(/（([^）]+)）/g, function (_, inner) {
        return inner.length <= 6 ? '（' + inner + '）' : '';
      }).trim();
      if (t.length > 14) t = t.replace(/\s*＆.*$/, '').trim();
      return t || String(title || '');
    }

    function renderStep() {
      clearPendingAdvance();
      stepLocked = false;
      card.innerHTML = '';
      const step = currentSet.steps[stepIdx];
      const prevStep = stepIdx > 0 ? currentSet.steps[stepIdx - 1] : null;
      const rawTokens = tokenize(step.en);
      const endPunct = extractEndPunct(step.en);
      const tokens = rawTokens.map((t, i) => normalizeOrderChipToken(t, i, rawTokens.length));
      if (!chipPool.length) chipPool = shuffleArr(tokens.map((t, i) => ({ id: i, text: t })));
      const fadeInfo = buildFadeHint(step.en, fadeLv, step.focus);
      const pProg = getPatternProgress(g, doneMap);

      const hdr = document.createElement('div');
      hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;';
      hdr.innerHTML = `<div style="min-width:0;"><div style="font-size:0.74rem;font-weight:900;color:#4f46e5;">${formatSetChipLabel(currentSet.title)}（ステップ ${stepIdx + 1} / ${currentSet.steps.length}）</div></div>`;
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button'; closeBtn.className = 'btn xs soft'; closeBtn.style.cssText = 'flex-shrink:0;min-height:44px;padding:6px 12px;font-weight:800;'; closeBtn.textContent = '✕ とじる';
      closeBtn.setAttribute('aria-label', '閉じる');
      closeBtn.setAttribute('title', 'とじるとこのセットは最初からになります');
      closeBtn.onclick = () => { clearPendingAdvance(); overlay.remove(); };
      closeBtn.addEventListener('click', () => { if (stepIdx > 0 && typeof global.toast === 'function') global.toast('このセットは保存されず最初からになります（またいつでも挑戦できます）'); });
      hdr.appendChild(closeBtn);
      card.appendChild(hdr);
      if (stepIdx > 0) {
        const closeNote = document.createElement('div');
        closeNote.className = 'k15-close-note';
        closeNote.style.cssText = 'font-size:0.7rem;color:#64748b;text-align:right;margin:-6px 0 8px;';
        closeNote.textContent = '※「とじる」を押すとこのセットの途中回答はリセットされます';
        card.appendChild(closeNote);
      }

      if (prevStep) {
        const prevBox = document.createElement('div');
        prevBox.style.cssText = 'padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:0.76rem;color:#64748b;margin-bottom:8px;';
        prevBox.innerHTML = `<span style="font-weight:800;">前の文：</span>${prevStep.en}`;
        card.appendChild(prevBox);
      }

      const qBox = document.createElement('div');
      qBox.className = 'k15-wizard-prompt';
      qBox.style.cssText = 'padding:12px 14px;border-radius:12px;background:#eef2ff;border:1.5px solid #a5b4fc;margin-bottom:10px;';
      const jpDiv = document.createElement('div');
      jpDiv.className = 'k15-prompt-jp';
      jpDiv.style.cssText = 'font-size:1.08rem;font-weight:900;color:#1e1b4b;line-height:1.4;';
      jpDiv.textContent = step.jp;
      qBox.appendChild(jpDiv);

      const hintWrap = document.createElement('div');
      hintWrap.className = 'k15-hint-wrap';
      function renderHintArea() {
        hintWrap.innerHTML = '';
        const curFade = buildFadeHint(step.en, fadeLv, step.focus);
        if (!hintOpen) {
          const hintToggle = document.createElement('button');
          hintToggle.type = 'button';
          hintToggle.className = 'k15-hint-toggle';
          hintToggle.style.cssText = 'margin-top:8px;padding:6px 10px;min-height:44px;border:none;background:transparent;color:#4338ca;font-size:0.78rem;font-weight:800;cursor:pointer;text-decoration:underline;';
          hintToggle.textContent = '💡 ヒントを見る';
          hintToggle.onclick = (ev) => {
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            hintOpen = true;
            renderHintArea();
          };
          hintWrap.appendChild(hintToggle);
        } else {
          const hintPanel = document.createElement('div');
          hintPanel.className = 'k15-hint-panel';
          hintPanel.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px dashed #a5b4fc;display:flex;flex-direction:column;gap:6px;';
          const focusLine = document.createElement('div');
          focusLine.style.cssText = 'font-size:0.76rem;font-weight:800;color:#3730a3;word-break:break-word;';
          focusLine.textContent = `ポイント「${step.focus}」 ／ ${curFade.hintText}`;
          hintPanel.appendChild(focusLine);
          const btnGroup = document.createElement('div');
          btnGroup.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';
          if (typeof o.onAudio === 'function') {
            const hearBtn = document.createElement('button');
            hearBtn.type = 'button'; hearBtn.className = 'btn xs soft';
            hearBtn.style.minHeight = '44px';
            hearBtn.textContent = '🔊 音声ヒント';
            hearBtn.onclick = (ev) => {
              if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
              o.onAudio(step.en);
            };
            btnGroup.appendChild(hearBtn);
          }
          const moreHintBtn = document.createElement('button');
          moreHintBtn.type = 'button'; moreHintBtn.className = 'btn xs soft';
          moreHintBtn.style.minHeight = '44px';
          moreHintBtn.textContent = fadeLv > 1 ? '答えの形をもう少し見る' : 'ヒントを隠す';
          moreHintBtn.onclick = (ev) => {
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            if (fadeLv > 1) { fadeLv = 1; renderHintArea(); }
            else { hintOpen = false; fadeLv = 2; renderHintArea(); }
          };
          btnGroup.appendChild(moreHintBtn);
          hintPanel.appendChild(btnGroup);
          hintWrap.appendChild(hintPanel);
        }
      }
      renderHintArea();
      qBox.appendChild(hintWrap);
      card.appendChild(qBox);

      const ansSlot = document.createElement('div');
      ansSlot.style.cssText = 'min-height:44px;padding:8px 10px;border-radius:10px;background:#f8fafc;border:2px dashed #94a3b8;display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:10px;';
      if (!selectedTokens.length) {
        const ph = document.createElement('span');
        ph.style.cssText = 'font-size:0.8rem;color:#94a3b8;font-weight:700;';
        ph.textContent = '下の単語をタップして英文を組み立てよう';
        ansSlot.appendChild(ph);
      } else {
        selectedTokens.forEach((tok, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          const isWrongSpot = wrongDiffIdx >= 0 && idx >= wrongDiffIdx;
          b.className = isWrongSpot ? 'k15-placed-chip k15-wrong-chip' : 'k15-placed-chip';
          b.style.cssText = isWrongSpot
            ? 'padding:6px 10px;min-height:44px;border-radius:8px;background:#dc2626;color:#fff;font-weight:800;font-size:0.88rem;border:2px solid #991b1b;cursor:pointer;'
            : 'padding:6px 10px;min-height:44px;border-radius:8px;background:#4f46e5;color:#fff;font-weight:800;font-size:0.88rem;border:none;cursor:pointer;';
          b.textContent = formatPlacedChipText(tok.text, idx);
          b.onclick = () => {
            if (stepLocked) return;
            speakPatternChip(tok.text, step.en);
            selectedTokens.splice(idx, 1);
            lastWrongBuilt = null; lastWrongMsg = ''; wrongDiffIdx = -1;
            renderStep();
          };
          ansSlot.appendChild(b);
        });
        if (endPunct && selectedTokens.length === tokens.length) {
          const punctEl = document.createElement('span');
          punctEl.className = 'k15-end-punct';
          punctEl.style.cssText = 'font-size:1rem;font-weight:900;color:#475569;padding:0 4px;';
          punctEl.textContent = endPunct;
          ansSlot.appendChild(punctEl);
        }
      }
      card.appendChild(ansSlot);

      const usedIds = new Set(selectedTokens.map(t => t.id));
      const poolBox = document.createElement('div');
      poolBox.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;';
      chipPool.forEach(tok => {
        const used = usedIds.has(tok.id);
        const b = document.createElement('button');
        b.type = 'button'; b.disabled = used;
        b.style.cssText = `padding:7px 11px;border-radius:9px;border:1.5px solid ${used ? '#e2e8f0' : '#cbd5e1'};background:${used ? '#f1f5f9' : '#fff'};color:${used ? '#cbd5e1' : '#0f172a'};font-weight:800;font-size:0.88rem;cursor:${used ? 'default' : 'pointer'};`;
        b.textContent = tok.text;
        b.onclick = () => {
          if (stepLocked) return;
          speakPatternChip(tok.text, step.en);
          selectedTokens.push(tok);
          lastWrongBuilt = null; lastWrongMsg = ''; wrongDiffIdx = -1;
          renderStep();
        };
        poolBox.appendChild(b);
      });
      card.appendChild(poolBox);

      const fb = document.createElement('div');
      fb.className = 'k15-fb';
      fb.style.cssText = 'font-size:0.86rem;font-weight:900;min-height:24px;line-height:1.45;margin-bottom:8px;word-break:break-word;white-space:pre-line;';
      if (lastWrongMsg) {
        fb.style.color = '#dc2626';
        fb.textContent = lastWrongMsg + '\n👆 並べた単語をタップすると外して並べ直せるよ';
      }
      card.appendChild(fb);

      const currentBuilt = formatAssembledOrderText(selectedTokens, endPunct);
      const isUnchangedWrong = !!(lastWrongBuilt !== null && lastWrongBuilt === currentBuilt);

      const actRow = document.createElement('div');
      actRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
      const checkBtn = document.createElement('button');
      checkBtn.type = 'button'; checkBtn.className = 'btn primary';
      checkBtn.style.cssText = isUnchangedWrong
        ? 'flex:1;min-height:44px;font-weight:900;opacity:0.6;cursor:not-allowed;'
        : 'flex:1;min-height:44px;font-weight:900;';
      checkBtn.disabled = isUnchangedWrong;
      checkBtn.textContent = isUnchangedWrong ? '✏️ 単語をタップして並びを直そう' : '✅ 答え合わせ';
      checkBtn.onclick = () => {
        if (stepLocked) return;
        const built = formatAssembledOrderText(selectedTokens, endPunct);
        const ansRes54 = isAcceptedStepAnswer(step, built);
        if (ansRes54.ok) {
          lastWrongBuilt = null; lastWrongMsg = ''; wrongDiffIdx = -1;
          stepLocked = true;
          const sfxFn = (typeof o.onSfxOk === 'function') ? o.onSfxOk : (global.sfx && typeof global.sfx.ok === 'function' ? () => global.sfx.ok() : (global.EigoFlowApp && global.EigoFlowApp.sfx && typeof global.EigoFlowApp.sfx.ok === 'function' ? () => global.EigoFlowApp.sfx.ok() : null));
          const hasAudio = typeof o.onAudio === 'function';
          if (sfxFn && !isSilentModeEnabled()) {
            try { sfxFn(); } catch (_) {}
            if (hasAudio) {
              setTimeout(() => { try { o.onAudio(step.en); } catch (_) {} }, 280);
            }
          } else if (hasAudio) {
            o.onAudio(step.en);
          }
          fb.style.color = '#059669';
          fb.textContent = ansRes54.isAlt
            ? `⭕ 自然な英語で正解！ ${ansRes54.matched}（今回の型「${step.focus}」なら：${step.en}）`
            : `⭕ 正解！ ${step.en}`;
          if (stepIdx + 1 < currentSet.steps.length) {
            const MIN_CORRECT_HOLD_MS = 950;
            const correctShownAt = Date.now();
            let holdTimer = null;
            const advanceNow = () => {
              if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
              clearPendingAdvance();
              stepIdx++; hintOpen = false; selectedTokens = []; chipPool = [];
              if (fadeLv < 4) fadeLv = Math.min(4, fadeLv + 1);
              renderStep();
            };
            const advanceToNextStep = () => {
              const remain = Math.max(0, MIN_CORRECT_HOLD_MS - (Date.now() - correctShownAt));
              if (remain > 0) {
                holdTimer = setTimeout(advanceNow, remain);
              } else {
                advanceNow();
              }
            };
            clearBtn.disabled = true;
            checkBtn.textContent = '▶ 次のステップへ';
            checkBtn.onclick = advanceNow;
            const cancelSpeechWait = waitForSpeechThen(step.en, advanceToNextStep, { audioTriggered: hasAudio });
            cancelPendingAdvance = () => {
              if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
              if (typeof cancelSpeechWait === 'function') cancelSpeechWait();
            };
          } else {
            doneMap[currentSet.id] = { at: Date.now(), grade: currentSet.grade };
            if (o.onSetComplete) o.onSetComplete(currentSet);
            fb.textContent = `${ansRes54.isAlt ? `⭕ 自然な英語で正解！ ${ansRes54.matched}（型：${step.en}）` : `⭕ 正解！ ${step.en}`} ── 💮 5連変換コンプリート！「${currentSet.title}」クリア！`;
            checkBtn.textContent = '▶ 次のプリントへ進む';
            checkBtn.onclick = () => { overlay.remove(); if (typeof global.p116RunNextPrint === 'function') global.p116RunNextPrint(); };
          }
        } else {
          hintOpen = true;
          if (fadeLv > 1) fadeLv = Math.max(1, fadeLv - 1);
          let diffAt = 0;
          while (diffAt < selectedTokens.length && diffAt < tokens.length && selectedTokens[diffAt].text.toLowerCase() === tokens[diffAt].toLowerCase()) {
            diffAt++;
          }
          wrongDiffIdx = diffAt;
          lastWrongBuilt = built;
          lastWrongMsg = buildFiveTransformWrongHint(step, built);
          renderStep();
        }
      };
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button'; clearBtn.className = 'btn soft'; clearBtn.textContent = 'やり直す';
      clearBtn.onclick = () => { selectedTokens = []; lastWrongBuilt = null; lastWrongMsg = ''; wrongDiffIdx = -1; renderStep(); };
      actRow.appendChild(checkBtn); actRow.appendChild(clearBtn);
      card.appendChild(actRow);

      const setDetails = document.createElement('details');
      setDetails.className = 'k15-set-switcher';
      setDetails.style.cssText = 'margin-top:12px;padding:6px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;';
      const setSum = document.createElement('summary');
      setSum.style.cssText = 'cursor:pointer;font-size:0.74rem;font-weight:800;color:#64748b;list-style:none;';
      setSum.textContent = `別の単元をえらぶ（${pProg.done}/${pProg.total}完了）`;
      setDetails.appendChild(setSum);
      const setRow = document.createElement('div');
      setRow.className = 'k15-set-chips';
      setRow.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;margin-top:8px;';
      const recSet = sets.find(s => !doneMap[s.id]) || sets[0];
      sets.forEach((s, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        const isCur = s.id === currentSet.id, isD = !!doneMap[s.id], isRec = !!(recSet && s.id === recSet.id);
        b.dataset.k15Recommended = isRec ? '1' : '0';
        b.style.cssText = `padding:4px 9px;border-radius:999px;font-size:0.72rem;font-weight:800;max-width:100%;white-space:normal;text-align:left;line-height:1.25;border:${isRec ? '2px solid #d97706' : ('1px solid ' + (isCur ? '#4f46e5' : '#cbd5e1'))};background:${isCur ? '#4f46e5' : (isD ? '#d1fae5' : (isRec ? '#fffbeb' : '#fff'))};color:${isCur ? '#fff' : (isD ? '#065f46' : (isRec ? '#92400e' : '#334155'))};cursor:pointer;`;
        b.textContent = `${isRec ? '★ おすすめ ' : (isD ? '💮' : '')}${idx + 1}. ${formatSetChipLabel(s.title)}`;
        b.onclick = () => { clearPendingAdvance(); currentSet = s; stepIdx = 0; hintOpen = false; selectedTokens = []; chipPool = []; renderStep(); };
        setRow.appendChild(b);
      });
      setDetails.appendChild(setRow);
      card.appendChild(setDetails);
    }

    renderStep();
    document.body.appendChild(overlay);
  }

  (function applyPhase120UiSafetyGuards() {
    var protos = [];
    if (typeof Element !== 'undefined' && Element.prototype) protos.push(Element.prototype);
    if (typeof DocumentFragment !== 'undefined' && DocumentFragment.prototype) protos.push(DocumentFragment.prototype);
    for (var p = 0; p < protos.length; p++) {
      var proto = protos[p];
      ['append', 'prepend'].forEach(function (fnName) {
        var orig = proto[fnName];
        if (typeof orig !== 'function' || orig._efNullSafe) return;
        var wrapped = function () {
          var clean = [];
          for (var i = 0; i < arguments.length; i++) {
            var a = arguments[i];
            if (a !== null && a !== undefined && a !== false) clean.push(a);
          }
          return orig.apply(this, clean);
        };
        wrapped._efNullSafe = true;
        proto[fnName] = wrapped;
      });
    }

    var cl = global.EIGO_FLOW_CORE_LOGIC;
    if (cl && Array.isArray(cl.WORD_EPISODES)) {
      for (var i = 0; i < cl.WORD_EPISODES.length; i++) {
        var ep = cl.WORD_EPISODES[i];
        if (!ep || !Array.isArray(ep.collocations)) continue;
        ep.collocations = ep.collocations.map(function (c) {
          if (typeof c === 'string') return { en: c, ja: '頻出フレーズ' };
          if (c && typeof c === 'object') return { en: c.en || '', ja: c.ja || '頻出フレーズ' };
          return null;
        }).filter(function (c) { return c && c.en; });
      }
    }
  })();

  // Phase 145: Kotoba Flow UX Fixes (Mobile Sticky Hover/Focus, Speech Lag, Idiom Word-Split, Tactile Sound, Stable Layout & Mobile Built-in Keyboard)
  function buildPhase145VocabIndex(win) {
    var byJa = Object.create(null);
    function addItem(en, ja) {
      if (!en || !ja) return;
      var sEn = String(en).trim();
      var sJa = String(ja).trim();
      if (!sEn || !sJa || sEn.indexOf(' ') === -1) return;
      if (!byJa[sJa]) byJa[sJa] = [];
      if (byJa[sJa].indexOf(sEn) === -1) byJa[sJa].push(sEn);
    }
    try {
      if (typeof win.EIKEN5_FULL_VOCAB !== 'undefined' && Array.isArray(win.EIKEN5_FULL_VOCAB)) {
        win.EIKEN5_FULL_VOCAB.forEach(function (c) {
          (c.items || c.words || []).forEach(function (w) { addItem(w[0], w[1]); });
        });
      }
      if (typeof win.KUMON_UNITS !== 'undefined' && Array.isArray(win.KUMON_UNITS)) {
        win.KUMON_UNITS.forEach(function (u) {
          (u.words || []).forEach(function (r) { addItem(r[1], r[2]); });
        });
      }
      if (win.EIGO_FLOW_READING_VOCAB_BRIDGE && typeof win.EIKEN_EXAM_DATA !== 'undefined') {
        ['5', '4', '3'].forEach(function (g) {
          var rArr = (win.EIKEN_EXAM_DATA[g] && Array.isArray(win.EIKEN_EXAM_DATA[g].reading)) ? win.EIKEN_EXAM_DATA[g].reading : [];
          rArr.forEach(function (psg) {
            var bw = win.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(psg.id) || [];
            bw.forEach(function (w) { addItem(w.en, w.ja); });
          });
        });
      }
    } catch (_) {}
    return byJa;
  }

  function createPhase145TactileAudio(win) {
    var actx = null;
    var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    function ensureCtx() {
      try {
        if (!actx) {
          var AC = win.AudioContext || win.webkitAudioContext;
          if (AC) actx = new AC();
        }
        if (actx && actx.state === 'suspended') actx.resume();
      } catch (_) {}
      return actx;
    }
    function playTone(freq, dur, type, gainPeak, endFreq) {
      var ctx = ensureCtx();
      if (!ctx) return;
      try {
        var t = ctx.currentTime;
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t);
        if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gainPeak || 0.14, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + dur + 0.015);
      } catch (_) {}
    }
    function playNoteAt(freq, offsetSec, dur, type, gainPeak) {
      var ctx = ensureCtx();
      if (!ctx) return;
      try {
        var t = ctx.currentTime + Math.max(0, offsetSec || 0);
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gainPeak || 0.14, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
      } catch (_) {}
    }
    return {
      unlock: function () { ensureCtx(); },
      keyPop: function (stepIdx) {
        var f = SCALE[(Math.max(0, Number(stepIdx) || 0)) % SCALE.length];
        playTone(f, 0.085, 'triangle', 0.15, f * 1.03);
      },
      space: function () { playTone(440, 0.06, 'sine', 0.11, 480); },
      backspace: function () { playTone(310, 0.07, 'sine', 0.11, 220); },
      clearFanfare: function (isGrandMaster) {
        if (isSilentModeEnabled()) return false;
        var ctx = ensureCtx();
        if (!ctx) return false;
        var notes = isGrandMaster
          ? [
              { f: 523.25, t: 0.00, d: 0.13, g: 0.14 },
              { f: 659.25, t: 0.09, d: 0.13, g: 0.15 },
              { f: 783.99, t: 0.18, d: 0.14, g: 0.15 },
              { f: 987.77, t: 0.27, d: 0.15, g: 0.16 },
              { f: 1046.50, t: 0.37, d: 0.36, g: 0.18 },
              { f: 1318.51, t: 0.37, d: 0.36, g: 0.10 }
            ]
          : [
              { f: 523.25, t: 0.00, d: 0.12, g: 0.14 },
              { f: 659.25, t: 0.09, d: 0.12, g: 0.15 },
              { f: 783.99, t: 0.18, d: 0.13, g: 0.15 },
              { f: 1046.50, t: 0.28, d: 0.32, g: 0.17 },
              { f: 1318.51, t: 0.28, d: 0.30, g: 0.09 }
            ];
        notes.forEach(function (n) {
          playNoteAt(n.f, n.t, n.d, 'triangle', n.g);
        });
        return true;
      }
    };
  }

  function installPhase145KotobaUxFixes(customDoc, customWin) {
    var doc = customDoc || (typeof document !== 'undefined' ? document : null);
    var win = customWin || global;
    if (!doc || win.__eigoFlowPhase145Installed) return;
    win.__eigoFlowPhase145Installed = true;

    var tactileAudio = createPhase145TactileAudio(win);

    function isMobileTouchEnv() {
      try {
        if (typeof win.matchMedia === 'function' && win.matchMedia('(pointer: coarse)').matches) return true;
        if (typeof win.innerWidth === 'number' && win.innerWidth <= 768) return true;
      } catch (_) {}
      return false;
    }

    try {
      if (doc.head && !doc.getElementById('efPhase145Styles')) {
        var st = doc.createElement('style');
        st.id = 'efPhase145Styles';
        st.textContent = [
          '#kfPlay { overflow-anchor: none; }',
          '#kfLiveCombo { min-height: 22px; }',
          '#kfFeedback { min-height: 48px; display: flex; align-items: center; justify-content: center; line-height: 1.35; }',
          '.kf-choice-btn { touch-action: manipulation; -webkit-user-select: none; user-select: none; }',
          '@media (hover: none), (pointer: coarse) {',
          '  .kf-choice-btn:not(.ok):not(.ng):hover { border-color: #cbd5e1; background: #fff; }',
          '  .ek-choice:not(:disabled):not(.ok):not(.ng):hover { border-color: var(--border, #cbd5e1); background: var(--surface, #fff); }',
          '}',
          '.kf-tile-slots { min-height: 68px; gap: 10px 14px; align-items: center; align-content: center; }',
          '.kf-word-group { display: inline-flex; flex-wrap: wrap; gap: 5px; justify-content: center; align-items: center; padding: 5px 7px; border-radius: 12px; background: rgba(255,255,255,0.92); border: 1.5px solid #cbd5e1; }',
          '#kfTypeHint { min-height: 44px; display: flex; align-items: center; justify-content: center; font-variant-numeric: tabular-nums; }',
          '.kf-type-word-boxes { display: flex; flex-wrap: wrap; gap: 8px 12px; justify-content: center; align-items: center; letter-spacing: normal; }',
          '.kf-type-word-box { display: inline-flex; gap: 3px; align-items: center; padding: 4px 10px; border-radius: 10px; background: #f0f9ff; border: 1.5px solid #bae6fd; font-family: monospace; font-size: 1.1rem; font-weight: 900; color: #0369a1; letter-spacing: 0.12em; white-space: pre; line-height: 1.3; }',
          '.kf-type-word-box.filled { border-color: #0284c7; background: #e0f2fe; }',
          '#kfMiniKb { width: 100%; max-width: 520px; margin: 10px auto 0; gap: 6px !important; touch-action: manipulation; -webkit-user-select: none; user-select: none; }',
          '#kfMiniKb > .row { width: 100%; display: flex !important; flex-wrap: nowrap !important; gap: 4px !important; justify-content: center; }',
          '#kfMiniKb button { flex: 1 1 0; min-width: 0 !important; min-height: 46px; padding: 8px 2px !important; font-size: 1.08rem !important; font-weight: 900 !important; border-radius: 10px !important; border: 1.5px solid #cbd5e1 !important; background: #ffffff !important; color: #0f172a !important; box-shadow: 0 2px 0 #94a3b8; transition: transform 0.05s ease, box-shadow 0.05s ease; touch-action: manipulation; -webkit-user-select: none; user-select: none; }',
          '#kfMiniKb button:active { transform: translateY(2px); box-shadow: none; background: #fef3c7 !important; border-color: #f59e0b !important; }',
          '#kfMiniKb > .row:last-child button { flex: 1 1 0; font-size: 0.94rem !important; background: #f8fafc !important; }',
          '@media (max-width: 600px) { .kf-slot { width: 32px; height: 38px; font-size: 1.05rem; } #kfMiniKb button { min-height: 48px; font-size: 1.12rem !important; } }'
        ].join('\n');
        doc.head.appendChild(st);
      }
    } catch (_) {}

    var lastCancelAt = 0;
    var lastSpokenText = '';
    var manualSpeakUntil = 0;

    var ss = win.speechSynthesis;
    if (ss && typeof ss.cancel === 'function' && typeof ss.speak === 'function') {
      var origCancel = ss.cancel.bind(ss);
      var origSpeak = ss.speak.bind(ss);
      ss.cancel = function () {
        if (!ss.speaking && !ss.pending) return;
        lastCancelAt = Date.now();
        return origCancel();
      };
      ss.speak = function (utterance) {
        try {
          if (utterance && utterance.text) lastSpokenText = String(utterance.text).trim();
        } catch (_) {}
        try {
          var kfView = doc.getElementById('viewKotobaFlow');
          var kfPlay = doc.getElementById('kfPlay');
          var kfFb = doc.getElementById('kfFeedback');
          var kfLv = doc.getElementById('kfPlayLevelBadge');
          var isManual = Date.now() < manualSpeakUntil;
          if (!isManual && kfView && !kfView.hidden && kfPlay && !kfPlay.hidden && kfFb && kfLv) {
            var fbText = kfFb.textContent || '';
            var lvText = kfLv.textContent || '';
            if (fbText.indexOf('⭕') !== -1 && /Lv\.(1|3|4)\b/.test(lvText)) {
              return;
            }
          }
        } catch (_) {}
        var elapsed = Date.now() - lastCancelAt;
        if (elapsed >= 0 && elapsed < 50 && typeof win.setTimeout === 'function') {
          win.setTimeout(function () {
            try { origSpeak(utterance); } catch (_) {}
          }, 25);
          return;
        }
        return origSpeak(utterance);
      };
    }

    ['btnKfSpeak', 'btnKfSlow'].forEach(function (id) {
      var btn = doc.getElementById(id);
      if (btn && typeof btn.addEventListener === 'function') {
        btn.addEventListener('click', function () { manualSpeakUntil = Date.now() + 500; }, true);
      }
    });

    var choiceGrid = doc.getElementById('kfChoiceGrid');
    if (choiceGrid) {
      choiceGrid.addEventListener('click', function (ev) {
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('.kf-choice-btn') : null;
        if (btn && typeof btn.blur === 'function') {
          try { btn.blur(); } catch (_) {}
        }
      }, true);
      if (typeof win.MutationObserver === 'function') {
        var choiceObs = new win.MutationObserver(function () {
          try {
            var ae = doc.activeElement;
            if (ae && typeof ae.blur === 'function' && ae.tagName !== 'INPUT' && ae.tagName !== 'TEXTAREA') {
              ae.blur();
            }
          } catch (_) {}
        });
        choiceObs.observe(choiceGrid, { childList: true });
      }
    }

    var kfFbEl = doc.getElementById('kfFeedback');
    var rewritingFb = false;
    if (kfFbEl && typeof win.MutationObserver === 'function') {
      var fbObs = new win.MutationObserver(function () {
        if (rewritingFb) return;
        var txt = kfFbEl.textContent || '';
        if (txt.indexOf('⭕ 正解！') === 0 && txt.indexOf('＝') !== -1) {
          rewritingFb = true;
          try {
            kfFbEl.textContent = '⭕ 正解！';
          } finally {
            rewritingFb = false;
          }
        }
      });
      fbObs.observe(kfFbEl, { childList: true, characterData: true, subtree: true });
    }

    var miniKb = doc.getElementById('kfMiniKb');
    var typeInput = doc.getElementById('kfTypeInput');
    var toggleMiniKbBtn = doc.getElementById('btnKfToggleMiniKb');

    function enforceMobileMiniKb() {
      if (!isMobileTouchEnv()) return;
      if (miniKb) miniKb.hidden = false;
      if (toggleMiniKbBtn) toggleMiniKbBtn.hidden = true;
      if (typeInput) {
        try {
          typeInput.setAttribute('inputmode', 'none');
          typeInput.readOnly = true;
        } catch (_) {}
      }
    }

    if (miniKb && typeof miniKb.addEventListener === 'function') {
      miniKb.addEventListener('click', function (ev) {
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!btn) return;
        var label = (btn.textContent || '').trim();
        if (label === 'Space') {
          tactileAudio.space();
        } else if (label.indexOf('消す') !== -1 || label.indexOf('⌫') !== -1) {
          tactileAudio.backspace();
        } else {
          var len = typeInput ? String(typeInput.value || '').length : 0;
          tactileAudio.keyPop(len);
        }
        if (typeInput && typeof typeInput.dispatchEvent === 'function') {
          try { typeInput.dispatchEvent(new win.Event('input', { bubbles: true })); } catch (_) {}
        }
        if (isMobileTouchEnv() && typeInput && typeof typeInput.blur === 'function') {
          try { typeInput.blur(); } catch (_) {}
        }
      }, false);
    }

    var tilePool = doc.getElementById('kfTilePool');
    if (tilePool && typeof tilePool.addEventListener === 'function') {
      tilePool.addEventListener('click', function (ev) {
        var btn = ev && ev.target && ev.target.closest ? ev.target.closest('.kf-tile') : null;
        if (!btn || btn.disabled) return;
        var slotsEl = doc.getElementById('kfTileSlots');
        var filledCnt = 0;
        if (slotsEl && typeof slotsEl.querySelectorAll === 'function') {
          filledCnt = slotsEl.querySelectorAll('.kf-slot.filled').length;
        }
        tactileAudio.keyPop(filledCnt);
      }, true);
    }
    var undoBtn = doc.getElementById('btnKfTileUndo');
    if (undoBtn && typeof undoBtn.addEventListener === 'function') {
      undoBtn.addEventListener('click', function () { tactileAudio.backspace(); }, true);
    }
    var resetBtn = doc.getElementById('btnKfTileReset');
    if (resetBtn && typeof resetBtn.addEventListener === 'function') {
      resetBtn.addEventListener('click', function () { tactileAudio.backspace(); }, true);
    }

    var vocabByJa = null;
    function resolveIdiomWords(jaText, nonSpaceLen, fullLenHint) {
      if (!vocabByJa) vocabByJa = buildPhase145VocabIndex(win);
      var key = String(jaText || '').trim();
      var candidates = vocabByJa[key] || [];
      for (var i = 0; i < candidates.length; i++) {
        var cand = candidates[i];
        var words = cand.split(/\s+/).filter(Boolean);
        var sumLen = words.reduce(function (a, w) { return a + w.length; }, 0);
        if (words.length > 1 && (sumLen === nonSpaceLen || cand.length === fullLenHint)) {
          return words;
        }
      }
      if (lastSpokenText && lastSpokenText.indexOf(' ') !== -1) {
        var spWords = lastSpokenText.split(/\s+/).filter(Boolean);
        var spSum = spWords.reduce(function (a, w) { return a + w.length; }, 0);
        if (spWords.length > 1 && (spSum === nonSpaceLen || lastSpokenText.length === fullLenHint)) {
          return spWords;
        }
      }
      return null;
    }

    var tileSlots = doc.getElementById('kfTileSlots');
    var rebuildingSlots = false;
    function applyTileWordGroups() {
      if (rebuildingSlots || !tileSlots) return;
      var slotBtns = [];
      for (var i = 0; i < tileSlots.children.length; i++) {
        var ch = tileSlots.children[i];
        if (ch && ch.classList && ch.classList.contains('kf-slot')) slotBtns.push(ch);
      }
      if (!slotBtns.length) return;
      var promptEl = doc.getElementById('kfPromptMain');
      var words = resolveIdiomWords(promptEl ? promptEl.textContent : '', slotBtns.length, -1);
      if (!words || words.length <= 1) return;

      rebuildingSlots = true;
      try {
        var frag = doc.createDocumentFragment();
        var offset = 0;
        words.forEach(function (w) {
          var grp = doc.createElement('div');
          grp.className = 'kf-word-group';
          for (var k = 0; k < w.length && offset < slotBtns.length; k++) {
            grp.appendChild(slotBtns[offset++]);
          }
          frag.appendChild(grp);
        });
        while (offset < slotBtns.length) frag.appendChild(slotBtns[offset++]);
        tileSlots.replaceChildren(frag);
        var syl = doc.getElementById('kfSyllableHint');
        if (syl) {
          syl.textContent = words.length + '語（' + words.map(function (w) { return w.length; }).join(' + ') + '文字）';
        }
      } finally {
        rebuildingSlots = false;
      }
    }
    if (tileSlots && typeof win.MutationObserver === 'function') {
      var tileObs = new win.MutationObserver(applyTileWordGroups);
      tileObs.observe(tileSlots, { childList: true });
    }

    var typeWrap = doc.getElementById('kfTypeWrap');
    var typeHint = doc.getElementById('kfTypeHint');
    var updatingTypeBoxes = false;
    var activeTypeWords = null;
    var activeTypeLv = 4;

    function renderTypeWordBoxes(typedVal) {
      if (!typeHint || !activeTypeWords || activeTypeWords.length <= 1) return;
      updatingTypeBoxes = true;
      try {
        var typedWords = String(typedVal || '').trimStart().split(/\s+/);
        var wrap = doc.createElement('div');
        wrap.className = 'kf-type-word-boxes';
        activeTypeWords.forEach(function (w, wIdx) {
          var typedW = typedWords[wIdx] || '';
          var chars = [];
          for (var cIdx = 0; cIdx < w.length; cIdx++) {
            if (cIdx < typedW.length) chars.push(typedW[cIdx]);
            else if (activeTypeLv === 4 && (cIdx === 0 || (w.length > 2 && cIdx === w.length - 1))) chars.push(w[cIdx]);
            else chars.push('_');
          }
          var box = doc.createElement('span');
          box.className = 'kf-type-word-box' + (typedW.length > 0 ? ' filled' : '');
          box.textContent = chars.join(' ');
          wrap.appendChild(box);
        });
        typeHint.replaceChildren(wrap);
      } finally {
        updatingTypeBoxes = false;
      }
    }

    function syncTypeWordBoxesFromDom() {
      if (updatingTypeBoxes || !typeWrap || typeWrap.hidden || !typeHint) return;
      enforceMobileMiniKb();
      var promptEl = doc.getElementById('kfPromptMain');
      var lvEl = doc.getElementById('kfPlayLevelBadge');
      var lvMatch = lvEl && (lvEl.textContent || '').match(/Lv\.(\d)/);
      var lv = lvMatch ? Number(lvMatch[1]) : 4;
      var rawHint = typeHint.textContent || '';
      var nonSpaceLen = -1;
      var fullLenHint = -1;
      if (lv === 5) {
        var m5 = rawHint.match(/^(\d+)文字/);
        if (m5) fullLenHint = Number(m5[1]);
      } else {
        nonSpaceLen = rawHint.replace(/\s+/g, '').length;
      }
      var words = resolveIdiomWords(promptEl ? promptEl.textContent : '', nonSpaceLen, fullLenHint);
      if (!words || words.length <= 1) {
        activeTypeWords = null;
        if (typeInput) typeInput.placeholder = isMobileTouchEnv() ? '下のキーボードで入力' : '英単語を打って Enter';
        return;
      }
      activeTypeWords = words;
      activeTypeLv = lv;
      var syl = doc.getElementById('kfSyllableHint');
      if (syl) {
        syl.textContent = words.length + '語（' + words.map(function (w) { return w.length; }).join(' + ') + '文字' + (lv === 5 ? '・見本なし' : '') + '）';
      }
      if (typeInput) typeInput.placeholder = words.length + '語をスペース区切りで入力';
      renderTypeWordBoxes(typeInput ? typeInput.value : '');
    }

    if (typeHint && typeof win.MutationObserver === 'function') {
      var hintObs = new win.MutationObserver(syncTypeWordBoxesFromDom);
      hintObs.observe(typeHint, { childList: true, characterData: true, subtree: true });
    }
    if (typeInput && typeof typeInput.addEventListener === 'function') {
      typeInput.addEventListener('input', function () {
        if (activeTypeWords && activeTypeWords.length > 1) renderTypeWordBoxes(typeInput.value);
      });
    }
    var kfViewEl = doc.getElementById('viewKotobaFlow');
    if (kfViewEl && typeof kfViewEl.addEventListener === 'function') {
      kfViewEl.addEventListener('pointerdown', function () {
        if (!isSilentModeEnabled()) tactileAudio.unlock();
      }, { passive: true });
    }

    var kfClearEl = doc.getElementById('kfClear');
    if (kfClearEl && typeof win.MutationObserver === 'function') {
      var wasKfClearVisible = !kfClearEl.hidden;
      var lastFanfareAt = 0;
      var checkKfClearTransition = function () {
        var nowVisible = !kfClearEl.hidden;
        if (nowVisible && !wasKfClearVisible) {
          var nowTs = Date.now();
          if (nowTs - lastFanfareAt > 800) {
            lastFanfareAt = nowTs;
            var msgEl = doc.getElementById('kfClearMsg');
            var isGrand = !!(msgEl && String(msgEl.textContent || '').indexOf('完全制覇') !== -1);
            tactileAudio.clearFanfare(isGrand);
          }
        }
        wasKfClearVisible = nowVisible;
      };
      var kfClearObs = new win.MutationObserver(checkKfClearTransition);
      kfClearObs.observe(kfClearEl, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    }

    enforceMobileMiniKb();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { installPhase145KotobaUxFixes(document, global); });
    } else {
      installPhase145KotobaUxFixes(document, global);
    }
  }

  function isAcceptedStepAnswer(step, builtText) {
    const built = String(builtText || '').trim();
    const expected = String((step && step.en) || '').trim();
    if (built && expected && built === expected) return { ok: true, isAlt: false, matched: expected };
    const alts = (step && Array.isArray(step.alts)) ? step.alts : [];
    const norm = (t) => String(t || '').trim().replace(/s+/g, ' ').toLowerCase();
    const builtNorm = norm(built);
    for (const a of alts) {
      if (builtNorm && builtNorm === norm(a)) return { ok: true, isAlt: true, matched: String(a).trim() };
    }
    return { ok: false, isAlt: false, matched: '' };
  }
  if (typeof global !== 'undefined') global.p451IsAcceptedStepAnswer = isAcceptedStepAnswer;

  function buildFiveTransformWrongHint(step, builtText) {
    const expected = String((step && step.en) || '').trim();
    const built = String(builtText || '').trim();
    const focus = String((step && step.focus) || '').trim();
    const cleanTok = (w) => String(w || '').replace(/^[("'「『]+|[.,!?;:)"'」』]+$/g, '').toLowerCase();
    const ansWords = expected ? expected.split(/\s+/).filter(Boolean) : [];
    const userWords = built ? built.split(/\s+/).filter(Boolean) : [];
    const ansLower = ansWords.map(cleanTok);
    const userLower = userWords.map(cleanTok);

    if (!ansWords.length) {
      return focus ? `❌ おしい！ヒントの「${focus}」を確認してもう一度やってみよう` : '❌ おしい！語順を確認してもう一度やってみよう';
    }
    if (!userWords.length) {
      return `❌ まず下の単語をタップして「${ansWords.slice(0, 2).join(' ')} ...」の順で並べてみよう`;
    }

    // 1. "not" position mismatch (e.g. "Ken is a not student" -> not goes right after be-verb/aux)
    const notIdx = ansLower.indexOf('not');
    if (notIdx > 0 && userLower.indexOf('not') !== notIdx) {
      const prevWord = ansWords[notIdx - 1];
      const isBe = /^(am|is|are|was|were)$/i.test(cleanTok(prevWord));
      if (isBe) {
        return `❌ おしい！ not は be動詞（${prevWord}）のすぐ後ろ。「${expected}」の順だよ。`;
      }
      return `❌ おしい！ not は「${prevWord}」のすぐ後ろ。「${expected}」の順だよ。`;
    }

    // 2. Question word-order mismatch (starts with be/aux/wh-word)
    if (expected.endsWith('?') && ansWords.length >= 2 && userLower[0] !== ansLower[0]) {
      return `❌ おしい！ 疑問文は先頭に「${ansWords[0]}」を置くよ（${ansWords[0]} ${ansWords[1]} ...）。`;
    }

    // 3. Article "a" / "an" missing or misplaced before noun
    for (let i = 0; i < ansLower.length - 1; i++) {
      if (ansLower[i] === 'a' || ansLower[i] === 'an') {
        const art = ansWords[i];
        const noun = ansWords[i + 1];
        const nounKey = ansLower[i + 1];
        let matchedPair = false;
        for (let j = 0; j < userLower.length - 1; j++) {
          if (userLower[j] === ansLower[i] && userLower[j + 1] === nounKey) {
            matchedPair = true;
            break;
          }
        }
        if (!matchedPair) {
          return `❌ おしい！ 「${art} ${noun}」のように名詞のすぐ前に ${art} を入れよう。`;
        }
      }
    }

    // 4. First diverging token
    let diffIdx = 0;
    while (diffIdx < ansLower.length && diffIdx < userLower.length && ansLower[diffIdx] === userLower[diffIdx]) {
      diffIdx++;
    }
    if (diffIdx === 0) {
      return `❌ おしい！ 最初は「${ansWords.slice(0, 2).join(' ')}」の順で並べてみよう。`;
    }
    if (diffIdx < ansWords.length) {
      return `❌ おしい！ 「${ansWords[diffIdx - 1]}」の次は「${ansWords[diffIdx]}」だよ。`;
    }
    return `❌ おしい！ 余分な単語がないか確認して「${expected}」の形にしよう。`;
  }

  global.EigoFlowKumonSuite = { PATTERN_DRILLS, getPatternProgress, buildFadeHint, computeDynamicPacing, openPatternDrillModal, installPhase145KotobaUxFixes, waitForSpeechThen, estimateSpeechDurationMs, createPhase145TactileAudio, buildFiveTransformWrongHint, normalizeOrderChipToken, extractEndPunct, formatPlacedChipText, formatAssembledOrderText };
})(typeof window !== 'undefined' ? window : globalThis);
