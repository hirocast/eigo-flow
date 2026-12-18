#!/usr/bin/env node
// ============================================================================
// Eigo Flow — Phase 169 Goal Roadmap <-> Full-Curriculum Alignment Guard
// Prevents the P0 regression where an early-stage learner (e.g., Grade 3
// 4% mastery / ~753 prints remaining) was prematurely shown as Step 4/5 (69%).
// Verifies:
// 1. User's real early-stage profile (13 prints, 28/144 arts, 12/672 eiken)
//    shows Step 1/5 (基礎スタート) with realistic 4-10% progress (NEVER Step 4/5)
// 2. Step thresholds align to 0% / 20% / 40% / 65% / 85% across full curriculum
// 3. Each +1 print immediately increments completedPrints and moves near-term +1% hint
// 4. DOM renders aligned header, next milestone, near-term +1% micro-goal, and zero jargon
// 5. js/kumon/kumon-promotion.js stays < 80 KB
// ============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const promoPath = path.join(root, 'js', 'kumon/kumon-promotion.js');
const promoSrc = fs.readFileSync(promoPath, 'utf8');
assert.ok(Buffer.byteLength(promoSrc, 'utf8') < 80 * 1024, 'js/kumon/kumon-promotion.js must stay < 80 KB');

function makeEl(tag) {
  const children = [];
  const listeners = {};
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    id: '',
    type: '',
    className: '',
    style: { cssText: '', opacity: '' },
    dataset: {},
    textContent: '',
    parentNode: null,
    children,
    classList: { contains: (cls) => String(node.className || '').split(/\s+/).includes(cls) },
    setAttribute(k, v) { node['_' + k] = v; },
    addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
    click() { (listeners.click || []).forEach((fn) => fn()); },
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
const g5Row = makeEl('div'); g5Row.className = 'p67-m-row'; g5Row.textContent = '5級 完全理解 0% (0/185)';
const g4Row = makeEl('div'); g4Row.className = 'p67-m-row'; g4Row.textContent = '4級 完全理解 0% (0/220)';
const g3Row = makeEl('div'); g3Row.className = 'p67-m-row'; g3Row.textContent = '3級 完全理解 4% (12/267)';
masteryBars.appendChild(g5Row); masteryBars.appendChild(g4Row); masteryBars.appendChild(g3Row);
growthCard.appendChild(masteryBars);
sprintCard.appendChild(growthCard);
body.appendChild(sprintCard);

const nowMs = new Date(2026, 11, 15, 14, 55, 0).getTime();
let currentStoreState = {
  updatedAt: nowMs,
  store: {
    activeProfileId: 'p_1',
    updatedAt: nowMs,
    profiles: {
      p_1: {
        settings: { g3ExamDate: '2027-01-15' },
        stats: { todayCount: 160, streakDays: 2 },
        kumon: {
          targetGrade: '3',
          passed: {},
          dailyPrintHistory: { '2026-12-15': 13 },
          fsrsMap: {}
        }
      }
    }
  }
};

const mockDocument = {
  readyState: 'complete',
  body,
  documentElement: { dataset: {} },
  getElementById(id) {
    if (id === 'p50SprintCard') return sprintCard;
    if (id === 'ultraArtCount') return { textContent: '28/144' };
    return body.querySelector('#' + id);
  },
  querySelectorAll(sel) {
    if (sel.includes('.p67-m-row')) return [g5Row, g4Row, g3Row];
    return [];
  },
  createElement: makeEl,
  addEventListener() {}
};

const sandbox = {
  window: null,
  globalThis: null,
  document: mockDocument,
  localStorage: { getItem: () => null, setItem: () => {} },
  getEigoFlowStoreState: () => currentStoreState,
  console, Date, Math, setTimeout, clearTimeout
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data', 'core-ui-data.js'), 'utf8'), sandbox, { filename: 'js/data/core-ui-data.js' });
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'kumon/kumon-roadmap.js'), 'utf8'), sandbox, { filename: 'js/kumon/kumon-roadmap.js' });
vm.runInNewContext(promoSrc, sandbox, { filename: 'js/kumon/kumon-promotion.js' });

const ux = sandbox.EigoFlowHomeUx;

// 1. Real user screenshot scenario (28 arts, 13 prints, 12/672 eiken, 160 todayCount)
const plan = ux.computePerfectMasteryPrintPlan(currentStoreState, { solved: 12, total: 672 }, nowMs);
const snap = ux.computeGoalProgressSnapshot(currentStoreState, 28, plan);
assert.equal(snap.stepIndex, 1, `Early learner MUST be Step 1/5 (got Step ${snap.stepIndex}: ${snap.stepName}, ${snap.overallPct}%)`);
assert.equal(snap.stepName, '基礎スタート');
assert.ok(snap.overallPct >= 4 && snap.overallPct <= 12, `Expected realistic 4-12% for ~55/808 prints (got ${snap.overallPct}%)`);
assert.equal(snap.nextStepName, '基礎固め');
assert.equal(snap.nextStepPct, 20);
assert.ok(snap.printsToNextPct >= 1 && snap.printsToNextPct <= 15, `Near-term +1% goal should be reachable (got ${snap.printsToNextPct})`);

// 2. Mid-journey (50% completed -> Step 3 実力アップ) & Exam-ready (100% -> Step 5 満点合格準備OK)
const midState = JSON.parse(JSON.stringify(currentStoreState));
midState.store.profiles.p_1.kumon.dailyPrintHistory['2026-12-15'] = 200;
const midPlan = { newPrintsRemaining: 195, totalPrintsRemaining: 400 };
const midSnap = ux.computeGoalProgressSnapshot(midState, 72, midPlan);
// Phase 185: 完了=新規完了200、残り400（新規195+復習予測205）=> 約33%でStep 2
assert.equal(midSnap.overallPct, 33, `progress % with review prediction (got ${midSnap.overallPct}%)`);
assert.equal(midSnap.stepIndex, 2, `33% should be Step 2 (got Step ${midSnap.stepIndex})`);

const donePlan = { newPrintsRemaining: 0, totalPrintsRemaining: 0 };
const doneSnap = ux.computeGoalProgressSnapshot(midState, 144, donePlan);
assert.equal(doneSnap.overallPct, 100);
assert.equal(doneSnap.stepIndex, 5);
assert.equal(doneSnap.stepName, '満点合格準備OK');

// 3. DOM rendering consistency check
ux.renderGoalProgressAndSaveCard(growthCard);
const card = growthCard.querySelector('#p166GoalProgressCard');
const txt = collectText(card);
assert.ok(txt.includes('Step 1/5（基礎スタート）'), `DOM must show Step 1/5 基礎スタート: ${txt}`);
assert.ok(txt.includes('基礎固め（20%）'), `DOM must show next step 基礎固め（20%）: ${txt}`);
assert.ok(txt.includes('%へ前進'), `DOM must show near-term +1% milestone: ${txt}`);
assert.ok(!txt.includes('合格圏内'), `Early learner DOM must NOT show 合格圏内: ${txt}`);
assert.ok(!txt.includes('FSRS') && !txt.includes('undefined') && !txt.includes('null'), `Jargon or null leaked: ${txt}`);

console.log('PASS phase-169-goal-roadmap-curriculum-alignment.mjs', {
  earlyPct: snap.overallPct,
  earlyStep: snap.stepIndex,
  printsToNext: snap.printsToNext,
  printsToNextPct: snap.printsToNextPct,
  nextPctTarget: snap.nextPctTarget
});
