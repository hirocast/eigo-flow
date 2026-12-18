#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const eikenCoreSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-core.js'), 'utf8');
const dialogsSrc = fs.readFileSync(path.join(root, 'js/home/app-dialogs.js'), 'utf8');
const stylesCss = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const unifySrc = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');
const growthSrc = (fs.readFileSync(path.join(root, 'js/fluency/app-fluency-growth.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/fluency/fluency-weak-box.js'), 'utf8'));
const shunkanSrc = fs.readFileSync(path.join(root, 'js/fluency/app-shunkan.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// 1. #773: Parenthesized units wrapped whole (no orphan opening paren) + history weak/mode cells nowrap
{
  const descSample1 = '掲示・メール・長文 練習15題（30問）';
  const descSample2 = '音声で質問に回答 練習60問（約24分）';
  const re = /([（(][^）)]*[）)]|約?\d+(?:問|題|分|枚|語))/;
  const tok1 = descSample1.split(re).filter(Boolean);
  const tok2 = descSample2.split(re).filter(Boolean);
  assert.ok(tok1.includes('（30問）'), '#773: parenthesized （30問） must stay as a single nowrap token');
  assert.ok(tok2.includes('（約24分）'), '#773: parenthesized （約24分） must stay as a single nowrap token');
  assert.ok(!tok1.some(t => /[（(]$/.test(t)), '#773: no token ends with dangling opening paren');
  assert.ok(!tok2.some(t => /[（(]$/.test(t)), '#773: no token ends with dangling opening paren');
  assert.ok(eikenCoreSrc.includes('([（(][^）)]*[）)]|約?\\d+(?:問|題|分|枚|語))'), '#773: app-eiken-core.js splits whole parenthesized spans');
  assert.ok(dialogsSrc.includes("class: 'p773-hist-status-cell'"), '#773: history status cell applies nowrap class');
  assert.ok(dialogsSrc.includes("el('td', { class: 'p762-hist-mode-cell' }, `英検${it.grade}級・${stLabel}`)"), '#773: history weak/all grade-stage cell applies nowrap class');
  assert.ok(stylesCss.includes('#dlgHistory td.p773-hist-status-cell'), '#773: CSS sets white-space: nowrap on .p773-hist-status-cell');
}

// 2. #774: Home grade-coverage expansion gets inversion explanation (without touching FREEZE app-focus-home.js) + revenge 3 vs 5 rule clarified
{
  const noteNode = { textContent: '※上の「全体の進捗（復習の予測込み）」は単語・復習プリントも含むため、下の本番出題カバー率より低く表示されます。' };
  const fakeDoc = {
    getElementById: () => null,
    querySelector: (sel) => sel === '#viewHome .p196-other-grades-details .p550-pct-diff-note' ? noteNode : null,
    querySelectorAll: () => []
  };
  const sb = { window: {}, globalThis: {}, document: fakeDoc, console };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(unifySrc, sb);
  sb.EigoFlowNumericDisplayUnify.applyNumericDisplayUnify(fakeDoc, () => null, () => null);
  assert.ok(noteNode.textContent.includes('以前ほかの級（3級など）を先に解いた履歴がある'), '#774: Home coverage expansion explains why another grade % can be higher');
  // Idempotent on second run
  const onceLen = noteNode.textContent.length;
  sb.EigoFlowNumericDisplayUnify.applyNumericDisplayUnify(fakeDoc, () => null, () => null);
  assert.equal(noteNode.textContent.length, onceLen, '#774: Home coverage note append is idempotent');

  assert.ok(
    growthSrc.includes('1回最大5問（いま残る本番苦手が${batchCnt}問のため、今回はこの${batchCnt}問で完了・基礎カードの要復習${basicWeakCnt}問は別枠）'),
    '#774: Growth revenge lobby clarifies 3-question batch vs 5-question max and separate basic card review'
  );
}

// 3. #777: Shunkan entry demotes resume CTA to non-primary + explains different grade; G5Talk summary matches contents
{
  assert.ok(
    shunkanSrc.includes("id: 'btnShResumeDraft'") &&
    shunkanSrc.includes("class: 'btn soft'") &&
    shunkanSrc.includes('p777-sh-grade-diff-note'),
    '#777: Shunkan resume button uses soft (non-competing) style and explains grade difference'
  );
  assert.ok(
    html.includes('📂 関連スピーキングメニュー（5種）と基礎英会話タブ（①〜④）を見る'),
    '#777: G5Talk collapsible summary accurately describes its 5 related speaking menus and 4 tabs'
  );
}

console.log('[PASS] phase-427-wrap-home-speaking-issue773-774-777 (#773/#774/#777 verified)');
