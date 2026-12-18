#!/usr/bin/env node
// Stage 4 regression guard: app-*.js module size (<80KB), 3-line header, live-state access, bridge contract, free-var audit, VM smoke, SW/HTML parity & size ratchet
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

const indexHtml = read('index.html');
const swJs = read('sw.js');
const appSrc = read('js/app.js');

// 1. Collect extracted app-*.js modules
function walkAppMods(dir, prefix = '') {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.isDirectory()) {
      if (!prefix && ent.name === 'data') continue;
      out.push(...walkAppMods(path.join(dir, ent.name), prefix ? prefix + '/' + ent.name : ent.name));
    } else if (/^app-.*\.js$/.test(ent.name)) {
      out.push(prefix ? prefix + '/' + ent.name : ent.name);
    }
  }
  return out;
}
const extractedModules = walkAppMods(path.join(repoRoot, 'js')).sort();

const expectedWaveFiles = [
  'app-tense-master.js',
  'app-ai-coach.js',
  'app-play-dojo.js',
  'app-kotoba-flow.js',
  'app-shunkan.js',
  'app-score-typing.js',
  'app-dialogs.js',
  'app-audio-speech.js',
  'app-typing-ui.js',
  'app-kumon-core.js',
  'app-core-modals.js',
  'app-kumon-run.js',
  'app-exam-rehearsal.js',
  'app-writing-accent.js',
  'app-story-roadmap.js',
  'app-focus-home.js',
  'app-g5-talk.js',
  'app-eiken-core.js',
  'app-eiken-study.js',
  'app-eiken-run.js',
  'app-eiken-output.js',
  'app-home-bind.js',
  'app-fluency-growth.js',
  'app-diag-clinic.js',
  'app-fluency-rally.js',
  'app-pinnacle-drill.js'
];
for (const reqFile of expectedWaveFiles) {
  assert.ok(extractedModules.some((m) => path.basename(m) === reqFile), `Missing extracted module: ${reqFile}`);
}

// Extract bridge property names declared inside createAppBridge()
const bridgeStart = appSrc.indexOf('function createAppBridge()');
assert.ok(bridgeStart > 0, 'js/app.js must define function createAppBridge()');
const bridgeEnd = appSrc.indexOf('function initExtractedModules()', bridgeStart);
const bridgeSlice = appSrc.slice(bridgeStart, bridgeEnd > bridgeStart ? bridgeEnd : bridgeStart + 6000);
const bridgeKeys = new Set();
const bridgeSetters = new Set();
for (const m of bridgeSlice.matchAll(/^\s*(?:(get|set)\s+)?([A-Za-z_$][A-Za-z0-9_$]*)\s*(?::|\()/gm)) {
  if (!['function', 'return', 'typeof'].includes(m[2])) {
    bridgeKeys.add(m[2]);
    if (m[1] === 'set') bridgeSetters.add(m[2]);
  }
}

// Collect all top-level (indent-4) declarations remaining in js/app.js for free-variable audit
const appIndent4Decls = new Set();
for (const l of appSrc.split(/\r?\n/)) {
  let m = l.match(/^    (?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/);
  if (m) appIndent4Decls.add(m[1]);
  m = l.match(/^    (?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=/);
  if (m) appIndent4Decls.add(m[1]);
}

const stripStringsAndComments = (s) => s
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/[^\n]*/g, '')
  .replace(/'(?:\\.|[^'\\\n])*'/g, '""')
  .replace(/"(?:\\.|[^"\\\n])*"/g, '""');

const forbiddenUiJargon = /忘却曲線|FSRS|コアイメージ|プリント束|A4\s*Anki|リーチ救済|難敵[（(]Leech[）)]|SRS記憶UP|mikan式|上位5候補照合|Google音声認識と同じ仕組み|誤判定を自動補正済み/;

for (const fileName of extractedModules) {
  const rel = `js/${fileName}`;
  const fullPath = path.join(repoRoot, rel);
  const src = read(rel);
  const bytes = fs.statSync(fullPath).size;

  // Size limit (< 80 KB CI warn threshold)
  assert.ok(bytes < 80 * 1024, `${rel} exceeded 80 KB limit (${(bytes / 1024).toFixed(1)} KB)`);

  // Syntax check
  execFileSync(process.execPath, ['--check', fullPath], { stdio: 'inherit' });

  // 3-line header comment
  const firstThree = src.split(/\r?\n/).slice(0, 3).join('\n');
  assert.ok(firstThree.includes('役割:'), `${rel} 3-line header missing 役割:`);
  assert.ok(firstThree.includes('公開する関数:'), `${rel} 3-line header missing 公開する関数:`);
  assert.ok(firstThree.includes('依存先:'), `${rel} 3-line header missing 依存先:`);

  // Technical & jargon rules
  assert.equal(/\b(?:confirm|alert)\s*\(/.test(src), false, `${rel} must not call confirm()/alert()`);
  assert.equal(/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(src), false, `${rel} must not use UTC slice(0,10)`);
  // Inspect only string and template literals so identifiers like EigoFlowFSRS / p104RecordFsrs pass
  const jargonLeaks = [];
  src.split(/\r?\n/).forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;
    const strings = line.match(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g) || [];
    for (const s of strings) {
      if (forbiddenUiJargon.test(s)) jargonLeaks.push(`${rel}:${idx + 1}: ${s.slice(0, 80)}`);
    }
  });
  assert.equal(jargonLeaks.length, 0, `${rel} must not contain banned Stage 1 / Phase 162 UI jargon in strings:\n${jargonLeaks.join('\n')}`);

  // Never destructure live-mutated state from app
  const destructMatches = [...src.matchAll(/const\s*\{([^}]+)\}\s*=\s*app\s*;/g)];
  assert.ok(destructMatches.length >= 1, `${rel} should destructure shared helpers from app`);
  const localDecls = new Set();
  for (const dm of destructMatches) {
    const keys = dm[1].split(',').map((k) => k.trim()).filter(Boolean);
    for (const k of keys) {
      localDecls.add(k);
      assert.ok(
        ![
          'DATA', 'STORE', 'validErrors', 'dojoKbVisible', 'homeScoreStep',
          'EIKEN5_FULL_VOCAB', 'EIKEN_EXAM_DATA', 'KM', 'kmViewGrade',
          'kmFreeMode', 'pendingTargetGrade', 'todayBestAction', 'pendingSpeak',
          'activeRec', 'EK', 'ekGrade', 'ekTimerId', 'g5VocabCat', 'g5VdQueue',
          'g5VdIdx', 'SHUNKAN_PATTERNS', 'SHUNKAN_FREE_TOPICS',
          'flTab', 'FL_FLASH_ITEMS', 'P28_LINK_QUIZ', 'P33_OFFICIAL_MOCK_SPEC',
          'P66_WRITING_SPELLING_50', 'homeMode', 'flIdx', 'flStartMs', 'p5RoleIdx',
          'p5RoleTurn', 'p5RoleHistory', 'p13PronIdx', 'p16VocabGrade', 'p18RallyCount',
          'p18RallyStartMs', 'p18RallyIdx', 'p24RallyGenre', 'KM_VISUAL_LESSONS',
          'FL_SHADOW_ITEMS', 'FL_CONV_ITEMS', 'P5_ROLEPLAY_SCENARIOS', 'P13_PRON_CLINIC',
          'EIKEN4_FULL_VOCAB', 'EIKEN3_FULL_VOCAB', 'P18_RALLY_PROMPTS', 'TM_PP_LIST'
        ].includes(k),
        `${rel} must access app.${k} live instead of destructuring`
      );
      assert.ok(bridgeKeys.has(k), `${rel} destructures "${k}" which is missing from createAppBridge() in js/app.js`);
    }
  }

  // Spread-aware free-variable check: verify no remaining app.js top-level symbol is referenced bare
  const stripped = stripStringsAndComments(src);
  for (const m of stripped.matchAll(/\b(?:function\s+([A-Za-z0-9_$]+)|(?:const|let|var)\s+(?:\{([^}]+)\}|\[([^\]]+)\]|([A-Za-z0-9_$]+)))/g)) {
    if (m[1]) localDecls.add(m[1]);
    if (m[4]) localDecls.add(m[4]);
    if (m[2]) m[2].split(',').forEach((x) => { const n = x.trim(); if (n) localDecls.add(n); });
    if (m[3]) m[3].split(',').forEach((x) => { const n = x.trim(); if (n) localDecls.add(n); });
  }
  const appProps = new Set([...stripped.matchAll(/\bapp\.([A-Za-z0-9_$]+)/g)].map((m) => m[1]));
  for (const sym of appIndent4Decls) {
    if (localDecls.has(sym) || appProps.has(sym)) continue;
    const esc = sym.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('(?<![A-Za-z0-9_$])(?<!(?<!\\.\\.)\\.)' + esc + '(?![A-Za-z0-9_$:])');
    assert.equal(re.test(stripped), false, `${rel} references app.js symbol "${sym}" without importing from app bridge`);
  }
  for (const wm of stripped.matchAll(/\bapp\.([A-Za-z_$][A-Za-z0-9_$]*)\s*(?:=(?!=)|\+=|-=|\+\+|--)/g)) {
    assert.ok(bridgeSetters.has(wm[1]), `${rel} writes app.${wm[1]} without a set ${wm[1]}(v) setter in createAppBridge()`);
  }

  // HTML & SW registration BEFORE ./js/app.js
  const htmlIdx = indexHtml.indexOf(`./${rel}`);
  const htmlAppIdx = indexHtml.indexOf('./js/app.js');
  assert.ok(htmlIdx > 0 && htmlIdx < htmlAppIdx, `index.html must load ./${rel} before ./js/app.js`);

  const swIdx = swJs.indexOf(`./${rel}`);
  const swAppIdx = swJs.indexOf('./js/app.js');
  assert.ok(swIdx > 0 && swIdx < swAppIdx, `sw.js must precache ./${rel} before ./js/app.js`);
}

// 2. VM smoke test instantiating all 7 extracted Wave 1 + Wave 2 factories
const makeEl = (tag) => ({
  tagName: String(tag || 'div').toUpperCase(),
  children: [],
  style: {},
  dataset: {},
  classList: { toggle: () => {}, add: () => {}, remove: () => {} },
  appendChild: function (c) { this.children.push(c); return c; },
  replaceChildren: function (...c) { this.children = c; },
  addEventListener: () => {},
  setAttribute: () => {},
  querySelector: () => null,
  querySelectorAll: () => []
});
const mockBridge = {
  DATA: { name: 'Mock', settings: { sound: true, speedIdx: 2, cud: false, reduce: false, slash: false }, stats: {}, missions: {}, dojo: {}, awards: [] },
  STORE: { activeProfileId: 'p1', profiles: { p1: { name: 'Mock', kumon: {} } }, custom: [] },
  validErrors: [],
  dojoKbVisible: false,
  homeScoreStep: 1,
  EIKEN5_FULL_VOCAB: [{ id: 'cat1', name: 'Test', words: [['apple', 'りんご']] }],
  EIKEN_EXAM_DATA: {},
  SRS_DAYS: [1, 3, 7],
  WORLD: { places: {}, colors: {}, items: {} },
  UNIT_NAMES: {},
  BASE_SENTENCES: [],
  EIKEN3_SENTENCES: [{ id: 'e3_1', en: 'Sample sentence.', ja: '例文', eiken: '3' }],
  UNIT_EIKEN_MAP: {},
  CONTENT_VER: '2',
  UNITS: [],
  ALL_MISSIONS: [],
  MISSION_BY_ID: {},
  UNIT_BY_CODE: {},
  SCORE_COURSES: { e5: { id: 'e5', name: '5級', sec: 60, target: 3000, rate: 18, minCoin: 150, plateSec: 12 } },
  SCORE_PHRASES: { e5: [] },
  SCORE_SHORT_SENTENCES: { e5: [] },
  STEP_META: { 1: { desc: '' } },
  KM_MISTAKE_META: {},
  KUMON_UNITS: [],
  HAS_TTS: false,
  $: () => makeEl('div'),
  $$: () => [],
  cleanEn: (s) => String(s || '').trim(),
  normEn: (s) => String(s || '').trim().toLowerCase(),
  todayDay: () => 1,
  getTodayStr: () => '2026-12-15',
  el: makeEl,
  svgEl: makeEl,
  makeRng: () => () => 0.5,
  shuffleWith: (arr) => arr.slice(),
  matchRule: () => true,
  omitKeys: (s) => s,
  getGeminiKey: () => '',
  setGeminiKey: () => {},
  clearGeminiKey: () => {},
  syncActiveProfileRef: () => {},
  saveData: () => {},
  switchProfile: () => {},
  onProfileChanged: () => {},
  recordStudyActivity: () => {},
  soundAllowed: () => false,
  sfx: { tap: () => {}, ok: () => {}, ng: () => {}, nudge: () => {} },
  stopSpeech: () => {},
  speakNow: () => {},
  enableAudioAndSpeak: () => {},
  requestSpeak: () => {},
  startMicCapture: () => {},
  stopMicRec: () => {},
  toast: () => {},
  openDlg: () => {},
  closeDlg: () => {},
  armConfirm: () => {},
  showView: () => {},
  appendFormattedEn: () => {},
  createTypingController: () => ({ load: () => {}, hintOneChar: () => {}, handleChar: () => {}, rebuildKb: () => {}, bindBridge: () => {} }),
  renderHeaderProfileSelect: () => {},
  applySettingsUI: () => {},
  updateDojoKbVisibilityUI: () => {},
  renderHome: () => {},
  startPlay: () => {},
  allDojoSentences: () => [{ id: 'd1', en: 'Hi.', ja: 'こんにちは。', eiken: '5' }],
  evaluatePronunciation: () => ({ pct: 100 }),
  runOnlineLanguageToolCheck: async () => [],
  computeMasks: () => [],
  kmNormalizeForEval: (s) => String(s || '').trim().toLowerCase(),
  kmAnalyzeAnswerDiff: () => ({}),
  kmSyllabifyWord: (w) => [w],
  kmState: () => ({ targetGrade: '5', weak: {}, passed: {}, aiDrillQueue: [], kfArts: {} }),
  kmIsStagePassed: () => false,
  kmGetCurrentGrade: () => '5',
  kmAllItems: () => [],
  kmGetDueItems: () => [],
  kmRecordSrs: () => {},
  kmRecordMistakeLog: () => {},
  kfGetCategories: () => [],
  KM: null,
  kmViewGrade: '5',
  kmFreeMode: false,
  pendingTargetGrade: '3',
  todayBestAction: null,
  pendingSpeak: null,
  activeRec: null,
  EK: null,
  ekGrade: '5',
  SHUNKAN_PATTERNS: {},
  SHUNKAN_FREE_TOPICS: {},
  kmGuideSeen: new Set(),
  SpeechRecAPI: null,
  SPEEDS: [0.7, 0.85, 1.0, 1.15],
  KB_LAYOUTS: { JIS: [], US: [] },
  LEFT_F: new Set(),
  F_JP: {},
  KM_CONTENT_STAGES: ['words', 'idioms', 'grammar'],
  KM_STAGE_ORDER: ['words', 'idioms', 'grammar', 'unit_test'],
  KM_STAGE_NAMES: {},
  UNIT_GUIDES: {},
  getLocalDateStr: () => '2026-12-15',
  isSchoolModeActive: () => false,
  isMutePlayActive: () => false,
  isKfActive: () => false,
  setShGrade: () => {},
  pickEnVoice: () => null,
  updateDojoAudioBanner: () => {},
  stopShunkanTimer: () => {},
  stopScoreTimers: () => {},
  stopSprintTimer: () => {},
  stopEikenTimer: () => {},
  p103ExpandTextToTokenSet: (s) => new Set(String(s || '').split(/\s+/).filter(Boolean)),
  p109BuildWordEpisodeBox: () => makeEl('div'),
  p108PickFirstCoreTarget: () => null,
  p107OpenCoreLogicModal: () => {},
  p105StartFsrsDueReview: () => {},
  p90ShuffleChoiceItem: (x) => x,
  p102DetectConnectedSpeech: () => [],
  p102OpenPronLabModal: () => {},
  ekWeakMap: () => ({}),
  ekPassedMap: () => ({}),
  openEikenStage: () => {},
  ekFindRelatedUnit: () => null,
  startEikenMock: () => {},
  startEikenPart: () => {},
  startEikenGlobalWeakDrill: () => {},
  k8BuildUnitEPencilBox: () => makeEl('div'),
  startEikenSpeaking: () => {},
  startEikenWritingInterview: () => {},
  focusActiveTypingInput: () => {},
  renderGrade3SprintCard: () => {},
  syncKmFlowKbForItem: () => {},
  renderShunkanLobby: () => {},
  startShunkanDrill: () => {},
  openShunkanFreeTopic: () => {},
  updateScoreKbVisibilityUI: () => {},
  processKumonItemResult: () => {},
  revealGuideKumonAnswer: () => {},
  audioHintKumonAnswer: () => {},
  submitKumonAnswer: () => {},
  hintKumonAnswer: () => {},
  kmGradeRank: () => 1,
  kmIsStageProvisional: () => false,
  kmGoalProgress: () => ({ verifiedPct: 0, provPct: 0, totalPct: 0 }),
  selectTargetGrade: () => {},
  kmIsUnitMastered: () => false,
  kmIsGradeUnitsAllMastered: () => false,
  kmIsUnitUnlocked: () => true,
  kmIsStageUnlocked: () => true,
  kmRenderUnitGuide: () => {},
  updateTodayBestCard: () => {},
  updateKumonHomeCard: () => {},
  renderKumonMap: () => {},
  startKumonStage: () => {},
  openKumonTestStage: () => {},
  advanceKumonNext: () => {},
  startKumonSrsReview: () => {},
  p104RecordFsrs: () => {},
  p109RenderKfStockTip: () => {},
  G5_RAPID_QA: [],
  g5VocabCat: 'all',
  g5VdQueue: [],
  g5VdIdx: 0,
  ekTimerId: null,
  p16VocabGrade: '5',
  p16GetVocabDoneMap: () => ({}),
  renderG5VocabBank: () => {},
  startG5VocabDrill: () => {},
  ekBuildSvgScene: () => '',
  renderEikenMenu: () => {},
  recordEikenAnswer: () => {},
  loadEikenQuestion: () => {},
  finishEikenSession: () => {},
  p67LaunchConfetti: () => {},
  p67ComputeGrowthStats: () => ({ gradeStats: {}, grandTotal: 0, grandSolved: 0, totalPct: 0 }),
  p65IsDraftAnswered: () => false,
  p65OpenMockReviewModal: () => {},
  p92BuildReadingBridgePanel: () => null,
  p99BuildEPencilPanel: () => null,
  updateEikenHomeBadge: () => {},
  ekGradeLabel: (g) => '英検' + g + '級',
  p68StartMasteryGapScan: () => {},
  p90ShuffleChoiceQueue: (q) => q,
  p98GetStdTimeMs: () => 25000,
  p101CalcReadLimitSec: () => 30,
  p101StopOverlap: () => {},
  p101PlayOverlapSequence: () => {},
  k13RecordReadingAction: () => null,
  k13EvaluateReadingClear: () => ({}),
  k13BuildStepBadgeRow: () => makeEl('div'),
  p116GetDailyPrintStats: () => ({ done: 0, goal: 5, nextNum: 1, completed: false }),
  p116RecordDailyPrintDone: () => {},
  p116BuildPrintStackBar: () => makeEl('div'),
  p116EvaluateKumonGrade: () => null,
  p116QueueRepeatSet: () => {},
  p116VerifyReadAloudMatch: () => ({}),
  p106BuildLeechRescueBox: () => makeEl('div'),
  p111OpenReadAndLookUpModal: () => {},
  p111OpenSentenceDictationModal: () => {},
  p108BuildHiddenCoreBox: () => makeEl('div'),
  speakDialogue: () => {},
  normalizeWords: () => [],
  buildProsodyParts: () => [],
  runLocalPrecisionCheck: () => [],
  runGeminiWritingGrader: async () => '',
  nsSpeakSlow: () => {},
  p20BuildWrongExplain: () => '',
  p32AnalyzeWriting: () => null,
  p41ScoreOfficial16: () => null,
  flTab: 'flash',
  FL_FLASH_ITEMS: [{ en: 'Hi.', ja: 'こんにちは' }],
  P28_LINK_QUIZ: [],
  P33_OFFICIAL_MOCK_SPEC: {},
  P66_WRITING_SPELLING_50: [],
  flSpeakRate: () => {},
  renderFluencyDojo: () => {},
  renderGrowthHub: () => {},
  renderGrade3SprintCard: () => {},
  p65SubmitMockReview: () => {},
  p67RecordConquered: () => 0,
  p16AllVocabFlat: () => [],
  p25CalcStreakDays: () => 0,
  p94OpenGrammarBridge: () => {},
  p117GetPacing: () => ({}),
  openKotobaFlow: () => {},
  startKotobaFlowStage: () => {},
  p116StartSlowSpeedDrill: () => {},
  p116StartRepeatSetDrill: () => {},
  p117OpenPatternDrill: () => {},
  openEikenMenuForTargetGrade: () => {},
  p105GetDueEikenItems: () => [],
  p116GetSlowItemsForGrade: () => [],
  p116GetPendingRepeatSet: () => null,
  p106BuildMemoryDashboardBox: () => makeEl('div'),
  p111OpenRapidVocabModal: () => {},
  startKumonFastScan: () => {},
  openSpeakModeForTargetGrade: () => {},
  openTenseMaster: () => {},
  openSpeedChallengeForTargetGrade: () => {},
  p9LaunchDiag: () => {},
  openAiCoach: () => {},
  openMistakeLogDialog: () => {},
  openGrowthHubView: () => {},
  setSimpleUiMode: () => {},
  startEikenOfficialFullMock: () => {},
  p35SyncStreakShield: () => {},
  p38StartFullInterviewRehearsal: () => {},
  p42StartFlashTimeAttack: () => {},
  p48FetchAiMarathonReply: async () => null,
  p66StartWritingSpellDojo: () => {},
  p93ComputeG54MasteryBreakdown: () => null,
  p91ComputeG3MasteryBreakdown: () => null,
  p100BuildExamRoadmapBox: () => makeEl('div'),
  p100OpenStoryLibraryModal: () => {},
  p95OpenLearningMethodModal: () => {},
  p85ComputeFocusPlan: () => null,
  rawStore: { persistent: true, set: () => {}, get: () => null },
  homeMode: 'read',
  EIKEN4_FULL_VOCAB: [],
  EIKEN3_FULL_VOCAB: [],
  KM_VISUAL_LESSONS: {},
  FL_SHADOW_ITEMS: [],
  FL_CONV_ITEMS: [],
  P5_ROLEPLAY_SCENARIOS: [],
  P13_PRON_CLINIC: [],
  P18_RALLY_PROMPTS: [],
  TM_PP_LIST: [],
  flIdx: 0,
  flStartMs: 0,
  p5RoleIdx: 0,
  p5RoleTurn: 0,
  p5RoleHistory: [],
  p13PronIdx: 0,
  p16VocabGrade: '5',
  p18RallyCount: 0,
  p18RallyStartMs: 0,
  p18RallyIdx: 0,
  p24RallyGenre: 'all',
  SCHEMA: 3,
  PERSIST_PREF_KEY: 'relay_persist',
  todayKey: () => '2026-12-15',
  addNewProfile: () => {},
  renderProfilesTable: () => {},
  launchDojoPreset: () => {},
  launchLessonFromCode: () => false,
  updateKumonKbVisibilityUI: () => {},
  applyAiSyncPayload: () => ({ ok: true, message: '' }),
  encodeBackup: () => '',
  decodeBackup: () => ({}),
  sanitizeProfile: (p) => p,
  migrateStore: (s) => s,
  createBlankProfile: (id, name) => ({ id, name, settings: {} }),
  updateShunkanHomeBadge: () => {},
  updateG5HomeBadge: () => {},
  updateAiHomeBadge: () => {},
  updateKfHomeBadge: () => {},
  flStopTimer: () => {},
  updateFlBadge: () => {},
  renderRoleplayTab: () => {},
  p6CreateMicWidget: () => makeEl('div'),
  loadG5VocabDrillItem: () => {},
  p9BuildReportText: () => '',
  renderPronClinicTab: () => {},
  p15BumpDailyHistory: () => {},
  p15LogFluency: () => {},
  renderP18RallyTab: () => {},
  bindDialogEvents: () => {},
  bindScoreEvents: () => {},
  bindKumonRunEvents: () => {},
  bindEikenEvents: () => {},
  bindShunkanEvents: () => {},
  bindG5TalkEvents: () => {},
  bindPlayDojoEvents: () => {},
  rebuildDojoKeyboards: () => {},
  rebuildScoreKb: () => {},
  redrawTownIfVisible: () => {},
  bindKotobaFlowEvents: () => {},
  bindAiCoachEvents: () => {},
  handleScoreKeydown: () => false,
  handleKumonKeydown: () => false,
  handlePlayDojoKeydown: () => false,
  wrapFn: (name, makeWrapper) => {
    wrappedTargets.push(name);
    if (typeof makeWrapper === 'function') makeWrapper(() => {});
  }
};
const wrappedTargets = [];

const vmWin = {
  EIGO_FLOW_FLUENCY_DATA: { TM_SCENES: {}, TM_QUIZ_BANK: [], TM_PP_LIST: [['go', 'went', 'gone', '行く']], P18_DEFAULT_CUES: [['💬', 'Say hi.']] },
  EIGO_FLOW_VOCAB_BANKS: { SHUNKAN_PATTERNS: {}, SHUNKAN_FREE_TOPICS: {} },
  EIGO_FLOW_PIXEL_ART: { total: 0, list: [], byId: {}, themes: ['すべて'], HEX: [], getArt: () => null },
  document: { querySelectorAll: () => [], addEventListener: () => {} }
};
vmWin.window = vmWin;
vmWin.globalThis = vmWin;

for (const [fnName, globalKey, expectedExports] of [
  ['app-tense-master.js', 'EigoFlowTenseMaster', ['openTenseMaster', 'bindTenseMasterEvents', 'TM_PP_LIST']],
  ['app-ai-coach.js', 'EigoFlowAiCoach', ['openAiCoach', 'updateAiHomeBadge', 'applyAiSyncPayload', 'bindAiCoachEvents']],
  ['app-play-dojo.js', 'EigoFlowPlayDojo', ['startPlay', 'allDojoSentences', 'launchDojoPreset', 'bindPlayDojoEvents', 'handlePlayDojoKeydown']],
  ['app-kotoba-flow.js', 'EigoFlowKotobaFlow', ['updateKfHomeBadge', 'renderKfLobby', 'openKotobaFlow', 'startKotobaFlowStage', 'bindKotobaFlowEvents']],
  ['app-shunkan.js', 'EigoFlowShunkan', ['SHUNKAN_PATTERNS', 'SHUNKAN_FREE_TOPICS', 'setShGrade', 'renderShunkanLobby', 'startShunkanDrill', 'bindShunkanEvents']],
  ['app-score-typing.js', 'EigoFlowScoreTyping', ['stopScoreTimers', 'updateScoreKbVisibilityUI', 'startScoreChallenge', 'bindScoreEvents', 'handleScoreKeydown']],
  ['app-dialogs.js', 'EigoFlowDialogs', ['renderHistoryModal', 'launchLessonFromCode', 'updateTeacherDlg', 'openAlbumDlg', 'openAnalyticsDlg', 'renderProfilesTable', 'bindDialogEvents']],
  ['app-audio-speech.js', 'EigoFlowAudioSpeech', ['sfx', 'soundAllowed', 'pickEnVoiceBase', 'speakNow', 'evaluatePronunciation', 'startMicCapture', 'requestSpeak']],
  ['app-typing-ui.js', 'EigoFlowTypingUi', ['toast', 'openDlg', 'closeDlg', 'showView', 'computeMasks', 'createTypingController']],
  ['app-kumon-core.js', 'EigoFlowKumonCore', ['KM_MISTAKE_META', 'KM_STAGE_ORDER', 'kmState', 'kmGoalProgress', 'kmAllItems', 'p104RecordFsrs', 'p116EvaluateKumonGrade', 'p116VerifyReadAloudMatch', 'kmRecordSrsBase']],
  ['app-core-modals.js', 'EigoFlowCoreModals', ['p111Ctx', 'p111OpenRapidVocabModal', 'p109BuildWordEpisodeBox', 'p107OpenCoreLogicModal', 'p106OpenLeechModal', 'p106BuildMemoryDashboardBox']],
  ['app-kumon-run.js', 'EigoFlowKumonRun', ['updateTodayBestCard', 'kmFindNextTarget', 'renderKumonMap', 'startKumonStage', 'openKumonTestStage', 'finishKumonRun', 'getKumonTyper', 'bindKumonRunEvents', 'handleKumonKeydown']],
  ['app-g5-talk.js', 'EigoFlowG5Talk', ['g5AllVocabFlat', 'updateG5HomeBadge', 'switchG5Tab', 'renderG5Qa', 'renderG5Palette', 'renderG5VocabBankBase', 'bindG5TalkEvents']],
  ['app-eiken-core.js', 'EigoFlowEikenCore', ['stopEikenTimer', 'ekBuildSvgSceneBase', 'ekWeakMap', 'ekPassedMap', 'renderEikenMenuBase', 'startEikenMock', 'startEikenPart', 'p102OpenPronLabModal', 'k13EvaluateReadingClear']],
  ['app-eiken-study.js', 'EigoFlowEikenStudy', ['k8BuildUnitEPencilBox', 'p99BuildEPencilPanel', 'openEikenStage', 'p67ComputeGrowthStats', 'recordEikenAnswerBase', 'p96BuildGrammarMiniQuiz', 'p94OpenGrammarBridge', 'p92BuildReadingBridgePanel', 'kfGetCategories']],
  ['app-eiken-run.js', 'EigoFlowEikenRun', ['loadEikenQuestionBase', 'finishEikenSessionBase', 'bindEikenEvents']],
  ['app-eiken-output.js', 'EigoFlowEikenOutput', ['startEikenSpeaking', 'startEikenWritingInterviewBase']],
  ['app-home-bind.js', 'EigoFlowHomeBind', ['dueMissions', 'renderHeaderProfileSelect', 'applySettingsUI', 'updateDojoKbVisibilityUI', 'renderHome', 'applyHomeFocusMode', 'bindAll', 'checkHashLaunch']],
  ['app-fluency-growth.js', 'EigoFlowFluencyGrowth', ['nsSpeakSlow', 'flStopTimer', 'flSpeakRateBase', 'updateFlBadge', 'renderFluencyDojoBase', 'openFluencyDojo', 'bindFluencyDojoEvents', 'renderRoleplayTabBase', 'renderGrowthHubBase', 'bindPhase5Events', 'p6CreateMicWidgetBase']],
  ['app-diag-clinic.js', 'EigoFlowDiagClinic', ['p9LaunchDiag', 'p9BuildReportTextBase', 'bindPhase9Events', 'bindPhase10Backup', 'renderPronClinicTabBase', 'bindPhase13_14Events', 'p15BumpDailyHistory', 'p15LogFluency', 'p16GetVocabDoneMap', 'p16AllVocabFlat']],
  ['app-fluency-rally.js', 'EigoFlowFluencyRally', ['renderP18RallyTabBase', 'p20BuildWrongExplainBase', 'p25CalcStreakDays']],
  ['app-pinnacle-drill.js', 'EigoFlowPinnacleDrill', ['p32AnalyzeWriting']],
  ['app-exam-rehearsal.js', 'EigoFlowExamRehearsal', ['P33_OFFICIAL_MOCK_SPEC', 'startEikenOfficialFullMock', 'stopP34MarathonTimer', 'p35SyncStreakShield', 'p37HighlightEvidence', 'p38StartFullInterviewRehearsalBase']],
  ['app-writing-accent.js', 'EigoFlowWritingAccent', ['P40_ACCENTS', 'p40GetAccentPref', 'p40SetAccentPref', 'p40ResolveLangAndVoice', 'p40BuildAccentSelector', 'p41ScoreOfficial16', 'p42StartFlashTimeAttack', 'p48FetchAiMarathonReply', 'P66_WRITING_SPELLING_50', 'p66StartWritingSpellDojo']],
  ['app-story-roadmap.js', 'EigoFlowStoryRoadmap', ['p93ComputeG54MasteryBreakdown', 'p91ComputeG3MasteryBreakdown', 'p100BuildExamRoadmapBox', 'p100OpenStoryLibraryModal', 'p95OpenLearningMethodModal']],
  ['app-focus-home.js', 'EigoFlowFocusHome', ['p85ComputeFocusPlan', 'renderGrade3SprintCard']]
]) {
  const fnRel = extractedModules.find((m) => path.basename(m) === fnName) || fnName;
  vm.runInNewContext(read(`js/${fnRel}`), vmWin, { filename: `js/${fnRel}` });
  const factory = vmWin[globalKey];
  assert.ok(factory && typeof factory.create === 'function', `${fnName} must export ${globalKey}.create`);
  const inst = factory.create(mockBridge);
  for (const expKey of expectedExports) {
    assert.ok(expKey in inst, `${fnName} create() missing export: ${expKey}`);
  }
  if (typeof inst.allDojoSentences === 'function') {
    assert.equal(inst.allDojoSentences().length, 1, 'allDojoSentences should pull EIKEN3_SENTENCES via bridge');
  }
}
assert.equal(wrappedTargets.length, 46, `Expected 46 Wave 5+6 wrapFn hooks, got ${wrappedTargets.length}`);

// 3. Final Stage 4 size limit on js/app.js (<= 100 KB after Wave 6 from 1,036.5 KB initial)
const appBytes = fs.statSync(path.join(repoRoot, 'js/app.js')).size;
assert.ok(appBytes <= 100 * 1024, `js/app.js must stay <= 100 KB in Wave 6 (got ${(appBytes / 1024).toFixed(1)} KB)`);

// 4. Version parity & HOLD items remain intact
const swVer = (swJs.match(/CACHE_NAME\s*=\s*['"]eigo-flow-(v\d+)['"]/) || [])[1];
assert.ok(swVer && appSrc.includes(`window.EIGO_FLOW_VERSION = '${swVer}'`), `Version parity mismatch for ${swVer}`);
for (const holdMarker of ['id="btnDailyFive"', 'id="btnHomeDojoSmart"', 'id="navAlbum"', 'id="btnOpenAiMcp"', 'js/data/grade-2p.js', 'js/core/cloud-sync.js', 'js/core/firebase-sync.js', 'js/core/ask-chatgpt.js']) {
  assert.ok(indexHtml.includes(holdMarker), `HOLD item missing from index.html: ${holdMarker}`);
}

console.log(`PASS: stage4-module-split-guard (${extractedModules.length} app-* modules < 80KB, js/app.js=${(appBytes / 1024).toFixed(1)} KB, free-var audit, bridge contract & VM smoke OK)`);
