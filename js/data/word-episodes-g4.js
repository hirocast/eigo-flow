// Eigo Flow — Phase 114: Grade 4 100% Stock-Method Word Episodes Pack (190 entries)
// Covers all 188 remaining EIKEN4_FULL_VOCAB words + 2 remaining SCORE_PHRASES.e4 idioms
(function (global) {
  'use strict';

  var G4_ROWS = [
    // ===== 1. g4_actions (9) =====
    ['build', '建てる', '古英語 byldan（家や構造物をコツコツ組み上げる）', '過去形は built（d→t に変わる！）building（建物）の親', ['build a house', 'build a bridge']],
    ['catch', '捕まえる', 'ラテン語 captare（動いているものをパッと掴み取る）', '過去形は caught！catch a cold（風邪をひく）／catch a bus（バスに間に合う）', ['catch a ball', 'catch a cold']],
    ['climb', '登る', '古英語 climban（手足を使ってよじ登る）', '超頻出スペル注意：語尾の b は発音しない（「クライム」）！', ['climb a mountain', 'climb a tree']],
    ['enter', '入る', 'ラテン語 intrare（中へ踏み込む）→入口＝entrance！', '超頻出トラップ：enter into は×！enter the room と前置詞なしで直結！', ['enter the room', 'enter a contest']],
    ['lose', '失う・負ける', '古英語 losian（手元からすり抜けて失う）', '過去形は lost！win（勝つ）の反対語。lose my way（道に迷う）', ['lose the game', 'lose my key']],
    ['mean', '意味する', '古英語 maenan（心に思い描いて伝える・意味する）', '過去形は meant（メント）！What does this mean?（どういう意味？）', ['mean a lot', 'What do you mean?']],
    ['move', '動く・引っ越す', 'ラテン語 movere（位置を変える→動く・引っ越す・心を動かす）', 'move to Tokyo（東京に引っ越す）は4級長文の超頻出！movie と親戚', ['move to Tokyo', 'move fast']],
    ['pass', '通る・合格する', 'ラテン語 passus（一歩踏み出す→通り過ぎる・試験を突破する）', 'pass the exam（試験に合格する）／Pass me the salt.（塩を取って）', ['pass the exam', 'pass the park']],
    ['plan', '計画する', 'ラテン語 planus（平らな設計図→あらかじめ描く計画）', 'plan to ＋動詞（〜する予定だ）！過去形は n を重ねて planned', ['plan a trip', 'plan to visit']],

    // ===== 2. g4_actions2 (16) =====
    ['send', '送る', '古英語 sendan（離れた相手へ送り届ける）', '過去形は sent（d→t）！send an email / send a postcard', ['send an email', 'send a letter']],
    ['shine', '輝く', '古英語 scinan（光を放ってキラキラ輝く）', '過去形は shone！sunshine（日光）のパーツ', ['the sun shines', 'shine brightly']],
    ['shout', '叫ぶ', '大声でワーッと叫ぶイメージ（whisper の反対！）', 'shout at 〜（〜に向かって怒鳴る）／shout for help（助けを呼ぶ）', ['shout loudly', 'shout for help']],
    ['show', '見せる', '古英語 sceawian（相手の目の前に広げて見せる）', 'show ＋ 人 ＋ モノ（show me your picture）の語順が4級頻出！', ['show me', 'show around']],
    ['throw', '投げる', '古英語 thrawan（腕を振って放り投げる）', '過去形は threw！throw away（捨てる）は超頻出句動詞', ['throw a ball', 'throw away']],
    ['wake', '目を覚ます', '古英語 wacan（眠りからパッと目覚める）', '過去形は woke！wake up（起きる）で毎日使う定番動詞', ['wake up early', 'wake me up']],
    ['win', '勝つ', '古英語 winnan（努力して勝ち取る）', '過去形は won（発音は one と同じ「ワン」！）winner（勝者）の親', ['win the game', 'win a prize']],
    ['agree', '賛成する', 'a-（〜へ）＋ gree（心地よい）→相手と気持ちが一致する！', 'agree with ＋人（人に賛成する）の with が鉄板！', ['I agree with you', 'agree to help']],
    ['bake', '焼く', '古英語 bacan（オーブンの中でじっくり焼く）', 'パンやケーキは bake！bakery（パン屋）の親動詞', ['bake a cake', 'bake bread']],
    ['break', '壊す', '古英語 brecan（パキッと割る・壊す／流れを切って休憩する）', '過去形は broke！take a break（休憩する）も超頻出', ['break a cup', 'take a break']],
    ['change', '変える', 'ラテン語 cambiare（別のものに交換する→変える・おつり）', 'change trains（電車を乗り換える）は4級リスニング定番！', ['change trains', 'change my mind']],
    ['check', '確認する', 'チェスの「チェック（王手）」→見逃しがないか調べる！', 'check my email / check the map で日常頻出', ['check the time', 'check my homework']],
    ['cover', '覆う', 'co-（すっかり）＋ operire（閉じる）→上からすっぽり包む', 'be covered with snow（雪で覆われている）の定番表現！', ['cover the table', 'covered with snow']],
    ['cross', '横切る', '十字（cross）のように線をまたいで向こう側へ渡る！', 'cross the street（通りを渡る）は道案内リスニングの必須語', ['cross the street', 'cross the bridge']],
    ['cut', '切る', '古英語（刃物でスパッと切る）', '過去形も cut のまま！cut down（切り倒す）も4級頻出', ['cut a carrot', 'cut the paper']],
    ['drop', '落とす', 'しずく（drop）がポタッと落ちるイメージ→落とす・下がる', '過去形は p を重ねて dropped！drop by（ちょっと立ち寄る）', ['drop a cup', 'drop by']],

    // ===== 3. g4_adj (14) =====
    ['afraid', '恐れて', 'a- ＋ fray（びっくりさせる）→怖くてドキドキしている', 'be afraid of 〜（〜を怖がる）の of と必ずセット！', ['be afraid of dogs', 'don\'t be afraid']],
    ['asleep', '眠って', 'a-（〜の状態に）＋ sleep（眠り）→スヤスヤ眠っている状態', 'fall asleep（眠りに落ちる）は4級長文の超頻出表現！', ['fall asleep', 'fast asleep']],
    ['awake', '起きて', 'a-（〜の状態に）＋ wake（目覚め）→目が覚めている状態', 'asleep（眠って）⇔ awake（起きて）のペアで一発記憶！', ['stay awake', 'wide awake']],
    ['cheap', '安い', '古英語 ceap（お得に買える値段）', 'expensive（高価な）の反対語！cheap ticket', ['very cheap', 'a cheap bag']],
    ['clear', 'はっきりした', 'ラテン語 clarus（光が透き通って曇りがない）', 'clear sky（澄んだ空）／clear voice（はっきりした声）', ['a clear sky', 'very clear']],
    ['clever', '賢い', '頭の回転が速くて気が利く「賢い・器用な」', '動物にも使える（a clever dog）のが smart との面白い共通点', ['a clever dog', 'very clever']],
    ['dark', '暗い', '古英語 deorc（光がなくて暗い）', 'light / bright の反対語！get dark（暗くなる）が定番', ['get dark', 'dark room']],
    ['deep', '深い', '古英語 deop（底までずっと深い）', 'shallow（浅い）の反対！deep lake / deep forest', ['a deep river', 'deep snow']],
    ['dry', '乾いた', '古英語 dryge（水分が抜けてカラカラ）', 'wet（濡れた）の反対！dry season（乾季）', ['dry weather', 'keep dry']],
    ['empty', '空の', '古英語 aemtig（中身が何も入っていない）', 'full（いっぱいの）の反対語！an empty box', ['an empty box', 'empty seat']],
    ['excited', 'わくわくした', 'ex-（外へ）＋ cite（心が揺さぶられる）＋ -ed（人の気持ち！）', '人が主語なら excited（be excited about〜）、モノなら exciting！', ['be excited about', 'very excited']],
    ['expensive', '高価な', 'ex-（外へ）＋ pense（お金を払う）→たくさんお金が出ていく＝高い！', 'cheap の反対語！an expensive watch', ['very expensive', 'an expensive camera']],
    ['friendly', '親切な', 'friend（友だち）＋ -ly（〜のような）→友だちみたいに親しみやすい！', '-ly で終わるけど副詞ではなく形容詞！friendly people', ['friendly people', 'a friendly smile']],
    ['interested', '興味がある', 'interest（興味を引きつける）＋ -ed（心が引きつけられた人！）', '超重要熟語：be interested in 〜（〜に興味がある）！in 必須！', ['be interested in', 'be interested in music']],

    // ===== 4. g4_adj2 (22) =====
    ['lazy', '怠惰な', '動くのが面倒でゴロゴロしている「なまけものの」', 'hard-working（勤勉な）の反対！a lazy Sunday（のんびりした日曜）', ['a lazy cat', 'don\'t be lazy']],
    ['light', '軽い・明るい', '「重さが軽い」と「光・明るい」の2つの顔（どちらもふわっと軽やか！）', 'heavy（重い）の反対＆dark（暗い）の反対！gh は読まない', ['a light bag', 'turn on the light']],
    ['lonely', '寂しい', 'alone（1人で）→心にポツンと穴があいた「寂しい」', 'alone は「ただ1人で」、lonely は「寂しい」という感情の違い！', ['feel lonely', 'a lonely place']],
    ['loud', '音が大きい', '古英語 hlud（耳に大きく響く）', 'quiet の反対！in a loud voice（大きな声で）', ['a loud voice', 'too loud']],
    ['lucky', '幸運な', 'luck（運）＋ -y（運がついている）', 'Lucky you!（いいなあ！）は会話の定番フレーズ', ['a lucky day', 'very lucky']],
    ['modern', '現代の', 'ラテン語 modo（ちょうど今）→現代的・モダンな', 'old / traditional（伝統的な）の反対！modern art', ['modern art', 'modern city']],
    ['narrow', '狭い', '古英語 nearu（幅がきゅっと狭い）', 'wide（広い）の反対語！a narrow street（狭い通り）', ['a narrow street', 'narrow road']],
    ['natural', '自然の', 'nature（自然）＋ -al（〜の）→人の手を加えていない自然な', '発音は「ナチュラル」（nature のネイからナに変わる！）', ['natural beauty', 'natural park']],
    ['poor', '貧しい', 'ラテン語 pauper（持っているものが少ない→貧しい・かわいそうな）', 'rich の反対！Poor you!（かわいそうに）の使い方も覚えておこう', ['a poor family', 'poor dog']],
    ['ready', '準備ができた', '古英語 raede（いつでも出発・行動できる状態）', 'Are you ready? / get ready for school（学校の支度をする）が超頻出！', ['get ready for', 'Are you ready?']],
    ['rich', '裕福な', '古英語 rice（力と富をたっぷり持っている）', 'poor の反対！be rich in 〜（〜が豊富だ）も3級までずっと使える', ['a rich man', 'rich in history']],
    ['safe', '安全な', 'ラテン語 salvus（傷つかず無事な）', 'dangerous（危険な）の反対！safe place / safely（安全に）', ['a safe place', 'stay safe']],
    ['same', '同じ', '古ノルド語 samr（まったく同じ）', '超重要ルール：必ず the を付けて the same 〜（同じ〜）！', ['the same school', 'at the same time']],
    ['scared', '怖がって', 'scare（怖がらせる）＋ -ed（ビクッと怖がっている人）', 'afraid より口語的！be scared of 〜（〜が怖い）', ['be scared of', 'feel scared']],
    ['sharp', '鋭い', '古英語 scearp（先端がツンと尖って切れ味が鋭い）', 'a sharp knife / a sharp pencil（よく削れた鉛筆）', ['a sharp knife', 'sharp pencil']],
    ['sick', '病気の', '古英語 seoc（体調を崩して具合が悪い）', 'be sick in bed（病気で寝ている）。米英語では ill より sick が定番', ['feel sick', 'a sick dog']],
    ['silent', '静かな', 'ラテン語 silere（物音ひとつ立てずシーンとしている）', 'quiet よりさらに「無音」に近い！silent night（きよしこの夜）', ['stay silent', 'a silent room']],
    ['simple', '簡単な', 'sim-（1つ）＋ ple（折り目）→折り目が1つだけで複雑じゃない＝単純！', 'a simple question / simple food', ['a simple question', 'very simple']],
    ['smart', '頭が良い', '「キレが良くて賢い・おしゃれな」', 'アメリカ英語で「頭が良い」の定番！smartphone の smart', ['a smart student', 'very smart']],
    ['soft', '柔らかい', '古英語 softe（ふわふわ優しく柔らかい）', 'hard（硬い）の反対！soft pillow / soft voice（優しい声）', ['a soft bed', 'soft music']],
    ['strange', '奇妙な', 'ラテン語 extraneus（外から来た→見慣れなくて不思議な）', 'stranger（見知らぬ人）の親！a strange sound', ['a strange sound', 'very strange']],
    ['terrible', 'ひどい', 'ラテン語 terrere（震え上がるほどひどい・最悪な）', 'wonderful の反対！terrible weather（ひどい天気）', ['terrible weather', 'a terrible mistake']],

    // ===== 5. g4_places (14) =====
    ['church', '教会', 'ギリシャ語 kyriakon（主の家→祈りの建物）', 'go to church（礼拝に行く）は無冠詞！an old church', ['an old church', 'go to church']],
    ['countryside', '田舎', 'country（地方・田園）＋ side（地域）', 'in the countryside（田舎で）は4級長文の都会vs田舎テーマで超頻出！', ['in the countryside', 'quiet countryside']],
    ['factory', '工場', 'fact（作る）＋ -ory（場所）→モノを大量に作る場所！', 'chocolate factory / car factory。複数形は factories', ['a car factory', 'visit a factory']],
    ['farm', '農場', 'ラテン語 firma（契約した農地）→作物や動物を育てる農場', '超重要前置詞：農場は広い地面の上なので on a farm！', ['on a farm', 'visit a farm']],
    ['field', '野原・競技場', '古英語 feld（木のない開けた原っぱ・グラウンド）', 'soccer field（サッカー場）／field trip（遠足・社会科見学）！', ['soccer field', 'field trip']],
    ['gate', '門', '古ノルド語 gata（通り抜ける出入り口）', 'school gate（校門）／airport gate（搭乗口）', ['at the gate', 'school gate']],
    ['hall', '広間・ホール', '古英語 heall（大勢が集まる大きな広間）', 'concert hall（コンサートホール）／city hall（市役所）', ['concert hall', 'city hall']],
    ['harbor', '港', '古英語「船を嵐から守って泊める避難場所」', 'Yokohama Harbor のように港町の話題で頻出', ['a big harbor', 'near the harbor']],
    ['hill', '丘', '古英語 hyll（山よりなだらかで低い丘）', 'mountain より小ぶりで登りやすい丘！on the hill', ['on the hill', 'climb a hill']],
    ['hometown', '故郷', 'home（自分の家・原点）＋ town（町）', '生まれ育った大切な町！in my hometown', ['my hometown', 'visit my hometown']],
    ['market', '市場', 'ラテン語 mercatus（売り買いする広場）→supermarket の土台！', 'morning market（朝市）／fish market（魚市場）', ['fish market', 'at the market']],
    ['office', '事務所', 'ラテン語 officium（仕事・任務を果たす部屋）', 'post office（郵便局）／office worker（会社員）', ['at the office', 'post office']],
    ['palace', '宮殿', 'ローマの皇帝が住んだパラティーノの丘（Palatium）が語源！', '王様・女王様が住む豪華なお城・宮殿。visit a palace', ['an old palace', 'visit a palace']],
    ['pond', '池', '古英語 pund（囲って水をためた小さな池）', 'lake（湖）より小さくて公園などにある池！ducks in the pond', ['a small pond', 'in the pond']],

    // ===== 6. g4_school (16) =====
    ['coach', 'コーチ', 'ハンガリーの馬車（kocsi）→選手をゴールまで運ぶ指導者！', 'soccer coach / baseball coach。複数形は coaches', ['our soccer coach', 'good coach']],
    ['contest', 'コンテスト', 'con-（一緒に）＋ test（競って実力を試す）', 'speech contest（スピーチコンテスト）は4級長文の鉄板イベント！', ['speech contest', 'win a contest']],
    ['exercise', '運動・練習', 'ex-（外へ）＋ arcere（解き放って動かす）→体を動かす運動・練習問題', '「運動」は数えず do exercise、「練習問題」は exercises と数える！', ['do exercise', 'good exercise']],
    ['geography', '地理', 'geo（地球）＋ graphy（描く・記録する）→地球の学問＝地理！', 'ph＝「フ」の音！geometry（幾何学）と geo 仲間', ['geography class', 'study geography']],
    ['grade', '学年・成績', 'ラテン語 gradus（階段の1段→学年・成績ランク）', 'in the seventh grade（中学1年生）／get good grades（良い成績を取る）', ['good grades', 'in the fifth grade']],
    ['grammar', '文法', 'ギリシャ語 gramma（文字・書き方のルール）', '語尾は -er ではなく -ar（gram-mar）！スペル超注意', ['English grammar', 'study grammar']],
    ['group', 'グループ', 'イタリア語 gruppo（ひとつの塊にまとまった集団）', 'in a group（グループで）／a group of students', ['a group of', 'work in groups']],
    ['instrument', '楽器', 'in- ＋ struct（組み立てる）→音楽を奏でるための精巧な道具＝楽器！', 'musical instrument（楽器）の形で4級頻出！', ['musical instrument', 'play an instrument']],
    ['magazine', '雑誌', 'アラビア語 makhazin（いろんな物を集めた倉庫→記事を集めた雑誌！）', 'read a magazine（雑誌を読む）。アクセントは後ろの -zine！', ['read a magazine', 'sports magazine']],
    ['meaning', '意味', 'mean（意味する）＋ -ing →言葉が指し示す「意味」', 'the meaning of this word（この単語の意味）で超定番', ['the meaning of', 'new meaning']],
    ['member', 'メンバー', 'ラテン語 membrum（体の一部→チームの一員！）', 'a member of the soccer club（サッカー部員）は自己紹介の定番！', ['club member', 'a member of']],
    ['mistake', '間違い', 'mis-（誤って）＋ take（取る）→うっかり取り違える＝間違い！', 'make a mistake（間違いをする）は動詞 make とセット！', ['make a mistake', 'by mistake']],
    ['newspaper', '新聞', 'news（新しい知らせ）＋ paper（紙）', '文字どおり「ニュースの紙」！read the newspaper', ['read the newspaper', 'morning newspaper']],
    ['page', 'ページ', 'ラテン語 pagina（書き連ねた1枚）', 'Open your book to page ten.（10ページを開いて）は教室定番！', ['page ten', 'turn the page']],
    ['prize', '賞', 'ラテン語 pretium（価値のあるご褒美→賞・賞品）', 'win a prize（賞を取る）／first prize（1等賞）', ['win a prize', 'first prize']],
    ['rule', '規則', 'ラテン語 regula（まっすぐな定規→みんなが守るルール）', 'follow the rules（ルールを守る）／school rules（校則）', ['school rules', 'follow the rules']],

    // ===== 7. g4_life (22) =====
    ['address', '住所', 'ad-（〜へ）＋ dress（まっすぐ向ける）→手紙が届く宛先・住所！', 'd も s も2つずつ（a-d-d-r-e-s-s）！email address も頻出', ['my address', 'email address']],
    ['blanket', '毛布', '古フランス語 blanc（白い）→昔は白い羊毛の布だった！', 'warm blanket（暖かい毛布）。冬やキャンプの話題で登場', ['a warm blanket', 'soft blanket']],
    ['bottle', 'びん・ボトル', 'ラテン語 buttis（たる・容器）→飲み物を入れるびん・水筒', 'a bottle of water（水1本）は買い物・ピクニックの鉄板！', ['a bottle of water', 'water bottle']],
    ['bowl', 'ボウル・椀', '古英語 bolla（丸くくぼんだ器）', 'a bowl of rice / soup（ごはん・スープ1杯）。ball と発音区別！', ['a bowl of rice', 'soup bowl']],
    ['candle', 'ろうそく', 'ラテン語 candere（白く光り輝く）', 'birthday candles（誕生日ケーキのろうそく）で親しみやすい！', ['birthday candles', 'light a candle']],
    ['carpet', 'じゅうたん', 'ラテン語 carpere（羊毛をむしって織った厚い布）', 'on the carpet（じゅうたんの上に）。部屋描写で登場', ['a red carpet', 'on the carpet']],
    ['coin', '硬貨', 'ラテン語 cuneus（硬貨を打ち抜くくさび型の型）', 'お札は bill、硬貨は coin！a 100-yen coin', ['a 100-yen coin', 'gold coin']],
    ['curtain', 'カーテン', 'ラテン語 cortina（仕切りの幕）', 'open the curtains（カーテンを開ける）。左右2枚なので複数形が多い', ['open the curtains', 'white curtains']],
    ['diary', '日記', 'ラテン語 diarium（1日ごとの記録）。day と親戚！', 'keep a diary（日記をつける）は動詞 keep を使うのが超重要！', ['keep a diary', 'write in my diary']],
    ['dish', '皿・料理', 'ラテン語 discus（円盤→お皿→お皿に盛られた料理！）', 'wash the dishes（皿洗いをする）は手伝い表現の鉄板！', ['wash the dishes', 'favorite dish']],
    ['dollar', 'ドル', 'ドイツの銀貨 Thaler（ターラー）がアメリカで dollar に！', 'ten dollars（10ドル）。yen と違い複数形は s を付ける！', ['five dollars', 'ten dollars']],
    ['envelope', '封筒', 'en-（中に）＋ velop（包む）→手紙をすっぽり包む袋！', 'mother と同じく母音始まりなので an envelope！', ['an envelope', 'white envelope']],
    ['furniture', '家具', 'furnish（部屋に備え付ける）＋ -ture →机・いす等の家具全体', '超重要文法：家具全般をまとめる数えない名詞（a furniture はNG）！', ['new furniture', 'wooden furniture']],
    ['glove', '手袋', '古英語 glof（手をすっぽり覆う手袋）', '左右セットなので複数形 gloves で使う！野球のグローブも glove', ['warm gloves', 'baseball glove']],
    ['meal', '食事', '古英語 mael（決められた食事の時間→1回の食事）', 'breakfast / lunch / dinner をまとめた言葉！three meals a day', ['a good meal', 'three meals a day']],
    ['medicine', '薬', 'ラテン語 medicina（医者の癒やす技→薬）', '超重要コロケーション：薬を「飲む」は drink ではなく take medicine！', ['take medicine', 'cold medicine']],
    ['menu', 'メニュー', 'フランス語 menu（細かく並べた料理一覧）', 'on the menu（メニューに載っている）。レストラン会話の定番', ['look at the menu', 'lunch menu']],
    ['mirror', '鏡', 'ラテン語 mirari（驚いてじっと見る）→顔を映して見る鏡！', 'look in the mirror（鏡を見る）は前置詞 in を使うのが面白い！', ['look in the mirror', 'big mirror']],
    ['pillow', '枕', 'ラテン語 pulvinus（クッション・枕）', 'soft pillow（柔らかい枕）。bedroom の定番アイテム', ['a soft pillow', 'my pillow']],
    ['pocket', 'ポケット', '古フランス語 poque（小さな袋）＋ -et（小さい）', 'in my pocket（ポケットの中に）。pocket money（おこづかい）', ['in my pocket', 'pocket money']],
    ['postcard', 'はがき', 'post（郵便）＋ card（カード）', '旅行先から送る絵はがき！send a postcard', ['send a postcard', 'nice postcard']],
    ['receipt', 'レシート', 're- ＋ ceipt（受け取る）→お金を受け取った証拠の紙！', '超頻出スペル注意：p は絶対に発音しない（「リシート」）！', ['get a receipt', 'keep the receipt']],

    // ===== 8. g4_nature (22) =====
    ['air', '空気', 'ギリシャ語 aer（空に満ちた空気）', 'fresh air（新鮮な空気）／by air（飛行機便で）', ['fresh air', 'in the air']],
    ['branch', '枝', 'ラテン語 branca（動物の足→幹から分かれ出た枝・支店！）', '木の枝だけでなく銀行の「支店」にも使えるイメージ拡張語！', ['tree branch', 'on a branch']],
    ['climate', '気候', 'ギリシャ語 klima（太陽の傾き→その土地の長い気候）', 'weather は今日の天気、climate はその地域の1年を通した気候！', ['warm climate', 'cold climate']],
    ['coast', '海岸', 'ラテン語 costa（あばら骨→陸地のふち・海岸線！）', 'along the coast（海岸沿いに）で4級長文に頻出', ['along the coast', 'east coast']],
    ['desert', '砂漠', 'ラテン語 desertus（人が見捨てた荒れ地→砂漠）', 'dessert（デザート・sが2つ）と混同注意！砂漠は s が1つ！', ['a hot desert', 'in the desert']],
    ['earth', '地球', '古英語 eorthe（大地・私たちの星地球）', '世界に1つなので the earth！Earth Day（アースデイ）', ['on the earth', 'save the earth']],
    ['earthquake', '地震', 'earth（大地）＋ quake（グラグラ揺れる）', '文字どおり「大地が揺れる」！日本紹介の重要語', ['a big earthquake', 'strong earthquake']],
    ['east', '東', '古英語 east（太陽が昇る方角）', '東西南北には the を付ける（in the east）！', ['in the east', 'east side']],
    ['fire', '火', '古英語 fyr（燃え上がる炎・火事）', 'make a fire（火をおこす）／campfire（キャンプファイヤー）', ['make a fire', 'warm fire']],
    ['fog', '霧', '厚く立ち込めて前が見えない「濃い霧」', 'foggy（霧の出た）の親！heavy fog（濃霧）', ['heavy fog', 'in the fog']],
    ['ground', '地面', '古英語 grund（足元の土・地面）', 'on the ground（地面の上に）。playground（校庭）のパーツ！', ['on the ground', 'wet ground']],
    ['heat', '熱', 'hot（熱い）の名詞形！', 'summer heat（夏の暑さ）。動詞で「温める」にもなる', ['summer heat', 'the heat']],
    ['ice', '氷', '古英語 is（凍った水・氷）', 'ice cream / ice skating の土台！on the ice', ['cold ice', 'ice skating']],
    ['leaf', '葉', '古英語 leaf（木の葉）', '超頻出不規則複数：f→ves に変わって leaves（autumn leaves）！', ['green leaf', 'autumn leaves']],
    ['lightning', '稲妻', 'light（光）＋ -ning →空をピカッと照らす稲光！', 'thunder（雷鳴）とセットで嵐のシーンに登場', ['bright lightning', 'thunder and lightning']],
    ['north', '北', '古英語 north（北の方角）', 'in the north of Japan（日本の北部で）。Hokkaido is in the north.', ['in the north', 'north side']],
    ['past', '過去', 'pass（通り過ぎた）→すでに通り過ぎた時間＝過去！', 'in the past（昔は・過去に）は4級長文の昔と今の対比で超頻出！', ['in the past', 'half past seven']],
    ['plant', '植物', 'ラテン語 planta（地面に足で植え込む芽→植物・植える）', '名詞「植物」にも動詞「植える（plant trees）」にもなる重要語！', ['plant trees', 'green plants']],
    ['shadow', '影', '古英語 sceadu（光がさえぎられてできる黒い影）', 'in the shadow of 〜（〜の影の中に）', ['my shadow', 'long shadow']],
    ['south', '南', '古英語 suth（太陽が一番高く昇る南）', 'in the south（南部に）。north⇔south でセット記憶', ['in the south', 'south side']],
    ['storm', '嵐', '古英語 storm（激しい風と雨の嵐）', 'a big storm / snowstorm（吹雪）', ['a big storm', 'after the storm']],
    ['west', '西', '古英語 west（太陽が沈む西の方角）', 'in the west（西部に）。east⇔west でペア記憶', ['in the west', 'west coast']],

    // ===== 9. g4_people (35) =====
    ['actor', '俳優', 'act（演じる）＋ -or（〜する人）', '映画や舞台で演じる人！男女問わず actor を使うのが現代標準', ['a famous actor', 'favorite actor']],
    ['artist', '芸術家', 'art（芸術）＋ -ist（専門家）', '絵描きだけでなく音楽家なども広く含む！母音始まりで an artist', ['a great artist', 'an artist']],
    ['athlete', '運動選手', 'ギリシャ語 athletes（賞をかけて競技する人）', 'オリンピック選手など一流のスポーツ選手！an athlete', ['a great athlete', 'famous athlete']],
    ['author', '著者', 'ラテン語 auctor（作品を生み出す創作者）', '本の「著者・作者」。writer より少しフォーマルな表現', ['famous author', 'the author of']],
    ['captain', '船長・キャプテン', 'ラテン語 caput（頭・トップ）→チームや船のリーダー！', 'team captain（部活のキャプテン）で学校生活の話題に頻出', ['team captain', 'the captain of']],
    ['clerk', '店員', 'ラテン語 clericus（読み書きができる書記→お店の店員・事務員）', 'store clerk / shop clerk（店員）は買い物リスニングの定番！', ['a store clerk', 'ask the clerk']],
    ['customer', '客', 'custom（いつも通う習慣）＋ -er →お店に来てくれるお客さん！', 'お店の「客」は customer、家に招く「客」は guest と区別！', ['many customers', 'happy customer']],
    ['dentist', '歯医者', 'ラテン語 dens（歯）＋ -ist（専門家）', 'go to the dentist（歯医者に行く）は4級会話の頻出シーン！', ['go to the dentist', 'see a dentist']],
    ['engineer', '技術者', 'engine（機械・工夫）＋ -eer（扱う人）', '機械やIT・橋などを作る技術者！母音始まりで an engineer', ['an engineer', 'software engineer']],
    ['foreigner', '外国人', 'foreign（外国の）＋ -er（人）', 'スペルの g は発音しない（「フォリナー」）！', ['many foreigners', 'talk with foreigners']],
    ['guest', '客・ゲスト', '古ノルド語 gestr（家やホテルに招かれるお客様）', 'お店の客は customer、ホテルや家の招かれ客は guest！', ['special guest', 'hotel guest']],
    ['guide', 'ガイド', '古フランス語 guider（道案内する）→案内人・ガイドブック', 'tour guide（ツアーガイド）／guide dog（盲導犬）', ['tour guide', 'guide book']],
    ['hero', '英雄', 'ギリシャ語 heros（みんなを守る勇者・主人公）', '複数形は -es を付けて heroes！（tomatoes / potatoes と仲間）', ['my hero', 'a local hero']],
    ['host', 'ホスト', 'ラテン語 hospes（客を迎え入れる主）→hotel と親戚！', 'host family（ホームステイ先の受け入れ家族）は4級超頻出！', ['host family', 'kind host']],
    ['inventor', '発明家', 'invent（発明する）＋ -or（人）', 'Thomas Edison was a great inventor! のように偉人伝で頻出', ['a great inventor', 'famous inventor']],
    ['journalist', '記者', 'journal（日々の記録・新聞）＋ -ist（専門家）', 'ニュースを取材して書く新聞・雑誌記者', ['a news journalist', 'become a journalist']],
    ['king', '王', '古英語 cyning（一族のリーダー・王様）', 'king（王）⇔ queen（女王）で物語・歴史の定番ペア！', ['a kind king', 'the king of']],
    ['leader', 'リーダー', 'lead（先頭に立って導く）＋ -er（人）', 'group leader / team leader で学校生活の話題に頻出', ['group leader', 'a good leader']],
    ['manager', 'マネージャー', 'manage（うまく切り盛りする）＋ -er（人）', '部活のマネージャーやお店の店長（store manager）！', ['store manager', 'team manager']],
    ['musician', '音楽家', 'music（音楽）＋ -ian（専門家）', '演奏したり作曲したりするプロ音楽家！', ['a famous musician', 'great musician']],
    ['officer', '役人・警官', 'office（公的な任務）＋ -er（人）', 'police officer（警察官）で頻出！', ['police officer', 'a kind officer']],
    ['owner', '所有者', 'own（自分のものとして持つ）＋ -er（人）', 'shop owner（店主）／dog owner（飼い主）', ['shop owner', 'the owner of']],
    ['painter', '画家', 'paint（絵の具で描く）＋ -er（人）', '有名な画家（famous painter）の伝記長文で頻出！', ['a famous painter', 'great painter']],
    ['passenger', '乗客', 'pass（通り過ぎる・旅する）＋ -enger →電車や飛行機の乗客！', 'bus / train / airplane に乗っているお客さんは passenger', ['many passengers', 'train passenger']],
    ['pilot', 'パイロット', 'ギリシャ語 pedon（船の舵）→飛行機を操縦する人！', '将来の夢スピーチ（I want to be a pilot.）の定番職業！', ['become a pilot', 'airplane pilot']],
    ['president', '大統領・社長', 'pre-（前に）＋ side（座る）→会議の一番前に座るトップ！', '国の「大統領」、会社の「社長」、生徒会の「会長」まで全部 president！', ['school president', 'the president of']],
    ['princess', '王女', 'prince（王子）＋ -ess（女性）', '物語やディズニーでおなじみの「お姫様」', ['a kind princess', 'beautiful princess']],
    ['queen', '女王', '古英語 cwen（王妃・女王）', 'qu＝「クウ」の音！king and queen でセット記憶', ['the queen of', 'a wise queen']],
    ['reporter', 'レポーター', 'report（報告する）＋ -er（人）', 'テレビや新聞で現場から伝える人！TV reporter', ['TV reporter', 'news reporter']],
    ['scientist', '科学者', 'science（科学）＋ -ist（専門家）', '将来の夢（I want to be a scientist.）で超頻出！', ['a great scientist', 'become a scientist']],
    ['soldier', '兵士', 'ラテン語 solidus（給料の金貨をもらって戦う人）', '歴史物語や平和の話題で登場', ['a brave soldier', 'young soldier']],
    ['stranger', '見知らぬ人', 'strange（見慣れない）＋ -er（人）', 'Don\'t talk to strangers.（知らない人に話しかけちゃダメ）', ['a kind stranger', 'talk to a stranger']],
    ['tourist', '観光客', 'tour（ぐるっと回る旅）＋ -ist（人）', 'many tourists visit Kyoto（多くの観光客が京都を訪れる）は超頻出！', ['many tourists', 'foreign tourists']],
    ['visitor', '訪問者', 'visit（訪れる）＋ -or（人）', '博物館や学校を訪れるお客さん！語尾は -or（-er ではない）', ['many visitors', 'a visitor to']],
    ['writer', '作家', 'write（書く）＋ -r（人）', '本や物語を書く人！t は1つだけ（writer）', ['a famous writer', 'favorite writer']],

    // ===== 10. g4_adv_conj (18) =====
    ['after', '〜の後で', '古英語 aefter（後ろに続いて→時間のあとで）', '前置詞（after school）にも接続詞（after I get home）にもなる！', ['after school', 'after dinner']],
    ['against', '〜に反対して', 'コアイメージ：「向かい合ってグッと押し返す（対抗・反対・もたれかかる）」', 'play against 〜（〜と対戦する）はスポーツ記事の定番！', ['play against', 'against the wall']],
    ['ago', '〜前に', '古英語 agan（過ぎ去って）→「今から〜前に」', '超重要文法：two days ago を見たら必ず過去形！before とは使い分け', ['two days ago', 'three years ago']],
    ['along', '〜に沿って', 'a- ＋ long（長い線に沿ってずっと進む）', 'walk along the river（川沿いを歩く）は道案内・散歩の超定番！', ['along the river', 'walk along']],
    ['although', '〜だけれども', 'all（すっかり）＋ though（〜だけれども）→強い逆接！', 'although と but は同時に使えない（どちらか1つだけ）のが鉄則！', ['although it rained', 'although I was tired']],
    ['around', '〜の周りに', 'a- ＋ round（ぐるっと丸く囲んで）→「〜の周りに／およそ〜」', 'around the world（世界中で）／around seven（7時ごろ）', ['around the world', 'look around']],
    ['because', 'なぜなら', 'by（〜によって）＋ cause（原因）→理由をズバッと導く接続詞！', 'Why...? で聞かれたら必ず Because 〜! で答えるのが鉄板', ['because it is fun', 'because of rain']],
    ['before', '〜の前に', 'be- ＋ fore（前方に）→時間や順序が「〜より前に」', 'after の反対！前置詞（before dinner）も接続詞（before I sleep）もOK', ['before dinner', 'before school']],
    ['behind', '〜の後ろに', 'be- ＋ hind（背中側・後ろに）', 'in front of（〜の前に）の反対語！behind the school', ['behind the door', 'behind me']],
    ['below', '〜の下に', 'be- ＋ low（低い位置に）→基準ラインより下（気温・海面など）', 'above（〜の上に）の反対！below zero（氷点下）', ['below zero', 'look below']],
    ['beside', '〜のそばに', 'be- ＋ side（すぐ横・わきに）', 'next to とほぼ同じ「すぐ隣に」！besides（s付き＝その上）と区別！', ['sit beside me', 'beside the river']],
    ['easily', '簡単に', 'easy（簡単な）の y→i ＋ -ly →「楽々と・簡単に」', 'I can solve it easily.（簡単に解けるよ）', ['solve it easily', 'find it easily']],
    ['instead', '代わりに', 'in（〜の）＋ stead（場所）→別のものが入る「代わりに」', 'instead of 〜（〜の代わりに）は4級〜3級の超頻出熟語！', ['instead of', 'go instead']],
    ['maybe', 'たぶん', 'may（かもしれない）＋ be（である）がくっついて1語に！', '文頭にポンと置いて「たぶん〜だよ」と気軽に使える！', ['Maybe tomorrow.', 'maybe yes']],
    ['nearly', 'ほとんど', 'near（近くに）＋ -ly →ゴール目前＝「もう少しで・ほとんど」', 'almost と同じ仲間！nearly finished（もうすぐ終わり）', ['nearly ten', 'nearly finished']],
    ['outside', '外に', 'out（外）＋ side（側）→建物の外側で', 'inside（中）の反対！play outside（外で遊ぶ）', ['play outside', 'go outside']],
    ['perhaps', 'おそらく', 'per（〜によって）＋ hap（運・偶然）→「ひょっとすると・おそらく」', 'maybe より少し丁寧な「たぶん・おそらく」', ['Perhaps so.', 'perhaps tomorrow']],
    ['quickly', '素早く', 'quick（素早い）＋ -ly →「パッと素早く」', 'slowly（ゆっくり）の反対！run quickly / finish quickly', ['run quickly', 'come quickly']],

    // ===== 11. SCORE_PHRASES.e4 remaining 2 idioms =====
    ['more than', '〜より多くの', 'more（より多く）＋ than（〜と比べて）→「〜以上・〜より多く」', 'more than ten books（10冊より多くの本）は比較級の超定番表現！', ['more than ten', 'more than an hour']],
    ['better than', '〜より良い', 'good/well の比較級 better ＋ than（〜より）', 'I like dogs better than cats.（猫より犬のほうが好き）は4級鉄板文！', ['better than me', 'like A better than B']]
  ];

  function mergeIntoCoreLogic() {
    var CL = global.EIGO_FLOW_CORE_LOGIC;
    if (!CL || !Array.isArray(CL.WORD_EPISODES)) return;
    var existing = {};
    for (var i = 0; i < CL.WORD_EPISODES.length; i++) {
      existing[String(CL.WORD_EPISODES[i].w || '').toLowerCase()] = true;
    }
    for (var j = 0; j < G4_ROWS.length; j++) {
      var r = G4_ROWS[j];
      var key = String(r[0] || '').toLowerCase();
      if (!key || existing[key]) continue;
      existing[key] = true;
      CL.WORD_EPISODES.push({
        w: r[0],
        ja: r[1],
        root: r[2],
        memoryHook: r[3],
        collocations: r[4]
      });
    }
  }

  mergeIntoCoreLogic();
  global.EIGO_FLOW_WORD_EPISODES_G4 = { count: G4_ROWS.length, merge: mergeIntoCoreLogic };
})(typeof window !== 'undefined' ? window : globalThis);
