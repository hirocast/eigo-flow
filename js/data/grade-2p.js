/* =========================================================================
 * Eigo Flow — Phase 49: Eiken Grade Pre-2 (英検準2級 / CEFR A2+〜B1) Pack
 * Registered cleanly via window.registerRelayTownGradeData('2p', ...)
 * 100% offline-capable, zero external dependencies, duplicate-free IDs.
 * ========================================================================= */
(() => {
  'use strict';
  if (typeof window === 'undefined' || typeof window.registerRelayTownGradeData !== 'function') return;

  const GRADE_2P_DATA = {
    vocab: [
      { id: 'ev2p_1', q: 'The new smartphone app is very (   ) because it helps people find the fastest train route.', opts: ['convenient', 'careless', 'ancient', 'narrow'], ans: 0, exp: 'convenient「便利な」。文脈（最速ルートを見つけられる）に最も合います。', full: 'The new smartphone app is very convenient because it helps people find the fastest train route.' },
      { id: 'ev2p_2', q: 'We should (   ) the amount of plastic waste we produce every day to protect the ocean.', opts: ['increase', 'reduce', 'borrow', 'repair'], ans: 1, exp: 'reduce「減らす」。海を守るためにプラスチックごみの量を減らす、が自然です。', full: 'We should reduce the amount of plastic waste we produce every day to protect the ocean.' },
      { id: 'ev2p_3', q: 'Ken is looking (   ) to visiting his host family in Canada next summer.', opts: ['up', 'after', 'forward', 'around'], ans: 2, exp: 'look forward to ~ing「〜を楽しみに待つ」は準2級の超頻出熟語です。', full: 'Ken is looking forward to visiting his host family in Canada next summer.' },
      { id: 'ev2p_4', q: 'If I (   ) enough money, I would buy a new laptop for my school project.', opts: ['have', 'had', 'will have', 'having'], ans: 1, exp: '仮定法過去：If + 主語 + 過去形, 主語 + would + 動詞の原形「もし〜があれば…するのに」。', full: 'If I had enough money, I would buy a new laptop for my school project.' },
      { id: 'ev2p_5', q: 'This is the quiet cafe (   ) I often study English with my classmates.', opts: ['which', 'who', 'where', 'what'], ans: 2, exp: '先行詞が場所（the quiet cafe）で後ろが完全な文なので関係副詞 where を使います。', full: 'This is the quiet cafe where I often study English with my classmates.' },
      { id: 'ev2p_6', q: 'My father finally (   ) up smoking last year for his health.', opts: ['gave', 'took', 'put', 'made'], ans: 0, exp: 'give up ~ing「〜をやめる・あきらめる」。', full: 'My father finally gave up smoking last year for his health.' },
      { id: 'ev2p_7', q: 'The heavy snow (   ) the flight from taking off on time.', opts: ['allowed', 'prevented', 'invited', 'encouraged'], ans: 1, exp: 'prevent A from ~ing「Aが〜するのを妨げる」。準2級最頻出の動詞構文です。', full: 'The heavy snow prevented the flight from taking off on time.' },
      { id: 'ev2p_8', q: 'She has been (   ) for the marathon since last October.', opts: ['train', 'trains', 'training', 'to train'], ans: 2, exp: '現在完了進行形（has been + ~ing）「ずっと〜し続けている」。', full: 'She has been training for the marathon since last October.' },
      { id: 'ev2p_9', q: 'Please (   ) sure that all the windows are locked before you leave the classroom.', opts: ['do', 'take', 'get', 'make'], ans: 3, exp: 'make sure that ~「〜を確かめる・必ず〜する」。', full: 'Please make sure that all the windows are locked before you leave the classroom.' },
      { id: 'ev2p_10', q: 'Many tourists visit Kyoto to experience traditional Japanese (   ) such as tea ceremonies.', opts: ['culture', 'traffic', 'weather', 'salary'], ans: 0, exp: 'culture「文化」。茶道（tea ceremonies）は伝統文化の例です。', full: 'Many tourists visit Kyoto to experience traditional Japanese culture such as tea ceremonies.' },
      { id: 'ev2p_11', q: 'Not only Tom (   ) also his sister enjoys playing the violin.', opts: ['and', 'or', 'but', 'so'], ans: 2, exp: 'not only A but also B「AだけでなくBも」。', full: 'Not only Tom but also his sister enjoys playing the violin.' },
      { id: 'ev2p_12', q: 'Could you tell me the (   ) why the museum is closed today?', opts: ['result', 'reason', 'purpose', 'method'], ans: 1, exp: 'the reason why ~「〜する理由」。関係副詞 why の先行詞は reason です。', full: 'Could you tell me the reason why the museum is closed today?' },
      { id: 'ev2p_13', q: 'Instead (   ) taking the bus, let\'s walk to the station because it is sunny.', opts: ['of', 'to', 'for', 'with'], ans: 0, exp: 'instead of ~ing「〜する代わりに」。', full: "Instead of taking the bus, let's walk to the station because it is sunny." },
      { id: 'ev2p_14', q: 'The coach let the players (   ) a ten-minute break after the hard practice.', opts: ['to take', 'taking', 'take', 'taken'], ans: 2, exp: '使役動詞 let + 人 + 動詞の原形「人に〜させてあげる」。', full: 'The coach let the players take a ten-minute break after the hard practice.' },
      { id: 'ev2p_15', q: 'I ran (   ) my elementary school teacher at the supermarket yesterday.', opts: ['out', 'into', 'over', 'away'], ans: 1, exp: 'run into 人「〜に偶然出会う」。', full: 'I ran into my elementary school teacher at the supermarket yesterday.' },
      { id: 'ev2p_16', q: '(   ) from the top of the mountain, the city looks like a toy town.', opts: ['See', 'Seeing', 'Seen', 'To see'], ans: 2, exp: '分詞構文（受動）：主語 the city は「見られる」側なので過去分詞 Seen。', full: 'Seen from the top of the mountain, the city looks like a toy town.' },
      { id: 'ev2p_17', q: 'Eating too much fast food can have a negative (   ) on your health.', opts: ['effect', 'effort', 'offer', 'excuse'], ans: 0, exp: 'have an effect on ~「〜に影響を与える」。effort（努力）との混同に注意。', full: 'Eating too much fast food can have a negative effect on your health.' },
      { id: 'ev2p_18', q: 'By the time we arrived at the theater, the movie had already (   ).', opts: ['begin', 'began', 'begun', 'beginning'], ans: 2, exp: '過去完了（had + 過去分詞）：begin - began - begun。到着前に始まっていた大過去です。', full: 'By the time we arrived at the theater, the movie had already begun.' },
      { id: 'ev2p_19', q: 'In (   ) to save electricity, we should turn off lights when leaving a room.', opts: ['order', 'case', 'fact', 'addition'], ans: 0, exp: 'in order to + 原形「〜するために」。', full: 'In order to save electricity, we should turn off lights when leaving a room.' },
      { id: 'ev2p_20', q: 'A: I\'m worried about the speech contest tomorrow.\nB: Don\'t worry. You\'ve practiced so hard. I\'m sure you\'ll (   ) great.', opts: ['do', 'make', 'take', 'have'], ans: 0, exp: 'do great / do well「うまくやる」。励ましの定番表現です。', full: "I'm sure you'll do great." }
    ],

    order: [
      { id: 'eo2p_1', ja: '私は今度の休みに京都を訪れるのを楽しみにしています。', chunks: ['I am', 'looking forward', 'to visiting', 'Kyoto', 'this vacation.'], ans: 'I am looking forward to visiting Kyoto this vacation.', exp: 'look forward to + 動名詞（visiting）の語順。' },
      { id: 'eo2p_2', ja: 'もしもっと時間があれば、スペイン語を学びたいのに。', chunks: ['If I', 'had more', 'time,', 'I would', 'learn Spanish.'], ans: 'If I had more time, I would learn Spanish.', exp: '仮定法過去：If I had ~, I would + 原形。' },
      { id: 'eo2p_3', ja: '大雨のせいで私たちはピクニックに行けませんでした。', chunks: ['The heavy rain', 'prevented us', 'from going', 'on a', 'picnic.'], ans: 'The heavy rain prevented us from going on a picnic.', exp: 'prevent + 人 + from + ~ing「人が〜するのを妨げる」。' },
      { id: 'eo2p_4', ja: 'ここは私が去年初めて彼女に会った公園です。', chunks: ['This is', 'the park', 'where I', 'first met', 'her last year.'], ans: 'This is the park where I first met her last year.', exp: '関係副詞 where を使って場所（the park）を説明します。' },
      { id: 'eo2p_5', ja: '彼女は英語だけでなくフランス語も流暢に話します。', chunks: ['She speaks', 'not only', 'English', 'but also', 'French fluently.'], ans: 'She speaks not only English but also French fluently.', exp: 'not only A but also B の相関接続詞。' },
      { id: 'eo2p_6', ja: '電車に乗る代わりに、自転車で学校へ行きました。', chunks: ['Instead of', 'taking the', 'train,', 'I went to', 'school by bike.'], ans: 'Instead of taking the train, I went to school by bike.', exp: 'Instead of + 動名詞「〜する代わりに」。' },
      { id: 'eo2p_7', ja: '英語のニュースを毎日聞くことは、リスニング力を伸ばすのに役立ちます。', chunks: ['Listening to', 'English news', 'every day', 'helps improve', 'listening skills.'], ans: 'Listening to English news every day helps improve listening skills.', exp: '動名詞句（Listening to ~）が主語＋help + 原形。' },
      { id: 'eo2p_8', ja: '私が駅に着いたときには、最終バスはすでに出発していた。', chunks: ['When I', 'arrived at', 'the station,', 'the last bus', 'had already left.'], ans: 'When I arrived at the station, the last bus had already left.', exp: '過去のある時点より前の完了＝過去完了（had already left）。' },
      { id: 'eo2p_9', ja: '先生は私たちに自分の意見を英語で表現するよう勧めました。', chunks: ['The teacher', 'encouraged us', 'to express', 'our opinions', 'in English.'], ans: 'The teacher encouraged us to express our opinions in English.', exp: 'encourage + 人 + to 不定詞「人に〜するよう促す・勧める」。' },
      { id: 'eo2p_10', ja: '健康を維持するために、毎日十分な睡眠をとることが重要です。', chunks: ['In order to', 'stay healthy,', 'it is important', 'to get enough', 'sleep every day.'], ans: 'In order to stay healthy, it is important to get enough sleep every day.', exp: 'In order to ~（目的）＋形式主語 it is important to ~。' }
    ],

    reading: [
      {
        id: 'er2p_1',
        title: '【Eメール】Community Volunteer Day',
        passage: 'Dear Volunteers,\nThank you for signing up for the River Cleanup Day this Saturday. Because it is expected to be sunny and warm, please bring a hat and plenty of water. We will provide gloves and garbage bags at the main gate of Riverside Park starting at 8:30 a.m. After finishing the cleanup at 11:30 a.m., everyone is invited to a free lunch sponsored by local shops. If it rains heavily, the event will be moved to Sunday morning.\nBest regards,\nGreen City Committee',
        questions: [
          { id: 'er2p_1a', q: 'What do volunteers need to bring themselves?', opts: ['Gloves and garbage bags', 'A hat and water', 'A free lunch box', 'An umbrella and boots'], ans: 1, exp: 'please bring a hat and plenty of water（帽子と十分な水を持参）とあります。手袋とごみ袋は主催者側が用意します。' },
          { id: 'er2p_1b', q: 'What will happen if it rains heavily on Saturday?', opts: ['The event will be canceled completely.', 'The cleanup will move inside a building.', 'The event will be held on Sunday morning instead.', 'Volunteers will only have lunch together.'], ans: 2, exp: 'If it rains heavily, the event will be moved to Sunday morning（日曜朝へ延期）とあります。' }
        ]
      },
      {
        id: 'er2p_2',
        title: '【説明文】Vertical Farming in Cities',
        passage: 'As the world population grows, finding enough land to grow food has become a serious challenge. One promising solution is vertical farming. Instead of planting crops across wide fields, vertical farms grow vegetables in stacked layers inside city buildings. Using special LED lights and recycled water, these farms use up to 90 percent less water than traditional farms. Moreover, because the food is grown close to supermarkets, it requires much less transportation, which helps reduce carbon emissions.',
        questions: [
          { id: 'er2p_2a', q: 'How does vertical farming save water compared to traditional farming?', opts: ['It only grows crops during the rainy season.', 'It uses recycled water and up to 90 percent less water.', 'It takes water directly from the ocean.', 'It does not use any water at all.'], ans: 1, exp: 'Using special LED lights and recycled water, these farms use up to 90 percent less water と明記されています。' },
          { id: 'er2p_2b', q: 'Why does vertical farming help reduce carbon emissions?', opts: ['Farmers walk to work every day.', 'The buildings use only wind power.', 'Food is grown near supermarkets, needing less transportation.', 'People eat fewer vegetables in cities.'], ans: 2, exp: 'grown close to supermarkets, it requires much less transportation（輸送が少なくて済むため）とあります。' }
        ]
      },
      {
        id: 'er2p_3',
        title: '【社会】Digital Libraries for Everyone',
        passage: 'In recent years, many public libraries have started offering digital books that people can borrow using their smartphones or tablets. This service is especially helpful for busy workers and elderly people who find it difficult to visit a library building. Another advantage is that digital books are automatically returned on the due date, so readers never have to worry about paying late fees. However, some people still prefer paper books because reading on a screen for a long time can make their eyes tired.',
        questions: [
          { id: 'er2p_3a', q: 'What is one advantage of borrowing digital books mentioned in the passage?', opts: ['They are always cheaper to buy than paper books.', 'Readers never have to pay late fees because they return automatically.', 'They never make people\'s eyes tired.', 'Libraries stay open 24 hours a day.'], ans: 1, exp: 'automatically returned on the due date, so readers never have to worry about paying late fees とあります。' },
          { id: 'er2p_3b', q: 'Why do some people still prefer paper books?', opts: ['Digital books have fewer pages.', 'Smartphones cannot download books.', 'Long screen reading can tire their eyes.', 'Paper books are automatically returned.'], ans: 2, exp: 'reading on a screen for a long time can make their eyes tired とあります。' }
        ]
      },
      {
        id: 'er2p_4',
        title: '【科学】How Sleep Helps Memory',
        passage: 'Many students stay up late studying before an important exam, believing that more study hours always lead to better scores. However, brain scientists have found that getting enough sleep is actually essential for remembering what you learned. During deep sleep, the brain organizes new information and moves it into long-term memory. Students who sleep for seven to eight hours after studying often perform better on tests than those who study all night without resting.',
        questions: [
          { id: 'er2p_4a', q: 'What does the brain do during deep sleep?', opts: ['It deletes all new information.', 'It organizes new information and stores it in long-term memory.', 'It stops working completely until morning.', 'It makes students forget difficult words.'], ans: 1, exp: 'During deep sleep, the brain organizes new information and moves it into long-term memory とあります。' },
          { id: 'er2p_4b', q: 'According to the passage, who often performs better on tests?', opts: ['Students who study all night without sleep.', 'Students who never study before exams.', 'Students who sleep seven to eight hours after studying.', 'Students who only read textbooks in the morning.'], ans: 2, exp: 'Students who sleep for seven to eight hours after studying often perform better とあります。' }
        ]
      }
    ],

    listening: [
      { id: 'el2p_1', audio: ['Excuse me, I bought this jacket here yesterday, but I realized the zipper is broken.', 'I\'m very sorry about that. Would you like to exchange it for a new one or get a refund?', 'I really like the design, so an exchange would be great.', 'Question: What will the customer probably do?'], script: 'A: The zipper is broken.\nB: Exchange or refund?\nA: An exchange would be great.\nQ: What will the customer probably do?', opts: ['Ask for a refund', 'Get a new jacket of the same kind', 'Repair the zipper at home', 'Buy a different color coat'], ans: 1, exp: 'an exchange would be great（新しいものと交換したい）と言っています。' },
      { id: 'el2p_2', audio: ['Hey, Sara. Are you going to join the school debate club this semester?', 'I wanted to, because it sounds great for improving my English. But practice is on Thursdays, and I have piano lessons then.', 'That\'s too bad. Maybe next year!', 'Question: Why can\'t Sara join the debate club?'], script: 'Sara has piano lessons on Thursdays when the debate club practices.\nQ: Why can\'t Sara join?', opts: ['She doesn\'t like English.', 'The club is already full.', 'She has piano lessons on the same day.', 'She is moving to another school.'], ans: 2, exp: 'practice is on Thursdays, and I have piano lessons then（木曜日にピアノのレッスンがある）が理由です。' },
      { id: 'el2p_3', audio: ['Did you hear that the new city sports center opened near the station?', 'Yes! I went there last weekend. The swimming pool is huge, and students get a fifty percent discount on weekdays.', 'Really? Let\'s go after school on Wednesday!', 'Question: When do students get a discount at the sports center?'], script: 'Students get a 50% discount on weekdays.\nQ: When do students get a discount?', opts: ['Only on weekends', 'On weekdays', 'Every Sunday morning', 'Only in summer'], ans: 1, exp: 'a fifty percent discount on weekdays（平日に50%割引）と言っています。' },
      { id: 'el2p_4', audio: ['Mike, have you finished packing for the school trip to Okinawa?', 'Almost. I packed my clothes and camera, but I still need to buy sunscreen because the weather forecast says it will be very sunny.', 'Good idea. Don\'t forget your student ID, too.', 'Question: What does Mike still need to buy?'], script: 'Mike still needs to buy sunscreen.\nQ: What does Mike still need to buy?', opts: ['A camera', 'New clothes', 'Sunscreen', 'A guidebook'], ans: 2, exp: 'I still need to buy sunscreen（日焼け止めをまだ買う必要がある）と言っています。' },
      { id: 'el2p_5', audio: ['Welcome to the City Science Museum. Today\'s special robot demonstration will begin at two thirty in the main hall. Before the show, please feel free to visit the space exhibition on the second floor. Photography is allowed, but please turn off your flash.', 'Question: What are visitors asked to do when taking photos?'], script: 'Photography is allowed, but please turn off your flash.\nQ: What are visitors asked to do?', opts: ['Not take any photos', 'Turn off their camera flash', 'Pay an extra fee', 'Wait until after 2:30'], ans: 1, exp: 'please turn off your flash（フラッシュをオフにしてください）と案内しています。' },
      { id: 'el2p_6', audio: ['I\'m thinking about adopting a dog from the local animal shelter.', 'That\'s wonderful! Just remember that dogs need daily walks and regular visits to the vet.', 'I know. My whole family promised to share the responsibility.', 'Question: What did the woman\'s family promise to do?'], script: 'My whole family promised to share the responsibility of taking care of the dog.\nQ: What did her family promise?', opts: ['Build a new house', 'Share the care of the dog', 'Adopt two cats instead', 'Visit the shelter next month'], ans: 1, exp: 'share the responsibility（世話の責任を分担する）と約束しています。' },
      { id: 'el2p_7', audio: ['Good morning, passengers. Due to strong winds, the express train to Airport Terminal 2 is delayed by approximately fifteen minutes. Local trains are running on schedule. We apologize for the inconvenience.', 'Question: Why is the express train delayed?'], script: 'Due to strong winds, the express train is delayed by 15 minutes.\nQ: Why is it delayed?', opts: ['Heavy snow', 'Strong winds', 'A broken signal', 'Too many passengers'], ans: 1, exp: 'Due to strong winds（強風のため）が原因です。' },
      { id: 'el2p_8', audio: ['How was your presentation in social studies class today, Lisa?', 'I was really nervous at first, so I spoke a little too fast. Luckily, my slides were clear, and the teacher said my research was very thorough.', 'That\'s awesome! You\'ll feel even more confident next time.', 'Question: What does Lisa say about her presentation?'], script: 'I was nervous at first, so I spoke a little too fast.\nQ: What does Lisa say about her presentation?', opts: ['She spoke a little too fast.', 'Her slides were unclear.', 'She forgot her research.', 'She was not nervous at all.'], ans: 0, exp: 'I spoke a little too fast（少し早口になりすぎた）と振り返っています。' },
      { id: 'el2p_9', audio: ['Many cities around the world are now encouraging people to use rental bicycles for short trips. Users can unlock a bike with a smartphone app and return it to any docking station nearby. This system not only reduces traffic jams but also helps citizens get more exercise.', 'Question: What is one benefit of the rental bicycle system mentioned?'], script: 'This system reduces traffic jams and helps citizens get more exercise.\nQ: What is one benefit?', opts: ['It makes bus tickets cheaper.', 'It reduces traffic jams.', 'It gives free smartphones to users.', 'It builds new highways.'], ans: 1, exp: 'reduces traffic jams（交通渋滞を減らす）と exercise（運動になる）が利点として挙げられています。' },
      { id: 'el2p_10', audio: ['Do you prefer studying alone at home or in a group at the library?', 'For memorizing vocabulary, I prefer being alone so I can read words aloud. However, when preparing for a math test, studying with friends helps me understand difficult problems.', 'That makes a lot of sense.', 'Question: When does the speaker prefer studying with friends?'], script: 'When preparing for a math test, studying with friends helps.\nQ: When does the speaker prefer studying with friends?', opts: ['When memorizing vocabulary', 'When reading novels', 'When preparing for a math test', 'When writing essays'], ans: 2, exp: 'when preparing for a math test（数学テストの準備のとき）と言っています。' },
      { id: 'el2p_11', audio: ['Hi, David. Are you still planning to work part-time at the bakery this summer?', 'Actually, they already filled the position. Instead, I applied to help at a summer camp for elementary school kids, and I have an interview tomorrow.', 'Good luck! You\'re great with children.', 'Question: What will David do tomorrow?'], script: 'I applied to help at a summer camp, and I have an interview tomorrow.\nQ: What will David do tomorrow?', opts: ['Start working at the bakery', 'Have an interview for a summer camp job', 'Go on a trip with his family', 'Take an English exam'], ans: 1, exp: 'I have an interview tomorrow（明日サマーキャンプの面接がある）と言っています。' },
      { id: 'el2p_12', audio: ['In Japan, convenience stores are known for offering much more than food and drinks. Customers can pay utility bills, send packages, print documents, and even buy concert tickets. Because many stores stay open twenty-four hours a day, they have become an essential part of daily life.', 'Question: According to the passage, what is NOT mentioned as a service at convenience stores?'], script: 'Pay utility bills, send packages, print documents, buy concert tickets.\nQ: What is NOT mentioned?', opts: ['Sending packages', 'Printing documents', 'Repairing bicycles', 'Buying concert tickets'], ans: 2, exp: '自転車の修理（Repairing bicycles）は述べられていません。' }
    ],

    writing: [
      {
        id: 'ew2p_1',
        type: 'opinion',
        prompt: 'QUESTION: Do you think high school students should use smartphones during class for studying?\n（準2級 意見論述 目安：50〜60語／自分の意見＋理由を2つ＋具体例を1文ずつ入れよう）',
        model: 'I think high school students should use smartphones during class for studying. I have two reasons. First, they can quickly look up new English words and information online. This saves a lot of time during lessons. Second, educational apps make learning more interactive and enjoyable. For these reasons, I believe smartphones are useful study tools in class.',
        keywords: ['think', 'first', 'second', 'because', 'reasons'],
        minWords: 45,
        maxWords: 70
      },
      {
        id: 'ew2p_2',
        type: 'opinion',
        prompt: 'QUESTION: Do you think it is better for people to live in a big city or in the countryside?\n（準2級 意見論述 目安：50〜60語／立場を明確にし、First / Second で2つの理由を述べよう）',
        model: 'I think it is better for people to live in a big city. First, public transportation such as trains and buses is very convenient, so people can easily travel to school or work. Second, there are many museums, shops, and hospitals nearby. Therefore, daily life in a big city is comfortable and exciting.',
        keywords: ['think', 'first', 'second', 'therefore', 'convenient'],
        minWords: 45,
        maxWords: 70
      },
      {
        id: 'ew2p_3',
        type: 'email',
        emailFrom: 'Alex',
        emailSubject: 'School Culture Festival',
        emailBody: 'Hi!\nI heard your school is having a culture festival next month. I have never been to a Japanese school festival before, so I am really curious about it!\nCould you tell me what kind of activities your class is planning? Also, what kind of food can visitors enjoy there?\nPlease ask me any questions about school events in Canada, too!\nBest,\nAlex',
        prompt: '【準2級 2024新形式 Eメール問題】Alexからのメールに返信しよう（目安：40〜50語）\n条件：① 下線部（クラス企画・食べ物）の2つの質問に具体的に答える ② Alexの国の学校イベントについて質問を1つ返す',
        model: 'Hi Alex,\nThank you for your email. Our class is planning to run a photo booth and perform a short English play. Visitors can enjoy delicious takoyaki and crepes at the food stalls. By the way, what is the most popular school event in Canada?\nBest,\nYuki',
        keywords: ['hi', 'thank', 'planning', 'food', 'best'],
        minWords: 38,
        maxWords: 58
      },
      {
        id: 'ew2p_4',
        type: 'email',
        emailFrom: 'Emma',
        emailSubject: 'Learning a New Skill',
        emailBody: 'Hello!\nRecently, I started learning how to cook Japanese food by watching online videos. It is fun, though sometimes difficult.\nHave you tried learning any new skill this year? How do you usually practice it?\nI would love to hear your advice!\nYour friend,\nEmma',
        prompt: '【準2級 2024新形式 Eメール問題】Emmaからのメールに返信しよう（目安：40〜50語）\n条件：① 今年挑戦した新しいスキルと練習方法の2つに答える ② Emmaの料理について質問を1つ返す',
        model: 'Hi Emma,\nThanks for writing! This year, I started learning how to play the acoustic guitar. I usually practice for twenty minutes every evening by watching tutorial videos and following chord charts. What kind of Japanese dish do you want to cook next?\nYour friend,\nKen',
        keywords: ['hi', 'thanks', 'practice', 'what', 'friend'],
        minWords: 38,
        maxWords: 58
      }
    ],

    interview: {
      title: '英検準2級 二次面接シミュレーター（カード1）',
      shortTitle: 'Eco-Friendly Cafes',
      svg: '<svg viewBox="0 0 320 150" style="width:100%;max-width:340px;border-radius:12px;border:1.5px solid #cbd5e1;background:#f8fafc;display:block;margin:6px auto;"><rect x="0" y="105" width="320" height="45" fill="#e2e8f0"/><rect x="28" y="34" width="115" height="75" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/><text x="85" y="56" text-anchor="middle" font-size="11" font-weight="800" fill="#166534">ECO CAFE</text><rect x="52" y="68" width="24" height="30" rx="4" fill="#ffffff" stroke="#15803d" stroke-width="2"/><text x="64" y="87" text-anchor="middle" font-size="10" fill="#15803d">MY</text><text x="108" y="84" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">-50 yen</text><circle cx="220" cy="60" r="14" fill="#fed7aa" stroke="#ea580c" stroke-width="2"/><rect x="206" y="75" width="28" height="34" rx="6" fill="#3b82f6"/><rect x="242" y="78" width="16" height="22" rx="3" fill="#10b981"/><text x="230" y="128" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Bringing a reusable mug</text></svg>',
      passage: 'Eco-Friendly Cafes\nToday, more cafes are encouraging customers to bring their own reusable mugs instead of using paper cups. By doing so, customers can often receive a small discount on their drinks. In this way, cafes hope to reduce waste and raise awareness about protecting the environment.',
      questions: [
        { id: 'ei2p_1', q: 'No.1 (パッセージ問題): According to the passage, how do cafes hope to reduce waste and raise awareness?', model: 'By encouraging customers to bring their own reusable mugs instead of using paper cups.', tip: 'In this way の前の文（By doing so / encouraging ~）を具体化して By ~ing で答えよう。' },
        { id: 'ei2p_2', q: 'No.2 (イラスト行動描写): Look at the customer in the picture. What is he doing?', model: 'He is bringing his own reusable mug to the cafe to get a discount.', tip: '現在進行形（He is ~ing）でイラストの行動を具体的に描写しよう。' },
        { id: 'ei2p_3', q: 'No.3 (状況説明): Imagine a customer forgot to bring a mug. What do you think he will do?', model: 'He will probably buy a reusable mug at the cafe or use a paper cup this time.', tip: 'He will probably ~ / Because ~ で自然な推測を1〜2文で話そう。' },
        { id: 'ei2p_4', q: 'No.4 (社会意見): Do you think more shops should give discounts to customers who bring their own bags or mugs?', model: 'Yes, I do. Discounts motivate more people to act eco-friendly, which helps reduce plastic and paper waste.', tip: 'Yes/No ＋ 理由を2文で述べると準2級満点評価！' },
        { id: 'ei2p_5', q: 'No.5 (日常習慣): Today, many people buy drinks at cafes or convenience stores. Do you often bring your own bottle when you go out?', model: 'Yes, I usually carry my own water bottle to school. It saves money and keeps my drink cold all day.', tip: 'Yes/No に続けて具体的な習慣や理由を1〜2文付け足そう。' }
      ]
    },

    interviewCards: [
      {
        title: '英検準2級 二次面接シミュレーター（カード1）',
        shortTitle: 'Eco-Friendly Cafes',
        svg: '<svg viewBox="0 0 320 150" style="width:100%;max-width:340px;border-radius:12px;border:1.5px solid #cbd5e1;background:#f8fafc;display:block;margin:6px auto;"><rect x="0" y="105" width="320" height="45" fill="#e2e8f0"/><rect x="28" y="34" width="115" height="75" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/><text x="85" y="56" text-anchor="middle" font-size="11" font-weight="800" fill="#166534">ECO CAFE</text><rect x="52" y="68" width="24" height="30" rx="4" fill="#ffffff" stroke="#15803d" stroke-width="2"/><text x="64" y="87" text-anchor="middle" font-size="10" fill="#15803d">MY</text><text x="108" y="84" text-anchor="middle" font-size="10" font-weight="700" fill="#15803d">-50 yen</text><circle cx="220" cy="60" r="14" fill="#fed7aa" stroke="#ea580c" stroke-width="2"/><rect x="206" y="75" width="28" height="34" rx="6" fill="#3b82f6"/><rect x="242" y="78" width="16" height="22" rx="3" fill="#10b981"/><text x="230" y="128" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">Bringing a reusable mug</text></svg>',
        passage: 'Eco-Friendly Cafes\nToday, more cafes are encouraging customers to bring their own reusable mugs instead of using paper cups. By doing so, customers can often receive a small discount on their drinks. In this way, cafes hope to reduce waste and raise awareness about protecting the environment.',
        questions: [
          { id: 'ei2p_1', q: 'No.1 (パッセージ問題): According to the passage, how do cafes hope to reduce waste and raise awareness?', model: 'By encouraging customers to bring their own reusable mugs instead of using paper cups.', tip: 'In this way の前の文を具体化して By ~ing で答えよう。' },
          { id: 'ei2p_2', q: 'No.2 (イラスト行動描写): Look at the customer in the picture. What is he doing?', model: 'He is bringing his own reusable mug to the cafe to get a discount.', tip: '現在進行形（He is ~ing）でイラストの行動を具体的に描写しよう。' },
          { id: 'ei2p_3', q: 'No.3 (状況説明): Imagine a customer forgot to bring a mug. What do you think he will do?', model: 'He will probably buy a reusable mug at the cafe or use a paper cup this time.', tip: 'He will probably ~ で自然な推測を話そう。' },
          { id: 'ei2p_4', q: 'No.4 (社会意見): Do you think more shops should give discounts to customers who bring their own bags or mugs?', model: 'Yes, I do. Discounts motivate more people to act eco-friendly, which helps reduce plastic and paper waste.', tip: 'Yes/No ＋ 理由を2文で述べると高評価！' },
          { id: 'ei2p_5', q: 'No.5 (日常習慣): Do you often bring your own bottle when you go out?', model: 'Yes, I usually carry my own water bottle to school. It saves money and keeps my drink cold all day.', tip: '具体的な習慣とメリットを1〜2文添えよう。' }
        ]
      },
      {
        title: '英検準2級 二次面接シミュレーター（カード2）',
        shortTitle: 'Online Study Groups',
        svg: '<svg viewBox="0 0 320 150" style="width:100%;max-width:340px;border-radius:12px;border:1.5px solid #cbd5e1;background:#eff6ff;display:block;margin:6px auto;"><rect x="60" y="24" width="200" height="86" rx="10" fill="#ffffff" stroke="#2563eb" stroke-width="2.5"/><rect x="74" y="36" width="80" height="58" rx="6" fill="#dbeafe"/><rect x="166" y="36" width="80" height="58" rx="6" fill="#fef3c7"/><circle cx="114" cy="58" r="11" fill="#60a5fa"/><circle cx="206" cy="58" r="11" fill="#f59e0b"/><text x="114" y="84" text-anchor="middle" font-size="9" font-weight="800" fill="#1e40af">Student A</text><text x="206" y="84" text-anchor="middle" font-size="9" font-weight="800" fill="#92400e">Student B</text><rect x="40" y="112" width="240" height="10" rx="5" fill="#94a3b8"/><text x="160" y="138" text-anchor="middle" font-size="11" font-weight="700" fill="#1e3a8a">Online English Study Session</text></svg>',
        passage: 'Online Study Groups\nRecently, many students have started joining online study groups using video calls. They can share notes, ask each other questions, and practice speaking English from home. By studying together online, students can stay motivated even when they live far apart.',
        questions: [
          { id: 'ei2p_6', q: 'No.1 (パッセージ問題): According to the passage, how can students stay motivated even when they live far apart?', model: 'By studying together online using video calls.', tip: 'By studying together online をパッセージから抜き出して答えよう。' },
          { id: 'ei2p_7', q: 'No.2 (イラスト行動描写): Look at the two students on the screen. What are they doing?', model: 'They are studying English together online through a video call.', tip: 'They are ~ing で画面上の2人の行動を説明しよう。' },
          { id: 'ei2p_8', q: 'No.3 (状況説明): What might happen if a student\'s internet connection becomes slow during an online class?', model: 'She might miss what the teacher says, so she will ask the teacher to repeat it.', tip: 'might / will を使って原因と対処を言えると◎。' },
          { id: 'ei2p_9', q: 'No.4 (社会意見): Do you think online learning will become even more popular in the future?', model: 'Yes, I think so. People can learn from great teachers anywhere in the world without spending time commuting.', tip: '賛否＋メリットを1〜2文で表現しよう。' },
          { id: 'ei2p_10', q: 'No.5 (あなた自身): When you have a difficult question in your homework, how do you usually solve it?', model: 'I first try to look it up in my textbook or online, and if I still do not understand, I ask my teacher or friends.', tip: 'first ~, and then ~ の順序で答えると自然！' }
        ]
      }
    ],

    mockSpec: {
      label: '準2級 実戦フル模試（全47問・英作文2題込）',
      mins: 65,
      vocab: 20,
      order: 5,
      reading: 8,
      writing: 2,
      listening: 12,
      desc: '準2級実戦構成：短文・会話20＋整序5＋長文8＋ライティング2（意見＋Eメール）＋リスニング12'
    }
  };

  window.registerRelayTownGradeData('2p', GRADE_2P_DATA);
})();
