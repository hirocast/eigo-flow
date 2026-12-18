/* ============================================================================
 * Eigo Flow — Phase 58: Visual Grammar Lessons, Tense Master, Roleplays, Fluency Flash/Shadow/Linking & 15-Min Marathon Data
 * Loaded before js/app.js via <script src="./js/data/fluency-lessons.js">.
 * ============================================================================ */
(() => {
  'use strict';
  const NL = String.fromCharCode(10);

    const TM_SCENES = {
      key: {
        pres: {
          label: '現在形（いつもの習慣・事実）',
          en: 'I often <mark>lose</mark> my key.',
          raw: 'I often lose my key.',
          ja: '私はよくカギをなくします。',
          point: '「いつも・普段そうである」という習慣や事実を表します。過去も今も未来もくり返されるイメージです。',
          svg: 'repeat'
        },
        pres_prog: {
          label: '現在進行形（まさに今〜している）',
          en: 'I <mark>am looking</mark> for my key now.',
          raw: 'I am looking for my key now.',
          ja: '私は今カギを探しています。',
          point: '「まさに今この瞬間」に進行中の動作。be動詞（am/is/are）＋ 〜ing で表します。',
          svg: 'now_prog'
        },
        past: {
          label: '過去形（過去の1点・今とは切れている）',
          en: 'I <mark>lost</mark> my key yesterday.',
          raw: 'I lost my key yesterday.',
          ja: '私は昨日カギをなくしました。（今は見つかったかもしれない）',
          point: '過去の1点だけの出来事。今どうなっているかは言いません。yesterday / ago / last week などとセットで使います。',
          svg: 'past_dot'
        },
        future: {
          label: '未来表現（これから〜するつもり・だろう）',
          en: 'I <mark>will find</mark> my key soon.',
          raw: 'I will find my key soon.',
          ja: '私はもうすぐカギを見つけるでしょう。',
          point: 'これから先の予定・意志・予測。will ＋ 動詞の原形、または be going to ＋ 原形を使います。',
          svg: 'future_dot'
        },
        pres_perf: {
          label: '✨ 現在完了（過去 → 今につながる矢印）',
          en: 'I <mark>have lost</mark> my key.',
          raw: 'I have lost my key.',
          ja: '私はカギをなくしてしまいました。（そして今も持っていない！）',
          point: '過去になくした結果が「今」までつながっています！have / has ＋ 過去分詞。「今の状態」を含むのが過去形との最大の違いです。',
          svg: 'pres_perf'
        },
        pres_perf_prog: {
          label: '現在完了進行形（過去から今までずっと動作中）',
          en: 'I <mark>have been looking</mark> for my key for an hour.',
          raw: 'I have been looking for my key for an hour.',
          ja: '私は1時間ずっとカギを探し続けています。',
          point: '過去から今までずっと「動作をやり続けている」イメージ。have / has been ＋ 〜ing。',
          svg: 'pres_perf_prog'
        },
        past_perf: {
          label: '⏳ 過去完了（大過去 → 過去のある時点）',
          en: 'I <mark>had lost</mark> my key before I got home.',
          raw: 'I had lost my key before I got home.',
          ja: '家に着く前に、私はカギをなくしてしまっていた。',
          point: '「家に着いた（過去）」よりさらに前の出来事が、その過去の時点に影響していた！基準点が「今」なら現在完了、「過去」なら過去完了（had ＋ 過去分詞）です。',
          svg: 'past_perf'
        }
      },
      tokyo: {
        pres: {
          label: '現在形（今の住まい・事実）',
          en: 'I <mark>live</mark> in Tokyo.',
          raw: 'I live in Tokyo.',
          ja: '私は東京に住んでいます。',
          point: '今の変わらない事実・状態を表します。',
          svg: 'repeat'
        },
        pres_prog: {
          label: '現在進行形（一時的に今だけ住んでいる）',
          en: 'I <mark>am staying</mark> in Tokyo this week.',
          raw: 'I am staying in Tokyo this week.',
          ja: '私は今週、東京に滞在しています。',
          point: '今この期間だけ一時的に続いていること。',
          svg: 'now_prog'
        },
        past: {
          label: '過去形（昔住んでいた・今は違う）',
          en: 'I <mark>lived</mark> in Tokyo five years ago.',
          raw: 'I lived in Tokyo five years ago.',
          ja: '私は5年前に東京に住んでいました。（今は別の場所）',
          point: 'five years ago のように「過去の1点」を言うときは必ず過去形にします。',
          svg: 'past_dot'
        },
        future: {
          label: '未来表現（これから住む予定）',
          en: 'I <mark>am going to live</mark> in Tokyo next year.',
          raw: 'I am going to live in Tokyo next year.',
          ja: '私は来年、東京に住む予定です。',
          point: '前から決めている予定には be going to ＋ 動詞の原形がよく使われます。',
          svg: 'future_dot'
        },
        pres_perf: {
          label: '✨ 現在完了・継続（過去から今までずっと）',
          en: 'I <mark>have lived</mark> in Tokyo <mark>for</mark> five years.',
          raw: 'I have lived in Tokyo for five years.',
          ja: '私は5年間ずっと東京に住んでいます。（今も住んでいる！）',
          point: '5年前から今まで切れ目なく続いている矢印！期間には for、起点（since 2021）には since を使います。',
          svg: 'pres_perf'
        },
        pres_perf_prog: {
          label: '現在完了進行形（ずっと勉強し続けている）',
          en: 'I <mark>have been studying</mark> English since 2024.',
          raw: 'I have been studying English since 2024.',
          ja: '私は2024年からずっと英語を勉強し続けています。',
          point: 'study / wait / rain など「動作」がずっと続いているときは have been ~ing を使います。',
          svg: 'pres_perf_prog'
        },
        past_perf: {
          label: '⏳ 過去完了・継続（過去のある時点までずっと）',
          en: 'I <mark>had lived</mark> in Tokyo for five years before I moved to Osaka.',
          raw: 'I had lived in Tokyo for five years before I moved to Osaka.',
          ja: '大阪へ引っ越すまで、私は5年間東京に住んでいた。',
          point: '「大阪へ引っ越した（過去）」までの5年間。矢印の終点が「今」ではなく「過去の1点」なので had ＋ 過去分詞になります！',
          svg: 'past_perf'
        }
      },
      hw: {
        pres: {
          label: '現在形（毎日の習慣）',
          en: 'I <mark>do</mark> my homework every day.',
          raw: 'I do my homework every day.',
          ja: '私は毎日宿題をします。',
          point: 'every day（毎日）のような習慣は現在形！',
          svg: 'repeat'
        },
        pres_prog: {
          label: '現在進行形（今まさにやっている）',
          en: 'I <mark>am doing</mark> my homework now.',
          raw: 'I am doing my homework now.',
          ja: '私は今、宿題をしているところです。',
          point: '今ちょうど机に向かってやっている最中。',
          svg: 'now_prog'
        },
        past: {
          label: '過去形（過去の時点に終えた）',
          en: 'I <mark>finished</mark> my homework at seven.',
          raw: 'I finished my homework at seven.',
          ja: '私は7時に宿題を終えました。',
          point: '「7時に」と過去の時刻がはっきり出ているときは過去形を使います。',
          svg: 'past_dot'
        },
        future: {
          label: '未来表現（これから終える）',
          en: 'I <mark>will finish</mark> my homework tonight.',
          raw: 'I will finish my homework tonight.',
          ja: '私は今夜、宿題を終えるつもりです。',
          point: 'これからの意志・予定は will ＋ 原形。',
          svg: 'future_dot'
        },
        pres_perf: {
          label: '✨ 現在完了・完了（ちょうど／すでに終えた）',
          en: 'I <mark>have already finished</mark> my homework.',
          raw: 'I have already finished my homework.',
          ja: '私はすでに宿題を終えました。（だから今もうフリー！）',
          point: '肯定文の「すでに」は already、否定・疑問文の「まだ／もう」は文末に yet を置きます。',
          svg: 'pres_perf'
        },
        pres_perf_prog: {
          label: '現在完了進行形（ずっとやり続けている）',
          en: 'I <mark>have been doing</mark> my homework since six.',
          raw: 'I have been doing my homework since six.',
          ja: '私は6時からずっと宿題をし続けています。',
          point: '6時から今まで休まず続けている感じが出ます。',
          svg: 'pres_perf_prog'
        },
        past_perf: {
          label: '⏳ 過去完了・完了（過去の時点ですでに終わっていた）',
          en: 'When my mom came home, I <mark>had already finished</mark> my homework.',
          raw: 'When my mom came home, I had already finished my homework.',
          ja: '母が帰宅したとき、私はすでに宿題を終えていた。',
          point: '「母が帰った（過去）」より先に終わっていた！2つの過去の出来事の「先後」をはっきりさせるのが過去完了です。',
          svg: 'past_perf'
        }
      }
    };

    const TM_QUIZ_BANK = [
      // Perfect vs Past vs Past Perfect (12 core questions)
      { id: 'tq1', perf: true, tag: '過去形 vs 現在完了', ja: '私は昨日、京都を訪れました。', en: 'I (   ) Kyoto yesterday.', opts: ['visited', 'have visited', 'had visited', 'visit'], ans: 0, full: 'I visited Kyoto yesterday.', exp: 'yesterday（昨日）のような明確な過去の1点を表す語があるときは、現在完了は使えず「過去形」にします。' },
      { id: 'tq2', perf: true, tag: '現在完了（経験）', ja: '私はこれまでに2回、京都へ行ったことがあります。', en: 'I (   ) to Kyoto twice.', opts: ['have gone', 'have been', 'went', 'had gone'], ans: 1, full: 'I have been to Kyoto twice.', exp: '「〜へ行ったことがある（経験）」は have been to！have gone to は「行ってしまって今ここにいない」という意味になります。' },
      { id: 'tq3', perf: true, tag: '現在完了（継続）', ja: '私は3年間ずっと彼を知っています。', en: 'I (   ) him for three years.', opts: ['know', 'knew', 'have known', 'had known'], ans: 2, full: 'I have known him for three years.', exp: '過去から「今までずっと」続いている状態なので現在完了（have ＋ 過去分詞）を使います。' },
      { id: 'tq4', perf: true, tag: 'for vs since', ja: '彼女は2022年からずっとここに住んでいます。', en: 'She has lived here (   ) 2022.', opts: ['for', 'since', 'ago', 'during'], ans: 1, full: 'She has lived here since 2022.', exp: '2022 のような「始まりの点（起点）」には since、3 years のような「期間の長さ」には for を使います。' },
      { id: 'tq5', perf: true, tag: 'still vs yet', ja: 'あなたはもう昼食を食べ終えましたか？', en: 'Have you finished lunch (   )?', opts: ['still', 'just', 'yet', 'ever'], ans: 2, full: 'Have you finished lunch yet?', exp: '現在完了の疑問文の文末で「もう〜しましたか」と聞くときは yet を使います。' },
      { id: 'tq6', perf: true, tag: '過去完了（大過去→過去）', ja: '駅に着いたとき、電車はすでに出発してしまっていた。', en: 'When I arrived at the station, the train (   ) already left.', opts: ['has', 'was', 'had', 'did'], ans: 2, full: 'When I arrived at the station, the train had already left.', exp: '「駅に着いた（過去）」よりさらに前に出発していたので、過去完了（had ＋ 過去分詞）にします！' },
      { id: 'tq7', perf: true, tag: '過去完了（経験）', ja: '昨年アメリカへ行くまで、私は一度も雪を見たことがなかった。', en: 'I (   ) never seen snow before I went to the US last year.', opts: ['have', 'had', 'was', 'did'], ans: 1, full: 'I had never seen snow before I went to the US last year.', exp: '基準点が「今」ではなく「昨年アメリカへ行った（過去）」なので、had never seen（過去完了）を使います。' },
      { id: 'tq8', perf: true, tag: '現在完了（完了・結果）', ja: 'カギをなくしてしまった（だから今家に入れない）。', en: 'I (   ) my key, so I cannot open the door now.', opts: ['lost', 'lose', 'have lost', 'had lost'], ans: 2, full: 'I have lost my key, so I cannot open the door now.', exp: 'なくした結果が「今（now）」に影響しているので、現在完了 have lost がベストです！' },
      { id: 'tq9', perf: true, tag: '過去完了（継続）', ja: '日本へ来る前、彼は5年間カナダに住んでいた。', en: 'He (   ) in Canada for five years before he came to Japan.', opts: ['has lived', 'had lived', 'lives', 'is living'], ans: 1, full: 'He had lived in Canada for five years before he came to Japan.', exp: '「日本へ来た（過去）」という時点まで5年間続いていたので、過去完了 had lived を使います。' },
      { id: 'tq10', perf: true, tag: '現在完了進行形', ja: '朝からずっと雨が降り続けています。', en: 'It (   ) since this morning.', opts: ['rained', 'is raining', 'has been raining', 'had rained'], ans: 2, full: 'It has been raining since this morning.', exp: '朝から今までずっと「雨が降る動作」が続いているので、現在完了進行形 has been raining を使います。' },
      { id: 'tq11', perf: true, tag: 'have been to vs have gone to', ja: 'ケンは図書館へ行ってしまいました（今ここにはいません）。', en: 'Ken (   ) to the library. He is not here now.', opts: ['has been', 'has gone', 'went', 'had been'], ans: 1, full: 'Ken has gone to the library. He is not here now.', exp: '「行ってしまって今ここにいない」は has gone to！経験の has been to としっかり区別しよう。' },
      { id: 'tq12', perf: true, tag: 'When は過去形！', ja: 'あなたはいつこの時計を買いましたか？', en: 'When (   ) you buy this watch?', opts: ['have', 'had', 'did', 'do'], ans: 2, full: 'When did you buy this watch?', exp: 'When（いつ）は「過去の1点」を尋ねる疑問詞なので、現在完了（Have you bought）とは一緒に使えません！過去形 did にします。' },
      // All other junior high tenses (12 questions)
      { id: 'tq13', perf: false, tag: '現在形（習慣）', ja: '彼女は毎朝6時に起きます。', en: 'She (   ) up at six every morning.', opts: ['get', 'gets', 'got', 'is getting'], ans: 1, full: 'She gets up at six every morning.', exp: 'every morning（毎朝）の習慣は現在形。主語が She（三人称単数）なので gets にします。' },
      { id: 'tq14', perf: false, tag: '現在進行形', ja: '見て！弟が公園でサッカーをしているよ。', en: 'Look! My brother (   ) soccer in the park.', opts: ['plays', 'played', 'is playing', 'has played'], ans: 2, full: 'Look! My brother is playing soccer in the park.', exp: 'Look!（見て！）は今まさに起きている合図なので現在進行形 is playing にします。' },
      { id: 'tq15', perf: false, tag: '過去進行形', ja: '昨日8時に電話したとき、私は夕食を作っていました。', en: 'I (   ) dinner when you called me at eight yesterday.', opts: ['cooked', 'was cooking', 'am cooking', 'have cooked'], ans: 1, full: 'I was cooking dinner when you called me at eight yesterday.', exp: '過去の特定の瞬間（8時に電話したとき）に動作の途中だったので過去進行形 was cooking を使います。' },
      { id: 'tq16', perf: false, tag: '未来表現', ja: '明日は晴れるでしょう。', en: 'It (   ) sunny tomorrow.', opts: ['is', 'was', 'will be', 'has been'], ans: 2, full: 'It will be sunny tomorrow.', exp: 'tomorrow（明日）の予測は未来表現 will ＋ 動詞の原形（be）。' },
      { id: 'tq17', perf: false, tag: '現在完了（疑問）', ja: 'これまでに納豆を食べたことがありますか？', en: '(   ) you ever eaten natto?', opts: ['Did', 'Do', 'Have', 'Had'], ans: 2, full: 'Have you ever eaten natto?', exp: '「今までに〜したことがありますか（経験）」は Have you ever ＋ 過去分詞！' },
      { id: 'tq18', perf: false, tag: '現在完了（期間質問）', ja: 'どのくらいの間、英語を勉強していますか？', en: 'How (   ) have you studied English?', opts: ['many', 'much', 'long', 'often'], ans: 2, full: 'How long have you studied English?', exp: '現在完了で継続の期間を尋ねるときは How long を使います。' },
      { id: 'tq19', perf: false, tag: '過去完了（理由・原因）', ja: '財布を家に忘れていたので、彼はその本を買えなかった。', en: 'He could not buy the book because he (   ) his wallet at home.', opts: ['leaves', 'has left', 'had left', 'is leaving'], ans: 2, full: 'He could not buy the book because he had left his wallet at home.', exp: '「買えなかった（過去）」よりさらに前に「忘れていた（大過去）」なので had left（過去完了）になります。' },
      { id: 'tq20', perf: false, tag: '過去形（不規則）', ja: '先週の日曜日、私たちは海へ行きました。', en: 'We (   ) to the sea last Sunday.', opts: ['go', 'went', 'have gone', 'had gone'], ans: 1, full: 'We went to the sea last Sunday.', exp: 'last Sunday（先週の日曜日）と明確な過去があるので、過去形 went を使います。' },
      { id: 'tq21', perf: false, tag: '現在完了（否定）', ja: '私はまだその映画を見ていません。', en: 'I (   ) seen that movie yet.', opts: ['did not', 'do not', 'have not', 'had not'], ans: 2, full: 'I have not seen that movie yet.', exp: '「まだ〜していない」は現在完了の否定文 have not ＋ 過去分詞 ... yet。' },
      { id: 'tq22', perf: false, tag: '過去完了（認識の基準点）', ja: '彼が有名な歌手だったと、そのとき初めて知った。', en: 'I learned then for the first time that he (   ) a famous singer.', opts: ['has been', 'had been', 'is', 'will be'], ans: 1, full: 'I learned then for the first time that he had been a famous singer.', exp: '「そのとき知った（過去）」よりさらに前に歌手だったので had been（過去完了）を使います。' },
      { id: 'tq23', perf: false, tag: '現在完了進行形', ja: '彼女は30分間ずっと電話で話し続けています。', en: 'She (   ) on the phone for thirty minutes.', opts: ['talks', 'talked', 'has been talking', 'will talk'], ans: 2, full: 'She has been talking on the phone for thirty minutes.', exp: '30分間ずっと話し続けている動作の継続なので has been talking。' },
      { id: 'tq24', perf: false, tag: '未来（予定）', ja: '私たちは次の週末、祖母を訪ねる予定です。', en: 'We (   ) visit our grandmother next weekend.', opts: ['are going to', 'have', 'had', 'were'], ans: 0, full: 'We are going to visit our grandmother next weekend.', exp: 'next weekend（次の週末）の予定は be going to ＋ 動詞の原形。' }
    ];

    const TM_PP_LIST = [
      ['go', 'went', 'gone', '行く'],
      ['see', 'saw', 'seen', '見る'],
      ['be', 'was / were', 'been', '〜である・いる'],
      ['do', 'did', 'done', 'する'],
      ['eat', 'ate', 'eaten', '食べる'],
      ['write', 'wrote', 'written', '書く'],
      ['speak', 'spoke', 'spoken', '話す'],
      ['take', 'took', 'taken', '取る・連れていく'],
      ['know', 'knew', 'known', '知っている'],
      ['give', 'gave', 'given', '与える'],
      ['come', 'came', 'come', '来る'],
      ['make', 'made', 'made', '作る'],
      ['have', 'had', 'had', '持つ・食べる'],
      ['lose', 'lost', 'lost', 'なくす'],
      ['leave', 'left', 'left', '出発する・残す'],
      ['buy', 'bought', 'bought', '買う'],
      ['find', 'found', 'found', '見つける'],
      ['read', 'read', 'read', '読む（発音はレッド）'],
      ['break', 'broke', 'broken', '壊す'],
      ['begin', 'began', 'begun', '始める']
    ];

    const KM_VISUAL_LESSONS = {
      k5_1: {
        svg: `<svg viewBox="0 0 360 96" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="14" width="98" height="68" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="57" y="42" text-anchor="middle" font-size="14" font-weight="900" fill="#0369a1">I → am</text>
          <text x="57" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#0c4a6e">私 ＝ 〜</text>
          <rect x="131" y="14" width="98" height="68" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="180" y="42" text-anchor="middle" font-size="14" font-weight="900" fill="#15803d">You → are</text>
          <text x="180" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#14532d">あなた・複数</text>
          <rect x="254" y="14" width="98" height="68" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="303" y="42" text-anchor="middle" font-size="13" font-weight="900" fill="#b45309">He/She → is</text>
          <text x="303" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="#78350f">その他の1人/1つ</text>
        </svg>`,
        exEn: 'She is my sister.',
        exJa: '彼女は私の姉（妹）です。（She ＝ my sister）',
        q: '「彼は生徒です」He (  ) a student.',
        opts: ['is', 'are'],
        ans: 0,
        okFb: '⭕ 正解！He（彼）は1人なので be動詞は is を使います。',
        ngFb: '❌ are は You や2人以上のとき！He（彼）は1人なので is が正解です。'
      },
      k5_2: {
        svg: `<svg viewBox="0 0 360 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="24" width="84" height="44" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
          <text x="52" y="51" text-anchor="middle" font-size="13" font-weight="900" fill="#1d4ed8">主語 (I/You)</text>
          <text x="110" y="52" text-anchor="middle" font-size="18" font-weight="900" fill="#64748b">＋</text>
          <rect x="126" y="24" width="110" height="44" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="181" y="45" text-anchor="middle" font-size="13" font-weight="900" fill="#15803d">動きの動詞</text>
          <text x="181" y="61" text-anchor="middle" font-size="10" font-weight="700" fill="#166534">play / like / study</text>
          <path d="M 248 46 L 270 46" stroke="#f59e0b" stroke-width="3" marker-end="url(#arr)"/>
          <rect x="274" y="16" width="78" height="60" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="313" y="40" text-anchor="middle" font-size="12" font-weight="900" fill="#b45309">質問は先頭に</text>
          <text x="313" y="60" text-anchor="middle" font-size="14" font-weight="900" fill="#92400e">Do ...?</text>
        </svg>`,
        exEn: 'Do you play tennis every day?',
        exJa: 'あなたは毎日テニスをしますか？',
        q: '「あなたは猫が好きですか？」(  ) you like cats?',
        opts: ['Do', 'Are'],
        ans: 0,
        okFb: '⭕ 正解！like は「動き（一般動詞）」なので Do を使います。',
        ngFb: '❌ Are は be動詞の文用！like のような一般動詞の質問は Do を使います。'
      },
      k5_3: {
        svg: `<svg viewBox="0 0 360 94" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="16" width="116" height="62" rx="12" fill="#fce7f3" stroke="#db2777" stroke-width="2"/>
          <text x="68" y="41" text-anchor="middle" font-size="13" font-weight="900" fill="#be185d">He / She / Ken</text>
          <text x="68" y="61" text-anchor="middle" font-size="10.5" font-weight="700" fill="#831843">I・You以外の1人</text>
          <text x="142" y="52" text-anchor="middle" font-size="18" font-weight="900" fill="#db2777">→</text>
          <rect x="158" y="16" width="90" height="62" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="203" y="44" text-anchor="middle" font-size="14" font-weight="900" fill="#b45309">動詞 + s</text>
          <text x="203" y="62" text-anchor="middle" font-size="10.5" font-weight="700" fill="#78350f">plays / likes</text>
          <rect x="260" y="16" width="92" height="62" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="306" y="41" text-anchor="middle" font-size="12" font-weight="900" fill="#0369a1">Doesが出たら</text>
          <text x="306" y="61" text-anchor="middle" font-size="11" font-weight="800" fill="#0c4a6e">sは消えて原形!</text>
        </svg>`,
        exEn: 'Does Ken play soccer?',
        exJa: 'ケンはサッカーをしますか？（Doesにsを渡すのでplayは原形！）',
        q: '「彼女は毎日英語を勉強します」She (  ) English every day.',
        opts: ['studies', 'study'],
        ans: 0,
        okFb: '⭕ 正解！She（3人称単数）なので y→ies で studies になります。',
        ngFb: '❌ She（私・あなた以外の1人）のときは動詞に s/es をつけます（studies）！'
      },
      k5_5: {
        svg: `<svg viewBox="0 0 360 94" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="162" height="66" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="91" y="39" text-anchor="middle" font-size="13" font-weight="900" fill="#0369a1">can ＋ 動詞の原形</text>
          <text x="91" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#0c4a6e">「〜できる」（s不要！）</text>
          <rect x="188" y="14" width="162" height="66" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="269" y="39" text-anchor="middle" font-size="13" font-weight="900" fill="#15803d">be動詞 ＋ 〜ing</text>
          <text x="269" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#14532d">「今まさに〜している」</text>
        </svg>`,
        exEn: 'He is reading a book now.',
        exJa: '彼は今、本を読んでいるところです。',
        q: '「私は今、夕食を作っています」I (  ) dinner now.',
        opts: ['am cooking', 'cooking'],
        ans: 0,
        okFb: '⭕ 正解！現在進行形は「be動詞＋ing」の2点セットです。',
        ngFb: '❌ ing だけでは進行形になれません！必ず be動詞（am/is/are）とセットにします。'
      },
      k4_1: {
        tenseLink: true,
        svg: `<svg viewBox="0 0 360 96" xmlns="http://www.w3.org/2000/svg">
          <line x1="20" y1="54" x2="340" y2="54" stroke="#94a3b8" stroke-width="3"/>
          <circle cx="110" cy="54" r="10" fill="#ea580c"/>
          <text x="110" y="30" text-anchor="middle" font-size="12" font-weight="900" fill="#c2410c">過去（点）</text>
          <text x="110" y="80" text-anchor="middle" font-size="11" font-weight="800" fill="#7c2d12">yesterday / ago</text>
          <circle cx="265" cy="54" r="9" fill="#0284c7"/>
          <text x="265" y="30" text-anchor="middle" font-size="12" font-weight="900" fill="#0369a1">現在 (NOW)</text>
          <text x="265" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="#475569">今とは切り離された出来事</text>
        </svg>`,
        exEn: 'I went to the park yesterday.',
        exJa: '私は昨日公園へ行きました。（過去のある1点）',
        q: '「昨日、彼はサッカーをしましたか？」Did he (  ) soccer yesterday?',
        opts: ['play', 'played'],
        ans: 0,
        okFb: '⭕ 正解！Did がすでに過去を表しているので、動詞は原形（play）に戻ります。',
        ngFb: '❌ Did を使ったら過去形はそこに任せるので、うしろの動詞は原形（play）にします！'
      },
      k4_2: {
        tenseLink: true,
        svg: `<svg viewBox="0 0 360 96" xmlns="http://www.w3.org/2000/svg">
          <line x1="20" y1="54" x2="340" y2="54" stroke="#94a3b8" stroke-width="3"/>
          <circle cx="95" cy="54" r="8" fill="#0284c7"/>
          <text x="95" y="78" text-anchor="middle" font-size="11" font-weight="800" fill="#0369a1">今 (NOW)</text>
          <path d="M 105 46 Q 180 12 252 44" fill="none" stroke="#16a34a" stroke-width="3"/>
          <circle cx="260" cy="54" r="10" fill="#16a34a"/>
          <text x="260" y="30" text-anchor="middle" font-size="12" font-weight="900" fill="#15803d">未来 (tomorrow)</text>
          <text x="260" y="78" text-anchor="middle" font-size="10.5" font-weight="800" fill="#166534">will / be going to + 原形</text>
        </svg>`,
        exEn: 'It will be sunny tomorrow.',
        exJa: '明日は晴れるでしょう。（will ＋ 動詞の原形）',
        q: '「私は明日、大阪に行く予定です」I am going to (  ) Osaka tomorrow.',
        opts: ['visit', 'visiting'],
        ans: 0,
        okFb: '⭕ 正解！be going to のうしろは必ず「動詞の原形（visit）」です。',
        ngFb: '❌ to のうしろに ing はつけません！be going to ＋ 原形（visit）がルールです。'
      },
      k4_3: {
        svg: `<svg viewBox="0 0 360 100" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="28" width="88" height="44" rx="10" fill="#0284c7"/>
          <text x="52" y="55" text-anchor="middle" font-size="13" font-weight="900" fill="#ffffff">to ＋ 原形</text>
          <path d="M 96 50 L 122 22 M 96 50 L 122 50 M 96 50 L 122 78" stroke="#0284c7" stroke-width="2"/>
          <rect x="126" y="8" width="224" height="24" rx="7" fill="#e0f2fe"/>
          <text x="136" y="24" font-size="11" font-weight="800" fill="#0369a1">① 名詞的：「〜すること」(want to〜)</text>
          <rect x="126" y="38" width="224" height="24" rx="7" fill="#dcfce7"/>
          <text x="136" y="54" font-size="11" font-weight="800" fill="#15803d">② 副詞的：「〜するために」(目的)</text>
          <rect x="126" y="68" width="224" height="24" rx="7" fill="#fef3c7"/>
          <text x="136" y="84" font-size="11" font-weight="800" fill="#b45309">③ 形容詞的：「〜するための」(名詞修飾)</text>
        </svg>`,
        exEn: 'I went to the library to study English.',
        exJa: '英語を勉強するために図書館へ行きました。（目的の to）',
        q: '「私は泳ぐことを楽しみます」I enjoy (  ).',
        opts: ['swimming', 'to swim'],
        ans: 0,
        okFb: '⭕ 正解！enjoy / finish / stop のうしろは動名詞（〜ing）だけをとります。',
        ngFb: '❌ enjoy は「〜ing（動名詞）」専用！want は to〜、enjoy は 〜ing とペアで覚えよう。'
      },
      k4_5: {
        svg: `<svg viewBox="0 0 360 98" xmlns="http://www.w3.org/2000/svg">
          <rect x="12" y="48" width="102" height="38" rx="8" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="63" y="65" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0369a1">as 〜 as</text>
          <text x="63" y="79" text-anchor="middle" font-size="10" font-weight="700" fill="#0c4a6e">同じくらい</text>
          <rect x="128" y="30" width="104" height="56" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="180" y="52" text-anchor="middle" font-size="12" font-weight="900" fill="#15803d">〜er than</text>
          <text x="180" y="70" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">2つ比べてより〜</text>
          <rect x="246" y="10" width="104" height="76" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="298" y="36" text-anchor="middle" font-size="12" font-weight="900" fill="#b45309">the 〜est</text>
          <text x="298" y="54" text-anchor="middle" font-size="10.5" font-weight="800" fill="#92400e">👑 3つ以上で1番</text>
          <text x="298" y="72" text-anchor="middle" font-size="9.5" font-weight="700" fill="#78350f">in(場所) / of(複数)</text>
        </svg>`,
        exEn: 'Mt. Fuji is the highest mountain in Japan.',
        exJa: '富士山は日本で一番高い山です。（最上級には the！）',
        q: '「ケンはトムより背が高い」Ken is (  ) than Tom.',
        opts: ['taller', 'tallest'],
        ans: 0,
        okFb: '⭕ 正解！than（〜より）は2人比べる合図なので比較級（taller）です。',
        ngFb: '❌ tallest は3人以上で1番のとき！than があるときは2人比べの taller を使います。'
      },
      k3_1: {
        svg: `<svg viewBox="0 0 360 98" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="10" width="146" height="30" rx="8" fill="#f1f5f9" stroke="#94a3b8"/>
          <text x="83" y="30" text-anchor="middle" font-size="11.5" font-weight="800" fill="#334155">People speak English.</text>
          <path d="M 164 25 L 196 25" stroke="#0284c7" stroke-width="2.5"/>
          <rect x="202" y="10" width="148" height="30" rx="8" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="276" y="30" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0369a1">English is spoken.</text>
          <rect x="18" y="52" width="324" height="36" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="180" y="75" text-anchor="middle" font-size="13" font-weight="900" fill="#15803d">受け身 ＝ be動詞 ＋ 過去分詞（〜される）</text>
        </svg>`,
        exEn: 'This book was written by him.',
        exJa: 'この本は彼によって書かれました。（was ＋ written）',
        q: '「英語は世界中で話されています」English (  ) all over the world.',
        opts: ['is spoken', 'speaks'],
        ans: 0,
        okFb: '⭕ 正解！英語は「話される」側なので be動詞＋過去分詞（is spoken）です。',
        ngFb: '❌ speaks だと「英語が話す」という意味になってしまいます！受け身は is spoken です。'
      },
      k3_2: {
        tenseLink: true,
        svg: `<svg viewBox="0 0 360 98" xmlns="http://www.w3.org/2000/svg">
          <line x1="18" y1="56" x2="342" y2="56" stroke="#94a3b8" stroke-width="3"/>
          <rect x="92" y="44" width="170" height="24" rx="12" fill="#0d9488" opacity="0.28"/>
          <line x1="92" y1="56" x2="262" y2="56" stroke="#0d9488" stroke-width="5"/>
          <circle cx="92" cy="56" r="7" fill="#0f766e"/>
          <circle cx="262" cy="56" r="9" fill="#0f766e"/>
          <text x="177" y="28" text-anchor="middle" font-size="13" font-weight="900" fill="#0f766e">過去 ━━━▶ 今につながる！</text>
          <text x="177" y="84" text-anchor="middle" font-size="11.5" font-weight="800" fill="#115e59">have / has ＋ 過去分詞（経験・継続・完了）</text>
        </svg>`,
        exEn: 'I have lived in Tokyo for five years.',
        exJa: '私は5年間ずっと東京に住んでいます。（過去から今へ継続）',
        q: '「私は2回京都へ行ったことがある」I (  ) to Kyoto twice.',
        opts: ['have been', 'have gone'],
        ans: 0,
        okFb: '⭕ 正解！「行ったことがある（経験）」は必ず have been to を使います。',
        ngFb: '❌ have gone to は「行ってしまって今ここにいない」意味！経験は have been to です。'
      },
      k3_3: {
        svg: `<svg viewBox="0 0 360 94" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="166" height="66" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="93" y="38" text-anchor="middle" font-size="12.5" font-weight="900" fill="#0369a1">It is [形容詞] to 〜</text>
          <text x="93" y="60" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0c4a6e">「〜することは[形容詞]だ」</text>
          <rect x="186" y="14" width="164" height="66" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="268" y="38" text-anchor="middle" font-size="12.5" font-weight="900" fill="#b45309">how / what + to 〜</text>
          <text x="268" y="60" text-anchor="middle" font-size="10.5" font-weight="700" fill="#78350f">「〜のしかた / 何を〜すべきか」</text>
        </svg>`,
        exEn: 'It is fun to learn English.',
        exJa: '英語を学ぶことは楽しいです。（It ＝ to learn English）',
        q: '「私はそれの使い方がわかります」I know (  ) to use it.',
        opts: ['how', 'what'],
        ans: 0,
        okFb: '⭕ 正解！「〜のやり方・方法」は how to ＋ 原形 を使います。',
        ngFb: '❌ what to は「何を〜すべきか」！やり方・方法は how to を使います。'
      },
      k3_4: {
        svg: `<svg viewBox="0 0 360 96" xmlns="http://www.w3.org/2000/svg">
          <rect x="12" y="26" width="88" height="44" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="56" y="45" text-anchor="middle" font-size="12" font-weight="900" fill="#b45309">前の名詞</text>
          <text x="56" y="61" text-anchor="middle" font-size="10" font-weight="700" fill="#78350f">人 / モノ</text>
          <path d="M 134 48 L 106 48" stroke="#0284c7" stroke-width="3"/>
          <rect x="136" y="14" width="212" height="68" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="242" y="39" text-anchor="middle" font-size="12.5" font-weight="900" fill="#0369a1">who(人) / which(モノ) / that</text>
          <text x="242" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#0c4a6e">◀ うしろから前の名詞をくわしく説明！</text>
        </svg>`,
        exEn: 'The girl who is singing is my sister.',
        exJa: '歌っている少女は私の姉です。（前の「人」→ who）',
        q: '「これは私が昨日買った本です」This is the book (  ) I bought yesterday.',
        opts: ['which', 'who'],
        ans: 0,
        okFb: '⭕ 正解！前の名詞 the book は「モノ」なので which（または that）を使います。',
        ngFb: '❌ who は前の名詞が「人」のとき専用！本（モノ）には which / that を使います。'
      },
      k3_5: {
        svg: `<svg viewBox="0 0 360 94" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="16" width="142" height="62" rx="10" fill="#f1f5f9" stroke="#94a3b8"/>
          <text x="81" y="40" text-anchor="middle" font-size="11.5" font-weight="800" fill="#475569">ふつうの質問</text>
          <text x="81" y="60" text-anchor="middle" font-size="12" font-weight="900" fill="#0f172a">Where is he?</text>
          <text x="170" y="52" text-anchor="middle" font-size="16" font-weight="900" fill="#16a34a">→</text>
          <rect x="186" y="16" width="164" height="62" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="268" y="39" text-anchor="middle" font-size="11.5" font-weight="900" fill="#15803d">文の中に入ると【主語＋動詞】</text>
          <text x="268" y="60" text-anchor="middle" font-size="12.5" font-weight="900" fill="#14532d">I know where he is.</text>
        </svg>`,
        exEn: 'Do you know where he lives?',
        exJa: '彼がどこに住んでいるか知っていますか？（where ＋ 主語 ＋ 動詞）',
        q: '「私は彼が誰か知っています」I know (  ).',
        opts: ['who he is', 'who is he'],
        ans: 0,
        okFb: '⭕ 正解！文の中に入る間接疑問文は「疑問詞＋主語＋動詞（who he is）」の順です。',
        ngFb: '❌ who is he は単独の質問の語順！文の中では「疑問詞＋主語＋動詞（who he is）」に戻します。'
      }
    };

    const FL_FLASH_ITEMS = [
      { id: 'fl_1', scene: '日常の反射', ja: 'それ、いいね！', en: 'That sounds great!', link: 'That sounds → ダッ・サウンズ（tを弱く）' },
      { id: 'fl_2', scene: '質問返し', ja: 'あなたはどう思う？', en: 'What do you think?', link: 'What do you → ワドゥユ（1語のように連結）' },
      { id: 'fl_3', scene: 'お願い', ja: 'もう一度言ってもらえますか？', en: 'Could you say that again?', link: 'Could you → クッジュ / that again → ザ・ダゲン' },
      { id: 'fl_4', scene: 'やりたいこと', ja: '日本食を食べてみたいな。', en: 'I want to try Japanese food.', link: 'want to → ワナ（ネイティブ定番リダクション）' },
      { id: 'fl_5', scene: '予定を伝える', ja: '週末は映画を見に行く予定だよ。', en: 'I am going to watch a movie this weekend.', link: 'going to → ガナ / watch a → ウォッチャ' },
      { id: 'fl_6', scene: '経験（現在完了）', ja: '京都には2回行ったことがあるよ。', en: 'I have been to Kyoto twice.', link: 'I have → アイヴ（短縮すると一気にネイティブ感）' },
      { id: 'fl_7', scene: '共感・相槌', ja: '本当？もっと教えて！', en: 'Really? Tell me more!', link: 'Tell me → テルミ（リズミカルに）' },
      { id: 'fl_8', scene: '言い換え', ja: 'なんて言うんだっけ…えっとね、', en: 'How do you say it? Let me see...', link: 'How do you → ハウドゥユ / Let me → レッミ' },
      { id: 'fl_9', scene: 'お礼', ja: '手伝ってくれて本当にありがとう！', en: 'Thank you so much for helping me!', link: 'Thank you → サンキュ / for helping → フォ・ヘルピン' },
      { id: 'fl_10', scene: '理由を添える', ja: '楽しいから英語が好きなんだ。', en: 'I like English because it is fun.', link: 'because it is → ビコーズィ・ティズ' }
    ];

    const FL_SHADOW_ITEMS = [
      { id: 'sh_1', title: '音の連結①：Check it out!', en: 'Check it out! This app is really cool.', ja: '見てみて！このアプリすごくいいよ。', link: 'Check it out → 「チェ・キ・ラウト」と1息でつなげる！' },
      { id: 'sh_2', title: '音の連結②：Did you ...?', en: 'Did you eat lunch yet?', ja: 'もうお昼ごはん食べた？', link: 'Did you → 「ディジュ」/ eat lunch → tは止め音' },
      { id: 'sh_3', title: '音の短縮③：wanna / gonna', en: 'I want to visit London because I am going to study abroad.', ja: '留学する予定だからロンドンに行きたいんだ。', link: 'want to → 「ワナ」、going to → 「ガナ」のスピード感で！' },
      { id: 'sh_4', title: '音の連結④：Not at all!', en: 'Not at all! I am always happy to help you.', ja: 'どういたしまして！いつでも喜んで手伝うよ。', link: 'Not at all → 「ノ・ラ・トール」（tがラ行に変化）' },
      { id: 'sh_5', title: '音の連結⑤：What kind of...?', en: 'What kind of music do you usually listen to?', ja: 'ふだんどんな音楽を聴くの？', link: 'kind of → 「カインダ」/ do you → 「ドゥユ」' },
      { id: 'sh_6', title: '音の連結⑥：It takes about...', en: 'It takes about twenty minutes by train.', ja: '電車でだいたい20分かかるよ。', link: 'takes about → 「テイク・サバウト」' }
    ];

    const FL_CONV_ITEMS = [
      {
        id: 'cv_1',
        skill: '単語を忘れたときの言い換え（パラフレーズ）',
        partner: 'What is "ramen"? I have never tried it!',
        partnerJa: '相手：「ラーメンって何？食べたことないんだ！」',
        hint: '「日本の人気のある麺料理だよ。スープがとてもおいしいよ」と簡単な英語で説明しよう！',
        model: 'It is a popular Japanese noodle dish. The soup is really delicious!',
        followup: 'Have you ever tried sushi?'
      },
      {
        id: 'cv_2',
        skill: '相槌＋質問返しで会話を止めない',
        partner: 'I played soccer with my friends yesterday. It was so fun!',
        partnerJa: '相手：「昨日友達とサッカーしたんだ。すごく楽しかったよ！」',
        hint: '「いいね！（相槌）＋どのくらいサッカーをしてるの？（質問返し）」で返そう！',
        model: 'That sounds awesome! How long have you played soccer?',
        followup: 'Do you play any other sports?'
      },
      {
        id: 'cv_3',
        skill: '意見＋理由を15秒で伝える',
        partner: 'Do you prefer studying at home or at a library?',
        partnerJa: '相手：「家で勉強するのと図書館、どっちが好き？」',
        hint: '結論（I prefer ...）→ 理由（because ...）の型で即答しよう！',
        model: 'I prefer studying at a library because it is quiet and I can focus well.',
        followup: 'How about you? Where do you usually study?'
      },
      {
        id: 'cv_4',
        skill: '聞き取れなかったときの自然な聞き返し',
        partner: 'We are going to have a barbecue by the river next Saturday.',
        partnerJa: '相手：「次の土曜に川沿いでバーベキューするんだよ。」（早口で聞き取れなかった想定）',
        hint: '黙り込まずに「ごめん、もう少しゆっくり言ってもらえる？」と笑顔で聞き返そう！',
        model: 'Sorry, could you say that a little more slowly?',
        followup: 'Thank you! That sounds like a lot of fun!'
      }
    ];

    const P5_ROLEPLAY_SCENARIOS = [
      {
        title: '☕ 海外のカフェで注文＆雑談',
        turns: [
          {
            ai: 'Hi there! Welcome to Sunny Cafe. What can I get for you today?',
            aiJa: '店員：「こんにちは！サニーカフェへようこそ。今日は何になさいますか？」',
            opts: [
              { en: 'Hi! Can I have an iced coffee, please?', ja: 'アイスコーヒーを1つお願いします！' },
              { en: 'Hello! I would like a hot green tea, please.', ja: '温かい緑茶をいただきたいです。' }
            ]
          },
          {
            ai: 'Sure! For here or to go? Also, is this your first time visiting here?',
            aiJa: '店員：「かしこまりました！店内ですか、お持ち帰りですか？ここに来るのは初めてですか？」',
            opts: [
              { en: 'For here, please. Yes, it is my first time! This place looks cozy.', ja: '店内で。はい、初めてです！居心地がよさそうですね。' },
              { en: 'To go, please. Yes, my friend told me your coffee is amazing!', ja: '持ち帰りで。友達がおいしいって教えてくれたんです！' }
            ]
          },
          {
            ai: 'Aw, thank you! Where are you from? Are you enjoying your trip?',
            aiJa: '店員：「ありがとう！どちらから来たんですか？旅行は楽しんでいますか？」',
            opts: [
              { en: 'I am from Japan! Yes, I have visited many cool places already.', ja: '日本からです！はい、もう素敵な場所をたくさん回りました。' },
              { en: 'I am from Tokyo. Everyone here is so kind, so I love it!', ja: '東京からです。ここの人はみんな親切で大好きになりました！' }
            ]
          }
        ],
        closing: 'That is wonderful! Have a fantastic day and come back anytime!'
      },
      {
        title: '🏡 ホームステイ先での初対面トーク',
        turns: [
          {
            ai: 'Welcome to our home! How was your flight? Are you tired?',
            aiJa: 'ホスト：「ようこそ！フライトはどうだった？疲れてない？」',
            opts: [
              { en: 'Thank you for having me! It was a bit long, but I am very excited!', ja: '招いてくれてありがとう！少し長かったけどワクワクしています！' },
              { en: 'Nice to meet you! I slept well on the plane, so I feel great.', ja: 'はじめまして！飛行機でよく寝たので元気です。' }
            ]
          },
          {
            ai: 'Glad to hear that! By the way, what do you like to do in your free time?',
            aiJa: 'ホスト：「よかった！ところで、普段の休みの日は何をするのが好き？」',
            opts: [
              { en: 'I love listening to music and playing sports with my friends. How about you?', ja: '音楽を聴いたり友達とスポーツするのが好きです。あなたは？' },
              { en: 'I enjoy watching movies and drawing pictures. What kind of hobbies do you have?', ja: '映画を見たり絵を描くのが好きです。どんな趣味がありますか？' }
            ]
          },
          {
            ai: 'We love cooking together on weekends! Is there any food you want to try here?',
            aiJa: 'ホスト：「週末はみんなで料理するのが好きなんだ！ここで食べてみたい料理はある？」',
            opts: [
              { en: 'I want to try homemade pancakes! I can also cook Japanese curry for you.', ja: '手作りパンケーキを食べてみたいです！日本のカレーも作れますよ。' },
              { en: 'Anything you recommend! I have never tried local pies before.', ja: 'おすすめなら何でも！地元のパイはまだ食べたことがないんです。' }
            ]
          }
        ],
        closing: 'Awesome! Let us cook together this weekend. Make yourself at home!'
      }
    ];

    const P5_ADV_DRILLS = [
      { level: '準2級 (B1)', q: '「環境を守るために、プラスチックを減らすべきだ」', en: 'We should reduce plastic to protect the environment.', tip: 'reduce（減らす）/ protect the environment（環境を守る）は準2級〜2級の超頻出！' },
      { level: '2級 (B1+/B2)', q: '「オンライン授業には多くの利点がある一方で、課題もある」', en: 'While online classes have many advantages, there are also some challenges.', tip: 'While A, B（Aである一方でB）は英検2級・準1級ライティングの最強の型！' },
      { level: '準1級 (B2)', q: '「AI技術は私たちの働き方を劇的に変えつつある」', en: 'AI technology is dramatically transforming the way we work.', tip: 'transform the way we ...（私たちの〜の仕方を一変させる）はネイティブ定番表現！' },
      { level: '1級 (C1)', q: '「長期的な視点に立てば、教育への投資は最も確実なリターンをもたらす」', en: 'In the long run, investing in education yields the most reliable returns.', tip: 'In the long run（長期的に見れば）/ yield returns（成果をもたらす）はC1・ビジネス英語の鉄板！' }
    ];

    const P7_EXTRA_ROLEPLAYS = [
      {
        title: '🏫 海外からの転校生に学校案内＆部活トーク',
        turns: [
          {
            ai: 'Hi! I just moved here from Canada. Could you show me around the school?',
            aiJa: '転校生：「こんにちは！カナダから引っ越してきたんだ。学校を案内してくれる？」',
            opts: [
              { en: 'Of course! Welcome to our school. Let us go to the library first.', ja: 'もちろん！ようこそ。まず図書館へ行こう。' },
              { en: 'Sure! I am happy to help. What do you want to see first?', ja: 'いいよ！喜んで案内するね。最初にどこが見たい？' }
            ]
          },
          {
            ai: 'Thanks! Do students join club activities after school here?',
            aiJa: '転校生：「ありがとう！ここでは放課後に部活に入るの？」',
            opts: [
              { en: 'Yes! I am in the tennis club. We practice almost every day.', ja: 'うん！私はテニス部だよ。ほとんど毎日練習してるんだ。' },
              { en: 'Yes, many students do! You can try any club you like.', ja: 'うん、たくさん入ってるよ！好きな部活を見学できるよ。' }
            ]
          },
          {
            ai: 'That sounds awesome! What is your favorite subject at school?',
            aiJa: '転校生：「それ最高だね！学校で一番好きな教科は何？」',
            opts: [
              { en: 'I like English best because I want to talk with people around the world!', ja: '世界中の人と話したいから、英語が一番好きだよ！' },
              { en: 'I enjoy P.E. and music. How about you?', ja: '体育と音楽が好きだな。あなたは？' }
            ]
          }
        ],
        closing: 'I am so glad I met you! Let us have lunch together tomorrow!'
      },
      {
        title: '🛍️ おみやげ屋さんでショッピング会話',
        turns: [
          {
            ai: 'Hello! Are you looking for something special today?',
            aiJa: '店員：「いらっしゃいませ！今日は何か特別なものをお探しですか？」',
            opts: [
              { en: 'Yes, I am looking for a gift for my friend. Do you have any keychains?', ja: 'はい、友達へのプレゼントを探しています。キーホルダーはありますか？' },
              { en: 'Hi! I want to buy some local snacks for my family.', ja: 'こんにちは！家族に地元のお菓子を買いたいんです。' }
            ]
          },
          {
            ai: 'Yes, right over here! These are our most popular items.',
            aiJa: '店員：「はい、こちらです！これらが一番人気の商品ですよ。」',
            opts: [
              { en: 'Oh, this one is so cute! How much is it?', ja: 'わあ、これすごくかわいい！いくらですか？' },
              { en: 'They look great! Can I take two of these?', ja: '素敵ですね！これを2ついただけますか？' }
            ]
          },
          {
            ai: 'It is five dollars each. Would you like a bag for them?',
            aiJa: '店員：「1つ5ドルです。袋はおつけしますか？」',
            opts: [
              { en: 'No, thank you. I have my own bag. Here you are!', ja: 'いいえ、大丈夫です。マイバッグがあります。はい、どうぞ！' },
              { en: 'Yes, please! Thank you very much.', ja: 'はい、お願いします！ありがとうございます。' }
            ]
          }
        ],
        closing: 'Thank you for shopping with us! Have a lovely day!'
      }
    ];

    const P9_DIAG_QS = [
      {
        grade: '5',
        label: 'Q1（英検5級チェック）',
        q: '「彼女は毎日テニスをします」She (  ) tennis every day.',
        opts: ['plays', 'play', 'is play', 'playing'],
        ans: 0
      },
      {
        grade: '4',
        label: 'Q2（英検4級チェック）',
        q: '「私は昨日、公園へ行きました」I (  ) to the park yesterday.',
        opts: ['went', 'go', 'have gone', 'was go'],
        ans: 0
      },
      {
        grade: '3',
        label: 'Q3（英検3級チェック）',
        q: '「私は2回、京都へ行ったことがあります」I (  ) to Kyoto twice.',
        opts: ['have been', 'have gone', 'went', 'am going'],
        ans: 0
      }
    ];

    const P10_EXTRA_VISUALS = {
      k5_4: {
        svg: `<svg viewBox="0 0 360 96" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="10" width="80" height="34" rx="8" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/>
          <text x="48" y="31" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0369a1">What(何)</text>
          <rect x="96" y="10" width="80" height="34" rx="8" fill="#dcfce7" stroke="#16a34a" stroke-width="1.5"/>
          <text x="136" y="31" text-anchor="middle" font-size="11.5" font-weight="900" fill="#15803d">Who(だれ)</text>
          <rect x="184" y="10" width="80" height="34" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
          <text x="224" y="31" text-anchor="middle" font-size="11.5" font-weight="900" fill="#b45309">Where(どこ)</text>
          <rect x="272" y="10" width="80" height="34" rx="8" fill="#fce7f3" stroke="#db2777" stroke-width="1.5"/>
          <text x="312" y="31" text-anchor="middle" font-size="11.5" font-weight="900" fill="#be185d">When(いつ)</text>
          <rect x="16" y="54" width="328" height="32" rx="10" fill="#0f172a"/>
          <text x="180" y="74" text-anchor="middle" font-size="12" font-weight="900" fill="#ffffff">鉄則：【5W1H】は文のいちばん先頭！Yes/Noで答えない！</text>
        </svg>`,
        exEn: 'Where do you live? — I live in Tokyo.',
        exJa: 'どこに住んでいますか？ — 東京に住んでいます。',
        q: '「あなたの誕生日はいつですか？」(  ) is your birthday?',
        opts: ['When', 'Where'],
        ans: 0,
        okFb: '⭕ 正解！日付や「いつ」を聞くときは When を使います。',
        ngFb: '❌ Where は「どこ（場所）」！日付や「いつ」を聞くときは When です。'
      },
      k5_6: {
        svg: `<svg viewBox="0 0 360 96" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="12" width="106" height="72" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="63" y="36" text-anchor="middle" font-size="13" font-weight="900" fill="#0369a1">at（点）</text>
          <text x="63" y="56" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0c4a6e">at 7:00 / at home</text>
          <text x="63" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="#0c4a6e">ピンポイント！</text>
          <rect x="127" y="12" width="106" height="72" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="180" y="36" text-anchor="middle" font-size="13" font-weight="900" fill="#15803d">on（面・日）</text>
          <text x="180" y="56" text-anchor="middle" font-size="10.5" font-weight="700" fill="#14532d">on Sunday / on desk</text>
          <text x="180" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">曜日・接触！</text>
          <rect x="244" y="12" width="106" height="72" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="297" y="36" text-anchor="middle" font-size="13" font-weight="900" fill="#b45309">in（箱の中）</text>
          <text x="297" y="56" text-anchor="middle" font-size="10.5" font-weight="700" fill="#78350f">in Japan / in May</text>
          <text x="297" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="#78350f">国・月・広い空間！</text>
        </svg>`,
        exEn: 'I get up at seven on Sunday.',
        exJa: '私は日曜日の7時に起きます。（時刻＝at / 曜日＝on）',
        q: '「私は日曜日にテニスをします」I play tennis (  ) Sunday.',
        opts: ['on', 'in'],
        ans: 0,
        okFb: '⭕ 正解！曜日や特定の日付には on を使います。',
        ngFb: '❌ in は月や季節（in May / in summer）！曜日には on を使います。'
      },
      k5_7: {
        svg: `<svg viewBox="0 0 360 94" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="164" height="66" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="92" y="38" text-anchor="middle" font-size="12.5" font-weight="900" fill="#0369a1">複数形のルール</text>
          <text x="92" y="58" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0c4a6e">book→books / box→boxes</text>
          <text x="92" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="#0c4a6e">child→children（不規則）</text>
          <rect x="186" y="14" width="164" height="66" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="268" y="38" text-anchor="middle" font-size="12.5" font-weight="900" fill="#b45309">代名詞の3変身</text>
          <text x="268" y="58" text-anchor="middle" font-size="10.5" font-weight="700" fill="#78350f">I - my - me（〜は/の/を）</text>
          <text x="268" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="#78350f">she - her - her</text>
        </svg>`,
        exEn: 'I know him very well.',
        exJa: '私は彼のことをよく知っています。（動詞のうしろは him！）',
        q: '「私は彼女が好きです」I like (  ).',
        opts: ['her', 'she'],
        ans: 0,
        okFb: '⭕ 正解！動詞（like）のうしろ「〜を」には目的格の her を使います。',
        ngFb: '❌ she は主語「彼女は」専用！動詞のうしろは her を使います。'
      },
      k5_8: {
        svg: `<svg viewBox="0 0 360 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="340" height="64" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="180" y="38" text-anchor="middle" font-size="13" font-weight="900" fill="#15803d">英検5級 頻出会話の鉄板ペア</text>
          <text x="180" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">How are you? → I'm fine! ｜ Thank you → You're welcome!</text>
        </svg>`,
        exEn: 'Here you are. — Thank you very much!',
        exJa: 'はい、どうぞ。 — どうもありがとう！',
        q: '「はい、どうぞ」と物を渡すときの決まり文句は？',
        opts: ['Here you are.', 'How are you?'],
        ans: 0,
        okFb: '⭕ 正解！物を渡すときは Here you are. が英検5級の超定番です。',
        ngFb: '❌ How are you? は「お元気ですか？」！渡すときは Here you are. です。'
      },
      k4_4: {
        svg: `<svg viewBox="0 0 360 96" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="12" width="106" height="72" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="63" y="38" text-anchor="middle" font-size="13" font-weight="900" fill="#0369a1">when</text>
          <text x="63" y="60" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0c4a6e">「〜するとき」</text>
          <rect x="127" y="12" width="106" height="72" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="180" y="38" text-anchor="middle" font-size="13" font-weight="900" fill="#15803d">if</text>
          <text x="180" y="60" text-anchor="middle" font-size="10.5" font-weight="700" fill="#14532d">「もし〜なら」</text>
          <rect x="244" y="12" width="106" height="72" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="297" y="38" text-anchor="middle" font-size="13" font-weight="900" fill="#b45309">because</text>
          <text x="297" y="60" text-anchor="middle" font-size="10.5" font-weight="700" fill="#78350f">「〜なので」</text>
        </svg>`,
        exEn: 'If it is sunny tomorrow, we will go hiking.',
        exJa: 'もし明日晴れなら、ハイキングへ行きます。（ifの中は現在形！）',
        q: '「もし明日雨なら、家にいます」If it (  ) tomorrow, I will stay home.',
        opts: ['rains', 'will rain'],
        ans: 0,
        okFb: '⭕ 正解！if や when の中では、未来のことでも現在形（rains）にするのが英検超頻出ルールです！',
        ngFb: '❌ if の中では will を使わないのが英語の鉄則！現在形（rains）を使います。'
      },
      k4_6: {
        svg: `<svg viewBox="0 0 360 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="340" height="64" rx="12" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="180" y="37" text-anchor="middle" font-size="13" font-weight="900" fill="#0369a1">英検4級 案内文・メール読解の3ポイント</text>
          <text x="180" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#0c4a6e">① 日時(Date/Time) ② 場所(Place) ③ 注意事項(Note/Free)</text>
        </svg>`,
        exEn: 'Please bring your own lunch. Drinks are free.',
        exJa: 'お弁当を持参してください。飲み物は無料です。',
        q: '案内文の "free" が「無料」を表すのはどっち？',
        opts: ['Drinks are free.', 'Are you free tomorrow?'],
        ans: 0,
        okFb: '⭕ 正解！物や料金に対して free を使うと「無料」、人に対して使うと「ひま（空いている）」になります。',
        ngFb: '❌ Are you free? は「明日ひま？」。飲み物などが free のとき「無料」という意味です！'
      },
      k4_7: {
        svg: `<svg viewBox="0 0 360 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="340" height="64" rx="12" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="180" y="37" text-anchor="middle" font-size="13" font-weight="900" fill="#b45309">ひっかけ注意！不規則動詞＆多義語</text>
          <text x="180" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#78350f">buy→bought / bring→brought ｜ take(取る・時間がかかる・乗る)</text>
        </svg>`,
        exEn: 'It takes ten minutes to walk to the station.',
        exJa: '駅まで歩いて10分かかります。（It takes 時間 to 〜）',
        q: '「私は昨日新しいカバンを買った」I (  ) a new bag yesterday.',
        opts: ['bought', 'buyed'],
        ans: 0,
        okFb: '⭕ 正解！buy は不規則動詞なので、過去形は bought になります。',
        ngFb: '❌ buy に ed はつきません！buy → bought を音で覚えよう。'
      },
      k4_8: {
        svg: `<svg viewBox="0 0 360 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="340" height="64" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="180" y="37" text-anchor="middle" font-size="13" font-weight="900" fill="#15803d">4級長文 満点のコツ：質問を先に読む！</text>
          <text x="180" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#14532d">質問のキーワード（人名・数字・場所）を本文からスキャン！</text>
        </svg>`,
        exEn: 'The museum is open from nine to five.',
        exJa: 'その博物館は9時から5時まで開いています。（from A to B）',
        q: '「AからBまで」を表す定番セットは？',
        opts: ['from A to B', 'to A from B'],
        ans: 0,
        okFb: '⭕ 正解！from（出発点）→ to（到着点）の語順です。',
        ngFb: '❌ 順番が逆！from（〜から）が先、to（〜まで）が後ろです。'
      },
      k3_6: {
        svg: `<svg viewBox="0 0 360 96" xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="12" width="108" height="72" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
          <text x="62" y="38" text-anchor="middle" font-size="12" font-weight="900" fill="#0369a1">① 結論</text>
          <text x="62" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#0c4a6e">I think ... .</text>
          <text x="62" y="72" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0c4a6e">I have two reasons.</text>
          <rect x="126" y="12" width="108" height="72" rx="10" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
          <text x="180" y="38" text-anchor="middle" font-size="12" font-weight="900" fill="#15803d">② 理由1</text>
          <text x="180" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">First, it is ...</text>
          <text x="180" y="72" text-anchor="middle" font-size="9.5" font-weight="700" fill="#14532d">because ... .</text>
          <rect x="244" y="12" width="108" height="72" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
          <text x="298" y="38" text-anchor="middle" font-size="12" font-weight="900" fill="#b45309">③ 理由2</text>
          <text x="298" y="58" text-anchor="middle" font-size="10" font-weight="700" fill="#78350f">Second, I can ...</text>
          <text x="298" y="72" text-anchor="middle" font-size="9.5" font-weight="700" fill="#78350f">合計25〜35語で満点!</text>
        </svg>`,
        exEn: 'I like summer best. I have two reasons. First, I can swim in the sea.',
        exJa: '私は夏が一番好きです。理由は2つあります。まず、海で泳げるからです。',
        q: '英検3級ライティングで理由を2つ並べるときの最強のつなぎ言葉は？',
        opts: ['First, ... / Second, ...', 'One, ... / Two, ...'],
        ans: 0,
        okFb: '⭕ 正解！First / Second を使うだけで構成点がグッと安定します！',
        ngFb: '❌ One / Two ではなく、順番を表す First, ... / Second, ... を使うのが満点の型です。'
      },
      k3_7: {
        svg: `<svg viewBox="0 0 360 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="340" height="64" rx="12" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2"/>
          <text x="180" y="37" text-anchor="middle" font-size="13" font-weight="900" fill="#5b21b6">3級のカギ：つなぎ言葉（接続表現）</text>
          <text x="180" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#4c1d95">However(しかし) / For example(たとえば) / Therefore(だから)</text>
        </svg>`,
        exEn: 'It rained hard. However, we enjoyed the trip.',
        exJa: '強い雨が降りました。しかし、私たちは旅行を楽しみました。',
        q: '「たとえば」を表す3級超頻出フレーズは？',
        opts: ['For example', 'However'],
        ans: 0,
        okFb: '⭕ 正解！For example は長文にも英作文にも大活躍します。',
        ngFb: '❌ However は「しかし（逆接）」！具体例を出すときは For example です。'
      },
      k3_8: {
        svg: `<svg viewBox="0 0 360 92" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="14" width="340" height="64" rx="12" fill="#ecfeff" stroke="#0891b2" stroke-width="2"/>
          <text x="180" y="37" text-anchor="middle" font-size="13" font-weight="900" fill="#0e7490">3級長文（科学・環境・社会）の読み方</text>
          <text x="180" y="60" text-anchor="middle" font-size="11" font-weight="800" fill="#155e75">「✂️ スラッシュ区切り」で英語の語順のまま前から意味をつかもう！</text>
        </svg>`,
        exEn: 'Many people are trying to protect the environment.',
        exJa: '多くの人々が環境を守ろうとしています。',
        q: '「環境を守る」を英語で言うと？',
        opts: ['protect the environment', 'break the environment'],
        ans: 0,
        okFb: '⭕ 正解！protect（守る）＋ environment（環境）は3級長文の超頻出ペアです。',
        ngFb: '❌ break は「壊す」！「守る」は protect です。'
      }
    };

      const p11Flash = [
        { id: 'fl_21', scene: '同意する', ja: '私もそう思うよ！', en: 'I think so, too!', link: 'think so → シンク・ソウ（リズムよく）' },
        { id: 'fl_22', scene: 'わからない', ja: 'うーん、わからないな。', en: 'I have no idea.', link: 'have no → ハヴ・ノウ（I don\'t knowより自然！）' },
        { id: 'fl_23', scene: '体調気遣い', ja: '大丈夫？どうしたの？', en: 'Are you okay? What happened?', link: 'What happened → ワッ・ハプンド' },
        { id: 'fl_24', scene: '天気の雑談', ja: '今日はすごく寒いね！', en: 'It is freezing today!', link: 'It is → イッツ（短縮で0.5秒即答）' },
        { id: 'fl_25', scene: '許可をもらう', ja: 'ここに座ってもいいですか？', en: 'May I sit here?', link: 'May I → メイ・アイ / sit here → スィッ・ヒア' },
        { id: 'fl_26', scene: '手伝いの申し出', ja: '何か手伝おうか？', en: 'Can I help you with that?', link: 'Can I → キャナイ（ネイティブ鉄板連結！）' },
        { id: 'fl_27', scene: '驚き・リアクション', ja: 'うそでしょ！すごいね！', en: 'No way! That is amazing!', link: 'That is → ザッツ・アメイジング' },
        { id: 'fl_28', scene: '時間確認', ja: '今何時ですか？', en: 'What time is it now?', link: 'time is it → タイ・ミズィット' },
        { id: 'fl_29', scene: '好みの質問', ja: 'どんな食べ物が好き？', en: 'What kind of food do you like?', link: 'kind of → カインダ / do you → ドゥユ' },
        { id: 'fl_30', scene: '過去形・感想', ja: '映画すごく面白かったよ！', en: 'The movie was so exciting!', link: 'was so → ワズ・ソウ' },
        { id: 'fl_31', scene: '楽しみ！', ja: '会えるのを楽しみにしているよ！', en: 'I am looking forward to seeing you!', link: 'forward to → フォワードゥ（tを軽く）' },
        { id: 'fl_32', scene: 'お願い', ja: 'ちょっと待っててね！', en: 'Wait a second, please!', link: 'Wait a → ウェイ・ダ（tがラ行に変化）' },
        { id: 'fl_33', scene: '感想を聞く', ja: '日本の生活はどう？', en: 'How do you like living in Japan?', link: 'How do you → ハウドゥユ / living in → リヴィンギン' },
        { id: 'fl_34', scene: '提案する', ja: '少し休憩しようよ。', en: 'Let us take a short break.', link: 'Let\'s take a → レッツ・テイカ' },
        { id: 'fl_35', scene: '現在完了・完了', ja: '宿題はもう終わらせたよ！', en: 'I have already finished my homework.', link: 'I have → アイヴ・オールレディ' },
        { id: 'fl_36', scene: '予定を聞く', ja: '今度の週末は何する予定？', en: 'What are you going to do this weekend?', link: 'What are you → ワラユ / going to → ガナ' },
        { id: 'fl_37', scene: '別れの挨拶', ja: '気をつけて帰ってね！またね！', en: 'Take care! See you soon!', link: 'Take care → テイ・ケア（kを重ねる）' },
        { id: 'fl_38', scene: 'お祝い', ja: '合格おめでとう！', en: 'Congratulations on passing the test!', link: 'on passing → オン・パッスィン' },
        { id: 'fl_39', scene: '趣味を語る', ja: '放課後はよく音楽を聴くんだ。', en: 'I often listen to music after school.', link: 'listen to → リスントゥ（tは発音しない）' },
        { id: 'fl_40', scene: '間接疑問（3級）', ja: '彼がどこに住んでいるか知ってる？', en: 'Do you know where he lives?', link: 'Do you → ドゥユ / where he → ウェア・ヒー' }
      ];

      const p11Shadow = [
        { id: 'sh_7', title: '音の連結⑦：Pick it up', en: 'Could you pick it up for me, please?', ja: 'それを拾ってもらえますか？', link: 'pick it up → 「ピ・キ・ラップ」と1語でつなげる！' },
        { id: 'sh_8', title: '音の短縮⑧：a lot of', en: 'I have a lot of homework to finish tonight.', ja: '今夜終わらせないといけない宿題がたくさんあるんだ。', link: 'a lot of → 「ア・ラ・ラヴ」の軽いリズムで！' },
        { id: 'sh_9', title: '音の脱落⑨：Let me know', en: 'Let me know if you need any help.', ja: '何か助けが必要なら教えてね。', link: 'Let me → 「レッミ」/ if you → 「イフュ」' },
        { id: 'sh_10', title: '音の連結⑩：What are you doing?', en: 'What are you doing after school today?', ja: '今日、放課後は何をするの？', link: 'What are you → 「ワラユ」と一気に発音！' },
        { id: 'sh_11', title: '音の連結⑪：Tell him / Tell her', en: 'Please tell him that I called earlier.', ja: 'さっき電話したよって彼に伝えてね。', link: 'tell him → 「テリム」（hの音が落ちる！）' },
        { id: 'sh_12', title: '音の連結⑫：I have never...', en: 'I have never seen such a beautiful sunset before.', ja: 'こんなに美しい夕日は今まで見たことがないよ。', link: 'I have → 「アイヴ」/ such a → 「サッチャ」' },
        { id: 'sh_13', title: '音の短縮⑬：got to (gotta)', en: 'Sorry, I have got to go now. Talk to you later!', ja: 'ごめん、もう行かなきゃ。また後で話そうね！', link: 'got to → 「ガタ」/ Talk to you → 「トクトゥユ」' },
        { id: 'sh_14', title: '音の連結⑭：Don\'t you...?', en: 'Don\'t you think this song is really catchy?', ja: 'この曲すごく頭に残ると思わない？', link: 'Don\'t you → 「ドンチュ」（t+yがチュに変化！）' },
        { id: 'sh_15', title: '音の連結⑮：As soon as', en: 'I will call you as soon as I arrive at the station.', ja: '駅に着いたらすぐ電話するね。', link: 'as soon as → 「アズ・スーナズ」' }
      ];

      const p11Conv = [
        {
          id: 'cv_5',
          skill: '日本文化を簡単な英語で言い換え（パラフレーズ）',
          partner: 'What is "kotatsu"? I saw it in a Japanese anime!',
          partnerJa: '相手：「こたつって何？日本のアニメで見たんだ！」',
          hint: '「下にヒーターがついた低いテーブルで、毛布をかぶせて足を温めるんだよ」と中学英語で説明しよう！',
          model: 'It is a low table with a heater under it. We put a blanket on it to keep our legs warm in winter.',
          followup: 'Would you like to try it if you visit Japan?'
        },
        {
          id: 'cv_6',
          skill: '誘いをやんわり断って別の提案をする',
          partner: 'Hey, do you want to go to the movies this Saturday?',
          partnerJa: '相手：「ねえ、今週の土曜に映画を見に行かない？」',
          hint: '「行きたいけど部活があるんだ。日曜日ならどう？」と明るく代案を出そう！',
          model: 'I would love to, but I have club practice on Saturday. How about Sunday instead?',
          followup: 'What movie do you want to watch?'
        },
        {
          id: 'cv_7',
          skill: '相手の話題を広げるフォロー質問',
          partner: 'I just started learning Japanese last month, and it is really fun!',
          partnerJa: '相手：「先月日本語の勉強を始めたばかりなんだけど、すごく楽しいよ！」',
          hint: '「すごいね！何がきっかけで始めたの？」と興味を持って質問しよう！',
          model: 'That is awesome! What made you interested in learning Japanese?',
          followup: 'If you have any questions, feel free to ask me anytime!'
        },
        {
          id: 'cv_8',
          skill: '将来の夢を理由つきで語る',
          partner: 'What do you want to be in the future?',
          partnerJa: '相手：「将来は何になりたいの？」',
          hint: '「英語を使って世界中の人と働きたい（または好きな職業）＋理由」で答えよう！',
          model: 'I want to work with people from around the world because I love learning about different cultures.',
          followup: 'How about you? What is your dream?'
        }
      ];

    const P13_PRON_CLINIC = [
      {
        id: 'pr_lr',
        title: '① L と R の区別（light / right）',
        mouth: '👄 L：舌先を上の前歯の裏にピタッとつけて「ル」。R：舌先をどこにもつけず奥に丸めて「ゥル」。',
        pairA: { w: 'light', ja: '光・軽い（L）' },
        pairB: { w: 'right', ja: '右・正しい（R）' },
        sentence: 'Turn right at the green light.'
      },
      {
        id: 'pr_th',
        title: '② TH の音（think / sink）',
        mouth: '👄 TH：舌先を上下の前歯で「ほんの少しだけ」軽くはさんで息を出す！S（ス）と混ぜないのがネイティブの第一歩。',
        pairA: { w: 'think', ja: '考える（TH）' },
        pairB: { w: 'sink', ja: '沈む・流し台（S）' },
        sentence: 'I think this is the third one.'
      },
      {
        id: 'pr_fv',
        title: '③ F / V の音（fan / van / very / berry）',
        mouth: '👄 F・V：上の前歯で下唇を軽くかんで息を出す（Vは声帯を震わせる）。上下の唇を閉じる P・B とは別物！',
        pairA: { w: 'very', ja: 'とても（V）' },
        pairB: { w: 'berry', ja: 'ベリー・果実（B）' },
        sentence: 'This coffee is very good for five dollars.'
      },
      {
        id: 'pr_ssh',
        title: '④ S と SH の区別（see / she）',
        mouth: '👄 S：口を横に引いて鋭く「ス」。SH：唇を少し前に突き出して柔らかく「シュ」（she / seat vs sheet に注意！）。',
        pairA: { w: 'seat', ja: '座席（S）' },
        pairB: { w: 'sheet', ja: 'シーツ・紙（SH）' },
        sentence: 'She can see the sea from her seat.'
      },
      {
        id: 'pr_rhythm',
        title: '⑤ 強弱リズム（カタカナ英語を卒業！）',
        mouth: '👄 英語は「強く長く読む音節」と「弱く短く流す音節」の波で伝わる！大文字の部分だけ強くハッキリ読もう。',
        pairA: { w: 'to-MOR-row', ja: 'ト・モー・ロウ（真ん中を強く！）' },
        pairB: { w: 'in-TER-est-ing', ja: 'イン・タ・レスティング' },
        sentence: 'I am going to visit an interesting museum tomorrow.'
      }
    ];

    const P14_EXTRA_ROLEPLAYS = [
      {
        title: '🏥 体調が悪いときに保健室・病院で伝える',
        turns: [
          {
            ai: 'Hello, you do not look well. What is the matter?',
            aiJa: '先生：「こんにちは、顔色がよくないね。どうしたの？」',
            opts: [
              { en: 'I have a bad headache and I feel a little tired.', ja: 'ひどい頭痛がして、少しだるいんです。' },
              { en: 'My stomach hurts since this morning.', ja: '今朝からお腹が痛いんです。' }
            ]
          },
          {
            ai: 'I see. Do you have a fever? Let me check your temperature.',
            aiJa: '先生：「なるほど。熱はある？体温を測ってみようね。」',
            opts: [
              { en: 'I am not sure, but I feel a bit cold.', ja: 'よくわからないのですが、少し寒気がします。' },
              { en: 'No, I checked at home and I did not have a fever.', ja: 'いいえ、家で測ったときは熱はありませんでした。' }
            ]
          },
          {
            ai: 'Okay, please lie down and rest here for thirty minutes. Drink some water, too.',
            aiJa: '先生：「わかった、ここで30分横になって休んでね。お水も飲んでね。」',
            opts: [
              { en: 'Thank you so much. I will rest for a while.', ja: 'ありがとうございます。少し休みます。' },
              { en: 'Okay, thank you for taking care of me.', ja: 'わかりました、お世話になります。' }
            ]
          }
        ],
        closing: 'Take it easy! Call me if you need anything.'
      },
      {
        title: '✈️ 海外旅行：空港の入国審査＆ホテルチェックイン',
        turns: [
          {
            ai: 'Next, please! May I see your passport? What is the purpose of your visit?',
            aiJa: '審査官：「次の方どうぞ！パスポートを見せてください。滞在の目的は何ですか？」',
            opts: [
              { en: 'Here you are. I am here for sightseeing with my family.', ja: 'はいどうぞ。家族と観光に来ました。' },
              { en: 'Here is my passport. I came here to study English for two weeks.', ja: 'パスポートです。2週間英語を勉強しに来ました。' }
            ]
          },
          {
            ai: 'How long are you going to stay, and where will you stay?',
            aiJa: '審査官：「どのくらい滞在する予定ですか？どこに泊まりますか？」',
            opts: [
              { en: 'I will stay for five days at the Sunshine Hotel.', ja: 'サンシャインホテルに5日間泊まります。' },
              { en: 'I am staying with a host family near the city center for two weeks.', ja: '市の中心部近くのホストファミリー宅に2週間滞在します。' }
            ]
          },
          {
            ai: 'Great! Everything looks good. Enjoy your stay!',
            aiJa: '審査官：「素晴らしい！問題ありません。滞在を楽しんでください！」',
            opts: [
              { en: 'Thank you very much! I am really excited to be here.', ja: 'ありがとうございます！ここに来られてとてもワクワクしています。' },
              { en: 'Thanks a lot! Have a nice day!', ja: 'ありがとうございます！良い一日を！' }
            ]
          }
        ],
        closing: 'Welcome! Have an unforgettable trip!'
      }
    ];

    const P18_DEFAULT_CUES = [
      ['👍','Let us go to the park this Sunday!'],['💭','I think studying online is great.'],['🔄','The train departs from platform nine.'],
      ['🍣','What do you want to try in Japan?'],['🎬','What are your plans for this weekend?'],['⛩️','Have you ever visited Kyoto?'],
      ['😮','I won first prize in the contest!'],['🤔','What do you call that Japanese food?'],['🙏','Here, let me carry that heavy box for you.'],
      ['📚','Why do you study English every day?']
    ];

    const P18_EXTRA_FLASH = [{"id": "fl_41", "grade": "5", "icon": "👋", "cueEn": "Nice to meet you!", "scene": "初対面の反射", "ja": "こちらこそはじめまして！", "en": "Nice to meet you, too!", "link": "meet you → ミーチュ"}, {"id": "fl_42", "grade": "5", "icon": "☕", "cueEn": "Would you like some water?", "scene": "丁寧な承諾", "ja": "はい、お願いします。", "en": "Yes, please. Thank you.", "link": "Yes, please → イェス・プリーズ"}, {"id": "fl_43", "grade": "5", "icon": "🙏", "cueEn": "Thank you for your help!", "scene": "どういたしまして", "ja": "どういたしまして！いつでも言ってね。", "en": "You are welcome anytime!", "link": "You're welcome → ユア・ウェルカム"}, {"id": "fl_44", "grade": "5", "icon": "🕒", "cueEn": "What time do you get up?", "scene": "習慣を即答", "ja": "たいてい7時に起きるよ。", "en": "I usually get up at seven.", "link": "get up at → ゲラッパッ"}, {"id": "fl_45", "grade": "5", "icon": "🍱", "cueEn": "How is your lunch?", "scene": "味の感想", "ja": "すごくおいしいよ！", "en": "It is really delicious!", "link": "It is → イッツ"}, {"id": "fl_46", "grade": "4", "icon": "🎬", "cueEn": "What did you do last weekend?", "scene": "過去の報告", "ja": "友達と映画を観に行ったよ。", "en": "I went to see a movie with my friends.", "link": "went to → ウェントゥ"}, {"id": "fl_47", "grade": "4", "icon": "☔", "cueEn": "Why didn't you play outside?", "scene": "理由を即答", "ja": "雨が降っていたからだよ。", "en": "Because it was raining.", "link": "Because it → ビコーズィッ"}, {"id": "fl_48", "grade": "4", "icon": "🛍️", "cueEn": "How much is this bag?", "scene": "買い物即答", "ja": "20ドルだよ。すごく安いね！", "en": "It is twenty dollars. That is so cheap!", "link": "That is → ザッツ"}, {"id": "fl_49", "grade": "4", "icon": "🚆", "cueEn": "How long does it take by train?", "scene": "所要時間", "ja": "だいたい15分かかるよ。", "en": "It takes about fifteen minutes.", "link": "takes about → テイクサバウト"}, {"id": "fl_50", "grade": "4", "icon": "🎉", "cueEn": "Are you free this Saturday?", "scene": "誘いへの返事", "ja": "うん、空いてるよ！何か予定あるの？", "en": "Yes, I am free! Do you have any plans?", "link": "Do you have → ドゥユハヴ"}, {"id": "fl_51", "grade": "3", "icon": "✈️", "cueEn": "Have you ever been abroad?", "scene": "経験（現在完了）", "ja": "まだないけど、いつかカナダに行きたいな。", "en": "Not yet, but I want to visit Canada someday.", "link": "want to → ワナ"}, {"id": "fl_52", "grade": "3", "icon": "📱", "cueEn": "Do you think smartphones are useful?", "scene": "意見＋理由", "ja": "はい、情報をすぐ調べられるから便利だと思います。", "en": "Yes, because we can check information easily.", "link": "check information → チェッキンフォメーション"}, {"id": "fl_53", "grade": "3", "icon": "🤔", "cueEn": "Sorry, what does that word mean?", "scene": "言い換えで説明", "ja": "つまり、すごく大切って意味だよ。", "en": "In other words, it means very important.", "link": "In other words → イナザーワーズ"}, {"id": "fl_54", "grade": "3", "icon": "🗣️", "cueEn": "I think winter is better than summer.", "scene": "共感＋別視点", "ja": "たしかにね！でも私は夏のほうが好きかな。", "en": "That is true, but I prefer summer.", "link": "That is → ザッツ"}, {"id": "fl_55", "grade": "3", "icon": "🎸", "cueEn": "How long have you played the guitar?", "scene": "継続（現在完了）", "ja": "2年間ずっと弾いているよ。", "en": "I have played it for two years.", "link": "I have → アイヴ / played it → プレイドィッ"}, {"id": "fl_56", "grade": "3", "icon": "🌧️", "cueEn": "What if it rains tomorrow?", "scene": "もし〜なら", "ja": "もし雨が降ったら、家でボードゲームしよう。", "en": "If it rains, let's play board games at home.", "link": "If it → イフィッ"}, {"id": "fl_57", "grade": "3", "icon": "🆘", "cueEn": "Could you speak a little more slowly?", "scene": "聞き返しサバイバル", "ja": "もちろん！ゆっくり話すね。", "en": "Of course! I will speak more slowly.", "link": "Of course → オヴコース"}, {"id": "fl_58", "grade": "3", "icon": "💬", "cueEn": "Tell me about your hometown!", "scene": "地元紹介", "ja": "静かで自然がきれいな街だよ。", "en": "It is a quiet town with beautiful nature.", "link": "It is a → イッツァ"}, {"id": "fl_59", "grade": "3", "icon": "💡", "cueEn": "What is your dream for the future?", "scene": "将来の夢", "ja": "英語を使って世界中の人と仕事がしたいです。", "en": "I want to work with people around the world.", "link": "want to → ワナ / around the → アラウンザ"}, {"id": "fl_60", "grade": "3", "icon": "🤝", "cueEn": "It was great talking with you!", "scene": "会話の締め", "ja": "僕も楽しかったよ！またすぐ話そうね。", "en": "Me too! Let's talk again soon.", "link": "talk again → トーカゲン"}];

    const P18_EXTRA_SHADOW = [{"id": "sh_16", "title": "連続発話①：週末のカフェ（2文・実速）", "en": "Hey, what are you going to do after school today? I want to grab a cup of coffee and study for the math test.", "ja": "ねえ、今日の放課後何する予定？コーヒー買って数学のテスト勉強したいんだ。", "link": "going to → ガナ / want to → ワナ / cup of → カッパヴ"}, {"id": "sh_17", "title": "連続発話②：道案内の実戦（2文・実速）", "en": "Excuse me, could you tell me how to get to the station? Go straight for two blocks and you will see it on your right.", "ja": "すみません、駅への行き方を教えてもらえますか？2ブロックまっすぐ行くと右手に見えますよ。", "link": "could you → クッジュ / get to → ゲットゥ / see it on → シーイトン"}, {"id": "sh_18", "title": "連続発話③：初対面の雑談（3文・実速）", "en": "Nice to meet you! Where are you from? I'm from Tokyo, and I love trying different kinds of food.", "ja": "はじめまして！出身はどこですか？東京出身で、いろんな食べ物を試すのが大好きなんです。", "link": "meet you → ミーチュ / kinds of → カインザヴ"}, {"id": "sh_19", "title": "連続発話④：映画の感想トーク（2文・実速）", "en": "Did you watch that new movie last night? It was much better than I expected, so you should definitely check it out.", "ja": "昨日の夜あの新作映画観た？思ってたよりずっとよかったから、絶対観てみるべきだよ。", "link": "Did you → ディジュ / check it out → チェキラウト"}, {"id": "sh_20", "title": "連続発話⑤：部活と英語（2文・実速）", "en": "I have been in the basketball club for two years. Sometimes practice is tough, but it makes me stronger every day.", "ja": "バスケ部に2年間入っています。練習は大変なこともあるけど、毎日強くなれます。", "link": "I have → アイヴ / makes me → メイクスミ"}, {"id": "sh_21", "title": "連続発話⑥：海外旅行トラブル（2文・実速）", "en": "I'm sorry, I think I left my bag on the train. Could you please help me find out where it is?", "ja": "すみません、電車にバッグを忘れたみたいです。どこにあるか探すのを手伝ってもらえますか？", "link": "left my → レフマイ / find out → ファインダウト"}, {"id": "sh_22", "title": "連続発話⑦：環境についての意見（3文・実速）", "en": "I think everyone should bring their own shopping bag. First, it reduces plastic waste. Second, it is very easy to start today.", "ja": "みんなマイバッグを持つべきだと思います。第1にプラスチックごみを減らせます。第2に今日から簡単に始められます。", "link": "bring their own → ブリングゼアオウン / easy to → イージートゥ"}, {"id": "sh_23", "title": "連続発話⑧：日本文化を英語で説明（2文・実速）", "en": "Have you ever tried okonomiyaki? It is a kind of savory Japanese pancake cooked with cabbage and meat.", "ja": "お好み焼きを食べたことはある？キャベツとお肉と一緒に焼く日本のしょっぱいパンケーキみたいなものだよ。", "link": "Have you ever → ハヴュエヴァ / kind of → カインダヴ"}, {"id": "sh_24", "title": "連続発話⑨：聞き返し＆言い換え（2文・実速）", "en": "Wait a second, I didn't catch the last part. Let me make sure I understood what you just said.", "ja": "ちょっと待って、最後の部分が聞き取れなかった。今言ったことをちゃんと理解できたか確認させて。", "link": "Wait a second → ウェイタセカンド / didn't catch → ディドゥンキャッチ"}, {"id": "sh_25", "title": "連続発話⑩：15分雑談のクロージング（3文・実速）", "en": "Time flies when you are having fun! I really enjoyed talking with you today. Let's stay in touch and talk again next week.", "ja": "楽しいと時間があっという間だね！今日話せて本当に楽しかった。連絡を取り合ってまた来週話そうね。", "link": "stay in touch → ステイインタッチ / talk again → トーカゲン"}];

    const P18_EXTRA_RP = {"0": [{"ai": "By the way, are you visiting from Japan?", "aiJa": "ところで、日本から旅行で来ているの？", "opts": [{"en": "Yes! I came here with my family yesterday.", "ja": "はい！昨日家族と来ました。"}, {"en": "Yes, it is my first time visiting this city!", "ja": "はい、この街は初めてなんです！"}]}, {"ai": "Awesome! What place do you want to visit next?", "aiJa": "すごいね！次はどこに行きたいの？", "opts": [{"en": "I want to visit the museum. Do you recommend any good spots?", "ja": "博物館に行きたいです。おすすめはありますか？"}, {"en": "I'm going to walk around the park. How about you?", "ja": "公園を散歩する予定です。あなたは？"}]}, {"ai": "You should definitely check out Central Park! Enjoy your coffee!", "aiJa": "セントラルパークは絶対おすすめだよ！コーヒー楽しんでね！", "opts": [{"en": "Thank you so much! Have a wonderful day!", "ja": "本当にありがとう！素敵な一日を！"}, {"en": "Thanks for the tip! See you again!", "ja": "教えてくれてありがとう！またね！"}]}], "1": [{"ai": "What kind of food do you like? I can cook anything for dinner.", "aiJa": "どんな食べ物が好き？夕飯に何でも作るよ。", "opts": [{"en": "I love pasta and salad! Can I help you cook?", "ja": "パスタとサラダが大好きです！料理手伝ってもいいですか？"}, {"en": "I want to try local food. What is your favorite dish?", "ja": "地元の料理を食べてみたいです。一番好きな料理は何ですか？"}]}, {"ai": "That's so sweet of you! Do you have any hobbies back home?", "aiJa": "優しいね！日本での趣味はあるの？", "opts": [{"en": "Yes, I like playing sports and listening to music. What about you?", "ja": "はい、スポーツと音楽鑑賞が好きです。あなたは？"}, {"en": "I enjoy drawing pictures and watching movies.", "ja": "絵を描いたり映画を観たりするのが好きです。"}]}, {"ai": "We have so much in common! Make yourself at home!", "aiJa": "共通点がたくさんあるね！くつろいでね！", "opts": [{"en": "Thank you! I'm really excited to stay here.", "ja": "ありがとう！ここに滞在できて本当にワクワクしています。"}, {"en": "Thanks! I'm sure we'll have a great time.", "ja": "ありがとう！きっと楽しい時間になりますね。"}]}], "2": [{"ai": "What is the most popular club at this school?", "aiJa": "この学校で一番人気の部活は何？", "opts": [{"en": "The soccer club is very popular. Do you play any sports?", "ja": "サッカー部がとても人気だよ。何かスポーツする？"}, {"en": "The brass band club is amazing! You should watch them practice.", "ja": "吹奏楽部がすごいよ！練習を見に行ってみて。"}]}, {"ai": "Cool! What do students usually do during lunch break?", "aiJa": "いいね！昼休みはみんな普段何してるの？", "opts": [{"en": "We eat lunch together and chat in the classroom.", "ja": "教室で一緒にご飯を食べておしゃべりしてるよ。"}, {"en": "Many students play outside in the yard. Want to join us?", "ja": "校庭で遊ぶ人が多いよ。一緒にどう？"}]}, {"ai": "I'd love to! Thanks for showing me around today!", "aiJa": "ぜひ！今日は案内してくれてありがとう！", "opts": [{"en": "Anytime! Let me know if you need any help.", "ja": "いつでも！困ったらいつでも言ってね。"}, {"en": "My pleasure! Let's eat lunch together tomorrow.", "ja": "どういたしまして！明日一緒にお昼食べようね。"}]}], "3": [{"ai": "Are you buying this for yourself or as a gift?", "aiJa": "ご自分用ですか？それともプレゼントですか？", "opts": [{"en": "It's a gift for my best friend in Japan.", "ja": "日本の親友へのプレゼントなんです。"}, {"en": "It's for my mother. Could you wrap it, please?", "ja": "母へのプレゼントです。ラッピングしてもらえますか？"}]}, {"ai": "Sure! Would you like a paper bag as well?", "aiJa": "もちろんです！紙袋もお付けしますか？", "opts": [{"en": "No, thank you. I have my own eco-bag.", "ja": "いいえ、大丈夫です。マイバッグを持っています。"}, {"en": "Yes, please. That would be very helpful.", "ja": "はい、お願いします。助かります。"}]}, {"ai": "Here you go! Thank you for shopping with us!", "aiJa": "どうぞ！お買い上げありがとうございました！", "opts": [{"en": "Thank you very much! Have a nice day!", "ja": "ありがとうございました！良い一日を！"}, {"en": "Thanks! I love this shop!", "ja": "ありがとう！このお店大好きです！"}]}], "4": [{"ai": "Did you eat breakfast this morning?", "aiJa": "今朝は朝ごはんを食べましたか？", "opts": [{"en": "Just a little bit. I didn't have much appetite.", "ja": "少しだけです。あまり食欲がなくて。"}, {"en": "Yes, I ate toast and drank some warm tea.", "ja": "はい、トーストと温かいお茶を飲みました。"}]}, {"ai": "Okay. You should rest here for thirty minutes and drink water.", "aiJa": "わかりました。ここで30分休んで水を飲みましょう。", "opts": [{"en": "Thank you. Could you tell my homeroom teacher?", "ja": "ありがとうございます。担任の先生に伝えてもらえますか？"}, {"en": "Okay, I will rest. Thank you for taking care of me.", "ja": "はい、休みます。お世話してくれてありがとうございます。"}]}, {"ai": "Don't worry, I'll let your teacher know. Get well soon!", "aiJa": "心配しないで、先生に伝えておくね。お大事に！", "opts": [{"en": "Thank you so much. I already feel a little better.", "ja": "本当にありがとうございます。少し楽になってきました。"}, {"en": "Thanks a lot! I appreciate your kindness.", "ja": "ありがとうございます！親切に感謝します。"}]}], "5": [{"ai": "How long will you be staying in this country?", "aiJa": "この国にはどのくらい滞在する予定ですか？", "opts": [{"en": "I will stay for five days for sightseeing.", "ja": "観光で5日間滞在します。"}, {"en": "For one week. I'm going to visit my host family.", "ja": "1週間です。ホストファミリーを訪ねます。"}]}, {"ai": "Great. Where is your hotel located?", "aiJa": "なるほど。ホテルはどこにありますか？", "opts": [{"en": "It is near Central Station. Here is the address.", "ja": "セントラル駅の近くです。こちらが住所です。"}, {"en": "It's downtown. Could you tell me how to get to the bus stop?", "ja": "ダウンタウンです。バス停への行き方を教えてもらえますか？"}]}, {"ai": "Go out the main exit and turn left. Welcome and enjoy your stay!", "aiJa": "メイン出口を出て左です。ようこそ、滞在を楽しんでください！", "opts": [{"en": "Thank you very much! I'm really looking forward to it.", "ja": "ありがとうございます！とても楽しみです。"}, {"en": "Thanks! Have a great day!", "ja": "ありがとう！良い一日を！"}]}]};

    const P18_RALLY_PROMPTS = [
      { q:"What did you enjoy most this week?", ja:"今週一番楽しかったことは？", starter:"I really enjoyed ... How about you?" },
      { q:"If you could travel anywhere tomorrow, where would you go?", ja:"明日どこでも旅行できるならどこへ行く？", starter:"I would go to ... because ... Where would you go?" },
      { q:"What is a Japanese food every foreigner should try?", ja:"外国人が絶対食べるべき日本食は？", starter:"I recommend ... It is a kind of ... Have you ever tried it?" },
      { q:"Do you prefer mornings or nights? Why?", ja:"朝型と夜型どっち？理由は？", starter:"I prefer ... because ... What about you?" },
      { q:"Tell me about a movie or book you liked recently.", ja:"最近よかった映画か本を教えて。", starter:"I recently watched/read ... It was exciting because ..." },
      { q:"How do you usually relax after a busy day?", ja:"忙しい日の後どうやってリラックスする？", starter:"I usually ... It helps me feel better. How do you relax?" },
      { q:"What skill do you want to learn this year?", ja:"今年身につけたいスキルは？", starter:"I want to learn ... because ... Do you have any goals?" },
      { q:"Do you think students should have less homework?", ja:"宿題は少ない方がいいと思う？", starter:"I think ... First, ... Second, ... What do you think?" },
      { q:"What is your favorite season in Japan?", ja:"日本で一番好きな季節は？", starter:"My favorite season is ... because we can ..." },
      { q:"If you had a superpower, what would it be?", ja:"超能力が1つ使えるなら何がいい？", starter:"I would like to ... so that I can ..." }
    ];

    const P24_EXTRA_PHRASAL = [{"id": "fl_61", "grade": "4", "icon": "🔎", "cueEn": "What are you doing on the floor?", "scene": "句動詞0.5秒", "ja": "鍵を探しているんだよ。", "en": "I am looking for my keys.", "link": "looking for → ルッキンフォー"}, {"id": "fl_62", "grade": "4", "icon": "🐶", "cueEn": "Who watches your dog when you travel?", "scene": "句動詞0.5秒", "ja": "おばあちゃんが世話をしてくれるよ。", "en": "My grandmother takes care of him.", "link": "takes care of → テイクスケアロヴ"}, {"id": "fl_63", "grade": "4", "icon": "✨", "cueEn": "Are you excited about the school trip?", "scene": "句動詞0.5秒", "ja": "うん、すごく楽しみにしているよ！", "en": "Yes, I am looking forward to it!", "link": "looking forward to → ルッキンフォワードゥ"}, {"id": "fl_64", "grade": "4", "icon": "💡", "cueEn": "It is a bit dark in this room.", "scene": "句動詞0.5秒", "ja": "電気をつけるね。", "en": "I will turn on the light.", "link": "turn on → ターノン"}, {"id": "fl_65", "grade": "4", "icon": "💪", "cueEn": "Math is so hard today...", "scene": "句動詞0.5秒", "ja": "あきらめないで！きみならできるよ。", "en": "Do not give up! You can do it.", "link": "give up → ギヴァップ"}, {"id": "fl_66", "grade": "4", "icon": "⏰", "cueEn": "When do you usually get out of bed?", "scene": "句動詞0.5秒", "ja": "6時半に起きるよ。", "en": "I wake up at six thirty.", "link": "wake up at → ウェイカッパッ"}, {"id": "fl_67", "grade": "4", "icon": "🧥", "cueEn": "It is freezing outside!", "scene": "句動詞0.5秒", "ja": "暖かいコートを着たほうがいいよ。", "en": "You should put on a warm coat.", "link": "put on → プトン"}, {"id": "fl_68", "grade": "4", "icon": "👟", "cueEn": "Welcome to my house!", "scene": "句動詞0.5秒", "ja": "ここで靴を脱ぐね。", "en": "I will take off my shoes here.", "link": "take off → テイコフ"}, {"id": "fl_69", "grade": "3", "icon": "🤝", "cueEn": "Do you like your new classmates?", "scene": "句動詞0.5秒", "ja": "うん、みんなと仲良くやってるよ！", "en": "Yes, I get along with everyone!", "link": "get along with → ゲラロングウィズ"}, {"id": "fl_70", "grade": "3", "icon": "🔋", "cueEn": "Why did your phone shut down?", "scene": "句動詞0.5秒", "ja": "バッテリーが切れちゃったんだ。", "en": "I ran out of battery.", "link": "ran out of → ラナウタヴ"}, {"id": "fl_71", "grade": "3", "icon": "🕵️", "cueEn": "Do you know why the train stopped?", "scene": "句動詞0.5秒", "ja": "今調べてみるね。", "en": "Let me find out right now.", "link": "find out → ファインダウト"}, {"id": "fl_72", "grade": "3", "icon": "🧠", "cueEn": "Which club are you going to join?", "scene": "句動詞0.5秒", "ja": "まだ決められていないんだ。", "en": "I have not made up my mind yet.", "link": "made up my → メイダップマイ"}, {"id": "fl_73", "grade": "3", "icon": "📖", "cueEn": "What does this English word mean?", "scene": "句動詞0.5秒", "ja": "辞書で調べてみよう！", "en": "Let us look it up in the dictionary!", "link": "look it up → ルッキラップ"}, {"id": "fl_74", "grade": "3", "icon": "🚗", "cueEn": "How will you get home from the station?", "scene": "句動詞0.5秒", "ja": "父が車で迎えに来てくれるよ。", "en": "My father will pick me up.", "link": "pick me up → ピックミアップ"}, {"id": "fl_75", "grade": "3", "icon": "📅", "cueEn": "Is the game still on despite the rain?", "scene": "句動詞0.5秒", "ja": "来週に延期されたよ。", "en": "It was put off until next week.", "link": "put off → プトフ"}, {"id": "fl_76", "grade": "3", "icon": "🌟", "cueEn": "Who do you respect the most?", "scene": "句動詞0.5秒", "ja": "兄をすごく尊敬しているんだ。", "en": "I really look up to my older brother.", "link": "look up to → ルックアップトゥ"}, {"id": "fl_77", "grade": "3", "icon": "🎉", "cueEn": "Did you have fun at the festival?", "scene": "句動詞0.5秒", "ja": "うん、最高に楽しかったよ！", "en": "Yes, I had a great time!", "link": "had a → ハダ"}, {"id": "fl_78", "grade": "3", "icon": "🏃", "cueEn": "Wait for me! You walk so fast!", "scene": "句動詞0.5秒", "ja": "ごめん！追いつけるようにゆっくり歩くね。", "en": "Sorry! I will slow down so you can catch up.", "link": "catch up → キャッチャップ"}, {"id": "fl_79", "grade": "3", "icon": "🍰", "cueEn": "Do you want to eat dinner at home?", "scene": "句動詞0.5秒", "ja": "たまには外食しようよ！", "en": "Let us eat out for a change!", "link": "eat out → イータウト"}, {"id": "fl_80", "grade": "3", "icon": "💬", "cueEn": "What happened to your project?", "scene": "句動詞0.5秒", "ja": "最後はすごくうまくいったよ！", "en": "It turned out really well in the end!", "link": "turned out → ターンダウト"}];

    const P24_EXTRA_RALLY = [{"genre": "学校・部活", "q": "What is the best memory from your school life so far?", "ja": "これまでの学校生活で一番の思い出は？", "starter": "My best memory is ... because ... What about yours?"}, {"genre": "学校・部活", "q": "Which club activity would you recommend to a new student?", "ja": "新入生におすすめの部活は？", "starter": "I recommend the ... club because we can ..."}, {"genre": "学校・部活", "q": "How do you prepare before a big exam?", "ja": "大きなテスト前はどうやって勉強する？", "starter": "Before an exam, I usually ... That helps me ..."}, {"genre": "学校・部活", "q": "Do you like studying alone or with friends?", "ja": "1人で勉強するのと友達とするのどっちが好き？", "starter": "I prefer studying ... because ... How about you?"}, {"genre": "学校・部活", "q": "What kind of school event do you enjoy most?", "ja": "一番好きな学校行事は？", "starter": "I love the ... festival because everyone ..."}, {"genre": "旅行・海外", "q": "What country do you want to visit in the future?", "ja": "将来行ってみたい国はどこ？", "starter": "I want to visit ... because I want to see ..."}, {"genre": "旅行・海外", "q": "What should a tourist never miss in your city?", "ja": "あなたの街で観光客が絶対外せない場所は？", "starter": "They should definitely visit ... It is famous for ..."}, {"genre": "旅行・海外", "q": "Do you prefer traveling by train or by airplane?", "ja": "電車旅行と飛行機旅行どっちが好き？", "starter": "I prefer traveling by ... because ..."}, {"genre": "旅行・海外", "q": "What three things do you always pack for a trip?", "ja": "旅行に必ず持っていく3つのものは？", "starter": "I always pack ..., ..., and ... because ..."}, {"genre": "旅行・海外", "q": "Have you ever tried speaking English with a traveler?", "ja": "旅行者と英語で話したことはある？", "starter": "Yes, I once ... / Not yet, but I want to ..."}, {"genre": "趣味・エンタメ", "q": "What kind of music do you listen to when you are happy?", "ja": "嬉しいときに聴く音楽は？", "starter": "I love listening to ... because it gives me energy!"}, {"genre": "趣味・エンタメ", "q": "Do you prefer playing video games or outdoor sports?", "ja": "ゲームと外スポーツどっちが好き？", "starter": "I prefer ... because ... What do you enjoy?"}, {"genre": "趣味・エンタメ", "q": "Who is an athlete, singer, or creator you admire?", "ja": "尊敬する選手・歌手・クリエイターは？", "starter": "I really look up to ... because they ..."}, {"genre": "趣味・エンタメ", "q": "If you could start a YouTube channel, what would it be about?", "ja": "YouTubeチャンネルを始めるならどんなテーマ？", "starter": "I would make videos about ... so people can ..."}, {"genre": "趣味・エンタメ", "q": "What is a book or manga you could read again and again?", "ja": "何度でも読み返せる本やマンガは？", "starter": "My favorite is ... The story is about ..."}, {"genre": "社会・意見議論", "q": "Do you think AI will make our lives better in the future?", "ja": "AIは将来の暮らしをより良くすると思う？", "starter": "I think ... First, it can help us ... Second, ..."}, {"genre": "社会・意見議論", "q": "What is one small thing students can do to protect the earth?", "ja": "地球を守るために学生ができる小さなことは？", "starter": "We can ... For example, I always ..."}, {"genre": "社会・意見議論", "q": "Should junior high students have their own smartphones?", "ja": "中学生は自分のスマホを持つべきだと思う？", "starter": "I think yes/no. First, ... Second, ... What do you think?"}, {"genre": "社会・意見議論", "q": "Why do you think learning English is important today?", "ja": "今の時代に英語を学ぶのはなぜ大切だと思う？", "starter": "Because English helps us connect with ... and learn ..."}, {"genre": "社会・意見議論", "q": "Do you think reading e-books is better than paper books?", "ja": "電子書籍と紙の本、どっちがいいと思う？", "starter": "In my opinion, ... are better because ..."}];

    const P24_REACTIONS = [
      'Oh, really? That sounds awesome!',
      'Interesting point! I totally see what you mean.',
      'Nice! Thanks for sharing that with me.',
      'Wow, that is so cool! Tell me more next time!',
      'Great answer! You sounded very natural!'
    ];

    const P28_LINK_QUIZ = [{"audio": "Check it out!", "opts": ["Check it out!", "Shake it up!", "Take it off!"], "ans": 0, "tip": "Check it out → チェ・キ・ラウト（k+iとt+oが連結）"}, {"audio": "Did you eat lunch yet?", "opts": ["Did you eat lunch yet?", "Do you need lunch yet?", "Did she eat lunch yet?"], "ans": 0, "tip": "Did you → ディジュ（d+yがジュに変化）"}, {"audio": "I want to try this.", "opts": ["I want to try this.", "I went to try this.", "I won't try this."], "ans": 0, "tip": "want to → ワナ（ネイティブ定番リダクション）"}, {"audio": "I am going to study abroad.", "opts": ["I am going to study abroad.", "I am coming to study abroad.", "I am going to start a band."], "ans": 0, "tip": "going to → ガナ"}, {"audio": "Could you say that again?", "opts": ["Could you say that again?", "Would you stay there again?", "Should you say that again?"], "ans": 0, "tip": "Could you → クッジュ / that again → ザ・ダゲン"}, {"audio": "Not at all!", "opts": ["Not at all!", "Note a doll!", "Not too tall!"], "ans": 0, "tip": "Not at all → ノ・ラ・トール（tがラ行に連結）"}, {"audio": "What kind of music do you like?", "opts": ["What kind of music do you like?", "What kind of movie do you like?", "What time of music do you like?"], "ans": 0, "tip": "kind of → カインダヴ / do you → ドゥユ"}, {"audio": "Wait a second, please.", "opts": ["Wait a second, please.", "Wake a second, please.", "Write a sentence, please."], "ans": 0, "tip": "Wait a → ウェイタ（tがフラップ化）"}, {"audio": "Let me see what happened.", "opts": ["Let me see what happened.", "Let him see what happened.", "Let me say what happened."], "ans": 0, "tip": "Let me → レッミ（tが脱落）"}, {"audio": "I have been to Kyoto twice.", "opts": ["I have been to Kyoto twice.", "I had been to Kyoto twice.", "I have gone to Kyoto twice."], "ans": 0, "tip": "I have → アイヴ"}, {"audio": "Pick me up at six.", "opts": ["Pick me up at six.", "Pack me up at six.", "Pick it up at six."], "ans": 0, "tip": "up at → アッパッ"}, {"audio": "I ran out of battery.", "opts": ["I ran out of battery.", "I ran into a bakery.", "I ran out of water."], "ans": 0, "tip": "ran out of → ラナウタヴ"}, {"audio": "Look it up in the dictionary.", "opts": ["Look it up in the dictionary.", "Lock it up in the library.", "Look at us in the dictionary."], "ans": 0, "tip": "Look it up → ルッキラップ"}, {"audio": "Nice to meet you, too!", "opts": ["Nice to meet you, too!", "Nice to see you, too!", "Need to meet you, too!"], "ans": 0, "tip": "meet you → ミーチュ（t+yがチュに変化）"}, {"audio": "Let's stay in touch!", "opts": ["Let's stay in touch!", "Let's stand in line!", "Let's stay in town!"], "ans": 0, "tip": "stay in → ステイイン"}];

    const P43_LINK_SPOKEN_MAP = {
      "Check it out!": { raw: "Checkit out!", chunk: "check it out", kana: "チェ・キ・ラウト" },
      "Did you eat lunch yet?": { raw: "Didja eat lunch yet?", chunk: "did you", kana: "ディジュ・イーッ・ランチ・イェッ" },
      "I want to try this.": { raw: "I wanna try this.", chunk: "want to", kana: "アイ・ワナ・トライ・ディス" },
      "I am going to study abroad.": { raw: "I'm gonna study abroad.", chunk: "going to", kana: "アイム・ガナ・スタディ・アブロード" },
      "Could you say that again?": { raw: "Couldja say tha-dagen?", chunk: "could you", kana: "クッジュ・セイ・ザダゲン" },
      "Not at all!": { raw: "Notta-tall!", chunk: "not at all", kana: "ノ・ラ・トール" },
      "What kind of music do you like?": { raw: "What kinda music d'ya like?", chunk: "kind of", kana: "ワッ・カインダ・ミュージック・ドゥヤ・ライク" },
      "Wait a second, please.": { raw: "Wayda second, please.", chunk: "wait a", kana: "ウェイダ・セコンド・プリーズ" },
      "Let me see what happened.": { raw: "Lemme see what happened.", chunk: "let me", kana: "レッミ・シー・ワッ・ハプンド" },
      "I have been to Kyoto twice.": { raw: "I've been to Kyoto twice.", chunk: "i have", kana: "アイヴ・ビン・トゥ・キョウト・トワイス" },
      "Pick me up at six.": { raw: "Pick me uppa six.", chunk: "up at", kana: "ピック・ミ・アッパ・シックス" },
      "I ran out of battery.": { raw: "I ran outta battery.", chunk: "out of", kana: "アイ・ラン・アウタ・バッテリー" },
      "Look it up in the dictionary.": { raw: "Lookit up in the dictionary.", chunk: "look it up", kana: "ルッキラップ・イン・ザ・ディクショナリー" },
      "Nice to meet you, too!": { raw: "Nice to meetcha, too!", chunk: "meet you", kana: "ナイス・トゥ・ミーチュ・トゥー" },
      "Let's stay in touch!": { raw: "Let's stay-in touch!", chunk: "stay in", kana: "レッツ・ステイイン・タッチ" },
      "Don't you think so?": { raw: "Dontcha think so?", chunk: "don't you", kana: "ドンチュ・スィンク・ソウ" },
      "What are you going to do?": { raw: "Whatcha gonna do?", chunk: "what are you going to", kana: "ワッチャ・ガナ・ドゥ" },
      "I used to play soccer.": { raw: "I usta play soccer.", chunk: "used to", kana: "アイ・ユースタ・プレイ・サッカー" },
      "You should have told me.": { raw: "You shoulda told me.", chunk: "should have", kana: "ユー・シュダ・トールド・ミー" },
      "Give me a hand, please.": { raw: "Gimme a hand, please.", chunk: "give me", kana: "ギミ・ア・ハンド・プリーズ" },
      "I'll get out of here soon.": { raw: "I'll get outta here soon.", chunk: "out of", kana: "アイル・ゲッ・アウタ・ヒア・スーン" },
      "Would you like some water?": { raw: "Wouldja like some wadder?", chunk: "would you", kana: "ウッジュ・ライク・サム・ワダー" },
      "I have got to go now.": { raw: "I gotta go now.", chunk: "got to", kana: "アイ・ガッタ・ゴウ・ナウ" },
      "Tell him I'll call back.": { raw: "Tell'em I'll call back.", chunk: "tell him", kana: "テレム・アイル・コール・バック" },
      "It's a lot of fun!": { raw: "It's a lotta fun!", chunk: "a lot of", kana: "イッツァ・ララ・ファン" },
      "I don't know what to say.": { raw: "I dunno what to say.", chunk: "don't know", kana: "アイ・ダノウ・ワットゥ・セイ" },
      "Put it on the table.": { raw: "Puddit on the table.", chunk: "put it on", kana: "プティロン・ザ・テイブル" },
      "Can I try it on?": { raw: "Can I try-it on?", chunk: "try it on", kana: "キャナイ・トライイロン" },
      "I'm looking forward to it.": { raw: "I'm lookin' forward to-it.", chunk: "forward to it", kana: "アイム・ルッキン・フォワードゥイッ" },
      "Take care of yourself!": { raw: "Take cara yourself!", chunk: "care of", kana: "テイク・ケアラヴ・ユアセルフ" }
    };

    const P31_EXTRA_CONV = [
      { id: 'cv_9', skill: '単語を忘れたときの言い換え', partner: 'What is "bento"?', partnerJa: '相手：「お弁当って何？」', hint: '「箱に入った日本のランチだよ。学校や仕事に持っていくよ」と言おう！', model: 'It is a Japanese lunch in a box. People take it to school or work.', followup: 'What do you usually eat for lunch?' },
      { id: 'cv_10', skill: '単語を忘れたときの言い換え', partner: 'What is "onsen"?', partnerJa: '相手：「温泉って何？」', hint: '「自然の温かいお風呂だよ。リラックスするのに最高だよ」と言おう！', model: 'It is a natural hot bath. It is great for relaxing!', followup: 'Do you have hot springs in your country?' },
      { id: 'cv_11', skill: '単語を忘れたときの言い換え', partner: 'What is "chopsticks" used for?', partnerJa: '相手：「お箸ってどう使うの？」', hint: '「ご飯や麺を食べるための2本の細い棒だよ」と説明しよう！', model: 'They are two thin sticks for eating rice and noodles.', followup: 'Have you ever tried using chopsticks?' },
      { id: 'cv_12', skill: '単語を忘れたときの言い換え', partner: 'What is "kotatsu"?', partnerJa: '相手：「こたつって何？」', hint: '「毛布とヒーターがついた低いテーブルだよ。冬にとても暖かいよ」と言おう！', model: 'It is a low table with a blanket and a heater. It is so warm in winter!', followup: 'How do you stay warm in winter?' },
      { id: 'cv_13', skill: '単語を忘れたときの言い換え', partner: 'What is "matcha"?', partnerJa: '相手：「抹茶って何？」', hint: '「緑のお茶の粉だよ。アイスやお菓子によく使うよ」と説明しよう！', model: 'It is a kind of green tea powder. We often use it in ice cream and sweets.', followup: 'Do you like green tea?' },
      { id: 'cv_14', skill: '単語を忘れたときの言い換え', partner: 'What is "shinkansen"?', partnerJa: '相手：「新幹線って何？」', hint: '「日本のとても速い電車だよ。いつも時間通りに来るよ」と言おう！', model: 'It is a very fast train in Japan. It always arrives on time!', followup: 'Have you ever ridden a fast train?' },
      { id: 'cv_15', skill: '単語を忘れたときの言い換え', partner: 'What is "origami"?', partnerJa: '相手：「折り紙って何？」', hint: '「紙を折って動物や花を作る日本のアートだよ」と言おう！', model: 'It is a Japanese art of folding paper to make animals or flowers.', followup: 'Would you like to try making a paper crane?' },
      { id: 'cv_16', skill: '単語を忘れたときの言い換え', partner: 'What is "kimono"?', partnerJa: '相手：「着物って何？」', hint: '「お祭りや特別な日に着る日本の伝統的な服だよ」と言おう！', model: 'It is traditional Japanese clothes. People wear it on special days.', followup: 'What traditional clothes do you have in your country?' },
      { id: 'cv_17', skill: '単語を忘れたときの言い換え', partner: 'What is a "convenience store" like in Japan?', partnerJa: '相手：「日本のコンビニってどんな感じ？」', hint: '「24時間開いていて、おいしいおにぎりや飲み物が買える小さいお店だよ」と言おう！', model: 'It is a small shop open 24 hours. You can buy delicious rice balls and drinks there.', followup: 'What is your favorite snack?' },
      { id: 'cv_18', skill: '単語を忘れたときの言い換え', partner: 'What is "karaoke"?', partnerJa: '相手：「カラオケって何？」', hint: '「友達と小さい部屋で好きな歌を歌う楽しいアクティビティだよ」と言おう！', model: 'It is a fun activity where you sing your favorite songs in a small room with friends.', followup: 'What kind of music do you like singing?' },
      { id: 'cv_19', skill: '相槌＋質問返し', partner: 'I just got a new puppy last week!', partnerJa: '相手：「先週、新しい子犬を飼い始めたんだ！」', hint: '「わあ、かわいいね！名前は何ていうの？」と返そう！', model: 'Oh, how cute! What is its name?', followup: 'Do you have any pets?' },
      { id: 'cv_20', skill: '相槌＋質問返し', partner: 'I am learning how to cook Japanese food.', partnerJa: '相手：「今、日本料理の作り方を学んでいるんだ。」', hint: '「すごいね！どの料理が一番好き？」と返そう！', model: 'That is awesome! Which dish do you like best?', followup: 'Can you cook well?' },
      { id: 'cv_21', skill: '相槌＋質問返し', partner: 'I watched a really exciting movie last night.', partnerJa: '相手：「昨夜すごくワクワクする映画を見たよ。」', hint: '「へえ、いいね！何についての映画だったの？」と返そう！', model: 'Oh, nice! What was the movie about?', followup: 'What kind of movies do you usually watch?' },
      { id: 'cv_22', skill: '相槌＋質問返し', partner: 'It is raining so hard today.', partnerJa: '相手：「今日はすごく雨が強いね。」', hint: '「本当にそうだね。傘は持ってる？」と返そう！', model: 'Yeah, it really is. Do you have an umbrella?', followup: 'What do you like doing on rainy days?' },
      { id: 'cv_23', skill: '聞き返し・確認のワザ', partner: 'Could you meet me at the auditorium at quarter to four?', partnerJa: '相手：「（早口で知らない単語が混ざった！）」', hint: '「すみません、もう少しゆっくり言ってもらえますか？」と自然に聞き返そう！', model: 'Sorry, could you say that a little more slowly, please?', followup: 'Let me check the time: 3:45, right?' },
      { id: 'cv_24', skill: '聞き返し・確認のワザ', partner: 'I love playing lacrosse on weekends.', partnerJa: '相手：「（知らないスポーツ名が出た！）」', hint: '「ごめん、その単語どういう意味？どんなスポーツなの？」と聞いてみよう！', model: 'Sorry, what does that word mean? What kind of sport is it?', followup: 'Is it popular in your country?' },
      { id: 'cv_25', skill: '時間稼ぎ（沈黙しないワザ）', partner: 'What is the most important thing in life for you?', partnerJa: '相手：「人生で一番大切なことって何？」', hint: '「うーん、いい質問だね。ちょっと考えさせて。家族と友達だと思うよ」とつなごう！', model: 'Hmm, that is a good question. Let me think... I think family and friends are most important.', followup: 'How about you?' },
      { id: 'cv_26', skill: '時間稼ぎ（沈黙しないワザ）', partner: 'Which country do you want to visit next?', partnerJa: '相手：「次にどの国へ行ってみたい？」', hint: '「えっとね、実はオーストラリアに行ってみたいんだ。自然がきれいだから！」と言おう！', model: 'Well, actually I want to visit Australia because the nature is beautiful!', followup: 'Have you ever been abroad?' },
      { id: 'cv_27', skill: '理由を2つ付けて話す', partner: 'Do you prefer studying at home or at the library?', partnerJa: '相手：「家と図書館、どっちで勉強するのが好き？」', hint: '「図書館が好き。理由は2つ。静かだし、集中できるから！」と言おう！', model: 'I prefer the library for two reasons. First, it is quiet. Second, I can focus well.', followup: 'Where do you usually study?' },
      { id: 'cv_28', skill: '理由を2つ付けて話す', partner: 'Do you like summer or winter better?', partnerJa: '相手：「夏と冬、どっちが好き？」', hint: '「夏の方が好き。理由は2つ。泳げるし、日が長いから！」と言おう！', model: 'I like summer better. First, I can swim in the sea. Second, the days are long.', followup: 'What is your favorite season?' },
      { id: 'cv_29', skill: 'やわらかく反対意見を出す', partner: 'I think homework is completely useless.', partnerJa: '相手：「宿題って全く意味がないと思うよ。」', hint: '「言いたいことは分かるよ。でも、復習には少し役立つと思うな」と返そう！', model: 'I see your point, but I think a little homework helps us review what we learned.', followup: 'How much homework do you get every day?' },
      { id: 'cv_30', skill: 'やわらかく反対意見を出す', partner: 'Playing video games is just a waste of time.', partnerJa: '相手：「ゲームはただの時間の無駄だよ。」', hint: '「確かにやりすぎはよくないね。でも友達と楽しめるし英語も学べるよ」と言おう！', model: 'Maybe playing too much is bad, but games can be fun with friends and even teach English!', followup: 'Do you play any games?' },
      { id: 'cv_31', skill: 'トラブルを言い換えて伝える', partner: 'Excuse me, is something wrong with your food?', partnerJa: '相手：「（『アレルギー』や『辛すぎる』を簡単な英語で伝えたい！）」', hint: '「すみません、これ私には少し辛すぎます。お水をもらえますか？」と言おう！', model: 'Excuse me, this is a little too spicy for me. Could I have some water, please?', followup: 'Thank you so much for your help!' },
      { id: 'cv_32', skill: '会話を気持ちよく締める', partner: 'Oh, look at the time! I have to catch my train.', partnerJa: '相手：「あ、もうこんな時間！電車に乗らなきゃ。」', hint: '「今日は話せてすごく楽しかったよ！またすぐ話そうね！」と自然に締めよう！', model: 'It was so nice talking with you today! Let\'s talk again soon!', followup: 'Have a safe trip home!' }
    ];

    const P31_LONG_SHADOW = [
      { id: 'sh_26', title: '長文実速①：朝のルーティン（42語・160WPM）', en: 'Every morning, I wake up around six thirty and check the weather on my phone. After I wash my face and eat a quick breakfast, I grab my backpack and walk to the station. Listening to English podcasts on the train really wakes up my brain!', ja: '毎朝6時半ごろ起きてスマホで天気をチェックします。顔を洗って手早く朝ごはんを食べたら、リュックをつかんで駅へ歩きます。電車で英語ポッドキャストを聴くと本当に脳が目覚めます！', link: 'wake up(ウェイカッ) / check the(チェッザ) / on my(オンマイ) / wakes up(ウェイクサッ)' },
      { id: 'sh_27', title: '長文実速②：カフェでの注文と雑談（46語・165WPM）', en: 'Hey, could I get an iced latte with oat milk, please? Oh, and one of those blueberry muffins looks amazing! By the way, do you guys have free Wi-Fi here? I just need to send a quick email to my friend before we meet at the park.', ja: 'ねえ、オーツミルクのアイスラテを1つもらえますか？あ、それとブルーベリーマフィンもおいしそう！ところでここ無料Wi-Fiありますか？公園で会う前に友達へ短いメールを送りたいんです。', link: 'could I(クダイ) / get an(ゲダン) / one of those(ワナヴゾウズ) / need to(ニートゥ)' },
      { id: 'sh_28', title: '長文実速③：部活と勉強の両立（48語・165WPM）', en: 'Sometimes it is really hard to balance club activities and homework, right? After tennis practice, I am usually super tired. So I started studying English for just ten minutes right after dinner. Even ten minutes a day makes a huge difference if you never skip a day!', ja: '部活と宿題の両立って時々すごく大変だよね？テニス部の練習の後はたいていクタクタ。だから夕飯の直後に10分だけ英語を勉強するようにしたんだ。1日10分でも毎日休まず続ければ大きな差になるよ！', link: 'hard to(ハートゥ) / right after(ライダフター) / makes a(メイクサ) / skip a(スキッパ)' },
      { id: 'sh_29', title: '長文実速④：海外の友達に日本を紹介（50語・170WPM）', en: 'If you ever visit Japan in spring, you definitely have to see the cherry blossoms! People gather in parks with picnic blankets, eat delicious bento boxes, and enjoy the pink flowers together. The season only lasts about two weeks, which makes it feel even more special to everyone.', ja: 'もし春に日本へ来ることがあったら、絶対に桜を見なきゃダメだよ！みんな公園にレジャーシートを敷いて集まって、おいしいお弁当を食べながらピンクの花を一緒に楽しむんだ。季節は約2週間しかないから、よけい特別に感じるんだよ。', link: 'have to(ハフタ) / gather in(ギャザリン) / lasts about(ラスツァバウト) / makes it(メイクシッ)' },
      { id: 'sh_30', title: '長文実速⑤：空港での入国＆乗り継ぎ（45語・165WPM）', en: 'Excuse me, my flight from Tokyo just landed, and I need to catch my connecting flight to Seattle in forty minutes. Could you tell me which gate I should go to? I am a little worried because this airport is much bigger than I expected!', ja: 'すみません、東京からの便が今着いたばかりで、40分後のシアトル行き乗り継ぎ便に乗らなきゃいけないんです。どのゲートへ行けばいいか教えてもらえますか？この空港、思っていたよりずっと広くて少し心配なんです！', link: 'need to(ニートゥ) / tell me(テルミ) / go to(ゴウトゥ) / bigger than(ビガーザン)' },
      { id: 'sh_31', title: '長文実速⑥：環境問題への身近なアクション（52語・170WPM）', en: 'You might think one student cannot change the world, but small daily habits really add up. Carrying a reusable water bottle, turning off lights when you leave a room, and recycling plastic bottles are easy steps anyone can start today. When millions of people do small things together, the impact becomes huge!', ja: '1人の生徒じゃ世界は変えられないと思うかもしれないけど、毎日の小さな習慣は本当に積み重なるよ。マイボトルを持ち歩く、部屋を出るとき電気を消す、ペットボトルをリサイクルするのは今日から誰でも始められる簡単な一歩。何百万人もが一緒にやれば影響は巨大になるんだ！', link: 'add up(アダップ) / turning off(ターニンゴフ) / leave a(リーヴァ) / millions of(ミリオンザヴ)' },
      { id: 'sh_32', title: '長文実速⑦：失敗から学ぶマインドセット（49語・170WPM）', en: 'Making mistakes when speaking English used to make me really nervous. I was always afraid of sounding strange. Then my coach told me that even native speakers mess up their words all the time! Now I just smile, keep talking, and treat every mistake as a free lesson.', ja: '英語を話すときに間違えるのが以前はすごく緊張したんだ。変に聞こえるのがいつも怖かった。でもコーチが「ネイティブだってしょっちゅう言い間違えるよ！」って教えてくれたんだ。今は笑顔で話し続けて、すべての間違いを無料のレッスンだと思ってるよ。', link: 'used to(ユーストゥ) / afraid of(アフレイダヴ) / mess up(メサップ) / all the time(オールザタイム)' },
      { id: 'sh_33', title: '長文実速⑧：週末の映画と感想トーク（47語・165WPM）', en: 'Did you see that new sci-fi movie over the weekend? I went with my cousin on Saturday afternoon, and honestly, it blew my mind! The music was incredible, and the ending totally surprised me. If you have not seen it yet, you should definitely check it out this week!', ja: '週末あの新しいSF映画見た？土曜の午後にいとこと行ったんだけど、正直めちゃくちゃ衝撃だったよ！音楽が最高で、エンディングには完全に驚かされた。もしまだ見てないなら、今週絶対チェックすべきだよ！', link: 'Did you(ディジュ) / over the(オウヴァザ) / have not(ハヴン) / check it out(チェキラウト)' },
      { id: 'sh_34', title: '長文実速⑨：AI時代の英語学習（54語・175WPM）', en: 'People often ask why we still need to learn English when translation apps are everywhere. Of course, technology is super helpful in an emergency, but looking at a screen cannot replace real human connection. When you laugh at a joke in real time without waiting for a translation, you truly share the moment!', ja: '翻訳アプリがどこにでもあるのに、なぜまだ英語を学ぶ必要があるの？とよく聞かれます。もちろん緊急時には技術がとても役立ちますが、画面を見ることは本物の人とのつながりの代わりにはなりません。翻訳を待たずにリアルタイムでジョークに笑えたとき、本当の意味でその瞬間を分かち合えるんです！', link: 'need to(ニートゥ) / helpful in an(ヘルプフリナン) / laugh at a(ラファタ) / without waiting(ウィザウウェイティン)' },
      { id: 'sh_35', title: '長文実速⑩：15分雑談のゴール宣言（50語・180WPM）', en: 'Imagine meeting someone from another country at a cafe and chatting comfortably for fifteen minutes without getting stuck. You do not need perfect grammar or fancy words to do that. With simple English, active listening, and curiosity about the other person, you can make friends anywhere in the world!', ja: 'カフェで外国の人と出会って、詰まることなく15分間心地よく雑談している自分を想像してみて。そのために完璧な文法や難しい単語はいらないんだ。シンプルな英語、積極的な相槌、そして相手への好奇心があれば、世界中のどこでも友達を作れるよ！', link: 'meeting someone(ミーティンサムワン) / without getting(ウィザウゲティン) / do not(ドント) / anywhere in(エニウェリン)' }
    ];

    const P31_EXTRA_PRON = [
      {
        id: 'pr_ae_uh',
        title: '⑥ 母音 æ / ʌ / ɑ（cap / cup / cop）',
        mouth: '👄 æ（cap）：口を横に大きく開けて「エ」と「ア」の中間。ʌ（cup）：力を抜いて短く「ア」。ɑ（cop）：口を縦に大きく「アー」。',
        pairA: { w: 'cap', ja: '帽子（æ：横広アェ）' },
        pairB: { w: 'cup', ja: 'コップ（ʌ：脱力ア）' },
        sentence: 'Put the red cap next to the coffee cup.',
        extraPairs: [
          [{ w: 'cat', ja: '猫（æ）' }, { w: 'cut', ja: '切る（ʌ）' }],
          [{ w: 'hat', ja: '帽子（æ）' }, { w: 'hut', ja: '小屋（ʌ）' }],
          [{ w: 'bag', ja: 'かばん（æ）' }, { w: 'bug', ja: '虫（ʌ）' }],
          [{ w: 'ran', ja: '走った（æ）' }, { w: 'run', ja: '走る（ʌ）' }]
        ]
      },
      {
        id: 'pr_iy_ih',
        title: '⑦ 長母音 iː と 短母音 ɪ（sheep / ship）',
        mouth: '👄 iː（sheep）：口角を横に引いて長めに「イー」。ɪ（ship）：力を抜いて「イ」と「エ」の中間を短く！',
        pairA: { w: 'sheep', ja: '羊（長いイー）' },
        pairB: { w: 'ship', ja: '船（短い脱力イ）' },
        sentence: 'I saw three sheep on a big ship.',
        extraPairs: [
          [{ w: 'seat', ja: '座席（長いイー）' }, { w: 'sit', ja: '座る（短いイ）' }],
          [{ w: 'live', ja: '住む（短いイ）' }, { w: 'leave', ja: '出発する（長いイー）' }],
          [{ w: 'sleep', ja: '眠る（長いイー）' }, { w: 'slip', ja: '滑る（短いイ）' }],
          [{ w: 'feel', ja: '感じる（長いイー）' }, { w: 'fill', ja: '満たす（短いイ）' }]
        ]
      },
      {
        id: 'pr_schwa',
        title: '⑧ 英語の心臓・シュワ音 ə（about / banana）',
        mouth: '👄 強く読まない母音はすべて力を抜いた超弱い「ァ」になる！カタカナで「アバウト・バナナ」と全部はっきり読まないのがネイティブの秘密。',
        pairA: { w: 'about', ja: '約・〜について（ァバウト）' },
        pairB: { w: 'banana', ja: 'バナナ（ブナァナ）' },
        sentence: 'I am thinking about buying a banana today.',
        extraPairs: [
          [{ w: 'today', ja: '今日（トゥデイ）' }, { w: 'together', ja: '一緒に（トゥゲザー）' }],
          [{ w: 'support', ja: '支える（サポォト）' }, { w: 'supply', ja: '供給する（サプライ）' }],
          [{ w: 'family', ja: '家族（ファムリ）' }, { w: 'camera', ja: 'カメラ（カムラ）' }],
          [{ w: 'chocolate', ja: 'チョコ（チョクリッ）' }, { w: 'different', ja: '違う（ディフレンッ）' }]
        ]
      },
      {
        id: 'pr_final_c',
        title: '⑨ 語尾の子音（余計な母音「ウ・オ」を入れない！）',
        mouth: '👄 「キャット」「ドッグ」「デスク」と最後に「オ・ウ」を足すと1音節が2〜3音節になって通じない！息を止めるか小さく吐いてピタッと切ろう。',
        pairA: { w: 'cat', ja: '猫（キャッ・1音節）' },
        pairB: { w: 'dog', ja: '犬（ドッg・1音節）' },
        sentence: 'The black cat sat on my desk.',
        extraPairs: [
          [{ w: 'desk', ja: '机（デスk・1音節）' }, { w: 'disk', ja: 'ディスク（ディスk）' }],
          [{ w: 'stop', ja: '止まる（ストッp）' }, { w: 'shop', ja: '店（ショッp）' }],
          [{ w: 'good', ja: '良い（グッd）' }, { w: 'food', ja: '食べ物（フーd）' }],
          [{ w: 'milk', ja: '牛乳（ミルk）' }, { w: 'silk', ja: '絹（シルk）' }]
        ]
      }
    ];

    const P34_EXTRA_LINK_QUIZ = [
      { audio: "Don't you think so?", opts: ["Don't you think so?", "Do you thank so?", "Didn't you sing so?"], ans: 0, tip: "Don't you → ドンチュ（t+yがチュに変化）" },
      { audio: "What are you going to do?", opts: ["What are you going to do?", "Where are you going to go?", "What did you want to do?"], ans: 0, tip: "What are you going to → ワラユガナ" },
      { audio: "I used to play soccer.", opts: ["I used to play soccer.", "I use it to play soccer.", "I asked to play soccer."], ans: 0, tip: "used to → ユーストゥ（dが脱落）" },
      { audio: "You should have told me.", opts: ["You should have told me.", "You should hold me.", "You would have called me."], ans: 0, tip: "should have → シュダヴ（hが脱落）" },
      { audio: "Give me a hand, please.", opts: ["Give me a hand, please.", "Give him a hat, please.", "Get me a pen, please."], ans: 0, tip: "Give me → ギミ（vが同化）" },
      { audio: "I'll get out of here soon.", opts: ["I'll get out of here soon.", "I'll go into here soon.", "I got a letter here soon."], ans: 0, tip: "get out of → ゲラウタヴ" },
      { audio: "Would you like some water?", opts: ["Would you like some water?", "Could you write some words?", "Did you like the weather?"], ans: 0, tip: "Would you → ウッジュ / water → ワラー" },
      { audio: "I have got to go now.", opts: ["I have got to go now.", "I forgot to go now.", "I've got a dog now."], ans: 0, tip: "got to → ガッタ（ネイティブ定番）" },
      { audio: "Tell him I'll call back.", opts: ["Tell him I'll call back.", "Tell them I'll come back.", "Take him to the park."], ans: 0, tip: "Tell him → テリム（hが脱落して連結）" },
      { audio: "It's a lot of fun!", opts: ["It's a lot of fun!", "It's a little far!", "It's a loud fan!"], ans: 0, tip: "a lot of → アララヴ（tがフラップ化）" },
      { audio: "I don't know what to say.", opts: ["I don't know what to say.", "I don't go out today.", "I didn't know who to see."], ans: 0, tip: "don't know → ダノウ（tが脱落）" },
      { audio: "Put it on the table.", opts: ["Put it on the table.", "Pull it off the table.", "Cut it on the table."], ans: 0, tip: "Put it on → プティロン（tが2連続でフラップ化）" },
      { audio: "Can I try it on?", opts: ["Can I try it on?", "Can I turn it off?", "Can he write it down?"], ans: 0, tip: "try it on → トライイロン" },
      { audio: "I'm looking forward to it.", opts: ["I'm looking forward to it.", "I'm looking for a ticket.", "I'm going forward to it."], ans: 0, tip: "forward to it → フォーワートゥイッ" },
      { audio: "Take care of yourself!", opts: ["Take care of yourself!", "Take a chair yourself!", "Make sure of yourself!"], ans: 0, tip: "care of → ケアラヴ" }
    ];

    const P34_SLOT_PATTERNS = [
      { frame: 'I want to ___', icon: '🎯', vars: [
        { cue: '肯定：日本を訪れる', en: 'I want to visit Japan.' },
        { cue: '否定：今日は行かない', en: "I don't want to go today." },
        { cue: '疑問：何を食べたい？', en: 'What do you want to eat?' },
        { cue: '過去：それを試したかった', en: 'I wanted to try it.' }
      ]},
      { frame: 'Could you ___?', icon: '🤝', vars: [
        { cue: '依頼：ドアを開ける', en: 'Could you open the door?' },
        { cue: '依頼：もう一度言う', en: 'Could you say that again?' },
        { cue: '依頼：写真を撮ってくれる', en: 'Could you take a picture?' },
        { cue: '丁寧：ゆっくり話す', en: 'Could you speak more slowly?' }
      ]},
      { frame: "I'm thinking about ___ing", icon: '💭', vars: [
        { cue: '肯定：新しい本を買う', en: "I'm thinking about buying a new book." },
        { cue: '肯定：英語を毎日勉強する', en: "I'm thinking about studying English every day." },
        { cue: '疑問：どこへ行くか考え中？', en: 'Where are you thinking about going?' },
        { cue: '過去：クラブに入るか考えていた', en: 'I was thinking about joining the club.' }
      ]},
      { frame: 'Have you ever ___?', icon: '🌍', vars: [
        { cue: '疑問：海外へ行ったことは？', en: 'Have you ever been abroad?' },
        { cue: '疑問：寿司を食べたことは？', en: 'Have you ever eaten sushi?' },
        { cue: '否定：一度も見たことがない', en: 'I have never seen snow.' },
        { cue: '肯定：2回行ったことがある', en: 'I have been there twice.' }
      ]},
      { frame: 'It takes [時間] to ___', icon: '⏱️', vars: [
        { cue: '肯定：駅まで10分かかる', en: 'It takes ten minutes to walk to the station.' },
        { cue: '疑問：どのくらいかかる？', en: 'How long does it take to get there?' },
        { cue: '過去：2時間かかった', en: 'It took two hours to finish it.' },
        { cue: '否定：長くはかからない', en: "It doesn't take long to cook." }
      ]},
      { frame: "I'm glad (that) ___", icon: '😊', vars: [
        { cue: '肯定：あなたに会えて嬉しい', en: "I'm glad to see you." },
        { cue: '肯定：気に入ってくれて嬉しい', en: "I'm glad that you like it." },
        { cue: '肯定：晴れてよかった', en: "I'm glad it is sunny today." },
        { cue: '過去：勝てて嬉しかった', en: 'I was glad that we won.' }
      ]},
      { frame: 'Do you know [疑問詞] ___?', icon: '🔎', vars: [
        { cue: '疑問：駅がどこか知ってる？', en: 'Do you know where the station is?' },
        { cue: '疑問：何時に始まるか知ってる？', en: 'Do you know what time it starts?' },
        { cue: '否定：なぜ彼が来なかったか知らない', en: "I don't know why he didn't come." },
        { cue: '疑問：誰がこれを書いたか知ってる？', en: 'Do you know who wrote this?' }
      ]},
      { frame: 'I used to ___', icon: '🕰️', vars: [
        { cue: '肯定：昔サッカーをしていた', en: 'I used to play soccer.' },
        { cue: '肯定：昔大阪に住んでいた', en: 'I used to live in Osaka.' },
        { cue: '否定：昔はコーヒーを飲まなかった', en: "I didn't use to drink coffee." },
        { cue: '疑問：昔ピアノを弾いていた？', en: 'Did you use to play the piano?' }
      ]},
      { frame: 'You should ___', icon: '💡', vars: [
        { cue: '助言：もっと休むべき', en: 'You should take a rest.' },
        { cue: '否定：夜更かしすべきでない', en: "You shouldn't stay up late." },
        { cue: '疑問：何を持っていくべき？', en: 'What should I bring?' },
        { cue: '助言：このラーメンを試すべき', en: 'You should try this ramen.' }
      ]},
      { frame: 'The reason why ___ is ...', icon: '🧠', vars: [
        { cue: '理由：好きな理由は楽しいから', en: 'The reason I like it is that it is fun.' },
        { cue: '理由：遅れた理由は電車が遅れたから', en: 'The reason I was late is that the train was delayed.' },
        { cue: '理由：英語を学ぶ理由は世界で話したいから', en: 'The reason I study English is to talk with people worldwide.' },
        { cue: '質問：どうしてそう思うの？', en: 'What is the reason you think so?' }
      ]},
      { frame: 'I feel like ___ing', icon: '✨', vars: [
        { cue: '気分：アイスを食べたい気分', en: 'I feel like eating ice cream.' },
        { cue: '気分：映画を見たい気分', en: 'I feel like watching a movie.' },
        { cue: '否定：今日は外出したくない気分', en: "I don't feel like going out today." },
        { cue: '疑問：何を食べたい気分？', en: 'What do you feel like eating?' }
      ]},
      { frame: 'Would you mind ___ing?', icon: '🙏', vars: [
        { cue: '丁寧：窓を開けてもいい？', en: 'Would you mind opening the window?' },
        { cue: '丁寧：少し待ってもらえる？', en: 'Would you mind waiting a minute?' },
        { cue: '返答：全然かまいませんよ', en: 'Not at all. Go ahead!' },
        { cue: '丁寧：ここに座ってもいい？', en: 'Would you mind if I sit here?' }
      ]},
      { frame: 'I am looking forward to ___', icon: '🎉', vars: [
        { cue: '楽しみ：あなたに会うのが楽しみ', en: 'I am looking forward to seeing you.' },
        { cue: '楽しみ：夏休みが楽しみ', en: 'I am looking forward to summer vacation.' },
        { cue: '楽しみ：返事を楽しみにしています', en: 'I am looking forward to hearing from you.' },
        { cue: '楽しみ：週末が楽しみ', en: 'I am looking forward to the weekend.' }
      ]},
      { frame: 'It is [形容詞] for me to ___', icon: '🪜', vars: [
        { cue: '肯定：早起きするのは大変だ', en: 'It is hard for me to get up early.' },
        { cue: '肯定：英語を話すのは面白い', en: 'It is exciting for me to speak English.' },
        { cue: '否定：一人でやるのは簡単じゃない', en: "It isn't easy for me to do it alone." },
        { cue: '疑問：毎日練習するのは大切？', en: 'Is it important to practice every day?' }
      ]},
      { frame: 'How about ___ing?', icon: '🎈', vars: [
        { cue: '提案：一緒に昼食はどう？', en: 'How about having lunch together?' },
        { cue: '提案：少し休憩はどう？', en: 'How about taking a short break?' },
        { cue: '質問返し：あなたはどう？', en: 'I love music. How about you?' },
        { cue: '提案：公園を歩くのはどう？', en: 'How about walking in the park?' }
      ]},
      { frame: 'I have been ___ing for ...', icon: '📆', vars: [
        { cue: '継続：3年間英語を勉強している', en: 'I have been studying English for three years.' },
        { cue: '継続：10分間待っている', en: 'I have been waiting for ten minutes.' },
        { cue: '疑問：どれくらい住んでいるの？', en: 'How long have you been living here?' },
        { cue: '継続：朝からずっと雨が降っている', en: 'It has been raining since this morning.' }
      ]},
      { frame: 'Let me ___', icon: '💬', vars: [
        { cue: 'つなぎ：ちょっと考えさせて', en: 'Let me think for a second.' },
        { cue: '申し出：手伝わせて', en: 'Let me help you with that.' },
        { cue: '確認：確認させてね', en: 'Let me check my schedule.' },
        { cue: '説明：別の言い方で言わせて', en: 'Let me put it another way.' }
      ]},
      { frame: 'What makes ___ [形容詞]?', icon: '🌟', vars: [
        { cue: '肯定：音楽は私を元気にする', en: 'Music makes me happy.' },
        { cue: '肯定：この映画は私をワクワクさせた', en: 'This movie made me excited.' },
        { cue: '疑問：何があなたを笑顔にする？', en: 'What makes you smile?' },
        { cue: '肯定：毎日続けることで上手くなる', en: 'Daily practice makes you stronger.' }
      ]}
    ];

    const P34_MARATHON_PHASES = [
      { name: '① Icebreaker',
        partnerAnswers: [
          "I'm from Seattle! It rains a lot, but the coffee and nature are amazing.",
          "My week has been super busy, but I went to a nice cafe yesterday!",
          "I'm doing great today, thanks for asking! I just had a big breakfast.",
          "It's been sunny and warm here, so I went for a walk in the park."
        ],
        prompts: [
          { q: "Hi! Nice to meet you! Where are you from, and what's it like there?", hint: "I'm from ... It's a ... place. How about you?" },
          { q: "How has your week been so far? Anything fun happen?", hint: "It's been pretty good! Yesterday I ... What about you?" },
          { q: "What's the weather like where you live right now? Do you like this season?", hint: "It's sunny/cool today. I like ... because ... How about you?" },
          { q: "Are you a student, or what keeps you busy these days?", hint: "I'm a student, and lately I'm busy with ... What about you?" },
          { q: "If I visit your town for one day, what's the first thing I should see?", hint: "You should definitely visit ... because ... Where are you from?" },
          { q: "Did you have a good weekend? What did you do?", hint: "Yes! On Sunday I ... with my friends. How was your weekend?" },
          { q: "Are you an early bird or a night owl? What time do you usually wake up?", hint: "I'm a ... I usually wake up at ... How about you?" },
          { q: "What's something small that made you smile recently?", hint: "Recently, ... made me really happy! What about you?" },
          { q: "Do you prefer staying indoors or going outside on your days off?", hint: "I prefer ... because ... Which do you prefer?" },
          { q: "How do you usually get around your town—by train, bike, or on foot?", hint: "I usually go by ... because it's convenient. How about you?" }
        ]
      },
      { name: '② Daily Life',
        partnerAnswers: [
          "After work, I usually cook dinner and listen to podcasts to relax.",
          "I always try to drink water first thing in the morning and stretch for ten minutes.",
          "Honestly, I spend too much time on my phone, so I'm trying to read more books!",
          "My favorite part of the day is evening when I can finally chill with some music."
        ],
        prompts: [
          { q: "What do you usually do on a typical weekday after school or work?", hint: "Usually I ... and then I ... Do you have a routine?" },
          { q: "What is your favorite part of the day, and why?", hint: "My favorite part is ... because I can ... What about you?" },
          { q: "What did you eat for breakfast or lunch today?", hint: "Today I had ... It was delicious! What did you eat?" },
          { q: "Do you help with any chores at home, like cooking or cleaning?", hint: "Yes, I sometimes ... at home. Do you like cooking?" },
          { q: "How do you relax when you feel tired after a long day?", hint: "When I'm tired, I usually ... It helps me relax. How about you?" },
          { q: "What's one habit you want to start or improve this month?", hint: "I want to start ... every day because ... Do you have any goals?" },
          { q: "Do you like studying or working alone, or with other people?", hint: "I prefer working ... because ... How about you?" },
          { q: "How many hours of sleep do you usually get? Is it enough?", hint: "I usually sleep about ... hours, so ... How about you?" },
          { q: "What's the first thing you check when you wake up in the morning?", hint: "First, I check ... and then I ... What do you do first?" },
          { q: "Do you keep a schedule or to-do list, or just go with the flow?", hint: "I usually ... because it helps me ... Which type are you?" }
        ]
      },
      { name: '③ Hobbies',
        partnerAnswers: [
          "I'm really into photography and hiking—I love taking pictures of mountains.",
          "Lately I've been watching sci-fi movies and playing indie games on weekends.",
          "I listen to pop and jazz music almost every day while walking!",
          "I started learning how to bake bread last year, and it's surprisingly fun."
        ],
        prompts: [
          { q: "What do you enjoy doing in your free time? How did you get into it?", hint: "I'm really into ... because ... What do you do for fun?" },
          { q: "Have you watched any good movies, anime, or videos lately?", hint: "Recently I watched ... It was ... Do you have any recommendations?" },
          { q: "What kind of music do you listen to when you want to feel energized?", hint: "I love listening to ... because ... What kind of music do you like?" },
          { q: "Do you play any sports or follow any teams?", hint: "I play / watch ... It's exciting because ... Do you play sports?" },
          { q: "Are you into video games or board games? Which one is your favorite?", hint: "My favorite game is ... because ... Do you play games?" },
          { q: "If you had a whole free day with zero homework or work, what would you do?", hint: "I would spend the whole day ... What would you do?" },
          { q: "Have you read any interesting books or manga recently?", hint: "Yes, I read ... It's about ... Do you like reading?" },
          { q: "Is there a new hobby or skill you'd love to try someday?", hint: "Someday I'd love to try ... because ... How about you?" },
          { q: "Do you like taking photos, drawing, or making things?", hint: "I like ... because it's creative! What about you?" },
          { q: "Who is a musician, athlete, or creator you really admire?", hint: "I really admire ... because ... Who do you look up to?" }
        ]
      },
      { name: '④ Food & Travel',
        partnerAnswers: [
          "I'm crazy about ramen and sushi! I'd love to try authentic okonomiyaki in Osaka too.",
          "My dream destination is Italy because I want to eat fresh pasta and see Rome.",
          "I love spicy food, especially Thai curry, though sometimes it's too hot for me!",
          "I prefer train travel because you can look out the window and relax."
        ],
        prompts: [
          { q: "If a friend visits Japan for the first time, what food should they try?", hint: "They should definitely try ... because ... What's your favorite food?" },
          { q: "If you could travel anywhere in the world next month, where would you go?", hint: "I'd love to visit ... because I want to ... Where would you go?" },
          { q: "Do you prefer sweet snacks or salty snacks? Give me an example!", hint: "I prefer ... snacks, especially ... How about you?" },
          { q: "What is the best trip or school excursion you have ever taken?", hint: "My best trip was to ... We ... Where did you enjoy visiting?" },
          { q: "Can you cook any dishes by yourself? What's your specialty?", hint: "I can make ... It's easy and tasty! What can you cook?" },
          { q: "Would you rather go to the beach or the mountains for a vacation?", hint: "I'd rather go to the ... because ... Which do you prefer?" },
          { q: "Is there any food you disliked as a kid but love now?", hint: "When I was younger, I didn't like ..., but now ... How about you?" },
          { q: "What kind of souvenirs do you like buying when you travel?", hint: "I usually buy ... for my family and friends. What about you?" },
          { q: "Do you like trying foreign food? Which country's cuisine interests you?", hint: "I'd love to try ... food because ... What's your favorite cuisine?" },
          { q: "If you could live in another country for one year, which country would you pick?", hint: "I'd pick ... because I want to experience ... How about you?" }
        ]
      },
      { name: '⑤ Opinions',
        partnerAnswers: [
          "I think smartphones are super helpful, as long as we take breaks from screens!",
          "In my opinion, talking with people is the fastest way to learn because you have to react in real time.",
          "I believe AI will become a great personal tutor, but human teachers still matter a lot.",
          "I'd say both have pros and cons, so finding a good balance is the key."
        ],
        prompts: [
          { q: "Do you think smartphones make our lives better or busier? Why?", hint: "I think they ... First, ... Second, ... What do you think?" },
          { q: "Which is better for learning English: watching videos or talking with people?", hint: "In my opinion, ... is better because ... How do you learn?" },
          { q: "Do you think students should have less homework? Why or why not?", hint: "I think ... because ... What's your opinion?" },
          { q: "Is it better to live in a big city or in the countryside?", hint: "I think living in ... is better because ... Where do you want to live?" },
          { q: "Do you think AI and robots will help people in the future?", hint: "Yes, I believe AI will ... For example, ... What do you think?" },
          { q: "Should schools let students use tablets for all classes instead of paper notebooks?", hint: "In my view, ... because ... How do you feel about it?" },
          { q: "What do you think is the most important quality in a good friend?", hint: "I think being ... is the most important because ... What about you?" },
          { q: "Do you think everyone should learn a second language? Why?", hint: "Yes, because it lets you ... What do you think?" },
          { q: "Is reading paper books better than reading e-books on a screen?", hint: "I prefer ... because ... Which one do you like better?" },
          { q: "What can we do in our daily lives to protect the environment?", hint: "We can ... and ... That's an easy way to help. What do you do?" }
        ]
      },
      { name: '⑥ Wrap-up & Dreams',
        partnerAnswers: [
          "My big goal this year is to travel to three new places and make friends from around the world!",
          "In five years, I hope to be working on creative projects that help people communicate.",
          "I had an awesome time chatting with you too! Your English was super natural and fun to listen to.",
          "Definitely! Let's chat again soon—keep up the amazing work with your English!"
        ],
        prompts: [
          { q: "Time flies! What's one goal you want to achieve this year?", hint: "My goal is to ... so I'm ... every day. What's yours?" },
          { q: "What kind of job or dream do you have for the future?", hint: "In the future, I'd like to ... because ... What's your dream?" },
          { q: "If you could speak English fluently tomorrow, what's the first thing you'd do?", hint: "First, I would ... and then ... What would you do?" },
          { q: "Who has inspired you the most in your life so far?", hint: "My ... inspired me because ... Who inspired you?" },
          { q: "What's one thing you're really looking forward to in the next few months?", hint: "I'm really looking forward to ... because ... How about you?" },
          { q: "If you could give one piece of advice to your younger self, what would it be?", hint: "I would tell myself to ... What about you?" },
          { q: "What makes you feel most proud of yourself?", hint: "I feel proud when I ... How about you?" },
          { q: "If you won a free round-the-world ticket, who would you take with you?", hint: "I would take ... because ... Who would you choose?" },
          { q: "What new English phrase or topic did you enjoy talking about today?", hint: "I enjoyed talking about ... because ... How about you?" },
          { q: "It was so great talking with you! Shall we stay in touch and chat again?", hint: "Yes, I really enjoyed talking with you too! Let's stay in touch!" }
        ]
      }
    ];

    const P34_MARATHON_HELPERS = [
      "Wait, let me think for a second...",
      "That's a great question!",
      "In other words, ...",
      "Because ...",
      "For example, ...",
      "How about you?",
      "Really? Why do you think so?",
      "That sounds awesome!"
    ];

    const P47_REFLEX_ITEMS = [{"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Excuse me! → 0.5秒で返す", "en": "Yes, how can I help you?", "cue": "Excuse me!", "icon": "🙋"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Long time no see! → 0.5秒で返す", "en": "I know! How have you been?", "cue": "Long time no see!", "icon": "👋"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Thanks a million! → 0.5秒で返す", "en": "Anytime! Happy to help.", "cue": "Thanks a million!", "icon": "😊"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: I'm so sorry I'm late! → 0.5秒で返す", "en": "No worries! I just got here too.", "cue": "I'm so sorry I'm late!", "icon": "⏰"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: How's it going? → 0.5秒で返す", "en": "Pretty good! How about you?", "cue": "How's it going?", "icon": "😄"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Guess what! → 0.5秒で返す", "en": "What? Tell me!", "cue": "Guess what!", "icon": "🤩"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Are you free this Sunday? → 0.5秒で返す", "en": "Let me check my schedule.", "cue": "Are you free this Sunday?", "icon": "📅"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Would you like some coffee? → 0.5秒で返す", "en": "Yes, please. That sounds great!", "cue": "Would you like some coffee?", "icon": "☕"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: I passed the exam! → 0.5秒で返す", "en": "Congratulations! I'm so proud of you!", "cue": "I passed the exam!", "icon": "🎉"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: I caught a bad cold. → 0.5秒で返す", "en": "Oh no! Take care and get well soon.", "cue": "I caught a bad cold.", "icon": "🤒"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Could you speak a bit slower? → 0.5秒で返す", "en": "Of course! Sorry about that.", "cue": "Could you speak a bit slower?", "icon": "🐢"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: What do you mean by that? → 0.5秒で返す", "en": "In other words, it's really easy.", "cue": "What do you mean by that?", "icon": "💡"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Have a safe trip home! → 0.5秒で返す", "en": "Thanks! I'll text you when I arrive.", "cue": "Have a safe trip home!", "icon": "✈️"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Do you mind if I sit here? → 0.5秒で返す", "en": "Not at all! Go right ahead.", "cue": "Do you mind if I sit here?", "icon": "💺"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Which one do you recommend? → 0.5秒で返す", "en": "I'd definitely go with this one.", "cue": "Which one do you recommend?", "icon": "👍"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: I'm nervous about tomorrow. → 0.5秒で返す", "en": "You've got this! Don't worry.", "cue": "I'm nervous about tomorrow.", "icon": "💪"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Shall we split the bill? → 0.5秒で返す", "en": "Sure! How much is my share?", "cue": "Shall we split the bill?", "icon": "💳"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: Wait, I forgot my umbrella! → 0.5秒で返す", "en": "No problem, we can share mine.", "cue": "Wait, I forgot my umbrella!", "icon": "☔"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: What are you up to tonight? → 0.5秒で返す", "en": "Nothing special, just relaxing at home.", "cue": "What are you up to tonight?", "icon": "🌙"}, {"cat": "会話反射(英→英)", "jp": "🗣️ 相手: See you next week! → 0.5秒で返す", "en": "See you! Have a great weekend!", "cue": "See you next week!", "icon": "✨"}];

  const exported = {
    TM_SCENES,
    TM_QUIZ_BANK,
    TM_PP_LIST,
    KM_VISUAL_LESSONS,
    FL_FLASH_ITEMS,
    FL_SHADOW_ITEMS,
    FL_CONV_ITEMS,
    P5_ROLEPLAY_SCENARIOS,
    P5_ADV_DRILLS,
    P7_EXTRA_ROLEPLAYS,
    P9_DIAG_QS,
    P10_EXTRA_VISUALS,
    p11Flash,
    p11Shadow,
    p11Conv,
    P13_PRON_CLINIC,
    P14_EXTRA_ROLEPLAYS,
    P18_DEFAULT_CUES,
    P18_EXTRA_FLASH,
    P18_EXTRA_SHADOW,
    P18_EXTRA_RP,
    P18_RALLY_PROMPTS,
    P24_EXTRA_PHRASAL,
    P24_EXTRA_RALLY,
    P24_REACTIONS,
    P28_LINK_QUIZ,
    P43_LINK_SPOKEN_MAP,
    P31_EXTRA_CONV,
    P31_LONG_SHADOW,
    P31_EXTRA_PRON,
    P34_EXTRA_LINK_QUIZ,
    P34_SLOT_PATTERNS,
    P34_MARATHON_PHASES,
    P34_MARATHON_HELPERS,
    P47_REFLEX_ITEMS
  };
  if (typeof window !== 'undefined') window.EIGO_FLOW_FLUENCY_DATA = exported;
  if (typeof globalThis !== 'undefined') globalThis.EIGO_FLOW_FLUENCY_DATA = exported;
})();
