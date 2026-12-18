// Phase 408 (#720, #721, #722) behavior regression test:
// - #720: readonly=1 freezes in-memory dailyPrintHistory & vocab mastery/weak counters and shows non-saving notices
// - #721: #p700HomeStudyPolicy mounts above .p85-hero-card; Home deduplicates equal revenge counts, print-stack header, extra summary, and vocab touch pill
// - #722: Pronunciation diagnosis shows upfront recording+playback guidance and front playback button before mic press

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. #720: readonly=1 never mutates in-memory vocab/print counters and shows readonly notices
{
  const sandbox = { window: {}, console };
  sandbox.window = sandbox;
  sandbox.__EIGO_FLOW_READONLY__ = true;
  vm.runInNewContext(loadSrc('js/vocab/vocab-revenge-stages.js'), sandbox);
  const vr = sandbox.EigoFlowVocabRevenge;
  const ks = { vocabWeak: {}, vocabStages: {}, dailyPrintHistory: { '2026-12-18': 12 } };
  assert.equal(vr.recordVocabHit(ks, { en: 'apple', ja: 'りんご', grade: '5' }, { level: 1 }), null, '#720: recordVocabHit must be no-op in readonly');
  assert.equal(vr.recordVocabMiss(ks, { en: 'apple', ja: 'りんご', grade: '5' }, { level: 1 }), null, '#720: recordVocabMiss must be no-op in readonly');
  assert.equal(Object.keys(ks.vocabStages).length, 0, '#720: vocabStages untouched in readonly');
  assert.equal(Object.keys(ks.vocabWeak).length, 0, '#720: vocabWeak untouched in readonly');

  sandbox.__EIGO_FLOW_READONLY__ = false;
  vr.recordVocabHit(ks, { en: 'apple', ja: 'りんご', grade: '5' }, { level: 1 });
  assert.equal(Object.keys(ks.vocabStages).length, 1, '#720: recordVocabHit works normally when readonly=false');

  // study-order __eigoFlowRecordDailyPrintDone guard
  const soBox = { window: {}, console };
  soBox.window = soBox;
  soBox.__EIGO_FLOW_READONLY__ = true;
  vm.runInNewContext(loadSrc('js/vocab/study-order.js'), soBox);
  const ksPrint = { dailyPrintHistory: {} };
  const today = new Date();
  const tKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  ksPrint.dailyPrintHistory[tKey] = 12;
  soBox.EigoFlowStudyOrder.selectSlotPlan({
    tg: '5', todayPrintDone: 12, getKmState: () => ksPrint, saveData: () => {}
  }, {});
  assert.equal(soBox.__eigoFlowRecordDailyPrintDone(), null, '#720: __eigoFlowRecordDailyPrintDone no-op in readonly');
  assert.equal(ksPrint.dailyPrintHistory[tKey], 12, '#720: dailyPrintHistory frozen at 12 in readonly');

  soBox.__EIGO_FLOW_READONLY__ = false;
  assert.equal(soBox.__eigoFlowRecordDailyPrintDone(), 13, '#720: increments to 13 when readonly=false');

  // Verify readonly guards & UI messaging in callers
  assert.ok(loadSrc('js/app.js').includes('isSchoolModeActive() || window.__EIGO_FLOW_READONLY__'), '#720: app.js recordStudyActivity guarded');
  assert.ok(loadSrc('js/kumon/app-kumon-core.js').includes('if (window.__EIGO_FLOW_READONLY__) return p116GetDailyPrintStats(t);'), '#720: p116RecordDailyPrintDone guarded');
  assert.ok(loadSrc('js/eiken/app-eiken-core.js').includes('確認モードのため今日の枚数は記録されません'), '#720: sheet print summary shows readonly notice');
  assert.ok(loadSrc('js/vocab/study-vocab.js').includes('確認モードのため今日の枚数・記憶は記録されません'), '#720: vocab result sync note shows readonly notice');
  assert.ok(loadSrc('js/vocab/app-kotoba-flow.js').includes('確認モード ${KF.solvedCnt} / ${KF.totalOrig} 語（記録は保存されません）'), '#720: kotoba flow shows readonly label instead of 習得');
  console.log('PASS #720: readonly in-memory freeze & UI messaging verified');
}

// 2. #721: Learning policy mounts above .p85-hero-card & Home numeric duplicates are deduplicated
{
  const cardsSrc = loadSrc('js/home/app-focus-home-cards.js');
  assert.ok(cardsSrc.includes('host.insertBefore(pEl, heroCardEl)'), '#721: #p700HomeStudyPolicy inserted before .p85-hero-card for initial above-the-fold view');

  function makeNode(tag, text, opts = {}) {
    return {
      tagName: tag.toUpperCase(),
      id: opts.id || '',
      className: opts.className || '',
      textContent: text || '',
      style: { display: '' },
      hidden: false,
      open: opts.open !== undefined ? opts.open : false,
      children: [],
      parentNode: null,
      appendChild(ch) {
        ch.parentNode = this;
        this.children.push(ch);
        return ch;
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const out = [];
        const parts = sel.split(',').map((s) => s.trim());
        const walk = (n) => {
          for (const ch of n.children) {
            if (parts.some((p) => (p.startsWith('.') ? ch.className.split(/\s+/).includes(p.slice(1)) : (p.startsWith('#') ? ch.id === p.slice(1) : ch.tagName.toLowerCase() === p.toLowerCase())))) {
              out.push(ch);
            }
            walk(ch);
          }
        };
        walk(this);
        return out;
      }
    };
  }

  const sandbox = { window: {} };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/home/numeric-display-unify.js'), sandbox);
  const unify = sandbox.EigoFlowNumericDisplayUnify;

  const root = makeNode('div', '', { id: 'viewHome' });
  const revSame = makeNode('span', '🔥 5級 今日のリベンジ 3問（苦手の残り全体 3問）');
  const revDiff = makeNode('span', '🔥 3級 今日のリベンジ 5問（苦手の残り全体 12問）');
  const stackHdr = makeNode('div', '💮 今日 12枚完了！（目標 3枚＋追加 9枚・次は 13枚目）');
  const extraSum = makeNode('summary', '▸ 追加で練習する（任意・13枚目）');
  const fastBtn = makeNode('button', '⚡ 高速単語（0/100語）', { id: 'btnHomeVocabSprint' });
  const touchPill = makeNode('span', '⚡ 単語接触 0/100語', { id: 'p360VocabTouchPill' });
  [revSame, revDiff, stackHdr, extraSum, fastBtn, touchPill].forEach((n) => root.appendChild(n));

  const fakeDoc = {
    getElementById: (id) => ({ viewHome: root, p360VocabTouchPill: touchPill }[id] || null),
    querySelector: () => null,
    querySelectorAll: () => []
  };
  unify.dedupeHomeProgressAndGoal(fakeDoc, null);

  assert.equal(revSame.textContent, '🔥 5級 今日のリベンジ 3問', '#721: identical revenge count deduplicated');
  assert.equal(revDiff.textContent, '🔥 3級 今日のリベンジ 5問（苦手の残り全体 12問）', '#721: distinct revenge vs total count preserved');
  assert.equal(stackHdr.textContent, '💮 今日 12枚完了！（次は 13枚目）', '#721: print-stack header omits duplicate 目標+追加');
  assert.equal(extraSum.textContent, '▸ 追加で練習する（任意）', '#721: extra summary omits duplicate 次は13枚目');
  assert.equal(touchPill.style.display, 'none', '#721: duplicate 0/100語 touch pill hidden when button already shows it');
  console.log('PASS #721: Home policy placement & numeric deduplication verified');
}

// 3. #722: Pronunciation diagnosis shows upfront recording + playback comparison guidance & front button
{
  const auxSrc = loadSrc('js/eiken/app-eiken-aux.js');
  assert.ok(auxSrc.includes("id: 'p722PronPlaybackGuide'"), '#722: upfront playback guide element present');
  assert.ok(auxSrc.includes('自動録音され、診断後に自分の声を再生して聞き比べられます（任意）'), '#722: initial guidance explains recording and playback comparison before mic press');
  assert.ok(auxSrc.includes('const playMyBtn = (autoAudioUrl || hasRec) ? el('), '#722: playback button rendered upfront even before autoAudioUrl exists');
  assert.ok(auxSrc.includes('🔊 録音を再生（診断後に聞き比べ可）'), '#722: pre-recording playback button label visible on main row');
  console.log('PASS #722: Pronunciation diagnosis upfront playback guidance & front button verified');
}
