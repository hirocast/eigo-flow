#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 155 Bridge Expansion, In-Session Revenge Retry,
// Live data-model-en Audio Replay Wiring & CI Bank Integrity Guard Tests
// Verifies:
// 1. WRITING_BRIDGE_ITEMS >= 16 (8 Email incl. 2024 Reverse-Question + 8 Opinion)
//    & INTERVIEW_BRIDGE_ITEMS >= 14 (4 Passage Q1 + 5 Picture Q2/Q3 + 5 Personal Q4/Q5)
// 2. pickInterviewBridgeSet supports 'passage' filter & balanced 3-category 'all' mix
// 3. Live DOM renders [data-model-en] on both bridge modals for Phase 154 replay observer
// 4. In-session missed/skipped revenge retry + overcoming celebration growth line
// 5. Upgraded scripts/audit-guard.mjs catches duplicate IDs ([BANK-INTEGRITY]),
//    tracks 8/8 live hooks, and passes with 0 errors / 0 warnings on live repo
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import {
  checkBankDataIntegrity,
  formatMarkdownSummary,
  runAuditGuard,
} from '../audit-guard.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');
const suiteSrc = fs.readFileSync(path.join(repoRoot, 'js', 'fluency/study-suite.js'), 'utf8');
const bridgeSrc = fs.readFileSync(path.join(repoRoot, 'js', 'core/study-bridge.js'), 'utf8');
const instantSrc = fs.readFileSync(path.join(repoRoot, 'js', 'fluency/instant-speaking.js'), 'utf8');

function createMockDom() {
  const byId = new Map();
  function makeNode(tag, attrs, ...children) {
    const node = {
      tag: String(tag || '').toLowerCase(),
      tagName: String(tag || '').toUpperCase(),
      id: (attrs && attrs.id) || '',
      className: (attrs && attrs.class) || '',
      attrs: attrs || {},
      dataset: {},
      children: [],
      parentNode: null,
      listeners: {},
      style: {},
      value: '',
      textContent: '',
      open: false,
      showModal() { this.open = true; },
      close() { this.open = false; },
      addEventListener(ev, fn) {
        (this.listeners[ev] ||= []).push(fn);
      },
      dispatch(ev) {
        (this.listeners[ev] || []).forEach((fn) => fn({ target: this }));
      },
      click() {
        if (typeof this.onclick === 'function') this.onclick();
        (this.listeners.click || []).forEach((fn) => fn({ target: this }));
      },
      appendChild(ch) {
        if (ch == null || ch === false) return ch;
        ch.parentNode = this;
        this.children.push(ch);
        return ch;
      },
      set innerHTML(_v) { this.children = []; this.textContent = ''; },
      querySelectorAll(sel) {
        const s = sel.trim();
        const out = [];
        const walk = (n) => {
          for (const c of (n.children || [])) {
            let hit = false;
            if (s.startsWith('#')) hit = c.id === s.slice(1);
            else if (s.startsWith('.')) hit = String(c.className || '').split(/\s+/).includes(s.slice(1));
            else if (s === '[data-model-en]') hit = Boolean(c.dataset && c.dataset.modelEn);
            else hit = c.tag === s.toLowerCase();
            if (hit) out.push(c);
            walk(c);
          }
        };
        walk(this);
        return out;
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    };
    if (attrs && attrs['data-model-en']) node.dataset.modelEn = attrs['data-model-en'];
    if (attrs && attrs.id) byId.set(attrs.id, node);
    if (attrs && typeof attrs.onclick === 'function') node.onclick = attrs.onclick;
    for (const c of children) {
      if (c == null || c === false) continue;
      if (typeof c === 'string') node.textContent += c;
      else {
        c.parentNode = node;
        node.children.push(c);
      }
    }
    return node;
  }
  function findAll(root, pred, out = []) {
    if (!root || typeof root !== 'object') return out;
    if (pred(root)) out.push(root);
    for (const c of (root.children || [])) findAll(c, pred, out);
    return out;
  }
  const body = makeNode('body', {});
  return {
    el: makeNode,
    $: (id) => byId.get(id) || null,
    document: {
      readyState: 'complete',
      body,
      createElement: (t) => makeNode(t, {}),
      getElementById: (id) => byId.get(id) || null,
      querySelectorAll: (sel) => body.querySelectorAll(sel)
    },
    findAll
  };
}

function loadEnv() {
  const dom = createMockDom();
  const store = new Map();
  const spoken = [];
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    document: dom.document,
    EigoFlowSoundAllowed: () => true,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); }
    },
    speechSynthesis: { cancel() {}, speak(u) { spoken.push(u.text); } },
    SpeechSynthesisUtterance: function (t) { this.text = t; }
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(suiteSrc, sb, { filename: 'js/fluency/study-suite.js' });
  vm.runInNewContext(bridgeSrc, sb, { filename: 'js/core/study-bridge.js' });
  vm.runInNewContext(instantSrc, sb, { filename: 'js/fluency/instant-speaking.js' });
  return { sb, dom, spoken };
}

// 1. Bank counts, 2024 Email reverse-question & Interview Q1 passage coverage
{
  const { sb } = loadEnv();
  const s = sb.EigoFlowStudySuite;
  assert.ok(s.WRITING_BRIDGE_ITEMS.length >= 16, `Expected >= 16 writing bridge templates (got ${s.WRITING_BRIDGE_ITEMS.length})`);
  assert.ok(s.INTERVIEW_BRIDGE_ITEMS.length >= 14, `Expected >= 14 interview bridge templates (got ${s.INTERVIEW_BRIDGE_ITEMS.length})`);

  const emails = s.WRITING_BRIDGE_ITEMS.filter((x) => x.type === 'email');
  const opinions = s.WRITING_BRIDGE_ITEMS.filter((x) => x.type === 'opinion');
  assert.ok(emails.length >= 8, `Expected >= 8 email templates (got ${emails.length})`);
  assert.ok(opinions.length >= 8, `Expected >= 8 opinion templates (got ${opinions.length})`);
  assert.ok(emails.some((x) => x.title.includes('逆質問')), 'Email templates must include 2024 reverse-question pattern');

  const passages = s.INTERVIEW_BRIDGE_ITEMS.filter((x) => x.type === 'passage');
  const pictures = s.INTERVIEW_BRIDGE_ITEMS.filter((x) => x.type === 'picture');
  const personals = s.INTERVIEW_BRIDGE_ITEMS.filter((x) => x.type === 'personal');
  assert.ok(passages.length >= 4, `Expected >= 4 interview Q1 passage templates (got ${passages.length})`);
  assert.ok(pictures.length >= 5);
  assert.ok(personals.length >= 5);

  for (const item of [...s.WRITING_BRIDGE_ITEMS, ...s.INTERVIEW_BRIDGE_ITEMS]) {
    const blanks = s.parseWritingBridgeTemplate(item.template).filter((seg) => seg.type === 'blank');
    assert.ok(blanks.length >= 2, `${item.id} must have >= 2 blanks`);
  }

  // 2. pickInterviewBridgeSet 'passage' filter & 3-category 'all' mix
  const onlyPass = s.pickInterviewBridgeSet('passage', 4);
  assert.equal(onlyPass.length, 4);
  assert.ok(onlyPass.every((x) => x.type === 'passage'));

  const mixed = s.pickInterviewBridgeSet('all', 4);
  assert.equal(mixed.length, 4);
  assert.ok(mixed.some((x) => x.type === 'passage'), 'Mixed interview set must include Q1 passage');
  assert.ok(mixed.some((x) => x.type === 'picture'), 'Mixed interview set must include Q2/Q3 picture');
  assert.ok(mixed.some((x) => x.type === 'personal'), 'Mixed interview set must include Q4/Q5 personal');
}

// 3. Live DOM [data-model-en] wiring + In-session revenge retry + overcoming growth line
{
  const { sb, dom, spoken } = loadEnv();
  const s = sb.EigoFlowStudySuite;
  const ctx = {
    el: dom.el,
    $: dom.$,
    sfx: { tap() {}, ok() {} },
    toast() {},
    soundAllowed: () => true,
    speakNow: (txt) => { spoken.push(txt); },
    saveData() {},
    p104RecordFsrs() {},
    actions: { writingAuto: () => {} }
  };

  s.openWritingBridgeModal(ctx, 'email');
  const dlg = dom.$('p133WritingBridgeDlg');
  assert.ok(dlg && dlg.open);

  // Verify [data-model-en] is present and Phase 154 replay hook injects button
  const modelEl = dlg.querySelector('[data-model-en]');
  assert.ok(modelEl && modelEl.dataset.modelEn.length > 10, 'Writing bridge modal must expose data-model-en');
  const injected = sb.EigoFlowPhase148.enhanceBridgeAudioReplay(false);
  assert.equal(injected, 1, 'Phase 154 enhanceBridgeAudioReplay must inject replay button on live writing bridge modal');

  // Skip item 1 after revealing answer, answer items 2-4 correctly
  for (let step = 0; step < 4; step++) {
    if (step === 0) {
      const revealBtn = dom.findAll(dlg, (n) => n.tag === 'button' && n.textContent.includes('答え'))[0];
      assert.ok(revealBtn, 'Reveal button must exist');
      revealBtn.click();
      const skipBtn = dom.findAll(dlg, (n) => n.tag === 'button' && n.textContent === '次へ →')[0];
      assert.ok(skipBtn, 'Skip button must appear after reveal');
      skipBtn.click();
    } else {
      const inputs = dom.findAll(dlg, (n) => n.tag === 'input');
      const titleDiv = dom.findAll(dlg, (n) => n.tag === 'div' && s.WRITING_BRIDGE_ITEMS.some((it) => it.title === n.textContent))[0];
      const item = s.WRITING_BRIDGE_ITEMS.find((it) => it.title === titleDiv.textContent);
      const blanks = s.parseWritingBridgeTemplate(item.template).filter((seg) => seg.type === 'blank');
      inputs.forEach((inp, i) => { inp.value = blanks[i].answer; inp.dispatch('input'); });
      const nextBtn = dom.findAll(dlg, (n) => n.tag === 'button' && (n.textContent.includes('次の型へ') || n.textContent.includes('結果を見る')))[0];
      nextBtn.click();
    }
  }

  // Completion screen must offer 1-tap revenge retry for the 1 skipped item
  const revengeBtn = dom.findAll(dlg, (n) => n.tag === 'button' && n.attrs['data-primary-cta'] === 'writing-bridge-revenge')[0];
  assert.ok(revengeBtn && revengeBtn.textContent.includes('1型だけリベンジ'), 'Completion screen must offer revenge retry for skipped item');
  revengeBtn.click();

  // Complete the 1 revenge item cleanly
  const rInputs = dom.findAll(dlg, (n) => n.tag === 'input');
  const rTitle = dom.findAll(dlg, (n) => n.tag === 'div' && s.WRITING_BRIDGE_ITEMS.some((it) => it.title === n.textContent))[0];
  const rItem = s.WRITING_BRIDGE_ITEMS.find((it) => it.title === rTitle.textContent);
  const rBlanks = s.parseWritingBridgeTemplate(rItem.template).filter((seg) => seg.type === 'blank');
  rInputs.forEach((inp, i) => { inp.value = rBlanks[i].answer; inp.dispatch('input'); });
  const finishBtn = dom.findAll(dlg, (n) => n.tag === 'button' && n.textContent.includes('結果を見る'))[0];
  finishBtn.click();

  const growthEl = dlg.querySelector('.p148-growth-line');
  assert.ok(growthEl && growthEl.textContent.includes('リベンジ1型克服'), `Expected revenge overcoming celebration, got: ${growthEl && growthEl.textContent}`);
}

// 4. Upgraded CI Bank Data Integrity Guard (synthetic duplicate check + live repo pass)
{
  const dupRes = checkBankDataIntegrity([
    { name: 'instant-speaking.js', content: "{ id: 'sp3_01' }, { id: 'sp3_01' }" },
    { name: 'study-bridge.js', content: "{ id: 'wb_email_1', template: 'No blanks here' }, { id: 'wb_email_1', template: '{{Ok}}' }" },
  ]);
  assert.ok(dupRes.errors.length >= 3, `Expected duplicate ID & missing blank errors, got ${dupRes.errors.length}`);
  assert.ok(dupRes.errors.some((e) => e.includes('[BANK-INTEGRITY]') && e.includes('sp3_01')));
  assert.ok(dupRes.errors.some((e) => e.includes('[BANK-INTEGRITY]') && e.includes('wb_email_1')));

  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Live audit guard must pass: ${report.errors.join('; ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 warnings: ${report.warnings.join('; ')}`);
  assert.equal(report.summary.runtimeHooksWired, 8, 'All 8 tracked runtime hooks must be live-wired');
  assert.ok(report.summary.bridgeCounts.writingTotal >= 16, `Expected >= 16 writing templates (got ${report.summary.bridgeCounts.writingTotal})`);
  assert.ok(report.summary.bridgeCounts.interviewTotal >= 14, `Expected >= 14 interview templates (got ${report.summary.bridgeCounts.interviewTotal})`);
  assert.equal(report.summary.duplicateBankIds.length, 0);

  const md = formatMarkdownSummary(report);
  assert.ok(md.includes('Bridge Templates (G3 Writing / Interview)'));
  assert.ok(md.includes('Bank Data Integrity'));
  assert.ok(md.includes('PASS (0 duplicate IDs)'));
}

console.log('PASS phase-155-bridge-expansion-revenge-and-ci-bank-guard.mjs');
