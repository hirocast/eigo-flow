import assert from 'node:assert/strict';
import fs from 'node:fs';

const modalJs = fs.readFileSync('js/home/core-logic-modal.js', 'utf8');
const coreModals = fs.readFileSync('js/home/app-core-modals.js', 'utf8');
const uxCss = fs.readFileSync('css/ux-polish.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('js/app.js', 'utf8');

// 1. Step 2 label explicitly matches the ①②③ step indicator in all 3 states
assert.ok(modalJs.includes('🔁 ② 理解確認・もう1回（${qTotal}問）'), 'cleared state button must include ② 理解確認');
assert.ok(modalJs.includes('🔁 ② 理解確認・もう1回（前回 ${sr.lastOk}/${sr.total || qTotal}）'), 'attempted state button must include ② 理解確認');
assert.ok(modalJs.includes('⚡ ② 理解確認（即${qTotal}問・理解チェック）'), 'fresh state button must include ② 理解確認');

// 2. Diagram SVG wrapper centers cleanly without leaving an empty right half
assert.ok(modalJs.includes("class: 'p729-svg-box'"), 'svgBox must use .p729-svg-box');
assert.ok(uxCss.includes('.p729-svg-box') && uxCss.includes('.p729-svg-box > svg'), 'CSS must center and size .p729-svg-box SVG');

// 3. Combined 80 KiB pair limit respected
const pairBytes = Buffer.byteLength(modalJs, 'utf8') + Buffer.byteLength(coreModals, 'utf8');
assert.ok(pairBytes < 81920, `app-core-modals + core-logic-modal must stay < 81920B, got ${pairBytes}`);

// 4. Version parity
const swVer = (sw.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (app.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer, `sw.js (${swVer}) and js/app.js (${appVer}) must match`);

console.log(`phase-729-grammar-guide-step2-and-svg-fit: PASS (pair=${pairBytes}B)`);
