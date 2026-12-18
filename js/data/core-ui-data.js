/* Eigo Flow: Pure declarative UI/meta data split from kumon-promotion.js, study-suite.js, app-focus-home.js */
(function (global) {
  'use strict';

  const KUMON_LEARNER_GRADE_OPTIONS = [
    { value: '', label: '未設定（先取り表記なし）', schoolYear: 0 },
    { value: '1', label: '小1（6〜7歳）', schoolYear: 1 },
    { value: '2', label: '小2（7〜8歳）', schoolYear: 2 },
    { value: '3', label: '小3（8〜9歳）', schoolYear: 3 },
    { value: '4', label: '小4（9〜10歳）', schoolYear: 4 },
    { value: '5', label: '小5（10〜11歳）', schoolYear: 5 },
    { value: '6', label: '小6（11〜12歳）', schoolYear: 6 },
    { value: '7', label: '中1（12〜13歳）', schoolYear: 7 },
    { value: '8', label: '中2（13〜14歳）', schoolYear: 8 },
    { value: '9', label: '中3（14〜15歳）', schoolYear: 9 },
    { value: '10', label: '高1（15〜16歳）', schoolYear: 10 },
    { value: '11', label: '高2（16〜17歳）', schoolYear: 11 },
    { value: '12', label: '高3（17〜18歳）', schoolYear: 12 },
    { value: 'adult', label: '大学生・社会人・その他', schoolYear: 0 }
  ];

  const KUMON_GRADE_LEVELS = [
    { key: '5', label: '英検5級（中1修了相当）', schoolYear: 7, requiredUnits: 8, targetMinutes: 8, passRate: 0.90 },
    { key: '4', label: '英検4級（中2修了相当）', schoolYear: 8, requiredUnits: 8, targetMinutes: 10, passRate: 0.90 },
    { key: '3', label: '英検3級（中3修了相当）', schoolYear: 9, requiredUnits: 8, targetMinutes: 12, passRate: 0.90 },
    { key: '2p', label: '英検準2級（高1〜2相当）', schoolYear: 11, requiredUnits: 6, targetMinutes: 15, passRate: 0.85 }
  ];

  const KUMON_MILESTONES = [
    { step: 1, name: '基礎スタート', shortName: '開始', minPct: 0 },
    { step: 2, name: '基礎固め', shortName: '基礎', minPct: 20 },
    { step: 3, name: '実力アップ', shortName: '実力', minPct: 40 },
    { step: 4, name: '合格圏内', shortName: '合格圏', minPct: 65 },
    { step: 5, name: '満点合格準備OK', shortName: '準備OK', minPct: 85 }
  ];

  const KUMON_CURRICULUM_BY_GRADE = {
    '5': { grades: ['5'], vocabWords: 578, kumonPrints: 32, eikenItems: 185, outputPrints: 8 },
    '4': { grades: ['5', '4'], vocabWords: 1228, kumonPrints: 64, eikenItems: 405, outputPrints: 12 },
    '3': { grades: ['5', '4', '3'], vocabWords: 2006, kumonPrints: 96, eikenItems: 672, outputPrints: 30 }
  };

  const SYNONYM_JA_CLUSTERS = [
    ['すぐに', 'すぐ', '素早く', 'すばやく', '速く', '早く', '急速に', '直ちに', 'ただちに'],
    ['打つ', '叩く', 'たたく', '殴る', 'なぐる'],
    ['急ぐ', '慌てる', '急いで', '素早く'],
    ['許す', '赦す', '認める'],
    ['見る', '眺める', '見つめる', '見守る'],
    ['歩く', '歩む', '散歩する'],
    ['走る', '駆ける', '疾走する'],
    ['作る', '創る', '造る', '製作する'],
    ['買う', '購入する'],
    ['売る', '販売する'],
    ['聞く', '尋ねる', '聴く'],
    ['話す', '語る', '喋る', 'しゃべる', 'おしゃべりする'],
    ['助ける', '救う', '手伝う'],
    ['大きい', '大きな', '巨大な'],
    ['小さい', '小さな', 'わずかな'],
    ['美しい', 'きれいな', '綺麗'],
    ['嬉しい', 'うれしい', '楽しい', '幸せな'],
    ['悲しい', 'かなしい', '寂しい'],
    ['難しい', 'むずかしい', '困難な'],
    ['簡単な', 'やさしい', '易しい'],
    ['重要な', '大切な', '大事な'],
    ['有名な', '名高い'],
    ['始める', '開始する', 'スタートする'],
    ['終わる', '終える', '終了する', '完了する']
  ];

  const MIKAN_INTRO_TEXT = '英単語を見て、3秒以内に正しい意味を4択からタップ。全10語で、間違えた語だけ最後にもう一度出ます。声なしでもOKです。';

  const FOCUS_META_G_TPL = {
    vocab: { title: '{tg}級 短文・会話4択（次の{n}問）', desc: '未クリア優先で{n}問ずつ完全制覇しよう！', cta: '短文・会話4択（{n}問）をはじめる' },
    order: { title: '{tg}級 語順整序（次の{n}問）', desc: '語順の基本を未クリア優先で{n}問ずつ完全マスター！', cta: '語順整序（{n}問）をはじめる' },
    reading: { title: '{tg}級 長文読解（次の2題セット）', desc: '掲示・メール・物語を未クリア優先でサクッと読解！', cta: '長文読解（2題）をはじめる' },
    listening: {
      titleOn: '{tg}級 リスニング（次の{n}問）',
      titleSilent: '{tg}級 リスニング（声なしスクリプト・次の{n}問）',
      descOn: '本番形式で耳を鍛えながら未クリア{n}問を完全制覇！',
      descSilent: '声なしモード中なので英文スクリプト付きで未クリア{n}問を攻略！',
      ctaOn: 'リスニング（{n}問）をはじめる',
      ctaSilent: 'スクリプト{n}問を進める'
    },
    gvocab: { title: '{tg}級 重要単語（次の未クリア単元）', desc: '英検{tg}級の重要語彙を1単元ずつ確実に定着させよう！', cta: '次の{tg}級単語ステージへ' }
  };

  const FOCUS_DOMAIN_META_TPL = {
    vocab: { title: '3級 短文・会話4択（次の{n}問）', desc: '受動態・現在完了・関係代名詞を未クリア優先で{n}問ずつ完全制覇！', cta: '短文・会話4択（{n}問）をはじめる' },
    order: { title: '3級 語順整序（次の{n}問）', desc: '4級→3級の語順ギャップを未クリア優先で{n}問ずつゼロにしよう！', cta: '語順整序（{n}問）をはじめる' },
    reading: { title: '3級 長文読解（次の2題セット）', desc: '掲示・Eメール・説明文を未クリア優先でサクッと読解マスター！', cta: '長文読解（2題）をはじめる' },
    listening: {
      titleOn: '3級 リスニング（次の{n}問）',
      titleSilent: '3級 リスニング（声なしスクリプト・次の{n}問）',
      descOn: '本番と同じ回数制限＋10秒先読みで未クリア{n}問を仕上げよう！',
      descSilent: '声なしモード中なので英文スクリプト付きで未クリア{n}問を攻略！',
      ctaOn: 'リスニング（{n}問）をはじめる',
      ctaSilent: 'スクリプト{n}問を進める'
    },
    careless: { title: '3級 まちがい直し（次の10問）', desc: '不規則変化・三単現・頻出熟語のうっかりミスを未クリア優先で確認しよう！', cta: 'まちがい直し（10問）をはじめる' },
    writing: { title: '3級 英作文・Eメール（未クリアの1題）', desc: '全30題を1題ずつ100点制覇！未クリアの題を自動で開きます。', cta: '次の英作文・Eメールに挑戦' },
    spell: { title: '3級 スペル0ミス道場（次の10語）', desc: '英作文で減点されない重要50語を未クリア優先で10語ずつ完全習得！', cta: 'スペル道場（10語）をはじめる' },
    interview: { title: '3級 二次面接（未クリアの1枚）', desc: '全10枚（50問）を1枚ずつ合格レベルへ！未クリアカードを自動で開きます。', cta: '次の二次面接カードに挑戦' },
    g3vocab: { title: '3級 重要単語814語（次の未クリア単元）', desc: '英検3級の頻出語彙を1単元ずつ確実に定着させよう！', cta: '次の3級単語ステージへ' }
  };

  const payload = {
    KUMON_LEARNER_GRADE_OPTIONS,
    KUMON_GRADE_LEVELS,
    KUMON_MILESTONES,
    KUMON_CURRICULUM_BY_GRADE,
    SYNONYM_JA_CLUSTERS,
    MIKAN_INTRO_TEXT,
    FOCUS_META_G_TPL,
    FOCUS_DOMAIN_META_TPL
  };
  global.EigoFlowCoreUiData = payload;
  if (typeof window !== 'undefined') window.EigoFlowCoreUiData = payload;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
