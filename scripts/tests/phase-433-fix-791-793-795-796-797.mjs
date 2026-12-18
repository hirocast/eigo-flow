import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (p) => fs.readFileSync(p, 'utf8');

// #4 (旧#791): Settings save table shows pixel-art figure count matching Home + readonly disables #setPersist
const dialogsSrc = read('js/home/app-dialogs.js');
assert.ok(dialogsSrc.includes('p.kumon.kfArts') && dialogsSrc.includes('p.kotobaFlow.completed') && dialogsSrc.includes('`${kfArtDone} / 144種`'), 'Settings save table must show unified kfArts figure count matching Home & Gallery');

const dbgSrc = read('js/core/debug-tools.js');
const persistChk = { checked: true, disabled: false, parentElement: { _children: [], querySelector: () => null, appendChild(n) { this._children.push(n); } } };
const fakeDoc = {
  querySelectorAll: () => [],
  getElementById: (id) => (id === 'setPersist' ? persistChk : null),
  createElement: (tag) => ({ tag, className: '', style: { cssText: '' }, textContent: '' })
};
const sb = { window: { __EIGO_FLOW_READONLY__: true, location: { origin: 'https://hirocast.github.io', pathname: '/eigo-flow/', search: '?readonly=1' } }, document: fakeDoc, URLSearchParams, Date, setTimeout };
sb.globalThis = sb.window;
vm.createContext(sb);
vm.runInContext(dbgSrc, sb, { filename: 'js/core/debug-tools.js' });
sb.window.EigoFlowDebugTools.syncModalReadonlyBanners(fakeDoc);
assert.equal(persistChk.checked, false, 'readonly mode must uncheck #setPersist');
assert.equal(persistChk.disabled, true, 'readonly mode must disable #setPersist');
assert.ok(persistChk.parentElement._children.some(n => n.textContent.includes('確認モードのため保存されません')), 'readonly mode must append non-saving note next to #setPersist');

// #5 (旧#793) & #6 (旧#795): Result breakdown align-items: start & nowrap on small result buttons / step pills
const cssSrc = read('css/styles.css');
assert.ok(/\.ek-breakdown\s*\{[^}]*align-items:\s*start/.test(cssSrc), '.ek-breakdown must align-items: start so left preview box does not stretch');
assert.ok(/\.k13-step-pill\s*\{[^}]*white-space:\s*nowrap/.test(cssSrc), '.k13-step-pill must prevent mid-word wrapping');
assert.ok(cssSrc.includes('#ekResultWrap .btn.xs') && cssSrc.includes('white-space: nowrap'), 'small buttons in result view must have white-space: nowrap');

// #7 (旧#796): Listening el5_5 uses natural Grade 5 refusal "Sorry, I can't. I always help my mother at home on Sundays."
const coreBanksSrc = read('js/data/core-banks.js');
assert.ok(coreBanksSrc.includes("Sorry, I can't. I always help my mother at home on Sundays."), 'el5_5 must use natural Grade 5 refusal');
assert.ok(!coreBanksSrc.includes('Sorry, I help my mother at home on Sundays.'), 'el5_5 must not retain unnatural Sorry, I help');

// #8 (旧#797): Wrong-answer state hides disabled #btnEkNext and shows instructional banner + clear skip button
const ekStudySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
assert.ok(ekStudySrc.includes("promptBanner.id = 'ekFixPromptBanner'") && ekStudySrc.includes('nb.hidden = true;'), 'wrong-answer fix state must replace giant disabled button with instructional banner');
assert.ok(cssSrc.includes('.ek-next-sticky-bar:has(#btnEkNext[hidden]):not(:has(#btnEkSkipFix))'), 'sticky bar must stay visible when skip button is shown');

console.log('[PASS] phase-433-fix-791-793-795-796-797 (all 5 test-play fixes verified)');
