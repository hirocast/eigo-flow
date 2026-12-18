(() => {
    'use strict';

    /* =========================================================================
     * 1. WORLD & CURRICULUM DATA (Eiken Grade 5 - Grade 3 Scope Only)
     * ========================================================================= */
    const SCHEMA = 3;
    function getLocalDateStr(d) {
      const dt = d instanceof Date ? d : new Date();
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const day = String(dt.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    function todayKey() { return getLocalDateStr(new Date()); }

    const STORE_KEY = 'relay-town-ultimate-v2-multi';
    const LEGACY_STORE_KEY = 'relay-town-ultimate-v2';
    const CONTENT_VER = '2';
    window.EIGO_FLOW_VERSION = 'v377';
    const SRS_DAYS = [1, 3, 7, 14, 30];
    const SPEEDS = [0.7, 0.85, 1.0, 1.15];
    const SVGNS = 'http://www.w3.org/2000/svg';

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

    const UNITS = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.UNITS) || [];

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

    const BASE_SENTENCES = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.BASE_SENTENCES) || [];

    // Eiken Grade 3 Core Sentences (Middle School Graduation Level — strictly Eiken 3, no Pre-2+)
    const EIKEN3_SENTENCES = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.EIKEN3_SENTENCES) || [];


    // Score Challenge Courses & 145 Short High-Tempo Phrases (Sushida-Style Eiken 5-3)
    const SCORE_COURSES = {
      e5: { id: 'e5', name: '🟢 お手軽（英検5級）', sec: 60, target: 3000, rate: 18, minCoin: 150, plateSec: 12 },
      e4: { id: 'e4', name: '🔵 お勧め（英検4級）', sec: 90, target: 5000, rate: 22, minCoin: 220, plateSec: 13 },
      e3: { id: 'e3', name: '🟣 高級（英検3級）', sec: 120, target: 10000, rate: 28, minCoin: 320, plateSec: 14 }
    };

    const SCORE_PHRASES = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.SCORE_PHRASES) || {};


    const SCORE_SHORT_SENTENCES = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.SCORE_SHORT_SENTENCES) || {};

    const STEP_META = {
      1: { name: 'Step 1：単語・チャンク', desc: 'Step 1：まずは短い単語・チャンク（2〜3語）から！テンポよく音と意味に慣れよう' },
      2: { name: 'Step 2：短い1文', desc: 'Step 2：4〜6語の短い1文に挑戦！英語の語順（主語→動詞）を体で覚えよう' },
      3: { name: 'Step 3：しっかり1文', desc: 'Step 3：総仕上げ！中学レベルの本格的な長い1文をスラスラ読んで打てるようにしよう' }
    };


    // Kumon-Style Ordered Curriculum: Words -> Idioms -> Grammar -> 100% Promotion Test
    const KUMON_UNITS = window.EIGO_FLOW_STUDY_UNITS || [];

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
    const LEFT_F = new Set(['LP', 'LR', 'LM', 'LI']);
    const F_JP = { LP:'左小指', LR:'左薬指', LM:'左中指', LI:'左人差指', TH:'親指', RI:'右人差指', RM:'右中指', RR:'右薬指', RP:'右小指' };

    const UNIT_EIKEN_MAP = {
      '501':'5', '601':'5', '602':'5', '701':'5',
      '702':'4', '801':'4', '901':'3',
      'U01':'5', 'U02':'5', 'U03':'5', 'U04':'5', 'U05':'5', 'U06':'5', 'U07':'5', 'U08':'5',
      'U09':'4', 'U10':'4', 'U11':'4', 'U12':'4',
      'E3':'3', 'CUSTOM':'5'
    };

    const ALL_MISSIONS = [];
    const MISSION_BY_ID = {};
    const UNIT_BY_CODE = {};
    UNITS.forEach(u => {
      UNIT_BY_CODE[u.code] = u;
      u.missions.forEach(m => {
        const full = Object.assign({}, m, {
          unitCode: u.code, grade: u.grade, unitTitle: u.title,
          eiken: UNIT_EIKEN_MAP[u.code] || '5'
        });
        ALL_MISSIONS.push(full);
        MISSION_BY_ID[full.id] = full;
      });
    });

    /* =========================================================================
     * 2. HELPERS & DETERMINISTIC PRNG
     * ========================================================================= */
    const $ = (id) => document.getElementById(id);
    const $$ = (selector) => document.querySelectorAll(selector);
    const GEMINI_KEY_STORAGE = 'relaytown_gemini_key';
    const PERSIST_PREF_KEY = 'relaytown_persist_pref_v1';
    function getGeminiKey() { try { return localStorage.getItem(GEMINI_KEY_STORAGE) || ''; } catch (_) { return ''; } }
    function setGeminiKey(v) { try { localStorage.setItem(GEMINI_KEY_STORAGE, v); return true; } catch (_) { return false; } }
    function clearGeminiKey() { try { localStorage.removeItem(GEMINI_KEY_STORAGE); } catch (_) {} }
    const cleanEn = (s) => String(s || '').replace(/\s*\/\s*/g, ' ').replace(/\s+/g, ' ').trim();
    const normEn = (s) => cleanEn(s).toLowerCase().replace(/[^a-z0-9'\s]/g, '').replace(/\s+/g, ' ').trim();
    const todayDay = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
    const getTodayStr = () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const getYesterdayStr = () => {
      const d = new Date(Date.now() - 86400000);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const isMobileViewport = () => window.matchMedia && window.matchMedia('(max-width: 767px)').matches;

    function el(tag, attrs, ...kids) {
      const n = document.createElement(tag);
      if (attrs) {
        for (const [k, v] of Object.entries(attrs)) {
          if (v == null || v === false) continue;
          if (k === 'class') n.className = v;
          else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
          else n.setAttribute(k, v === true ? '' : String(v));
        }
      }
      kids.flat().forEach(c => {
        if (c == null || c === false) return;
        n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
      return n;
    }

    function svgEl(tag, attrs) {
      const n = document.createElementNS(SVGNS, tag);
      if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, String(v));
      return n;
    }

    function makeRng(seed) {
      let v = (seed >>> 0) || 1;
      return () => {
        v += 0x6D2B79F5;
        let t = Math.imul(v ^ (v >>> 15), v | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function shuffleWith(arr, rng) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor((rng ? rng() : Math.random()) * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function attrVal(p, key) {
      if (key === 'glasses') return p.glasses === true;
      return p[key] ?? null;
    }
    function matchRule(people, rule) {
      return people.filter(p => Object.entries(rule).every(([k, v]) => attrVal(p, k) === v));
    }
    function omitKeys(obj, keys) {
      const o = { ...obj };
      keys.forEach(k => delete o[k]);
      return o;
    }

    /* =========================================================================
     * 3. MATHEMATICAL CURRICULUM VALIDATOR (Auto-runs on Boot)
     * ========================================================================= */
    function validateCurriculum() {
      const errors = [];
      const seen = new Set();
      ALL_MISSIONS.forEach(m => {
        if (seen.has(m.id)) errors.push(`${m.id}: ID重複`);
        seen.add(m.id);
        const sol = matchRule(m.people, m.solve);
        if (sol.length !== 1 || sol[0].id !== m.answer) {
          errors.push(`${m.id}: solve条件が正解者1名と一致しません`);
        }
        Object.keys(m.solve).forEach(k => {
          if (matchRule(m.people, omitKeys(m.solve, [k])).length < 2) {
            errors.push(`${m.id}: 条件「${k}」を外しても1人に絞れてしまいます`);
          }
        });
        if (m.ask && m.ask.length) {
          const pre = matchRule(m.people, omitKeys(m.solve, m.ask));
          if (pre.length < 2) errors.push(`${m.id}: 質問前に1人に絞れています`);
          m.ask.forEach(k => {
            if (!(m.questions || []).some(q => q.reveals === k)) {
              errors.push(`${m.id}: ask「${k}」を明かす質問がありません`);
            }
          });
        }
        if (m.interrupt) {
          const bef = matchRule(m.people, m.interrupt.before || {});
          if (!bef.length || bef.some(p => p.id === m.answer)) {
            errors.push(`${m.id}: 予定変更の罠人物が不整合`);
          }
        }
        if (m.type === 'produce') {
          if (m.chunks.join(' ') !== cleanEn(m.en)) {
            errors.push(`${m.id}: チャンク結合が原文と不一致`);
          }
        }
        const plain = cleanEn(m.en);
        (m.keys || []).forEach(k => {
          if (!plain.includes(k)) errors.push(`${m.id}: キーワード「${k}」不在`);
        });
      });
      return errors;
    }

    /* =========================================================================
     * 4. MULTI-SAVE STORE, MIGRATION, STREAK & BACKUP/JSON RESTORE
     * ========================================================================= */
    const rawStore = (() => {
      let mem = null, ok = false;
      try { localStorage.setItem('_rtu2', '1'); localStorage.removeItem('_rtu2'); ok = true; } catch (e) {}
      return {
        persistent: ok,
        get: (k) => { try { return ok ? localStorage.getItem(k || STORE_KEY) : mem; } catch (e) { return mem; } },
        set: (v, k) => { try { if (ok) localStorage.setItem(k || STORE_KEY, v); else mem = v; } catch (e) { mem = v; } },
        del: (k) => { try { if (ok) localStorage.removeItem(k || STORE_KEY); mem = null; } catch (e) { mem = null; } }
      };
    })();

    function createBlankProfile(id, name) {
      const sysReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      return {
        id: id || 'p_1',
        name: name || 'セーブ 1',
        settings: {
          sound: true, speedIdx: 2, cud: false, reduce: !!sysReduce,
          theme: 'light', slash: true, kbLayout: 'JIS', audioConsent: true,
          dailyGoal: 15
        },
        stats: {
          totalChars: 0, bestWpm: 0, streakDays: 0,
          lastStudyDate: '', todayDate: getTodayStr(), todayCount: 0
        },
        missions: {},
        dojo: {},
        keyStats: {},
        awards: [],
        scoreBest: { e5: { coins: 0, count: 0 }, e4: { coins: 0, count: 0 }, e3: { coins: 0, count: 0 } },
        kumon: { passed: {}, gradePassed: {}, weak: {} }
      };
    }

    function sanitizeProfile(obj, fallbackId, fallbackName) {
      const base = createBlankProfile(fallbackId, fallbackName);
      if (!obj || typeof obj !== 'object') return base;
      const p = {
        id: typeof obj.id === 'string' && obj.id ? obj.id : base.id,
        name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 20) : base.name,
        settings: Object.assign(base.settings, obj.settings || {}),
        stats: Object.assign(base.stats, obj.stats || {}),
        missions: (obj.missions && typeof obj.missions === 'object') ? obj.missions : {},
        dojo: (obj.dojo && typeof obj.dojo === 'object') ? obj.dojo : {},
        keyStats: (obj.keyStats && typeof obj.keyStats === 'object') ? obj.keyStats : {},
        awards: Array.isArray(obj.awards) ? [...new Set(obj.awards.filter(x => typeof x === 'string'))] : [],
        scoreBest: Object.assign({ e5: { coins: 0, count: 0 }, e4: { coins: 0, count: 0 }, e3: { coins: 0, count: 0 } }, (obj.scoreBest && typeof obj.scoreBest === 'object') ? obj.scoreBest : {}),
        kumon: Object.assign({ passed: {}, gradePassed: {}, weak: {} }, (obj.kumon && typeof obj.kumon === 'object') ? obj.kumon : {})
      };
      if (p.settings.sound !== false) p.settings.audioConsent = true;
      normalizeDailyCount(p);
      return p;
    }

    function normalizeDailyCount(prof) {
      const today = getTodayStr();
      if (prof.stats.todayDate !== today) {
        prof.stats.todayDate = today;
        prof.stats.todayCount = 0;
      }
    }

    function defaultStore() {
      return {
        schema: SCHEMA,
        persist: rawStore.persistent,
        activeProfileId: 'p_1',
        custom: [],
        profiles: { p_1: createBlankProfile('p_1', 'セーブ 1') }
      };
    }

    function migrateStore(raw) {
      const base = defaultStore();
      if (!raw || typeof raw !== 'object') return base;
      // Multi-profile v3 format
      if (raw.profiles && typeof raw.profiles === 'object' && Object.keys(raw.profiles).length > 0) {
        const profiles = {};
        Object.entries(raw.profiles).forEach(([k, v], idx) => {
          profiles[k] = sanitizeProfile(v, k, `セーブ ${idx + 1}`);
        });
        const activeId = profiles[raw.activeProfileId] ? raw.activeProfileId : Object.keys(profiles)[0];
        return {
          schema: SCHEMA,
          persist: typeof raw.persist === 'boolean' ? raw.persist : base.persist,
          activeProfileId: activeId,
          custom: Array.isArray(raw.custom) ? raw.custom.filter(x => x && x.en && x.ja) : [],
          profiles
        };
      }
      // Single-profile v1/v2 legacy migration
      const p1 = sanitizeProfile(raw, 'p_1', 'セーブ 1');
      return {
        schema: SCHEMA,
        persist: typeof raw.persist === 'boolean' ? raw.persist : base.persist,
        activeProfileId: 'p_1',
        custom: Array.isArray(raw.custom) ? raw.custom.filter(x => x && x.en && x.ja) : [],
        profiles: { p_1: p1 }
      };
    }

    let STORE = (() => {
      const pref = rawStore.get(PERSIST_PREF_KEY);
      if (pref === 'off') {
        const s = defaultStore();
        s.persist = false;
        return s;
      }
      try {
        const cur = rawStore.get(STORE_KEY);
        if (cur) return migrateStore(JSON.parse(cur));
        const leg = rawStore.get(LEGACY_STORE_KEY);
        if (leg) return migrateStore(JSON.parse(leg));
      } catch (e) {}
      return defaultStore();
    })();

    // DATA always references the active profile for clean compatibility
    let DATA = STORE.profiles[STORE.activeProfileId];

    function syncActiveProfileRef() {
      if (!STORE.profiles[STORE.activeProfileId]) {
        const first = Object.keys(STORE.profiles)[0];
        if (first) STORE.activeProfileId = first;
        else {
          STORE.profiles.p_1 = createBlankProfile('p_1', 'セーブ 1');
          STORE.activeProfileId = 'p_1';
        }
      }
      DATA = STORE.profiles[STORE.activeProfileId];
      normalizeDailyCount(DATA);
    }

    function isSchoolModeActive() {
      return !!(playDojoMod && playDojoMod.isSchoolPlayActive());
    }

    function saveData() {
      if (!STORE.persist || isSchoolModeActive() || window.__EIGO_FLOW_READONLY__) return;
      STORE.updatedAt = Date.now();
      rawStore.set(JSON.stringify(STORE), STORE_KEY);
      try {
        if (typeof window.eigoFlowScheduleSaveSync === 'function') {
          window.eigoFlowScheduleSaveSync();
        }
        if (typeof window.eigoFlowScheduleFirebaseSaveSync === 'function') {
          window.eigoFlowScheduleFirebaseSaveSync();
        }
      } catch (_) {}
    }

    window.getEigoFlowStoreState = function() {
      return {
        store: STORE,
        updatedAt: Number(STORE && STORE.updatedAt) || 0
      };
    };

    window.applyRemoteEigoFlowStore = function(remoteStore) {
      if (!remoteStore || typeof remoteStore !== 'object' || !remoteStore.profiles) return false;
      const keepPersist = STORE.persist;
      let keepSilent = null;
      try {
        const sp = new URLSearchParams(location.search || '');
        if (sp.get('silent') === '1' || sp.get('silent') === 'true') keepSilent = true;
      } catch (_) {}
      const migrated = migrateStore(remoteStore);
      migrated.persist = keepPersist;
      migrated.updatedAt = Number(remoteStore.updatedAt) || Date.now();
      STORE = migrated;
      syncActiveProfileRef();
      if (keepSilent === true && DATA && DATA.settings) {
        DATA.settings.silentMode = true;
        DATA.settings.sound = false;
      }
      if (STORE.persist) rawStore.set(JSON.stringify(STORE), STORE_KEY);
      try { onProfileChanged(); } catch (_) {}
      try { applySettingsUI(); } catch (_) {}
      try { if (typeof renderGrade3SprintCard === 'function') renderGrade3SprintCard(); } catch (_) {}
      try { toast('☁️ 他の端末の最新データを読み込みました（続きから再開！）'); } catch (_) {}
      return true;
    };

    function recordStudyActivity(charsDelta, wpmVal) {
      if (isSchoolModeActive() || window.__EIGO_FLOW_READONLY__) return;
      normalizeDailyCount(DATA);
      const today = getTodayStr();
      if (DATA.stats.lastStudyDate !== today) {
        if (DATA.stats.lastStudyDate === getYesterdayStr()) {
          DATA.stats.streakDays = (DATA.stats.streakDays || 0) + 1;
        } else if (
          DATA.stats.lastStudyDate &&
          window.EigoFlowDailyQuest &&
          typeof window.EigoFlowDailyQuest.consumeStreakShieldIfNeeded === 'function' &&
          window.EigoFlowDailyQuest.consumeStreakShieldIfNeeded(DATA.stats.lastStudyDate, today, kmState())
        ) {
          DATA.stats.streakDays = (DATA.stats.streakDays || 0) + 1;
          try { toast('🛡️ 連続記録保護シールドが発動！1日休みから連続記録を守りました！'); } catch (_) {}
        } else {
          DATA.stats.streakDays = 1;
        }
        DATA.stats.lastStudyDate = today;
      }
      DATA.stats.todayDate = today;
      DATA.stats.todayCount = (DATA.stats.todayCount || 0) + 1;
      if (charsDelta > 0) DATA.stats.totalChars = (DATA.stats.totalChars || 0) + charsDelta;
      if (wpmVal && wpmVal > (DATA.stats.bestWpm || 0)) DATA.stats.bestWpm = wpmVal;
    }
    window.__eigoFlowRecordTodayQuestion = function () {
      try {
        if (window.__EIGO_FLOW_READONLY__) return (DATA && DATA.stats && DATA.stats.todayCount) || 0;
        const today = getTodayStr();
        if (!DATA.stats) DATA.stats = { streakDays: 0, lastStudyDate: '', todayDate: today, todayCount: 0 };
        if (DATA.stats.todayDate !== today) { DATA.stats.todayDate = today; DATA.stats.todayCount = 0; }
        DATA.stats.todayCount = (DATA.stats.todayCount || 0) + 1;
        DATA.stats.lastStudyDate = today;
        saveData();
        return DATA.stats.todayCount;
      } catch (_) { return null; }
    };
    window.__eigoFlowRefreshHome = function () {
      try { if (typeof renderHome === 'function') renderHome(); } catch (_) {}
    };

    function abortActiveSessionsForProfileSwitch() {
      try { stopScoreTimers(); } catch (_) {}
      try { stopSprintTimer(); } catch (_) {}
      try { stopEikenTimer(); } catch (_) {}
      try { stopShunkanTimer(); } catch (_) {}
      try { stopMicRec(); } catch (_) {}
      try { stopSpeech(); } catch (_) {}
      if (typeof KM !== 'undefined' && KM && KM.autoAdvTimer) { clearTimeout(KM.autoAdvTimer); KM.autoAdvTimer = null; }
      if (scoreMod) scoreMod.resetScore();
      if (typeof KM !== 'undefined') KM = null;
      if (typeof EK !== 'undefined') EK = null;
      if (shunkanMod) shunkanMod.resetShunkan();
      if (playDojoMod) playDojoMod.resetPlay();
      showView('viewHome');
    }

    function addNewProfile(rawName) {
      abortActiveSessionsForProfileSwitch();
      const count = Object.keys(STORE.profiles).length + 1;
      const name = String(rawName || '').trim().slice(0, 20) || `セーブ ${count}`;
      const newId = `p_${Date.now()}`;
      const np = createBlankProfile(newId, name);
      np.settings = { ...DATA.settings };
      STORE.profiles[newId] = np;
      STORE.activeProfileId = newId;
      syncActiveProfileRef();
      saveData();
      onProfileChanged();
      toast(`👤 「${name}」を作成して切り替えました`);
    }

    function switchProfile(pid) {
      if (!STORE.profiles[pid]) return;
      abortActiveSessionsForProfileSwitch();
      STORE.activeProfileId = pid;
      syncActiveProfileRef();
      saveData();
      onProfileChanged();
      toast(`👤 「${DATA.name}」に切り替えました`);
    }

    function onProfileChanged() {
      applySettingsUI();
      renderHome();
      if ($('dlgSettings').open) renderProfilesTable();
    }

    function encodeBackup(obj) {
      const bytes = new TextEncoder().encode(JSON.stringify(obj));
      let bin = '';
      bytes.forEach(b => { bin += String.fromCharCode(b); });
      return 'RTU1.' + btoa(bin);
    }

    function decodeBackup(str) {
      const clean = String(str || '').trim().replace(/^RTU1\./, '');
      const bin = atob(clean);
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    }

    /* =========================================================================
     * 5-6. AUDIO, SPEECH, UI UTILITIES & TYPING ENGINE (delegated to js/app-audio-speech.js & js/app-typing-ui.js)
     * ========================================================================= */
    const HAS_TTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    const SpeechRecAPI = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    let pendingSpeak = null;
    let activeRec = null;

    let audioSpeechMod = null;
    let typingUiMod = null;
    let kumonCoreMod = null;
    let coreModalsMod = null;
    let kumonRunMod = null;

    const sfx = {
      tap: () => audioSpeechMod && audioSpeechMod.sfx.tap(),
      pop: () => audioSpeechMod && audioSpeechMod.sfx.pop(),
      msg: () => audioSpeechMod && audioSpeechMod.sfx.msg(),
      nudge: () => audioSpeechMod && audioSpeechMod.sfx.nudge(),
      ng: () => audioSpeechMod && audioSpeechMod.sfx.ng(),
      ok: () => audioSpeechMod && audioSpeechMod.sfx.ok(),
      fanfare: () => audioSpeechMod && audioSpeechMod.sfx.fanfare && audioSpeechMod.sfx.fanfare()
    };

    function soundAllowed() { return audioSpeechMod ? audioSpeechMod.soundAllowed() : !!(DATA && DATA.settings && DATA.settings.sound); }
    function pickEnVoice() { return audioSpeechMod ? audioSpeechMod.pickEnVoiceBase() : null; }
    function buildProsodyParts(text, rate, basePitch) { return audioSpeechMod ? audioSpeechMod.buildProsodyParts(text, rate, basePitch) : []; }
    function stopSpeech() { return audioSpeechMod && audioSpeechMod.stopSpeech(); }
    function speakNow(texts, rateOverride) { return audioSpeechMod && audioSpeechMod.speakNow(texts, rateOverride); }
    function speakDialogue(linesArr, onSpeakerChange, rateOverride) { return audioSpeechMod && audioSpeechMod.speakDialogue(linesArr, onSpeakerChange, rateOverride); }
    function stopMicRec() { return audioSpeechMod && audioSpeechMod.stopMicRec(); }
    function normalizeWords(str) { return audioSpeechMod ? audioSpeechMod.normalizeWords(str) : []; }
    function p103ExpandTextToTokenSet(textOrAlts) { return audioSpeechMod ? audioSpeechMod.p103ExpandTextToTokenSet(textOrAlts) : new Set(); }
    function evaluatePronunciation(targetText, spokenTextOrAlts) { return audioSpeechMod ? audioSpeechMod.evaluatePronunciation(targetText, spokenTextOrAlts) : { pct: 0, hit: 0, total: 0, details: [] }; }
    function startMicCapture(btnEl, onTranscript, onError) { return audioSpeechMod && audioSpeechMod.startMicCapture(btnEl, onTranscript, onError); }
    function runLocalPrecisionCheck(text) { return audioSpeechMod ? audioSpeechMod.runLocalPrecisionCheck(text) : []; }
    function runOnlineLanguageToolCheck(text) { return audioSpeechMod ? audioSpeechMod.runOnlineLanguageToolCheck(text) : Promise.resolve([]); }
    function runGeminiWritingGrader(promptText, essayText) { return audioSpeechMod ? audioSpeechMod.runGeminiWritingGrader(promptText, essayText) : Promise.resolve(''); }
    function requestSpeak(texts, rateOverride) { return audioSpeechMod && audioSpeechMod.requestSpeak(texts, rateOverride); }
    function enableAudioAndSpeak(texts, rateOverride) { return audioSpeechMod && audioSpeechMod.enableAudioAndSpeak(texts, rateOverride); }

    function toast(msg) { return typingUiMod && typingUiMod.toast(msg); }
    function openDlg(id) { return typingUiMod && typingUiMod.openDlg(id); }
    function closeDlg(id) { return typingUiMod && typingUiMod.closeDlg(id); }
    function armConfirm(btn, label, fn) { return typingUiMod && typingUiMod.armConfirm(btn, label, fn); }
    function showView(id) { return typingUiMod && typingUiMod.showView(id); }
    function appendFormattedEn(parent, rawEn, keys, showSlash) { return typingUiMod && typingUiMod.appendFormattedEn(parent, rawEn, keys, showSlash); }
    function computeMasks(en, focus, step) { return typingUiMod ? typingUiMod.computeMasks(en, focus, step) : []; }
    function createTypingController(opts) { return typingUiMod ? typingUiMod.createTypingController(opts) : null; }
    /* =========================================================================
     * 7. HOME, SETTINGS & MULTI-SAVE RENDERERS
     * ========================================================================= */
    let homeMode = 'read';
    let homeScoreStep = 1;
    let validErrors = [];
    let dojoKbVisible = !isMobileViewport();

    let homeBindMod = null;
    function dueMissions() { return homeBindMod ? homeBindMod.dueMissions() : []; }
    function renderHeaderProfileSelect() { return homeBindMod && homeBindMod.renderHeaderProfileSelect(); }
    function applySettingsUI() { return homeBindMod && homeBindMod.applySettingsUI(); }
    function updateDojoKbVisibilityUI() { return homeBindMod && homeBindMod.updateDojoKbVisibilityUI(); }
    function renderHome() { return homeBindMod && homeBindMod.renderHome(); }
    /* =========================================================================
     * 8-9. PLAY & DOJO ENGINES (delegated to js/app-play-dojo.js)
     * ========================================================================= */
    let playDojoMod = null;
    let aiCoachMod = null;
    let tenseMasterMod = null;
    let kotobaMod = null;
    let shunkanMod = null;
    let scoreMod = null;
    let dialogsMod = null;
    const TM_PP_LIST = (window.EigoFlowTenseMaster && window.EigoFlowTenseMaster.TM_PP_LIST) || (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.TM_PP_LIST) || [];
    const SHUNKAN_PATTERNS = (window.EigoFlowShunkan && window.EigoFlowShunkan.SHUNKAN_PATTERNS) || (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.SHUNKAN_PATTERNS) || {};
    const SHUNKAN_FREE_TOPICS = (window.EigoFlowShunkan && window.EigoFlowShunkan.SHUNKAN_FREE_TOPICS) || (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.SHUNKAN_FREE_TOPICS) || {};

    function updateKfHomeBadge() { return kotobaMod && kotobaMod.updateKfHomeBadge(); }
    function renderKfGallery() { return kotobaMod && kotobaMod.renderKfGallery(); }
    function renderKfLobby() { return kotobaMod && kotobaMod.renderKfLobby(); }
    function openKotobaFlow(autoStartLv1) { return kotobaMod && kotobaMod.openKotobaFlow(autoStartLv1); }
    function startKotobaFlowStage(cat, level) { return kotobaMod && kotobaMod.startKotobaFlowStage(cat, level); }
    function startKotobaFlowRevenge(grade) { return kotobaMod && typeof kotobaMod.startKotobaFlowRevenge === 'function' ? kotobaMod.startKotobaFlowRevenge(grade) : false; }
    function loadKotobaFlowQuestion() { return kotobaMod && kotobaMod.loadKotobaFlowQuestion(); }
    function redrawKfTiles() { return kotobaMod && kotobaMod.redrawKfTiles(); }
    function submitKfTyping() { return kotobaMod && kotobaMod.submitKfTyping(); }

    function stopShunkanTimer() { return shunkanMod && shunkanMod.stopShunkanTimer(); }
    function updateShunkanHomeBadge() { return shunkanMod && shunkanMod.updateShunkanHomeBadge(); }
    function renderShunkanLobby() { return shunkanMod && shunkanMod.renderShunkanLobby(); }
    function startShunkanDrill(mode) { return shunkanMod && shunkanMod.startShunkanDrill(mode); }
    function openShunkanFreeTopic(topic) { return shunkanMod && shunkanMod.openShunkanFreeTopic(topic); }

    function stopScoreTimers() { return scoreMod && scoreMod.stopScoreTimers(); }
    function updateScoreKbVisibilityUI() { return scoreMod && scoreMod.updateScoreKbVisibilityUI(); }
    function startScoreChallenge(courseId, stepOverride) { return scoreMod && scoreMod.startScoreChallenge(courseId, stepOverride); }
    function nextScoreItem() { return scoreMod && scoreMod.nextScoreItem(); }

    function renderHistoryModal() { return dialogsMod && dialogsMod.renderHistoryModal(); }
    function parseLessonCode(raw) { return dialogsMod ? dialogsMod.parseLessonCode(raw) : null; }
    function launchLessonFromCode(raw, seed) { return dialogsMod ? dialogsMod.launchLessonFromCode(raw, seed) : false; }
    function updateTeacherDlg() { return dialogsMod && dialogsMod.updateTeacherDlg(); }
    function openAlbumDlg() { return dialogsMod && dialogsMod.openAlbumDlg(); }
    function openAnalyticsDlg() { return dialogsMod && dialogsMod.openAnalyticsDlg(); }
    function renderProfilesTable() { return dialogsMod && dialogsMod.renderProfilesTable(); }

    function startPlay(cfg) { return playDojoMod && playDojoMod.startPlay(cfg); }
    function stopSprintTimer() { return playDojoMod && playDojoMod.stopSprintTimer(); }
    function allDojoSentences() { return playDojoMod ? playDojoMod.allDojoSentences() : []; }
    function updateDojoAudioBanner() { return playDojoMod && playDojoMod.updateDojoAudioBanner(); }
    function launchDojoPreset(scope, level, setSize) { return playDojoMod && playDojoMod.launchDojoPreset(scope, level, setSize); }
    function startDojo() { return playDojoMod && playDojoMod.startDojo(); }
    function updateAiHomeBadge() { return aiCoachMod && aiCoachMod.updateAiHomeBadge(); }
    function applyAiSyncPayload(rawCode) { return aiCoachMod ? aiCoachMod.applyAiSyncPayload(rawCode) : { ok: false, message: 'AIモジュール未初期化' }; }
    function openAiCoach(tabName) { return aiCoachMod && aiCoachMod.openAiCoach(tabName); }
    function openTenseMaster(initialTab) { return tenseMasterMod && tenseMasterMod.openTenseMaster(initialTab); }
    function bindTenseMasterEvents() { return tenseMasterMod && tenseMasterMod.bindTenseMasterEvents(); }

    /* =========================================================================
     * 9B. SCORE CHALLENGE ENGINE (Sushida-Style Rapid Delivery Arcade)
     * ========================================================================= */
    // Score Challenge Arcade delegated to js/app-score-typing.js
    // Kumon Core, Core Modals & Kumon Run delegated to js/app-kumon-core.js, js/app-core-modals.js & js/app-kumon-run.js
    const KM_MISTAKE_META = (window.EigoFlowKumonCore && window.EigoFlowKumonCore.KM_MISTAKE_META) || {};
    const KM_CONTENT_STAGES = (window.EigoFlowKumonCore && window.EigoFlowKumonCore.KM_CONTENT_STAGES) || ['words', 'idioms', 'grammar'];
    const KM_STAGE_ORDER = (window.EigoFlowKumonCore && window.EigoFlowKumonCore.KM_STAGE_ORDER) || ['words', 'idioms', 'grammar', 'unit_test'];
    const KM_STAGE_NAMES = (window.EigoFlowKumonCore && window.EigoFlowKumonCore.KM_STAGE_NAMES) || {};
    const UNIT_GUIDES = (window.EigoFlowKumonCore && window.EigoFlowKumonCore.UNIT_GUIDES) || (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.UNIT_GUIDES) || {};
    const KM_SRS_DAYS = (window.EigoFlowKumonCore && window.EigoFlowKumonCore.KM_SRS_DAYS) || [1, 3, 7, 14, 30];

    let kmViewGrade = '5';
    let kmFreeMode = false;
    let KM = null;
    let pendingTargetGrade = '3';
    let todayBestAction = null;

    function processKumonItemResult(it, chars) { return kumonCoreMod && kumonCoreMod.processKumonItemResult(it, chars); }
    function kmNormalizeForEval(s) { return kumonCoreMod ? kumonCoreMod.kmNormalizeForEval(s) : String(s || '').trim().toLowerCase(); }
    function kmAnalyzeAnswerDiff(userAns, targetAns) { return kumonCoreMod ? kumonCoreMod.kmAnalyzeAnswerDiff(userAns, targetAns) : null; }
    function kmClassifyMistakeEntry(entry) { return kumonCoreMod && kumonCoreMod.kmClassifyMistakeEntry ? kumonCoreMod.kmClassifyMistakeEntry(entry) : null; }
    function kmRecordMistakeLog(entry) { return kumonCoreMod && kumonCoreMod.kmRecordMistakeLog(entry); }
    function revealGuideKumonAnswer() { return kumonCoreMod && kumonCoreMod.revealGuideKumonAnswer(); }
    function audioHintKumonAnswer(rate) { return kumonCoreMod && kumonCoreMod.audioHintKumonAnswer(rate); }
    function submitKumonAnswer() { return kumonCoreMod && kumonCoreMod.submitKumonAnswer(); }
    function hintKumonAnswer() { return kumonCoreMod && kumonCoreMod.hintKumonAnswer(); }
    function kmState() { return kumonCoreMod ? kumonCoreMod.kmState() : (DATA && DATA.kumon) || {}; }
    function kmGradeRank(g) { return kumonCoreMod ? kumonCoreMod.kmGradeRank(g) : 1; }
    function kmIsStageProvisional(unitId, stage) { return kumonCoreMod ? kumonCoreMod.kmIsStageProvisional(unitId, stage) : false; }
    function kmGoalProgress(targetGrade) { return kumonCoreMod ? kumonCoreMod.kmGoalProgress(targetGrade) : { verifiedPct: 0, provPct: 0, totalPct: 0 }; }
    function selectTargetGrade(tg, opts) { return kumonCoreMod && kumonCoreMod.selectTargetGrade(tg, opts); }
    function kmIsStagePassed(unitId, stage) { return kumonCoreMod ? kumonCoreMod.kmIsStagePassed(unitId, stage) : false; }
    function kmIsUnitMastered(unitId) { return kumonCoreMod ? kumonCoreMod.kmIsUnitMastered(unitId) : false; }
    function kmIsGradeUnitsAllMastered(grade) { return kumonCoreMod ? kumonCoreMod.kmIsGradeUnitsAllMastered(grade) : false; }
    function kmIsGradeUnlocked(grade) { return kumonCoreMod ? kumonCoreMod.kmIsGradeUnlocked(grade) : true; }
    function kmIsUnitUnlocked(unit) { return kumonCoreMod ? kumonCoreMod.kmIsUnitUnlocked(unit) : true; }
    function kmIsStageUnlocked(unit, stage) { return kumonCoreMod ? kumonCoreMod.kmIsStageUnlocked(unit, stage) : true; }
    function kmGetCurrentGrade() { return kumonCoreMod ? kumonCoreMod.kmGetCurrentGrade() : '5'; }
    function kmSyllabifyWord(word) { return kumonCoreMod ? kumonCoreMod.kmSyllabifyWord(word) : ''; }
    function kmRenderUnitGuide(unit, onProceed) { return kumonCoreMod && kumonCoreMod.kmRenderUnitGuideBase(unit, onProceed); }
    function kmAllItems() { return kumonCoreMod ? kumonCoreMod.kmAllItems() : []; }
    function p104RecordFsrs(cardKey, isOk, elapsedMs, stdMs, meta) { return kumonCoreMod ? kumonCoreMod.p104RecordFsrs(cardKey, isOk, elapsedMs, stdMs, meta) : null; }
    function p105GetDueEikenItems(grade, limit) { return kumonCoreMod ? kumonCoreMod.p105GetDueEikenItems(grade, limit) : []; }
    function p105StartFsrsDueReview(grade) { return kumonCoreMod && kumonCoreMod.p105StartFsrsDueReview(grade); }
    function p117GetPacing(grade) { return kumonCoreMod ? kumonCoreMod.p117GetPacing(grade) : { mode: 'normal', batchSize: 5, readingBatch: 4 }; }
    function p117OpenPatternDrill(grade) { return kumonCoreMod && kumonCoreMod.p117OpenPatternDrill(grade); }
    function p116GetDailyPrintStats(todayStr, goalOverride) { return kumonCoreMod ? kumonCoreMod.p116GetDailyPrintStats(todayStr, goalOverride) : { done: 0, goal: 5, nextNum: 1, completed: false }; }
    function p116RecordDailyPrintDone() { return kumonCoreMod && kumonCoreMod.p116RecordDailyPrintDone(); }
    function p116BuildPrintStackBar(stats) { return kumonCoreMod ? kumonCoreMod.p116BuildPrintStackBar(stats) : el('div'); }
    function p116EvaluateKumonGrade(scorePct, avgMs, stdMs) { return kumonCoreMod ? kumonCoreMod.p116EvaluateKumonGrade(scorePct, avgMs, stdMs) : null; }
    function p116GetSlowItemsForGrade(grade, limit) { return kumonCoreMod ? kumonCoreMod.p116GetSlowItemsForGrade(grade, limit) : []; }
    function p116StartSlowSpeedDrill(grade) { return kumonCoreMod && kumonCoreMod.p116StartSlowSpeedDrill(grade); }
    function p116QueueRepeatSet(grade, title, ids) { return kumonCoreMod && kumonCoreMod.p116QueueRepeatSet(grade, title, ids); }
    function p116GetPendingRepeatSet(grade, allowSameDay) { return kumonCoreMod ? kumonCoreMod.p116GetPendingRepeatSet(grade, allowSameDay) : null; }
    function p116StartRepeatSetDrill(grade) { return kumonCoreMod && kumonCoreMod.p116StartRepeatSetDrill(grade); }
    function p116VerifyReadAloudMatch(spokenText, targetText, sec, limitSec, wordsTotal) { return kumonCoreMod ? kumonCoreMod.p116VerifyReadAloudMatch(spokenText, targetText, sec, limitSec, wordsTotal) : {}; }
    function p106BuildLeechRescueBox(item, fsrsCard, grade) { return kumonCoreMod ? kumonCoreMod.p106BuildLeechRescueBox(item, fsrsCard, grade) : el('div'); }
    function kmRecordSrs(itemId, isClean) { return kumonCoreMod && kumonCoreMod.kmRecordSrsBase(itemId, isClean); }
    function kmGetDueItems() { return kumonCoreMod ? kumonCoreMod.kmGetDueItems() : []; }
    function startKumonSrsReview() { return kumonCoreMod && kumonCoreMod.startKumonSrsReview(); }

    function p111Ctx() { return coreModalsMod ? coreModalsMod.p111Ctx() : {}; }
    function p111OpenReadAndLookUpModal(items, title) { return coreModalsMod && coreModalsMod.p111OpenReadAndLookUpModal(items, title); }
    function p111OpenSentenceDictationModal(scriptText, title) { return coreModalsMod && coreModalsMod.p111OpenSentenceDictationModal(scriptText, title); }
    function p111OpenRapidVocabModal(grade) { return coreModalsMod && coreModalsMod.p111OpenRapidVocabModal(grade); }
    function p109BuildWordEpisodeBox(textOrWord, compact) { return coreModalsMod ? coreModalsMod.p109BuildWordEpisodeBox(textOrWord, compact) : el('div'); }
    function p109RenderKfStockTip(enWord) { return coreModalsMod && coreModalsMod.p109RenderKfStockTip(enWord); }
    function p108PickFirstCoreTarget(text) { return coreModalsMod ? coreModalsMod.p108PickFirstCoreTarget(text) : null; }
    function p108BuildHiddenCoreBox(item, isOk, chosenText) { return coreModalsMod ? coreModalsMod.p108BuildHiddenCoreBox(item, isOk, chosenText) : el('div'); }
    function p107OpenCoreLogicModal(initialTab, focusId, opts) { return coreModalsMod && coreModalsMod.p107OpenCoreLogicModal(initialTab, focusId, opts); }
    function p106OpenLeechModal(grade) { return coreModalsMod && coreModalsMod.p106OpenLeechModal(grade); }
    function p106BuildMemoryDashboardBox(tg) { return coreModalsMod ? coreModalsMod.p106BuildMemoryDashboardBox(tg) : el('div'); }

    function updateTodayBestCard() { return kumonRunMod && kumonRunMod.updateTodayBestCard(); }
    function kmFindNextTarget() { return kumonRunMod ? kumonRunMod.kmFindNextTarget() : { kind: 'all_done' }; }
    function updateKumonHomeCard() { return kumonRunMod && kumonRunMod.updateKumonHomeCard(); }
    function updateKumonKbVisibilityUI() { return kumonRunMod && kumonRunMod.updateKumonKbVisibilityUI(); }
    function kmGradeStats(grade) { return kumonRunMod ? kumonRunMod.kmGradeStats(grade) : { totalStages: 0, passedStages: 0, promoPassed: false, pct: 0 }; }
    function renderKumonMap() { return kumonRunMod && kumonRunMod.renderKumonMap(); }
    function buildKumonQueue(items) { return kumonRunMod ? kumonRunMod.buildKumonQueue(items) : []; }
    function kmUnitItems(unit, stage) { return kumonRunMod ? kumonRunMod.kmUnitItems(unit, stage) : []; }
    function startKumonStage(unit, stage, weakOnly) { return kumonRunMod && kumonRunMod.startKumonStage(unit, stage, weakOnly); }
    function startKumonScaffold(unit, stage) { return kumonRunMod && kumonRunMod.startKumonScaffold(unit, stage); }
    function startKumonPromoTest(grade) { return kumonRunMod && kumonRunMod.startKumonPromoTest(grade); }
    function startKumonDiagnostic(targetGrade) { return kumonRunMod && kumonRunMod.startKumonDiagnostic(targetGrade); }
    function startKumonFastScan(grades, label) { return kumonRunMod && kumonRunMod.startKumonFastScan(grades, label); }
    function startKumonGlobalWeakDrill() { return kumonRunMod && kumonRunMod.startKumonGlobalWeakDrill(); }
    function openKumonTestStage(showGuideFirst) { return kumonRunMod && kumonRunMod.openKumonTestStage(showGuideFirst); }
    function loadKumonItem() { return kumonRunMod && kumonRunMod.loadKumonItem(); }
    function advanceKumonNext() { return kumonRunMod && kumonRunMod.advanceKumonNext(); }
    function finishKumonRun() { return kumonRunMod && kumonRunMod.finishKumonRun(); }
    /* =========================================================================
     * 9A-2. SHUNKAN EIGOSAKUBUN (delegated to js/app-shunkan.js)
     * ========================================================================= */
    /* =========================================================================
     * 9A-3 & 9B. G5 CONVERSATION DOJO, EIKEN SUITE & BRIDGES (delegated to app-g5-talk & app-eiken-*)
     * ========================================================================= */
    let g5TalkMod = null;
    let eikenCoreMod = null;
    let eikenStudyMod = null;
    let eikenRunMod = null;
    let eikenOutputMod = null;

    const EIKEN5_FULL_VOCAB = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.EIKEN5_FULL_VOCAB) || [];
    const G5_RAPID_QA = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.G5_RAPID_QA) || [];
    let g5VocabCat = 'all';
    let g5VdQueue = [];
    let g5VdIdx = 0;

    const EIKEN_EXAM_DATA = window.EIGO_FLOW_EIKEN_DATA || {};
    let ekGrade = '5';
    let EK = null;
    let ekTimerId = null;

    function g5AllVocabFlat() { return g5TalkMod ? g5TalkMod.g5AllVocabFlat() : []; }
    function updateG5HomeBadge() { return g5TalkMod && g5TalkMod.updateG5HomeBadge(); }
    function switchG5Tab(tab) { return g5TalkMod && g5TalkMod.switchG5Tab(tab); }
    function renderG5Qa() { return g5TalkMod && g5TalkMod.renderG5Qa(); }
    function submitG5Qa(raw, isVoice) { return g5TalkMod && g5TalkMod.submitG5Qa(raw, isVoice); }
    function renderG5Palette() { return g5TalkMod && g5TalkMod.renderG5Palette(); }
    function renderG5RoleplayMenu() { return g5TalkMod && g5TalkMod.renderG5RoleplayMenu(); }
    function startG5Roleplay(scene) { return g5TalkMod && g5TalkMod.startG5Roleplay(scene); }
    function showG5RpTurn() { return g5TalkMod && g5TalkMod.showG5RpTurn(); }
    function submitG5RpReply(raw) { return g5TalkMod && g5TalkMod.submitG5RpReply(raw); }
    function renderG5VocabBank() { return g5TalkMod && g5TalkMod.renderG5VocabBankBase(); }
    function startG5VocabDrill() { return g5TalkMod && g5TalkMod.startG5VocabDrillBase(); }
    function loadG5VocabDrillItem() { return g5TalkMod && g5TalkMod.loadG5VocabDrillItem(); }
    function checkG5VocabDrill(raw) { return g5TalkMod && g5TalkMod.checkG5VocabDrill(raw); }

    function stopEikenTimer() { return eikenCoreMod && eikenCoreMod.stopEikenTimer(); }
    function fmtMmSs(sec) { return eikenCoreMod ? eikenCoreMod.fmtMmSs(sec) : '00:00'; }
    function ekBuildSvgScene(key) { return eikenCoreMod ? eikenCoreMod.ekBuildSvgSceneBase(key) : ''; }
    function ekWeakMap() { return eikenCoreMod ? eikenCoreMod.ekWeakMap() : {}; }
    function ekPassedMap() { return eikenCoreMod ? eikenCoreMod.ekPassedMap() : {}; }
    function updateEikenHomeBadge() { return eikenCoreMod && eikenCoreMod.updateEikenHomeBadge(); }
    function ekGradeLabel(g) { return eikenCoreMod ? eikenCoreMod.ekGradeLabel(g) : ('英検' + g + '級'); }
    function renderEikenMenu() { return eikenCoreMod && eikenCoreMod.renderEikenMenuBase(); }
    function startEikenMock(grade) { return eikenCoreMod && eikenCoreMod.startEikenMock(grade); }
    function startEikenPart(partKey, weakIdsOverride, opts) { return eikenCoreMod && eikenCoreMod.startEikenPart(partKey, weakIdsOverride, opts); }
    function startEikenGlobalWeakDrill() { return eikenCoreMod && eikenCoreMod.startEikenGlobalWeakDrill(); }
    function p68StartMasteryGapScan(grade) { return eikenCoreMod && eikenCoreMod.p68StartMasteryGapScan(grade); }
    function p90ShuffleChoiceItem(item) { return eikenCoreMod ? eikenCoreMod.p90ShuffleChoiceItem(item) : item; }
    function p90ShuffleChoiceQueue(queue) { return eikenCoreMod ? eikenCoreMod.p90ShuffleChoiceQueue(queue) : queue; }
    function p98GetStdTimeMs(part) { return eikenCoreMod ? eikenCoreMod.p98GetStdTimeMs(part) : 25000; }
    function p102YouGlishUrl(phrase) { return eikenCoreMod ? eikenCoreMod.p102YouGlishUrl(phrase) : ''; }
    function p102DetectConnectedSpeech(sentence) { return eikenCoreMod ? eikenCoreMod.p102DetectConnectedSpeech(sentence) : []; }
    function p102OpenPronLabModal(sentences, initialIdx, title) { return eikenCoreMod && eikenCoreMod.p102OpenPronLabModal(sentences, initialIdx, title); }
    function p101CalcReadLimitSec(wordCount, grade) { return eikenCoreMod ? eikenCoreMod.p101CalcReadLimitSec(wordCount, grade) : 30; }
    function p101StopOverlap() { return eikenCoreMod && eikenCoreMod.p101StopOverlap(); }
    function p101PlayOverlapSequence(sentences, onStep) { return eikenCoreMod && eikenCoreMod.p101PlayOverlapSequence(sentences, onStep); }
    function k13RecordReadingAction(passageId, actionKind, extra, storeKey) { return eikenCoreMod ? eikenCoreMod.k13RecordReadingAction(passageId, actionKind, extra, storeKey) : null; }
    function k13EvaluateReadingClear(rec, isSilent) { return eikenCoreMod ? eikenCoreMod.k13EvaluateReadingClear(rec, isSilent) : {}; }
    function k13BuildStepBadgeRow(rec, isSilent) { return eikenCoreMod ? eikenCoreMod.k13BuildStepBadgeRow(rec, isSilent) : el('div'); }

    function k8BuildUnitEPencilBox(unit, opts) { return eikenStudyMod ? eikenStudyMod.k8BuildUnitEPencilBox(unit, opts) : null; }
    function p99BuildEPencilPanel(passageId, passageText, grade, onStateChange) { return eikenStudyMod ? eikenStudyMod.p99BuildEPencilPanel(passageId, passageText, grade, onStateChange) : null; }
    function openEikenStage() { return eikenStudyMod && eikenStudyMod.openEikenStage(); }
    function ekFindRelatedUnit(grade, item) { return eikenStudyMod ? eikenStudyMod.ekFindRelatedUnit(grade, item) : null; }
    function p67LaunchConfetti() { return eikenStudyMod && eikenStudyMod.p67LaunchConfetti(); }
    function p67RecordConquered(itemId) { return eikenStudyMod && eikenStudyMod.p67RecordConquered(itemId); }
    function p67ComputeGrowthStats() { return eikenStudyMod ? eikenStudyMod.p67ComputeGrowthStats() : { gradeStats: {}, grandTotal: 0, grandSolved: 0, totalPct: 0 }; }
    function recordEikenAnswer(item, isOk, explainHtml, chosenText) { return eikenStudyMod && eikenStudyMod.recordEikenAnswerBase(item, isOk, explainHtml, chosenText); }
    function p65IsDraftAnswered(i) { return eikenStudyMod ? eikenStudyMod.p65IsDraftAnswered(i) : false; }
    function p65SubmitMockReview() { return eikenStudyMod && eikenStudyMod.p65SubmitMockReview(); }
    function p65OpenMockReviewModal() { return eikenStudyMod && eikenStudyMod.p65OpenMockReviewModal(); }
    function p96BuildGrammarMiniQuiz(unit, count = 2) { return eikenStudyMod ? eikenStudyMod.p96BuildGrammarMiniQuiz(unit, count) : []; }
    function p94OpenGrammarBridge(passageId, onContinueReading) { return eikenStudyMod && eikenStudyMod.p94OpenGrammarBridge(passageId, onContinueReading); }
    function p92BuildReadingBridgePanel(passageId) { return eikenStudyMod ? eikenStudyMod.p92BuildReadingBridgePanel(passageId) : null; }
    function kfGetCategories() { return eikenStudyMod ? eikenStudyMod.kfGetCategories() : []; }

    function loadEikenQuestion() { return eikenRunMod && eikenRunMod.loadEikenQuestionBase(); }
    function finishEikenSession() { return eikenRunMod && eikenRunMod.finishEikenSessionBase(); }

    function startEikenSpeaking(grade) { return eikenOutputMod && eikenOutputMod.startEikenSpeaking(grade); }
    function startEikenWritingInterview(grade, initialTab, opts) { return eikenOutputMod && eikenOutputMod.startEikenWritingInterviewBase(grade, initialTab, opts); }
    /* =========================================================================
     * 10. TEACHER / ALBUM / ANALYTICS / PROFILES DIALOGS (delegated to js/app-dialogs.js)
     * ========================================================================= */
    /* =========================================================================
     * 11. EVENTS, CONFLICT-FREE KEYBOARD CONTROL & BOOTSTRAP
     * ========================================================================= */


    // Grammar & Reading Bridges + kfGetCategories delegated to js/app-eiken-study.js

    // Kotoba Flow UI & pixel art gallery delegated to js/app-kotoba-flow.js
    function applyHomeFocusMode(simpleMode) { return homeBindMod && homeBindMod.applyHomeFocusMode(simpleMode); }
    function bindAll() { return homeBindMod && homeBindMod.bindAll(); }
    function checkHashLaunch() { return homeBindMod ? homeBindMod.checkHashLaunch() : false; }
    function wrapBridgeFn(name, makeWrapper) {
      const table = {
        renderEikenMenu: [() => renderEikenMenu, (v) => { renderEikenMenu = v; }],
        finishEikenSession: [() => finishEikenSession, (v) => { finishEikenSession = v; }],
        loadEikenQuestion: [() => loadEikenQuestion, (v) => { loadEikenQuestion = v; }],
        renderFluencyDojo: [() => renderFluencyDojo, (v) => { renderFluencyDojo = v; }],
        startEikenWritingInterview: [() => startEikenWritingInterview, (v) => { startEikenWritingInterview = v; }],
        renderGrowthHub: [() => renderGrowthHub, (v) => { renderGrowthHub = v; }],
        pickEnVoice: [() => pickEnVoice, (v) => { pickEnVoice = v; }],
        flSpeakRate: [() => flSpeakRate, (v) => { flSpeakRate = v; }],
        p38StartFullInterviewRehearsal: [() => p38StartFullInterviewRehearsal, (v) => { p38StartFullInterviewRehearsal = v; }],
        recordEikenAnswer: [() => recordEikenAnswer, (v) => { recordEikenAnswer = v; }],
        kmRecordSrs: [() => kmRecordSrs, (v) => { kmRecordSrs = v; }],
        kmRenderUnitGuide: [() => kmRenderUnitGuide, (v) => { kmRenderUnitGuide = v; }],
        renderRoleplayTab: [() => renderRoleplayTab, (v) => { renderRoleplayTab = v; }],
        recordStudyActivity: [() => recordStudyActivity, (v) => { recordStudyActivity = v; }],
        p6CreateMicWidget: [() => p6CreateMicWidget, (v) => { p6CreateMicWidget = v; }],
        p9BuildReportText: [() => p9BuildReportText, (v) => { p9BuildReportText = v; }],
        renderG5VocabBank: [() => renderG5VocabBank, (v) => { renderG5VocabBank = v; }],
        startG5VocabDrill: [() => startG5VocabDrill, (v) => { startG5VocabDrill = v; }],
        renderPronClinicTab: [() => renderPronClinicTab, (v) => { renderPronClinicTab = v; }],
        renderP18RallyTab: [() => renderP18RallyTab, (v) => { renderP18RallyTab = v; }],
        p20BuildWrongExplain: [() => p20BuildWrongExplain, (v) => { p20BuildWrongExplain = v; }],
        ekBuildSvgScene: [() => ekBuildSvgScene, (v) => { ekBuildSvgScene = v; }]
      };
      const pair = table[name];
      if (!pair) throw new Error('Unknown wrapFn target: ' + name);
      const next = makeWrapper(pair[0]());
      if (typeof next === 'function') pair[1](next);
    }

    function createAppBridge() {
      return {
        get DATA() { return DATA; },
        set DATA(v) { DATA = v; },
        get STORE() { return STORE; },
        set STORE(v) { STORE = v; },
        get rawStore() { return rawStore; },
        get validErrors() { return validErrors; },
        get dojoKbVisible() { return dojoKbVisible; },
        set dojoKbVisible(v) { dojoKbVisible = !!v; },
        get homeMode() { return homeMode; },
        set homeMode(v) { homeMode = String(v); },
        get EIKEN5_FULL_VOCAB() { return typeof EIKEN5_FULL_VOCAB !== 'undefined' ? EIKEN5_FULL_VOCAB : []; },
        get EIKEN4_FULL_VOCAB() { return typeof EIKEN4_FULL_VOCAB !== 'undefined' ? EIKEN4_FULL_VOCAB : []; },
        get EIKEN3_FULL_VOCAB() { return typeof EIKEN3_FULL_VOCAB !== 'undefined' ? EIKEN3_FULL_VOCAB : []; },
        get G5_RAPID_QA() { return G5_RAPID_QA; },
        get g5VocabCat() { return g5VocabCat; },
        set g5VocabCat(v) { g5VocabCat = String(v); },
        get g5VdQueue() { return g5VdQueue; },
        set g5VdQueue(v) { g5VdQueue = v; },
        get g5VdIdx() { return g5VdIdx; },
        set g5VdIdx(v) { g5VdIdx = Number(v) || 0; },
        get EIKEN_EXAM_DATA() { return typeof EIKEN_EXAM_DATA !== 'undefined' ? EIKEN_EXAM_DATA : {}; },
        get SHUNKAN_PATTERNS() { return SHUNKAN_PATTERNS; },
        get SHUNKAN_FREE_TOPICS() { return SHUNKAN_FREE_TOPICS; },
        get KM_VISUAL_LESSONS() { return KM_VISUAL_LESSONS; },
        get FL_FLASH_ITEMS() { return FL_FLASH_ITEMS; },
        get FL_SHADOW_ITEMS() { return FL_SHADOW_ITEMS; },
        get FL_CONV_ITEMS() { return FL_CONV_ITEMS; },
        get P5_ROLEPLAY_SCENARIOS() { return P5_ROLEPLAY_SCENARIOS; },
        get P13_PRON_CLINIC() { return P13_PRON_CLINIC; },
        get P18_RALLY_PROMPTS() { return P18_RALLY_PROMPTS; },
        get P28_LINK_QUIZ() { return P28_LINK_QUIZ; },
        get TM_PP_LIST() { return TM_PP_LIST; },
        get homeScoreStep() { return homeScoreStep; },
        set homeScoreStep(v) { homeScoreStep = Number(v) || 1; },
        get KM() { return KM; },
        set KM(v) { KM = v; },
        get kmViewGrade() { return kmViewGrade; },
        set kmViewGrade(v) { kmViewGrade = String(v); },
        get kmFreeMode() { return kmFreeMode; },
        set kmFreeMode(v) { kmFreeMode = !!v; },
        get pendingTargetGrade() { return pendingTargetGrade; },
        set pendingTargetGrade(v) { pendingTargetGrade = v; },
        get todayBestAction() { return todayBestAction; },
        set todayBestAction(v) { todayBestAction = v; },
        get pendingSpeak() { return pendingSpeak; },
        set pendingSpeak(v) { pendingSpeak = v; },
        get activeRec() { return activeRec; },
        set activeRec(v) { activeRec = v; },
        get EK() { return EK; },
        set EK(v) { EK = v; },
        get ekGrade() { return ekGrade; },
        set ekGrade(v) { ekGrade = String(v); },
        get ekTimerId() { return ekTimerId; },
        set ekTimerId(v) { ekTimerId = v; },
        get p16VocabGrade() { return p16VocabGrade; },
        set p16VocabGrade(v) { p16VocabGrade = String(v); },
        get kmGuideSeen() { return kumonCoreMod ? kumonCoreMod.kmGuideSeen : new Set(); },
        get flTab() { return flTab; },
        set flTab(v) { flTab = String(v); },
        get flIdx() { return flIdx; },
        set flIdx(v) { flIdx = Number(v) || 0; },
        get flStartMs() { return flStartMs; },
        set flStartMs(v) { flStartMs = Number(v) || 0; },
        get p5RoleIdx() { return p5RoleIdx; },
        set p5RoleIdx(v) { p5RoleIdx = Number(v) || 0; },
        get p5RoleTurn() { return p5RoleTurn; },
        set p5RoleTurn(v) { p5RoleTurn = Number(v) || 0; },
        get p5RoleHistory() { return p5RoleHistory; },
        set p5RoleHistory(v) { p5RoleHistory = v; },
        get p13PronIdx() { return p13PronIdx; },
        set p13PronIdx(v) { p13PronIdx = Number(v) || 0; },
        get p18RallyCount() { return p18RallyCount; },
        set p18RallyCount(v) { p18RallyCount = Number(v) || 0; },
        get p18RallyStartMs() { return p18RallyStartMs; },
        set p18RallyStartMs(v) { p18RallyStartMs = Number(v) || 0; },
        get p18RallyIdx() { return p18RallyIdx; },
        set p18RallyIdx(v) { p18RallyIdx = Number(v) || 0; },
        get p24RallyGenre() { return p24RallyGenre; },
        set p24RallyGenre(v) { p24RallyGenre = String(v); },
        get P33_OFFICIAL_MOCK_SPEC() { return examRehearsalMod ? examRehearsalMod.P33_OFFICIAL_MOCK_SPEC : {}; },
        get P66_WRITING_SPELLING_50() { return writingAccentMod ? writingAccentMod.P66_WRITING_SPELLING_50 : []; },
        SCHEMA: SCHEMA,
        PERSIST_PREF_KEY: PERSIST_PREF_KEY,
        SRS_DAYS: SRS_DAYS,
        SPEEDS: SPEEDS,
        KB_LAYOUTS: KB_LAYOUTS,
        LEFT_F: LEFT_F,
        F_JP: F_JP,
        WORLD: WORLD,
        UNIT_NAMES: UNIT_NAMES,
        BASE_SENTENCES: BASE_SENTENCES,
        EIKEN3_SENTENCES: EIKEN3_SENTENCES,
        UNIT_EIKEN_MAP: UNIT_EIKEN_MAP,
        CONTENT_VER: CONTENT_VER,
        UNITS: UNITS,
        ALL_MISSIONS: ALL_MISSIONS,
        MISSION_BY_ID: MISSION_BY_ID,
        UNIT_BY_CODE: UNIT_BY_CODE,
        SCORE_COURSES: SCORE_COURSES,
        SCORE_PHRASES: SCORE_PHRASES,
        SCORE_SHORT_SENTENCES: SCORE_SHORT_SENTENCES,
        STEP_META: STEP_META,
        KM_MISTAKE_META: KM_MISTAKE_META,
        KM_CONTENT_STAGES: KM_CONTENT_STAGES,
        KM_STAGE_ORDER: KM_STAGE_ORDER,
        KM_STAGE_NAMES: KM_STAGE_NAMES,
        UNIT_GUIDES: UNIT_GUIDES,
        KUMON_UNITS: KUMON_UNITS,
        HAS_TTS: HAS_TTS,
        SpeechRecAPI: SpeechRecAPI,
        $: (id) => $(id),
        $$: (sel) => $$(sel),
        cleanEn: (...a) => cleanEn(...a),
        normEn: (...a) => normEn(...a),
        todayDay: () => todayDay(),
        todayKey: () => todayKey(),
        getLocalDateStr: (...a) => getLocalDateStr(...a),
        el: (...a) => el(...a),
        svgEl: (...a) => svgEl(...a),
        makeRng: (...a) => makeRng(...a),
        shuffleWith: (...a) => shuffleWith(...a),
        matchRule: (...a) => matchRule(...a),
        omitKeys: (...a) => omitKeys(...a),
        getGeminiKey: () => getGeminiKey(),
        setGeminiKey: (...a) => setGeminiKey(...a),
        clearGeminiKey: () => clearGeminiKey(),
        saveData: () => saveData(),
        recordStudyActivity: (...a) => recordStudyActivity(...a),
        isSchoolModeActive: () => isSchoolModeActive(),
        isMutePlayActive: () => Boolean(playDojoMod && playDojoMod.isMutePlayActive()),
        isKfActive: () => Boolean(kotobaMod && kotobaMod.isKfActive()),
        setShGrade: (g) => { if (shunkanMod) shunkanMod.setShGrade(g); },
        soundAllowed: () => soundAllowed(),
        pickEnVoice: (...a) => pickEnVoice(...a),
        buildProsodyParts: (...a) => buildProsodyParts(...a),
        sfx: sfx,
        stopSpeech: () => stopSpeech(),
        speakNow: (...a) => speakNow(...a),
        speakDialogue: (...a) => speakDialogue(...a),
        enableAudioAndSpeak: (...a) => enableAudioAndSpeak(...a),
        requestSpeak: (...a) => requestSpeak(...a),
        startMicCapture: (...a) => startMicCapture(...a),
        stopMicRec: () => stopMicRec(),
        normalizeWords: (...a) => normalizeWords(...a),
        p103ExpandTextToTokenSet: (...a) => p103ExpandTextToTokenSet(...a),
        runLocalPrecisionCheck: (...a) => runLocalPrecisionCheck(...a),
        runGeminiWritingGrader: (...a) => runGeminiWritingGrader(...a),
        toast: (...a) => toast(...a),
        showView: (...a) => showView(...a),
        appendFormattedEn: (...a) => appendFormattedEn(...a),
        createTypingController: (...a) => createTypingController(...a),
        applySettingsUI: () => applySettingsUI(),
        updateDojoKbVisibilityUI: () => updateDojoKbVisibilityUI(),
        updateDojoAudioBanner: () => updateDojoAudioBanner(),
        updateKumonKbVisibilityUI: () => updateKumonKbVisibilityUI(),
        renderHome: () => renderHome(),
        stopShunkanTimer: () => stopShunkanTimer(),
        stopScoreTimers: () => stopScoreTimers(),
        stopSprintTimer: () => stopSprintTimer(),
        stopEikenTimer: () => stopEikenTimer(),
        kmNormalizeForEval: (...a) => kmNormalizeForEval(...a),
        kmState: () => kmState(),
        kmIsStagePassed: (...a) => kmIsStagePassed(...a),
        kmAllItems: () => kmAllItems(),
        kmGetDueItems: () => kmGetDueItems(),
        kmClassifyMistakeEntry: (...a) => kmClassifyMistakeEntry(...a),
        kmRecordMistakeLog: (...a) => kmRecordMistakeLog(...a),
        kmGradeRank: (...a) => kmGradeRank(...a),
        kmIsStageProvisional: (...a) => kmIsStageProvisional(...a),
        kmGoalProgress: (...a) => kmGoalProgress(...a),
        selectTargetGrade: (...a) => selectTargetGrade(...a),
        kmIsUnitMastered: (...a) => kmIsUnitMastered(...a),
        kmIsGradeUnitsAllMastered: (...a) => kmIsGradeUnitsAllMastered(...a),
        kmIsUnitUnlocked: (...a) => kmIsUnitUnlocked(...a),
        kmIsStageUnlocked: (...a) => kmIsStageUnlocked(...a),
        kmRenderUnitGuide: (...a) => kmRenderUnitGuide(...a),
        processKumonItemResult: (...a) => processKumonItemResult(...a),
        revealGuideKumonAnswer: (...a) => revealGuideKumonAnswer(...a),
        audioHintKumonAnswer: (...a) => audioHintKumonAnswer(...a),
        submitKumonAnswer: (...a) => submitKumonAnswer(...a),
        hintKumonAnswer: (...a) => hintKumonAnswer(...a),
        getTodayStr: () => getTodayStr(),
        syncActiveProfileRef: () => syncActiveProfileRef(),
        addNewProfile: (...a) => addNewProfile(...a),
        switchProfile: (...a) => switchProfile(...a),
        onProfileChanged: () => onProfileChanged(),
        encodeBackup: (...a) => encodeBackup(...a),
        decodeBackup: (...a) => decodeBackup(...a),
        sanitizeProfile: (...a) => sanitizeProfile(...a),
        migrateStore: (...a) => migrateStore(...a),
        createBlankProfile: (...a) => createBlankProfile(...a),
        openDlg: (...a) => openDlg(...a),
        closeDlg: (...a) => closeDlg(...a),
        armConfirm: (...a) => armConfirm(...a),
        renderHeaderProfileSelect: () => renderHeaderProfileSelect(),
        renderProfilesTable: () => renderProfilesTable(),
        startPlay: (...a) => startPlay(...a),
        launchDojoPreset: (...a) => launchDojoPreset(...a),
        launchLessonFromCode: (...a) => launchLessonFromCode(...a),
        allDojoSentences: () => allDojoSentences(),
        kfGetCategories: () => kfGetCategories(),
        evaluatePronunciation: (...a) => evaluatePronunciation(...a),
        runOnlineLanguageToolCheck: (...a) => runOnlineLanguageToolCheck(...a),
        computeMasks: (...a) => computeMasks(...a),
        kmAnalyzeAnswerDiff: (...a) => kmAnalyzeAnswerDiff(...a),
        kmSyllabifyWord: (...a) => kmSyllabifyWord(...a),
        kmGetCurrentGrade: () => kmGetCurrentGrade(),
        kmRecordSrs: (...a) => kmRecordSrs(...a),
        p104RecordFsrs: (...a) => p104RecordFsrs(...a),
        p105StartFsrsDueReview: (...a) => p105StartFsrsDueReview(...a),
        p109BuildWordEpisodeBox: (...a) => p109BuildWordEpisodeBox(...a),
        p109RenderKfStockTip: (...a) => p109RenderKfStockTip(...a),
        p108PickFirstCoreTarget: (...a) => p108PickFirstCoreTarget(...a),
        p108BuildHiddenCoreBox: (...a) => p108BuildHiddenCoreBox(...a),
        p107OpenCoreLogicModal: (...a) => p107OpenCoreLogicModal(...a),
        p106BuildLeechRescueBox: (...a) => p106BuildLeechRescueBox(...a),
        p111OpenReadAndLookUpModal: (...a) => p111OpenReadAndLookUpModal(...a),
        p111OpenSentenceDictationModal: (...a) => p111OpenSentenceDictationModal(...a),
        p116GetDailyPrintStats: (...a) => p116GetDailyPrintStats(...a),
        p116RecordDailyPrintDone: () => p116RecordDailyPrintDone(),
        p116BuildPrintStackBar: (...a) => p116BuildPrintStackBar(...a),
        p116EvaluateKumonGrade: (...a) => p116EvaluateKumonGrade(...a),
        p116QueueRepeatSet: (...a) => p116QueueRepeatSet(...a),
        p116VerifyReadAloudMatch: (...a) => p116VerifyReadAloudMatch(...a),
        p90ShuffleChoiceItem: (...a) => p90ShuffleChoiceItem(...a),
        p90ShuffleChoiceQueue: (...a) => p90ShuffleChoiceQueue(...a),
        p98GetStdTimeMs: (...a) => p98GetStdTimeMs(...a),
        p101CalcReadLimitSec: (...a) => p101CalcReadLimitSec(...a),
        p101StopOverlap: () => p101StopOverlap(),
        p101PlayOverlapSequence: (...a) => p101PlayOverlapSequence(...a),
        k13RecordReadingAction: (...a) => k13RecordReadingAction(...a),
        k13EvaluateReadingClear: (...a) => k13EvaluateReadingClear(...a),
        k13BuildStepBadgeRow: (...a) => k13BuildStepBadgeRow(...a),
        p102DetectConnectedSpeech: (...a) => p102DetectConnectedSpeech(...a),
        p102OpenPronLabModal: (...a) => p102OpenPronLabModal(...a),
        p68StartMasteryGapScan: (...a) => p68StartMasteryGapScan(...a),
        p67LaunchConfetti: () => p67LaunchConfetti(),
        p67ComputeGrowthStats: () => p67ComputeGrowthStats(),
        p65IsDraftAnswered: (...a) => p65IsDraftAnswered(...a),
        p65OpenMockReviewModal: () => p65OpenMockReviewModal(),
        p92BuildReadingBridgePanel: (...a) => p92BuildReadingBridgePanel(...a),
        p99BuildEPencilPanel: (...a) => p99BuildEPencilPanel(...a),
        ekWeakMap: () => ekWeakMap(),
        ekPassedMap: () => ekPassedMap(),
        updateEikenHomeBadge: () => updateEikenHomeBadge(),
        updateShunkanHomeBadge: () => updateShunkanHomeBadge(),
        updateG5HomeBadge: () => updateG5HomeBadge(),
        updateAiHomeBadge: () => updateAiHomeBadge(),
        updateKfHomeBadge: () => updateKfHomeBadge(),
        ekGradeLabel: (...a) => ekGradeLabel(...a),
        ekBuildSvgScene: (...a) => ekBuildSvgScene(...a),
        renderEikenMenu: (...a) => renderEikenMenu(...a),
        recordEikenAnswer: (...a) => recordEikenAnswer(...a),
        loadEikenQuestion: (...a) => loadEikenQuestion(...a),
        finishEikenSession: (...a) => finishEikenSession(...a),
        openEikenStage: (...a) => openEikenStage(...a),
        ekFindRelatedUnit: (...a) => ekFindRelatedUnit(...a),
        startEikenMock: (...a) => startEikenMock(...a),
        startEikenPart: (...a) => startEikenPart(...a),
        startEikenGlobalWeakDrill: (...a) => startEikenGlobalWeakDrill(...a),
        k8BuildUnitEPencilBox: (...a) => k8BuildUnitEPencilBox(...a),
        startEikenSpeaking: (...a) => startEikenSpeaking(...a),
        startEikenWritingInterview: (...a) => startEikenWritingInterview(...a),
        renderG5VocabBank: (...a) => renderG5VocabBank(...a),
        startG5VocabDrill: (...a) => startG5VocabDrill(...a),
        loadG5VocabDrillItem: () => loadG5VocabDrillItem(),
        p16GetVocabDoneMap: (...a) => p16GetVocabDoneMap(...a),
        nsSpeakSlow: (...a) => nsSpeakSlow(...a),
        flStopTimer: () => flStopTimer(),
        updateFlBadge: () => updateFlBadge(),
        renderRoleplayTab: (...a) => renderRoleplayTab(...a),
        p6CreateMicWidget: (...a) => p6CreateMicWidget(...a),
        p9BuildReportText: (...a) => p9BuildReportText(...a),
        renderPronClinicTab: (...a) => renderPronClinicTab(...a),
        p15BumpDailyHistory: (...a) => p15BumpDailyHistory(...a),
        p15LogFluency: (...a) => p15LogFluency(...a),
        renderP18RallyTab: (...a) => renderP18RallyTab(...a),
        p20BuildWrongExplain: (...a) => p20BuildWrongExplain(...a),
        p32AnalyzeWriting: (...a) => p32AnalyzeWriting(...a),
        p41ScoreOfficial16: (...a) => p41ScoreOfficial16(...a),
        focusActiveTypingInput: () => focusActiveTypingInput(),
        renderGrade3SprintCard: (...a) => renderGrade3SprintCard(...a),
        syncKmFlowKbForItem: () => syncKmFlowKbForItem(),
        renderShunkanLobby: () => renderShunkanLobby(),
        startShunkanDrill: (...a) => startShunkanDrill(...a),
        openShunkanFreeTopic: (...a) => openShunkanFreeTopic(...a),
        updateScoreKbVisibilityUI: () => updateScoreKbVisibilityUI(),
        updateTodayBestCard: () => updateTodayBestCard(),
        updateKumonHomeCard: () => updateKumonHomeCard(),
        renderKumonMap: () => renderKumonMap(),
        startKumonStage: (...a) => startKumonStage(...a),
        openKumonTestStage: (...a) => openKumonTestStage(...a),
        advanceKumonNext: () => advanceKumonNext(),
        startKumonSrsReview: () => startKumonSrsReview(),
        flSpeakRate: (...a) => flSpeakRate(...a),
        renderFluencyDojo: (...a) => renderFluencyDojo(...a),
        renderGrowthHub: (...a) => renderGrowthHub(...a),
        p65SubmitMockReview: () => p65SubmitMockReview(),
        p67RecordConquered: (...a) => p67RecordConquered(...a),
        p16AllVocabFlat: (...a) => p16AllVocabFlat(...a),
        p25CalcStreakDays: () => p25CalcStreakDays(),
        p94OpenGrammarBridge: (...a) => p94OpenGrammarBridge(...a),
        p117GetPacing: () => p117GetPacing(),
        openKotobaFlow: (...a) => openKotobaFlow(...a),
        startKotobaFlowRevenge: (...a) => startKotobaFlowRevenge(...a),
        startKotobaFlowStage: (...a) => startKotobaFlowStage(...a),
        p116StartSlowSpeedDrill: (...a) => p116StartSlowSpeedDrill(...a),
        p116StartRepeatSetDrill: (...a) => p116StartRepeatSetDrill(...a),
        p117OpenPatternDrill: (...a) => p117OpenPatternDrill(...a),
        openEikenMenuForTargetGrade: () => openEikenMenuForTargetGrade(),
        p105GetDueEikenItems: (...a) => p105GetDueEikenItems(...a),
        p116GetSlowItemsForGrade: (...a) => p116GetSlowItemsForGrade(...a),
        p116GetPendingRepeatSet: (...a) => p116GetPendingRepeatSet(...a),
        p106BuildMemoryDashboardBox: (...a) => p106BuildMemoryDashboardBox(...a),
        p111OpenRapidVocabModal: (...a) => p111OpenRapidVocabModal(...a),
        startKumonFastScan: (...a) => startKumonFastScan(...a),
        openSpeakModeForTargetGrade: () => openSpeakModeForTargetGrade(),
        openTenseMaster: (...a) => openTenseMaster(...a),
        openSpeedChallengeForTargetGrade: () => openSpeedChallengeForTargetGrade(),
        p9LaunchDiag: (...a) => p9LaunchDiag(...a),
        openAiCoach: (...a) => openAiCoach(...a),
        applyAiSyncPayload: (...a) => applyAiSyncPayload(...a),
        openMistakeLogDialog: () => openMistakeLogDialog(),
        openGrowthHubView: () => openGrowthHubView(),
        setSimpleUiMode: (...a) => setSimpleUiMode(...a),
        startEikenOfficialFullMock: (...a) => startEikenOfficialFullMock(...a),
        p35SyncStreakShield: () => p35SyncStreakShield(),
        p38StartFullInterviewRehearsal: (...a) => p38StartFullInterviewRehearsal(...a),
        p42StartFlashTimeAttack: () => p42StartFlashTimeAttack(),
        p48FetchAiMarathonReply: (...a) => p48FetchAiMarathonReply(...a),
        p66StartWritingSpellDojo: () => p66StartWritingSpellDojo(),
        p93ComputeG54MasteryBreakdown: (...a) => p93ComputeG54MasteryBreakdown(...a),
        p91ComputeG3MasteryBreakdown: (...a) => p91ComputeG3MasteryBreakdown(...a),
        p100BuildExamRoadmapBox: (...a) => p100BuildExamRoadmapBox(...a),
        p100OpenStoryLibraryModal: (...a) => p100OpenStoryLibraryModal(...a),
        p95OpenLearningMethodModal: () => p95OpenLearningMethodModal(),
        p85ComputeFocusPlan: (...a) => p85ComputeFocusPlan(...a),
        p111Ctx: () => p111Ctx(),
        bindDialogEvents: () => { if (dialogsMod) dialogsMod.bindDialogEvents(); },
        bindScoreEvents: () => { if (scoreMod) scoreMod.bindScoreEvents(); },
        bindKumonRunEvents: () => { if (kumonRunMod) kumonRunMod.bindKumonRunEvents(); },
        bindEikenEvents: () => { if (eikenRunMod) eikenRunMod.bindEikenEvents(); },
        bindShunkanEvents: () => { if (shunkanMod) shunkanMod.bindShunkanEvents(); },
        bindG5TalkEvents: () => { if (g5TalkMod) g5TalkMod.bindG5TalkEvents(); },
        bindPlayDojoEvents: () => { if (playDojoMod) playDojoMod.bindPlayDojoEvents(); },
        rebuildDojoKeyboards: () => { if (playDojoMod) playDojoMod.rebuildKeyboards(); },
        rebuildScoreKb: () => { if (scoreMod) scoreMod.rebuildKb(); },
        redrawTownIfVisible: () => { if (playDojoMod) playDojoMod.redrawTownIfVisible(); },
        bindKotobaFlowEvents: () => { if (kotobaMod) kotobaMod.bindKotobaFlowEvents(); },
        bindAiCoachEvents: () => { if (aiCoachMod) aiCoachMod.bindAiCoachEvents(); },
        handleScoreKeydown: (...a) => Boolean(scoreMod && scoreMod.handleScoreKeydown(...a)),
        handleKumonKeydown: (...a) => Boolean(kumonRunMod && kumonRunMod.handleKumonKeydown(...a)),
        handlePlayDojoKeydown: (...a) => Boolean(playDojoMod && playDojoMod.handlePlayDojoKeydown(...a)),
        wrapFn: (name, makeWrapper) => wrapBridgeFn(name, makeWrapper)
      };
    }

    function initExtractedModules() {
      const APP = createAppBridge();
      window.EigoFlowApp = APP;
      audioSpeechMod = window.EigoFlowAudioSpeech.create(APP);
      typingUiMod = window.EigoFlowTypingUi.create(APP);
      kumonCoreMod = window.EigoFlowKumonCore.create(APP);
      coreModalsMod = window.EigoFlowCoreModals.create(APP);
      kumonRunMod = window.EigoFlowKumonRun.create(APP);
      g5TalkMod = window.EigoFlowG5Talk.create(APP);
      eikenCoreMod = window.EigoFlowEikenCore.create(APP);
      eikenStudyMod = window.EigoFlowEikenStudy.create(APP);
      eikenRunMod = window.EigoFlowEikenRun.create(APP);
      eikenOutputMod = window.EigoFlowEikenOutput.create(APP);
      playDojoMod = window.EigoFlowPlayDojo.create(APP);
      aiCoachMod = window.EigoFlowAiCoach.create(APP);
      tenseMasterMod = window.EigoFlowTenseMaster.create(APP);
      kotobaMod = window.EigoFlowKotobaFlow.create(APP);
      shunkanMod = window.EigoFlowShunkan.create(APP);
      scoreMod = window.EigoFlowScoreTyping.create(APP);
      dialogsMod = window.EigoFlowDialogs.create(APP);
      homeBindMod = window.EigoFlowHomeBind.create(APP);
      fluencyGrowthMod = window.EigoFlowFluencyGrowth.create(APP);
      diagClinicMod = window.EigoFlowDiagClinic.create(APP);
      fluencyRallyMod = window.EigoFlowFluencyRally.create(APP);
      pinnacleDrillMod = window.EigoFlowPinnacleDrill.create(APP);
      examRehearsalMod = window.EigoFlowExamRehearsal.create(APP);
      writingAccentMod = window.EigoFlowWritingAccent.create(APP);
      storyRoadmapMod = window.EigoFlowStoryRoadmap.create(APP);
      focusHomeMod = window.EigoFlowFocusHome.create(APP);
      window.__EIGO_FLOW_APP_BRIDGE__ = APP;
    }

    function init() {
      initExtractedModules();
      const tUnit = $('tUnit');
      UNITS.forEach(u => tUnit.appendChild(el('option', { value: u.code }, `[${u.code}] ${u.grade}：${u.title}`)));

      validErrors = validateCurriculum();
      const summary = validErrors.length === 0
        ? `✅ 教材自動検査 PASS（配達${ALL_MISSIONS.length}問＋道場${allDojoSentences().length}文）`
        : `⚠️ 教材検査エラー (${validErrors.length}件): ${validErrors.join(' / ')}`;
      $('homeValidSummary').textContent = summary;
      $('validDetail').textContent = summary;

      if (HAS_TTS) { try { speechSynthesis.getVoices(); } catch (e) {} }
      bindAll();
      applySettingsUI();

      bindSimpleUiEvents();
      bindSeamlessMobileKeyboard();
      bindKmFlowKb();
      bindTenseMasterEvents();
      bindFluencyDojoEvents();
      bindPhase5Events();
      bindPhase9Events();
      bindPhase10Backup();
      bindPhase13_14Events();
      try {
        const pref = localStorage.getItem('relaytown_simple_ui_pref');
        if (pref === '0') setSimpleUiMode(false);
        else setSimpleUiMode(true);
      } catch (_) {
        setSimpleUiMode(true);
      }

      try {
        const sp = new URLSearchParams(location.search || '');
        const gParam = sp.get('grade');
        if (gParam && ['5', '4', '3', '2p'].includes(gParam)) {
          kmState().targetGrade = gParam;
          DATA.settings.homeTargetGrade = gParam;
          ekGrade = gParam;
        }
        if (sp.get('silent') === '1' || sp.get('silent') === 'true') {
          DATA.settings.silentMode = true;
          DATA.settings.sound = false;
          stopSpeech();
        }
        if (gParam || sp.get('silent')) saveData();
      } catch (_) {}

      if (window.EigoFlowEntryHubs && typeof window.EigoFlowEntryHubs.registerActions === 'function') {
        window.EigoFlowEntryHubs.registerActions({
          getTargetGrade: () => kmState().targetGrade || '5',
          openVocabStages: () => { sfx.tap(); openKotobaFlow(false); },
          openVocabSprint: (g) => {
            sfx.tap();
            const grade = String(g || kmState().targetGrade || '5');
            if (window.EigoFlowVocabSprint && typeof window.EigoFlowVocabSprint.openHighSpeedVocabSprint === 'function') {
              window.EigoFlowVocabSprint.openHighSpeedVocabSprint(p111Ctx(), grade, { batchSize: 30 });
            } else {
              openKotobaFlow(false);
            }
          },
          openMikanQuiz: (g) => {
            sfx.tap();
            const grade = String(g || kmState().targetGrade || '5');
            if (window.EigoFlowStudySuite && typeof window.EigoFlowStudySuite.openMikanTimeAttackModal === 'function') {
              window.EigoFlowStudySuite.openMikanTimeAttackModal(p111Ctx(), grade);
            } else {
              openKotobaFlow(false);
            }
          },
          openRapidVocab: (g) => { sfx.tap(); p111OpenRapidVocabModal(String(g || kmState().targetGrade || '5')); },
          openFullVocabBank: (g) => {
            sfx.tap();
            p16VocabGrade = String(g || kmState().targetGrade || '5');
            g5VocabCat = 'all';
            const sel = $('g5VocabCatSel');
            if (sel) sel.replaceChildren();
            showView('viewG5Talk');
            switchG5Tab('vocab');
          },
          openSpellDojo: () => { sfx.tap(); if (typeof p66StartWritingSpellDojo === 'function') p66StartWritingSpellDojo(); },
          openGallery: openPixelArtGallery,
          openShunkan: (g) => {
            sfx.tap();
            if (shunkanMod) shunkanMod.setShGrade(g || kmState().targetGrade || '5');
            showView('viewShunkan');
            renderShunkanLobby();
          },
          openG5Talk: (tab) => { sfx.tap(); showView('viewG5Talk'); switchG5Tab(tab || 'qa'); },
          openFluency: (tab) => { sfx.tap(); openFluencyDojo(tab || 'flash'); },
          openInstantSpeaking: (g) => {
            sfx.tap();
            const grade = String(g || kmState().targetGrade || '5');
            if (window.EigoFlowPhase148 && typeof window.EigoFlowPhase148.openInstantSpeakingModal === 'function') {
              window.EigoFlowPhase148.openInstantSpeakingModal({ tg: grade, silent: !!DATA.settings.silentMode }, grade);
            } else {
              openFluencyDojo('flash');
            }
          },
          openG3Interview: () => { sfx.tap(); ekGrade = '3'; showView('viewEiken'); startEikenWritingInterview('3', 'interview'); },
          openFlashTimeAttack: () => { sfx.tap(); if (typeof p42StartFlashTimeAttack === 'function') p42StartFlashTimeAttack(); },
          openTenseMaster: (tab) => openTenseMaster(tab || 'timeline'),
          openCoreLogic: (tab, opts) => { sfx.tap(); p107OpenCoreLogicModal(tab || 'grammar', null, opts); },
          openStoryLibrary: (g) => { sfx.tap(); p100OpenStoryLibraryModal(g || kmState().targetGrade || '5'); },
          openEikenMenu: () => openEikenMenuForTargetGrade(),
          openTypingChallenge: () => openSpeedChallengeForTargetGrade()
        });
        window.EigoFlowEntryHubs.renderHubBars();
      }

      if (!checkHashLaunch()) {
        renderHome();
        if (window.EigoFlowDebugTools && typeof window.EigoFlowDebugTools.init === 'function') window.EigoFlowDebugTools.init(window.__EIGO_FLOW_APP_BRIDGE__);
        showView('viewHome');
      }
    }

    // =========================================================================
    // FOCUS UI MODE SWITCHING & DIRECT NAVIGATION HELPERS
    // =========================================================================
    function setSimpleUiMode(isSimple) {
      document.body.classList.toggle('simple-ui-mode', !!isSimple);
      try { localStorage.setItem('relaytown_simple_ui_pref', isSimple ? '1' : '0'); } catch (_) {}
    }

    function openSpeakModeForTargetGrade() {
      sfx.tap();
      const tg = kmState().targetGrade || '5';
      if (window.EigoFlowEntryHubs && typeof window.EigoFlowEntryHubs.openSpeakingHub === 'function') {
        window.EigoFlowEntryHubs.openSpeakingHub('auto', tg);
        return;
      }
      if (tg === '5') {
        showView('viewG5Talk');
        switchG5Tab('qa');
      } else {
        if (shunkanMod) shunkanMod.setShGrade(tg);
        showView('viewShunkan');
        renderShunkanLobby();
      }
    }

    function openEikenMenuForTargetGrade() {
      sfx.tap();
      ekGrade = kmState().targetGrade || kmGetCurrentGrade() || '5';
      showView('viewEiken');
      renderEikenMenu();
    }

    function openSpeedChallengeForTargetGrade() {
      sfx.tap();
      const tg = kmState().targetGrade || '5';
      const courseId = tg === '3' ? 'e3' : (tg === '4' ? 'e4' : 'e5');
      startScoreChallenge(courseId, homeScoreStep || 1);
      setTimeout(focusActiveTypingInput, 120);
    }

    function openPixelArtGallery() {
      sfx.tap();
      openKotobaFlow(false);
      setTimeout(() => {
        const g = $('kfArtGallery');
        if (g) g.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }

    function openMistakeLogDialog() {
      if ($('btnOpenHistory')) $('btnOpenHistory').click();
      setTimeout(() => {
        const mistBtn = document.querySelector('#dlgHistory [data-hist-filter="mistakes"]');
        if (mistBtn) mistBtn.click();
      }, 40);
    }

    function openGrowthHubView() {
      sfx.tap();
      showView('viewGrowthHub');
      renderGrowthHub();
    }

    function bindSimpleUiEvents() {
      if ($('btnSwitchToSimple')) {
        $('btnSwitchToSimple').addEventListener('click', () => { sfx.tap(); setSimpleUiMode(true); });
      }
    }


    function focusActiveTypingInput() {
      const pick = () => {
        if ($('viewKumon') && !$('viewKumon').hidden && $('kmStageBox') && !$('kmStageBox').hidden) {
          if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches) return null;
          if ($('kmAnswerWrap') && !$('kmAnswerWrap').hidden) return $('kmAnswerInput');
          return $('kmTouchInput');
        }
        if ($('viewScore') && !$('viewScore').hidden && $('scStage') && !$('scStage').hidden) return $('scTouchInput');
        if ($('viewDojo') && !$('viewDojo').hidden) return $('djTouchInput');
        if ($('viewKotobaFlow') && !$('viewKotobaFlow').hidden && $('kfTypeWrap') && !$('kfTypeWrap').hidden) return $('kfTypeInput');
        if ($('viewPlay') && !$('viewPlay').hidden) {
          if ($('prodTouchInput') && $('prodTouchInput').offsetParent !== null) return $('prodTouchInput');
          if ($('miniTouchInput') && $('miniTouchInput').offsetParent !== null) return $('miniTouchInput');
        }
        return null;
      };
      const inp = pick();
      if (inp && !inp.disabled) {
        try { inp.focus({ preventScroll: true }); } catch (_) { try { inp.focus(); } catch (__) {} }
      }
    }

    function bindSeamlessMobileKeyboard() {
      // Keep keyboard open when tapping in-stage helper buttons (Audio / Hint / Next)
      const keepFocusIds = [
        'btnKmSpeak', 'btnKmSlow', 'btnKmHint', 'btnKmNext',
        'btnScSpeak', 'btnScSkip',
        'btnDjSpeak', 'btnDjSlow', 'btnDjHint', 'btnDjNext'
      ];
      keepFocusIds.forEach(id => {
        const b = $(id);
        if (!b) return;
        b.addEventListener('pointerdown', (e) => {
          if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches) {
            e.preventDefault();
          }
        });
        b.addEventListener('click', () => {
          focusActiveTypingInput();
        });
      });

      // Open keyboard synchronously on Stage Launch / Guide Start / Hero Start / Speed Tile
      const launchIds = [
        'btnTodayBest',
        'btnKmContinue', 'btnKmWeakDrill', 'btnKmHomeScan', 'btnKmHomeSrs',
        'btnHomeDojoSmart', 'btnKmGuideStart', 'btnKmGuideSkip'
      ];
      launchIds.forEach(id => {
        const b = $(id);
        if (!b) return;
        b.addEventListener('click', () => {
          focusActiveTypingInput();
        });
      });

      // Also focus when Enter is pressed on mobile keyboard while btnKmNext is visible
      const kmInp = $('kmTouchInput');
      if (kmInp) {
        kmInp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && $('btnKmNext') && !$('btnKmNext').hidden) {
            e.preventDefault();
            advanceKumonNext();
            focusActiveTypingInput();
          }
        });
      }
    }



    // Delegated to js/keyboard.js (window.EigoFlowKeyboard)
    function syncKmFlowKbForItem() {
      if (window.EigoFlowKeyboard) window.EigoFlowKeyboard.syncForItem();
    }
    function bindKmFlowKb() {
      if (window.EigoFlowKeyboard) {
        window.EigoFlowKeyboard.bind({
          getKM: () => KM,
          getKumonTyper: () => (kumonRunMod ? kumonRunMod.getKumonTyper() : null),
          advanceKumonNext,
          sfxTap: () => sfx.tap(),
          toast
        });
      }
    }


    // =========================================================================
    // VISUAL TENSE & PERFECT MASTER DOJO delegated to js/app-tense-master.js

    /* =========================================================================
     * 11B. WAVE 6 MODULES (Fluency/Growth, Diag/Clinic, Fluency/Rally, Pinnacle Drill)
     * ========================================================================= */
    let fluencyGrowthMod = null;
    let diagClinicMod = null;
    let fluencyRallyMod = null;
    let pinnacleDrillMod = null;

    const KM_VISUAL_LESSONS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.KM_VISUAL_LESSONS) || {};
    const FL_FLASH_ITEMS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.FL_FLASH_ITEMS) || [];
    const FL_SHADOW_ITEMS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.FL_SHADOW_ITEMS) || [];
    const FL_CONV_ITEMS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.FL_CONV_ITEMS) || [];
    const P5_ROLEPLAY_SCENARIOS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P5_ROLEPLAY_SCENARIOS) || [];
    const P13_PRON_CLINIC = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P13_PRON_CLINIC) || [];
    const EIKEN4_FULL_VOCAB = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.EIKEN4_FULL_VOCAB) || [];
    const EIKEN3_FULL_VOCAB = (window.EIGO_FLOW_VOCAB_BANKS && window.EIGO_FLOW_VOCAB_BANKS.EIKEN3_FULL_VOCAB) || [];
    const P18_RALLY_PROMPTS = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P18_RALLY_PROMPTS) || [];
    const P28_LINK_QUIZ = (window.EIGO_FLOW_FLUENCY_DATA && window.EIGO_FLOW_FLUENCY_DATA.P28_LINK_QUIZ) || [];

    let flTab = 'flash';
    let flIdx = 0;
    let flStartMs = 0;
    let p5RoleIdx = 0;
    let p5RoleTurn = 0;
    let p5RoleHistory = [];
    let p13PronIdx = 0;
    let p16VocabGrade = '5';
    let p18RallyCount = 0;
    let p18RallyStartMs = 0;
    let p18RallyIdx = 0;
    let p24RallyGenre = 'all';

    function nsSpeakSlow(text) { return fluencyGrowthMod ? fluencyGrowthMod.nsSpeakSlow(text) : speakNow(text); }
    function flStopTimer() { return fluencyGrowthMod && fluencyGrowthMod.flStopTimer(); }
    function flSpeakRate(text, rate) { return fluencyGrowthMod && fluencyGrowthMod.flSpeakRateBase(text, rate); }
    function updateFlBadge() { return fluencyGrowthMod && fluencyGrowthMod.updateFlBadge(); }
    function renderFluencyDojo() { return fluencyGrowthMod && fluencyGrowthMod.renderFluencyDojoBase(); }
    function openFluencyDojo(initialTab) { return fluencyGrowthMod && fluencyGrowthMod.openFluencyDojo(initialTab); }
    function bindFluencyDojoEvents() { return fluencyGrowthMod && fluencyGrowthMod.bindFluencyDojoEvents(); }
    function renderRoleplayTab(body) { return fluencyGrowthMod && fluencyGrowthMod.renderRoleplayTabBase(body); }
    function renderGrowthHub() { return fluencyGrowthMod && fluencyGrowthMod.renderGrowthHubBase(); }
    function bindPhase5Events() { return fluencyGrowthMod && fluencyGrowthMod.bindPhase5Events(); }
    function p6CreateMicWidget(targetText, onMastered) { return fluencyGrowthMod ? fluencyGrowthMod.p6CreateMicWidgetBase(targetText, onMastered) : el('div'); }

    function p9LaunchDiag(...args) { return diagClinicMod && diagClinicMod.p9LaunchDiag(...args); }
    function p9BuildReportText() { return diagClinicMod ? diagClinicMod.p9BuildReportTextBase() : ''; }
    function bindPhase9Events() { return diagClinicMod && diagClinicMod.bindPhase9Events(); }
    function bindPhase10Backup() { return diagClinicMod && diagClinicMod.bindPhase10Backup(); }
    function renderPronClinicTab(body) { return diagClinicMod && diagClinicMod.renderPronClinicTabBase(body); }
    function bindPhase13_14Events() { return diagClinicMod && diagClinicMod.bindPhase13_14Events(); }
    function p15BumpDailyHistory(delta) { return diagClinicMod && diagClinicMod.p15BumpDailyHistory(delta); }
    function p15LogFluency(en, kind, scorePct) { return diagClinicMod && diagClinicMod.p15LogFluency(en, kind, scorePct); }
    function p16GetVocabDoneMap(ks, g) { return diagClinicMod ? diagClinicMod.p16GetVocabDoneMap(ks, g) : (ks && ks.g5VocabDone) || {}; }
    function p16AllVocabFlat(g) { return diagClinicMod ? diagClinicMod.p16AllVocabFlat(g) : []; }

    function renderP18RallyTab(body) { return fluencyRallyMod && fluencyRallyMod.renderP18RallyTabBase(body); }
    function p20BuildWrongExplain(it, pickedOpt) { return fluencyRallyMod ? fluencyRallyMod.p20BuildWrongExplainBase(it, pickedOpt) : ''; }
    function p25CalcStreakDays() { return fluencyRallyMod ? fluencyRallyMod.p25CalcStreakDays() : 0; }

    function p32AnalyzeWriting(text, minW, maxW) { return pinnacleDrillMod ? pinnacleDrillMod.p32AnalyzeWriting(text, minW, maxW) : null; }
    // =========================================================================
    /* =========================================================================
     * 12. WAVE 5 MODULES (Exam Rehearsal / Writing & Accent / Story & Roadmap / Focus Home)
     * ========================================================================= */
    let examRehearsalMod = null;
    let writingAccentMod = null;
    let storyRoadmapMod = null;
    let focusHomeMod = null;

    function startEikenOfficialFullMock(grade, opts) { return examRehearsalMod && examRehearsalMod.startEikenOfficialFullMock(grade, opts); }
    function p35SyncStreakShield() { return examRehearsalMod && examRehearsalMod.p35SyncStreakShield(); }
    function p38StartFullInterviewRehearsal(ivCard) { return examRehearsalMod && examRehearsalMod.p38StartFullInterviewRehearsalBase(ivCard); }

    function p41ScoreOfficial16(txt, isEmail, itemOpt) { return writingAccentMod ? writingAccentMod.p41ScoreOfficial16(txt, isEmail, itemOpt) : { content: 0, structure: 0, vocab: 0, grammar: 0, total: 0, advice: [] }; }
    function p42StartFlashTimeAttack() { return writingAccentMod && writingAccentMod.p42StartFlashTimeAttack(); }
    function p48FetchAiMarathonReply(userText, history) { return writingAccentMod ? writingAccentMod.p48FetchAiMarathonReply(userText, history) : Promise.resolve(null); }
    function p66StartWritingSpellDojo() { return writingAccentMod && writingAccentMod.p66StartWritingSpellDojo(); }

    function p93ComputeG54MasteryBreakdown(ks, grade) { return storyRoadmapMod ? storyRoadmapMod.p93ComputeG54MasteryBreakdown(ks, grade) : null; }
    function p91ComputeG3MasteryBreakdown(ks) { return storyRoadmapMod ? storyRoadmapMod.p91ComputeG3MasteryBreakdown(ks) : null; }
    function p100BuildExamRoadmapBox(...args) { return storyRoadmapMod ? storyRoadmapMod.p100BuildExamRoadmapBox(...args) : null; }
    function p100OpenStoryLibraryModal(initialId, opts) { return storyRoadmapMod && storyRoadmapMod.p100OpenStoryLibraryModal(initialId, opts); }
    function p95OpenLearningMethodModal() { return storyRoadmapMod && storyRoadmapMod.p95OpenLearningMethodModal(); }

    function p85ComputeFocusPlan() { return focusHomeMod ? focusHomeMod.p85ComputeFocusPlan() : null; }
    function renderGrade3SprintCard() { return focusHomeMod && focusHomeMod.renderGrade3SprintCard(); }
    window.getEigoFlowSyncSnapshot = function() {
      const ks = kmState();
      return {
        targetGrade: ks.targetGrade || DATA.settings.homeTargetGrade || '3',
        g3ExamDate: DATA.settings.g3ExamDate || '2027-01-15',
        silentMode: !!DATA.settings.silentMode,
        sound: !!DATA.settings.sound,
        eikenPassed: typeof ekPassedMap === 'function' ? ekPassedMap() : {},
        eikenWeak: typeof ekWeakMap === 'function' ? ekWeakMap() : {},
        kumonWeak: ks.weak || {},
        dailyHistory: ks.dailyHistory || {},
        dailySilentHistory: ks.dailySilentHistory || {},
        audioModeSessions: Array.isArray(ks.audioModeSessions) ? ks.audioModeSessions : [],
        mistakeLogs: Array.isArray(ks.mistakeLogs) ? ks.mistakeLogs.slice(0, 40) : [],
        mockHistory: Array.isArray(ks.mockHistory) ? ks.mockHistory.slice(-15) : [],
        keyStats: DATA.keyStats || {},
        kumonPassedCount: Object.keys(ks.passed || {}).length,
        conqueredCount: Object.keys(ks.conqueredIds || {}).length,
        gradeMastery: typeof p67ComputeGrowthStats === 'function' ? p67ComputeGrowthStats().gradeStats : {},
        flashBestAvgMs: ks.flashBestAvgMs || null
      };
    };

    init();
    const bl = $('appBootLoading'); if (bl) bl.hidden = true;
  })();
