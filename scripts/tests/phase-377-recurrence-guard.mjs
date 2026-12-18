import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

// 1. word-episodes-*.js must not contain standalone be-less idiom collocations
// (reading-vocab-bridge.js is intentionally excluded due to passage substring matching)
const dataDir = path.join(root, 'js', 'data');
const episodeFiles = fs.readdirSync(dataDir).filter((f) => /^word-episodes-.*\.js$/.test(f)).sort();
assert.ok(episodeFiles.length > 0, 'word-episodes-*.js files must exist');

const beLessIdiomRe = /['"](interested in music|good at math|bad at math|full of dust)['"]/;
for (const file of episodeFiles) {
  const src = fs.readFileSync(path.join(dataDir, file), 'utf8');
  assert.ok(
    !beLessIdiomRe.test(src),
    `${file} contains a standalone be-less idiom collocation (should include leading "be ")`
  );
}

// 2. js/core/debug-tools.js readonly mode invariants & extended deep links
const debugSrc = read('js/core/debug-tools.js');
assert.ok(debugSrc.includes('eigo-readonly-mode'), 'debug-tools.js must keep eigo-readonly-mode class');
assert.ok(debugSrc.includes('--p478-readonly-bar-h'), 'debug-tools.js must keep --p478-readonly-bar-h .topbar offset');
assert.ok(debugSrc.includes('syncReadonlySaveCopy'), 'debug-tools.js must keep readonly auto-save copy replacement');

// Execute debug-tools.js in a minimal VM to verify SUPPORTED_SCREENS & navigateToDeepLink behavior
const sandbox = {
  console,
  URLSearchParams,
  setTimeout,
  clearTimeout,
  window: null,
  document: null,
  location: { href: 'https://example.com/', search: '', pathname: '/' }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(debugSrc, sandbox, { filename: 'js/core/debug-tools.js' });

const dt = sandbox.EigoFlowDebugTools;
assert.ok(dt && Array.isArray(dt.SUPPORTED_SCREENS), 'EigoFlowDebugTools.SUPPORTED_SCREENS must be exposed');
for (const sc of ['spell', 'grammar-guide', 'word-episodes', 'leech']) {
  assert.ok(dt.SUPPORTED_SCREENS.includes(sc), `SUPPORTED_SCREENS must include "${sc}"`);
}

// Verify navigation wiring for the 4 new deep links
const calls = [];
const mockApp = {
  ekGrade: '3',
  showView: (v) => calls.push(['showView', v]),
  p66StartWritingSpellDojo: () => calls.push(['spell']),
  p107OpenCoreLogicModal: (tab, id) => calls.push(['core', tab, id]),
  p106OpenLeechModal: (g) => calls.push(['leech', g])
};

assert.equal(dt.navigateToDeepLink(mockApp, { screen: 'spell', grade: '3' }), true);
assert.equal(dt.navigateToDeepLink(mockApp, { screen: 'grammar-guide', grade: '4', id: 'g4_test' }), true);
assert.equal(dt.navigateToDeepLink(mockApp, { screen: 'word-episodes', grade: '5', id: 'apple' }), true);
assert.equal(dt.navigateToDeepLink(mockApp, { screen: 'leech', grade: '3' }), true);

assert.deepEqual(calls, [
  ['showView', 'viewEiken'],
  ['spell'],
  ['core', 'grammar', 'g4_test'],
  ['core', 'word', 'apple'],
  ['leech', '3']
]);

// 3. js/eiken/app-writing-accent.js must not reintroduce duplicate p582-key-enter button
const writingSrc = read('js/eiken/app-writing-accent.js');
assert.ok(!writingSrc.includes('p582-key-enter'), 'app-writing-accent.js must not contain duplicate p582-key-enter button');

// 4. js/core/answer-feedback.js must recognise compact speed badges
const feedbackSrc = read('js/core/answer-feedback.js');
assert.ok(feedbackSrc.includes('秒・初見クリア'), 'answer-feedback.js must recognise 秒・初見クリア speed badge');
assert.ok(feedbackSrc.includes('秒・スラスラ正解'), 'answer-feedback.js must recognise 秒・スラスラ正解 speed badge');

console.log('recurrence-guard: OK');
