// Phase 267 (v214) regression guard (#324): Train schedule & library notice render as readable light HTML tables instead of blank dark rects
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const coreJs = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');
const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 214, `Version mismatch or < v214: sw=${swVer} app=${appVer}`);
assert.ok(runJs.includes('EigoFlowEikenScene'), 'app-eiken-run.js must delegate listening scene rendering to EigoFlowEikenScene');
assert.ok(fs.statSync('js/eiken/app-eiken-run.js').size < 81920, 'js/eiken/app-eiken-run.js must stay < 80 KB (81,920 B)');

const sandbox = { window: {}, Date, Math, Set, Object, Array, String, Number, RegExp };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(coreJs, sandbox);

const appMock = {
  $: () => null,
  el: () => ({}),
  saveData: () => {},
  sfx: { tap: () => {} },
  soundAllowed: () => true,
  kmState: () => ({}),
  EK: {}
};
sandbox.EigoFlowEikenCore.create(appMock);
const sceneApi = sandbox.EigoFlowEikenScene;
assert.ok(sceneApi && typeof sceneApi.render === 'function', 'EigoFlowEikenScene API must exist');

// Pre-answer train_board: readable HTML table with all 4 times, no blank #1e293b rect, no answer spoiler
const boxPre = { innerHTML: '' };
sceneApi.render(boxPre, 'train_board', false, s => s.replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi, ''));
assert.ok(boxPre.innerHTML.includes('<table') && boxPre.innerHTML.includes('10:15') && boxPre.innerHTML.includes('10:40'), 'Pre-answer train_board must render readable HTML schedule table');
assert.ok(!boxPre.innerHTML.includes('#1e293b'), 'Pre-answer train_board must not render blank dark rectangle');
assert.ok(!boxPre.innerHTML.includes('★ 次の電車'), 'Pre-answer train_board must not spoil the answer');

// Post-answer train_board: highlights 10:40 as next train for verification
const boxPost = { innerHTML: '' };
sceneApi.render(boxPost, 'train_board', true);
assert.ok(boxPost.innerHTML.includes('10:15') && boxPost.innerHTML.includes('★ 次の電車') && boxPost.innerHTML.includes('10:40'), 'Post-answer train_board must highlight 10:40 for confirmation');

// Pre-answer lib_close: readable notice board, no blank dark rectangle
const boxLib = { innerHTML: '' };
sceneApi.render(boxLib, 'lib_close', false, s => s.replace(/<text\b[^>]*>[\s\S]*?<\/text>/gi, ''));
assert.ok(boxLib.innerHTML.includes('SCHOOL LIBRARY NOTICE') && boxLib.innerHTML.includes('3:30 p.m.') && !boxLib.innerHTML.includes('#1e293b'), 'lib_close must render readable notice card');

console.log(`PASS: phase-267-schedule-scene-table (#324, v${swVer}, train_board + lib_close readable tables OK)`);
