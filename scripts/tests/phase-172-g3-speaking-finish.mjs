// Phase 172 regression test: Grade 3 speaking finish (interview Q4/Q5 + email
// reverse-question instant speaking) auto-nav wiring & audit-guard badge metric.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/eiken/g3-speaking-finish.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');

// --- wiring: loaded in index.html after auto-nav registry, cached in sw.js ---
assert.ok(indexHtml.includes('src="./js/eiken/g3-speaking-finish.js"'), 'index.html loads g3-speaking-finish.js');
assert.ok(
  indexHtml.indexOf('auto-nav-plugins.js') < indexHtml.indexOf('g3-speaking-finish.js'),
  'g3-speaking-finish.js loads after auto-nav-plugins.js (registry exists)'
);
assert.ok(swJs.includes("'./js/eiken/g3-speaking-finish.js'"), 'sw.js ASSETS includes g3-speaking-finish.js');
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(!/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(src), 'no UTC date slice');

// --- load module in a fake window ---
const store = new Map();
const registered = [];
const sandbox = {
  console,
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  EigoFlowAutoNavHooks: {
    register(fn) { registered.push(fn); },
  },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const api = sandbox.EigoFlowG3SpeakingFinish;
assert.ok(api, 'exports EigoFlowG3SpeakingFinish');
assert.equal(registered.length, 1, 'registers exactly one auto-nav plugin');

// --- data integrity: 12 prompts, 6 interview + 6 email, all fields present ---
assert.equal(api.PROMPTS.length, 12, '12 prompts total');
assert.equal(api.PROMPTS.filter((p) => p.kind === 'interview').length, 6, '6 interview prompts');
assert.equal(api.PROMPTS.filter((p) => p.kind === 'email').length, 6, '6 email prompts');
const ids = new Set(api.PROMPTS.map((p) => p.id));
assert.equal(ids.size, 12, 'prompt ids unique');
for (const p of api.PROMPTS) {
  assert.ok(p.q && p.hint && p.frame && p.model, `prompt ${p.id} has q/hint/frame/model`);
}

// --- pickSession: 5 questions, unmastered first ---
const fresh = api.pickSession({ mastered: {}, sessions: 0 }, 100);
assert.equal(fresh.length, 5, 'session has 5 prompts');
const almostDone = { mastered: {}, sessions: 3 };
for (const p of api.PROMPTS.slice(0, 10)) almostDone.mastered[p.id] = '2026-12-01';
const picked = api.pickSession(almostDone, 100);
const unmasteredIds = api.PROMPTS.slice(10).map((p) => p.id);
assert.ok(
  unmasteredIds.every((id) => picked.some((p) => p.id === id)),
  'unmastered prompts are picked before mastered ones'
);
assert.equal(api.masteredCount(almostDone), 10, 'masteredCount counts mastered prompts');

// --- buildCard gating: grade 3 only, slot 3 only, rotation day only ---
const baseCtx = { tg: '3', todayPrintDone: 3, dayIndex: 100, silent: false, actions: {} };
// dayIndex 100 % 3 === 1 -> rotation day
const card = api.buildCard(baseCtx);
assert.ok(card, 'card offered on rotation day at slot 3 for grade 3');
assert.equal(card.id, 'p172_g3_speaking_finish');
assert.equal(card.slotRole, 'output');
assert.ok(card.priority > 68, 'priority beats study-order slot card (68) on rotation day');
assert.ok(card.badge.includes('4枚目'), 'badge number derived from todayPrintDone + 1 (4枚目)');
assert.equal(api.buildCard({ ...baseCtx, tg: '5' }), null, 'not offered for grade 5');
assert.equal(api.buildCard({ ...baseCtx, tg: '4' }), null, 'not offered for grade 4');
assert.equal(api.buildCard({ ...baseCtx, todayPrintDone: 2 }), null, 'not offered outside slot 3');
const wrappedCard = api.buildCard({ ...baseCtx, todayPrintDone: 8 });
assert.ok(wrappedCard && wrappedCard.id === 'p172_g3_speaking_finish', 'slot wraps every 5 prints (done 8 = slot 3)');
assert.equal(api.buildCard({ ...baseCtx, dayIndex: 99 }), null, 'not offered on non-rotation day (99 % 3 === 0)');
assert.equal(api.buildCard({ ...baseCtx, dayIndex: 101 }), null, 'not offered on non-rotation day (101 % 3 === 2)');

// silent mode still offered (voice/silent both supported)
const silentCard = api.buildCard({ ...baseCtx, silent: true });
assert.ok(silentCard, 'card offered in silent mode');
assert.ok(silentCard.desc.includes('声なし'), 'silent-mode desc explains text-only flow');

// done-today suppresses the card
const d = new Date();
const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
store.set('eigo_flow_autonav_done_v1', JSON.stringify({ date: today, doneIds: ['p172_g3_speaking_finish'] }));
assert.equal(api.buildCard(baseCtx), null, 'suppressed after done today');
store.delete('eigo_flow_autonav_done_v1');

// --- audit-guard CI improvement: hardcoded print-badge metric ---
const guard = await import(path.join(repoRoot, 'scripts/audit-guard.mjs'));
assert.equal(typeof guard.checkHardcodedPrintBadges, 'function', 'audit-guard exports checkHardcodedPrintBadges');
const fake = guard.checkHardcodedPrintBadges([
  { name: 'a.js', content: "badge: '🎙️ 4枚目・本番アウトプット'" },
  { name: 'b.js', content: "badge: '🎙️ ' + (slot + 1) + '枚目・本番アウトプット'" },
]);
assert.equal(fake.total, 1, 'counts only hardcoded badge numbers, not derived ones');
assert.equal(fake.errors.length, 1, 'hardcoded badge is a hard error since the badge-fix PR');
assert.equal(fake.warnings.length, 0, 'no longer a tracked warning');

console.log('PASS: Phase 172 G3 speaking finish wiring, gating, data, and badge-metric guard');
