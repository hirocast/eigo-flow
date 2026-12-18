#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 171 All-Screen Jargon Purity & Result Roadmap Delta Guard (50th test)
// Verifies:
// 1. refineAllWizardScreens() injects 1-line fact-based goal roadmap pill on
//    #ekResultWrap & #kmResultBox with ZERO extra buttons and aligned full-curriculum %
// 2. sanitizeVisibleJargon() cleans FSRS & internal engineering jargon across
//    result screens, explain box, and open modals with 0 mutations on 2nd pass
// 3. js/kumon/kumon-promotion.js stays < 80 KB & audit-guard passes with 0 errors/warnings
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const promoPath = path.join(root, 'js', 'kumon/kumon-promotion.js');
const promoSrc = fs.readFileSync(promoPath, 'utf8');

const promoKB = Buffer.byteLength(promoSrc, 'utf8') / 1024;
assert.ok(promoKB < 80, `js/kumon/kumon-promotion.js must stay < 80 KB (got ${promoKB.toFixed(1)} KB)`);

function makeEl(tag, text) {
  const children = [];
  const listeners = {};
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: '',
    type: '',
    className: '',
    hidden: false,
    open: false,
    style: { cssText: '', opacity: '' },
    dataset: {},
    textContent: text || '',
    parentNode: null,
    children,
    classList: {
      contains: (cls) => String(node.className || '').split(/\s+/).includes(cls)
    },
    setAttribute(k, v) { node['_' + k] = v; },
    addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
    appendChild(child) { child.parentNode = node; children.push(child); return child; },
    prepend(child) { child.parentNode = node; children.unshift(child); return child; },
    insertBefore(child, ref) {
      child.parentNode = node;
      const idx = children.indexOf(ref);
      if (idx === -1) children.push(child);
      else children.splice(idx, 0, child);
      return child;
    },
    querySelector(sel) {
      const targetId = sel.startsWith('#') ? sel.slice(1) : null;
      const targetCls = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of (n.children || [])) {
          if (targetId && c.id === targetId) return c;
          if (targetCls && c.classList && c.classList.contains(targetCls)) return c;
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(node);
    },
    querySelectorAll(sel) {
      const out = [];
      const parts = sel.split(',').map((s) => s.trim());
      const walk = (n) => {
        for (const c of (n.children || [])) {
          for (const p of parts) {
            if (p === 'dialog[open]' && c.tagName === 'DIALOG' && c.open) { out.push(c); break; }
            if (p.startsWith('.') && c.classList && c.classList.contains(p.slice(1))) { out.push(c); break; }
            if (!p.startsWith('.') && !p.includes('[') && c.tagName === p.toUpperCase()) { out.push(c); break; }
          }
          walk(c);
        }
      };
      walk(node);
      return out;
    },
    set innerHTML(v) { if (v === '') children.length = 0; },
    get innerHTML() { return ''; }
  };
  return node;
}

function collectText(node) {
  let out = String(node.textContent || '');
  for (const c of (node.children || [])) out += ' ' + collectText(c);
  return out;
}

const body = makeEl('body');

// #ekResultWrap with legacy FSRS text & 1 primary button
const ekWrap = makeEl('div'); ekWrap.id = 'ekResultWrap';
const ekNote = makeEl('p', 'FSRS復習に登録しました');
const ekActions = makeEl('div'); ekActions.id = 'ekResActions';
const ekBtn = makeEl('button', '次のプリントへ'); ekBtn.className = 'primary';
ekActions.appendChild(ekBtn);
ekWrap.appendChild(ekNote);
ekWrap.appendChild(ekActions);
body.appendChild(ekWrap);

// #kmResultBox with 1 primary button
const kmWrap = makeEl('div'); kmWrap.id = 'kmResultBox';
const kmActions = makeEl('div'); kmActions.id = 'kmResActions';
const kmBtn = makeEl('button', '次のプリントへ'); kmBtn.className = 'primary';
kmActions.appendChild(kmBtn);
kmWrap.appendChild(kmActions);
body.appendChild(kmWrap);

// #ekExplainBox with legacy FSRS text
const explainBox = makeEl('div'); explainBox.id = 'ekExplainBox';
const explainLine = makeEl('p', 'FSRS記憶定着で明日もう一度出題されます');
explainBox.appendChild(explainLine);
body.appendChild(explainBox);

// Open modal with engineering jargon
const modal = makeEl('dialog'); modal.open = true;
const modalHint = makeEl('span', '音声チェック（' + '上位5' + '候補照合）でFSRS記憶定着へ記録');
modal.appendChild(modalHint);
body.appendChild(modal);

const nowMs = new Date(2026, 11, 15, 15, 35, 0).getTime();
const storeState = {
  updatedAt: nowMs,
  store: {
    activeProfileId: 'p_1',
    updatedAt: nowMs,
    profiles: {
      p_1: {
        settings: { g3ExamDate: '2027-01-15' },
        stats: { todayCount: 160, streakDays: 2 },
        kumon: { targetGrade: '3', passed: {}, dailyPrintHistory: { '2026-12-15': 13 }, fsrsMap: {} }
      }
    }
  }
};

const mockDocument = {
  readyState: 'complete',
  body,
  documentElement: { dataset: {} },
  getElementById(id) {
    if (id === 'ekResultWrap') return ekWrap;
    if (id === 'ekResActions') return ekActions;
    if (id === 'kmResultBox') return kmWrap;
    if (id === 'kmResActions') return kmActions;
    if (id === 'ekExplainBox') return explainBox;
    if (id === 'ultraArtCount') return { textContent: '28/144' };
    return body.querySelector('#' + id);
  },
  querySelectorAll(sel) {
    if (sel.includes('dialog[open]')) return body.querySelectorAll(sel);
    return [];
  },
  createElement: (tag) => makeEl(tag),
  addEventListener() {}
};

const sandbox = {
  window: null,
  globalThis: null,
  document: mockDocument,
  localStorage: { getItem: () => null, setItem: () => {} },
  getEigoFlowStoreState: () => storeState,
  console, Date, Math, setTimeout, clearTimeout
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data', 'core-ui-data.js'), 'utf8'), sandbox, { filename: 'js/data/core-ui-data.js' });
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'kumon/kumon-roadmap.js'), 'utf8'), sandbox, { filename: 'js/kumon/kumon-roadmap.js' });
vm.runInNewContext(promoSrc, sandbox, { filename: 'js/kumon/kumon-promotion.js' });

const ux = sandbox.EigoFlowHomeUx;
assert.equal(typeof ux.renderResultRoadmapDelta, 'function', 'renderResultRoadmapDelta must be exported');

const ekBtnsBefore = ekWrap.querySelectorAll('button').length;
const kmBtnsBefore = kmWrap.querySelectorAll('button').length;

ux.refineAllWizardScreens();

// 1. Zero extra buttons added on result screens
assert.equal(ekWrap.querySelectorAll('button').length, ekBtnsBefore, '#ekResultWrap must not add extra buttons');
assert.equal(kmWrap.querySelectorAll('button').length, kmBtnsBefore, '#kmResultBox must not add extra buttons');

// 2. Fact-based 1-line roadmap pill rendered on both result screens
const ekPill = ekWrap.querySelector('.p171-result-roadmap-pill');
const kmPill = kmWrap.querySelector('.p171-result-roadmap-pill');
assert.ok(ekPill && ekPill.textContent.includes('英検3級 合格ロード：Step 1/5'), `Missing ek roadmap pill: ${ekPill && ekPill.textContent}`);
assert.ok(ekPill.textContent.includes('%へ前進'), `Missing +1% micro-goal in ek pill: ${ekPill.textContent}`);
assert.ok(kmPill && kmPill.textContent.includes('英検3級 合格ロード：Step 1/5'), `Missing km roadmap pill: ${kmPill && kmPill.textContent}`);
assert.ok(!ekPill.textContent.includes('undefined') && !ekPill.textContent.includes('null'), 'No null/undefined in pill');

// 3. All-screen jargon sanitization verified & idempotent
const ekTxt = collectText(ekWrap);
const explainTxt = collectText(explainBox);
const modalTxt = collectText(modal);
assert.ok(ekTxt.includes('忘れかけ復習') && !ekTxt.includes('FSRS') && !ekTxt.includes('忘却曲線'), `ekResultWrap FSRS/jargon leak: ${ekTxt}`);
assert.ok(explainTxt.includes('記憶定着') && !explainTxt.includes('FSRS') && !explainTxt.includes('忘却曲線'), `ekExplainBox FSRS/jargon leak: ${explainTxt}`);
assert.ok(!modalTxt.includes('FSRS') && !modalTxt.includes('候補照合'), `Modal jargon leak: ${modalTxt}`);

assert.equal(ux.sanitizeVisibleJargon(ekWrap), 0, '2nd sanitize pass on ekWrap must be 0 mutations');
assert.equal(ux.sanitizeVisibleJargon(modal), 0, '2nd sanitize pass on modal must be 0 mutations');

// 4. Audit guard clean PASS
const guardOut = execFileSync(process.execPath, [path.join(root, 'scripts', 'audit-guard.mjs')], {
  cwd: root,
  encoding: 'utf8'
});
assert.ok(guardOut.includes('0 errors, 0 warnings') || guardOut.includes('PASS'), `audit-guard failed:\n${guardOut}`);

console.log('PASS phase-171-all-screens-jargon-purity-and-result-roadmap.mjs', {
  promoKB: Number(promoKB.toFixed(1)),
  pill: ekPill.textContent
});
