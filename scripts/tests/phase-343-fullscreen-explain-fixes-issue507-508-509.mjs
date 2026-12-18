import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const html = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const stylesCss = fs.readFileSync(path.join(repoRoot, 'css/styles.css'), 'utf8');
const polishCss = fs.readFileSync(path.join(repoRoot, 'css/ux-polish.css'), 'utf8');
const studySrc = fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-study.js'), 'utf8');
const kfSrc = fs.readFileSync(path.join(repoRoot, 'js/vocab/app-kotoba-flow.js'), 'utf8');

// 1. Version parity >= v290
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(Number(swVer.slice(1)) >= 290, `Expected version >= v290, got ${swVer}`);

// 2. #507: KotobaFlow sticky Next bar with live progress & Instant Speaking full-width opaque full-screen
assert.ok(html.includes('class="row kf-next-sticky-bar" id="kfNextStickyBar"'), '#507: #kfPlay must wrap #btnKfNext in sticky bar');
assert.match(polishCss, /#kfPlay\s+\.kf-next-sticky-bar\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;/s, '#507: #kfPlay sticky bar CSS required');
assert.ok(kfSrc.includes('次の問題へ（${KF.solvedCnt}/${KF.totalOrig}語・あと${remKf507}語）→'), '#507: #btnKfNext must show live progress');
assert.match(polishCss, /#p148InstantSpeakDlg\.ef-fullscreen-sheet\[open\][\s\S]*?width:\s*100vw\s*!important;[\s\S]*?background:\s*var\(--bg/s,
  '#507: #p148InstantSpeakDlg must override dialog.ef-fullscreen-sheet with 100vw opaque full-screen');
assert.match(polishCss, /#p172SpeakingFinishModal\.ef-fullscreen-overlay\s*\{[^}]*background:\s*var\(--bg/s,
  '#507: #p172SpeakingFinishModal must have opaque full-screen background');

// 3. #508: ekFindRelatedUnit must NOT map Though questions to k3_5 (間接疑問文・so〜that)
{
  const sb = { window: {}, globalThis: {}, console };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(studySrc, sb);
  const units = [
    { id: 'k3_5', grade: '3', title: 'Unit 3-5：間接疑問文・so〜that・重要熟語', grammar: [] },
    { id: 'k4_4', grade: '4', title: 'Unit 4-4：接続詞（if / when / because / though）', grammar: [] }
  ];
  const mod = sb.EigoFlowEikenStudy.create({
    KUMON_UNITS: units,
    getLocalDateStr: () => '2026-12-17',
    $: () => null,
    el: () => ({}),
    saveData: () => {},
    sfx: {},
    soundAllowed: () => false,
    speakNow: () => {},
    applySettingsUI: () => {},
    renderHome: () => {},
    kmState: () => ({}),
    kmRecordMistakeLog: () => {},
    recordStudyActivity: () => {},
    p104RecordFsrs: () => ({}),
    p116VerifyReadAloudMatch: () => ({}),
    p106BuildLeechRescueBox: () => null,
    kmRecordSrs: () => {},
    p111OpenReadAndLookUpModal: () => {},
    p111OpenSentenceDictationModal: () => {},
    p108BuildHiddenCoreBox: () => null,
    stopEikenTimer: () => {},
    ekWeakMap: () => ({}),
    updateEikenHomeBadge: () => {},
    p90ShuffleChoiceQueue: (x) => x,
    p98GetStdTimeMs: () => 10000,
    p102OpenPronLabModal: () => {},
    p101CalcReadLimitSec: () => ({ targetWpm: 100, limitSec: 30 }),
    p101StopOverlap: () => {},
    p101PlayOverlapSequence: () => {},
    k13RecordReadingAction: () => {},
    k13EvaluateReadingClear: () => false,
    k13BuildStepBadgeRow: () => null,
    loadEikenQuestion: () => {},
    finishEikenSession: () => {},
    p41ScoreOfficial16: () => ({})
  });
  const uThough = mod.ekFindRelatedUnit('3', {
    _part: 'vocab',
    q: '( ) it was raining, we went to the park.',
    opts: ['Though', 'Because', 'If', 'When'],
    ans: 0,
    exp: '逆接の合図 Though（〜だけれども）を選ぶ。'
  });
  assert.ok(!uThough || uThough.id !== 'k3_5', '#508: Though question must NEVER map to k3_5 (間接疑問文・so〜that)');
  assert.equal(uThough && uThough.id, 'k4_4', '#508: Though question should map to conjunctions unit k4_4');

  const uIndirect = mod.ekFindRelatedUnit('3', {
    _part: 'vocab',
    q: 'Do you know ( ) the museum opens today?',
    ans: 0,
    opts: ['what time'],
    exp: '間接疑問文の語順。'
  });
  assert.equal(uIndirect && uIndirect.id, 'k3_5', '#508: Genuine indirect question should still map to k3_5');
}

// 4. #509: Detailed explanation prevents vertical 1-char-per-line flex collapse
assert.match(stylesCss, /#ekExplainBox\s+\.p141-explain-more-body\s+\.ek-explain-diagram-btn[\s\S]*?flex-wrap:\s*wrap\s*!important;/s,
  '#509: .p141-explain-more-body flex rows must wrap cleanly instead of squeezing text vertically');
assert.match(stylesCss, /#ekExplainBox\s+\.p141-explain-more-body\s+\.ek-explain-diagram-btn\s*>\s*div\s*\{[^}]*min-width:\s*180px;/s,
  '#509: diagram button text column must have min-width >= 180px');

console.log('PASS phase-343-fullscreen-explain-fixes-issue507-508-509.mjs');
