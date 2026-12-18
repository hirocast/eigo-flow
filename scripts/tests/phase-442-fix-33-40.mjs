import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const typingUi = fs.readFileSync(path.join(root, 'js/core/app-typing-ui.js'), 'utf8');
const pic = fs.readFileSync(path.join(root, 'js/vocab/picture-vocab-game.js'), 'utf8');
const cards = fs.readFileSync(path.join(root, 'js/home/app-focus-home-cards.js'), 'utf8');
const fb = fs.readFileSync(path.join(root, 'js/core/firebase-sync.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// #40: Toast click-to-dismiss + clear on popstate/hashchange + positioned above bottom controls
assert.ok(typingUi.includes('t.onclick = () => hideToast();'), 'toast must be dismissible on click/tap');
assert.ok(typingUi.includes("window.addEventListener('popstate', hideToast);"), 'toast must clear on popstate');
assert.ok(typingUi.includes("window.addEventListener('hashchange', hideToast);"), 'toast must clear on hashchange');
assert.ok(css.includes('#toast::after') && css.includes('calc(env(safe-area-inset-bottom) + 56px)'), 'toast must clear bottom controls and show close cue');

// #33: Dark settings contrast for #settingsAdvancedDetails & headings
assert.ok(css.includes('[data-theme="dark"] #settingsAdvancedDetails'), 'dark settings advanced details background override required');
assert.ok(css.includes('[data-theme="dark"] #settingsAdvancedDetails h3'), 'dark settings heading contrast override required');

// #33: Picture vocab keyboard 1-4 & Arrow + Enter
assert.ok(pic.includes('p442-pic-choice') && pic.includes('/^[1-4]$/.test(e.key)'), 'picture vocab must support 1-4 keys');
assert.ok(pic.includes('ArrowDown') && pic.includes('ArrowUp'), 'picture vocab must support arrow keys');
assert.ok(pic.includes('キー操作: 1〜4で選択・矢印キー＋Enter'), 'picture vocab must show key hint');

// #33: Readonly disables home Google sync button
assert.ok(cards.includes('Google同期（確認モードでは無効）'), 'home Google sync button must disable in readonly mode');
assert.ok(fb.includes('Google同期（確認モードでは無効）'), 'firebase-sync must keep home button disabled in readonly mode');

// Version parity >= v386
const swM = sw.match(/eigo-flow-v(\d+)/);
const appM = app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 386, 'sw/app version parity >= v386');

console.log('phase-442-fix-33-40: PASS');
