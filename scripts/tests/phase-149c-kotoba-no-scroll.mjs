#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');

const css = fs.readFileSync(path.join(repoRoot, 'css', 'ux-polish.css'), 'utf8');
const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const vocabJs = fs.readFileSync(path.join(repoRoot, 'js', 'vocab/study-vocab.js'), 'utf8');

// 1. Mobile Kotoba Flow play view must use 2x2 grid & compact horizontal art bar
assert.ok(
  css.includes('#kfPlay .kf-choice-grid') && css.includes('grid-template-columns: 1fr 1fr !important;'),
  'css/ux-polish.css must override mobile kf-choice-grid to 2x2'
);
assert.ok(
  css.includes('#kfPlay .kf-art-box') && css.includes('display: flex !important;') && css.includes('width: 42px !important;'),
  'css/ux-polish.css must compact kf-art-box into a horizontal bar on mobile'
);
assert.ok(
  css.includes('#kfPlay .p109-word-ep-box') && css.includes('max-height: 112px;'),
  'css/ux-polish.css must cap Stock memory hook height so Next button stays visible without scrolling'
);

// 2. Service Worker & auto-injection wiring must be intact
assert.ok(swJs.includes("'./css/ux-polish.css'"), 'sw.js must precache ./css/ux-polish.css');
assert.ok(vocabJs.includes('eigoFlowUxPolishCss') && vocabJs.includes('./css/ux-polish.css'), 'study-vocab.js must inject ux-polish.css');

console.log('[PASS] phase-149c-kotoba-no-scroll (mobile zero-scroll CSS & SW precache verified)');
