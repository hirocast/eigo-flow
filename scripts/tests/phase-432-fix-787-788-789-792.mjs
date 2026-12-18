#!/usr/bin/env node
// Phase 432 behavioral regression tests for Issues #787, #788, #789, #792
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const finishSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');
const typingUiSrc = fs.readFileSync(path.join(root, 'js/core/app-typing-ui.js'), 'utf8');
const unifySrc = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');
const studySrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-study.js'), 'utf8');
const runSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');

function makeFakeEl(tag = 'div') {
  const node = {
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    hidden: false,
    style: { cssText: '' },
    children: [],
    parentNode: null,
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 ? (this.parentNode.children[idx + 1] || null) : null;
    },
    appendChild(child) {
      if (!child) return child;
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    insertBefore(child, ref) {
      if (!child) return child;
      child.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, child);
      else this.children.push(child);
      return child;
    },
    querySelector(sel) {
      const cls = sel.startsWith('.') ? sel.slice(1) : null;
      for (const c of this.children) {
        if (cls && c.className === cls) return c;
        if (typeof c.querySelector === 'function') {
          const hit = c.querySelector(sel);
          if (hit) return hit;
        }
      }
      return null;
    }
  };
  return node;
}

// 1. #787: Readonly result detail suppresses duplicate dark notice and bottom toast when top banner #p478ReadonlyBanner is visible
{
  assert.ok(
    finishSrc.includes("const hasTopRoBanner787 = typeof document !== 'undefined' && typeof document.getElementById === 'function' && !!document.getElementById('p478ReadonlyBanner');"),
    '#787: app-eiken-finish.js checks #p478ReadonlyBanner before appending .p743-result-readonly-notice'
  );
  assert.ok(
    finishSrc.includes('if (isRo743 && !hasTopRoBanner787)'),
    '#787: .p743-result-readonly-notice is skipped when top readonly banner is already mounted'
  );

  // Behavioral test of toast() in app-typing-ui.js
  const toastEl = { hidden: true, textContent: '' };
  const srLive = { textContent: '' };
  let hasTopBanner = true;
  const fakeDoc = {
    getElementById(id) {
      if (id === 'p478ReadonlyBanner') return hasTopBanner ? { id } : null;
      return null;
    }
  };
  const sb = {
    window: null,
    document: fakeDoc,
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };
  sb.window = sb;
  sb.__EIGO_FLOW_READONLY__ = true;
  vm.runInNewContext(typingUiSrc, sb);
  const ui = sb.EigoFlowTypingUi.create({
    $: (id) => (id === 'toast' ? toastEl : (id === 'srLive' ? srLive : null))
  });

  // Save toast suppressed in readonly when top banner exists
  ui.toast('苦手ノートに保存しました');
  assert.equal(toastEl.hidden, true, '#787: redundant bottom readonly-save toast must stay hidden when top banner is visible');

  // Non-save toast (e.g. copy link) still works in readonly
  ui.toast('確認用リンク（readonly=1）をコピーしました');
  assert.equal(toastEl.hidden, false, '#787: copy toast still displays in readonly mode');
  assert.equal(toastEl.textContent, '確認用リンク（readonly=1）をコピーしました');

  // Normal mode save toast still displays unchanged
  toastEl.hidden = true;
  sb.__EIGO_FLOW_READONLY__ = false;
  ui.toast('苦手ノートに保存しました');
  assert.equal(toastEl.hidden, false, '#787: normal mode save toast still displays');
  assert.equal(toastEl.textContent, '苦手ノートに保存しました');
}

// 2. #788: Home grade-coverage denominator note + revenge "1回最大5問ずつ" note near primary CTA (idempotent)
{
  const detEl = makeFakeEl('details');
  detEl.className = 'p196-other-grades-details';
  const noteNode = makeFakeEl('div');
  noteNode.className = 'p550-pct-diff-note';
  noteNode.textContent = '※上の「全体の進捗（復習の予測込み）」は単語・復習プリントも含むため、下の本番出題カバー率より低く表示されます。';
  detEl.appendChild(noteNode);

  const ctaWrap = makeFakeEl('div');
  const revCta = makeFakeEl('button');
  revCta.className = 'p85-main-cta';
  revCta.textContent = '▶ おすすめ1枚（苦手リベンジ・3問）';
  ctaWrap.appendChild(revCta);

  const fakeDoc = {
    getElementById: () => null,
    createElement: (tag) => makeFakeEl(tag),
    querySelector: (sel) => (sel === '#viewHome .p196-other-grades-details .p550-pct-diff-note' ? noteNode : null),
    querySelectorAll: (sel) => {
      if (sel === '#viewHome .p196-other-grades-details') return [detEl];
      if (sel === '#viewHome .p85-main-cta') return [revCta];
      return [];
    }
  };
  const sb = { window: null, globalThis: null, document: fakeDoc, console };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(unifySrc, sb);
  sb.EigoFlowNumericDisplayUnify.applyNumericDisplayUnify(fakeDoc, () => null, () => null);

  const covNote = detEl.querySelector('.p788-grade-coverage-note');
  assert.ok(covNote, '#788: .p788-grade-coverage-note must be appended inside .p196-other-grades-details');
  assert.ok(covNote.textContent.includes('母数') && covNote.textContent.includes('直接比べられません'), '#788: coverage note explains per-grade denominator comparison rule');

  const capNote = ctaWrap.querySelector('.p788-revenge-cap-note');
  assert.ok(capNote, '#788: .p788-revenge-cap-note must be inserted near primary revenge CTA');
  assert.ok(capNote.textContent.includes('1回最大5問ずつ'), '#788: revenge cap note states 1回最大5問ずつ');

  // Idempotent on second call
  const detChildCount = detEl.children.length;
  const ctaChildCount = ctaWrap.children.length;
  sb.EigoFlowNumericDisplayUnify.applyNumericDisplayUnify(fakeDoc, () => null, () => null);
  assert.equal(detEl.children.length, detChildCount, '#788: grade coverage note injection is idempotent');
  assert.equal(ctaWrap.children.length, ctaChildCount, '#788: revenge cap note injection is idempotent');
}

// 3. #789 + #792: "分からない" displays as （分からない） & is classified as idk (not wrong); order items never show 「リスニング・選択問題」
{
  const sb = { window: null, console };
  sb.window = sb;
  vm.runInNewContext(studySrc, sb);

  const idkEntry = sb.EigoFlowEikenStudy.buildEikenMistakeLogEntry(
    { id: 'el5_15', _part: 'listening', script: 'A: Where is the station?', opts: ['A', 'B'], ans: 1, exp: '道案内' },
    '5',
    '（分からない）'
  );
  assert.equal(idkEntry.userAns, '（分からない）', '#789: mistake log preserves （分からない）');
  assert.equal(idkEntry.analysis.kind, 'idk', '#789: mistake log classifies 分からない as idk, not major wrong answer');

  const wrongEntry = sb.EigoFlowEikenStudy.buildEikenMistakeLogEntry(
    { id: 'el5_15', _part: 'listening', script: 'A: Where is the station?', opts: ['A', 'B'], ans: 1, exp: '道案内' },
    '5',
    'A'
  );
  assert.equal(wrongEntry.analysis.kind, 'major', '#789: regular wrong answer remains classified as major');

  // Behavioral test of p310BuildResultMissReviewSection via create()
  const elFn = (tag, attrs, ...kids) => {
    const n = { tag, attrs: attrs || {}, children: kids.flat().filter(Boolean) };
    n.text = () => n.children.map(c => (typeof c === 'string' ? c : (c && typeof c.text === 'function' ? c.text() : ''))).join('');
    return n;
  };
  sb.EigoFlowEikenStudy.create({
    el: elFn,
    soundAllowed: () => false,
    speakNow: () => {},
    ekGrade: '5'
  });
  const box = sb._p310BuildMissReview({
    kind: 'weak',
    grade: '5',
    ok: 1,
    idkCount: 1,
    _p97BaseTotal: 3,
    _p310MissDetails: [
      { id: 'el5_15', part: 'listening', prompt: 'A: Where is the station?', chosen: '2', isIdk: true, correct: 'Go straight.', exp: '道案内' },
      { id: 'eo5_8', part: 'order', prompt: '', chosen: 'is Which your bicycle?', isIdk: false, correct: 'Which is your bicycle?', exp: 'Which + is' }
    ]
  });
  const renderedText = box.text();
  assert.ok(renderedText.includes('自分の答え：（分からない）'), '#789: isIdk item always displays （分からない） even if raw chosen held a fallback number');
  assert.ok(!renderedText.includes('自分の答え：2'), '#789: fallback option number must never leak for 分からない');
  assert.ok(!renderedText.includes('リスニング・選択問題'), '#792: order item must never fall back to 「リスニング・選択問題」');
  assert.ok(renderedText.includes('語順整序'), '#792: order item without prompt falls back to 「語順整序」');
  assert.ok(runSrc.includes('p789-order-idk-btn'), '#789: order format also provides 分からない button');
}

console.log('[PASS] phase-432-fix-787-788-789-792 (#787/#788/#789/#792 verified)');
