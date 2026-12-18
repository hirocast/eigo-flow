// Eigo Flow — Phase 115B: Grade 3 100% Stock-Method Word Episodes Pack B (163 entries)
// Covers EIKEN3_FULL_VOCAB: g3_society, g3_science, g3_health_daily, g3_travel_work, g3_idioms_adv + 5 G3 idioms
(function (global) {
  'use strict';

  var G3B_ROWS = [
    // ===== 6. g3_society (33) =====
    ['ability', '能力', 'able（できる）＋ -ity（こと）→何かをやり遂げる「能力」！', 'have the ability to 〜（〜する能力がある）', ['great ability', 'ability to speak']],
    ['accident', '事故', 'ac- ＋ cid（落ちる）→予期せずポッと降りかかる出来事・事故！', 'by accident（偶然に）／traffic accident（交通事故）', ['traffic accident', 'by accident']],
    ['advantage', '利点', 'advance（前へ進む）→一歩リードしている「強み・利点」！', 'disadvantage（欠点）の反対！英検3級ライティング賛否論の切り札！', ['a big advantage', 'take advantage of']],
    ['advertisement', '広告', 'ad-（〜へ）＋ vert（目を向けさせる）→みんなの注目を集める広告！', '口語では短く ad！advertisement in a newspaper', ['an advertisement', 'TV advertisement']],
    ['agreement', '合意', 'agree（賛成する）＋ -ment →お互いウンとうなずいた「合意・契約」！', 'reach an agreement（合意に達する）', ['in agreement', 'make an agreement']],
    ['aid', '援助', 'ラテン語 adjuvare（手を差し伸べて助ける）→緊急の助け・援助！', 'first aid（応急手当）はニュース・学校保健の定番表現！', ['first aid', 'financial aid']],
    ['ambition', '野心・大望', 'ambi-（あちこち）＋ it（歩き回る→昔ローマで選挙運動した！）→大きな夢・野心！', 'have a great ambition（大きな夢を持つ）', ['great ambition', 'achieve my ambition']],
    ['amount', '量', 'a- ＋ mount（山のように積み上がる）→数えられないものの「量」！', 'a large amount of water（大量の水）。number（数）と使い分け！', ['a large amount of', 'small amount']],
    ['ancestor', '祖先', 'ante-（前に）＋ cest（行く）→自分たちより前に生きていたご先祖様！', 'our ancestors（私たちの祖先）は歴史長文の定番', ['our ancestors', 'ancient ancestors']],
    ['anniversary', '記念日', 'anni（年）＋ vers（めぐる）→1年ごとに巡ってくる大切な記念日！', 'wedding anniversary（結婚記念日）／50th anniversary', ['wedding anniversary', 'tenth anniversary']],
    ['area', '地域', 'ラテン語 area（平らに開けた場所・エリア）', 'in this area（この地域で）／quiet area', ['in this area', 'local area']],
    ['army', '軍隊', 'arm（武器・腕）＋ -y →武装して国を守る軍隊！', 'join the army（入隊する）。歴史物語で登場', ['join the army', 'in the army']],
    ['article', '記事', 'ラテン語 articulus（関節・小さな節→新聞の1本の記事！）', 'read an article（記事を読む）は3級長文・Eメールで頻出！', ['newspaper article', 'read an article']],
    ['audience', '観客', 'audi（聞く）＋ -ence →耳を傾けて聴いている観客・聴衆！', 'audio（オーディオ）と同じ audi（聞く）仲間！', ['a large audience', 'in front of an audience']],
    ['background', '背景', 'back（後ろ）＋ ground（地面・下地）→絵の背景や人の生い立ち！', 'cultural background（文化的背景）／background music（BGM）', ['cultural background', 'in the background']],
    ['balance', 'バランス', 'bi-（2つ）＋ lanx（天秤の皿）→左右2つの皿がピタッと釣り合う！', 'keep a good balance（良いバランスを保つ）は健康・勉強英作文に便利！', ['keep a balance', 'work-life balance']],
    ['behavior', '振る舞い', 'behave（振る舞う）＋ -ior →人や動物の「行動・行儀」！', 'good behavior（良い行儀）／animal behavior（動物の行動）', ['good behavior', 'animal behavior']],
    ['benefit', '利益', 'bene（良い）＋ fit（作る）→良いことをもたらす「メリット・恩恵」！', '英検3級ライティングで「良い点」を言う最強ワード！', ['a great benefit', 'health benefits']],
    ['bill', '請求書・紙幣', 'ラテン語 bulla（印を押した公文書→お会計・お札・法案！）', 'a ten-dollar bill（10ドル札）／pay the bill（お会計を払う）', ['pay the bill', 'a dollar bill']],
    ['border', '国境', 'フランス語 bord（ふち・境界線）→国と国の境目！', 'cross the border（国境を越える）', ['cross the border', 'across the border']],
    ['business', 'ビジネス', 'busy（忙しい）＋ -ness →忙しく働く「仕事・商売」！', 'on business（出張・仕事で）は旅行リスニングの超頻出！', ['on business', 'business trip']],
    ['campaign', '運動・キャンペーン', 'ラテン語 campus（広い野原）→みんなで広げる運動・キャンペーン！', 'an environmental campaign（環境保護キャンペーン）', ['a big campaign', 'clean-up campaign']],
    ['capital', '首都', 'ラテン語 caput（頭・トップ）→国の頭＝「首都」・文字の頭＝「大文字」！', 'Tokyo is the capital of Japan. / capital letter（大文字）', ['the capital of', 'capital city']],
    ['career', '経歴', 'ラテン語 carrus（戦車の走る道）→人生で歩む「仕事の道・キャリア」！', 'a career as a teacher（教師としての経歴）', ['future career', 'teaching career']],
    ['case', '場合・事件', 'ラテン語 casus（落ちる→起きたこと＝場合・事件／入れる箱＝ケース！）', 'in that case（その場合は）／in case of rain（雨の場合に備えて）', ['in that case', 'in case']],
    ['cause', '原因', 'ラテン語 causa（引き起こす元）→名詞「原因」＆動詞「引き起こす」！', 'the cause of the fire（火事の原因）／cause a problem', ['the cause of', 'cause a problem']],
    ['century', '世紀', 'ラテン語 centum（100）→100年＝1世紀！percent（100あたり）と親戚', 'in the 21st century（21世紀に）は3級長文の定番表現！', ['the 21st century', 'a century ago']],
    ['ceremony', '式典', 'ラテン語 caerimonia（神聖な儀式）→入学式・卒業式などの式典！', 'opening ceremony（開会式）／graduation ceremony（卒業式）', ['opening ceremony', 'tea ceremony']],
    ['character', '性格・登場人物', 'ギリシャ語 kharakter（刻まれた印→その人らしさ＝性格・キャラ・文字！）', 'main character（主人公）／Chinese character（漢字）', ['main character', 'kind character']],
    ['charity', '慈善', 'ラテン語 caritas（惜しみない愛）→困っている人を助けるチャリティー！', 'charity event / give money to charity', ['charity event', 'for charity']],
    ['choice', '選択', 'choose（選ぶ）の名詞形！', 'make a good choice（良い選択をする）／have no choice（仕方ない）', ['a good choice', 'make a choice']],
    ['citizen', '市民', 'city（都市）＋ -zen →その町や国に暮らす「市民・国民」！', 'local citizens（地元の市民）', ['local citizens', 'good citizen']],
    ['collection', 'コレクション', 'collect（集める）＋ -ion →集めた宝物・収集品！', 'stamp collection / art collection', ['a big collection', 'art collection']],

    // ===== 7. g3_science (35) =====
    ['access', 'アクセス', 'ac-（〜へ）＋ cess（行く）→情報や場所へ近づく権利・アクセス！', 'access to the Internet（ネットへの接続）は3級IT長文の頻出！', ['access to', 'easy access']],
    ['atmosphere', '大気・雰囲気', 'atmos（蒸気）＋ sphere（球）→地球を包む「大気」＆場を包む「雰囲気」！', 'friendly atmosphere（和やかな雰囲気）', ['a nice atmosphere', 'earth\'s atmosphere']],
    ['battery', '電池', 'フランス語 batterie（電気を蓄えて一斉に放つ装置→電池！）', 'my phone battery is low（スマホの充電が少ない）', ['low battery', 'change the battery']],
    ['biology', '生物学', 'bio（生命）＋ logy（学問）→生き物の学問＝生物学！', 'biology class（生物の授業）', ['study biology', 'biology teacher']],
    ['carbon', '炭素', 'ラテン語 carbo（炭）→炭の成分＝炭素！', 'carbon dioxide（二酸化炭素＝CO2）は環境長文の超重要語！', ['carbon dioxide', 'reduce carbon']],
    ['cell', '細胞・電池', 'ラテン語 cella（小さな小部屋）→生物の「細胞」・スマホの「セル（基地局）」！', 'cell phone（携帯電話）／living cells（生きた細胞）', ['cell phone', 'brain cells']],
    ['chemical', '化学の・化学物質', 'alchemy（錬金術）が語源→化学の・化学物質！', 'harmful chemicals（有害な化学物質）', ['chemical reaction', 'harmful chemicals']],
    ['code', 'コード・暗号', 'ラテン語 codex（ルールを記した法典）→規則・暗号・プログラムコード！', 'QR code / dress code（服装規定）', ['QR code', 'secret code']],
    ['communication', 'コミュニケーション', 'communicate（伝え合う）＋ -ion →心と情報をやり取りすること！', 'communication skills（コミュニケーション力）は3級英作文の鉄板！', ['communication skills', 'good communication']],
    ['condition', '状態・条件', 'con-（一緒に）＋ dit（決める）→今の「調子・状態」と約束の「条件」！', 'in good condition（状態が良い）／weather conditions', ['in good condition', 'weather condition']],
    ['data', 'データ', 'ラテン語 datum（与えられた事実）の複数形→分析するデータ！', 'collect data（データを集める）', ['collect data', 'new data']],
    ['device', '装置', 'devise（工夫して作る）の名詞→スマホや機械などの「機器・デバイス」！', 'electronic device（電子機器）／smart device', ['electronic device', 'useful device']],
    ['digital', 'デジタルの', 'ラテン語 digitus（指→指で1,2,3と数えることからデジタルに！）', 'digital camera / digital clock', ['digital camera', 'digital world']],
    ['discovery', '発見', 'dis-（覆いを取る）＋ cover（覆う）＋ -y →隠れていた真実を見つけること！', 'make a great discovery（大発見をする）', ['a great discovery', 'make a discovery']],
    ['disease', '病気', 'dis-（ない）＋ ease（安らぎ）→体が安らげない重い「病気・疾患」！', 'heart disease（心臓病）。cold より専門的な「病気」', ['serious disease', 'prevent disease']],
    ['distance', '距離', 'dis-（離れて）＋ stance（立つ）→2つの地点がどれくらい離れているか＝距離！', 'long distance（長距離）／walking distance（歩いて行ける距離）', ['long distance', 'walking distance']],
    ['dust', 'ほこり', '古英語 dust（宙に舞う細かいちり・ほこり）', 'dusty（ほこりっぽい）の親！full of dust', ['be full of dust', 'clean the dust']],
    ['ecology', '生態学', 'eco（自然の家）＋ logy（学問）→生き物と環境のつながりを学ぶ学問！', 'eco-friendly（環境に優しい）の eco はここから！', ['study ecology', 'ecology club']],
    ['economy', '経済', 'eco（家）＋ nomy（管理ルール）→家計から国の「経済」へ！', 'local economy（地域経済）／global economy', ['local economy', 'strong economy']],
    ['effect', '効果・影響', 'ef-（外へ）＋ fect（作る）→行動のあとに出てくる「効果・影響」！', 'have a good effect on 〜（〜に良い影響を与える）は3級頻出！', ['good effect', 'side effect']],
    ['electricity', '電気', 'electric（電気の）＋ -ity →暮らしを動かす「電気・電力」！', 'save electricity（節電する）は環境英作文の超定番！', ['save electricity', 'use electricity']],
    ['element', '要素', 'ラテン語 elementum（物事を形づくる基本パーツ・元素）', 'elementary school（基本を学ぶ小学校）と兄弟語！', ['key element', 'important element']],
    ['emission', '排出', 'e-（外へ）＋ mission（送り出す）→排気ガスなどを外へ出すこと！', 'carbon emissions（二酸化炭素の排出）', ['gas emissions', 'reduce emissions']],
    ['engine', 'エンジン', 'ラテン語 ingenium（生まれつきの知恵・精巧な仕掛け）→動力を生むエンジン！', 'car engine / search engine（検索エンジン）', ['car engine', 'search engine']],
    ['equipment', '設備', 'equip（装備する）＋ -ment →スポーツや実験に必要な道具・設備一式！', 'furniture と同じく数えない名詞（sports equipment）！', ['sports equipment', 'new equipment']],
    ['experiment', '実験', 'ex-（外へ）＋ peri（試す）→実際に試してみる「実験」！experience と親戚', 'do an experiment（実験をする）は動詞 do とセット！', ['do an experiment', 'science experiment']],
    ['expert', '専門家', 'ex-（完全に）＋ pert（経験豊かな）→その道のプロ・専門家！', 'an expert in 〜（〜の専門家）', ['an expert in', 'ask an expert']],
    ['fact', '事実', 'ラテン語 factum（実際に行われたこと）→疑いのない「事実」！', 'in fact（実は・実際は）は3級長文の超頻出つなぎ表現！', ['in fact', 'a true fact']],
    ['feature', '特徴', 'ラテン語 factura（作り・顔立ち）→目立つ「特徴・特集」！', 'main feature（主な特徴）／special feature', ['main feature', 'special feature']],
    ['fuel', '燃料', 'ラテン語 focus（炉の火）→車や飛行機を動かす「燃料」！', 'save fuel（燃料を節約する）／fossil fuel（化石燃料）', ['save fuel', 'clean fuel']],
    ['function', '機能', 'ラテン語 fungi（役割を果たす）→機械や体の「働き・機能」！', 'useful function（便利な機能）', ['useful function', 'main function']],
    ['garbage', 'ゴミ', '古フランス語（料理のくず→家庭の生ゴミ・ゴミ全般！）', 'take out the garbage（ゴミを出す）は米英語の超定番！', ['take out the garbage', 'garbage can']],
    ['gas', '気体・ガス', 'ギリシャ語 chaos（形のない混沌）から科学者が命名！', '米英語では「ガソリン（gas station＝ガソリンスタンド）」の意味も！', ['gas station', 'natural gas']],
    ['generation', '世代', 'gene（生み出す）＋ -ation →同じ時代に生まれた「世代」！', 'younger generation（若い世代）／next generation（次世代）', ['next generation', 'younger generation']],
    ['gravity', '重力', 'ラテン語 gravis（重い）→地球がモノをグッと下に引く「重力」！', 'Newton discovered gravity! で科学長文に頻出', ['zero gravity', 'pull of gravity']],

    // ===== 8. g3_health_daily (33) =====
    ['ache', '痛み', '古英語 acan（ズキズキうずく痛み）', 'headache（頭痛）／stomachache（腹痛）／toothache（歯痛）の共通パーツ！', ['headache', 'stomach ache']],
    ['adult', '大人', 'ad- ＋ ult（育ちきった）→成長し終えた「大人」！', 'children and adults（子どもも大人も）。an adult', ['for adults', 'become an adult']],
    ['affair', '出来事・用事', 'フランス語 a faire（なすべきこと）→世の中の出来事・問題・用事', 'world affairs（国際情勢）／current affairs（時事問題）', ['world affairs', 'personal affair']],
    ['age', '年齢・時代', 'ラテン語 aetas（人生の長さ→年齢・時代）', 'at the age of ten（10歳の時に）は伝記長文の超頻出！', ['at the age of', 'same age']],
    ['aim', '目的', 'ラテン語 aestimare（狙いを定める）→ゴールに向けた「目的・狙う」！', 'the aim of this project（この企画の目的）', ['main aim', 'aim high']],
    ['anger', '怒り', 'angry（怒った）の名詞形！胸がギュッと締めつけられる怒り', 'control my anger（怒りを抑える）', ['feel anger', 'in anger']],
    ['apology', '謝罪', 'apologize（謝る）の名詞形→「ごめんなさい」の正式なお詫び！', 'make an apology（謝罪する）', ['an apology', 'make an apology']],
    ['appetite', '食欲', 'ap-（〜へ）＋ pet（求める）→おいしい食べ物を求める「食欲」！', 'have a good appetite（食欲がある）／lose my appetite', ['good appetite', 'lose my appetite']],
    ['appointment', '予約', 'appoint（日時を決める）＋ -ment →医者や人との「面会予約」！', '病院・歯医者・会議の予約は appointment（レストランは reservation）！', ['make an appointment', 'doctor\'s appointment']],
    ['attitude', '態度', 'ラテン語 aptitudo（構え・心の向き）→物事への「態度・姿勢」！', 'a positive attitude（前向きな姿勢）は3級英作文にも使える！', ['positive attitude', 'good attitude']],
    ['award', '賞', '審査員が見極めて贈る公式な「賞・アワード」！', 'win an award（賞を受賞する）', ['win an award', 'music award']],
    ['beauty', '美しさ', 'beautiful（美しい）の名詞形！', 'natural beauty（自然の美しさ）は旅行・環境長文の定番', ['natural beauty', 'the beauty of']],
    ['belief', '信念', 'believe（信じる）の名詞形（v→f に変化！）', 'strong belief（強い信念）。believe とペアで暗記！', ['strong belief', 'common belief']],
    ['birth', '誕生', 'bear（生む）の名詞形→この世に生まれること！', 'birthday（誕生日）の土台！date of birth（生年月日）', ['date of birth', 'give birth to']],
    ['blood', '血', '古英語 blod（体を巡る赤い血）', 'oo を短い「ア」で読む（「ブラッド」）！blood type（血液型）', ['blood type', 'red blood']],
    ['brain', '脳', '古英語 braegen（頭の中で考える脳みそ）', 'use your brain（頭を使う）／human brain（人間の脳）', ['human brain', 'use your brain']],
    ['breath', '息', '古英語 braeth（吸って吐く息）', 'take a deep breath（深呼吸する）！動詞は breathe（e が付く）', ['take a deep breath', 'out of breath']],
    ['budget', '予算', '古フランス語 bougette（お金を入れる革袋→使えるお金の枠＝予算！）', 'travel budget（旅行予算）／on a tight budget', ['travel budget', 'small budget']],
    ['cancer', 'がん', 'ラテン語 cancer（カニ→広がり方がカニの足に似ていたことから命名）', '医療・健康ニュースの長文で登場する重要語', ['fight cancer', 'cancer research']],
    ['care', '世話・注意', '古英語 caru（心を配って大切に思うこと）', 'take care of 〜（〜の世話をする）は英検3級の最重要熟語！', ['take care of', 'Take care!']],
    ['checkup', '健康診断', 'check（調べる）＋ up（すみずみまで）→体の総点検＝健康診断！', 'medical checkup（健康診断）', ['medical checkup', 'annual checkup']],
    ['childhood', '子ども時代', 'child（子ども）＋ -hood（〜の時期・状態）→幼少期！', 'in my childhood（子どものころに）はスピーキング＆長文で定番！', ['in my childhood', 'childhood friend']],
    ['comfort', '快適さ', 'com-（すっかり）＋ fort（強く元気づける）→ホッとする心地よさ・慰め！', 'comfortable（快適な）の名詞形！in comfort', ['in comfort', 'feel comfort']],
    ['comment', 'コメント', 'com- ＋ ment（心・思考）→見て思った感想・コメント！', 'leave a comment（コメントを残す）／no comment', ['leave a comment', 'nice comment']],
    ['company', '会社・仲間', 'com-（一緒に）＋ pan（パンを食べる！）→一緒にパンを食べる仲間→会社！', '語源が「パンを分け合う仲間」と知ると一生忘れない！', ['work for a company', 'good company']],
    ['competition', '競争', 'compete（競う）＋ -ition →スポーツやビジネスの「大会・競争」！', 'enter a competition（大会に出場する）', ['speech competition', 'win a competition']],
    ['complaint', '苦情', 'complain（文句を言う）＋ -t →お店などへの「苦情・不満」！', 'make a complaint（苦情を言う）', ['make a complaint', 'no complaints']],
    ['concern', '関心・心配', 'con-（一緒に）＋ cern（ふるい分ける）→頭から離れない「関心事・心配」！', 'environmental concerns（環境への懸念）', ['main concern', 'show concern']],
    ['conclusion', '結論', 'con-（完全に）＋ clude（閉じる）→議論をビシッと締める「結論」！', 'in conclusion（結論として）は英作文の締めにカッコいい！', ['in conclusion', 'reach a conclusion']],
    ['confidence', '自信', 'confident（自信がある）の名詞形！', 'have confidence in 〜（〜に自信を持つ）', ['have confidence', 'build confidence']],
    ['connection', 'つながり', 'connect（つなぐ）＋ -ion →人と人のつながり・電車の乗り継ぎ・ネット接続！', 'Wi-Fi connection / strong connection', ['strong connection', 'internet connection']],
    ['contact', '連絡', 'con-（一緒に）＋ tact（触れる）→連絡を取り合う・接触する！', 'keep in contact with 〜（〜と連絡を取り合う）', ['contact me', 'keep in contact']],
    ['courage', '勇気', 'ラテン語 cor（心臓・ハート）＋ -age →ハートから湧き上がる「勇気」！', 'encourage（勇気づける）の核！have the courage to 〜', ['have courage', 'take courage']],

    // ===== 9. g3_travel_work (33) =====
    ['accommodation', '宿泊施設', 'ac- ＋ commod（ぴったり合わせる）→旅行者を受け入れるホテルや宿！', 'c も m も2つずつ！hotel / inn をまとめた旅行英語の定番', ['book accommodation', 'cheap accommodation']],
    ['account', '口座・説明', 'ac- ＋ count（数える）→お金を数える「銀行口座」＆筋道立てた「説明」！', 'bank account（銀行口座）／SNS account', ['bank account', 'my account']],
    ['admission', '入場・入学', 'admit（中へ入れる）の名詞形！→入場料・入学許可！', 'free admission（入場無料）は3級掲示板・ポスター問題の超頻出！', ['free admission', 'admission fee']],
    ['agency', '代理店', 'agent（代行する人）＋ -cy →手続きを代わりにしてくれる会社・代理店！', 'travel agency（旅行代理店）は旅行会話の鉄板！', ['travel agency', 'news agency']],
    ['airline', '航空会社', 'air（空）＋ line（路線）→空の路線を飛ばす航空会社！', 'airline ticket（航空券）', ['airline ticket', 'Japanese airline']],
    ['aisle', '通路', 'ラテン語 ala（翼→建物の左右の通路）', '超難関スペル：s は発音しない（「アイル」）！aisle seat（通路側の席）', ['aisle seat', 'down the aisle']],
    ['announcement', '案内・発表', 'announce（発表する）＋ -ment →駅・空港の放送案内や公式発表！', 'make an announcement（発表する・アナウンスする）', ['make an announcement', 'important announcement']],
    ['application', '申し込み', 'apply（申し込む）＋ -ation →願書・申込書・スマホの「アプリ」！', 'application form（申込書）は3級Eメール＆掲示板の頻出語！', ['application form', 'send an application']],
    ['arrival', '到着', 'arrive（到着する）＋ -al →空港・駅への「到着」！', 'departure（出発）⇔ arrival（到着）は空港ボードの鉄板ペア！', ['arrival time', 'on arrival']],
    ['assistant', '助手', 'assist（そばに立って助ける）＋ -ant →お手伝いする「助手・店員」！', 'shop assistant（店員）／teaching assistant', ['shop assistant', 'my assistant']],
    ['baggage', '手荷物', 'bag（かばん）＋ -age →旅行のかばん一式（数えない名詞）！', 'luggage と同じ「手荷物」！baggage claim（手荷物受取所）', ['check baggage', 'heavy baggage']],
    ['boarding', '搭乗', 'board（船や飛行機の板に乗り込む）＋ -ing →飛行機に乗ること！', 'boarding pass（搭乗券）／boarding gate（搭乗口）', ['boarding pass', 'boarding time']],
    ['brochure', 'パンフレット', 'フランス語 brocher（糸で綴じた小冊子）→旅行・観光パンフレット！', 'travel brochure（旅行パンフ）。発音は「ブロシュア」', ['travel brochure', 'free brochure']],
    ['cabin', '客室', 'ラテン語 capanna（小さな小屋）→飛行機の客室・山小屋！', 'cabin attendant（客室乗務員）／wooden cabin（ログハウス）', ['airplane cabin', 'in the cabin']],
    ['cancel', 'キャンセルする', 'ラテン語 cancellare（格子状に×印を引いて取り消す！）', 'cancel a flight / cancel a reservation（予約を取り消す）', ['cancel a trip', 'cancel the plan']],
    ['cash', '現金', 'イタリア語 cassa（お金を入れる箱→今すぐ払える現金！）', 'pay in cash（現金で払う）⇔ pay by credit card！', ['pay in cash', 'cash only']],
    ['channel', 'チャンネル', 'canal（水路・運河）の兄弟→テレビのチャンネル・情報の通り道！', 'change the channel（チャンネルを変える）／YouTube channel', ['change the channel', 'TV channel']],
    ['colleague', '同僚', 'col-（一緒に）＋ league（選ばれた仲間）→職場で一緒に働く同僚！', '学校の classmate、職場の colleague！', ['my colleague', 'work with colleagues']],
    ['commercial', 'CM・商業の', 'commerce（商売）＋ -ial →商品を売るための「テレビCM・商業の」！', 'TV commercial（テレビCM）', ['TV commercial', 'commercial break']],
    ['commute', '通勤する', 'com- ＋ mute（毎日行き来して交換する）→家と会社・学校を往復する！', 'commute to work by train（電車で通勤する）', ['commute to work', 'daily commute']],
    ['conference', '会議', 'con-（一緒に）＋ fer（意見を持ち寄る）→大きな「会議・学会」！', 'meeting より規模が大きい公式の会議！international conference', ['attend a conference', 'press conference']],
    ['confirm', '確認する', 'con-（しっかり）＋ firm（固める）→予約や予定を「間違いなく確認する」！', 'confirm a reservation（予約を確認する）は旅行Eメールの定番！', ['confirm a booking', 'please confirm']],
    ['contract', '契約', 'con-（一緒に）＋ tract（引っ張り合う）→双方がサインして結ぶ「契約」！', 'sign a contract（契約書にサインする）', ['sign a contract', 'a new contract']],
    ['crew', '乗組員', '飛行機や船・撮影現場で一緒に働く「チーム・乗組員」！', 'flight crew（飛行機の乗組員）／camera crew', ['flight crew', 'crew member']],
    ['currency', '通貨', 'current（今ぐるぐる流れている）→その国で流通しているお金＝通貨！', 'foreign currency（外国通貨）／local currency', ['foreign currency', 'local currency']],
    ['deadline', '締切', 'dead（越えたらアウト）＋ line（境界線）→絶対に守るべき「締切」！', 'meet the deadline（締切に間に合わせる）', ['meet the deadline', 'next Friday deadline']],
    ['delay', '遅れ', 'de- ＋ lay（あとに置く）→電車・飛行機の「遅延・遅らせる」！', 'without delay（遅れずに）／flight delay（飛行機の遅れ）', ['flight delay', 'sorry for the delay']],
    ['departure', '出発', 'depart（離れて出発する）＋ -ure →空港・駅からの「出発」！', 'departure time（出発時刻）⇔ arrival time（到着時刻）', ['departure time', 'departure gate']],
    ['destination', '目的地', 'destine（運命づける・行き先を決める）＋ -ation →旅の最終ゴール！', 'popular destination（人気の旅行先）は3級長文の定番！', ['popular destination', 'final destination']],
    ['discount', '割引', 'dis-（引く）＋ count（値段を数える）→元の値段から差し引く「割引」！', 'student discount（学割）／20% discount（2割引）', ['student discount', 'get a discount']],
    ['document', '書類', 'ラテン語 docere（教える・証明する）→事実を記した「公的書類・ファイル」！', 'important document（重要な書類）', ['important document', 'save the document']],
    ['duty', '義務・関税', 'due（払うべき・なすべきこと）＋ -ty →果たすべき「義務・当番・関税」！', 'duty-free shop（空港の免税店）でおなじみ！', ['duty-free shop', 'do my duty']],
    ['edition', '版', 'edit（編集して世に出す）＋ -ion →本や新聞の「〜版」！', 'special edition（特別版）／first edition（初版）', ['special edition', 'new edition']],

    // ===== 10. g3_idioms_adv (24) =====
    ['altogether', '完全に', 'all（すべて）＋ together（一緒に）→「全部ひっくるめて・完全に」！', 'How much is it altogether?（全部でいくらですか？）', ['altogether different', 'cost altogether']],
    ['anyway', 'とにかく', 'any（どの）＋ way（道でも）→「とにかく・それはそうと」！', '話題を変えたり、話をまとめたりする会話の万能つなぎ語！', ['Anyway, let\'s go.', 'thanks anyway']],
    ['approximately', 'おおよそ', 'ap-（〜へ）＋ proxim（最も近い）＋ -ly →「だいたい・約〜」！', 'about のフォーマル版！approximately 30 minutes', ['approximately ten', 'approximately an hour']],
    ['automatically', '自動的に', 'auto（自分で）＋ mat（動く）＋ -ally →手を触れずに「自動で」！', 'The door opens automatically.（ドアが自動で開く）', ['open automatically', 'save automatically']],
    ['barely', 'かろうじて', 'bare（むき出し・ギリギリ）＋ -ly →「やっとのことで・ほとんど〜ない」！', '否定のニュアンスあり！I could barely hear him.', ['barely enough', 'barely make it']],
    ['basically', '基本的に', 'basic（基本の）＋ -ally →「基本的には・要するに」！', 'Basically, I agree with you.（基本的には賛成です）', ['basically yes', 'basically true']],
    ['certainly', '確かに', 'certain（確かな）＋ -ly →「確かに！もちろんです！」', '頼まれごとへの丁寧な OK 返事「Certainly!（かしこまりました）」は3級頻出！', ['Certainly!', 'certainly true']],
    ['clearly', '明らかに', 'clear（はっきりした）＋ -ly →「はっきりと・明らかに」！', 'speak clearly（はっきり話す）', ['speak clearly', 'see clearly']],
    ['completely', '完全に', 'complete（完全な）＋ -ly →100%残らず「すっかり・完全に」！', 'I completely forgot!（すっかり忘れてた！）', ['completely forgot', 'completely different']],
    ['constantly', '絶えず', 'con-（ずっと）＋ stant（立ち続ける）＋ -ly →途切れなく「常に・絶えず」！', 'change constantly（絶えず変化する）', ['constantly changing', 'work constantly']],
    ['definitely', '絶対に', 'define（ハッキリ境界を引く）＋ -ly →迷いゼロで「絶対に・間違いなく」！', 'I will definitely go!（絶対行くよ！）', ['definitely yes', 'definitely go']],
    ['directly', '直接に', 'direct（直接の）＋ -ly →間をはさまず「直接・まっすぐ」！', 'go directly home（まっすぐ帰宅する）', ['go directly', 'talk directly']],
    ['effectively', '効果的に', 'effective（効果的な）＋ -ly →ムダなくバッチリ「効果的に」！', 'use time effectively（時間を効果的に使う）', ['use effectively', 'work effectively']],
    ['elsewhere', '他の場所で', 'else（ほかに）＋ where（場所）→「どこかほかの場所で」！', 'look elsewhere（ほかの場所を探す）', ['go elsewhere', 'live elsewhere']],
    ['eventually', '最終的に', 'event（結果）＋ -ually →長い道のりのすえに「ついに・最終的に」！', 'finally の仲間！Eventually, he succeeded.', ['eventually win', 'eventually succeed']],
    ['exactly', '正確に', 'exact（正確な）＋ -ly →「まさにその通り！ぴったり正確に！」', '会話の相づち Exactly!（その通り！）はリスニング頻出！', ['Exactly!', 'exactly at seven']],
    ['extremely', '極めて', 'extreme（一番端っこ・極端な）＋ -ly →very を超える「めちゃくちゃ・極めて」！', 'extremely hot（猛烈に暑い）', ['extremely hot', 'extremely important']],
    ['fairly', 'かなり', 'fair（ほどよく・公平に）＋ -ly →「けっこう・かなり／公平に」！', 'fairly easy（かなり簡単だ）', ['fairly easy', 'play fairly']],
    ['fortunately', '幸運にも', 'fortune（幸運）＋ -ately →「ラッキーなことに・幸いにも」！', '反対は unfortunately（残念ながら）！長文の展開サイン！', ['Fortunately, it stopped.', 'fortunately safe']],
    ['frequently', '頻繁に', 'frequent（たびたびの）＋ -ly →often のフォーマル版「しょっちゅう・頻繁に」！', 'visit frequently（頻繁に訪れる）', ['visit frequently', 'happen frequently']],
    ['generally', '一般的に', 'general（一般的な）＋ -ly →「ふつうは・一般的に」！', 'generally speaking（一般的に言って）', ['generally speaking', 'generally true']],
    ['gradually', '徐々に', 'grade（階段の1段）＋ -ually →階段を1段ずつ上るように「だんだん・徐々に」！', 'suddenly（突然）の反対！gradually improve（少しずつ上達する）', ['gradually improve', 'gradually change']],
    ['hardly', 'ほとんど〜ない', '超重要トラップ：hard（一生懸命）とは別物！「ほとんど〜ない」という否定語！', 'not がなくても否定文になる！I can hardly hear you.（ほとんど聞こえない）', ['hardly ever', 'can hardly wait']],
    ['immediately', '直ちに', 'im-（ない）＋ medi（間）＋ -ately →間を置かず「すぐに・直ちに」！', 'right away のフォーマル版！call me immediately', ['leave immediately', 'call immediately']],

    // ===== 11. Grade 3 remaining 5 essential idioms/grammar words =====
    ['since', '〜以来・〜なので', 'コアイメージ：「過去の1点から今までずーっとつながる線！」→現在完了形の絶対サイン！', 'since 2023（2023年からずっと）。for（期間）⇔ since（起点）は3級最頻出！', ['since 2023', 'since last year']],
    ['built', '建てた・建てられた', 'build（建てる）の過去形・過去分詞形（d→t に変化！）', 'This temple was built 500 years ago.（受動態 be＋built）は3級鉄板文！', ['was built in', 'built a house']],
    ['as soon as', '〜するとすぐに', 'as（同じくらい）＋ soon（すぐ）＋ as →2つの出来事がタイムラグゼロで連続！', 'as soon as I got home（帰宅してすぐ）は3級長文＆英作文の切り札！', ['as soon as possible', 'as soon as I got home']],
    ['even though', 'たとえ〜でも', 'even（〜でさえ）＋ though（〜だけれども）→although より強い逆接！', '後ろに「主語＋動詞」の文が続く（but は一緒に使わない！）', ['even though it rained', 'even though I was busy']],
    ['more and more', 'ますます多くの', '「比較級 and 比較級」＝どんどん増えていく右肩上がりのイメージ！', 'more and more people（ますます多くの人々）は3級長文＆英作文の超定番！', ['more and more people', 'more and more popular']]
  ];

  function mergeIntoCoreLogic() {
    var CL = global.EIGO_FLOW_CORE_LOGIC;
    if (!CL || !Array.isArray(CL.WORD_EPISODES)) return;
    var existing = {};
    for (var i = 0; i < CL.WORD_EPISODES.length; i++) {
      existing[String(CL.WORD_EPISODES[i].w || '').toLowerCase()] = true;
    }
    for (var j = 0; j < G3B_ROWS.length; j++) {
      var r = G3B_ROWS[j];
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
  global.EIGO_FLOW_WORD_EPISODES_G3B = { count: G3B_ROWS.length, merge: mergeIntoCoreLogic };
})(typeof window !== 'undefined' ? window : globalThis);
