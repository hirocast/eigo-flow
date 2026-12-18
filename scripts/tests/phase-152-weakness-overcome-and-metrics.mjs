// ============================================================================
// Eigo Flow — Phase 152 Weakness Revenge, Overcoming Celebration, All-Grade Summary
// + Automated CI Split-JS Size (80KB Warning / 100KB Guard) & localStorage Inventory
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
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
  showModal() { this.open = true; }
  close() { this.open = false; }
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

function createEnv(initialState = null) {
  const store = new Map();
  if (initialState) {
    store.set('eigo_flow_instant_speaking_v1', JSON.stringify(initialState));
  }
  const spoken = [];
  const body = new MiniEl('body');
  const doc = {
    readyState: 'complete',
    body,
    createElement: (t) => new MiniEl(t),
    getElementById: (id) => body.querySelector('#' + id) || null,
    querySelectorAll: (sel) => body.querySelectorAll(sel)
  };
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    document: doc,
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
  return { sb, body, spoken };
}

// 1. Weakness revenge priority: missed item surfaces first in pickInstantSpeakingBatch
{
  const { sb } = createEnv({
    composed: { sp3_15: '2026-12-14' },
    missed: { sp3_15: '2026-12-14' },
    mastered: {},
    totalRuns: 1
  });
  const batch = sb.EigoFlowPhase148.pickInstantSpeakingBatch('3', 5);
  assert.equal(batch[0].id, 'sp3_15', 'Previously missed item must be prioritized first');
}

// 2. Overcoming celebration: clearing a previously missed item removes it from missed & celebrates on result
{
  const { sb } = createEnv({
    composed: { sp3_01: '2026-12-14', sp3_02: '2026-12-14', sp3_03: '2026-12-14', sp3_04: '2026-12-14', sp3_05: '2026-12-14' },
    missed: { sp3_03: '2026-12-14' },
    mastered: {},
    totalRuns: 1
  });
  const dlg = sb.EigoFlowPhase148.openInstantSpeakingModal({ tg: '3', silent: false }, '3');
  assert.ok(dlg.querySelector('.p148-step-title').textContent.includes('苦手リベンジ'), 'First prompt must display 苦手リベンジ badge');

  for (let i = 0; i < 5; i++) {
    dlg.querySelector('.p148-voice-reveal').click();
    dlg.querySelector('.p148-voice-ok').click();
  }
  const growthText = dlg.querySelector('.p148-growth-line').textContent;
  assert.ok(growthText.includes('🔥 苦手1文克服！'), 'Result must celebrate overcoming the previously missed expression');
  const saved = sb.EigoFlowPhase148.loadSpeakingState();
  assert.equal(saved.missed.sp3_03, undefined, 'Cleared weakness must be removed from missed map');
}

// 3. All-grade speaking summary (Grade 5 + 4 + 3 >= 60 core sentences)
{
  const { sb } = createEnv({
    composed: { sp5_01: '2026-12-15', sp4_01: '2026-12-15', sp3_01: '2026-12-15' },
    mastered: { sp5_01: '2026-12-15', sp3_01: '2026-12-15' },
    missed: { sp4_01: '2026-12-15' },
    totalRuns: 2
  });
  const sum = sb.EigoFlowPhase148.getAllGradesSpeakingSummary();
  assert.ok(sum.totalAll >= 60, `All-grade core speaking pool must total >= 60 sentences (got ${sum.totalAll})`);
  assert.equal(sum.masteredAll, 2, 'Must count 2 mastered across grades');
  assert.equal(sum.composedAll, 3, 'Must count 3 composed across grades');
  assert.equal(sum.missedAll, 1, 'Must count 1 missed across grades');
}

// 4. Bridge dialog audio replay hook (idempotent, respects silent mode)
{
  const { sb, body, spoken } = createEnv();
  const dlg = new MiniEl('dialog', 'p135InterviewBridgeDlg');
  dlg.open = true;
  const model = new MiniEl('div', '', 'p135-model-en', 'He is reading a book on the bench.');
  model.dataset.modelEn = 'He is reading a book on the bench.';
  dlg.appendChild(model);
  body.appendChild(dlg);

  assert.equal(sb.EigoFlowPhase148.enhanceBridgeAudioReplay(true), 0, 'Silent mode must not inject audio replay button');
  assert.equal(sb.EigoFlowPhase148.enhanceBridgeAudioReplay(false), 1, 'Voice mode must inject 1 replay button');
  assert.equal(sb.EigoFlowPhase148.enhanceBridgeAudioReplay(false), 0, 'Bridge replay injection must be idempotent');

  const btn = dlg.querySelector('.p152-bridge-replay');
  assert.ok(btn, 'Bridge replay button must exist');
  btn.click();
  assert.equal(spoken[spoken.length - 1], 'He is reading a book on the bench.', 'Clicking replay must speak model English line');
}

// 5. Automated CI observability: split-JS size (80KB warning / 100KB hard guard) + localStorage key inventory
{
  const jsDir = path.join(repoRoot, 'js');
  const splitFiles = fs.readdirSync(jsDir)
    .filter((f) => f.endsWith('.js') && f !== 'app.js')
    .sort();
  const warnings = [];
  const lsKeys = new Set();
  const rows = [];

  for (const file of splitFiles) {
    const fullPath = path.join(jsDir, file);
    const src = fs.readFileSync(fullPath, 'utf8');
    const bytes = Buffer.byteLength(src, 'utf8');
    const kb = (bytes / 1024).toFixed(1);
    assert.ok(bytes < 100 * 1024, `Split JS file js/${file} exceeded 100KB (${kb}KB)`);
    const flag = bytes >= 80 * 1024 ? '⚠️ >=80KB' : 'OK';
    if (bytes >= 80 * 1024) warnings.push(`js/${file} (${kb}KB)`);
    rows.push(`| js/${file} | ${kb} KB | ${flag} |`);

    const matches = src.matchAll(/['"](eigo_flow_[a-zA-Z0-9_]+)['"]/g);
    for (const m of matches) lsKeys.add(m[1]);
  }

  assert.ok(lsKeys.has('eigo_flow_instant_speaking_v1'), 'Must detect eigo_flow_instant_speaking_v1 in localStorage inventory');

  if (process.env.GITHUB_STEP_SUMMARY) {
    const summaryMd = [
      '\n### Phase 152 CI Split-JS & Storage Observability',
      `- Split JS modules checked: **${splitFiles.length}** (100KB guard: PASS)`,
      `- 80KB early warnings: ${warnings.length ? warnings.join(', ') : 'None'}`,
      `- \`localStorage\` keys detected (${lsKeys.size}): \`${Array.from(lsKeys).sort().join('`, `')}\``,
      '',
      '| Module | Size | Status |',
      '|---|---:|---|',
      ...rows,
      ''
    ].join('\n');
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryMd, 'utf8');
  }
}

console.log('PASS phase-152-weakness-overcome-and-metrics.mjs');
