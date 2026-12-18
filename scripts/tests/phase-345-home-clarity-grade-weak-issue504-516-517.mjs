import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const unifyJs = fs.readFileSync(path.join(repoRoot, 'js/home/numeric-display-unify.js'), 'utf8');
const coachJs = fs.readFileSync(path.join(repoRoot, 'js/core/study-coach.js'), 'utf8');
const focusHomeJs = fs.readFileSync(path.join(repoRoot, 'js/home/focus-home-plan.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/home/app-focus-home.js'), 'utf8');
const eikenCoreJs = (fs.readFileSync(path.join(repoRoot, 'js/eiken/app-eiken-core.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/eiken/eiken-svg-scenes.js'), 'utf8'));
const coreModalsJs = (fs.readFileSync(path.join(repoRoot, 'js/home/app-core-modals.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/home/core-logic-modal.js'), 'utf8'));

// 1. Version parity >= v292
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version must match');
assert.ok(Number(swVer.slice(1)) >= 292, `Expected >= v292, got ${swVer}`);

// 2. Issue #517 & #504: Home numeric deduplication + contradictory milestone sentence collapse
{
  const sb = { window: {}, console };
  sb.window = sb;
  vm.runInNewContext(unifyJs, sb);
  const { dedupeHomeProgressAndGoal } = sb.EigoFlowNumericDisplayUnify;

  const makeLeaf = (text) => ({ textContent: text, children: [], style: { display: '' } });
  const pillOverall = makeLeaf('🎯 全体の進捗 約19%（5級・復習の予測込み）');
  const dupOverall = makeLeaf('全体の進捗 約19%（復習の予測込み）');
  const msLine = makeLeaf('次の節目「基礎固め（20%）」まであと約 4枚（あと約2枚で 20%へ前進）');
  const gain1 = makeLeaf('✨ 積み上げ実績：今日 +335問 ・ 図鑑 3枚 ・ 連続 3日');
  const gain2 = makeLeaf('✨ 積み上げ実績：今日 +335問 ・ 図鑑 3枚 ・ 連続 3日');
  const hdrStreak = makeLeaf('🔥 連続3日');
  const allNodes = [pillOverall, dupOverall, msLine, gain1, gain2];
  const homeRoot = { querySelectorAll: () => allNodes };
  const fakeDoc = {
    getElementById: (id) => (id === 'viewHome' ? homeRoot : (id === 'hdrStreak' ? hdrStreak : null)),
    querySelector: () => null,
    querySelectorAll: () => []
  };
  dedupeHomeProgressAndGoal(fakeDoc, null);

  assert.equal(pillOverall.style.display, '', 'First overall progress pill must remain visible');
  assert.equal(dupOverall.style.display, 'none', 'Duplicate overall progress node must be hidden');
  assert.equal(msLine.textContent, '次の節目「基礎固め（20%）」まであと約 2枚', 'Contradictory milestone print count must collapse to single value');
  assert.ok(!/連続\s*3日/.test(gain1.textContent), `Duplicate streak must be stripped from gain line, got: ${gain1.textContent}`);
  assert.equal(gain2.style.display, 'none', 'Second duplicate gain line must be hidden');
}

// 3. Issue #516: Grade 5 home must NOT surface Grade 3 writing weaknesses ("意見論述 主張（構成）")
{
  const sb = {
    window: {},
    localStorage: { getItem: () => null, setItem: () => {} },
    console
  };
  sb.window = sb;
  vm.runInNewContext(coachJs, sb);
  const { analyzeWeaknessForCoreLogic } = sb.EigoFlowCoreLogicNav;
  const g3OnlyMistakes = [
    { category: '意見論述 主張（構成）', detail: '理由が1つ不足', grade: '3' },
    { category: '意見論述 主張（構成）', detail: '語数不足', grade: '3' }
  ];
  const resG5 = analyzeWeaknessForCoreLogic(g3OnlyMistakes, '5');
  assert.equal(resG5.shouldTrigger, false, 'Grade 5 must not trigger on Grade 3 writing weaknesses');
  const resG3 = analyzeWeaknessForCoreLogic(g3OnlyMistakes, '3');
  assert.equal(resG3.shouldTrigger, true, 'Grade 3 should still trigger on Grade 3 weaknesses');
}

// 4. Issue #504 & #516 & #517 copy & routing guards
assert.ok(unifyJs.includes('追加で練習する（任意・次は$1枚目）'), 'Extra practice summary must clarify 次はN枚目 at runtime');
assert.ok(focusHomeJs.includes('いまは${tg}級を学習中'), 'Exam date badge on non-G3 must clarify current grade vs Grade 3 exam date');
assert.ok(focusHomeJs.includes("primaryId = 'g3vocab'"), 'Grade 3 5-sheet cycle must mix vocab into non-revenge slots');
assert.ok(eikenCoreJs.includes("ekPart504 === 'g3_careless'"), 'Careless drill must not chain into revenge or mislabel as 新規');
assert.ok(coreModalsJs.includes('から土台を固めよう'), 'Grammar guide must explain connection when foundational core is shown first');

console.log('PASS phase-345-home-clarity-grade-weak-issue504-516-517.mjs');
