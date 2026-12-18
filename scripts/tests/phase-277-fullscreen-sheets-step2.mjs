import assert from 'node:assert/strict';
import fs from 'node:fs';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch && swMatch[1] === appMatch[1] && Number(swMatch[1]) >= 223, 'Version must match and be >= v223');

// Verify all 8 Step-2 mainline learning screens migrated to common full-screen sheet classes (#150/#151 complete: 15/15)
const checks = [
  ['js/fluency/instant-speaking.js', "dlg.className = 'dlg ef-fullscreen-sheet';", 'p148InstantSpeakDlg'],
  ['js/eiken/g3-speaking-finish.js', "overlay.className = 'ef-fullscreen-overlay';", 'p172SpeakingFinishModal'],
  ['js/core/study-bridge.js', "id: 'p133WritingBridgeDlg', class: 'dlg ef-fullscreen-sheet'", 'p133WritingBridgeDlg'],
  ['js/core/study-bridge.js', "id: 'p135InterviewBridgeDlg', class: 'dlg ef-fullscreen-sheet'", 'p135InterviewBridgeDlg'],
  ['js/eiken/app-eiken-aux.js', "id: 'p102PronModal', class: 'p35-modal-backdrop ef-fullscreen-overlay'", 'p102PronModal'],
  ['js/eiken/app-eiken-aux.js', "id: 'p94GrammarModal', class: 'p35-modal-backdrop ef-fullscreen-overlay'", 'p94GrammarModal'],
  ['js/eiken/writing-spell-dojo.js', "class: 'p35-modal-backdrop ef-fullscreen-overlay'", 'p66SpellModal'],
  ['js/eiken/app-exam-rehearsal.js', "id: 'p38IvModal', class: 'p35-modal-backdrop ef-fullscreen-overlay'", 'p38IvModal']
];
for (const [file, needle, name] of checks) {
  const src = fs.readFileSync(file, 'utf8');
  assert.ok(src.includes(needle), `#150/#151 Step 2: ${name} in ${file} must use common full-screen sheet class`);
}

// Verify #p100StoryModal (15th screen) remains full-screen in css/ux-polish.css
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');
assert.ok(uxCss.includes('#p100StoryModal > .p35-modal-card'), '#150: #p100StoryModal full-screen CSS must remain intact');

console.log('PASS: phase-277-fullscreen-sheets-step2 (#150/#151 complete: all 15/15 mainline learning screens full-screen, v223+)');
