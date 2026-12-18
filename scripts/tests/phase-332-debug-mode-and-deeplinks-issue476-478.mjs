import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const dbgSrc = read('js/core/debug-tools.js');
const appSrc = read('js/app.js');
const idxHtml = read('index.html');
const swSrc = read('sw.js');

// 1. Registration and safety guards
assert.ok(idxHtml.includes('./js/core/debug-tools.js'), 'index.html must load js/core/debug-tools.js');
assert.ok(swSrc.includes("'./js/core/debug-tools.js'"), 'sw.js ASSETS must precache ./js/core/debug-tools.js');
assert.ok(!dbgSrc.includes('confirm(') && !dbgSrc.includes('alert('), 'no confirm/alert in js/core/debug-tools.js');
assert.ok(!dbgSrc.includes('toISOString().slice(0, 10)'), 'no UTC date slice in js/core/debug-tools.js');
assert.ok(Buffer.byteLength(dbgSrc, 'utf8') < 100 * 1024, 'js/core/debug-tools.js < 100 KiB');
assert.ok(appSrc.includes('window.__EIGO_FLOW_READONLY__'), 'app.js saveData must respect __EIGO_FLOW_READONLY__');
assert.ok(appSrc.includes('window.EigoFlowDebugTools.init('), 'app.js must initialize EigoFlowDebugTools');

// 2. Unit test parseDeepLinkParams, buildDeepLinkUrl, getDebugStateSummary, navigateToDeepLink
const sb = { window: { location: { origin: 'https://hirocast.github.io', pathname: '/eigo-flow/', search: '' } }, URLSearchParams, Date, setTimeout };
sb.globalThis = sb.window;
vm.createContext(sb);
vm.runInContext(dbgSrc, sb, { filename: 'js/core/debug-tools.js' });

const DT = sb.window.EigoFlowDebugTools;
assert.ok(DT.SUPPORTED_SCREENS.includes('unit-step') && DT.SUPPORTED_SCREENS.includes('writing') && DT.SUPPORTED_SCREENS.includes('interview'));

const parsed = DT.parseDeepLinkParams('?screen=unit-step&grade=3&unit=present-perfect&step=5&readonly=1&debug=1');
assert.equal(parsed.screen, 'unit-step');
assert.equal(parsed.grade, '3');
assert.equal(parsed.unit, 'present-perfect');
assert.equal(parsed.step, 5);
assert.equal(parsed.readonly, true);
assert.equal(parsed.debug, true);

const builtUrl = DT.buildDeepLinkUrl('https://hirocast.github.io/eigo-flow/', { screen: 'writing', grade: '3', id: 'ew3_op_1' }, { readonly: true });
assert.ok(builtUrl.includes('screen=writing') && builtUrl.includes('grade=3') && builtUrl.includes('id=ew3_op_1') && builtUrl.includes('readonly=1'));

// Navigation routing tests
const calls = [];
const mockApp = {
  ekGrade: '3',
  kmState: () => ({ targetGrade: '3', eikenWeak: { ev3_1: 1 }, vocabWeak: { improve: { count: 1 } }, dailyPrintHistory: {} }),
  ekWeakMap: () => ({ ev3_1: 1 }),
  selectTargetGrade: (g) => calls.push('grade:' + g),
  showView: (v) => calls.push('view:' + v),
  startEikenWritingInterview: (grade, kind, opts) => calls.push(`wi:${grade}:${kind}:${(opts && (opts.promptId || opts.cardId)) || ''}`),
  startEikenPart: (part, ids, opts) => calls.push(`part:${part}:${(opts && opts.focusId) || (ids ? ids.join(',') : '')}`),
  p117OpenPatternDrill: (g, opts) => calls.push(`pattern:${g}:${opts.unitId || ''}:${opts.step || ''}`),
  openKotobaFlow: () => calls.push('kf'),
  startKotobaFlowRevenge: (g) => { calls.push('kfRev:' + g); return true; }
};

assert.equal(DT.navigateToDeepLink(mockApp, DT.parseDeepLinkParams('?screen=writing&grade=3&id=ew3_op_1')), true);
assert.ok(calls.includes('wi:3:writing:ew3_op_1'), 'writing deep link routes to writing prompt with grade');

assert.equal(DT.navigateToDeepLink(mockApp, DT.parseDeepLinkParams('?screen=unit-step&grade=3&unit=present-perfect&step=5')), true);
assert.ok(calls.includes('pattern:3:present-perfect:5'), 'unit-step deep link routes to pattern drill with unit & step');

assert.equal(DT.navigateToDeepLink(mockApp, DT.parseDeepLinkParams('?screen=vocab&grade=3&mode=revenge')), true);
assert.ok(calls.includes('kfRev:3'), 'vocab revenge deep link routes to startKotobaFlowRevenge');

assert.equal(DT.navigateToDeepLink(mockApp, DT.parseDeepLinkParams('?screen=eiken-order&grade=4&id=eo4_1')), true);
assert.ok(calls.includes('part:order:eo4_1'), 'eiken-order deep link routes to order part with item id');

const summary = DT.getDebugStateSummary(mockApp);
assert.equal(summary.targetGrade, '3');
assert.equal(summary.eikenWeakCount, 1);
assert.equal(summary.vocabWeakCount, 1);
assert.ok(summary.focusPlanReason.length > 0);
assert.ok(DT.getDebugLogs().length >= 4, 'navigation events recorded in debug log');

console.log('PASS: phase-332-debug-mode-and-deeplinks-issue476-478 (#476 デバッグモード＋#478 ディープリンク)');
