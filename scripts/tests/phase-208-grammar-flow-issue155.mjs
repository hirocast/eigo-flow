import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const store = {};
const mockStorage = {
  getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
};

const cmSrc = (read('js/home/app-core-modals.js') + '\n' + read('js/home/core-logic-modal.js'));
const sandbox = { window: {}, localStorage: mockStorage };
sandbox.global = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(cmSrc, sandbox);
const api = sandbox.window.EigoFlowCoreModals || sandbox.EigoFlowCoreModals;

// 1. Quiz vs practice duplicate avoidance
api.recordCoreQuizSeen('past_tense', [
  { id: 'q_core_1', q: 'I (   ) to the park yesterday.' },
], '2026-12-16');

const practicePool = [
  { id: 'p1', q: 'I (   ) to the park yesterday.' }, // duplicate text
  { id: 'p2', q: 'She (   ) a book last night.' },   // distinct
];
const filtered = api.filterPracticeDuplicates(practicePool);
assert.equal(filtered.length, 1, 'duplicate question from Core Logic quiz must be excluded from practice');
assert.equal(filtered[0].id, 'p2', 'non-duplicate practice question must remain');

// Fallback when all items would be excluded
const allDup = [{ id: 'q_core_1', q: 'I (   ) to the park yesterday.' }];
assert.equal(api.filterPracticeDuplicates(allDup).length, 1, 'must fall back to original pool if all items duplicate');

// 2. Practice grammar miss -> next-day ② queue (untagged ignored)
assert.equal(api.recordPracticeGrammarMiss({ id: 'u1', q: 'no tag' }, 'eiken', '2026-12-16'), false, 'untagged item should be ignored');
assert.equal(api.recordPracticeGrammarMiss({ id: 'g1', grammarTag: '現在完了' }, 'mock', '2026-12-16'), true, 'tagged miss should be recorded');
assert.equal(api.getNextDayGrammarMisses('2026-12-16').length, 0, 'same-day miss must not trigger on same day');
const nextDay = api.getNextDayGrammarMisses('2026-12-17');
assert.equal(nextDay.length, 1, 'miss from previous day must trigger next day');
assert.equal(nextDay[0].tag, '現在完了');
assert.equal(nextDay[0].source, 'mock');

// 3. Mastery separation & wiring anchors
assert.ok(cmSrc.includes('understandingOnly: true'), 'Core Logic quiz must mark understandingOnly: true');
assert.ok(cmSrc.includes('countsForMastery: false'), 'Core Logic quiz must mark countsForMastery: false');
assert.ok((read('js/eiken/app-eiken-core.js') + '\n' + read('js/eiken/eiken-svg-scenes.js')).includes('filterPracticeDuplicates'), 'app-eiken-core.js must call filterPracticeDuplicates');
assert.ok((read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js')).includes('recordPracticeGrammarMiss'), 'app-eiken-study.js must call recordPracticeGrammarMiss');
assert.ok(read('js/core/study-coach.js').includes('nextday_practice_grammar_core'), 'study-coach.js must register nextday_practice_grammar_core');

// 4. Version parity (>= v168) & module size guard
const swSrc = read('sw.js');
const appSrc = read('js/app.js');
const swMatch = swSrc.match(/eigo-flow-v(\d+)/);
const appMatch = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/);
assert.ok(swMatch && appMatch && swMatch[1] === appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 168, 'version must be >= v168');

const jsDir = path.join(root, 'js');
const jsFiles = (function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(jsDir);
for (const file of jsFiles) {
  const bytes = fs.statSync(path.join(jsDir, file)).size;
  assert.ok(bytes < 100 * 1024, 'js/' + file + ' exceeds 100 KiB');
}
assert.ok(fs.statSync(path.join(jsDir, 'kumon/kumon-promotion.js')).size <= 82 * 1024, 'kumon-promotion.js <= 82 KiB');
assert.ok(fs.existsSync(path.join(jsDir, 'vocab/study-order.js')), 'study-order.js must remain intact');

console.log('phase-208-grammar-flow-issue155: PASS (v' + swMatch[1] + ', dedup + next-day grammar review + mastery separation verified)');
