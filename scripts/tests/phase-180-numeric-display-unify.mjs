// Phase 180 regression test: numeric displays unified on the print
// bundle. Before this phase "今日 0/15問" appeared in three places and
// result CTAs ("次のプリントへ進む（5/5枚目）") read as contradicting
// home ("3/5・次4枚目") (Phase 179 strict audit). The plugin relabels
// two pills (no display/button added) and rewrites CTA fractions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8');
const pluginSrc = read('js/home/numeric-display-unify.js');
const indexHtml = read('index.html');
const swJs = read('sw.js');
const appBundleSrc = [
  read('js/app.js'),
  ...(function walkJsNonData(d, p = '') { const r = []; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) { if (!p && e.name === 'data') continue; r.push(...walkJsNonData(path.join(d, e.name), p ? p + '/' + e.name : e.name)); } else if (e.name.endsWith('.js')) r.push(p ? p + '/' + e.name : e.name); } return r; })(path.join(repoRoot, 'js')).filter((n) => /^app-.*\.js$/.test(path.basename(n))).sort().map((n) => read(`js/${n}`))
].join('\n');

// --- wiring + safety invariants ---
for (const sym of ['unifyHeaderStreak', 'todayPrintPillText', 'unifyNextPrintText', 'p116GetDailyPrintStats', 'MutationObserver']) {
  assert.ok(pluginSrc.includes(sym), `plugin contains ${sym}`);
}
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(pluginSrc), 'no confirm()/alert()');
assert.ok(!/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(pluginSrc), 'no UTC date slice');
assert.ok(Buffer.byteLength(pluginSrc, 'utf8') < 100 * 1024, 'split JS under 100KB');
assert.ok(indexHtml.includes('./js/home/numeric-display-unify.js'), 'index.html loads plugin');
assert.ok(swJs.includes("'./js/home/numeric-display-unify.js'"), 'sw.js precaches plugin');
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
assert.ok(swVer, 'sw.js cache version present');
assert.ok(read('js/app.js').includes(`EIGO_FLOW_VERSION = '${swVer}'`), 'app.js version matches sw.js');
assert.ok(
  indexHtml.indexOf('numeric-display-unify.js') < indexHtml.indexOf('./js/app.js'),
  'plugin loads before app.js so the observer is armed first'
);

// --- 0/15 question count now lives only in the stats area; legacy hidden #simpleHeroCard/#nsTodayPill removed in Stage 2 ---
assert.equal((indexHtml.match(/0\/15/g) || []).length, 1, 'exactly one 0/15 display left');
assert.ok(indexHtml.includes('id="stToday">0/15<'), 'the remaining one is the stats figure');
assert.ok(!indexHtml.includes('id="simpleHeroCard"') && !indexHtml.includes('id="nsTodayPill"'), 'legacy hidden hero pill removed');
assert.ok(
  appBundleSrc.includes('今日 ${todayDoneShown}/${todayGoal}枚（試験日逆算の目安）'),
  'Focus Home pill shows reverse-calc quota as main display (Phase 184)'
);

// --- pure rewrite functions ---
const sandbox = { console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(pluginSrc, sandbox);
const u = sandbox.EigoFlowNumericDisplayUnify;
assert.ok(u, 'exports EigoFlowNumericDisplayUnify');
assert.equal(u.unifyHeaderStreak('🔥 連続 3日 | 今日 7/15'), '🔥 連続 3日', 'header keeps streak only');
assert.equal(u.unifyHeaderStreak('🔥 連続 3日'), '🔥 連続 3日', 'already unified is unchanged');
assert.equal(
  u.todayPrintPillText({ done: 3, goal: 5 }),
  '📚 今日のプリント 3/5枚・次は4枚目',
  'hero pill matches home bundle wording'
);
assert.equal(
  u.todayPrintPillText({ done: 5, goal: 5 }),
  '🎉 今日の目安クリア！',
  'goal reached without overflow fraction (Phase 184)'
);
assert.equal(u.todayPrintPillText(null), null, 'no stats, no rewrite');
assert.equal(
  u.unifyNextPrintText('★ おすすめ本線 ▶ 次のプリントへ進む（5/5枚目）'),
  '★ おすすめ本線 ▶ 次のプリントへ進む（次は5枚目・今日4/5枚完了）',
  'result CTA agrees with home count'
);
assert.equal(
  u.unifyNextPrintText('▶ 4/5枚目をはじめる：単語'),
  '▶ 次は4枚目（今日3/5枚完了）をはじめる：単語',
  'home CTA agrees with bundle'
);
const once = u.unifyNextPrintText('次のプリントへ進む（5/5枚目）');
assert.equal(u.unifyNextPrintText(once), once, 'rewrite is idempotent');
assert.equal(u.unifyNextPrintText('★ おすすめ本線 ▶ 次のプリントへ進む'), '★ おすすめ本線 ▶ 次のプリントへ進む', 'plain CTA untouched');

// --- [NUMERIC-DISPLAY] guard: cap tightened 3 -> 1 and it fires ---
const guard = await import(path.join(repoRoot, 'scripts/audit-guard.mjs'));
assert.equal(guard.TODAY_QUESTION_DISPLAY_CAP, 1, 'cap tightened to 1 after unification');
const current = guard.checkNumericDisplayInventory(indexHtml, [
  { name: 'numeric-display-unify.js', content: pluginSrc },
]);
assert.equal(current.errors.length, 0, 'current displays pass: ' + current.errors.join(' | '));
assert.equal(current.todayQuestionDisplays, 1, 'counts the single remaining 0/15');
const regrown = guard.checkNumericDisplayInventory(indexHtml + '<span>今日 0/15問</span>', []);
assert.equal(regrown.wired, false, 'a second 0/15 display is rejected');
assert.ok(regrown.errors.some((e) => e.includes('[NUMERIC-DISPLAY]')), 'tagged [NUMERIC-DISPLAY]');
const hardcoded = guard.checkNumericDisplayInventory('', [
  { name: 'x.js', content: "b.textContent = '次のプリントへ進む（5/5枚目）';" },
]);
assert.equal(hardcoded.wired, false, 'hardcoded next-print fraction is rejected');

console.log('PASS: Phase 180 numeric display unify (print bundle primary, CTA agreement, guard cap 1)');
