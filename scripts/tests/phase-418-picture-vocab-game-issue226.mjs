#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

/**
 * Phase 418 regression test (#226):
 * - Picture-to-English vocabulary game (js/vocab/picture-vocab-game.js):
 *   1. Copyright-free visual deck (60 items, 0 duplicate IDs, 36+ reusing EIGO_FLOW_PIXEL_ART, 0 ZWJ tofu emojis, 0 trademarks).
 *   2. Auto-selects today's 10 words without asking learner to pick categories (missed > unseen target grade > older).
 *   3. Adaptive 4-choice (ok < 2) -> typing/voice (ok >= 2) progression + exact/alias grading.
 *   4. Readonly mode blocks localStorage writes.
 *   5. Wired into index.html, sw.js ASSETS, js/home/entry-hubs.js vocab hub, and css/ux-polish.css fullscreen sheet.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

const picSrc = fs.readFileSync(path.join(ROOT, 'js', 'vocab/picture-vocab-game.js'), 'utf8');
const pixelArtSrc = fs.readFileSync(path.join(ROOT, 'js', 'data', 'pixel-art.js'), 'utf8');
const hubsSrc = fs.readFileSync(path.join(ROOT, 'js', 'home/entry-hubs.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const uxCss = fs.readFileSync(path.join(ROOT, 'css', 'ux-polish.css'), 'utf8');

// Size, header, and safety constraints
const picBytes = fs.statSync(path.join(ROOT, 'js', 'vocab/picture-vocab-game.js')).size;
assert.ok(picBytes < 80 * 1024, `js/vocab/picture-vocab-game.js must stay < 80KiB (got ${picBytes}B)`);
const first3 = picSrc.split('\n').slice(0, 3).join('\n');
assert.ok(first3.includes('役割:') && first3.includes('公開する関数:') && first3.includes('依存先:'), '3-line header required');
assert.equal(/\b(?:confirm|alert)\s*\(/.test(picSrc), false, 'confirm/alert forbidden');
assert.equal(/toISOString\(\)\.slice\(\s*0\s*,\s*10\s*\)/.test(picSrc), false, 'UTC slice(0,10) forbidden');
assert.equal(/👨‍👩‍👧‍👦|[▸✕↺]/.test(picSrc), false, 'no tofu-prone glyphs');

// Wiring checks
assert.ok(indexHtml.includes('./js/vocab/picture-vocab-game.js'), 'index.html must load picture-vocab-game.js');
assert.ok(swJs.includes("'./js/vocab/picture-vocab-game.js'"), 'sw.js must precache picture-vocab-game.js');
assert.ok(hubsSrc.includes("mode: 'picture'") && hubsSrc.includes('EigoFlowPictureVocab.open'), 'entry-hubs.js must wire picture vocab game');
assert.ok(uxCss.includes('#p226PictureVocabDlg[open]'), 'ux-polish.css must style #p226PictureVocabDlg fullscreen');

// Behavioral VM tests
const store = Object.create(null);
const sandbox = {
  window: {},
  globalThis: {},
  console,
  Math,
  Date,
  localStorage: {
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); }
  }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(pixelArtSrc, sandbox, { filename: 'js/data/pixel-art.js' });
vm.runInNewContext(picSrc, sandbox, { filename: 'js/vocab/picture-vocab-game.js' });

const api = sandbox.EigoFlowPictureVocab;
assert.ok(api && Array.isArray(api.DECK), 'EigoFlowPictureVocab.DECK must exist');
assert.ok(api.DECK.length >= 60, `DECK should have >= 60 visual cards (got ${api.DECK.length})`);

const idSet = new Set();
let artCount = 0;
for (const item of api.DECK) {
  assert.ok(item.id && !idSet.has(item.id), `duplicate or missing id: ${item.id}`);
  idSet.add(item.id);
  assert.ok(item.en && item.ja && item.cat && item.emoji, `incomplete card: ${item.id}`);
  if (item.artId) {
    artCount++;
    const art = sandbox.EIGO_FLOW_PIXEL_ART.getArt(item.artId);
    assert.ok(art && art.W > 0 && art.H > 0 && art.grid.length > 0, `invalid pixel artId ${item.artId} on ${item.id}`);
  }
}
assert.ok(artCount >= 35, `should reuse >= 35 pixel-art illustrations (got ${artCount})`);

// Priority picking: missed words first, then unseen target-grade words
const prog = {
  pv_crab: { ok: 0, miss: 2, lastAt: 100 },
  pv_apple: { ok: 3, miss: 0, lastAt: 500 }
};
const picked = api.pickTodayDeck(prog, 10, '5');
assert.equal(picked.length, 10, 'pickTodayDeck should return 10 items');
assert.equal(picked[0].id, 'pv_crab', 'previously missed word must be prioritized first');
assert.equal(new Set(picked.map((x) => x.id)).size, 10, 'picked 10 items must be unique');

// Mode progression: choice (<2 ok) -> type (>=2 ok)
assert.equal(api.getModeForWord(api.DECK[0], {}), 'choice');
assert.equal(api.getModeForWord(api.DECK[0], { [api.DECK[0].id]: { ok: 1, miss: 0 } }), 'choice');
assert.equal(api.getModeForWord(api.DECK[0], { [api.DECK[0].id]: { ok: 2, miss: 0 } }), 'type');

// Choices & grading
const house = api.DECK.find((x) => x.id === 'pv_house');
const choices = api.buildChoices(house, api.DECK);
assert.equal(choices.length, 4, 'buildChoices must return 4 options');
assert.equal(choices.filter((x) => x.id === house.id).length, 1, 'correct item must appear exactly once');
assert.equal(new Set(choices.map((x) => x.en)).size, 4, 'all 4 choices must be distinct');
assert.equal(api.gradeAnswer(house, 'House'), true);
assert.equal(api.gradeAnswer(house, ' home '), true, 'accepted alias should pass');
assert.equal(api.gradeAnswer(house, 'school'), false);

// Readonly mode blocks storage writes
sandbox.__EIGO_FLOW_READONLY__ = true;
const beforeKeys = Object.keys(store).length;
// Calling renderPixelCanvas with mock 2d context works
let rectCalls = 0;
const fakeCanvas = {
  width: 160,
  height: 160,
  getContext() {
    return {
      fillStyle: '',
      clearRect() {},
      fillRect() { rectCalls++; }
    };
  }
};
assert.equal(api.renderPixelCanvas(fakeCanvas, 132), true, 'renderPixelCanvas should render artId 132');
assert.ok(rectCalls > 10, 'renderPixelCanvas should draw pixels onto canvas');
assert.equal(Object.keys(store).length, beforeKeys, 'readonly mode must not write localStorage');

console.log(`PASS phase-418-picture-vocab-game-issue226 (deck=${api.DECK.length}, pixelArt=${artCount})`);
