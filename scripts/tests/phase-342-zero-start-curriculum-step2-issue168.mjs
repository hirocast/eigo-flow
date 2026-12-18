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
const cmSrc = fs.readFileSync(path.join(repoRoot, 'js/home/app-core-modals.js'), 'utf8');
const clSrc = fs.readFileSync(path.join(repoRoot, 'js/data/core-logic-data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/vocab/core-logic.js'), 'utf8');

// 1. Version sync >= v287
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(Number(swVer.slice(1)) >= 287, `Expected version >= v287, got ${swVer}`);

// 2. Load real GRAMMAR_CORES & EigoFlowCoreModals
const sb = { window: {}, globalThis: {}, console };
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(clSrc, sb);
vm.runInNewContext(cmSrc, sb);

const CL = sb.EIGO_FLOW_CORE_LOGIC;
const CM = sb.EigoFlowCoreModals;
assert.ok(CL && Array.isArray(CL.GRAMMAR_CORES) && CL.GRAMMAR_CORES.length >= 13, 'GRAMMAR_CORES must be loaded');
assert.ok(CM && CM.GRADE_PREREQ_GRAMMAR_ORDER, '#168 Step 2: GRADE_PREREQ_GRAMMAR_ORDER must be exported');

// 3. Verify 100% coverage & zero duplicates across Grades 5, 4, 3
const orderMap = CM.GRADE_PREREQ_GRAMMAR_ORDER;
const allListed = [...(orderMap['5'] || []), ...(orderMap['4'] || []), ...(orderMap['3'] || [])];
assert.equal(new Set(allListed).size, allListed.length, 'GRADE_PREREQ_GRAMMAR_ORDER must have no duplicate IDs');
const coreIds = CL.GRAMMAR_CORES.map((c) => c.id);
for (const id of coreIds) {
  assert.ok(allListed.includes(id), `GRAMMAR_CORES id "${id}" must appear in GRADE_PREREQ_GRAMMAR_ORDER`);
}

// 4. Zero-start 1-week simulation (no targetGrade): Grade 5 foundation -> Grade 4 prereq order -> Grade 3 prereq order
{
  const cleared = {};
  const pickedWeek = [];
  for (let day = 1; day <= 7; day++) {
    const res = CM.pickTodayGrammarCore(CL, cleared, {});
    assert.ok(res && res.item, `Day ${day} must pick a grammar core`);
    pickedWeek.push(res.item.id);
    cleared[res.item.id] = `2026-12-${String(10 + day).padStart(2, '0')}`;
  }
  assert.deepEqual(pickedWeek, [
    'articles',
    'past_distance',
    'modals',
    'conjunctions',
    'to_vs_ing',
    'if_when_present',
    'five_patterns'
  ], 'Zero-start 1-week sequence must progress strictly from Grade 5 -> Grade 4 prereqs -> Grade 3 foundation');
}

// 5. Zero-start Grade 3 target simulation: starts with five_patterns -> comparison -> passive -> present_perfect (not present_perfect first)
{
  const cleared = {};
  const g3Seq = [];
  for (let i = 0; i < 7; i++) {
    const res = CM.pickTodayGrammarCore(CL, cleared, { grade: '3' });
    g3Seq.push(res.item.id);
    cleared[res.item.id] = `2026-12-${String(10 + i).padStart(2, '0')}`;
  }
  assert.deepEqual(g3Seq, [
    'five_patterns',
    'comparison',
    'passive',
    'present_perfect',
    'indirect_q',
    'participle',
    'relative'
  ], 'Grade 3 zero-start must follow prerequisite curriculum order');
}

// 6. Recent miss preferredCategory still overrides prerequisite order
{
  const res = CM.pickTodayGrammarCore(CL, {}, { grade: '3', preferredCategory: '関係代名詞' });
  assert.equal(res.item.id, 'relative', 'preferredCategory must still take priority for miss rescue');
}

console.log('PASS phase-342-zero-start-curriculum-step2-issue168.mjs');
