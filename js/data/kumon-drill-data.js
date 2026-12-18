/* Eigo Flow: Pure declarative 5-step pattern drill data (split from js/kumon-drill-suite.js) */
(function (global) {
  'use strict';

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

  const payload = { PATTERN_DRILLS };
  global.EigoFlowKumonDrillData = payload;
  if (typeof window !== 'undefined') window.EigoFlowKumonDrillData = payload;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
