import fs from 'node:fs';
import assert from 'node:assert/strict';

const modalJs = fs.readFileSync(new URL('../../js/home/core-logic-modal.js', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../../css/ux-polish.css', import.meta.url), 'utf8');

assert.match(modalJs, /class:\s*'between p640-cl-sticky-hdr'/, 'Core logic modal top header must carry p640-cl-sticky-hdr class');
assert.match(modalJs, /aria-label':\s*'閉じる'[\s\S]{0,220}✕ とじる/, 'Top sticky header must include accessible close button');

assert.match(css, /#p107CoreLogicDlg\.ef-fullscreen-sheet\[open\][\s\S]*?overflow-y:\s*auto\s*!important;/, 'Modal must remain internally scrollable');
assert.match(css, /#p107CoreLogicDlg\s+\.p640-cl-sticky-hdr[\s\S]*?position:\s*sticky;[\s\S]*?top:\s*0;/, 'Top header with close button must be sticky at top: 0');
assert.match(css, /#p107CoreLogicDlg\s+\.p574-word-focused[\s\S]*?scroll-margin-top:\s*116px;/, 'Focused word card must set scroll-margin-top so it never clips under sticky header');

const m1 = fs.statSync(new URL('../../js/home/app-core-modals.js', import.meta.url)).size;
const m2 = fs.statSync(new URL('../../js/home/core-logic-modal.js', import.meta.url)).size;
assert.ok(m1 + m2 <= 81920, `app-core-modals + core-logic-modal must stay <= 81920 B (got ${m1 + m2})`);

console.log(`PASS phase-640-vocab-modal-sticky-header (modalPair=${m1 + m2}B)`);
