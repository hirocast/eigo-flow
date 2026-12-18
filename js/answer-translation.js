/* Eigo Flow — full-sentence JA translations & reasoning after answering (4-choice & listening) */
(function (global) {
  'use strict';

  var ANSWER_TRANSLATIONS = {
    "() bag is this? — It is Yumi's.": "これは誰のかばんですか？ ― ユミのものです。",
    "() is your birthday? — It is on May 10.": "あなたの誕生日はいつですか？ ― 5月10日です。",
    "() it rains tomorrow, we will stay at home.": "明日雨が降ったら、私たちは家にいます。",
    "() it was raining, many people came to the festival.": "雨が降っていたけれども、多くの人がお祭りに来ました。",
    "() you play the guitar? — Yes, I can.": "ギターを弾けますか？ ― はい、弾けます。",
    "A: () I open the window? B: Yes, please.": "A：窓を開けてもいいですか？ B：はい、どうぞ。",
    "A: () bag is this? B: It is Ken's bag.": "A：これは誰のかばんですか？ B：ケンのかばんです。",
    "A: () bag is this? B: It is Ken's.": "A：これは誰のかばんですか？ B：ケンのものです。",
    "A: () do you like better, dogs or cats? B: I like dogs better.": "A：犬と猫、どちらが好きですか？ B：犬のほうが好きです。",
    "A: () is the weather today? B: It is sunny.": "A：今日の天気はどうですか？ B：晴れています。",
    "A: () is your birthday? B: It is May 5th.": "A：あなたの誕生日はいつですか？ B：5月5日です。",
    "A: () is your birthday? B: It is on May 5th.": "A：あなたの誕生日はいつですか？ B：5月5日です。",
    "A: () play tennis after school! B: Sounds good!": "A：放課後テニスをしよう！ B：いいね！",
    "A: () shall we meet tomorrow? B: Let's meet at the station.": "A：明日どこで会いましょうか？ B：駅で会いましょう。",
    "A: () you swim? B: Yes, I can swim fast.": "A：泳げますか？ B：はい、速く泳げます。",
    "A: Are you good () soccer? B: Yes, I play it every day.": "A：サッカーは得意ですか？ B：はい、毎日しています。",
    "A: Can you swim fast? B: Yes, I ().": "A：速く泳げますか？ B：はい、泳げます。",
    "A: Could you tell me the way to the post office? B: Sure. It is () the bank and the hospital.": "A：郵便局への道を教えてもらえますか？ B：いいですよ。銀行と病院の間にあります。",
    "A: Could you tell me the way to the station? B: ()": "A：駅への道を教えてもらえますか？ B：いいですよ。まっすぐ行ってください。",
    "A: Excuse me. Where is the station? B: Go straight and turn ().": "A：すみません。駅はどこですか？ B：まっすぐ行って左に曲がってください。",
    "A: Have you finished your homework ()? B: Yes, I have already finished it.": "A：もう宿題を終えましたか？ B：はい、もう終えました。",
    "A: Here you are. B: ()": "A：はい、どうぞ。 B：ありがとうございます。",
    "A: How () apples do you want? B: Three, please.": "A：りんごはいくつ欲しいですか？ B：3つください。",
    "A: How () do you play tennis? B: Twice a week.": "A：どのくらい頻繁にテニスをしますか？ B：週に2回です。",
    "A: How () does it take to get there? B: About twenty minutes.": "A：そこへ着くのにどれくらいかかりますか？ B：約20分です。",
    "A: How () is this umbrella? B: It is 800 yen.": "A：この傘はいくらですか？ B：800円です。",
    "A: How () is your brother? B: He is ten years old.": "A：あなたの弟は何歳ですか？ B：10歳です。",
    "A: How about () to the zoo this weekend? B: That sounds great!": "A：今週末、動物園に行くのはどうですか？ B：いいですね！",
    "A: How is the () today? B: It is sunny and warm.": "A：今日の天気はどうですか？ B：晴れて暖かいです。",
    "A: How long does it take to walk to the library? B: ()": "A：図書館まで歩いてどのくらいかかりますか？ B：約10分です。",
    "A: I failed the math test. B: () You can do better next time!": "A：数学のテストに落ちました。 B：元気を出して！次はもっとよくできますよ！",
    "A: I lost my favorite pen at school today. B: () I hope you find it tomorrow.": "A：今日学校でお気に入りのペンをなくしました。 B：残念ですね。明日見つかるといいですね。",
    "A: May I () your dictionary? B: Sure, here you are.": "A：辞書を借りてもいいですか？ B：いいですよ、どうぞ。",
    "A: May I try on this jacket? B: () The fitting room is over there.": "A：このジャケットを試着してもいいですか？ B：もちろんです。試着室はあちらです。",
    "A: Shall I carry that heavy bag for you? B: () It's really kind of you.": "A：その重いかばんを持ちましょうか？ B：はい、お願いします。とても親切ですね。",
    "A: Thank you for your help. B: ()": "A：手伝ってくれてありがとう。 B：どういたしまして。",
    "A: Thank you so much for helping me with my project. B: ()": "A：プロジェクトを手伝ってくれて本当にありがとう。 B：どういたしまして。",
    "A: Thank you very much! B: ().": "A：ありがとうございます！ B：どういたしまして。",
    "A: What () do you like? B: I like blue.": "A：何色が好きですか？ B：青が好きです。",
    "A: What time do you get up? B: I usually get up () six.": "A：何時に起きますか？ B：たいてい6時に起きます。",
    "A: Whose bag is this? B: It is ().": "A：これは誰のかばんですか？ B：私のものです。",
    "A: Would you like some coffee? B: ()": "A：コーヒーはいかがですか？ B：はい、お願いします。",
    "A: Would you like some more tea? B: () I'm full now.": "A：お茶をもう少しいかがですか？ B：いいえ、結構です。もうお腹いっぱいです。",
    "A: Would you like some tea? B: (). I am very thirsty.": "A：お茶はいかがですか？ B：はい、お願いします。とても喉が渇いています。",
    "Cheese is made () milk.": "チーズは牛乳から作られます。",
    "Could you () me the salt, please?": "塩を取ってもらえますか？",
    "Could you tell me () to use this machine?": "この機械の使い方を教えてもらえますか？",
    "Could you tell me where ()?": "駅がどこにあるか教えてもらえますか？",
    "Do you know () the museum opens today?": "今日博物館が何時に開くか知っていますか？",
    "Do you know () the museum opens?": "博物館が何時に開くか知っていますか？",
    "Does Ken like math? — No, he ().": "ケンは数学が好きですか？ ― いいえ、好きではありません。",
    "Does Yumi () math every day?": "ユミは毎日数学を勉強しますか？",
    "Don't () in the library.": "図書館で走ってはいけません。",
    "English is () in many countries around the world.": "英語は世界中の多くの国で話されています。",
    "Have you () visited Hokkaido?": "北海道を訪れたことがありますか？",
    "Have you ever () to Okinawa?": "沖縄へ行ったことがありますか？",
    "Have you finished your homework ()?": "もう宿題を終えましたか？",
    "He finished () his room before noon.": "彼は正午前に部屋の掃除を終えました。",
    "He was () tired that he fell asleep at eight.": "彼はとても疲れていたので、8時に眠ってしまいました。",
    "He was () tired that he fell asleep right away.": "彼はとても疲れていたので、すぐに眠ってしまいました。",
    "He was () tired that he went to bed early.": "彼はとても疲れていたので、早く寝ました。",
    "He was too busy () attend the meeting.": "彼は忙しすぎて会議に出席できませんでした。",
    "How () have you lived in this city?": "この町にどのくらい住んでいますか？",
    "How () have you played the piano?": "どのくらいピアノを弾いていますか？",
    "How () is your sister? — She is ten.": "あなたの妹は何歳ですか？ ― 10歳です。",
    "How () pens do you have? — I have three.": "ペンを何本持っていますか？ ― 3本持っています。",
    "How many () do you have in your bag?": "あなたのかばんの中に本は何冊ありますか？",
    "I () a student at Sakura Elementary School.": "私はさくら小学校の生徒です。",
    "I () eat breakfast at seven every day.": "私はたいてい毎日7時に朝ごはんを食べます。",
    "I am looking forward () seeing you soon.": "私はあなたに会えるのを楽しみにしています。",
    "I am looking forward to () you next month.": "来月あなたに会えるのを楽しみにしています。",
    "I do not know () the shop opens today.": "今日店が何時に開くか分かりません。",
    "I don't know () to buy for my friend's birthday.": "友達の誕生日に何を買えばよいか分かりません。",
    "I don't know () to use this new camera.": "私はこの新しいカメラの使い方が分かりません。",
    "I don't know how () this machine.": "この機械の使い方が分かりません。",
    "I enjoyed () with my friends at the beach.": "私は海辺で友達と泳ぐのを楽しみました。",
    "I finished () my homework before dinner.": "夕食前に宿題を終えました。",
    "I go to school () bus every morning.": "私は毎朝バスで学校へ行きます。",
    "I have () Ken since we were in elementary school.": "私は小学生のときからケンを知っています。",
    "I have () in Osaka since I was five.": "私は5歳のときから大阪に住んでいます。",
    "I have a friend () lives in Australia.": "私にはオーストラリアに住んでいる友達がいます。",
    "I have a lot of homework () today.": "今日やる宿題がたくさんあります。",
    "I have known Yuki () we were six years old.": "私は6歳のときからユキを知っています。",
    "I have lived in Tokyo () ten years.": "私は東京に10年間住んでいます。",
    "I have lived in this town () 2020.": "私は2020年からこの町に住んでいます。",
    "I have to () care of my little brother today.": "今日は弟の世話をしなければなりません。",
    "I stopped () TV and started studying.": "テレビを見るのをやめて、勉強を始めました。",
    "I think () math is very interesting.": "数学はとても面白いと思います。",
    "I think () this movie is very interesting.": "この映画はとても面白いと思います。",
    "I used () play baseball when I was a child.": "私は子供のころ、よく野球をしていました。",
    "I usually get () at six thirty.": "私はたいてい6時30分に起きます。",
    "I want () a doctor in the future.": "私は将来、医者になりたいです。",
    "I want () visit Kyoto next summer.": "私は来年の夏に京都を訪れたいです。",
    "I was () dinner when you called me last night.": "昨夜あなたが電話したとき、私は夕食を作っていました。",
    "I went to the park () play tennis with Ken.": "私はケンとテニスをするために公園へ行きました。",
    "I went to the station to () my aunt.": "私はおばを迎えに駅へ行きました。",
    "I will call you () I arrive at the station.": "駅に着いたら電話します。",
    "I wonder () it will rain tomorrow.": "明日雨が降るかどうか気になります。",
    "If it () sunny tomorrow, we will go hiking.": "明日晴れたら、私たちはハイキングに行きます。",
    "It () rain tomorrow afternoon.": "明日の午後、雨が降るでしょう。",
    "It is easy () him to solve that math problem.": "彼がその数学の問題を解くのは簡単です。",
    "It is important () us to protect nature.": "私たちが自然を守ることは大切です。",
    "It is important for us () breakfast every day.": "私たちが毎日朝ごはんを食べることは大切です。",
    "It was raining, () we stayed at home.": "雨が降っていたので、私たちは家にいました。",
    "Ken can run () than his older brother.": "ケンは兄より速く走れます。",
    "Ken can swim as () as his older brother.": "ケンは兄と同じくらい速く泳げます。",
    "Ken does not () coffee.": "ケンはコーヒーを飲みません。",
    "Ken enjoys () the guitar after school.": "ケンは放課後ギターを弾くのを楽しんでいます。",
    "Ken has studied French () 2023.": "ケンは2023年からフランス語を勉強しています。",
    "Ken is () an email to his friend now.": "ケンは今、友達にメールを書いています。",
    "Kyoto is famous () its old temples and shrines.": "京都は古い寺や神社で有名です。",
    "Kyoto is known () its old temples and shrines.": "京都は古い寺や神社で知られています。",
    "Let's () to the park together!": "一緒に公園へ行きましょう！",
    "Let's walk to the station () of taking a taxi.": "タクシーに乗る代わりに駅まで歩きましょう。",
    "Look at that dog! It () very cute.": "あの犬を見て！とてもかわいく見えます。",
    "Look at the boy () under the big tree.": "大きな木の下で眠っている少年を見てください。",
    "Look at the picture () by my little sister.": "妹によって描かれた絵を見てください。",
    "Look! The birds are () in the sky.": "見て！鳥が空を飛んでいます。",
    "Look! The cat is () on the sofa.": "見て！猫がソファの上で寝ています。",
    "Math is () difficult than English for me.": "私にとって数学は英語より難しいです。",
    "Mr. Smith () us English two years ago.": "スミス先生は2年前に私たちに英語を教えてくれました。",
    "Mt. Fuji is the () mountain in Japan.": "富士山は日本でいちばん高い山です。",
    "My answer was different () yours.": "私の答えはあなたの答えと違いました。",
    "My aunt was () in Hokkaido in 1985.": "私のおばは1985年に北海道で生まれました。",
    "My birthday is () August.": "私の誕生日は8月です。",
    "My brother () soccer every Saturday.": "私の兄は毎週土曜日にサッカーをします。",
    "My brother () soccer every afternoon.": "私の兄は毎日の午後サッカーをします。",
    "My brother hasn't come home from school ().": "兄はまだ学校から帰宅していません。",
    "My father () a teacher at a junior high school.": "私の父は中学校の先生です。",
    "My father () like coffee. He drinks tea.": "私の父はコーヒーが好きではありません。お茶を飲みます。",
    "My father () me a new watch for my birthday.": "父は誕生日に新しい時計を買ってくれました。",
    "My father () me a new watch for my birthday last year.": "父は去年の誕生日に新しい時計を買ってくれました。",
    "My father () to Kyoto last week.": "父は先週、京都へ行きました。",
    "My father gave () a nice bicycle on my birthday.": "父は誕生日に素敵な自転車をくれました。",
    "My mother () me a new watch last week.": "母は先週、新しい時計を買ってくれました。",
    "My mother asked me () clean my room.": "母は私に部屋を掃除するよう頼みました。",
    "My mother asked me () the dishes after dinner.": "母は私に夕食後に皿を洗うよう頼みました。",
    "My mother told me () my room before dinner.": "母は私に夕食前に部屋を掃除するよう言いました。",
    "My sister () the piano very well.": "私の姉はピアノをとても上手に弾きます。",
    "My sister has () to Hokkaido three times.": "姉は北海道へ3回行ったことがあります。",
    "My sister is going () visit Kyoto next weekend.": "姉は来週末、京都を訪れる予定です。",
    "My sister is very interested () Japanese history.": "姉は日本の歴史にとても興味があります。",
    "Please () on your coat. It is cold outside.": "コートを着てください。外は寒いです。",
    "Please () quiet in the library.": "図書館では静かにしてください。",
    "Please () the window. It is hot here.": "窓を開けてください。ここは暑いです。",
    "Please () your textbook to page 12.": "教科書の12ページを開いてください。",
    "Please call me () you arrive at the station.": "駅に着いたら電話してください。",
    "Please give me something () drink.": "何か飲み物をください。",
    "Please look () my cat while I am away.": "私がいない間、猫の世話をお願いします。",
    "Please take good care () my dog while I am away.": "私がいない間、私の犬をよく世話してください。",
    "Please tell me () he came to Japan.": "彼がいつ日本に来たか教えてください。",
    "Please tell me () to get to the nearest post office.": "いちばん近い郵便局への行き方を教えてください。",
    "She () reading a book when I called her.": "私が電話したとき、彼女は本を読んでいました。",
    "She enjoys () pictures in her free time.": "彼女は暇な時間に絵を描くのを楽しんでいます。",
    "She gave () a nice birthday present.": "彼女は私に素敵な誕生日プレゼントをくれました。",
    "She gets up () six thirty every morning.": "彼女は毎朝6時30分に起きます。",
    "She goes to school () foot every morning.": "彼女は毎朝、歩いて学校へ行きます。",
    "She has () finished her math homework.": "彼女はもう数学の宿題を終えました。",
    "She has been to London () times.": "彼女はロンドンへ何度か行ったことがあります。",
    "She is very proud () her school basketball team.": "彼女は学校のバスケットボールチームをとても誇りに思っています。",
    "She likes () comic books at home.": "彼女は家で漫画を読むのが好きです。",
    "She took part () the speech contest last month.": "彼女は先月、スピーチコンテストに参加しました。",
    "She wants () a doctor in the future.": "彼女は将来、医者になりたいです。",
    "Soccer is the () popular sport in my class.": "サッカーは私のクラスでいちばん人気のあるスポーツです。",
    "The book () by Mr. Sato became very famous.": "佐藤さんによって書かれた本はとても有名になりました。",
    "The book () in English was very interesting.": "英語で書かれた本はとても面白かったです。",
    "The boy () the guitar on the stage is my cousin.": "ステージでギターを弾いている少年は私のいとこです。",
    "The dog () under the tree looks very sleepy.": "木の下で眠っている犬はとても眠そうです。",
    "The dog is () the table, not on it.": "犬はテーブルの下にいます。上ではありません。",
    "The girl () is playing the violin is my cousin.": "バイオリンを弾いている少女は私のいとこです。",
    "The girl () is talking with Mr. Brown is my cousin.": "ブラウンさんと話している少女は私のいとこです。",
    "The girl () is talking with Ms. Sato is my sister.": "佐藤さんと話している少女は私の姉です。",
    "The letter was () by my grandmother.": "その手紙は祖母によって書かれました。",
    "The movie was so () that everyone cried.": "その映画はとても感動的だったので、全員が泣きました。",
    "The news made everyone in the room ().": "その知らせは部屋にいた全員を幸せにしました。",
    "The park was full () people enjoying cherry blossoms.": "公園は桜を楽しむ人々でいっぱいでした。",
    "The song () in 1985 is still popular today.": "1985年に書かれたその歌は今日でも人気があります。",
    "The teacher told the students () quiet during the test.": "先生は生徒たちにテスト中静かにするよう言いました。",
    "The window was () by a baseball yesterday.": "窓は昨日、野球のボールで割られました。",
    "There () many students in the gym now.": "今、体育館に生徒がたくさんいます。",
    "There () two dogs under the tree.": "木の下に犬が2匹います。",
    "There () two libraries in this town.": "この町には図書館が2つあります。",
    "There are () books on the desk.": "机の上に本がたくさんあります。",
    "There are twelve () in a year.": "1年には12か月あります。",
    "These apples were () in Aomori.": "これらのりんごは青森で育てられました。",
    "They () from Australia. They speak English.": "彼らはオーストラリア出身です。英語を話します。",
    "This book is () interesting than that one.": "この本はあの本より面白いです。",
    "This box is () heavy for me to carry alone.": "この箱は重すぎて、私一人では運べません。",
    "This box is () of old photographs.": "この箱は古い写真でいっぱいです。",
    "This castle was () about four hundred years ago.": "この城は約400年前に建てられました。",
    "This desk is made () wood.": "この机は木でできています。",
    "This is () umbrella. It is blue.": "これは傘です。青いです。",
    "This is the () mountain in Japan.": "これは日本でいちばん高い山です。",
    "This is the book () I bought at the station yesterday.": "これは私が昨日駅で買った本です。",
    "This movie is () interesting than that one.": "この映画はあの映画より面白いです。",
    "This movie made everyone in the theater ().": "この映画は映画館にいた全員を泣かせました。",
    "This old bridge was () more than 100 years ago.": "この古い橋は100年以上前に建てられました。",
    "This temple was () about 500 years ago.": "この寺は約500年前に建てられました。",
    "Tokyo is one of the () cities in the world.": "東京は世界でいちばん大きな都市の1つです。",
    "Tom has () get up early tomorrow morning.": "トムは明日の朝、早く起きなければなりません。",
    "Tom has () to the library, so he is not here now.": "トムは図書館へ行ってしまったので、今ここにいません。",
    "We () a great time at the beach last Sunday.": "私たちは先週の日曜日、海辺で楽しい時間を過ごしました。",
    "We are going to () a party next Sunday.": "私たちは来週の日曜日にパーティーを開く予定です。",
    "We are very () in Japanese history.": "私たちは日本の歴史にとても興味があります。",
    "We do not () school on Sundays.": "私たちは日曜日に学校へ行きません。",
    "We do not go to school () Sundays.": "私たちは日曜日に学校へ行きません。",
    "We have math class () Monday.": "私たちは月曜日に数学の授業があります。",
    "We should () care of our planet.": "私たちは地球を大切にすべきです。",
    "We should () plastic bottles to protect nature.": "自然を守るためにペットボトルをリサイクルすべきです。",
    "We were all surprised () the big news.": "私たちはみんなその大きな知らせに驚きました。",
    "What () is it now? — It is four o'clock.": "今何時ですか？ ― 4時です。",
    "When I arrived at the park, Tom () running.": "私が公園に着いたとき、トムは走っていました。",
    "Which season do you like (), spring or autumn?": "春と秋、どちらの季節が好きですか？",
    "You () brush your teeth before going to bed.": "寝る前に歯を磨くべきです。",
    "You () finish your homework before dinner.": "夕食の前に宿題を終えなければなりません。",
    "You () finish your homework before watching TV.": "テレビを見る前に宿題を終えなければなりません。",
    "You () not run in the hallway.": "廊下を走ってはいけません。",
    "You don't () to bring your umbrella. It's sunny.": "傘を持ってくる必要はありません。晴れています。",
    "You had () go to bed early tonight.": "今夜は早く寝たほうがよいです。",
    "Yumi is () than her sister.": "ユミは姉より背が高いです。",
    '【不規則過去分詞】This story was () by a famous author.': 'この物語は有名な作家によって書かれました。',
    '【不規則過去分詞】French is () in Canada as well as France.': 'フランス語はフランスだけでなくカナダでも話されています。',
    '【不規則過去分詞】Yuki was () as the leader of our team.': 'ユキは私たちのチームのリーダーに選ばれました。',
    '【不規則過去分詞】My favorite cup was () by accident.': '私のお気に入りのカップはうっかり割られてしまいました。',
    '【不規則過去分詞】These photos were () in Hokkaido last winter.': 'これらの写真は去年の冬に北海道で撮られました。',
    '【不規則過去分詞】This watch was () to me by my grandfather.': 'この時計は祖父から私に贈られたものです。',
    '【不規則過去分詞】Have you ever () natto?': 'これまでに納豆を食べたことがありますか？',
    '【不規則過去分詞】I have () that movie three times.': '私はその映画を3回見たことがあります。',
    '【不規則過去分詞】We have () each other for five years.': '私たちはお互いを5年間知っています。',
    '【不規則過去分詞】Many oranges are () in Ehime.': '愛媛ではたくさんのミカンが育てられています。',
    '【不規則過去分詞】This manga was () by a high school student.': 'このマンガは高校生によって描かれました。',
    '【不規則過去分詞】Many leaves have () on the ground.': 'たくさんの葉が地面に落ちました。',
    '【不規則過去分詞】Oh no! I have () my homework at home!': 'しまった！宿題を家に忘れてしまいました！',
    '【不規則過去分詞】The ball was () very far by the player.': 'そのボールはその選手によってとても遠くへ投げられました。',
    '【不規則過去分詞】Have you ever () a car in another country?': 'これまでに外国で車を運転したことがありますか？',
    '【頻出熟語】Ken is very interested () robotics.': 'ケンはロボット工学にとても興味があります。',
    '【頻出熟語】My sister is good () playing the violin.': '私の妹（姉）はバイオリンを弾くのが得意です。',
    '【頻出熟語】We are very proud () our hometown.': '私たちは自分たちの故郷をとても誇りに思っています。',
    '【頻出熟語】Everyone was surprised () his high score.': 'みんな彼の高い点数に驚きました。',
    '【頻出熟語】Hokkaido is famous () its delicious ramen.': '北海道はおいしいラーメンで有名です。',
    '【頻出熟語】I am looking forward to () to Kyoto.': '私は京都へ行くのをとても楽しみにしています。',
    '【頻出熟語】The station was full () travelers.': 'その駅は旅行者でいっぱいでした。',
    '【頻出熟語】Paper is made () wood.': '紙は木から作られます。',
    '【頻出熟語】She takes care () her little brother every day.': '彼女は毎日、幼い弟の世話をしています。',
    '【頻出熟語】Let\'s get ready () the English test!': '英語のテストの準備をしよう！',
    '【頻出熟語】My grandfather () to be a math teacher.': '私の祖父は以前、数学の先生でした。',
    '【頻出熟語】Japanese schools are different () American ones.': '日本の学校はアメリカの学校とは異なります。',
    '【頻出熟語】I drank tea () of coffee this morning.': '今朝はコーヒーの代わりにお茶を飲みました。',
    '【頻出熟語】There is a big tree in () of the library.': '図書館の前に大きな木があります。',
    '【頻出熟語】Don\'t be afraid () making mistakes in English!': '英語で間違いをすることを恐れないで！',
    'The box was () heavy that I could not carry it alone.': 'その箱はとても重かったので、私は一人で運ぶことができませんでした。',
    'This movie is () interesting that I want to watch it again.': 'この映画はとてもおもしろいので、もう一度見たいです。',
    'My sister is good () drawing pictures.': '私の姉（妹）は絵を描くのが得意です。',
    'A: Can your brother play the piano? B: Yes, he ().': 'A：あなたのお兄さん（弟）はピアノを弾けますか？ B：はい、弾けます。',
    'Look! Ken is () his bike in the park.': '見て！ケンは公園で自転車に乗っています。',
    'Please () your textbook to page ten.': '教科書の10ページを開いてください。'
  };

  var LISTENING_QUESTION_TRANSLATIONS = {
  "How did Rina raise money for the hospital?": "リナはどのようにして病院のための募金を集めましたか？",
  "How does Emma go to school?": "エマはどのようにして学校へ行きますか？",
  "How does Mike go to school?": "マイクはどのようにして学校へ行きますか？",
  "How does Sam feel?": "サムは今どんな気分（状態）ですか？",
  "How does Yuki feel about her new school?": "ユキは新しい学校についてどう感じていますか？",
  "How does the boy go to school?": "男の子はどのようにして学校へ行きますか？",
  "How does the person get to the post office?": "その人はどのようにして郵便局へ行きますか？",
  "How is the park's electricity made?": "その公園の電気はどのように作られていますか？",
  "How long did it take them to reach the top?": "彼らが山頂に着くのにどのくらいかかりましたか？",
  "How long does it take by bus?": "バスでどのくらい時間がかかりますか？",
  "How long does it take to get to the museum by bus?": "バスで博物館へ行くのにどのくらいかかりますか？",
  "How long does the garden tour last?": "庭園ツアーはどのくらいの時間続きますか？",
  "How long will the bus stop at Central Aquarium?": "バスはセントラル水族館にどのくらい停車しますか？",
  "How many bananas are on the table?": "テーブルの上にバナナは何本ありますか？",
  "How many books does Mina borrow every Friday?": "ミナは毎週金曜日に何冊の本を借りますか？",
  "How many cats does Yumi have?": "ユミは何匹の猫を飼っていますか？",
  "How many sisters does Lisa have?": "リサには何人の姉妹がいますか？",
  "How much are the apples?": "そのりんごはいくらですか？",
  "How much does Kenta save every month?": "ケンタは毎月いくら貯金していますか？",
  "How much is the T-shirt?": "そのTシャツはいくらですか？",
  "How much is the cap?": "その帽子はいくらですか？",
  "How much is the notebook?": "そのノートはいくらですか？",
  "How much will the boy pay?": "男の子はいくら支払いますか？",
  "How much will the customer pay?": "お客さんはいくら支払いますか？",
  "How much will the girl pay?": "女の子はいくら支払いますか？",
  "How much will the woman pay?": "女の人はいくら支払いますか？",
  "How often does the boy practice the piano?": "男の子はどのくらいの頻度でピアノを練習しますか？",
  "How will the money from the book sale be used?": "本の販売で集まったお金はどのように使われますか？",
  "How will they go to Kyoto?": "彼らはどのようにして京都へ行きますか？",
  "How will they go?": "彼らはどのようにして行きますか？",
  "Since when have they been friends?": "彼らはいつから友達ですか？",
  "What animal does Ken's sister like best?": "ケンの妹（姉）はどの動物が一番好きですか？",
  "What are many cities doing now?": "多くの都市は今何をしていますか？",
  "What can Ken play?": "ケンは何を弾く（する）ことができますか？",
  "What can Tom do?": "トムは何ができますか？",
  "What can visitors see on the second floor?": "来館者は2階で何を見ることができますか？",
  "What class does the boy have today?": "男の子は今日何の習い事（授業）がありますか？",
  "What color does Amy like best?": "エイミーは何色が一番好きですか？",
  "What day is it today?": "今日は何曜日ですか？",
  "What did Haruka realize by chatting with the exchange student?": "ハルカは留学生と話すことで何に気づきましたか？",
  "What did Taro do every morning on the farm?": "タロウは農場で毎朝何をしましたか？",
  "What did Tom like best in Hokkaido?": "トムは北海道で何が一番気に入りましたか？",
  "What did they give their mother?": "彼らはお母さんに何を贈りましたか？",
  "What does Emma want to eat in Kyoto?": "エマは京都で何を食べたいですか？",
  "What does Emma's family often do on Christmas?": "エマの家族はクリスマスによく何をしますか？",
  "What does Kenji do every morning?": "ケンジは毎朝何をしますか？",
  "What does Kenji do every weekend?": "ケンジは毎週末何をしますか？",
  "What does the boy say about the movie?": "男の子はその映画について何と言っていますか？",
  "What does the customer want to do?": "お客さんは何をしたいですか？",
  "What does the girl have for lunch?": "女の子は昼食に何を持っていますか？",
  "What does the speaker's father do?": "話し手のお父さんの仕事は何ですか？",
  "What does the woman want to do?": "女の人は何をしたいですか？",
  "What happened after the boy used the app for two weeks?": "男の子がアプリを2週間使ったあと何が起きましたか？",
  "What happens in our brains while we sleep?": "私たちが眠っている間、脳の中では何が起きていますか？",
  "What has Daiki already done?": "ダイキはすでに何を終えていますか？",
  "What have scientists found about green tea?": "科学者たちは緑茶について何を発見しましたか？",
  "What helped Maria learn Japanese?": "マリアが日本語を学ぶのに役立ったのは何ですか？",
  "What is Hana's birthday present?": "ハナの誕生日プレゼントは何ですか？",
  "What is Kenji's favorite subject?": "ケンジの一番好きな教科は何ですか？",
  "What is a major advantage of these street lamps during a typhoon?": "台風のとき、これらの街灯の大きな利点は何ですか？",
  "What is the boy going to buy?": "男の子は何を買う予定ですか？",
  "What is the customer looking for?": "お客さんは何を探していますか？",
  "What is the dog's name?": "その犬の名前は何ですか？",
  "What is the main goal of the library of things?": "「モノの図書館」の主な目的は何ですか？",
  "What is the weather like now?": "今の天気はどうですか？",
  "What is the weather like today?": "今日の天気はどうですか？",
  "What kind of bread will Mika make for the contest?": "ミカはコンテストでどんなパンを作りますか？",
  "What pet does Lisa have?": "リサは何のペットを飼っていますか？",
  "What pets does the girl have?": "女の子は何のペットを飼っていますか？",
  "What should visitors do before entering the dome?": "来館者はドームに入る前に何をすべきですか？",
  "What sport does Lisa like best?": "リサはどのスポーツが一番好きですか？",
  "What subject does Takashi like best?": "タカシはどの教科が一番好きですか？",
  "What subject does the girl like?": "女の子はどの教科が好きですか？",
  "What time does Ken eat dinner?": "ケンは何時に夕食を食べますか？",
  "What time does Yuta leave home?": "ユウタは何時に家を出ますか？",
  "What time does the girl go to bed?": "女の子は何時に寝ますか？",
  "Why is the ferry delayed?": "フェリーはなぜ遅れていますか？",
  "What time does the art museum close today?": "美術館は今日何時に閉まりますか？",
  "What time does the library close today?": "図書館は今日何時に閉まりますか？",
  "What time does the library open on Saturday?": "図書館は土曜日の何時に開きますか？",
  "What time does the next train leave?": "次の電車は何時に出発しますか？",
  "What time does the train leave?": "電車は何時に出発しますか？",
  "What time should students come to school tomorrow?": "生徒たちは明日何時に登校すべきですか？",
  "What time will sports day start?": "運動会は何時に始まりますか？",
  "What time will they go to the museum?": "彼らは何時に博物館へ行きますか？",
  "What time will they go?": "彼らは何時に行きますか？",
  "What tip did Daichi learn from senior members?": "ダイチは先輩部員からどんなコツを教わりましたか？",
  "What was Haru's job at the animal shelter?": "動物保護施設でのハルの仕事は何でしたか？",
  "What was Yuki doing at eight last night?": "ユキは昨夜8時に何をしていましたか？",
  "What was Yuki doing at seven?": "ユキは7時に何をしていましたか？",
  "What was difficult for Alex at first?": "アレックスにとって最初は何が難しかったですか？",
  "What will Ken do after school today?": "ケンは今日の放課後に何をしますか？",
  "What will Ken do?": "ケンは何をしますか？",
  "What will Lisa bring?": "リサは何を持ってきますか？",
  "What will Sarah's group present?": "サラのグループは何を発表しますか？",
  "What will Yuki do next?": "ユキは次に何をしますか？",
  "What will Yumi do tomorrow?": "ユミは明日何をしますか？",
  "What does Yumi do on Sundays?": "ユミは日曜日に何をしますか？",
  "What will people still be able to do next month?": "人々は来月も引き続き何ができますか？",
  "What will the boy buy for his father?": "男の子はお父さんに何を買いますか？",
  "What will the girl do next?": "女の子は次に何をしますか？",
  "What will the girl do tomorrow?": "女の子は明日何をしますか？",
  "What will the speaker buy for Dad?": "話し手はお父さんに何を買いますか？",
  "What will the weather be like this afternoon?": "今日の午後の天気はどうなりますか？",
  "What will they buy?": "彼らは何を買いますか？",
  "What will they eat?": "彼らは何を食べますか？",
  "What will they probably buy for their mother?": "彼らはお母さんに何を買うことになりそうですか？",
  "When did Hana make apple pie?": "ハナはいつアップルパイを作りましたか？",
  "When did Yumi's team win first prize?": "ユミのチームはいつ優勝しましたか？",
  "When did the woman plant the tomato seeds?": "女の人はいつトマトの種をまきましたか？",
  "When does Sara's family go to Okinawa?": "サラの家族はいつ沖縄へ行きますか？",
  "When does the class clean the park?": "そのクラスはいつ公園を掃除しますか？",
  "When is the deadline for the English report?": "英語レポートの締め切りはいつですか？",
  "When is the girl's birthday?": "女の子の誕生日はいつですか？",
  "When was the bridge designed?": "その橋はいつ設計されましたか？",
  "When was the temple built?": "そのお寺はいつ建てられましたか？",
  "When will Ken visit his grandparents?": "ケンはいつ祖父母を訪ねますか？",
  "When will Kevin go to the shop?": "ケビンはいつそのお店へ行きますか？",
  "Where are Ren and his father?": "レンとお父さんはどこにいますか？",
  "Where are they talking?": "彼らはどこで話していますか？",
  "Where are visitors allowed to take photos?": "来館者はどこで写真撮影が許可されていますか？",
  "Where did Lisa go?": "リサはどこへ行きましたか？",
  "Where did Mike go last Sunday?": "マイクは先週の日曜日にどこへ行きましたか？",
  "Where is Alex from?": "アレックスはどこ出身ですか？",
  "Where is Mike?": "マイクはどこにいますか？",
  "Where is Ms. Brown from?": "ブラウン先生はどこ出身ですか？",
  "Where is Paul from?": "ポールはどこ出身ですか？",
  "Where is Tom's father?": "トムのお父さんはどこにいますか？",
  "Where is the girl's pencil case now?": "女の子の筆箱は今どこにありますか？",
  "Where is the pencil case?": "その筆箱はどこにありますか？",
  "Where is the robot show?": "ロボットショーはどこで行われますか？",
  "Where is the science club meeting today?": "科学部のミーティングは今日どこで開かれますか？",
  "Where should students put paper garbage?": "生徒たちは紙ごみをどこに捨てるべきですか？",
  "Where should students put paper?": "生徒たちは紙をどこに入れるべきですか？",
  "Where should the man turn right?": "男の人はどこで右に曲がるべきですか？",
  "Where were the man's glasses?": "男の人のメガネはどこにありましたか？",
  "Where will the customer sit?": "お客さんはどこに座りますか？",
  "Where will the tennis tournament be held today?": "今日のテニス大会はどこで開催されますか？",
  "Where will the two speakers meet?": "2人はどこで待ち合わせますか？",
  "Where will they go tomorrow?": "彼らは明日どこへ行きますか？",
  "Where will they take the boxes?": "彼らはその箱をどこへ運びますか？",
  "Which bag is Ken's?": "どのかばんがケンのものですか？",
  "Which bus should the woman take?": "女の人はどのバスに乗るべきですか？",
  "Which club did Daiki decide to join?": "ダイキはどの部活に入ることにしましたか？",
  "Which season does Lisa like best?": "リサはどの季節が一番好きですか？",
  "Who can use the pool for free on Saturdays?": "土曜日に無料でプールを使えるのは誰ですか？",
  "Who did Emi go to Okinawa with?": "エミは誰と一緒に沖縄へ行きましたか？",
  "Who does Tom go to the pool with?": "トムは誰とプールへ行きますか？",
  "Who is Emily going to visit?": "エミリーは誰を訪ねる予定ですか？",
  "Who is Ms. Green?": "グリーン先生（グリーンさん）は誰ですか？",
  "Who is taller?": "どちらの方が背が高いですか？",
  "Who is the card for?": "そのカードは誰へのものですか？",
  "Who lives in Toronto?": "トロントに住んでいるのは誰ですか？",
  "Who painted the picture?": "その絵を描いたのは誰ですか？",
  "Who teaches Saki how to play the guitar?": "サキにギターの弾き方を教えているのは誰ですか？",
  "Why can honey last for thousands of years?": "なぜハチミツは何千年も保存できるのですか？",
  "Why can't Ken come on Thursday?": "ケンはなぜ木曜日に来られないのですか？",
  "Why did Mina make a strawberry cake?": "ミナはなぜイチゴケーキを作ったのですか？",
  "Why did Tom miss the party?": "トムはなぜパーティーを欠席したのですか？",
  "Why did the speaker's grandfather start learning English?": "話し手の祖父はなぜ英語を学び始めたのですか？",
  "Why didn't Daiki finish his report?": "ダイキはなぜレポートを終わらせられなかったのですか？",
  "Why didn't Ken come to tennis practice?": "ケンはなぜテニスの練習に来なかったのですか？",
  "Why didn't Tom play soccer yesterday?": "トムはなぜ昨日サッカーをしなかったのですか？",
  "Why didn't Tom play soccer?": "トムはなぜサッカーをしなかったのですか？",
  "Why didn't Tom watch the baseball game?": "トムはなぜ野球の試合を見なかったのですか？",
  "Why do Japanese educators value students cleaning classrooms?": "日本の教育者たちはなぜ生徒が教室を掃除することを重視していますか？",
  "Why do many people in Copenhagen commute by bike?": "コペンハーゲンの多くの人々はなぜ自転車で通勤・通学するのですか？",
  "Why does Amy like winter?": "エイミーはなぜ冬が好きですか？",
  "Why does Emma have to study tonight?": "エマはなぜ今夜勉強しなければなりませんか？",
  "Why does Mika like winter?": "ミカはなぜ冬が好きですか？",
  "Why is Kenji practicing the guitar so hard?": "ケンジはなぜそんなに一生懸命ギターを練習していますか？",
  "Why is Mary tired?": "メアリーはなぜ疲れていますか？",
  "Why is Ren's train late?": "レンの電車はなぜ遅れていますか？",
  "Why is Yuto tired?": "ユウトはなぜ疲れていますか？",
  "Why is boarding delayed?": "搭乗はなぜ遅れていますか？",
  "Why is the train delayed?": "電車はなぜ遅れていますか？",
  "Why was the girl late for the train?": "女の子はなぜ電車に遅れましたか？",
  "Why was the school festival moved?": "学園祭はなぜ日程変更されましたか？",
  "Why will the boy take the red bag?": "男の子はなぜ赤いかばんを持っていきますか？",
  "Why will the library close early today?": "図書館はなぜ今日早く閉まりますか？",
  "Why will the library close early?": "図書館はなぜ早く閉まりますか？",
  "Why will the school library be closed on Wednesday?": "学校の図書館はなぜ水曜日に閉館しますか？",
  "Why will the speaker take the local train?": "話し手はなぜ各駅停車に乗るのですか？"
};

  function lookupListeningQuestionJa(qEn) {
    var key = String(qEn || '').replace(/\s+/g, ' ').trim();
    if (!key) return '';
    if (Object.prototype.hasOwnProperty.call(LISTENING_QUESTION_TRANSLATIONS, key)) {
      return LISTENING_QUESTION_TRANSLATIONS[key];
    }
    var lower = key.toLowerCase();
    var keys = Object.keys(LISTENING_QUESTION_TRANSLATIONS);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === lower) return LISTENING_QUESTION_TRANSLATIONS[keys[i]];
    }
    return '';
  }

  var ANSWER_REASONING_HINTS = {
    'English is () in many countries around the world.': '主語 English は「話される側」＋ be動詞 is の後ろが手がかり → 受け身（be＋過去分詞）→ spoken。',
    'Look at the picture () by my little sister.': '空所の後ろの by 〜（〜によって）が手がかり → 絵は「描かれる側」→ 過去分詞の後置修飾 drawn（drawing は描く側、draw/drew は名詞を後ろから飾れない）。',
    'This old bridge was () more than 100 years ago.': '主語 This old bridge（橋）は「建てられる側」＋ was の後ろ → 過去の受け身（was＋過去分詞）→ built。',
    'The window was () by a baseball yesterday.': '後ろの by a baseball と was が手がかり → 窓は「割られる側」→ 受け身（was＋過去分詞）→ broken。',
    'The boy () the guitar on the stage is my cousin.': '名詞 The boy の直後に動詞の語群が続く → 少年は「弾いている側（能動）」→ 現在分詞の後置修飾 playing。',
    'The song () in 1985 is still popular today.': '名詞 The song の直後に in 1985 → 歌は「書かれた側（受け身）」→ 過去分詞の後置修飾 written。',
    'These apples were () in Aomori.': '主語 These apples（りんご）は「育てられる側」＋ were の後ろ → 受け身（were＋過去分詞）→ grown。',
    'The dog () under the tree looks very sleepy.': '名詞 The dog の直後 → 犬は「眠っている側（能動）」→ 現在分詞の後置修飾 sleeping。',
    'Cheese is made () milk.': 'milk → cheese のように原料が見た目で分からない化学変化が手がかり → be made from。',
    'This desk is made () wood.': 'wood → desk のように材料が見た目でそのまま分かるのが手がかり → be made of。',
    'I have lived in Tokyo () ten years.': '後ろの ten years（10年間＝期間の長さ）が手がかり → 期間を表す for（起点なら since）。',
    'Ken has studied French () 2023.': '後ろの 2023（2023年＝始まりの時点）が手がかり → 起点表す since（長さなら for）。',
    'Have you () visited Hokkaido?': '現在完了の疑問文 Have you ...? が手がかり → 「今までに」を尋ねる ever。',
    'She has () finished her math homework.': '現在完了の肯定文 has ... finished が手がかり → 「もうすでに」を表す already（否定・疑問文末は yet）。',
    "My brother hasn't come home from school ().": '現在完了の否定文の文末が手がかり → 「まだ〜ない」を表す yet。',
    'Have you ever () to Okinawa?': 'Have you ever ... to（行ったことがあるか）の経験表現が手がかり → have been to。',
    'Tom has () to the library, so he is not here now.': '後ろの so he is not here now（今ここにいない）が手がかり → 行ってしまった完了・結果の has gone to。',
    '() it was raining, many people came to the festival.': '「雨だった」と「多くの人が来た」の逆接関係が手がかり → 「〜だけれども」の接続詞 Though。'
  };

  function stripPromptGuide(text) {
    return String(text || '')
      .replace(/^\s*（\s*）に入る正しい語を1つ選ぼう：\s*/u, '')
      .replace(/^\s*もっとも適切な答えを1つ選ぼう：\s*/u, '')
      .replace(/^\s*日本語の意味になるように語句を並び替えよう：\s*/u, '');
  }

  function normalizeQuestionText(text) {
    return stripPromptGuide(text).replace(/\(\s*\)|___+/g, '()').replace(/\s+/g, ' ').trim();
  }

  function extractQuestionText(qBox) {
    if (!qBox) return '';
    if (qBox.children && qBox.children.length > 0) {
      var parts = [];
      for (var i = 0; i < qBox.children.length; i++) {
        var child = qBox.children[i];
        var cls = String(child && child.className || '');
        if (cls.indexOf('p228-vocab-guide') >= 0) continue;
        parts.push(String(child && child.textContent || ''));
      }
      var joined = parts.join(' ').trim();
      if (joined) return joined;
    }
    return String(qBox.textContent || '');
  }

  function lookupAnswerTranslation(questionText) {
    var key = normalizeQuestionText(questionText);
    if (Object.prototype.hasOwnProperty.call(ANSWER_TRANSLATIONS, key)) {
      return ANSWER_TRANSLATIONS[key];
    }
    var prefixes = ['【不規則過去分詞】', '【頻出熟語】'];
    for (var i = 0; i < prefixes.length; i++) {
      var pk = prefixes[i] + key;
      if (Object.prototype.hasOwnProperty.call(ANSWER_TRANSLATIONS, pk)) {
        return ANSWER_TRANSLATIONS[pk];
      }
    }
    return '';
  }

  function deriveReasoningPath(questionText, expText, answerText) {
    var q = normalizeQuestionText(questionText);
    var exp = String(expText || '').trim();
    if (!q) return '';
    if (Object.prototype.hasOwnProperty.call(ANSWER_REASONING_HINTS, q)) {
      return ANSWER_REASONING_HINTS[q];
    }
    // Skip if the existing explanation already states a concrete arrow-based reasoning chain
    if (exp.indexOf('→') >= 0 && exp.length >= 24) return '';

    // 0. Meaning-breakdown rules for core idioms & constructions (#543)
    if (/\bIt\s+is\s+[a-z]+\s+\(\)\s+[a-z]+\s+to\b/i.test(q)) {
      return 'It（後ろの to 以下を指す）＋「人（〜にとって）」＋「to＋動詞（〜すること）」の組み立てが手がかり → 「〜にとって」を表す for を選ぶ（形：It is ＋ 形容詞 ＋ for 人 ＋ to 動詞）。';
    }
    if (/\btoo\s+[a-z]+\s+\(\)\s+[a-z]+/i.test(q) || (/\(\)\s+[a-z]+\s+(?:for\s+\w+\s+)?to\b/i.test(q) && /too/i.test(exp + ' ' + String(answerText || '')))) {
      return '「too＋形容詞（〜すぎる）」＋「to＋動詞（…することへ届かない）」の意味のつながりが手がかり → 「〜すぎて…できない」を作る too 〜 to 構文。';
    }
    if (/\(\)\s+[a-z]+\s+that\b/i.test(q) && /\bso\b/i.test(exp + ' ' + String(answerText || ''))) {
      return '「so（とても）＋形容詞」＋「that〜（その結果…）」という原因→結果のつながりが手がかり → so を選ぶ（形：so ＋ 形容詞 ＋ that 文）。';
    }
    if (/\benough\s+\(\)\s+[a-z]+/i.test(q) || /\(\)\s+to\s+[a-z]+/i.test(q) && /enough/i.test(exp)) {
      return '「形容詞＋enough（十分に〜）」＋「to＋動詞（…するだけの）」の意味のつながりが手がかり → 「…するのに十分〜だ」を作る enough to 構文。';
    }

    // 0b. Clear clue -> reasoning -> answer paths for core Grade 5/4 dialogue & gerund items (#551)
    if (/\bweather\b/i.test(q) && /\b(?:sunny|cloudy|rainy|snowy|warm|cool|hot|cold)\b/i.test(q) && /\(\)\s+is\s+the\s+weather/i.test(q)) {
      return 'Bが「晴れ・雨など天気の様子」を答えているのが手がかり → 「どうですか（様子・状態）」を尋ねる How を選ぶ（Where＝場所／Who＝人／Which＝どれ）。';
    }
    if (/\b(?:like|likes|enjoy|enjoys|finish|finished|practice|practices)\s+\(\)/i.test(q)) {
      return '直前の動詞（like / enjoy 等）の後ろに「〜すること」を続けたいのが手がかり → 動詞に -ing をつけた形を選ぶ（原形・s形・to＋-ing は置けない）。';
    }

    // 1. Passive voice with be + () + by / location
    if (/\b(?:is|are|was|were)\s+\(\)/.test(q)) {
      if (/\bby\b/i.test(q)) {
        return 'be動詞の後ろ＋後ろの by 〜（〜によって）が手がかり → 主語は「〜される側」→ 受け身（be＋過去分詞）を選ぶ。';
      }
      if (/受動態|過去分詞/.test(exp)) {
        return 'be動詞の後ろで主語が「〜される側」になる文脈が手がかり → 受け身（be＋過去分詞）を選ぶ。';
      }
    }
    // 2. Participle post-modifier: Noun + () + by ...
    if (/[A-Za-z]+\s+\(\)\s+by\b/.test(q)) {
      return '名詞の直後＋後ろの by 〜 が手がかり → 「〜された」の受け身を表す過去分詞を選ぶ（-ing は「〜している側」）。';
    }
    // 3. Present perfect: have/has + ()
    if (/\b(?:have|has|haven't|hasn't)\s+(?:ever\s+|never\s+|already\s+)?\(\)/i.test(q)) {
      return 'have / has の後ろが手がかり → 現在完了（have / has＋過去分詞）の形を選ぶ。';
    }
    // 4. Fixed frequent idioms -> handled by lookupIdiomChunkCard (#566/#563: memorize as chunk + word breakdown + multiple examples, no forced derivation)
    if (lookupIdiomChunkCard(q, exp)) return '';

    // 5. Comparative / Superlative
    if (/\(\)\s+than\b/i.test(q) || (/\bthan\b/i.test(q) && /比較級/.test(exp))) {
      return validateExplanationAgainstQuestion('後ろの than（〜より）が手がかり → 2つを比べる比較級（-er / more 〜）を選ぶ。', q, answerText);
    }
    if (/\bthe\s+\(\)\b/i.test(q) && /最上級/.test(exp)) {
      var scopeNote = /\b(?:in|of)\b/i.test(q) ? '（＋範囲を表す in / of）' : '';
      return validateExplanationAgainstQuestion('空所の前の the' + scopeNote + 'が手がかり → 3つ以上で一番を表す最上級（-est / most 〜）を選ぶ。', q, answerText);
    }
    // 5b. Question-word + to-infinitive / Indirect question
    if (/\bknow\s+\(\)\s+to\s+[a-z]+/i.test(q)) {
      return validateExplanationAgainstQuestion('know の後ろの「疑問詞＋to＋動詞の原形」が手がかり → 文脈に合う疑問詞（what / how 等）を選ぶ。', q, answerText);
    }
    if ((/\b(?:Do you know|Could you tell me|Can you tell me|I don't know)\s+\(\)/i.test(q) && !/\(\)\s+to\b/i.test(q)) || /間接疑問文/.test(exp)) {
      if (/\bopens\b/i.test(q)) {
        return validateExplanationAgainstQuestion('後ろの opens（開く）が手がかり → 開く時刻を聞いているので what time を選ぶ（補足：間接疑問文）。', q, answerText);
      }
      return validateExplanationAgainstQuestion('Do you know / Could you tell me などの後ろが手がかり → 聞いている内容に合う疑問詞＋「主語＋動詞」の語順を選ぶ（補足：間接疑問文）。', q, answerText);
    }
    // 6. Gerund vs Infinitive trigger verbs (quote actual matched verb from q)
    var mGerund = q.match(/\b(enjoy|enjoys|enjoyed|finish|finished|practice|practiced|stop|stopped|mind)\s+\(\)/i);
    if (mGerund) {
      return validateExplanationAgainstQuestion('直前の動詞（' + mGerund[1] + '）が手がかり → 後ろには動名詞（-ing）をとる。', q, answerText);
    }
    var mInf = q.match(/\b(want|wants|wanted|hope|hopes|decide|decided|plan|planned|need|needs)\s+\(\)/i);
    if (mInf) {
      return validateExplanationAgainstQuestion('直前の動詞（' + mInf[1] + '）が手がかり → 後ろには to＋動詞の原形（不定詞）をとる。', q, answerText);
    }
    // 7. Relative pronouns
    if (/関係代名詞/.test(exp)) {
      var relS = String(answerText || '') + ' ' + exp;
      var isW = /\bwho\b/i.test(relS) || (/人/.test(exp) && !/\bwhich\b/i.test(relS));
      var isC = /\bwhich\b/i.test(relS) && !isW;
      return validateExplanationAgainstQuestion(isW
        ? '前の名詞（先行詞）が「人」なのが手がかり → 人を説明する関係代名詞 who（または that）を使う。'
        : (isC
          ? '前の名詞（先行詞）が「モノ・動物」なのが手がかり → モノを説明する関係代名詞 which（または that）を使う。'
          : '前の名詞（先行詞）を後ろから説明する関係代名詞 that（または省略）を使う。'), q, answerText);
    }
    // 8. Time-marker clues
    var mPast = q.match(/\b(yesterday|last\s+(?:night|week|month|year|Sunday|Monday)|ago)\b/i);
    if (mPast && /過去/.test(exp)) return validateExplanationAgainstQuestion('文中の過去の目印（' + mPast[1] + '）が手がかり → 過去形を選ぶ。', q, answerText);
    var mFut = q.match(/\b(tomorrow|next\s+(?:week|month|year|Sunday))\b/i);
    if (mFut && /未来|will|going to/.test(exp)) {
      var aFut = /\b(?:will|won't|going\s+to|'ll)\b/i.test(String(answerText || ''));
      if (!aFut && /\b(?:if|when|before|after|until)\b/i.test(q) && /現在形/.test(exp)) return '時・条件の節の中なので未来のことでも現在形を選ぶ。';
      if (aFut) return validateExplanationAgainstQuestion('文中の未来の目印（' + mFut[1] + '）が手がかり → 未来を表す形（will / be going to）を選ぶ。', q, answerText);
    }
    // 9. Dialogue response clues
    if (/^A:\s*/.test(q) && /B:\s*/.test(q)) {
      var bPart = q.split(/B:\s*/)[1] || '';
      if (/\bBecause\b/i.test(bPart)) return validateExplanationAgainstQuestion('Bの返答が Because（なぜなら〜）で始まっているのが手がかり → 理由を尋ねる Why を選ぶ。', q, answerText);
      if (/\b(?:times?\s+a|every\s+day|twice|once)\b/i.test(bPart)) return validateExplanationAgainstQuestion('Bの返答が頻度（回数）を答えているのが手がかり → 頻度を尋ねる How often を選ぶ。', q, answerText);
      if (/\b(?:hours?|minutes?|years?|months?|days?|for\s+\d)/i.test(bPart) && /How\s+long|long/i.test(exp)) {
        return validateExplanationAgainstQuestion('Bの返答が期間・長さを答えているのが手がかり → 長さを尋ねる How long を選ぶ。', q, answerText);
      }
      if (/\b(?:Mine|Hers|His|'s)\b/.test(bPart) && /Whose/i.test(exp)) {
        return validateExplanationAgainstQuestion('Bの返答が「だれのものか」を答えているのが手がかり → 所有を尋ねる Whose を選ぶ。', q, answerText);
      }
    }
    return '';
  }

  function validateExplanationAgainstQuestion(hintText, questionText, answerText) {
    var h = String(hintText || '').trim();
    if (!h) return '';
    var q = normalizeQuestionText(questionText || '');
    var combined = (q + ' ' + String(answerText || '')).toLowerCase();
    var qLow = q.toLowerCase();
    // Guard: never emit template hints citing cue words absent from the actual question/answer
    var rules = [
      [/\bthan\b/, /\bthan\b/, false],
      [/未来の目印|tomorrow|soon/, /\b(?:tomorrow|next\s+(?:week|month|year|sunday|monday|tuesday|wednesday|thursday|friday|saturday|summer|winter|spring|fall)|soon)\b/, false],
      [/過去の目印|yesterday/, /\b(?:yesterday|last\s+(?:night|week|month|year|sunday|monday|tuesday|wednesday|thursday|friday|saturday|summer|winter)|ago)\b/, false],
      [/後ろの\s*by/, /\bby\b/, false],
      [/have\s*\/\s*has\s*の後ろ/, /\b(?:have|has|haven't|hasn't)\b/, false],
      [/Because（なぜなら/, /\bbecause\b/, false],
      [/範囲を表す\s*in\s*\/\s*of/, /\b(?:in|of)\b/, false],
      [/空所の前の\s*the/, /\bthe\b/, false],
      [/→\s*will\s*を選ぶ/, /\b(?:will|won't|going\s+to)\b/, true]
    ];
    for (var i = 0; i < rules.length; i++) {
      var hRe = rules[i][0];
      var targetRe = rules[i][1];
      var allowAns = rules[i][2];
      if (hRe.test(h)) {
        var hay = allowAns ? combined : qLow;
        if (!targetRe.test(hay)) return '';
      }
    }
    return h;
  }

  var IDIOM_CHUNK_CARDS = [
    { re: /\blooking?\s+forward\s+(?:to\s*\(\)|\(\)\s*seeing|to\s+\w+ing)/i, chunk: 'look forward to 〜ing（〜するのを楽しみにする）', breakdown: 'look（見る）＋ forward（前へ）＋ to（〜の方へ）＝「前を向いて楽しみに待つ」', examples: ['I am looking forward to seeing you soon.（もうすぐあなたに会えるのを楽しみにしています）', 'We look forward to visiting Kyoto.（京都を訪れるのを楽しみにしています）'] },
    { re: /\binterested\s+\(\)|\b(?:is|are|was|were)\s+(?:very\s+)?\(\)\s+in\b/i, require: /\binterested\b/i, chunk: 'be interested in 〜（〜に興味がある）', breakdown: 'be interested（興味を持っている）＋ in（〜の中に）＝「〜の世界に興味が向いている」', examples: ['My sister is interested in Japanese history.（姉は日本の歴史に興味があります）', 'Are you interested in music?（音楽に興味がありますか？）'] },
    { re: /\bgood\s+\(\)\s*(?:soccer|playing|math|english|swimming|\w+ing)/i, chunk: 'be good at 〜（〜が得意だ）', breakdown: 'be good（上手である）＋ at（〜という分野で）＝「〜が得意」', examples: ['She is good at playing the violin.（彼女はバイオリンを弾くのが得意です）', 'Ken is good at soccer.（ケンはサッカーが得意です）'] },
    { re: /\bproud\s+\(\)/i, chunk: 'be proud of 〜（〜を誇りに思う）', breakdown: 'be proud（誇らしく思う）＋ of（〜について）＝「〜を誇りに思う」', examples: ['We are proud of our hometown.（私たちは故郷を誇りに思っています）', 'She is proud of her basketball team.（彼女はバスケ部を誇りに思っています）'] },
    { re: /\bsurprised\s+\(\)/i, chunk: 'be surprised at 〜（〜に驚く）', breakdown: 'be surprised（驚かされた）＋ at（〜を見て・聞いて）＝「〜に驚く」', examples: ['Everyone was surprised at his high score.（みんな彼の高い点数に驚きました）', 'We were surprised at the big news.（私たちはその大きな知らせに驚きました）'] },
    { re: /\b(?:famous|known)\s+\(\)/i, chunk: 'be famous for 〜（〜で有名だ）', breakdown: 'be famous（有名である）＋ for（〜の理由で）＝「〜があることで有名」', examples: ['Kyoto is famous for its old temples.（京都は古いお寺で有名です）', 'Hokkaido is famous for delicious ramen.（北海道はおいしいラーメンで有名です）'] },
    { re: /\bfull\s+\(\)|\b\(\)\s+of\s+old\s+photographs/i, require: /\bfull\b/i, chunk: 'be full of 〜（〜でいっぱいだ）', breakdown: 'be full（いっぱいである）＋ of（〜で）＝「〜で満ちている」', examples: ['The park was full of people.（公園は人々でいっぱいでした）', 'This box is full of old photos.（この箱は古い写真でいっぱいです）'] },
    { re: /\bmade\s+\(\)\s*(?:wood|milk|paper|plastic|glass)/i, chunk: 'be made of / from 〜（〜で作られている）', breakdown: 'be made（作られている）＋ of（見た目で分かる材料）／ from（姿が変わる原料）', examples: ['This desk is made of wood.（この机は木でできています）', 'Cheese is made from milk.（チーズは牛乳から作られます）'] },
    { re: /\btakes?\s+(?:good\s+)?care\s+\(\)|\b\(\)\s+care\s+of\b/i, chunk: 'take care of 〜（〜の世話をする・大切にする）', breakdown: 'take（とる）＋ care（気配り）＋ of（〜の）＝「〜の世話をする」', examples: ['She takes care of her little brother.（彼女は弟の世話をしています）', 'We should take care of our planet.（私たちは地球を大切にすべきです）'] },
    { re: /\bget\s+ready\s+\(\)/i, chunk: 'get ready for 〜（〜の準備をする）', breakdown: 'get ready（準備できた状態になる）＋ for（〜に向けて）＝「〜の準備をする」', examples: ["Let's get ready for the English test!（英語のテストの準備をしよう！）", 'I got ready for school early.（早く学校の準備をしました）'] },
    { re: /\bdifferent\s+\(\)/i, chunk: 'be different from 〜（〜と違う）', breakdown: 'be different（違っている）＋ from（〜から離れて）＝「〜とは違う」', examples: ['My answer was different from yours.（私の答えはあなたのと違いました）', 'Japanese schools are different from American ones.（日本の学校はアメリカのと違います）'] },
    { re: /\(\)\s+of\s+(?:coffee|taking|tea)/i, require: /\binstead\b/i, chunk: 'instead of 〜（〜の代わりに）', breakdown: 'instead（代わりに）＋ of（〜の）＝「〜の代わりに」', examples: ['I drank tea instead of coffee.（コーヒーの代わりにお茶を飲みました）', "Let's walk instead of taking a taxi.（タクシーに乗る代わりに歩きましょう）"] },
    { re: /\bin\s+\(\)\s+of\s+the\b/i, require: /\bfront\b/i, chunk: 'in front of 〜（〜の前に）', breakdown: 'in（〜に）＋ front（正面）＋ of（〜の）＝「〜の正面に」', examples: ['There is a big tree in front of the library.（図書館の前に大きな木があります）', 'Meet me in front of the station.（駅の前で会いましょう）'] },
    { re: /\bafraid\s+\(\)/i, chunk: 'be afraid of 〜（〜を恐れる・怖がる）', breakdown: 'be afraid（怖がっている）＋ of（〜が）＝「〜を怖がる」', examples: ["Don't be afraid of making mistakes!（間違いを恐れないで！）", 'He is afraid of big dogs.（彼は大きな犬を怖がっています）'] },
    { re: /\bused\s+\(\)\s*(?:play|be|live|go)|\b\(\)\s+to\s+be\s+a\b/i, require: /\bused\b/i, chunk: 'used to ＋ 動詞の原形（以前はよく〜した）', breakdown: 'used（昔していた）＋ to 動詞 ＝「今は違うが以前は〜だった」', examples: ['I used to play baseball when I was a child.（子供のころ、よく野球をしていました）', 'My grandfather used to be a math teacher.（祖父は以前、数学の先生でした）'] },
    { re: /\btook\s+part\s+\(\)|\btake\s+part\s+\(\)/i, chunk: 'take part in 〜（〜に参加する）', breakdown: 'take（とる）＋ part（役割）＋ in（〜の中で）＝「〜に参加する」', examples: ['She took part in the speech contest.（彼女はスピーチコンテストに参加しました）', 'Many students took part in the festival.（多くの生徒がお祭りに参加しました）'] },
    { re: /\bwait(?:ing|ed|s)?\s+(?:for\b|\(\))/i, chunk: 'wait for 〜（〜を待つ）', breakdown: 'wait（待つ）＋ for（〜を求めて）＝「〜が来るのを待つ」', examples: ['Please wait for me at the station.（駅で私を待っていてください）', 'She is waiting for the bus.（彼女はバスを待っています）'] },
    { re: /\bwhat\s+time\b[\s\S]*\bleave\s+home\b|\bleave\s+home\b/i, chunk: 'What time do / does 〜 leave home?（何時に家を出ますか？）', breakdown: 'What time（何時に）＋ leave（出発する・出る）＋ home（家）＝「何時に家を出る？」', examples: ['What time do you leave home every morning?（毎朝何時に家を出ますか？）', 'Yuta leaves home at seven thirty.（ユウタは7時半に家を出ます）'] },
    { re: /\blisten(?:ing|ed|s)?\s+(?:to\b|\(\))/i, chunk: 'listen to 〜（〜を聴く）', breakdown: 'listen（耳を傾ける）＋ to（〜の方へ）＝「〜に耳を傾けて聴く」', examples: ['I listen to music every night.（毎晩音楽を聴きます）', 'Please listen to your teacher.（先生の話を聴いてください）'] },
    { re: /\blook(?:ing|ed|s)?\s+for\b/i, chunk: 'look for 〜（〜を探す）', breakdown: 'look（見る）＋ for（〜を求めて）＝「〜を求めて見回す → 探す」', examples: ['I am looking for my keys.（鍵を探しています）', 'What are you looking for?（何を探しているのですか？）'] },
    { re: /\b(?:get|gets|got|getting)\s+(?:\(\)|up\b)/i, require: /\b(?:get|gets|got|getting)\s+up\b|起きる/i, chunk: 'get up（起きる）', breakdown: 'get（状態になる）＋ up（体を上へ起こす）＝「ベッドから起きる」', examples: ['I usually get up at six thirty.（私はふだん6時半に起きます）', 'She got up early this morning.（彼女は今朝早く起きました）'] },
    { re: /\bso\b[\s\S]*\b(?:that\b|\(\))|(?:^|\s)\(\)\s+\w+\s+that\b/i, require: /\bso\b[\s\S]*\bthat\b|とても〜なので/i, chunk: 'so ＋ 形容詞/副詞 ＋ that 〜（とても〜なので…）', breakdown: 'so（とても〜）＋ that（その結果…）＝「原因→結果」を一息でつなぐ形', examples: ['He was so tired that he went to bed early.（彼はとても疲れていたので早く寝ました）', 'This box is so heavy that I cannot carry it.（この箱はとても重いので運べません）'] },
    { re: /\bhow\s+(?:to\b|\(\))|(?:^|\s)\(\)\s+to\s+(?:use|make|cook|play|swim|get|read|write|solve|speak)\b/i, require: /\bhow\s+to\b|〜のしかた|〜する方法/i, chunk: 'how to ＋ 動詞の原形（〜のしかた・〜する方法）', breakdown: 'how（どうやって）＋ to 動詞（〜すること）＝「どうやって〜するか → 〜のしかた」', examples: ['Do you know how to use this camera?（このカメラの使い方を知っていますか？）', 'She taught me how to make curry.（彼女はカレーの作り方を教えてくれました）'] },
    { re: /\bhow\s+(?:\(\)|many\b)/i, require: /\bhow\s+many\b|いくつ|何人/i, chunk: 'How many ＋ 複数名詞（いくつ・何人）', breakdown: 'How（どれくらい）＋ many（たくさんの）＝「どれくらいたくさん → いくつ」', examples: ['How many books do you have?（本を何冊持っていますか？）', 'How many students are there in your class?（クラスに生徒は何人いますか？）'] }
  ];

  function lookupIdiomChunkCard(questionText, expText) {
    var q = normalizeQuestionText(questionText);
    var combined = q + ' ' + String(expText || '');
    if (!q && !expText) return null;
    for (var i = 0; i < IDIOM_CHUNK_CARDS.length; i++) {
      var card = IDIOM_CHUNK_CARDS[i];
      if (!card.re.test(q)) continue;
      if (card.require && !card.require.test(combined)) continue;
      return card;
    }
    if (/looking forward to|wait for|leave home/i.test(combined)) {
      for (var j = 0; j < IDIOM_CHUNK_CARDS.length; j++) {
        if (IDIOM_CHUNK_CARDS[j].re.test(combined)) return IDIOM_CHUNK_CARDS[j];
      }
    }
    return null;
  }

  function lookupAnswerReasoning(questionText, expText, answerText) {
    return deriveReasoningPath(questionText, expText, answerText);
  }

  // Insert translation right after plain explanation div (heading -> time -> exp -> translation -> reasoning).
  function findExplainLine(box) {
    var kids = box.children || [];
    for (var i = 1; i < kids.length; i++) {
      var el = kids[i];
      if (String(el.tagName || '').toUpperCase() !== 'DIV') continue;
      if (String(el.className || '').indexOf('p268-explain-body') >= 0) return el;
    }
    for (var j = 1; j < kids.length; j++) {
      var el2 = kids[j];
      if (String(el2.tagName || '').toUpperCase() !== 'DIV') continue;
      if (el2.className) continue;
      if (el2.getAttribute && el2.getAttribute('style')) continue;
      return el2;
    }
    return null;
  }

  function applyAnswerTranslation(doc) {
    if (!doc) return false;
    var box = doc.getElementById('ekExplainBox');
    if (!box || box.hidden) return false;
    if (box.querySelector && box.querySelector('.answer-translation-line')) return false;
    var qBox = doc.querySelector ? doc.querySelector('#ekPlayBody .ek-q-box') : null;
    if (!qBox) return false;
    var ja = lookupAnswerTranslation(extractQuestionText(qBox));
    if (!ja) return false;
    var explain = findExplainLine(box);
    if (explain) {
      var normJa = function (s) { return String(s || '').replace(/[\s「」『』（）()、。？！?!]/g, ''); };
      var normExp = normJa(explain.textContent);
      var normTrans = normJa(ja);
      if (normTrans.length >= 6 && normExp.indexOf(normTrans) !== -1) return false;
    }
    var line = doc.createElement('div');
    line.className = 'answer-translation-line';
    line.style.cssText = 'margin-top:4px;font-size:0.85rem;color:#334155;';
    line.textContent = '🇯🇵 ' + ja;
    var heading579 = box.querySelector ? box.querySelector('.p268-result-heading') : null;
    if (heading579 && heading579.parentNode === box && heading579.nextSibling) {
      box.insertBefore(line, heading579.nextSibling);
    } else if (heading579 && heading579.parentNode === box) {
      box.appendChild(line);
    } else if (explain && explain.parentNode === box && explain.nextSibling) {
      box.insertBefore(line, explain.nextSibling);
    } else if (explain && explain.parentNode === box) {
      box.appendChild(line);
    } else {
      var more = box.querySelector ? box.querySelector('.p141-explain-more') : null;
      if (more) box.insertBefore(line, more);
      else box.appendChild(line);
    }
    return true;
  }

  function applyAnswerReasoning(doc) {
    if (!doc) return false;
    var box = doc.getElementById('ekExplainBox');
    if (!box || box.hidden) return false;
    if (box.querySelector && (box.querySelector('.answer-reasoning-line') || box.querySelector('.answer-idiom-card'))) return false;
    var qBox = doc.querySelector ? doc.querySelector('#ekPlayBody .ek-q-box') : null;
    if (!qBox) return false;
    var qText = extractQuestionText(qBox);
    var explain = findExplainLine(box);
    var expText = explain ? String(explain.textContent || '') : '';
    var trLine = box.querySelector ? box.querySelector('.answer-translation-line') : null;
    var anchor = explain || trLine;

    function insertAfterAnchor(node) {
      if (anchor && anchor.parentNode === box && anchor.nextSibling) {
        box.insertBefore(node, anchor.nextSibling);
      } else if (anchor && anchor.parentNode === box) {
        box.appendChild(node);
      } else {
        var cmp = box.querySelector ? box.querySelector('.ek-compare-card, .p141-explain-more') : null;
        if (cmp) box.insertBefore(node, cmp);
        else box.appendChild(node);
      }
    }

    // #566 & #563: Fixed idioms & set expressions -> memorize as chunk + breakdown + multiple examples (no forced derivation)
    var idiomCard = lookupIdiomChunkCard(qText, expText);
    if (idiomCard) {
      var card = doc.createElement('div');
      card.className = 'answer-idiom-card';
      card.style.cssText = 'margin-top:6px;padding:7px 10px;border-radius:8px;background:rgba(15,118,110,0.07);border-left:3px solid #0f766e;font-size:0.83rem;line-height:1.55;';
      var titleEl = doc.createElement('div');
      titleEl.style.cssText = 'font-weight:800;color:#0f766e;margin-bottom:2px;';
      titleEl.textContent = '📌 形ごと覚える表現：' + idiomCard.chunk;
      card.appendChild(titleEl);
      var bdEl = doc.createElement('div');
      bdEl.style.cssText = 'color:#334155;margin-bottom:4px;';
      bdEl.textContent = '成り立ち：' + idiomCard.breakdown;
      card.appendChild(bdEl);
      if (idiomCard.examples && idiomCard.examples.length) {
        for (var ei = 0; ei < idiomCard.examples.length; ei++) {
          var exEl = doc.createElement('div');
          exEl.style.cssText = 'font-size:0.81rem;color:#475569;padding-left:6px;';
          exEl.textContent = '・例文' + (ei + 1) + '：' + idiomCard.examples[ei];
          card.appendChild(exEl);
        }
      }
      insertAfterAnchor(card);
      return true;
    }

    if (expText.indexOf('手がかり') !== -1 && expText.indexOf('→') !== -1) return false;
    var headEl = box.querySelector ? box.querySelector('.p268-result-heading') : null;
    var headM = headEl ? String(headEl.textContent || '').match(/「([^」]+)」/) : null;
    var hint = deriveReasoningPath(qText, expText, headM ? headM[1] : '');
    if (!hint) return false;
    var line = doc.createElement('div');
    line.className = 'answer-reasoning-line';
    line.style.cssText = 'margin-top:4px;padding:6px 9px;border-radius:8px;background:rgba(20,99,87,0.07);border-left:3px solid #146357;font-size:0.83rem;line-height:1.5;';
    line.textContent = '🧭 考え方の道筋：' + hint;
    insertAfterAnchor(line);
    return true;
  }

  function install() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    if (document.documentElement.dataset.answerTranslation === '1') return;
    document.documentElement.dataset.answerTranslation = '1';
    var applying = false;
    function apply() {
      if (applying) return;
      applying = true;
      try {
        applyAnswerTranslation(document);
        applyAnswerReasoning(document);
      } finally { applying = false; }
    }
    if (typeof MutationObserver !== 'undefined' && document.body) {
      new MutationObserver(apply).observe(document.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']
      });
    }
    apply();
  }

  var api = {
    ANSWER_TRANSLATIONS: ANSWER_TRANSLATIONS,
    ANSWER_REASONING_HINTS: ANSWER_REASONING_HINTS,
    IDIOM_CHUNK_CARDS: IDIOM_CHUNK_CARDS,
    LISTENING_QUESTION_TRANSLATIONS: LISTENING_QUESTION_TRANSLATIONS,
    normalizeQuestionText: normalizeQuestionText,
    extractQuestionText: extractQuestionText,
    lookupAnswerTranslation: lookupAnswerTranslation,
    lookupIdiomChunkCard: lookupIdiomChunkCard,
    lookupAnswerReasoning: lookupAnswerReasoning,
    deriveReasoningPath: deriveReasoningPath,
    validateExplanationAgainstQuestion: validateExplanationAgainstQuestion,
    lookupListeningQuestionJa: lookupListeningQuestionJa,
    applyAnswerTranslation: applyAnswerTranslation,
    applyAnswerReasoning: applyAnswerReasoning
  };
  global.EigoFlowAnswerTranslation = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', install);
    } else {
      install();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
