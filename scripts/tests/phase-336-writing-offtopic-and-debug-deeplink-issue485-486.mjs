import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const coachSrc = read('js/eiken/writing-coach.js');
const outputSrc = read('js/eiken/app-eiken-output.js');
const accentSrc = read('js/eiken/app-writing-accent.js');
const pluginsSrc = read('js/home/auto-nav-plugins.js');
const debugSrc = read('js/core/debug-tools.js');
const eikenCoreSrc = read('js/eiken/app-eiken-core.js');
const kumonCoreSrc = read('js/kumon/app-kumon-core.js');

// === #485: Off-topic 1-sentence + 1-button consolidation, single word-count guideline, no brand names in AI fold ===
assert.ok(
  coachSrc.includes('p472-offtopic-primary') && coachSrc.includes('p485-offtopic-rewrite-btn'),
  '#485: writing-coach must render single off-topic warning + single rewrite button'
);
assert.ok(
  !coachSrc.includes('ChatGPTで添削') && !coachSrc.includes('Geminiで添削') && !coachSrc.includes('共有（Muse等）'),
  '#485: writing-coach AI fold must not contain third-party brand names'
);
assert.ok(
  !outputSrc.includes('お題に答えていないため採点できません。お題のキーワードを使って書き直してみよう。'),
  '#485: app-eiken-output must not emit secondary off-topic warning sentence'
);
assert.ok(
  !accentSrc.includes('お題に答えていないため採点対象外です（お題の言葉を入れて再採点しよう）'),
  '#485: app-writing-accent must not emit redundant 2nd off-topic sentence'
);
assert.ok(
  pluginsSrc.includes("document.querySelector('.p472-offtopic-primary')) return;"),
  '#485: auto-nav-plugins must skip duplicate off-topic box when primary coach warning is shown'
);
assert.ok(
  !outputSrc.includes('本番目安 15〜25 語'),
  '#485: app-eiken-output wcEl must not duplicate word-count range shown in chkWords'
);

// === #486: Debug / DeepLink / Readonly reliability ===
// 1. selectTargetGrade honors { silent: true } and __EIGO_FLOW_READONLY__
assert.ok(
  kumonCoreSrc.includes('function selectTargetGrade(tg, opts)') &&
  kumonCoreSrc.includes("if (!(opts && opts.silent) && !window.__EIGO_FLOW_READONLY__) openDlg('dlgGoalSetup')"),
  '#486: selectTargetGrade must suppress dlgGoalSetup when silent or readonly'
);

// 2. startEikenPart supports opts.focusId and p259SavePartResume skips writes in readonly mode
assert.ok(
  eikenCoreSrc.includes('opts && opts.focusId') &&
  eikenCoreSrc.includes('if (window.__EIGO_FLOW_READONLY__) return;'),
  '#486: startEikenPart must support focusId and p259SavePartResume must respect readonly'
);

// 3. VM execution test of EigoFlowDebugTools.navigateToDeepLink & getDebugStateSummary
{
  const calls = [];
  const sandbox = {
    window: {},
    URLSearchParams,
    document: {
      getElementById: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ style: {}, appendChild() {} }),
      body: { insertBefore() {}, appendChild() {}, firstChild: null },
      head: { appendChild() {} },
    },
    EigoFlowHomeUx: {
      computePerfectMasteryPrintPlan: () => ({ overallPct: 6 }),
    },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(debugSrc, sandbox);
  const dt = sandbox.window.EigoFlowDebugTools;
  assert.ok(dt && typeof dt.navigateToDeepLink === 'function');

  const fakeApp = {
    ekGrade: '3',
    kmState: () => ({ targetGrade: '3', dailyPrintHistory: {} }),
    p116GetDailyPrintStats: () => ({ done: 35, goal: 5 }),
    selectTargetGrade: (g, o) => calls.push(['selectTargetGrade', g, o]),
    showView: (v) => calls.push(['showView', v]),
    startEikenWritingInterview: (g, tab, o) => calls.push(['writingInterview', g, tab, o]),
    startEikenPart: (part, weakOv, o) => calls.push(['eikenPart', part, weakOv, o]),
  };

  // Writing deep link passes grade='3' as 1st arg and 'writing' as 2nd arg
  const okW = dt.navigateToDeepLink(fakeApp, { screen: 'writing', grade: '3', id: 'w3_1' });
  assert.equal(okW, true);
  const wCall = calls.find((c) => c[0] === 'writingInterview');
  assert.equal(JSON.stringify(wCall), JSON.stringify(['writingInterview', '3', 'writing', { promptId: 'w3_1' }]), '#486: writing deeplink must pass (grade, "writing", opts)');

  // Listening deep link with id uses focusId (not weakIdsOverride) so title/count context stays intact
  const okL = dt.navigateToDeepLink(fakeApp, { screen: 'eiken-listening', grade: '3', id: 'el3_27' });
  assert.equal(okL, true);
  const lCall = calls.find((c) => c[0] === 'eikenPart');
  assert.equal(JSON.stringify(lCall), JSON.stringify(['eikenPart', 'listening', null, { batchSize: 10, focusId: 'el3_27' }]), '#486: listening deeplink must pass null weakIdsOverride and focusId');

  // Debug state summary matches Home's overallPct (6%) and p116 todayPrintDone (35)
  const summary = dt.getDebugStateSummary(fakeApp);
  assert.equal(summary.progressPct, 6, '#486: debug progressPct must match Home reversePlan.overallPct');
  assert.equal(summary.todayPrintDone, 35, '#486: debug todayPrintDone must match p116GetDailyPrintStats().done');
}

console.log('PASS phase-336-writing-offtopic-and-debug-deeplink-issue485-486 (#485 & #486 verified, v282)');
