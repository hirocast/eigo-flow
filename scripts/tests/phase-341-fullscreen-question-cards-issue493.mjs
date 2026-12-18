import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const stylesCss = fs.readFileSync(path.join(repoRoot, 'css/styles.css'), 'utf8');
const polishCss = fs.readFileSync(path.join(repoRoot, 'css/ux-polish.css'), 'utf8');
const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');

// 1. Version sync >= v286
const swVer = (swJs.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.equal(swVer, appVer, 'sw.js and js/app.js version mismatch');
assert.ok(Number(swVer.slice(1)) >= 286, `Expected version >= v286, got ${swVer}`);

// 2. #493: Eiken stage (#ekStageWrap) fills viewport height (>=80%) with flex layout and natural in-card sticky Next bar
assert.match(stylesCss, /#ekStageWrap\s*\{[^}]*display:\s*flex;[^}]*min-height:\s*calc\(100dvh\s*-\s*64px\);/s,
  '#ekStageWrap must use flex column layout with full-viewport min-height');
assert.match(stylesCss, /#ekPlayBody\s*\{[^}]*flex:\s*1 0 auto;[^}]*justify-content:\s*flex-start;/s,
  '#ekPlayBody must expand and top-align problem content without an awkward gap above the target gauge');
assert.match(stylesCss, /#ekStageWrap:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*#ekPlayBody\s*\{[^}]*justify-content:\s*flex-start;/s,
  '#ekPlayBody must switch to flex-start when explanation is shown');
assert.match(stylesCss, /#ekStageWrap\s*>\s*#ekNextStickyBar\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;/s,
  '#ekNextStickyBar must sit naturally inside #ekStageWrap and stay sticky at bottom when explanation overflows');

// 3. #493: Larger question/choice typography & tap targets on desktop and mobile (390px)
assert.match(stylesCss, /#ekStageWrap\s+\.ek-choice\s*\{[^}]*min-height:\s*60px;[^}]*font-size:\s*1\.1rem;/s,
  'Desktop #ekStageWrap .ek-choice must enlarge tap height (>=60px) and font-size');
assert.match(stylesCss, /@media\s*\(max-width:\s*767px\)[\s\S]*#ekStageWrap\s+\.ek-choice\s*\{[^}]*min-height:\s*50px;[^}]*overflow-wrap:\s*anywhere;/s,
  'Mobile (390px) #ekStageWrap .ek-choice must have >=50px tap height and overflow-wrap: anywhere');

// 4. #493: Falling 4-choice vocab dialog (#p111RapidVocabDlg) & fullscreen study sheets expand beyond 560px to full-viewport height
assert.ok(!polishCss.includes('max-width: 560px;'), 'Fullscreen study dialogs must not be cramped to max-width: 560px');
assert.match(polishCss, /#p111RapidVocabDlg\[open\]\s*>\s*(?:\*|:not\(\.p743-modal-readonly-banner\))[\s\S]*?max-width:\s*min\(920px,\s*100%\);[\s\S]*?min-height:\s*calc\(100dvh\s*-\s*36px\);/s,
  'Fullscreen study dialogs must expand to min(920px, 100%) and calc(100dvh - 36px)');
assert.match(polishCss, /#p111RapidVocabDlg\s+\.ek-opts\s+button\.btn[\s\S]*?min-height:\s*58px\s*!important;/s,
  'Falling 4-choice vocab buttons must have enlarged tap targets on desktop');
assert.match(polishCss, /#kfPlay\s*\{[^}]*min-height:\s*calc\(100dvh\s*-\s*84px\);/s,
  'KotobaFlow play card must also fill viewport height on desktop');

console.log('PASS phase-341-fullscreen-question-cards-issue493.mjs');
