#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 154 Bridge Auto-Wiring & All-Grade Zero-Gap Integration Tests
// Verifies:
// 1. initBridgeAudioReplayObserver() auto-fires on module load & MutationObserver
//    for #p135InterviewBridgeDlg / #p133WritingBridgeDlg (voice mode injects replay,
//    silent mode skips injection)
// 2. buildFactBasedGrowthLine() integrates getAllGradesSpeakingSummary() for both
//    remaining Grade 5/4 count and 🏆 5・4級土台コンプリート！ celebration
// 3. Live scripts/audit-guard.mjs reports 0 errors, 0 [SIZE-WARN], and 0 [DEAD-HOOK]
//    (all tracked runtime hooks are live-wired)
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { runAuditGuard } from '../audit-guard.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');
const instantSrc = fs.readFileSync(path.join(repoRoot, 'js', 'fluency/instant-speaking.js'), 'utf8');

class MiniEl {
  constructor(tag, id = '', cls = '', text = '') {
    this.tagName = String(tag || 'DIV').toUpperCase();
    this.id = id;
    this.className = cls;
    this._text = text;
    this.children = [];
    this.parentNode = null;
    this.dataset = {};
    this.style = { cssText: '' };
    this.hidden = false;
    this.disabled = false;
    this.open = false;
    this.listeners = {};
  }
  get classList() {
    const self = this;
    return {
      contains(c) { return String(self.className || '').split(/\s+/).filter(Boolean).includes(c); },
      add(c) {
        const list = String(self.className || '').split(/\s+/).filter(Boolean);
        if (!list.includes(c)) list.push(c);
        self.className = list.join(' ');
      }
    };
  }
  get textContent() {
    if (!this.children.length) return this._text;
    return this._text + this.children.map((c) => c.textContent).join(' ');
  }
  set textContent(v) { this._text = String(v == null ? '' : v); this.children = []; }
  set innerHTML(v) { if (v === '') { this.children = []; this._text = ''; } }
  addEventListener(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  click() { if (!this.disabled) (this.listeners.click || []).forEach((fn) => fn()); }
  appendChild(ch) {
    if (!ch) return ch;
    ch.parentNode = this;
    this.children.push(ch);
    return ch;
  }
  matches(sel) {
    const s = sel.trim();
    if (s.startsWith('#')) return this.id === s.slice(1);
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    if (s === '[data-model-en]') return Boolean(this.dataset && this.dataset.modelEn);
    return this.tagName === s.toUpperCase();
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const c of n.children) {
        if (c.matches(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

function createEnv({ initialState = null, silent = false } = {}) {
  const store = new Map();
  if (initialState) {
    store.set('eigo_flow_instant_speaking_v1', JSON.stringify(initialState));
  }
  const spoken = [];
  const observers = [];
  const body = new MiniEl('body');
  const doc = {
    readyState: 'complete',
    body,
    createElement: (t) => new MiniEl(t),
    getElementById: (id) => body.querySelector('#' + id) || null,
    querySelectorAll: (sel) => body.querySelectorAll(sel)
  };
  class FakeMutationObserver {
    constructor(cb) { this.cb = cb; this.target = null; observers.push(this); }
    observe(target, opts) { this.target = target; this.opts = opts; }
    trigger() { this.cb([], this); }
  }
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    document: doc,
    MutationObserver: FakeMutationObserver,
    EigoFlowSoundAllowed: () => !silent,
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
  vm.runInNewContext(instantSrc, sb, { filename: 'js/fluency/instant-speaking.js' });
  return { sb, body, spoken, observers };
}

// 1. Auto-wiring observer: injects replay button automatically when bridge modal opens in voice mode
{
  const { body, spoken, observers } = createEnv({ silent: false });
  assert.equal(observers.length, 1, 'Module load must auto-install 1 MutationObserver for bridge modals');

  const dlg = new MiniEl('dialog', 'p133WritingBridgeDlg');
  dlg.open = true;
  const model = new MiniEl('div', '', 'p133-model-en', 'First, students can make many friends.');
  model.dataset.modelEn = 'First, students can make many friends.';
  dlg.appendChild(model);
  body.appendChild(dlg);

  observers[0].trigger();
  const btn = dlg.querySelector('.p152-bridge-replay');
  assert.ok(btn, 'MutationObserver must automatically inject .p152-bridge-replay button');
  btn.click();
  assert.equal(spoken[spoken.length - 1], 'First, students can make many friends.', 'Auto-wired replay button must speak model sentence');

  // Idempotent on subsequent DOM mutations
  observers[0].trigger();
  assert.equal(dlg.querySelectorAll('.p152-bridge-replay').length, 1, 'Auto-wired replay button must remain idempotent');
}

// 2. Silent mode guard: observer does NOT inject audio replay button when sound is off
{
  const { body, observers } = createEnv({ silent: true });
  const dlg = new MiniEl('dialog', 'p135InterviewBridgeDlg');
  dlg.open = true;
  const model = new MiniEl('div', '', 'p135-model-en', 'He is reading a book.');
  model.dataset.modelEn = 'He is reading a book.';
  dlg.appendChild(model);
  body.appendChild(dlg);

  observers[0].trigger();
  assert.equal(dlg.querySelector('.p152-bridge-replay'), null, 'Silent mode must never inject audio replay button');
}

// 3. All-grade zero-gap growth line: remaining count -> 🏆 5・4級土台コンプリート！
{
  const { sb } = createEnv({
    initialState: {
      mastered: { sp5_01: '2026-12-15', sp4_01: '2026-12-15' },
      composed: {},
      missed: {},
      totalRuns: 1
    }
  });
  const g54Total = sb.EigoFlowPhase148.INSTANT_SPEAKING_BANK['5'].length +
    sb.EigoFlowPhase148.INSTANT_SPEAKING_BANK['4'].length;
  const expectedRemain = g54Total - 2;
  const linePartial = sb.EigoFlowPhase148.buildFactBasedGrowthLine();
  assert.ok(
    linePartial.includes(`5・4級残り${expectedRemain}文`),
    `Expected remaining Grade 5/4 count (${expectedRemain}) in growth line, got: ${linePartial}`
  );
}

{
  const { sb: baseSb } = createEnv();
  const allG54 = {};
  for (const item of [
    ...baseSb.EigoFlowPhase148.INSTANT_SPEAKING_BANK['5'],
    ...baseSb.EigoFlowPhase148.INSTANT_SPEAKING_BANK['4']
  ]) {
    allG54[item.id] = '2026-12-15';
  }
  const { sb } = createEnv({
    initialState: { mastered: allG54, composed: allG54, missed: {}, totalRuns: 10 }
  });
  const lineZeroGap = sb.EigoFlowPhase148.buildFactBasedGrowthLine();
  assert.ok(lineZeroGap.includes('🏆 5・4級土台コンプリート！'), `Expected Grade 5/4 zero-gap celebration, got: ${lineZeroGap}`);
}

// 4. Live CI audit-guard check: 0 errors, 0 [SIZE-WARN], 0 [DEAD-HOOK]
{
  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Audit guard must pass: ${report.errors.join('; ')}`);
  assert.equal(report.summary.unwiredRuntimeHooks.length, 0, `Expected 0 unwired runtime hooks, got: ${report.summary.unwiredRuntimeHooks.join(', ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 warnings (0 [SIZE-WARN] & 0 [DEAD-HOOK]), got: ${report.warnings.join('; ')}`);
}

console.log('PASS phase-154-bridge-auto-wiring-and-zero-gap.mjs');
