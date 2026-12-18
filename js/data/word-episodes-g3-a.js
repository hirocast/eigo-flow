// Eigo Flow — Phase 115A: Grade 3 100% Stock-Method Word Episodes Pack A (134 words)
// Covers EIKEN3_FULL_VOCAB: g3_verbs1, g3_verbs2, g3_verbs3, g3_adj, g3_adj2
(function (global) {
  'use strict';

  var G3A_ROWS = [
    // ===== 1. g3_verbs1 (25) =====
    ['accept', '受け入れる', 'ac-（〜へ）＋ cept（取る）→自分の手元へしっかり受け取る！', 'except（〜を除いて）と混同注意！ac-＝「〜の方へ受け入れる」', ['accept an offer', 'accept the gift']],
    ['achieve', '達成する', 'a-（〜へ）＋ chief（頂上・頭）→ゴール頂上にたどり着く！', 'achieve my goal（目標を達成する）は英検3級長文＆英作文の切り札！', ['achieve a goal', 'achieve success']],
    ['admire', '感心する', 'ad-（〜へ）＋ mire（驚いて見る）→うっとり尊敬・感心する！', 'mirror（鏡）と同じ mir（見る）が語源！admire her courage', ['admire her work', 'admire the view']],
    ['admit', '認める', 'ad-（〜へ）＋ mit（送る）→中へ入れる→事実・ミスを認める！', 'admission（入場・入学）の親！admit my mistake', ['admit a mistake', 'admit that']],
    ['advise', '助言する', 'ad-（〜へ）＋ vise（見る）→先を見通してアドバイスする！', '超重要スペル区別：動詞は advise（s）、名詞は advice（c）！', ['advise him to go', 'advise students']],
    ['allow', '許可する', 'ad-（〜へ）＋ laud（ほめる・認める）→やっていいよと許可する', 'allow ＋人＋ to 動詞（人に〜するのを許す）が3級頻出！', ['allow me to go', 'not allowed here']],
    ['announce', '発表する', 'an-（〜へ）＋ nounce（知らせる）→みんなに公式発表する！', 'announcer（アナウンサー）の親動詞！announce the winner', ['announce the news', 'announce a plan']],
    ['appear', '現れる', 'ap-（〜へ）＋ pear（見える）→目の前にパッと姿を現す！', '反対語は disappear（消える）！appear on TV（テレビに出る）', ['appear on TV', 'appear suddenly']],
    ['appreciate', '感謝する', 'ap-（〜へ）＋ preci（価値）→相手の価値を心から認めて感謝する！', 'Thank you より大人っぽい感謝！I really appreciate your help.', ['appreciate your help', 'appreciate it']],
    ['argue', '議論する', 'ラテン語 arguere（はっきり白黒つけようと主張し合う）', 'argue with 〜（〜と口論・議論する）。discuss は穏やか、argue は熱く対立！', ['argue with him', 'argue about money']],
    ['arrange', '手配する', 'ar- ＋ range（列に並べる）→きちんと段取り・手配を整える！', 'arrange a meeting（会議を手配する）／flower arrangement', ['arrange a meeting', 'arrange a trip']],
    ['attend', '出席する', 'at-（〜へ）＋ tend（心を伸ばす）→その場に足を運んで出席する！', 'attend a meeting / attend school（前置詞 to は不要！）', ['attend a meeting', 'attend school']],
    ['avoid', '避ける', 'a-（外へ）＋ void（空にする）→関わらずにスッと避ける！', '超重要文法：後ろに動詞が来るときは必ず -ing（avoid eating）！', ['avoid mistakes', 'avoid traffic']],
    ['behave', '振る舞う', 'be- ＋ have（自分自身をどう持つか）→行儀よく振る舞う！', 'behave well（行儀よくする）。behavior（振る舞い）の親', ['behave well', 'behave politely']],
    ['belong', '属する', 'be- ＋ long（ぴったり合う）→そこが自分の居場所＝所属する！', '必ず belong to 〜（〜に所属する・〜のものだ）で使う！', ['belong to a club', 'belong to me']],
    ['celebrate', '祝う', 'ラテン語 celebrare（みんなで集まって盛大に祝う）', 'celebrate her birthday（彼女の誕生日を祝う）は3級長文の定番！', ['celebrate a birthday', 'celebrate New Year']],
    ['challenge', '挑戦する', '難しい課題に立ち向かって挑む！', '動詞も名詞も OK（a new challenge＝新しい挑戦）', ['challenge myself', 'a big challenge']],
    ['complain', '不平を言う', 'com- ＋ plain（胸を叩いて嘆く）→ブーブー不満を訴える！', 'complain about 〜（〜について文句を言う）の about とセット！', ['complain about', 'never complain']],
    ['complete', '完成させる', 'com-（すっかり）＋ plete（満たす）→欠けなく完全に仕上げる！', '動詞「完成させる」と形容詞「完全な」の2役！', ['complete the work', 'complete a form']],
    ['contain', '含む', 'con-（一緒に）＋ tain（保つ）→容器の中にしっかり含んでいる！', 'container（コンテナ・容器）の親！This box contains books.', ['contain sugar', 'contain information']],
    ['control', '管理する', 'contra（対照帳簿）＋ roll（巻物）→手綱を握ってコントロールする！', 'under control（管理下にある）／remote control（リモコン）', ['control traffic', 'under control']],
    ['damage', '傷つける', 'ラテン語 damnum（損失・害）→台風や事故でダメージを与える！', '動詞も名詞もOK！cause damage to 〜（〜に被害を与える）', ['damage the roof', 'heavy damage']],
    ['deliver', '配達する', 'de-（外へ）＋ liver（自由にして手渡す）→自宅まで届ける！', 'delivery（デリバリー・配達）の親動詞！deliver a package', ['deliver mail', 'deliver a speech']],
    ['destroy', '破壊する', 'de-（下に・バラバラに）＋ stroy（建てる）→建てたものをぶっ壊す！', 'build（建てる）の反対！structure（構造）と親戚', ['destroy the forest', 'destroy houses']],
    ['disappear', '消える', 'dis-（反対）＋ appear（現れる）→視界からスッと消え去る！', 'appear⇔disappear の反意語ペアは3級大問1の超頻出！', ['disappear suddenly', 'disappear from sight']],

    // ===== 2. g3_verbs2 (19) =====
    ['escape', '逃げる', 'ex-（外へ）＋ cape（マントを脱ぎ捨てて！）→危機から脱出する！', 'マントを敵の手に残して逃げるイメージ！escape from 〜', ['escape from', 'narrow escape']],
    ['examine', '調査する', 'ex- ＋ amen（天秤の針）→精密に測って調べる・診察する！', 'exam（試験）の元の動詞！The doctor examined me.', ['examine carefully', 'examine a patient']],
    ['exchange', '交換する', 'ex-（外へ）＋ change（変える）→お互いにやり取り・交換する！', 'exchange student（交換留学生）は英検3級の超鉄板トピック！', ['exchange student', 'exchange emails']],
    ['exist', '存在する', 'ex-（外へ）＋ sist（立つ）→この世にハッキリ立って存在する！', 'existence（存在）の親！Do aliens exist?', ['still exist', 'exist in nature']],
    ['fix', '修理する', 'ラテン語 fixus（しっかり固定する）→壊れたものを元通りに直す！', 'repair より日常的！fix my bike（自転車を直す）', ['fix my bike', 'fix the problem']],
    ['force', '強制する', 'ラテン語 fortis（強い力）→力でグイッと無理やりさせる！', 'force ＋人＋ to 動詞（人に無理やり〜させる）', ['force him to go', 'by force']],
    ['form', '形成する', 'ラテン語 forma（かたち）→形作る・チームを結成する！', '動詞「形作る」＋名詞「形・申込書（fill out a form）」！', ['form a team', 'fill out a form']],
    ['gain', '得る', '努力や時間の積み重ねで徐々に手に入れる・増やす！', 'gain experience（経験を積む）／gain weight（体重が増える）', ['gain experience', 'gain weight']],
    ['guess', '推測する', 'ヒントをもとに「〜かな？」と当てずっぽうに推測する！', 'Guess what!（ねえ聞いて！なんだと思う？）は会話の鉄板！', ['Guess what!', 'guess the answer']],
    ['handle', '扱う', 'hand（手）＋ -le →手でうまくさばいて対処・処理する！', '名詞はドアの「取っ手」、動詞は「問題や道具を扱う」！', ['handle the problem', 'easy to handle']],
    ['hide', '隠す', '古英語 hydan（見えないところへ隠す・隠れる）', '過去形は hid！hide-and-seek（かくれんぼ）', ['hide behind', 'hide the truth']],
    ['influence', '影響を与える', 'in-（中へ）＋ flu（流れ込む）→相手の心にジワッと流れ込む影響！', 'インフルエンザ（influenza）も同じ「星から流れ込む力」が語源！', ['have an influence', 'influence people']],
    ['inform', '知らせる', 'in-（中へ）＋ form（形にする）→情報を整理して正式に知らせる！', 'information（情報）の親！inform A of B（AにBを知らせる）', ['inform him of', 'keep me informed']],
    ['injure', '傷つける', 'in-（否定）＋ jure（正しい状態）→体を傷めてケガをさせる！', 'be injured（ケガをする）の受動態がニュース・長文で超頻出！', ['be injured', 'injure my leg']],
    ['insist', '主張する', 'in-（上に）＋ sist（しっかり立つ）→一歩も引かずに強く言い張る！', 'insist on 〜（〜を強く主張する）', ['insist on', 'insist that']],
    ['last', '続く', '古英語 laestan（足跡をたどってずっと持ちこたえる）', '形容詞「最後の」だけでなく動詞「続く（The rain lasted two hours.）」が超重要！', ['last two hours', 'last forever']],
    ['lead', '導く', '古英語 laedan（先頭に立って引っ張っていく）', '過去形は led！leader（リーダー）の親。lead to 〜（〜につながる）', ['lead to success', 'lead the team']],
    ['marry', '結婚する', 'ラテン語 maritus（夫・伴侶になる）', '超重要トラップ：marry with は×！marry him（直接つなぐ）または get married to！', ['get married', 'marry her']],
    ['measure', '測る', 'ラテン語 mensura（長さや量をキッチリ測る）', 'テープメジャーの measure！measure the length', ['measure the length', 'take measures']],

    // ===== 3. g3_verbs3 (22) =====
    ['perform', '演じる・行う', 'per-（完全に）＋ form（形にする）→観客の前で演じる・実行する！', 'performance（演技・演奏）の親！perform on stage', ['perform on stage', 'perform well']],
    ['persuade', '説得する', 'per-（すっかり）＋ suade（甘く勧める）→相手を納得させて動かす！', 'persuade ＋人＋ to 動詞（人を説得して〜させる）', ['persuade him to go', 'hard to persuade']],
    ['pick', '摘む・選ぶ', '指先でクイッとつまみ取るイメージ！', 'pick up（拾い上げる・車で迎えに行く）は3級超頻出句動詞！', ['pick up', 'pick apples']],
    ['point', '指さす', '先端（point）をスッと向けて指し示す！', 'point at 〜（〜を指さす）／point out（指摘する）', ['point at', 'point out']],
    ['pollute', '汚染する', 'ラテン語 polluere（きれいな水や空気を汚す）', 'pollution（汚染・公害）の親！英検3級環境トピックの最重要語！', ['pollute the air', 'pollute rivers']],
    ['pour', '注ぐ', 'ポットや雲から水・お茶をジャージャー注ぐイメージ！', 'pour tea（お茶を注ぐ）／It is pouring.（土砂降りだ）', ['pour water', 'pour tea']],
    ['prevent', '防ぐ', 'pre-（前に）＋ vent（来る）→悪いことが来る前に先回りして止める！', 'prevent A from -ing（Aが〜するのを防ぐ）は入試・3級の定番！', ['prevent accidents', 'prevent from']],
    ['produce', '生産する', 'pro-（前へ）＋ duce（導く）→世の中へ生み出す・生産する！', 'product（製品）／producer（プロデューサー）の親！', ['produce cars', 'produce food']],
    ['prove', '証明する', 'ラテン語 probare（試して本当だと裏付ける）', 'proof（証拠）の親！prove that it is true', ['prove it', 'prove that']],
    ['publish', '出版する', 'public（みんなのもの）＋ -ish（〜にする）→本を世に出す！', 'publisher（出版社）。be published（出版される）で受動態頻出！', ['publish a book', 'be published']],
    ['pull', '引く', 'ドアに書いてある PULL（引け）！push（押せ）の反対！', 'pull the door / pull over（車を路肩に停める）', ['pull the door', 'push and pull']],
    ['push', '押す', 'ドアの PUSH（押せ）！前にグイッと押し出すイメージ', 'push the button（ボタンを押す）は日常生活の定番！', ['push the button', 'push the door']],
    ['recognize', '認識する', 're-（再び）＋ cogn（知る）→「あっ、前に見たあれだ！」と気づく！', '久しぶりに会った友だちや顔をパッと見分けるイメージ！', ['recognize his voice', 'recognize her']],
    ['regret', '後悔する', 're- ＋ gret（嘆く）→やったことを振り返って「あぁ残念…」と後悔する', 'regret doing（〜したことを後悔する）', ['regret my mistake', 'no regrets']],
    ['relax', 'くつろぐ', 're-（再び）＋ lax（ゆるめる）→ピンと張った緊張をふわっとゆるめる！', 'relax at home（家でくつろぐ）は3級スピーキング・英作文の万能表現！', ['relax at home', 'feel relaxed']],
    ['remain', '残る・〜のままだ', 're-（後ろに）＋ main（とどまる）→変わらずそのまま残る！', 'remain silent（黙ったままでいる）／remain calm', ['remain calm', 'remain open']],
    ['remind', '思い出させる', 're-（再び）＋ mind（心）→人の心にふと思い出させてあげる！', 'remind A of B（AにBを思い出させる）は3級超頻出！', ['remind me of', 'remind him to']],
    ['remove', '取り除く', 're-（離れて）＋ move（動かす）→邪魔なものをどけて取り除く！', 'remove your shoes（靴を脱ぐ）／remove a stain（シミを取る）', ['remove the stain', 'remove snow']],
    ['repair', '修理する', 're-（再び）＋ pair（整える）→壊れた機械や建物をしっかり直す！', 'fix より少しフォーマルな「修理する」。repair a bridge', ['repair a car', 'under repair']],
    ['replace', '取り替える', 're-（再び）＋ place（場所に置く）→古いものの代わりに新しいものを置く！', 'replace the battery（電池を交換する）', ['replace A with B', 'replace a battery']],
    ['require', '必要とする', 're- ＋ quire（求める）→ルールや条件として「これが必須だ」と求める！', 'need よりフォーマル！This job requires English.', ['require time', 'be required to']],
    ['respect', '尊敬する', 're-（振り返って）＋ spect（見る）→思わず二度見して敬意を払う！', 'respect my parents / respect nature（自然を敬う）', ['respect him', 'show respect']],

    // ===== 4. g3_adj (34) =====
    ['able', 'できる', 'ラテン語 habilis（しっかり扱える力がある）', 'be able to 〜（〜できる＝can の言い換え！）は3級必須熟語！', ['be able to', 'able to swim']],
    ['active', '活発な', 'act（動く）＋ -ive（〜な性質）→エネルギッシュに動き回る！', 'activity（活動）の兄弟！stay active（元気に活動する）', ['an active child', 'stay active']],
    ['actual', '実際の', 'act（行動・事実）＋ -ual →頭の中ではなく「現実の・実際の」', 'actually（実は）の元！the actual size（実際の大きさ）', ['actual size', 'actual cost']],
    ['amazing', '驚くべき', 'amaze（びっくりさせる）＋ -ing →「すごっ！驚くほど素晴らしい！」', 'That\'s amazing!（すごいね！）は会話でも英作文でも大活躍！', ['an amazing view', 'That\'s amazing!']],
    ['anxious', '心配して', 'ラテン語 angere（胸がきゅっと締めつけられる）→不安でソワソワ！', 'be anxious about 〜（〜を心配している）', ['be anxious about', 'feel anxious']],
    ['available', '利用可能な', 'avail（役に立つ）＋ -able →「今すぐ使える・手に入る・空いている」！', '英検3級の掲示板・Eメール問題で超頻出の重要語！', ['be available now', 'tickets are available']],
    ['average', '平均の', 'フランス語 avarie（海難損害をみんなで均等割りしたことが由来！）', 'on average（平均して）／average score（平均点）', ['on average', 'average temperature']],
    ['awful', 'ひどい', 'awe（ぞっとする恐れ）＋ -ful →「うわっ最悪・ひどい！」', 'terrible の仲間！awful weather / feel awful', ['awful weather', 'feel awful']],
    ['basic', '基本的な', 'base（土台）＋ -ic →すべての土台になる「基本の」！', 'basic skills / basic English', ['basic skills', 'basic rules']],
    ['blind', '目の見えない', '古英語 blind（光が見えない）', 'guide dog for the blind（盲導犬）など福祉テーマの長文で登場', ['a blind person', 'blind to']],
    ['brave', '勇敢な', '困難や怖さに立ち向かう「勇気のある」！', 'a brave boy / be brave（勇気を出して）', ['a brave boy', 'be brave']],
    ['brief', '簡潔な', 'ラテン語 brevis（短い）→ムダなくギュッと短い！', 'in brief（手短に言うと）／a brief visit（短い訪問）', ['a brief visit', 'in brief']],
    ['bright', '明るい・賢い', '光がキラキラ輝く→「明るい」＋頭が冴えている「賢い」！', 'a bright sun / a bright idea（名案！）', ['a bright room', 'a bright idea']],
    ['broad', '広い', 'wide と並ぶ「横幅・視野がどーんと広い」！', 'broad shoulders（広い肩幅）／broad mind（広い心）', ['a broad street', 'broad smile']],
    ['calm', '落ち着いた', '風がピタッと止んで水面が穏やかなイメージ→「落ち着いた・穏やかな」', 'keep calm（落ち着く）／calm sea（穏やかな海）', ['keep calm', 'a calm day']],
    ['central', '中心の', 'center（中心）＋ -al（〜の）→ど真ん中の！', 'Central Park / central station（中央駅）', ['central park', 'central Tokyo']],
    ['certain', '確かな', 'ラテン語 certus（はっきり決まって揺るがない）→「確信している・ある〜」', 'be certain that 〜（〜だと確信している）／a certain man（ある男）', ['for certain', 'a certain day']],
    ['cheerful', '陽気な', 'cheer（元気・応援）＋ -ful（いっぱい）→ニコニコ明るい！', 'a cheerful smile / cheerful voice', ['a cheerful smile', 'very cheerful']],
    ['classic', '古典的な', 'class（最高ランク）＋ -ic →時代を超えて愛される「一流の・定番の」！', 'classic music / a classic story', ['a classic book', 'classic style']],
    ['confident', '自信がある', 'con-（すっかり）＋ fid（信じる）→自分をしっかり信じている！', 'be confident in 〜（〜に自信がある）。confidence（自信）の形容詞', ['be confident', 'feel confident']],
    ['correct', '正しい', 'cor-（すっかり）＋ rect（まっすぐにする）→ズレがなく「正しい」！', 'right のフォーマル版！the correct answer（正解）', ['correct answer', 'correct my mistake']],
    ['creative', '創造的な', 'create（生み出す）＋ -ive →新しいアイデアを生み出す力がある！', 'a creative idea / creative mind', ['a creative idea', 'very creative']],
    ['cruel', '残酷な', 'ラテン語 crudelis（血も涙もないほど冷酷な）', 'be cruel to animals（動物に残酷だ）', ['cruel to animals', 'a cruel king']],
    ['curious', '好奇心が強い', 'ラテン語 cura（気にかける）→「何だろう？知りたい！」と目が輝く！', 'be curious about 〜（〜に好奇心がある）', ['be curious about', 'very curious']],
    ['daily', '毎日の', 'day（日）＋ -ly →「日々の・毎日の」', 'daily life（日常生活）は英検3級長文＆英作文の超定番表現！', ['daily life', 'daily news']],
    ['dead', '死んだ', 'die（死ぬ）の形容詞形→「亡くなっている・電池が切れた」', 'alive（生きている）の反対！My phone battery is dead.', ['dead leaves', 'battery is dead']],
    ['deaf', '耳が聞こえない', '古英語 deaf（音が聞こえない）', 'blind（目の見えない）とペアで福祉・バリアフリー長文に登場', ['a deaf person', 'deaf to']],
    ['direct', '直接の', 'di- ＋ rect（まっすぐ向ける）→遠回りせず一直線の！', 'direct flight（直行便）。director（監督）の親', ['a direct flight', 'direct answer']],
    ['dirty', '汚い', 'dirt（泥・汚れ）＋ -y →ドロドロ汚れた！', 'clean（きれいな）の反対語！dirty hands / dirty shoes', ['dirty hands', 'get dirty']],
    ['disappointed', 'がっかりした', 'dis-（外れる）＋ appoint（約束・期待）＋ -ed →期待が外れてガックリ！', 'be disappointed with / at 〜（〜にがっかりする）', ['be disappointed', 'feel disappointed']],
    ['domestic', '国内の', 'ラテン語 domus（家）→自分の家の中＝「国内の・家庭の」！', 'international（国際的な）の反対！domestic flight（国内線）', ['domestic flight', 'domestic travel']],
    ['double', '2倍の', 'duo（2）＋ ple（折り重ねる）→2つ重なって2倍！', 'double room（2人部屋）／double size', ['double room', 'double the size']],
    ['due', '予定の', 'ラテン語 debere（借りがある・期限が来る）→到着・提出の予定！', 'be due to arrive（到着予定だ）／due to 〜（〜が原因で）', ['due tomorrow', 'due to rain']],
    ['eager', '熱心な', 'ラテン語 acer（鋭い）→やりたくてウズウズしている「熱心な」！', 'be eager to 〜（〜したくてたまらない）', ['be eager to learn', 'eager eyes']],

    // ===== 5. g3_adj2 (34) =====
    ['educational', '教育的な', 'education（教育）＋ -al（〜の）→学びにつながる教育的な！', 'educational program（教育番組）', ['educational program', 'educational trip']],
    ['effective', '効果的な', 'effect（効果）＋ -ive →バッチリ効き目がある！', 'an effective way to study（効果的な勉強法）は3級英作文の鉄板！', ['an effective way', 'very effective']],
    ['elderly', '年配の', 'elder（より年上の）＋ -ly →old よりずっと丁寧な「ご年配の」！', 'elderly people（お年寄り）は福祉・社会テーマの長文で超頻出！', ['elderly people', 'help the elderly']],
    ['electric', '電気の', 'ギリシャ語 elektron（こすると静電気が起きる琥珀！）→電気で動く！', 'electric car（電気自動車）／electric guitar', ['electric car', 'electric light']],
    ['electronic', '電子の', 'electron（電子）＋ -ic →ICチップや電子機器の！', 'electronic dictionary（電子辞書）／electronic mail（＝email）', ['electronic dictionary', 'electronic device']],
    ['enormous', '莫大な', 'e-（外へ）＋ norm（標準）→標準をはみ出すほどドデカい！', 'huge / big の超パワーアップ版！an enormous amount of', ['an enormous tree', 'enormous size']],
    ['entire', '全体の', 'ラテン語 integer（手つかずの丸ごと全部）→欠けなく全体の！', 'whole のフォーマル版！the entire world（全世界）', ['the entire world', 'entire day']],
    ['equal', '等しい', 'ラテン語 aequalis（平らで同じ）→イコール（＝）で等しい！', 'be equal to 〜（〜に等しい）／equal rights（平等な権利）', ['equal rights', 'equal to']],
    ['essential', '不可欠な', 'essence（本質）＋ -ial →ないと成り立たない「絶対に欠かせない」！', 'Water is essential for life.（水は命に不可欠だ）', ['essential for life', 'essential skill']],
    ['exact', '正確な', 'ex-（完全に）＋ act（測り出す）→1ミリもズレない正確な！', 'the exact time（正確な時刻）。exactly（まさにその通り！）の親', ['exact time', 'exact location']],
    ['excellent', '素晴らしい', 'ex-（外へ）＋ cell（そびえ立つ）→頭一つ抜きん出て素晴らしい！', 'good / great の最上級クラス！an excellent idea', ['an excellent job', 'excellent food']],
    ['extra', '余分な', 'ラテン語 extra（外側にプラスされた）→追加の・余分な！', 'extra time（延長時間）／extra charge（追加料金）', ['extra time', 'extra money']],
    ['fair', '公平な', '古英語 faeger（曇りなく美しい→えこひいきなく公平な！）', 'That\'s not fair!（ずるいよ！不公平だ！）は日常会話の鉄板！', ['fair play', 'not fair']],
    ['familiar', '親しみのある', 'family（家族）＋ -ar →家族のように見慣れて親しみがある！', 'be familiar with 〜（〜をよく知っている）', ['a familiar face', 'be familiar with']],
    ['fantastic', '素晴らしい', 'fantasy（空想）＋ -ic →夢みたいに最高・素晴らしい！', 'wonderful の仲間！a fantastic view / That\'s fantastic!', ['a fantastic view', 'fantastic news']],
    ['female', '女性の', 'ラテン語 femella（小さな女）→女性の・メスの', 'male（男性・オス）⇔ female（女性・メス）のペアで必須！', ['female students', 'female lion']],
    ['final', '最後の', 'finis（終わり）＋ -al →これでおしまいの「最終の」！', 'final exam（期末テスト）／the final game（決勝戦）', ['final exam', 'final decision']],
    ['flat', '平らな', '古ノルド語 flatr（凹凸なくペタンと平ら）', 'flat tire（パンクしたタイヤ）もよく出るおもしろ表現！', ['a flat road', 'flat tire']],
    ['fluent', '流暢な', 'ラテン語 fluere（水がサラサラ流れる）→言葉がスラスラ流れる！', 'speak fluent English（流暢な英語を話す）', ['fluent English', 'be fluent in']],
    ['formal', '正式な', 'form（きちんとした型）＋ -al →礼儀正しいフォーマルな！', 'casual（気軽な）の反対！formal clothes（正装）', ['formal clothes', 'formal letter']],
    ['former', '前の', 'fore（前）＋ -mer →ひとつ前の・元の！', 'a former teacher（元先生）／the former（前者）', ['former student', 'former president']],
    ['fresh', '新鮮な', '古英語 fersc（みずみずしく取りたての）', 'fresh air（新鮮な空気）／fresh vegetables（新鮮な野菜）', ['fresh fruit', 'fresh air']],
    ['frightened', 'おびえた', 'fright（ぎょっとする恐怖）＋ -en ＋ -ed →ビクッとおびえた人！', 'scared / afraid の仲間！be frightened of 〜', ['be frightened of', 'feel frightened']],
    ['general', '一般的な', 'genus（種類・全体）＋ -al →全体に広く当てはまる一般的な！', 'in general（一般に・だいたい）は3級長文の超頻出熟語！', ['in general', 'general idea']],
    ['generous', '気前のよい', 'ラテン語 generosus（生まれが立派→心が広く気前がいい！）', 'kind の親戚！a generous gift / be generous to 〜', ['a generous person', 'very generous']],
    ['gentle', '優しい', 'ラテン語 gentilis（育ちがよく穏やか）→そよ風のように優しい！', 'a gentle wind（穏やかな風）／gentleman（紳士）のパーツ！', ['a gentle wind', 'gentle voice']],
    ['global', '地球規模の', 'globe（地球儀）＋ -al →世界全体・地球規模の！', 'global warming（地球温暖化）は英検3級環境トピックの最重要語！', ['global warming', 'global issue']],
    ['grateful', '感謝して', 'ラテン語 gratus（ありがたい）＋ -ful →心から感謝している！', 'thankful より少し大人っぽい！be grateful to 〜 for 〜', ['be grateful for', 'feel grateful']],
    ['guilty', '有罪の', 'guilt（罪・後ろめたさ）＋ -y →「やってしまった…」と有罪・罪悪感！', 'feel guilty（後ろめたく感じる）／guilty of 〜', ['feel guilty', 'found guilty']],
    ['harmful', '有害な', 'harm（害）＋ -ful（いっぱい）→体や環境に悪い・有害な！', 'be harmful to 〜（〜に有害だ）は健康・環境長文で超頻出！', ['harmful to health', 'harmful gas']],
    ['huge', '巨大な', 'big を何倍にも大きくした「どデカい・巨大な」！', 'a huge tree / a huge success（大成功）', ['a huge building', 'huge success']],
    ['humorous', 'ユーモアのある', 'humor（おもしろみ）＋ -ous →クスッと笑わせるユーモアたっぷりの！', 'a humorous story（ユーモアのある話）', ['a humorous story', 'very humorous']],
    ['ideal', '理想的な', 'idea（理想のイメージ）＋ -al →思い描いた通り完璧・理想的な！', 'an ideal place to live（住むのに理想的な場所）', ['an ideal place', 'ideal weather']],
    ['illegal', '違法の', 'il-（否定）＋ legal（法律の）→法律に違反している＝違法な！', 'legal（合法の）⇔ illegal（違法の）！ルール・社会長文で頻出', ['illegal parking', 'be illegal']]
  ];

  function mergeIntoCoreLogic() {
    var CL = global.EIGO_FLOW_CORE_LOGIC;
    if (!CL || !Array.isArray(CL.WORD_EPISODES)) return;
    var existing = {};
    for (var i = 0; i < CL.WORD_EPISODES.length; i++) {
      existing[String(CL.WORD_EPISODES[i].w || '').toLowerCase()] = true;
    }
    for (var j = 0; j < G3A_ROWS.length; j++) {
      var r = G3A_ROWS[j];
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
  global.EIGO_FLOW_WORD_EPISODES_G3A = { count: G3A_ROWS.length, merge: mergeIntoCoreLogic };
})(typeof window !== 'undefined' ? window : globalThis);
