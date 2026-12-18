// Phase 243 (v194) regression guard: #202 settings chips/footer, #203 order diff/hint, #214 spell char diff & retry
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync('index.html', 'utf8');
const bindJs = fs.readFileSync('js/home/app-home-bind.js', 'utf8');
const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const spellJs = fs.readFileSync('js/eiken/writing-spell-dojo.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');
const css = fs.readFileSync('css/styles.css', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

// #202: Settings chips unified to current state, guide, dev-only validDetail row, bottom close button
assert.ok(bindJs.includes("s.theme === 'dark' ? '🌙 テーマ: ダーク' : '☀️ テーマ: ライト'"), 'Theme chip must show current state');
assert.ok(bindJs.includes('読み上げ速度:'), 'Speed chip must clarify reading speed');
assert.ok(html.includes('id="settingsChipGuide"'), 'Settings chip guide must exist');
assert.ok(html.includes('id="btnCloseSettingsBottom"'), 'Bottom close text button must exist in settings dialog');
assert.ok(html.includes('<tr data-dev-only="1" hidden><th>教材自動検査</th>'), 'Internal auto-validation row must be dev-only');

// #203: Word order tap-to-undo hint & color-coded misaligned chip diff
assert.ok(runJs.includes('p243-order-hint') && runJs.includes('1つずつ取り消せます'), 'Word order must show tap-to-undo hint');
assert.ok(runJs.includes('ek-chip-ok') && runJs.includes('ek-chip-ng') && runJs.includes('p243-order-diff'), 'Word order must highlight misaligned chips on wrong answer');
assert.ok(css.includes('.ek-chip-ng') && css.includes('.p243-order-diff'), 'Word order diff styles must exist');

// #214: Spell dojo char-by-char diff, unlocked re-type retry, exact underscore count, live miss counter
assert.ok(spellJs.includes('renderSpellCharDiff') && spellJs.includes('p243-spell-diff'), 'Spell dojo must render character-by-character diff');
assert.ok(spellJs.includes('書き直して再判定') && spellJs.includes('btnSpellSkipNext'), 'Spell dojo must allow immediate re-typing retry on wrong answer');
assert.ok(spellJs.includes("'_'.repeat(Math.max(1, cur.w.length - 1))"), 'Spell dojo hint underscores must match remaining char count');
assert.ok(spellJs.includes('ミス ${ng}回'), 'Spell dojo header must show live miss counter');

// Version parity (>= v194)
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 194, 'SW and app.js version must match and be >= v194');

console.log('PASS: phase-243-settings-order-spell-ux.mjs');
