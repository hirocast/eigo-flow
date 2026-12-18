import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const typingUiJs = fs.readFileSync('js/core/app-typing-ui.js', 'utf8');
const eikenRunJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const eikenCoreJs = fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8');

// 1. Version parity >= v217
const swVer = swJs.match(/CACHE_NAME\s*=\s*'eigo-flow-v(\d+)'/)?.[1];
const appVer = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/)?.[1];
assert.equal(swVer, appVer, `Version mismatch: sw=v${swVer} vs app=v${appVer}`);
assert.ok(Number(swVer) >= 217, `Expected version >= v217, got v${swVer}`);

// 2. #331: Returning to Home via showView('viewHome') always re-renders Home so upper & lower today-print counts match
assert.ok(typingUiJs.includes("id === 'viewHome' && typeof app.renderHome === 'function'"), 'showView(viewHome) must trigger app.renderHome() to keep upper and lower print counts synced');
assert.ok(typingUiJs.includes('_p271RenderingHome'), 'showView(viewHome) must guard against re-entrant renderHome calls');

// 3. #331: Active sheet freezes its starting print number so header badge never jumps mid-sheet
assert.ok(eikenRunJs.includes('if (!app.EK._p271StartPrintNum) app.EK._p271StartPrintNum = st248.nextNum;'), 'ekPrintNumBadge must snapshot starting print number per sheet');
assert.ok(eikenRunJs.includes('st248.nextNum = app.EK._p271StartPrintNum;'), 'ekPrintNumBadge must reuse frozen starting print number during sheet');

// 4. #331: Strictly +1 print recording per sheet (idempotent guard)
assert.ok(eikenRunJs.includes('if (!app.EK._p271PrintRecorded) { app.EK._p271PrintRecorded = true; p116RecordDailyPrintDone(); }'), 'finishEikenSessionBase must record +1 print idempotently once per sheet');

// 5. #331: Result screen displays clear (+1枚) breakdown with unified exam reverse-calc goal
assert.ok(eikenCoreJs.includes('function p271BuildSheetPrintSummary(pStats)'), 'js/eiken/app-eiken-core.js must define p271BuildSheetPrintSummary');
assert.ok(eikenCoreJs.includes('（このシートで+1枚）'), 'Result print summary must clearly show （このシートで+1枚）');
assert.ok(eikenRunJs.includes('window._p259.buildSheetPrintSummary(pStats116)'), 'Result breakdown must render p271BuildSheetPrintSummary');

// 6. Stage 4 module size cap guard (< 81,920 B for js/eiken/app-eiken-run.js)
const runBytes = fs.statSync('js/eiken/app-eiken-run.js').size;
assert.ok(runBytes < 81920, `js/eiken/app-eiken-run.js exceeds 80 KiB cap (${runBytes} B)`);

console.log(`PASS: phase-271-print-count-sync-issue331 (v${swVer}, app-eiken-run.js=${runBytes} B, #331 OK)`);
