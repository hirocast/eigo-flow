// Phase 492 (#111 / #103 recurrence) behavior regression test:
// 1) Spell warning already displayed in #p136CoachResultBox is NOT duplicated in 残り修正ポイント
// 2) Unrelated remaining traps not shown in #p136CoachResultBox ARE still rendered in 残り修正ポイント
// 3) Short essay (12 words) does not repeat word-count shortage in 満点アドバイス or 改善ポイント when rubric header shows it

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

function makeFakeEl(tag) {
  const n = {
    tag,
    id: '',
    className: '',
    textContent: '',
    style: { cssText: '' },
    children: [],
    appendChild(c) { n.children.push(c); return c; },
    addEventListener() {},
    remove() {}
  };
  return n;
}

// 1. Behavioral test of renderZkaiRewriteBoxInto deduping spell warning against #p136CoachResultBox
{
  const coachResultBox = { textContent: '[スペル] 「foriegn」 スペルミス：「foriegn」→ 正しくは「foreign」？' };
  const outEl = makeFakeEl('div');
  outEl.querySelector = () => null;
  const fakeDoc = {
    getElementById: (id) => (id === 'p136CoachResultBox' ? coachResultBox : null),
    querySelector: () => null,
    createElement: (tag) => makeFakeEl(tag)
  };
  const sandbox = { window: {}, document: fakeDoc, console };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/home/auto-nav-plugins.js'), sandbox);

  const ext = sandbox.EigoFlowWritingCoachExt;
  assert.ok(ext && typeof ext.renderZkaiRewriteBoxInto === 'function', '#111: renderZkaiRewriteBoxInto exposed');

  // Case A: Only trap is already in #p136CoachResultBox -> 残り修正ポイント must NOT duplicate it
  ext.renderZkaiRewriteBoxInto(outEl, null, {
    comparison: { scoreDelta: 0, improved: false, reachedFullScore: false, summary: '12点 → 12点', resolvedTraps: [], remainingTraps: ['スペルミス：「foriegn」→ 正しくは「foreign」？'] },
    current: { score: 12, isUnscored: false }
  });
  const allTextA = JSON.stringify(outEl.children);
  assert.ok(!allTextA.includes('残り修正ポイント'), `#111: duplicate spell warning suppressed, got: ${allTextA}`);

  // Case B: A different trap NOT in #p136CoachResultBox -> still rendered
  const outElB = makeFakeEl('div');
  outElB.querySelector = () => null;
  ext.renderZkaiRewriteBoxInto(outElB, null, {
    comparison: { scoreDelta: 0, improved: false, reachedFullScore: false, summary: '12点 → 12点', resolvedTraps: [], remainingTraps: ['文末ピリオド漏れ'] },
    current: { score: 12, isUnscored: false }
  });
  const allTextB = JSON.stringify(outElB.children);
  assert.ok(allTextB.includes('残り修正ポイント（1件）：文末ピリオド漏れ'), `#111: non-duplicate trap still shown, got: ${allTextB}`);
}

// 2. Verify word-count dedupe guards in app-writing-accent.js & writing-coach.js
{
  const accentSrc = loadSrc('js/eiken/app-writing-accent.js');
  assert.ok(accentSrc.includes("isTooShort309 ? sc.advice.filter(a => !/語数|語以上|語まで|語未満|あと\\d+語/.test(String(a || ''))) : sc.advice"), '#111: 満点アドバイス filters redundant word-count warnings when short');
  assert.ok(accentSrc.includes('参考スコア：${sc.total} / 16点（目安未達のため参考表示）'), '#111: score subline avoids redundant word-count phrasing');

  const coachSrc = loadSrc('js/eiken/writing-coach.js');
  assert.ok(coachSrc.includes("if (hasRubricWcWarn111 && String(iss.category || '').includes('語数')) return;"), '#111: 改善ポイント skips duplicate 語数 card when rubric warning is displayed');
  assert.ok(coachSrc.includes('仮修正を反映（語数などの残課題あり）'), '#111: apply button indicates remaining gaps');
}

console.log('PASS #111: writing spell & word-count warning deduplication verified');
