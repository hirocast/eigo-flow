// 役割: app.js 用の静的マスタ定義（WORLD / UNIT_NAMES / SCORE_COURSES / STEP_META / KB_LAYOUTS / F_JP / UNIT_EIKEN_MAP）を保持する純粋データファイル
// 公開するデータ: window.EIGO_FLOW_APP_WORLD_DATA
// 依存先: なし
(function (global) {
  'use strict';

  const WORLD = {
    places: {
      park:    { en: 'PARK',    ja: '公園',   icon: '🌳', x: 24,  y: 22,  w: 288, h: 214, fill: '#d6f1d4', roadY: 266 },
      school:  { en: 'SCHOOL',  ja: '学校',   icon: '🏫', x: 336, y: 22,  w: 288, h: 214, fill: '#fff1c9', roadY: 266 },
      library: { en: 'LIBRARY', ja: '図書館', icon: '📚', x: 648, y: 22,  w: 288, h: 214, fill: '#e8dffb', roadY: 266 },
      gym:     { en: 'GYM',     ja: '体育館', icon: '🏀', x: 24,  y: 300, w: 288, h: 214, fill: '#fde2c8', roadY: 540 },
      pool:    { en: 'POOL',    ja: 'プール', icon: '🏊', x: 336, y: 300, w: 288, h: 214, fill: '#cdebfb', roadY: 540 },
      station: { en: 'STATION', ja: '駅',     icon: '🚉', x: 648, y: 300, w: 288, h: 214, fill: '#e5eaef', roadY: 540 }
    },
    colors: {
      red:    { hex: '#d93829', ja: 'あか', mark: '★' },
      blue:   { hex: '#1c7ed6', ja: 'あお', mark: '●' },
      yellow: { hex: '#e6b400', ja: 'きいろ', mark: '▲' },
      green:  { hex: '#238a4b', ja: 'みどり', mark: '■' }
    },
    holdings: {
      book:   { emoji: '📕', en: 'a book',   ja: '本' },
      ball:   { emoji: '⚽', en: 'a ball',   ja: 'ボール' },
      racket: { emoji: '🎾', en: 'a racket', ja: 'ラケット' },
      dog:    { emoji: '🐕', en: 'a dog',    ja: '犬' },
      camera: { emoji: '📷', en: 'a camera', ja: 'カメラ' },
      guitar: { emoji: '🎸', en: 'a guitar', ja: 'ギター' },
      map:    { emoji: '🗺️', en: 'a map',    ja: '地図' }
    },
    items: {
      red_bag:  { emoji: '🎒', en: 'red bag',   ja: '赤いカバン', badge: '★あか' },
      blue_bag: { emoji: '👜', en: 'blue bag',  ja: '青いカバン', badge: '●あお' },
      racket:   { emoji: '🎾', en: 'racket',    ja: 'ラケット',   badge: '🎾' },
      book:     { emoji: '📘', en: 'book',      ja: '本',         badge: '📘' },
      lunch:    { emoji: '🍱', en: 'lunch box', ja: 'お弁当',     badge: '🍱' },
      umbrella: { emoji: '☂️', en: 'umbrella',  ja: 'かさ',       badge: '☂️' },
      water:    { emoji: '💧', en: 'water',     ja: 'お水',       badge: '💧' },
      ticket:   { emoji: '🎟️', en: 'ticket',    ja: 'チケット',   badge: '🎟️' }
    }
  };

  const UNIT_NAMES = {
    U01: "Unit 1: be動詞（肯定・否定・疑問）",
    U02: "Unit 2: 一般動詞（現在・否定・疑問）",
    U03: "Unit 3: 疑問詞（5W1H）",
    U04: "Unit 4: can・命令文・Let's",
    U05: "Unit 5: 複数形・数を尋ねる表現",
    U06: "Unit 6: 三人称単数現在（s / does）",
    U07: "Unit 7: 代名詞（所有格・目的格・所有代名詞）",
    U08: "Unit 8: 現在進行形（be + ~ing）",
    U09: "Unit 9: 一般動詞の過去形（規則・不規則）",
    U10: "Unit 10: be動詞の過去形・過去進行形",
    U11: "Unit 11: 前置詞・頻度副詞・時刻と日付",
    U12: "Unit 12: 不定詞・動名詞入門・重要構文",
    CUSTOM: "カスタム追加問題"
  };

  const SCORE_COURSES = {
    e5: { id: 'e5', name: '🟢 お手軽（英検5級）', sec: 60, target: 3000, rate: 18, minCoin: 150, plateSec: 12 },
    e4: { id: 'e4', name: '🔵 お勧め（英検4級）', sec: 90, target: 5000, rate: 22, minCoin: 220, plateSec: 13 },
    e3: { id: 'e3', name: '🟣 高級（英検3級）', sec: 120, target: 10000, rate: 28, minCoin: 320, plateSec: 14 }
  };

  const STEP_META = {
    1: { name: 'Step 1：単語・チャンク', desc: 'Step 1：まずは短い単語・チャンク（2〜3語）から！テンポよく音と意味に慣れよう' },
    2: { name: 'Step 2：短い1文', desc: 'Step 2：4〜6語の短い1文に挑戦！英語の語順（主語→動詞）を体で覚えよう' },
    3: { name: 'Step 3：しっかり1文', desc: 'Step 3：総仕上げ！中学レベルの本格的な長い1文をスラスラ読んで打てるようにしよう' }
  };

  const KB_LAYOUTS = {
    JIS: [
      [{ l:'1',s:'!',f:'LP'},{l:'2',s:'"',f:'LR'},{l:'3',s:'#',f:'LM'},{l:'4',s:'$',f:'LI'},{l:'5',s:'%',f:'LI'},{l:'6',s:'&',f:'RI'},{l:'7',s:"'",f:'RI'},{l:'8',s:'(',f:'RM'},{l:'9',s:')',f:'RR'},{l:'0',s:'',f:'RP'},{l:'-',s:'=',f:'RP'}],
      [{l:'Q',f:'LP'},{l:'W',f:'LR'},{l:'E',f:'LM'},{l:'R',f:'LI'},{l:'T',f:'LI'},{l:'Y',f:'RI'},{l:'U',f:'RI'},{l:'I',f:'RM'},{l:'O',f:'RR'},{l:'P',f:'RP'}],
      [{l:'A',f:'LP'},{l:'S',f:'LR'},{l:'D',f:'LM'},{l:'F',f:'LI'},{l:'G',f:'LI'},{l:'H',f:'RI'},{l:'J',f:'RI'},{l:'K',f:'RM'},{l:'L',f:'RR'},{l:';',s:'+',f:'RP'},{l:':',s:'*',f:'RP'}],
      [{id:'SL',l:'Shift',f:'LP',c:'w18'},{l:'Z',f:'LP'},{l:'X',f:'LR'},{l:'C',f:'LM'},{l:'V',f:'LI'},{l:'B',f:'LI'},{l:'N',f:'RI'},{l:'M',f:'RI'},{l:',',s:'<',f:'RM'},{l:'.',s:'>',f:'RR'},{l:'/',s:'?',f:'RP'},{id:'SR',l:'Shift',f:'RP',c:'w18'}],
      [{id:'SP',l:'SPACE',f:'TH',c:'wsp'}]
    ],
    US: [
      [{l:'1',s:'!',f:'LP'},{l:'2',s:'@',f:'LR'},{l:'3',s:'#',f:'LM'},{l:'4',s:'$',f:'LI'},{l:'5',s:'%',f:'LI'},{l:'6',s:'^',f:'RI'},{l:'7',s:'&',f:'RI'},{l:'8',s:'*',f:'RM'},{l:'9',s:'(',f:'RR'},{l:'0',s:')',f:'RP'},{l:'-',s:'_',f:'RP'}],
      [{l:'Q',f:'LP'},{l:'W',f:'LR'},{l:'E',f:'LM'},{l:'R',f:'LI'},{l:'T',f:'LI'},{l:'Y',f:'RI'},{l:'U',f:'RI'},{l:'I',f:'RM'},{l:'O',f:'RR'},{l:'P',f:'RP'}],
      [{l:'A',f:'LP'},{l:'S',f:'LR'},{l:'D',f:'LM'},{l:'F',f:'LI'},{l:'G',f:'LI'},{l:'H',f:'RI'},{l:'J',f:'RI'},{l:'K',f:'RM'},{l:'L',f:'RR'},{l:';',s:':',f:'RP'},{l:"'",s:'"',f:'RP'}],
      [{id:'SL',l:'Shift',f:'LP',c:'w18'},{l:'Z',f:'LP'},{l:'X',f:'LR'},{l:'C',f:'LM'},{l:'V',f:'LI'},{l:'B',f:'LI'},{l:'N',f:'RI'},{l:'M',f:'RI'},{l:',',s:'<',f:'RM'},{l:'.',s:'>',f:'RR'},{l:'/',s:'?',f:'RP'},{id:'SR',l:'Shift',f:'RP',c:'w18'}],
      [{id:'SP',l:'SPACE',f:'TH',c:'wsp'}]
    ]
  };

  const F_JP = { LP:'左小指', LR:'左薬指', LM:'左中指', LI:'左人差指', TH:'親指', RI:'右人差指', RM:'右中指', RR:'右薬指', RP:'右小指' };

  
  const UNIT_EIKEN_MAP = {
    '501':'5', '601':'5', '602':'5', '701':'5',
    '702':'4', '801':'4', '901':'3',
    'U01':'5', 'U02':'5', 'U03':'5', 'U04':'5', 'U05':'5', 'U06':'5', 'U07':'5', 'U08':'5',
    'U09':'4', 'U10':'4', 'U11':'4', 'U12':'4',
    'E3':'3', 'CUSTOM':'5'
  };

  global.EIGO_FLOW_APP_WORLD_DATA = {
    WORLD, UNIT_NAMES, SCORE_COURSES, STEP_META, KB_LAYOUTS, F_JP, UNIT_EIKEN_MAP
  };
})(typeof window !== 'undefined' ? window : globalThis);
