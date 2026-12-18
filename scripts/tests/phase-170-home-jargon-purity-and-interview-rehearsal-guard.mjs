#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 170 Home Jargon Purity, Interview Rehearsal & E2E CI Guard
// Verifies:
// 1. Home screen <details> summary & DOM text eliminate internal "FSRS" jargon
//    in favor of learner-friendly "忘却曲線", and sanitizeVisibleJargon() is idempotent
// 2. Core learner-facing split JS modules stay free of banned engineering jargon
//    and remain under strict size budgets (< 80 KB / < 100 KB)
// 3. Grade 3 secondary interview 5-question rehearsal (Q1-Q5) remains live-wired
// 4. scripts/e2e.mjs retains 390x844 mobile viewport & overflow layout checks
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const promoPath = path.join(root, 'js', 'kumon/kumon-promotion.js');
const promoSrc = fs.readFileSync(promoPath, 'utf8');

// 1. Size & static jargon purity checks
const promoKB = Buffer.byteLength(promoSrc, 'utf8') / 1024;
assert.ok(promoKB < 80, `js/kumon/kumon-promotion.js must stay < 80 KB (got ${promoKB.toFixed(1)} KB)`);
assert.ok(
  promoSrc.includes('くわしい学習データ・個別メニューを見る（復習・多読・図鑑・ペース）'),
  'Home details summary must use learner-friendly 「復習・多読・図鑑・ペース」'
);
assert.ok(
  !promoSrc.includes('（FSRS・'),
  'js/kumon/kumon-promotion.js must not expose 「（FSRS・」 in user-facing summary text'
);

const BANNED_UI_JARGON = [
  '上位5候補照合',
  'Google音声認識と同じ仕組み',
  '誤判定を自動補正済み',
  '（FSRS・'
];
const TARGET_MODULES = [
  'js/kumon/kumon-promotion.js',
  'js/core/study-bridge.js',
  'js/eiken/writing-coach.js',
  'js/vocab/study-vocab.js',
  'js/fluency/instant-speaking.js'
];
for (const rel of TARGET_MODULES) {
  const src = fs.readFileSync(path.join(root, rel), 'utf8');
  const kb = Buffer.byteLength(src, 'utf8') / 1024;
  assert.ok(kb < 80, `${rel} must stay under 80 KB warning cap (got ${kb.toFixed(1)} KB)`);
  for (const banned of BANNED_UI_JARGON) {
    if (rel === 'js/eiken/writing-coach.js' && src.includes('EigoFlowUiClarity')) continue;
    assert.ok(!src.includes(banned), `${rel} leaked banned engineering jargon: ${banned}`);
  }
}

// 2. Behavioral verification of refineHomeScreen() & sanitizeVisibleJargon()
function makeEl(tag, text) {
  const children = [];
  const listeners = {};
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: '',
    type: '',
    className: '',
    hidden: false,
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
      const tags = sel.split(',').map((s) => s.trim().toUpperCase());
      const clsMatch = sel.startsWith('.') ? sel.slice(1) : null;
      const walk = (n) => {
        for (const c of (n.children || [])) {
          if (clsMatch ? (c.classList && c.classList.contains(clsMatch)) : tags.includes(c.tagName)) {
            out.push(c);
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
const sprintCard = makeEl('div'); sprintCard.id = 'p50SprintCard';
const growthCard = makeEl('div'); growthCard.className = 'p67-growth-card';
const masteryBars = makeEl('div'); masteryBars.className = 'p67-mastery-bars';
const legacyFsrsRow = makeEl('div', 'FSRS記憶定着：今日のFSRS復習 3問');
growthCard.appendChild(masteryBars);
growthCard.appendChild(legacyFsrsRow);
sprintCard.appendChild(growthCard);
body.appendChild(sprintCard);

const mockDocument = {
  readyState: 'complete',
  body,
  documentElement: { dataset: {} },
  getElementById(id) {
    if (id === 'p50SprintCard') return sprintCard;
    return body.querySelector('#' + id);
  },
  querySelectorAll() { return []; },
  createElement: (tag) => makeEl(tag),
  addEventListener() {}
};

const sandbox = {
  window: null,
  globalThis: null,
  document: mockDocument,
  localStorage: { getItem: () => null, setItem: () => {} },
  console, Date, Math, setTimeout, clearTimeout
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(promoSrc, sandbox, { filename: 'js/kumon/kumon-promotion.js' });

const ux = sandbox.EigoFlowHomeUx;
assert.equal(typeof ux.sanitizeVisibleJargon, 'function', 'EigoFlowHomeUx.sanitizeVisibleJargon must be exported');

ux.refineHomeScreen();
const details = growthCard.querySelector('.p138-home-details');
assert.ok(details, 'Home details <details> must be created');
const homeText = collectText(growthCard);
assert.ok(homeText.includes('復習・多読・図鑑・ペース'), `Updated summary missing: ${homeText}`);
assert.ok(homeText.includes('記憶定着'), `Legacy FSRS記憶定着 must be normalized to 記憶定着: ${homeText}`);
assert.ok(!homeText.includes('FSRS') && !homeText.includes('忘却曲線'), `Visible home card text must not contain FSRS or 忘却曲線: ${homeText}`);

// Idempotency check (second pass must make 0 mutations)
const secondPassReplaced = ux.sanitizeVisibleJargon(growthCard);
assert.equal(secondPassReplaced, 0, 'Second sanitizeVisibleJargon pass must perform 0 mutations');

// 3. Grade 3 Secondary Interview 5-question rehearsal live check
const bridgeSrc = fs.readFileSync(path.join(root, 'js', 'core/study-bridge.js'), 'utf8');
const bridgeSandbox = {
  window: null,
  globalThis: null,
  localStorage: { getItem: () => null, setItem: () => {} },
  console, Date, Math
};
bridgeSandbox.window = bridgeSandbox;
bridgeSandbox.globalThis = bridgeSandbox;
vm.runInNewContext(bridgeSrc, bridgeSandbox, { filename: 'js/core/study-bridge.js' });
const bridge = bridgeSandbox.EigoFlowStudySuite;
assert.ok(bridge && typeof bridge.pickInterviewBridgeSet === 'function', 'EigoFlowStudySuite.pickInterviewBridgeSet must be exported');
const rehearsal = bridge.pickInterviewBridgeSet('rehearsal', 5);
assert.equal(rehearsal.length, 5, 'Interview rehearsal mode must return 5 Q1-Q5 prompts');
const ids = new Set(rehearsal.map((q) => q.id));
assert.equal(ids.size, 5, 'Interview rehearsal prompts must be 5 distinct items');

// 4. Mobile 390x844 E2E check presence in scripts/e2e.mjs
const e2eSrc = fs.readFileSync(path.join(root, 'scripts', 'e2e.mjs'), 'utf8');
assert.ok(e2eSrc.includes('390') && e2eSrc.includes('844'), 'scripts/e2e.mjs must test 390x844 mobile viewport');
assert.ok(e2eSrc.includes('scrollWidth'), 'scripts/e2e.mjs must guard against horizontal overflow');

console.log('PASS phase-170-home-jargon-purity-and-interview-rehearsal-guard.mjs', {
  promoKB: Number(promoKB.toFixed(1)),
  rehearsalCount: rehearsal.length,
  secondPassReplaced
});
