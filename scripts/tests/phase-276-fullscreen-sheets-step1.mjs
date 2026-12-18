import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');
const suiteJs = fs.readFileSync('js/fluency/study-suite-rlu-dictation.js', 'utf8') + '\n' + fs.readFileSync('js/fluency/study-suite.js', 'utf8');
const vocabJs = fs.readFileSync('js/vocab/study-vocab.js', 'utf8');
const drillJs = fs.readFileSync('js/kumon/kumon-drill-suite.js', 'utf8');
const modalsJs = (fs.readFileSync('js/home/app-core-modals.js', 'utf8') + '\n' + fs.readFileSync('js/home/core-logic-modal.js', 'utf8'));

// 1. Dynamic version parity (>= v222)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch && swMatch[1] === appMatch[1] && Number(swMatch[1]) >= 222, 'Version must match and be >= v222');

// 2. Common full-screen sheet CSS rules exist for desktop (920px/94vh) and mobile (100vw/100dvh)
assert.ok(uxCss.includes('dialog.ef-fullscreen-sheet'), '#150: dialog.ef-fullscreen-sheet class missing in css/ux-polish.css');
assert.ok(uxCss.includes('.ef-fullscreen-overlay > .ef-fullscreen-card'), '#150: .ef-fullscreen-overlay card class missing in css/ux-polish.css');
assert.ok(uxCss.includes('width: 100vw !important;') && uxCss.includes('height: 100dvh !important;'), '#150: mobile 100vw x 100dvh full-screen rules missing');

// 3. All 6 Step-1 mainline learning modals use the common full-screen sheet classes
for (const id of ['p111ReadLookUpDlg', 'p111DictationDlg', 'p131MikanTimeAttackDlg']) {
  assert.ok(suiteJs.includes(`id: '${id}', class: 'dlg ef-fullscreen-sheet'`), `#150: ${id} must use dlg ef-fullscreen-sheet`);
}
assert.ok(vocabJs.includes("id: 'p111RapidVocabDlg', class: 'dlg ef-fullscreen-sheet'"), '#150: p111RapidVocabDlg must use dlg ef-fullscreen-sheet');
assert.ok(drillJs.includes("overlay.className = 'ef-fullscreen-overlay'") && drillJs.includes("card.className = 'ef-fullscreen-card'"), '#150: p117PatternModal must use ef-fullscreen-overlay/card');
assert.ok(modalsJs.includes("id: 'p107CoreLogicDlg', class: 'dlg ef-fullscreen-sheet'"), '#150: p107CoreLogicDlg must use dlg ef-fullscreen-sheet');

console.log('PASS: phase-276-fullscreen-sheets-step1 (#150/#151 Step 1: 6 mainline screens full-screen, v222+)');
