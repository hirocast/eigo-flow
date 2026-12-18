// Phase 397 (#694, #695, #696) behavior regression test:
// - #694: Reading distractor reasons are concrete, evidence-linked, and never identical templates across choices
// - #695: Full Vocab Bank heading matches「全単語帳」, tabs collapse to 1 row, and 100% of Grade 5 vocab have examples/collocations
// - #696: readonly=1 rewrites save toasts to「確認モードのため保存していません」and guards localStorage against all direct writes

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadScript(ctx, relPath) {
  const code = fs.readFileSync(new URL('../../' + relPath, import.meta.url), 'utf8');
  vm.runInContext(code, ctx, { filename: relPath });
}

// =========================================================================
// 1. #694: Reading distractor reasons across ALL reading passages
// =========================================================================
{
  const ctx = vm.createContext({ window: {}, globalThis: {}, console });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  loadScript(ctx, 'js/core/distractor-why.js');
  loadScript(ctx, 'js/data/core-banks.js');
  loadScript(ctx, 'js/data/eiken-extra.js');
  loadScript(ctx, 'js/data/g3-master-pack.js');
  loadScript(ctx, 'js/data/g54-foundation-pack.js');

  const api = ctx.EigoFlowDistractorWhy;
  assert.equal(typeof api.buildReadingDistractorDetail, 'function', 'buildReadingDistractorDetail must be exported');

  const allReadingQs = [];
  const collect = (arr) => {
    if (!Array.isArray(arr)) return;
    for (const p of arr) {
      if (!p || !Array.isArray(p.questions)) continue;
      for (const q of p.questions) {
        allReadingQs.push({ ...q, passage: p.passage, passageTitle: p.title, _part: 'reading' });
      }
    }
  };
  for (const g of ['5', '4', '3']) collect(ctx.EIGO_FLOW_EIKEN_DATA[g].reading);
  collect(ctx.EIGO_FLOW_G3_MASTER && ctx.EIGO_FLOW_G3_MASTER.reading);
  collect(ctx.EIGO_FLOW_EIKEN_EXTRA && ctx.EIGO_FLOW_EIKEN_EXTRA.p12Reading && ctx.EIGO_FLOW_EIKEN_EXTRA.p12Reading['3']);
  collect(ctx.EIGO_FLOW_EIKEN_EXTRA && ctx.EIGO_FLOW_EIKEN_EXTRA.p12Reading && ctx.EIGO_FLOW_EIKEN_EXTRA.p12Reading['4']);
  collect(ctx.EIGO_FLOW_EIKEN_EXTRA && ctx.EIGO_FLOW_EIKEN_EXTRA.p12Reading && ctx.EIGO_FLOW_EIKEN_EXTRA.p12Reading['5']);
  collect(ctx.EIGO_FLOW_EIKEN_EXTRA && ctx.EIGO_FLOW_EIKEN_EXTRA.P30_EXTRA_READINGS && ctx.EIGO_FLOW_EIKEN_EXTRA.P30_EXTRA_READINGS['3']);
  collect(ctx.EIGO_FLOW_G54_FOUNDATION && ctx.EIGO_FLOW_G54_FOUNDATION.g4Reading);
  collect(ctx.EIGO_FLOW_G54_FOUNDATION && ctx.EIGO_FLOW_G54_FOUNDATION.g5Reading);

  assert.ok(allReadingQs.length >= 90, `expected >=90 reading questions, got ${allReadingQs.length}`);

  for (const q of allReadingQs) {
    const res = api.buildReadingDistractorDetail(q);
    assert.equal(res.lines.length, q.opts.length - 1, `wrong line count for ${q.id}`);
    const bodies = res.lines.map((line) => {
      assert.ok(!line.includes('本文の根拠内容と一致しません'), `empty template leaked in ${q.id}: ${line}`);
      const idx = line.indexOf('：');
      return idx >= 0 ? line.slice(idx + 1).trim() : line;
    });
    const uniqueBodies = new Set(bodies);
    assert.equal(uniqueBodies.size, bodies.length, `duplicate distractor reason in ${q.id}: ${JSON.stringify(bodies)}`);
  }

  // Grade 3 core reading must have authored whyOthers + extracted evidence
  const g3Core = ctx.EIGO_FLOW_EIKEN_DATA['3'].reading;
  for (const p of g3Core) {
    for (const q of p.questions) {
      const authored = q.whyOthers || (api.READING_WHY_OTHERS_BY_ID && api.READING_WHY_OTHERS_BY_ID[q.id]);
      assert.ok(authored && Object.keys(authored).length === q.opts.length - 1, `missing whyOthers on ${q.id}`);
      const res = api.buildReadingDistractorDetail({ ...q, passage: p.passage, _part: 'reading' });
      assert.ok(res.evidence && res.evidence.length >= 10, `expected extracted evidence sentence for ${q.id}`);
    }
  }
  console.log(`PASS #694: ${allReadingQs.length} reading questions verified with zero duplicate templates`);
}

// =========================================================================
// 2. #695: 100% Grade 5 vocab examples/collocations + heading & 1-row tabs
// =========================================================================
{
  const ctx = vm.createContext({
    window: {},
    globalThis: {},
    console,
    document: { getElementById: () => null, querySelectorAll: () => [], createElement: () => ({}) }
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  loadScript(ctx, 'js/data/core-logic-data.js');
  loadScript(ctx, 'js/vocab/core-logic.js');
  loadScript(ctx, 'js/data/vocab-banks.js');
  loadScript(ctx, 'js/data/word-episodes-g5-a.js');
  loadScript(ctx, 'js/data/word-episodes-g5-b.js');
  loadScript(ctx, 'js/data/word-episodes-ext.js');
  loadScript(ctx, 'js/fluency/app-pinnacle-drill.js');

  ctx.EigoFlowPinnacleDrill.create({
    EIKEN_EXAM_DATA: {},
    EIKEN5_FULL_VOCAB: ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN5_FULL_VOCAB,
    EIKEN4_FULL_VOCAB: ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN4_FULL_VOCAB,
    EIKEN3_FULL_VOCAB: ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN3_FULL_VOCAB,
    wrapFn: () => {},
    $: () => null,
    el: () => ({}),
    saveData: () => {},
    sfx: { tap: () => {} },
    soundAllowed: () => false,
    toast: () => {},
    kmState: () => ({})
  });

  const exApi = ctx.EigoFlowVocabExample;
  assert.ok(exApi && typeof exApi.getExample === 'function', 'EigoFlowVocabExample.getExample must exist');

  const spotWords = ['parent', 'child', 'baby', 'sunny', 'go', 'brush', 'close', 'like', 'sometimes', 'police station', 'family'];
  for (const w of spotWords) {
    const ex = exApi.getExample(w, '');
    assert.ok(ex && ex.hasExample !== false && ex.en && ex.en.length > 0, `spot word "${w}" must have authentic example/collocation`);
    assert.ok(!ex.en.startsWith('表現例:'), `TTS-friendly clean English expected for "${w}", got "${ex.en}"`);
  }

  let totalG5 = 0;
  let missingG5 = [];
  for (const cat of ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN5_FULL_VOCAB) {
    for (const [en, ja] of cat.items) {
      totalG5++;
      const ex = exApi.getExample(en, ja);
      if (!ex || ex.hasExample === false || !ex.en) missingG5.push(en);
    }
  }
  assert.equal(missingG5.length, 0, `Grade 5 vocab missing examples (${missingG5.length}/${totalG5}): ${missingG5.slice(0, 10).join(', ')}`);

  // Verify switchG5Tab('vocab') updates heading and hides speaking tabs/hub bar
  const makeNode = (init = {}) => ({
    hidden: false,
    textContent: init.textContent || '',
    dataset: init.dataset || {},
    classList: { toggle: () => {} },
    querySelector: init.querySelector || (() => null)
  });
  const heading = makeNode({ textContent: '🟢 基礎英会話（即答・パレット・会話）' });
  const summary = makeNode();
  const tabsRow = makeNode();
  const spHubBar = makeNode();
  const viewG5Talk = makeNode({
    querySelector: (sel) => {
      if (sel === 'h2') return heading;
      if (sel === '.g5-tabs') return tabsRow;
      if (sel === '.entry-hub-bar[data-entry-hub="speaking-g5talk"]') return spHubBar;
      return null;
    }
  });
  const nodes = {
    viewG5Talk,
    g5TalkHeading: heading,
    g5MasterSummary: summary,
    g5TabQa: makeNode(),
    g5TabPalette: makeNode(),
    g5TabRoleplay: makeNode(),
    g5TabVocab: makeNode({ hidden: true }),
    p528G5TalkIntro: makeNode(),
    g5QaPlayCard: makeNode()
  };
  const g5Ctx = vm.createContext({ window: {}, globalThis: {}, console });
  g5Ctx.window = g5Ctx;
  g5Ctx.globalThis = g5Ctx;
  loadScript(g5Ctx, 'js/fluency/app-g5-talk.js');
  const g5Mod = g5Ctx.EigoFlowG5Talk.create({
    EIKEN5_FULL_VOCAB: ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN5_FULL_VOCAB,
    G5_RAPID_QA: [{ id: 'q1', en: 'Hi', ja: 'やあ', helpers: [], keys: ['hi'] }],
    renderG5VocabBank: () => {},
    $: (id) => nodes[id] || null,
    $$: () => [],
    el: () => makeNode(),
    kmState: () => ({ g5QaDone: {}, g5RoleplayDone: {}, g5VocabDone: {} }),
    saveData: () => {},
    sfx: { tap: () => {} },
    soundAllowed: () => false,
    speakNow: () => {},
    requestSpeak: () => {},
    stopMicRec: () => {},
    toast: () => {},
    showView: () => {},
    cleanEn: (s) => s,
    kmNormalizeForEval: (s) => s,
    G5_ROLEPLAY_SCENES: [],
    G5_PALETTE_FRAMES: []
  });

  g5Mod.switchG5Tab('vocab');
  assert.equal(heading.textContent, '📖 全単語帳（5〜3級）', 'heading must match 全単語帳');
  assert.equal(summary.hidden, true, 'speaking summary must be hidden on 全単語帳');
  assert.equal(tabsRow.hidden, true, 'speaking .g5-tabs must be hidden on 全単語帳');
  assert.equal(spHubBar.hidden, true, 'speaking hub bar must be hidden on 全単語帳');

  g5Mod.switchG5Tab('qa');
  assert.equal(heading.textContent, '🟢 基礎英会話（即答・パレット・会話）', 'heading must restore on qa tab');
  assert.equal(summary.hidden, false, 'speaking summary must restore on qa tab');
  assert.equal(tabsRow.hidden, false, 'speaking .g5-tabs must restore on qa tab');
  assert.equal(spHubBar.hidden, false, 'speaking hub bar must restore on qa tab');

  console.log(`PASS #695: ${totalG5}/${totalG5} Grade 5 vocab have examples/collocations & 全単語帳 heading/tabs clean`);
}

// =========================================================================
// 3. #696: readonly=1 toast sanitization + localStorage write guard
// =========================================================================
{
  const backing = new Map([['eigo_flow_store_v1', '{"orig":1}'], ['eigo_flow_daily_done_v1', '{"doneIds":["a"]}']]);
  function FakeStorage() {}
  FakeStorage.prototype.getItem = function (k) { return backing.has(String(k)) ? backing.get(String(k)) : null; };
  FakeStorage.prototype.setItem = function (k, v) { backing.set(String(k), String(v)); };
  FakeStorage.prototype.removeItem = function (k) { backing.delete(String(k)); };
  FakeStorage.prototype.clear = function () { backing.clear(); };
  const fakeLs = new FakeStorage();

  const ctx = vm.createContext({
    window: {},
    globalThis: {},
    console,
    URLSearchParams,
    location: { search: '?screen=home&readonly=1', origin: 'https://example.com', pathname: '/eigo-flow/' },
    Storage: FakeStorage,
    localStorage: fakeLs
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  loadScript(ctx, 'js/core/debug-tools.js');

  const dt = ctx.EigoFlowDebugTools;
  assert.equal(ctx.__EIGO_FLOW_READONLY__, true, 'readonly flag must activate at script load');
  assert.equal(ctx.__EIGO_FLOW_READONLY_STORAGE_GUARDED__, true, 'localStorage guard must activate at script load');

  // Toast sanitization
  assert.equal(
    dt.sanitizeReadonlyToastMessage('💾 途中経過を保存しました。続きから再開できます'),
    '🔒 確認モードのため保存していません'
  );
  assert.equal(
    dt.sanitizeReadonlyToastMessage('📌 苦手ノートに追加しました'),
    '🔒 確認モードのため保存していません'
  );
  assert.equal(
    dt.sanitizeReadonlyToastMessage('模試を一時保存しました（英検テスト画面から再開できます）'),
    '🔒 確認モードのため保存していません'
  );
  assert.equal(
    dt.sanitizeReadonlyToastMessage('確認用リンク（readonly=1）をコピーしました'),
    '確認用リンク（readonly=1）をコピーしました'
  );

  // Direct localStorage writes must NOT touch real backing store
  fakeLs.setItem('eigo_flow_daily_done_v1', '{"doneIds":["a","b","c"]}');
  fakeLs.setItem('eigo_flow_learner_grade_v1', '3');
  fakeLs.removeItem('eigo_flow_store_v1');
  // In-session reads see overlay so preview UI stays responsive
  assert.equal(fakeLs.getItem('eigo_flow_learner_grade_v1'), '3');
  assert.equal(fakeLs.getItem('eigo_flow_store_v1'), null);
  // Real backing store is 100% untouched across reload
  assert.equal(backing.get('eigo_flow_store_v1'), '{"orig":1}');
  assert.equal(backing.get('eigo_flow_daily_done_v1'), '{"doneIds":["a"]}');
  assert.equal(backing.has('eigo_flow_learner_grade_v1'), false);

  console.log('PASS #696: readonly=1 toast sanitization & localStorage write guard verified');
}
