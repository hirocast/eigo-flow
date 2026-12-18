#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 168 Interview Bridge 20-Template Expansion &
// 5-Question Full Exam Rehearsal (Q1->Q5) CI Regression Guard
// Verifies:
// 1. INTERVIEW_BRIDGE_ITEMS >= 20 (Passage Q1 >= 6, Picture Q2/Q3 >= 7, Personal Q4/Q5 >= 7)
// 2. Zero duplicate IDs & >= 2 {{blank}} placeholders per template
// 3. pickInterviewBridgeSet('rehearsal', 5) returns exact Q1->Q2->Q3->Q4->Q5 order
//    [passage, picture, picture, personal, personal] with unique items
// 4. Live modal 5-question rehearsal flow works in both voice and silent modes,
//    exposes [data-model-en], renders growth 1-line, and hides internal FSRS jargon
// 5. js/core/study-bridge.js stays < 80 KB and live runAuditGuard() passes with 0 errors/0 warnings
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { runAuditGuard } from '../audit-guard.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');
const suiteSrc = fs.readFileSync(path.join(repoRoot, 'js', 'fluency/study-suite.js'), 'utf8');
const bridgePath = path.join(repoRoot, 'js', 'core/study-bridge.js');
const bridgeSrc = fs.readFileSync(bridgePath, 'utf8');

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
  function collectText(root) {
    if (!root || typeof root !== 'object') return '';
    let txt = root.textContent || '';
    for (const c of (root.children || [])) txt += ' ' + collectText(c);
    return txt;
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
    findAll,
    collectText
  };
}

function loadEnv() {
  const dom = createMockDom();
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    document: dom.document
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(suiteSrc, sb, { filename: 'js/fluency/study-suite.js' });
  vm.runInNewContext(bridgeSrc, sb, { filename: 'js/core/study-bridge.js' });
  return { sb, dom };
}

// 1. Bank size & 6/7/7 distribution guard
{
  const { sb } = loadEnv();
  const s = sb.EigoFlowStudySuite;
  assert.ok(s.INTERVIEW_BRIDGE_ITEMS.length >= 20, `Expected >= 20 interview templates (got ${s.INTERVIEW_BRIDGE_ITEMS.length})`);

  const passages = s.INTERVIEW_BRIDGE_ITEMS.filter((x) => x.type === 'passage');
  const pictures = s.INTERVIEW_BRIDGE_ITEMS.filter((x) => x.type === 'picture');
  const personals = s.INTERVIEW_BRIDGE_ITEMS.filter((x) => x.type === 'personal');
  assert.ok(passages.length >= 6, `Expected >= 6 passage Q1 templates (got ${passages.length})`);
  assert.ok(pictures.length >= 7, `Expected >= 7 picture Q2/Q3 templates (got ${pictures.length})`);
  assert.ok(personals.length >= 7, `Expected >= 7 personal Q4/Q5 templates (got ${personals.length})`);

  const seenIds = new Set();
  for (const item of s.INTERVIEW_BRIDGE_ITEMS) {
    assert.ok(!seenIds.has(item.id), `Duplicate interview template ID: ${item.id}`);
    seenIds.add(item.id);
    const blanks = s.parseWritingBridgeTemplate(item.template).filter((seg) => seg.type === 'blank');
    assert.ok(blanks.length >= 2, `${item.id} must have >= 2 blanks`);
  }

  // 2. Exact Q1->Q2->Q3->Q4->Q5 rehearsal ordering
  for (let trial = 0; trial < 5; trial++) {
    const seq = s.pickInterviewBridgeSet('rehearsal');
    assert.equal(seq.length, 5, 'Rehearsal mode must default to 5 questions');
    assert.deepEqual(
      [...seq.map((x) => x.type)], // spread: vm-realm array -> local array for deepStrictEqual
      ['passage', 'picture', 'picture', 'personal', 'personal'],
      'Rehearsal mode must follow exact Eiken G3 Q1-Q5 order'
    );
    assert.equal(new Set(seq.map((x) => x.id)).size, 5, 'Rehearsal questions must all be distinct');
  }
}

// 3. Full 5-question modal rehearsal in both voice & silent modes + UI purity
for (const voiceOn of [true, false]) {
  const { sb, dom } = loadEnv();
  const s = sb.EigoFlowStudySuite;
  const spoken = [];
  const recorded = [];
  const ctx = {
    el: dom.el,
    $: dom.$,
    sfx: { tap() {}, ok() {} },
    toast() {},
    soundAllowed: () => voiceOn,
    speakNow: (txt) => { spoken.push(txt); },
    saveData() {},
    p104RecordFsrs: (key) => { recorded.push(key); },
    actions: { interviewAuto: () => {} }
  };

  s.openInterviewBridgeModal(ctx, 'all');
  const dlg = dom.$('p135InterviewBridgeDlg');
  assert.ok(dlg && dlg.open);

  // Switch into rehearsal mode via <details> genre switcher
  const rehearsalBtn = dom.findAll(dlg, (n) => n.tag === 'button' && n.textContent.includes('本番5問リハーサル'))[0];
  assert.ok(rehearsalBtn, 'Genre switcher must include 本番5問リハーサル button');
  rehearsalBtn.click();

  for (let step = 0; step < 5; step++) {
    const allText = dom.collectText(dlg);
    assert.ok(allText.includes(`本番リハーサル Q${step + 1}（${step + 1} / 5）`), `Header must show Q${step + 1} progress`);
    const modelEl = dlg.querySelector('[data-model-en]');
    assert.ok(modelEl && modelEl.dataset.modelEn.length > 8, 'Every rehearsal step must expose data-model-en');

    const audioBtn = dom.findAll(dlg, (n) => n.tag === 'button' && n.textContent.includes('お手本'))[0];
    if (voiceOn) assert.ok(audioBtn, 'Voice mode must show audio replay button');
    else assert.equal(audioBtn, undefined, 'Silent mode must hide audio button');

    const inputs = dom.findAll(dlg, (n) => n.tag === 'input');
    const titleDiv = dom.findAll(dlg, (n) => n.tag === 'div' && s.INTERVIEW_BRIDGE_ITEMS.some((it) => it.title === n.textContent))[0];
    const item = s.INTERVIEW_BRIDGE_ITEMS.find((it) => it.title === titleDiv.textContent);
    const blanks = s.parseWritingBridgeTemplate(item.template).filter((seg) => seg.type === 'blank');
    inputs.forEach((inp, i) => { inp.value = blanks[i].answer; inp.dispatch('input'); });
    const submitBtn = dom.findAll(dlg, (n) => n.tag === 'button' && n.textContent.includes('決定'))[0];
    assert.ok(submitBtn, '#643: submit button must exist before next');
    submitBtn.click();

    const nextBtn = dom.findAll(dlg, (n) => n.tag === 'button' && (n.textContent.includes('次の型へ') || n.textContent.includes('結果を見る')))[0];
    assert.ok(nextBtn, 'Next/finish button must exist');
    nextBtn.click();
  }

  assert.equal(recorded.length, 5, 'All 5 rehearsal questions must be recorded');
  assert.equal(spoken.length, voiceOn ? 5 : 0, 'Audio playback must respect voice/silent mode');

  const growthEl = dlg.querySelector('.p148-growth-line');
  assert.ok(growthEl && growthEl.textContent.includes('本番5問リハーサル Q1〜Q5 を0ミス完走'), `Unexpected growth line: ${growthEl && growthEl.textContent}`);
  const finalText = dom.collectText(dlg);
  assert.ok(!finalText.includes('FSRS'), 'Completion screen must not expose internal jargon FSRS');
}

// 4. Size budget (< 80 KB) & live CI audit guard pass
{
  const sizeBytes = fs.statSync(bridgePath).size;
  assert.ok(sizeBytes < 81920, `js/core/study-bridge.js must stay < 80 KB (got ${sizeBytes} bytes)`);

  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Live audit guard must pass: ${report.errors.join('; ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 warnings: ${report.warnings.join('; ')}`);
  assert.ok(report.summary.bridgeCounts.interviewTotal >= 20, `Expected audit-guard interviewTotal >= 20 (got ${report.summary.bridgeCounts.interviewTotal})`);
  assert.equal(report.summary.duplicateBankIds.length, 0);
}

console.log('PASS phase-168-interview-bridge-20.mjs');
