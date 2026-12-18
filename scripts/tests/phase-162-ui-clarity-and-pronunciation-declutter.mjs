#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 162 UI Clarity, Pronunciation Lab Declutter & All-Screen Clutter CI Guard
// Verifies:
// 1. Pronunciation & Linking Lab modal declutter (reproducing exact mobile screenshot DOM):
//    - Strips internal engineering jargon ("上位5候補照合", "Google音声認識と同じ仕組み")
//    - Collapses yellow linking tips & 4 secondary buttons into <details id="p162PronunDetails">
//    - Keeps ONLY 2 core visible buttons ("お手本" + "マイクで発音診断") + preserves all listeners
// 2. EigoFlowUiClarity.auditElementClutter detects cluttered modals (>4 visible buttons / jargon)
//    and passes cleanly (ok: true) after decluttering
// 3. Static All-Screen UI Purity Scanner across all 16 split JS modules (zero leaked jargon literals)
// 4. Size & Audit Guard: js/eiken/writing-coach.js < 80KB, runAuditGuard 0 errors / 0 warnings, >= 38 tests
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { runAuditGuard } from '../audit-guard.mjs';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');
const jsDir = path.join(repoRoot, 'js');

class MiniEl {
  constructor(tagName) {
    this.tagName = String(tagName || 'DIV').toUpperCase();
    this.nodeType = 1;
    this.id = '';
    this.className = '';
    this.hidden = false;
    this.open = false;
    this.style = { cssText: '', display: '' };
    this.dataset = {};
    this.children = [];
    this.parentNode = null;
    this._text = '';
    this._listeners = {};
  }
  get textContent() {
    if (this.children.length === 0) return this._text;
    return this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this.children = [];
    this._text = String(v ?? '');
  }
  get nextSibling() {
    if (!this.parentNode) return null;
    const idx = this.parentNode.children.indexOf(this);
    return idx >= 0 && idx + 1 < this.parentNode.children.length ? this.parentNode.children[idx + 1] : null;
  }
  appendChild(child) {
    if (!child) return child;
    if (child.parentNode) {
      const idx = child.parentNode.children.indexOf(child);
      if (idx >= 0) child.parentNode.children.splice(idx, 1);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  append(...nodes) {
    nodes.forEach((n) => this.appendChild(n));
  }
  insertBefore(newNode, refNode) {
    if (!refNode) return this.appendChild(newNode);
    if (newNode.parentNode) {
      const oldIdx = newNode.parentNode.children.indexOf(newNode);
      if (oldIdx >= 0) newNode.parentNode.children.splice(oldIdx, 1);
    }
    const idx = this.children.indexOf(refNode);
    newNode.parentNode = this;
    if (idx < 0) this.children.push(newNode);
    else this.children.splice(idx, 0, newNode);
    return newNode;
  }
  contains(target) {
    let cur = target;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  addEventListener(type, fn) {
    (this._listeners[type] ||= []).push(fn);
  }
  click() {
    (this._listeners.click || []).forEach((fn) => fn());
  }
  _walk(out = []) {
    for (const c of this.children) {
      out.push(c);
      c._walk(out);
    }
    return out;
  }
  querySelectorAll(sel) {
    const all = this._walk([]);
    if (sel === '*') return all;
    const parts = sel.split(',').map((s) => s.trim()).filter(Boolean);
    return all.filter((el) => parts.some((p) => {
      if (p.startsWith('#')) return el.id === p.slice(1);
      return el.tagName === p.toUpperCase();
    }));
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }
}

function loadWithMiniDom() {
  const body = new MiniEl('body');
  const document = {
    body,
    readyState: 'complete',
    createElement: (tag) => new MiniEl(tag),
    getElementById: (id) => body.querySelector('#' + id),
    addEventListener: () => {},
  };
  const sb = {
    console, Date, Math, JSON, Array, Object, String, Number, Boolean, RegExp, Error, Set,
    URLSearchParams, encodeURIComponent, setTimeout, clearTimeout,
    document,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  sb.window = sb;
  sb.globalThis = sb;
  sb.self = sb;
  const src = fs.readFileSync(path.join(jsDir, 'eiken/writing-coach.js'), 'utf8');
  vm.runInNewContext(src, sb, { filename: 'js/eiken/writing-coach.js' });
  return { sb, document, body };
}

// 1. Build exact mock of cluttered Pronunciation & Linking Lab modal from mobile screenshot
{
  const { sb, document, body } = loadWithMiniDom();
  const clarity = sb.EigoFlowUiClarity;
  assert.ok(clarity, 'EigoFlowUiClarity must be exported');

  const card = document.createElement('div');
  card.className = 'p35-modal-card';

  const hdr = document.createElement('div');
  const title = document.createElement('div');
  title.textContent = '🎤 AI発音診断＆リンキング（1/5文）';
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  hdr.append(title, closeBtn);

  const sub = document.createElement('div');
  sub.textContent = '英検3級 発音＆リンキングラボ (The Power of a Community Library Box)';

  const sentBox = document.createElement('div');
  const sentTxt = document.createElement('div');
  sentTxt.textContent = 'In many neighborhoods‿around Japan, tiny wooden boxes filled with free books have begun to appear.';
  const jargonNote = document.createElement('div');
  jargonNote.textContent = '※「‿」は息を止めずに音をつなげるポイントです｜上位5候補照合・数字/同音語/短縮形/日本の固有名詞の誤判定を自動補正済み';
  sentBox.append(sentTxt, jargonNote);

  const yellowBox = document.createElement('div');
  const yellowTitle = document.createElement('div');
  yellowTitle.textContent = '🎵 この文の音声変化（ネイティブっぽく通じるコツ）';
  const yellowItem = document.createElement('div');
  yellowItem.textContent = '🔗 リンキング（音をつなぐ）：neighborhoods ‿ around';
  yellowBox.append(yellowTitle, yellowItem);

  const btnRow1 = document.createElement('div');
  const btnModel = document.createElement('button');
  btnModel.textContent = '👂 お手本';
  let slowClicked = false;
  const btnSlow = document.createElement('button');
  btnSlow.textContent = '🐢 ゆっくり(0.75x)';
  btnSlow.addEventListener('click', () => { slowClicked = true; });
  const btnShadow = document.createElement('button');
  btnShadow.textContent = '🗣️ 続けて言う(2回)';
  const btnYouGlish = document.createElement('a');
  btnYouGlish.textContent = '🎬 YouGlish: "neighborhoods around" ↗';
  btnRow1.append(btnModel, btnSlow, btnShadow, btnYouGlish);

  const btnRow2 = document.createElement('div');
  const btnMic = document.createElement('button');
  btnMic.textContent = '🎤 マイクで発音診断（音声認識）';
  const btnRec = document.createElement('button');
  btnRec.textContent = '⏺️ 録音して聞き比べ';
  btnRow2.append(btnMic, btnRec);

  const micHint = document.createElement('div');
  micHint.textContent = '💡 マイクを押して英文を読み上げると、Google音声認識と同じ仕組みで単語ごとに診断します';

  const footer = document.createElement('div');
  const btnPrev = document.createElement('button');
  btnPrev.textContent = '← 前の文';
  const btnNext = document.createElement('button');
  btnNext.textContent = '次の文 →';
  footer.append(btnPrev, btnNext);

  card.append(hdr, sub, sentBox, yellowBox, btnRow1, btnRow2, micHint, footer);
  body.appendChild(card);

  // Before declutter: auditor MUST flag clutter (6 visible action buttons + jargon)
  const before = clarity.auditElementClutter(card);
  assert.equal(before.ok, false, 'Cluttered modal must fail auditElementClutter before declutter');
  assert.equal(before.visibleActionButtons, 6, `Expected 6 visible action buttons before declutter, got ${before.visibleActionButtons}`);
  assert.ok(before.jargonHits.length >= 2, `Expected >=2 jargon hits before declutter, got ${before.jargonHits.length}`);

  // Run declutter
  const changed = clarity.declutterPronunciationLabModal(body);
  assert.equal(changed, true, 'declutterPronunciationLabModal should transform the cluttered modal');

  // After declutter: auditor MUST pass cleanly with ONLY 2 visible core action buttons & 0 jargon
  const after = clarity.auditElementClutter(card);
  assert.equal(after.ok, true, `Decluttered modal must pass auditElementClutter, got issues: ${after.issues.join(', ')}`);
  assert.equal(after.visibleActionButtons, 2, `Expected exactly 2 core visible buttons (お手本 + マイク), got ${after.visibleActionButtons}`);
  assert.equal(after.hiddenInDetailsButtons, 4, `Expected 4 secondary buttons collapsed in <details>, got ${after.hiddenInDetailsButtons}`);
  assert.equal(after.jargonHits.length, 0, 'Zero engineering jargon allowed after declutter');
  assert.equal(title.textContent, '🎤 発音チェック（1/5文）', 'Title should be simplified cleanly');
  assert.equal(sub.hidden, true, 'Redundant subtitle should be hidden');
  assert.equal(micHint.hidden, true, 'Redundant Google speech explanation should be hidden');

  const details = card.querySelector('#p162PronunDetails');
  assert.ok(details && details.open === false, 'Secondary options <details> must exist and start collapsed');
  assert.equal(details.contains(yellowBox), true, 'Yellow linking box must be inside collapsed <details>');

  // Verify original click listener survived DOM move into <details>
  btnSlow.click();
  assert.equal(slowClicked, true, 'Moving secondary button into <details> must preserve its click listener');
}

// 2. Static All-Screen UI Purity Scanner across all split JS modules (excl. app.js)
{
  const splitJsFiles = (function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(jsDir).filter((n) => path.basename(n) !== 'app.js');
  const forbiddenUiLiterals = [
    /'[^']*上位5候補照合[^']*'|"[^"]*上位5候補照合[^"]*"/,
    /'[^']*Google音声認識と同じ仕組み[^']*'|"[^"]*Google音声認識と同じ仕組み[^"]*"/,
    /'[^']*誤判定を自動補正済み[^']*'|"[^"]*誤判定を自動補正済み[^"]*"/,
  ];
  for (const f of splitJsFiles) {
    // Strip regex literals first: declutter detection patterns in writing-coach.js
    // legitimately contain the forbidden phrases as match patterns, not learner-facing text (Phase 176).
    const src = fs.readFileSync(path.join(jsDir, f), 'utf8').replace(/\/(?:\\.|[^\/\\\n])+\/[a-z]*/g, "''");
    for (const re of forbiddenUiLiterals) {
      assert.equal(re.test(src), false, `Forbidden learner-facing engineering jargon literal found in js/${f}`);
    }
  }
}

// 3. Size budget (<80KB for writing-coach.js) & Audit Guard (0 errors, 0 warnings, >=38 tests)
{
  const wcBytes = fs.statSync(path.join(jsDir, 'eiken/writing-coach.js')).size;
  assert.ok(wcBytes < 80 * 1024, `js/eiken/writing-coach.js (${(wcBytes / 1024).toFixed(1)} KB) must stay below 80KB (grew to 75.5KB by Phase 175; aligned with audit-guard warn line, Phase 176)`);

  const report = runAuditGuard(repoRoot);
  assert.equal(report.ok, true, `Audit Guard failed: ${report.errors.join('; ')}`);
  assert.equal(report.warnings.length, 0, `Expected 0 audit warnings: ${report.warnings.join('; ')}`);
  assert.equal(report.summary.runtimeHooksWired, 8, 'All 8 tracked runtime hooks must remain live-wired');

  const testCount = fs.readdirSync(path.join(repoRoot, 'scripts', 'tests')).filter((f) => f.endsWith('.mjs')).length;
  assert.ok(testCount >= 38, `Expected >= 38 regression tests, got ${testCount}`);
}

console.log('PASS phase-162-ui-clarity-and-pronunciation-declutter.mjs');
