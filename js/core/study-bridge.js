// ============================================================================
// Eigo Flow Phase 133 / 135 / 155 / 168: Writing Bridge & Secondary Interview Frame Bridge
// + 2024 Email Reverse-Question, Interview 20-Template Bank (Q1-Q5 Full 5-Question Rehearsal),
//   In-Session Revenge Retry & Live data-model-en Audio Replay Wiring
// ============================================================================
(function (global) {
  'use strict';

  function shuffleArr(arr) {
    if (global.EigoFlowStudySuite && typeof global.EigoFlowStudySuite.shuffleArr === 'function') {
      return global.EigoFlowStudySuite.shuffleArr(arr);
    }
    var out = Array.isArray(arr) ? arr.slice() : [];
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }
  // ==========================================================================
  // Phase 133 / 155: Z-kai / Studysapuri Eiken Grade 3 (2024 New Format) Writing Bridge
  // 16 exam-authentic cloze templates (8 E-mail incl. Reverse-Question + 8 Opinion Essay)
  // ==========================================================================
  var WRITING_BRIDGE_ITEMS = [
    {
      id: 'wb_email_1',
      type: 'email',
      title: 'Eメール①：週末の過ごし方（挨拶＋2回答）',
      promptJa: '友だちからの「週末は普段何をしているの？どこへ行くの？」に15〜25語で返信する型',
      template: '{{Thank}} you for your e-mail. I {{usually}} play tennis on weekends. {{Also}}, I go to the park with my friends.',
      ja: 'メールをありがとう。私は普段週末にテニスをします。また、友だちと公園へ行きます。',
      tip: '2024新形式Eメール鉄板：「Thank you for your e-mail.」＋質問2つへの回答を「Also,」で自然につなぐと15〜25語で満点構成！'
    },
    {
      id: 'wb_email_2',
      type: 'email',
      title: 'Eメール②：おすすめ料理・昼食の返信',
      promptJa: '友だちからの「日本の好きな食べ物は何？いつ食べるの？」に返信する型',
      template: 'I am {{glad}} to hear from you. My {{favorite}} food is curry. I often eat it with my {{family}} on Sundays.',
      ja: '連絡をもらえてうれしいです。私の好きな食べ物はカレーです。日曜日に家族とよく食べます。',
      tip: '書き出し「I am glad to hear from you.」はどんなEメール問題にも使える万能フレーズ！'
    },
    {
      id: 'wb_email_3',
      type: 'email',
      title: 'Eメール③：旅行・おすすめの場所を教える',
      promptJa: '外国の友だちから「あなたの町でおすすめの場所と理由」を聞かれた返信型',
      template: 'Thanks for your {{message}}. You should {{visit}} Kyoto. It is {{famous}} for its old temples and delicious food.',
      ja: 'メッセージをありがとう。京都を訪れるべきですよ。古いお寺とおいしい食べ物で有名です。',
      tip: 'おすすめ提案は「You should visit 〜. It is famous for 〜.」の2文セットが文法ミスゼロで最強！'
    },
    {
      id: 'wb_email_4',
      type: 'email',
      title: 'Eメール④：趣味・部活を始めた時期と練習',
      promptJa: '友だちから「いつその趣味を始めたの？どれくらい練習しているの？」と聞かれた返信型',
      template: 'I {{started}} playing the piano two years {{ago}}. I {{practice}} it for one hour every day after school.',
      ja: '私は2年前にピアノを弾き始めました。毎日放課後に1時間練習しています。',
      tip: '「いつ始めた？」は過去形 started ＋ 〜 ago、「どれくらい？」は for ＋ 期間 で正確に答えよう。'
    },
    {
      id: 'wb_email_5',
      type: 'email',
      title: 'Eメール⑤：おすすめの本・映画を紹介する',
      promptJa: '友だちから「おすすめの本（映画）と好きな理由」を聞かれた返信型',
      template: 'Thank you for {{writing}} to me. I {{recommend}} this book {{because}} the story is very exciting and easy to read.',
      ja: 'お便りをありがとう。この本をおすすめします。なぜなら物語がとてもわくわくして読みやすいからです。',
      tip: '「Thank you for writing to me.」の前置詞 for の後ろは必ず動名詞 writing！'
    },
    {
      id: 'wb_email_6',
      type: 'email',
      title: 'Eメール⑥：英語や勉強のコツを伝える',
      promptJa: '友だちから「どうやって英語を勉強しているの？どんな良いことがあるの？」と聞かれた返信型',
      template: 'I study English by {{reading}} short stories every day. It {{helps}} me learn many {{useful}} words quickly.',
      ja: '私は毎日短い物語を読むことで英語を勉強しています。それは多くの役立つ単語を素早く学ぶのに役立ちます。',
      tip: '手段の「by + ~ing」と「It helps me + 動詞の原形」は3級Eメール・意見論述の両方で大活躍！'
    },
    {
      id: 'wb_email_7',
      type: 'email',
      title: 'Eメール⑦：2024新形式・逆質問①（趣味の期間と内容）',
      promptJa: '友だちの下線部（新しい趣味）について「How long have you practiced it?」など2つの逆質問を作る型',
      template: 'That sounds {{great}}! How {{long}} have you practiced it? Also, what {{kind}} of songs do you like to play?',
      ja: 'それは素敵ですね！どれくらいの間それを練習していますか？また、どんな種類の曲を弾くのが好きですか？',
      tip: '2024新形式Eメールは下線部への具体的な逆質問が必須！「How long have you 〜?」と「What kind of 〜?」は鉄板2大疑問文！'
    },
    {
      id: 'wb_email_8',
      type: 'email',
      title: 'Eメール⑧：2024新形式・逆質問②（イベント・再会の予定）',
      promptJa: '友だちの下線部（次のイベントや旅行）について「When」と「Who」で逆質問する型',
      template: 'I am {{happy}} to hear that. {{When}} will the event start? {{Who}} are you going to go there with?',
      ja: 'それを聞いてうれしいです。そのイベントはいつ始まりますか？誰とそこへ行くつもりですか？',
      tip: 'リアクション1文＋「When 〜?」「Who 〜 with?」の2質問で、語数（15〜25語）と内容点を確実に満点にできる！'
    },
    {
      id: 'wb_opinion_1',
      type: 'opinion',
      title: '意見論述①：外国語・海外学習（鉄板First/Second型）',
      promptJa: '「中学生は外国語を学ぶべきか？」に対する25〜35語の満点意見論述型',
      template: 'I think students should learn English. {{First}}, it is {{useful}} to talk with foreign people. {{Second}}, they can learn about new cultures.',
      ja: '私は生徒は英語を学ぶべきだと思います。第一に、外国の人と話すのに役立ちます。第二に、新しい文化について学べます。',
      tip: '3級意見論述の黄金テンプレート：「主張（1文）→ First,（理由1）→ Second,（理由2）」で25〜35語＆構成満点！'
    },
    {
      id: 'wb_opinion_2',
      type: 'opinion',
      title: '意見論述②：タブレット・スマホ学習の賛成意見',
      promptJa: '「学校でタブレットを使うのは良いことか？」に答える意見論述型',
      template: 'I {{agree}} that tablets are good for students. First, they can find {{information}} easily. Second, it is {{fun}} to study with videos.',
      ja: '私はタブレットが生徒にとって良いことに賛成です。第一に、情報を簡単に見つけられます。第二に、動画で勉強するのは楽しいです。',
      tip: '「find information easily（情報を簡単に見つける）」はIT・スマホ・図書館テーマすべてに流用可能！'
    },
    {
      id: 'wb_opinion_3',
      type: 'opinion',
      title: '意見論述③：読書 vs 動画（比較・メリット表現）',
      promptJa: '「本を読むことと動画を見ること、どちらが好きか？」に答える意見論述型',
      template: 'I think reading books is {{better}} than watching videos. First, it helps us {{improve}} our reading skills. Second, we can {{enjoy}} books anywhere.',
      ja: '私は本を読むことは動画を見ることより良いと思います。第一に、読解力を高めるのに役立ちます。第二に、どこでも本を楽しめます。',
      tip: '比較の型「A is better than B」＋「improve our skills」はどんな比較テーマにも即応用できる！'
    },
    {
      id: 'wb_opinion_4',
      type: 'opinion',
      title: '意見論述④：朝学習 vs 夜学習（prefer型）',
      promptJa: '「朝と夜、どちらに勉強するのが好きか？」に答える意見論述型',
      template: 'I {{prefer}} studying in the morning. First, my mind is very {{clear}} after sleeping. Second, I can {{finish}} my homework before school.',
      ja: '私は朝に勉強するほうを好みます。第一に、睡眠後は頭がとてもすっきりしています。第二に、学校の前に宿題を終えられます。',
      tip: '「I prefer ~ing（〜するほうを好む）」は語彙点アップ＆スペルミスが少ない高コスパ表現！'
    },
    {
      id: 'wb_opinion_5',
      type: 'opinion',
      title: '意見論述⑤：部活動・スポーツの良さ',
      promptJa: '「生徒は部活動に参加すべきか？」に答える意見論述型',
      template: 'I think joining a club is {{important}} for students. First, they can make many good {{friends}}. Second, they learn how to {{work}} together.',
      ja: '私は部活に入ることは生徒にとって大切だと思います。第一に、たくさんの良い友だちを作れます。第二に、協力する方法を学べます。',
      tip: '「make friends」「work together」は学校・旅行・ボランティア系テーマの鉄板理由フレーズ！'
    },
    {
      id: 'wb_opinion_6',
      type: 'opinion',
      title: '意見論述⑥：家事・料理の手伝い（家族テーマ）',
      promptJa: '「子どもは家事を手伝うべきか？」に答える意見論述型',
      template: 'I think children should {{help}} with housework. First, they can learn {{important}} life skills. Second, their parents will be very {{happy}}.',
      ja: '私は子どもは家事を手伝うべきだと思います。第一に、大切な生活スキルを学べます。第二に、両親がとても喜ぶでしょう。',
      tip: '「parents will be happy」「learn important skills」の2本柱で、家族・マナー系テーマを安定突破！'
    },
    {
      id: 'wb_opinion_7',
      type: 'opinion',
      title: '意見論述⑦：反対意見の鉄板型（I do not think）',
      promptJa: '「生徒は学校へスマホを持っていくべきか？」に反対立場で答える型',
      template: 'I do {{not}} think students should bring smartphones to school. First, it is {{hard}} to focus on classes. Second, they may lose {{sleep}} at night.',
      ja: '私は生徒は学校へスマホを持っていくべきではないと思います。第一に、授業に集中するのが難しいです。第二に、夜の睡眠不足になるかもしれません。',
      tip: '反対意見は「I do not think 〜.」で書き始めると文法ミスゼロ！「focus on 〜」も万能表現！'
    },
    {
      id: 'wb_opinion_8',
      type: 'opinion',
      title: '意見論述⑧：環境・ボランティアテーマ',
      promptJa: '「人々は環境を守るために行動すべきか？」に答える意見論述型',
      template: 'I think people should {{protect}} the environment. First, we can {{reduce}} waste by using our own bottles. Second, it makes our town {{cleaner}}.',
      ja: '私は人々は環境を守るべきだと思います。第一に、自分のボトルを使うことでゴミを減らせます。第二に、それは私たちの町をよりきれいにします。',
      tip: '環境テーマは「protect the environment」「reduce waste」「make our town cleaner」の3点セットで盤石！'
    }
  ];

  // ==========================================================================
  // Phase 135 / 155 / 168: Eiken Grade 3 Secondary Interview Silent-Safe Frame Bridge
  // 20 exam-authentic instant-response templates:
  //   6 Passage Q1 + 7 Picture Q2/Q3 + 7 Personal Q4/Q5
  // ==========================================================================
  var INTERVIEW_BRIDGE_ITEMS = [
    {
      id: 'ivb_pas_1',
      type: 'passage',
      title: 'パッセージQ1①：Why質問（Because＋主語＋can）',
      promptJa: '「Why do many people grow vegetables at home?」に本文からBecauseで即答する型',
      template: '{{Because}} they can {{enjoy}} fresh vegetables and save money.',
      ja: '新鮮な野菜を楽しめてお金を節約できるからです。',
      tip: 'Q1のWhy質問は「Because ＋ 主語（本文の名詞をthey/it等に置換）＋ 動詞」で答えれば満点！'
    },
    {
      id: 'ivb_pas_2',
      type: 'passage',
      title: 'パッセージQ1②：How質問（By + ~ing 即答型）',
      promptJa: '「How can shoppers help protect nature?」に手段をBy + ~ingで即答する型',
      template: '{{By}} {{bringing}} their own bags to the supermarket.',
      ja: 'スーパーに自分のバッグを持っていくことによってです。',
      tip: 'Q1で「How 〜?」と聞かれたら、本文の「by ~ing」の部分を見つけて「By 〜ing ...」で即答！'
    },
    {
      id: 'ivb_pas_3',
      type: 'passage',
      title: 'パッセージQ1③：Why質問（To + 動詞の原形 目的型）',
      promptJa: '「Why do many students join this program?」に目的の不定詞で即答する型',
      template: '{{To}} {{learn}} more about foreign cultures and {{languages}}.',
      ja: '外国の文化と言語についてもっと学ぶためです。',
      tip: '本文に「to + 動詞の原形（〜するために）」があるWhy質問は、そのまま「To 〜.」でスッキリ満点解答！'
    },
    {
      id: 'ivb_pas_4',
      type: 'passage',
      title: 'パッセージQ1④：Why質問（Because＋受動態・名所）',
      promptJa: '「Why is this town popular with tourists?」にBecauseで即答する型',
      template: '{{Because}} many old {{temples}} can be {{seen}} in this town.',
      ja: 'この町ではたくさんの古いお寺を見ることができるからです。',
      tip: '本文の「So / That is why」の直前にQ1の答えが隠れていることが多い！主語を代名詞に変える意識も◎。'
    },
    {
      id: 'ivb_pas_5',
      type: 'passage',
      title: 'パッセージQ1⑤：What質問（主語＋動詞で本文要約）',
      promptJa: '「What do volunteers do at the community center?」に本文の行動で即答する型',
      template: 'They {{teach}} children how to {{cook}} simple meals.',
      ja: '彼らは子どもたちに簡単な料理の作り方を教えます。',
      tip: 'What質問は本文の主語を代名詞（They / It）に変えて、動詞のまとまりをそのまま答えるのが満点のコツ！'
    },
    {
      id: 'ivb_pas_6',
      type: 'passage',
      title: 'パッセージQ1⑥：Why質問（Because＋2つの理由）',
      promptJa: '「Why are electric bikes becoming popular in the city?」にBecauseで即答する型',
      template: '{{Because}} they are {{easy}} to ride and good for the {{environment}}.',
      ja: '乗るのが簡単で環境にも良いからです。',
      tip: '理由が2つある本文では「and」で2つともつなげると、採点官に内容理解が完璧に伝わる！'
    },
    {
      id: 'ivb_pic_1',
      type: 'picture',
      title: 'イラストQ2①：現在進行形（1人の動作）',
      promptJa: '「What is the boy doing?」に現在進行形で即答する鉄板型',
      template: 'He is {{reading}} a book on the {{bench}}.',
      ja: '彼はベンチで本を読んでいます。',
      tip: 'イラスト描写の最頻出は「He/She is ~ing」＋場所！主語と be動詞（is）を落とさないのが満点のコツ。'
    },
    {
      id: 'ivb_pic_2',
      type: 'picture',
      title: 'イラストQ2②：現在進行形（2人以上の動作）',
      promptJa: '「What are the two girls doing?」に複数主語で即答する型',
      template: 'They {{are}} {{talking}} about the poster together.',
      ja: '彼女たちは一緒にポスターについて話しています。',
      tip: '2人以上なら迷わず「They are ~ing」！主語が複数なので is ではなく are を使おう。'
    },
    {
      id: 'ivb_pic_3',
      type: 'picture',
      title: 'イラストQ3①：これからすること（be going to）',
      promptJa: '「What is the woman going to do?」に未来の予定で即答する型',
      template: 'She is {{going}} to {{take}} a picture of the flowers.',
      ja: '彼女は花の写真を撮ろうとしています。',
      tip: 'Q3の定番「What is 〜 going to do?」には「He/She is going to + 動詞の原形」でオウム返し即答！'
    },
    {
      id: 'ivb_pic_4',
      type: 'picture',
      title: 'イラストQ3②：物の位置・数（There is / are）',
      promptJa: '「How many cups are there on the table?」など位置・数を答える型',
      template: '{{There}} are three cups {{on}} the table.',
      ja: 'テーブルの上にカップが3つあります。',
      tip: '数・場所を聞かれたら「There is (1つ) / There are (2つ以上) + 物 + 前置詞（on/under/near）」！'
    },
    {
      id: 'ivb_pic_5',
      type: 'picture',
      title: 'イラストQ2③：持っている・見ている表現',
      promptJa: '「What is the man doing?（カバンを持っている／時計を見ている）」即答型',
      template: 'He is {{holding}} a big bag and {{looking}} at the clock.',
      ja: '彼は大きなカバンを持って時計を見ています。',
      tip: 'holding（持っている）・carrying（運んでいる）・looking at（見ている）は3級イラストの超頻出動詞！'
    },
    {
      id: 'ivb_pic_6',
      type: 'picture',
      title: 'イラストQ2④：場所の前置詞（under / next to）',
      promptJa: '「Where is the cat in the picture?」に位置を正確に即答する型',
      template: 'It is {{sleeping}} {{under}} the big tree next to the bench.',
      ja: 'それはベンチの隣の大きな木の下で眠っています。',
      tip: 'Where質問は「It is 〜ing + under / on / next to / in front of + 場所」で情景が一発で伝わる！'
    },
    {
      id: 'ivb_pic_7',
      type: 'picture',
      title: 'イラストQ3③：状況と次の行動（going to + because）',
      promptJa: '「What is the boy going to do next?」にイラストの状況から即答する型',
      template: 'He is {{going}} to {{open}} his umbrella because it is {{raining}}.',
      ja: '雨が降っているので、彼は傘を開こうとしています。',
      tip: 'Q3で吹き出しや天気の絵が出たら「going to + 動詞」に「because it is 〜ing」を添えると満点！'
    },
    {
      id: 'ivb_per_1',
      type: 'personal',
      title: '個人質問Q4①：予定・したいこと（want to）',
      promptJa: '「What do you want to do this weekend?」に理由付きで答える型',
      template: 'I {{want}} to visit my grandmother {{because}} I like her cooking.',
      ja: '私は祖母を訪ねたいです。なぜなら彼女の料理が好きだからです。',
      tip: 'Q4は「I want to 〜.」だけでもOKだが、because で一言足すとアティチュード点も満点に！'
    },
    {
      id: 'ivb_per_2',
      type: 'personal',
      title: '個人質問Q4②：過去の経験（過去形）',
      promptJa: '「What did you do last Sunday?」に過去形で正確に答える型',
      template: 'I {{went}} to the park and {{played}} soccer with my friends.',
      ja: '私は公園へ行き、友だちとサッカーをしました。',
      tip: 'did で聞かれたら必ず過去形（went / played / watched / studied）で返そう！'
    },
    {
      id: 'ivb_per_3',
      type: 'personal',
      title: '個人質問Q5①：Yes + もう一文（Please tell me more.対策）',
      promptJa: '「Do you like traveling?」→「Yes」の後に理由を続ける鉄板型',
      template: '{{Yes}}, I do. I like {{visiting}} new places and eating local food.',
      ja: 'はい、好きです。新しい場所を訪れて地元の食べ物を食べるのが好きです。',
      tip: 'Q5で Yes, I do. の後に「Please tell me more.」と聞かれても、like ~ing で即1文返せば余裕合格！'
    },
    {
      id: 'ivb_per_4',
      type: 'personal',
      title: '個人質問Q5②：No + 理由（Why not? 対策）',
      promptJa: '「Do you often cook dinner?」→「No」の後に理由を答える型',
      template: '{{No}}, I do not. I am very {{busy}} with my homework every day.',
      ja: 'いいえ、しません。毎日宿題でとても忙しいからです。',
      tip: 'No で答えたあとの「Why not?」には「I am busy with 〜.」や「I have no time.」が万能！'
    },
    {
      id: 'ivb_per_5',
      type: 'personal',
      title: '個人質問Q5③：聞き返し＆時間稼ぎ（無言ゼロ保険）',
      promptJa: '質問が聞き取れなかった時に減点なしで聞き返す満点フレーズ',
      template: '{{Pardon}} me? Could you say that {{again}}, please?',
      ja: 'すみません、もう一度言っていただけますか？',
      tip: '自然な聞き返しは1回なら減点ゼロ！黙り込むのが一番もったいないので、この1文を暗記しておこう。'
    },
    {
      id: 'ivb_per_6',
      type: 'personal',
      title: '個人質問Q4③：放課後の習慣（usually）',
      promptJa: '「What do you usually do after school?」に習慣と場所を添えて答える型',
      template: 'I {{usually}} study at the {{library}} and read books with my friends.',
      ja: '私は普段図書館で勉強し、友だちと本を読みます。',
      tip: 'usuallyで聞かれたら「I usually + 動詞（現在形）」でオウム返し！場所や相手を足すと自然な満点回答。'
    },
    {
      id: 'ivb_per_7',
      type: 'personal',
      title: '個人質問Q5④：Have you ever〜?（現在完了の経験）',
      promptJa: '「Have you ever been to another country?」にNo＋前向きな1文で答える型',
      template: '{{No}}, I have not, {{but}} I want to {{visit}} Australia someday.',
      ja: 'いいえ、ありません。でもいつかオーストラリアを訪れたいです。',
      tip: '経験がなくても「No, I have not, but I want to 〜 someday.」と前向きに1文足せばアティチュード点も満点！'
    }
  ];

  function parseWritingBridgeTemplate(template) {
    var src = String(template || '');
    var segments = [];
    var re = /\{\{([^}]+)\}\}/g;
    var lastIdx = 0;
    var m;
    while ((m = re.exec(src)) !== null) {
      if (m.index > lastIdx) {
        segments.push({ type: 'text', value: src.slice(lastIdx, m.index) });
      }
      var ans = String(m[1] || '').trim();
      var hint = ans ? (ans[0] + (new Array(Math.max(2, ans.length)).join('_'))) : '___';
      segments.push({ type: 'blank', answer: ans, hint: hint });
      lastIdx = m.index + m[0].length;
    }
    if (lastIdx < src.length) {
      segments.push({ type: 'text', value: src.slice(lastIdx) });
    }
    return segments;
  }

  function evaluateWritingBridgeAnswers(item, userInputs) {
    var segs = parseWritingBridgeTemplate(item && item.template);
    var blanks = segs.filter(function (s) { return s.type === 'blank'; });
    var arr = Array.isArray(userInputs) ? userInputs : [];
    var results = [];
    var correct = 0;
    for (var i = 0; i < blanks.length; i++) {
      var expected = blanks[i].answer;
      var actual = String(arr[i] == null ? '' : arr[i]).trim();
      var normExp = expected.toLowerCase().replace(/[.,!?]+$/g, '');
      var normAct = actual.toLowerCase().replace(/[.,!?]+$/g, '');
      var ok = !!(normExp && normAct === normExp);
      if (ok) correct++;
      results.push({ expected: expected, actual: actual, ok: ok });
    }
    return {
      total: blanks.length,
      correct: correct,
      allCorrect: blanks.length > 0 && correct === blanks.length,
      results: results
    };
  }

  function pickWritingBridgeSet(typeFilter, count) {
    var n = Math.max(1, Number(count) || 4);
    var f = String(typeFilter || 'all');
    if (f === 'email' || f === 'opinion') {
      return shuffleArr(WRITING_BRIDGE_ITEMS.filter(function (x) { return x.type === f; })).slice(0, n);
    }
    var emails = shuffleArr(WRITING_BRIDGE_ITEMS.filter(function (x) { return x.type === 'email'; }));
    var opinions = shuffleArr(WRITING_BRIDGE_ITEMS.filter(function (x) { return x.type === 'opinion'; }));
    var half = Math.ceil(n / 2);
    var picked = emails.slice(0, half).concat(opinions.slice(0, n - half));
    return picked.slice(0, n);
  }

  function pickInterviewBridgeSet(typeFilter, count) {
    var f = String(typeFilter || 'all');
    var n = Math.max(1, Number(count) || (f === 'rehearsal' ? 5 : 4));
    if (f === 'rehearsal') {
      var rPass = shuffleArr(INTERVIEW_BRIDGE_ITEMS.filter(function (x) { return x.type === 'passage'; }));
      var rPic = shuffleArr(INTERVIEW_BRIDGE_ITEMS.filter(function (x) { return x.type === 'picture'; }));
      var rPer = shuffleArr(INTERVIEW_BRIDGE_ITEMS.filter(function (x) { return x.type === 'personal'; }));
      return rPass.slice(0, 1).concat(rPic.slice(0, 2), rPer.slice(0, 2)).slice(0, n);
    }
    if (f === 'passage' || f === 'picture' || f === 'personal') {
      return shuffleArr(INTERVIEW_BRIDGE_ITEMS.filter(function (x) { return x.type === f; })).slice(0, n);
    }
    var pass = shuffleArr(INTERVIEW_BRIDGE_ITEMS.filter(function (x) { return x.type === 'passage'; }));
    var pics = shuffleArr(INTERVIEW_BRIDGE_ITEMS.filter(function (x) { return x.type === 'picture'; }));
    var pers = shuffleArr(INTERVIEW_BRIDGE_ITEMS.filter(function (x) { return x.type === 'personal'; }));
    if (n >= 3) {
      var passCnt = Math.min(pass.length, Math.max(1, Math.floor(n / 3)));
      var rem = n - passCnt;
      var picCnt = Math.min(pics.length, Math.ceil(rem / 2));
      var perCnt = Math.min(pers.length, rem - picCnt);
      return pass.slice(0, passCnt).concat(pics.slice(0, picCnt), pers.slice(0, perCnt)).slice(0, n);
    }
    var half = Math.ceil(n / 2);
    var picked = pics.slice(0, half).concat(pers.slice(0, n - half));
    return picked.slice(0, n);
  }

  function extractQuotedEnQuestion(promptJa) {
    var m = String(promptJa || '').match(/「([A-Za-z][^」]{3,})」/);
    return m ? m[1].trim() : '';
  }

  // Phase 133 / 155 Modal: Z-kai / Studysapuri Grade 3 Writing Bridge (Cloze -> Free Writing)
  function safeSfx607(sfxObj, kind) {
    if (sfxObj && typeof sfxObj[kind] === 'function') {
      try { sfxObj[kind](); } catch (_) {}
    }
  }

  function openWritingBridgeModal(ctx, initialType) {
    var el = ctx.el, $ = ctx.$, sfx = ctx.sfx || {}, toast = ctx.toast;
    var soundAllowed = ctx.soundAllowed, speakNow = ctx.speakNow;
    var saveData = ctx.saveData, p104RecordFsrs = ctx.p104RecordFsrs;
    var actions = ctx.actions || null;

    var selType = initialType || 'all';
    var queue = pickWritingBridgeSet(selType, 4);
    if (!queue.length) { toast('ライティング型のデータが見つかりませんでした'); return; }

    var idx = 0, revealed = false, okCnt = 0;
    var missedItems = [];
    var isRevengeRound = false;
    var revengeOvercameCnt = 0;
    var dlg = $('p133WritingBridgeDlg');
    if (!dlg) {
      dlg = el('dialog', { id: 'p133WritingBridgeDlg', class: 'dlg ef-fullscreen-sheet' });
      document.body.appendChild(dlg);
    }

    function restart(nextType, customQueue) {
      if (Array.isArray(customQueue) && customQueue.length) {
        queue = customQueue.slice();
        isRevengeRound = true;
      } else {
        selType = nextType || selType;
        queue = pickWritingBridgeSet(selType, 4);
        isRevengeRound = false;
      }
      idx = 0;
      revealed = false;
      okCnt = 0;
      missedItems = [];
      render();
    }

    function render() {
      dlg.innerHTML = '';
      if (idx >= queue.length) {
        var runWriting = actions && (actions.writingAuto || actions.writing);
        var hasMissed = missedItems.length > 0;
        var wbPrimaryLabel = hasMissed
          ? ('🔁 やり残した' + missedItems.length + '型だけリベンジ！')
          : (typeof runWriting === 'function'
              ? '✍️ この型で本番3級英作文へ！'
              : (typeof global.p116RunNextPrint === 'function' ? '▶ 次のプリントへ進む' : '閉じる'));
        var wbPrimaryAction = hasMissed
          ? function () { safeSfx607(sfx, 'tap'); restart(selType, missedItems); }
          : (typeof runWriting === 'function'
              ? function () { safeSfx607(sfx, 'tap'); dlg.close(); runWriting(); }
              : (typeof global.p116RunNextPrint === 'function'
                  ? function () { safeSfx607(sfx, 'tap'); dlg.close(); global.p116RunNextPrint(); }
                  : function () { safeSfx607(sfx, 'tap'); dlg.close(); }));
        var growthText = hasMissed
          ? ('📈 今回 ' + okCnt + '/' + queue.length + '型自力クリア｜残り' + missedItems.length + '型をその場で0ミス定着しよう！')
          : (revengeOvercameCnt > 0
              ? ('📈 全' + queue.length + '型を0ミス完全突破！｜🔥 リベンジ' + revengeOvercameCnt + '型克服！')
              : ('📈 全' + queue.length + '型を0ミス完全突破！（3級2024新形式Eメール＆意見論述）'));
        dlg.appendChild(
          el('div', { style: 'text-align:center;padding:14px 6px;' },
            el('div', { style: 'font-size:1.15rem;font-weight:900;color:#065f46;' }, '✍️ 3級ライティング型ブリッジ完了！（' + okCnt + ' / ' + queue.length + '型クリア）'),
            el('div', { class: 'p148-growth-line', style: 'margin:8px 0 6px;padding:7px 10px;border-radius:10px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:0.78rem;font-weight:800;color:#065f46;' }, growthText),
            el('div', { style: 'font-size:0.8rem;color:#334155;margin-top:6px;line-height:1.55;' }, '2024新形式Eメール＆意見論述の頻出フレーズを復習リストに記録しました。型が頭に残っている今のうちに本番英作文へ進もう！'),
            el('div', { style: 'margin-top:16px;' },
              el('button', { type: 'button', class: 'btn primary', 'data-primary-cta': hasMissed ? 'writing-bridge-revenge' : 'writing-bridge-done', style: 'width:100%;padding:12px 14px;font-size:0.92rem;font-weight:900;', onclick: wbPrimaryAction }, wbPrimaryLabel)
            ),
            wbPrimaryLabel !== '閉じる'
              ? el('div', { style: 'margin-top:10px;' },
                  el('button', { type: 'button', 'data-secondary-close': '1', style: 'background:transparent;border:none;color:#64748b;font-size:0.78rem;font-weight:700;text-decoration:underline;cursor:pointer;padding:4px 8px;', onclick: function () { safeSfx607(sfx, 'tap'); dlg.close(); } }, '閉じる')
                )
              : null
          )
        );
        return;
      }

      var cur = queue[idx];
      var segs = parseWritingBridgeTemplate(cur.template);
      var fullModel = cur.template.replace(/\{\{([^}]+)\}\}/g, '$1');
      var inputs = [];
      var passedThisItem = false;
      var attemptedThisItem = false;
      var judgedThisItem = false;
      var statusDiv = el('div', { style: 'margin-top:6px;min-height:18px;font-size:0.78rem;font-weight:800;color:#475569;' }, '');
      var tipBox = el('div', { style: 'display:' + (revealed ? 'block' : 'none') + ';margin-top:8px;padding:7px 9px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;font-size:0.74rem;color:#92400e;' }, '🎯 ' + cur.tip);

      var nextBtn = el('button', {
        type: 'button', class: 'btn xs primary', style: 'font-weight:900;display:none;',
        onclick: function () {
          safeSfx607(sfx, 'tap');
          if (!passedThisItem && missedItems.indexOf(cur) === -1) missedItems.push(cur);
          idx++;
          revealed = false;
          render();
        }
      }, idx + 1 < queue.length ? '次の型へ →' : '結果を見る 🎉');

      var submitBtn = el('button', {
        type: 'button', class: 'btn xs primary', 'data-bridge-submit': '1', style: 'font-weight:900;min-height:38px;',
        onclick: function () { submitCheck(); }
      }, '✅ 決定（答え合わせ）');

      var giveUpBtn = el('button', {
        type: 'button', class: 'btn xs soft', 'data-bridge-giveup': '1', style: 'min-height:38px;',
        onclick: function () {
          safeSfx607(sfx, 'nudge');
          revealed = true;
          judgedThisItem = true;
          if (!attemptedThisItem) {
            attemptedThisItem = true;
            if (missedItems.indexOf(cur) === -1) missedItems.push(cur);
            if (typeof p104RecordFsrs === 'function') {
              p104RecordFsrs('wb:' + cur.id, false, 0, 0, { domain: 'writing_bridge', grade: '3', label: cur.title });
            }
            saveData();
          }
          var blankSegs = segs.filter(function (s) { return s.type === 'blank'; });
          for (var gi = 0; gi < inputs.length; gi++) {
            inputs[gi].value = (blankSegs[gi] && blankSegs[gi].answer) || '';
            inputs[gi].style.borderColor = '#f59e0b';
            inputs[gi].style.background = '#fffbeb';
          }
          statusDiv.style.color = '#b45309';
          var isRo429 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
          statusDiv.textContent = isRo429
            ? '📖 正解を表示しました（確認モードのため記録されません・次の型へ進めます）'
            : '📖 正解を表示しました（苦手として記録済み・次の型へ進めます）';
          tipBox.style.display = 'block';
          submitBtn.style.display = 'none';
          giveUpBtn.style.display = 'none';
          nextBtn.style.display = '';
        }
      }, '❓ 分からない（答えを見る）');

      function submitCheck() {
        var vals = inputs.map(function (inp) { return inp.value; });
        var ev = evaluateWritingBridgeAnswers(cur, vals);
        judgedThisItem = true;
        for (var i = 0; i < inputs.length; i++) {
          var inp = inputs[i];
          var r = ev.results[i];
          if (r && r.ok) {
            inp.style.borderColor = '#10b981';
            inp.style.background = '#ecfdf5';
          } else {
            inp.style.borderColor = '#f43f5e';
            inp.style.background = '#fff1f2';
          }
        }
        if (ev.allCorrect) {
          if (!passedThisItem) {
            passedThisItem = true;
            if (!attemptedThisItem) {
              attemptedThisItem = true;
              okCnt++;
              if (isRevengeRound) revengeOvercameCnt++;
              if (typeof p104RecordFsrs === 'function') {
                p104RecordFsrs('wb:' + cur.id, true, 0, 0, { domain: 'writing_bridge', grade: '3', label: cur.title });
              }
              saveData();
            }
            safeSfx607(sfx, 'ok');
            if (typeof soundAllowed === 'function' && soundAllowed() && typeof speakNow === 'function') {
              speakNow(fullModel, 0.95);
            }
          }
          statusDiv.style.color = '#065f46';
          statusDiv.textContent = isRevengeRound ? '🔥 リベンジ成功！' : '⭕ 完璧！';
          tipBox.style.display = 'block';
          submitBtn.style.display = 'none';
          giveUpBtn.style.display = 'none';
          nextBtn.style.display = '';
        } else {
          if (!attemptedThisItem) {
            attemptedThisItem = true;
            if (missedItems.indexOf(cur) === -1) missedItems.push(cur);
            if (typeof p104RecordFsrs === 'function') {
              p104RecordFsrs('wb:' + cur.id, false, 0, 0, { domain: 'writing_bridge', grade: '3', label: cur.title });
            }
            saveData();
          }
          safeSfx607(sfx, 'nudge');
          var fixes607 = [];
          for (var fi = 0; fi < ev.results.length; fi++) {
            var fr = ev.results[fi];
            if (fr && !fr.ok) {
              var typed607 = String((vals[fi] || '')).trim();
              fixes607.push((typed607 ? ('「' + typed607 + '」') : '（未入力）') + '→「' + fr.expected + '」');
            }
          }
          var fixNote607 = fixes607.length ? ('｜💡 模範修正：' + fixes607.join(' / ')) : '';
          var isRo607 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
          var recNote607 = isRo607 ? '（確認モード）' : '（初回ミスとして復習リストに記録済み）';
          statusDiv.style.color = '#be123c';
          statusDiv.textContent = '❌ ' + ev.correct + ' / ' + ev.total + ' 正解' + recNote607 + fixNote607;
          tipBox.style.display = 'block';
          nextBtn.style.display = '';
        }
      }

      var flow = el('div', {
        'data-model-en': fullModel,
        style: 'display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:12px;border-radius:12px;background:#f8fafc;border:1.5px solid #cbd5e1;font-size:0.94rem;font-weight:800;line-height:2;'
      });
      segs.forEach(function (seg) {
        if (seg.type === 'text') {
          flow.appendChild(el('span', null, seg.value));
        } else {
          var inp = el('input', {
            type: 'text',
            placeholder: seg.hint,
            autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
            style: 'width:' + Math.max(72, seg.answer.length * 11 + 18) + 'px;padding:3px 7px;border-radius:7px;border:2px solid #6366f1;font-size:0.88rem;font-weight:800;color:#0f172a;background:#fff;'
          });
          if (revealed) {
            inp.value = seg.answer;
            inp.style.borderColor = '#10b981';
            inp.style.background = '#ecfdf5';
          }
          inp.addEventListener('input', function () {
            if (judgedThisItem && !passedThisItem) {
              inp.style.borderColor = '#6366f1';
              inp.style.background = '#ffffff';
            }
          });
          inp.addEventListener('keydown', function (e) {
            if (e && e.key === 'Enter') {
              e.preventDefault();
              if (passedThisItem) nextBtn.click();
              else submitCheck();
            }
          });
          inputs.push(inp);
          flow.appendChild(inp);
        }
      });

      var enQ = extractQuotedEnQuestion(cur.promptJa);
      dlg.appendChild(
        el('div', null,
          el('div', { class: 'between', style: 'gap:8px;margin-bottom:10px;' },
            el('div', { style: 'font-weight:900;font-size:0.92rem;color:#1e1b4b;' }, (isRevengeRound ? '🔁 リベンジ・' : '✍️ ') + 'ライティング型（' + (idx + 1) + ' / ' + queue.length + '）'),
            el('button', { type: 'button', class: 'btn xs soft', onclick: function () { safeSfx607(sfx, 'tap'); dlg.close(); } }, '✕')
          ),
          el('div', { style: 'display:none;' }, cur.title),
          el('div', { style: 'padding:12px 14px;border-radius:12px;background:#eef2ff;border:1px solid #c7d2fe;margin-bottom:10px;' },
            enQ ? el('div', { style: 'font-size:0.8rem;font-weight:800;color:#4338ca;margin-bottom:4px;' }, 'Q: ' + enQ) : null,
            el('div', { style: 'font-size:1.02rem;color:#0f172a;font-weight:900;line-height:1.45;' }, cur.ja)
          ),
          flow,
          statusDiv,
          tipBox,
          el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center;' },
            submitBtn,
            giveUpBtn,
            soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: function () { safeSfx607(sfx, 'tap'); speakNow(fullModel, 0.95); } }, '🔊 お手本') : null,
            nextBtn
          ),
          el('details', { style: 'margin-top:10px;' },
            el('summary', { style: 'cursor:pointer;font-size:0.72rem;font-weight:700;color:#64748b;list-style:none;' }, '⚙️ 出題ジャンル切替'),
            el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;' },
              el('button', { type: 'button', class: 'btn xs' + (selType === 'all' ? '' : ' soft'), style: selType === 'all' ? 'background:#4f46e5;color:#fff;border-color:#4f46e5;font-weight:800;' : '', onclick: function () { safeSfx607(sfx, 'tap'); restart('all'); } }, '全ミックス'),
              el('button', { type: 'button', class: 'btn xs' + (selType === 'email' ? '' : ' soft'), style: selType === 'email' ? 'background:#0284c7;color:#fff;border-color:#0284c7;font-weight:800;' : '', onclick: function () { safeSfx607(sfx, 'tap'); restart('email'); } }, '📧 Eメール'),
              el('button', { type: 'button', class: 'btn xs' + (selType === 'opinion' ? '' : ' soft'), style: selType === 'opinion' ? 'background:#059669;color:#fff;border-color:#059669;font-weight:800;' : '', onclick: function () { safeSfx607(sfx, 'tap'); restart('opinion'); } }, '💡 意見論述')
            )
          )
        )
      );
      if (revealed) nextBtn.style.display = '';
    }

    render();
    if (!dlg.open) dlg.showModal();
  }

  // Phase 135 / 155 / 168 Modal: Eiken Grade 3 Secondary Interview Silent-Safe Instant-Response Bridge
  function openInterviewBridgeModal(ctx, initialType) {
    var el = ctx.el, $ = ctx.$, sfx = ctx.sfx || {}, toast = ctx.toast;
    var soundAllowed = ctx.soundAllowed, speakNow = ctx.speakNow;
    var saveData = ctx.saveData, p104RecordFsrs = ctx.p104RecordFsrs;
    var actions = ctx.actions || null;

    var selType = initialType || 'all';
    var queue = pickInterviewBridgeSet(selType, selType === 'rehearsal' ? 5 : 4);
    if (!queue.length) { toast('面接即答フレーズのデータが見つかりませんでした'); return; }

    var idx = 0, revealed = false, okCnt = 0;
    var missedItems = [];
    var isRevengeRound = false;
    var revengeOvercameCnt = 0;
    var dlg = $('p135InterviewBridgeDlg');
    if (!dlg) {
      dlg = el('dialog', { id: 'p135InterviewBridgeDlg', class: 'dlg ef-fullscreen-sheet' });
      document.body.appendChild(dlg);
    }

    function restart(nextType, customQueue) {
      if (Array.isArray(customQueue) && customQueue.length) {
        queue = customQueue.slice();
        isRevengeRound = true;
      } else {
        selType = nextType || selType;
        queue = pickInterviewBridgeSet(selType, selType === 'rehearsal' ? 5 : 4);
        isRevengeRound = false;
      }
      idx = 0;
      revealed = false;
      okCnt = 0;
      missedItems = [];
      render();
    }

    function render() {
      dlg.innerHTML = '';
      if (idx >= queue.length) {
        var runInterview = actions && (actions.interviewAuto || actions.interview);
        var hasMissed = missedItems.length > 0;
        var isRehearsalDone = selType === 'rehearsal';
        var ivPrimaryLabel = hasMissed
          ? ('🔁 やり残した' + missedItems.length + '型だけリベンジ！')
          : (typeof global.p116RunNextPrint === 'function'
              ? '▶ 次のプリントへ進む'
              : ((soundAllowed() && typeof runInterview === 'function') ? '🎙️ この型で本番3級二次面接へ！' : '閉じる'));
        var ivPrimaryAction = hasMissed
          ? function () { safeSfx607(sfx, 'tap'); restart(selType, missedItems); }
          : (typeof global.p116RunNextPrint === 'function'
              ? function () { safeSfx607(sfx, 'tap'); dlg.close(); global.p116RunNextPrint(); }
              : ((soundAllowed() && typeof runInterview === 'function')
                  ? function () { safeSfx607(sfx, 'tap'); dlg.close(); runInterview(); }
                  : function () { safeSfx607(sfx, 'tap'); dlg.close(); }));
        var ivGrowthText = hasMissed
          ? ('📈 今回 ' + okCnt + '/' + queue.length + '型自力クリア｜残り' + missedItems.length + '型をその場で即答定着しよう！')
          : (isRehearsalDone
              ? (revengeOvercameCnt > 0
                  ? ('📈 本番5問リハーサル Q1〜Q5 完走！｜🔥 リベンジ' + revengeOvercameCnt + '型克服！')
                  : '📈 本番5問リハーサル Q1〜Q5 を0ミス完走！（全20型バンク対応）')
              : (revengeOvercameCnt > 0
                  ? ('📈 全' + queue.length + '型を0ミス完全突破！｜🔥 リベンジ' + revengeOvercameCnt + '型克服！')
                  : ('📈 全' + queue.length + '型を0ミス完全突破！（3級二次面接 Q1〜Q5 即答型）')));
        dlg.appendChild(
          el('div', { style: 'text-align:center;padding:14px 6px;' },
            el('div', { style: 'font-size:1.15rem;font-weight:900;color:#065f46;' }, '🎙️ 3級二次面接・即答型ブリッジ完了！（' + okCnt + ' / ' + queue.length + '型クリア）'),
            el('div', { class: 'p148-growth-line', style: 'margin:8px 0 6px;padding:7px 10px;border-radius:10px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:0.78rem;font-weight:800;color:#065f46;' }, ivGrowthText),
            el('div', { style: 'font-size:0.8rem;color:#334155;margin-top:6px;line-height:1.55;' }, 'パッセージQ1・イラストQ2/Q3・個人質問Q4/Q5の満点フレーズを復習リストに記録しました！'),
            el('div', { style: 'margin-top:16px;' },
              el('button', { type: 'button', class: 'btn primary', 'data-primary-cta': hasMissed ? 'interview-bridge-revenge' : 'interview-bridge-done', style: 'width:100%;padding:12px 14px;font-size:0.92rem;font-weight:900;', onclick: ivPrimaryAction }, ivPrimaryLabel)
            ),
            ivPrimaryLabel !== '閉じる'
              ? el('div', { style: 'margin-top:10px;' },
                  el('button', { type: 'button', 'data-secondary-close': '1', style: 'background:transparent;border:none;color:#64748b;font-size:0.78rem;font-weight:700;text-decoration:underline;cursor:pointer;padding:4px 8px;', onclick: function () { safeSfx607(sfx, 'tap'); dlg.close(); } }, '閉じる')
                )
              : null
          )
        );
        return;
      }

      var cur = queue[idx];
      var segs = parseWritingBridgeTemplate(cur.template);
      var fullModel = cur.template.replace(/\{\{([^}]+)\}\}/g, '$1');
      var inputs = [];
      var passedThisItem = false;
      var attemptedThisItem = false;
      var judgedThisItem = false;
      var statusDiv = el('div', { style: 'margin-top:6px;min-height:18px;font-size:0.78rem;font-weight:800;color:#475569;' }, '');
      var tipBox = el('div', { style: 'display:' + (revealed ? 'block' : 'none') + ';margin-top:8px;padding:7px 9px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;font-size:0.74rem;color:#92400e;' }, '🎯 ' + cur.tip);

      var nextBtn = el('button', {
        type: 'button', class: 'btn xs primary', style: 'font-weight:900;display:none;',
        onclick: function () {
          safeSfx607(sfx, 'tap');
          if (!passedThisItem && missedItems.indexOf(cur) === -1) missedItems.push(cur);
          idx++;
          revealed = false;
          render();
        }
      }, idx + 1 < queue.length ? '次の型へ →' : '結果を見る 🎉');

      var submitBtn = el('button', {
        type: 'button', class: 'btn xs primary', 'data-bridge-submit': '1', style: 'font-weight:900;min-height:38px;',
        onclick: function () { submitCheck(); }
      }, '✅ 決定（答え合わせ）');

      var giveUpBtn = el('button', {
        type: 'button', class: 'btn xs soft', 'data-bridge-giveup': '1', style: 'min-height:38px;',
        onclick: function () {
          safeSfx607(sfx, 'nudge');
          revealed = true;
          judgedThisItem = true;
          if (!attemptedThisItem) {
            attemptedThisItem = true;
            if (missedItems.indexOf(cur) === -1) missedItems.push(cur);
            if (typeof p104RecordFsrs === 'function') {
              p104RecordFsrs('ivb:' + cur.id, false, 0, 0, { domain: 'interview_bridge', grade: '3', label: cur.title });
            }
            saveData();
          }
          var blankSegs = segs.filter(function (s) { return s.type === 'blank'; });
          for (var gi = 0; gi < inputs.length; gi++) {
            inputs[gi].value = (blankSegs[gi] && blankSegs[gi].answer) || '';
            inputs[gi].style.borderColor = '#f59e0b';
            inputs[gi].style.background = '#fffbeb';
          }
          statusDiv.style.color = '#b45309';
          var isRo429 = typeof window !== 'undefined' && !!window.__EIGO_FLOW_READONLY__;
          statusDiv.textContent = isRo429
            ? '📖 正解を表示しました（確認モードのため記録されません・次の型へ進めます）'
            : '📖 正解を表示しました（苦手として記録済み・次の型へ進めます）';
          tipBox.style.display = 'block';
          submitBtn.style.display = 'none';
          giveUpBtn.style.display = 'none';
          nextBtn.style.display = '';
        }
      }, '❓ 分からない（答えを見る）');

      function submitCheck() {
        var vals = inputs.map(function (inp) { return inp.value; });
        var ev = evaluateWritingBridgeAnswers(cur, vals);
        judgedThisItem = true;
        for (var i = 0; i < inputs.length; i++) {
          var inp = inputs[i];
          var r = ev.results[i];
          if (r && r.ok) {
            inp.style.borderColor = '#10b981';
            inp.style.background = '#ecfdf5';
          } else {
            inp.style.borderColor = '#f43f5e';
            inp.style.background = '#fff1f2';
          }
        }
        if (ev.allCorrect) {
          if (!passedThisItem) {
            passedThisItem = true;
            if (!attemptedThisItem) {
              attemptedThisItem = true;
              okCnt++;
              if (isRevengeRound) revengeOvercameCnt++;
              if (typeof p104RecordFsrs === 'function') {
                p104RecordFsrs('ivb:' + cur.id, true, 0, 0, { domain: 'interview_bridge', grade: '3', label: cur.title });
              }
              saveData();
            }
            safeSfx607(sfx, 'ok');
            if (typeof soundAllowed === 'function' && soundAllowed() && typeof speakNow === 'function') {
              speakNow(fullModel, 0.95);
            }
          }
          statusDiv.style.color = '#065f46';
          statusDiv.textContent = isRevengeRound ? '🔥 リベンジ成功！' : '⭕ 完璧！';
          tipBox.style.display = 'block';
          submitBtn.style.display = 'none';
          giveUpBtn.style.display = 'none';
          nextBtn.style.display = '';
        } else {
          if (!attemptedThisItem) {
            attemptedThisItem = true;
            if (missedItems.indexOf(cur) === -1) missedItems.push(cur);
            if (typeof p104RecordFsrs === 'function') {
              p104RecordFsrs('ivb:' + cur.id, false, 0, 0, { domain: 'interview_bridge', grade: '3', label: cur.title });
            }
            saveData();
          }
          safeSfx607(sfx, 'nudge');
          statusDiv.style.color = '#be123c';
          statusDiv.textContent = '❌ ' + ev.correct + ' / ' + ev.total + ' 正解 — 赤い空欄を直してもう一度「決定」を押すか、「分からない」で答えを確認しよう';
        }
      }

      var flow = el('div', {
        'data-model-en': fullModel,
        style: 'display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:12px;border-radius:12px;background:#f8fafc;border:1.5px solid #cbd5e1;font-size:0.94rem;font-weight:800;line-height:2;'
      });
      segs.forEach(function (seg) {
        if (seg.type === 'text') {
          flow.appendChild(el('span', null, seg.value));
        } else {
          var inp = el('input', {
            type: 'text',
            placeholder: seg.hint,
            autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
            style: 'width:' + Math.max(72, seg.answer.length * 11 + 18) + 'px;padding:3px 7px;border-radius:7px;border:2px solid #0284c7;font-size:0.88rem;font-weight:800;color:#0f172a;background:#fff;'
          });
          if (revealed) {
            inp.value = seg.answer;
            inp.style.borderColor = '#10b981';
            inp.style.background = '#ecfdf5';
          }
          inp.addEventListener('input', function () {
            if (judgedThisItem && !passedThisItem) {
              inp.style.borderColor = '#0284c7';
              inp.style.background = '#ffffff';
            }
          });
          inp.addEventListener('keydown', function (e) {
            if (e && e.key === 'Enter') {
              e.preventDefault();
              if (passedThisItem) nextBtn.click();
              else submitCheck();
            }
          });
          inputs.push(inp);
          flow.appendChild(inp);
        }
      });

      var ivEnQ = extractQuotedEnQuestion(cur.promptJa);
      var headerTitle = isRevengeRound
        ? ('🔁 リベンジ・二次面接・即答型（' + (idx + 1) + ' / ' + queue.length + '）')
        : (selType === 'rehearsal'
            ? ('🎯 本番リハーサル Q' + (idx + 1) + '（' + (idx + 1) + ' / ' + queue.length + '）')
            : ('🎙️ 二次面接・即答型（' + (idx + 1) + ' / ' + queue.length + '）'));
      dlg.appendChild(
        el('div', null,
          el('div', { class: 'between', style: 'gap:8px;margin-bottom:10px;' },
            el('div', { style: 'font-weight:900;font-size:0.92rem;color:#0c4a6e;' }, headerTitle),
            el('button', { type: 'button', class: 'btn xs soft', onclick: function () { safeSfx607(sfx, 'tap'); dlg.close(); } }, '✕')
          ),
          el('div', { style: 'display:none;' }, cur.title),
          el('div', { style: 'padding:12px 14px;border-radius:12px;background:#f0f9ff;border:1px solid #bae6fd;margin-bottom:10px;' },
            ivEnQ ? el('div', { style: 'font-size:0.8rem;font-weight:800;color:#0369a1;margin-bottom:4px;' }, 'Q: ' + ivEnQ) : null,
            el('div', { style: 'font-size:1.02rem;color:#0f172a;font-weight:900;line-height:1.45;' }, cur.ja)
          ),
          flow,
          statusDiv,
          tipBox,
          el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center;' },
            submitBtn,
            giveUpBtn,
            soundAllowed() ? el('button', { type: 'button', class: 'btn xs soft', onclick: function () { safeSfx607(sfx, 'tap'); speakNow(fullModel, 0.95); } }, '🔊 お手本') : null,
            nextBtn
          ),
          el('details', { style: 'margin-top:10px;' },
            el('summary', { style: 'cursor:pointer;font-size:0.72rem;font-weight:700;color:#64748b;list-style:none;' }, '⚙️ 出題ジャンル切替'),
            el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;' },
              el('button', { type: 'button', class: 'btn xs' + (selType === 'all' ? '' : ' soft'), style: selType === 'all' ? 'background:#0284c7;color:#fff;border-color:#0284c7;font-weight:800;' : '', onclick: function () { safeSfx607(sfx, 'tap'); restart('all'); } }, '全ミックス'),
              el('button', { type: 'button', class: 'btn xs' + (selType === 'rehearsal' ? '' : ' soft'), style: selType === 'rehearsal' ? 'background:#0f766e;color:#fff;border-color:#0f766e;font-weight:800;' : '', onclick: function () { safeSfx607(sfx, 'tap'); restart('rehearsal'); } }, '🎯 本番5問リハーサル'),
              el('button', { type: 'button', class: 'btn xs' + (selType === 'passage' ? '' : ' soft'), style: selType === 'passage' ? 'background:#d97706;color:#fff;border-color:#d97706;font-weight:800;' : '', onclick: function () { safeSfx607(sfx, 'tap'); restart('passage'); } }, '📖 パッセージQ1'),
              el('button', { type: 'button', class: 'btn xs' + (selType === 'picture' ? '' : ' soft'), style: selType === 'picture' ? 'background:#059669;color:#fff;border-color:#059669;font-weight:800;' : '', onclick: function () { safeSfx607(sfx, 'tap'); restart('picture'); } }, '🖼️ イラストQ2/Q3'),
              el('button', { type: 'button', class: 'btn xs' + (selType === 'personal' ? '' : ' soft'), style: selType === 'personal' ? 'background:#7c3aed;color:#fff;border-color:#7c3aed;font-weight:800;' : '', onclick: function () { safeSfx607(sfx, 'tap'); restart('personal'); } }, '💬 個人質問Q4/Q5')
            )
          )
        )
      );
      if (revealed) nextBtn.style.display = '';
    }

    render();
    if (!dlg.open) dlg.showModal();
  }

  // S9: Read & Look Up Modal

  global.EigoFlowStudySuite = Object.assign(global.EigoFlowStudySuite || {}, {
    WRITING_BRIDGE_ITEMS: WRITING_BRIDGE_ITEMS,
    INTERVIEW_BRIDGE_ITEMS: INTERVIEW_BRIDGE_ITEMS,
    parseWritingBridgeTemplate: parseWritingBridgeTemplate,
    evaluateWritingBridgeAnswers: evaluateWritingBridgeAnswers,
    pickWritingBridgeSet: pickWritingBridgeSet,
    pickInterviewBridgeSet: pickInterviewBridgeSet,
    openWritingBridgeModal: openWritingBridgeModal,
    openInterviewBridgeModal: openInterviewBridgeModal
  });
})(typeof window !== 'undefined' ? window : globalThis);
