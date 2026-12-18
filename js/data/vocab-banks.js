/* ============================================================================
 * Eigo Flow — Phase 58: Vocabulary Banks, Sentence Decks, Collocations & Unit Guides
 * Loaded before js/app.js via <script src="./js/data/vocab-banks.js">.
 * ============================================================================ */
(() => {
  'use strict';
  const NL = String.fromCharCode(10);

    const UNITS = [
      {
        code: '501', grade: '小5基礎', title: '色・持ち物・場所を読みとろう',
        goal: '「だれに・なにを・どこへ」の基本表現で届ける',
        missions: [
          {
            id: 'm501-1', type: 'deliver', title: '赤いぼうしの女の子',
            en: 'Take the red bag / to the girl / in the red cap / at the park.',
            ja: '公園にいる赤いぼうしの女の子に、赤いカバンを届けてください。',
            keys: ['red bag', 'the girl', 'red cap', 'at the park'],
            focus: ['red', 'girl', 'cap', 'park'],
            vocab: 'bag: カバン / cap: ぼうし / park: 公園',
            idiom: 'in the ~ cap: 〜のぼうしをかぶった / at the park: 公園で',
            grammar: '命令文 Take A to B（AをBへ持っていきなさい）。',
            itemChoices: ['red_bag', 'blue_bag', 'book'], correctItem: 'red_bag',
            people: [
              { id: 'a', kind: 'girl', place: 'park', cap: 'red',  shirt: 'yellow', holding: 'ball' },
              { id: 'b', kind: 'boy',  place: 'park', cap: 'red',  shirt: 'blue',   holding: 'dog' },
              { id: 'c', kind: 'girl', place: 'park', cap: 'blue', shirt: 'green',  holding: 'book' },
              { id: 'd', kind: 'girl', place: 'gym',  cap: 'red',  shirt: 'blue',   holding: 'racket' }
            ],
            answer: 'a', solve: { kind: 'girl', cap: 'red', place: 'park' },
            thanks: { en: 'My red bag! Thank you!', ja: 'わたしの赤いカバン！ありがとう！' },
            reward: { emoji: '🎒', scene: '公園でピクニックが始まった！' }
          },
          {
            id: 'm501-2', type: 'deliver', title: '犬をつれた男の子',
            en: 'Give the lunch box / to the boy / with a dog / at the school.',
            ja: '学校にいる犬をつれた男の子に、お弁当を渡してください。',
            keys: ['lunch box', 'the boy', 'with a dog', 'at the school'],
            focus: ['Give', 'lunch', 'with', 'school'],
            vocab: 'lunch box: お弁当 / school: 学校',
            idiom: 'with a dog: 犬をつれた',
            grammar: 'with ~ で「〜を持った・つれた」と後ろから人を説明する。',
            itemChoices: ['lunch', 'water', 'red_bag'], correctItem: 'lunch',
            people: [
              { id: 'a', kind: 'boy',  place: 'school', cap: 'yellow', shirt: 'green',  holding: 'dog' },
              { id: 'b', kind: 'girl', place: 'school', cap: 'red',    shirt: 'yellow', holding: 'dog' },
              { id: 'c', kind: 'boy',  place: 'school', cap: 'blue',   shirt: 'blue',   holding: 'ball' },
              { id: 'd', kind: 'boy',  place: 'park',   cap: 'green',  shirt: 'red',    holding: 'dog' }
            ],
            answer: 'a', solve: { kind: 'boy', holding: 'dog', place: 'school' },
            thanks: { en: 'Lunch! Thank you!', ja: 'お弁当だ！ありがとう！' },
            reward: { emoji: '🐕', scene: '犬と一緒にお昼ごはん！' }
          },
          {
            id: 'm501-3', type: 'produce', title: '【指示出し】図書館へ本を届けよう',
            en: 'Take the book / to the boy / at the library.',
            ja: '図書館の男の子に本を持っていってください。',
            chunks: ['Take the book', 'to the boy', 'at the library.'],
            distractors: ['at the pool.', 'the red bag'],
            altAnswers: ['Give the book to the boy at the library.', 'Bring the book to the boy at the library.'],
            keys: ['Take the book', 'to the boy', 'at the library'],
            focus: ['Take', 'book', 'boy', 'library'],
            vocab: 'book: 本 / library: 図書館',
            idiom: 'at the library: 図書館で',
            grammar: '英語は「動詞 → もの → だれに → 場所」の語順で並べる。',
            correctItem: 'book',
            people: [
              { id: 'a', kind: 'boy',  place: 'library', cap: 'green', shirt: 'blue',   holding: 'map' },
              { id: 'b', kind: 'girl', place: 'library', cap: 'red',   shirt: 'yellow', holding: 'book' },
              { id: 'c', kind: 'boy',  place: 'pool',    cap: 'blue',  shirt: 'green',  holding: 'ball' }
            ],
            answer: 'a', solve: { kind: 'boy', place: 'library' },
            thanks: { en: 'Thanks for the book!', ja: '本をありがとう！' },
            reward: { emoji: '📘', scene: 'あなたの英語の指示で図書館へ本が届いた！' }
          }
        ]
      },
      {
        code: '601', grade: '小6前期', title: '見た目と「英語で聞き返す」',
        goal: '足りない情報を英語で質問して相手を1人に絞る',
        missions: [
          {
            id: 'm601-1', type: 'deliver', title: 'めがねの男の人',
            en: 'Take the book / to the man / with glasses / in the library.',
            ja: '図書館にいるめがねをかけた男の人に、本を届けてください。',
            keys: ['the book', 'the man', 'with glasses', 'in the library'],
            focus: ['man', 'glasses', 'library'],
            vocab: 'man: 男の人 / glasses: めがね',
            idiom: 'with glasses: めがねをかけた / in the library: 図書館の中に',
            grammar: 'boy（男の子）と man（大人の男の人）を区別して読む。',
            itemChoices: ['book', 'umbrella', 'lunch'], correctItem: 'book',
            people: [
              { id: 'a', kind: 'man',   place: 'library', cap: 'blue',  shirt: 'blue',   glasses: true,  holding: 'map' },
              { id: 'b', kind: 'woman', place: 'library', cap: 'red',   shirt: 'green',  glasses: true,  holding: 'book' },
              { id: 'c', kind: 'man',   place: 'library', cap: 'green', shirt: 'yellow', glasses: false, holding: 'book' },
              { id: 'd', kind: 'man',   place: 'station', cap: 'blue',  shirt: 'red',    glasses: true,  holding: 'camera' }
            ],
            answer: 'a', solve: { kind: 'man', glasses: true, place: 'library' },
            thanks: { en: 'Oh, my book! Thank you.', ja: 'ああ、ぼくの本だ！ありがとう。' },
            reward: { emoji: '📖', scene: '図書館で静かな読書タイムが始まった！' }
          },
          {
            id: 'm601-2', type: 'ask', title: '体育館の友だちはどっち？',
            en: 'Please take the water / to my friend. / She is at the gym.',
            ja: 'お水をわたしの友だちに届けてください。彼女は体育館にいます。',
            keys: ['the water', 'my friend', 'She is at the gym'],
            focus: ['Please', 'water', 'friend', 'gym'],
            vocab: 'water: 水 / friend: 友だち / gym: 体育館',
            idiom: 'What color is ~?: 〜は何色ですか',
            grammar: '候補が2人いるときは、違いが分かる疑問文を選んで質問する。',
            itemChoices: ['water', 'racket', 'lunch'], correctItem: 'water',
            ask: ['cap'],
            questions: [
              { en: 'What color is her cap?', ja: '彼女のぼうしは何色ですか？', answer: { en: "It's yellow.", ja: 'きいろです。', keys: ['yellow'] }, reveals: 'cap' },
              { en: 'What is she holding?', ja: '彼女は何を持っていますか？', answer: { en: 'She is holding a ball.', ja: 'ボールを持っています。', keys: [] }, reveals: null }
            ],
            people: [
              { id: 'a', kind: 'girl', place: 'gym',  cap: 'yellow', shirt: 'blue',  holding: 'ball' },
              { id: 'b', kind: 'girl', place: 'gym',  cap: 'green',  shirt: 'blue',  holding: 'ball' },
              { id: 'c', kind: 'boy',  place: 'gym',  cap: 'yellow', shirt: 'red',   holding: 'racket' },
              { id: 'd', kind: 'girl', place: 'park', cap: 'yellow', shirt: 'green', holding: 'book' }
            ],
            answer: 'a', solve: { kind: 'girl', place: 'gym', cap: 'yellow' },
            thanks: { en: 'Thanks! I was thirsty.', ja: 'ありがとう！のどがかわいていたの。' },
            reward: { emoji: '💧', scene: 'お水を飲んで、体育館での練習再開！' }
          },
          {
            id: 'm601-3', type: 'produce', title: '【指示出し】駅のカメラガールへ',
            en: 'Give the blue bag / to the girl / with a camera / at the station.',
            ja: '駅にいるカメラを持った女の子に、青いカバンを渡してください。',
            chunks: ['Give the blue bag', 'to the girl', 'with a camera', 'at the station.'],
            distractors: ['with a dog', 'at the gym.'],
            altAnswers: ['Take the blue bag to the girl with a camera at the station.', 'Bring the blue bag to the girl with a camera at the station.'],
            keys: ['blue bag', 'the girl', 'with a camera', 'at the station'],
            focus: ['Give', 'blue', 'camera', 'station'],
            vocab: 'camera: カメラ / station: 駅',
            idiom: 'with a camera: カメラを持った',
            grammar: '「もの → だれに → 特徴 → 場所」の順にチャンクを繋ぐ。',
            correctItem: 'blue_bag',
            people: [
              { id: 'a', kind: 'girl', place: 'station', cap: 'yellow', shirt: 'blue',   holding: 'camera' },
              { id: 'b', kind: 'boy',  place: 'station', cap: 'blue',   shirt: 'green',  holding: 'camera' },
              { id: 'c', kind: 'girl', place: 'station', cap: 'red',    shirt: 'yellow', holding: 'map' },
              { id: 'd', kind: 'girl', place: 'park',    cap: 'green',  shirt: 'red',    holding: 'camera' }
            ],
            answer: 'a', solve: { kind: 'girl', holding: 'camera', place: 'station' },
            thanks: { en: 'My camera bag! Thanks!', ja: 'カメラバッグだ！ありがとう！' },
            reward: { emoji: '📷', scene: '駅前で街の記念撮影がスタート！' }
          }
        ]
      },
      {
        code: '602', grade: '小6後期', title: 'できること（can）と質問選び',
        goal: 'can や What does he have? を使って必要な人へ届ける',
        missions: [
          {
            id: 'm602-1', type: 'deliver', title: 'ギターが弾ける男の子',
            en: 'Give the ticket / to the boy / at the school. / He can play the guitar.',
            ja: '学校の男の子にチケットを渡してください。彼はギターを弾けます。',
            keys: ['ticket', 'the boy', 'at the school', 'play the guitar'],
            focus: ['ticket', 'can', 'play', 'guitar'],
            vocab: 'ticket: チケット / guitar: ギター',
            idiom: 'play the guitar: ギターを弾く',
            grammar: '助動詞 can の後ろは動詞の原形。楽器の前には the をつける。',
            itemChoices: ['ticket', 'book', 'water'], correctItem: 'ticket',
            people: [
              { id: 'a', kind: 'boy',  place: 'school', cap: 'yellow', shirt: 'blue',   holding: 'guitar' },
              { id: 'b', kind: 'girl', place: 'school', cap: 'red',    shirt: 'yellow', holding: 'guitar' },
              { id: 'c', kind: 'boy',  place: 'school', cap: 'green',  shirt: 'green',  holding: 'ball' },
              { id: 'd', kind: 'boy',  place: 'park',   cap: 'blue',   shirt: 'red',    holding: 'guitar' }
            ],
            answer: 'a', solve: { kind: 'boy', place: 'school', holding: 'guitar' },
            thanks: { en: 'A concert ticket! Awesome!', ja: 'コンサートのチケット！最高！' },
            reward: { emoji: '🎸', scene: '学校の音楽室から素敵なギターの音色！' }
          },
          {
            id: 'm602-2', type: 'ask', title: '駅のブラウンさんをさがせ',
            en: 'Can you take this lunch box / to Mr. Brown? / He is at the station.',
            ja: 'このお弁当をブラウンさんに届けてくれますか？彼は駅にいます。',
            keys: ['lunch box', 'Mr. Brown', 'at the station'],
            focus: ['Can', 'take', 'Brown', 'station'],
            vocab: 'station: 駅 / map: 地図',
            idiom: 'Can you ~?: 〜してくれますか',
            grammar: '三単現の疑問文 What does he have? には He has ~. で答える。',
            itemChoices: ['lunch', 'red_bag', 'ticket'], correctItem: 'lunch',
            ask: ['holding'],
            questions: [
              { en: 'What does he have?', ja: '彼は何を持っていますか？', answer: { en: 'He has a map.', ja: '地図を持っています。', keys: ['a map'] }, reveals: 'holding' },
              { en: 'Is he wearing a blue cap?', ja: '彼は青いぼうしをかぶっていますか？', answer: { en: 'Yes, he is.', ja: 'はい、かぶっています。', keys: [] }, reveals: null }
            ],
            people: [
              { id: 'a', kind: 'man',   place: 'station', cap: 'blue',  shirt: 'yellow', holding: 'map' },
              { id: 'b', kind: 'man',   place: 'station', cap: 'blue',  shirt: 'green',  holding: 'camera' },
              { id: 'c', kind: 'woman', place: 'station', cap: 'red',   shirt: 'blue',   holding: 'map' },
              { id: 'd', kind: 'man',   place: 'school',  cap: 'green', shirt: 'red',    holding: 'map' }
            ],
            answer: 'a', solve: { kind: 'man', place: 'station', holding: 'map' },
            thanks: { en: 'Thank you so much!', ja: 'どうもありがとう！' },
            reward: { emoji: '🗺️', scene: 'ブラウンさんは地図を広げて街歩きへ出発！' }
          },
          {
            id: 'm602-3', type: 'produce', title: '【指示出し】テニスが得意な女の子へ',
            en: 'She can play tennis, / so take the racket / to the girl / at the park.',
            ja: '彼女はテニスができるので、公園の女の子にラケットを持っていってください。',
            chunks: ['She can play tennis,', 'so take the racket', 'to the girl', 'at the park.'],
            distractors: ['at the library.', 'the umbrella'],
            altAnswers: ['She can play tennis, so give the racket to the girl at the park.', 'She can play tennis, so bring the racket to the girl at the park.'],
            keys: ['play tennis', 'the racket', 'the girl', 'at the park'],
            focus: ['can', 'tennis', 'racket', 'park'],
            vocab: 'tennis: テニス / racket: ラケット / so: だから・それで',
            idiom: 'play tennis: テニスをする（スポーツに the は不要）',
            grammar: '理由＋so（だから）＋行動のつながりで2文を1つにまとめる。',
            correctItem: 'racket',
            people: [
              { id: 'a', kind: 'girl', place: 'park', cap: 'green',  shirt: 'yellow', holding: 'racket' },
              { id: 'b', kind: 'boy',  place: 'park', cap: 'blue',   shirt: 'blue',   holding: 'racket' },
              { id: 'c', kind: 'girl', place: 'park', cap: 'red',    shirt: 'green',  holding: 'ball' },
              { id: 'd', kind: 'girl', place: 'gym',  cap: 'yellow', shirt: 'red',    holding: 'racket' }
            ],
            answer: 'a', solve: { kind: 'girl', holding: 'racket', place: 'park' },
            thanks: { en: 'My racket! Let\'s play!', ja: 'ラケットだ！試合を始めよう！' },
            reward: { emoji: '🎾', scene: '公園コートでテニスの試合が始まった！' }
          }
        ]
      },
      {
        code: '701', grade: '中1前期', title: '否定文と現在進行形・2段階質問',
        goal: "isn't や be + ~ing を読み取り、2つの質問で特定する",
        missions: [
          {
            id: 'm701-1', type: 'deliver', title: '「〜していない」を読みとろう',
            en: "This umbrella is for Ms. Green. / She is at the station. / She isn't wearing glasses.",
            ja: 'このかさはグリーンさんのものです。彼女は駅にいて、めがねをかけていません。',
            keys: ['umbrella', 'Ms. Green', 'at the station', "isn't wearing glasses"],
            focus: ['umbrella', 'station', "isn't", 'wearing'],
            vocab: 'umbrella: かさ / wear: 身につけている',
            idiom: 'be wearing ~: 〜を身につけている',
            grammar: "現在進行形の否定文は be動詞 + not (isn't) + ~ing。",
            itemChoices: ['umbrella', 'blue_bag', 'book'], correctItem: 'umbrella',
            people: [
              { id: 'a', kind: 'woman', place: 'station', cap: 'red',   shirt: 'green',  glasses: false, holding: 'map' },
              { id: 'b', kind: 'woman', place: 'station', cap: 'blue',  shirt: 'yellow', glasses: true,  holding: 'map' },
              { id: 'c', kind: 'man',   place: 'station', cap: 'green', shirt: 'blue',   glasses: false, holding: 'camera' },
              { id: 'd', kind: 'woman', place: 'school',  cap: 'red',   shirt: 'red',    glasses: false, holding: 'book' }
            ],
            answer: 'a', solve: { kind: 'woman', place: 'station', glasses: false },
            thanks: { en: 'My umbrella! Perfect timing!', ja: 'わたしのかさ！ちょうどよかった！' },
            reward: { emoji: '☂️', scene: '雨が降り出す前に無事かさが届いた！' }
          },
          {
            id: 'm701-2', type: 'ask', title: '2つ聞かないと決まらない！',
            en: 'Please take this lunch box / to my brother. / He is at the park.',
            ja: 'このお弁当を弟に届けてください。弟は公園にいます。',
            keys: ['lunch box', 'my brother', 'at the park'],
            focus: ['brother', 'park', 'reading'],
            vocab: 'brother: 兄・弟 / read: 読む',
            idiom: 'What is he doing?: 彼は何をしていますか',
            grammar: '複数の候補を絞り込むには、2つの異なる属性を質問して組み合わせる。',
            itemChoices: ['lunch', 'water', 'book'], correctItem: 'lunch',
            ask: ['holding', 'cap'],
            questions: [
              { en: 'What is he doing?', ja: '彼は何をしていますか？', answer: { en: 'He is reading a book.', ja: '本を読んでいます。', keys: ['reading a book'] }, reveals: 'holding' },
              { en: 'What color is his cap?', ja: '彼のぼうしは何色ですか？', answer: { en: 'It is a red cap.', ja: '赤いぼうしです。', keys: ['red cap'] }, reveals: 'cap' },
              { en: 'Where is he now?', ja: '彼は今どこにいますか？', answer: { en: 'He is at the park.', ja: '公園にいます。', keys: [] }, reveals: null }
            ],
            people: [
              { id: 'a', kind: 'boy',  place: 'park',    cap: 'red',   shirt: 'blue',   holding: 'book' },
              { id: 'b', kind: 'boy',  place: 'park',    cap: 'red',   shirt: 'yellow', holding: 'ball' },
              { id: 'c', kind: 'boy',  place: 'park',    cap: 'green', shirt: 'green',  holding: 'book' },
              { id: 'd', kind: 'girl', place: 'park',    cap: 'red',   shirt: 'red',    holding: 'book' },
              { id: 'e', kind: 'boy',  place: 'library', cap: 'red',   shirt: 'blue',   holding: 'book' }
            ],
            answer: 'a', solve: { kind: 'boy', place: 'park', holding: 'book', cap: 'red' },
            thanks: { en: 'Thanks! I was so hungry.', ja: 'ありがとう！おなかペコペコだったんだ。' },
            reward: { emoji: '🍱', scene: 'ベンチで本を読みながら楽しいランチタイム！' }
          },
          {
            id: 'm701-3', type: 'produce', title: '【指示出し】犬を散歩中の男の子へ',
            en: 'He is walking his dog, / so take the umbrella / to the boy / at the park.',
            ja: '彼は犬を散歩させているので、公園の男の子にかさを持っていってください。',
            chunks: ['He is walking his dog,', 'so take the umbrella', 'to the boy', 'at the park.'],
            distractors: ['by the pool.', 'the racket'],
            altAnswers: ['He is walking his dog, so bring the umbrella to the boy at the park.', 'He is walking his dog, so give the umbrella to the boy at the park.'],
            keys: ['walking his dog', 'umbrella', 'the boy', 'at the park'],
            focus: ['walking', 'dog', 'umbrella', 'park'],
            vocab: 'walk: 歩く・散歩させる / umbrella: かさ',
            idiom: 'walk one\'s dog: 犬を散歩させる',
            grammar: '現在進行形（is walking）で「今まさにしていること」を伝える。',
            correctItem: 'umbrella',
            people: [
              { id: 'a', kind: 'boy',  place: 'park',   cap: 'yellow', shirt: 'green',  holding: 'dog' },
              { id: 'b', kind: 'girl', place: 'park',   cap: 'red',    shirt: 'blue',   holding: 'dog' },
              { id: 'c', kind: 'boy',  place: 'park',   cap: 'blue',   shirt: 'yellow', holding: 'ball' },
              { id: 'd', kind: 'boy',  place: 'school', cap: 'green',  shirt: 'red',    holding: 'dog' }
            ],
            answer: 'a', solve: { kind: 'boy', holding: 'dog', place: 'park' },
            thanks: { en: 'Thanks! Now we stay dry.', ja: 'ありがとう！これで濡れずにすむよ。' },
            reward: { emoji: '☔', scene: '犬と一緒に雨の日のお散歩を楽しんだ！' }
          }
        ]
      },
      {
        code: '702', grade: '中1後期', title: '予定変更と過去形（instead / went）',
        goal: 'あとから届く変更連絡（but / instead / 過去形）を正確に読み取る',
        missions: [
          {
            id: 'm702-1', type: 'change', title: '集合場所が変わった！',
            en: 'Take the racket / to Ken. / He is wearing a green cap / at the gym today.',
            ja: 'ケンにラケットを届けてください。緑のぼうしをかぶって、今日は体育館にいます。',
            keys: ['racket', 'Ken', 'green cap', 'at the gym'],
            interrupt: {
              en: 'Wait! Practice was going to be at the gym, / but we are meeting by the pool instead. / Ken is already there.',
              ja: '待って！練習は体育館の予定だったけど、代わりにプールのそばに集まるよ。ケンはもうそこにいるよ。',
              keys: ['by the pool instead', 'already there'],
              before: { kind: 'boy', cap: 'green', place: 'gym' }
            },
            focus: ['Wait', 'instead', 'pool', 'already'],
            vocab: 'instead: 代わりに / already: すでに',
            idiom: 'was going to ~: 〜する予定だった / by the pool: プールのそばに',
            grammar: 'but ~ instead の後ろに「変更後の本当の場所」が来る。',
            itemChoices: ['racket', 'water', 'red_bag'], correctItem: 'racket',
            people: [
              { id: 'a', kind: 'boy',  place: 'pool', cap: 'green', shirt: 'blue',   holding: 'ball' },
              { id: 'b', kind: 'boy',  place: 'gym',  cap: 'green', shirt: 'red',    holding: 'ball',
                say: { en: "I'm not Ken. Ken is by the pool!", ja: 'ぼくはケンじゃないよ。ケンはプールのそばにいるよ！' } },
              { id: 'c', kind: 'girl', place: 'pool', cap: 'green', shirt: 'yellow', holding: 'racket' },
              { id: 'd', kind: 'boy',  place: 'pool', cap: 'blue',  shirt: 'green',  holding: 'ball' }
            ],
            answer: 'a', solve: { kind: 'boy', cap: 'green', place: 'pool' },
            thanks: { en: 'You found me by the pool! Thanks!', ja: 'プールまで見つけてくれたんだね！ありがとう！' },
            reward: { emoji: '🏊', scene: '予定変更にも対応し、プールサイドで集合完了！' }
          },
          {
            id: 'm702-2', type: 'change', title: 'ヒル先生はどこへ行った？',
            en: "Don't take the red bag. / Take the blue bag / to Ms. Hill. / She wears glasses and is in the library.",
            ja: '赤いカバンではなく青いカバンをヒル先生に届けてください。めがねをかけて図書館にいます。',
            keys: ["Don't take the red bag", 'blue bag', 'Ms. Hill', 'glasses', 'in the library'],
            interrupt: {
              en: 'Sorry! Ms. Hill just left the library. / She went back to school.',
              ja: 'ごめんね！ヒル先生はさっき図書館を出たよ。学校に戻ったんだ。',
              keys: ['just left', 'went back to school'],
              before: { kind: 'woman', glasses: true, place: 'library' }
            },
            focus: ['left', 'went', 'back', 'school'],
            vocab: 'leave→left: 出発する・離れる / go→went: 行く',
            idiom: 'go back to ~: 〜へ戻る',
            grammar: '否定の命令文（Don\'t ~）と不規則過去形（left / went）の合わせ技。',
            itemChoices: ['red_bag', 'blue_bag', 'book'], correctItem: 'blue_bag',
            people: [
              { id: 'a', kind: 'woman', place: 'school',  cap: 'yellow', shirt: 'green',  glasses: true,  holding: 'book' },
              { id: 'b', kind: 'woman', place: 'library', cap: 'blue',   shirt: 'blue',   glasses: true,  holding: 'book',
                say: { en: "I'm not Ms. Hill. She went back to school.", ja: 'わたしはヒル先生じゃないわ。学校に戻ったよ。' } },
              { id: 'c', kind: 'man',   place: 'school',  cap: 'green',  shirt: 'red',    glasses: true,  holding: 'map' },
              { id: 'd', kind: 'woman', place: 'school',  cap: 'red',    shirt: 'yellow', glasses: false, holding: 'book' }
            ],
            answer: 'a', solve: { kind: 'woman', glasses: true, place: 'school' },
            thanks: { en: 'My blue bag! Thank you.', ja: 'わたしの青いカバン！ありがとう。' },
            reward: { emoji: '🏫', scene: 'ヒル先生は学校で無事に授業を始められた！' }
          },
          {
            id: 'm702-3', type: 'produce', title: '【指示出し】体育館が閉まっているので…',
            en: 'The gym is closed, / so bring the racket / to the boy / at the park instead.',
            ja: '体育館が閉まっているので、代わりに公園の男の子へラケットを持ってきてください。',
            chunks: ['The gym is closed,', 'so bring the racket', 'to the boy', 'at the park instead.'],
            distractors: ['at the gym.', 'the lunch box'],
            altAnswers: ['The gym is closed, so take the racket to the boy at the park instead.', 'The gym is closed, so give the racket to the boy at the park instead.'],
            keys: ['closed', 'the racket', 'the boy', 'at the park instead'],
            focus: ['closed', 'bring', 'racket', 'instead'],
            vocab: 'closed: 閉まっている / bring: 持ってくる',
            idiom: '~ instead: 代わりに〜',
            grammar: '文末に instead を置くことで「変更先の代わり」であることを明確にする。',
            correctItem: 'racket',
            people: [
              { id: 'a', kind: 'boy',  place: 'park', cap: 'red',    shirt: 'blue',  holding: 'ball' },
              { id: 'b', kind: 'girl', place: 'park', cap: 'yellow', shirt: 'green', holding: 'racket' },
              { id: 'c', kind: 'boy',  place: 'gym',  cap: 'blue',   shirt: 'red',   holding: 'racket' }
            ],
            answer: 'a', solve: { kind: 'boy', place: 'park' },
            thanks: { en: 'Thanks for bringing it here!', ja: 'ここまで持ってきてくれてありがとう！' },
            reward: { emoji: '🌳', scene: '公園での屋外練習が元気よく始まった！' }
          }
        ]
      },
      {
        code: '801', grade: '中2基礎', title: '理由（because）と目的（不定詞）',
        goal: 'because や to + 動詞の原形から理由と目的を読み取る',
        missions: [
          {
            id: 'm801-1', type: 'deliver', title: '雨が降りそうだから…',
            en: 'Because it is going to rain, / take the umbrella / to the girl / in the green cap / at the station.',
            ja: '雨が降りそうなので、駅の緑のぼうしの女の子にかさを持っていってください。',
            keys: ['Because', 'umbrella', 'the girl', 'green cap', 'at the station'],
            focus: ['Because', 'going', 'rain', 'umbrella'],
            vocab: 'because: 〜なので / rain: 雨が降る',
            idiom: 'be going to ~: 〜するつもりだ・〜しそうだ',
            grammar: 'Because + 主語 + 動詞 で理由を表し、カンマの後ろに結論を続ける。',
            itemChoices: ['umbrella', 'book', 'red_bag'], correctItem: 'umbrella',
            people: [
              { id: 'a', kind: 'girl', place: 'station', cap: 'green',  shirt: 'yellow', holding: 'map' },
              { id: 'b', kind: 'boy',  place: 'station', cap: 'green',  shirt: 'blue',   holding: 'camera' },
              { id: 'c', kind: 'girl', place: 'station', cap: 'yellow', shirt: 'green',  holding: 'book' },
              { id: 'd', kind: 'girl', place: 'library', cap: 'green',  shirt: 'red',    holding: 'book' }
            ],
            answer: 'a', solve: { kind: 'girl', cap: 'green', place: 'station' },
            thanks: { en: 'Thank you! It is starting to rain.', ja: 'ありがとう！雨が降ってきたよ。' },
            reward: { emoji: '🚉', scene: '駅前の通り雨も傘のおかげでへっちゃら！' }
          },
          {
            id: 'm801-2', type: 'ask', title: 'ケンコーチはどこにいる？',
            en: 'Please deliver the lunch box / to Coach Ken. / He is wearing a yellow cap / to lead our team.',
            ja: 'ケンコーチにお弁当を届けてください。チームを率いるため黄色いぼうしをかぶっています。',
            keys: ['lunch box', 'Coach Ken', 'yellow cap', 'to lead our team'],
            focus: ['deliver', 'Coach', 'lead', 'team'],
            vocab: 'deliver: 配達する / lead: 率いる・導く',
            idiom: 'to lead our team: チームを率いるために（不定詞・副詞的用法）',
            grammar: 'to + 動詞の原形 で「〜するために」という目的を表す。',
            itemChoices: ['lunch', 'water', 'racket'], correctItem: 'lunch',
            ask: ['place'],
            questions: [
              { en: 'Where is he right now?', ja: '彼はちょうど今どこにいますか？', answer: { en: 'Because we have a swim meet, he is by the pool!', ja: '水泳大会があるので、プールのそばにいます！', keys: ['by the pool'] }, reveals: 'place' },
              { en: 'Is he wearing glasses?', ja: '彼はめがねをかけていますか？', answer: { en: 'Yes, he is.', ja: 'はい、かけています。', keys: [] }, reveals: null }
            ],
            people: [
              { id: 'a', kind: 'man',   place: 'pool', cap: 'yellow', shirt: 'blue',   glasses: true,  holding: 'ball' },
              { id: 'b', kind: 'man',   place: 'gym',  cap: 'yellow', shirt: 'red',    glasses: true,  holding: 'ball' },
              { id: 'c', kind: 'woman', place: 'pool', cap: 'yellow', shirt: 'green',  glasses: true,  holding: 'map' },
              { id: 'd', kind: 'man',   place: 'pool', cap: 'blue',   shirt: 'yellow', glasses: false, holding: 'racket' }
            ],
            answer: 'a', solve: { kind: 'man', cap: 'yellow', place: 'pool' },
            thanks: { en: 'Thanks! Good luck, swimmers!', ja: 'ありがとう！みんな泳ぎをがんばれ！' },
            reward: { emoji: '🏅', scene: '水泳大会の応援エネルギーが満タンになった！' }
          },
          {
            id: 'm801-3', type: 'produce', title: '【指示出し】授業で必要なので本を届けよう',
            en: 'Take the book / to the girl / at the school / because she needs it / for class.',
            ja: '授業で必要なので、学校の女の子に本を持っていってください。',
            chunks: ['Take the book', 'to the girl', 'at the school', 'because she needs it', 'for class.'],
            distractors: ['by the pool', 'the umbrella'],
            altAnswers: ['Give the book to the girl at the school because she needs it for class.', 'Bring the book to the girl at the school because she needs it for class.'],
            keys: ['the book', 'the girl', 'at the school', 'because she needs it'],
            focus: ['because', 'needs', 'for', 'class'],
            vocab: 'need: 必要とする / class: 授業',
            idiom: 'for class: 授業のために',
            grammar: '結論を先に言い、後ろから because ~ で理由を付け足すのが英語の自然な流れ。',
            correctItem: 'book',
            people: [
              { id: 'a', kind: 'girl', place: 'school', cap: 'blue',  shirt: 'yellow', glasses: true, holding: 'map' },
              { id: 'b', kind: 'boy',  place: 'school', cap: 'green', shirt: 'blue',   holding: 'book' },
              { id: 'c', kind: 'girl', place: 'pool',   cap: 'red',   shirt: 'green',  holding: 'camera' }
            ],
            answer: 'a', solve: { kind: 'girl', place: 'school' },
            thanks: { en: 'Just in time for class!', ja: 'ちょうど授業に間に合ったわ！' },
            reward: { emoji: '📚', scene: 'チャイム前に無事に本が届いた！' }
          }
        ]
      },
      {
        code: '901', grade: '中3基礎', title: '関係代名詞（who）で詳しく特定',
        goal: '結論の後ろに who ~ を繋ぐ後置修飾をそのまま理解する',
        missions: [
          {
            id: 'm901-1', type: 'deliver', title: 'カメラを持った女性へ',
            en: 'Give this ticket / to the woman / who has a camera / at the park.',
            ja: '公園にいるカメラを持った女性に、このチケットを渡してください。',
            keys: ['ticket', 'the woman', 'who has a camera', 'at the park'],
            focus: ['woman', 'who', 'has', 'camera'],
            vocab: 'woman: 女性 / camera: カメラ',
            idiom: 'the woman who has ~: 〜を持っている女性',
            grammar: '関係代名詞 who を使い、名詞（the woman）を後ろから詳しく説明する。',
            itemChoices: ['ticket', 'book', 'blue_bag'], correctItem: 'ticket',
            people: [
              { id: 'a', kind: 'woman', place: 'park',    cap: 'red',    shirt: 'green',  holding: 'camera' },
              { id: 'b', kind: 'man',   place: 'park',    cap: 'blue',   shirt: 'blue',   holding: 'camera' },
              { id: 'c', kind: 'woman', place: 'park',    cap: 'yellow', shirt: 'red',    holding: 'book' },
              { id: 'd', kind: 'woman', place: 'station', cap: 'green',  shirt: 'yellow', holding: 'camera' }
            ],
            answer: 'a', solve: { kind: 'woman', holding: 'camera', place: 'park' },
            thanks: { en: 'Thank you for the press ticket!', ja: '取材チケットをありがとう！' },
            reward: { emoji: '🎟️', scene: '公園イベントの素敵な写真が撮れた！' }
          },
          {
            id: 'm901-2', type: 'change', title: 'ギター奏者の会場変更',
            en: 'The man who plays the guitar / was going to play at the park. / Please bring him this water.',
            ja: 'ギターを弾く男性は公園で演奏する予定でした。彼にこのお水を持っていってください。',
            keys: ['The man who plays the guitar', 'at the park', 'this water'],
            interrupt: {
              en: 'Update! Because of the wind, / the musician who has a guitar / moved to the library instead.',
              ja: '変更連絡！風が強いので、ギターを持った音楽家は代わりに図書館へ移動しました。',
              keys: ['Because of the wind', 'moved to the library instead'],
              before: { kind: 'man', holding: 'guitar', place: 'park' }
            },
            focus: ['musician', 'wind', 'moved', 'library'],
            vocab: 'wind: 風 / musician: 音楽家 / move: 移動する',
            idiom: 'because of ~: 〜のせいで',
            grammar: '関係代名詞（who plays / who has）＋予定変更（moved ~ instead）の総合読解。',
            itemChoices: ['water', 'umbrella', 'lunch'], correctItem: 'water',
            people: [
              { id: 'a', kind: 'man',   place: 'library', cap: 'blue',   shirt: 'yellow', holding: 'guitar' },
              { id: 'b', kind: 'man',   place: 'park',    cap: 'green',  shirt: 'blue',   holding: 'guitar',
                say: { en: "I'm a different player! He moved to the library.", ja: 'ぼくは別の奏者だよ！彼は図書館へ移動したよ。' } },
              { id: 'c', kind: 'woman', place: 'library', cap: 'red',    shirt: 'green',  holding: 'guitar' },
              { id: 'd', kind: 'man',   place: 'library', cap: 'yellow', shirt: 'red',    holding: 'book' }
            ],
            answer: 'a', solve: { kind: 'man', holding: 'guitar', place: 'library' },
            thanks: { en: 'Thanks! Let the acoustic show begin!', ja: 'ありがとう！図書館ライブを始めよう！' },
            reward: { emoji: '🎶', scene: '図書館のミニコンサートが大盛況！' }
          },
          {
            id: 'm901-3', type: 'produce', title: '【指示出し】めがねをかけた男の子へ',
            en: 'Give the red bag / to the boy / who is wearing glasses / at the gym.',
            ja: '体育館にいるめがねをかけた男の子に、赤いカバンを渡してください。',
            chunks: ['Give the red bag', 'to the boy', 'who is wearing glasses', 'at the gym.'],
            distractors: ['at the library.', 'who has a dog'],
            altAnswers: ['Take the red bag to the boy who is wearing glasses at the gym.', 'Bring the red bag to the boy who is wearing glasses at the gym.'],
            keys: ['red bag', 'the boy', 'who is wearing glasses', 'at the gym'],
            focus: ['who', 'wearing', 'glasses', 'gym'],
            vocab: 'glasses: めがね / gym: 体育館',
            idiom: 'who is wearing ~: 〜を身につけている（人）',
            grammar: '関係代名詞 who + 現在進行形で「〜している人」を表現する。',
            correctItem: 'red_bag',
            people: [
              { id: 'a', kind: 'boy',  place: 'gym',     cap: 'red',    shirt: 'blue',   glasses: true,  holding: 'ball' },
              { id: 'b', kind: 'girl', place: 'gym',     cap: 'yellow', shirt: 'green',  glasses: true,  holding: 'racket' },
              { id: 'c', kind: 'boy',  place: 'gym',     cap: 'blue',   shirt: 'red',    glasses: false, holding: 'ball' },
              { id: 'd', kind: 'boy',  place: 'library', cap: 'green',  shirt: 'yellow', glasses: true,  holding: 'book' }
            ],
            answer: 'a', solve: { kind: 'boy', glasses: true, place: 'gym' },
            thanks: { en: 'My bag! Thank you so much!', ja: 'ぼくのカバン！本当にありがとう！' },
            reward: { emoji: '🏆', scene: '全単元の配達をつなぎ、リレイタウンがにぎわった！' }
          }
        ]
      }
    ];

    const BASE_SENTENCES = [
      // Unit 1: be動詞
      { id: "s01", unit: "U01", en: "I am a junior high school student.", ja: "私は中学生です。", focus: ["am", "junior", "student"], vocab: "student: 生徒", idiom: "junior high school: 中学校", grammar: "「私は〜です」は I am ~。数えられる単数名詞の前に a を置く。" },
      { id: "s02", unit: "U01", en: "Are you good at tennis?", ja: "あなたはテニスが得意ですか。", focus: ["Are", "good", "at"], vocab: "tennis: テニス", idiom: "be good at ~: 〜が得意だ", grammar: "be動詞の疑問文は Are you ~? と主語の前に出し、文末に ? をつける。" },
      { id: "s03", unit: "U01", en: "This is not my dictionary.", ja: "これは私の辞書ではありません。", focus: ["is", "not", "dictionary"], vocab: "this: これ / dictionary: 辞書", idiom: "not my ~: 私の〜ではない", grammar: "be動詞の否定文は am / are / is の直後に not を置く。" },
      { id: "s04", unit: "U01", en: "Ms. Green is from Australia.", ja: "グリーン先生はオーストラリア出身です。", focus: ["is", "from", "Australia"], vocab: "Australia: オーストラリア", idiom: "be from ~: 〜出身である", grammar: "人名・国名の先頭は大文字。敬称 Ms. の後ろにはピリオドを打つ。" },
      { id: "s05", unit: "U01", en: "That library is very quiet after school.", ja: "あの図書館は放課後とても静かです。", focus: ["That", "quiet", "after"], vocab: "library: 図書館 / quiet: 静かな", idiom: "after school: 放課後に", grammar: "遠くのものを指す「あの〜」は that + 名詞。quiet の綴り(qu-i-e-t)に注意。" },

      // Unit 2: 一般動詞
      { id: "s06", unit: "U02", en: "I play the piano after dinner every day.", ja: "私は毎日夕食後にピアノを弾きます。", focus: ["play", "the", "every"], vocab: "piano: ピアノ / dinner: 夕食", idiom: "play the + 楽器: 〜を演奏する / every day: 毎日", grammar: "楽器を演奏するときは play の後ろに必ず the をつける。" },
      { id: "s07", unit: "U02", en: "We do not watch television during meals.", ja: "私たちは食事中にテレビを見ません。", focus: ["do", "not", "watch", "during"], vocab: "watch: 見る / meal: 食事", idiom: "during meals: 食事中に", grammar: "一般動詞の否定文は動詞の原形の前に do not (don't) を置く。" },
      { id: "s08", unit: "U02", en: "Do you usually eat breakfast at home?", ja: "あなたはたいてい家で朝食を食べますか。", focus: ["Do", "usually", "eat", "at"], vocab: "usually: たいてい / breakfast: 朝食", idiom: "at home: 家で", grammar: "一般動詞の疑問文は文頭に Do を置き、動詞は原形を使う。" },
      { id: "s09", unit: "U02", en: "They speak English and Japanese very well.", ja: "彼らは英語と日本語をとても上手に話します。", focus: ["speak", "English", "well"], vocab: "speak: 話す", idiom: "very well: とても上手に", grammar: "言語名（English, Japanese）は文中であっても常に大文字で始める。" },
      { id: "s10", unit: "U02", en: "I have a lot of homework today.", ja: "私は今日たくさんの宿題があります。", focus: ["have", "lot", "of", "homework"], vocab: "homework: 宿題 / today: 今日", idiom: "a lot of ~: たくさんの〜", grammar: "homework は数えられない名詞（不可算名詞）なので複数形の s はつけない。" },

      // Unit 3: 疑問詞
      { id: "s11", unit: "U03", en: "What time do you get up on Sundays?", ja: "あなたは毎週日曜日に何時に起きますか。", focus: ["What", "time", "get", "up"], vocab: "Sunday: 日曜日", idiom: "what time: 何時に / get up: 起きる / on Sundays: 毎週日曜日に", grammar: "時刻を尋ねる What time を文頭に置き、その後ろに do you ~? を続ける。" },
      { id: "s12", unit: "U03", en: "Where do you practice soccer on weekends?", ja: "あなたは週末どこでサッカーを練習しますか。", focus: ["Where", "do", "practice"], vocab: "practice: 練習する / weekend: 週末", idiom: "on weekends: 週末に", grammar: "場所を尋ねる疑問詞 Where + do you + 動詞の原形 ~?" },
      { id: "s13", unit: "U03", en: "Who is that tall boy by the window?", ja: "窓のそばにいるあの背の高い少年は誰ですか。", focus: ["Who", "is", "by"], vocab: "tall: 背が高い / window: 窓", idiom: "by the window: 窓のそばの", grammar: "人を尋ねるときは Who is ~?。前置詞 by は「〜のそばに」を表す。" },
      { id: "s14", unit: "U03", en: "How do you go to school every morning?", ja: "あなたは毎朝どうやって学校へ行きますか。", focus: ["How", "do", "go", "to"], vocab: "morning: 朝", idiom: "go to school: 学校へ行く / every morning: 毎朝", grammar: "手段・方法を尋ねるときは How do you ~? を使う（school の前に a/the は不要）。" },
      { id: "s15", unit: "U03", en: "Which season do you like better, summer or winter?", ja: "あなたは夏と冬ではどちらの季節がより好きですか。", focus: ["Which", "season", "better"], vocab: "season: 季節 / summer: 夏 / winter: 冬", idiom: "like ~ better: 〜のほうが好きだ", grammar: "限定された選択肢から尋ねるときは Which + 名詞 do you ~, A or B?" },

      // Unit 4: can / 命令文 / Let's
      { id: "s16", unit: "U04", en: "Can you swim across this big pool?", ja: "あなたはこの大きなプールを泳いで渡れますか。", focus: ["Can", "swim", "across"], vocab: "swim: 泳ぐ / pool: プール", idiom: "swim across ~: 〜を泳いで渡る", grammar: "助動詞 can の疑問文は Can を主語の前に出し、動詞は原形にする。" },
      { id: "s17", unit: "U04", en: "My brother can make delicious curry by himself.", ja: "私の兄はひとりで美味しいカレーを作ることができます。", focus: ["can", "make", "by", "himself"], vocab: "delicious: 美味しい / brother: 兄・弟", idiom: "by oneself: ひとりで・独力で", grammar: "助動詞 can の直後は、主語が単数でも常に動詞の原形（make）になる。" },
      { id: "s18", unit: "U04", en: "Please listen to the teacher carefully.", ja: "先生の話を注意深く聞いてください。", focus: ["Please", "listen", "to", "carefully"], vocab: "carefully: 注意深く", idiom: "listen to ~: 〜を聞く", grammar: "丁寧な命令文は Please + 動詞の原形。「〜を聞く」は listen to ~。" },
      { id: "s19", unit: "U04", en: "Don't be late for the first class.", ja: "1時間目の授業に遅れないでください。", focus: ["Don't", "be", "late", "for"], vocab: "first: 最初の・1番目の / class: 授業", idiom: "be late for ~: 〜に遅れる", grammar: "否定の命令文は Don't + 動詞の原形。be動詞の原形は be を使う。" },
      { id: "s20", unit: "U04", en: "Let's take a bus to the museum.", ja: "博物館へバスに乗って行きましょう。", focus: ["Let's", "take", "museum"], vocab: "museum: 博物館", idiom: "Let's ~: 〜しましょう / take a bus: バスに乗る", grammar: "相手を誘う Let's (= Let us) の後ろは動詞の原形を置く。" },

      // Unit 5: 複数形・How many / How much
      { id: "s21", unit: "U05", en: "How many notebooks do you need for math?", ja: "あなたは数学のために何冊のノートが必要ですか。", focus: ["How", "many", "notebooks", "need"], vocab: "notebook: ノート / need: 必要とする / math: 数学", idiom: "how many + 複数名詞: いくつの〜", grammar: "数を尋ねる How many の直後には必ず名詞の複数形（notebooks）を置く。" },
      { id: "s22", unit: "U05", en: "There are two libraries near our station.", ja: "私たちの駅の近くに2つの図書館があります。", focus: ["There", "are", "libraries", "near"], vocab: "near: 〜の近くに / station: 駅", idiom: "there are ~: 〜がある", grammar: "「子音字 + y」で終わる名詞 library の複数形は y を i に変えて es。" },
      { id: "s23", unit: "U05", en: "We see many beautiful leaves in autumn.", ja: "私たちは秋にたくさんの美しい木の葉を見ます。", focus: ["many", "beautiful", "leaves"], vocab: "beautiful: 美しい / leaf: 葉 / autumn: 秋", idiom: "in autumn: 秋に", grammar: "f / fe で終わる名詞 leaf の複数形は f を v に変えて es（leaves）。" },
      { id: "s24", unit: "U05", en: "How much is this blue umbrella?", ja: "この青い傘はいくらですか。", focus: ["How", "much", "umbrella"], vocab: "blue: 青い / umbrella: 傘", idiom: "how much ~: いくら", grammar: "値段を尋ねる表現は How much is (are) ~? を使う。" },
      { id: "s25", unit: "U05", en: "I have three classes before lunch on Fridays.", ja: "私は毎週金曜日の昼食前に3つ授業があります。", focus: ["three", "classes", "before"], vocab: "before: 〜の前に / lunch: 昼食", idiom: "before lunch: 昼食前に / on Fridays: 毎週金曜日に", grammar: "s, sh, ch, x で終わる名詞（class）の複数形は es をつける。" },

      // Unit 6: 三人称単数現在
      { id: "s26", unit: "U06", en: "My sister gets up at six thirty every day.", ja: "私の姉は毎日6時30分に起きます。", focus: ["gets", "up", "at"], vocab: "sister: 姉・妹 / thirty: 30", idiom: "get up: 起きる", grammar: "主語が3人称単数（My sister）で現在の習慣を表すときは動詞に s をつける。" },
      { id: "s27", unit: "U06", en: "Ken studies science and history very hard.", ja: "ケンは理科と歴史をとても一生懸命勉強します。", focus: ["studies", "science", "history"], vocab: "science: 理科・科学 / history: 歴史", idiom: "study hard: 一生懸命勉強する", grammar: "「子音字 + y」で終わる動詞 study の三単現は y を i に変えて es（studies）。" },
      { id: "s28", unit: "U06", en: "Does your father go to work by train?", ja: "あなたのお父さんは電車で仕事に行きますか。", focus: ["Does", "go", "by", "train"], vocab: "father: 父 / train: 電車", idiom: "go to work: 仕事に行く / by train: 電車で", grammar: "三単現の疑問文は文頭に Does を置き、本動詞（go）は原形に戻す。" },
      { id: "s29", unit: "U06", en: "She doesn't watch videos late at night.", ja: "彼女は夜遅くに動画を見ません。", focus: ["doesn't", "watch", "late"], vocab: "video: 動画 / night: 夜", idiom: "late at night: 夜遅くに", grammar: "三単現の否定文は doesn't (does not) の後ろに動詞の原形を置く。" },
      { id: "s30", unit: "U06", en: "Our teacher has a cute dog and two cats.", ja: "私たちの先生はかわいい犬を1匹と猫を2匹飼っています。", focus: ["Our", "has", "cats"], vocab: "cute: かわいい", idiom: "have a dog: 犬を飼っている", grammar: "have の3人称単数現在形は不規則変化の has になる。" },

      // Unit 7: 代名詞
      { id: "s31", unit: "U07", en: "Do you know her name and phone number?", ja: "あなたは彼女の名前と電話番号を知っていますか。", focus: ["know", "her", "number"], vocab: "know: 知っている / number: 番号", idiom: "phone number: 電話番号", grammar: "名詞の前に置いて「彼女の〜」を表す所有格 her（she - her - her - hers）。" },
      { id: "s32", unit: "U07", en: "Mr. Sato teaches us English every Tuesday.", ja: "佐藤先生は毎週火曜日に私たちに英語を教えてくれます。", focus: ["teaches", "us", "Tuesday"], vocab: "teach: 教える / Tuesday: 火曜日", idiom: "teach + 人 + 物: 人に〜を教える", grammar: "動詞の後ろ（目的語）には we の目的格 us を置く。teach の三単現は teaches。" },
      { id: "s33", unit: "U07", en: "This red racket is mine, not yours.", ja: "この赤いラケットは私のもので、あなたのものではありません。", focus: ["mine", "not", "yours"], vocab: "racket: ラケット", idiom: "A, not B: BではなくA", grammar: "「〜のもの」を1語で表す所有代名詞 mine（私のもの）・yours（あなたのもの）。" },
      { id: "s34", unit: "U07", en: "I often talk with them during lunch break.", ja: "私は昼休みの間よく彼らと話します。", focus: ["often", "with", "them"], vocab: "often: よく・しばしば / talk: 話す", idiom: "talk with ~: 〜と話す / lunch break: 昼休み", grammar: "前置詞（with）の直後には必ず目的格（they → them）を置く。" },
      { id: "s35", unit: "U07", en: "Whose bag is that under the desk?", ja: "机の下にあるあれは誰のかばんですか。", focus: ["Whose", "under", "desk"], vocab: "under: 〜の下に / desk: 机", idiom: "under the desk: 机の下に", grammar: "持ち主を尋ねるときは Whose + 名詞（誰の〜）を文頭に置く（Who's と混同注意）。" },

      // Unit 8: 現在進行形
      { id: "s36", unit: "U08", en: "I am writing an email to my friend right now.", ja: "私はちょうど今、友人にメールを書いています。", focus: ["am", "writing", "right", "now"], vocab: "write: 書く / friend: 友人", idiom: "right now: ちょうど今", grammar: "現在進行形（be動詞 + ~ing）。e で終わる write は e を取って writing にする。" },
      { id: "s37", unit: "U08", en: "Are they running in the park now?", ja: "彼らは今、公園で走っていますか。", focus: ["Are", "running", "now"], vocab: "run: 走る / park: 公園", idiom: "in the park: 公園で", grammar: "短母音＋子音字で終わる run は n を重ねて running。疑問文は be動詞を主語の前へ。" },
      { id: "s38", unit: "U08", en: "My mother is making breakfast in the kitchen.", ja: "私の母は台所で朝食を作っています。", focus: ["is", "making", "kitchen"], vocab: "mother: 母 / kitchen: 台所", idiom: "make breakfast: 朝食を作る", grammar: "make も最後の e を取って making。状態動詞（know, have, like等）は進行形にしない。" },
      { id: "s39", unit: "U08", en: "What are you looking for on the internet?", ja: "あなたはインターネットで何を探しているのですか。", focus: ["What", "are", "looking", "for"], vocab: "internet: インターネット", idiom: "look for ~: 〜を探す / on the internet: インターネットで", grammar: "疑問詞 + 現在進行形は What + be動詞 + 主語 + ~ing?。「探す」は for まで忘れない。" },
      { id: "s40", unit: "U08", en: "He isn't using this computer at the moment.", ja: "彼は今このコンピュータを使っていません。", focus: ["isn't", "using", "moment"], vocab: "use: 使う / computer: コンピュータ", idiom: "at the moment: 今・目下", grammar: "現在進行形の否定文は be動詞の後ろに not を置く（use → using）。" },

      // Unit 9: 一般動詞の過去形
      { id: "s41", unit: "U09", en: "We visited Kyoto and Nara last month.", ja: "私たちは先月、京都と奈良を訪れました。", focus: ["visited", "last", "month"], vocab: "visit: 訪れる / month: 月", idiom: "last month: 先月", grammar: "過去の動作は動詞の過去形。規則動詞 visit は語尾に ed をつける。" },
      { id: "s42", unit: "U09", en: "I bought a new notebook at that store yesterday.", ja: "私は昨日あのお店で新しいノートを買いました。", focus: ["bought", "store", "yesterday"], vocab: "buy: 買う / store: 店 / yesterday: 昨日", idiom: "at that store: あのお店で", grammar: "buy（買う）の過去形は不規則変化の bought（b-o-u-g-h-t の綴りに注意）。" },
      { id: "s43", unit: "U09", en: "Did you enjoy the music festival last weekend?", ja: "あなたは先週末、音楽祭を楽しみましたか。", focus: ["Did", "enjoy", "last"], vocab: "enjoy: 楽しむ / festival: 祭り", idiom: "last weekend: 先週末", grammar: "一般動詞の過去の疑問文は文頭に Did を置き、動詞（enjoy）は原形に戻す。" },
      { id: "s44", unit: "U09", en: "She didn't go to the club activity yesterday.", ja: "彼女は昨日、部活動に行きませんでした。", focus: ["didn't", "go", "activity"], vocab: "activity: 活動", idiom: "club activity: 部活動", grammar: "過去の否定文は didn't (did not) + 動詞の原形（went ではなく go）。" },
      { id: "s45", unit: "U09", en: "We took a lot of pictures in Hokkaido.", ja: "私たちは北海道でたくさんの写真を撮りました。", focus: ["took", "lot", "pictures"], vocab: "picture: 写真・絵", idiom: "take a picture: 写真を撮る / a lot of ~: たくさんの〜", grammar: "take の過去形は不規則変化の took。" },

      // Unit 10: be動詞の過去形
      { id: "s46", unit: "U10", en: "I was very busy with my homework last night.", ja: "私は昨夜、宿題でとても忙しかったです。", focus: ["was", "busy", "with"], vocab: "busy: 忙しい", idiom: "be busy with ~: 〜で忙しい / last night: 昨夜", grammar: "am / is の過去形は was。「〜で忙しい」は前置詞 with を使う。" },
      { id: "s47", unit: "U10", en: "Were you at home yesterday afternoon?", ja: "あなたは昨日の午後、家にいましたか。", focus: ["Were", "at", "afternoon"], vocab: "afternoon: 午後", idiom: "at home: 家に / yesterday afternoon: 昨日の午後", grammar: "are の過去形は were。疑問文は Were を主語の前に出す。" },
      { id: "s48", unit: "U10", en: "The weather wasn't cold this morning.", ja: "今朝は天気が寒くありませんでした。", focus: ["weather", "wasn't", "this"], vocab: "weather: 天気 / cold: 寒い", idiom: "this morning: 今朝", grammar: "was not の短縮形 wasn't。The weather は3人称単数扱いなので was を使う。" },
      { id: "s49", unit: "U10", en: "They were talking happily in the classroom.", ja: "彼らは教室で楽しそうに話していました。", focus: ["were", "talking", "happily"], vocab: "happily: 楽しそうに / classroom: 教室", idiom: "in the classroom: 教室で", grammar: "過去進行形（was / were + ~ing）で、過去のある時点で進行中だった動作を表す。" },
      { id: "s50", unit: "U10", en: "How was your school trip to Nikko?", ja: "あなたの日光への修学旅行はどうでしたか。", focus: ["How", "was", "trip"], vocab: "trip: 旅行", idiom: "school trip: 修学旅行 / How was ~?: 〜はどうでしたか", grammar: "過去の出来事の感想を尋ねる超頻出表現 How was ~?" },

      // Unit 11: 前置詞・頻度副詞・時刻日付
      { id: "s51", unit: "U11", en: "I always brush my teeth after breakfast.", ja: "私は朝食後にいつも歯を磨きます。", focus: ["always", "brush", "teeth"], vocab: "always: いつも / brush: 磨く / teeth: 歯(複数)", idiom: "brush one's teeth: 歯を磨く", grammar: "頻度副詞（always, usually, often, sometimes）は一般動詞の前に置く。tooth の複数形は teeth。" },
      { id: "s52", unit: "U11", en: "The concert starts at two o'clock in the afternoon.", ja: "コンサートは午後2時ちょうどに始まります。", focus: ["starts", "at", "o'clock", "in"], vocab: "concert: コンサート / start: 始まる", idiom: "o'clock: 〜時ちょうど / in the afternoon: 午後に", grammar: "具体的な時刻の前は at、午前・午後・季節・月の前は in を使う。" },
      { id: "s53", unit: "U11", en: "My birthday is on March twenty-first.", ja: "私の誕生日は3月21日です。", focus: ["on", "March", "twenty-first"], vocab: "birthday: 誕生日 / March: 3月", idiom: "twenty-first: 21日（序数）", grammar: "曜日や特定の日付（3月21日など）の前には前置詞 on を使う。" },
      { id: "s54", unit: "U11", en: "Wait for me in front of the ticket gate.", ja: "改札口の前で私を待っていてください。", focus: ["Wait", "for", "in", "front", "of"], vocab: "wait: 待つ / ticket: 切符 / gate: 門・改札", idiom: "wait for ~: 〜を待つ / in front of ~: 〜の前に", grammar: "「〜を待つ」は wait for ~、「〜の前に」は3語セットの in front of ~。" },
      { id: "s55", unit: "U11", en: "I am never late for school even on rainy days.", ja: "私は雨の日でさえ決して学校に遅れません。", focus: ["am", "never", "late", "on"], vocab: "never: 決して〜ない / even: 〜でさえ / rainy: 雨の", idiom: "on rainy days: 雨の日に", grammar: "頻度副詞（never, always等）は「be動詞の後ろ・一般動詞の前」に置くのが絶対ルール。" },

      // Unit 12: 不定詞・動名詞入門・重要構文
      { id: "s56", unit: "U12", en: "I want to visit foreign countries in the future.", ja: "私は将来、外国を訪れたいです。", focus: ["want", "to", "visit", "future"], vocab: "foreign: 外国の / country: 国 / future: 将来", idiom: "want to ~: 〜したい / in the future: 将来", grammar: "want to + 動詞の原形で「〜したい」を表す。country の複数形は countries。" },
      { id: "s57", unit: "U12", en: "My sister enjoys reading comic books on rainy days.", ja: "私の妹は雨の日に漫画を読むことを楽しみます。", focus: ["enjoys", "reading", "comic"], vocab: "comic: 漫画", idiom: "enjoy ~ing: 〜することを楽しむ", grammar: "enjoy の目的語に動作を置くときは to ではなく ~ing形（動名詞）にする。" },
      { id: "s58", unit: "U12", en: "You look very happy about the test result.", ja: "あなたはテストの結果についてとても嬉しそうに見えます。", focus: ["look", "happy", "about", "result"], vocab: "result: 結果", idiom: "look + 形容詞: 〜に見える", grammar: "look + 形容詞で「〜のように見える」を表す重要構文。" },
      { id: "s59", unit: "U12", en: "Thank you for helping me with my English project.", ja: "私の英語の課題を手伝ってくれてありがとう。", focus: ["for", "helping", "with"], vocab: "help: 手伝う / project: 課題・計画", idiom: "thank you for ~ing: 〜してくれてありがとう / help A with B: AのBを手伝う", grammar: "前置詞（for 等）の後ろに動詞を置くときは必ず ~ing形（動名詞）にする。" },
      { id: "s60", unit: "U12", en: "Practice makes perfect, so let's try every day!", ja: "継続は力なり（練習は完璧を作る）、だから毎日挑戦しよう！", focus: ["Practice", "makes", "perfect", "let's"], vocab: "perfect: 完璧な / try: 挑戦する", idiom: "Practice makes perfect: 習うより慣れよ / every day: 毎日", grammar: "ことわざと接続詞 so（だから）を組み合わせた総仕上げ表現。" }
    ];

    const EIKEN3_SENTENCES = [
      { id: 'e3_01', unit: 'E3', eiken: '3', en: 'I have lived in this town for five years.', ja: '私はこの町に5年間住んでいます。', focus: ['have', 'lived', 'for'], vocab: 'live: 住む / town: 町', idiom: 'for five years: 5年間', grammar: '現在完了の継続用法（have + 過去分詞 + for 期間）。' },
      { id: 'e3_02', unit: 'E3', eiken: '3', en: 'Have you ever visited an art museum?', ja: 'あなたは今までに美術館を訪れたことがありますか。', focus: ['Have', 'ever', 'visited'], vocab: 'ever: 今までに / museum: 美術館', idiom: 'Have you ever ~?: 今までに〜したことがありますか', grammar: '現在完了の経験用法の疑問文。ever を過去分詞の前に置く。' },
      { id: 'e3_03', unit: 'E3', eiken: '3', en: 'She has already finished her science report.', ja: '彼女はすでに理科のレポートを終えました。', focus: ['has', 'already', 'finished'], vocab: 'already: すでに / finish: 終える', idiom: 'science report: 理科のレポート', grammar: '現在完了の完了用法。主語が She なので has を使う。' },
      { id: 'e3_04', unit: 'E3', eiken: '3', en: 'This bridge was built more than fifty years ago.', ja: 'この橋は50年以上前に建てられました。', focus: ['was', 'built', 'ago'], vocab: 'bridge: 橋 / build→built: 建てる', idiom: 'more than ~: 〜以上', grammar: '過去の受動態（was / were + 過去分詞）で「〜された」。' },
      { id: 'e3_05', unit: 'E3', eiken: '3', en: 'English is spoken by many people around the world.', ja: '英語は世界中の多くの人々によって話されています。', focus: ['is', 'spoken', 'world'], vocab: 'speak→spoken: 話す', idiom: 'around the world: 世界中で', grammar: '現在の受動態（be動詞 + 過去分詞 + by 〜）。' },
      { id: 'e3_06', unit: 'E3', eiken: '3', en: 'If it is sunny tomorrow, we will go hiking.', ja: 'もし明日晴れなら、私たちはハイキングに行きます。', focus: ['If', 'sunny', 'will'], vocab: 'sunny: 晴れた / tomorrow: 明日', idiom: 'go hiking: ハイキングに行く', grammar: '条件を表す接続詞 If の節の中では、未来のことでも現在形を使う。' },
      { id: 'e3_07', unit: 'E3', eiken: '3', en: 'I think that reading books is very important.', ja: '私は本を読むことはとても大切だと思います。', focus: ['think', 'that', 'important'], vocab: 'important: 大切な', idiom: 'I think that ~: 〜だと思う', grammar: '接続詞 that 節＋動名詞（reading books）が主語の文。' },
      { id: 'e3_08', unit: 'E3', eiken: '3', en: 'It is fun for me to learn new English words.', ja: '新しい英単語を学ぶことは私にとって楽しいです。', focus: ['It', 'for', 'to', 'learn'], vocab: 'learn: 学ぶ / word: 単語', idiom: 'It is ~ for A to ...: Aにとって…することは〜だ', grammar: '形式主語 It の構文（It is + 形容詞 + for 人 + to 動詞の原形）。' },
      { id: 'e3_09', unit: 'E3', eiken: '3', en: 'Please tell me how to get to the nearest station.', ja: '最寄りの駅への行き方を教えてください。', focus: ['tell', 'how', 'to', 'nearest'], vocab: 'nearest: 最も近い', idiom: 'how to ~: 〜のしかた / get to ~: 〜に着く', grammar: '疑問詞 + to 不定詞（how to get to ~ で「〜への行き方」）。' },
      { id: 'e3_10', unit: 'E3', eiken: '3', en: 'Do you know where the school festival will be held?', ja: '文化祭がどこで開かれるか知っていますか。', focus: ['know', 'where', 'held'], vocab: 'hold→held: 開催する', idiom: 'school festival: 文化祭', grammar: '間接疑問文は「疑問詞 + 主語 + 動詞」の語順にする。' },
      { id: 'e3_11', unit: 'E3', eiken: '3', en: 'The boy who is playing soccer over there is Ken.', ja: 'あそこでサッカーをしている少年はケンです。', focus: ['who', 'playing', 'over'], vocab: 'soccer: サッカー', idiom: 'over there: あそこに', grammar: '主格の関係代名詞 who を使って前の人（The boy）を詳しく説明する。' },
      { id: 'e3_12', unit: 'E3', eiken: '3', en: 'This is the book which my teacher recommended to me.', ja: 'これは先生が私に勧めてくれた本です。', focus: ['which', 'recommended'], vocab: 'recommend: 勧める', idiom: 'recommend A to B: BにAを勧める', grammar: '目的格の関係代名詞 which（もの）で前の名詞（the book）を修飾する。' }
    ];

    const SCORE_PHRASES = {
      e5: [
        ['good morning', 'おはよう'], ['thank you', 'ありがとう'], ['excuse me', 'すみません'],
        ['see you soon', 'またすぐね'], ['of course', 'もちろん'], ['play soccer', 'サッカーをする'],
        ['read a book', '本を読む'], ['watch TV', 'テレビを見る'], ['eat lunch', '昼食を食べる'],
        ['get up', '起きる'], ['go to school', '学校へ行く'], ['after school', '放課後に'],
        ['every day', '毎日'], ['at home', '家で'], ['by bus', 'バスで'],
        ['in the park', '公園で'], ['red cap', '赤いぼうし'], ['big dog', '大きな犬'],
        ['my friend', '私の友だち'], ['nice to meet you', 'はじめまして'], ['How are you?', '元気ですか？'],
        ['I like music.', '音楽が好きです'], ['I can swim.', '泳げます'], ["Let's go!", '行こう！'],
        ['Good job!', 'よくやった！'], ['Stand up.', '立って'], ['Sit down.', '座って'],
        ['Open the door.', 'ドアを開けて'], ['What time?', '何時に？'], ['a lot of', 'たくさんの'],
        ['in summer', '夏に'], ['on Sunday', '日曜日に'], ['next to', '〜のとなりに'],
        ['under the desk', '机の下に'], ['be good at', '〜が得意'], ['be from', '〜出身'],
        ['have a dog', '犬を飼う'], ['play the piano', 'ピアノを弾く'], ['drink water', '水を飲む'],
        ['walk my dog', '犬の散歩をする'], ['happy birthday', 'お誕生日おめでとう'], ['my brother', '私の兄・弟'],
        ['new bag', '新しいかばん'], ['blue sky', '青い空'], ['hot tea', '熱いお茶'],
        ['very good', 'とても良い'], ['right now', 'ちょうど今'], ['too big', '大きすぎる'],
        ['over there', 'あそこに'], ['wait for me', '私を待って']
      ],
      e4: [
        ['last week', '先週'], ['last night', '昨夜'], ['yesterday', '昨日'],
        ['next month', '来月'], ['want to go', '行きたい'], ['like to read', '読むのが好き'],
        ['enjoy cooking', '料理を楽しむ'], ['look happy', '嬉しそうに見える'], ['be busy with', '〜で忙しい'],
        ['in front of', '〜の前に'], ['be late for', '〜に遅れる'], ['look for', '〜を探す'],
        ['take a picture', '写真を撮る'], ['go shopping', '買い物に行く'], ['study hard', '一生懸命勉強する'],
        ['How much is it?', 'いくらですか？'], ['How was it?', 'どうでしたか？'], ['Did you go?', '行きましたか？'],
        ['I visited Kyoto.', '京都を訪れた'], ['I bought a book.', '本を買った'], ['She went home.', '彼女は帰宅した'],
        ['It was fun.', '楽しかった'], ['It is sunny.', '晴れです'], ['going to rain', '雨が降りそう'],
        ['will be fine', '晴れるだろう'], ['because of rain', '雨のため'], ['on weekends', '週末に'],
        ['before lunch', '昼食前に'], ['in the future', '将来'], ['by myself', 'ひとりで'],
        ['listen to music', '音楽を聞く'], ['talk with friends', '友だちと話す'], ['brush my teeth', '歯を磨く'],
        ['club activity', '部活動'], ['school trip', '修学旅行'], ['more than', '〜以上'],
        ['better than', '〜より良い'], ['the best day', '最高の日'], ['have to study', '勉強しなければ'],
        ['must be quiet', '静かにすべき'], ['May I help you?', '手伝いましょうか？'], ['Could you help?', '手伝ってくれる？'],
        ['I think so.', 'そう思う'], ['I hope so.', 'そう願う'], ['Sounds great!', 'いいね！'],
        ['Not at all.', 'どういたしまして'], ['Take care!', '気をつけて！'], ['See you later.', 'またあとで'],
        ['What a nice day!', 'なんて良い日！'], ['I was tired.', '疲れていた']
      ],
      e3: [
        ['have lived here', 'ここに住んでいる'], ['Have you ever?', '今までに〜した？'], ['already finished', 'すでに終えた'],
        ['for five years', '5年間'], ['since last year', '去年から'], ['was built', '建てられた'],
        ['is spoken', '話されている'], ['made in Japan', '日本製'], ['around the world', '世界中で'],
        ['how to use', '使い方'], ['where to go', 'どこへ行くか'], ['what to do', '何をすべきか'],
        ['It is important', 'それは大切だ'], ['easy to read', '読みやすい'], ['fun to learn', '学ぶのが楽しい'],
        ['If it is sunny', 'もし晴れなら'], ['when I arrived', '着いたとき'], ['I think that', '〜だと思う'],
        ['I know where', 'どこか知っている'], ['tell me how', 'やり方を教えて'], ['the boy who', '〜する少年'],
        ['the book which', '〜という本'], ['recommended to me', '私に勧められた'], ['be interested in', '〜に興味がある'],
        ['be proud of you', 'あなたを誇りに思う'], ['be famous for', '〜で有名'], ['be full of people', '人でいっぱい'],
        ['be different from', '〜と違う'], ['be able to', '〜できる'], ['used to play', '昔よく遊んだ'],
        ['look forward to', '〜を楽しみに待つ'], ['take care of', '〜の世話をする'], ['give up', 'あきらめる'],
        ['find out', '見つけ出す'], ['grow up', '成長する'], ['come true', '実現する'],
        ['in fact', '実は'], ['for example', 'たとえば'], ['at least', '少なくとも'],
        ['as soon as', '〜するとすぐに'], ['even though', '〜だけれども'], ['one of the best', '最高の一つ'],
        ['more and more', 'ますます'], ['make me happy', '私を幸せにする'], ['Practice makes perfect!', '継続は力なり！']
      ]
    };

    const SCORE_SHORT_SENTENCES = {
      e5: [
        ['I am a student.', '私は生徒です。'], ['You are very kind.', 'あなたはとても親切です。'],
        ['This is my pen.', 'これは私のペンです。'], ['He is from Canada.', '彼はカナダ出身です。'],
        ['She likes cats.', '彼女は猫が好きです。'], ['I play tennis.', '私はテニスをします。'],
        ['We study English.', '私たちは英語を勉強します。'], ['Do you like music?', '音楽は好きですか？'],
        ["I don't eat fish.", '私は魚を食べません。'], ['Can you swim well?', '上手に泳げますか？'],
        ['He can cook curry.', '彼はカレーを作れます。'], ["Let's play soccer.", 'サッカーをしよう。'],
        ['Please open the door.', 'ドアを開けてください。'], ["Don't run here.", 'ここで走らないで。'],
        ['What time is it?', '今何時ですか？'], ['Where do you live?', 'どこに住んでいますか？'],
        ['Who is that boy?', 'あの少年は誰ですか？'], ['How old are you?', '何歳ですか？'],
        ['She has two dogs.', '彼女は犬を2匹飼っています。'], ['He runs every day.', '彼は毎日走ります。'],
        ['I am reading now.', '私は今、本を読んでいます。'], ['They are running.', '彼らは走っています。'],
        ['It is very hot.', 'とても暑いです。'], ['The park is big.', 'その公園は大きいです。'],
        ['My bag is blue.', '私のかばんは青いです。']
      ],
      e4: [
        ['I visited Kyoto yesterday.', '昨日、京都を訪れました。'], ['She bought a new bag.', '彼女は新しいかばんを買った。'],
        ['We went to the park.', '私たちは公園へ行きました。'], ['Did you see him?', '彼に会いましたか？'],
        ["He didn't go there.", '彼はそこへ行きませんでした。'], ['I was busy yesterday.', '昨日は忙しかったです。'],
        ['Were you at home?', '家にいましたか？'], ['It was very fun.', 'とても楽しかったです。'],
        ['They were talking.', '彼らは話していました。'], ['I want to go home.', '私は家に帰りたいです。'],
        ['She likes to sing.', '彼女は歌うのが好きです。'], ['He enjoys reading books.', '彼は読書を楽しみます。'],
        ['You look very happy.', 'とても嬉しそうですね。'], ['It is going to rain.', '雨が降りそうです。'],
        ['Will you help me?', '手伝ってくれますか？'], ['I will call you soon.', 'すぐ電話しますね。'],
        ['We must be quiet.', '静かにしなければなりません。'], ['You have to study.', '勉強しなければなりません。'],
        ['May I open the window?', '窓を開けてもいいですか？'], ['Could you help me?', '手伝っていただけますか？'],
        ['She is taller than me.', '彼女は私より背が高い。'], ['This is the best book.', 'これは最高の本です。'],
        ['I think he is right.', '彼は正しいと思います。'], ['When I came, he left.', '私が来たとき彼は去った。'],
        ['Thank you for helping me.', '手伝ってくれてありがとう。']
      ],
      e3: [
        ['I have lived here.', '私はここに住んでいます。'], ['She has finished it.', '彼女はそれを終えました。'],
        ['Have you ever been there?', 'そこへ行ったことがありますか？'], ['He has just arrived.', '彼はちょうど着いたところです。'],
        ['This book was written.', 'この本は書かれました。'], ['English is spoken here.', 'ここでは英語が話されます。'],
        ['The cake was made.', 'そのケーキは作られました。'], ['It is fun to swim.', '泳ぐのは楽しいです。'],
        ['It is easy to use.', 'それは使いやすいです。'], ['Tell me how to go.', '行き方を教えてください。'],
        ['I know what to do.', '何をすべきか知っています。'], ['Do you know who he is?', '彼が誰か知っていますか？'],
        ['I know where she lives.', '彼女がどこに住むか知っている。'], ['If it rains, stay home.', '雨なら家にいよう。'],
        ['I think that it is true.', 'それは本当だと思います。'], ['The boy who runs is Ken.', '走っている少年はケンです。'],
        ['This is the pen I use.', 'これは私が使うペンです。'], ['She is interested in art.', '彼女は美術に興味がある。'],
        ['I am proud of you.', 'あなたを誇りに思います。'], ['Kyoto is famous for tea.', '京都はお茶で有名です。'],
        ['The room is full of books.', '部屋は本でいっぱいです。'], ['He is able to swim.', '彼は泳ぐことができます。'],
        ['I look forward to it.', 'それを楽しみにしています。'], ['Please take care of him.', '彼の世話をお願いします。'],
        ['My dream came true.', '私の夢がかないました。']
      ]
    };

    const UNIT_GUIDES = {
      'k5_1': {
        summary: '「〜です／〜にいる」を表す be動詞（am / is / are）の基本ルール！',
        points: ['I には am、You・複数には are、1人・1つ（He/She/This）には is を使う', '疑問文は be動詞を先頭へ（Are you ~?）、否定文は be動詞の後ろに not'],
        cmpA: ['⭕ Are you good at tennis?', 'be動詞を主語の前に出して疑問文'],
        cmpB: ['🔄 I am a student. / They are friends.', '単数には a、複数には -s をつける']
      },
      'k5_2': {
        summary: '「食べる・弾く・行く」など動作を表す一般動詞と、曜日・毎日の習慣！',
        points: ['疑問文は先頭に Do（Do you eat ~?）、否定文は動詞の前に do not', '楽器には the（play the piano）、曜日の前には on + 大文字（on Monday）'],
        cmpA: ['⭕ Do you eat breakfast?', '一般動詞の疑問文は Do で始める'],
        cmpB: ['❌ Are you eat breakfast?', 'be動詞と一般動詞の原形は並べない']
      },
      'k5_3': {
        summary: '主語が「私・あなた以外の1人（三単現）」のとき、動詞に -s/-es がつく！',
        points: ['He / She / Ken など単数主語の現在形は studies / has / plays に変化', '疑問文（Does）・否定文（does not）を使ったら、動詞は必ず原形に戻る！'],
        cmpA: ['⭕ Ken studies science.', '肯定文：三単現の -s/-es をつける'],
        cmpB: ['⭕ Does he play baseball?', 'Does が出たら plays ではなく原形 play']
      },
      'k5_4': {
        summary: '5W1Hの疑問詞（What/Where/Who/Whose/When）は文のいちばん先頭に置く！',
        points: ['疑問詞のすぐ後ろは「疑問文の語順」（What time do you ~? / Where do you ~?）', 'Who（だれ）と Whose（だれの＋名詞）の違いに注意'],
        cmpA: ['⭕ What time do you get up?', '疑問詞 ＋ do you ＋ 動詞の原形'],
        cmpB: ['⭕ Whose bag is this?', 'Whose は後ろに名詞（bag）をセット']
      },
      'k5_5': {
        summary: '「できる（can）」「〜しなさい（命令文）」「今〜している（be + ~ing）」の3本柱！',
        points: ['can の後ろは必ず動詞の原形（主語が He でも s は不要）', '現在進行形は「be動詞 ＋ 動詞ing」で今まさに進行中の動作を表す'],
        cmpA: ['⭕ She can swim fast.', 'can の後ろは原形（swims にしない）'],
        cmpB: ['⭕ He is reading a book now.', 'is ＋ reading（be動詞を忘れない）']
      },
      'k5_6': {
        summary: '「〜したい（want to）」と、時間・場所・手段の前置詞（at / in / on / by）！',
        points: ['want to ＋ 動詞の原形で「〜したい」（want to visit）', '時刻は at、月・季節は in、曜日は on、徒歩は on foot（by foot はNG）'],
        cmpA: ['⭕ I want to visit Kyoto.', 'want to ＋ 原形'],
        cmpB: ['⭕ She goes on foot. / by bus', '徒歩だけ on foot、乗り物は by']
      },
      'k5_7': {
        summary: '名詞の複数形（-s/-es/-ies）・代名詞（my/me）・数と月のまとめ！',
        points: ['y で終わる名詞は y→i＋es（libraries）、How many の後ろは必ず複数形', '月の名前（August など）と曜日はいつも大文字で始める'],
        cmpA: ['⭕ How many books do you have?', 'How many の後ろは複数形 books'],
        cmpB: ['⭕ My birthday is in August.', '月の前は前置詞 in ＋ 大文字']
      },
      'k5_8': {
        summary: '英検5級で頻出の「会話の定番返し」と「同じ単語の別の意味（多義語）」！',
        points: ['Here you are.（はいどうぞ）→ Thank you. / Thank you. → You\'re welcome.', 'How is the weather?（天気）や Let\'s ~!（誘い）はかたまりで覚える'],
        cmpA: ['⭕ Let\'s play tennis!', 'Let\'s ＋ 動詞の原形で「〜しよう」'],
        cmpB: ['⭕ Don\'t run in the library.', '禁止の命令文は Don\'t ＋ 原形']
      },
      'k4_1': {
        summary: '過去の出来事（過去形）と、過去のその瞬間（過去進行形 was/were + ~ing）！',
        points: ['yesterday / last ~ / ~ ago が目印。不規則変化（went / had / saw / bought）は丸覚え', '疑問文（Did）・否定文（did not）を使ったら動詞は必ず原形に戻る！'],
        cmpA: ['⭕ We had a great time.', '過去形：have → had'],
        cmpB: ['⭕ Did you go there? / was reading', 'Did の後ろは原形／過去進行形は was+ing']
      },
      'k4_2': {
        summary: '未来の予定（will / be going to）と、義務・許可の助動詞（must / have to / May I）！',
        points: ['will と be going to の後ろはどちらも動詞の原形', 'must（〜しなければならない）や May I ~?（〜してもいいですか）も後ろは原形'],
        cmpA: ['⭕ I will visit Kyoto tomorrow.', 'will ＋ 動詞の原形'],
        cmpB: ['⭕ You must finish it.', 'must の後ろも原形（s や to は不要）']
      },
      'k4_3': {
        summary: '不定詞（to＋原形：3用法）と動名詞（〜ing）の使い分けは英検4級の最重要！',
        points: ['to＋原形は「〜すること」「〜するために」「〜するための」の3つの顔を持つ', 'enjoy / finish の後ろは必ず動名詞（~ing）！ want / hope の後ろは to＋原形'],
        cmpA: ['⭕ She enjoys painting.', 'enjoy / finish ＋ ~ing（to はNG）'],
        cmpB: ['⭕ I went there to see him.', '目的「〜するために」は to ＋ 原形']
      },
      'k4_4': {
        summary: '2つの文をつなぐ接続詞（when / if / because / that）と SVOO（〜に…をあげる）！',
        points: ['if（もし〜なら）や when（〜するとき）の節の中では、未来のことでも現在形を使う！', 'give / buy / show ＋ 人 ＋ 物 の語順（My father bought me a watch.）'],
        cmpA: ['⭕ If it is sunny tomorrow, we will go.', 'if の中は will be ではなく現在形 is！'],
        cmpB: ['⭕ I think that it is fun.', 'think that ＋ 主語 ＋ 動詞']
      },
      'k4_5': {
        summary: '2つを比べる比較級（-er / more〜than）、3つ以上の最上級（the -est / most）、同等（as〜as）！',
        points: ['長い形容詞（difficult / interesting）は more / most を前につける', 'as ＋ 原級 ＋ as では絶対に -er / -est をつけない！'],
        cmpA: ['⭕ Mt. Fuji is the highest in Japan.', 'the ＋ 最上級 ＋ in（場所・集団）'],
        cmpB: ['⭕ as fast as his brother', 'as〜as の間は原級（faster にしない）']
      },
      'k4_6': {
        summary: '英検4級の会話・案内文・メールで狙われる定番フレーズ＆熟語！',
        points: ['look forward to ~ing（〜を楽しみに待つ）の to は前置詞なので後ろは ing', 'put on（着る）／take care of（世話をする）／be full of（〜でいっぱい）'],
        cmpA: ['⭕ looking forward to seeing you', 'to の後ろが seeing（ing形）に注意！'],
        cmpB: ['⭕ Could you tell me the way?', '丁寧な依頼は Could you ＋ 原形']
      },
      'k4_7': {
        summary: '英検4級で差がつく「不規則動詞の過去形」と「ひっかけ語順（something + 形容詞）」！',
        points: ['teach→taught、buy→bought、bring→brought などスペル注意の不規則動詞を固める', 'something cold to drink のように、形容詞は something の後ろに置く'],
        cmpA: ['⭕ something cold to drink', 'something ＋ 形容詞 ＋ to原形'],
        cmpB: ['❌ cold something to drink', '形容詞を前に置くと語順ミス！']
      },
      'k4_8': {
        summary: '長文・掲示板・案内文を速く正確に読むための頻出表現！',
        points: ['free（無料の）／available（利用できる）／sign up（申し込む）など案内文の定番語を押さえる', '日時・料金・条件（If it rains...）は本文の数字とキーワードを先にチェック'],
        cmpA: ['⭕ Please sign up by Friday.', 'by ＋ 期限「〜までに」'],
        cmpB: ['⭕ Gloves will be given for free.', 'for free「無料で」']
      },
      'k3_1': {
        summary: '「〜される」の受動態（be動詞＋過去分詞）と、make＋O＋C（OをCにする）！',
        points: ['受動態は「be動詞（時制に合わせる）＋過去分詞（＋by〜）」。過去の受け身は was/were', 'make ＋ 人/物 ＋ 形容詞（The news made everyone happy.）'],
        cmpA: ['⭕ This castle was built 400 years ago.', '過去の受け身：was ＋ 過去分詞 built'],
        cmpB: ['⭕ The news made us happy.', 'make ＋ O ＋ 形容詞（副詞 happily はNG）']
      },
      'k3_2': {
        summary: '過去から今につながる現在完了（have/has ＋ 過去分詞）の3用法！',
        points: ['【継続】for（期間）／since（起点）、【経験】have been to（行ったことがある）、【完了】already / yet', '疑問文の「もう〜しましたか」は文末に yet、継続期間を聞くのは How long'],
        cmpA: ['⭕ I have lived here since 2020.', '起点は since、期間（for 5 years）は for'],
        cmpB: ['⭕ She has been to Hokkaido.', '「行ったことがある」は has been to（gone はNG）']
      },
      'k3_3': {
        summary: '英検3級の不定詞応用：It is 形容詞 for 人 to〜 / ask 人 to〜 / 疑問詞＋to〜！',
        points: ['It is easy for him to solve it.（彼がそれを解くのは簡単だ）', 'how to use（使い方）、what to do（何をすべきか）、too〜to…（〜すぎて…できない）'],
        cmpA: ['⭕ I don\'t know how to use it.', '疑問詞 ＋ to ＋ 原形'],
        cmpB: ['⭕ My mother asked me to clean it.', 'ask / tell / want ＋ 人 ＋ to 原形']
      },
      'k3_4': {
        summary: '名詞を後ろからくわしく説明する「関係代名詞（who / which / that）」と「分詞（~ing / 過去分詞）」！',
        points: ['先行詞が人なら who、モノなら which（どちらも that で代用可）', '「〜している名詞」は現在分詞（~ing）、「〜された名詞」は過去分詞を名詞の後ろに置く'],
        cmpA: ['⭕ a friend who lives in Australia', '人 ＋ who ＋ 動詞（主格の関係代名詞）'],
        cmpB: ['⭕ the boy sleeping / the book written', '「している」は -ing、「された」は過去分詞']
      },
      'k3_5': {
        summary: '間接疑問文（疑問詞＋主語＋動詞）と so〜that…・had better・used to！',
        points: ['文の中に疑問文を入れるときは「疑問詞＋主語＋動詞」の平叙文の語順（did は入れない！）', 'so ＋ 形容詞 ＋ that（とても〜なので…）、I wonder if ~（〜かどうか気になる）'],
        cmpA: ['⭕ Tell me when he came.', '間接疑問文：when ＋ 主語 ＋ 動詞'],
        cmpB: ['❌ Tell me when did he come.', '文の中で did he の疑問語順にしない！']
      },
      'k3_6': {
        summary: '英検3級ライティング＆二次面接でそのまま満点が狙える黄金テンプレート！',
        points: ['意見文は「I think ~. / First, ... / Second, ...」の3段構成で25〜35語', '面接では理由を聞かれたら「Because ...」で1文しっかり言い切る'],
        cmpA: ['⭕ I think students should study English.', '結論を最初の1文でハッキリ宣言'],
        cmpB: ['⭕ First, ... / Second, ...', '理由を2つ並べると構成点が満点に！']
      },
      'k3_7': {
        summary: '英検3級で狙われる不規則過去分詞（write-wrote-written等）と重要接続詞（Though / Although）！',
        points: ['受動態・現在完了で頻出の過去分詞（written / spoken / known / built / taken）を完璧に', 'Though / Although（〜だけれども）は but と同時に使わない'],
        cmpA: ['⭕ Though it rained, we went out.', 'Though と but は片方だけ使う'],
        cmpB: ['⭕ Kyoto is known for its temples.', 'be known for 〜「〜で知られている」']
      },
      'k3_8': {
        summary: '英検3級の長文読解（科学・社会・環境・文化）でよく出る重要語彙と構文！',
        points: ['recycle / protect / environment / traditional / volunteer など社会テーマ語を押さえる', '設問のキーワード（Why / What / How）を先に見てから本文の該当段落を探す'],
        cmpA: ['⭕ We should recycle plastic bottles.', '環境テーマの定番動詞 should + 原形'],
        cmpB: ['⭕ take part in the contest', '「参加する」＝ take part in（join と同義）']
      }
    };

    const WORD_SYLLABLES = {
      'student': 'stu・dent', 'teacher': 'teach・er', 'library': 'li・bra・ry', 'classroom': 'class・room', 'quiet': 'qui・et',
      'breakfast': 'break・fast', 'dinner': 'din・ner', 'homework': 'home・work', 'usually': 'u・su・al・ly', 'wednesday': 'Wed・nes・day', 'weekend': 'week・end',
      'science': 'sci・ence', 'history': 'his・to・ry', 'kitchen': 'kitch・en', 'umbrella': 'um・brel・la', 'tomato': 'to・ma・to', 'animal': 'an・i・mal',
      'morning': 'morn・ing', 'station': 'sta・tion', 'weather': 'weath・er', 'birthday': 'birth・day', 'favorite': 'fa・vor・ite', 'season': 'sea・son',
      'hospital': 'hos・pi・tal', 'mountain': 'moun・tain', 'vacation': 'va・ca・tion', 'festival': 'fes・ti・val', 'bicycle': 'bi・cy・cle', 'guitar': 'gui・tar',
      'computer': 'com・pu・ter', 'internet': 'in・ter・net', 'notebook': 'note・book', 'magazine': 'mag・a・zine', 'calendar': 'cal・en・dar', 'afternoon': 'af・ter・noon',
      'yesterday': 'yes・ter・day', 'tomorrow': 'to・mor・row', 'important': 'im・por・tant', 'different': 'dif・fer・ent', 'beautiful': 'beau・ti・ful', 'interesting': 'in・ter・est・ing',
      'restaurant': 'res・tau・rant', 'vegetable': 'veg・e・ta・ble', 'chocolate': 'choc・o・late', 'delicious': 'de・li・cious', 'dangerous': 'dan・ger・ous', 'convenient': 'con・ve・nient',
      'necessary': 'nec・es・sa・ry', 'especially': 'es・pe・cial・ly', 'environment': 'en・vi・ron・ment', 'technology': 'tech・nol・o・gy', 'experience': 'ex・pe・ri・ence',
      'university': 'u・ni・ver・si・ty', 'tradition': 'tra・di・tion', 'traditional': 'tra・di・tion・al', 'volunteer': 'vol・un・teer', 'community': 'com・mu・ni・ty',
      'information': 'in・for・ma・tion', 'government': 'gov・ern・ment', 'language': 'lan・guage', 'knowledge': 'knowl・edge', 'schedule': 'sched・ule',
      'character': 'char・ac・ter', 'daughter': 'daugh・ter', 'neighbor': 'neigh・bor', 'remember': 're・mem・ber', 'understand': 'un・der・stand',
      'adventure': 'ad・ven・ture', 'celebrate': 'cel・e・brate', 'communicate': 'com・mu・ni・cate', 'international': 'in・ter・na・tion・al', 'electricity': 'e・lec・tric・i・ty',
      'dictionary': 'dic・tion・ar・y', 'photograph': 'pho・to・graph', 'museum': 'mu・se・um', 'aquarium': 'a・quar・i・um', 'airport': 'air・port',
      'supermarket': 'su・per・mar・ket', 'basketball': 'bas・ket・ball', 'newspaper': 'news・pa・per', 'grandmother': 'grand・moth・er', 'grandfather': 'grand・fa・ther',
      'elementary': 'el・e・men・ta・ry', 'population': 'pop・u・la・tion', 'generation': 'gen・er・a・tion', 'education': 'ed・u・ca・tion', 'invention': 'in・ven・tion',
      'scientist': 'sci・en・tist', 'engineer': 'en・gi・neer', 'astronaut': 'as・tro・naut', 'president': 'pres・i・dent', 'passenger': 'pas・sen・ger',
      'recycle': 're・cy・cle', 'protect': 'pro・tect', 'nature': 'na・ture', 'energy': 'en・er・gy', 'plastic': 'plas・tic', 'culture': 'cul・ture',
      'foreign': 'for・eign', 'abroad': 'a・broad', 'message': 'mes・sage', 'present': 'pres・ent', 'practice': 'prac・tice', 'question': 'ques・tion',
      'problem': 'prob・lem', 'answer': 'an・swer', 'reason': 'rea・son', 'future': 'fu・ture', 'minute': 'min・ute', 'second': 'sec・ond',
      'country': 'coun・try', 'village': 'vil・lage', 'island': 'is・land', 'forest': 'for・est', 'garden': 'gar・den', 'river': 'riv・er',
      'summer': 'sum・mer', 'winter': 'win・ter', 'autumn': 'au・tumn', 'august': 'Au・gust', 'saturday': 'Sat・ur・day', 'sunday': 'Sun・day',
      'thursday': 'Thurs・day', 'tuesday': 'Tues・day', 'monday': 'Mon・day', 'friday': 'Fri・day', 'january': 'Jan・u・ar・y', 'february': 'Feb・ru・ar・y',
      'september': 'Sep・tem・ber', 'october': 'Oc・to・ber', 'november': 'No・vem・ber', 'december': 'De・cem・ber'
    };

    const SHUNKAN_PATTERNS = {
      '5': [
        // be動詞
        { id: 'sp5_1', base: 'He is a student.', mission: '❓ 疑問文に変えて！', ja: '彼は生徒ですか？', ans: 'Is he a student?', tip: 'be動詞 is を主語の前に出す' },
        { id: 'sp5_2', base: 'This is my bag.', mission: '🚫 否定文に変えて！', ja: 'これは私のかばんではありません。', ans: 'This is not my bag.', tip: 'is の後ろに not を入れる' },
        { id: 'sp5_3', base: 'She is from Japan.', mission: '👥 主語を They（複数）に変えて！', ja: '彼らは日本出身です。', ans: 'They are from Japan.', tip: '複数主語 They の be動詞は are' },
        { id: 'sp5_4', base: 'You are good at math.', mission: '❓ 疑問文に変えて！', ja: 'あなたは数学が得意ですか？', ans: 'Are you good at math?', tip: 'Are you ~? にする' },
        // 一般動詞・三単現
        { id: 'sp5_5', base: 'You play soccer every day.', mission: '❓ 疑問文に変えて！', ja: 'あなたは毎日サッカーをしますか？', ans: 'Do you play soccer every day?', tip: '一般動詞の疑問文は Do you ~?' },
        { id: 'sp5_6', base: 'I watch TV after dinner.', mission: '🚫 否定文に変えて！', ja: '私は夕食後にテレビを見ません。', ans: 'I do not watch TV after dinner.', tip: '一般動詞の前に do not' },
        { id: 'sp5_7', base: 'I study English hard.', mission: '👤 主語を Ken（三単現）に変えて！', ja: 'ケンは英語を一生懸命勉強します。', ans: 'Ken studies English hard.', tip: 'study → studies（yをiに変えてes）' },
        { id: 'sp5_8', base: 'Ken plays tennis.', mission: '❓ 疑問文に変えて！', ja: 'ケンはテニスをしますか？', ans: 'Does Ken play tennis?', tip: 'Does を使ったら plays → 原形 play！' },
        // can
        { id: 'sp5_9', base: 'She can swim fast.', mission: '❓ 疑問文に変えて！', ja: '彼女は速く泳げますか？', ans: 'Can she swim fast?', tip: 'Can を先頭に出す' },
        { id: 'sp5_10', base: 'I can cook dinner.', mission: '🚫 否定文に変えて！', ja: '私は夕食を作れません。', ans: 'I cannot cook dinner.', tip: 'cannot または can\'t' },
        { id: 'sp5_11', base: 'He plays the piano.', mission: '💪 「〜できる(can)」に変えて！', ja: '彼はピアノを弾けます。', ans: 'He can play the piano.', tip: 'can の後ろは原形 play（sは取る）' },
        { id: 'sp5_12', base: 'You can speak English.', mission: '❓ 疑問詞 What を使って「何語が話せますか？」に！', ja: 'あなたは何語を話せますか？', ans: 'What language can you speak?', tip: 'What language + can you + 原形' },
        // 現在進行形
        { id: 'sp5_13', base: 'He reads a book.', mission: '⏱ 「今〜している（進行形）」に変えて！', ja: '彼は今本を読んでいます。', ans: 'He is reading a book now.', tip: 'is + reading' },
        { id: 'sp5_14', base: 'They are playing baseball.', mission: '❓ 疑問文に変えて！', ja: '彼らは野球をしていますか？', ans: 'Are they playing baseball?', tip: 'Are を先頭に出す' },
        { id: 'sp5_15', base: 'She is writing an email.', mission: '🚫 否定文に変えて！', ja: '彼女はメールを書いていません。', ans: 'She is not writing an email.', tip: 'is not + ~ing' },
        { id: 'sp5_16', base: 'I am eating lunch.', mission: '❓ 「何を食べていますか？」と尋ねる文に！', ja: 'あなたは何を食べていますか？', ans: 'What are you eating?', tip: 'What + are you + ~ing?' },
        // want to / There is / 疑問詞
        { id: 'sp5_17', base: 'I visit Kyoto.', mission: '✨ 「〜したい(want to)」に変えて！', ja: '私は京都を訪れたいです。', ans: 'I want to visit Kyoto.', tip: 'want to + 動詞の原形' },
        { id: 'sp5_18', base: 'She wants to be a teacher.', mission: '❓ 疑問文に変えて！', ja: '彼女は先生になりたいですか？', ans: 'Does she want to be a teacher?', tip: 'Does + she + want（原形）' },
        { id: 'sp5_19', base: 'There is a park near here.', mission: '👥 「2つの公園」に変えて！', ja: 'この近くに公園が2つあります。', ans: 'There are two parks near here.', tip: '複数なので There are + two parks' },
        { id: 'sp5_20', base: 'There is a cat under the desk.', mission: '❓ 疑問文に変えて！', ja: '机の下に猫がいますか？', ans: 'Is there a cat under the desk?', tip: 'Is there ~?' },
        { id: 'sp5_21', base: 'Open the window.', mission: '🙏 丁寧な依頼（Please）に変えて！', ja: '窓を開けてください。', ans: 'Please open the window.', tip: 'Please + 動詞の原形' },
        { id: 'sp5_22', base: 'Run in the library.', mission: '🚫 禁止（〜するな）に変えて！', ja: '図書館で走ってはいけません。', ans: "Don't run in the library.", tip: "Don't + 動詞の原形" },
        { id: 'sp5_23', base: 'We play tennis after school.', mission: '🤝 「〜しましょう(Let\'s)」に変えて！', ja: '放課後にテニスをしましょう。', ans: "Let's play tennis after school.", tip: "Let's + 原形" },
        { id: 'sp5_24', base: 'I get up at six.', mission: '❓ 「何時に起きますか？」と尋ねる文に！', ja: 'あなたは何時に起きますか？', ans: 'What time do you get up?', tip: 'What time + do you + 原形' }
      ],
      '4': [
        // 過去形・過去進行形
        { id: 'sp4_1', base: 'I go to the park.', mission: '⏪ 「昨日（過去形）」に変えて！', ja: '私は昨日公園へ行きました。', ans: 'I went to the park yesterday.', tip: 'go の過去形は went' },
        { id: 'sp4_2', base: 'She bought a new bag.', mission: '❓ 疑問文に変えて！', ja: '彼女は新しいかばんを買いましたか？', ans: 'Did she buy a new bag?', tip: 'Did を使ったら bought → 原形 buy！' },
        { id: 'sp4_3', base: 'We had a great time.', mission: '🚫 否定文に変えて！', ja: '私たちは楽しい時間を過ごしませんでした。', ans: 'We did not have a great time.', tip: 'did not + 原形 have' },
        { id: 'sp4_4', base: 'She is reading a book.', mission: '⏪ 「そのとき〜していた（過去進行形）」に！', ja: '彼女はそのとき本を読んでいました。', ans: 'She was reading a book then.', tip: 'is → was + ~ing' },
        // 未来・助動詞
        { id: 'sp4_5', base: 'It is sunny tomorrow.', mission: '⏩ 未来（will）の文にして！', ja: '明日は晴れるでしょう。', ans: 'It will be sunny tomorrow.', tip: 'will の後ろは be動詞の原形 be' },
        { id: 'sp4_6', base: 'He will visit Nara.', mission: '🔄 be going to に言い換えて！', ja: '彼は奈良を訪れる予定です。', ans: 'He is going to visit Nara.', tip: 'is going to + 原形' },
        { id: 'sp4_7', base: 'You finish your homework.', mission: '⚠️ 「〜しなければならない(must)」に！', ja: 'あなたは宿題を終えなければなりません。', ans: 'You must finish your homework.', tip: 'must + 動詞の原形' },
        { id: 'sp4_8', base: 'I open the window.', mission: '🙏 「〜してもいいですか(May I)」に！', ja: '窓を開けてもいいですか？', ans: 'May I open the window?', tip: 'May I + 原形?' },
        // 不定詞・動名詞
        { id: 'sp4_9', base: 'She paints pictures.', mission: '😊 「〜することを楽しむ(enjoy)」に！', ja: '彼女は絵を描くことを楽しみます。', ans: 'She enjoys painting pictures.', tip: 'enjoy + 動名詞(~ing)' },
        { id: 'sp4_10', base: 'He cleaned his room.', mission: '✅ 「掃除を終えた(finished)」に！', ja: '彼は部屋の掃除を終えました。', ans: 'He finished cleaning his room.', tip: 'finish + 動名詞(~ing)' },
        { id: 'sp4_11', base: 'I went to the station.', mission: '🎯 「叔母に会うために」を付け足して！', ja: '私は叔母に会うために駅へ行きました。', ans: 'I went to the station to see my aunt.', tip: '目的の不定詞 to see' },
        { id: 'sp4_12', base: 'Give me something to drink.', mission: '🧊 「何か冷たい飲み物」に変えて！', ja: '何か冷たい飲み物をください。', ans: 'Give me something cold to drink.', tip: 'something + 形容詞 + to drink' },
        // 接続詞・SVOO
        { id: 'sp4_13', base: 'It is sunny tomorrow. / We will go hiking.', mission: '🔗 if で1文につなげて！', ja: 'もし明日晴れたら、私たちはハイキングに行きます。', ans: 'If it is sunny tomorrow, we will go hiking.', tip: 'if節の中は現在形 is！' },
        { id: 'sp4_14', base: 'This movie is interesting.', mission: '💭 「私は〜だと思う(I think that)」をつけて！', ja: '私はこの映画は面白いと思います。', ans: 'I think that this movie is interesting.', tip: 'I think that + S + V' },
        { id: 'sp4_15', base: 'He is tired. / He went to bed early.', mission: '🔗 because で理由をつなげて！', ja: '彼は疲れていたので早く寝ました。', ans: 'He went to bed early because he was tired.', tip: '結果 + because + 理由' },
        { id: 'sp4_16', base: 'My father bought a watch for me.', mission: '🔀 SVOO（bought + 人 + 物）に書き換えて！', ja: '父は私に時計を買ってくれました。', ans: 'My father bought me a watch.', tip: 'buy + 人 + 物' },
        // 比較
        { id: 'sp4_17', base: 'Ken is tall. / Tom is tall.', mission: '📏 比較級（ケンはトムより背が高い）に！', ja: 'ケンはトムより背が高いです。', ans: 'Ken is taller than Tom.', tip: 'taller + than' },
        { id: 'sp4_18', base: 'Math is difficult. / English is difficult.', mission: '📏 長い形容詞の比較級に！', ja: '数学は英語より難しいです。', ans: 'Math is more difficult than English.', tip: 'more difficult than' },
        { id: 'sp4_19', base: 'Mt. Fuji is high.', mission: '🏆 最上級（日本で一番高い山）に！', ja: '富士山は日本で一番高い山です。', ans: 'Mt. Fuji is the highest mountain in Japan.', tip: 'the highest + 名詞 + in Japan' },
        { id: 'sp4_20', base: 'Ken swims fast. / His brother swims fast.', mission: '⚖️ 同等比較（as〜as）に！', ja: 'ケンは兄と同じくらい速く泳ぎます。', ans: 'Ken swims as fast as his brother.', tip: 'as + 原級 + as' },
        // 会話・頻出表現
        { id: 'sp4_21', base: 'We go to the zoo.', mission: '💡 「〜はどうですか(How about)」に！', ja: '動物園へ行くのはどうですか？', ans: 'How about going to the zoo?', tip: 'How about + ~ing?' },
        { id: 'sp4_22', base: 'Tell me the way to the station.', mission: '🙏 丁寧に（Could you ~?）変えて！', ja: '駅への道を教えていただけますか？', ans: 'Could you tell me the way to the station?', tip: 'Could you + 原形?' },
        { id: 'sp4_23', base: 'You like dogs or cats.', mission: '❓ 「どちらが好きですか(Which)」に！', ja: '犬と猫ではどちらが好きですか？', ans: 'Which do you like better, dogs or cats?', tip: 'Which do you like better, A or B?' },
        { id: 'sp4_24', base: 'I want to see you soon.', mission: '✨ 「楽しみにしています(look forward to)」に！', ja: 'もうすぐ会えるのを楽しみにしています。', ans: 'I am looking forward to seeing you soon.', tip: 'look forward to + ~ing' }
      ],
      '3': [
        // 受動態・SVOC
        { id: 'sp3_1', base: 'People speak English in Canada.', mission: '🔄 受動態（英語は〜話されている）に！', ja: 'カナダでは英語が話されています。', ans: 'English is spoken in Canada.', tip: 'is + 過去分詞 spoken' },
        { id: 'sp3_2', base: 'They built this castle 400 years ago.', mission: '🔄 過去の受動態（建てられた）に！', ja: 'この城は400年前に建てられました。', ans: 'This castle was built 400 years ago.', tip: 'was + 過去分詞 built' },
        { id: 'sp3_3', base: 'This desk is made of wood.', mission: '❓ 疑問文に変えて！', ja: 'この机は木で作られていますか？', ans: 'Is this desk made of wood?', tip: 'Is を先頭へ' },
        { id: 'sp3_4', base: 'Everyone became happy because of the news.', mission: '✨ make + O + C で言い換えて！', ja: 'その知らせはみんなを幸せにしました。', ans: 'The news made everyone happy.', tip: 'made + everyone + happy（形容詞）' },
        // 現在完了
        { id: 'sp3_5', base: 'I live in Tokyo.', mission: '⏳ 「5年間ずっと住んでいる（継続）」に！', ja: '私は5年間ずっと東京に住んでいます。', ans: 'I have lived in Tokyo for five years.', tip: 'have lived + for five years' },
        { id: 'sp3_6', base: 'She went to Hokkaido.', mission: '✈️ 「3回行ったことがある（経験）」に！', ja: '彼女は北海道へ3回行ったことがあります。', ans: 'She has been to Hokkaido three times.', tip: 'has been to 〜' },
        { id: 'sp3_7', base: 'You finished your homework.', mission: '❓ 「もう終えましたか（完了疑問）」に！', ja: 'あなたはもう宿題を終えましたか？', ans: 'Have you finished your homework yet?', tip: 'Have you + 過去分詞 ... yet?' },
        { id: 'sp3_8', base: 'I have known Yuki.', mission: '📅 「6歳のときからずっと(since)」を足して！', ja: '私は6歳のときからユキを知っています。', ans: 'I have known Yuki since I was six.', tip: '起点には since' },
        // 不定詞応用
        { id: 'sp3_9', base: 'To solve this problem is easy for him.', mission: '🔄 It is 〜 for 人 to ... に書き換えて！', ja: '彼がこの問題を解くのは簡単です。', ans: 'It is easy for him to solve this problem.', tip: 'It is + 形容詞 + for him + to 原形' },
        { id: 'sp3_10', base: 'I use this camera.', mission: '❓ 「使い方を知らない(how to)」に！', ja: '私はこのカメラの使い方を知りません。', ans: "I don't know how to use this camera.", tip: 'how to + 原形' },
        { id: 'sp3_11', base: 'Clean your room, Ken.', mission: '🗣️ 「母は私に掃除するよう頼んだ(ask)」に！', ja: '母は私に部屋を掃除するよう頼みました。', ans: 'My mother asked me to clean my room.', tip: 'asked + me + to clean' },
        { id: 'sp3_12', base: 'He was very busy, so he could not go.', mission: '🔄 too 〜 to ... で1文に！', ja: '彼は忙しすぎて行けませんでした。', ans: 'He was too busy to go.', tip: 'too + 形容詞 + to 原形' },
        // 関係代名詞・分詞
        { id: 'sp3_13', base: 'I have a friend. / He lives in Australia.', mission: '🔗 関係代名詞 who で1文に！', ja: '私にはオーストラリアに住んでいる友だちがいます。', ans: 'I have a friend who lives in Australia.', tip: 'a friend + who + lives' },
        { id: 'sp3_14', base: 'This is a book. / It was written by Ken.', mission: '🔗 関係代名詞 which で1文に！', ja: 'これはケンによって書かれた本です。', ans: 'This is a book which was written by Ken.', tip: 'a book + which + was written' },
        { id: 'sp3_15', base: 'Look at the boy. / He is sleeping under the tree.', mission: '🔗 分詞（sleeping）でスッキリ1文に！', ja: '木の下で眠っている少年を見て。', ans: 'Look at the boy sleeping under the tree.', tip: 'the boy + sleeping（現在分詞）' },
        { id: 'sp3_16', base: 'The language is English. / It is spoken here.', mission: '🔗 過去分詞（spoken）で1文に！', ja: 'ここで話されている言語は英語です。', ans: 'The language spoken here is English.', tip: 'The language + spoken here' },
        // 間接疑問・so that・重要構文
        { id: 'sp3_17', base: 'When did he come to Japan?', mission: '🔗 Please tell me の後ろにつなげて！', ja: '彼がいつ日本に来たか教えてください。', ans: 'Please tell me when he came to Japan.', tip: '間接疑問文：when + 主語 + 過去形 came' },
        { id: 'sp3_18', base: 'Will it rain tomorrow?', mission: '💭 I wonder if（〜かどうか気になる）に！', ja: '明日雨が降るかどうか気になります。', ans: 'I wonder if it will rain tomorrow.', tip: 'I wonder if + 主語 + 動詞' },
        { id: 'sp3_19', base: 'He was very tired. / He fell asleep at eight.', mission: '🔗 so 〜 that ... で1文に！', ja: '彼はとても疲れていたので8時に眠ってしまいました。', ans: 'He was so tired that he fell asleep at eight.', tip: 'so + 形容詞 + that' },
        { id: 'sp3_20', base: 'You should go to bed early.', mission: '⚠️ had better（〜したほうがよい）に言い換えて！', ja: '今夜は早く寝たほうがよいですよ。', ans: 'You had better go to bed early tonight.', tip: 'had better + 原形' },
        { id: 'sp3_21', base: 'I played baseball when I was a child.', mission: '⏪ 「以前はよく〜していた(used to)」に！', ja: '子どものころ以前はよく野球をしていました。', ans: 'I used to play baseball when I was a child.', tip: 'used to + 原形' },
        { id: 'sp3_22', base: 'It was raining, but many people came.', mission: '🔗 Though を使って書き換えて！', ja: '雨だったけれどもたくさんの人が来ました。', ans: 'Though it was raining, many people came.', tip: 'Though を使ったら but は消す！' },
        { id: 'sp3_23', base: 'I joined the speech contest.', mission: '🔄 take part in で言い換えて！', ja: '私はスピーチコンテストに参加しました。', ans: 'I took part in the speech contest.', tip: 'took part in 〜' },
        { id: 'sp3_24', base: 'Kyoto is famous for its old temples.', mission: '🔄 be known for で言い換えて！', ja: '京都は古いお寺で知られています。', ans: 'Kyoto is known for its old temples.', tip: 'is known for 〜' }
      ]
    };

    const SHUNKAN_FREE_TOPICS = {
      '5': [
        { id: 'sf5_1', title: '👋 自己紹介しよう', qEn: 'Please tell me about yourself. What is your name and what do you like?', qJa: '自己紹介をしよう！名前や好きなことを1〜2文で話してみよう。', minWords: 8, weapons: ['My name is ~', 'I am a student', 'I like ~', 'I am good at ~'], checks: ['i am', 'my name', 'i like', 'good at'], model: 'My name is Ken. I am a student. I like soccer and music very much.' },
        { id: 'sf5_2', title: '⏰ 毎日のスケジュール', qEn: 'What time do you get up, and what do you do after school?', qJa: '何時に起きて、放課後は何をしているか話してみよう。', minWords: 8, weapons: ['I usually get up at ~', 'I go to school', 'after school', 'every day'], checks: ['get up', 'at ', 'after school', 'every day', 'play', 'study'], model: 'I usually get up at seven. I play tennis with my friends after school every day.' },
        { id: 'sf5_3', title: '👥 家族やペットの話', qEn: 'Tell me about your family or your pet.', qJa: '家族が何人いるか、どんなペットや家族がいるか話してみよう。', minWords: 8, weapons: ['There are ~ people in my family', 'My mother/father is ~', 'He/She likes ~', 'I have a ~'], checks: ['there are', 'i have', 'my ', 'likes', 'plays'], model: 'There are four people in my family. My sister plays the piano very well.' },
        { id: 'sf5_4', title: '🍎 好きな食べ物・教科', qEn: 'What is your favorite food or school subject?', qJa: '一番好きな食べ物や教科を教えてね！', minWords: 7, weapons: ['My favorite ~ is ~', 'I like ~ very much', 'I eat ~', 'I study ~'], checks: ['favorite', 'like', 'very much', 'eat', 'study'], model: 'My favorite subject is science. I also like curry and rice very much.' },
        { id: 'sf5_5', title: '💪 できること・したいこと', qEn: 'What can you do well, and what do you want to do next weekend?', qJa: '上手にできること(can)と、次の週末にしたいこと(want to)を話そう。', minWords: 8, weapons: ['I can ~ well', 'I want to ~', 'on Sunday', 'with my friends'], checks: ['can ', 'want to', 'weekend', 'sunday', 'saturday'], model: 'I can swim fast. I want to visit the zoo with my family on Sunday.' },
        { id: 'sf5_6', title: '🗺 まちの案内・いまの様子', qEn: 'What is near your house or school?', qJa: '家や学校の近くに何があるか（There is / are）教えてね！', minWords: 7, weapons: ['There is a ~', 'There are ~', 'near my house', 'very quiet / big'], checks: ['there is', 'there are', 'near', 'park', 'library', 'station'], model: 'There is a big park near my house. There are many trees in the park.' }
      ],
      '4': [
        { id: 'sf4_1', title: '⏪ 先週の思い出（過去形）', qEn: 'What did you do last weekend? Did you have a good time?', qJa: '先週末に何をしたか、過去形を使って2〜3文で話してみよう！', minWords: 12, weapons: ['Last weekend, I ~', 'I went to ~', 'I had a great time', 'It was fun'], checks: ['went', 'played', 'visited', 'ate', 'had', 'was', 'watched', 'studied'], model: 'Last weekend, I went to a big park with my friends. We played soccer and ate lunch together. I had a great time.' },
        { id: 'sf4_2', title: '⏩ 次の休日の予定（未来）', qEn: 'What are you going to do next Sunday?', qJa: '次の日曜日の予定を will や be going to で話してみよう！', minWords: 12, weapons: ['I am going to ~', 'I will ~', 'If it is sunny, ~', 'I am looking forward to ~ing'], checks: ['going to', 'will ', 'if ', 'forward to'], model: 'I am going to visit my grandparents next Sunday. If it is sunny, we will walk near the river.' },
        { id: 'sf4_3', title: '🌸 好きな季節と理由（比較・because）', qEn: 'Which season do you like best, and why?', qJa: '一番好きな季節とその理由を比較表現や because で話そう！', minWords: 12, weapons: ['I like ~ best', 'because ~', 'more ~ than ~', 'the best season'], checks: ['best', 'because', 'better', 'than', 'enjoy'], model: 'I like autumn best because the weather is cool. I enjoy reading books and eating delicious food in autumn.' },
        { id: 'sf4_4', title: '🎯 将来の夢（不定詞）', qEn: 'What do you want to be in the future? Why?', qJa: '将来の夢と「〜するために何をしたいか（to不定詞）」を話そう！', minWords: 12, weapons: ['I want to be a ~', 'to help people', 'I have to study ~', 'I enjoy ~ing'], checks: ['want to', 'to ', 'have to', 'because', 'enjoy'], model: 'I want to be a doctor in the future to help sick people. I have to study science and English hard.' },
        { id: 'sf4_5', title: '🏫 学校生活・部活', qEn: 'What do you enjoy doing at school or after school?', qJa: '学校や放課後に楽しんでやっていること（enjoy ~ing）を話そう！', minWords: 12, weapons: ['I enjoy ~ing', 'When I have free time, ~', 'as ~ as ~', 'with my teammates'], checks: ['enjoy', 'when ', 'finish', 'practice', 'club'], model: 'I enjoy playing basketball after school. When I finish my homework, I practice shooting in the park.' },
        { id: 'sf4_6', title: '🤝 友だちへの提案・道案内', qEn: 'Your friend is visiting your town. What should you do together?', qJa: '友だちが遊びに来たよ！How about ~ing? や Shall we ~? で提案しよう！', minWords: 12, weapons: ['How about ~ing?', 'Let\'s go to ~', 'You can see ~', 'It is famous for ~'], checks: ['how about', 'let us', "let's", 'can ', 'visit', 'go to'], model: 'How about going to the science museum? You can see many cool robots there. After that, let us eat ice cream!' }
      ],
      '3': [
        { id: 'sf3_1', title: '🏯 日本のおすすめ文化・場所（受動態・関係代名詞）', qEn: 'What place in Japan would you recommend to foreign visitors, and why?', qJa: '外国人旅行者におすすめの日本の場所を受動態や関係代名詞を使って紹介しよう！', minWords: 18, weapons: ['~ is known for ~', 'It was built in ~', 'a place which is ~', 'Visitors can enjoy ~ing'], checks: ['known for', 'was built', 'is made', 'which ', 'that ', 'who '], model: 'I recommend Kyoto to foreign visitors. Kyoto is known for its old temples which were built hundreds of years ago. You can enjoy traditional Japanese food there.' },
        { id: 'sf3_2', title: '✈️ これまでの経験（現在完了）', qEn: 'Have you ever visited an interesting place or tried something new?', qJa: '今まで行ったことがある場所や、ずっと続けていることを現在完了で話そう！', minWords: 18, weapons: ['I have been to ~', 'I have lived/studied ~ for ~', 'since I was ~', 'It made me happy'], checks: ['have been', 'have lived', 'have studied', 'have played', 'have visited', 'since ', 'for '], model: 'I have been to Okinawa twice with my family. The ocean was so clear that I was very excited. I have wanted to visit there again since then.' },
        { id: 'sf3_3', title: '📱 スマホやAIの上手な使い方（意見＋理由2つ）', qEn: 'Do you think students should use smartphones or AI to study English?', qJa: '英検3級の意見スピーチ！I think ~. First, ... Second, ... の形で話そう！', minWords: 20, weapons: ['I think students should ~', 'First, it is easy to ~', 'Second, we can ~', 'how to use ~'], checks: ['i think', 'first', 'second', 'easy to', 'how to', 'because'], model: 'I think students should use smartphones to study English. First, it is easy for us to listen to native English anytime. Second, we can check new words quickly.' },
        { id: 'sf3_4', title: '🌱 環境を守るためにできること', qEn: 'What should we do to protect the environment in our daily lives?', qJa: '環境を守るために毎日できることを、不定詞や助動詞で話してみよう！', minWords: 18, weapons: ['It is important for us to ~', 'We should recycle ~', 'to protect nature', 'take part in ~'], checks: ['important', 'should ', 'recycle', 'protect', 'environment', 'save'], model: 'It is important for us to protect the environment. First, we should recycle plastic bottles every day. Second, we should turn off lights when we leave a room.' },
        { id: 'sf3_5', title: '🌟 尊敬する人・友だち（関係代名詞 who）', qEn: 'Tell me about a person who you respect or a friend who is special to you.', qJa: '尊敬する人や大切な友だちを、関係代名詞 who を使って紹介しよう！', minWords: 18, weapons: ['a person who ~', 'He/She always helps me ~', 'taught me how to ~', 'made me ~'], checks: ['who ', 'always', 'how to', 'made me', 'because'], model: 'I respect my English teacher who always helps us kindly. She taught me how to enjoy speaking English, and her classes make everyone happy.' },
        { id: 'sf3_6', title: '🚀 将来やってみたいこと（間接疑問・不定詞応用）', qEn: 'What do you want to challenge yourself to do in the future?', qJa: '将来チャレンジしたいことを、3級の表現を混ぜて自由に語ろう！', minWords: 18, weapons: ['I want to ~', 'I wonder if ~', 'used to ~', 'Though it is difficult, ~'], checks: ['want to', 'though', 'used to', 'wonder', 'important', 'because'], model: 'In the future, I want to study abroad and make friends who live in different countries. Though speaking English is sometimes difficult, I will keep practicing every day.' }
      ]
    };

    const EIKEN5_FULL_VOCAB = [
      {
        cat: 'family', name: '👥 家族・人（34語）',
        items: [
          ['family','家族'],['father','父'],['mother','母'],['parent','親'],['brother','兄・弟'],['sister','姉・妹'],
          ['grandfather','祖父'],['grandmother','祖母'],['uncle','おじ'],['aunt','おば'],['cousin','いとこ'],['baby','赤ちゃん'],
          ['boy','男の子'],['girl','女の子'],['child','子ども'],['children','子どもたち'],['man','男性'],['woman','女性'],
          ['person','人'],['people','人々'],['friend','友だち'],['classmate','クラスメート'],['student','生徒'],['teacher','先生'],
          ['doctor','医者'],['nurse','看護師'],['singer','歌手'],['player','選手'],['cook','料理人'],['driver','運転手'],
          ['farmer','農家'],['police officer','警察官'],['neighbor','近所の人'],['everyone','みんな']
        ]
      },
      {
        cat: 'school', name: '🏫 学校・教科・文房具（38語）',
        items: [
          ['school','学校'],['elementary school','小学校'],['junior high school','中学校'],['class','授業・クラス'],['classroom','教室'],['club','部活'],
          ['homework','宿題'],['test','テスト'],['exam','試験'],['study','勉強する'],['lesson','レッスン'],['question','質問'],
          ['answer','答え'],['subject','教科'],['English','英語'],['Japanese','国語・日本語'],['math','数学・算数'],['science','理科'],
          ['social studies','社会'],['history','歴史'],['music','音楽'],['art','美術・図工'],['P.E.','体育'],['book','本'],
          ['textbook','教科書'],['notebook','ノート'],['dictionary','辞書'],['comic book','まんが'],['pen','ペン'],['pencil','えんぴつ'],
          ['eraser','消しゴム'],['ruler','定規'],['desk','机'],['chair','いす'],['blackboard','黒板'],['bag','かばん'],
          ['computer','コンピュータ'],['tablet','タブレット']
        ]
      },
      {
        cat: 'food', name: '🍔 たべもの・のみもの（46語）',
        items: [
          ['food','食べ物'],['breakfast','朝食'],['lunch','昼食'],['dinner','夕食'],['snack','おやつ'],['rice','ごはん・米'],
          ['bread','パン'],['sandwich','サンドイッチ'],['curry','カレー'],['pizza','ピザ'],['hamburger','ハンバーガー'],['noodle','めん'],
          ['ramen','ラーメン'],['sushi','すし'],['soup','スープ'],['salad','サラダ'],['meat','肉'],['beef','牛肉'],
          ['pork','豚肉'],['chicken','鶏肉'],['fish','魚'],['egg','たまご'],['cheese','チーズ'],['cake','ケーキ'],
          ['ice cream','アイスクリーム'],['chocolate','チョコレート'],['cookie','クッキー'],['candy','あめ'],['fruit','果物'],['apple','りんご'],
          ['orange','オレンジ'],['banana','バナナ'],['strawberry','いちご'],['grape','ぶどう'],['peach','もも'],['melon','メロン'],
          ['vegetable','野菜'],['tomato','トマト'],['potato','じゃがいも'],['carrot','にんじん'],['drink','飲み物'],['water','水'],
          ['milk','牛乳'],['juice','ジュース'],['tea','お茶・紅茶'],['coffee','コーヒー']
        ]
      },
      {
        cat: 'sports', name: '⚽ スポーツ・あそび・音楽（36語）',
        items: [
          ['sport','スポーツ'],['soccer','サッカー'],['baseball','野球'],['basketball','バスケットボール'],['tennis','テニス'],['volleyball','バレーボール'],
          ['table tennis','卓球'],['badminton','バドミントン'],['swimming','水泳'],['running','ランニング'],['skating','スケート'],['skiing','スキー'],
          ['judo','柔道'],['kendo','剣道'],['dance','ダンス'],['game','ゲーム・試合'],['video game','テレビゲーム'],['card','カード'],
          ['ball','ボール'],['bat','バット'],['racket','ラケット'],['team','チーム'],['hobby','趣味'],['piano','ピアノ'],
          ['guitar','ギター'],['violin','バイオリン'],['drum','ドラム'],['song','歌'],['movie','映画'],['picture','絵・写真'],
          ['photo','写真'],['camera','カメラ'],['trip','旅行'],['picnic','ピクニック'],['party','パーティー'],['festival','お祭り']
        ]
      },
      {
        cat: 'nature', name: '🐶 どうぶつ・自然（38語）',
        items: [
          ['animal','動物'],['pet','ペット'],['dog','犬'],['cat','猫'],['bird','鳥'],['rabbit','うさぎ'],
          ['hamster','ハムスター'],['turtle','かめ'],['horse','馬'],['cow','牛'],['pig','ぶた'],['sheep','ひつじ'],
          ['monkey','さる'],['elephant','ぞう'],['lion','ライオン'],['tiger','とら'],['bear','くま'],['panda','パンダ'],
          ['koala','コアラ'],['giraffe','きりん'],['penguin','ペンギン'],['dolphin','いるか'],['whale','くじら'],['insect','昆虫'],
          ['nature','自然'],['tree','木'],['flower','花'],['grass','草'],['forest','森'],['mountain','山'],
          ['river','川'],['lake','湖'],['sea','海'],['ocean','大洋'],['beach','砂浜'],['island','島'],
          ['sky','空'],['star','星']
        ]
      },
      {
        cat: 'weather', name: '🌤 天気・季節・月・曜日（34語）',
        items: [
          ['weather','天気'],['sunny','晴れの'],['cloudy','くもりの'],['rainy','雨の'],['snowy','雪の'],['windy','風の強い'],
          ['rain','雨'],['snow','雪'],['cloud','雲'],['wind','風'],['sun','太陽'],['moon','月'],
          ['season','季節'],['spring','春'],['summer','夏'],['autumn','秋'],['fall','秋'],['winter','冬'],
          ['Sunday','日曜日'],['Monday','月曜日'],['Tuesday','火曜日'],['Wednesday','水曜日'],['Thursday','木曜日'],['Friday','金曜日'],
          ['Saturday','土曜日'],['January','1月'],['February','2月'],['March','3月'],['April','4月'],['May','5月'],
          ['June','6月'],['July','7月'],['August','8月'],['September','9月'],['October','10月'],['November','11月'],
          ['December','12月']
        ]
      },
      {
        cat: 'numcolor', name: '🔢 数・時間・色（48語）',
        items: [
          ['zero','0'],['one','1'],['two','2'],['three','3'],['four','4'],['five','5'],
          ['six','6'],['seven','7'],['eight','8'],['nine','9'],['ten','10'],['eleven','11'],
          ['twelve','12'],['thirteen','13'],['fourteen','14'],['fifteen','15'],['sixteen','16'],['seventeen','17'],
          ['eighteen','18'],['nineteen','19'],['twenty','20'],['thirty','30'],['forty','40'],['fifty','50'],
          ['hundred','100'],['thousand','1000'],['first','1番目'],['second','2番目'],['third','3番目'],['time','時間'],
          ['hour','1時間'],['minute','分'],['day','日'],['week','週'],['weekend','週末'],['month','月'],
          ['year','年'],['morning','朝'],['afternoon','午後'],['evening','夕方'],['night','夜'],['today','今日'],
          ['tomorrow','明日'],['yesterday','昨日'],['color','色'],['red','赤'],['blue','青'],['yellow','黄'],
          ['green','緑'],['white','白'],['black','黒'],['pink','ピンク'],['brown','茶色'],['orange','オレンジ色'],
          ['purple','紫']
        ]
      },
      {
        cat: 'places', name: '🗺 まち・場所・乗り物（42語）',
        items: [
          ['town','町'],['city','市・都会'],['country','国・いなか'],['world','世界'],['Japan','日本'],['America','アメリカ'],
          ['Australia','オーストラリア'],['Canada','カナダ'],['park','公園'],['zoo','動物園'],['library','図書館'],['museum','博物館'],
          ['hospital','病院'],['station','駅'],['airport','空港'],['post office','郵便局'],['bank','銀行'],['police station','警察署'],
          ['store','店'],['shop','店'],['supermarket','スーパー'],['bookstore','本屋'],['bakery','パン屋'],['restaurant','レストラン'],
          ['cafe','カフェ'],['hotel','ホテル'],['gym','体育館'],['pool','プール'],['stadium','競技場'],['temple','お寺'],
          ['shrine','神社'],['castle','お城'],['bridge','橋'],['street','通り'],['road','道'],['corner','角'],
          ['bus','バス'],['train','電車'],['subway','地下鉄'],['car','車'],['bicycle','自転車'],['airplane','飛行機'],
          ['ship','船'],['boat','ボート']
        ]
      },
      {
        cat: 'home', name: '🏠 家・持ち物（36語）',
        items: [
          ['house','家'],['home','家庭・家'],['room','部屋'],['living room','居間'],['kitchen','台所'],['bedroom','寝室'],
          ['bathroom','お風呂・トイレ'],['garden','庭'],['door','ドア'],['window','窓'],['wall','壁'],['floor','床・階'],
          ['table','テーブル'],['bed','ベッド'],['sofa','ソファ'],['clock','時計'],['watch','腕時計'],['calendar','カレンダー'],
          ['TV','テレビ'],['phone','電話'],['smartphone','スマホ'],['umbrella','傘'],['key','かぎ'],['box','箱'],
          ['cup','カップ'],['glass','コップ'],['plate','皿'],['spoon','スプーン'],['fork','フォーク'],['knife','ナイフ'],
          ['chopsticks','はし'],['money','お金'],['yen','円'],['ticket','切符・チケット'],['letter','手紙'],['email','Eメール'],
          ['present','プレゼント'],['gift','贈り物']
        ]
      },
      {
        cat: 'body', name: '👕 からだ・服（28語）',
        items: [
          ['body','体'],['head','頭'],['hair','髪'],['face','顔'],['eye','目'],['ear','耳'],
          ['nose','鼻'],['mouth','口'],['tooth','歯'],['hand','手'],['arm','腕'],['finger','指'],
          ['leg','脚'],['foot','足'],['clothes','服'],['shirt','シャツ'],['T-shirt','Tシャツ'],['sweater','セーター'],
          ['jacket','ジャケット'],['coat','コート'],['dress','ドレス'],['skirt','スカート'],['pants','ズボン'],['hat','帽子'],
          ['cap','キャップ'],['shoe','くつ'],['sock','くつ下'],['glasses','めがね']
        ]
      },
      {
        cat: 'verbs1', name: '🏃 基本の動詞① 毎日の生活（42語）',
        items: [
          ['be','〜である'],['have','持っている・食べる'],['do','する'],['go','行く'],['come','来る'],['get','手に入れる'],
          ['get up','起きる'],['wake up','目が覚める'],['wash','洗う'],['brush','みがく'],['eat','食べる'],['drink','飲む'],
          ['cook','料理する'],['make','作る'],['walk','歩く'],['run','走る'],['jump','跳ぶ'],['swim','泳ぐ'],
          ['play','遊ぶ・弾く'],['study','勉強する'],['learn','学ぶ'],['teach','教える'],['read','読む'],['write','書く'],
          ['draw','描く'],['paint','絵の具で描く'],['listen','聞く'],['hear','聞こえる'],['speak','話す'],['talk','おしゃべりする'],
          ['say','言う'],['tell','伝える'],['ask','尋ねる'],['answer','答える'],['look','見る'],['see','見える・会う'],
          ['watch','じっと見る'],['sleep','眠る'],['sit','座る'],['stand','立つ'],['open','開ける'],['close','閉める']
        ]
      },
      {
        cat: 'verbs2', name: '✨ 基本の動詞② 行動・気持ち（38語）',
        items: [
          ['like','好きだ'],['love','大好きだ'],['want','欲しい・したい'],['need','必要とする'],['know','知っている'],['think','思う'],
          ['hope','望む'],['enjoy','楽しむ'],['help','手伝う・助ける'],['use','使う'],['buy','買う'],['sell','売る'],
          ['give','あげる'],['take','取る・連れて行く'],['bring','持ってくる'],['put','置く'],['keep','保つ'],['find','見つける'],
          ['visit','訪れる'],['meet','会う'],['live','住む'],['stay','滞在する'],['work','働く'],['clean','掃除する'],
          ['practice','練習する'],['try','挑戦する'],['start','始める'],['begin','始める'],['finish','終える'],['stop','止まる'],
          ['wait','待つ'],['turn','曲がる'],['ride','乗る'],['drive','運転する'],['fly','飛ぶ'],['sing','歌う'],
          ['dance','踊る'],['smile','ほほえむ'],['laugh','笑う'],['cry','泣く']
        ]
      },
      {
        cat: 'adj', name: '😊 形容詞（ようす・気持ち）（48語）',
        items: [
          ['good','良い'],['nice','すてきな'],['great','すばらしい'],['fine','元気な・晴れた'],['wonderful','素晴らしい'],['bad','悪い'],
          ['big','大きい'],['large','広い・大きい'],['small','小さい'],['little','小さい・少しの'],['long','長い'],['short','短い・背が低い'],
          ['tall','背が高い'],['high','高い'],['new','新しい'],['old','古い・年をとった'],['young','若い'],['hot','暑い・熱い'],
          ['warm','暖かい'],['cool','涼しい・かっこいい'],['cold','寒い・冷たい'],['fast','速い'],['slow','遅い'],['early','早い'],
          ['late','遅い'],['easy','簡単な'],['hard','難しい・一生懸命な'],['difficult','難しい'],['happy','うれしい'],['glad','うれしい'],
          ['fun','楽しい'],['interesting','面白い'],['exciting','わくわくする'],['sad','悲しい'],['angry','怒った'],['tired','疲れた'],
          ['hungry','お腹がすいた'],['thirsty','のどが渇いた'],['sleepy','眠い'],['busy','忙しい'],['free','ひまな・無料の'],['cute','かわいい'],
          ['beautiful','美しい'],['kind','親切な'],['favorite','お気に入りの'],['famous','有名な'],['delicious','おいしい'],['sweet','甘い'],
          ['quiet','静かな'],['noisy','うるさい'],['clean','きれいな'],['strong','強い']
        ]
      },
      {
        cat: 'func', name: '💬 代名詞・前置詞・疑問詞・あいづち（50語）',
        items: [
          ['I','私は'],['you','あなたは'],['he','彼は'],['she','彼女は'],['it','それは'],['we','私たちは'],
          ['they','彼らは'],['my','私の'],['your','あなたの'],['his','彼の'],['her','彼女の'],['our','私たちの'],
          ['their','彼らの'],['this','これ'],['that','あれ'],['these','これら'],['those','あれら'],['here','ここ'],
          ['there','そこ'],['what','何'],['who','だれ'],['whose','だれの'],['where','どこ'],['when','いつ'],
          ['why','なぜ'],['which','どちら'],['how','どのように'],['in','〜の中に'],['on','〜の上に'],['at','〜に'],
          ['to','〜へ'],['from','〜から'],['for','〜のために'],['with','〜と一緒に'],['by','〜で（手段）'],['under','〜の下に'],
          ['near','〜の近くに'],['next to','〜のとなりに'],['always','いつも'],['usually','たいてい'],['often','よく'],['sometimes','ときどき'],
          ['never','決して〜ない'],['very','とても'],['too','〜もまた'],['also','〜もまた'],['really','本当に'],['well','上手に'],
          ['please','どうぞ'],['sorry','ごめんなさい']
        ]
      }
    ];

    const G5_RAPID_QA = [
      { id: 'gq1', en: "What's your name?", ja: 'あなたの名前は何ですか？', keys: ['my name', 'i am', "i'm"], helpers: [['私の名前は〜です', 'My name is Ken.'], ['私は〜です', 'I am Yuki.']], react: 'Nice to meet you!' },
      { id: 'gq2', en: 'How are you today?', ja: '今日の調子はどうですか？', keys: ['fine', 'good', 'great', 'happy', 'ok', 'sleepy', 'tired', 'hungry'], helpers: [['元気だよ！', "I'm fine, thank you."], ['とてもいいよ！', "I'm great!"], ['少し眠いよ', "I'm a little sleepy."]], react: 'Good to hear! How about your friends?' },
      { id: 'gq3', en: 'How old are you?', ja: '何歳ですか？', keys: ['ten', 'eleven', 'twelve', 'nine', 'eight', '10', '11', '12', '9', 'years old', 'i am', "i'm"], helpers: [['10歳です', "I'm ten years old."], ['11歳です', "I'm eleven years old."], ['12歳です', "I'm twelve years old."]], react: 'Cool!' },
      { id: 'gq4', en: 'Where are you from?', ja: 'どこ出身ですか？', keys: ['from', 'japan', 'tokyo', 'osaka', 'kyoto', 'hokkaido'], helpers: [['日本出身です', "I'm from Japan."], ['東京出身です', "I'm from Tokyo."]], react: 'Japan is a wonderful country!' },
      { id: 'gq5', en: 'What day of the week is it today?', ja: '今日は何曜日ですか？', keys: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], helpers: [['今日は月曜日です', "It's Monday today."], ['今日は金曜日です', "It's Friday today."], ['今日は日曜日です', "It's Sunday today."]], react: 'Thank you!' },
      { id: 'gq6', en: 'How is the weather today?', ja: '今日の天気はどうですか？', keys: ['sunny', 'cloudy', 'rainy', 'snowy', 'windy', 'hot', 'cold', 'warm', 'cool'], helpers: [['晴れだよ', "It's sunny today."], ['くもりだよ', "It's cloudy."], ['雨だよ', "It's rainy."]], react: 'I see!' },
      { id: 'gq7', en: 'What time do you usually get up?', ja: 'たいてい何時に起きますか？', keys: ['at ', 'six', 'seven', 'eight', 'five', '6', '7', '8'], helpers: [['7時に起きるよ', 'I usually get up at seven.'], ['6時30分に起きるよ', 'I get up at six thirty.']], react: 'You are an early bird!' },
      { id: 'gq8', en: 'What sport do you like?', ja: 'どんなスポーツが好きですか？', keys: ['like', 'soccer', 'baseball', 'tennis', 'basketball', 'swimming', 'volleyball', 'badminton', 'running', 'dance'], helpers: [['サッカーが好き', 'I like soccer.'], ['水泳が好き', 'I like swimming.'], ['バスケが好き', 'I like basketball.']], react: 'Nice! Sports are fun!' },
      { id: 'gq9', en: 'Can you swim fast?', ja: '速く泳げますか？', keys: ['yes', 'no', 'can', "can't", 'cannot'], helpers: [['はい、泳げるよ！', 'Yes, I can.'], ['いいえ、泳げないよ', "No, I can't."]], react: 'I see! Swimming is great exercise.' },
      { id: 'gq10', en: 'Do you have a pet?', ja: 'ペットを飼っていますか？', keys: ['yes', 'no', 'have', 'dog', 'cat', 'rabbit', 'bird', 'fish', "don't"], helpers: [['犬を1匹飼ってるよ', 'Yes, I do. I have a dog.'], ['猫がいるよ', 'Yes, I have a cat.'], ['飼っていないよ', "No, I don't."]], react: 'Animals are so cute!' },
      { id: 'gq11', en: 'What is your favorite food?', ja: '一番好きな食べ物は何ですか？', keys: ['like', 'favorite', 'curry', 'sushi', 'ramen', 'pizza', 'ice cream', 'cake', 'apple', 'hamburger', 'pasta'], helpers: [['カレーが一番好き！', 'My favorite food is curry.'], ['おすしが好き！', 'I like sushi best.'], ['ピザが好き！', 'I like pizza very much.']], react: 'Yummy! I like it too!' },
      { id: 'gq12', en: 'What subject do you like at school?', ja: '学校でどの教科が好きですか？', keys: ['like', 'math', 'science', 'english', 'music', 'art', 'p.e', 'pe', 'history', 'japanese'], helpers: [['理科が好き', 'I like science.'], ['体育が好き', 'I like P.E.'], ['英語が好き', 'I like English.']], react: 'That is a great subject!' },
      { id: 'gq13', en: 'Can you play the piano?', ja: 'ピアノを弾けますか？', keys: ['yes', 'no', 'can', "can't", 'cannot', 'piano'], helpers: [['はい、弾けるよ', 'Yes, I can.'], ['いいえ、弾けないよ', "No, I can't."]], react: 'Music is wonderful!' },
      { id: 'gq14', en: 'Where do you live?', ja: 'どこに住んでいますか？', keys: ['live', 'in ', 'tokyo', 'japan', 'osaka', 'chiba', 'kanagawa', 'saitama'], helpers: [['東京に住んでいるよ', 'I live in Tokyo.'], ['日本に住んでいるよ', 'I live in Japan.']], react: 'That sounds like a nice place!' },
      { id: 'gq15', en: 'How many people are there in your family?', ja: '家族は何人ですか？', keys: ['two', 'three', 'four', 'five', 'six', '2', '3', '4', '5', '6', 'there are'], helpers: [['4人家族だよ', 'There are four people in my family.'], ['3人家族だよ', 'There are three people in my family.']], react: 'Sounds like a warm family!' },
      { id: 'gq16', en: 'What do you do after school?', ja: '放課後は何をしますか？', keys: ['play', 'study', 'read', 'watch', 'go', 'practice', 'swim', 'draw', 'homework'], helpers: [['友だちと遊ぶよ', 'I play with my friends.'], ['宿題をするよ', 'I do my homework.'], ['本を読むよ', 'I read books.']], react: 'Sounds fun!' },
      { id: 'gq17', en: 'Do you like dogs or cats?', ja: '犬と猫ではどちらが好きですか？', keys: ['dog', 'cat', 'both'], helpers: [['犬が好き！', 'I like dogs.'], ['猫が好き！', 'I like cats.'], ['両方好き！', 'I like both!']], react: 'Me too!' },
      { id: 'gq18', en: 'Can you cook?', ja: '料理ができますか？', keys: ['yes', 'no', 'can', "can't", 'cannot', 'cook'], helpers: [['少しできるよ', 'Yes, I can cook a little.'], ['まだできないよ', "No, I can't."]], react: 'Cooking is fun to try!' },
      { id: 'gq19', en: 'What color do you like?', ja: '何色が好きですか？', keys: ['red', 'blue', 'yellow', 'green', 'white', 'black', 'pink', 'purple', 'orange', 'brown'], helpers: [['青が好き！', 'I like blue.'], ['ピンクが好き！', 'I like pink.'], ['緑が好き！', 'I like green.']], react: 'That is a pretty color!' },
      { id: 'gq20', en: 'When is your birthday?', ja: '誕生日はいつですか？', keys: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'in ', 'on '], helpers: [['5月だよ', 'My birthday is in May.'], ['8月だよ', 'It is in August.']], react: 'I will remember that!' },
      { id: 'gq21', en: 'How do you go to school?', ja: 'どうやって学校へ行きますか？', keys: ['on foot', 'walk', 'by bus', 'by train', 'by bike', 'by bicycle', 'by car'], helpers: [['歩いて行くよ', 'I go to school on foot.'], ['バスで行くよ', 'I go to school by bus.']], react: 'Be careful on your way!' },
      { id: 'gq22', en: 'What time do you go to bed?', ja: '何時に寝ますか？', keys: ['at ', 'eight', 'nine', 'ten', 'eleven', '8', '9', '10', '11'], helpers: [['9時に寝るよ', 'I go to bed at nine.'], ['10時に寝るよ', 'I usually go to bed at ten.']], react: 'Good sleep is important!' },
      { id: 'gq23', en: 'Are you good at math?', ja: '算数（数学）は得意ですか？', keys: ['yes', 'no', 'am', "i'm", 'not'], helpers: [['はい、得意だよ！', 'Yes, I am.'], ['いいえ、あまり得意じゃないよ', "No, I'm not."]], react: 'Keep doing your best!' },
      { id: 'gq24', en: 'What season do you like?', ja: 'どの季節が好きですか？', keys: ['spring', 'summer', 'autumn', 'fall', 'winter'], helpers: [['春が好き！', 'I like spring.'], ['夏が好き！', 'I like summer.'], ['冬が好き！', 'I like winter.']], react: 'Every season in Japan is nice!' },
      { id: 'gq25', en: 'Do you like reading comic books?', ja: 'まんがを読むのは好きですか？', keys: ['yes', 'no', 'do', "don't", 'like'], helpers: [['はい、大好きだよ！', 'Yes, I do. I love comic books!'], ['いいえ、あまり読まないよ', "No, I don't."]], react: 'Reading is so fun!' },
      { id: 'gq26', en: 'What fruit do you like?', ja: 'どんな果物が好きですか？', keys: ['apple', 'orange', 'banana', 'strawberry', 'grape', 'peach', 'melon', 'like'], helpers: [['いちごが好き！', 'I like strawberries.'], ['りんごが好き！', 'I like apples.']], react: 'Sweet and delicious!' },
      { id: 'gq27', en: 'What do you want to do on Sunday?', ja: '日曜日に何をしたいですか？', keys: ['want to', 'play', 'go', 'visit', 'watch', 'read', 'sleep', 'eat'], helpers: [['公園へ行きたいな', 'I want to go to the park.'], ['サッカーがしたいな', 'I want to play soccer.']], react: 'Sounds like a fun Sunday!' },
      { id: 'gq28', en: 'Do you study English every day?', ja: '毎日英語を勉強しますか？', keys: ['yes', 'no', 'do', "don't", 'study', 'sometimes'], helpers: [['はい、毎日勉強してるよ！', 'Yes, I do!'], ['ときどき勉強するよ', 'I study English sometimes.']], react: 'Awesome! Keep it up!' },
      { id: 'gq29', en: 'Here you are!', ja: 'はい、どうぞ！', keys: ['thank', 'thanks'], helpers: [['ありがとう！', 'Thank you very much!'], ['ありがとう', 'Thank you!']], react: "You're welcome!" },
      { id: 'gq30', en: "Let's play soccer after school!", ja: '放課後にサッカーをしようよ！', keys: ['yes', 'sure', 'ok', 'good', 'great', 'sorry', 'sounds', "let's"], helpers: [['いいね！やろう！', 'Sounds good!'], ['もちろん！', 'Sure!'], ['ごめん、今日はダメなんだ', "Sorry, I can't today."]], react: 'See you after school!' }
    ];

    const G5_PALETTE_FRAMES = [
      { id: 'f1', label: 'I like ~.（〜が好き）', cat: 'food', build: (en, ja) => [`I like ${en}.`, `私は${ja}が好きです。`] },
      { id: 'f2', label: 'I play ~ after school.', cat: 'sports', build: (en, ja) => [`I play ${en} after school.`, `私は放課後に${ja}をします。`] },
      { id: 'f3', label: 'My favorite subject is ~.', cat: 'school', build: (en, ja) => [`My favorite subject is ${en}.`, `私の一番好きな教科は${ja}です。`] },
      { id: 'f4', label: 'I have a ~.（〜を持っている）', cat: 'nature', build: (en, ja) => [`I have a ${en}.`, `私は${ja}を飼っています。`] },
      { id: 'f5', label: 'I can ~ well.（〜が上手）', cat: 'verbs1', build: (en, ja) => [`I can ${en} well.`, `私は上手に${ja}ことができます。`] },
      { id: 'f6', label: 'I want to ~ on Sunday.', cat: 'verbs2', build: (en, ja) => [`I want to ${en} on Sunday.`, `私は日曜日に${ja}たいです。`] },
      { id: 'f7', label: 'There is a ~ near my house.', cat: 'places', build: (en, ja) => [`There is a ${en} near my house.`, `私の家の近くに${ja}があります。`] },
      { id: 'f8', label: 'Do you like ~?（質問しよう！）', cat: 'food', build: (en, ja) => [`Do you like ${en}?`, `あなたは${ja}が好きですか？`] },
      { id: 'f9', label: 'Can you ~?（質問しよう！）', cat: 'verbs1', build: (en, ja) => [`Can you ${en}?`, `あなたは${ja}ことができますか？`] }
    ];

    const G5_ROLEPLAY_SCENES = [
      {
        id: 'rp5_1', title: '👋 はじめまして！（自己紹介＋聞き返し）',
        desc: '新しい友だちと名前・好きなものを話して、「あなたは？」と聞き返そう！',
        turns: [
          { aiEn: "Hello! I'm Emma. What's your name?", aiJa: 'こんにちは！私はエマです。あなたの名前は？', mission: '🎯 あいさつして自分の名前を言おう！', keys: ['hello', 'hi', 'my name', 'i am', "i'm"], helpers: [['こんにちは！ケンだよ', "Hi! I'm Ken."], ['はじめまして！ユキです', 'Hello! My name is Yuki.']] },
          { aiEn: 'Nice to meet you! Where are you from?', aiJa: 'はじめまして！どこ出身ですか？', mission: '🎯 出身を答えて、「あなたは？(How about you?)」と聞き返そう！', keys: ['from', 'japan', 'tokyo', 'how about', 'where'], helpers: [['日本出身だよ。あなたは？', "I'm from Japan. How about you?"], ['東京出身だよ。エマは？', "I'm from Tokyo. How about you?"]] },
          { aiEn: "I'm from Canada! I like music and soccer. What do you like?", aiJa: '私はカナダ出身だよ！音楽とサッカーが好き。あなたは何が好き？', mission: '🎯 相づち（Nice! / Me too!）＋自分の好きなものを言おう！', keys: ['like', 'me too', 'nice', 'cool', 'love'], helpers: [['いいね！私もサッカーが好き！', 'Nice! I like soccer, too!'], ['私は音楽が好きだよ', 'I like music very much!']] },
          { aiEn: 'Awesome! Can we be good friends?', aiJa: 'すごいね！仲良しになれるかな？', mission: '🎯 元気よく「もちろん！(Sure! / Yes!)」と返そう！', keys: ['yes', 'sure', 'of course', 'ok', 'great', 'friend'], helpers: [['もちろん！よろしくね！', 'Yes, sure! Nice to meet you!'], ['やった！友だちになろう！', "Sure! Let's be friends!"]] }
        ]
      },
      {
        id: 'rp5_2', title: '⚽ 放課後のあそび（誘い＋相づち）',
        desc: '放課後の予定を話して、Let\'s で遊びに誘ってみよう！',
        turns: [
          { aiEn: 'Hi! Are you free after school today?', aiJa: 'やあ！今日、放課後はひま？', mission: '🎯 「うん、ひまだよ！(Yes, I am.)」と答えよう！', keys: ['yes', 'free', 'i am', 'sure', 'ok'], helpers: [['うん、ひまだよ！', 'Yes, I am!'], ['うん、大丈夫だよ', 'Yes, I am free.']] },
          { aiEn: 'Great! Can you play tennis or basketball?', aiJa: 'よかった！テニスかバスケはできる？', mission: '🎯 できるスポーツを答えて、相手にも質問しよう！', keys: ['can', 'yes', 'tennis', 'basketball', 'soccer', 'play'], helpers: [['テニスができるよ！あなたは？', 'Yes, I can play tennis. How about you?'], ['バスケが好きだよ！', 'I can play basketball!']] },
          { aiEn: 'I can play tennis too! Do you have a racket?', aiJa: '私もテニスできるよ！ラケット持ってる？', mission: '🎯 持っているか答えて、「一緒にやろう！(Let\'s play!)」と誘おう！', keys: ['yes', 'no', 'have', "let's", 'play', 'let us'], helpers: [['うん！一緒にテニスしよう！', "Yes, I do! Let's play tennis!"], ['公園で遊ぼうよ！', "Yes! Let's go to the park!"]] },
          { aiEn: 'Sounds good! What time shall we meet at the park?', aiJa: 'いいね！何時に公園で会おうか？', mission: '🎯 時刻（at four など）と「またあとで！(See you!)」を言おう！', keys: ['at ', 'three', 'four', 'five', '3', '4', '5', 'see you'], helpers: [['4時に会おう！またね！', 'At four! See you later!'], ['3時30分にね！', 'At three thirty! See you!']] }
        ]
      },
      {
        id: 'rp5_3', title: '🍔 カフェ・お店で注文（買い物会話）',
        desc: '欲しいものを注文して、値段を聞いて（How much?）、ありがとうを言おう！',
        turns: [
          { aiEn: 'Welcome to Sakura Cafe! May I help you?', aiJa: 'さくらカフェへようこそ！ご注文はいかがですか？', mission: '🎯 欲しい食べ物や飲み物を注文しよう（~ please / I want ~）！', keys: ['please', 'want', 'juice', 'cake', 'sandwich', 'tea', 'ice cream', 'water', 'burger'], helpers: [['オレンジジュースをください', 'Orange juice, please.'], ['サンドイッチと紅茶をください', 'A sandwich and tea, please.']] },
          { aiEn: 'Sure! Anything else? We have nice chocolate cake today.', aiJa: 'かしこまりました！ほかにいかがですか？今日はおいしいチョコケーキがありますよ。', mission: '🎯 もう1つ頼むか「これで大丈夫(No, thank you.)」と答えよう！', keys: ['yes', 'no', 'cake', 'please', 'thank', 'that'], helpers: [['チョコケーキもください！', 'Yes, chocolate cake, please!'], ['いいえ、それで大丈夫です', 'No, thank you.']] },
          { aiEn: 'Okay! Here is your order.', aiJa: 'はい、ご注文の品です。', mission: '🎯 「いくらですか？(How much is it?)」と値段を聞いてみよう！', keys: ['how much', 'yen', 'price', 'money'], helpers: [['いくらですか？', 'How much is it?'], ['全部でいくらですか？', 'How much is this?']] },
          { aiEn: 'It is 500 yen. Here you are! Thank you!', aiJa: '500円です。はいどうぞ！ありがとうございます！', mission: '🎯 「ありがとう！(Thank you!)」と笑顔で返そう！', keys: ['thank', 'thanks', 'see you', 'bye'], helpers: [['ありがとうございます！', 'Thank you very much!'], ['ありがとう！またね！', 'Thank you! Goodbye!']] }
        ]
      },
      {
        id: 'rp5_4', title: '🗺 まちの道案内（Excuse me / Where is ~?）',
        desc: '困っている旅行者に、公園や図書館への道を5級の英語で教えてあげよう！',
        turns: [
          { aiEn: 'Excuse me! Can you help me?', aiJa: 'すみません！手伝ってもらえますか？', mission: '🎯 「もちろん！(Sure! / Yes, I can.)」と優しく返そう！', keys: ['yes', 'sure', 'ok', 'of course', 'help'], helpers: [['もちろんです！', 'Yes, sure!'], ['はい、いいですよ！', 'Sure! I can help you.']] },
          { aiEn: 'Thank you! Where is the Midori Library?', aiJa: 'ありがとう！みどり図書館はどこですか？', mission: '🎯 「まっすぐ行って左に曲がって(Go straight / Turn left)」と教えよう！', keys: ['straight', 'left', 'right', 'near', 'station', 'park', 'turn', 'go'], helpers: [['まっすぐ行って左に曲がってね', 'Go straight and turn left.'], ['駅の近くにあるよ', 'It is near the station.']] },
          { aiEn: 'I see! Is it near the big park?', aiJa: 'なるほど！大きな公園の近くですか？', mission: '🎯 「はい、公園のとなりです(Yes, it is next to the park.)」と答えよう！', keys: ['yes', 'next to', 'near', 'park', 'right'], helpers: [['はい、公園のとなりだよ！', 'Yes, it is next to the park.'], ['うん、すぐ近くだよ！', 'Yes, it is very near.']] },
          { aiEn: 'Thank you so much! You are very kind!', aiJa: '本当にありがとう！とても親切だね！', mission: '🎯 「どういたしまして！(You\'re welcome!)」と返そう！', keys: ['welcome', 'no problem', 'bye', 'see you'], helpers: [['どういたしまして！', "You're welcome!"], ['どういたしまして！気をつけてね', "You're welcome! Have a nice day!"]] }
        ]
      },
      {
        id: 'rp5_5', title: '🐶 家族とペットの話（How about you?）',
        desc: '家族の人数やペットの話をして、相手にも質問してみよう！',
        turns: [
          { aiEn: 'Do you have any brothers or sisters?', aiJa: '兄弟や姉妹はいますか？', mission: '🎯 兄弟姉妹がいるか答えて、「あなたは？」と聞き返そう！', keys: ['yes', 'no', 'brother', 'sister', 'have', "don't", 'how about'], helpers: [['姉が1人いるよ。あなたは？', 'Yes, I have one sister. How about you?'], ['いないよ。あなたは？', "No, I don't. How about you?"]] },
          { aiEn: 'I have one little brother. Do you have a pet at home?', aiJa: '私には弟が1人いるよ。おうちにペットはいる？', mission: '🎯 ペットがいるか（または好きな動物）を答えよう！', keys: ['yes', 'no', 'dog', 'cat', 'rabbit', 'bird', 'fish', 'like', 'have', "don't"], helpers: [['白い犬を飼ってるよ！', 'Yes! I have a white dog.'], ['いないけど猫が好きだよ', "No, I don't, but I like cats."]] },
          { aiEn: 'Really? That is so cute! What animal do you like best?', aiJa: 'ほんと？かわいいね！どの動物が一番好き？', mission: '🎯 一番好きな動物を言って、相手にも「Do you like ~?」と聞いてみよう！', keys: ['like', 'dog', 'cat', 'panda', 'rabbit', 'dolphin', 'do you'], helpers: [['パンダが好き！あなたは好き？', 'I like pandas! Do you like pandas?'], ['犬が一番好きだよ！', 'I like dogs best!']] },
          { aiEn: "Yes, I love them! Let's go to the zoo together someday!", aiJa: 'うん、大好き！今度一緒に動物園へ行こうよ！', mission: '🎯 「いいね！行こう！(Sounds good! / Great!)」と返そう！', keys: ['yes', 'good', 'great', 'sure', 'fun', 'sounds', "let's"], helpers: [['いいね！ぜひ行こう！', 'Sounds good! Let us go!'], ['やった！楽しみ！', 'Great! That sounds fun!']] }
        ]
      },
      {
        id: 'rp5_6', title: '🌤 週末の予定と天気（want to / Sounds good!）',
        desc: '週末の天気ややりたいことを英語で楽しく相談しよう！',
        turns: [
          { aiEn: 'Hi! How is the weather this Sunday?', aiJa: 'こんにちは！今度の日曜日の天気はどうかな？', mission: '🎯 天気を伝えてみよう（It is sunny / rainy など）！', keys: ['sunny', 'cloudy', 'rainy', 'warm', 'cool', 'hot', 'cold', 'fine'], helpers: [['晴れだよ！', "It's sunny!"], ['あたたかくて晴れだよ', "It's sunny and warm!"]] },
          { aiEn: 'Nice! What do you want to do on Sunday?', aiJa: 'いいね！日曜日に何をしたい？', mission: '🎯 `I want to ~.` でやりたいことを言おう！', keys: ['want to', 'go', 'play', 'eat', 'visit', 'watch', 'read'], helpers: [['公園でピクニックしたいな', 'I want to have a picnic in the park.'], ['友だちと遊びたいな', 'I want to play with my friends.']] },
          { aiEn: 'Sounds fun! Who do you want to go with?', aiJa: '楽しそうだね！だれと行きたい？', mission: '🎯 `with my family / friends` で答えて、相手も誘ってみよう！', keys: ['family', 'friend', 'mother', 'father', 'brother', 'sister', 'you', 'together'], helpers: [['家族と行くよ！', 'With my family!'], ['友だちと行くよ！一緒にどう？', 'With my friends! Come with us!']] },
          { aiEn: 'Sure! Have a great weekend!', aiJa: 'ありがとう！すてきな週末をね！', mission: '🎯 「ありがとう！あなたもね！(Thank you! You too!)」と返そう！', keys: ['thank', 'you too', 'bye', 'see you'], helpers: [['ありがとう！あなたもね！', 'Thank you! You too!'], ['また月曜日にね！', 'Thanks! See you on Monday!']] }
        ]
      }
    ];

    const EIKEN4_FULL_VOCAB = [{"cat": "g4_actions", "name": "🏃 基本動作・動詞①（過去・未来）（33語）", "items": [["arrive", "到着する"], ["believe", "信じる"], ["borrow", "借りる"], ["build", "建てる"], ["carry", "運ぶ"], ["catch", "捕まえる"], ["choose", "選ぶ"], ["climb", "登る"], ["collect", "集める"], ["continue", "続ける"], ["decide", "決める"], ["enter", "入る"], ["explain", "説明する"], ["forget", "忘れる"], ["grow", "育つ・育てる"], ["happen", "起こる"], ["hold", "持つ・開く"], ["invite", "招待する"], ["join", "参加する"], ["leave", "出発する・残す"], ["lend", "貸す"], ["lose", "失う・負ける"], ["mean", "意味する"], ["move", "動く・引っ越す"], ["pass", "通る・合格する"], ["plan", "計画する"], ["prepare", "準備する"], ["promise", "約束する"], ["reach", "着く・届く"], ["receive", "受け取る"], ["remember", "覚えている"], ["return", "戻る・返す"], ["save", "救う・貯める"]]}, {"cat": "g4_actions2", "name": "⚡ 基本動作・動詞②（生活・表現）（23語）", "items": [["send", "送る"], ["share", "共有する"], ["shine", "輝く"], ["shout", "叫ぶ"], ["show", "見せる"], ["spend", "費やす・過ごす"], ["throw", "投げる"], ["touch", "触る"], ["travel", "旅行する"], ["understand", "理解する"], ["wake", "目を覚ます"], ["wear", "着ている"], ["win", "勝つ"], ["worry", "心配する"], ["agree", "賛成する"], ["bake", "焼く"], ["break", "壊す"], ["change", "変える"], ["check", "確認する"], ["cover", "覆う"], ["cross", "横切る"], ["cut", "切る"], ["drop", "落とす"]]}, {"cat": "g4_adj", "name": "✨ 状態・感情・形容詞（25語）", "items": [["afraid", "恐れて"], ["alone", "ひとりで"], ["asleep", "眠って"], ["awake", "起きて"], ["careful", "注意深い"], ["cheap", "安い"], ["clear", "はっきりした"], ["clever", "賢い"], ["comfortable", "快適な"], ["common", "共通の・普通の"], ["crowded", "混雑した"], ["dangerous", "危険な"], ["dark", "暗い"], ["deep", "深い"], ["different", "異なる"], ["dry", "乾いた"], ["empty", "空の"], ["excited", "わくわくした"], ["expensive", "高価な"], ["foreign", "外国の"], ["friendly", "親切な"], ["healthy", "健康な"], ["heavy", "重い"], ["important", "重要な"], ["interested", "興味がある"]]}, {"cat": "g4_adj2", "name": "🌈 形容詞・副詞（比較・頻度）（31語）", "items": [["lazy", "怠惰な"], ["light", "軽い・明るい"], ["lonely", "寂しい"], ["loud", "音が大きい"], ["lucky", "幸運な"], ["modern", "現代の"], ["narrow", "狭い"], ["natural", "自然の"], ["necessary", "必要な"], ["polite", "礼儀正しい"], ["poor", "貧しい"], ["popular", "人気のある"], ["possible", "可能な"], ["proud", "誇りに思う"], ["ready", "準備ができた"], ["rich", "裕福な"], ["safe", "安全な"], ["same", "同じ"], ["scared", "怖がって"], ["serious", "真剣な"], ["sharp", "鋭い"], ["sick", "病気の"], ["silent", "静かな"], ["simple", "簡単な"], ["smart", "頭が良い"], ["soft", "柔らかい"], ["special", "特別な"], ["strange", "奇妙な"], ["surprised", "驚いた"], ["terrible", "ひどい"], ["useful", "役に立つ"]]}, {"cat": "g4_places", "name": "🏙️ 街・施設・旅行（17語）", "items": [["church", "教会"], ["countryside", "田舎"], ["department store", "デパート"], ["factory", "工場"], ["farm", "農場"], ["field", "野原・競技場"], ["gate", "門"], ["hall", "広間・ホール"], ["harbor", "港"], ["hill", "丘"], ["hometown", "故郷"], ["market", "市場"], ["neighborhood", "近所"], ["office", "事務所"], ["palace", "宮殿"], ["pond", "池"], ["theater", "劇場"]]}, {"cat": "g4_school", "name": "🏫 学校・学習・部活（24語）", "items": [["coach", "コーチ"], ["concert", "コンサート"], ["contest", "コンテスト"], ["culture", "文化"], ["example", "例"], ["exercise", "運動・練習"], ["geography", "地理"], ["grade", "学年・成績"], ["grammar", "文法"], ["group", "グループ"], ["information", "情報"], ["instrument", "楽器"], ["language", "言語"], ["magazine", "雑誌"], ["meaning", "意味"], ["member", "メンバー"], ["mistake", "間違い"], ["newspaper", "新聞"], ["page", "ページ"], ["painting", "絵"], ["prize", "賞"], ["project", "プロジェクト"], ["report", "レポート"], ["rule", "規則"]]}, {"cat": "g4_life", "name": "🏡 日常生活・持ち物・食（24語）", "items": [["address", "住所"], ["advice", "助言"], ["blanket", "毛布"], ["bottle", "びん・ボトル"], ["bowl", "ボウル・椀"], ["candle", "ろうそく"], ["carpet", "じゅうたん"], ["coin", "硬貨"], ["curtain", "カーテン"], ["diary", "日記"], ["dish", "皿・料理"], ["dollar", "ドル"], ["envelope", "封筒"], ["furniture", "家具"], ["glove", "手袋"], ["meal", "食事"], ["medicine", "薬"], ["menu", "メニュー"], ["mirror", "鏡"], ["pillow", "枕"], ["pocket", "ポケット"], ["postcard", "はがき"], ["price", "価格"], ["receipt", "レシート"]]}, {"cat": "g4_nature", "name": "🌍 自然・天気・宇宙・時間（26語）", "items": [["air", "空気"], ["branch", "枝"], ["climate", "気候"], ["coast", "海岸"], ["desert", "砂漠"], ["earth", "地球"], ["earthquake", "地震"], ["east", "東"], ["energy", "エネルギー"], ["environment", "環境"], ["fire", "火"], ["fog", "霧"], ["future", "未来"], ["ground", "地面"], ["heat", "熱"], ["ice", "氷"], ["leaf", "葉"], ["lightning", "稲妻"], ["north", "北"], ["past", "過去"], ["planet", "惑星"], ["plant", "植物"], ["shadow", "影"], ["south", "南"], ["storm", "嵐"], ["west", "西"]]}, {"cat": "g4_people", "name": "👥 人・職業・社会（36語）", "items": [["actor", "俳優"], ["artist", "芸術家"], ["athlete", "運動選手"], ["author", "著者"], ["captain", "船長・キャプテン"], ["clerk", "店員"], ["customer", "客"], ["dentist", "歯医者"], ["engineer", "技術者"], ["foreigner", "外国人"], ["guest", "客・ゲスト"], ["guide", "ガイド"], ["hero", "英雄"], ["host", "ホスト"], ["inventor", "発明家"], ["journalist", "記者"], ["king", "王"], ["leader", "リーダー"], ["manager", "マネージャー"], ["musician", "音楽家"], ["officer", "役人・警官"], ["owner", "所有者"], ["painter", "画家"], ["passenger", "乗客"], ["pilot", "パイロット"], ["president", "大統領・社長"], ["princess", "王女"], ["queen", "女王"], ["reporter", "レポーター"], ["scientist", "科学者"], ["soldier", "兵士"], ["stranger", "見知らぬ人"], ["tourist", "観光客"], ["visitor", "訪問者"], ["volunteer", "ボランティア"], ["writer", "作家"]]}, {"cat": "g4_adv_conj", "name": "🔗 接続詞・前置詞・重要表現（31語）", "items": [["across", "〜を横切って"], ["after", "〜の後で"], ["against", "〜に反対して"], ["ago", "〜前に"], ["almost", "ほとんど"], ["along", "〜に沿って"], ["already", "すでに"], ["although", "〜だけれども"], ["among", "〜の間で"], ["around", "〜の周りに"], ["because", "なぜなら"], ["before", "〜の前に"], ["behind", "〜の後ろに"], ["below", "〜の下に"], ["beside", "〜のそばに"], ["between", "〜の間に"], ["during", "〜の間"], ["easily", "簡単に"], ["especially", "特に"], ["ever", "今までに"], ["finally", "ついに"], ["however", "しかしながら"], ["instead", "代わりに"], ["maybe", "たぶん"], ["nearly", "ほとんど"], ["outside", "外に"], ["perhaps", "おそらく"], ["probably", "たぶん"], ["quickly", "素早く"], ["recently", "最近"], ["suddenly", "突然"]]}];

    const EIKEN3_FULL_VOCAB = [{"cat": "g3_verbs1", "name": "🚀 3級重要動詞①（思考・伝達・変化）（36語）", "items": [["accept", "受け入れる"], ["achieve", "達成する"], ["admire", "感心する"], ["admit", "認める"], ["advise", "助言する"], ["allow", "許可する"], ["announce", "発表する"], ["appear", "現れる"], ["appreciate", "感謝する"], ["argue", "議論する"], ["arrange", "手配する"], ["attend", "出席する"], ["avoid", "避ける"], ["behave", "振る舞う"], ["belong", "属する"], ["celebrate", "祝う"], ["challenge", "挑戦する"], ["compare", "比較する"], ["complain", "不平を言う"], ["complete", "完成させる"], ["connect", "つなぐ"], ["consider", "よく考える"], ["contain", "含む"], ["control", "管理する"], ["create", "創造する"], ["damage", "傷つける"], ["deliver", "配達する"], ["depend", "頼る・次第だ"], ["describe", "描写する"], ["design", "設計する"], ["destroy", "破壊する"], ["develop", "発展させる"], ["disappear", "消える"], ["discover", "発見する"], ["discuss", "話し合う"], ["encourage", "励ます"]]}, {"cat": "g3_verbs2", "name": "⚙️ 3級重要動詞②（社会・科学・行動）（36語）", "items": [["escape", "逃げる"], ["examine", "調査する"], ["exchange", "交換する"], ["exist", "存在する"], ["expect", "期待する"], ["experience", "経験する"], ["express", "表現する"], ["fail", "失敗する"], ["fix", "修理する"], ["follow", "従う・ついて行く"], ["force", "強制する"], ["form", "形成する"], ["gain", "得る"], ["gather", "集める"], ["guess", "推測する"], ["handle", "扱う"], ["hide", "隠す"], ["imagine", "想像する"], ["improve", "改善する"], ["include", "含む"], ["increase", "増える・増やす"], ["influence", "影響を与える"], ["inform", "知らせる"], ["injure", "傷つける"], ["insist", "主張する"], ["introduce", "紹介する"], ["invent", "発明する"], ["last", "続く"], ["lead", "導く"], ["manage", "管理する・なんとかする"], ["marry", "結婚する"], ["measure", "測る"], ["mention", "言及する"], ["mind", "気にする"], ["notice", "気づく"], ["offer", "申し出る"]]}, {"cat": "g3_verbs3", "name": "🌟 3級重要動詞③（受動態・完了形頻出）（36語）", "items": [["order", "注文する・命じる"], ["organize", "組織する"], ["perform", "演じる・行う"], ["persuade", "説得する"], ["pick", "摘む・選ぶ"], ["point", "指さす"], ["pollute", "汚染する"], ["pour", "注ぐ"], ["prefer", "より好む"], ["prevent", "防ぐ"], ["produce", "生産する"], ["protect", "保護する"], ["prove", "証明する"], ["provide", "提供する"], ["publish", "出版する"], ["pull", "引く"], ["push", "押す"], ["raise", "上げる・育てる"], ["realize", "気づく・実現する"], ["recognize", "認識する"], ["recommend", "勧める"], ["recycle", "リサイクルする"], ["reduce", "減らす"], ["refuse", "断る"], ["regret", "後悔する"], ["relax", "くつろぐ"], ["remain", "残る・〜のままだ"], ["remind", "思い出させる"], ["remove", "取り除く"], ["repair", "修理する"], ["repeat", "繰り返す"], ["replace", "取り替える"], ["reply", "返事する"], ["require", "必要とする"], ["respect", "尊敬する"], ["solve", "解決する"]]}, {"cat": "g3_adj", "name": "💎 3級重要形容詞（意見・英作文頻出）（36語）", "items": [["able", "できる"], ["active", "活発な"], ["actual", "実際の"], ["amazing", "驚くべき"], ["ancient", "古代の"], ["anxious", "心配して"], ["available", "利用可能な"], ["average", "平均の"], ["awful", "ひどい"], ["basic", "基本的な"], ["blind", "目の見えない"], ["brave", "勇敢な"], ["brief", "簡潔な"], ["bright", "明るい・賢い"], ["broad", "広い"], ["calm", "落ち着いた"], ["central", "中心の"], ["certain", "確かな"], ["cheerful", "陽気な"], ["classic", "古典的な"], ["confident", "自信がある"], ["convenient", "便利な"], ["correct", "正しい"], ["creative", "創造的な"], ["cruel", "残酷な"], ["curious", "好奇心が強い"], ["daily", "毎日の"], ["dead", "死んだ"], ["deaf", "耳が聞こえない"], ["direct", "直接の"], ["dirty", "汚い"], ["disappointed", "がっかりした"], ["domestic", "国内の"], ["double", "2倍の"], ["due", "予定の"], ["eager", "熱心な"]]}, {"cat": "g3_adj2", "name": "🔥 3級重要形容詞②（長文・面接頻出）（36語）", "items": [["educational", "教育的な"], ["effective", "効果的な"], ["elderly", "年配の"], ["electric", "電気の"], ["electronic", "電子の"], ["enormous", "莫大な"], ["entire", "全体の"], ["equal", "等しい"], ["essential", "不可欠な"], ["exact", "正確な"], ["excellent", "素晴らしい"], ["extra", "余分な"], ["fair", "公平な"], ["familiar", "親しみのある"], ["fantastic", "素晴らしい"], ["female", "女性の"], ["final", "最後の"], ["flat", "平らな"], ["fluent", "流暢な"], ["formal", "正式な"], ["former", "前の"], ["fresh", "新鮮な"], ["frightened", "おびえた"], ["general", "一般的な"], ["generous", "気前のよい"], ["gentle", "優しい"], ["global", "地球規模の"], ["grateful", "感謝して"], ["guilty", "有罪の"], ["harmful", "有害な"], ["helpful", "役に立つ"], ["honest", "正直な"], ["huge", "巨大な"], ["humorous", "ユーモアのある"], ["ideal", "理想的な"], ["illegal", "違法の"]]}, {"cat": "g3_society", "name": "🏛️ 社会・文化・国際・歴史（36語）", "items": [["ability", "能力"], ["accident", "事故"], ["activity", "活動"], ["advantage", "利点"], ["advertisement", "広告"], ["agreement", "合意"], ["aid", "援助"], ["ambition", "野心・大望"], ["amount", "量"], ["ancestor", "祖先"], ["anniversary", "記念日"], ["area", "地域"], ["army", "軍隊"], ["article", "記事"], ["audience", "観客"], ["background", "背景"], ["balance", "バランス"], ["behavior", "振る舞い"], ["benefit", "利益"], ["bill", "請求書・紙幣"], ["border", "国境"], ["business", "ビジネス"], ["campaign", "運動・キャンペーン"], ["capital", "首都"], ["career", "経歴"], ["case", "場合・事件"], ["cause", "原因"], ["century", "世紀"], ["ceremony", "式典"], ["chance", "機会"], ["character", "性格・登場人物"], ["charity", "慈善"], ["choice", "選択"], ["citizen", "市民"], ["city hall", "市役所"], ["collection", "コレクション"]]}, {"cat": "g3_science", "name": "🔬 科学・環境・テクノロジー（35語）", "items": [["access", "アクセス"], ["atmosphere", "大気・雰囲気"], ["battery", "電池"], ["biology", "生物学"], ["carbon", "炭素"], ["cell", "細胞・電池"], ["chemical", "化学の・化学物質"], ["code", "コード・暗号"], ["communication", "コミュニケーション"], ["condition", "状態・条件"], ["data", "データ"], ["device", "装置"], ["digital", "デジタルの"], ["discovery", "発見"], ["disease", "病気"], ["distance", "距離"], ["dust", "ほこり"], ["ecology", "生態学"], ["economy", "経済"], ["effect", "効果・影響"], ["electricity", "電気"], ["element", "要素"], ["emission", "排出"], ["engine", "エンジン"], ["equipment", "設備"], ["experiment", "実験"], ["expert", "専門家"], ["fact", "事実"], ["feature", "特徴"], ["fuel", "燃料"], ["function", "機能"], ["garbage", "ゴミ"], ["gas", "気体・ガス"], ["generation", "世代"], ["gravity", "重力"]]}, {"cat": "g3_health_daily", "name": "🏥 健康・生活・感情・表現（35語）", "items": [["ache", "痛み"], ["adult", "大人"], ["affair", "出来事・用事"], ["age", "年齢・時代"], ["aim", "目的"], ["anger", "怒り"], ["apology", "謝罪"], ["appetite", "食欲"], ["appointment", "予約"], ["attitude", "態度"], ["award", "賞"], ["beauty", "美しさ"], ["belief", "信念"], ["birth", "誕生"], ["blood", "血"], ["brain", "脳"], ["breath", "息"], ["budget", "予算"], ["cancer", "がん"], ["care", "世話・注意"], ["checkup", "健康診断"], ["childhood", "子ども時代"], ["climate change", "気候変動"], ["comfort", "快適さ"], ["comment", "コメント"], ["community", "地域社会"], ["company", "会社・仲間"], ["competition", "競争"], ["complaint", "苦情"], ["concern", "関心・心配"], ["conclusion", "結論"], ["confidence", "自信"], ["connection", "つながり"], ["contact", "連絡"], ["courage", "勇気"]]}, {"cat": "g3_travel_work", "name": "✈️ 旅行・仕事・メディア（36語）", "items": [["accommodation", "宿泊施設"], ["account", "口座・説明"], ["admission", "入場・入学"], ["agency", "代理店"], ["airline", "航空会社"], ["aisle", "通路"], ["announcement", "案内・発表"], ["application", "申し込み"], ["arrival", "到着"], ["assistant", "助手"], ["baggage", "手荷物"], ["boarding", "搭乗"], ["brochure", "パンフレット"], ["cabin", "客室"], ["cancel", "キャンセルする"], ["cash", "現金"], ["channel", "チャンネル"], ["check-in", "チェックイン"], ["colleague", "同僚"], ["commercial", "CM・商業の"], ["commute", "通勤する"], ["conference", "会議"], ["confirm", "確認する"], ["contract", "契約"], ["credit card", "クレジットカード"], ["crew", "乗組員"], ["currency", "通貨"], ["customs", "税関・習慣"], ["deadline", "締切"], ["delay", "遅れ"], ["departure", "出発"], ["destination", "目的地"], ["discount", "割引"], ["document", "書類"], ["duty", "義務・関税"], ["edition", "版"]]}, {"cat": "g3_idioms_adv", "name": "⚡ 3級頻出副詞・熟語表現（36語）", "items": [["actually", "実は"], ["altogether", "完全に"], ["anyway", "とにかく"], ["approximately", "おおよそ"], ["as a result", "その結果"], ["at least", "少なくとも"], ["at once", "すぐに"], ["automatically", "自動的に"], ["barely", "かろうじて"], ["basically", "基本的に"], ["by accident", "偶然に"], ["by oneself", "ひとりで"], ["certainly", "確かに"], ["clearly", "明らかに"], ["completely", "完全に"], ["constantly", "絶えず"], ["definitely", "絶対に"], ["directly", "直接に"], ["effectively", "効果的に"], ["elsewhere", "他の場所で"], ["eventually", "最終的に"], ["exactly", "正確に"], ["extremely", "極めて"], ["fairly", "かなり"], ["fortunately", "幸運にも"], ["frequently", "頻繁に"], ["generally", "一般的に"], ["gradually", "徐々に"], ["hardly", "ほとんど〜ない"], ["immediately", "直ちに"], ["in addition", "さらに"], ["in fact", "実は"], ["in general", "一般に"], ["instead of", "〜の代わりに"], ["look forward to", "〜を楽しみにする"], ["take care of", "〜の世話をする"]]}];

    const P24_EXTRA_IRREG = [["bring", "brought", "brought", "持ってくる"], ["build", "built", "built", "建てる"], ["catch", "caught", "caught", "捕まえる"], ["choose", "chose", "chosen", "選ぶ"], ["cut", "cut", "cut", "切る"], ["draw", "drew", "drawn", "描く"], ["drink", "drank", "drunk", "飲む"], ["drive", "drove", "driven", "運転する"], ["fall", "fell", "fallen", "落ちる"], ["feel", "felt", "felt", "感じる"], ["fly", "flew", "flown", "飛ぶ"], ["forget", "forgot", "forgotten", "忘れる"], ["get", "got", "gotten / got", "手に入れる"], ["grow", "grew", "grown", "育つ・育てる"], ["hear", "heard", "heard", "聞く"], ["hold", "held", "held", "持つ・開く"], ["keep", "kept", "kept", "保つ"], ["meet", "met", "met", "会う"], ["pay", "paid", "paid", "支払う"], ["put", "put", "put", "置く"], ["ride", "rode", "ridden", "乗る"], ["run", "ran", "run", "走る"], ["say", "said", "said", "言う"], ["sell", "sold", "sold", "売る"], ["send", "sent", "sent", "送る"], ["sing", "sang", "sung", "歌う"], ["sit", "sat", "sat", "座る"], ["sleep", "slept", "slept", "眠る"], ["spend", "spent", "spent", "過ごす・費やす"], ["swim", "swam", "swum", "泳ぐ"]];

    const P30_OPT_DICT = {
      'are':'be動詞（複数・youの現在形）','does':'一般動詞の助動詞（三人称単数現在）','did':'一般動詞の過去助動詞',
      'am':'be動詞（Iの現在形）','is':'be動詞（単数の現在形）','was':'be動詞（単数の過去形）','were':'be動詞（複数の過去形）',
      'be':'be動詞の原形','being':'be動詞の-ing形','been':'be動詞の過去分詞','has':'haveの三単現','having':'haveの-ing形',
      'will':'未来の助動詞','will be':'〜になるだろう（未来）','must':'〜しなければならない','should':'〜すべきだ','can':'〜できる',
      'good morning.':'おはよう','good night.':'おやすみ','i am fine.':'元気です','me too.':'私もです',
      'no, i did not.':'いいえ、しませんでした','yes, i did.':'はい、しました','yes, i do.':'はい、します',
      'see you later.':'また後でね','see you.':'またね','you are welcome.':'どういたしまして',"you're welcome.":'どういたしまして',
      'yes, please':'はい、お願いします','yes, please.':'はい、お願いします','no, thank you':'いいえ、結構です',
      'that is too bad':'それは残念ですね','i am sorry.':'ごめんなさい','congratulations!':'おめでとう！','cheer up!':'元気を出して！','good idea!':'いい考えだね！',
      'if':'もし〜なら','so':'だから・とても','such':'そのような','just':'ちょうど・ただ','of':'〜の','a':'ひとつの（不定冠詞）','an':'ひとつの（母音前）',
      'a book':'1冊の本','the book':'その本','best':'最も良い','most':'最も','many':'たくさんの（数えられる）','much':'たくさんの（数えられない）','lots':'たくさん（ofが必要）',
      'how many':'いくつ（数）','how old':'何歳','how long':'どのくらいの長さ・時間','what time':'何時','what time does':'疑問文の語順（間接疑問文では不可）',
      'does what time':'語順が不自然','is what time':'語順が不自然','when did':'疑問文の語順','where did':'疑問文の語順','did when':'語順が不自然',
      'faster':'より速い','fastest':'最も速い','more fast':'誤用（正しくは faster）','higher':'より高い','most high':'誤用（正しくは highest）',
      'larger':'より大きい','most large':'誤用（正しくは largest）','more tall':'誤用（正しくは taller）','tallest':'最も背が高い',
      'flew':'飛んだ（過去形）','flies':'飛ぶ（三単現）','flying':'飛んでいる','goes':'行く（三単現）','going':'行っている','gone':'行ってしまった（過去分詞）','went':'行った（過去形）',
      'building':'建てている・建物','builds':'建てる（三単現）','built':'建てた・建てられた','buying':'買っている','buys':'買う（三単現）',
      'cleaned':'掃除した','to clean':'掃除すること','opening':'開いている','opens':'開く（三単現）','to open':'開くこと',
      'painted':'描いた','to paint':'描くこと','playing':'遊んでいる・弾いている','to play':'遊ぶこと','reads':'読む（三単現）','to reading':'誤用（toの後ろは原形）',
      'runs':'走る（三単現）','to run':'走ること','sleeps':'眠る（三単現）','slept':'眠った','studied':'勉強した','studies':'勉強する（三単現）','studying':'勉強している',
      'teaches':'教える（三単現）','teaching':'教えている','writes':'書く（三単現）','writing':'書いている','wrote':'書いた（過去形）','written':'書かれた（過去分詞）',
      'happily':'幸せに（副詞）','happiness':'幸せ（名詞）','to happy':'誤用（形容詞の前にtoは不可）','interest':'興味（名詞/動詞）','to interest':'興味を引くこと',
      'has to':'〜しなければならない','give up':'あきらめる','stand up':'立ち上がる','to do':'すること','to go':'行くこと','to be':'〜になること',
      'my':'私の（後ろに名詞が必要）','me':'私を・私に（目的格）','mine':'私のもの（所有代名詞）','i':'私は（主格）',
      'borrow':'借りる','lend':'貸す','buy':'買う','sell':'売る','at':'点・時刻','in':'中・月/年','on':'上・曜日/日付','by':'〜によって・そばに','for':'〜のために','to':'〜へ','up':'上へ','after':'〜の後に',
      'among':'（3つ以上の）間に','between':'（2つの）間に','under':'〜の下に','through':'〜を通って',
      'move':'動かす・感動させる','moved':'感動した（人が主語）','moving':'感動させる（モノが主語）','moves':'動かす（三単現）',
      'yet':'もう・まだ（疑問/否定）','already':'すでに（肯定）','never':'一度も〜ない','ever':'今までに',
      'several':'いくつかの','little':'ほとんどない（不可算）','every':'すべての（単数扱い）','too':'〜すぎる','very':'とても',
      'drank':'飲んだ','drinking':'飲んでいる','drinks':'飲む（三単現）','ate':'食べた','eating':'食べている','to eat':'食べること',
      'used':'使った','using':'使っている','to use':'使うこと','lives':'住む（三単現）','lived':'住んだ','living':'住んでいる',
      'make':'作る','take':'取る・世話をする','get':'得る','do':'する'
    };

    const P46_G4_EXTRA = [{"cat": "g4_daily_life2", "name": "🏠 日常・生活・暮らし（4級必須）（106語）", "items": [["alarm", "目覚まし時計・警報"], ["album", "アルバム"], ["allowance", "お小遣い"], ["apartment", "アパート"], ["apron", "エプロン"], ["backpack", "リュックサック"], ["balcony", "ベランダ"], ["bandage", "包帯・絆創膏"], ["barber", "理容室"], ["basement", "地下室"], ["basket", "かご"], ["bracelet", "ブレスレット"], ["broom", "ほうき"], ["bucket", "バケツ"], ["button", "ボタン"], ["cabinet", "戸棚"], ["cafeteria", "カフェテリア"], ["ceiling", "天井"], ["cereal", "シリアル"], ["charger", "充電器"], ["closet", "クローゼット"], ["collar", "えり"], ["comb", "くし"], ["couch", "ソファ"], ["counter", "カウンター"], ["cupboard", "食器棚"], ["cushion", "クッション"], ["delivery", "配達"], ["detergent", "洗剤"], ["drawer", "引き出し"], ["dryer", "乾燥機・ドライヤー"], ["elevator", "エレベーター"], ["escalator", "エスカレーター"], ["faucet", "蛇口"], ["fence", "柵・フェンス"], ["flashlight", "懐中電灯"], ["freezer", "冷凍庫"], ["garage", "車庫"], ["grocery", "食料品"], ["haircut", "散髪"], ["hallway", "廊下"], ["hanger", "ハンガー"], ["heater", "ヒーター"], ["helmet", "ヘルメット"], ["housework", "家事"], ["iron", "アイロン・鉄"], ["jar", "びん"], ["kettle", "やかん"], ["keychain", "キーホルダー"], ["laundry", "洗濯物"], ["lawn", "芝生"], ["lid", "ふた"], ["mailbox", "郵便受け"], ["mattress", "マットレス"], ["microwave", "電子レンジ"], ["napkin", "ナプキン"], ["necklace", "ネックレス"], ["needle", "針"], ["oven", "オーブン"], ["package", "小包"], ["pajamas", "パジャマ"], ["pan", "フライパン"], ["parcel", "小包"], ["pavement", "歩道"], ["pitcher", "水差し"], ["plastic", "プラスチック"], ["porch", "玄関ポーチ"], ["poster", "ポスター"], ["pot", "鍋"], ["pouch", "ポーチ"], ["purse", "財布"], ["refrigerator", "冷蔵庫"], ["remote", "リモコン"], ["ribbon", "リボン"], ["roof", "屋根"], ["rug", "敷物"], ["scale", "はかり"], ["scissors", "はさみ"], ["shampoo", "シャンプー"], ["shelf", "棚"], ["shower", "シャワー"], ["sink", "流し台"], ["slipper", "スリッパ"], ["soap", "石けん"], ["socket", "コンセント"], ["sponge", "スポンジ"], ["stairs", "階段"], ["stamp", "切手"], ["stapler", "ホッチキス"], ["stove", "コンロ"], ["suitcase", "スーツケース"], ["switch", "スイッチ"], ["tissue", "ティッシュ"], ["toaster", "トースター"], ["toothbrush", "歯ブラシ"], ["toothpaste", "歯磨き粉"], ["towel", "タオル"], ["trash", "ゴミ"], ["tray", "お盆"], ["vacuum", "掃除機"], ["vase", "花瓶"], ["wallet", "財布"], ["wardrobe", "衣装だんす"], ["washer", "洗濯機"], ["yard", "庭"], ["zipper", "ファスナー"]]}, {"cat": "g4_school_nature", "name": "🏫 学校・自然・移動（4級必須）（109語）", "items": [["absent", "欠席して"], ["assignment", "課題"], ["atlas", "地図帳"], ["auditorium", "講堂"], ["badge", "バッジ"], ["bench", "ベンチ"], ["campus", "キャンパス"], ["chalk", "チョーク"], ["chapter", "章"], ["choir", "合唱団"], ["cliff", "崖"], ["compass", "コンパス"], ["corridor", "廊下"], ["cottage", "コテージ"], ["creek", "小川"], ["crosswalk", "横断歩道"], ["crowd", "人混み"], ["cruise", "クルーズ"], ["diploma", "卒業証書"], ["direction", "方向"], ["downtown", "繁華街"], ["eclipse", "日食・月食"], ["entrance", "入口"], ["essay", "作文"], ["excursion", "遠足"], ["exit", "出口"], ["ferry", "フェリー"], ["fireworks", "花火"], ["flood", "洪水"], ["fountain", "噴水"], ["frost", "霜"], ["gallery", "美術館"], ["glacier", "氷河"], ["globe", "地球儀"], ["graduation", "卒業"], ["gymnasium", "体育館"], ["harvest", "収穫"], ["highway", "高速道路"], ["horizon", "地平線"], ["hurricane", "ハリケーン"], ["iceberg", "氷山"], ["journey", "旅"], ["jungle", "ジャングル"], ["kindergarten", "幼稚園"], ["laboratory", "実験室"], ["landmark", "名所"], ["landscape", "風景"], ["lecture", "講義"], ["locker", "ロッカー"], ["luggage", "手荷物"], ["meadow", "牧草地"], ["medal", "メダル"], ["orchard", "果樹園"], ["parade", "パレード"], ["passport", "パスポート"], ["path", "小道"], ["peak", "山頂"], ["pebble", "小石"], ["peninsula", "半島"], ["platform", "ホーム"], ["playground", "運動場"], ["prairie", "大草原"], ["principal", "校長"], ["quiz", "クイズ"], ["rainbow", "虹"], ["rainforest", "熱帯雨林"], ["recess", "休み時間"], ["resort", "リゾート"], ["riverbank", "川岸"], ["route", "ルート"], ["runway", "滑走路"], ["schedule", "予定表"], ["scholarship", "奨学金"], ["scooter", "スクーター"], ["semester", "学期"], ["shore", "岸"], ["sidewalk", "歩道"], ["sightseeing", "観光"], ["signal", "信号"], ["slope", "坂"], ["soil", "土"], ["souvenir", "お土産"], ["statue", "像"], ["stream", "小川"], ["suburb", "郊外"], ["sunrise", "日の出"], ["sunset", "日没"], ["syllabus", "シラバス"], ["tent", "テント"], ["term", "学期"], ["thunder", "雷"], ["tide", "潮"], ["timetable", "時刻表"], ["tour", "ツアー"], ["traffic", "交通"], ["trail", "登山道"], ["tunnel", "トンネル"], ["typhoon", "台風"], ["uniform", "制服"], ["university", "大学"], ["valley", "谷"], ["vehicle", "乗り物"], ["village", "村"], ["volcano", "火山"], ["voyage", "航海"], ["waterfall", "滝"], ["weekday", "平日"], ["wildlife", "野生生物"], ["workshop", "ワークショップ"]]}, {"cat": "g4_verbs_adj2", "name": "⚡ 4級頻出動詞・形容詞・熟語（200語）", "items": [["act","行動する・演じる"],["add","加える"],["apologize","謝る"],["bark","吠える"],["bathe","入浴する"],["beat","打つ・勝つ"],["beg","懇願する"],["belong to","〜に属する"],["bend","曲げる"],["bite","噛む"],["blame","責める"],["bleed","出血する"],["bless","祝福する"],["blink","まばたきする"],["bloom","咲く"],["blow","吹く"],["boil","沸かす"],["bow","お辞儀する"],["breathe","呼吸する"],["burn","燃やす"],["bury","埋める"],["camp","キャンプする"],["carve","彫る"],["chase","追いかける"],["chat","おしゃべりする"],["cheat","ごまかす"],["cheer","応援する"],["chew","噛む"],["clap","拍手する"],["compete","競争する"],["copy","写す"],["cough","咳をする"],["count","数える"],["crawl","這う"],["cure","治す"],["curl","巻く"],["cycle","自転車に乗る"],["date","デートする"],["decorate","飾る"],["dig","掘る"],["dip","浸す"],["dive","潜る"],["divide","分ける"],["donate","寄付する"],["doubt","疑う"],["drag","引きずる"],["dream","夢を見る"],["drip","滴る"],["drown","溺れる"],["earn","稼ぐ"],["echo","響く"],["edit","編集する"],["end","終わる"],["erase","消す"],["excuse","許す"],["fade","色あせる"],["fasten","締める"],["feed","えさをやる"],["fetch","取ってくる"],["fight","戦う"],["fill","満たす"],["float","浮かぶ"],["flow","流れる"],["fold","折る"],["forgive","許す"],["freeze","凍る"],["fry","揚げる"],["gaze","見つめる"],["grab","つかむ"],["greet","挨拶する"],["grill","焼く"],["grin","にっこり笑う"],["guard","守る"],["hammer","打つ"],["hang","掛ける"],["heal","癒やす"],["hike","ハイキングする"],["hire","雇う"],["hop","跳ねる"],["hug","抱きしめる"],["hunt","狩る"],["hurry","急ぐ"],["hurt","傷つける"],["jog","ジョギングする"],["joke","冗談を言う"],["judge","判断する"],["kick","蹴る"],["kiss","キスする"],["kneel","ひざまずく"],["knit","編む"],["knock","ノックする"],["land","着陸する"],["lean","傾く"],["leap","跳ぶ"],["lick","なめる"],["lie","横になる"],["lift","持ち上げる"],["load","積む"],["lock","鍵をかける"],["mail","郵送する"],["mark","印をつける"],["match","合う"],["melt","溶ける"],["mend","繕う"],["mix","混ぜる"],["mop","モップがけする"],["mow","刈る"],["nod","うなずく"],["obey","従う"],["pack","荷造りする"],["paddle","漕ぐ"],["pat","軽くたたく"],["pause","一時停止する"],["peel","皮をむく"],["pinch","つねる"],["plug","差し込む"],["polish","磨く"],["pray","祈る"],["press","押す"],["pretend","ふりをする"],["print","印刷する"],["pump","汲み上げる"],["punch","パンチする"],["quit","やめる"],["race","競走する"],["rake","かき集める"],["reach out","手を伸ばす"],["rent","借りる"],["rest","休む"],["rinse","すすぐ"],["roast","ローストする"],["rob","奪う"],["roll","転がる"],["row","漕ぐ"],["rub","こする"],["rush","急ぐ"],["sail","航海する"],["scare","怖がらせる"],["scoop","すくう"],["score","得点する"],["scratch","引っかく"],["scream","叫ぶ"],["scrub","こすり洗いする"],["seal","封をする"],["search","探す"],["seat","座らせる"],["serve","給仕する"],["sew","縫う"],["shake","振る"],["shave","剃る"],["shiver","震える"],["shoot","撃つ・撮る"],["shovel","シャベルで掘る"],["shrug","肩をすくめる"],["shut","閉める"],["sigh","ため息をつく"],["sign","署名する"],["sip","すする"],["skate","スケートする"],["sketch","スケッチする"],["ski","スキーする"],["skip","スキップする"],["slice","薄切りにする"],["slide","滑る"],["slip","足を滑らせる"],["talk","話す"],["taste","味わう・〜の味がする"],["teach","教える"],["tell","伝える・教える"],["thank","感謝する"],["think","考える・思う"],["throw","投げる"],["tidy","片づける・整った"],["touch","触る"],["train","訓練する・練習する"],["travel","旅行する"],["try","試す・やってみる"],["turn","曲がる・回す"],["understand","理解する"],["use","使う"],["useful","役に立つ"],["usual","いつもの・普段の"],["visit","訪れる"],["wait","待つ"],["wake","目を覚ます"],["walk","歩く"],["want","欲しい・〜したい"],["warm","暖かい"],["wash","洗う"],["watch","見る・観戦する"],["wear","着ている・身につける"],["welcome","歓迎する"],["wide","広い"],["win","勝つ"],["wish","願う"],["wonderful","素晴らしい"],["work","働く・動く"],["worry","心配する"],["write","書く"],["young","若い"]]}];

    const P46_G3_EXTRA = [{"cat": "g3_society_env", "name": "🌍 社会・環境・科学・文化（3級必須）（401語）", "items": [["abroad","海外へ"],["achievement","達成"],["action","行動"],["addition","追加"],["adventure","冒険"],["agriculture","農業"],["alcohol","アルコール"],["allergy","アレルギー"],["angle","角度"],["anxiety","不安"],["appearance","外見"],["appreciation","感謝"],["approach","接近・方法"],["architecture","建築"],["argument","議論"],["arrangement","手配"],["ash","灰"],["aspect","側面"],["association","協会"],["astronaut","宇宙飛行士"],["atom","原子"],["attack","攻撃"],["attempt","試み"],["attention","注意"],["attraction","名所・魅力"],["authority","権威"],["auto","自動車"],["awareness","意識"],["bacteria","細菌"],["ban","禁止"],["bankrupt","破産した"],["barrier","障壁"],["base","基盤"],["basis","基礎"],["battle","戦い"],["beam","光線"],["billion","10億"],["biography","伝記"],["block","区画"],["board","委員会・板"],["bond","絆"],["brand","ブランド"],["bravery","勇敢さ"],["broadcast","放送"],["bullet","弾丸"],["burden","負担"],["cable","ケーブル"],["candidate","候補者"],["capacity","容量"],["capture","捕獲"],["cargo","貨物"],["cartoon","漫画"],["catalog","カタログ"],["category","分類"],["cattle","牛"],["cave","洞窟"],["celebration","お祝い"],["certificate","証明書"],["chain","鎖"],["chairman","議長"],["champion","王者"],["charge","料金"],["charm","魅力"],["chart","図表"],["chemistry","化学"],["chest","胸"],["chief","長"],["circle","円"],["civilization","文明"],["claim","主張"],["clause","条項"],["client","顧客"],["clinic","診療所"],["clue","手がかり"],["coal","石炭"],["college","大学"],["colony","植民地"],["column","コラム"],["combination","組み合わせ"],["comedy","喜劇"],["command","命令"],["commerce","商業"],["commission","委員会"],["committee","委員会"],["companion","仲間"],["comparison","比較"],["component","構成要素"],["composer","作曲家"],["composition","作文"],["compound","化合物"],["concept","概念"],["conduct","行動"],["conflict","対立"],["confusion","混乱"],["congress","議会"],["conscience","良心"],["consequence","結果"],["conservation","保護"],["consideration","配慮"],["consumer","消費者"],["container","容器"],["content","内容"],["context","文脈"],["continent","大陸"],["contrast","対照"],["contribution","貢献"],["convenience","便利さ"],["convention","大会・慣習"],["conversation","会話"],["cooperation","協力"],["core","核"],["corporation","企業"],["cost","費用"],["costume","衣装"],["council","議会"],["county","郡"],["course","進路"],["court","裁判所・コート"],["craft","工芸"],["crash","衝突"],["creation","創造"],["creature","生き物"],["credit","信用"],["crime","犯罪"],["criminal","犯罪者"],["crisis","危機"],["critic","批評家"],["criticism","批評"],["crop","農作物"],["crown","王冠"],["crystal","水晶"],["curiosity","好奇心"],["current","流れ"],["curriculum","教育課程"],["custom","習慣"],["danger","危険"],["database","データベース"],["dawn","夜明け"],["deal","取引"],["dealer","販売業者"],["death","死"],["debate","討論"],["debt","借金"],["decade","10年間"],["decision","決定"],["deck","甲板"],["declaration","宣言"],["decline","減少"],["decoration","装飾"],["deed","行い"],["defeat","敗北"],["defense","防御"],["deficit","赤字"],["definition","定義"],["degree","度・学位"],["delegate","代表"],["delight","喜び"],["demand","需要"],["democracy","民主主義"],["demonstration","デモ・実演"],["density","密度"],["department","部門"],["deposit","預金"],["depression","不況"],["depth","深さ"],["description","描写"],["designer","デザイナー"],["desire","願望"],["destruction","破壊"],["detail","詳細"],["detective","探偵"],["determination","決意"],["development","発展"],["devil","悪魔"],["diagram","図表"],["dialect","方言"],["dialogue","対話"],["diameter","直径"],["diamond","ダイヤモンド"],["diet","食事"],["difference","違い"],["difficulty","困難"],["dignity","尊厳"],["dimension","次元"],["dinosaur","恐竜"],["diplomat","外交官"],["director","監督"],["directory","名簿"],["dirt","汚れ"],["disability","障害"],["disadvantage","不利"],["disagreement","不一致"],["disappointment","失望"],["disaster","災害"],["discipline","規律"],["discrimination","差別"],["discussion","話し合い"],["disgrace","不名誉"],["disgust","嫌悪"],["disk","ディスク"],["disorder","混乱"],["display","展示"],["dispute","論争"],["distinction","区別"],["distribution","配布"],["district","地区"],["diversity","多様性"],["division","分割"],["divorce","離婚"],["documentary","ドキュメンタリー"],["domain","領域"],["donation","寄付"],["donor","提供者"],["dose","服用量"],["dot","点"],["dozen","1ダース"],["draft","下書き"],["dragon","竜"],["drain","排水溝"],["drama","劇"],["drought","干ばつ"],["drug","薬"],["dusk","夕暮れ"],["edge","端"],["editor","編集者"],["education","教育"],["efficiency","効率"],["effort","努力"],["election","選挙"],["electron","電子"],["emerge","現れる"],["emergency","緊急事態"],["emotion","感情"],["emperor","皇帝"],["emphasis","強調"],["empire","帝国"],["employee","従業員"],["employer","雇用主"],["employment","雇用"],["encounter","出会い"],["encouragement","励まし"],["encyclopedia","百科事典"],["endeavor","努力"],["enemy","敵"],["enjoyment","楽しみ"],["enquiry","問い合わせ"],["enterprise","企業"],["entertainment","娯楽"],["enthusiasm","熱意"],["entry","入場・応募"],["episode","エピソード"],["equality","平等"],["equation","方程式"],["era","時代"],["error","誤り"],["essence","本質"],["estate","財産"],["estimate","見積もり"],["ethics","倫理"],["evaluation","評価"],["eve","前夜"],["event","出来事"],["evidence","証拠"],["evil","悪"],["evolution","進化"],["examination","検査・試験"],["exception","例外"],["excess","過剰"],["excitement","興奮"],["executive","役員"],["exhibition","展示会"],["exile","亡命"],["existence","存在"],["expansion","拡大"],["expectation","期待"],["expedition","探検"],["expense","費用"],["explanation","説明"],["explosion","爆発"],["export","輸出"],["exposure","露出"],["expression","表現"],["extension","延長"],["extent","程度"],["extinction","絶滅"],["extract","抜粋"],["fabric","織物"],["facility","施設"],["factor","要因"],["faculty","学部・能力"],["failure","失敗"],["faith","信念"],["fame","名声"],["famine","飢饉"],["fantasy","空想"],["fare","運賃"],["fashion","流行"],["fate","運命"],["fatigue","疲労"],["fault","欠点"],["favor","親切・好意"],["fear","恐れ"],["feast","宴会"],["feat","偉業"],["feather","羽"],["fee","料金"],["feedback","フィードバック"],["fellow","仲間"],["fertile","肥沃な"],["fever","熱"],["fiber","繊維"],["fiction","小説"],["figure","数字・人物"],["file","ファイル"],["finance","財政"],["finding","発見"],["firm","会社"],["fitness","健康"],["flame","炎"],["flash","閃光"],["flavor","風味"],["flaw","欠陥"],["fleet","艦隊"],["flesh","肉"],["flight","飛行"],["flock","群れ"],["flour","小麦粉"],["flu","インフルエンザ"],["fluid","液体"],["focus","焦点"],["folk","人々"],["fondness","好み"],["footage","映像"],["footprint","足跡"],["forecast","予報"],["forehead","額"],["formula","公式"],["fort","砦"],["fortune","幸運・財産"],["forum","討論会"],["fossil","化石"],["foundation","基礎・財団"],["founder","創設者"],["fraction","分数・一部"],["fragment","破片"],["frame","枠"],["framework","枠組み"],["freedom","自由"],["freight","貨物"],["frequency","頻度"],["friction","摩擦"],["friendship","友情"],["fright","恐怖"],["frontier","国境・最前線"],["fund","資金"],["funeral","葬式"],["fur","毛皮"],["fury","激怒"],["fusion","融合"],["beehive","ミツバチの巣箱"],["government","政府"],["health","健康"],["history","歴史"],["honeybee","ミツバチ"],["industry","産業・工業"],["information","情報"],["knowledge","知識"],["language","言語"],["library","図書館"],["medicine","薬・医学"],["melody","メロディー・旋律"],["nature","自然"],["nectar","花の蜜"],["neighborhood","近所・地域"],["ocean","海・大洋"],["opportunity","機会"],["population","人口"],["problem","問題"],["project","計画・プロジェクト"],["pronunciation","発音"],["quality","質・品質"],["reason","理由"],["region","地域・地方"],["research","研究・調査"],["resource","資源"],["rooftop","屋上"],["safety","安全"],["science","科学"],["society","社会"],["solution","解決策"],["system","仕組み・制度"],["technology","科学技術"],["temperature","気温・温度"],["tradition","伝統"],["traffic","交通・交通量"],["university","大学"],["volunteer","ボランティア"],["weather","天気"],["wildlife","野生生物"],["youth","若者・青春"],["zone","地域・ゾーン"]]}, {"cat": "g3_verbs_idioms2", "name": "🚀 3級重要動詞・熟語・接続表現（98語）", "items": [["absorb","吸収する"],["accompany","同行する"],["accomplish","成し遂げる"],["acquire","習得する"],["adapt","適応する"],["adjust","調整する"],["adopt","採用する"],["advance","進歩する"],["advertise","宣伝する"],["affect","影響する"],["afford","余裕がある"],["alter","変える"],["amaze","驚かせる"],["amuse","楽しませる"],["analyze","分析する"],["appeal","訴える"],["apply","応募する・適用する"],["approve","承認する"],["arise","生じる"],["assemble","組み立てる"],["assist","手伝う"],["astonish","驚かせる"],["attach","取り付ける"],["attain","達成する"],["attract","引きつける"],["authorize","許可する"],["bet","賭ける"],["bind","縛る"],["boast","自慢する"],["boost","押し上げる"],["bother","悩ませる"],["bounce","跳ねる"],["calculate","計算する"],["cease","やめる"],["certify","証明する"],["characterize","特徴づける"],["cherish","大切にする"],["circulate","循環する"],["cite","引用する"],["clarify","明確にする"],["classify","分類する"],["collapse","崩壊する"],["combine","結合する"],["commit","約束する・犯す"],["communicate","意思疎通する"],["accurately","正確に"],["commute","通勤・通学する"],["decide","決める"],["describe","説明する・描写する"],["develop","発達させる・開発する"],["discover","発見する"],["discuss","話し合う"],["encourage","励ます・促す"],["explain","説明する"],["express","表現する"],["follow","従う・ついて行く"],["happen","起こる"],["imagine","想像する"],["improve","改善する・上達する"],["include","含む"],["increase","増やす・増える"],["introduce","紹介する"],["invite","招待する"],["manage","管理する・どうにかやり遂げる"],["mention","述べる・言及する"],["notice","気づく"],["offer","申し出る・提供する"],["organize","企画する・整理する"],["participate","参加する"],["prepare","準備する"],["prevent","防ぐ"],["produce","生産する・生み出す"],["promise","約束する"],["protect","守る・保護する"],["provide","提供する"],["reach","到着する・届く"],["realize","気づく・実現する"],["receive","受け取る"],["recommend","勧める"],["reduce","減らす"],["repair","修理する"],["repeat","繰り返す"],["replace","取り替える"],["reply","返事をする"],["report","報告する"],["require","必要とする"],["return","戻る・返す"],["search","探す・検索する"],["select","選ぶ"],["share","共有する・分け合う"],["solve","解決する"],["succeed","成功する"],["suggest","提案する"],["support","支える・応援する"],["survive","生き残る"],["warn","警告する"],["wonder","〜かなと思う"],["worry","心配する"]]}];

    const P46_TRANSITIVE_SAFE = new Set([
      'accept','achieve','admire','admit','advise','allow','announce','appreciate','arrange','attend','bake','borrow','build',
      'buy','carry','catch','celebrate','challenge','check','choose','clean','collect','compare','complete','confirm','connect',
      'consider','contain','control','cook','copy','create','cut','decide','decorate','deliver','describe','design','develop',
      'discover','discuss','donate','draw','drink','drive','eat','edit','encourage','enjoy','enter','examine','exchange',
      'explain','explore','express','feed','fill','find','finish','fix','follow','forgive','gather','give','grab','greet',
      'guide','hand','hear','help','hide','hold','imagine','improve','include','increase','inform','inspect','introduce',
      'invent','invite','join','keep','know','lead','learn','leave','lend','lift','like','love','make','manage','measure',
      'meet','mend','mix','move','need','notice','obey','observe','offer','open','order','organize','pack','paint','pass',
      'pay','pick','plan','plant','play','polish','pour','practice','praise','prefer','prepare','present','press','prevent',
      'print','produce','promise','protect','prove','provide','pull','push','raise','reach','read','realize','receive',
      'recognize','recommend','record','reduce','remember','remind','remove','rent','repair','repeat','replace','report',
      'represent','request','require','rescue','research','reserve','respect','return','review','ride','save','say','search',
      'see','select','sell','send','serve','set','share','show','shut','sign','sing','solve','sort','speak','spell','spend',
      'spread','start','stop','store','study','suggest','supply','support','sweep','take','taste','teach','tell','test',
      'thank','throw','tidy','tie','touch','train','translate','treat','trust','try','turn','understand','update','use',
      'visit','warn','wash','watch','wear','welcome','win','wipe','wish','wrap','write'
    ]);

    const P46_IDIOM_EX = {
      'be able to': 'She will be able to speak English fluently soon.',
      'be about to': 'The train is about to leave the station.',
      'be proud of': 'We are very proud of our team.',
      'be ready for': 'Are you ready for the English exam?',
      'be surprised at': 'Everyone was surprised at the good news.',
      'belong to': 'Does this notebook belong to you?',
      'break down': 'Our old car broke down on the way home.',
      'bring up': 'She brought up an interesting idea in class.',
      'call off': 'They had to call off the game because of rain.',
      'carry out': 'Our class carried out a recycling project.',
      'catch up with': 'Run faster to catch up with the leader!',
      'check out': 'You should check out that new library.',
      'come across': 'I came across a great English book yesterday.',
      'come true': 'I hope your dream will come true someday.',
      'come up with': 'Can you come up with a good plan?',
      'cut down on': 'We should cut down on plastic waste.',
      'deal with': 'How do you deal with a difficult problem?',
      'depend on': 'Our picnic plans depend on the weather.',
      'end up': 'We missed the bus and ended up walking home.',
      'figure out': 'Let us figure out the answer together.',
      'fill out': 'Please fill out this form with your name.',
      'find out': 'Let us find out when the museum opens.',
      'get along with': 'He gets along well with all his classmates.',
      'get over': 'She worked hard to get over her shyness.',
      'give in': 'Keep trying and never give in easily.',
      'give up': 'Never give up on your goals!',
      'go through': 'We went through the notes before the test.',
      'grow up': 'What do you want to be when you grow up?',
      'hand in': 'Please hand in your homework by Friday.',
      'hang out': 'I like to hang out with my friends after school.',
      'hear from': 'I was happy to hear from my pen pal.',
      'hold on': 'Hold on a second—I will be right back.',
      'in addition': 'In addition, reading every day builds vocabulary.',
      'in fact': 'In fact, practicing ten minutes a day works best.',
      'in front of': 'Let us meet in front of the station at ten.',
      'in order to': 'I study hard in order to talk with people abroad.',
      'instead of': 'Let us walk instead of taking the bus today.',
      'keep in touch': 'Let us keep in touch by e-mail!',
      'keep on': 'Keep on practicing and you will improve fast.',
      'look after': 'My sister helps look after our little dog.',
      'look forward to': 'I look forward to seeing you next week!',
      'look into': 'Let us look into this topic for our report.',
      'look up': 'You can look up new words in this dictionary.',
      'make sure': 'Please make sure you lock the door.',
      "make up one's mind": 'I finally made up my mind to join the club.',
      'no longer': 'He is no longer afraid of speaking English.',
      'on the other hand': 'City life is convenient; on the other hand, it can be noisy.',
      'pass away': 'My great-grandfather passed away peacefully.',
      'pay attention to': 'Please pay attention to the speaker.',
      'pick up': 'My dad will pick me up at the station.',
      'point out': 'Thank you for pointing out my mistake.',
      'put off': 'Do not put off your homework until Sunday night.',
      'put on': 'Put on your coat—it is chilly outside.',
      'run out of': 'Oh no, we ran out of milk this morning!',
      'set up': 'Students helped set up the chairs in the gym.',
      'show up': 'Everyone showed up on time for the meeting.',
      'so far': 'So far, I have learned over one thousand words!',
      'stand for': 'What do the letters UN stand for?',
      'take care of': 'Take good care of yourself during winter.',
      'take off': 'Please take off your shoes at the entrance.',
      'take part in': 'I want to take part in the speech contest.',
      'take place': 'The festival will take place next Saturday.',
      'turn down': 'Could you turn down the volume a little?',
      'turn out': 'The rainy morning turned out to be sunny.',
      'used to': 'I used to play baseball when I was ten.',
      'work out': 'Do not worry—everything will work out fine!'
    };

    const P32_COMMON_TYPOS = {
      'becuase':'because', 'beacuse':'because', 'becouse':'because', 'freind':'friend', 'freinds':'friends',
      'tommorow':'tomorrow', 'tomorow':'tomorrow', 'realy':'really', 'intresting':'interesting', 'intersting':'interesting',
      'enjoied':'enjoyed', 'studing':'studying', 'diferent':'different', 'diffrent':'different', 'importent':'important',
      'enviroment':'environment', 'enviornment':'environment', 'beutiful':'beautiful', 'beatiful':'beautiful', 'helth':'health',
      'helthy':'healthy', 'exersice':'exercise', 'exersize':'exercise', 'peple':'people', 'poeple':'people',
      'langauge':'language', 'languge':'language', 'forign':'foreign', 'forein':'foreign', 'vacasion':'vacation',
      'resturant':'restaurant', 'restarant':'restaurant', 'libary':'library', 'scool':'school', 'techer':'teacher',
      'studnet':'student', 'familly':'family', 'faverite':'favorite', 'favorit':'favorite', 'usefull':'useful'
    };

  // Phase 430 (#667): Vocab Example Sentences (26 rows: Grade 5 x13, Grade 4 x13)
  const VOCAB_EXAMPLE_SENTENCES = [
    {"grade":"5","cat":"school","word":"homework","wordJa":"宿題","id":"ve5_01","unit":"V5","en":"I do my homework after dinner.","ja":"私は夕食のあとに宿題をします。","focus":["do","homework","after"],"vocab":"homework: 宿題 / dinner: 夕食","idiom":"do one's homework: 宿題をする","grammar":"homework は数えられない名詞なので s をつけない。","linkedPassage":"er5_16"},
    {"grade":"5","cat":"school","word":"subject","wordJa":"教科","id":"ve5_02","unit":"V5","en":"My favorite subject is science.","ja":"私のいちばん好きな教科は理科です。","focus":["favorite","subject","science"],"vocab":"subject: 教科 / science: 理科","idiom":"my favorite ~: 私のいちばん好きな〜","grammar":"「〜は…です」は be動詞 is。favorite は名詞の前に置く。","linkedPassage":"er5_16"},
    {"grade":"5","cat":"school","word":"science","wordJa":"理科","id":"ve5_03","unit":"V5","en":"We have science on Tuesday.","ja":"私たちは火曜日に理科の授業があります。","focus":["have","science","on"],"vocab":"science: 理科 / Tuesday: 火曜日","idiom":"on Tuesday: 火曜日に","grammar":"曜日の前は前置詞 on。曜日は大文字で始める。","linkedPassage":"er5_16"},
    {"grade":"5","cat":"school","word":"history","wordJa":"歴史","id":"ve5_04","unit":"V5","en":"My brother likes history very much.","ja":"兄（弟）は歴史がとても好きです。","focus":["likes","history","much"],"vocab":"history: 歴史","idiom":"very much: とても","grammar":"主語が My brother（三人称単数）なので like に s をつける。","linkedPassage":"ss5_06"},
    {"grade":"5","cat":"school","word":"dictionary","wordJa":"辞書","id":"ve5_05","unit":"V5","en":"This is my new dictionary.","ja":"これは私の新しい辞書です。","focus":["This","new","dictionary"],"vocab":"dictionary: 辞書 / new: 新しい","idiom":"my new ~: 私の新しい〜","grammar":"形容詞 new は名詞の前に置く（my new dictionary の語順）。","linkedPassage":"ss4_02"},
    {"grade":"5","cat":"food","word":"breakfast","wordJa":"朝食","id":"ve5_06","unit":"V5","en":"I eat breakfast at seven.","ja":"私は7時に朝食を食べます。","focus":["eat","breakfast","at"],"vocab":"breakfast: 朝食","idiom":"at seven: 7時に","grammar":"食事名（breakfast / lunch / dinner）には a や the をつけない。時刻の前は at。","linkedPassage":"er5_16"},
    {"grade":"5","cat":"sports","word":"hobby","wordJa":"趣味","id":"ve5_07","unit":"V5","en":"What is your hobby?","ja":"あなたの趣味は何ですか。","focus":["What","your","hobby"],"vocab":"hobby: 趣味","idiom":"What is your ~?: あなたの〜は何ですか","grammar":"疑問詞 What を文の先頭に置き、be動詞 is を続ける。","linkedPassage":"er5_17"},
    {"grade":"5","cat":"sports","word":"trip","wordJa":"旅行","id":"ve5_08","unit":"V5","en":"Have a nice trip!","ja":"よい旅行を！","focus":["Have","nice","trip"],"vocab":"trip: 旅行 / nice: すてきな","idiom":"Have a nice trip!: よい旅を（見送りのあいさつ）","grammar":"動詞の原形で始まる命令文の形のあいさつ。","linkedPassage":""},
    {"grade":"5","cat":"sports","word":"festival","wordJa":"お祭り","id":"ve5_09","unit":"V5","en":"Let's go to the summer festival.","ja":"夏祭りに行こう。","focus":["Let's","go","festival"],"vocab":"festival: お祭り / summer: 夏","idiom":"Let's ~: 〜しよう","grammar":"Let's の後ろは動詞の原形（go）。","linkedPassage":"er5_17"},
    {"grade":"5","cat":"nature","word":"nature","wordJa":"自然","id":"ve5_10","unit":"V5","en":"I like nature very much.","ja":"私は自然がとても好きです。","focus":["like","nature"],"vocab":"nature: 自然","idiom":"very much: とても","grammar":"nature は「自然全体」を表すので a や the をつけない。","linkedPassage":"er3_19"},
    {"grade":"5","cat":"weather","word":"weather","wordJa":"天気","id":"ve5_11","unit":"V5","en":"The weather is nice today.","ja":"今日は天気がいいです。","focus":["weather","nice","today"],"vocab":"weather: 天気 / today: 今日","idiom":"","grammar":"The weather は単数扱いなので be動詞は is。","linkedPassage":"er5_16"},
    {"grade":"5","cat":"weather","word":"season","wordJa":"季節","id":"ve5_12","unit":"V5","en":"What season do you like?","ja":"あなたはどの季節が好きですか。","focus":["What","season","like"],"vocab":"season: 季節","idiom":"What ~ do you like?: どんな〜が好きですか","grammar":"What ＋ 名詞 ＋ do you ＋ 動詞の原形 ~? の語順。","linkedPassage":"er5_17"},
    {"grade":"5","cat":"numcolor","word":"weekend","wordJa":"週末","id":"ve5_13","unit":"V5","en":"I play tennis on weekends.","ja":"私は週末にテニスをします。","focus":["play","tennis","weekends"],"vocab":"weekend: 週末","idiom":"on weekends: 週末に（毎週）","grammar":"「毎週末」は on weekends と複数形にする。スポーツの前に the は不要。","linkedPassage":"er5_16"},
    {"grade":"4","cat":"g4_actions","word":"arrive","wordJa":"到着する","id":"ve4_01","unit":"V4","en":"The train arrived at the station at ten.","ja":"電車は10時に駅に着きました。","focus":["arrived","at","station"],"vocab":"arrive: 到着する / station: 駅","idiom":"arrive at ~: 〜に着く","grammar":"過去の出来事なので arrive に d をつけて arrived。","linkedPassage":""},
    {"grade":"4","cat":"g4_actions","word":"borrow","wordJa":"借りる","id":"ve4_02","unit":"V4","en":"May I borrow your pen?","ja":"ペンを借りてもいいですか。","focus":["May","borrow","pen"],"vocab":"borrow: 借りる","idiom":"May I ~?: 〜してもいいですか","grammar":"May I の後ろは動詞の原形。borrow（借りる）と lend（貸す）を区別する。","linkedPassage":"er4_17"},
    {"grade":"4","cat":"g4_actions","word":"lend","wordJa":"貸す","id":"ve4_03","unit":"V4","en":"Could you lend me your umbrella?","ja":"傘を貸していただけますか。","focus":["Could","lend","me"],"vocab":"lend: 貸す / umbrella: 傘","idiom":"lend A B: AにBを貸す","grammar":"lend ＋ 人 ＋ 物 の語順（SVOO）。Could you ~? は丁寧な依頼。","linkedPassage":""},
    {"grade":"4","cat":"g4_actions","word":"decide","wordJa":"決める","id":"ve4_04","unit":"V4","en":"She decided to join the art club.","ja":"彼女は美術部に入ることに決めました。","focus":["decided","to","join"],"vocab":"decide: 決める / join: 参加する","idiom":"decide to ~: 〜することに決める","grammar":"decide の後ろは to ＋ 動詞の原形（joining にしない）。","linkedPassage":"er4_17"},
    {"grade":"4","cat":"g4_actions","word":"forget","wordJa":"忘れる","id":"ve4_05","unit":"V4","en":"Don't forget to bring your lunch.","ja":"お弁当を持ってくるのを忘れないで。","focus":["Don't","forget","to","bring"],"vocab":"forget: 忘れる / bring: 持ってくる","idiom":"forget to ~: 〜するのを忘れる","grammar":"否定の命令文 Don't ＋ 動詞の原形 ＋ to ＋ 動詞の原形。","linkedPassage":"er4_17"},
    {"grade":"4","cat":"g4_actions","word":"invite","wordJa":"招待する","id":"ve4_06","unit":"V4","en":"Thank you for inviting me to your party.","ja":"パーティーに招待してくれてありがとう。","focus":["Thank","for","inviting"],"vocab":"invite: 招待する / party: パーティー","idiom":"Thank you for ~ing: 〜してくれてありがとう","grammar":"前置詞 for の後ろは動名詞（inviting）。e で終わる動詞は e を取って ing。","linkedPassage":"er4_17"},
    {"grade":"4","cat":"g4_actions","word":"remember","wordJa":"覚えている","id":"ve4_07","unit":"V4","en":"I remember his name very well.","ja":"私は彼の名前をよく覚えています。","focus":["remember","his","name"],"vocab":"remember: 覚えている","idiom":"very well: よく","grammar":"remember は状態を表す動詞なので、ふつう進行形にしない。","linkedPassage":""},
    {"grade":"4","cat":"g4_adj","word":"interested","wordJa":"興味がある","id":"ve4_08","unit":"V4","en":"I am interested in Japanese history.","ja":"私は日本の歴史に興味があります。","focus":["am","interested","in"],"vocab":"interested: 興味がある / history: 歴史","idiom":"be interested in ~: 〜に興味がある","grammar":"主語 I に合わせて be動詞は am。in の後ろは名詞か動名詞。","linkedPassage":"er4_17"},
    {"grade":"4","cat":"g4_adj","word":"afraid","wordJa":"恐れて","id":"ve4_09","unit":"V4","en":"My sister is afraid of big dogs.","ja":"妹（姉）は大きな犬をこわがります。","focus":["is","afraid","of"],"vocab":"afraid: 恐れて / big: 大きい","idiom":"be afraid of ~: 〜をこわがる","grammar":"be動詞 is ＋ afraid of ＋ 名詞。","linkedPassage":"er4_18"},
    {"grade":"4","cat":"g4_adj","word":"different","wordJa":"異なる","id":"ve4_10","unit":"V4","en":"This bag is different from mine.","ja":"このかばんは私のものとは違います。","focus":["different","from","mine"],"vocab":"different: 違う / mine: 私のもの","idiom":"be different from ~: 〜と違う","grammar":"mine は「私のもの」（= my bag）を1語で表す所有代名詞。","linkedPassage":"er4_18"},
    {"grade":"4","cat":"g4_adj2","word":"ready","wordJa":"準備ができた","id":"ve4_11","unit":"V4","en":"Are you ready for the test?","ja":"テストの準備はできていますか。","focus":["Are","ready","for"],"vocab":"ready: 準備ができた / test: テスト","idiom":"be ready for ~: 〜の準備ができている","grammar":"be動詞の疑問文は Are を主語の前に出す。","linkedPassage":"er4_17"},
    {"grade":"4","cat":"g4_adj2","word":"proud","wordJa":"誇りに思う","id":"ve4_12","unit":"V4","en":"We are proud of our school team.","ja":"私たちは学校のチームを誇りに思っています。","focus":["are","proud","of"],"vocab":"proud: 誇りに思う / team: チーム","idiom":"be proud of ~: 〜を誇りに思う","grammar":"主語 We に合わせて be動詞は are。","linkedPassage":"er4_18"},
    {"grade":"4","cat":"g4_adj2","word":"popular","wordJa":"人気のある","id":"ve4_13","unit":"V4","en":"This song is popular with young people.","ja":"この歌は若い人たちに人気があります。","focus":["popular","with","young"],"vocab":"popular: 人気のある / young: 若い","idiom":"be popular with ~: 〜に人気がある","grammar":"「〜に人気」の「に」は with で表す。","linkedPassage":"er4_18"},
    {"grade":"5","cat":"nature","word":"flower","wordJa":"花","id":"ve5_14","unit":"V5","en":"There are many flowers in the park.","ja":"公園にはたくさんの花があります。","focus":["There","are","flowers"],"vocab":"flower: 花 / park: 公園","idiom":"there are ~: 〜がある","grammar":"flowers は複数なので There are を使う。","linkedPassage":"er5_18"},
    {"grade":"5","cat":"nature","word":"river","wordJa":"川","id":"ve5_15","unit":"V5","en":"My brother is swimming in the river.","ja":"兄（弟）は川で泳いでいます。","focus":["is","swimming","river"],"vocab":"river: 川","idiom":"in the river: 川で","grammar":"現在進行形 is＋swimming。swim は m を重ねて ing をつける。","linkedPassage":"er5_18"},
    {"grade":"5","cat":"nature","word":"tree","wordJa":"木","id":"ve5_16","unit":"V5","en":"A cat is sleeping under the tree.","ja":"ねこが木の下で眠っています。","focus":["sleeping","under","tree"],"vocab":"tree: 木","idiom":"under the tree: 木の下で","grammar":"under は「〜の下に」。three（3）とつづりを区別する。","linkedPassage":"er5_18"},
    {"grade":"5","cat":"sports","word":"camera","wordJa":"カメラ","id":"ve5_17","unit":"V5","en":"I have a camera in my bag.","ja":"私はかばんの中にカメラを持っています。","focus":["have","camera","bag"],"vocab":"camera: カメラ / bag: かばん","idiom":"in my bag: かばんの中に","grammar":"camera は子音で始まるので a camera。","linkedPassage":"er5_18"},
    {"grade":"5","cat":"sports","word":"picture","wordJa":"写真・絵","id":"ve5_18","unit":"V5","en":"My father is taking pictures in the park.","ja":"父は公園で写真を撮っています。","focus":["taking","pictures","park"],"vocab":"picture: 写真","idiom":"take pictures: 写真を撮る","grammar":"take は e を取って taking。","linkedPassage":"er5_18"},
    {"grade":"5","cat":"sports","word":"picnic","wordJa":"ピクニック","id":"ve5_19","unit":"V5","en":"Let's have a picnic in the park.","ja":"公園でピクニックをしよう。","focus":["Let's","have","picnic"],"vocab":"picnic: ピクニック","idiom":"have a picnic: ピクニックをする","grammar":"Let's の後ろは動詞の原形（have）。","linkedPassage":"er5_18"},
    {"grade":"5","cat":"sports","word":"song","wordJa":"歌","id":"ve5_20","unit":"V5","en":"We sing English songs in music class.","ja":"私たちは音楽の授業で英語の歌を歌います。","focus":["sing","songs","class"],"vocab":"song: 歌 / music: 音楽","idiom":"sing a song: 歌を歌う","grammar":"sing（歌う）と song（歌）を区別する。複数形は songs。","linkedPassage":"er5_19"},
    {"grade":"5","cat":"food","word":"sandwich","wordJa":"サンドイッチ","id":"ve5_21","unit":"V5","en":"My mother is making sandwiches in the kitchen.","ja":"母は台所でサンドイッチを作っています。","focus":["making","sandwiches","kitchen"],"vocab":"sandwich: サンドイッチ / kitchen: 台所","idiom":"make sandwiches: サンドイッチを作る","grammar":"ch で終わる語の複数形は es をつける（sandwiches）。","linkedPassage":"er5_18"},
    {"grade":"5","cat":"school","word":"notebook","wordJa":"ノート","id":"ve5_22","unit":"V5","en":"Please bring a pencil and a notebook.","ja":"鉛筆とノートを持ってきてください。","focus":["Please","bring","notebook"],"vocab":"notebook: ノート / pencil: 鉛筆","idiom":"Please ~: 〜してください","grammar":"Please の後ろは動詞の原形（bring）。","linkedPassage":"er5_19"},
    {"grade":"5","cat":"school","word":"question","wordJa":"質問","id":"ve5_23","unit":"V5","en":"Can I ask a question?","ja":"質問してもいいですか。","focus":["Can","ask","question"],"vocab":"question: 質問","idiom":"ask a question: 質問する","grammar":"Can I ~? で「〜してもいいですか」と許可を求める。","linkedPassage":""},
    {"grade":"5","cat":"school","word":"answer","wordJa":"答え","id":"ve5_24","unit":"V5","en":"I know the answer.","ja":"私は答えを知っています。","focus":["know","answer"],"vocab":"answer: 答え","idiom":"know the answer: 答えを知っている","grammar":"answer の w は発音しない（アンサー）。","linkedPassage":""},
    {"grade":"5","cat":"weather","word":"spring","wordJa":"春","id":"ve5_25","unit":"V5","en":"We usually have a picnic in spring.","ja":"私たちはたいてい春にピクニックをします。","focus":["usually","picnic","spring"],"vocab":"spring: 春","idiom":"in spring: 春に","grammar":"季節の前は in。usually は一般動詞の前に置く。","linkedPassage":"er5_18"},
    {"grade":"4","cat":"g4_actions","word":"practice","wordJa":"練習する","id":"ve4_14","unit":"V4","en":"Taku practiced swimming every Saturday.","ja":"タクは毎週土曜日に水泳を練習しました。","focus":["practiced","swimming","Saturday"],"vocab":"practice: 練習する","idiom":"practice ~ing: 〜する練習をする","grammar":"practice の後ろは動名詞（swimming）。過去形は practiced。","linkedPassage":"er4_20"},
    {"grade":"4","cat":"g4_actions","word":"finish","wordJa":"終える・ゴールする","id":"ve4_15","unit":"V4","en":"He finished third in the race.","ja":"彼はレースで3位になりました。","focus":["finished","third","race"],"vocab":"finish: 終える / race: レース","idiom":"finish third: 3位でゴールする","grammar":"finish ＋ 順位で「〜位になる」。過去形は finished。","linkedPassage":"er4_20"},
    {"grade":"4","cat":"g4_actions","word":"teach","wordJa":"教える","id":"ve4_16","unit":"V4","en":"My sister taught me how to swim.","ja":"姉は私に泳ぎ方を教えてくれました。","focus":["taught","how","swim"],"vocab":"teach→taught: 教える","idiom":"how to ~: 〜のしかた","grammar":"teach ＋ 人 ＋ how to ~。teach の過去形は taught。","linkedPassage":"er4_20"},
    {"grade":"4","cat":"g4_actions","word":"sell","wordJa":"売る","id":"ve4_17","unit":"V4","en":"The cooking club will sell cookies at the festival.","ja":"料理部はお祭りでクッキーを売ります。","focus":["will","sell","cookies"],"vocab":"sell: 売る / cookie: クッキー","idiom":"","grammar":"will ＋ 動詞の原形（sell）。sell（売る）と buy（買う）を対で覚える。","linkedPassage":"er4_19"},
    {"grade":"4","cat":"g4_actions","word":"win","wordJa":"勝つ・獲得する","id":"ve4_18","unit":"V4","en":"She won first prize in the contest.","ja":"彼女はコンテストで1位になりました。","focus":["won","first","prize"],"vocab":"win→won: 勝つ / prize: 賞","idiom":"win first prize: 1等賞をとる","grammar":"win の過去形は不規則変化の won。","linkedPassage":"er3_22"},
    {"grade":"4","cat":"g4_actions","word":"move","wordJa":"動かす","id":"ve4_19","unit":"V4","en":"Move your arms like this.","ja":"腕をこんなふうに動かしなさい。","focus":["Move","arms","like"],"vocab":"move: 動かす / arm: 腕","idiom":"like this: このように","grammar":"動詞の原形で始まる命令文。","linkedPassage":"er4_20"},
    {"grade":"4","cat":"g4_adj","word":"glad","wordJa":"うれしい","id":"ve4_20","unit":"V4","en":"I will be glad to help you.","ja":"喜んでお手伝いします。","focus":["will","be","glad"],"vocab":"glad: うれしい","idiom":"be glad to ~: 喜んで〜する","grammar":"will の後ろは be の原形。","linkedPassage":"er4_19"},
    {"grade":"4","cat":"g4_adj2","word":"sure","wordJa":"確かな","id":"ve4_21","unit":"V4","en":"Please be sure to bring your bag.","ja":"必ずかばんを持ってきてください。","focus":["be","sure","bring"],"vocab":"sure: 確かな","idiom":"be sure to ~: 必ず〜する","grammar":"Please の後ろは be の原形。to の後ろも動詞の原形。","linkedPassage":"er4_19"},
    {"grade":"4","cat":"g4_adj","word":"full","wordJa":"いっぱいの","id":"ve4_22","unit":"V4","en":"The gym will be full of people.","ja":"体育館は人でいっぱいになるでしょう。","focus":["will","full","of"],"vocab":"full: いっぱいの / gym: 体育館","idiom":"be full of ~: 〜でいっぱいだ","grammar":"will be ＋ 形容詞 で「〜になるでしょう」。","linkedPassage":"er4_19"},
    {"grade":"4","cat":"g4_places","word":"entrance","wordJa":"入り口","id":"ve4_23","unit":"V4","en":"You can return books using the box next to the entrance.","ja":"入り口の横の箱を使って本を返却できます。","focus":["return","next","entrance"],"vocab":"entrance: 入り口 / return: 返す","idiom":"next to ~: 〜の隣に","grammar":"using ~ は「〜を使って」。can の後ろは動詞の原形（return）。","linkedPassage":"er4_7"},
    {"grade":"4","cat":"g4_places","word":"museum","wordJa":"博物館","id":"ve4_24","unit":"V4","en":"We visited the city museum last Sunday.","ja":"私たちはこの前の日曜日に市の博物館を訪れました。","focus":["visited","museum","last"],"vocab":"museum: 博物館","idiom":"last Sunday: この前の日曜日","grammar":"last ~ は過去の目印なので過去形 visited。","linkedPassage":""},
    {"grade":"4","cat":"g4_adj","word":"difficult","wordJa":"難しい","id":"ve4_25","unit":"V4","en":"This question is more difficult than that one.","ja":"この問題はあの問題より難しいです。","focus":["more","difficult","than"],"vocab":"difficult: 難しい","idiom":"more ~ than ...: …より〜","grammar":"長い形容詞の比較級は more ＋ 原級 ＋ than。","linkedPassage":""}
  ];

  // Phase 430 (#667): Slash Reading Sentences (Grade 5/4/3)
  const SLASH_SENTENCES = [
    {"id":"ss5_01","unit":"SL5","eiken":"5","en":"I eat breakfast / at seven / every morning.","ja":"私は毎朝7時に朝食を食べます。","jaSlash":"私は朝食を食べます / 7時に / 毎朝","focus":["eat","breakfast","every"],"vocab":"breakfast: 朝食","idiom":"every morning: 毎朝","grammar":"英語は「だれが・どうする・何を」のあとに「時刻→ふだんの時」を足す。"},
    {"id":"ss5_02","unit":"SL5","eiken":"5","en":"My favorite subject / is science.","ja":"私のいちばん好きな教科は理科です。","jaSlash":"私のいちばん好きな教科は / 理科です","focus":["favorite","subject","science"],"vocab":"subject: 教科","idiom":"my favorite ~: いちばん好きな〜","grammar":"長い主語（My favorite subject）で1回区切り、is から後ろを読む。"},
    {"id":"ss5_03","unit":"SL5","eiken":"5","en":"I do my homework / in my room / after dinner.","ja":"私は夕食のあと自分の部屋で宿題をします。","jaSlash":"私は宿題をします / 自分の部屋で / 夕食のあと","focus":["homework","room","after"],"vocab":"homework: 宿題 / room: 部屋","idiom":"do one's homework: 宿題をする","grammar":"英語は「場所 → 時」の順。日本語と逆なので、前から順に意味をとる。"},
    {"id":"ss5_04","unit":"SL5","eiken":"5","en":"There are many food shops / at the summer festival.","ja":"夏祭りにはたくさんの食べ物の店があります。","jaSlash":"たくさんの食べ物の店があります / 夏祭りには","focus":["There","are","festival"],"vocab":"shop: 店 / festival: 祭り","idiom":"there are ~: 〜がある","grammar":"There are ＋ 複数名詞 のあとに場所が続く。"},
    {"id":"ss5_05","unit":"SL5","eiken":"5","en":"Let's play tennis / in the park / on Sunday.","ja":"日曜日に公園でテニスをしよう。","jaSlash":"テニスをしよう / 公園で / 日曜日に","focus":["Let's","park","Sunday"],"vocab":"park: 公園","idiom":"Let's ~: 〜しよう","grammar":"Let's ＋ 動詞の原形。場所（in the park）→ 時（on Sunday）の順。"},
    {"id":"ss5_06","unit":"SL5","eiken":"5","en":"My brother / likes history / very much.","ja":"兄（弟）は歴史がとても好きです。","jaSlash":"兄（弟）は / 歴史が好きです / とても","focus":["likes","history","much"],"vocab":"history: 歴史","idiom":"very much: とても","grammar":"三単現の s（likes）を確認。very much は文の最後に置く。"},
    {"id":"ss5_07","unit":"SL5","eiken":"5","en":"The weather is nice, / so we play soccer / after school.","ja":"天気がいいので、私たちは放課後にサッカーをします。","jaSlash":"天気がいい / だから私たちはサッカーをする / 放課後に","focus":["weather","so","after"],"vocab":"weather: 天気","idiom":"after school: 放課後に","grammar":"so の前が理由、後ろが結果。カンマで区切って前から読む。"},
    {"id":"ss5_08","unit":"SL5","eiken":"5","en":"Can you swim / in the sea / in summer?","ja":"あなたは夏に海で泳げますか。","jaSlash":"あなたは泳げますか / 海で / 夏に","focus":["Can","sea","summer"],"vocab":"sea: 海 / summer: 夏","idiom":"in summer: 夏に","grammar":"Can ＋ 主語 ＋ 動詞の原形 ~?。季節の前は in。"},
    {"id":"ss4_01","unit":"SL4","eiken":"4","en":"I am interested in English songs, / so I decided / to join the club.","ja":"私は英語の歌に興味があるので、部に入ることに決めました。","jaSlash":"私は英語の歌に興味がある / だから決めた / 部に入ることを","focus":["interested","decided","join"],"vocab":"song: 歌 / club: 部活","idiom":"be interested in ~: 〜に興味がある / decide to ~: 〜することに決める","grammar":"decided のあとの to join は「入ることを」。to の前で区切ると前から訳しやすい。"},
    {"id":"ss4_02","unit":"SL4","eiken":"4","en":"May I borrow your dictionary / for a few minutes?","ja":"少しの間あなたの辞書を借りてもいいですか。","jaSlash":"辞書を借りてもいいですか / 数分間","focus":["May","borrow","minutes"],"vocab":"dictionary: 辞書","idiom":"for a few minutes: 数分間・少しの間","grammar":"May I ＋ 動詞の原形 ~? のあとに期間（for ~）を足す。"},
    {"id":"ss4_03","unit":"SL4","eiken":"4","en":"Don't forget / to bring your lunch / tomorrow.","ja":"明日お弁当を持ってくるのを忘れないで。","jaSlash":"忘れないで / お弁当を持ってくることを / 明日","focus":["forget","bring","tomorrow"],"vocab":"bring: 持ってくる / lunch: 昼食・お弁当","idiom":"forget to ~: 〜するのを忘れる","grammar":"Don't forget のあとの to ~ が「何を忘れないか」。"},
    {"id":"ss4_04","unit":"SL4","eiken":"4","en":"Thank you / for inviting me / to your birthday party.","ja":"誕生日パーティーに招待してくれてありがとう。","jaSlash":"ありがとう / 私を招待してくれて / あなたの誕生日パーティーに","focus":["Thank","inviting","party"],"vocab":"invite: 招待する","idiom":"Thank you for ~ing: 〜してくれてありがとう","grammar":"for の後ろは動名詞（inviting）。お礼 → 理由 の順で読む。"},
    {"id":"ss4_05","unit":"SL4","eiken":"4","en":"My sister is afraid of big dogs, / so she walks / on the other side of the street.","ja":"妹は大きな犬がこわいので、道の反対側を歩きます。","jaSlash":"妹は大きな犬がこわい / だから彼女は歩く / 道の反対側を","focus":["afraid","so","side"],"vocab":"side: 側 / street: 通り","idiom":"be afraid of ~: 〜をこわがる","grammar":"so の前が理由、後ろが結果。on the other side of ~ は「〜の反対側に」。"},
    {"id":"ss4_06","unit":"SL4","eiken":"4","en":"This bag is different from mine / because it has two pockets.","ja":"このかばんはポケットが2つあるので、私のものとは違います。","jaSlash":"このかばんは私のとは違う / ポケットが2つあるので","focus":["different","because","pockets"],"vocab":"pocket: ポケット","idiom":"be different from ~: 〜と違う","grammar":"because の後ろに理由が来る。前から「違う → なぜなら」と読む。"},
    {"id":"ss4_07","unit":"SL4","eiken":"4","en":"We are proud of our team / because it won the game / last Sunday.","ja":"この前の日曜日に試合に勝ったので、私たちはチームを誇りに思っています。","jaSlash":"私たちはチームを誇りに思う / 試合に勝ったので / この前の日曜日に","focus":["proud","won","last"],"vocab":"win→won: 勝つ / game: 試合","idiom":"be proud of ~: 〜を誇りに思う","grammar":"win の過去形は不規則変化の won。last Sunday が過去の目印。"},
    {"id":"ss4_08","unit":"SL4","eiken":"4","en":"If it is sunny tomorrow, / we will go / to the beach.","ja":"もし明日晴れたら、私たちは海辺へ行きます。","jaSlash":"もし明日晴れたら / 私たちは行く / 海辺へ","focus":["If","sunny","will"],"vocab":"sunny: 晴れた / beach: 浜辺","idiom":"go to the beach: 海辺へ行く","grammar":"if の中は未来のことでも現在形（is）。カンマまでが条件。"},
    {"id":"ss3_01","unit":"SL3","eiken":"3","en":"The river was famous for its fireflies, / but they disappeared / about thirty years ago.","ja":"その川はホタルで有名でしたが、約30年前にホタルは姿を消しました。","jaSlash":"その川はホタルで有名だった / しかしホタルは姿を消した / 約30年前に","focus":["famous","disappeared","ago"],"vocab":"firefly: ホタル / disappear: 消える","idiom":"be famous for ~: 〜で有名である","grammar":"but の後ろで状況が逆転する。they は fireflies を指す。"},
    {"id":"ss3_02","unit":"SL3","eiken":"3","en":"The students / who loved nature / started a project / to clean the river.","ja":"自然が大好きな生徒たちが、川をきれいにするプロジェクトを始めました。","jaSlash":"生徒たちは / 自然が大好きな / プロジェクトを始めた / 川をきれいにするための","focus":["who","started","project"],"vocab":"nature: 自然 / project: 計画","idiom":"","grammar":"主格の関係代名詞 who 〜 が students を説明。who のかたまりの後ろの動詞 started を見つける。to clean は project を説明する不定詞。"},
    {"id":"ss3_03","unit":"SL3","eiken":"3","en":"I have played the violin / since I was seven.","ja":"私は7歳のときからバイオリンを弾いています。","jaSlash":"私はずっとバイオリンを弾いている / 7歳のときから","focus":["have","played","since"],"vocab":"violin: バイオリン","idiom":"since ~: 〜以来","grammar":"現在完了の継続。since の後ろは「始まった時点」。"},
    {"id":"ss3_04","unit":"SL3","eiken":"3","en":"It is difficult / for me / to eat noodles / with chopsticks.","ja":"はしでめんを食べることは私にとって難しいです。","jaSlash":"難しい / 私にとって / めんを食べることは / はしで","focus":["It","for","to"],"vocab":"noodle: めん / chopsticks: はし","idiom":"It is ~ for A to ...: Aにとって…することは〜だ","grammar":"It は後ろの to eat 以下を指す形式主語。前から「難しい → だれに → 何が」と読む。"},
    {"id":"ss3_05","unit":"SL3","eiken":"3","en":"Could you teach me / how to use / this machine?","ja":"この機械の使い方を教えていただけますか。","jaSlash":"教えていただけますか / 使い方を / この機械の","focus":["Could","how","use"],"vocab":"machine: 機械","idiom":"how to ~: 〜のしかた","grammar":"teach ＋ 人 ＋ how to ~。Could you ~? は丁寧な依頼。"},
    {"id":"ss3_06","unit":"SL3","eiken":"3","en":"This temple / was built / about five hundred years ago.","ja":"このお寺は約500年前に建てられました。","jaSlash":"このお寺は / 建てられた / 約500年前に","focus":["was","built","ago"],"vocab":"temple: お寺 / build→built: 建てる","idiom":"about ~ years ago: 約〜年前に","grammar":"過去の受動態 was ＋ 過去分詞。「〜された」と前から訳す。"},
    {"id":"ss3_07","unit":"SL3","eiken":"3","en":"I don't know / what time / the museum opens / on Sundays.","ja":"私は日曜日に博物館が何時に開くのか知りません。","jaSlash":"私は知らない / 何時に / 博物館が開くのか / 日曜日に","focus":["know","what","opens"],"vocab":"museum: 博物館","idiom":"what time: 何時に","grammar":"間接疑問文は「疑問詞 ＋ 主語 ＋ 動詞」。does を入れず、opens と三単現になる。"},
    {"id":"ss3_08","unit":"SL3","eiken":"3","en":"He was so tired / that he went to bed / at nine.","ja":"彼はとても疲れていたので、9時に寝ました。","jaSlash":"彼はとても疲れていた / それで寝た / 9時に","focus":["so","tired","that"],"vocab":"tired: 疲れた","idiom":"so ~ that ...: とても〜なので…","grammar":"so ＋ 形容詞 ＋ that の that の前で区切り、「原因 → 結果」の順に読む。"},
    {"id":"ss5_09","unit":"SL5","eiken":"5","en":"I get up / at six thirty / on weekdays.","ja":"私は平日は6時半に起きます。","jaSlash":"私は起きます / 6時半に / 平日は","focus":["get","up","weekdays"],"vocab":"weekday: 平日","idiom":"get up: 起きる","grammar":"時刻の前は at。「平日に（毎週）」は on weekdays と複数形にする。"},
    {"id":"ss5_10","unit":"SL5","eiken":"5","en":"My sister / is playing the piano / in her room.","ja":"姉（妹）は自分の部屋でピアノをひいています。","jaSlash":"姉（妹）は / ピアノをひいている / 自分の部屋で","focus":["is","playing","piano"],"vocab":"piano: ピアノ / room: 部屋","idiom":"play the piano: ピアノをひく","grammar":"現在進行形は is ＋ 動詞の -ing 形。楽器の前には the をつける。"},
    {"id":"ss5_11","unit":"SL5","eiken":"5","en":"Please wash your hands / before lunch.","ja":"昼食の前に手を洗ってください。","jaSlash":"手を洗ってください / 昼食の前に","focus":["Please","wash","before"],"vocab":"hand: 手 / lunch: 昼食","idiom":"before lunch: 昼食の前に","grammar":"Please ＋ 動詞の原形 で始まるていねいな命令文。before の前で区切る。"},
    {"id":"ss5_12","unit":"SL5","eiken":"5","en":"There is a big tree / in front of my house.","ja":"私の家の前に大きな木があります。","jaSlash":"大きな木がある / 私の家の前に","focus":["There","is","front"],"vocab":"tree: 木 / house: 家","idiom":"in front of ~: 〜の前に","grammar":"There is ＋ 単数名詞。場所を表すかたまり（in front of ~）は後ろに置く。"},
    {"id":"ss5_13","unit":"SL5","eiken":"5","en":"My father / goes to work / by bus.","ja":"父はバスで仕事に行きます。","jaSlash":"父は / 仕事に行く / バスで","focus":["goes","work","bus"],"vocab":"work: 仕事 / bus: バス","idiom":"by bus: バスで","grammar":"主語が My father なので go に es をつけて goes。「by ＋ 乗り物」には a や the をつけない。"},
    {"id":"ss5_14","unit":"SL5","eiken":"5","en":"Do you have any pets / at home?","ja":"あなたは家でペットを飼っていますか。","jaSlash":"あなたはペットを飼っていますか / 家で","focus":["Do","have","pets"],"vocab":"pet: ペット","idiom":"at home: 家で","grammar":"疑問文では some ではなく any を使う。Do you ＋ 動詞の原形 ~?"},
    {"id":"ss5_15","unit":"SL5","eiken":"5","en":"It is cold today, / so please wear your coat.","ja":"今日は寒いので、コートを着てください。","jaSlash":"今日は寒い / だからコートを着てください","focus":["cold","so","wear"],"vocab":"cold: 寒い / coat: コート","idiom":"","grammar":"寒い・暑いは It を主語にする。so の前が理由、後ろがお願い。"},
    {"id":"ss5_16","unit":"SL5","eiken":"5","en":"What do you usually do / on Sunday afternoons?","ja":"あなたは日曜日の午後にふだん何をしますか。","jaSlash":"あなたはふだん何をしますか / 日曜日の午後に","focus":["What","usually","afternoons"],"vocab":"usually: ふだん / afternoon: 午後","idiom":"on Sunday afternoons: （毎週）日曜日の午後に","grammar":"usually は一般動詞の前に置く。2つ目の do は「する」という動詞。"},
    {"id":"ss5_17","unit":"SL5","eiken":"5","en":"How many books / do you have / in your bag?","ja":"あなたはかばんの中に本を何冊持っていますか。","jaSlash":"何冊の本を / あなたは持っていますか / かばんの中に","focus":["How","many","books"],"vocab":"book: 本 / bag: かばん","idiom":"How many ~?: いくつの〜","grammar":"How many の後ろは名詞の複数形（books）。そのあとに do you ＋ 動詞の原形 を続ける。"},
    {"id":"ss5_18","unit":"SL5","eiken":"5","en":"Ken and I / are in the same class.","ja":"ケンと私は同じクラスです。","jaSlash":"ケンと私は / 同じクラスです","focus":["Ken","are","same"],"vocab":"same: 同じ / class: クラス","idiom":"the same ~: 同じ〜","grammar":"主語が2人（Ken and I）なので be動詞は are。same の前には the をつける。"},
    {"id":"ss5_19","unit":"SL5","eiken":"5","en":"She speaks English / very well.","ja":"彼女は英語をとても上手に話します。","jaSlash":"彼女は英語を話す / とても上手に","focus":["speaks","English","well"],"vocab":"speak: 話す","idiom":"very well: とても上手に","grammar":"主語が She なので speak に s をつける。very well は文の最後に置く。"},
    {"id":"ss5_20","unit":"SL5","eiken":"5","en":"Don't run / in the classroom.","ja":"教室で走ってはいけません。","jaSlash":"走ってはいけない / 教室で","focus":["Don't","run","classroom"],"vocab":"run: 走る / classroom: 教室","idiom":"","grammar":"否定の命令文は Don't ＋ 動詞の原形。場所（in the classroom）は後ろに置く。"},
    {"id":"ss5_21","unit":"SL5","eiken":"5","en":"My grandparents / live in a small town / near the sea.","ja":"私の祖父母は海の近くの小さな町に住んでいます。","jaSlash":"私の祖父母は / 小さな町に住んでいる / 海の近くの","focus":["live","town","near"],"vocab":"grandparents: 祖父母 / town: 町","idiom":"live in ~: 〜に住んでいる","grammar":"主語が複数（grandparents）なので live に s をつけない。near the sea は town を後ろから説明する。"},
    {"id":"ss5_22","unit":"SL5","eiken":"5","en":"I often go to the library / with my friends.","ja":"私はよく友だちと図書館へ行きます。","jaSlash":"私はよく図書館へ行く / 友だちと","focus":["often","library","with"],"vocab":"library: 図書館 / often: よく","idiom":"go to ~: 〜へ行く","grammar":"often は一般動詞 go の前に置く。with ＋ 人 で「〜と一緒に」。"},
    {"id":"ss5_23","unit":"SL5","eiken":"5","en":"Look at that bird / on the roof.","ja":"屋根の上のあの鳥を見て。","jaSlash":"あの鳥を見て / 屋根の上の","focus":["Look","bird","roof"],"vocab":"bird: 鳥 / roof: 屋根","idiom":"look at ~: 〜を見る","grammar":"動詞の原形で始まる命令文。on the roof は bird を後ろから説明する。"},
    {"id":"ss5_24","unit":"SL5","eiken":"5","en":"What time / do you go to bed / every night?","ja":"あなたは毎晩何時に寝ますか。","jaSlash":"何時に / あなたは寝ますか / 毎晩","focus":["What","time","bed"],"vocab":"night: 夜","idiom":"go to bed: 寝る","grammar":"What time を文の先頭に置き、do you ＋ 動詞の原形 を続ける。"},
    {"id":"ss4_09","unit":"SL4","eiken":"4","en":"I went to the library / to borrow some books / yesterday.","ja":"私は昨日、本を借りるために図書館へ行きました。","jaSlash":"私は図書館へ行った / 本を借りるために / 昨日","focus":["went","to","borrow"],"vocab":"library: 図書館 / borrow: 借りる","idiom":"go to ~: 〜へ行く","grammar":"go の過去形は不規則変化の went。to borrow は「借りるために」と目的を表す不定詞。"},
    {"id":"ss4_10","unit":"SL4","eiken":"4","en":"When I got home, / my mother was cooking dinner.","ja":"私が家に帰ったとき、母は夕食を作っていました。","jaSlash":"私が家に帰ったとき / 母は夕食を作っていた","focus":["When","got","was"],"vocab":"dinner: 夕食","idiom":"get home: 帰宅する","grammar":"When ~ のかたまりで時を表す。was ＋ -ing は過去進行形（その時していた最中の動作）。"},
    {"id":"ss4_11","unit":"SL4","eiken":"4","en":"My brother is taller / than my father.","ja":"兄（弟）は父よりも背が高いです。","jaSlash":"兄（弟）はより背が高い / 父よりも","focus":["taller","than","father"],"vocab":"tall: 背が高い","idiom":"","grammar":"比較級は形容詞に er（tall → taller）。than の前で区切り、比べる相手を後ろで読む。"},
    {"id":"ss4_12","unit":"SL4","eiken":"4","en":"This is the most popular restaurant / in our town.","ja":"これは私たちの町でいちばん人気のあるレストランです。","jaSlash":"これはいちばん人気のあるレストランです / 私たちの町で","focus":["most","popular","in"],"vocab":"popular: 人気のある / restaurant: レストラン","idiom":"","grammar":"長い形容詞の最上級は the most ＋ 形容詞。範囲を表す「〜の中で」は場所なら in。"},
    {"id":"ss4_13","unit":"SL4","eiken":"4","en":"We are going to visit / our grandparents / next weekend.","ja":"私たちは来週末に祖父母を訪ねる予定です。","jaSlash":"私たちは訪ねる予定だ / 祖父母を / 来週末に","focus":["going","visit","next"],"vocab":"visit: 訪ねる / grandparents: 祖父母","idiom":"be going to ~: 〜する予定だ","grammar":"be going to ＋ 動詞の原形 で予定を表す。next weekend の前に on はつけない。"},
    {"id":"ss4_14","unit":"SL4","eiken":"4","en":"You must finish your homework / before you watch TV.","ja":"テレビを見る前に宿題を終えなければなりません。","jaSlash":"あなたは宿題を終えなければならない / テレビを見る前に","focus":["must","finish","before"],"vocab":"finish: 終える / homework: 宿題","idiom":"","grammar":"must ＋ 動詞の原形 で「〜しなければならない」。before の後ろに主語＋動詞が続く。"},
    {"id":"ss4_15","unit":"SL4","eiken":"4","en":"I enjoyed talking / with my friends / at the party.","ja":"私はパーティーで友だちと話すのを楽しみました。","jaSlash":"私は話すのを楽しんだ / 友だちと / パーティーで","focus":["enjoyed","talking","party"],"vocab":"party: パーティー","idiom":"enjoy ~ing: 〜するのを楽しむ","grammar":"enjoy の後ろは動名詞（talking）。to talk にしない。"},
    {"id":"ss4_16","unit":"SL4","eiken":"4","en":"I have to get up early tomorrow / because I have a math test.","ja":"数学のテストがあるので、私は明日早く起きなければなりません。","jaSlash":"私は明日早く起きなければならない / 数学のテストがあるので","focus":["have","to","because"],"vocab":"early: 早く / math: 数学","idiom":"have to ~: 〜しなければならない","grammar":"have to ＋ 動詞の原形。because の後ろに理由が来る。"},
    {"id":"ss4_17","unit":"SL4","eiken":"4","en":"Would you like / something to drink?","ja":"何か飲み物はいかがですか。","jaSlash":"いかがですか / 何か飲むものは","focus":["Would","like","something"],"vocab":"drink: 飲む","idiom":"Would you like ~?: 〜はいかがですか","grammar":"to drink が something を後ろから説明する不定詞（飲むための何か）。"},
    {"id":"ss4_18","unit":"SL4","eiken":"4","en":"There was a big festival / in our town / last Saturday.","ja":"この前の土曜日、私たちの町で大きなお祭りがありました。","jaSlash":"大きなお祭りがあった / 私たちの町で / この前の土曜日に","focus":["There","was","last"],"vocab":"festival: お祭り / town: 町","idiom":"","grammar":"過去のことなので There is が There was になる。last Saturday の前に on はつけない。"},
    {"id":"ss4_19","unit":"SL4","eiken":"4","en":"Playing soccer / with my friends / is a lot of fun.","ja":"友だちとサッカーをすることはとても楽しいです。","jaSlash":"サッカーをすることは / 友だちと / とても楽しい","focus":["Playing","is","fun"],"vocab":"fun: 楽しみ","idiom":"a lot of fun: とても楽しいこと","grammar":"動名詞（Playing ~）が主語のときは単数扱いなので be動詞は is。"},
    {"id":"ss4_20","unit":"SL4","eiken":"4","en":"I want to be a doctor / to help sick people / in the future.","ja":"私は将来、病気の人を助けるために医者になりたいです。","jaSlash":"私は医者になりたい / 病気の人を助けるために / 将来","focus":["want","be","help"],"vocab":"doctor: 医者 / sick: 病気の","idiom":"in the future: 将来","grammar":"want to be ＋ 名詞 で「〜になりたい」。2つ目の to help は「助けるために」と目的を表す。"},
    {"id":"ss4_21","unit":"SL4","eiken":"4","en":"Mike didn't come to school yesterday / because he had a bad cold.","ja":"マイクはひどいかぜをひいていたので、昨日学校に来ませんでした。","jaSlash":"マイクは昨日学校に来なかった / ひどいかぜをひいていたので","focus":["didn't","because","cold"],"vocab":"cold: かぜ / bad: ひどい","idiom":"have a cold: かぜをひいている","grammar":"過去の否定文は didn't ＋ 動詞の原形（came にしない）。have の過去形は had。"},
    {"id":"ss4_22","unit":"SL4","eiken":"4","en":"Which do you like better, / summer or winter?","ja":"あなたは夏と冬では、どちらのほうが好きですか。","jaSlash":"あなたはどちらのほうが好きですか / 夏と冬では","focus":["Which","better","or"],"vocab":"summer: 夏 / winter: 冬","idiom":"like A better: Aのほうが好きだ","grammar":"Which ~ better, A or B? で2つを比べてたずねる。答えは I like summer better. の形。"},
    {"id":"ss4_23","unit":"SL4","eiken":"4","en":"My father bought me / a new bike / for my birthday.","ja":"父は誕生日に私に新しい自転車を買ってくれました。","jaSlash":"父は私に買ってくれた / 新しい自転車を / 私の誕生日に","focus":["bought","me","bike"],"vocab":"bike: 自転車 / birthday: 誕生日","idiom":"","grammar":"buy ＋ 人 ＋ 物 の語順（SVOO）。buy の過去形は不規則変化の bought。"},
    {"id":"ss4_24","unit":"SL4","eiken":"4","en":"It will be sunny / in the morning, / but it will rain / in the afternoon.","ja":"午前中は晴れますが、午後は雨が降るでしょう。","jaSlash":"晴れるでしょう / 午前中は / しかし雨が降るでしょう / 午後は","focus":["will","sunny","rain"],"vocab":"sunny: 晴れた / rain: 雨が降る","idiom":"in the morning: 午前中に","grammar":"will ＋ 動詞の原形 で未来を表す。天気の主語は It。but の後ろで天気が変わる。"},
    {"id":"ss3_09","unit":"SL3","eiken":"3","en":"Have you ever seen / a koala / in a zoo?","ja":"あなたは動物園でコアラを見たことがありますか。","jaSlash":"あなたは見たことがありますか / コアラを / 動物園で","focus":["Have","ever","seen"],"vocab":"koala: コアラ / zoo: 動物園","idiom":"","grammar":"経験をたずねる現在完了 Have you ever ＋ 過去分詞 ~?。see の過去分詞は seen。"},
    {"id":"ss3_10","unit":"SL3","eiken":"3","en":"I have just finished / cleaning my room, / so I can go out / with you now.","ja":"私はちょうど部屋の掃除を終えたところなので、今あなたと出かけられます。","jaSlash":"私はちょうど終えたところだ / 部屋を掃除することを / だから出かけられる / 今あなたと","focus":["have","just","finished"],"vocab":"clean: 掃除する / go out: 出かける","idiom":"finish ~ing: 〜し終える","grammar":"現在完了の完了用法 have just ＋ 過去分詞。finish の後ろは動名詞（cleaning）。"},
    {"id":"ss3_11","unit":"SL3","eiken":"3","en":"English is spoken / in many countries / around the world.","ja":"英語は世界中の多くの国で話されています。","jaSlash":"英語は話されている / 多くの国で / 世界中の","focus":["is","spoken","countries"],"vocab":"country: 国 / world: 世界","idiom":"around the world: 世界中で","grammar":"受動態は be動詞 ＋ 過去分詞。speak の過去分詞は spoken。"},
    {"id":"ss3_12","unit":"SL3","eiken":"3","en":"The book / which I bought yesterday / is very interesting.","ja":"私が昨日買った本はとてもおもしろいです。","jaSlash":"その本は / 私が昨日買った / とてもおもしろい","focus":["which","bought","is"],"vocab":"interesting: おもしろい","idiom":"","grammar":"目的格の関係代名詞 which ~ が book を後ろから説明。which のかたまりの後ろの動詞 is を見つける。"},
    {"id":"ss3_13","unit":"SL3","eiken":"3","en":"The boy / playing the guitar / over there / is my cousin.","ja":"向こうでギターをひいている男の子は私のいとこです。","jaSlash":"その男の子は / ギターをひいている / 向こうで / 私のいとこだ","focus":["playing","guitar","cousin"],"vocab":"cousin: いとこ / guitar: ギター","idiom":"over there: 向こうで","grammar":"現在分詞のかたまり（playing ~）が boy を後ろから説明。主語の動詞は is。"},
    {"id":"ss3_14","unit":"SL3","eiken":"3","en":"This is a picture / taken by my grandfather / fifty years ago.","ja":"これは50年前に祖父が撮った写真です。","jaSlash":"これは写真だ / 祖父によって撮られた / 50年前に","focus":["picture","taken","ago"],"vocab":"picture: 写真 / grandfather: 祖父","idiom":"take a picture: 写真を撮る","grammar":"過去分詞のかたまり（taken by ~）が picture を後ろから説明。take の過去分詞は taken。"},
    {"id":"ss3_15","unit":"SL3","eiken":"3","en":"My mother asked me / to buy some milk / on my way home.","ja":"母は私に、帰り道で牛乳を買ってくるように頼みました。","jaSlash":"母は私に頼んだ / 牛乳を買うように / 帰り道で","focus":["asked","me","to"],"vocab":"milk: 牛乳","idiom":"on one's way home: 帰り道で","grammar":"ask ＋ 人 ＋ to ＋ 動詞の原形 で「人に〜するように頼む」。to の前で区切る。"},
    {"id":"ss3_16","unit":"SL3","eiken":"3","en":"This box is too heavy / for me / to carry.","ja":"この箱は重すぎて私には運べません。","jaSlash":"この箱は重すぎる / 私にとって / 運ぶには","focus":["too","heavy","carry"],"vocab":"heavy: 重い / carry: 運ぶ","idiom":"too ~ for A to ...: Aが…するには〜すぎる","grammar":"too ＋ 形容詞 ＋ for ＋ 人 ＋ to ＋ 動詞の原形。「〜すぎて…できない」と前から訳す。"},
    {"id":"ss3_17","unit":"SL3","eiken":"3","en":"I want to know / why she was absent / from school today.","ja":"私は、彼女が今日なぜ学校を休んだのか知りたいです。","jaSlash":"私は知りたい / なぜ彼女が休んだのか / 今日学校を","focus":["know","why","absent"],"vocab":"absent: 休んでいる","idiom":"be absent from ~: 〜を休んでいる","grammar":"間接疑問は「疑問詞 ＋ 主語 ＋ 動詞」の語順。why was she にしない。"},
    {"id":"ss3_18","unit":"SL3","eiken":"3","en":"We have lived / in this town / for ten years.","ja":"私たちは10年間この町に住んでいます。","jaSlash":"私たちはずっと住んでいる / この町に / 10年間","focus":["have","lived","for"],"vocab":"town: 町","idiom":"for ~ years: 〜年間","grammar":"現在完了の継続。for の後ろは期間（since の後ろは始まった時点）。"},
    {"id":"ss3_19","unit":"SL3","eiken":"3","en":"I want you / to come to my house / next Sunday.","ja":"来週の日曜日、あなたに私の家に来てほしいです。","jaSlash":"私はあなたにしてほしい / 私の家に来ることを / 来週の日曜日に","focus":["want","you","to"],"vocab":"house: 家","idiom":"want A to ~: Aに〜してほしい","grammar":"want ＋ 人 ＋ to ＋ 動詞の原形。to 以下の動作をするのは you。"},
    {"id":"ss3_20","unit":"SL3","eiken":"3","en":"I have a friend / who can speak three languages.","ja":"私には3つの言語を話せる友だちがいます。","jaSlash":"私には友だちがいる / 3つの言語を話せる","focus":["friend","who","languages"],"vocab":"language: 言語","idiom":"","grammar":"主格の関係代名詞 who ~ が、目的語の a friend を後ろから説明している。"},
    {"id":"ss3_21","unit":"SL3","eiken":"3","en":"The festival is held / every August / in this city.","ja":"その祭りはこの市で毎年8月に開かれます。","jaSlash":"その祭りは開かれる / 毎年8月に / この市で","focus":["is","held","every"],"vocab":"festival: 祭り / city: 市","idiom":"be held: 開かれる・開催される","grammar":"受動態 is ＋ 過去分詞。hold の過去分詞は held。every August の前に in はつけない。"},
    {"id":"ss3_22","unit":"SL3","eiken":"3","en":"I'm looking for a bag / that is light / and easy to carry.","ja":"私は軽くて持ち運びやすいかばんを探しています。","jaSlash":"私はかばんを探している / 軽くて / 持ち運びやすい","focus":["looking","that","easy"],"vocab":"light: 軽い / carry: 運ぶ","idiom":"look for ~: 〜を探す","grammar":"主格の関係代名詞 that ~ が bag を説明。easy to carry は「運ぶのが簡単な」。"},
    {"id":"ss3_23","unit":"SL3","eiken":"3","en":"Do you know / who wrote this story?","ja":"あなたはだれがこの物語を書いたか知っていますか。","jaSlash":"あなたは知っていますか / だれがこの物語を書いたか","focus":["know","who","wrote"],"vocab":"story: 物語 / write→wrote: 書く","idiom":"","grammar":"疑問詞 who が主語のときの間接疑問は、「who ＋ 動詞」のふつうの語順のまま続く。"},
    {"id":"ss3_24","unit":"SL3","eiken":"3","en":"I have never eaten / such a big pizza / before.","ja":"私はこんなに大きなピザを一度も食べたことがありません。","jaSlash":"私は一度も食べたことがない / こんなに大きなピザを / 以前に","focus":["never","eaten","such"],"vocab":"pizza: ピザ","idiom":"such a ~: こんなに〜な","grammar":"経験を否定する現在完了 have never ＋ 過去分詞。eat の過去分詞は eaten。"}
  ];

  const exported = {
    UNITS,
    BASE_SENTENCES,
    EIKEN3_SENTENCES,
    SCORE_PHRASES,
    SCORE_SHORT_SENTENCES,
    UNIT_GUIDES,
    WORD_SYLLABLES,
    SHUNKAN_PATTERNS,
    SHUNKAN_FREE_TOPICS,
    EIKEN5_FULL_VOCAB,
    G5_RAPID_QA,
    G5_PALETTE_FRAMES,
    G5_ROLEPLAY_SCENES,
    EIKEN4_FULL_VOCAB,
    EIKEN3_FULL_VOCAB,
    P24_EXTRA_IRREG,
    P30_OPT_DICT,
    P46_G4_EXTRA,
    P46_G3_EXTRA,
    P46_TRANSITIVE_SAFE,
    P46_IDIOM_EX,
    P32_COMMON_TYPOS,
    VOCAB_EXAMPLE_SENTENCES,
    SLASH_SENTENCES
  };
  if (typeof window !== 'undefined') window.EIGO_FLOW_VOCAB_BANKS = exported;
  if (typeof globalThis !== 'undefined') globalThis.EIGO_FLOW_VOCAB_BANKS = exported;
})();
