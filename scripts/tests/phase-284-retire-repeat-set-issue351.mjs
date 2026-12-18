import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const kumonCoreSrc = fs.readFileSync(path.join(root, 'js/kumon/app-kumon-core.js'), 'utf8');
const focusHomeSrc = fs.readFileSync(path.join(root, 'js/home/focus-home-plan.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/home/app-focus-home.js'), 'utf8');
const eikenRunSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-run.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 1. Version parity >= v230
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(Number(swVer.slice(1)) >= 230, 'Expected version >= v230');

// 2. Zero UI/code references to retired repeat-set feature in app files
for (const [name, src] of [
  ['index.html', indexHtml],
  ['js/kumon/app-kumon-core.js', kumonCoreSrc],
  ['js/home/app-focus-home.js', focusHomeSrc],
  ['js/eiken/app-eiken-run.js', eikenRunSrc],
]) {
  assert.ok(!src.includes('まるごとやり直し'), `Retired label found in ${name}`);
  assert.ok(!src.includes('セット丸ごとやり直し'), `Retired label found in ${name}`);
}

// 3. Home priority must not have repeat_set interrupt, while keeping weak revenge priority
assert.ok(!focusHomeSrc.includes("primaryId = 'repeat_set'"), 'repeat_set interrupt must be removed from home');
assert.ok(!focusHomeSrc.includes('ctx.repeatSet && ctx.repeatSet.count'), 'ctx.repeatSet home branch must be removed');
assert.ok(/苦手リベンジ(?:（\$\{[^}]+\}問）)?をはじめる/.test(focusHomeSrc), 'Weak revenge CTA must remain intact on home');

// 4. Eiken run must not queue repeat sets on < 80%
assert.ok(!eikenRunSrc.includes('p116QueueRepeatSet(app.EK.grade'), 'app-eiken-run must not queue repeat sets');

// 5. Runtime unit test of app-kumon-core repeat-set stubs & D-grade message + legacy localStorage compat
const sandbox = { window: {}, console, Date };
vm.createContext(sandbox);
vm.runInContext(kumonCoreSrc, sandbox);
const toasts = [];
const legacyState = {
  repeatSetMap: {
    '3': { title: 'legacy', ids: ['q1', 'q2', 'q3'], queuedDate: '2026-12-01', at: 1 },
    '5': { title: 'legacy5', ids: ['q4'], queuedDate: '2026-12-01', at: 1 }
  }
};
const mod = sandbox.window.EigoFlowKumonCore.create({
  getLocalDateStr: () => '2026-12-17',
  KUMON_UNITS: [],
  EIKEN_EXAM_DATA: { '3': { vocab: [{ id: 'q1' }, { id: 'q2' }, { id: 'q3' }] } },
  $: () => null,
  el: () => ({}),
  saveData: () => {},
  sfx: { tap: () => {} },
  toast: (m) => toasts.push(m),
  showView: () => {},
  stopEikenTimer: () => {},
  openEikenStage: () => {},
  kmState: () => legacyState,
  state: {}
});

// Even with legacy repeatSetMap present, p116GetPendingRepeatSet must return null and preserve legacy data
assert.equal(mod.p116GetPendingRepeatSet('3', false), null);
assert.equal(mod.p116GetPendingRepeatSet('3', true), null);
assert.equal(mod.p116GetPendingRepeatSet('5', true), null);
assert.equal(legacyState.repeatSetMap['3'].ids.length, 3, 'Legacy localStorage record must stay intact');

// Queueing must be a no-op
assert.equal(mod.p116QueueRepeatSet('4', 'test', ['a', 'b']), false);
assert.equal(legacyState.repeatSetMap['4'], undefined);

// Starting repeat set drill must not launch drill and must guide to weak revenge
assert.equal(mod.p116StartRepeatSetDrill('3'), false);
assert.ok(toasts.some(t => t.includes('苦手リベンジ')), 'Toast should guide learner to 苦手リベンジ');

// D-grade evaluation must guide to 苦手リベンジ without retired label
const dGrade = mod.p116EvaluateKumonGrade(70, 10000, 12000);
assert.equal(dGrade.grade, 'D');
assert.ok(dGrade.badge.includes('苦手リベンジ') && !dGrade.badge.includes('まるごとやり直し'));
assert.ok(dGrade.desc.includes('苦手リベンジ') && !dGrade.desc.includes('まるごとやり直し'));

// 6. Lightweight CI guard: prevent accidental single-$ class selector typos like $('.foo') in js/app-*.js
const jsDir = path.join(root, 'js');
for (const f of fs.readdirSync(jsDir)) {
  if (!f.startsWith('app-') || !f.endsWith('.js')) continue;
  const src = fs.readFileSync(path.join(jsDir, f), 'utf8');
  const bad = src.match(/[^$]\$\(['"]\./g);
  assert.equal(bad, null, `Found single-$ class selector typo in js/${f}: ${bad}`);
}

console.log('PASS: phase-284-retire-repeat-set-issue351');
