import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Load js/home/app-core-modals.js and verify pickTodayGrammarCore
const cmSrc = (read('js/home/app-core-modals.js') + '\n' + read('js/home/core-logic-modal.js'));
const sandbox = { window: {} };
sandbox.global = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(cmSrc, sandbox);
assert.equal(typeof (sandbox.window.EigoFlowCoreModals || sandbox.EigoFlowCoreModals).pickTodayGrammarCore, 'function', 'pickTodayGrammarCore must be exported');

const mockCL = {
  GRAMMAR_CORES: [
    { id: 'be_verb', title: 'be動詞の基本', grade: '5', core: 'イコール' },
    { id: 'past_tense', title: '過去形', grade: '4', core: '昔のこと' },
    { id: 'present_perfect', title: '現在完了', grade: '3', core: '過去から今' },
  ],
};

// Priority 1: weakness category match
const p1 = (sandbox.window.EigoFlowCoreModals || sandbox.EigoFlowCoreModals).pickTodayGrammarCore(mockCL, {}, { preferredCategory: '現在完了', grade: '5' });
assert.equal(p1.item.id, 'present_perfect', 'preferredCategory should take top priority');
assert.ok(p1.reason.includes('現在完了'), 'reason must explain the selected grammar');
assert.ok(!/(FSRS|忘却曲線|安定度)/.test(p1.reason), 'reason must not expose internal jargon');

// Priority 2: target grade uncleared
const p2 = (sandbox.window.EigoFlowCoreModals || sandbox.EigoFlowCoreModals).pickTodayGrammarCore(mockCL, {}, { grade: '4' });
assert.equal(p2.item.id, 'past_tense', 'target grade uncleared item should be picked');

// Priority 3: fallback to any uncleared (grade 5 -> 4 -> 3)
const p3 = (sandbox.window.EigoFlowCoreModals || sandbox.EigoFlowCoreModals).pickTodayGrammarCore(mockCL, { past_tense: '2026-12-10' }, { grade: '4' });
assert.equal(p3.item.id, 'be_verb', 'should fall back to lowest-grade uncleared item');

// Priority 4: all cleared -> oldest cleared date
const p4 = (sandbox.window.EigoFlowCoreModals || sandbox.EigoFlowCoreModals).pickTodayGrammarCore(
  mockCL,
  { be_verb: '2026-12-15', past_tense: '2026-12-10', present_perfect: '2026-12-12' },
  { grade: '5' }
);
assert.equal(p4.item.id, 'past_tense', 'when all cleared, oldest cleared item should be picked');

// 2. Verify UI anchors for Issue #154
assert.ok(cmSrc.includes('p154TodayGrammarReason'), 'single-item 1-line reason banner must exist');
assert.ok(cmSrc.includes('btnShowAllGrammarCores'), 'secondary toggle button for full list must exist');
assert.ok(cmSrc.includes('次のおすすめへすすむ'), 'quiz completion must have next-recommendation CTA');

const appSrc = read('js/app.js');
assert.ok(appSrc.includes('p107OpenCoreLogicModal(initialTab, focusId, opts)'), 'app.js must forward opts');
assert.ok(appSrc.includes("openCoreLogic: (tab, opts)"), 'openCoreLogic action must forward opts');

const coachSrc = read('js/core/study-coach.js');
assert.ok(coachSrc.includes('singleMode: true'), 'study-coach.js must open grammar guide in singleMode');
assert.ok(coachSrc.includes('preferredCategory: analysis.topCategory'), 'weakness_core_logic must pass preferredCategory');

// 3. Version parity (>= v167) and module size guard
const swSrc = read('sw.js');
const swMatch = swSrc.match(/eigo-flow-v(\d+)/);
const appMatch = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swMatch && appMatch && swMatch[1] === appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 167, 'version must be >= v167');

const jsDir = path.join(root, 'js');
const jsFiles = (function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(jsDir);
for (const file of jsFiles) {
  const bytes = fs.statSync(path.join(jsDir, file)).size;
  assert.ok(bytes < 100 * 1024, 'js/' + file + ' exceeds 100 KiB');
}
assert.ok(fs.statSync(path.join(jsDir, 'kumon/kumon-promotion.js')).size <= 82 * 1024, 'kumon-promotion.js <= 82 KiB');
assert.ok(fs.existsSync(path.join(jsDir, 'vocab/study-order.js')), 'study-order.js must remain intact');

console.log('phase-206-grammar-guide-issue154: PASS (v' + swMatch[1] + ', pickTodayGrammarCore 4-tier priority + single-item UI verified)');
