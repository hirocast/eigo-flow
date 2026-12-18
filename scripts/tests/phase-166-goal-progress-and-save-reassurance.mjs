import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const promoPath = path.join(root, 'js', 'kumon/kumon-promotion.js');
const promoSrc = fs.readFileSync(promoPath, 'utf8');

// 1. Size & source invariants
const sizeKB = Buffer.byteLength(promoSrc, 'utf8') / 1024;
assert.ok(sizeKB < 80, `js/kumon/kumon-promotion.js must stay under 80 KB (got ${sizeKB.toFixed(1)} KB)`);
assert.ok(promoSrc.includes('computeGoalProgressSnapshot'), 'Must define computeGoalProgressSnapshot');
assert.ok(promoSrc.includes('renderGoalProgressAndSaveCard'), 'Must define renderGoalProgressAndSaveCard');
assert.ok(promoSrc.includes('installSaveReassuranceHook'), 'Must define installSaveReassuranceHook');

// 2. Minimal mock DOM for behavioral verification
let historyOpened = 0;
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
    classList: {
      contains(cls) {
        return String(node.className || '').split(/\s+/).includes(cls);
      }
    },
    setAttribute(k, v) { node['_' + k] = v; },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    click() { (listeners.click || []).forEach(fn => fn()); },
    appendChild(child) {
      child.parentNode = node;
      children.push(child);
      return child;
    },
    prepend(child) {
      child.parentNode = node;
      children.unshift(child);
      return child;
    },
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
    set innerHTML(v) {
      if (v === '') children.length = 0;
    },
    get innerHTML() { return ''; }
  };
  return node;
}

function collectText(node) {
  let out = String(node.textContent || '');
  for (const c of (node.children || [])) {
    out += ' ' + collectText(c);
  }
  return out;
}

const body = makeEl('body');
const sprintCard = makeEl('div');
sprintCard.id = 'p50SprintCard';
const growthCard = makeEl('div');
growthCard.className = 'p67-growth-card';
const masteryBars = makeEl('div');
masteryBars.className = 'p67-mastery-bars';
growthCard.appendChild(masteryBars);
sprintCard.appendChild(growthCard);
body.appendChild(sprintCard);

const btnOpenHistory = makeEl('button');
btnOpenHistory.id = 'btnOpenHistory';
btnOpenHistory.addEventListener('click', () => { historyOpened++; });
body.appendChild(btnOpenHistory);

let currentStoreState = {
  updatedAt: new Date(2026, 11, 15, 13, 25, 0).getTime(),
  store: {
    activeProfileId: 'p_1',
    updatedAt: new Date(2026, 11, 15, 13, 25, 0).getTime(),
    profiles: {
      p_1: {
        stats: { todayCount: 152, streakDays: 2 },
        dojo: { s1: 1, s2: 1 },
        kumon: {
          targetGrade: '3',
          passed: { u1: true, u2: true },
          gradePassed: {},
          dailyPrintHistory: { '2026-12-14': 3, '2026-12-15': 3 },
          kotobaMastery: { reason: 3, opinion: 2, future: 2 },
          fsrsCards: { a: {}, b: {}, c: {}, d: {} }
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
    if (id === 'btnOpenHistory') return btnOpenHistory;
    if (id === 'ultraArtCount') return { textContent: '28/144' };
    return body.querySelector('#' + id);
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

vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data', 'core-ui-data.js'), 'utf8'), sandbox, { filename: 'js/data/core-ui-data.js' });
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'kumon/kumon-roadmap.js'), 'utf8'), sandbox, { filename: 'js/kumon/kumon-roadmap.js' });
vm.runInNewContext(promoSrc, sandbox, { filename: 'js/kumon/kumon-promotion.js' });

const ux = sandbox.EigoFlowHomeUx;
assert.ok(ux && typeof ux.computeGoalProgressSnapshot === 'function', 'EigoFlowHomeUx.computeGoalProgressSnapshot must be exported');

// A) Fresh learner snapshot (full-curriculum aligned: Step 1 基礎スタート)
const fresh = ux.computeGoalProgressSnapshot({ store: null, updatedAt: 0 }, 0);
assert.equal(fresh.stepIndex, 1);
assert.equal(fresh.overallPct, 0);
assert.equal(fresh.stepName, '基礎スタート');
assert.equal(fresh.nextStepName, '基礎固め');
assert.ok(fresh.printsToNext >= 50, `Fresh learner printsToNext should reflect full curriculum (got ${fresh.printsToNext})`);

// B) Early-stage active learner snapshot (28 arts + 6 prints -> realistic Step 1, NOT premature Step 3/4)
const snap1 = ux.computeGoalProgressSnapshot(currentStoreState, 28);
assert.equal(snap1.stepIndex, 1, `Early learner must stay in Step 1 基礎スタート (got Step ${snap1.stepIndex}, ${snap1.overallPct}%)`);
assert.equal(snap1.stepName, '基礎スタート');
assert.equal(snap1.nextStepName, '基礎固め');
assert.ok(snap1.overallPct >= 1 && snap1.overallPct <= 15, `Early learner overallPct must be realistic 1-15% (got ${snap1.overallPct}%)`);
assert.equal(snap1.savedTimeText, '13:25');

// Phase 185: 完了 = 新規完了 + 復習完了推定（累計プリント-新規完了）。
// 累計プリントが新規完了を超えた分が復習完了として進捗に加わる。
currentStoreState.store.profiles.p_1.kumon.dailyPrintHistory['2026-12-15'] += (snap1.completedPrints - snap1.printsDoneTotal + 1);
const snap2 = ux.computeGoalProgressSnapshot(currentStoreState, 28);
assert.equal(snap2.points, snap1.points + 10, 'Review print beyond new-done must add +10 goal points');
assert.ok(snap2.completedPrints === snap1.completedPrints + 1, 'completedPrints must increment by 1');

// C) Render card & verify text, zero null/undefined, and history button wiring
ux.renderGoalProgressAndSaveCard(growthCard);
const card = growthCard.querySelector('#p166GoalProgressCard');
assert.ok(card, '#p166GoalProgressCard must be rendered inside .p67-growth-card');
const fullText = collectText(card);
assert.ok(fullText.includes('英検3級 合格ロード'), `Missing roadmap heading: ${fullText}`);
assert.ok(fullText.includes('次の節目「基礎固め（20%）」まであと約'), `Missing next milestone text: ${fullText}`);
assert.ok(fullText.includes('自動保存済み（最終 13:25'), `Missing save reassurance timestamp: ${fullText}`);
assert.ok(!fullText.includes('null') && !fullText.includes('undefined'), `Literal null/undefined found: ${fullText}`);

const histBtn = card.querySelector('#btnP166OpenHistory');
assert.ok(histBtn, 'History button must exist');
histBtn.click();
assert.equal(historyOpened, 1, 'Clicking 履歴を見る must open history modal');

// D) Save sync hook triggers live save toast
assert.equal(typeof sandbox.eigoFlowScheduleSaveSync, 'function', 'Save reassurance hook must bind eigoFlowScheduleSaveSync');
sandbox.eigoFlowScheduleSaveSync();
const toast = body.querySelector('#p166SaveToast');
assert.ok(toast && toast.textContent.includes('記録を保存しました'), 'Save sync must show non-intrusive save confirmation toast');

console.log('phase-166-goal-progress-and-save-reassurance: PASS');
