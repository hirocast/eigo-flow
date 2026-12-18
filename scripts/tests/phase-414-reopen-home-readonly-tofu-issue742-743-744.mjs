#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. #742: Home folds extra CTA buttons (#btnHomeVocabSprint, #btnHomeReadingCycle, .p116-alt-details) into #p735HomeMoreDetails and deduplicates 苦手の残り全体 N問
{
  const cardsSrc = read('js/home/app-focus-home-cards.js');
  assert.ok(
    cardsSrc.includes('#btnHomeVocabSprint') &&
    cardsSrc.includes('#btnHomeReadingCycle') &&
    cardsSrc.includes('.p116-alt-details'),
    '#742: app-focus-home-cards.js must fold sprint, reading cycle, and alt-details into #p735HomeMoreDetails'
  );
  assert.ok(
    cardsSrc.includes('苦手の残り全体'),
    '#742: app-focus-home-cards.js must strip duplicate 苦手の残り全体 N問 from hero badge/sub when CTA already shows リベンジ（N問）'
  );
}

// 2. #743: Readonly mode prevents in-memory mutations, removes save-assumed copy, adds top-level result readonly notice, and injects modal readonly banners into open <dialog>
{
  const studySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
  const finishSrc = read('js/eiken/app-eiken-finish.js');
  const appSrc = read('js/app.js');
  const vocabSrc = read('js/vocab/study-vocab.js');

  assert.ok(studySrc.includes('const isRo743 = typeof window !== \'undefined\' && Boolean(window.__EIGO_FLOW_READONLY__);'), '#743: app-eiken-study.js must guard sm/wm mutations under readonly');
  assert.ok(studySrc.includes("skipBtn.textContent = isRo743Post ? 'スキップして次へ' : 'スキップして次へ（苦手に残す）';"), '#743: skip button omits 苦手に残す under readonly');
  assert.ok(finishSrc.includes('p743-result-readonly-notice'), '#743: app-eiken-finish.js must show top-level readonly notice on result screen');
  assert.ok(finishSrc.includes('if (!isRo743 && app.EK && app.EK.kind !== \'mock\')'), '#743: app-eiken-finish.js must guard p116RecordDailyPrintDone under readonly');
  assert.ok(appSrc.includes("if (window.__EIGO_FLOW_READONLY__) return (DATA && DATA.stats && DATA.stats.todayCount) || 0;"), '#743: __eigoFlowRecordTodayQuestion must not mutate todayCount under readonly');
  assert.ok(vocabSrc.includes("? '分からない（正解を見て次へ）' : '分からない（正解を見て次へ・苦手として記録）'"), '#743: falling vocab idkBtn omits 苦手として記録 under readonly');

  // Behavioral test for syncModalReadonlyBanners in debug-tools.js
  const debugSrc = read('js/core/debug-tools.js');
  const created = [];
  const openDialog = {
    firstChild: null,
    children: [],
    querySelector(sel) {
      return this.children.find(c => sel === '.p743-modal-readonly-banner' && c.className === 'p743-modal-readonly-banner') || null;
    },
    insertBefore(node) { this.children.unshift(node); this.firstChild = this.children[0]; },
    appendChild(node) { this.children.push(node); this.firstChild = this.children[0]; }
  };
  const fakeDoc = {
    querySelectorAll(sel) { return sel === 'dialog[open]' ? [openDialog] : []; },
    createElement(tag) {
      const n = { tagName: tag.toUpperCase(), className: '', style: { cssText: '' }, textContent: '' };
      created.push(n);
      return n;
    }
  };
  const sandbox = { window: { __EIGO_FLOW_READONLY__: true, location: { search: '' } }, URLSearchParams, console };
  sandbox.globalThis = sandbox.window;
  vm.runInNewContext(debugSrc, sandbox);
  const added1 = sandbox.window.EigoFlowDebugTools.syncModalReadonlyBanners(fakeDoc);
  const added2 = sandbox.window.EigoFlowDebugTools.syncModalReadonlyBanners(fakeDoc);
  assert.equal(added1, 1, '#743: syncModalReadonlyBanners injects banner into open dialog');
  assert.equal(added2, 0, '#743: syncModalReadonlyBanners is idempotent');
  assert.ok(openDialog.children[0].textContent.includes('確認モード（記録は保存されません）'), '#743: injected modal banner has readonly copy');
}

// 3. #744: Zero tofu-prone glyphs (↺ in JS, 👨‍👩‍👧‍👦 in vocab-banks.js, and runtime sanitizeTofuGlyphs replaces ▸/✕/↺/ZWJ family)
{
  const vocabBanksSrc = read('js/data/vocab-banks.js');
  assert.ok(!vocabBanksSrc.includes('👨‍👩‍👧‍👦'), '#744: vocab-banks.js must not contain ZWJ family emoji 👨‍👩‍👧‍👦');
  for (const rel of ['js/vocab/study-vocab.js', 'js/eiken/app-eiken-run.js', 'js/eiken/writing-coach.js', 'js/fluency/instant-speaking.js', 'js/kumon/app-kumon-run.js', 'js/kumon/kumon-drill-suite.js']) {
    assert.ok(!read(rel).includes('↺'), `#744: ${rel} must not contain tofu-prone ↺ glyph`);
  }

  const unifySrc = read('js/home/numeric-display-unify.js');
  const sb = { window: {}, globalThis: {} };
  sb.globalThis = sb.window;
  vm.runInNewContext(unifySrc, sb);
  const api = sb.window.EigoFlowNumericDisplayUnify;
  assert.equal(api.replaceTofuText('▸ 追加で練習する'), '▼ 追加で練習する');
  assert.equal(api.replaceTofuText('✕ とじる'), '× とじる');
  assert.equal(api.replaceTofuText('↺ やり直す'), 'やり直す');
  assert.equal(api.replaceTofuText('↺'), 'リセット');
  assert.equal(api.replaceTofuText('👨‍👩‍👧‍👦 家族・人'), '👥 家族・人');

  const fakeTree = {
    tagName: 'DIV',
    children: [
      { tagName: 'SUMMARY', textContent: '▸ ほかの級のメニューを開く', children: [] },
      { tagName: 'BUTTON', textContent: '✕ とじる', children: [] },
      { tagName: 'SCRIPT', textContent: '▸ keep script', children: [] }
    ]
  };
  const cnt = api.sanitizeTofuGlyphs(fakeTree);
  assert.equal(cnt, 2, '#744: sanitizeTofuGlyphs replaces glyphs in UI nodes while skipping SCRIPT');
  assert.equal(fakeTree.children[0].textContent, '▼ ほかの級のメニューを開く');
  assert.equal(fakeTree.children[1].textContent, '× とじる');
  assert.equal(fakeTree.children[2].textContent, '▸ keep script');
}

console.log('PASS: phase-414-reopen-home-readonly-tofu-issue742-743-744');
