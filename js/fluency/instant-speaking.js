// Eigo Flow — Phase 148/150/151/152/153/154/157: Grade-Scoped Instant Speaking & Daily Conversation Trainer
// + Weakness Revenge Priority, Overcoming Celebration, All-Grade Zero-Gap Summary & Live Bridge Audio Replay Observer
// + 80 Core Sentences (Grade 5: 25 / Grade 4: 25 / Grade 3: 30) — Zero-Gap G5/G4 Foundation + G3 2024 Email/Essay/Interview
// Vanilla JS standalone module: 100% offline-safe, silent-mode aware, localStorage backward-compatible.
(function (global) {
  'use strict';

  var _h = (global.EigoFlowKumonPromotion && global.EigoFlowKumonPromotion._helpers) || {};
  function getLocalDateKey(d) {
    if (typeof _h.getLocalDateKey === 'function') return _h.getLocalDateKey(d);
    var dt = d || new Date();
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }
  function p139GetDoneIdsToday() { return typeof _h.getDoneIdsToday === 'function' ? _h.getDoneIdsToday() : []; }
  function getDaysUntilEikenExam(nowDate, examDateStr) {
    return (global.EigoFlowStudyOrder && typeof global.EigoFlowStudyOrder.getDaysUntilEikenExam === 'function')
      ? global.EigoFlowStudyOrder.getDaysUntilEikenExam(nowDate, examDateStr) : -1;
  }
  // ============================================================================
  // Phase 148–157: Grade-Scoped Instant Speaking & Daily Conversation Trainer
  // 2-Stage Small-Step Flow:
  //   Step 1 (Uncomposed): Chunk-tap instant composition + model audio repeat
  //   Step 2 (Composed):   Instant spoken recall + replay audio + in-session retry
  // 80 Core Sentences (Grade 5: 25 / Grade 4: 25 / Grade 3: 30)
  //   Grade 5: Interrogatives (Which/Whose/How many/How old) + Imperatives/Daily Q&A
  //   Grade 4: Past Progressive + Infinitive + Gerund + Comparison + must/have to
  //   Grade 3: 2024 Email Reply/Question + Opinion Essay + Interview Q1–Q5
  // + Weakness Revenge Tracking (st.missed) & Fact-Based Overcoming Celebration
  // + Live Bridge Dialog Audio Replay Observer (#p135InterviewBridgeDlg / #p133WritingBridgeDlg)
  // + All-Grade Zero-Gap Summary Wired into Result Growth Feedback
  // ============================================================================
  var LS_INSTANT_SPEAKING_KEY = 'eigo_flow_instant_speaking_v1';

  // Phase 177: finishing a session must advance today's print count.
  // The result screen existed, but nothing recorded the print, so the
  // auto-nav bundle showed the same count after completion (Phase 176
  // strict audit). One session records exactly once via the shared
  // __eigoFlowRecordDailyPrintDone hook (registered by study-order.js),
  // whether the learner finished with voice or in silent mode.
  function createInstantSpeakingPrintSession() {
    return { recorded: false, printCount: null };
  }
  function recordInstantSpeakingPrintOnce(session, recordPrint) {
    if (!session) return { already: false, printCount: null };
    if (session.recorded) return { already: true, printCount: session.printCount };
    session.recorded = true;
    session.printCount = null;
    if (typeof recordPrint === 'function') {
      try {
        var n = recordPrint();
        if (typeof n === 'number' && isFinite(n)) session.printCount = n;
      } catch (_) {}
    }
    return { already: false, printCount: session.printCount };
  }

  var INSTANT_SPEAKING_BANK = {
    '5': [
      { id: 'sp5_01', tag: '5級会話', partner: 'Hi! What is your favorite sport?', jp: '私の一番好きなスポーツはサッカーです。', en: 'My favorite sport is soccer.', chunks: ['My favorite', 'sport', 'is', 'soccer.'] },
      { id: 'sp5_02', tag: '5級会話', partner: 'Do you like music?', jp: 'はい、とても好きです。', en: 'Yes, I like it very much.', chunks: ['Yes,', 'I like it', 'very much.'] },
      { id: 'sp5_03', tag: '5級文法', partner: 'Can you play the piano?', jp: 'いいえ、でもギターが弾けます。', en: 'No, but I can play the guitar.', chunks: ['No, but', 'I can play', 'the guitar.'] },
      { id: 'sp5_04', tag: '5級会話', partner: 'What time do you get up?', jp: '毎朝7時に起きます。', en: 'I get up at seven every morning.', chunks: ['I get up', 'at seven', 'every morning.'] },
      { id: 'sp5_05', tag: '5級会話', partner: 'Where is the station?', jp: 'あの大きな公園の近くです。', en: 'It is near that big park.', chunks: ['It is', 'near', 'that big park.'] },
      { id: 'sp5_06', tag: '5級会話', partner: 'How do you go to school?', jp: '歩いて学校へ行きます。', en: 'I walk to school every day.', chunks: ['I walk', 'to school', 'every day.'] },
      { id: 'sp5_07', tag: '5級会話', partner: 'Are you hungry now?', jp: 'はい、ピザが食べたいです。', en: 'Yes, I want some pizza.', chunks: ['Yes,', 'I want', 'some pizza.'] },
      { id: 'sp5_08', tag: '5級会話', partner: 'Who is that boy?', jp: '彼は私のクラスメイトのケンです。', en: 'He is my classmate Ken.', chunks: ['He is', 'my classmate', 'Ken.'] },
      { id: 'sp5_09', tag: '5級会話', partner: 'What do you do after school?', jp: 'たいてい図書館で勉強します。', en: 'I usually study at the library.', chunks: ['I usually', 'study', 'at the library.'] },
      { id: 'sp5_10', tag: '5級会話', partner: 'Let us play tennis today!', jp: 'いいですね！公園へ行きましょう。', en: 'Good idea! Let us go to the park.', chunks: ['Good idea!', 'Let us go', 'to the park.'] },
      { id: 'sp5_11', tag: '5級文法', partner: 'How many brothers do you have?', jp: '兄が1人います。', en: 'I have one older brother.', chunks: ['I have', 'one', 'older brother.'] },
      { id: 'sp5_12', tag: '5級会話', partner: 'What day is it today?', jp: '今日は土曜日です。', en: 'It is Saturday today.', chunks: ['It is', 'Saturday', 'today.'] },
      { id: 'sp5_13', tag: '5級文法', partner: 'Whose bag is this?', jp: 'それは私の姉のかばんです。', en: "It is my sister's bag.", chunks: ['It is', "my sister's", 'bag.'] },
      { id: 'sp5_14', tag: '5級文法', partner: 'What are you doing now?', jp: '今英語を勉強しています。', en: 'I am studying English now.', chunks: ['I am', 'studying English', 'now.'] },
      { id: 'sp5_15', tag: '5級会話', partner: 'Do you have any pets?', jp: 'はい、かわいい犬を飼っています。', en: 'Yes, I have a cute dog.', chunks: ['Yes,', 'I have', 'a cute dog.'] },
      { id: 'sp5_16', tag: '5級会話', partner: 'Where are you from?', jp: '日本の東京出身です。', en: 'I am from Tokyo, Japan.', chunks: ['I am', 'from', 'Tokyo, Japan.'] },
      { id: 'sp5_17', tag: '5級会話', partner: 'What subject do you like?', jp: '理科と算数が好きです。', en: 'I like science and math.', chunks: ['I like', 'science', 'and math.'] },
      { id: 'sp5_18', tag: '5級会話', partner: 'How old is your little sister?', jp: '彼女は8歳です。', en: 'She is eight years old.', chunks: ['She is', 'eight', 'years old.'] },
      { id: 'sp5_19', tag: '5級会話', partner: 'How is the weather today?', jp: '今日は晴れて暖かいです。', en: 'It is sunny and warm today.', chunks: ['It is', 'sunny and warm', 'today.'] },
      { id: 'sp5_20', tag: '5級会話', partner: 'Thank you very much for your help!', jp: 'どういたしまして！', en: 'You are very welcome!', chunks: ['You are', 'very', 'welcome!'] },
      { id: 'sp5_21', tag: '5級疑問詞Which', partner: 'Which do you like, apples or oranges?', jp: '私はりんごがとても好きです。', en: 'I like apples very much.', chunks: ['I like', 'apples', 'very much.'] },
      { id: 'sp5_22', tag: '5級疑問詞Whose', partner: 'Whose notebook is on the desk?', jp: 'それはケンの新しいノートです。', en: "It is Ken's new notebook.", chunks: ['It is', "Ken's", 'new notebook.'] },
      { id: 'sp5_23', tag: '5級疑問詞How many', partner: 'How many books are in your bag?', jp: 'かばんの中に本が3冊あります。', en: 'I have three books in my bag.', chunks: ['I have', 'three books', 'in my bag.'] },
      { id: 'sp5_24', tag: '5級疑問詞How old', partner: 'How old is your father?', jp: '私の父は42歳です。', en: 'My father is forty-two years old.', chunks: ['My father is', 'forty-two', 'years old.'] },
      { id: 'sp5_25', tag: '5級命令文・時刻', partner: 'What time is it now?', jp: 'もう8時です。急ぎましょう！', en: 'It is eight now. Let us hurry!', chunks: ['It is', 'eight now.', 'Let us hurry!'] }
    ],
    '4': [
      { id: 'sp4_01', tag: '4級過去', partner: 'What did you do last Sunday?', jp: '家族と動物園に行きました。', en: 'I went to the zoo with my family.', chunks: ['I went', 'to the zoo', 'with my family.'] },
      { id: 'sp4_02', tag: '4級未来', partner: 'What are you going to do tomorrow?', jp: '友達と映画を見るつもりです。', en: 'I am going to watch a movie with my friend.', chunks: ['I am going to', 'watch a movie', 'with my friend.'] },
      { id: 'sp4_03', tag: '4級比較', partner: 'Which is faster, a train or a bus?', jp: '電車のほうがバスより速いです。', en: 'A train is faster than a bus.', chunks: ['A train', 'is faster', 'than a bus.'] },
      { id: 'sp4_04', tag: '4級依頼', partner: 'Could you open the window?', jp: 'もちろんです。今開けますね。', en: 'Sure. I will open it now.', chunks: ['Sure.', 'I will open', 'it now.'] },
      { id: 'sp4_05', tag: '4級不定詞', partner: 'Why do you study English?', jp: '外国の友達と話したいからです。', en: 'Because I want to talk with foreign friends.', chunks: ['Because', 'I want to talk', 'with foreign friends.'] },
      { id: 'sp4_06', tag: '4級会話', partner: 'How long does it take to the station?', jp: '歩いて約10分かかります。', en: 'It takes about ten minutes on foot.', chunks: ['It takes', 'about ten minutes', 'on foot.'] },
      { id: 'sp4_07', tag: '4級過去', partner: 'Did you enjoy the school festival?', jp: 'はい、とても楽しかったです。', en: 'Yes, I enjoyed it very much.', chunks: ['Yes,', 'I enjoyed it', 'very much.'] },
      { id: 'sp4_08', tag: '4級助動詞', partner: 'You look busy today.', jp: '宿題を終わらせなければなりません。', en: 'I have to finish my homework.', chunks: ['I have to', 'finish', 'my homework.'] },
      { id: 'sp4_09', tag: '4級最上級', partner: 'What season do you like the best?', jp: '夏が一番好きです。', en: 'I like summer the best.', chunks: ['I like', 'summer', 'the best.'] },
      { id: 'sp4_10', tag: '4級会話', partner: 'Will you come to my party?', jp: 'はい、喜んで行きます！', en: 'Yes, I would love to come!', chunks: ['Yes,', 'I would love', 'to come!'] },
      { id: 'sp4_11', tag: '4級文法', partner: 'Is there a park near your house?', jp: 'はい、近くに大きな公園があります。', en: 'Yes, there is a big park nearby.', chunks: ['Yes,', 'there is', 'a big park', 'nearby.'] },
      { id: 'sp4_12', tag: '4級助動詞', partner: 'It is getting dark outside.', jp: '6時前に家に帰るべきです。', en: 'We should go home before six.', chunks: ['We should', 'go home', 'before six.'] },
      { id: 'sp4_13', tag: '4級過去進行', partner: 'What were you doing at eight?', jp: '兄とテレビを見ていました。', en: 'I was watching TV with my brother.', chunks: ['I was', 'watching TV', 'with my brother.'] },
      { id: 'sp4_14', tag: '4級不定詞', partner: 'Why did you go to the library?', jp: '本を借りるためにそこへ行きました。', en: 'I went there to borrow a book.', chunks: ['I went there', 'to borrow', 'a book.'] },
      { id: 'sp4_15', tag: '4級文法', partner: 'What did you buy for your mom?', jp: '彼女にきれいな花をあげました。', en: 'I gave her a nice flower.', chunks: ['I gave', 'her', 'a nice flower.'] },
      { id: 'sp4_16', tag: '4級最上級', partner: 'Who is the tallest in your class?', jp: 'ケンがクラスで一番背が高いです。', en: 'Ken is the tallest boy in our class.', chunks: ['Ken is', 'the tallest boy', 'in our class.'] },
      { id: 'sp4_17', tag: '4級接続詞', partner: 'What do you do when you are tired?', jp: '疲れているときは音楽を聴きます。', en: 'I listen to music when I am tired.', chunks: ['I listen to music', 'when', 'I am tired.'] },
      { id: 'sp4_18', tag: '4級会話', partner: 'How much is this T-shirt?', jp: 'それは2000円です。', en: 'It is two thousand yen.', chunks: ['It is', 'two thousand', 'yen.'] },
      { id: 'sp4_19', tag: '4級会話', partner: 'It is hot in this room.', jp: '窓を開けてもいいですか？', en: 'May I open the window?', chunks: ['May I', 'open', 'the window?'] },
      { id: 'sp4_20', tag: '4級過去', partner: 'You look very happy today!', jp: 'はい、英語でいい点を取りました。', en: 'Yes, I got a good score in English.', chunks: ['Yes,', 'I got', 'a good score', 'in English.'] },
      { id: 'sp4_21', tag: '4級過去進行', partner: 'What were you doing when I called you?', jp: 'あなたが電話したとき、私は夕食を作っていました。', en: 'I was cooking dinner when you called.', chunks: ['I was', 'cooking dinner', 'when you called.'] },
      { id: 'sp4_22', tag: '4級不定詞', partner: 'What do you want to be in the future?', jp: '将来、英語の先生になりたいです。', en: 'I want to be an English teacher.', chunks: ['I want', 'to be', 'an English teacher.'] },
      { id: 'sp4_23', tag: '4級動名詞', partner: 'What is your favorite hobby?', jp: '日曜日にケーキを作るのを楽しんでいます。', en: 'I enjoy making cakes on Sundays.', chunks: ['I enjoy', 'making cakes', 'on Sundays.'] },
      { id: 'sp4_24', tag: '4級比較', partner: 'Is English more difficult than math for you?', jp: '私にとって英語は算数よりおもしろいです。', en: 'English is more interesting than math.', chunks: ['English is', 'more interesting', 'than math.'] },
      { id: 'sp4_25', tag: '4級助動詞must', partner: 'Can we talk loudly in the library?', jp: 'いいえ、図書館では静かにしなければなりません。', en: 'No, we must be quiet in the library.', chunks: ['No, we must', 'be quiet', 'in the library.'] }
    ],
    '3': [
      { id: 'sp3_01', tag: '3級現在完了', partner: 'Have you ever been to Kyoto?', jp: 'はい、昨年一度行ったことがあります。', en: 'Yes, I have been there once last year.', chunks: ['Yes,', 'I have been', 'there once', 'last year.'] },
      { id: 'sp3_02', tag: '3級現在完了', partner: 'How long have you studied English?', jp: '3年間英語を勉強しています。', en: 'I have studied English for three years.', chunks: ['I have studied', 'English', 'for three years.'] },
      { id: 'sp3_03', tag: '3級受動態', partner: 'Where is this camera made?', jp: 'それは日本で作られています。', en: 'It is made in Japan.', chunks: ['It is', 'made', 'in Japan.'] },
      { id: 'sp3_04', tag: '3級動名詞', partner: 'What do you think about reading books?', jp: '本を読むことは大切だと思います。', en: 'I think that reading books is important.', chunks: ['I think that', 'reading books', 'is important.'] },
      { id: 'sp3_05', tag: '3級接続詞if', partner: 'What will you do if it rains tomorrow?', jp: 'もし明日雨が降ったら家にいます。', en: 'If it rains tomorrow, I will stay home.', chunks: ['If it rains', 'tomorrow,', 'I will stay home.'] },
      { id: 'sp3_06', tag: '3級It-for-to', partner: 'Is it easy for you to cook dinner?', jp: '私にとって夕食を作るのは楽しいです。', en: 'It is fun for me to cook dinner.', chunks: ['It is fun', 'for me', 'to cook dinner.'] },
      { id: 'sp3_07', tag: '3級道案内', partner: 'Could you tell me how to get to the museum?', jp: 'まっすぐ行って右に曲がってください。', en: 'Go straight and turn right at the corner.', chunks: ['Go straight', 'and turn right', 'at the corner.'] },
      { id: 'sp3_08', tag: '3級分詞', partner: 'Who is the girl talking with Ken?', jp: 'ケンと話している女の子は私の姉です。', en: 'The girl talking with Ken is my sister.', chunks: ['The girl', 'talking with Ken', 'is my sister.'] },
      { id: 'sp3_09', tag: '3級重要熟語', partner: 'What are you looking forward to?', jp: '来週あなたに会うのを楽しみにしています。', en: 'I am looking forward to seeing you next week.', chunks: ['I am looking forward', 'to seeing you', 'next week.'] },
      { id: 'sp3_10', tag: '面接Q5', partner: 'Why do you like your hometown?', jp: '親切な人がたくさん住んでいるからです。', en: 'Because many kind people live there.', chunks: ['Because', 'many kind people', 'live there.'] },
      { id: 'sp3_11', tag: '面接Q2', partner: 'What is the boy doing?', jp: '彼はベンチで本を読んでいます。', en: 'He is reading a book on the bench.', chunks: ['He is', 'reading a book', 'on the bench.'] },
      { id: 'sp3_12', tag: '面接Q2', partner: 'What are the two girls doing?', jp: '彼女たちは一緒に写真を撮っています。', en: 'They are taking a picture together.', chunks: ['They are', 'taking a picture', 'together.'] },
      { id: 'sp3_13', tag: '面接Q3', partner: 'What is the woman going to do?', jp: '彼女は花を買うつもりです。', en: 'She is going to buy some flowers.', chunks: ['She is going to', 'buy', 'some flowers.'] },
      { id: 'sp3_14', tag: '面接Q3', partner: 'Where is the cat in the picture?', jp: 'それは大きな木の下で眠っています。', en: 'It is sleeping under the big tree.', chunks: ['It is', 'sleeping', 'under the big tree.'] },
      { id: 'sp3_15', tag: '面接Q4', partner: 'Do you like to travel?', jp: 'はい、家族と北海道へ行きました。', en: 'Yes, I went to Hokkaido with my family.', chunks: ['Yes,', 'I went to Hokkaido', 'with my family.'] },
      { id: 'sp3_16', tag: '面接Q4', partner: 'Do you play any sports?', jp: 'いいえ、でも音楽を聴くのが好きです。', en: 'No, but I enjoy listening to music.', chunks: ['No, but', 'I enjoy', 'listening to music.'] },
      { id: 'sp3_17', tag: '面接Q5', partner: 'Which do you prefer, summer or winter?', jp: 'スキーが好きなので冬のほうが好きです。', en: 'I prefer winter because I like skiing.', chunks: ['I prefer winter', 'because', 'I like skiing.'] },
      { id: 'sp3_18', tag: '面接Q5', partner: 'What do you usually do on weekends?', jp: 'たいてい家で勉強してゲームをします。', en: 'I usually study and play games at home.', chunks: ['I usually', 'study and play games', 'at home.'] },
      { id: 'sp3_19', tag: '3級関係代名詞', partner: 'What kind of movie do you like?', jp: '私を笑わせてくれる映画が好きです。', en: 'I like movies that make me laugh.', chunks: ['I like movies', 'that', 'make me laugh.'] },
      { id: 'sp3_20', tag: '3級ask人to', partner: 'What did your teacher tell you?', jp: '彼女は私たちにノートを持ってくるよう頼みました。', en: 'She asked us to bring our notebooks.', chunks: ['She asked us', 'to bring', 'our notebooks.'] },
      { id: 'sp3_21', tag: 'Eメール返信', partner: 'Hi! Thank you for your e-mail. Where did you go last weekend?', jp: '私は家族と新しい公園に行きました。', en: 'I went to a new park with my family.', chunks: ['I went to', 'a new park', 'with my family.'] },
      { id: 'sp3_22', tag: 'Eメール返信', partner: 'What did you enjoy the most at the festival?', jp: '友達と美味しい料理を食べるのが楽しかったです。', en: 'I enjoyed eating delicious food with my friends.', chunks: ['I enjoyed', 'eating delicious food', 'with my friends.'] },
      { id: 'sp3_23', tag: 'Eメール逆質問', partner: "Write a question about your friend's new hobby in your e-mail.", jp: 'どれくらいの間それを練習していますか？', en: 'How long have you practiced it?', chunks: ['How long', 'have you', 'practiced it?'] },
      { id: 'sp3_24', tag: 'Eメール逆質問', partner: 'Ask your friend when they can meet next month in your e-mail.', jp: '来月のいつ会うことができますか？', en: 'When can we meet next month?', chunks: ['When', 'can we meet', 'next month?'] },
      { id: 'sp3_25', tag: '意見論述・主張', partner: 'Do you think students should study abroad?', jp: 'はい、生徒は留学するべきだと思います。', en: 'Yes, I think students should study abroad.', chunks: ['Yes, I think', 'students should', 'study abroad.'] },
      { id: 'sp3_26', tag: '意見論述・理由1', partner: 'Give your first reason for studying abroad.', jp: '第一に、彼らはたくさんの新しい友達を作ることができます。', en: 'First, they can make many new friends.', chunks: ['First,', 'they can make', 'many new friends.'] },
      { id: 'sp3_27', tag: '意見論述・理由2', partner: 'Give your second reason for studying abroad.', jp: '第二に、外国の文化について学ぶことができます。', en: 'Second, they can learn about foreign cultures.', chunks: ['Second,', 'they can learn', 'about foreign cultures.'] },
      { id: 'sp3_28', tag: '意見論述・主張', partner: 'Do you like to study at home or at the library?', jp: '静かなので図書館で勉強するほうが好きです。', en: 'I like to study at the library because it is quiet.', chunks: ['I like to study', 'at the library', 'because it is quiet.'] },
      { id: 'sp3_29', tag: '面接Q1', partner: 'Why do many people visit this town?', jp: 'たくさんの古いお寺を見ることができるからです。', en: 'Because they can see many old temples.', chunks: ['Because', 'they can see', 'many old temples.'] },
      { id: 'sp3_30', tag: '面接Q1', partner: 'How can students help protect the environment?', jp: '毎日自分のボトルを使うことによってです。', en: 'By using their own bottles every day.', chunks: ['By using', 'their own bottles', 'every day.'] }
    ]
  };

  function p148LoadSpeakingState() {
    try {
      if (typeof localStorage === 'undefined') return { mastered: {}, composed: {}, missed: {}, totalRuns: 0 };
      var raw = localStorage.getItem(LS_INSTANT_SPEAKING_KEY);
      if (!raw) return { mastered: {}, composed: {}, missed: {}, totalRuns: 0 };
      var parsed = JSON.parse(raw);
      return {
        mastered: (parsed && parsed.mastered && typeof parsed.mastered === 'object') ? parsed.mastered : {},
        composed: (parsed && parsed.composed && typeof parsed.composed === 'object') ? parsed.composed : {},
        missed: (parsed && parsed.missed && typeof parsed.missed === 'object') ? parsed.missed : {},
        totalRuns: (parsed && Number(parsed.totalRuns)) || 0
      };
    } catch (_) {
      return { mastered: {}, composed: {}, missed: {}, totalRuns: 0 };
    }
  }

  function p148SaveSpeakingState(st) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_INSTANT_SPEAKING_KEY, JSON.stringify(st));
      }
    } catch (_) {}
  }

  function getInstantSpeakingPool(grade) {
    var g = String(grade || '3');
    if (g !== '5' && g !== '4' && g !== '3') g = '3';
    var base = (INSTANT_SPEAKING_BANK[g] || INSTANT_SPEAKING_BANK['3']).slice();
    // Dynamically pull bonus items from fluency-lessons.js if loaded on window
    try {
      var fl = global.EIGO_FLOW_FLUENCY_LESSONS || global.FLUENCY_LESSONS || null;
      var arr = Array.isArray(fl) ? fl : (fl && Array.isArray(fl.lessons) ? fl.lessons : []);
      for (var i = 0; i < arr.length && base.length < 40; i++) {
        var it = arr[i];
        if (!it || (it.grade && String(it.grade) !== g)) continue;
        var en = String(it.en || it.answer || '').trim();
        var jp = String(it.jp || it.ja || '').trim();
        if (!en || !jp) continue;
        var words = en.split(/\s+/).filter(Boolean);
        if (words.length < 3 || words.length > 10) continue;
        var mid = Math.ceil(words.length / 3);
        var chunks = [];
        for (var k = 0; k < words.length; k += mid) {
          chunks.push(words.slice(k, k + mid).join(' '));
        }
        base.push({
          id: 'fl_' + g + '_' + i,
          tag: g + '級応用',
          partner: String(it.partner || it.prompt || 'Tell me in English!'),
          jp: jp,
          en: en,
          chunks: chunks
        });
      }
    } catch (_) {}
    return base;
  }

  function pickInstantSpeakingBatch(grade, count) {
    var pool = getInstantSpeakingPool(grade);
    var st = p148LoadSpeakingState();
    var mastered = st.mastered || {};
    var composed = st.composed || {};
    var missed = st.missed || {};
    var missedFirst = pool.filter(function (x) { return !!missed[x.id]; });
    var readyStep2 = pool.filter(function (x) { return !missed[x.id] && !!composed[x.id] && !mastered[x.id]; });
    var brandNew = pool.filter(function (x) { return !missed[x.id] && !composed[x.id] && !mastered[x.id]; });
    var rest = pool.filter(function (x) { return !missed[x.id] && !!mastered[x.id]; });
    return missedFirst.concat(readyStep2).concat(brandNew).concat(rest).slice(0, Math.max(1, Number(count) || 5));
  }

  function getGradeSpeakingProgress(grade, st) {
    var pool = getInstantSpeakingPool(grade);
    var state = st || p148LoadSpeakingState();
    var masteredMap = state.mastered || {};
    var composedMap = state.composed || {};
    var missedMap = state.missed || {};
    var masteredInGrade = 0;
    var composedInGrade = 0;
    var missedInGrade = 0;
    for (var i = 0; i < pool.length; i++) {
      var id = pool[i].id;
      if (masteredMap[id]) masteredInGrade += 1;
      if (composedMap[id] || masteredMap[id]) composedInGrade += 1;
      if (missedMap[id]) missedInGrade += 1;
    }
    return { total: pool.length, mastered: masteredInGrade, composed: composedInGrade, missed: missedInGrade };
  }

  function getAllGradesSpeakingSummary(st) {
    var state = st || p148LoadSpeakingState();
    var g5 = getGradeSpeakingProgress('5', state);
    var g4 = getGradeSpeakingProgress('4', state);
    var g3 = getGradeSpeakingProgress('3', state);
    return {
      '5': g5,
      '4': g4,
      '3': g3,
      totalAll: g5.total + g4.total + g3.total,
      masteredAll: g5.mastered + g4.mastered + g3.mastered,
      composedAll: g5.composed + g4.composed + g3.composed,
      missedAll: g5.missed + g4.missed + g3.missed
    };
  }

  function shuffleSimple(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function speakEnglishSafe(text, silent, onEnd) {
    try {
      if (silent || typeof speechSynthesis === 'undefined') {
        if (typeof onEnd === 'function') onEnd();
        return;
      }
      var line = String(text || '').trim();
      if (!line) {
        if (typeof onEnd === 'function') onEnd();
        return;
      }
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(line);
      u.lang = 'en-US';
      u.rate = 1.0;
      if (typeof onEnd === 'function') {
        var done = false;
        var finish = function () { if (done) return; done = true; onEnd(); };
        u.onend = finish;
        u.onerror = finish;
      }
      speechSynthesis.speak(u);
    } catch (_) {
      if (typeof onEnd === 'function') onEnd();
    }
  }

  function isSilentModeActive() {
    try {
      if (typeof global.EigoFlowSoundAllowed === 'function') {
        return !global.EigoFlowSoundAllowed();
      }
      if (typeof document !== 'undefined' && document.body && document.body.dataset) {
        if (document.body.dataset.silent === '1' || document.body.dataset.silent === 'true') return true;
      }
      if (typeof localStorage !== 'undefined') {
        var s = localStorage.getItem('eigo_flow_silent_mode');
        if (s === '1' || s === 'true') return true;
      }
    } catch (_) {}
    return false;
  }

  function openInstantSpeakingModal(ctx, initialGrade) {
    if (typeof document === 'undefined' || !document.body) return null;
    var tg = String(initialGrade || (ctx && ctx.tg) || '3');
    var silent = !!(ctx && ctx.silent);
    var batch = pickInstantSpeakingBatch(tg, 5);
    var queue = batch.map(function (item) { return Object.assign({}, item, { _retry: false }); });
    var st = p148LoadSpeakingState();
    var beforeMastered = Object.keys(st.mastered || {}).length;
    var beforeComposed = Object.keys(st.composed || {}).length;

    var dlg = document.getElementById('p148InstantSpeakDlg');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'p148InstantSpeakDlg';
      dlg.className = 'dlg ef-fullscreen-sheet';
      document.body.appendChild(dlg);
    }

    var idx = 0;
    var clearedIds = {};
    var overcameIds = {};
    var pickedChunks = [];
    var shuffledChunks = [];
    var revealed = false;
    var feedback = null;
    var curIsStep2 = false;
    var printSession = createInstantSpeakingPrintSession();

    var activeReplayBtn = null;
    var replayResetTimer = null;
    function resetActiveReplayBtn() {
      if (replayResetTimer) { clearTimeout(replayResetTimer); replayResetTimer = null; }
      if (activeReplayBtn) {
        if (activeReplayBtn.dataset && activeReplayBtn.dataset.idleLabel) {
          activeReplayBtn.textContent = activeReplayBtn.dataset.idleLabel;
        }
        if (activeReplayBtn.dataset) activeReplayBtn.dataset.playing = '0';
        if (activeReplayBtn.classList) activeReplayBtn.classList.remove('is-speaking');
        activeReplayBtn = null;
      }
    }

    function speakLine(text, onEnd) {
      speakEnglishSafe(text, silent, onEnd);
    }

    function makeReplayBtn(text, label, extraCls) {
      var idleTxt = label || '🔊 もう1回聞く';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn xs soft ' + (extraCls || 'p148-replay-audio');
      btn.style.cssText = 'font-weight:800;white-space:nowrap;';
      btn.dataset.idleLabel = idleTxt;
      btn.dataset.playing = '0';
      btn.textContent = idleTxt;
      btn.addEventListener('click', function () {
        if (btn.dataset.playing === '1') {
          try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (_) {}
          resetActiveReplayBtn();
          return;
        }
        resetActiveReplayBtn();
        btn.dataset.playing = '1';
        btn.classList.add('is-speaking');
        btn.textContent = '■ 止める';
        activeReplayBtn = btn;
        var estMs = Math.min(12000, Math.max(2000, String(text || '').length * 120));
        replayResetTimer = setTimeout(function () { if (activeReplayBtn === btn) resetActiveReplayBtn(); }, estMs);
        speakLine(text, function () { if (activeReplayBtn === btn) resetActiveReplayBtn(); });
      });
      return btn;
    }

    function initStep() {
      var cur = queue[idx];
      pickedChunks = [];
      revealed = false;
      feedback = null;
      curIsStep2 = !silent && !!(cur && (st.composed[cur.id] || st.mastered[cur.id]));
      shuffledChunks = cur ? shuffleSimple(cur.chunks) : [];
    }

    function recordStep1ChunkAnswer(cur, isOk) {
      if (isOk) {
        if (st.missed && st.missed[cur.id]) {
          delete st.missed[cur.id];
          overcameIds[cur.id] = true;
        }
        st.composed[cur.id] = getLocalDateKey();
        if (silent) st.mastered[cur.id] = getLocalDateKey();
        clearedIds[cur.id] = true;
        p148SaveSpeakingState(st);
      } else {
        st.missed = st.missed || {};
        st.missed[cur.id] = getLocalDateKey();
        p148SaveSpeakingState(st);
      }
      if (!silent) speakLine(cur.en);
      feedback = { ok: isOk, en: cur.en };
      render();
    }

    function recordStep2VoiceAnswer(cur, isOk) {
      if (isOk) {
        if (st.missed && st.missed[cur.id]) {
          delete st.missed[cur.id];
          overcameIds[cur.id] = true;
        }
        st.mastered[cur.id] = getLocalDateKey();
        st.composed[cur.id] = st.composed[cur.id] || getLocalDateKey();
        clearedIds[cur.id] = true;
        p148SaveSpeakingState(st);
      } else {
        st.missed = st.missed || {};
        st.missed[cur.id] = getLocalDateKey();
        p148SaveSpeakingState(st);
        queue.push(Object.assign({}, cur, { _retry: true }));
      }
      advanceOrFinish();
    }

    function advanceOrFinish() {
      if (idx + 1 < queue.length) {
        idx += 1;
        initStep();
        render();
      } else {
        if (!printSession.recorded) st.totalRuns = (Number(st.totalRuns) || 0) + 1;
        recordInstantSpeakingPrintOnce(printSession, function () {
          if (typeof global.__eigoFlowRecordDailyPrintDone === 'function') {
            return global.__eigoFlowRecordDailyPrintDone();
          }
          return null;
        });
        p148SaveSpeakingState(st);
        if (ctx && typeof ctx.getKmState === 'function') {
          try {
            var ks = ctx.getKmState();
            if (ks) {
              ks.instantSpeakingDone = Object.assign({}, ks.instantSpeakingDone || {}, st.mastered);
              if (typeof ctx.saveData === 'function') ctx.saveData();
            }
          } catch (_) {}
        }
        idx = queue.length;
        render();
      }
    }

    function render() {
      dlg.innerHTML = '';
      var wrap = document.createElement('div');

      if (idx >= queue.length) {
        var okCnt = Object.keys(clearedIds).length;
        var overcameCnt = Object.keys(overcameIds).length;
        var afterMastered = Object.keys(st.mastered || {}).length;
        var afterComposed = Object.keys(st.composed || {}).length;
        var newlyMastered = Math.max(0, afterMastered - beforeMastered);
        var newlyComposed = Math.max(0, afterComposed - beforeComposed);
        var prog = getGradeSpeakingProgress(tg, st);
        var allSum = getAllGradesSpeakingSummary(st);
        var g54Zero = allSum['5'].total > 0 && allSum['4'].total > 0 &&
          allSum['5'].mastered >= allSum['5'].total && allSum['4'].mastered >= allSum['4'].total;
        wrap.style.cssText = 'text-align:center;padding:10px 4px;';

        var hero = document.createElement('div');
        hero.style.cssText = 'font-size:1.15rem;font-weight:900;color:#065f46;';
        hero.textContent = '💬 英検' + tg + '級 瞬間英会話 ' + okCnt + '/' + batch.length + '問クリア！';
        wrap.appendChild(hero);

        var growthLine = document.createElement('div');
        growthLine.className = 'p148-growth-line';
        growthLine.style.cssText = 'margin:8px 0 12px;padding:7px 10px;border-radius:10px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:0.78rem;font-weight:800;color:#065f46;';
        var overcomeTag = overcameCnt > 0 ? ('｜🔥 苦手' + overcameCnt + '文克服！') : '';
        var completeTag = prog.mastered >= prog.total ? ('｜🏆 ' + tg + '級完全制覇！') : '';
        var g54ZeroTag = g54Zero ? '｜🏆 5・4級土台コンプリート！' : '';
        if (newlyMastered > 0) {
          growthLine.textContent = '📈 累計瞬間発話：' + afterMastered + '文習得（' + tg + '級 ' + prog.mastered + '/' + prog.total + '文・今回＋' + newlyMastered + '文UP！）' + overcomeTag + completeTag + g54ZeroTag;
        } else if (newlyComposed > 0) {
          growthLine.textContent = '📈 Step 1 英作文クリア：' + afterComposed + '文（' + tg + '級 ' + prog.composed + '/' + prog.total + '文・次回はStep 2 瞬間発話へ！）' + overcomeTag;
        } else {
          growthLine.textContent = '📈 累計瞬間発話：' + afterMastered + '文習得（' + tg + '級 ' + prog.mastered + '/' + prog.total + '文・定着強化完了！）' + overcomeTag + completeTag + g54ZeroTag;
        }
        wrap.appendChild(growthLine);

        var isRo429 = typeof global !== 'undefined' && !!global.__EIGO_FLOW_READONLY__;
        if (isRo429 || printSession.printCount !== null) {
          var printLine = document.createElement('div');
          printLine.className = 'p177-print-line';
          printLine.style.cssText = 'margin:0 0 12px;font-size:0.82rem;font-weight:900;color:' + (isRo429 ? '#0369a1;' : '#065f46;');
          printLine.textContent = isRo429
            ? '🔒 確認モードのため今日の枚数は記録されません'
            : ('✅ 今日のプリントは' + printSession.printCount + '枚完了しました');
          wrap.appendChild(printLine);
        }

        var primaryBtn = document.createElement('button');
        primaryBtn.type = 'button';
        primaryBtn.className = 'btn primary p148-next-cta';
        primaryBtn.style.cssText = 'width:100%;min-height:44px;font-weight:900;padding:11px 14px;';
        primaryBtn.textContent = '★ おすすめ本線 ▶ 次のプリントへ進む';
        primaryBtn.addEventListener('click', function () {
          if (typeof dlg.close === 'function') { try { dlg.close(); } catch (_) {} }
          if (typeof global.p116RunNextPrint === 'function') global.p116RunNextPrint();
        });
        wrap.appendChild(primaryBtn);

        var more = document.createElement('details');
        more.style.cssText = 'margin-top:10px;text-align:left;padding:7px 10px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;';
        var sum = document.createElement('summary');
        sum.style.cssText = 'cursor:pointer;font-size:0.74rem;font-weight:800;color:#475569;list-style:none;';
        sum.textContent = 'その他の操作を見る';
        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'btn xs soft';
        closeBtn.style.cssText = 'margin-top:8px;';
        closeBtn.textContent = '閉じる';
        closeBtn.addEventListener('click', function () { if (typeof dlg.close === 'function') { try { dlg.close(); } catch (_) {} } });
        more.appendChild(sum);
        more.appendChild(closeBtn);
        wrap.appendChild(more);

        dlg.appendChild(wrap);
        return;
      }

      var cur = queue[idx];
      var hdr = document.createElement('div');
      hdr.className = 'between';
      hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;';
      var titleSpan = document.createElement('span');
      titleSpan.className = 'p148-step-title';
      titleSpan.style.cssText = 'font-size:0.78rem;font-weight:900;color:#4338ca;';
      var isWeakRevenge = !!(st.missed && st.missed[cur.id]);
      var stageTag = cur._retry ? '・再チャレンジ' : (isWeakRevenge ? '・苦手リベンジ' : (silent ? '' : (curIsStep2 ? '・Step 2 瞬間発話' : '・Step 1 英作文')));
      titleSpan.textContent = '💬 英検' + tg + '級 瞬間英会話（' + (idx + 1) + ' / ' + queue.length + '）' + stageTag;
      var xBtn = document.createElement('button');
      xBtn.type = 'button';
      xBtn.className = 'btn xs soft';
      xBtn.textContent = '✕';
      xBtn.addEventListener('click', function () { if (typeof dlg.close === 'function') { try { dlg.close(); } catch (_) {} } });
      hdr.appendChild(titleSpan);
      hdr.appendChild(xBtn);
      wrap.appendChild(hdr);

      // Phase 379 (#615): Show clear Step 1/2 reason, time & silent alternative before answering
      if (idx === 0) {
        var guideBox = document.createElement('div');
        guideBox.className = 'p615-step-guide';
        guideBox.style.cssText = 'padding:6px 10px;border-radius:9px;background:#f0fdf4;border:1px solid #bbf7d0;color:#166534;font-size:0.74rem;font-weight:700;line-height:1.45;margin-bottom:8px;';
        guideBox.textContent = curIsStep2
          ? '✅ Step 1（語順づくり）クリア済みのため Step 2 瞬間発話から開始（約2分・マイク不要／声を出せない時は頭の中で答えて「答えを見る」でOK）'
          : '📝 Step 1 語順づくりから開始（約2分・マイク不要／声を出せない環境でもタップだけで進めます）';
        wrap.appendChild(guideBox);
      }

      var partnerBox = document.createElement('div');
      partnerBox.style.cssText = 'padding:10px 12px;border-radius:12px;background:#eef2ff;border:1.5px solid #c7d2fe;margin-bottom:8px;';
      var pHead = document.createElement('div');
      pHead.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';
      var pLbl = document.createElement('div');
      pLbl.style.cssText = 'font-size:0.72rem;font-weight:800;color:#4338ca;';
      pLbl.textContent = '🗣️ 相手のひと言' + (cur.tag ? ('（' + cur.tag + '）') : '');
      pHead.appendChild(pLbl);
      if (!silent) {
        pHead.appendChild(makeReplayBtn(cur.partner, '🔊 聞く', 'p148-replay-partner'));
      }
      var pTxt = document.createElement('div');
      pTxt.style.cssText = 'font-size:1.05rem;font-weight:900;color:#0f172a;margin-top:3px;';
      pTxt.textContent = cur.partner;
      partnerBox.appendChild(pHead);
      partnerBox.appendChild(pTxt);
      wrap.appendChild(partnerBox);

      var jpBox = document.createElement('div');
      jpBox.style.cssText = 'padding:10px 12px;border-radius:12px;background:#fffbeb;border:1.5px solid #fcd34d;margin-bottom:10px;';
      var jLbl = document.createElement('div');
      jLbl.style.cssText = 'font-size:0.72rem;font-weight:800;color:#92400e;';
      jLbl.textContent = curIsStep2
        ? ('⚡ 2〜3秒以内に声に出して返答しよう（' + tg + '級）')
        : '⚡ まずは語順を組み立てよう（チャンク並べ替え）';
      var jTxt = document.createElement('div');
      jTxt.style.cssText = 'font-size:1.04rem;font-weight:900;color:#1e293b;margin-top:3px;';
      jTxt.textContent = cur.jp;
      jpBox.appendChild(jLbl);
      jpBox.appendChild(jTxt);
      wrap.appendChild(jpBox);

      if (!curIsStep2) {
        var p624KeepUpper = /^(?:I(?:['’][a-z]+)?|Ken|Tom|Mika|Yuki|Saturday|Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Tokyo|Japan|English|Japanese|Kyoto|Osaka|America|London|Mr\.|Ms\.)$/;
        var p624FormatChip = function (raw) {
          var s = String(raw || '').trim();
          var parts = s.split(/\s+/);
          if (parts.length && /^[A-Z][a-z]/.test(parts[0]) && !p624KeepUpper.test(parts[0].replace(/[.,!?]+$/, ''))) {
            parts[0] = parts[0].charAt(0).toLowerCase() + parts[0].slice(1);
          }
          return parts.join(' ').replace(/[.!?]+$/, '');
        };
        var ansPreview = document.createElement('div');
        ansPreview.className = 'p148-built-line';
        ansPreview.style.cssText = 'min-height:44px;padding:7px 10px;border-radius:10px;background:#f8fafc;border:2px solid #6366f1;font-size:0.95rem;font-weight:900;color:#0f172a;margin-bottom:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;';
        if (!pickedChunks.length) {
          var ph = document.createElement('span');
          ph.style.cssText = 'color:#64748b;font-weight:700;font-size:0.86rem;';
          ph.textContent = '下のチャンクを英語の語順でタップ（入れたチップをタップで1つ戻せます）';
          ansPreview.appendChild(ph);
        } else {
          pickedChunks.forEach(function (pch, pPos) {
            var pBtn = document.createElement('button');
            pBtn.type = 'button';
            pBtn.className = 'btn xs p624-picked-chip';
            pBtn.disabled = !!feedback;
            pBtn.style.cssText = 'background:#4f46e5;color:#fff;border:none;font-weight:800;padding:5px 10px;border-radius:8px;';
            pBtn.textContent = p624FormatChip(pch);
            pBtn.title = 'タップして1つ戻す';
            pBtn.addEventListener('click', function () {
              if (feedback) return;
              pickedChunks.splice(pPos, 1);
              render();
            });
            ansPreview.appendChild(pBtn);
          });
        }
        wrap.appendChild(ansPreview);

        var chunkPool = document.createElement('div');
        chunkPool.className = 'k15-pool';
        chunkPool.style.cssText = 'display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;';
        shuffledChunks.forEach(function (ch) {
          var used = pickedChunks.indexOf(ch) !== -1;
          var cb = document.createElement('button');
          cb.type = 'button';
          cb.className = 'btn p148-chunk-btn';
          cb.disabled = used || !!feedback;
          cb.style.cssText = 'padding:8px 12px;border-radius:10px;font-weight:800;font-size:0.88rem;' + (used ? 'opacity:0.35;' : 'background:#fff;border:1.5px solid #94a3b8;color:#0f172a;');
          cb.textContent = p624FormatChip(ch);
          cb.addEventListener('click', function () {
            if (used || feedback) return;
            pickedChunks.push(ch);
            if (pickedChunks.length === cur.chunks.length) {
              var ok = pickedChunks.join(' ') === cur.chunks.join(' ');
              recordStep1ChunkAnswer(cur, ok);
            } else {
              render();
            }
          });
          chunkPool.appendChild(cb);
        });
        wrap.appendChild(chunkPool);

        if (!feedback && pickedChunks.length > 0) {
          var ctrlRow = document.createElement('div');
          ctrlRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px;';
          var undoBtn = document.createElement('button');
          undoBtn.type = 'button';
          undoBtn.className = 'btn xs soft p624-chunk-undo';
          undoBtn.style.cssText = 'font-weight:800;';
          undoBtn.textContent = '⌫ 1つ戻す';
          undoBtn.addEventListener('click', function () {
            pickedChunks.pop();
            render();
          });
          var resetBtn = document.createElement('button');
          resetBtn.type = 'button';
          resetBtn.className = 'btn xs soft p148-chunk-reset';
          resetBtn.style.cssText = 'font-weight:800;';
          resetBtn.textContent = '全部やり直す';
          resetBtn.addEventListener('click', function () {
            pickedChunks = [];
            render();
          });
          ctrlRow.appendChild(undoBtn);
          ctrlRow.appendChild(resetBtn);
          wrap.appendChild(ctrlRow);
        }
      } else {
        if (!revealed) {
          var revealBtn = document.createElement('button');
          revealBtn.type = 'button';
          revealBtn.className = 'btn primary p148-voice-reveal';
          revealBtn.style.cssText = 'width:100%;padding:12px;font-weight:900;';
          revealBtn.textContent = '🔊 モデル返答を見る・聞く';
          revealBtn.addEventListener('click', function () {
            revealed = true;
            speakLine(cur.en);
            render();
          });
          wrap.appendChild(revealBtn);
        } else {
          var modelBox = document.createElement('div');
          modelBox.style.cssText = 'padding:10px 12px;border-radius:12px;background:#ecfdf5;border:1.5px solid #34d399;margin-bottom:10px;text-align:center;';
          var modelTxt = document.createElement('div');
          modelTxt.style.cssText = 'font-size:1.05rem;font-weight:900;color:#065f46;';
          modelTxt.textContent = cur.en;
          modelBox.appendChild(modelTxt);
          var replayWrap = document.createElement('div');
          replayWrap.style.cssText = 'margin-top:8px;';
          replayWrap.appendChild(makeReplayBtn(cur.en, '🔊 もう1回聞く', 'p148-replay-audio'));
          modelBox.appendChild(replayWrap);
          wrap.appendChild(modelBox);

          var judgeRow = document.createElement('div');
          judgeRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;';
          var ngBtn = document.createElement('button');
          ngBtn.type = 'button';
          ngBtn.className = 'btn soft p148-voice-ng';
          ngBtn.style.cssText = 'font-weight:800;padding:10px;';
          ngBtn.textContent = '🔁 このあと再出題';
          ngBtn.addEventListener('click', function () { recordStep2VoiceAnswer(cur, false); });
          var okBtn = document.createElement('button');
          okBtn.type = 'button';
          okBtn.className = 'btn primary p148-voice-ok';
          okBtn.style.cssText = 'font-weight:900;padding:10px;';
          okBtn.textContent = '⭕ 即答できた！';
          okBtn.addEventListener('click', function () { recordStep2VoiceAnswer(cur, true); });
          judgeRow.appendChild(ngBtn);
          judgeRow.appendChild(okBtn);
          wrap.appendChild(judgeRow);
        }
      }

      if (feedback) {
        var fbDiv = document.createElement('div');
        fbDiv.style.cssText = 'margin:8px 0;padding:10px;border-radius:10px;font-size:0.88rem;font-weight:900;text-align:center;' + (feedback.ok ? 'background:#ecfdf5;color:#065f46;' : 'background:#fff1f2;color:#be123c;');
        var fbTxt = document.createElement('div');
        fbTxt.textContent = feedback.ok
          ? (silent ? ('⭕ ナイス即答！ ' + feedback.en) : ('⭕ 組み立てOK！声に出して真似しよう：' + feedback.en))
          : ('💡 正しい語順：' + feedback.en);
        fbDiv.appendChild(fbTxt);
        if (!silent) {
          var fbTools = document.createElement('div');
          fbTools.style.cssText = 'display:flex;justify-content:center;gap:8px;margin-top:8px;flex-wrap:wrap;';
          fbTools.appendChild(makeReplayBtn(feedback.en, '🔊 もう1回聞く', 'p148-replay-audio'));
          if (!feedback.ok) {
            var retryChunksBtn = document.createElement('button');
            retryChunksBtn.type = 'button';
            retryChunksBtn.className = 'btn xs soft p148-retry-chunks';
            retryChunksBtn.style.cssText = 'font-weight:800;';
            retryChunksBtn.textContent = 'もう1回組み立てる';
            retryChunksBtn.addEventListener('click', function () {
              pickedChunks = [];
              feedback = null;
              render();
            });
            fbTools.appendChild(retryChunksBtn);
          }
          fbDiv.appendChild(fbTools);
        }
        wrap.appendChild(fbDiv);

        var nextStepBtn = document.createElement('button');
        nextStepBtn.type = 'button';
        nextStepBtn.className = 'btn primary p148-step-next';
        nextStepBtn.style.cssText = 'width:100%;font-weight:900;padding:10px;';
        nextStepBtn.textContent = idx + 1 < queue.length ? '次のやり取りへ ▶' : '結果を見る ▶';
        nextStepBtn.addEventListener('click', advanceOrFinish);
        wrap.appendChild(nextStepBtn);
      }

      dlg.appendChild(wrap);
      if (!silent && !revealed && !feedback && pickedChunks.length === 0) speakLine(cur.partner);
    }

    initStep();
    render();
    if (typeof dlg.showModal === 'function' && !dlg.open) {
      try { dlg.showModal(); } catch (_) { dlg.open = true; }
    } else {
      dlg.open = true;
    }
    return dlg;
  }

  function enhanceBridgeAudioReplay(silentOverride) {
    if (typeof document === 'undefined') return 0;
    var silent = typeof silentOverride === 'boolean' ? silentOverride : isSilentModeActive();
    if (silent) return 0;
    var ids = ['p135InterviewBridgeDlg', 'p133WritingBridgeDlg'];
    var added = 0;
    for (var i = 0; i < ids.length; i++) {
      var dlg = document.getElementById(ids[i]);
      if (!dlg || !dlg.open) continue;
      if (dlg.querySelector('.p152-bridge-replay')) continue;
      var target = dlg.querySelector('[data-model-en]') || dlg.querySelector('.p135-model-en') || dlg.querySelector('.p133-model-en');
      if (!target) continue;
      var modelText = (target.dataset && target.dataset.modelEn) ? target.dataset.modelEn : String(target.textContent || '').trim();
      if (!modelText) continue;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn xs soft p152-bridge-replay';
      btn.style.cssText = 'margin-left:8px;font-weight:800;';
      btn.textContent = '🔊 もう1回聞く';
      btn.addEventListener('click', (function (line) {
        return function () { speakEnglishSafe(line, false); };
      })(modelText));
      target.appendChild(btn);
      added += 1;
    }
    return added;
  }

  function initBridgeAudioReplayObserver() {
    if (typeof document === 'undefined' || !document.body) return false;
    try { enhanceBridgeAudioReplay(); } catch (_) {}
    if (document.body._p154BridgeObsInstalled) return false;
    document.body._p154BridgeObsInstalled = true;
    if (typeof MutationObserver === 'function') {
      try {
        var obs = new MutationObserver(function () {
          try { enhanceBridgeAudioReplay(); } catch (_) {}
        });
        obs.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['open']
        });
        document.body._p154BridgeObserver = obs;
      } catch (_) {}
    }
    return true;
  }

  function buildFactBasedGrowthLine(opts) {
    if (typeof global !== 'undefined' && global && global.__EIGO_FLOW_READONLY__) {
      return '🔒 確認モードのため記録されません（通常モードでは記録されます）';
    }
    var o = opts && typeof opts === 'object' ? opts : {};
    var doneIds = p139GetDoneIdsToday();
    var sp = p148LoadSpeakingState();
    var spokenCnt = Object.keys(sp.mastered || {}).length;
    var allSum = getAllGradesSpeakingSummary(sp);
    var g54Total = (allSum['5'].total || 0) + (allSum['4'].total || 0);
    var g54Mastered = (allSum['5'].mastered || 0) + (allSum['4'].mastered || 0);
    var g54Remain = Math.max(0, g54Total - g54Mastered);
    var parts = [];

    var hasTarget527 = !!o.sheetTarget;
    if ((!hasTarget527 || o.isWeakSheet) && (doneIds.indexOf('weakness_core_logic') !== -1 || doneIds.indexOf('p147_boost_careless') !== -1 || doneIds.indexOf('p147_boost_spell') !== -1)) {
      parts.push('🔥 今日の弱点・直前強化を1つ突破');
    }
    if (spokenCnt > 0 && !o.skipInstantSpeaking && (!hasTarget527 || o.isSpeakingSheet)) {
      var g54Tag = (g54Total > 0 && g54Remain === 0)
        ? '（🏆 5・4級土台コンプリート！）'
        : ('（5・4級残り' + g54Remain + '文）');
      parts.push('💬 瞬間英会話 ' + spokenCnt + '文習得' + g54Tag);
    }
    var todayPrints539 = null;
    try {
      if (typeof global.p116GetDailyPrintStats === 'function') {
        var st539 = global.p116GetDailyPrintStats();
        if (st539 && typeof st539.done === 'number') todayPrints539 = Math.max(0, st539.done);
      }
    } catch (_) {}
    if (todayPrints539 !== null && todayPrints539 > 0) {
      parts.push('✅ 今日 ' + todayPrints539 + '枚完了');
    } else if (doneIds.length > 0) {
      parts.push('✅ 今日クリア ' + doneIds.length + '種');
    }
    if (!parts.length) {
      parts.push('📈 1プリント完了で定着UP！');
    }
    return parts.slice(0, 2).join(' ｜ ');
  }

  function enhanceResultGrowthDelta() {
    if (typeof document === 'undefined') return;
    var targets = [
      { id: 'ekResultWrap', heroId: 'ekResHero' },
      { id: 'kmResultBox', heroId: '' },
      { id: 'p111RapidVocabDlg', heroId: '' }
    ];
    for (var i = 0; i < targets.length; i++) {
      var wrap = document.getElementById(targets[i].id);
      if (!wrap || wrap.hidden) continue;
      if (targets[i].id === 'p111RapidVocabDlg') {
        var txt = String(wrap.textContent || '');
        var p149Node = wrap.querySelector ? wrap.querySelector('.p149-vocab-result') : null;
        if (!p149Node && txt.indexOf('0ミス完全突破') === -1 && txt.indexOf('語 完了') === -1) continue;
        if (p149Node && p149Node.getAttribute && p149Node.getAttribute('data-p149-band') === 'review_first') continue;
      }
      if (wrap.getAttribute && wrap.getAttribute('data-p149-band') === 'review_first') continue;
      try {
        var roadmapPill298 = wrap.querySelector ? wrap.querySelector('.p171-result-roadmap-pill') : null;
        if (roadmapPill298 && !(typeof window !== 'undefined' && window.__EIGO_FLOW_READONLY__)) {
          var daysLeft298 = getDaysUntilEikenExam();
          var pillTxt298 = String(roadmapPill298.textContent || '');
          if (daysLeft298 >= 0 && daysLeft298 <= 60 && pillTxt298.indexOf('本番まであと') === -1 && pillTxt298.indexOf('確認モード') === -1) {
            roadmapPill298.textContent = pillTxt298 + ' ｜ 本番まであと' + daysLeft298 + '日';
          }
        }
      } catch (_) {}
      if (wrap.querySelector('.p148-growth-line')) continue;
      var wrapTxt527 = String(wrap.textContent || '');
      var isWeak527 = targets[i].id === 'ekResultWrap' && /苦手リベンジ|ケアレス|弱点/.test(wrapTxt527);
      var isSpeaking527 = /瞬間英会話|スピーキング|二次面接/.test(wrapTxt527);
      var isRo727 = typeof global !== 'undefined' && global && !!global.__EIGO_FLOW_READONLY__;
      if (isRo727 && wrap.querySelector('#ekResRoNote')) continue;
      var line = document.createElement('div');
      line.className = 'p148-growth-line';
      line.style.cssText = isRo727
        ? 'margin:8px 0;padding:6px 10px;border-radius:10px;background:#f1f5f9;border:1px solid #cbd5e1;font-size:0.78rem;font-weight:800;color:#334155;text-align:center;'
        : 'margin:8px 0;padding:6px 10px;border-radius:10px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:0.78rem;font-weight:800;color:#065f46;text-align:center;';
      line.textContent = buildFactBasedGrowthLine({ sheetTarget: targets[i].id, isWeakSheet: isWeak527, isSpeakingSheet: isSpeaking527, skipInstantSpeaking: targets[i].id === 'ekResultWrap' });

      var hero = targets[i].heroId ? document.getElementById(targets[i].heroId) : null;
      if (hero && hero.parentNode === wrap) {
        wrap.insertBefore(line, hero.nextSibling);
      } else if (wrap.firstElementChild && targets[i].id === 'p111RapidVocabDlg') {
        var root = wrap.firstElementChild;
        if (root.children && root.children.length > 1) root.insertBefore(line, root.children[1]);
        else root.appendChild(line);
      } else if (wrap.firstChild) {
        wrap.insertBefore(line, wrap.firstChild.nextSibling);
      } else {
        wrap.appendChild(line);
      }
    }
  }

  global.EigoFlowPhase148 = {
    VERSION: 'phase157',
    LS_INSTANT_SPEAKING_KEY: LS_INSTANT_SPEAKING_KEY,
    INSTANT_SPEAKING_BANK: INSTANT_SPEAKING_BANK,
    getInstantSpeakingPool: getInstantSpeakingPool,
    pickInstantSpeakingBatch: pickInstantSpeakingBatch,
    getGradeSpeakingProgress: getGradeSpeakingProgress,
    getAllGradesSpeakingSummary: getAllGradesSpeakingSummary,
    openInstantSpeakingModal: openInstantSpeakingModal,
    enhanceBridgeAudioReplay: enhanceBridgeAudioReplay,
    initBridgeAudioReplayObserver: initBridgeAudioReplayObserver,
    buildFactBasedGrowthLine: buildFactBasedGrowthLine,
    enhanceResultGrowthDelta: enhanceResultGrowthDelta,
    loadSpeakingState: p148LoadSpeakingState,
    createInstantSpeakingPrintSession: createInstantSpeakingPrintSession,
    recordInstantSpeakingPrintOnce: recordInstantSpeakingPrintOnce
  };

  if (typeof document !== 'undefined' && document.readyState !== 'loading' && document.body) {
    try { enhanceResultGrowthDelta(); } catch (_) {}
    try { initBridgeAudioReplayObserver(); } catch (_) {}
  }
})(typeof window !== 'undefined' ? window : globalThis);
