import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// #180: Dark mode high-contrast CSS rules for ek-q-box, ek-chip, ek-choice, ek-passage, ek-order-slots
const css = readFileSync('css/styles.css', 'utf8');
assert.ok(css.includes('[data-theme="dark"] .ek-q-box'), 'Dark mode must style .ek-q-box');
assert.ok(css.includes('[data-theme="dark"] .ek-chip'), 'Dark mode must style .ek-chip');
assert.ok(css.includes('[data-theme="dark"] .ek-choice'), 'Dark mode must style .ek-choice');
assert.ok(css.includes('[data-theme="dark"] .ek-passage'), 'Dark mode must style .ek-passage');

// #181: In-app confirmation dialog for save reset with scope, cancel, and separation from update button
const html = readFileSync('index.html', 'utf8');
const bindSrc = readFileSync('js/home/app-home-bind.js', 'utf8');
assert.ok(html.includes('id="dlgConfirmReset"') && html.includes('id="btnCancelResetAll"') && html.includes('id="btnDoResetAll"'), 'In-app reset confirmation modal must exist');
assert.ok(bindSrc.includes('他のセーブデータと設定は残ります。この操作は元に戻せません。'), 'Reset confirmation must explain scope and irreversibility');
assert.ok(!bindSrc.includes('もう一度押して消去確定'), 'Old 2-tap armConfirm on btnResetAll must be replaced by modal');

// #197: Spell dojo count clarity + Leech modal hides raw internal IDs + clarifies 10-question scope
const homeSrc = readFileSync('js/home/app-focus-home.js', 'utf8') + '\n' + readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const modalsSrc = readFileSync('js/home/app-core-modals.js', 'utf8');
assert.ok(homeSrc.includes('1回${setSz}問・全${totalW}語') || homeSrc.includes('1回5問・全245語'), 'Spell dojo entry must state dynamic set size and total words (#688)');
assert.ok(modalsSrc.includes('formatLeechLabel') && modalsSrc.includes('最大10問'), 'Leech modal must hide internal IDs and clarify up to 10 questions');

// Version parity >= v188
const swM = readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/);
const appM = readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 188, 'sw.js and js/app.js version parity >= v188');

console.log('PASS: Phase 236 (v188, #180 dark mode + #181 reset modal + #197 counts/IDs) verified');
