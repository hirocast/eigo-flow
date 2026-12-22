/* Eigo Flow: Pure declarative core-logic data (split from js/data/core-logic.js) */
(function (global) {
  'use strict';

  var GRAMMAR_CORES = [
    {
      id: 'present_perfect',
      grade: '3',
      title: '現在完了形（have + 過去分詞）',
      core: '「過去から現在へ迫ってくる矢印（過去→今）」で3用法を1本化！',
      trap: '「完了・経験・継続の3つの訳し方を別々に丸暗記」して、どれか分からなくなる。',
      why: 'have＝「今持っている」、過去分詞＝「過去にしたこと」。つまり「過去の出来事を今の手元に持っている」感覚1つだけ！だから「今もう終えた（完了）」「今までに経験がある（経験）」「過去から今まで続いている（継続）」が全部自然に繋がります。',
      examTip: 'just / already / yet（完了）、ever / never / before（経験）、for / since（継続）が見えたら迷わず have + 過去分詞！yesterday など「過去の一点」とは絶対に一緒に使えません。',
      branches: [
        { tag: '継続', en: 'I have lived in Tokyo for five years.', ja: '5年前から今に至るまでずっと住んでいる' },
        { tag: '経験', en: 'Have you ever been to Kyoto?', ja: '過去から今までに京都へ行った経験を持っている？' },
        { tag: '完了', en: 'I have already finished my homework.', ja: 'さっき終えて「完了した状態」を今持っている' }
      ],
      svgArgs: [
        '<line x1="30" y1="68" x2="310" y2="68" stroke="#94a3b8" stroke-width="2"/>' +
        '<circle cx="75" cy="68" r="6" fill="#64748b"/><text x="75" y="92" text-anchor="middle" font-size="11" fill="#475569">過去</text>' +
        '<circle cx="245" cy="68" r="8" fill="#0284c7"/><text x="245" y="92" text-anchor="middle" font-size="11" font-weight="bold" fill="#0369a1">今 (NOW)</text>' +
        '<path d="M83 56 Q160 18 236 56" fill="none" stroke="#0284c7" stroke-width="4" stroke-linecap="round"/>' +
        '<polygon points="242,59 230,50 233,63" fill="#0284c7"/>' +
        '<text x="160" y="26" text-anchor="middle" font-size="12" font-weight="bold" fill="#0369a1">過去 → 今へ迫る1本の矢印</text>',
        '現在完了の過去から今への矢印図解'
      ]
    },
    {
      id: 'past_distance',
      grade: '4',
      title: '過去形の本当の正体（3つの距離感）',
      core: '過去形＝「今・ここから離れた距離感」（時間・心理・現実）',
      trap: '過去形は「昔のこと」だけだと思い込み、なぜ Could you...? が丁寧になるか謎のまま丸暗記する。',
      why: '過去形の本質は「距離を置くこと」。①時間的な距離→「過去（昨日）」、②心理的な距離→「へりくだった丁寧表現（Could you...?）」、③現実との距離→「もし〜なら（仮定法）」の3つが1つの核で繋がります。',
      examTip: 'yesterday / last week / ago があれば時間の距離（過去形）。丁寧なお願いの会話文では Could you / Would you が正解になりやすい！',
      branches: [
        { tag: '時間の距離', en: 'I visited the museum yesterday.', ja: '今と切り離された過去の出来事' },
        { tag: '心理の距離', en: 'Could you open the window?', ja: 'canより一歩引いた丁寧なお願い' },
        { tag: '現実の距離', en: 'I wish I could fly.', ja: '現実から離れた願望（発展・仮定法）' }
      ],
      svgArgs: [
        '<rect x="20" y="20" width="84" height="76" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>' +
        '<text x="62" y="54" text-anchor="middle" font-size="12" font-weight="bold" fill="#0369a1">今・ここ</text>' +
        '<text x="62" y="72" text-anchor="middle" font-size="10" fill="#0369a1">(現在形)</text>' +
        '<line x1="112" y1="58" x2="188" y2="58" stroke="#f59e0b" stroke-width="3" stroke-dasharray="5,4"/>' +
        '<text x="150" y="48" text-anchor="middle" font-size="11" font-weight="bold" fill="#b45309">距離を置く!</text>' +
        '<rect x="196" y="14" width="126" height="26" rx="6" fill="#fef3c7" stroke="#f59e0b"/><text x="259" y="31" text-anchor="middle" font-size="10" font-weight="bold" fill="#92400e">① 時間の距離（過去）</text>' +
        '<rect x="196" y="46" width="126" height="26" rx="6" fill="#fef3c7" stroke="#f59e0b"/><text x="259" y="63" text-anchor="middle" font-size="10" font-weight="bold" fill="#92400e">② 心理の距離（丁寧）</text>' +
        '<rect x="196" y="78" width="126" height="26" rx="6" fill="#fef3c7" stroke="#f59e0b"/><text x="259" y="95" text-anchor="middle" font-size="10" font-weight="bold" fill="#92400e">③ 現実の距離（仮定）</text>',
        '過去形の3つの距離感図解'
      ]
    },
    {
      id: 'to_vs_ing',
      grade: '4',
      title: '不定詞（to） vs 動名詞（-ing）',
      core: 'to ＝ これから向かう「未来矢印→」 ／ -ing ＝ すでにリアルな「体験・反復」',
      trap: '「enjoy の後ろは -ing、want の後ろは to」を呪文のように丸暗記して本番で逆にする。',
      why: 'to は前置詞 to（到達点→）と同じく「これから先の未来」を指します。だから want / hope / decide（これからしたい・決める）は to。一方 -ing は「今まさにやっているリアルな躍動感・過去の反復」なので、enjoy（実際に楽しんでる）/ finish（やってきたことを終える）/ stop（今してることを止める）は -ing です！',
      examTip: '英検4〜3級の超頻出！動詞の意味が「これから（未来）なら to」「リアルにやってる/終えるなら -ing」と考えるだけで9割以上見抜けます。',
      branches: [
        { tag: '未来矢印 to', en: 'I want to visit London someday.', ja: 'これから行きたい（まだ行っていない未来）' },
        { tag: 'リアル -ing', en: 'She enjoys playing the piano.', ja: '実際に弾いているリアルな楽しみ' },
        { tag: '反復/完了 -ing', en: 'He finished reading the book.', ja: 'これまで読んできたリアルな行為を終えた' }
      ],
      svgArgs: [
        '<rect x="14" y="16" width="148" height="86" rx="10" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>' +
        '<text x="88" y="38" text-anchor="middle" font-size="13" font-weight="bold" fill="#1d4ed8">to + 動詞（未来→）</text>' +
        '<text x="88" y="58" text-anchor="middle" font-size="10" fill="#1e40af">まだやってない・これから</text>' +
        '<text x="88" y="78" text-anchor="middle" font-size="10" font-weight="bold" fill="#1d4ed8">want / hope / decide / plan</text>' +
        '<rect x="178" y="16" width="148" height="86" rx="10" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/>' +
        '<text x="252" y="38" text-anchor="middle" font-size="13" font-weight="bold" fill="#047857">-ing（リアル・反復）</text>' +
        '<text x="252" y="58" text-anchor="middle" font-size="10" fill="#065f46">今やってる・過去の体験</text>' +
        '<text x="252" y="78" text-anchor="middle" font-size="10" font-weight="bold" fill="#047857">enjoy / finish / stop / practice</text>',
        'to不定詞と動名詞の対比図解'
      ]
    },
    {
      id: 'modals',
      grade: '4',
      title: '助動詞（must / should / may / might の使い分け）',
      core: '動詞の前に置いて「どれくらい確かか（%）」を表す（must 99% → should 80% → may 50%）',
      trap: 'must＝〜にちがいない、may＝〜かもしれない、should＝〜すべき、をバラバラの単語として暗記する。',
      why: '助動詞はすべて「話し手の主観（どれくらい確かだと思っているか）」を1本のメーターで表したものです。must（99%の強い圧力）→ will（90%の意志・予測）→ should（80%の当然）→ may（50%の半々）→ might（30%の控えめ）。',
      examTip: '「〜しなければならない」の否定に注意！must not は「絶対禁止（強い圧力＋否定）」、don\'t have to は「必要ない（義務の否定）」で意味が全く変わります。',
      branches: [
        { tag: '99% 圧力', en: 'You must follow the rules.', ja: '強い圧力：必ずルールを守らなければ' },
        { tag: '80% 当然', en: 'You should get some rest.', ja: '当然そうすべきだよ（アドバイス）' },
        { tag: '50% 半々', en: 'It may rain this afternoon.', ja: '降るかも・降らないかも五分五分' }
      ],
      svgArgs: [
        '<defs><linearGradient id="mgrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ef4444"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#3b82f6"/></linearGradient></defs>' +
        '<rect x="24" y="42" width="292" height="16" rx="8" fill="url(#mgrad)"/>' +
        '<text x="36" y="34" font-size="11" font-weight="bold" fill="#b91c1c">must 99%</text>' +
        '<text x="115" y="34" font-size="11" font-weight="bold" fill="#b45309">will 90%</text>' +
        '<text x="184" y="34" font-size="11" font-weight="bold" fill="#92400e">should 80%</text>' +
        '<text x="262" y="34" font-size="11" font-weight="bold" fill="#1d4ed8">may 50%</text>' +
        '<text x="170" y="84" text-anchor="middle" font-size="11" font-weight="bold" fill="#334155">強い確信・圧力 ◀━━━━━━━━━━▶ 半々・控えめ</text>' +
        '<text x="170" y="102" text-anchor="middle" font-size="10" fill="#64748b">※ can＝潜在的な能力・可能性（「やろうと思えばできる」）</text>',
        '助動詞の確信度スペクトラム図解'
      ]
    },
    {
      id: 'passive',
      grade: '3',
      title: '受動態（be + 過去分詞：「〜される」）',
      core: '「〜される側」を主語にして be + 過去分詞 で表す（例: This picture was painted by ...）',
      trap: '能動態を機械的に書き換える練習ばかりして、いつ受動態を使うか感覚が掴めない。',
      why: '英語は「一番言いたいこと（スポットライトを当てたいモノ）」を文頭（主語）に置きます。「この絵はピカソによって描かれた」は「この絵」が主役だから This picture was painted... になります。行為者が「一般の人々」や「不明」なら by 〜 は言いません。',
      examTip: '主語が「モノ・言語・建物」で、後ろに目的語がなければ9割受動態（be + 過去分詞）！be interested in / be made of / be known for など by 以外の前置詞セットも超頻出。',
      branches: [
        { tag: 'モノが主役', en: 'English is spoken all over the world.', ja: '英語が主役（by people は言わない）' },
        { tag: '行為者を添える', en: 'This book was written by Soseki.', ja: '本が主役、そばに行為者(by)を添える' },
        { tag: '感情の受身', en: 'I am interested in history.', ja: '歴史によって興味を持たされた状態' }
      ],
      svgArgs: [
        '<polygon points="105,12 52,82 158,82" fill="#fef08a" opacity="0.65"/>' +
        '<circle cx="105" cy="14" r="7" fill="#eab308"/>' +
        '<rect x="64" y="64" width="82" height="32" rx="8" fill="#0284c7"/><text x="105" y="84" text-anchor="middle" font-size="11" font-weight="bold" fill="#fff">受け手(主語)</text>' +
        '<text x="176" y="84" text-anchor="middle" font-size="12" font-weight="bold" fill="#334155">be + p.p.</text>' +
        '<rect x="218" y="68" width="102" height="26" rx="6" fill="#e2e8f0" stroke="#94a3b8"/><text x="269" y="85" text-anchor="middle" font-size="10" fill="#475569">(by 行為者・省略可)</text>' +
        '<text x="230" y="34" text-anchor="middle" font-size="11" font-weight="bold" fill="#854d0e">主役を文頭に置く！</text>',
        '受動態のスポットライト図解'
      ]
    },
    {
      id: 'relative',
      grade: '3',
      title: '関係代名詞（who / which / that）の後ろ修飾',
      core: '英語は「大事な名詞を先にドン！→ 後ろから矢印で詳しく説明」',
      trap: '日本語の語順で後ろから訳し戻そうとして、長文で迷子になる。',
      why: '日本語は「昨日私が買った本」と前が長くなりますが、英語は結論ファースト。「the book（本だよ！）→ which I bought yesterday（どんな本かというと昨日買ったやつ）」と後ろから説明するだけ。先行詞が人なら who、モノなら which、両方OKの万能選手は that！',
      examTip: '空欄の直前に「人」がいれば who/that、「モノ」がいれば which/that。直後に動詞が来れば主格（省略不可）、直後に「主語＋動詞」が来れば目的格（省略可）！',
      branches: [
        { tag: '人（主格）', en: 'The girl who is playing tennis is Yuki.', ja: '女の子 → どんな？テニスをしている' },
        { tag: 'モノ（目的格）', en: 'This is the cake which my mom made.', ja: 'ケーキ → どんな？母が作った' },
        { tag: '万能 that', en: 'I have a dog that can swim well.', ja: '犬 → どんな？上手に泳げる' }
      ],
      svgArgs: [
        '<rect x="18" y="38" width="96" height="36" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="66" y="60" text-anchor="middle" font-size="12" font-weight="bold" fill="#1e40af">名詞 (先行詞)</text>' +
        '<rect x="130" y="38" width="192" height="36" rx="8" fill="#f3e8ff" stroke="#7c3aed" stroke-width="2"/>' +
        '<text x="226" y="60" text-anchor="middle" font-size="11" font-weight="bold" fill="#5b21b6">who / which / that + 説明文</text>' +
        '<path d="M180 34 Q120 8 72 34" fill="none" stroke="#7c3aed" stroke-width="3"/>' +
        '<polygon points="66,37 78,36 73,27" fill="#7c3aed"/>' +
        '<text x="170" y="100" text-anchor="middle" font-size="11" font-weight="bold" fill="#475569">結論(名詞)を先に言い、後ろから詳しく説明！</text>',
        '関係代名詞の後ろ修飾矢印図解'
      ]
    },
    {
      id: 'if_when_present',
      grade: '4',
      title: 'if / when の中では「未来でも現在形」',
      core: '頭の中で「もうそうなった」と仮定するから will は入れない！',
      trap: '「明日雨が降ったら」だから If it will rain tomorrow... と will を入れて減点される。',
      why: 'if（もし〜なら）や when（〜するとき）のカタマリは、頭の中で「それが起きた瞬間」にタイムスリップして考えています。だから「今まさに雨が降る」という現在形を使い、メインの文（I will stay home）にだけ未来の will を置きます。',
      examTip: '英検4〜3級の超鉄板ひっかけ！If / When の直後に tomorrow があっても、三単現の -s をつけた現在形（rains / comes）を選ぶのが正解！',
      branches: [
        { tag: '条件 if', en: 'If it rains tomorrow, I will stay home.', ja: 'if の中は現在形 rains、メインに will' },
        { tag: '時 when', en: 'Call me when you arrive at the station.', ja: 'when の中は現在形 arrive（will不要）' }
      ],
      svgArgs: [
        '<rect x="16" y="28" width="146" height="54" rx="8" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>' +
        '<text x="89" y="50" text-anchor="middle" font-size="12" font-weight="bold" fill="#92400e">If / When の中</text>' +
        '<text x="89" y="70" text-anchor="middle" font-size="11" font-weight="bold" fill="#b91c1c">現在形 (will 禁止!)</text>' +
        '<text x="174" y="60" text-anchor="middle" font-size="16" font-weight="bold" fill="#64748b">,</text>' +
        '<rect x="186" y="28" width="138" height="54" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>' +
        '<text x="255" y="50" text-anchor="middle" font-size="12" font-weight="bold" fill="#166534">メインの文</text>' +
        '<text x="255" y="70" text-anchor="middle" font-size="11" font-weight="bold" fill="#15803d">will + 動詞の原形</text>' +
        '<text x="170" y="104" text-anchor="middle" font-size="10" fill="#475569">例: If it rains tomorrow, I will read a book.</text>',
        'if/when節で現在形を使う図解'
      ]
    },
    {
      id: 'articles',
      grade: '5',
      title: '冠詞 a / an と the の決定的ちがい',
      core: 'a ＝ どれでもいい1つ（初登場） ／ the ＝ 互いに「あれね！」と1つに絞れる',
      trap: '「単数だからとりあえず a」と感覚でつけて、英作文で冠詞ミス減点を連発する。',
      why: 'a は one と同じ仲間で「たくさんある中のどれか1つ」。the は that と同じ仲間で「話し手と聞き手の共通認識で1つに特定できるもの（太陽 the sun、さっき話題に出た犬 the dog、一番の the best）」につけます。',
      examTip: '英作文の減点ゼロに直結！最上級（the best）、楽器（play the piano）、世界で1つ（the sun / the earth）は必ず the。a の後ろが母音音（apple / hour）なら an！',
      branches: [
        { tag: '初登場 a', en: 'I bought a book yesterday.', ja: 'どれか1冊の本（聞き手はまだ知らない）' },
        { tag: '共通認識 the', en: 'The book was very interesting.', ja: 'さっき話した「その本」に絞れる' },
        { tag: '最上級 the', en: 'Mt. Fuji is the highest mountain in Japan.', ja: '一番高い山は1つに絞れるから the' }
      ],
      svgArgs: [
        '<rect x="16" y="18" width="146" height="84" rx="10" fill="#f0fdf4" stroke="#22c55e" stroke-width="2"/>' +
        '<text x="89" y="38" text-anchor="middle" font-size="13" font-weight="bold" fill="#15803d">a / an（どれか1つ）</text>' +
        '<circle cx="56" cy="68" r="9" fill="#bbf7d0"/><circle cx="89" cy="68" r="9" fill="#22c55e"/><circle cx="122" cy="68" r="9" fill="#bbf7d0"/>' +
        '<text x="89" y="94" text-anchor="middle" font-size="10" fill="#166534">たくさんの中の1つ</text>' +
        '<rect x="178" y="18" width="146" height="84" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="251" y="38" text-anchor="middle" font-size="13" font-weight="bold" fill="#1d4ed8">the（1つに絞れる！）</text>' +
        '<circle cx="251" cy="68" r="12" fill="#2563eb"/><text x="251" y="72" text-anchor="middle" font-size="11" font-weight="bold" fill="#fff">★</text>' +
        '<text x="251" y="94" text-anchor="middle" font-size="10" fill="#1e40af">お互いに「あれ！」と特定</text>',
        '冠詞aとtheの比較図解'
      ]
    }    ,
    {
      id: 'comparison', grade: '3',
      title: '比較（原級・比較級・最上級）',
      core: '①同じ＝ as 〜 as ／ ②2つを比べる＝ -er / more 〜 than ／ ③3つ以上で1番＝ the -est / the most',
      trap: '「as 〜 as は同じ、-er than はより〜」と形だけ暗記すると、2つと3つ以上の使い分けや more/most・the の付け忘れで引っかかる',
      why: '比べたい数と関係で形が決まります。同じくらいなら原級 as 〜 as（例: as tall as）、2つを比べて「より〜」なら比較級 -er / more ＋ than、3つ以上で「一番〜」なら1つに決まるので the ＋ 最上級 -est / most をつけます。',
      examTip: '後ろに than があれば比較級、in + 場所 / of + 複数 があれば最上級（the を忘れない）！',
      branches: [
        { tag: '原級(＝)', en: 'Ken is as tall as his brother.', ja: 'ケンはお兄さんと同じ背の高さだ（同じくらい＝原級 as 〜 as）' },
        { tag: '比較級(＞)', en: 'This book is more interesting than that one.', ja: 'この本はあの本より面白い（2つを比較・長い語は more）' },
        { tag: '最上級(頂点)', en: 'Mt. Fuji is the highest mountain in Japan.', ja: '富士山は日本で一番高い山だ（3つ以上で1番＝the -est）' }
      ],
      svgArgs: [
        '<line x1="55" y1="74" x2="285" y2="54" stroke="#4f46e5" stroke-width="3"/>' +
        '<polygon points="170,64 156,96 184,96" fill="#94a3b8"/>' +
        '<rect x="55" y="48" width="52" height="24" rx="6" fill="#dbeafe" stroke="#2563eb"/>' +
        '<text x="81" y="64" text-anchor="middle" font-size="10" font-weight="bold" fill="#1e40af">A</text>' +
        '<rect x="233" y="28" width="52" height="24" rx="6" fill="#dcfce7" stroke="#16a34a"/>' +
        '<text x="259" y="44" text-anchor="middle" font-size="10" font-weight="bold" fill="#166534">B (-er)</text>' +
        '<text x="170" y="20" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e293b">2つなら -er than ／ 3つ以上で1番なら the -est</text>'
      ]
    },
    {
      id: 'participle', grade: '3',
      title: '分詞の後置修飾（-ing vs 過去分詞）',
      core: '名詞の後ろから「している最中(-ing)」か「された状態(過去分詞)」をピタッと貼る',
      trap: '「interesting と interested」「made と making」を感覚で選んで毎回逆にしてしまう',
      why: '現在分詞(-ing)は「今まさに動いている躍動感・能動」、過去分詞(p.p.)は「すでに受けた・完了した状態」。名詞が「する側」なら -ing、「される側」なら過去分詞！',
      examTip: '直前の名詞に「が〜する(-ing)」か「が〜される(p.p.)」かを1秒だけ当てはめれば100%解ける！',
      branches: [
        { tag: '能動(-ing)', en: 'Look at the boy running in the park.', ja: '公園を走っている少年を見て（少年が走る側）' },
        { tag: '受動(p.p.)', en: 'This is a picture painted by my sister.', ja: 'これは妹によって描かれた絵です（絵は描かれる側）' },
        { tag: '感情の罠', en: 'The movie was exciting, so I was excited.', ja: '映画はワクワクさせる側(-ing)、私はワクワクさせられた側(-ed)' }
      ],
      svgArgs: [
        '<rect x="20" y="34" width="138" height="44" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>' +
        '<text x="89" y="53" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e40af">名詞 + -ing</text>' +
        '<text x="89" y="69" text-anchor="middle" font-size="10" fill="#1e3a8a">〜している（する側）</text>' +
        '<rect x="182" y="34" width="138" height="44" rx="10" fill="#fce7f3" stroke="#db2777" stroke-width="2"/>' +
        '<text x="251" y="53" text-anchor="middle" font-size="11" font-weight="bold" fill="#9d174d">名詞 + 過去分詞</text>' +
        '<text x="251" y="69" text-anchor="middle" font-size="10" fill="#831843">〜された（される側）</text>' +
        '<text x="170" y="20" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e293b">直前の名詞が「する」か「される」かで一発！</text>'
      ]
    },
    {
      id: 'five_patterns', grade: '3',
      title: '5文型（SVOO / SVOC 英語の設計図）',
      core: '動詞が後ろのパーツ（誰に何を／OをCの状態に）の設計図を全部決める',
      trap: '語順整序問題で「なぜ make me happy や give him a book の順になるのか」迷ってしまう',
      why: 'SVOO（give/show/tell＋人＋モノ）は「あげる・伝える」動詞の専用設計図。SVOC（make/call/keep＋O＋C）は「O＝C の状態にする」イコール関係！',
      examTip: '語順問題で make / call / keep を見たら「O＝C（me＝happy）」のカタマリをまず作る！',
      branches: [
        { tag: 'SVOO(あげる)', en: 'She gave me a nice present.', ja: '彼女は私にすてきなプレゼントをくれた（人＋モノ）' },
        { tag: 'SVOC(O=C)', en: 'This song makes me happy.', ja: 'この歌は私を幸せにする（me ＝ happy）' },
        { tag: 'SVOC(呼ぶ)', en: 'We call this dog Pochi.', ja: '私たちはこの犬をポチと呼ぶ（this dog ＝ Pochi）' }
      ],
      svgArgs: [
        '<rect x="18" y="30" width="144" height="50" rx="10" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/>' +
        '<text x="90" y="49" text-anchor="middle" font-size="11" font-weight="bold" fill="#065f46">SVOO（give / show）</text>' +
        '<text x="90" y="67" text-anchor="middle" font-size="10" fill="#047857">人 に → モノ を</text>' +
        '<rect x="178" y="30" width="144" height="50" rx="10" fill="#eef2ff" stroke="#4f46e5" stroke-width="2"/>' +
        '<text x="250" y="49" text-anchor="middle" font-size="11" font-weight="bold" fill="#3730a3">SVOC（make / call）</text>' +
        '<text x="250" y="67" text-anchor="middle" font-size="10" fill="#4338ca">O ＝ C の状態にする</text>' +
        '<text x="170" y="18" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e293b">動詞1つで後ろの語順設計図が決まる</text>'
      ]
    },
    {
      id: 'conjunctions', grade: '4',
      title: '接続詞（because / although / so / that）',
      core: '2つの文を「原因→結果」「逆接」「内容の箱」の矢印1本でつなぐ接着剤',
      trap: 'because と so を1つの文に両方入れてしまう（日本語の「〜なので、だから」の直訳ミス！）',
      why: '英語は「接着剤（接続詞）は2つの文のあいだに1個だけ」が鉄則。because(理由) / so(結果) / although(〜だけど逆接) は論理の矢印の向きで1発判別！',
      examTip: '前後が「同じ流れ」なら because / so、「逆の流れ（マイナス↔プラス）」なら although / but！',
      branches: [
        { tag: '理由(←)', en: 'I stayed home because it rained.', ja: '雨が降ったので家にいた（理由を後ろから説明）' },
        { tag: '結果(→)', en: 'It rained, so I stayed home.', ja: '雨が降った、だから家にいた（because と併用NG）' },
        { tag: '逆接(⇄)', en: 'Although he was tired, he studied hard.', ja: '疲れていたけれど、彼は一生懸命勉強した' }
      ],
      svgArgs: [
        '<rect x="20" y="36" width="90" height="36" rx="8" fill="#dbeafe" stroke="#2563eb"/>' +
        '<text x="65" y="58" text-anchor="middle" font-size="10" font-weight="bold" fill="#1e40af">文 A</text>' +
        '<rect x="130" y="32" width="80" height="44" rx="10" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>' +
        '<text x="170" y="51" text-anchor="middle" font-size="10" font-weight="bold" fill="#92400e">接着剤は</text>' +
        '<text x="170" y="66" text-anchor="middle" font-size="10" font-weight="bold" fill="#b45309">必ず1個!</text>' +
        '<rect x="230" y="36" width="90" height="36" rx="8" fill="#dcfce7" stroke="#16a34a"/>' +
        '<text x="275" y="58" text-anchor="middle" font-size="10" font-weight="bold" fill="#166534">文 B</text>' +
        '<text x="170" y="19" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e293b">順接(because/so) vs 逆接(although/but)</text>'
      ]
    },
    {
      id: 'indirect_q', grade: '3',
      title: '間接疑問文＆疑問詞＋to',
      core: '疑問文が大きな文のパーツに入ったら「疑問詞＋主語＋動詞」の普通語順に戻る',
      trap: 'I don’t know where does he live. のように do/does をそのまま残してしまう',
      why: '文全体が「〜を知らない」という普通の文なので、中身まで疑問文語順にする必要がない！さらに主語が同じなら「what to do（何をすべきか）」と短く圧縮できる。',
      examTip: 'know / tell / ask の後ろに what / where / how が来たら、即「疑問詞＋S＋V」か「疑問詞＋to V」を確認！',
      branches: [
        { tag: '間接疑問', en: 'I know where he lives.', ja: '彼がどこに住んでいるか知っている（does は消える！）' },
        { tag: '間接疑問2', en: 'Tell me what you want.', ja: 'あなたが何を欲しいか教えて（what + S + V）' },
        { tag: '疑問詞+to', en: 'I don’t know how to use this machine.', ja: 'この機械の使い方（どう使うべきか）がわからない' }
      ],
      svgArgs: [
        '<rect x="18" y="34" width="95" height="40" rx="8" fill="#f1f5f9" stroke="#64748b"/>' +
        '<text x="65" y="58" text-anchor="middle" font-size="11" font-weight="bold" fill="#334155">I know</text>' +
        '<rect x="122" y="28" width="200" height="52" rx="10" fill="#eef2ff" stroke="#4f46e5" stroke-width="2"/>' +
        '<text x="222" y="49" text-anchor="middle" font-size="11" font-weight="bold" fill="#3730a3">[ 疑問詞 + S + V ]</text>' +
        '<text x="222" y="67" text-anchor="middle" font-size="10" fill="#4338ca">where he lives（普通語順!）</text>' +
        '<text x="170" y="18" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e293b">文のパーツに入ったら疑問の語順は解除</text>'
      ]
    }
  ];


  var PREPOSITION_CORES = [
    {
      p: 'at', core: '一点（ピンポイントの点）',
      why: '地図上の小さな点・時計の針が指す一点。だから時刻も駅も「狙いを定める look at」も全部 at！',
      uses: ['at 7:00（時刻の1点）', 'at the station（地図の1点）', 'look at me（視線を1点に）'],
      svgArgs: ['<circle cx="170" cy="58" r="10" fill="#ef4444"/><line x1="120" y1="58" x2="154" y2="58" stroke="#ef4444" stroke-width="3"/><polygon points="158,58 148,52 148,64" fill="#ef4444"/><text x="170" y="94" text-anchor="middle" font-size="12" font-weight="bold" fill="#b91c1c">at ＝ 1点にピタッと狙う</text>', '前置詞atの図解']
    },
    {
      p: 'on', core: '接触（ピタッとくっつく）',
      why: '「上」ではなく「接触」！だから壁の絵(on the wall)・天井の虫(on the ceiling)・特定の曜日(on Sunday)・テレビ画面(on TV)まで全部 on！',
      uses: ['on the desk（机に接触）', 'on the wall（壁に接触）', 'on Sunday（カレンダーの1日に接触）'],
      svgArgs: ['<rect x="80" y="66" width="180" height="14" rx="4" fill="#94a3b8"/><rect x="145" y="42" width="50" height="24" rx="4" fill="#0284c7"/><text x="170" y="102" text-anchor="middle" font-size="12" font-weight="bold" fill="#0369a1">on ＝ 面にピタッと接触（壁・曜日も！）</text>', '前置詞onの図解']
    },
    {
      p: 'in', core: '枠の中（立体の空間・大きな時間）',
      why: '箱・都市・季節・年・言語など「大きな枠にすっぽり包まれている」感覚。',
      uses: ['in the box（箱の中）', 'in Tokyo / in Japan（広いエリアの中）', 'in summer / in 2027（広い時間枠の中）'],
      svgArgs: ['<rect x="110" y="24" width="120" height="62" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="3"/><circle cx="170" cy="55" r="14" fill="#2563eb"/><text x="170" y="106" text-anchor="middle" font-size="12" font-weight="bold" fill="#1d4ed8">in ＝ 枠の中にすっぽり包まれる</text>', '前置詞inの図解']
    },
    {
      p: 'to', core: '到達点（矢印のゴール→●）',
      why: '相手や目的地に「ピタッと届く」感覚。だから go to school も give it to her も「聞く先」の listen to music も全部 to！',
      uses: ['go to school（学校へ到達）', 'give a gift to her（彼女に届く）', 'listen to music（音に意識が届く）'],
      svgArgs: ['<line x1="70" y1="56" x2="238" y2="56" stroke="#16a34a" stroke-width="5"/><polygon points="248,56 232,46 232,66" fill="#16a34a"/><circle cx="262" cy="56" r="12" fill="#15803d"/><text x="170" y="96" text-anchor="middle" font-size="12" font-weight="bold" fill="#166534">to ＝ ゴールに到達する矢印 →●</text>', '前置詞toの図解']
    },
    {
      p: 'for', core: '向かう方向・目的（気持ちの矢印）',
      why: 'to は「到達」、for は「そっちへ向かっている（まだ届いていない）」。だから「〜を求めて(look for)」「〜のために(for you)」「〜の間ずっと(for 3 days)」に繋がります。',
      uses: ['leave for Tokyo（東京へ向かって出発）', 'wait for you（あなたを求めて待つ）', 'for three years（3年の長さにわたって）'],
      svgArgs: ['<line x1="70" y1="56" x2="220" y2="56" stroke="#f59e0b" stroke-width="5" stroke-dasharray="10,6"/><polygon points="234,56 216,46 216,66" fill="#f59e0b"/><circle cx="274" cy="56" r="12" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="4,3"/><text x="170" y="96" text-anchor="middle" font-size="12" font-weight="bold" fill="#b45309">for ＝ 目標へ向かう方向・目的（未到達）</text>', '前置詞forの図解']
    },
    {
      p: 'from', core: '起点（そこから離れる ●→）',
      why: '出発点・出どころから離れていく矢印。「出身(from Japan)」「開始(from 9)」「違い(different from＝離れている)」まで1本化！',
      uses: ['from Japan（日本が出発点）', 'from 9 to 5（9時から5時まで）', 'be different from（〜から離れて違う）'],
      svgArgs: ['<circle cx="84" cy="56" r="12" fill="#7c3aed"/><line x1="98" y1="56" x2="250" y2="56" stroke="#7c3aed" stroke-width="5"/><polygon points="262,56 244,46 244,66" fill="#7c3aed"/><text x="170" y="96" text-anchor="middle" font-size="12" font-weight="bold" fill="#5b21b6">from ＝ 起点から離れていく ●→</text>', '前置詞fromの図解']
    },
    {
      p: 'by', core: 'すぐそば（近接）',
      why: '「すぐそばにある」が核！だから「窓のそば(by the window)」「電車をそばに置いて移動(by train)」「5時のそばまでに(by 5:00)」「そばでやった行為者(written by him)」全部1つ！',
      uses: ['by the window（窓のそば）', 'by bus / by train（手段）', 'by five o\'clock（5時までに・期限）'],
      svgArgs: ['<rect x="118" y="34" width="44" height="44" rx="6" fill="#94a3b8"/><circle cx="192" cy="56" r="16" fill="#0ea5e9"/><text x="170" y="102" text-anchor="middle" font-size="12" font-weight="bold" fill="#0369a1">by ＝ すぐそば（場所・手段・期限・行為者）</text>', '前置詞byの図解']
    },
    {
      p: 'with', core: '一緒に（同伴・道具・付帯）',
      why: 'いつも隣に一緒にいる感覚。「友達と一緒に(with friends)」「ペンを一緒に持って書く(with a pen)」「青い目を持った少女(a girl with blue eyes)」。',
      uses: ['play with friends（友達と一緒に）', 'write with a pen（ペンを使って）', 'a dog with long ears（長い耳を持った犬）'],
      svgArgs: ['<circle cx="144" cy="56" r="18" fill="#10b981"/><circle cx="196" cy="56" r="18" fill="#34d399"/><line x1="162" y1="56" x2="178" y2="56" stroke="#065f46" stroke-width="4"/><text x="170" y="102" text-anchor="middle" font-size="12" font-weight="bold" fill="#047857">with ＝ 一緒にセット（同伴・道具）</text>', '前置詞withの図解']
    },
    {
      p: 'of', core: '結びつき・一部（〜の中身/所属）',
      why: '全体と一部がくっついている関係。「友達の1人(one of my friends)」「お茶1杯(a cup of tea)」「木でできた(made of wood)」。',
      uses: ['one of my friends（友達の中の1人）', 'a cup of tea（お茶の入ったカップ）', 'be proud of（〜を誇りに思う）'],
      svgArgs: ['<circle cx="170" cy="54" r="30" fill="#e0e7ff" stroke="#4f46e5" stroke-width="2"/><circle cx="170" cy="54" r="11" fill="#4f46e5"/><text x="170" y="104" text-anchor="middle" font-size="12" font-weight="bold" fill="#3730a3">of ＝ 全体の一部・深い結びつき</text>', '前置詞ofの図解']
    },
    {
      p: 'about', core: 'まわり（周辺・およそ）',
      why: '中心のまわりをぐるっと囲む感覚。だから「〜の周辺の話(talk about)」「10分の前後(about 10 minutes)」が1つで理解できます！',
      uses: ['talk about music（音楽のまわりを話す）', 'about ten minutes（約10分）', 'How about you?（あなたの周りはどう？）'],
      svgArgs: ['<circle cx="170" cy="54" r="28" fill="none" stroke="#ec4899" stroke-width="3" stroke-dasharray="6,4"/><circle cx="170" cy="54" r="10" fill="#ec4899"/><text x="170" y="104" text-anchor="middle" font-size="12" font-weight="bold" fill="#be185d">about ＝ 中心のまわり（話題・およそ）</text>', '前置詞aboutの図解']
    },
    {
      p: 'into', core: '外から中へ飛び込む（in + to）',
      why: 'to（矢印）＋ in（中）＝「外から中へ入る動き」や「別の姿への変化」。',
      uses: ['go into the room（部屋の中へ入る）', 'turn into ice（氷に変わる）', 'jump into the pool（プールに飛び込む）'],
      svgArgs: ['<rect x="170" y="26" width="100" height="58" rx="8" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/><line x1="76" y1="55" x2="206" y2="55" stroke="#2563eb" stroke-width="4"/><polygon points="216,55 200,46 200,64" fill="#2563eb"/><text x="170" y="104" text-anchor="middle" font-size="12" font-weight="bold" fill="#1d4ed8">into ＝ 外から中へ入る動き</text>', '前置詞intoの図解']
    },
    {
      p: 'out of', core: '中から外へ出る（into の逆）',
      why: '枠の中から外へ飛び出す動き。だから「外に出る(go out of)」「使い切って外になる(run out of)」に繋がります！',
      uses: ['go out of the room（部屋から外へ出る）', 'run out of time（時間切れになる）', 'look out of the window（窓の外を見る）'],
      svgArgs: ['<rect x="70" y="26" width="100" height="58" rx="8" fill="#fee2e2" stroke="#ef4444" stroke-width="2"/><line x1="126" y1="55" x2="254" y2="55" stroke="#ef4444" stroke-width="4"/><polygon points="264,55 248,46 248,64" fill="#ef4444"/><text x="170" y="104" text-anchor="middle" font-size="12" font-weight="bold" fill="#b91c1c">out of ＝ 中から外へ出る・尽きる</text>', '前置詞out ofの図解']
    }
  ];


  var VERB_CHARACTERS = [
    {
      v: 'take', charName: '🦸 選んで自分のものにする「こだわりのハンター」',
      core: 'たくさんある中から「これ！」と選んで手元に取る',
      why: '「取る・乗る・時間がかかる・写真を撮る」全部「選んで自分の手元に取る」1つのキャラ！',
      phrasals: [
        { en: 'take care of', ja: '〜の世話をする', logic: '注意(care)を手元に取って離さない' },
        { en: 'take off', ja: '脱ぐ／離陸する', logic: '体や地面から離す(off)ように取る' },
        { en: 'take a picture', ja: '写真を撮る', logic: '景色を選んでカメラに収める' },
        { en: 'take a bus', ja: 'バスに乗る', logic: '移動手段としてバスを選ぶ' }
      ]
    },
    {
      v: 'get', charName: '🧲 なかったものを手に入れる「変化のマグネット」',
      core: '「なかった状態 → ある状態」へ手に入れる・変わる',
      why: '買う・もらう・着く・〜になる、すべて「0→1の変化を手に入れる」イメージ1つ！',
      phrasals: [
        { en: 'get up', ja: '起きる', logic: '寝た状態から上(up)の状態へ変化' },
        { en: 'get to', ja: '〜に到着する', logic: '目的地(to)を手に入れる＝着く' },
        { en: 'get tired', ja: '疲れる', logic: '元気→疲れた状態へ変わる' },
        { en: 'get along with', ja: '〜と仲良くやる', logic: '一緒に沿って(along)進む状態を得る' }
      ]
    },
    {
      v: 'have', charName: '🎒 自分のテリトリーに持つ「懐の広いオーナー」',
      core: 'モノ・予定・経験・食事を自分の範囲に「持っている」',
      why: '「食べる(have lunch)」「開催する(have a party)」も「自分の時間の中に持つ」感覚！',
      phrasals: [
        { en: 'have a good time', ja: '楽しい時間を過ごす', logic: '楽しい時間を自分のものとして持つ' },
        { en: 'have to', ja: '〜しなければならない', logic: 'やるべきこと(to)を背負って持っている' },
        { en: 'have a cold', ja: '風邪をひいている', logic: '風邪という状態を体の中に持っている' }
      ]
    },
    {
      v: 'make', charName: '🛠️ 力を加えて生み出す「情熱のクリエイター」',
      core: '材料や相手に力を加えて、新しい状態・モノを作り出す',
      why: '料理だけでなく「友達を作る」「約束する」「〜を嬉しくさせる」も全部「生み出す力」！',
      phrasals: [
        { en: 'make friends with', ja: '〜と友達になる', logic: '友達という関係を新しく作り出す' },
        { en: 'make sure', ja: '確かめる', logic: '確実な(sure)状態を作り出す' },
        { en: 'make me happy', ja: '私を幸せにする', logic: '私を幸せな状態に作り変える' }
      ]
    },
    {
      v: 'keep', charName: '🛡️ 状態をずっと守り抜く「鉄壁のガードマン」',
      core: '今の状態を変えずにずっと保ち続ける',
      why: '「飼い続ける」「黙っている」「やり続ける」全部「そのままキープする」1本化！',
      phrasals: [
        { en: 'keep ~ing', ja: '〜し続ける', logic: '〜している状態をずっと保つ' },
        { en: 'keep quiet', ja: '静かにしている', logic: '静かな状態をキープする' },
        { en: 'keep a diary', ja: '日記をつける', logic: '毎日書き続けて維持する' }
      ]
    },
    {
      v: 'put', charName: '📦 ある場所へポンと置く「整理のプロ」',
      core: 'モノや状態を特定の位置へピタッと置く',
      why: '「着る(put on)」も「服を体の上にピタッと置く」と考えると一発で納得！',
      phrasals: [
        { en: 'put on', ja: '（服を）着る／身につける', logic: '服を体の上に接触(on)させて置く' },
        { en: 'put off', ja: '延期する', logic: '予定を今の位置から離して(off)置く' },
        { en: 'put away', ja: '片づける', logic: '目の前から離れた場所(away)へ置く' }
      ]
    },
    {
      v: 'give', charName: '🎁 相手へポンと手渡す「気前のいいサンタ」',
      core: '自分の手元から相手・外へ渡す',
      why: '「あきらめる(give up)」も「手元の執着を天へポンと渡してしまう」イメージ！',
      phrasals: [
        { en: 'give up', ja: 'あきらめる', logic: '完全に(up)手放して渡してしまう' },
        { en: 'give a speech', ja: 'スピーチをする', logic: '自分の言葉を聴衆へ届ける' },
        { en: 'give back', ja: '返す', logic: '元の持ち主へ戻す(back)ように渡す' }
      ]
    },
    {
      v: 'turn', charName: '🔄 くるっと向き・状態を変える「スイッチ職人」',
      core: '軸を中心にくるっと回転させる・切り替える',
      why: '右に曲がる(turn right)も電気をつける(turn on＝つまみを回す)も全部「回転」！',
      phrasals: [
        { en: 'turn on / off', ja: '（電気を）つける／消す', logic: 'スイッチを回して接触(on)/遮断(off)' },
        { en: 'turn right', ja: '右に曲がる', logic: '進行方向を右へくるっと変える' },
        { en: 'turn into', ja: '〜に変わる', logic: 'くるっと別の姿の中へ(into)変化' }
      ]
    },
    {
      v: 'come', charName: '🤝 話し手・相手の方へ近づく「お迎えナビ」',
      core: '今いる中心（話し手・聞き手）に向かって近づく',
      why: '「行く」と訳す I\'m coming! も「相手の方へ近づく」から come を使います！',
      phrasals: [
        { en: 'come from', ja: '〜出身である', logic: '故郷(from)から今ここへ来ている' },
        { en: 'come true', ja: '（夢が）かなう', logic: '夢が現実(true)の方へ近づいて実現' },
        { en: 'come back', ja: '戻ってくる', logic: '元の場所(back)へ近づいて帰る' }
      ]
    },
    {
      v: 'go', charName: '🚀 今いる場所から離れて進む「冒険ロケット」',
      core: '今いる基準点から離れてどこかへ進む・進行する',
      why: '「買い物に行く(go shopping)」「うまくいく(go well)」全部「離れて前へ進む」感覚！',
      phrasals: [
        { en: 'go shopping', ja: '買い物に行く', logic: '買い物という行為へ進んでいく' },
        { en: 'go on', ja: '続ける／起こる', logic: 'そのまま接触(on)して前へ進み続ける' },
        { en: 'go out', ja: '外出する／（火が）消える', logic: '中から外(out)へ離れていく' }
      ]
    }
  ];

  // Helper for Phase 108 (S3/S7): detect matching core logic from any English sentence

  var CORE_QUIZZES = {
    present_perfect: [
      { q: "「昨日、京都に行った」に have been (現在完了) が使えない「本当の理由」は？", opts: ["yesterday は必ず文頭に置く決まりだから","現在完了は「今」を含むので yesterday と矛盾するから","過去の場所への移動は常に過去形しか使えないから","go の過去分詞は been ではなく went を使うから"], ans: 1, why: "現在完了の核は「過去→今へ迫る矢印」。今と切り離された過去の一点（yesterday / ago）とは絶対に同居できません！" },
      { q: "I have lost my key. が単なる過去形 I lost my key. と違うニュアンスは？", opts: ["昔なくしたが、今はもう手元に見つかっている","これからカギをなくしそうだという予測を表す","なくした結果、今も手元にカギがないとつながる","とても大切なカギだったことを強く伝えている"], ans: 2, why: "have（今持っている）＋ lost（なくした状態）＝「今も手元にない！」がコア。過去形は過去の事実を言うだけで今は不明です。" },
      { q: "I have lived here ( ) five years. の空欄に入る前置詞とその理由は？", opts: ["since（数字の前は必ず since を使うから）","at（5年間という1つの時点を指し示すから）","ago（過去から現在までを数える表現だから）","for（5年間という「幅・長さ」を表すから）"], ans: 3, why: "since は「起点（〜以来ずっと）」、for は「期間の幅（〜の間）」。five years は幅なので for が正解です！" }
    ],
    past_distance: [
      { q: "丁寧な依頼で Can you help me? より Could you help me? が丁寧になる理由は？", opts: ["過去形の「距離感」で控えめな丁寧さを出せるから","過去の出来事について相手にお願いしているから","could は目上の人にだけ使う専用の助動詞だから","can より文字数が多く改まった響きになるから"], ans: 0, why: "過去形のコアイメージは「現在との距離感」。時間だけでなく「相手との心の距離」をとることで丁寧な敬語になります！" },
      { q: "「もし今お金があれば（現実は無い）」を表すとき If I ( ) enough money now, ... と過去形を使う理由は？", opts: ["昨日お金をなくした過去の事実を述べているから","if の後ろはどんなときも過去形にする決まりだから","現実から離れた「もしも」の距離感を過去形で表すから","文末に now があると現在形は並べて使えないから"], ans: 2, why: "過去形の「距離感」は、時間・心理だけでなく「現実との距離（仮定法）」にも1本でつながります！" },
      { q: "My brother ( ) soccer yesterday. に入る形と理由は？", opts: ["has played（昨日の出来事は今に近いと感じるから）","played（yesterday が今と切れた過去を示すから）","plays（普段の習慣や繰り返しの行動を表すから）","is playing（昨日やっていた動作を強調するから）"], ans: 1, why: "yesterday / last week / 〜 ago は「今と距離がある過去」。迷わず過去形を選びます！" }
    ],
    to_vs_ing: [
      { q: "enjoy の後ろに to play ではなく playing (-ing) が来る「本当の理由」は？", opts: ["enjoy は母音で始まるので -ing が続く決まりだから","to play にすると文全体が長くなり読みにくいから","動詞の後ろはいつでも -ing を置くのが基本だから","今まさにやっているリアルな体験でないと楽しめないから"], ans: 3, why: "to は「これから向かう未来の矢印」、-ing は「躍動感あるリアルな行動」。楽しむ・終える(finish)・やめる(stop)はリアルな行動なので -ing です！" },
      { q: "want / hope / decide の後ろが to 不定詞になる理由は？", opts: ["気持ちを表す動詞は決まって後ろに to を置くから","「これから〜する」未来志向と矢印の to が合うから","-ing は現在進行形の文の中でしか使えないから","後ろに動詞を続けるときは必ず to を挟むから"], ans: 1, why: "want(したい)・hope(望む)・decide(決める)・plan(計画する)はすべて「未来へ向かう矢印」＝ to 不定詞が自然につながります！" },
      { q: "He stopped ( ) a book. が「本を読むのをやめた」になるのはどっち？", opts: ["reading（やっていた動作 -ing を止める）","to read（本を読む行為そのものをやめる）","read（動詞の原形をそのまま後ろに置く）","reads（主語に合わせて三単現の s を付ける）"], ans: 0, why: "stop -ing＝「やっていた行動(-ing)をやめる」。stop to V＝「Vする方向(to)へ向かうために立ち止まる」と核イメージで一発区別できます！" }
    ],
    modals: [
      { q: "助動詞の確信度（〜に違いない → 〜かもしれない）を高い順に並べると？", opts: ["may → must → might → should","might → may → should → must","must → should → may → might","should → might → must → may"], ans: 2, why: "must(99%圧力) ＞ should(80%当然) ＞ may(50%五分五分) ＞ might(30%控えめ) の確信度メーターで1本化できます！" },
      { q: "「〜してはいけない（禁止）」は must not、「〜する必要はない」は don’t have to。この違いの理由は？", opts: ["must not は書き言葉、don’t have to は話し言葉だから","どちらも同じ禁止の意味で自由に言い換えられるから","don’t have to は過去の文だけで使う表現だから","must not は強い禁止、don’t have to は不要だから"], ans: 3, why: "英検最頻出の罠！must not＝強い禁止、don’t have to＝「〜しなくてもOK（不要）」と核から区別しましょう。" },
      { q: "He ( ) be tired because he ran 10 km.「10km走ったから疲れているに違いない」に入るのは？", opts: ["can（走れるだけの体力や能力があるから）","must（根拠があり確信度が非常に高いから）","should not（10km走っても疲れるべきでないから）","need（これから休む必要があると示すから）"], ans: 1, why: "must の核は「避けられない圧力」。行動なら「〜すべき」、推量なら「〜に違いない（99%）」と1つの核から出てきます！" }
    ],
    passive: [
      { q: "受動態（be + 過去分詞）をネイティブがわざわざ使う「本当の理由」は？", opts: ["文を長くしてフォーマルで丁寧な印象にするため","誰が行動したかを必ず文の最後に強調したいため","「された側」を主役にして文頭で目立たせたいため","ふつうの過去形と見た目をはっきり区別するため"], ans: 2, why: "英語は「一番言いたい主役を文頭に置く」言語。English is spoken... は「英語」を主役にしたいから受動態になります！" },
      { q: "This temple ( ) 500 years ago. に入る正しい形は？", opts: ["was built（建てられる側＋500年前で過去受動態）","built（お寺が自分で建てたという意味になる）","is built（500年前という過去なのに現在形になる）","was building（建てている最中の進行形になる）"], ans: 0, why: "主語(This temple)が「する側」か「される側」かを1秒確認＋ago(過去) → was built！" },
      { q: "be interested in 〜 の後ろに by ではなく in を使う理由は？", opts: ["interested はスペルの都合で by を続けにくいから","受動態の後ろはどの動詞でも in に言い換えられるから","by は人の名前以外に使うと文法エラーになるから","興味の「枠の中(in)」に入り込んだ状態を表すから"], ans: 3, why: "受動態は「by だけ」と丸暗記しないのが関メソッド！in（中に入る）・with（一緒）・of（材料）など前置詞の核で納得できます。" }
    ],
    relative: [
      { q: "英語の関係代名詞（a boy who plays tennis）が「後ろから前に修飾する」理由は？", opts: ["日本語の語順とわざと逆にするための文法だから","結論を先に言い、あとから詳しい説明を足す語順だから","who は必ず文のちょうど真ん中に置く決まりだから","スポーツなどの話題は文の後半に回すのがルールだから"], ans: 1, why: "名詞をポンと置いてから「どんな名詞か」を後ろから矢印で補足するのが英語の鉄則。頭から前から訳せば長文スピードが倍増します！" },
      { q: "The book ( ) I bought yesterday was interesting. の空欄に入るのは？", opts: ["who（本を買ったのが人である I だから）","whose（自分の所有物であることを表すから）","which / that（先行詞がモノ book だから）","where（本を買った場所を説明するから）"], ans: 2, why: "見るのは直前の名詞（先行詞）だけ！人なら who、モノなら which（どちらも that 可）と1秒で決まります。" },
      { q: "The girl who is talking with Ken is my sister. で who が省略できない理由は？", opts: ["who の直後に動詞 is があり主語の役割だから","girl が人を表す名詞なので省略できないから","現在進行形が使われている文では省略不可だから","文全体が短く省略すると意味が通じにくいから"], ans: 0, why: "直後に動詞が来る「主格」は文の骨格なので省略NG！直後に「主語＋動詞」が来る「目的格」は省略OKです。" }
    ],
    if_when_present: [
      { q: "If it rains tomorrow, we will stay home. で明日のことなのに rains（現在形）を使う理由は？", opts: ["天気を表す文では助動詞 will を使えないから","tomorrow がある文は現在形にする決まりだから","rain は未来の助動詞と並べて置けないから","if 節は「そうなった前提（仮の今）」で考えるから"], ans: 3, why: "「もし明日雨が降ったら（降った前提の世界で）→家にいよう(will)」。条件・時の副詞節（if / when）は仮の今＝現在形がネイティブ感覚です！" },
      { q: "I will call you when I ( ) at the station. の空欄に入るのは？", opts: ["will arrive（これからの未来なので will を足す）","arrive（時の条件節 when の中なので現在形）","arrived（まだ着いていないが過去形で表す）","arriving（動詞ではなく分詞の形をそのまま置く）"], ans: 1, why: "主節に will call があり、when 節が「〜するとき」という時の条件なら現在形 arrive が正解です！" },
      { q: "では I don’t know if he will come tomorrow.「明日彼が来るかどうか」に will come が使える理由は？", opts: ["動詞 know の後ろは決まって will を置くから","主語が三人称単数の he なので will が要るから","この if は「〜かどうか」の名詞のまとまりだから","前に否定の don’t があるので未来形にできるから"], ans: 2, why: "英検3級〜準2級の超重要ワザ！「もし〜なら」の if は現在形、「〜かどうか」の if は素直に未来形 will を使います！" }
    ],
    articles: [
      { q: "冠詞 a/an と the の決定的な違いを1言でいうと？", opts: ["a/an＝どれか1つ、the＝お互い1つに決まる","a/an＝小さいもの、the＝大きくて目立つもの","a/an＝1回目の登場、the＝3回目以降の登場","a/an＝単数専用、the＝複数名詞だけに付く"], ans: 0, why: "a/an は「初めて出てくる1つ（まだどれか決まっていない1つ）」、the は「さっき出た・目の前にある・世界で1つなど、お互いに1つに決まるもの」につけます。例：I bought a book.（本を1冊買った）→ The book was fun.（その本は面白かった）／the sun（太陽）／the tallest（一番背が高い）。" },
      { q: "Close the door, please. で初めて話題に出たドアでも the を使う理由は？", opts: ["door の前にはどんなときも the を付けるから","命令文の中では不定冠詞 a を使えないから","ドアは部屋に必ず1枚だけという決まりだから","同じ部屋にいてどのドアか1つに特定できるから"], ans: 3, why: "「2回目から the」と丸暗記すると解けない代表例！目の前にあってお互い共通認識できるなら初回から the です。" },
      { q: "play the piano には the があるのに、play tennis に the がない理由は？", opts: ["ピアノは高価な道具でテニスは身近な遊びだから","ピアノは手で触る「物」だから the、テニスはスポーツ・活動だから冠詞なし","室内で行う活動には the を付ける決まりだから","piano は単数で tennis は複数扱いになるから"], ans: 1, why: "楽器は「目の前のピアノやバイオリンを前にして弾く」ように特定の1台（物）を思い浮かべるので the をつけます（play the piano / play the violin）。一方、スポーツやゲームは「テニス・サッカー・チェスをする」という活動そのものを表すので冠詞はつけません（play tennis / play soccer / play chess）。" }
    ],
    comparison: [
      { q: "最上級に必ず the（the highest / the most popular）がつく「本当の理由」は？", opts: ["最上級は語が長くなるのでバランス上 the を足すから","比較級と見た目で見分けやすくするためだけに付くから","頂点（No.1）は1つに特定でき the の核と合うから","山や国など固有名詞とセットで使うことが多いから"], ans: 2, why: "冠詞 the の核は「1つに特定できる」！一番高い・一番人気は1つに決まるので自然と the がつきます。" },
      { q: "My bag is ( ) than yours.「私のカバンはあなたのより重い」に入る正しい形は？", opts: ["heavier（than があり2つを比べる比較級）","the heaviest（3つ以上の中で一番を表す形）","heavy（原級のまま than と並べて比べる）","more heavy（y で終わる語は more を付ける）"], ans: 0, why: "後ろに than があるので、2つを比べるときに使う比較級（-er / more）を選びます。heavy は y を i に変えて heavier です。" },
      { q: "Soccer is one of the most popular ( ) in the world. の空欄に入るのは？", opts: ["sport（前に one があるので単数形にする）","sporting（動名詞にして競技の意味を出す）","a sport（単数扱いなので冠詞 a を入れる）","sports（one of the 最上級＋複数名詞の形）"], ans: 3, why: "「たくさんある人気スポーツの中の1つ」なので後ろは必ず複数形 sports！英検3級〜準2級の超鉄板です。" }
    ],
    participle: [
      { q: "「私はその本に興味を持った」が I was interested in the book. と -ed になる理由は？", opts: ["過去の出来事なので動詞を過去形にしただけだから","本から興味を「受けた側」なので過去分詞だから","人の気持ちを表すときは常に -ed にする決まりだから","interesting はモノを主語にしないと使えないから"], ans: 1, why: "interest の本来の意味は「〜に興味を持たせる」。本がさせる側(-ing)、私はさせられた側(-ed)と核で一発理解！" },
      { q: "The language ( ) in Brazil is Portuguese.「ブラジルで話されている言語」に入るのは？", opts: ["speaking（言語が自分で話す能動の意味になる）","speak（動詞の原形を後ろから名詞に続ける）","spoken（言語は話される側なので過去分詞）","spoke（過去形を使って後ろから名詞を飾る）"], ans: 2, why: "直前の名詞 language が「話す側」か「話される側」かを1秒確認 → 話される側なので過去分詞 spoken！" },
      { q: "Who is the girl ( ) the piano over there?「あそこでピアノを弾いている少女」に入るのは？", opts: ["playing（少女は弾く側なので現在分詞 -ing）","played（少女が弾かれる側の意味になってしまう）","plays（主語に合わせて三単現の動詞を並べる）","play（動詞の原形をそのまま後ろから修飾する）"], ans: 0, why: "少女は「弾いている（能動・躍動感）」側なので playing！" }
    ],
    five_patterns: [
      { q: "This music makes me ( ).「この音楽は私を幸せにする」の空欄に入る品詞と理由は？", opts: ["happily（動詞 makes を飾る副詞を後ろに置く）","happiness（幸せという名詞をそのまま置く）","to happy（補語の前に必ず to を補ってつなぐ）","happy（me ＝ happy の状態を作る形容詞）"], ans: 3, why: "make O C の核は「O ＝ C の状態にする」。私＝幸せな状態（形容詞 happy）が正解です！" },
      { q: "My father bought ( ) a new bike.「父は私に新しい自転車を買ってくれた」の語順理由は？", opts: ["to me（人の前には必ず前置詞 to を置くから）","me（SVOO＝「人＋モノ」の順で並べるから）","for me（モノより前に for me を置く決まりだから）","my（後ろの自転車にかかる所有格を置くから）"], ans: 1, why: "SVOO は「動詞＋人＋モノ」の語順。モノを先に置いたら bought a new bike for me（相手のため＝for）に変わります！" },
      { q: "Please keep the room clean.「部屋をきれいにしておいて」で clean が来る理由は？", opts: ["clean は動詞を修飾する副詞として働くから","keep の後ろは必ず動詞の原形を置く決まりだから","the room ＝ clean の状態を保つ SVOC だから","命令文のときは最後を形容詞で終えるルールだから"], ans: 2, why: "keep の核は「そのままの状態を保つ」。keep O C（O＝C の状態を保つ）は英検語順問題の大定番！" }
    ],
    conjunctions: [
      { q: "「雨が降っていたので、だから家にいた」を Because it rained, so I stayed home. としてはいけない理由は？", opts: ["2つの文をつなぐ接続詞は1個だけという鉄則があるから","so は文の真ん中に置くと文法エラーになる単語だから","because は必ず文の後半に置かなければならないから","rain と stay は同じ文の中で並べて使えないから"], ans: 0, why: "日本語の「〜なので、だから」につられて接続詞を2個入れるのは超頻出ミス！because か so のどちらか1個だけ使います。" },
      { q: "( ) it was very cold, they went swimming.「とても寒かったけれど泳ぎに行った」に入るのは？", opts: ["Because（寒いから泳ぐ、と順接の理由になる）","So（文頭に置いて2つの文をつなぐ働きをする）","If（もし寒ければという仮定の条件を表す）","Although（寒い↔泳ぐ、という逆接の流れだから）"], ans: 3, why: "前後の文が「プラス↔マイナス」の逆の流れなら迷わず although（〜だけれども）！" },
      { q: "I think ( ) she is a great singer. の that の役割は？", opts: ["遠くのものを「あれ」と指さす指示代名詞の働き","後ろの文を「〜ということ」の名詞の箱にする接着剤","前の名詞を後ろから詳しく説明する関係代名詞の働き","直後の内容を強く言い切るためだけに添える飾り"], ans: 1, why: "think / know / hope の後ろの that は「内容の箱」。会話では省略されることも多いです！" }
    ],
    indirect_q: [
      { q: "「彼がどこに住んでいるか知っていますか？」の正しい英語と理由は？", opts: ["Do you know where does he live?（疑問文なので does を残す）","Do you know where lives he?（疑問詞の直後に動詞を置く）","Do you know where he lives?（文の中は疑問詞＋S＋V）","Do you know where did he lives?（丁寧にするため過去にする）"], ans: 2, why: "文全体はすでに Do you know ...? で疑問文。中身のパーツは普通の語順（where he lives）に戻します！" },
      { q: "I don’t know ( ) to do next.「次に何をすべきかわからない」に入るのは？", opts: ["what（do の目的語「何を」が欠けているから）","how（やり方を聞くので how to do で完成する）","where（次に行く場所を聞く表現だから）","when（次に行動する時刻を聞く表現だから）"], ans: 0, why: "「何をするか」は what to do、「どうやるか」は how to do it！目的語の有無が勝負の分かれ目です。" },
      { q: "Can you tell me ( ) the station is?「駅がどこにあるか教えてくれますか？」の語順は？", opts: ["where is（疑問文なので be 動詞を前に出す）","that（場所を尋ねるときも that でつなぐ）","what（駅の場所を聞くときは what を使う）","where（疑問詞＋主語＋be動詞の普通語順）"], ans: 3, why: "間接疑問文は be動詞でも同じ！where is the station? → where the station is に戻します。" }
    ]
  };


  var WORD_EPISODES = [
    { w: 'important', ja: '重要な', root: 'im(中に) + port(運ぶ) → 心の中に運び込むほど大切', memoryHook: 'airport(空港)の port＝運ぶ。頭の中に必ず運んでおくべきこと！', collocations: [{ en: 'important for us', ja: '私たちにとって重要' }, { en: 'an important role', ja: '重要な役割' }] },
    { w: 'experience', ja: '経験・経験する', root: 'ex(外へ) + peri(試す) → 外の世界に出て試したこと', memoryHook: 'experiment(実験)の親戚。机の上ではなく外で試して得るのが experience！', collocations: [{ en: 'a good experience', ja: '良い経験' }, { en: 'experience Japanese culture', ja: '日本文化を体験する' }] },
    { w: 'environment', ja: '環境', root: 'en(中に) + viron(ぐるっと囲む) → 自分を取り囲むすべて', memoryHook: '英検3級長文＆英作文の超頻出語！protect the environment は丸ごと相棒セットで暗記。', collocations: [{ en: 'protect the environment', ja: '環境を守る' }, { en: 'environmental problems', ja: '環境問題' }] },
    { w: 'volunteer', ja: 'ボランティア・志願する', root: 'vol(意志) + eer(人) → 自分の意志で動く人', memoryHook: 'will(意志)の親戚。命令されてではなく自分から手を挙げる人！', collocations: [{ en: 'volunteer work', ja: 'ボランティア活動' }, { en: 'work as a volunteer', ja: 'ボランティアとして働く' }] },
    { w: 'culture', ja: '文化', root: 'cult(耕す) → 人の心や土地を耕して育てたもの', memoryHook: 'agriculture(農業)の親戚。土を耕す→心を耕す＝文化！', collocations: [{ en: 'traditional culture', ja: '伝統文化' }, { en: 'different cultures', ja: '異文化' }] },
    { w: 'decide', ja: '決める', root: 'de(離す) + cide(切る) → 迷いをスパッと切り落とす', memoryHook: 'scissors(はさみ)と同じ「切る」の語源。未来の決断なので後ろは to 不定詞！', collocations: [{ en: 'decide to go', ja: '行くと決める' }, { en: 'make a decision', ja: '決定する' }] },
    { w: 'prepare', ja: '準備する', root: 'pre(前もって) + pare(整える) → 事前に並べて整える', memoryHook: 'pre＝前(previewと同じ)。「〜に備えて準備する」は方向 for を相棒に！', collocations: [{ en: 'prepare for the test', ja: 'テストの準備をする' }, { en: 'prepare dinner', ja: '夕食を準備する' }] },
    { w: 'protect', ja: '守る・保護する', root: 'pro(前で) + tect(覆う) → 前に立って屋根のように覆い守る', memoryHook: '「〜から守る」は分離の from とセット！protect A from B は英検鉄板。', collocations: [{ en: 'protect animals', ja: '動物を守る' }, { en: 'protect A from B', ja: 'AをBから守る' }] },
    { w: 'introduce', ja: '紹介する・導入する', root: 'intro(中へ) + duce(導く) → 輪の中へ導き入れる', memoryHook: '「AをBに紹介する」は到達点の to を使い introduce A to B！', collocations: [{ en: 'introduce myself', ja: '自己紹介する' }, { en: 'introduce A to B', ja: 'AをBに紹介する' }] },
    { w: 'promise', ja: '約束する・約束', root: 'pro(前へ) + mise(送る) → 未来へ向けて言葉を送り出す', memoryHook: '未来への約束なので後ろは必ず矢印の to（promise to V）！', collocations: [{ en: 'keep a promise', ja: '約束を守る' }, { en: 'promise to call', ja: '電話すると約束する' }] },
    { w: 'borrow', ja: '（無料で）借りる', root: '手元に「もらう・借りてくる」方向', memoryHook: '英検最頻出の混同ペア！borrow＝借りる(from)、lend＝貸す(to)。「ボロを借りる」で一発区別！', collocations: [{ en: 'borrow a book from', ja: '〜から本を借りる' }, { en: 'May I borrow your pen?', ja: 'ペンを借りてもいい？' }] },
    { w: 'lend', ja: '貸す', root: '相手へ「差し出す・渡す」方向', memoryHook: 'lend は相手(to)へ渡す！lend me a pen ＝ lend a pen to me の書き換えも頻出。', collocations: [{ en: 'lend a hand', ja: '手を貸す' }, { en: 'lend A to B', ja: 'AをBに貸す' }] },
    { w: 'remember', ja: '覚えている・思い出す', root: 're(再び) + member(心にとどめる) → 心に再び呼び戻す', memoryHook: 'to V＝「これから忘れず〜する」、-ing＝「過去に〜したことを覚えている」とコアで一発！', collocations: [{ en: 'remember to lock', ja: '忘れずに鍵をかける' }, { en: 'I remember meeting him', ja: '彼に会ったのを覚えている' }] },
    { w: 'forget', ja: '忘れる', root: 'for(離れて) + get(掴む) → 掴んでいたものを手放す', memoryHook: 'get(手に入れる)の逆で手放すイメージ。Don’t forget to 〜 は会話問題の大定番！', collocations: [{ en: 'forget to bring', ja: '持ってくるのを忘れる' }, { en: 'never forget', ja: '決して忘れない' }] },
    { w: 'arrive', ja: '到着する', root: 'ar(〜へ) + rive(岸) → 船が向こう岸にたどり着く', memoryHook: 'river(川)の親戚！狭い地点は arrive at、広い街や国は arrive in。', collocations: [{ en: 'arrive at the station', ja: '駅に着く' }, { en: 'arrive in Tokyo', ja: '東京に着く' }] },
    { w: 'reach', ja: '〜に着く・手が届く', root: '腕を伸ばして目的地にピタッと触れる', memoryHook: 'arrive at と違い、reach は前置詞なしでそのまま場所を置ける（reach the station）！', collocations: [{ en: 'reach the top', ja: '頂上に着く' }, { en: 'reach the station', ja: '駅に着く' }] },
    { w: 'believe', ja: '信じる', root: 'be + lieve(愛する・大切にする) → 心から大切にして信じる', memoryHook: 'love の親戚！believe in 〜 は「存在や価値を心の奥まで信じる」。', collocations: [{ en: 'believe in yourself', ja: '自分を信じる' }, { en: 'I believe that ...', ja: '〜だと信じている' }] },
    { w: 'imagine', ja: '想像する', root: 'image(絵・像) + ine(動詞化) → 頭の中に絵を描く', memoryHook: '頭の中でリアルに映像を再生する動詞なので、後ろは -ing（imagine living there）！', collocations: [{ en: 'imagine a world', ja: '世界を想像する' }, { en: 'Can you imagine?', ja: '想像できる？' }] },
    { w: 'explain', ja: '説明する', root: 'ex(外へ) + plain(平らにする) → デコボコを平らにして分かりやすくする', memoryHook: '英検の罠！explain me はNG！必ず explain A to B（相手には to をつける）。', collocations: [{ en: 'explain it to me', ja: '私にそれを説明する' }, { en: 'explain why', ja: '理由を説明する' }] },
    { w: 'suggest', ja: '提案する', root: 'sug(下から) + gest(運ぶ) → そっと下からアイデアを差し出す', memoryHook: '押し付けず「こんなのどう？」と差し出すニュアンス。後ろは -ing または that 節！', collocations: [{ en: 'suggest going there', ja: 'そこへ行くのを提案する' }, { en: 'a good suggestion', ja: '良い提案' }] },
    { w: 'continue', ja: '続ける・続く', root: 'con(一緒に) + tin(保つ) → 途切れず一緒に保ち続ける', memoryHook: 'container(容器＝中に保つもの)の親戚。to V も -ing も両方OKの懐の深い動詞！', collocations: [{ en: 'continue to study', ja: '勉強を続ける' }, { en: 'continue reading', ja: '読み続ける' }] },
    { w: 'improve', ja: '改善する・上達する', root: 'im(中へ) + prove(利益・良さ) → 良さをどんどん増やす', memoryHook: '英検3級ライティングで「英語力を伸ばす・生活を良くする」の最強万能動詞！', collocations: [{ en: 'improve my English', ja: '英語力を伸ばす' }, { en: 'improve our lives', ja: '生活を向上させる' }] },
    { w: 'discover', ja: '発見する', root: 'dis(取り除く) + cover(覆い) → 覆いをパッと外して見つける', memoryHook: 'すでにあるもののフタを外す＝発見(discover)。ゼロから作り出す＝発明(invent)！', collocations: [{ en: 'discover a new star', ja: '新しい星を発見する' }, { en: 'make a discovery', ja: '発見をする' }] },
    { w: 'invent', ja: '発明する', root: 'in(中へ) + vent(来る) → 頭の中に新しいアイデアが降りてくる', memoryHook: 'event(出来事)と同じ vent(来る)。discover(発見)との使い分けが長文の定番！', collocations: [{ en: 'invent a machine', ja: '機械を発明する' }, { en: 'a great invention', ja: '偉大な発明' }] },
    { w: 'popular', ja: '人気のある', root: 'pop(人々) + ular → 多くの人々に好かれている', memoryHook: 'population(人口)と同じ pop＝人々。「〜の間で人気」は with / among と組む！', collocations: [{ en: 'popular with students', ja: '生徒たちに人気' }, { en: 'become popular', ja: '人気になる' }] },
    { w: 'famous', ja: '有名な', root: 'fame(名声・うわさ) + ous → 名前が広く知られている', memoryHook: '「〜で有名」は理由の for を相棒にする（be famous for 〜）！', collocations: [{ en: 'be famous for', ja: '〜で有名である' }, { en: 'a famous singer', ja: '有名な歌手' }] },
    { w: 'foreign', ja: '外国の', root: 'for(外) → 自分の国のドアの外側にある', memoryHook: 'forest(森＝村の外)と同じ語源。g は発音しないサイレント文字なのでスペル注意！', collocations: [{ en: 'foreign countries', ja: '外国' }, { en: 'a foreign language', ja: '外国語' }] },
    { w: 'tradition', ja: '伝統', root: 'tra(超えて) + dit(渡す) → 世代を超えて手渡されたもの', memoryHook: '形容詞 traditional（伝統的な）とセットで英検3級長文＆面接の超頻出語！', collocations: [{ en: 'traditional food', ja: '伝統料理' }, { en: 'old traditions', ja: '古い伝統' }] },
    { w: 'recycle', ja: 'リサイクルする', root: 're(再び) + cycle(輪・回る) → もう一度輪に戻して回す', memoryHook: 'bicycle(二輪車)の cycle＝輪。環境テーマの英作文で1単語入れるだけで説得力UP！', collocations: [{ en: 'recycle plastic bottles', ja: 'ペットボトルをリサイクルする' }, { en: 'recycling center', ja: 'リサイクルセンター' }] },
    { w: 'energy', ja: 'エネルギー・元気', root: 'en(中に) + erg(仕事・力) → 内側に秘めた働く力', memoryHook: 'save energy（省エネする）は環境・生活テーマの最強コロケーション！', collocations: [{ en: 'save energy', ja: '省エネする' }, { en: 'full of energy', ja: '元気いっぱい' }] },
    { w: 'future', ja: '未来・将来', root: 'これからやって来る時間', memoryHook: '「将来に」は in the future（the を忘れないのが英検ライティングのコツ）！', collocations: [{ en: 'in the future', ja: '将来に' }, { en: 'future dream', ja: '将来の夢' }] },
    { w: 'hobby', ja: '趣味', root: '休日に楽しく乗る「木馬(hobbyhorse)」が語源', memoryHook: '面接の定番質問！複数形は y を i に変えて hobbies。', collocations: [{ en: 'My hobby is ...', ja: '私の趣味は〜です' }, { en: 'have many hobbies', ja: '多くの趣味を持つ' }] },
    { w: 'library', ja: '図書館', root: 'libr(本) + ary(場所) → 本が集まる場所', memoryHook: '本を借りる(borrow)と常にペアで登場。r が2回入るのでスペル注意！', collocations: [{ en: 'at the library', ja: '図書館で' }, { en: 'school library', ja: '学校の図書館' }] },
    { w: 'museum', ja: '博物館・美術館', root: 'Muse(芸術の女神) + um(神殿) → 芸術と歴史の殿堂', memoryHook: 'science museum(科学館)・art museum(美術館)とセットで長文に頻出！', collocations: [{ en: 'visit a museum', ja: '博物館を訪れる' }, { en: 'art museum', ja: '美術館' }] },
    { w: 'science', ja: '科学・理科', root: 'sci(知る) + ence → 世界のしくみを「知る」学問', memoryHook: 'scientist(科学者)とペア。c の後ろの i に注意（s-c-i-e-n-c-e）！', collocations: [{ en: 'science class', ja: '理科の授業' }, { en: 'modern science', ja: '現代科学' }] },
    { w: 'history', ja: '歴史', root: 'his + story → 人類が歩んできた物語', memoryHook: '「歴史＝物語(story)」と覚えるとスペルも意味も一瞬で定着！', collocations: [{ en: 'Japanese history', ja: '日本史' }, { en: 'learn about history', ja: '歴史について学ぶ' }] },
    { w: 'hospital', ja: '病院', root: 'hosp(客をもてなす) → 旅人や病人を温かく迎えて休ませる場所', memoryHook: 'hotel(ホテル)と同じ語源！in the hospital＝入院中／at the hospital＝病院に居る。', collocations: [{ en: 'go to the hospital', ja: '病院へ行く' }, { en: 'in the hospital', ja: '入院して' }] },
    { w: 'station', ja: '駅・局', root: 'stat(立つ・止まる) + ion → 電車や人が立ち止まる拠点', memoryHook: 'stand(立つ)の親戚。地図上の1点なので前置詞は at the station！', collocations: [{ en: 'at the station', ja: '駅で' }, { en: 'near the station', ja: '駅の近くに' }] },
    { w: 'concert', ja: 'コンサート・演奏会', root: 'con(一緒に) + cert(競い合わせる・調和する) → 音を合わせて奏でる場', memoryHook: 'hold a concert（コンサートを開く）が英検3級リスニング・長文の頻出セット！', collocations: [{ en: 'go to a concert', ja: 'コンサートに行く' }, { en: 'hold a concert', ja: 'コンサートを開く' }] },
    { w: 'festival', ja: '祭り・フェスティバル', root: 'fest(祝宴) + ival → みんなで祝う特別な日', memoryHook: 'feast(ごちそう)の親戚。summer festival / school festival は面接・Eメールの王道！', collocations: [{ en: 'summer festival', ja: '夏祭り' }, { en: 'school festival', ja: '文化祭' }] }
  ];

  // Phase 109 (S8): Match Stock-method word episode from a word or English sentence.
  // Inflected quiz forms must still find their episode (commuting -> commute,
  // making -> make, studied/studies -> study, stopped/stopping -> stop,
  // lying -> lie), otherwise the post-answer memory-hook box silently vanishes.
  // Exact matches always rank before inflection matches.

  var PREP_VERB_QUIZZES = {
    prep_core: [
      { q: "「日曜日に」が on Sunday になる理由は？", opts: ["日曜日は1日という長い時間の枠だから","カレンダーの1日にピタッと接触するから","曜日の前は理由なく on と決まっているから","時計の針が指すピンポイントの1点だから"], ans: 1, why: "on の核は「接触」！壁に接触(on the wall)も、カレンダーの1日に接触(on Sunday)も全部1つの核です。" },
      { q: "「7時に」が at 7:00、「駅で」が at the station になる共通の核は？", opts: ["どちらもスペルが短い単語の直前だから","どちらもそこへ向かう動きがあるから","どちらも地図や時計の「1点(at)」だから","どちらも大きな空間の「枠の中」だから"], ans: 2, why: "at＝1点！時刻の1点(at 7:00)・場所の1点(at the station)・視線の1点(look at)が全部1本につながります。" },
      { q: "「東京へ向かって出発する」が leave for Tokyo（to ではなく for）になる理由は？", opts: ["for は未到達でそちらへ向かう方向を表すから","to は都市の名前の前には使えない決まりだから","for は距離が遠い場所へ行くとき専用だから","leave の後ろは必ず in か for を置くから"], ans: 0, why: "to＝到達点までピタッと着く、for＝そちらの方向を向いている（到達はまだ）！出発(leave)は方向なので for！" },
      { q: "「電車で」が by train になる核イメージは？", opts: ["電車の車体という箱の中に入るイメージだから","by は速く移動する乗り物だけに使うから","電車の床に足がピタッと接触しているから","by の核「そば・手段の寄り添い」から来るから"], ans: 3, why: "by＝すぐそば！そばに寄り添う手段（by bus / by email）と期限（by 5:00＝5時のそばまで）が全部つながります。" },
      { q: "「ペンで書く」が write with a pen になる理由は？", opts: ["pen は手で持てるくらい小さい道具だから","with の核「手元に携えて一緒に」使うから","by a pen と全く同じ意味で言い換えられるから","ペン先が紙の面にピタッと接触するから"], ans: 1, why: "with＝一緒！人となら「一緒に」、道具なら「道具を一緒に使って」＝ write with a pen です。" },
      { q: "「5年間ずっと」が for five years、「2020年以来」が since 2020 になる違いは？", opts: ["for は数字の前、since は文字の前で使うから","for は過去形、since は未来形で使うから","for は期間の幅、since は開始の起点を表すから","どちらも同じ意味で自由に言い換えできるから"], ans: 2, why: "five years(幅)→for、2020(起点)→since！英検3級現在完了の最頻出ペアです。" }
    ],
    verb_core: [
      { q: "take a bus / take a picture / take care of に共通する take のキャラは？", opts: ["何もないところから新しく作り出す動き","自分の持っているものを相手へ差し出す動き","手に持っていたものを元の場所へ戻す動き","中から「これ！」と選んで手元に取る動き"], ans: 3, why: "take＝「選んで手元に取るハンター」！バスを選ぶ・景色を収める・注意を手元に取る、全部1キャラです。" },
      { q: "get up / get tired / get to the station に共通する get のキャラは？", opts: ["なかった状態からある状態へ変化して得る","ずっと同じ状態のまま動かず保ち続ける","相手が持っているものを力ずくで奪い取る","目の前にあるものを壊して形を変えてしまう"], ans: 0, why: "get＝「変化のマグネット」！寝た→起きた、元気→疲れた、未着→到着、すべて0→1の変化です。" },
      { q: "make friends / make me happy に共通する make のキャラは？", opts: ["何もしなくても自然にいつの間にかそうなる","力を込めて新しい状態やモノを作り上げる","すでにあるものをそのまま拾って手に入れる","自分の手元にあるものを別の相手へ渡す"], ans: 1, why: "make＝「ゼロから創り出す職人」！料理も、友達関係も、幸せな状態も、働きかけて創り出します。" },
      { q: "keep a diary / keep quiet / keep smiling に共通する keep のキャラは？", opts: ["今の状態からすぐ別の状態へ切り替える","初めてのことを一度だけ軽く試してみる","今の状態をギュッと維持して保ち続ける","自分が持っているものを誰かへゆずる"], ans: 2, why: "keep＝「維持する番人」！日記を続ける・静かな状態を保つ・笑顔を保つ、すべて同じ核です。" },
      { q: "put on（着る・身につける）がなぜ「着る」になる？", opts: ["服を体の表面に接触(on)させて置くから","put 自体に「服を着る」という意味があるから","on に「体を暖かく包む」という意味があるから","動詞と前置詞の組み合わせに意味のつながりはないから"], ans: 0, why: "put(ポンと置く)＋on(体に接触)＝身につける！逆に体から離す(off)と take off(脱ぐ)になります。" },
      { q: "turn on / turn right / turn red に共通する turn のキャラは？", opts: ["向きを変えずにまっすぐ前へ突き進む動き","その場にじっと止まり続けて動かない様子","下にあるものを上へ高く持ち上げる動き","向きや状態をクルッと回転・転換させる動き"], ans: 3, why: "turn＝「クルッと回転・転換」！スイッチを回す(turn on)・右へ向きを変える・顔が赤く変わる、全部1つです。" }
    ]
  };


  var CONFUSION_PAIRS = [
    { a: 'for', b: 'since', aCore: '期間の幅（〜の間）', bCore: 'スタートの起点（〜以来ずっと）', diff: '後ろが「数字の幅(5 years)」なら for、「起点(2020 / last week)」なら since！' },
    { a: 'borrow', b: 'lend', aCore: '（タダで）借りる（自分の方へ）', bCore: '貸す（相手の方へ渡す）', diff: 'borrow は「from 相手（借りる）」、lend は「to 相手（貸す）」と方向が真逆！' },
    { a: 'arrive', b: 'reach', aCore: '自動詞（arrive at / in が必須）', bCore: '他動詞（前置詞なしで直接場所を置く）', diff: '後ろに at/in があれば arrive、前置詞なしで場所が続けば reach！' },
    { a: 'discover', b: 'invent', aCore: 'すでにあるものの覆いを外して「発見」', bCore: 'ゼロから新しい機械や仕組みを「発明」', diff: '星や島は discover（発見）、電話やロボットは invent（発明）！' },
    { a: 'interesting', b: 'interested', aCore: '興味を「持たせる側（モノ・事）」', bCore: '興味を「持たされた側（人）」', diff: '主語が人なら be interested in、モノ・事なら interesting！' },
    { a: 'exciting', b: 'excited', aCore: 'ワクワク「させる側（試合・映画）」', bCore: 'ワクワク「させられた側（人）」', diff: '主語が人なら excited、試合やニュースなら exciting！' },
    { a: 'must', b: 'may', aCore: '99%の強い確信・避けられない義務', bCore: '50%の五分五分（〜かもしれない／許可）', diff: '強い根拠・義務なら must、不確かな推量や丁寧な許可なら may！' },
    { a: 'because', b: 'although', aCore: '順接の理由（〜なので）', bCore: '逆接の譲歩（〜だけれども）', diff: '前後が同じ流れなら because、プラス↔マイナスの逆の流れなら although！' },
    { a: 'because', b: 'so', aCore: '後ろに「理由・原因」が来る', bCore: '後ろに「結果（だから）」が来る', diff: '原因と結果の矢印が逆！しかも1文に両方同時には入れられません。' },
    { a: 'who', b: 'which', aCore: '直前の名詞（先行詞）が「人」', bCore: '直前の名詞（先行詞）が「モノ・動物」', diff: '直前の名詞だけを確認！人→who、モノ→which！' }
  ];


  const CORE_PRACTICE_QUIZZES = {
    "present_perfect": [
      {
        "q": "I (   ) this book three times so far.\n（これまでこの本を3回読んだことがあります）",
        "opts": [
          "have read",
          "read",
          "am reading",
          "will read"
        ],
        "ans": 0,
        "guideSection": "exam",
        "why": "so far（これまで）は過去から現在までのつながりを表すため、現在完了形 have read を使います。"
      },
      {
        "q": "Ken has lived in Osaka (   ) five years.\n（ケンは5年間大阪に住んでいます）",
        "opts": [
          "since",
          "for",
          "ago",
          "in"
        ],
        "ans": 1,
        "guideSection": "trap",
        "why": "five years のような「期間の長さ」には for を使います（since は起点、ago は過去形とセット）。"
      }
    ],
    "past_distance": [
      {
        "q": "My sister (   ) a letter to her friend yesterday.\n（姉はきのう友だちに手紙を書きました）",
        "opts": [
          "writes",
          "has written",
          "wrote",
          "is writing"
        ],
        "ans": 2,
        "guideSection": "exam",
        "why": "yesterday（きのう）は今と切り離された過去の時点なので、過去形 wrote を選びます。"
      },
      {
        "q": "(   ) you open the window, please?\n（窓を開けていただけますか？）",
        "opts": [
          "Do",
          "Are",
          "Have",
          "Could"
        ],
        "ans": 3,
        "guideSection": "core",
        "why": "Could は過去形の「心理的な距離感」を使って、Can よりていねいな依頼を表します。"
      }
    ],
    "to_vs_ing": [
      {
        "q": "She enjoys (   ) pictures in the park.\n（彼女は公園で写真を撮ることを楽しんでいます）",
        "opts": [
          "taking",
          "to take",
          "take",
          "taken"
        ],
        "ans": 0,
        "guideSection": "trap",
        "why": "enjoy は「今やっている動作を楽しむ」イメージなので、動名詞 -ing（taking）を後ろに置きます。"
      },
      {
        "q": "I want (   ) a doctor in the future.\n（将来、医者になりたいです）",
        "opts": [
          "becoming",
          "to become",
          "became",
          "becomes"
        ],
        "ans": 1,
        "guideSection": "core",
        "why": "want は「これから〜したい」という未来志向の動詞なので、矢印イメージの to不定詞（to become）を使います。"
      }
    ],
    "modals": [
      {
        "q": "You (   ) be quiet in the library.\n（図書館では静かにしなければなりません）",
        "opts": [
          "may",
          "might",
          "must",
          "would"
        ],
        "ans": 2,
        "guideSection": "core",
        "why": "図書館のルールとして「〜しなければならない」という強い義務を表すには must を使います。"
      },
      {
        "q": "You (   ) go to bed early tonight because you look tired.\n（疲れているみたいだから、今夜は早く寝たほうがいいよ）",
        "opts": [
          "can",
          "will",
          "do",
          "should"
        ],
        "ans": 3,
        "guideSection": "exam",
        "why": "相手へのやさしいアドバイス「〜したほうがいいよ」を表す助動詞は should です。"
      }
    ],
    "passive": [
      {
        "q": "English (   ) in many countries.\n（英語は多くの国で話されています）",
        "opts": [
          "is spoken",
          "speaks",
          "speaking",
          "spoke"
        ],
        "ans": 0,
        "guideSection": "core",
        "why": "主語 English は「話す」側ではなく「話される」側なので、受動態 be + 過去分詞（is spoken）を使います。"
      },
      {
        "q": "This bridge (   ) built fifty years ago.\n（この橋は50年前に建てられました）",
        "opts": [
          "is",
          "was",
          "has",
          "did"
        ],
        "ans": 1,
        "guideSection": "exam",
        "why": "fifty years ago（50年前）は過去なので、受動態の be動詞も過去形の was を選びます。"
      }
    ],
    "relative": [
      {
        "q": "I have a friend (   ) lives in Kyoto.\n（私には京都に住んでいる友だちがいます）",
        "opts": [
          "which",
          "what",
          "who",
          "whose"
        ],
        "ans": 2,
        "guideSection": "exam",
        "why": "後ろから説明する対象（先行詞）が a friend（人）で、主語のはたらきをするので who を使います。"
      },
      {
        "q": "This is the cake (   ) my mother made yesterday.\n（これはきのう母が作ったケーキです）",
        "opts": [
          "who",
          "where",
          "when",
          "which"
        ],
        "ans": 3,
        "guideSection": "core",
        "why": "先行詞が the cake（モノ）なので、後ろから修飾する関係代名詞 which を使います。"
      }
    ],
    "if_when_present": [
      {
        "q": "If it (   ) tomorrow, we will stay at home.\n（もし明日雨が降ったら、家にいます）",
        "opts": [
          "rains",
          "will rain",
          "rained",
          "is raining"
        ],
        "ans": 0,
        "guideSection": "trap",
        "why": "if のかたまりの中では未来のことでも現在形を使うルールのため、will rain ではなく rains が正解です。"
      },
      {
        "q": "Please call me when you (   ) at the station.\n（駅に着いたら電話してください）",
        "opts": [
          "will arrive",
          "arrive",
          "arrived",
          "arriving"
        ],
        "ans": 1,
        "guideSection": "exam",
        "why": "「〜するとき（when）」の節でも未来のことに will は使わず、現在形 arrive を選びます。"
      }
    ],
    "articles": [
      {
        "q": "I bought a new bag yesterday. (   ) bag is very light.\n（きのう新しいカバンを買いました。そのカバンはとても軽いです）",
        "opts": [
          "A",
          "An",
          "The",
          "Some"
        ],
        "ans": 2,
        "guideSection": "core",
        "why": "2回目に出てきて「どのカバンか」お互いに特定できるので、The を使います。"
      },
      {
        "q": "She ate (   ) apple for breakfast.\n（彼女は朝ごはんにりんごを1つ食べました）",
        "opts": [
          "a",
          "the",
          "many",
          "an"
        ],
        "ans": 3,
        "guideSection": "trap",
        "why": "はじめて登場する1つのりんごで、apple は母音の音で始まるため an を選びます。"
      }
    ],
    "comparison": [
      {
        "q": "Ken is (   ) than his brother.\n（ケンは弟より背が高いです）",
        "opts": [
          "taller",
          "tall",
          "tallest",
          "more tall"
        ],
        "ans": 0,
        "guideSection": "exam",
        "why": "後ろに than（〜より）があるので比較級 taller を使います（短い語に more はつけません）。"
      },
      {
        "q": "Mt. Fuji is the (   ) mountain in Japan.\n（富士山は日本でいちばん高い山です）",
        "opts": [
          "higher",
          "highest",
          "high",
          "most high"
        ],
        "ans": 1,
        "guideSection": "core",
        "why": "the + 最上級 + in Japan の形。「いちばん高い」は highest を使います。"
      }
    ],
    "participle": [
      {
        "q": "Look at the boy (   ) soccer over there.\n（向こうでサッカーをしている男の子を見て）",
        "opts": [
          "played",
          "plays",
          "playing",
          "to play"
        ],
        "ans": 2,
        "guideSection": "core",
        "why": "男の子が「（今）サッカーをしている」という能動・進行のイメージなので、現在分詞 playing で後ろから説明します。"
      },
      {
        "q": "I read a book (   ) in English.\n（私は英語で書かれた本を読みました）",
        "opts": [
          "writing",
          "writes",
          "wrote",
          "written"
        ],
        "ans": 3,
        "guideSection": "trap",
        "why": "本は「書く」のではなく「書かれる」側なので、過去分詞 written を使って後ろから修飾します。"
      }
    ],
    "five_patterns": [
      {
        "q": "My father gave (   ) a nice watch.\n（父は私にすてきな時計をくれました）",
        "opts": [
          "me",
          "to me",
          "for me",
          "my"
        ],
        "ans": 0,
        "guideSection": "core",
        "why": "give + 人 + モノ（SVOO）の語順では、人の前に to や for を入れず me をそのまま置きます。"
      },
      {
        "q": "This music makes me (   ).\n（この音楽は私を幸せな気持ちにします）",
        "opts": [
          "happily",
          "happy",
          "happiness",
          "to happy"
        ],
        "ans": 1,
        "guideSection": "exam",
        "why": "make + O + C（SVOC）で「OをCの状態にする」を表すとき、Cには形容詞 happy を置きます。"
      }
    ],
    "conjunctions": [
      {
        "q": "I stayed home (   ) I had a cold.\n（風邪をひいていたので家にいました）",
        "opts": [
          "but",
          "so",
          "because",
          "or"
        ],
        "ans": 2,
        "guideSection": "core",
        "why": "後ろの I had a cold が「家にいた理由」を説明しているので、理由を表す because を使います。"
      },
      {
        "q": "(   ) it was raining, we enjoyed the picnic.\n（雨が降っていたけれど、ピクニックを楽しみました）",
        "opts": [
          "Because",
          "So",
          "If",
          "Although"
        ],
        "ans": 3,
        "guideSection": "trap",
        "why": "「雨だった」と「楽しんだ」は逆の流れ（譲歩）なので、「〜だけれども」の Although を選びます。"
      }
    ],
    "indirect_q": [
      {
        "q": "Do you know (   )?\n（彼女がどこに住んでいるか知っていますか？）",
        "opts": [
          "where she lives",
          "where does she live",
          "does she live where",
          "where lives she"
        ],
        "ans": 0,
        "guideSection": "trap",
        "why": "文の中に疑問詞が入る間接疑問文は「疑問詞 + 主語 + 動詞」の語順（where she lives）にします。"
      },
      {
        "q": "I do not know (   ) to use this machine.\n（この機械の使い方が分かりません）",
        "opts": [
          "who",
          "how",
          "why",
          "which"
        ],
        "ans": 1,
        "guideSection": "exam",
        "why": "「〜のしかた（使い方）」を表す定番セットは how to + 動詞の原形（how to use）です。"
      }
    ]
  };

  const payload = {
    GRAMMAR_CORES: GRAMMAR_CORES,
    PREPOSITION_CORES: PREPOSITION_CORES,
    VERB_CHARACTERS: VERB_CHARACTERS,
    CORE_QUIZZES: CORE_QUIZZES,
    CORE_PRACTICE_QUIZZES: CORE_PRACTICE_QUIZZES,
    WORD_EPISODES: WORD_EPISODES,
    PREP_VERB_QUIZZES: PREP_VERB_QUIZZES,
    CONFUSION_PAIRS: CONFUSION_PAIRS
  };
  global.EIGO_FLOW_CORE_LOGIC_DATA = payload;
  if (typeof window !== 'undefined') window.EIGO_FLOW_CORE_LOGIC_DATA = payload;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
