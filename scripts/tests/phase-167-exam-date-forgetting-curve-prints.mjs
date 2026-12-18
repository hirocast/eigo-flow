import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const fsrsSrc = fs.readFileSync(path.join(root, 'js', 'kumon/fsrs.js'), 'utf8');
const promoSrc = fs.readFileSync(path.join(root, 'js', 'kumon/kumon-promotion.js'), 'utf8');

// 1. Size & source invariants
const sizeKB = Buffer.byteLength(promoSrc, 'utf8') / 1024;
assert.ok(sizeKB < 80, `js/kumon/kumon-promotion.js must stay under 80 KB (got ${sizeKB.toFixed(1)} KB)`);
assert.ok(promoSrc.includes('computePerfectMasteryPrintPlan'), 'Must define computePerfectMasteryPrintPlan');

// 2. Minimal DOM mock
function makeEl(tag) {
  const children = [];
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
    classList: {
      contains(cls) { return String(node.className || '').split(/\s+/).includes(cls); }
    },
    setAttribute() {},
    addEventListener() {},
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
const sprintCard = makeEl('div');
sprintCard.id = 'p50SprintCard';
const growthCard = makeEl('div');
growthCard.className = 'p67-growth-card';
const masteryBars = makeEl('div');
masteryBars.className = 'p67-mastery-bars';
const g5Row = makeEl('div'); g5Row.className = 'p67-m-row'; g5Row.textContent = '5級 完全理解 0% (0/185)';
const g4Row = makeEl('div'); g4Row.className = 'p67-m-row'; g4Row.textContent = '4級 完全理解 0% (0/220)';
const g3Row = makeEl('div'); g3Row.className = 'p67-m-row'; g3Row.textContent = '3級 完全理解 4% (12/267)';
masteryBars.appendChild(g5Row);
masteryBars.appendChild(g4Row);
masteryBars.appendChild(g3Row);
growthCard.appendChild(masteryBars);
sprintCard.appendChild(growthCard);
body.appendChild(sprintCard);

const nowMs = new Date(2026, 11, 15, 14, 10, 0).getTime(); // 2026-12-15 14:10 local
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
  console,
  Date,
  Math,
  setTimeout,
  clearTimeout
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;

vm.runInNewContext(fsrsSrc, sandbox, { filename: 'js/kumon/fsrs.js' });
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data', 'core-ui-data.js'), 'utf8'), sandbox, { filename: 'js/data/core-ui-data.js' });
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'kumon/kumon-roadmap.js'), 'utf8'), sandbox, { filename: 'js/kumon/kumon-roadmap.js' });
vm.runInNewContext(promoSrc, sandbox, { filename: 'js/kumon/kumon-promotion.js' });

const ux = sandbox.EigoFlowHomeUx;
assert.ok(ux && typeof ux.computePerfectMasteryPrintPlan === 'function', 'computePerfectMasteryPrintPlan must be exported');

// A) Full-curriculum Grade 3 plan (G5+G4+G3: 2006 words + 96 kumon + 672 eiken + 30 output; 28/144 arts + 12/672 eiken done)
const planBase = ux.computePerfectMasteryPrintPlan(currentStoreState, { solved: 12, total: 672 }, nowMs);
assert.equal(planBase.targetGrade, '3');
assert.equal(planBase.daysLeft, 31);
assert.ok(planBase.newPrintsRemaining >= 320 && planBase.newPrintsRemaining <= 395, `Full G3 remaining new prints should be realistic 320-395 (got ${planBase.newPrintsRemaining})`);
assert.ok(planBase.reviewPrintsRemaining >= 350, `Expected forgetting-curve review prints >=350 (got ${planBase.reviewPrintsRemaining})`);
assert.equal(planBase.totalPrintsRemaining, planBase.newPrintsRemaining + planBase.reviewPrintsRemaining);
assert.ok(planBase.dailyRecommendedPrints >= 20 && planBase.dailyRecommendedPrints <= 35, `Expected realistic G3 31-day daily quota 20-35 (got ${planBase.dailyRecommendedPrints})`);
assert.equal(planBase.todayQuotaMet, false, '13 prints done should NOT complete a ~26-print full-curriculum quota');
assert.equal(planBase.dailyNewQuota + planBase.dailyReviewQuota, planBase.dailyRecommendedPrints);

// B) Grade 5 vs Grade 4 vs Grade 3 scaling
const stateG5 = JSON.parse(JSON.stringify(currentStoreState));
stateG5.store.profiles.p_1.kumon.targetGrade = '5';
const planG5 = ux.computePerfectMasteryPrintPlan(stateG5, { solved: 0, total: 185 }, nowMs);
assert.ok(planG5.newPrintsRemaining < planBase.newPrintsRemaining, 'Grade 5 new prints must be smaller than cumulative Grade 3');

// C) Forgetting-curve sensitivity: adding 200 overdue lapsed FSRS cards increases review workload & daily quota
const dueCards = {};
for (let i = 0; i < 200; i++) {
  dueCards['w_' + i] = { s: 1.5, d: 6.5, reps: 2, lapses: 1, lastAt: nowMs - 6 * 86400000, nextDue: nowMs - 86400000 };
}
const stateWithDue = JSON.parse(JSON.stringify(currentStoreState));
stateWithDue.store.profiles.p_1.kumon.fsrsMap = dueCards;
const planDue = ux.computePerfectMasteryPrintPlan(stateWithDue, { solved: 12, total: 672 }, nowMs);
assert.ok(planDue.dueTodayPrints >= 20, `Expected dueTodayPrints >= 20 (got ${planDue.dueTodayPrints})`);
assert.ok(planDue.reviewPrintsRemaining > planBase.reviewPrintsRemaining, 'Overdue forgetting-curve cards must raise total review prints');
assert.ok(planDue.dailyRecommendedPrints > planBase.dailyRecommendedPrints, 'Overdue forgetting-curve cards must raise today recommended prints');

// D) Exam-date sensitivity: closer exam date (10 days away) raises daily quota
const stateCloser = JSON.parse(JSON.stringify(currentStoreState));
stateCloser.store.profiles.p_1.settings.g3ExamDate = '2026-12-25';
const planCloser = ux.computePerfectMasteryPrintPlan(stateCloser, { solved: 12, total: 672 }, nowMs);
assert.equal(planCloser.daysLeft, 10);
assert.ok(planCloser.dailyRecommendedPrints > planBase.dailyRecommendedPrints, 'Closer exam date must increase daily recommended prints');

// E) Daily quota completion flag
const stateDone = JSON.parse(JSON.stringify(currentStoreState));
stateDone.store.profiles.p_1.kumon.dailyPrintHistory['2026-12-15'] = planBase.dailyRecommendedPrints;
const planDone = ux.computePerfectMasteryPrintPlan(stateDone, { solved: 12, total: 672 }, nowMs);
assert.equal(planDone.todayQuotaMet, true, 'todayQuotaMet must be true once today prints reach dailyRecommendedPrints');

// F) DOM rendering inside #p166GoalProgressCard
ux.renderGoalProgressAndSaveCard(growthCard);
const paceBox = growthCard.querySelector('#p167ExamPaceBox');
assert.ok(paceBox, '#p167ExamPaceBox must render inside #p166GoalProgressCard');
const paceTxt = collectText(paceBox);
assert.ok(paceTxt.includes('満点合格まで：あと約'), `Missing total remaining prints label: ${paceTxt}`);
assert.ok(paceTxt.includes('＋ 復習の予測 ') && !paceTxt.includes('忘却曲線'), `Missing plain review breakdown or leaked 忘却曲線: ${paceTxt}`);
assert.ok(paceTxt.includes('受験日（1/15'), `Missing exam date reverse-pace label: ${paceTxt}`);
assert.ok(!paceTxt.includes('FSRS') && !paceTxt.includes('null') && !paceTxt.includes('undefined'), `Jargon or null leaked: ${paceTxt}`);

console.log('phase-167-exam-date-forgetting-curve-prints: PASS', {
  g3New: planBase.newPrintsRemaining,
  g3Review: planBase.reviewPrintsRemaining,
  g3Total: planBase.totalPrintsRemaining,
  g3Daily: planBase.dailyRecommendedPrints,
  g5New: planG5.newPrintsRemaining
});
