// 役割: Phase 29〜32の単語重複解消・誤答解説拡張・英検SVG場面描画・例文統合・英作文文法チェッカーを担当する
// 公開する関数: window.EigoFlowPinnacleDrill (create, p32AnalyzeWriting)
// 依存先: window.EIGO_FLOW_EIKEN_EXTRA, window.EIGO_FLOW_FLUENCY_DATA, window.EigoFlowApp
(function (global) {
  'use strict';

  function create(app) {
    const {
      $, el, sfx, saveData, soundAllowed, toast, kmState
    } = app;

    // PHASE 29-32: PINNACLE AUDIT UPGRADE (P0 + P1 + P2 + P3 COMPLETE)
    // =========================================================================

    // --- [P0] Deduplicate EIKEN5_FULL_VOCAB (remove 8 duplicate entries cleanly & sync category counts) ---
    (() => {
      if (typeof app.EIKEN5_FULL_VOCAB !== 'undefined' && Array.isArray(app.EIKEN5_FULL_VOCAB)) {
        const seen = new Set();
        app.EIKEN5_FULL_VOCAB.forEach(cat => {
          if (!Array.isArray(cat.items)) return;
          cat.items = cat.items.filter(it => {
            const k = String(it[0] || '').toLowerCase().trim();
            if (!k || seen.has(k)) return false;
            seen.add(k);
            return true;
          });
          if (typeof cat.name === 'string') {
            cat.name = cat.name.replace(/（\d+語）/, `（${cat.items.length}語）`);
          }
        });
      }
    })();

    // --- [P1-A] Authentic Full-Length Reading Passages (Grade 5 +2, Grade 4 +3 [120-165w], Grade 3 +3 [150-220w]) ---
    const P30_EXTRA_READINGS = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P30_EXTRA_READINGS) || {};
    ['5', '4', '3'].forEach(g => {
      if (app.EIKEN_EXAM_DATA[g] && Array.isArray(app.EIKEN_EXAM_DATA[g].reading)) {
        P30_EXTRA_READINGS[g].forEach(r => {
          if (!app.EIKEN_EXAM_DATA[g].reading.some(x => x.id === r.id)) {
            app.EIKEN_EXAM_DATA[g].reading.push(r);
          }
        });
      }
    });

    // --- [P1-B] +45 Short 4-Choice Questions (15 per grade -> 45/grade, 135 total!) ---
    const P30_EXTRA_VOCAB_MC = (window.EIGO_FLOW_EIKEN_EXTRA && window.EIGO_FLOW_EIKEN_EXTRA.P30_EXTRA_VOCAB_MC) || {};
    ['5', '4', '3'].forEach(g => {
      if (app.EIKEN_EXAM_DATA[g] && Array.isArray(app.EIKEN_EXAM_DATA[g].vocab)) {
        P30_EXTRA_VOCAB_MC[g].forEach(q => {
          if (!app.EIKEN_EXAM_DATA[g].vocab.some(x => x.id === q.id)) {
            app.EIKEN_EXAM_DATA[g].vocab.push(q);
          }
        });
      }
    });

    // --- [P1-C] Pinpoint Wrong-Choice Dictionary (100% coverage for all 135 4-choice questions) ---
    const P30_OPT_DICT = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.P30_OPT_DICT) || {};

    const _p30VocabLookup = (() => {
      const m = Object.assign({}, P30_OPT_DICT);
      const banks = [
        typeof app.EIKEN5_FULL_VOCAB !== 'undefined' ? app.EIKEN5_FULL_VOCAB : [],
        typeof app.EIKEN4_FULL_VOCAB !== 'undefined' ? app.EIKEN4_FULL_VOCAB : [],
        typeof app.EIKEN3_FULL_VOCAB !== 'undefined' ? app.EIKEN3_FULL_VOCAB : []
      ];
      banks.forEach(b => b.forEach(c => (c.items || []).forEach(it => {
        const k = String(it[0] || '').toLowerCase().trim();
        if (k && !m[k]) m[k] = it[1];
      })));
      return m;
    })();

    app.wrapFn('p20BuildWrongExplain', (_origP20Wrong) => function(it, pickedOpt) {
        if (!it || !Array.isArray(it.opts)) return '';
        const base = _origP20Wrong(it, pickedOpt);
        return base || '';
      });

    // --- [P1-D] Full Inline SVG Scene Illustrations for ALL Part 1 Listening Qs (All 27 Part 1 items!) ---
    app.wrapFn('ekBuildSvgScene', (_origBuildSvgScene) => function(key) {
        const builtin = _origBuildSvgScene(key);
        if (builtin && !builtin.includes('Question Scene') && key && !String(key).startsWith('p30_')) {
          return builtin;
        }
        const themes = {
          p30_greet:  { bg: '#eff6ff', label: 'Greeting / Talk', sub: 'あいさつ・応答シーン', art: '<circle cx="64" cy="60" r="8" fill="#3b82f6"/><path d="M52 84c0-8 5-13 12-13s12 5 12 13" fill="#60a5fa"/><circle cx="88" cy="60" r="8" fill="#10b981"/><path d="M76 84c0-8 5-13 12-13s12 5 12 13" fill="#34d399"/><path d="M70 46l6-5 6 5" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"/>' },
          p30_school: { bg: '#f0fdf4', label: 'At School', sub: '学校・教室での会話', art: '<rect x="52" y="56" width="48" height="32" rx="3" fill="#fde68a" stroke="#b45309" stroke-width="2"/><polygon points="48,58 76,40 104,58" fill="#ef4444"/><rect x="70" y="70" width="12" height="18" fill="#92400e"/><rect x="57" y="62" width="9" height="8" fill="#bfdbfe"/><rect x="86" y="62" width="9" height="8" fill="#bfdbfe"/><circle cx="76" cy="52" r="4" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>' },
          p30_cafe:   { bg: '#fffbeb', label: 'Cafe / Food', sub: 'お店・食事のシーン', art: '<rect x="56" y="58" width="32" height="24" rx="4" fill="#f59e0b" stroke="#92400e" stroke-width="2"/><path d="M88 63h6a5 5 0 0 1 0 10h-6" fill="none" stroke="#92400e" stroke-width="2.5"/><ellipse cx="72" cy="85" rx="22" ry="4" fill="#cbd5e1"/><path d="M64 52c0-4 4-4 4-8M74 52c0-4 4-4 4-8" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>' },
          p30_shop:   { bg: '#fdf2f8', label: 'Shopping', sub: '買い物・値段の会話', art: '<rect x="56" y="56" width="40" height="32" rx="5" fill="#ec4899" stroke="#9d174d" stroke-width="2"/><path d="M66 56v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#9d174d" stroke-width="3"/><circle cx="68" cy="68" r="3" fill="#fbcfe8"/><circle cx="84" cy="68" r="3" fill="#fbcfe8"/><path d="M66 78h20" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>' },
          p30_time:   { bg: '#eef2ff', icon: '🗓️', label: 'Time & Schedule', sub: '時刻・予定の会話', art: '<rect x="54" y="52" width="44" height="36" rx="5" fill="#ffffff" stroke="#4f46e5" stroke-width="2.5"/><rect x="54" y="52" width="44" height="12" rx="4" fill="#4f46e5"/><line x1="65" y1="47" x2="65" y2="56" stroke="#312e81" stroke-width="3" stroke-linecap="round"/><line x1="87" y1="47" x2="87" y2="56" stroke="#312e81" stroke-width="3" stroke-linecap="round"/><rect x="61" y="70" width="7" height="5" rx="1" fill="#c7d2fe"/><rect x="72" y="70" width="7" height="5" rx="1" fill="#c7d2fe"/><rect x="83" y="70" width="7" height="5" rx="1" fill="#818cf8"/><rect x="61" y="78" width="7" height="5" rx="1" fill="#c7d2fe"/><rect x="72" y="78" width="7" height="5" rx="1" fill="#c7d2fe"/>' },
          p30_weather:{ bg: '#ecfeff', label: 'Weather / Outing', sub: '天気・お出かけ', art: '<circle cx="66" cy="60" r="11" fill="#facc15" stroke="#eab308" stroke-width="2"/><path d="M68 82h24a8 8 0 0 0 0-16 10 10 0 0 0-19-2 7 7 0 0 0-5 18z" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>' },
          p30_sport:  { bg: '#f0fdf4', label: 'Sports & Hobby', sub: 'スポーツ・部活・趣味', art: '<circle cx="76" cy="70" r="22" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><polygon points="76,61 84,67 81,76 71,76 68,67" fill="#0f172a"/><line x1="76" y1="48" x2="76" y2="61" stroke="#0f172a" stroke-width="2"/><line x1="95" y1="63" x2="84" y2="67" stroke="#0f172a" stroke-width="2"/><line x1="88" y1="87" x2="81" y2="76" stroke="#0f172a" stroke-width="2"/><line x1="64" y1="87" x2="71" y2="76" stroke="#0f172a" stroke-width="2"/><line x1="57" y1="63" x2="68" y2="67" stroke="#0f172a" stroke-width="2"/>' },
          p30_travel: { bg: '#f5f3ff', label: 'Station / Travel', sub: '駅・道案内・旅行', art: '<rect x="56" y="48" width="40" height="34" rx="7" fill="#7c3aed" stroke="#4c1d95" stroke-width="2"/><rect x="62" y="54" width="28" height="14" rx="3" fill="#ddd6fe"/><circle cx="65" cy="75" r="3" fill="#fde047"/><circle cx="87" cy="75" r="3" fill="#fde047"/><line x1="60" y1="88" x2="92" y2="88" stroke="#475569" stroke-width="3" stroke-linecap="round"/>' },
          p30_home:   { bg: '#fff7ed', label: 'At Home', sub: '家・家族との会話', art: '<polygon points="50,68 76,44 102,68" fill="#ea580c"/><rect x="57" y="66" width="38" height="24" rx="2" fill="#ffedd5" stroke="#c2410c" stroke-width="2"/><rect x="71" y="74" width="10" height="16" fill="#9a3412"/><rect x="61" y="71" width="7" height="7" fill="#93c5fd"/><rect x="84" y="71" width="7" height="7" fill="#93c5fd"/>' }
        };
        const t = themes[key] || themes.p30_greet;
        return `<svg viewBox="0 0 360 140" width="360" height="140" role="img" aria-label="${t.label}" style="background:#f8fafc;border-radius:12px;">
          <rect x="8" y="8" width="344" height="124" rx="14" fill="${t.bg}" stroke="#cbd5e1" stroke-width="1.5"/>
          <circle cx="76" cy="70" r="34" fill="#ffffff" stroke="#94a3b8" stroke-width="2"/>
          ${t.art}
          <rect x="128" y="28" width="204" height="44" rx="12" fill="#ffffff" stroke="#64748b" stroke-width="1.5"/>
          <polygon points="128,50 116,58 128,62" fill="#ffffff" stroke="#64748b" stroke-width="1.5"/>
          <text x="230" y="55" text-anchor="middle" font-size="14" font-weight="bold" fill="#0f172a">${t.label}</text>
          <text x="230" y="98" text-anchor="middle" font-size="12" font-weight="bold" fill="#475569">${t.sub}</text>
          <text x="230" y="116" text-anchor="middle" font-size="10" fill="#64748b">第1部：イラスト場面を想像して応答を選ぼう</text>
        </svg>`;
      });

    // Assign SVG scene keys to all Part 1 listening items that don't have one yet
    ['5', '4', '3'].forEach(g => {
      const ls = app.EIKEN_EXAM_DATA[g]?.listening || [];
      ls.forEach(q => {
        if (!q.scene && String(q.part || '').includes('第1部')) {
          const txt = ((q.audio || '') + ' ' + (q.script || '')).toLowerCase();
          if (/clock|time|o'clock|morning|sunday|weekend|when/.test(txt)) q.scene = 'p30_time';
          else if (/rain|sunny|weather|hot|cold|park|picnic/.test(txt)) q.scene = 'p30_weather';
          else if (/school|class|teacher|homework|library|math|test/.test(txt)) q.scene = 'p30_school';
          else if (/eat|drink|coffee|cake|lunch|dinner|hungry|tea|pizza/.test(txt)) q.scene = 'p30_cafe';
          else if (/buy|how much|dollar|yen|shop|bag|shirt|store/.test(txt)) q.scene = 'p30_shop';
          else if (/soccer|tennis|swim|music|guitar|game|movie|sport/.test(txt)) q.scene = 'p30_sport';
          else if (/station|bus|train|turn left|way to|airport|trip/.test(txt)) q.scene = 'p30_travel';
          else if (/mother|father|home|room|dog|cat|sister|brother/.test(txt)) q.scene = 'p30_home';
          else q.scene = 'p30_greet';
        }
      });
    });

    // --- [P1-E] Grade 3 High-Frequency Idioms & Vocabulary Expansion (+42 items -> 1,240 unique) + Mini Examples & Syllables ---
    if (typeof app.EIKEN3_FULL_VOCAB !== 'undefined' && Array.isArray(app.EIKEN3_FULL_VOCAB)) {
      if (!app.EIKEN3_FULL_VOCAB.some(c => c.cat === 'g3_idioms_p30')) {
        const existingG3 = new Set();
        [app.EIKEN5_FULL_VOCAB, app.EIKEN4_FULL_VOCAB, app.EIKEN3_FULL_VOCAB].forEach(b => (b||[]).forEach(c => (c.items||[]).forEach(it => existingG3.add(String(it[0]||'').toLowerCase().trim()))));
        // Phase 46: Expand EIKEN4 & EIKEN3 to ~2,000+ cumulative words (zero duplicates)
    const P46_G4_EXTRA = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.P46_G4_EXTRA) || [];
    const P46_G3_EXTRA = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.P46_G3_EXTRA) || [];
    try {
      const seen46 = new Set([
        ...app.EIKEN5_FULL_VOCAB.flatMap(c => c.items.map(i => String(i[0]).toLowerCase().trim())),
        ...app.EIKEN4_FULL_VOCAB.flatMap(c => c.items.map(i => String(i[0]).toLowerCase().trim())),
        ...app.EIKEN3_FULL_VOCAB.flatMap(c => c.items.map(i => String(i[0]).toLowerCase().trim()))
      ]);
      const pushSafe = (targetBank, cats) => {
        cats.forEach(c => {
          const fresh = c.items.filter(it => {
            const k = String(it[0]).toLowerCase().trim();
            if (seen46.has(k)) return false;
            seen46.add(k);
            return true;
          });
          if (fresh.length) targetBank.push({ cat: c.cat, name: c.name.replace(/（\d+語）/, `（${fresh.length}語）`), items: fresh });
        });
      };
      pushSafe(app.EIKEN4_FULL_VOCAB, P46_G4_EXTRA);
      pushSafe(app.EIKEN3_FULL_VOCAB, P46_G3_EXTRA);
    } catch (_) {}

    const rawG3Idioms = [
            ['be interested in', '〜に興味がある'], ['be proud of', '〜を誇りに思う'], ['be famous for', '〜で有名だ'],
            ['be full of', '〜でいっぱいだ'], ['be made of', '〜で作られている'], ['be covered with', '〜で覆われている'],
            ['take care of', '〜の世話をする'], ['take part in', '〜に参加する'], ['look forward to', '〜を楽しみに待つ'],
            ['look for', '〜を探す'], ['look after', '〜の面倒を見る'], ['find out', '〜を見つけ出す・知る'],
            ['give up', 'あきらめる'], ['pick up', '〜を拾う・迎えに行く'], ['put off', '〜を延期する'],
            ['turn off', '〜を消す'], ['turn on', '〜をつける'], ['grow up', '成長する'],
            ['wake up', '目が覚める'], ['hurry up', '急ぐ'], ['cheer up', '元気を出す'],
            ['at first', '最初は'], ['at last', 'ついに'], ['for example', 'たとえば'],
            ['in fact', '実は'], ['in the future', '将来'], ['of course', 'もちろん'],
            ['on time', '時間通りに'], ['a lot of', 'たくさんの'], ['a few', '少しの（数）'],
            ['instead of', '〜の代わりに'], ['because of', '〜のおかげで・せいで'], ['such as', '〜のような'],
            ['according to', '〜によると'], ['as soon as', '〜するとすぐに'], ['even though', '〜だけれども'],
            ['environment', '環境'], ['volunteer', 'ボランティア'], ['community', '地域社会'],
            ['used to', '以前は〜したものだ'], ['be able to', '〜することができる'], ['each other', 'お互いに'],
            ['by oneself', 'ひとりで'], ['all over the world', '世界中で'], ['have a good time', '楽しい時間を過ごす']
          ];
        const uniqG3 = rawG3Idioms.filter(it => !existingG3.has(String(it[0]||'').toLowerCase().trim()));
        app.EIKEN3_FULL_VOCAB.push({
          cat: 'g3_idioms_p30',
          name: `🔥 3級満点・超頻出熟語パック（${uniqG3.length}語）`,
          items: uniqG3
        });
      }
    }

    function p30SyllableHint(word) {
      const w = String(word || '').trim();
      if (!w || w.includes(' ') || w.length <= 4) return '';
      if (typeof app.kmSyllabifyWord === 'function') {
        return app.kmSyllabifyWord(w);
      }
      const low = w.toLowerCase();
      const chunks = low.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?=[^aeiouy]))?/gi);
      if (!chunks || chunks.length < 2) return '';
      const joined = chunks.join('');
      const tail = low.slice(joined.length);
      if (tail) chunks[chunks.length - 1] += tail;
      if (chunks.length >= 2 && chunks[chunks.length - 1].length === 1) {
        chunks[chunks.length - 2] += chunks.pop();
      }
      return chunks.length >= 2 ? chunks.join('・') : '';
    }

    // Phase 46: Natural Collocation-Aware Example Engine (Zero Awkward Mechanical Templates)
    const P46_NEG_OR_CAREFUL_VERBS = new Set([
      'forget','damage','destroy','lose','miss','fail','hate','fear','complain','worry','cry','die','break','drop','hurt',
      'avoid','refuse','abandon','accuse','blame','bleed','bother','cheat','collapse','condemn','confuse','cough','crash',
      'decay','deceive','defeat','delay','deny','depress','deprive','disagree','disappoint','discard','discourage','dismiss',
      'disrupt','distort','distract','disturb','doubt','drown','embarrass','envy','exhaust','expel','expire','explode',
      'forbid','interrupt','lie','neglect','offend','overlook','panic','pollute','punish','quit','regret','reject','rob',
      'ruin','scare','scream','shiver','slip','sneeze','snore','spill','spit','spoil','starve','steal','sting','stumble',
      'suffer','tease','tremble','trick','trip','waste','yell'
    ]);
    const P46_TRANSITIVE_SAFE = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.P46_TRANSITIVE_SAFE) || new Set();
    const P46_STATE_OR_ADJ_PERSON = new Set([
      'afraid','alive','alone','angry','anxious','asleep','awake','blind','bold','brave','busy','calm','careful','careless',
      'cheerful','clever','clumsy','confident','curious','deaf','delighted','dizzy','eager','elderly','excited','familiar',
      'famous','fond','foolish','fortunate','frank','friendly','frightened','furious','generous','gentle','gifted','glad',
      'grateful','greedy','guilty','handsome','happy','healthy','helpful','helpless','homesick','honest','humble','hungry',
      'ill','innocent','intelligent','interested','jealous','jolly','joyful','keen','kind','lazy','lonely','loyal','lucky',
      'mad','mature','mean','merry','miserable','modest','naughty','nervous','patient','pleased','polite','proud','punctual',
      'puzzled','ready','rich','sad','satisfied','scared','selfish','serious','shy','sick','sleepy','smart','sorry','strong',
      'surprised','talented','thirsty','tired','upset','weak','wise','worried','young'
    ]);
    const P46_IDIOM_EX = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.P46_IDIOM_EX) || {};

    const P266_SPECIAL_EX = {
      able: { en: 'She is able to speak English well.', ja: '彼女は英語を上手に話すことができます。' },
      depend: { en: 'It depends on the weather.', ja: 'それは天気次第です。' },
      accept: { en: 'I am happy to accept your kind offer.', ja: 'あなたの親切な申し出を喜んで受け入れます。' },
      agree: { en: 'I agree with your idea.', ja: 'あなたの考えに賛成です。' },
      appear: { en: 'A bright star appeared in the sky.', ja: '空に明るい星が現れました。' },
      arrive: { en: 'We will arrive at the station soon.', ja: 'もうすぐ駅に到着します。' },
      belong: { en: 'This book belongs to my sister.', ja: 'この本は私の姉のものです。' },
      complain: { en: 'He did not complain about the noise.', ja: '彼はその騒音について不平を言いませんでした。' },
      disappear: { en: 'The dark clouds disappeared quickly.', ja: '暗い雲はすぐに消えました。' },
      escape: { en: 'The small bird escaped from the cage.', ja: 'その小鳥はかごから逃げました。' },
      exist: { en: 'Many rare animals exist in this forest.', ja: 'この森には珍しい動物がたくさん存在します。' },
      fail: { en: 'Do not be afraid to fail.', ja: '失敗することを恐れないでください。' },
      follow: { en: 'Please follow the safety rules.', ja: '安全ルールに従ってください。' },
      happen: { en: 'Good things happen when you keep trying.', ja: '続けていると良いことが起こります。' },
      laugh: { en: 'Everyone laughed at the funny story.', ja: 'みんなそのおもしろい話に笑いました。' },
      listen: { en: 'Please listen carefully to the speaker.', ja: '話し手の言葉を注意深く聞いてください。' },
      look: { en: 'Look at the picture on the wall.', ja: '壁の絵を見てください。' },
      return: { en: 'Please return the book by Friday.', ja: '金曜日までにその本を返してください。' },
      reply: { en: 'I will reply to your message tonight.', ja: '今夜あなたのメッセージに返信します。' },
      smile: { en: 'She always smiles at her friends.', ja: '彼女はいつも友だちに笑顔を見せます。' },
      succeed: { en: 'You will succeed if you do your best.', ja: '最善を尽くせば成功しますよ。' },
      wait: { en: 'Please wait for me at the gate.', ja: '門のところで私を待っていてください。' },
      children: { en: 'The children are playing in the park.', ja: '子どもたちは公園で遊んでいます。' },
      people: { en: 'Many people visit Kyoto every year.', ja: '毎年たくさんの人々が京都を訪れます。' },
      everyone: { en: 'Everyone enjoyed the school festival.', ja: 'みんな学園祭を楽しみました。' },
      pencil: { en: 'I write my notes with a pencil.', ja: '私はえんぴつでノートを書きます。' },
      chair: { en: 'Please sit on this chair.', ja: 'このいすに座ってください。' },
      monkey: { en: 'We saw a cute monkey at the zoo.', ja: '動物園でかわいいさるを見ました。' },
      my: { en: 'This is my favorite English book.', ja: 'これは私のお気に入りの英語の本です。' },
      be: { en: 'I want to be a good English speaker.', ja: '私は上手な英語の話者になりたいです。' },
      have: { en: 'I have a small dog at home.', ja: '私は家で小さな犬を飼っています。' },
      do: { en: 'I do my homework after dinner.', ja: '私は夕食のあとに宿題をします。' },
      family: { en: 'I live with my family in Tokyo.', ja: '私は東京で家族と一緒に暮らしています。' },
      father: { en: 'My father cooks dinner on Sundays.', ja: '私の父は日曜日に夕食を作ります。' },
      mother: { en: 'My mother likes to read mystery books.', ja: '私の母はミステリー小説を読むのが好きです。' },
      house: { en: 'There is a big tree near my house.', ja: '私の家の近くに大きな木があります。' },
      hand: { en: 'Please wash your hands before dinner.', ja: '夕食の前に手を洗ってください。' },
      hat: { en: 'She is wearing a red hat today.', ja: '彼女は今日赤い帽子をかぶっています。' },
      test: { en: 'We have an English test tomorrow.', ja: '明日は英語のテストがあります。' },
      study: { en: 'I study English for thirty minutes every day.', ja: '私は毎日30分間英語を勉強します。' },
      watch: { en: 'We often watch soccer games on TV.', ja: '私たちはよくテレビでサッカーの試合を観ます。' },
      present: { en: 'I bought a birthday present for my sister.', ja: '私は妹に誕生日プレゼントを買いました。' },
      open: { en: 'Please open the window. It is warm here.', ja: '窓を開けてください。ここは暑いです。' },
      want: { en: 'I want to visit Kyoto next summer.', ja: '私は次の夏に京都を訪れたいです。' },
      trip: { en: 'We went on a school trip to Nara.', ja: '私たちは奈良へ修学旅行に行きました。' },
      judo: { en: 'Ken practices judo after school.', ja: 'ケンは放課後に柔道を練習しています。' },
      sorry: { en: 'I am sorry I am late for class.', ja: '授業に遅れてごめんなさい。' }
    };

    const P266_PLURAL_NOUNS = new Set([
      'children','people','men','women','feet','teeth','mice','parents','friends','shoes','glasses','pants','clothes',
      'scissors','sports','eyes','ears','hands','days','weeks','months','years','students','teachers','animals','books',
      'apples','things','words','games','flowers','trees','birds','dogs','cats','boys','girls','brothers','sisters'
    ]);

    const P266_ADJ_WORDS = new Set([
      'able','afraid','alive','alone','angry','available','aware','basic','blind','born','bright','broad','calm','capable',
      'careful','certain','cheap','clear','clever','close','cold','common','complete','confident','convenient','cool','correct',
      'crazy','crowded','curious','dangerous','dark','dead','deep','delicious','different','difficult','dirty','dry','due','eager',
      'early','easy','empty','enough','equal','exact','excellent','excited','exciting','expensive','fair','familiar','famous',
      'far','fast','favorite','fine','fit','flat','foreign','formal','free','fresh','friendly','full','funny','general','gentle',
      'glad','good','great','happy','hard','healthy','heavy','helpful','high','honest','hot','huge','hungry','ill','important',
      'impossible','independent','interested','interesting','international','kind','large','late','lazy','light','likely','little',
      'local','lonely','long','loud','lovely','low','lucky','mad','main','major','medical','modern','narrow','national','natural',
      'near','necessary','nervous','new','nice','noisy','normal','obvious','old','only','ordinary','original','other','own',
      'patient','perfect','personal','physical','pleasant','polite','poor','popular','possible','powerful','practical',
      'pretty','private','probable','proper','proud','public','pure','quick','quiet','rare','ready','real','recent','regular',
      'responsible','rich','right','rough','round','rude','sad','safe','same','satisfied','scared','secret','serious','several',
      'sharp','short','shy','sick','silent','silly','similar','simple','single','slow','small','smart','smooth','social','soft',
      'solid','sorry','special','specific','strange','strict','strong','stupid','successful','sudden','suitable','sure','surprised',
      'sweet','tall','terrible','thick','thin','thirsty','tidy','tight','tiny','tired','total','traditional','true','typical','ugly',
      'unable','unfair','unhappy','unique','unusual','useful','useless','usual','various','warm','weak','wealthy','wet','whole',
      'wide','wild','willing','wise','wonderful','wooden','worried','worse','worst','wrong','young'
    ]);

    const P266_INTRANSITIVE_VERBS = new Set([
      'depend','agree','appear','arrive','belong','complain','consist','disagree','disappear','escape','exist','fail',
      'happen','hesitate','laugh','lie','listen','live','look','occur','participate','react','recover','rely','remain',
      'reply','respond','result','return','rise','seem','shine','sit','sleep','smile','stand','stay','succeed','suffer',
      'swim','talk','travel','wait','wake','walk','wonder','work','worry'
    ]);

    const P266_NON_NOUN_WORDS = new Set([
      'about','above','across','after','against','almost','already','also','although','always','am','among','anyone',
      'anything','are','around','as','at','away','back','be','because','been','before','behind','below','beside',
      'between','beyond','both','but','by','can','could','did','do','does','during','each','either','else','even',
      'ever','every','everyone','everything','except','for','from','had','has','have','he','her','here','hers',
      'herself','him','himself','his','how','however','i','if','in','indeed','inside','instead','into','is','it',
      'its','itself','just','less','like','may','maybe','me','might','mine','more','most','much','must','my','myself',
      'near','neither','never','next','no','nobody','none','nor','not','nothing','now','of','off','often','on','once',
      'only','or','other','our','ours','ourselves','out','outside','over','perhaps','please','quite','rather','really',
      'she','should','since','so','some','someone','something','soon','still','such','than','that','their','theirs',
      'them','themselves','then','there','therefore','these','they','this','those','though','through','throughout',
      'thus','till','to','today','together','tomorrow','too','toward','under','unless','until','up','upon','us',
      'usually','very','was','we','well','were','what','whatever','when','whenever','where','whether','which','while',
      'who','whom','whose','why','will','with','within','without','would','yes','yesterday','yet','you','your','yours',
      'yourself','yourselves'
    ]);

    const P266_UNCOUNTABLE_NOUNS = new Set([
      'advice','air','art','attention','baggage','bread','butter','cheese','coffee','courage','data','education','electricity',
      'energy','english','environment','equipment','evidence','experience','food','freedom','fun','furniture','gold','grammar',
      'happiness','health','help','history','homework','ice','information','japanese','knowledge','love','luck','luggage','mail',
      'math','meat','milk','money','music','nature','news','noise','paper','patience','peace','pollution','population','progress',
      'rain','rice','safety','salt','sand','science','silver','snow','space','sugar','sunshine','tea','time','traffic',
      'transportation','travel','truth','water','weather','wind','wood','work'
    ]);

    function p266JaHead(ja) {
      return String(ja || '').trim().split(/[・、,/（(]/)[0].trim();
    }

    const P660_NOUN_JA_END = /(?:人|家|者|手|官|師|長|員|生|友|父|母|兄|弟|姉|妹|子|男|女|屋|店|館|校|場|園|駅|港|室|町|市|村|国|島|山|川|海|湖|森|道|橋|機|器|具|物|品|料|車|船|木|花|草|鳥|魚|犬|猫|肉|水|茶|本|紙|筆|箱|袋|服|靴|帽|傘|鍵|窓|戸|壁|床|机|椅子|いす|えんぴつ|さる|たち|人々)$/;

    const P680_COMMON_ADVERBS = new Set([
      'sometimes', 'always', 'often', 'usually', 'never', 'seldom', 'already', 'soon', 'still',
      'also', 'again', 'together', 'very', 'too', 'here', 'there', 'now', 'then', 'ago', 'ever',
      'yet', 'just', 'almost', 'quite', 'rather', 'instead', 'however', 'therefore', 'perhaps',
      'maybe', 'abroad', 'ahead', 'alone', 'away', 'really', 'only', 'even'
    ]);
    const P680_CORE_VERBS = new Set([
      'go', 'come', 'get', 'brush', 'run', 'jump', 'ask', 'answer', 'think', 'hope', 'bring',
      'put', 'begin', 'fly', 'dance', 'believe', 'climb', 'continue', 'grow', 'shout', 'change',
      'cover', 'cross', 'eat', 'drink', 'sleep', 'walk', 'talk', 'speak', 'listen', 'hear',
      'see', 'look', 'read', 'write', 'draw', 'sing', 'swim', 'play', 'make', 'do', 'have',
      'give', 'take', 'buy', 'sell', 'send', 'tell', 'say', 'know', 'learn', 'teach', 'help',
      'use', 'try', 'work', 'live', 'stay', 'wait', 'stop', 'start', 'finish', 'win', 'lose',
      'find', 'keep', 'leave', 'meet', 'call', 'visit', 'travel', 'wash', 'clean', 'cook',
      'cut', 'bake', 'wear', 'carry', 'hold', 'catch', 'throw', 'kick', 'hit', 'push', 'pull',
      'turn', 'move', 'stand', 'sit', 'fall', 'wake', 'smile', 'laugh', 'cry', 'feel', 'seem',
      'become', 'remember', 'forget', 'understand', 'decide', 'choose', 'plan', 'prepare',
      'invite', 'join', 'share', 'spend', 'save', 'pay', 'cost', 'build', 'fix', 'break',
      'drop', 'pick', 'show', 'explain', 'mean', 'need', 'wish', 'hate', 'love', 'enjoy',
      'miss', 'follow', 'pass', 'reach', 'return', 'arrive', 'enter', 'protect', 'collect',
      'create', 'design', 'develop', 'discover', 'improve', 'increase', 'reduce', 'solve',
      'support', 'suggest', 'allow', 'cause', 'check', 'compare', 'connect', 'control',
      'count', 'depend', 'describe', 'discuss', 'divide', 'expect', 'express', 'fill', 'form',
      'guess', 'happen', 'imagine', 'include', 'introduce', 'lift', 'manage', 'notice',
      'offer', 'order', 'organize', 'point', 'practice', 'prefer', 'press', 'prevent',
      'produce', 'promise', 'prove', 'provide', 'raise', 'realize', 'receive', 'recognize',
      'recommend', 'refuse', 'remain', 'remind', 'remove', 'repair', 'repeat', 'replace',
      'reply', 'report', 'require', 'respect', 'rest', 'ring', 'rise', 'roll', 'rush',
      'search', 'select', 'separate', 'serve', 'set', 'settle', 'shake', 'shine', 'shoot',
      'shut', 'sign', 'sink', 'slide', 'smell', 'sound', 'spread', 'step', 'stick', 'store',
      'succeed', 'suffer', 'supply', 'suppose', 'surprise', 'survive', 'sweep', 'taste',
      'thank', 'tie', 'touch', 'train', 'treat', 'trust', 'warn', 'waste', 'wave', 'weigh',
      'welcome', 'wonder', 'worry', 'wrap', 'bake', 'boil', 'borrow', 'lend', 'ride', 'drive'
    ]);
    const P680_VERB_JA_END = /(?:する|になる|いる|ある|いく|行く|くる|来る|みる|見る|える|ける|げる|せる|ぜる|てる|でる|ねる|べる|める|れる|う|く|ぐ|す|つ|ぬ|ぶ|む|る)$/;
    const P680_NOUN_HIRAGANA_GUARD = /(?:えんぴつ|いす|おやつ|さる|ぞう|くつ|ろうそく|かさ|みず|はし|かぎ|ふく|はこ|かみ|ほん|うた|こえ|おと|いろ|かず|とき|いま|あと|まえ|うえ|した|なか|そと|みぎ|ひだり|となり|むこう|ここ|そこ|あそこ|どこ|いつ|だれ|なに|どれ|もの|こと|ひと|ところ)$/;

    function p266DetectPos(en, ja) {
      const low = String(en || '').trim().toLowerCase();
      const jHead = p266JaHead(ja);
      if (!low) return 'noun';
      if (low.includes(' ')) return 'phrase';
      if (low === 'want') return 'verb';
      if (low === 'like') return /好き/.test(jHead) ? 'verb' : 'func';
      if (low === 'close') return /閉める|閉じる|終わる/.test(jHead) ? 'verb' : 'adj';
      if (low === 'open') return /開いている|開いた/.test(jHead) ? 'adj' : 'verb';
      if (low === 'present') return /出席|現在/.test(jHead) ? 'adj' : 'noun';
      if (low === 'test') return /試す|テストする/.test(jHead) ? 'verb' : 'noun';
      if (low === 'study') return /書斎|研究/.test(jHead) ? 'noun' : 'verb';
      if (low === 'watch') return /腕時計|時計/.test(jHead) ? 'noun' : 'verb';
      if (P680_COMMON_ADVERBS.has(low) && !P660_NOUN_JA_END.test(jHead)) return 'adv';
      if (P266_NON_NOUN_WORDS.has(low)) return 'func';
      if (P266_PLURAL_NOUNS.has(low)) return 'plural';
      if (/ly$/.test(low) && low.length > 4 && !/^(family|friendly|lovely|lonely|early|only|daily|ugly|holy|silly|chilly|elderly|curly|jolly|lively|supply|reply|apply|fly)$/.test(low)) {
        return 'adv';
      }
      if (!P660_NOUN_JA_END.test(jHead) && !P680_NOUN_HIRAGANA_GUARD.test(jHead) && P680_CORE_VERBS.has(low) && P680_VERB_JA_END.test(jHead)) {
        return 'verb';
      }
      if (P266_ADJ_WORDS.has(low) || P46_STATE_OR_ADJ_PERSON.has(low)) return 'adj';
      if (!P660_NOUN_JA_END.test(jHead) && (P266_INTRANSITIVE_VERBS.has(low) || P46_NEG_OR_CAREFUL_VERBS.has(low) || P46_TRANSITIVE_SAFE.has(low))) {
        return 'verb';
      }
      if (/する$|になる$/.test(jHead) && !P660_NOUN_JA_END.test(jHead)) return 'verb';
      if (/(?:い|的|な|の)$/.test(jHead) && !/する$|る$/.test(jHead) && !P660_NOUN_JA_END.test(jHead) && !P680_NOUN_HIRAGANA_GUARD.test(jHead)) return 'adj';
      if (P266_UNCOUNTABLE_NOUNS.has(low)) return 'uncountable';
      return 'noun';
    }

    function p660PosLabelJa(pos) {
      const map = { noun: '名詞', plural: '名詞（複数形）', uncountable: '名詞（数えられない）', verb: '動詞', adj: '形容詞', adv: '副詞', func: '代名詞・機能語', phrase: '熟語・表現' };
      return map[pos] || '単語';
    }

    let _p695EpIndex = null;
    let _p695EpIndexLen = -1;
    function p695LookupWordEpisode(low) {
      if (typeof window === 'undefined') return null;
      const cl = window.EIGO_FLOW_CORE_LOGIC;
      const arr = cl && Array.isArray(cl.WORD_EPISODES) ? cl.WORD_EPISODES : null;
      if (arr && arr.length !== _p695EpIndexLen) {
        _p695EpIndex = new Map();
        for (let i = 0; i < arr.length; i++) {
          const item = arr[i];
          if (item && item.w) _p695EpIndex.set(String(item.w).toLowerCase().trim(), item);
        }
        _p695EpIndexLen = arr.length;
      }
      if (_p695EpIndex && _p695EpIndex.has(low)) return _p695EpIndex.get(low);
      const legacy = window.EIGO_FLOW_WORD_EPISODES || null;
      if (legacy && legacy[low]) return legacy[low];
      if (typeof window.p109FindWordEpisode === 'function') return window.p109FindWordEpisode(low);
      return null;
    }

    function p30MiniExampleObj(en, ja) {
      const w = String(en || '').trim();
      const low = w.toLowerCase();
      const j = String(ja || '').trim();
      const jHead = p266JaHead(j) || w;
      if (low === 'cook') {
        return /料理人|コック|シェフ/.test(j)
          ? { en: 'My uncle is a good cook.', ja: '私の叔父は上手な料理人です。' }
          : { en: 'I like to cook dinner with my family.', ja: '私は家族と一緒に夕食を作るのが好きです。' };
      }
      if (low === 'watch' && /腕時計|時計/.test(j)) {
        return { en: 'My father gave me a new watch.', ja: '父が私に新しい腕時計をくれました。' };
      }
      if (low === 'police station') {
        return { en: 'The police station is near the park.', ja: 'その警察署は公園の近くにあります。' };
      }
      if (P266_SPECIAL_EX[low]) return P266_SPECIAL_EX[low];
      if (P46_IDIOM_EX[low]) {
        return { en: P46_IDIOM_EX[low], ja: `「${jHead}」という意味の表現です。` };
      }
      // Phase 388 (#675) & Phase 397 (#695) & Phase 401 (#705): Normalize both string and {en, ja} collocation objects
      const ep = p695LookupWordEpisode(low);
      const colls = ep && (Array.isArray(ep.collocations) && ep.collocations.length ? ep.collocations : (Array.isArray(ep.colls) && ep.colls.length ? ep.colls : null));
      if (colls) {
        const picked = colls.slice(0, 2).map((c) => {
          if (typeof c === 'string') return { en: c.trim(), ja: '' };
          if (c && typeof c === 'object') {
            return {
              en: String(c.en || c.phrase || c.text || '').trim(),
              ja: String(c.ja || c.meaning || '').trim()
            };
          }
          return { en: '', ja: '' };
        }).filter((c) => c.en && !c.en.includes('[object Object]'));
        if (picked.length) {
          // Phase 419 (#755): Exclude generic placeholder labels ("頻出フレーズ") and deduplicate JA parts
          const isPlaceholderJa = (s) => !s || /^頻出フレーズ$/.test(s);
          const jaParts = Array.from(new Set(picked.map((c) => c.ja).filter((s) => !isPlaceholderJa(s))));
          const hookText = (ep.memoryHook || ep.tip) ? String(ep.memoryHook || ep.tip).trim() : '';
          const jaText = jaParts.length
            ? jaParts.join(' / ')
            : (hookText && !isPlaceholderJa(hookText) ? hookText : '');
          return {
            en: picked.map((c) => c.en).join(' / '),
            ja: jaText,
            isCollocation: true,
            jaIsNote: !jaParts.length && !!jaText
          };
        }
      }
      const pos = p266DetectPos(w, j);
      return {
        en: `${w}（${p660PosLabelJa(pos)}）`,
        ja: `意味：${jHead}`,
        hasExample: false,
        pos
      };
    }

    function p30MiniExample(en, ja) {
      return p30MiniExampleObj(en, ja).en;
    }

    function p266ValidateVocabExample(en, ja, exEn) {
      const w = String(en || '').trim();
      const low = w.toLowerCase();
      const pos = p266DetectPos(w, ja);
      const ex = String(exEn || '');
      if (!ex.trim()) return { ok: false, reason: 'empty example' };
      const esc = low.replace(/[.*+?^${}()|[]\\]/g, '\\$&');
      if (pos !== 'noun' && new RegExp('\\b(?:a|an)\\s+' + esc + '\\b', 'i').test(ex)) {
        return { ok: false, reason: `article before non-noun (${pos}): ${ex}` };
      }
      if (pos === 'adj' && new RegExp('\\b(?:how\\s+to|can)\\s+' + esc + '(?:\\s+it)?\\b', 'i').test(ex)) {
        return { ok: false, reason: `verb template applied to adjective: ${ex}` };
      }
      if (P266_INTRANSITIVE_VERBS.has(low) && new RegExp('\\b' + esc + '\\s+it\\b', 'i').test(ex)) {
        return { ok: false, reason: `transitive "it" applied to intransitive verb: ${ex}` };
      }
      return { ok: true, pos };
    }

    global.EigoFlowVocabExample = {
      getExample: p30MiniExampleObj,
      detectPos: p266DetectPos,
      posLabelJa: p660PosLabelJa,
      validateExample: p266ValidateVocabExample
    };
    app.wrapFn('renderG5VocabBank', (_origRenderVocabP30) => function() {
        _origRenderVocabP30.apply(this, arguments);
        const grid = $('g5VocabGrid');
        if (!grid) return;
        [...grid.children].forEach(card => {
          if (card.dataset.p30Enhanced || card.classList.contains('g5-vocab-empty')) return;
          const enEl = card.querySelector('.g5-v-en, .en, strong, b') || card.firstElementChild;
          const jaEl = card.querySelector('.g5-v-ja, .ja, .sub') || (enEl ? enEl.nextElementSibling : null);
          const enText = enEl ? enEl.textContent.replace(/[🔊✅]/g, '').trim() : '';
          const jaText = jaEl ? jaEl.textContent.trim() : '';
          if (!enText || enText.length > 40) return;
          card.dataset.p30Enhanced = '1';
          const syl = p30SyllableHint(enText);
          const lowerSyl = card.querySelector('.g5-vocab-syl');
          if (syl && enEl) {
            enEl.appendChild(el('span', { class: 'p30-vocab-syl' }, syl));
            if (lowerSyl && lowerSyl.parentNode) lowerSyl.parentNode.removeChild(lowerSyl);
          }
          const exObj = p30MiniExampleObj(enText, jaText);
          // #680 / #695: Only render example/collocation box when authentic data exists (never render template non-sentences)
          if (exObj && exObj.hasExample !== false && exObj.en) {
            const exSentence = exObj.en;
            const exPrefix = exObj.isCollocation ? '💬 表現例: ' : '💬 例文: ';
            const exBtn = el('div', { class: 'p30-vocab-ex' },
              el('div', null, `${exPrefix}${exSentence}`),
              exObj.ja ? el('div', { class: 'p266-vocab-ex-ja', style: 'font-size:0.72rem;color:#475569;margin-top:2px;' }, exObj.ja) : null
            );
            card.appendChild(exBtn);
          }
        });
      });

    // --- [P2-A] Paraphrase / Survival Conversation Dojo: Expand from 8 -> 32 items! ---
    const P31_EXTRA_CONV = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P31_EXTRA_CONV) || [];
    if (typeof app.FL_CONV_ITEMS !== 'undefined' && Array.isArray(app.FL_CONV_ITEMS)) {
      P31_EXTRA_CONV.forEach(it => {
        if (!app.FL_CONV_ITEMS.some(x => x.id === it.id)) app.FL_CONV_ITEMS.push(it);
      });
    }

    // --- [P2-B] Native-Speed Long-Passage Shadowing Pack (+10 passages of 35-65 words -> 35 total!) ---
    const P31_LONG_SHADOW = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P31_LONG_SHADOW) || [];
    if (typeof app.FL_SHADOW_ITEMS !== 'undefined' && Array.isArray(app.FL_SHADOW_ITEMS)) {
      P31_LONG_SHADOW.forEach(s => {
        if (!app.FL_SHADOW_ITEMS.some(x => x.id === s.id)) app.FL_SHADOW_ITEMS.push(s);
      });
    }

    // --- [P2-C] Pronunciation Clinic: Add 4 Critical Japanese-Learner Courses (Vowels + Final Consonants -> 9 courses, 36 pairs!) ---
    const P31_EXTRA_PRON = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P31_EXTRA_PRON) || [];
    if (typeof app.P13_PRON_CLINIC !== 'undefined' && Array.isArray(app.P13_PRON_CLINIC)) {
      P31_EXTRA_PRON.forEach(p => {
        if (!app.P13_PRON_CLINIC.some(x => x.id === p.id)) app.P13_PRON_CLINIC.push(p);
      });
    }

    // --- [P2-D] Multi-Turn Deep-Dive Rally Engine + 4-Axis Free-Speech Evaluator ---
    let p31RallyTurn = 1; // 1 = main Q, 2 = follow-up deep dive, 3 = wrap-up & next
    let p31RallyUserText = '';
    let p31RallyPartnerMsg = '';
    let p31RallyFeedback = null;

    function p31EvaluateFreeSpeech(text) {
      const clean = String(text || '').trim();
      const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
      const low = clean.toLowerCase();
      const hasWords = words.length >= 8;
      const hasReason = /\b(because|so|since|that's why|reason|for example)\b/.test(low);
      const hasQuestion = /\?|how about you|what about you|do you|have you|did you|are you/.test(low);
      const hasFiller = /\b(well|actually|i think|to be honest|in my opinion|for me|let me see|oh|yeah)\b/.test(low);
      const score = (words.length >= 4 ? 25 : 0) + (hasWords ? 25 : 0) + (hasReason ? 25 : 0) + (hasQuestion ? 15 : 0) + (hasFiller ? 10 : 0);

      // Context-aware follow-up generator
      let reply = '';
      if (p31RallyTurn === 1) {
        if (hasQuestion) {
          reply = "Thanks for asking me too! I really enjoy it as well. By the way, how often do you do that, or who do you usually do it with?";
        } else if (!hasReason) {
          reply = "Oh, really? That sounds interesting! Why do you feel that way? Tell me one reason!";
        } else {
          reply = "I totally see your point! That makes a lot of sense. Can you give me one specific example or memory about that?";
        }
      } else {
        if (hasQuestion) {
          reply = "Great question! For me, I love trying new things with friends. You kept the conversation going like a pro! Ready for the next topic?";
        } else {
          reply = "Awesome answer! Tip for a 15-minute chat: try ending with 'How about you?' to pass the ball back! Ready for the next topic?";
        }
      }
      return { wordCount: words.length, hasWords, hasReason, hasQuestion, hasFiller, score, reply };
    }

    app.wrapFn('renderP18RallyTab', () => function(body) {
        if (!app.p18RallyStartMs) app.p18RallyStartMs = Date.now();
        const elapsedSec = Math.max(0, Math.floor((Date.now() - app.p18RallyStartMs) / 1000));
        const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
        const ss = String(elapsedSec % 60).padStart(2, '0');
        const genres = ['すべて', '学校・部活', '旅行・海外', '趣味・エンタメ', '社会・意見議論'];
        const pool = app.p24RallyGenre === 'すべて'
          ? app.P18_RALLY_PROMPTS
          : app.P18_RALLY_PROMPTS.filter(p => p.genre === app.p24RallyGenre);
        const cur = pool[app.p18RallyIdx % pool.length] || app.P18_RALLY_PROMPTS[0];

        const genreRow = el('div', { class: 'p24-genre-row' },
          ...genres.map(gn => el('button', {
            type: 'button',
            class: 'p24-genre-pill' + (app.p24RallyGenre === gn ? ' active' : ''),
            onclick: () => { app.p24RallyGenre = gn; app.p18RallyIdx = 0; p31RallyTurn = 1; p31RallyPartnerMsg = ''; p31RallyFeedback = null; sfx.tap(); app.renderFluencyDojo(); }
          }, gn))
        );

        const activeQuestion = (p31RallyTurn === 1 || !p31RallyPartnerMsg) ? cur.q : p31RallyPartnerMsg;
        const turnBadge = p31RallyTurn === 1 ? '💬 Turn 1/2：まず自分の答えを話そう' : '🔥 Turn 2/2：深掘り質問に返して「How about you?」でつなごう！';

        const ta = el('textarea', {
          class: 'p31-rally-input',
          placeholder: '🎤 下のマイクで話すか、ここに英語で返答を入力（例: Well, I like ... because ... . How about you?）',
          value: p31RallyUserText
        });
        ta.value = p31RallyUserText;
        ta.oninput = () => { p31RallyUserText = ta.value; };

        const submitTurn = (spokenText) => {
          const textToEval = (spokenText !== undefined ? spokenText : ta.value).trim() || cur.starter.replace(/\.\.\./g, 'it because it is fun');
          p31RallyUserText = textToEval;
          const ev = p31EvaluateFreeSpeech(textToEval);
          p31RallyFeedback = ev;
          app.p18RallyCount++;
          app.p15LogFluency({ kind: 'rally', count: app.p18RallyCount, score: ev.score });
          app.flSpeakRate(ev.reply, 1.08);
          sfx.ok();
          if (p31RallyTurn === 1) {
            p31RallyTurn = 2;
            p31RallyPartnerMsg = ev.reply;
            p31RallyUserText = '';
          } else {
            p31RallyTurn = 1;
            p31RallyPartnerMsg = '';
            p31RallyUserText = '';
            app.p18RallyIdx = (app.p18RallyIdx + 1) % pool.length;
          }
          app.renderFluencyDojo();
        };

        const card = el('div', { class: 'fl-card' },
          el('div', { class: 'between', style: 'margin-bottom:6px;' },
            el('span', { class: 'fl-scene-tag' }, `♾️ 15分雑談ラリー（${cur.genre || '日常'}）`),
            el('span', { style: 'font-size:0.8rem;font-weight:900;color:#0f766e;' }, `⏱ ${mm}:${ss} ｜ 累計 ${app.p18RallyCount}往復`)
          ),
          genreRow,
          el('div', { style: 'font-size:0.78rem;font-weight:900;color:#1d4ed8;margin:6px 0 2px;' }, turnBadge),
          el('div', { class: 'p31-rally-bubble' },
            el('div', { style: 'font-size:1.05rem;font-weight:950;color:#0f172a;line-height:1.45;' }, `🗣️ Partner: "${activeQuestion}"`),
            p31RallyTurn === 1 ? el('div', { class: 'sub', style: 'font-size:0.8rem;margin-top:4px;' }, cur.ja) : null,
            el('button', { type: 'button', class: 'btn xs soft', style: 'margin-top:6px;', onclick: () => app.flSpeakRate(activeQuestion, 1.08) }, '🔊 相手の英語を聞く (1.08x)')
          ),
          el('div', { style: 'font-size:0.78rem;color:#475569;margin:4px 0;' }, `💡 書き出しヒント: ${cur.starter}  ＋ 最後に「How about you?」`),
          ta
        );

        // 4-Axis Free-Speech Score Display
        if (p31RallyFeedback) {
          const fb = p31RallyFeedback;
          card.appendChild(el('div', { class: 'p31-rally-metrics' },
            el('div', { class: 'p31-rm-box' + (fb.hasWords ? ' ok' : '') }, `語数 ${fb.wordCount}語${fb.hasWords ? ' ✅' : ' (目標8+)'}`),
            el('div', { class: 'p31-rm-box' + (fb.hasReason ? ' ok' : '') }, `理由づけ ${fb.hasReason ? '✅' : '⬜ because'}`),
            el('div', { class: 'p31-rm-box' + (fb.hasQuestion ? ' ok' : '') }, `質問返し ${fb.hasQuestion ? '✅' : '⬜ ?'}`),
            el('div', { class: 'p31-rm-box' + (fb.hasFiller ? ' ok' : '') }, `つなぎ語 ${fb.hasFiller ? '✅' : '⬜ Well'}`)
          ));
        }

        const actRow = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;' },
          el('button', {
            type: 'button', class: 'btn primary', style: 'flex:1;',
            onclick: () => submitTurn()
          }, p31RallyTurn === 1 ? '💬 返答を送る（相手の深掘り質問へ）' : '✅ 深掘りに返して次のトピックへ →')
        );

        // Free-speech Mic button (doesn't penalize against fixed starter!)
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SR) {
          const micBtn = el('button', {
            type: 'button', class: 'btn soft',
            onclick: () => {
              try {
                const rec = new SR();
                rec.lang = 'en-US';
                rec.interimResults = false;
                micBtn.textContent = '🔴 聞き取り中... 英語で話して！';
                rec.onresult = (ev) => {
                  const heard = ev.results?.[0]?.[0]?.transcript || '';
                  if (heard) {
                    ta.value = heard;
                    p31RallyUserText = heard;
                    micBtn.textContent = `🎤 認識OK (${heard.split(/\s+/).length}語)`;
                    submitTurn(heard);
                  }
                };
                rec.onerror = () => { micBtn.textContent = '🎤 マイクで自由発話'; };
                rec.start();
              } catch (_) {
                micBtn.textContent = '🎤 マイク利用不可（下の入力欄でOK）';
              }
            }
          }, '🎤 マイクで自由発話');
          actRow.appendChild(micBtn);
        }

        card.appendChild(actRow);
        body.appendChild(card);
      });

    // --- [P2-E] Paraphrase Escape-Phrases Bar + Long Shadowing Linking Highlight + 0.5s Audio-End Timer ---
    app.wrapFn('renderFluencyDojo', (_origRenderFlP31) => function() {
        _origRenderFlP31.apply(this, arguments);
        const body = $('flBody');
        if (!body) return;

        // 1. In 'conv' tab, prepend the 5 Survival Escape Phrases bar
        if (app.flTab === 'conv' && !$('p31EscapeBar')) {
          const phrases = [
            "It's a kind of ...",
            "You use it to ...",
            "What I mean is ...",
            "How do you say ...?",
            "How about you?"
          ];
          const bar = el('div', { id: 'p31EscapeBar', class: 'p31-escape-bar' },
            el('div', { style: 'font-size:0.8rem;font-weight:900;color:#92400e;' }, `🛟 単語を忘れたときの逃げ方5大フレーズ（全${app.FL_CONV_ITEMS.length}問・タップで発音）`),
            el('div', { class: 'p31-escape-chips' },
              ...phrases.map(ph => el('button', {
                type: 'button', class: 'p31-escape-chip',
                onclick: () => { sfx.tap(); app.flSpeakRate(ph.replace(/\.\.\./g, 'something'), 1.05); }
              }, `🔊 ${ph}`))
            )
          );
          body.insertBefore(bar, body.firstChild);
        }

        // 2. In 'flash' tab with Zero-Translation mode, add "Audio-End Precision 0.5s Start" button
        if (app.flTab === 'flash' && typeof p18ZeroJp !== 'undefined' && p18ZeroJp && !$('p31ZeroStartBtn')) {
          const curIt = app.FL_FLASH_ITEMS[app.flIdx % app.FL_FLASH_ITEMS.length];
          if (curIt && curIt.cueEn) {
            const btn = el('button', {
              id: 'p31ZeroStartBtn', type: 'button', class: 'btn xs soft', style: 'margin-bottom:8px;width:100%;',
              onclick: () => {
                sfx.tap();
                try {
                  if (window.speechSynthesis) {
                    window.speechSynthesis.cancel();
                    const u = new SpeechSynthesisUtterance(curIt.cueEn);
                    u.lang = 'en-US';
                    u.rate = 1.05;
                    u.onend = () => { app.flStartMs = Date.now(); };
                    window.speechSynthesis.speak(u);
                  }
                } catch (_) { app.flStartMs = Date.now(); }
              }
            }, '⚡ 英語キュー再生 → 終了の瞬間に0.0秒から精密計測！');
            const card = body.querySelector('.fl-card');
            if (card) card.insertBefore(btn, card.children[1] || null);
          }
        }
      });

    // --- [P3] Offline High-Precision Grade 3 Writing Error Analyzer (40 Common Typos + JP Grammar Traps) ---
    const P32_COMMON_TYPOS = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.P32_COMMON_TYPOS) || {};

    function p32AnalyzeWriting(txt) {
      const issues = [];
      const clean = String(txt || '').trim();
      if (!clean) return { issues };
      const tokens = clean.toLowerCase().match(/[a-z']+/g) || [];
      for (const tok of tokens) {
        if (P32_COMMON_TYPOS[tok]) {
          issues.push(`スペル確認: ${tok} → ${P32_COMMON_TYPOS[tok]}`);
          break;
        }
      }
      if (!issues.length) {
        if (/\bi am (play|like|go|eat|study|want|think|have|watch)\b/i.test(clean)) {
          issues.push('文法注意: I am + 一般動詞の原形はNG（amを外すか -ing）');
        } else if (/\b(he|she|it)\s+don't\b/i.test(clean)) {
          issues.push("文法注意: He/She/It には doesn't を使おう");
        } else if (/\b(can|will|should|must)\s+to\b/i.test(clean)) {
          issues.push('文法注意: 助動詞(can/will等)の後ろに to は不要');
        } else if (/\bto\s+(playing|going|eating|studying|watching|making)\b/i.test(clean)) {
          issues.push('文法注意: 不定詞 to の後ろは動詞の原形にしよう');
        } else if (/\bvery\s+(like|enjoy|want|love)\b/i.test(clean)) {
          issues.push('表現注意: very like/enjoy はNG（really like / enjoy ... very much）');
        } else if (/\bwant\s+(go|eat|play|study|visit|see)\b/i.test(clean)) {
          issues.push('文法注意: want の後ろは to + 動詞の原形（want to ...）');
        }
      }
      return { issues };
    }



    return {
      p32AnalyzeWriting
    };
  }

  global.EigoFlowPinnacleDrill = { create };
})(window);
