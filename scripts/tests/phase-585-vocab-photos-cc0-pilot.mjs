#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');

const assetDir = path.join(ROOT, 'assets', 'vocab-img');
const manifest = JSON.parse(fs.readFileSync(path.join(assetDir, 'manifest.json'), 'utf8'));
const credits = fs.readFileSync(path.join(assetDir, 'CREDITS.md'), 'utf8');
const picSrc = fs.readFileSync(path.join(ROOT, 'js', 'vocab', 'picture-vocab-game.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

assert.ok(Array.isArray(manifest) && manifest.length >= 5, 'pilot manifest must have >=5 photos');
for (const item of manifest) {
  assert.ok(/^(CC0|PDM|CC-BY)$/i.test(item.license), 'only safe commercial licenses allowed: ' + item.license);
  const imgPath = path.join(assetDir, item.file);
  assert.ok(fs.existsSync(imgPath) && fs.statSync(imgPath).size > 1000, 'missing image file: ' + item.file);
  assert.ok(credits.includes(item.file), 'CREDITS.md must list ' + item.file);
}
assert.ok(picSrc.includes('PHOTO_FILES') && picSrc.includes('./assets/vocab-img/'), 'picture-vocab-game.js must load local vocab photos');
assert.ok(picSrc.includes('appendFallbackVisual'), 'must keep fallback to pixel-art/emoji');
const swVer = (swSrc.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 525, `app.js and sw.js version must match >= v525 (got sw=${swVer} app=${appVer})`);
console.log('PASS: phase-585-vocab-photos-cc0-pilot (' + manifest.length + ' CC0/PDM photos verified)');
