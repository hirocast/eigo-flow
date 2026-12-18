/* Eigo Flow — Phase 100 + 119 + 122 + 127: Graded Parallel-Translation Story Readers (36 Stories / 4,500+ Words) & ORT Slash-Reading Engine (K10) */
(function (root) {
  'use strict';

  const STORY_READERS = [
    // ================= Grade 5 (3 stories — Phase 100) =================
    {
      id: 'sr5_1',
      grade: '5',
      title: 'Momo the Helpful Cat',
      titleJa: 'お手伝いねこのモモ',
      theme: 'be動詞・一般動詞・すきなこと',
      sentences: [
        { en: 'Momo is a small white cat.', ja: 'モモは小さな白いねこです。' },
        { en: 'She lives with Yumi and her mother in a quiet house.', ja: 'モモはユミとお母さんと静かな家に住んでいます。' },
        { en: 'Every morning, Momo wakes up at six thirty.', ja: '毎朝、モモは6時半に起きます。' },
        { en: 'She jumps on Yumi\'s bed and says, "Meow!"', ja: 'モモはユミのベッドに飛び乗って「ニャー！」と鳴きます。' },
        { en: 'Yumi smiles and gets up quickly.', ja: 'ユミはにっこりしてすぐに起きます。' },
        { en: 'After breakfast, Yumi walks to school with her friends.', ja: '朝食のあと、ユミは友だちと学校へ歩いて行きます。' },
        { en: 'Momo waits near the window and watches the birds.', ja: 'モモは窓の近くで待ちながら鳥を見ています。' },
        { en: 'In the evening, Yumi plays the piano and Momo listens happily.', ja: '夕方、ユミがピアノを弾くと、モモはうれしそうに聴きます。' }
      ],
      quiz: {
        q: 'What does Momo do every morning?',
        opts: ['She wakes Yumi up.', 'She walks to school.', 'She plays the piano.', 'She cooks breakfast.'],
        ans: 0,
        exp: '本文に "Momo wakes up at six thirty. She jumps on Yumi\'s bed..." とあり、毎朝ユミを起こしています。'
      }
    },
    {
      id: 'sr5_2',
      grade: '5',
      title: 'A Sunny Sunday at the Park',
      titleJa: '晴れた日曜日の公園',
      theme: '現在進行形・can・家族の休日',
      sentences: [
        { en: 'Today is a warm and sunny Sunday.', ja: '今日は暖かくて晴れた日曜日です。' },
        { en: 'Ken and his sister Hana are at the big park near the station.', ja: 'ケンと妹のハナは駅の近くの大きな公園にいます。' },
        { en: 'Many people are enjoying the nice weather.', ja: 'たくさんの人がよい天気を楽しんでいます。' },
        { en: 'Two boys are playing soccer on the green grass.', ja: '2人の男の子が緑の芝生の上でサッカーをしています。' },
        { en: 'Hana can ride her new bicycle very fast now.', ja: 'ハナは今、新しい自転車にとても速く乗ることができます。' },
        { en: 'Ken is taking pictures of the yellow flowers with his camera.', ja: 'ケンはカメラで黄色い花の写真を撮っています。' },
        { en: 'At noon, their father brings sandwiches and cold orange juice.', ja: '正午に、お父さんがサンドイッチと冷たいオレンジジュースを持ってきます。' },
        { en: 'They sit under a tall tree and eat lunch together.', ja: '彼らは背の高い木の下に座って一緒に昼食を食べます。' }
      ],
      quiz: {
        q: 'What is Ken doing at the park?',
        opts: ['He is riding a bicycle.', 'He is playing soccer.', 'He is taking pictures of flowers.', 'He is making sandwiches.'],
        ans: 2,
        exp: '本文に "Ken is taking pictures of the yellow flowers with his camera." とあります。'
      }
    },
    {
      id: 'sr5_3',
      grade: '5',
      title: 'The Library Treasure',
      titleJa: '図書館のたからもの',
      theme: '疑問詞・曜日・学校生活',
      sentences: [
        { en: 'Every Wednesday after school, Saki goes to the school library.', ja: '毎週水曜日の放課後、サキは学校の図書館へ行きます。' },
        { en: 'She loves books about animals and space.', ja: '彼女は動物や宇宙についての本が大好きです。' },
        { en: 'Today, she finds an old picture book on the top shelf.', ja: '今日、彼女は一番上の棚で古い絵本を見つけます。' },
        { en: '"Whose book is this?" she asks the librarian, Ms. Kato.', ja: '「これは誰の本ですか？」と彼女は司書の加藤先生に尋ねます。' },
        { en: 'Ms. Kato smiles and says, "It is a special book from thirty years ago."', ja: '加藤先生は微笑んで「30年前の特別な本ですよ」と言います。' },
        { en: 'Inside the book, there are colorful maps of the stars.', ja: '本の中には、星の色鮮やかな地図が載っています。' },
        { en: 'Saki borrows the book and shows it to her brother at home.', ja: 'サキはその本を借りて、家で兄に見せます。' },
        { en: 'Now both of them want to look at the night sky tonight.', ja: '今、2人とも今夜の夜空を見てみたいと思っています。' }
      ],
      quiz: {
        q: 'When does Saki go to the school library?',
        opts: ['Every Monday morning', 'Every Wednesday after school', 'Every Friday at noon', 'Every Sunday evening'],
        ans: 1,
        exp: '第1文に "Every Wednesday after school, Saki goes to the school library." とあります。'
      }
    },

    // ================= Grade 4 (3 stories — Phase 100) =================
    {
      id: 'sr4_1',
      grade: '4',
      title: 'The Lost Map in Kyoto',
      titleJa: '京都でなくした地図',
      theme: '過去形・接続詞 when / because',
      sentences: [
        { en: 'Last summer, Riku visited Kyoto with his grandparents.', ja: '去年の夏、リクは祖父母と一緒に京都を訪れました。' },
        { en: 'They wanted to see a famous temple with a beautiful garden.', ja: '彼らは美しい庭園のある有名なお寺を見たかったのです。' },
        { en: 'When they got off the bus, Riku looked in his bag.', ja: 'バスを降りたとき、リクはかばんの中を見ました。' },
        { en: 'He was surprised because his paper map was not there!', ja: '紙の地図がなかったので、彼は驚きました！' },
        { en: 'A kind woman near the bus stop saw his worried face.', ja: 'バス停の近くにいた親切な女性が、彼の困った顔に気づきました。' },
        { en: 'She asked, "Do you need help?" and showed them the way.', ja: '彼女は「助けが必要ですか？」と尋ね、道を教えてくれました。' },
        { en: 'Ten minutes later, they arrived at the temple safely.', ja: '10分後、彼らは無事にお寺に到着しました。' },
        { en: 'Riku learned that asking for help can make a trip even warmer.', ja: 'リクは助けを求めることで旅がもっと温かくなると学びました。' }
      ],
      quiz: {
        q: 'Why was Riku surprised when he got off the bus?',
        opts: ['The bus was very late.', 'His paper map was not in his bag.', 'The temple was closed.', 'It started to rain heavily.'],
        ans: 1,
        exp: '本文に "He was surprised because his paper map was not there!" とあります。'
      }
    },
    {
      id: 'sr4_2',
      grade: '4',
      title: 'Our Class Science Robot',
      titleJa: 'クラスの科学ロボット',
      theme: '未来表現 will / be going to・不定詞',
      sentences: [
        { en: 'Next month, our school is going to have a big science fair.', ja: '来月、私たちの学校で大きな科学発表会が開かれます。' },
        { en: 'My team decided to build a small robot to clean the classroom floor.', ja: '私のチームは教室の床を掃除するための小さなロボットを作ることにしました。' },
        { en: 'At first, the robot did not move straight and hit the desks.', ja: '最初は、ロボットはまっすぐ動かず机にぶつかりました。' },
        { en: 'We stayed after school to fix the wheels and check the sensors.', ja: '私たちは車輪を直しセンサーを確認するため、放課後に残りました。' },
        { en: 'Yesterday, our robot finally picked up every piece of paper on the floor!', ja: '昨日、ついに私たちのロボットは床の紙くずを全部拾い上げました！' },
        { en: 'Tomorrow we will paint the robot blue and give it a cool name.', ja: '明日、私たちはロボットを青く塗ってかっこいい名前をつけます。' },
        { en: 'I think many younger students will enjoy watching it work.', ja: '多くの下級生がロボットの動く様子を楽しんでくれると思います。' },
        { en: 'Working together made a hard project fun for all of us.', ja: '協力して取り組むことで、難しい課題もみんなにとって楽しいものになりました。' }
      ],
      quiz: {
        q: 'What is the team going to do tomorrow?',
        opts: ['Buy a new desk', 'Paint the robot blue and name it', 'Cancel the science fair', 'Clean the gym floor'],
        ans: 1,
        exp: '本文に "Tomorrow we will paint the robot blue and give it a cool name." とあります。'
      }
    },
    {
      id: 'sr4_3',
      grade: '4',
      title: 'The Fastest Runner in Town',
      titleJa: '町で一番速いランナー',
      theme: '比較級・最上級・助動詞 must / should',
      sentences: [
        { en: 'Aoi was not a fast runner when she was in elementary school.', ja: 'アオイは小学生のころ、走るのが速くありませんでした。' },
        { en: 'However, she loved running outside more than anything else.', ja: 'しかし、彼女は外を走ることが何よりも大好きでした。' },
        { en: 'Every morning, she ran a little farther than the day before.', ja: '毎朝、彼女は前の日より少しだけ遠くまで走りました。' },
        { en: 'Her coach told her, "You should keep a steady pace and breathe deeply."', ja: 'コーチは彼女に「一定のペースを保って深く呼吸すべきだよ」と言いました。' },
        { en: 'By autumn, Aoi became much stronger and faster than last year.', ja: '秋までに、アオイは去年よりずっとたくましく速くなりました。' },
        { en: 'On the day of the town race, over fifty junior high students joined.', ja: '町のマラソン大会の日、50人以上の中学生が参加しました。' },
        { en: 'In the final 200 meters, Aoi gave her best and crossed the line first.', ja: '最後の200メートルで、アオイは全力を出し切り1位でゴールしました。' },
        { en: 'She knew that daily practice is the greatest secret to success.', ja: '彼女は毎日の練習こそが成功への一番の秘訣だと知りました。' }
      ],
      quiz: {
        q: 'What did Aoi\'s coach tell her to do?',
        opts: ['Run only on weekends', 'Keep a steady pace and breathe deeply', 'Stop running in autumn', 'Run faster than fifty people on day one'],
        ans: 1,
        exp: '本文に "You should keep a steady pace and breathe deeply." とあります。'
      }
    },

    // ================= Grade 3 (3 stories — Phase 100) =================
    {
      id: 'sr3_1',
      grade: '3',
      title: 'The Bridge Built by Students',
      titleJa: '生徒たちが架けた橋',
      theme: '受動態・現在完了',
      sentences: [
        { en: 'A small wooden bridge in our town has been used by local people for over fifty years.', ja: '私たちの町の小さな木造の橋は、50年以上もの間、地元の人々に使われてきました。' },
        { en: 'Last year, the bridge was damaged by a strong typhoon.', ja: '去年、その橋は強い台風によって傷んでしまいました。' },
        { en: 'Since then, elementary school children have had to take a much longer road to school.', ja: 'それ以来、小学生たちは学校へ行くのにもっと遠い道を通らなければなりませんでした。' },
        { en: 'When our junior high school heard about this problem, a volunteer club was started.', ja: '私たちの中学校がこの問題を聞いたとき、ボランティア部が立ち上げられました。' },
        { en: 'More than eighty students have worked with local carpenters every Saturday.', ja: '80人以上の生徒が毎週土曜日、地元の職人さんたちと一緒に作業してきました。' },
        { en: 'New boards were painted carefully, and colorful signs were placed near the river.', ja: '新しい板が丁寧に塗られ、川の近くにカラフルな案内板が設置されました。' },
        { en: 'Today, the bridge was finally reopened, and everyone cheered together.', ja: '今日、ついに橋が再開通され、みんなで一緒に歓声を上げました。' },
        { en: 'We have learned that even young students can make a real difference.', ja: '若い生徒たちでも本物の変化を起こせるのだと、私たちは学びました。' }
      ],
      quiz: {
        q: 'Why did elementary school children have to take a longer road?',
        opts: ['The bridge was damaged by a typhoon.', 'The river was too dry.', 'The school moved to another town.', 'The volunteer club closed the road.'],
        ans: 0,
        exp: '本文に "Last year, the bridge was damaged by a strong typhoon. Since then..." と受動態で理由が述べられています。'
      }
    },
    {
      id: 'sr3_2',
      grade: '3',
      title: 'A Letter That Changed the Town',
      titleJa: '町を変えた一通の手紙',
      theme: '関係代名詞・分詞の後置修飾',
      sentences: [
        { en: 'Near our station, there was an empty park filled with tall weeds.', ja: '私たちの駅の近くに、背の高い雑草で覆われた空き公園がありました。' },
        { en: 'Few people visited the park that looked dark and lonely.', ja: '暗くて寂しそうに見えるその公園を訪れる人はほとんどいませんでした。' },
        { en: 'One day, a girl named Mio wrote a letter to the city office.', ja: 'ある日、ミオという名前の少女が市役所へ手紙を書きました。' },
        { en: 'She shared an idea which could turn the empty space into a flower garden.', ja: '彼女はその空き地を花壇に変えられるアイデアを伝えました。' },
        { en: 'The mayor, who read her letter carefully, invited Mio to a town meeting.', ja: '彼女の手紙を丁寧に読んだ市長は、ミオを町の会議に招待しました。' },
        { en: 'Soon, neighbors carrying shovels and flower seeds gathered on Sunday morning.', ja: 'まもなく、シャベルや花の種を持った近所の人たちが日曜の朝に集まりました。' },
        { en: 'Now, the park covered with bright tulips is a place loved by both children and seniors.', ja: '今や明るいチューリップに覆われた公園は、子どもにも高齢者にも愛される場所です。' },
        { en: 'Everything began with a single letter written by one brave student.', ja: 'すべては1人の勇気ある生徒によって書かれた一通の手紙から始まりました。' }
      ],
      quiz: {
        q: 'What did the mayor do after reading Mio\'s letter?',
        opts: ['He closed the station.', 'He invited Mio to a town meeting.', 'He moved the park to another city.', 'He planted trees alone.'],
        ans: 1,
        exp: '本文に "The mayor, who read her letter carefully, invited Mio to a town meeting." とあります。'
      }
    },
    {
      id: 'sr3_3',
      grade: '3',
      title: 'Dreams Beyond the Sea',
      titleJa: '海の向こうの夢',
      theme: '間接疑問文・接続詞 if / that・将来への夢',
      sentences: [
        { en: 'Two years ago, Daiki did not know why he should study English.', ja: '2年前、ダイキはなぜ英語を勉強すべきなのか分かりませんでした。' },
        { en: 'He thought that English was only a subject for school tests.', ja: '彼は英語は学校のテストのためだけの教科だと思っていました。' },
        { en: 'Then, an exchange student from Australia visited his school for a week.', ja: 'そのとき、オーストラリアからの留学生が1週間彼の学校を訪れました。' },
        { en: 'Daiki wondered if he could explain Japanese festivals in simple English.', ja: 'ダイキは日本の祭りをやさしい英語で説明できるかどうか気になりました。' },
        { en: 'Even though he made some mistakes, the visitor listened with a big smile.', ja: 'いくつか間違いはありましたが、留学生は大きな笑顔で聞いてくれました。' },
        { en: 'When they talked about their favorite music, Daiki realized how exciting English really is.', ja: '好きな音楽について話したとき、ダイキは英語が本当はどれほどワクワクするものか気づきました。' },
        { en: 'Since that day, he has practiced reading aloud for ten minutes every night.', ja: 'あの日以来、彼は毎晩10分間音読の練習を続けています。' },
        { en: 'Now he knows what he wants to do: he hopes to work with people around the world.', ja: '今、彼は自分のやりたいことが分かっています。世界中の人々と一緒に働くことが夢なのです。' }
      ],
      quiz: {
        q: 'What changed Daiki\'s mind about studying English?',
        opts: ['Passing a hard math test', 'Talking with an exchange student from Australia', 'Reading a thick dictionary', 'Moving to another prefecture'],
        ans: 1,
        exp: '本文でオーストラリアからの留学生と英語で話し、英語の楽しさに気づいたことが転機として描かれています。'
      }
    },

    // ================= Phase 119 Expansion (+9 stories across Grades 5/4/3) =================
    {"id":"sr5_4","grade":"5","title":"Grandpa's Vegetable Garden","titleJa":"おじいちゃんの野菜ばたけ","theme":"季節・食べ物・数の表現","sentences":[{"en":"My grandfather has a small garden behind his house.","ja":"わたしのおじいちゃんは家のうしろに小さな畑を持っています。"},{"en":"He grows red tomatoes, green cucumbers, and sweet corn there.","ja":"おじいちゃんはそこで赤いトマトや緑のきゅうり、甘いとうもろこしを育てています。"},{"en":"Every Saturday morning, I visit him and help water the plants.","ja":"毎週土曜日の朝、わたしはおじいちゃんを訪ねて植物に水をやるのを手伝います。"},{"en":"In summer, the sun is very bright and the vegetables grow fast.","ja":"夏は太陽がとてもまぶしく、野菜がぐんぐん育ちます。"},{"en":"Today, we picked twelve big tomatoes and put them in a basket.","ja":"今日、わたしたちは大きなトマトを12個つんでかごに入れました。"},{"en":"Grandma washes them with cold water in the kitchen.","ja":"おばあちゃんが台所でそれらを冷たい水で洗います。"},{"en":"We eat a fresh salad together for lunch.","ja":"わたしたちはお昼ごはんに新鮮なサラダを一緒に食べます。"},{"en":"Grandpa's tomatoes always taste much better than store tomatoes.","ja":"おじいちゃんのトマトはいつもお店のトマトよりずっとおいしいです。"}],"quiz":{"q":"When does the writer help Grandfather in the garden?","opts":["Every Sunday evening","Every Saturday morning","Every Monday after school","Every Friday night"],"ans":1,"exp":"本文に \"Every Saturday morning, I visit him and help water the plants.\" とあります。"}},
    {"id":"sr5_5","grade":"5","title":"A Rainy Day Adventure","titleJa":"雨の日の小さなぼうけん","theme":"天気・場所の前置詞・let's","sentences":[{"en":"It is raining outside, so Riku cannot play baseball today.","ja":"外は雨が降っているので、リクは今日野球ができません。"},{"en":"He looks out the window and feels a little bored.","ja":"彼は窓の外を見て、少し退屈に感じます。"},{"en":"His sister Mai says, \"Let's make paper airplanes in the living room!\"","ja":"妹のマイが「リビングで紙ひこうきを作ろうよ！」と言います。"},{"en":"They find some blue and yellow paper on the desk.","ja":"2人は机の上で青い紙と黄色い紙を見つけます。"},{"en":"Riku folds a long airplane with sharp wings.","ja":"リクはするどい翼の長い紙ひこうきを折ります。"},{"en":"Mai draws two cute stars on her yellow airplane.","ja":"マイは自分の黄色い紙ひこうきにかわいい星を2つ描きます。"},{"en":"They stand near the door and throw their airplanes across the room.","ja":"2人はドアの近くに立ち、部屋の向こうへ紙ひこうきを飛ばします。"},{"en":"Mai's airplane flies over the sofa and lands on the soft rug.","ja":"マイの紙ひこうきはソファの上を飛んで、やわらかいラグの上に着地します。"},{"en":"Both of them laugh loudly and forget about the rain.","ja":"2人とも大きな声で笑い、雨のことをすっかり忘れます。"}],"quiz":{"q":"Where does Mai's paper airplane land?","opts":["On the desk","Behind the door","On the soft rug","Outside in the rain"],"ans":2,"exp":"本文に \"Mai's airplane flies over the sofa and lands on the soft rug.\" とあります。"}},
    {"id":"sr5_6","grade":"5","title":"Cooking Curry for Mom","titleJa":"お母さんのためのカレー作り","theme":"料理・家族・時刻と順番","sentences":[{"en":"Today is Mother's Day, so Dad and Yuta are cooking dinner.","ja":"今日は母の日なので、お父さんとユウタが夕食を作っています。"},{"en":"Mom usually makes delicious meals for the family every day.","ja":"お母さんはふだん毎日家族のためにおいしい食事を作ってくれます。"},{"en":"First, Yuta washes three potatoes and two carrots carefully.","ja":"最初に、ユウタはじゃがいも3個とにんじん2本をていねいに洗います。"},{"en":"Next, Dad cuts the onions and meat into small pieces.","ja":"次に、お父さんがたまねぎとお肉を小さく切ります。"},{"en":"Soon, a wonderful smell of curry fills the whole house.","ja":"まもなく、カレーのすてきな香りが家じゅうに広がります。"},{"en":"At six o'clock, they set the table with spoons and glasses of water.","ja":"6時に、2人はスプーンと水の入ったグラスをテーブルに並べます。"},{"en":"Mom comes into the dining room and looks very surprised.","ja":"お母さんがダイニングに入ってきて、とても驚いた顔をします。"},{"en":"She takes one bite and says, \"This is the best curry ever!\"","ja":"お母さんはひと口食べて「今まででいちばんおいしいカレーよ！」と言います。"}],"quiz":{"q":"Why are Dad and Yuta cooking dinner today?","opts":["Because Mom is on a trip","Because it is Mother's Day","Because Yuta has a cooking test","Because it is Dad's birthday"],"ans":1,"exp":"本文1文目に \"Today is Mother's Day, so Dad and Yuta are cooking dinner.\" とあります。"}},
    {"id":"sr4_4","grade":"4","title":"The School Science Fair","titleJa":"学校の理科発表会","theme":"過去形・不定詞（〜するために）・協力","sentences":[{"en":"Last Friday, our school held its annual science fair in the gym.","ja":"先週の金曜日、わたしたちの学校は体育館で毎年恒例の理科発表会を開きました。"},{"en":"My partner Ren and I decided to build a small solar-powered car.","ja":"パートナーのレンとわたしは小さなソーラーカーを作ることにしました。"},{"en":"We practiced every afternoon for three weeks to make it run faster.","ja":"わたしたちは車をより速く走らせるために、3週間毎日午後に練習しました。"},{"en":"At first, the wheels were too heavy, so the car moved very slowly.","ja":"最初は車輪が重すぎたため、車はとてもゆっくりしか動きませんでした。"},{"en":"Then Ren had a great idea to use light plastic bottle caps instead.","ja":"するとレンが、代わりに軽いペットボトルのキャップを使う名案を思いつきました。"},{"en":"On the day of the fair, we took our car outside into the bright sunlight.","ja":"発表会の日、わたしたちは車を明るい日差しのある外へ運びました。"},{"en":"Many students and teachers watched closely as we put it on the track.","ja":"コースに置くと、たくさんの生徒や先生がじっと見守りました。"},{"en":"Our solar car raced across the finish line in just four seconds.","ja":"わたしたちのソーラーカーはわずか4秒でゴールラインを駆け抜けました。"},{"en":"Everyone clapped loudly, and we felt proud of our hard work.","ja":"みんなが大きく拍手してくれて、わたしたちは自分たちの努力を誇りに思いました。"}],"quiz":{"q":"How did Ren and the writer make their solar car run faster?","opts":["They added a bigger battery.","They used light plastic bottle caps as wheels.","They pushed it down a steep hill.","They painted the car bright yellow."],"ans":1,"exp":"本文に \"use light plastic bottle caps instead\" とあり、軽いペットボトルのキャップを車輪に使いました。"}},
    {"id":"sr4_5","grade":"4","title":"Summer Camp in the Mountains","titleJa":"山のサマーキャンプ","theme":"未来表現（be going to / will）・比較級・自然体験","sentences":[{"en":"Next weekend, our class is going to visit a quiet lake in Nagano.","ja":"来週末、わたしたちのクラスは長野の静かな湖を訪れる予定です。"},{"en":"The air in the mountains is much cooler than the air in the city.","ja":"山の空気は都会の空気よりずっと涼しいです。"},{"en":"On Saturday afternoon, we will learn how to pitch tents near the forest.","ja":"土曜日の午後に、わたしたちは森の近くでテントの張り方を学びます。"},{"en":"After that, each group is going to cook vegetable soup over a campfire.","ja":"そのあと、各グループがたき火で野菜スープを作る予定です。"},{"en":"Our teacher says that the night sky there is one of the clearest in Japan.","ja":"先生は、そこの夜空は日本で最も澄んだ夜空のひとつだと言っています。"},{"en":"We will bring warm jackets because the temperature drops quickly at night.","ja":"夜は気温が急に下がるので、わたしたちは暖かい上着を持っていきます。"},{"en":"On Sunday morning, we plan to take a short hike to a beautiful waterfall.","ja":"日曜日の朝には、美しい滝まで短いハイキングをする計画です。"},{"en":"I have never slept in a tent before, so I am both nervous and excited.","ja":"今までテントで寝たことがないので、緊張とワクワクの両方を感じています。"},{"en":"I am sure this trip will become my favorite memory of the summer.","ja":"この旅行はきっとこの夏いちばんの思い出になると確信しています。"}],"quiz":{"q":"Why will the students bring warm jackets?","opts":["Because it rains every afternoon","Because the temperature drops quickly at night","Because they will swim in the lake","Because the bus is very cold"],"ans":1,"exp":"本文に \"because the temperature drops quickly at night\" とあります。"}},
    {"id":"sr4_6","grade":"4","title":"The Kindness of a Lost Wallet","titleJa":"落とした財布とやさしい出会い","theme":"接続詞 when / because・動名詞・思いやり","sentences":[{"en":"Yesterday afternoon, Mika was walking home after finishing her piano lesson.","ja":"昨日の午後、ミカはピアノのレッスンを終えて歩いて帰るところでした。"},{"en":"When she passed the corner bakery, she noticed a small brown wallet on the ground.","ja":"角のパン屋を通り過ぎたとき、地面に小さな茶色の財布が落ちているのに気づきました。"},{"en":"She picked it up and looked around, but nobody was standing nearby.","ja":"拾い上げて辺りを見回しましたが、近くに誰も立っていませんでした。"},{"en":"Mika knew that losing a wallet is a very scary experience for anyone.","ja":"ミカは財布をなくすことが誰にとってもとても不安な経験だと知っていました。"},{"en":"So she walked straight to the police box near the train station.","ja":"そこで彼女は駅の近くにある交番へまっすぐ歩いて行きました。"},{"en":"The police officer thanked Mika and checked the card inside the wallet.","ja":"警察官はミカにお礼を言い、財布の中のカードを確認しました。"},{"en":"Ten minutes later, an elderly man hurried into the police box looking worried.","ja":"10分後、年配の男性が心配そうな顔で交番に駆け込んできました。"},{"en":"When he saw his wallet safely on the desk, his face lit up with relief.","ja":"机の上に無事な財布を見ると、男性の顔は安心でパッと明るくなりました。"},{"en":"Mika walked home feeling much happier than she had all week.","ja":"ミカはその週いちばん幸せな気持ちで家路につきました。"}],"quiz":{"q":"What did Mika do right after finding the brown wallet?","opts":["She gave it to the bakery clerk.","She took it to the police box near the station.","She left it on the ground.","She called her piano teacher."],"ans":1,"exp":"本文に \"she walked straight to the police box near the train station.\" とあります。"}},
    {"id":"sr3_4","grade":"3","title":"Bicycles That Change a City","titleJa":"街を変えるシェア自転車","theme":"受動態・関係代名詞・環境と都市生活","sentences":[{"en":"In many cities around the world, bicycle-sharing programs have become very popular.","ja":"世界中の多くの都市で、自転車シェアリングの仕組みがとても人気になっています。"},{"en":"Hundreds of bright bicycles are placed at small stations near parks, offices, and train lines.","ja":"何百台ものカラフルな自転車が、公園やオフィス、鉄道の近くの小さなポートに置かれています。"},{"en":"Anyone who uses a smartphone app can unlock a bike in just a few seconds.","ja":"スマホアプリを使う人なら誰でも、わずか数秒で自転車の鍵を開けることができます。"},{"en":"When riders finish their short trip, the bike can be returned to any station in the city.","ja":"短い移動を終えると、自転車は市内のどのポートにでも返却することができます。"},{"en":"This system was created not only to save time, but also to reduce air pollution.","ja":"この仕組みは時間を節約するためだけでなく、大気汚染を減らすためにも作られました。"},{"en":"People who used to drive short distances now choose bicycles for daily shopping.","ja":"以前は短い距離でも車を運転していた人たちが、今では日々の買い物に自転車を選んでいます。"},{"en":"As a result, the streets have become quieter and safer for children walking to school.","ja":"その結果、通りはより静かになり、歩いて通学する子どもたちにとっても安全になりました。"},{"en":"Of course, riders must always follow traffic rules and wear helmets when necessary.","ja":"もちろん、利用者は常に交通ルールを守り、必要に応じてヘルメットを着用しなければなりません。"},{"en":"Simple ideas like bicycle sharing show how small habits can protect our planet.","ja":"自転車シェアのようなシンプルな工夫が、小さな習慣で地球を守れることを示しています。"}],"quiz":{"q":"What is one main reason the bicycle-sharing system was created?","opts":["To replace all trains in the city","To save time and reduce air pollution","To sell more expensive smartphones","To build bigger parking lots"],"ans":1,"exp":"本文に \"created not only to save time, but also to reduce air pollution.\" とあります。"}},
    {"id":"sr3_5","grade":"3","title":"The Secret Language of Honeybees","titleJa":"ミツバチの不思議なダンス言語","theme":"現在完了・間接疑問文・科学エッセイ","sentences":[{"en":"Have you ever wondered how honeybees tell each other where sweet flowers are?","ja":"ミツバチがお互いに甘い花の場所をどうやって伝えているか、不思議に思ったことはありますか。"},{"en":"Scientists have studied bees for many years and discovered an amazing communication method.","ja":"科学者たちは長年ミツバチを研究し、驚くべきコミュニケーション方法を発見しました。"},{"en":"When a worker bee finds a field full of flowers, she flies back to her hive immediately.","ja":"働きバチが花でいっぱいの原っぱを見つけると、すぐに巣へ飛び帰ります。"},{"en":"Inside the dark hive, she begins to move in a figure-eight pattern called the waggle dance.","ja":"暗い巣の中で、彼女は「8の字ダンス」と呼ばれる動きを始めます。"},{"en":"The angle of her dance shows the other bees which direction they should fly from the sun.","ja":"ダンスの角度は、他のハチたちに太陽からどちらの方向へ飛ぶべきかを示しています。"},{"en":"In addition, the length of the dance tells them how far away the food is.","ja":"さらに、ダンスの長さによってエサがどれくらい遠くにあるかが伝わります。"},{"en":"Even though bees have tiny brains, they work together like a well-organized team.","ja":"ミツバチの脳はとても小さいですが、よく統率されたチームのように協力して働きます。"},{"en":"Because honeybees help pollinate many fruits and vegetables, they are essential for human life.","ja":"ミツバチは多くの果物や野菜の受粉を助けるため、人間の生活に欠かせません。"},{"en":"Learning about nature reminds us how much wisdom is hidden in even the smallest creatures.","ja":"自然について学ぶことで、どんなに小さな生き物にもどれほど多くの知恵が隠されているか気づかされます。"}],"quiz":{"q":"What does the length of a honeybee's waggle dance tell the other bees?","opts":["What color the flowers are","How far away the food is","When it will start to rain","How many bees live in the hive"],"ans":1,"exp":"本文に \"the length of the dance tells them how far away the food is.\" とあります。"}},
    {"id":"sr3_6","grade":"3","title":"A Letter from a Pen Pal in Canada","titleJa":"カナダのペンパルからの手紙","theme":"現在完了（経験・継続）・異文化理解・Eメール読解対策","sentences":[{"en":"Last month, Haruka received a long email from her pen pal Emma in Vancouver, Canada.","ja":"先月、ハルカはカナダのバンクーバーに住むペンパルのエマから長いメールを受け取りました。"},{"en":"They have been writing to each other in English since they met online two years ago.","ja":"2年前にオンラインで知り合って以来、2人はずっと英語でやり取りを続けています。"},{"en":"In the email, Emma wrote that autumn leaves in her neighborhood had turned bright red and gold.","ja":"メールの中でエマは、近所の紅葉が鮮やかな赤や金色に変わったと書いていました。"},{"en":"She also attached a photo of a maple tree that stood right outside her school library.","ja":"さらに、学校の図書館のすぐ外に立つカエデの木の写真も添付していました。"},{"en":"Emma asked Haruka if Japanese students enjoy special cultural festivals in the fall.","ja":"エマはハルカに、日本の生徒たちは秋に特別な文化祭を楽しむのかどうか尋ねました。"},{"en":"Haruka was excited to reply because her school festival had just taken place the week before.","ja":"ちょうど前の週に文化祭が終わったばかりだったので、ハルカはワクワクしながら返信を書きました。"},{"en":"She explained how her class had baked cookies and performed a short play on stage.","ja":"彼女は自分のクラスがクッキーを焼き、ステージで短い劇を演じたことを説明しました。"},{"en":"Before sending the message, Haruka read it aloud twice to check her grammar and spelling.","ja":"メッセージを送る前に、ハルカは文法とスペルを確認するために2回声に出して読みました。"},{"en":"Having a friend abroad has made her realize that English is a bridge connecting different cultures.","ja":"海外に友だちがいることで、英語は異なる文化をつなぐ架け橋なのだと彼女は実感しています。"}],"quiz":{"q":"What did Haruka do before sending her reply to Emma?","opts":["She drew a picture of a maple tree.","She read her message aloud twice to check grammar and spelling.","She asked her teacher to write the whole email.","She called Emma on the telephone."],"ans":1,"exp":"本文に \"Before sending the message, Haruka read it aloud twice to check her grammar and spelling.\" とあります。"}},

    // ================= Phase 122 Expansion (+9 stories: 27 stories total / 3,000+ words) =================
    {"id":"sr5_7","grade":"5","title":"The New Puppy at School Gate","titleJa":"校門のまえの新しい子犬","theme":"複数形・形容詞・やさしい会話","sentences":[{"en":"Every Tuesday morning, a friendly brown puppy sits near the bakery across from our school.","ja":"毎週火曜日の朝、人なつっこい茶色い子犬が学校の向かいのパン屋さんの近くに座っています。"},{"en":"His name is Pochi, and he wears a bright red collar with a tiny bell.","ja":"名前はポチで、小さな鈴のついた真っ赤な首輪をつけています。"},{"en":"When students walk past the shop, Pochi wags his tail and looks very happy.","ja":"生徒たちがお店の前を通り過ぎると、ポチはしっぽを振ってとてもうれしそうな顔をします。"},{"en":"Many children stop for a minute and say, \"Good morning, Pochi!\"","ja":"たくさんの子どもたちが少し立ち止まって「おはよう、ポチ！」と言います。"},{"en":"The baker, Mr. Sato, comes outside with a bowl of fresh water for the puppy.","ja":"パン屋さんの佐藤さんが、子犬のために新鮮な水の入ったお皿を持って外に出てきます。"},{"en":"He tells the students, \"Pochi loves morning walks and warm bread smells.\"","ja":"佐藤さんは生徒たちに「ポチは朝の散歩と焼きたてパンの香りが大好きなんだよ」と話します。"},{"en":"After school, some students buy sweet melon bread and wave goodbye to Pochi.","ja":"放課後、何人かの生徒は甘いメロンパンを買ってポチに手を振ってさよならをします。"},{"en":"Even on cold winter mornings, seeing Pochi makes everyone feel warm and cheerful.","ja":"寒い冬の朝でも、ポチに会うとみんなの心が温かく元気になります。"},{"en":"Now the whole neighborhood calls Pochi the happiest greeter in town.","ja":"今では近所のみんながポチを町でいちばん幸せなあいさつ係と呼んでいます。"}],"quiz":{"q":"What does Mr. Sato bring outside for Pochi every Tuesday morning?","opts":["A big bone","A bowl of fresh water","A red toy ball","A warm jacket"],"ans":1,"exp":"本文に \"Mr. Sato, comes outside with a bowl of fresh water for the puppy.\" とあります。"}},
    {"id":"sr5_8","grade":"5","title":"Our First Trip to the Aquarium","titleJa":"はじめての水族館への遠足","theme":"動物・時刻・can / want to","sentences":[{"en":"Today our fifth-grade class is visiting the big city aquarium by bus.","ja":"今日、わたしたちの5年生のクラスはバスで大きな市立水族館を訪れています。"},{"en":"At nine thirty, we enter a cool blue tunnel surrounded by clear water.","ja":"9時半に、わたしたちは透き通った水に囲まれた涼しい青いトンネルに入ります。"},{"en":"Hundreds of silver fish swim smoothly right over our heads.","ja":"何百匹もの銀色の魚が、わたしたちの頭のすぐ上をなめらかに泳ぎます。"},{"en":"Near the coral reef, a giant sea turtle moves slowly beside colorful small fish.","ja":"サンゴ礁の近くでは、大きなウミガメがカラフルな小魚のそばをゆっくり動いています。"},{"en":"At eleven o'clock, everyone gathers at the outdoor pool for the dolphin show.","ja":"11時に、みんなはイルカショーを見るために屋外プールに集まります。"},{"en":"Three clever dolphins jump high into the air and touch a red ball together.","ja":"3頭の賢いイルカが空高くジャンプして、一緒に赤いボールにタッチします。"},{"en":"Water splashes onto the front seats, and all the students laugh and clap loudly.","ja":"前列の席に水しぶきがかかり、生徒たちはみんな大笑いして大きな拍手を送ります。"},{"en":"At the gift shop, Aya buys a small penguin keychain for her little brother.","ja":"おみやげ屋さんで、アヤは弟のために小さなペンギンのキーホルダーを買います。"},{"en":"On the bus home, everyone says they want to visit the aquarium again next year.","ja":"帰りのバスの中で、みんな来年もまた水族館へ行きたいと話します。"}],"quiz":{"q":"What time does the dolphin show start at the outdoor pool?","opts":["At nine thirty","At ten o'clock","At eleven o'clock","At two thirty"],"ans":2,"exp":"本文に \"At eleven o'clock, everyone gathers at the outdoor pool for the dolphin show.\" とあります。"}},
    {"id":"sr5_9","grade":"5","title":"A Starry Night on the Balcony","titleJa":"ベランダの星空観察","theme":"月と季節・家族の会話・頻度副詞","sentences":[{"en":"In August, the night sky in our town is often very clear after sunset.","ja":"8月、わたしたちの町の夜空は日没のあと、とても澄んでいることがよくあります。"},{"en":"Tonight, Kenta and his father carry two folding chairs out onto the balcony.","ja":"今夜、ケンタとお父さんは2脚の折りたたみ椅子をベランダへ運び出します。"},{"en":"His father sets up a small white telescope that he used when he was young.","ja":"お父さんは若いころに使っていた小さな白い望遠鏡をセットします。"},{"en":"First, Kenta looks through the lens and sees bright craters on the round moon.","ja":"最初に、ケンタはレンズをのぞいて丸い月の明るいクレーターを見ます。"},{"en":"\"Look! The moon is much closer than I thought!\" Kenta shouts with excitement.","ja":"「見て！月って思っていたよりずっと近いよ！」とケンタは興奮して叫びます。"},{"en":"Next, his father points toward the east and finds three bright summer stars.","ja":"次に、お父さんは東の空を指さして、夏の明るい3つの星を見つけます。"},{"en":"Mom brings out two cups of warm cocoa and a plate of butter cookies.","ja":"お母さんが温かいココアを2杯とバタークッキーの入ったお皿を持ってきてくれます。"},{"en":"They sit quietly under the stars and talk about planets and space rockets.","ja":"3人は星空の下で静かに座り、惑星や宇宙ロケットについて語り合います。"},{"en":"Before going to bed, Kenta draws a picture of the moon in his summer notebook.","ja":"寝る前に、ケンタは夏休みノートに月の絵を描きます。"}],"quiz":{"q":"What does Kenta see first through the telescope?","opts":["A space rocket","Bright craters on the moon","Three summer stars","An airplane in the clouds"],"ans":1,"exp":"本文に \"First, Kenta looks through the lens and sees bright craters on the round moon.\" とあります。"}},
    {"id":"sr4_7","grade":"4","title":"The Secret of the Old Bookstore","titleJa":"古い本屋さんのひみつ","theme":"過去進行形・不定詞・読書と地域","sentences":[{"en":"Near the corner of Maple Street, there is a small wooden bookstore run by Mr. Hayashi.","ja":"メープル通りの角の近くに、林さんが営む小さな木造の本屋さんがあります。"},{"en":"Last Saturday, it started to rain suddenly while Hana was riding her bicycle home.","ja":"先週の土曜日、ハナが自転車で帰っている途中で急に雨が降り始めました。"},{"en":"She stopped in front of the bookstore and stepped inside to stay dry.","ja":"彼女は本屋さんの前で止まり、雨宿りをするため中へ入りました。"},{"en":"Inside, tall shelves were full of adventure novels, travel guides, and old comic books.","ja":"中では、背の高い棚が冒険小説や旅行ガイド、古いマンガ本でいっぱいでした。"},{"en":"Mr. Hayashi smiled warmly and offered Hana a dry towel and a cup of hot tea.","ja":"林さんは温かく微笑み、ハナに乾いたタオルと温かいお茶を差し出してくれました。"},{"en":"He showed her a wooden notebook where readers write short recommendations for strangers.","ja":"林さんは、読者が見知らぬ人のためにおすすめの本の感想を書く木製のノートを見せてくれました。"},{"en":"Hana found a note about a mystery story set in London and decided to buy that book.","ja":"ハナはロンドンを舞台にしたミステリー小説のメモを見つけ、その本を買うことにしました。"},{"en":"When the rain stopped thirty minutes later, she wrote her own cheerful message in the notebook.","ja":"30分後に雨がやむと、彼女も自分の明るいメッセージをそのノートに書き残しました。"},{"en":"That rainy afternoon became the start of her favorite weekend habit.","ja":"その雨の午後は、彼女のいちばんお気に入りの週末の習慣の始まりになりました。"}],"quiz":{"q":"Why did Hana step inside the small wooden bookstore?","opts":["To buy a travel guide for London","To stay dry when it started to rain","To meet her school friends","To return a borrowed notebook"],"ans":1,"exp":"本文に \"stepped inside to stay dry\" とあり、急な雨から雨宿りするために入りました。"}},
    {"id":"sr4_8","grade":"4","title":"Cooking Together Across Generations","titleJa":"おばあちゃんと受け継ぐレシピ","theme":"比較級・動名詞・家族と文化","sentences":[{"en":"During winter vacation, Sora visited his grandmother's house in a quiet snowy village.","ja":"冬休みの間、ソラは静かな雪の村にあるおばあちゃんの家を訪れました。"},{"en":"Grandma is famous in the family for making the softest sweet bean soup in the world.","ja":"おばあちゃんは家族の中で、世界でいちばんやさしい甘さのおしるこを作ることで有名です。"},{"en":"Sora asked her if he could learn her recipe before returning to Tokyo.","ja":"ソラは東京へ戻る前に、そのレシピを教わることができるかおばあちゃんに尋ねました。"},{"en":"Early the next morning, they washed red beans together and put them into a heavy pot.","ja":"翌朝早く、2人は一緒に小豆を洗って重い鍋に入れました。"},{"en":"Grandma explained that cooking slowly over low heat makes the beans much sweeter than rushing.","ja":"おばあちゃんは、急ぐよりも弱火でじっくり煮るほうが豆がずっと甘くなると説明してくれました。"},{"en":"While waiting for the soup to boil, Sora enjoyed listening to stories about his father's childhood.","ja":"おしるこが煮えるのを待つ間、ソラはお父さんの子ども時代の話を楽しく聞きました。"},{"en":"After two hours, they toasted square rice cakes until they turned golden brown.","ja":"2時間後、2人は四角いおもちをきつね色になるまでこんがり焼きました。"},{"en":"When Sora tasted the hot soup, he realized that patience is the most important ingredient.","ja":"熱いおしるこを味わったとき、ソラは「ていねいに待つこと」がいちばん大切な材料だと気づきました。"},{"en":"Now he keeps Grandma's handwritten recipe card safely inside his kitchen drawer at home.","ja":"今では、彼は家の台所の引き出しにおばあちゃんの手書きのレシピカードを大切にしまっています。"}],"quiz":{"q":"According to Grandma, what makes the red beans much sweeter?","opts":["Adding twice as much sugar","Cooking them slowly over low heat","Using cold water from the snow","Boiling them for ten minutes only"],"ans":1,"exp":"本文に \"cooking slowly over low heat makes the beans much sweeter than rushing.\" とあります。"}},
    {"id":"sr4_9","grade":"4","title":"Our School Morning News Broadcast","titleJa":"学校の朝の英語放送","theme":"接続詞・助動詞 should / must・スピーキングと自信","sentences":[{"en":"This semester, Yui joined the school broadcasting club because she wanted to speak more clearly.","ja":"今学期、ユイはもっとはっきり話せるようになりたくて学校の放送部に入りました。"},{"en":"Every Monday and Thursday morning, two club members share school news and weather forecasts.","ja":"毎週月曜と木曜の朝、2人の部員が学校のニュースと天気予報を伝えます。"},{"en":"Last month, the club decided to add a short one-minute English corner to every broadcast.","ja":"先月、放送部は毎回の放送に1分間の短い英語コーナーを加えることにしました。"},{"en":"Before her first English broadcast, Yui felt so nervous that her hands shook slightly.","ja":"初めての英語放送の前、ユイは手が少し震えるほど緊張していました。"},{"en":"Her senior partner, Kaito, advised her, \"You should smile while speaking, even on the radio.\"","ja":"先輩パートナーのカイトは「ラジオでも話しながら笑顔でいるといいよ」と助言してくれました。"},{"en":"Yui practiced reading the weather report aloud ten times in front of her bedroom mirror.","ja":"ユイは自分の部屋の鏡の前で、天気予報を10回声に出して読む練習をしました。"},{"en":"When the red studio light turned on at eight fifteen, she took a deep breath and spoke clearly.","ja":"8時15分にスタジオの赤いランプがつくと、彼女は深呼吸をしてはっきり話しました。"},{"en":"During lunch break, several classmates told her that her English sounded bright and easy to understand.","ja":"昼休みに何人かのクラスメートが、彼女の英語は明るくてとても聞き取りやすかったと言ってくれました。"},{"en":"Since that day, Yui has looked forward to every Thursday morning behind the microphone.","ja":"あの日以来、ユイは毎週木曜日の朝、マイクの前に座ることを楽しみにしています。"}],"quiz":{"q":"What advice did Kaito give Yui before her first English broadcast?","opts":["Read as fast as possible","Smile while speaking, even on the radio","Skip the weather forecast","Write a longer script"],"ans":1,"exp":"本文に \"You should smile while speaking, even on the radio.\" とあります。"}},
    {"id":"sr3_7","grade":"3","title":"The Power of a Community Library Box","titleJa":"街角の小さな図書館ボックス","theme":"受動態・分詞修飾・地域社会（英検3級長文頻出）","sentences":[{"en":"In many neighborhoods around Japan, tiny wooden boxes filled with free books have begun to appear.","ja":"日本の多くの地域で、無料の本がいっぱい入った小さな木箱が置かれ始めています。"},{"en":"These mini libraries are built by local volunteers and placed near parks, cafes, or bus stops.","ja":"これらのミニ図書館は地元のボランティアによって作られ、公園やカフェ、バス停の近くに設置されています。"},{"en":"The rule is very simple: anyone can borrow a book they like and leave another book to share.","ja":"ルールはとてもシンプルで、誰でも好きな本を借りて、別の本を置いて共有することができます。"},{"en":"Last spring, a junior high student named Haruto helped paint a blue library box near his station.","ja":"去年の春、ハルトという中学生が駅の近くに置く青い図書館ボックスの塗装を手伝いました。"},{"en":"At first, he wondered whether busy commuters would stop to open a small box of books.","ja":"最初は、忙しい通勤客が小さな本箱を開けるために立ち止まってくれるだろうかと思っていました。"},{"en":"However, within two weeks, more than forty books ranging from picture books to mystery novels were exchanged.","ja":"ところが2週間もたたないうちに、絵本からミステリー小説まで40冊以上の本が交換されました。"},{"en":"Many readers even left handwritten notes inside the covers to explain why they loved each story.","ja":"多くの読者が表紙の内側に手書きのメモを残し、その物語が好きな理由を伝えていました。"},{"en":"Haruto realized that sharing books creates warm connections among people who have never even met.","ja":"ハルトは本を共有することが、一度も会ったことのない人々どうしにも温かい繋がりを生むと気づきました。"},{"en":"Today, the little blue box stands as a symbol of kindness and curiosity in his community.","ja":"今日、その小さな青い箱は彼の地域における優しさと好奇心の象徴として立っています。"}],"quiz":{"q":"What surprised Haruto within two weeks after the blue library box was placed?","opts":["Nobody opened the box.","More than forty books were exchanged.","The box was moved to a cafe.","Only comic books were left inside."],"ans":1,"exp":"本文に \"within two weeks, more than forty books ... were exchanged.\" とあります。"}},
    {"id":"sr3_8","grade":"3","title":"How Sleep Protects Our Memory","titleJa":"睡眠が記憶を守るメカニズム","theme":"現在完了・形式主語 It is ... to・科学＆健康（英検3級頻出テーマ）","sentences":[{"en":"Many students believe that staying up late to memorize vocabulary lists is the fastest way to prepare for exams.","ja":"多くの生徒は、夜更かしして単語帳を暗記することがテスト対策の一番の近道だと信じています。"},{"en":"However, brain scientists have proved that getting enough sleep is actually one of the most effective study habits.","ja":"しかし脳科学者たちは、十分な睡眠をとることこそ最も効果的な学習習慣のひとつだと証明しています。"},{"en":"While we are deeply asleep, our brains replay the new words and grammar patterns we learned during the day.","ja":"私たちが深く眠っている間、脳は日中に学んだ新しい単語や文法パターンを再生しています。"},{"en":"Through this quiet night process, fragile short-term memories are moved into stronger long-term storage.","ja":"この静かな夜の処理を通じて、壊れやすい短期記憶はより強固な長期記憶へと移されます。"},{"en":"In one famous experiment, students who slept eight hours remembered far more English phrases than students who slept five hours.","ja":"ある有名な実験では、8時間眠った生徒のほうが5時間しか眠らなかった生徒よりはるかに多くの英語フレーズを覚えていました。"},{"en":"It is also important for learners to avoid bright smartphone screens right before bedtime.","ja":"学習者にとっては、就寝直前に明るいスマホ画面を避けることも重要です。"},{"en":"Blue light from phones tricks the brain into thinking that it is still daytime, making deep sleep harder to reach.","ja":"スマホのブルーライトは脳にまだ昼間だと錯覚させ、深い眠りに入りにくくします。"},{"en":"Instead, reviewing ten flashcards calmly and turning off the lights early helps memory stick effortlessly.","ja":"その代わりに、落ち着いて10枚のカードを復習して早めに消灯するほうが、記憶は無理なく定着します。"},{"en":"If you want to achieve a high score without burning out, protecting your sleep should always be part of your study plan.","ja":"燃え尽きずに高得点を取りたいなら、睡眠を守ることも常に学習計画の一部に入れるべきです。"}],"quiz":{"q":"What happens in our brains while we are deeply asleep?","opts":["Our brains erase all new vocabulary.","Our brains replay what we learned and move it to long-term storage.","Our brains produce blue light.","Our brains stop working completely."],"ans":1,"exp":"本文に \"our brains replay the new words ... fragile short-term memories are moved into stronger long-term storage.\" とあります。"}},
    {"id":"sr3_9","grade":"3","title":"Turning Food Waste into School Energy","titleJa":"給食の食べ残しをエネルギーに変える挑戦","theme":"受動態・関係代名詞・SDGsと環境（英検3級ライティング＆長文対策）","sentences":[{"en":"Every year, millions of tons of perfectly good food are thrown away around the world.","ja":"毎年、世界中で何百万トンものまだ十分に食べられる食品が捨てられています。"},{"en":"To solve this serious problem, several schools in Japan have started creative programs to reduce lunch waste.","ja":"この深刻な問題を解決するため、日本のいくつもの学校が給食の食べ残しを減らす工夫を始めています。"},{"en":"At Sakura Junior High School, students weigh the leftover food in each classroom after lunch every day.","ja":"桜中学校では、生徒たちが毎日給食のあとに各クラスの食べ残しの重さを測っています。"},{"en":"The collected scraps are placed into a special machine which turns organic waste into rich soil for the school garden.","ja":"集められた生ごみは特別な機械に入れられ、学校の花壇や畑のための豊かな土へと変えられます。"},{"en":"In addition, the student council asks classmates which dishes they enjoy most and shares that feedback with the cooks.","ja":"さらに、生徒会はどのメニューが一番好きかをクラスメートに尋ね、その意見を調理員さんに伝えています。"},{"en":"Because the menu has been improved based on student ideas, leftover food has decreased by nearly forty percent.","ja":"生徒の意見をもとに献立が改善されたことで、食べ残しはおよそ40パーセントも減少しました。"},{"en":"The fresh vegetables grown in the school garden are later used in school soups and salads.","ja":"学校の畑で育てられた新鮮な野菜は、のちに給食のスープやサラダに使われます。"},{"en":"Through this cycle, students have learned how everyday choices at the lunch table connect directly to our planet.","ja":"この循環を通じて、生徒たちは給食のテーブルでの日々の選択が地球と直結していることを学びました。"},{"en":"Protecting the environment does not always require giant inventions; often it begins with finishing what is on our plate.","ja":"環境を守るのに必ずしも巨大な発明は必要ありません。多くの場合、お皿の上のものを食べきることから始まるのです。"}],"quiz":{"q":"How much has leftover food decreased at Sakura Junior High School?","opts":["By ten percent","By nearly forty percent","By seventy percent","It has not changed yet"],"ans":1,"exp":"本文に \"leftover food has decreased by nearly forty percent.\" とあります。"}},
    // ================= Phase 127 (+9 stories: G5/G4/G3 x3 -> 36 stories, 4,500+ words) =================
    {"id":"sr5_10","grade":"5","title":"Making Onigiri for Sports Day","titleJa":"運動会のおにぎり作り","theme":"食べ物・時刻・家族のお手伝い（英検5級頻出）","sentences":[{"en":"Tomorrow is our elementary school sports day, and everyone in my family is very excited.","ja":"あしたは小学校の運動会で、家族みんながとてもワクワクしています。"},{"en":"On Saturday evening, my mother and I wash three cups of white rice in the kitchen.","ja":"土曜日の夕方、お母さんとわたしは台所で3合の白いお米を洗います。"},{"en":"Early on Sunday morning, we wake up at six o'clock and smell the warm fresh rice.","ja":"日曜日の朝早く、わたしたちは6時に起きて炊きたての温かいごはんの香りをかぎます。"},{"en":"First, I wash my hands carefully and put a little salt on my palms.","ja":"最初に、わたしはていねいに手を洗って、手のひらに少し塩をつけます。"},{"en":"Next, I make six triangle rice balls with grilled salmon and sweet plum inside.","ja":"次に、焼き鮭と甘い梅干しを入れて、三角形のおにぎりを6個作ります。"},{"en":"My father wraps each rice ball with crisp black seaweed and places them in a red lunch box.","ja":"お父さんはパリパリの黒い海苔でおにぎりを1つずつ包み、赤いお弁当箱に詰めます。"},{"en":"My little sister adds yellow rolled eggs, juicy red tomatoes, and sweet green grapes.","ja":"妹は黄色い卵焼きとジューシーな赤いミニトマト、そして甘い緑のぶどうを添えます。"},{"en":"At noon on the sunny school field, we sit on a blue picnic sheet under a big tree.","ja":"正午に晴れた校庭で、わたしたちは大きな木の下の青いレジャーシートに座ります。"},{"en":"Everyone says my salmon rice balls taste delicious, and I feel very proud.","ja":"みんなわたしの鮭おにぎりをおいしいと言ってくれて、わたしはとても誇らしい気持ちになります。"},{"en":"After lunch, I run fast in the relay race and cheer loudly for my classmates.","ja":"昼食のあと、わたしはリレー競争で速く走り、クラスメートを大きな声で応援します。"}],"quiz":{"q":"What time do the speaker and mother wake up on Sunday morning?","opts":["At five thirty","At six o'clock","At seven o'clock","At noon"],"ans":1,"exp":"本文に \"Early on Sunday morning, we wake up at six o'clock...\" とあります。"}},
    {"id":"sr5_11","grade":"5","title":"A Rainy Afternoon at the City Library","titleJa":"雨の午後の市立図書館","theme":"場所・曜日・好きな本（英検5級頻出）","sentences":[{"en":"On rainy Wednesday afternoons, Ren loves walking to the quiet city library near the park.","ja":"雨の降る水曜日の午後、レンは公園の近くの静かな市立図書館へ歩いて行くのが大好きです。"},{"en":"He carries his yellow umbrella and a small cloth bag for borrowing new books.","ja":"彼は黄色い傘と、新しい本を借りるための小さな布バッグを持っています。"},{"en":"Inside the library, the air smells like clean paper, and soft light shines through tall windows.","ja":"図書館の中はきれいな紙の香りがして、背の高い窓からやわらかい光が差し込んでいます。"},{"en":"Ren walks straight to the science corner on the second floor and looks at the colorful shelves.","ja":"レンは2階の科学コーナーへまっすぐ歩き、カラフルな本棚を見渡します。"},{"en":"Today he finds a thick picture book about giant dinosaurs and deep ocean animals.","ja":"今日、彼は巨大な恐竜と深海の生き物についての分厚い図鑑を見つけます。"},{"en":"He sits at a wooden table beside his friend Miku, who is reading a book about space.","ja":"彼は宇宙の本を読んでいる友だちのミクの隣の木のテーブルに座ります。"},{"en":"They read quietly for forty minutes and sometimes show each other amazing animal photos.","ja":"2人は40分間静かに本を読み、ときどきすごい動物の写真を互いに見せ合います。"},{"en":"At four thirty, Ren takes two books to the front desk and shows his library card.","ja":"4時半に、レンは2冊の本をカウンターへ持って行き、図書館カードを見せます。"},{"en":"The kind librarian smiles and says, \"Please return these books within two weeks.\"","ja":"やさしい司書さんがにっこりして「2週間以内に返してくださいね」と言います。"},{"en":"When Ren walks home, the rain stops, and a bright rainbow appears over the library roof.","ja":"レンが家へ歩いて帰るとき、雨はやみ、図書館の屋根の上に明るい虹が現れます。"}],"quiz":{"q":"Where is the science corner in the city library?","opts":["On the first floor","On the second floor","Near the front desk","Outside near the park"],"ans":1,"exp":"本文に \"Ren walks straight to the science corner on the second floor...\" とあります。"}},
    {"id":"sr5_12","grade":"5","title":"Autumn Leaves and Sweet Potatoes","titleJa":"紅葉と焼きいもの秋ハイキング","theme":"季節・自然・色と五感（英検5級頻出）","sentences":[{"en":"In November, the mountains behind our town turn bright red, orange, and golden yellow.","ja":"11月になると、わたしたちの町の後ろの山々は鮮やかな赤やオレンジ、黄金色に変わります。"},{"en":"Every autumn, our family takes a short morning hike up the easy trail near the river.","ja":"毎年秋に、わたしたちの家族は川沿いの歩きやすいコースを朝から少しハイキングします。"},{"en":"The cool breeze feels fresh on our cheeks, and dry leaves crunch softly under our shoes.","ja":"涼しい風が頬に心地よく、乾いた落ち葉が靴の下でカサカサと音を立てます。"},{"en":"Along the path, we hear small brown birds singing high in the tall cedar trees.","ja":"道の途中で、背の高い杉の木の上のほうで小さな茶色い鳥たちが鳴いているのが聞こえます。"},{"en":"At the top of the hill, we can see our whole town and the shining river below.","ja":"丘の頂上からは、町全体と下でキラキラ光る川を見渡すことができます。"},{"en":"We rest on a wooden bench and drink warm roasted green tea from our thermos.","ja":"わたしたちは木のベンチで休み、水筒から温かいほうじ茶を飲みます。"},{"en":"On the way down, we stop at a small farm stand run by an old couple.","ja":"帰り道で、老夫婦が営む小さな農家の売店に立ち寄ります。"},{"en":"They bake sweet potatoes over warm stones, and the rich sweet smell fills the air.","ja":"お2人は温かい石の上でさつまいもを焼いていて、甘くて豊かな香りがあたりに広がっています。"},{"en":"We buy four hot sweet potatoes, break them open carefully, and share them together.","ja":"わたしたちは熱い焼きいもを4本買い、気をつけて半分に割って一緒に分け合います。"},{"en":"Every year, this colorful hike reminds me why autumn is my favorite season of all.","ja":"毎年この色鮮やかなハイキングをすると、秋がいちばん好きな季節である理由を思い出します。"}],"quiz":{"q":"What do they buy at the small farm stand on the way down?","opts":["Fresh apples","Four hot sweet potatoes","Green tea bottles","Wooden benches"],"ans":1,"exp":"本文に \"We buy four hot sweet potatoes, break them open carefully, and share them together.\" とあります。"}},
    {"id":"sr4_10","grade":"4","title":"Our Weekend Beach Cleanup Project","titleJa":"週末のビーチクリーン大作戦","theme":"過去形・be going to・ボランティアと環境（英検4級頻出）","sentences":[{"en":"Last Sunday morning, twenty students from our junior high school gathered at Sunny Beach for a cleanup event.","ja":"先週の日曜日の朝、わたしたちの中学校から20人の生徒が清掃イベントのためにサニービーチに集まりました。"},{"en":"Our science teacher, Ms. Tanaka, gave each team thick gloves, metal tongs, and two large trash bags.","ja":"理科の田中先生は、各チームに厚手の手袋と金属トング、そして大きなゴミ袋を2枚ずつ配りました。"},{"en":"She explained that one bag was for plastic bottles and the other was for small pieces of foam and wood.","ja":"先生は、1つの袋はペットボトル用で、もう1つは小さな発泡スチロールや木片用だと説明しました。"},{"en":"At first, the sandy beach looked quite clean from the parking lot near the road.","ja":"最初、道路近くの駐車場から見た砂浜はとてもきれいに見えました。"},{"en":"However, when we walked closer to the rocks, we found dozens of plastic caps, fishing lines, and old cans.","ja":"しかし岩場の近くまで歩いていくと、たくさんのペットボトルのキャップや釣り糸、古い空き缶が見つかりました。"},{"en":"My partner Daiki and I worked carefully for ninety minutes and filled three heavy bags together.","ja":"パートナーのダイキとわたしは90分間ていねいに作業し、重いゴミ袋を3つ一緒にいっぱいにしました。"},{"en":"While we were sorting the trash, a local fisherman walked over and thanked us with a big smile.","ja":"ゴミを分別しているとき、地元の漁師さんが歩いてきて大きな笑顔でお礼を言ってくれました。"},{"en":"He told us that sea turtles and seabirds are much safer when people keep plastic out of the ocean.","ja":"人が海からプラスチックを減らすと、ウミガメや海鳥はずっと安全になると教えてくれました。"},{"en":"After finishing the work, everyone drank cold barley tea and looked proudly at the sparkling blue water.","ja":"作業を終えたあと、みんな冷たい麦茶を飲み、キラキラ光る青い海を誇らしく眺めました。"},{"en":"Next month, we are going to invite our younger brothers and sisters to join the beach cleanup too.","ja":"来月は、弟や妹たちも誘って一緒にビーチクリーンに参加する予定です。"}],"quiz":{"q":"What did the students find when they walked closer to the rocks?","opts":["Only clean white shells","Dozens of plastic caps, fishing lines, and old cans","A lost yellow umbrella","Three sea turtles sleeping on the sand"],"ans":1,"exp":"本文に \"when we walked closer to the rocks, we found dozens of plastic caps, fishing lines, and old cans.\" とあります。"}},
    {"id":"sr4_11","grade":"4","title":"Building a Solar Car in Science Club","titleJa":"科学部のソーラーカー挑戦記","theme":"比較級・最上級・不定詞・ものづくり（英検4級頻出）","sentences":[{"en":"This spring, our school science club decided to enter the city solar car race for the very first time.","ja":"今年の春、わたしたちの学校の科学部は初めて市のソーラーカーレースに出場することにしました。"},{"en":"Our goal was to build a small light car that could run twenty meters using only sunlight.","ja":"目標は、太陽の光だけを使って20メートル走れる小さくて軽い車を作ることでした。"},{"en":"During the first week, we built a simple wooden body and attached a small solar panel to the roof.","ja":"最初の1週間で、わたしたちはシンプルな木製の車体を作り、屋根に小さなソーラーパネルを取り付けました。"},{"en":"When we tested it on the sunny courtyard, the car moved very slowly and stopped halfway.","ja":"晴れた中庭でテストしたとき、車はとてもゆっくりしか動かず、途中で止まってしまいました。"},{"en":"Our club captain, Riku, checked the wheels and realized that the wooden frame was much heavier than we thought.","ja":"部長のリクが車輪を確認し、木製のフレームが思っていたよりずっと重いと気づきました。"},{"en":"To make the car lighter and faster, we replaced the wood with thin plastic sheets and smoother tires.","ja":"車をより軽く速くするため、木材を薄いプラスチック板とよりなめらかなタイヤに交換しました。"},{"en":"We also adjusted the angle of the solar panel so that it could catch more sunlight during the race.","ja":"さらに、レース中により多くの日光を受けられるよう、ソーラーパネルの角度も調整しました。"},{"en":"On race day, ten schools gathered at the park, and our second model ran faster than ever before.","ja":"レース当日、10校が公園に集まり、わたしたちの2号機はこれまでで一番速く走りました。"},{"en":"We did not win first prize, but we finished third and won the special award for best teamwork.","ja":"1等賞は取れませんでしたが3位に入り、ベストチームワーク特別賞を受賞しました。"},{"en":"Through this project, we learned that failing once is often the most useful step toward a better design.","ja":"この挑戦を通じて、一度失敗することこそより良い設計への一番役立つ一歩だと学びました。"}],"quiz":{"q":"Why did the science club replace the wooden frame with thin plastic sheets?","opts":["Because wood was too expensive","To make the car lighter and faster","Because it started to rain","To make the car look bigger"],"ans":1,"exp":"本文に \"To make the car lighter and faster, we replaced the wood with thin plastic sheets...\" とあります。"}},
    {"id":"sr4_12","grade":"4","title":"A Helpful Sign at the Train Station","titleJa":"駅で道案内した英語のひとこと","theme":"道案内・助動詞 could / will・国際交流（英検4級頻出）","sentences":[{"en":"Last Saturday afternoon, Mei was waiting for her mother near the ticket gate at Kyoto Station.","ja":"先週の土曜日の午後、メイは京都駅の改札口近くでお母さんを待っていました。"},{"en":"Suddenly, two travelers from Canada walked up with a folded map and looked a little confused.","ja":"突然、カナダから来た2人の旅行者が折りたたんだ地図を持って近づき、少し困った様子でした。"},{"en":"The woman politely asked, \"Excuse me, could you tell us how to get to the bamboo forest?\"","ja":"女性の旅行者がていねいに「すみません、竹林への行き方を教えていただけますか？」と尋ねました。"},{"en":"Mei felt slightly shy at first, because she had never given directions to foreign visitors before.","ja":"外国からの旅行者に道案内をしたことがなかったので、メイは最初少し照れました。"},{"en":"However, she remembered the simple English phrases she practiced in her daily listening lessons.","ja":"しかし彼女は、毎日のリスニング学習で練習したシンプルな英語フレーズを思い出しました。"},{"en":"She smiled and said clearly, \"Please go to Platform Thirty-Two and take the local train to Saga-Arashiyama.\"","ja":"彼女は笑顔ではっきりと「32番ホームへ行って、嵯峨嵐山行きの普通電車に乗ってください」と言いました。"},{"en":"She also added, \"It will take about fifteen minutes, and the bamboo forest is a short walk from the station.\"","ja":"さらに「15分ほどかかります。竹林は駅から歩いてすぐです」と付け加えました。"},{"en":"The travelers looked relieved, wrote down the platform number, and thanked Mei warmly for her clear explanation.","ja":"旅行者たちはほっとした表情でホーム番号をメモし、わかりやすい説明に温かくお礼を言いました。"},{"en":"Before walking toward the stairs, the man said, \"Your English helped us so much today. Have a wonderful weekend!\"","ja":"階段へ向かう前に男性は「あなたの英語のおかげで本当に助かりました。素敵な週末を！」と言いました。"},{"en":"That five-minute conversation gave Mei huge confidence to keep speaking English without fearing small mistakes.","ja":"その5分間の会話は、小さなミスを恐れず英語を話し続ける大きな自信をメイに与えました。"}],"quiz":{"q":"How long did Mei say the train ride to Saga-Arashiyama would take?","opts":["About five minutes","About fifteen minutes","About thirty-two minutes","About one hour"],"ans":1,"exp":"本文に \"It will take about fifteen minutes...\" とあります。"}},
    {"id":"sr3_10","grade":"3","title":"How Reusable Bags Changed Our Town","titleJa":"マイバッグが変えた町のエコ習慣","theme":"現在完了・受動態・環境と生活習慣（英検3級ライティング＆長文頻出）","sentences":[{"en":"Over the past five years, bringing reusable shopping bags has become a completely natural habit for most people in Japan.","ja":"この5年間で、マイバッグを持参することは日本の多くの人々にとってすっかり自然な習慣になりました。"},{"en":"Since plastic bags were no longer given away for free at supermarkets, shoppers have started carrying foldable cloth bags everywhere.","ja":"スーパーでレジ袋が無料配布されなくなって以来、買い物客はどこへでも折りたたみ式の布バッグを持ち歩くようになりました。"},{"en":"At first, many customers worried that remembering a bag every time they visited a convenience store would be inconvenient.","ja":"当初、多くの客はコンビニへ行くたびにバッグを覚えておくのは不便だろうと心配していました。"},{"en":"However, local shops soon introduced lightweight bags that can be folded into the size of a small key holder.","ja":"しかし地元のお店はすぐに、小さなキーホルダーほどの大きさに折りたためる軽量バッグを取り入れました。"},{"en":"In addition, several schools held design contests where students created colorful eco-bags featuring local animals and landmarks.","ja":"さらにいくつかの学校ではデザインコンテストが開かれ、生徒たちが地元の動物や名所を描いたカラフルなエコバッグを作りました。"},{"en":"According to a recent city report, the amount of single-use plastic waste collected in our town has dropped by more than half.","ja":"最近の市の報告書によると、わたしたちの町で回収される使い捨てプラスチックごみの量は半分以上に減りました。"},{"en":"Experts point out that reusable bags are most effective when each bag is washed regularly and used hundreds of times.","ja":"専門家は、マイバッグは1枚を定期的に洗って何度も繰り返し使ったときに最も効果が高いと指摘しています。"},{"en":"Because throwing away a cloth bag after only a few uses actually wastes more energy than using a thin plastic one.","ja":"なぜなら、布バッグを数回使っただけで捨ててしまうと、薄いプラスチック袋を使うよりかえって多くのエネルギーを無駄にするからです。"},{"en":"It is encouraging to see how a small rule at the cash register has helped families talk more openly about protecting nature.","ja":"レジでの小さなルールが、家族みんなで自然を守ることについてより率直に話し合うきっかけになったのは心強いことです。"},{"en":"Lasting environmental change rarely happens overnight, yet millions of daily choices together can build a cleaner future.","ja":"持続的な環境の変化は一夜にして起こるものではありませんが、何百万もの日々の選択が合わさることで、よりきれいな未来を築くことができます。"}],"quiz":{"q":"What do experts say makes reusable cloth bags most effective?","opts":["Buying a new bag every week","Washing each bag regularly and using it hundreds of times","Using them only at convenience stores","Keeping them unfolded at home"],"ans":1,"exp":"本文に \"reusable bags are most effective when each bag is washed regularly and used hundreds of times.\" とあります。"}},
    {"id":"sr3_11","grade":"3","title":"Learning Together with AI Study Partners","titleJa":"AI学習パートナーとの上手な付き合い方","theme":"関係代名詞・動名詞・テクノロジーと教育（英検3級2024新形式Eメール＆意見論述対策）","sentences":[{"en":"In recent years, digital tools powered by artificial intelligence have dramatically changed the way junior high students study English.","ja":"近年、人工知能を活用したデジタルツールは、中学生の英語の学び方を劇的に変えました。"},{"en":"In the past, learners who wanted immediate feedback on their writing or pronunciation often had to wait until the next school lesson.","ja":"かつては、英作文や発音についてすぐにフィードバックをもらいたい学習者は、次の学校の授業まで待たなければならないことがよくありました。"},{"en":"Today, a smart study app can check grammar mistakes, suggest natural expressions, and review difficult words at the exact moment you might forget them.","ja":"今日では、賢い学習アプリが文法ミスをチェックし、自然な表現を提案し、忘れそうなちょうどその瞬間に苦手な単語を復習させてくれます。"},{"en":"For shy students who hesitate to speak English in front of a large class, practicing aloud with an app feels much less stressful.","ja":"大勢のクラスの前で英語を話すのをためらう恥ずかしがり屋の生徒にとって、アプリに向かって声に出して練習することははるかに気楽に感じられます。"},{"en":"Still, teachers emphasize that technology works best as a helpful coach rather than a shortcut that does all the thinking for you.","ja":"それでも先生方は、テクノロジーは自分の代わりに全部考えてくれる近道としてではなく、頼もしいコーチとして使うのが一番だと強調します。"},{"en":"If a student simply copies an answer generated by a computer without understanding why it is correct, real communication skills will not grow.","ja":"もし生徒が、なぜ正しいのかを理解せずにコンピュータが作った答えをただ写すだけなら、本当の意味でのコミュニケーション力は伸びません。"},{"en":"Instead, successful learners try writing their own sentences first, check the feedback carefully, and read the improved version aloud several times.","ja":"その代わりに、うまくいく学習者はまず自分の力で英文を書き、フィードバックをていねいに確認し、改善された文を何度も声に出して読みます。"},{"en":"It is also important to use what you practice on screen in real conversations with teachers, classmates, and international friends.","ja":"画面上で練習したことを、先生やクラスメート、海外の友人との実際の会話で使うことも大切です。"},{"en":"When human curiosity and smart technology support each other, every student can learn at their own pace with steady joy.","ja":"人間の好奇心と賢いテクノロジーが支え合うとき、すべての生徒が自分のペースで着実に楽しく学ぶことができます。"},{"en":"Ultimately, the goal of any study tool is not to replace human effort, but to turn daily practice into lasting confidence.","ja":"究極的には、どんな学習ツールの目標も人間の努力に取って代わることではなく、日々の練習を揺るぎない自信へと変えることなのです。"}],"quiz":{"q":"How do successful learners use AI feedback according to the passage?","opts":["They copy computer answers directly without reading them.","They write their own sentences first, check feedback, and read the improved version aloud.","They avoid speaking English with teachers and classmates.","They stop memorizing new vocabulary completely."],"ans":1,"exp":"本文に \"successful learners try writing their own sentences first, check the feedback carefully, and read the improved version aloud several times.\" とあります。"}},
    {"id":"sr3_12","grade":"3","title":"One Week with a Homestay Family in Melbourne","titleJa":"メルボルンでの1週間ホームステイ体験","theme":"現在完了・間接疑問文・異文化理解と面接対策（英検3級頻出テーマ）","sentences":[{"en":"Last August, fourteen-year-old Kanna traveled to Melbourne, Australia, to spend one unforgettable week with a local homestay family.","ja":"去年の8月、14歳のカンナは地元のホームステイ先で忘れられない1週間を過ごすため、オーストラリアのメルボルンへ旅立ちました。"},{"en":"Before her plane landed, she was nervous about whether she would be able to understand fast natural English at the dinner table.","ja":"飛行機が着陸する前、彼女は食卓での速くて自然な英語を理解できるかどうか緊張していました。"},{"en":"When she arrived at the Wilson family's sunny brick house, their cheerful dog ran to greet her before anyone else.","ja":"ウィルソン一家の日当たりの良いレンガ造りの家に着くと、誰よりも先に元気な犬が彼女を迎えに走ってきました。"},{"en":"Mrs. Wilson spoke warmly and told Kanna never to feel embarrassed about asking someone to repeat a sentence slowly.","ja":"ウィルソン夫人は温かく話しかけ、ゆっくり言い直してほしいと頼むことを決して恥ずかしがらなくていいとカンナに伝えました。"},{"en":"During the week, Kanna attended a local school in the morning and helped prepare dinner with the family in the evening.","ja":"その週の間、カンナは午前中に地元の学校へ通い、夕方は家族と一緒に夕食の準備を手伝いました。"},{"en":"On Friday night, she cooked Japanese curry and rice using ingredients that she and Mr. Wilson had bought at a lively neighborhood market.","ja":"金曜日の夜、彼女はウィルソンさんと活気ある近所の市場で買った材料を使って日本のカレーライスを作りました。"},{"en":"While eating together, they compared school clubs, favorite weekend sports, and seasonal holidays between Japan and Australia.","ja":"一緒に食事をしながら、日本とオーストラリアの部活動や週末に人気のスポーツ、季節の行事について語り合いました。"},{"en":"Kanna was surprised to learn that August is winter in Australia, so people were wearing warm coats while her friends in Tokyo enjoyed summer.","ja":"カンナは8月がオーストラリアでは冬であり、東京の友だちが夏を楽しんでいる間にここではみんな温かいコートを着ていることに驚きました。"},{"en":"By the final morning, she realized that kindness, eye contact, and curiosity matter even more than speaking with perfect grammar.","ja":"最終日の朝までに、彼女は完璧な文法で話すこと以上に、優しさやアイコンタクト、そして好奇心が大切だと気づきました。"},{"en":"Since returning to Japan, Kanna has exchanged monthly video messages with the Wilsons and hopes to visit them again in high school.","ja":"日本へ帰国して以来、カンナはウィルソン一家と毎月ビデオメッセージを交換しており、高校生になったらまた訪ねたいと願っています。"}],"quiz":{"q":"What surprised Kanna about the season in Australia during her August stay?","opts":["It was hotter than Tokyo.","August is winter in Australia, so people wore warm coats.","School was closed for the whole month.","People did not eat curry and rice."],"ans":1,"exp":"本文に \"August is winter in Australia, so people were wearing warm coats...\" とあります。"}}
  ];

  // Phase 122 (ORT Slash-Reading): Insert clean reading chunks (/) for direct English-order comprehension
  function toSlashReading(enSentence) {
    const raw = String(enSentence || '').trim();
    if (!raw) return '';
    let s = raw
      // Pause after commas
      .replace(/,\s+/g, ', / ')
      // Pause before clause conjunctions & relative pronouns
      .replace(/\s+(and|but|so|because|when|while|if|although|though|even though|that|which|who|where)\s+/gi, ' / $1 ')
      // Pause before common prepositional chunks (avoiding splitting short 2-word openings)
      .replace(/\s+(in|on|at|with|for|from|near|under|behind|after|before|during|about|around|into|across|through|without)\s+/gi, ' / $1 ');
    // Clean up any double slashes or leading slashes
    s = s.replace(/\/\s*\//g, '/').replace(/^\s*\/\s*/, '').replace(/\s{2,}/g, ' ').trim();
    return s;
  }

  const WORD_MILESTONES = [500, 1000, 2000, 3000, 4500, 6000, 10000];

  const api = {
    STORIES: STORY_READERS,
    WORD_MILESTONES,
    getStoriesByGrade: function (grade) {
      return STORY_READERS.filter(s => String(s.grade) === String(grade));
    },
    getStoryById: function (id) {
      return STORY_READERS.find(s => s.id === id) || null;
    },
    countWords: function (story) {
      if (!story || !Array.isArray(story.sentences)) return 0;
      return story.sentences.reduce((sum, s) => sum + String(s.en || '').trim().split(/\s+/).filter(Boolean).length, 0);
    },
    getTotalWords: function () {
      return STORY_READERS.reduce((sum, st) => sum + api.countWords(st), 0);
    },
    getGradeWordCounts: function () {
      const out = { '5': 0, '4': 0, '3': 0 };
      for (const st of STORY_READERS) {
        const g = String(st.grade);
        if (out[g] !== undefined) out[g] += api.countWords(st);
      }
      return out;
    },
    toSlashReading,
    getStorySlashLines: function (story) {
      const st = typeof story === 'string' ? api.getStoryById(story) : story;
      if (!st || !Array.isArray(st.sentences)) return [];
      return st.sentences.map(line => ({
        en: line.en,
        slash: toSlashReading(line.en),
        ja: line.ja
      }));
    },
    getNextUnreadStory: function (grade, readStoryIds) {
      const list = api.getStoriesByGrade(grade);
      if (!list.length) return null;
      const set = new Set(Array.isArray(readStoryIds) ? readStoryIds : []);
      return list.find(st => !set.has(st.id)) || list[0];
    },
    getMilestoneProgress: function (readStoryIds) {
      const set = new Set(Array.isArray(readStoryIds) ? readStoryIds : []);
      let readWords = 0;
      for (const st of STORY_READERS) {
        if (set.has(st.id)) readWords += api.countWords(st);
      }
      const nextMilestone = WORD_MILESTONES.find(m => readWords < m) || WORD_MILESTONES[WORD_MILESTONES.length - 1];
      const pct = Math.min(100, Math.round((readWords / nextMilestone) * 100));
      return {
        readStories: set.size,
        totalStories: STORY_READERS.length,
        readWords,
        libraryTotalWords: api.getTotalWords(),
        nextMilestone,
        pct
      };
    }
  };

  if (typeof window !== 'undefined') window.EIGO_FLOW_STORY_READERS = api;
  if (typeof globalThis !== 'undefined') globalThis.EIGO_FLOW_STORY_READERS = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
