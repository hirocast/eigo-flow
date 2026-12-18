import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const studySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
const finishSrc = read('js/eiken/app-eiken-finish.js');
const coreSrc = (read('js/eiken/app-eiken-core.js') + '\n' + read('js/eiken/eiken-svg-scenes.js'));
const runSrc = read('js/eiken/app-eiken-run.js');
const typingUiSrc = read('js/core/app-typing-ui.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// 1. Readonly mode must not mutate weak-map or mistake log in memory
assert.match(
  studySrc,
  /const isRo580 = typeof window !== 'undefined' && Boolean\(window\.__EIGO_FLOW_READONLY__\);\s*if \(!isRo580\) \{\s*wm\[item\.id\] = \(wm\[item\.id\] \|\| 0\) \+ 1;[\s\S]*?kmRecordMistakeLog\(/,
  'readonly=1 must guard wm[item.id] increment and kmRecordMistakeLog'
);

// 2. Readonly mode must show non-saving notice instead of "保存しました"
assert.match(
  studySrc,
  /const p217SavedNotice = \(!isOk && !app\.EK\.reviewMode\)\s*\?\s*\(\(\) => \{\s*if \(typeof window !== 'undefined' && window\.__EIGO_FLOW_READONLY__\) \{\s*return '🔒 確認モードのため保存されません（通常なら苦手リベンジと間違いの記録に追加されます）';/,
  'p217SavedNotice must return readonly-safe notice when __EIGO_FLOW_READONLY__ is true'
);

// 3. Toast must be cleared immediately on Eiken back-menu, menu render, question load, and dialog open/close
assert.match(
  finishSrc,
  /\$\('btnEkBackMenu'\)\.addEventListener\('click', \(\) => \{\s*if \(typeof window !== 'undefined' && typeof window\.eigoFlowHideToast === 'function'\) window\.eigoFlowHideToast\(\);/,
  'btnEkBackMenu click handler must immediately clear toast'
);
assert.match(
  coreSrc,
  /function renderEikenMenuBase\(\) \{\s*if \(typeof window !== 'undefined' && typeof window\.eigoFlowHideToast === 'function'\) window\.eigoFlowHideToast\(\);/,
  'renderEikenMenuBase must clear toast on sub-view transition'
);
assert.match(
  runSrc,
  /function loadEikenQuestionBase\(\) \{\s*if \(typeof window !== 'undefined' && typeof window\.eigoFlowHideToast === 'function'\) window\.eigoFlowHideToast\(\);/,
  'loadEikenQuestionBase must clear toast when loading next question'
);
assert.match(
  typingUiSrc,
  /function openDlg\(id\) \{\s*hideToast\(\);[\s\S]*?function closeDlg\(id\) \{\s*hideToast\(\);/,
  'openDlg and closeDlg must clear toast'
);
assert.match(
  typingUiSrc,
  /function showView\(id\) \{\s*hideToast\(\);/,
  'showView must clear toast'
);
assert.match(
  typingUiSrc,
  /toastTimer = setTimeout\(\(\) => \{ t\.hidden = true; \}, 2800\);/,
  'toast auto-dismiss timer must be preserved'
);

// 4. Version parity >= v316
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 316, `sw.js version should be >= 316, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) versions must match`);

console.log('PASS phase-369-readonly-notice-and-toast-clear-issue580');
