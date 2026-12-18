import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const instantSpeakingJs = fs.readFileSync(path.join(root, 'js/fluency/instant-speaking.js'), 'utf8');
const numericUnifyJs = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');
const eikenFinishJs = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');
const eikenCoreJs = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-core.js'), 'utf8');
const g5TalkJs = fs.readFileSync(path.join(root, 'js/fluency/app-g5-talk.js'), 'utf8');
const entryHubsJs = fs.readFileSync(path.join(root, 'js/home/entry-hubs.js'), 'utf8');
const debugToolsJs = fs.readFileSync(path.join(root, 'js/core/debug-tools.js'), 'utf8');
const kumonCoreJs = fs.readFileSync(path.join(root, 'js/kumon/app-kumon-core.js'), 'utf8');
const dialogsJs = fs.readFileSync(path.join(root, 'js/home/app-dialogs.js'), 'utf8');

// =========================================================================
// #767: Instant revenge 100% result hang fix + readonly grade wording
// =========================================================================
assert.ok(
  instantSpeakingJs.includes('window.__EIGO_FLOW_READONLY__') &&
  instantSpeakingJs.includes("pillTxt298.indexOf('確認モード') === -1"),
  '#767: instant-speaking.js must not append countdown to roadmap pill in readonly mode'
);
assert.ok(
  numericUnifyJs.includes('if (obs) obs.disconnect();') &&
  numericUnifyJs.includes('if (obs && document.body) obs.observe(document.body, obsOpts);'),
  '#767: numeric-display-unify.js must disconnect/reconnect MutationObserver around apply()'
);
assert.ok(
  !eikenFinishJs.includes('評価相当') &&
  eikenFinishJs.includes('📋 今回のプレビュー結果'),
  '#767/#776: readonly Eiken result must not show D評価相当'
);
assert.ok(
  eikenCoreJs.includes('_p97BaseTotal: revQ.length') &&
  eikenCoreJs.includes('_p301AnsweredMap: {}') &&
  eikenCoreJs.includes('_p654NeedFix: false'),
  '#767: startRevenge must reset per-session counters and flags'
);

// =========================================================================
// #768: G5Talk entry simplification + readonly auto-save copy sanitization
// =========================================================================
assert.ok(
  html.includes('id="g5TalkOrderHint"') &&
  html.includes('id="g5TalkSwitchDetails"') &&
  html.includes('id="g5TalkHubSlot"'),
  '#768: viewG5Talk must include order hint and collapsible details wrapper for tabs/hub bar'
);
assert.ok(
  entryHubsJs.includes("doc.getElementById('g5TalkHubSlot')"),
  '#768: entry-hubs.js must mount speaking-g5talk bar into #g5TalkHubSlot'
);
assert.ok(
  g5TalkJs.includes("const swDet = $('g5TalkSwitchDetails');"),
  '#768: app-g5-talk.js must manage #g5TalkSwitchDetails open/hidden state'
);

// Behavioral test of debug-tools.js syncReadonlySaveCopy across .view sections
{
  const g5AutoSaveDiv = {
    id: '',
    children: [{}],
    textContent: '💾 途中離脱：1問ごとに自動保存・いつでも「← ホーム」で戻れます'
  };
  const viewG5 = {
    id: 'viewG5Talk',
    querySelectorAll: (sel) => sel === 'div, p, span' ? [g5AutoSaveDiv] : []
  };
  const docStub = {
    documentElement: { dataset: {} },
    body: { classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, insertBefore() {} },
    getElementById: (id) => (id === 'viewHome' ? { querySelectorAll: () => [] } : null),
    querySelectorAll: (sel) => {
      if (sel === '.view') return [viewG5];
      if (sel === 'dialog[open]') return [];
      return [];
    },
    addEventListener() {}
  };
  const sb = {
    window: null,
    document: docStub,
    location: { search: '?readonly=1', href: 'http://localhost/?readonly=1' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    URLSearchParams,
    console,
    setTimeout: () => 0,
    clearTimeout() {},
    __EIGO_FLOW_READONLY__: true
  };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(debugToolsJs, sb);
  assert.ok(sb.EigoFlowDebugTools && typeof sb.EigoFlowDebugTools.syncReadonlySaveCopy === 'function');
  sb.EigoFlowDebugTools.syncReadonlySaveCopy();
  assert.equal(
    g5AutoSaveDiv.textContent,
    '🔒 確認モードのため記録は保存されません',
    '#768: syncReadonlySaveCopy must sanitize auto-save copy inside #viewG5Talk'
  );
}

// =========================================================================
// #769: Mistake classification (idk + choice-mode non-typo) & wide #dlgHistory
// =========================================================================
assert.ok(
  html.includes('id="dlgHistory"') && html.includes('max-width:1180px'),
  '#769: index.html must widen #dlgHistory to 1180px'
);
assert.ok(
  css.includes('#dlgHistory {') && css.includes('max-width: 1180px;'),
  '#769: styles.css must define wide #dlgHistory layout'
);
assert.ok(
  dialogsJs.includes("'idk', 'timeout', 'typo'"),
  '#769: app-dialogs.js summary chips must include idk category'
);

// Behavioral test of kmClassifyMistakeEntry
{
  const sb = { window: null, console };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(kumonCoreJs, sb);
  const coreMod = sb.window.EigoFlowKumonCore.create({
    DATA: { kumon: { mistakeLogs: [], mistakeStats: {} } },
    kmState: () => sb.window.__ks,
    getLocalDateStr: () => '2026-12-18',
    saveData() {},
    $: () => null,
    $$: () => [],
    el: () => ({}),
    sfx: { ok() {}, ng() {}, tap() {} },
    soundAllowed: () => false,
    speakNow() {},
    toast() {},
    showView() {},
    renderHome() {},
    cleanEn: (s) => String(s || '').trim(),
    KUMON_UNITS: []
  });
  assert.ok(sb.window.EigoFlowKumonCore.KM_MISTAKE_META.idk, '#769: KM_MISTAKE_META must define idk');

  // 1. "（分からない）" must classify as idk (NOT major)
  const cIdk = coreMod.kmClassifyMistakeEntry({ mode: 'eiken_vocab', target: 'walk', userAns: '（分からない）', kind: 'major' });
  assert.equal(cIdk.kind, 'idk', '#769: （分からない） must classify as idk');

  // 2. Choice-mode 1-char-diff wrong choice (walk vs talk) must NOT classify as typo
  const cChoice = coreMod.kmClassifyMistakeEntry({ mode: 'eiken_vocab', target: 'walk', userAns: 'talk' });
  assert.equal(cChoice.kind, 'choice', '#769/#775: choice-mode wrong option must classify as choice');
  assert.ok(cChoice.label.includes('選択ミス'), '#769: choice-mode label must describe 選択ミス');

  // 3. Legacy choice-mode record stored with kind:'typo' must re-classify as choice at render time
  const cLegacyChoice = coreMod.kmClassifyMistakeEntry({ mode: 'eiken_listening', target: 'cat', userAns: 'hat', kind: 'typo' });
  assert.equal(cLegacyChoice.kind, 'choice', '#769/#775: legacy choice-mode typo record must re-classify as choice');

  // 4. Typing-mode 1-char typo must STILL classify as typo
  const cTyping = coreMod.kmClassifyMistakeEntry({ mode: 'kumon', target: 'woman', userAns: 'womam' });
  assert.equal(cTyping.kind, 'typo', '#769: typing-mode 1-char typo must remain typo');
}

console.log('PASS phase-424-revenge-g5talk-history-issue767-768-769');
