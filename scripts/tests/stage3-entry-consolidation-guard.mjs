#!/usr/bin/env node
// Stage 3 regression test: Entry-hub consolidation, hash redirects, touch targets & HOLD invariants
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

const entryHubsSrc = read('js/home/entry-hubs.js');
const indexHtml = read('index.html');
const appSrc = read('js/app.js');
const stylesCss = read('css/styles.css');
const swJs = read('sw.js');

// 1. Module metadata, size limit & coding-rule compliance
const entryHubsBytes = fs.statSync(path.join(repoRoot, 'js/home/entry-hubs.js')).size;
assert.ok(entryHubsBytes < 80 * 1024, `js/home/entry-hubs.js must stay < 80KB (got ${entryHubsBytes}B)`);

const firstThreeLines = entryHubsSrc.split(/\r?\n/).slice(0, 3).join('\n');
assert.ok(firstThreeLines.includes('役割:'), 'js/home/entry-hubs.js 3-line header must include 役割:');
assert.ok(firstThreeLines.includes('公開する関数:'), 'js/home/entry-hubs.js 3-line header must include 公開する関数:');
assert.ok(firstThreeLines.includes('依存先:'), 'js/home/entry-hubs.js 3-line header must include 依存先:');

assert.equal(/\b(?:confirm|alert)\s*\(/.test(entryHubsSrc), false, 'js/home/entry-hubs.js must not use confirm()/alert()');
assert.equal(/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(entryHubsSrc), false, 'js/home/entry-hubs.js must not use UTC slice(0,10)');
assert.equal(
  /忘却曲線|FSRS|コアイメージ|プリント束|A4\s*Anki|リーチ救済|難敵[（(]Leech[）)]|SRS記憶UP|mikan式/.test(entryHubsSrc),
  false,
  'js/home/entry-hubs.js must not expose Stage 1 banned internal jargon'
);

// 2. Runtime behavior in sandboxed VM (legacy hash redirect + hub dispatch + zero storage mutation)
let replacedUrl = null;
const calls = [];
const sandboxWindow = {
  location: { pathname: '/eigo-flow/', search: '?lang=ja' },
  history: {
    replaceState: (_state, _title, url) => {
      replacedUrl = url;
    }
  },
  localStorage: {
    setItem: () => {
      throw new Error('entry-hubs must not mutate localStorage directly');
    },
    removeItem: () => {
      throw new Error('entry-hubs must not clear localStorage directly');
    },
    clear: () => {
      throw new Error('entry-hubs must not wipe localStorage');
    }
  }
};
sandboxWindow.window = sandboxWindow;
sandboxWindow.globalThis = sandboxWindow;
vm.runInNewContext(entryHubsSrc, sandboxWindow, { filename: 'js/home/entry-hubs.js' });

const hubs = sandboxWindow.EigoFlowEntryHubs;
assert.ok(hubs, 'window.EigoFlowEntryHubs must be exported');

// Verify legacy route resolution across vocab/speaking/grammar/reading/exam/typing hashes
const expectedRoutes = [
  ['#vocab', 'vocab', 'stages'],
  ['#kotoba', 'vocab', 'stages'],
  ['#words', 'vocab', 'stages'],
  ['#vocab-g3', 'vocab', 'stages'],
  ['#kf', 'vocab', 'stages'],
  ['#mikan', 'vocab', 'quick4'],
  ['#quick4', 'vocab', 'quick4'],
  ['#vocab-4choice', 'vocab', 'quick4'],
  ['#rapid-vocab', 'vocab', 'rapid'],
  ['#rapid', 'vocab', 'rapid'],
  ['#vocab-bank', 'vocab', 'bank'],
  ['#g5vocab', 'vocab', 'bank'],
  ['#wordbank', 'vocab', 'bank'],
  ['#spell', 'vocab', 'spell'],
  ['#writing-spell', 'vocab', 'spell'],
  ['#gallery', 'vocab', 'gallery'],
  ['#pixel-art', 'vocab', 'gallery'],
  ['#art', 'vocab', 'gallery'],
  ['#speaking', 'speaking', 'auto'],
  ['#speak', 'speaking', 'auto'],
  ['#talk', 'speaking', 'auto'],
  ['#shunkan', 'speaking', 'shunkan'],
  ['#instant-comp', 'speaking', 'shunkan'],
  ['#g5talk', 'speaking', 'g5talk'],
  ['#basic-talk', 'speaking', 'g5talk'],
  ['#fluency', 'speaking', 'fluency'],
  ['#perapera', 'speaking', 'fluency'],
  ['#flash', 'speaking', 'fluency'],
  ['#instant-speaking', 'speaking', 'instant'],
  ['#step-speak', 'speaking', 'instant'],
  ['#interview', 'speaking', 'interview'],
  ['#g3-interview', 'speaking', 'interview'],
  ['#tense', 'grammar', 'tense'],
  ['#grammar', 'grammar', 'tense'],
  ['#core-logic', 'grammar', 'core'],
  ['#grammar-guide', 'grammar', 'core'],
  ['#story', 'reading', 'story'],
  ['#reading', 'reading', 'story'],
  ['#exam', 'exam', 'menu'],
  ['#eiken', 'exam', 'menu'],
  ['#typing', 'typing', 'score'],
  ['#speed', 'typing', 'score']
];
for (const [hash, expHub, expMode] of expectedRoutes) {
  const got = hubs.resolveLegacyRoute(hash);
  assert.deepEqual(
    got ? { hub: got.hub, mode: got.mode } : null,
    { hub: expHub, mode: expMode },
    `Legacy route mismatch for ${hash}`
  );
}
for (const ignored of ['', '#ai_sync=abc', '#lesson=5', '#unknown-route']) {
  assert.equal(hubs.resolveLegacyRoute(ignored), null, `Must ignore non-hub hash: ${ignored}`);
}

let mockGrade = '5';
hubs.registerActions({
  getTargetGrade: () => mockGrade,
  openVocabStages: () => calls.push(['openVocabStages']),
  openMikanQuiz: (g) => calls.push(['openMikanQuiz', g]),
  openRapidVocab: (g) => calls.push(['openRapidVocab', g]),
  openFullVocabBank: (g) => calls.push(['openFullVocabBank', g]),
  openSpellDojo: () => calls.push(['openSpellDojo']),
  openGallery: () => calls.push(['openGallery']),
  openShunkan: (g) => calls.push(['openShunkan', g]),
  openG5Talk: (tab) => calls.push(['openG5Talk', tab]),
  openFluency: (tab) => calls.push(['openFluency', tab]),
  openInstantSpeaking: (g) => calls.push(['openInstantSpeaking', g]),
  openG3Interview: () => calls.push(['openG3Interview']),
  openTenseMaster: (tab) => calls.push(['openTenseMaster', tab]),
  openCoreLogic: (tab) => calls.push(['openCoreLogic', tab]),
  openStoryLibrary: (g) => calls.push(['openStoryLibrary', g]),
  openEikenMenu: (g) => calls.push(['openEikenMenu', g]),
  openTypingChallenge: (g) => calls.push(['openTypingChallenge', g])
});

hubs.openVocabHub('quick4', '4');
hubs.openSpeakingHub('auto', '5');
hubs.openSpeakingHub('auto', '3');
hubs.openGrammarHub('core');
hubs.openGrammarHub('tense');
assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
  ['openMikanQuiz', '4'],
  ['openG5Talk', 'qa'],
  ['openShunkan', '3'],
  ['openCoreLogic', 'grammar'],
  ['openTenseMaster', 'timeline']
]);

calls.length = 0;
mockGrade = '3';
assert.equal(hubs.handleHashRoute('#vocab-g3'), true);
assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['openVocabStages']]);
assert.equal(replacedUrl, '/eigo-flow/?lang=ja', 'handleHashRoute must clear consumed hash');
assert.equal(hubs.handleHashRoute('#ai_sync=payload123'), false, 'handleHashRoute must not consume #ai_sync=');

// 3. app.js consolidated drawer tiles, deduplication, and wiring
const swVerMatch = swJs.match(/CACHE_NAME\s*=\s*['"]eigo-flow-(v(\d+))['"]/);
assert.ok(swVerMatch && parseInt(swVerMatch[2], 10) >= 147, 'sw.js CACHE_NAME must be >= v147');
const swVer = swVerMatch[1];
assert.ok(appSrc.includes(`window.EIGO_FLOW_VERSION = '${swVer}'`), `app.js EIGO_FLOW_VERSION must match sw.js (${swVer})`);
const appBundleSrc = [
  appSrc,
  ...(function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(path.join(repoRoot, 'js')).filter((n) => /^app-.*\.js$/.test(path.basename(n))).sort().map((n) => read(`js/${n}`))
].join('\n');
for (const marker of [
  '📚 単語トレーニング',
  '🗣️ スピーキング・英会話',
  '📝 英検テスト（5級〜3級）',
  '📖 多読ライブラリー（読解）',
  '🧠 文法・時制マスター',
  '⚡ 英単語タイピング',
  '0.5秒即答',
  'p69-flash-pill',
  'handleHashRoute',
  'registerActions',
  'renderHubBars'
]) {
  assert.ok(appBundleSrc.includes(marker), `app bundle missing Stage 3 marker: ${marker}`);
}
assert.equal(appBundleSrc.includes('📚 3級単語814語'), false, 'Duplicate Grade 3 vocab sub-tool must remain removed');

// 4. index.html / sw.js parity & order
const htmlEntryIdx = indexHtml.indexOf('./js/home/entry-hubs.js');
const htmlAppIdx = indexHtml.indexOf('./js/app.js');
assert.ok(htmlEntryIdx > 0 && htmlAppIdx > htmlEntryIdx, 'index.html must load ./js/home/entry-hubs.js before ./js/app.js');

const swEntryIdx = swJs.indexOf('./js/home/entry-hubs.js');
const swAppIdx = swJs.indexOf('./js/app.js');
assert.ok(swEntryIdx > 0 && swAppIdx > swEntryIdx, 'sw.js must precache ./js/home/entry-hubs.js before ./js/app.js');

// 5. CSS hub-bar styles and 44px touch-target rules
for (const cssMarker of [
  '.entry-hub-bar',
  '.entry-hub-btn',
  '.entry-hub-btn.active',
  '#hdrSilentBtn',
  '#navSettings',
  '.p85-grade-btn',
  '#p9WelcomeBar #btnP9StartDiag',
  '#p9WelcomeBar #btnP9HideWelcome',
  '#btnP166OpenHistory',
  '.k19-grade-edit-btn',
  'min-height: 44px'
]) {
  assert.ok(stylesCss.includes(cssMarker), `css/styles.css missing Stage 3 selector/rule: ${cssMarker}`);
}

// 6. All 4 HOLD items must remain completely intact
for (const holdMarker of [
  'id="btnDailyFive"',
  'id="btnHomeDojoSmart"',
  'id="navAlbum"',
  'id="btnOpenAiMcp"',
  'js/data/grade-2p.js',
  'js/core/cloud-sync.js',
  'js/core/firebase-sync.js',
  'js/core/ask-chatgpt.js'
]) {
  assert.ok(indexHtml.includes(holdMarker), `HOLD item missing from index.html: ${holdMarker}`);
}

assert.ok(
  entryHubsSrc.includes('vocab-bank') && entryHubsSrc.includes('g5TabVocab'),
  'js/home/entry-hubs.js must mount vocab-bank hub bar in #g5TabVocab'
);

console.log('Stage 3 entry consolidation guard test passed.');
