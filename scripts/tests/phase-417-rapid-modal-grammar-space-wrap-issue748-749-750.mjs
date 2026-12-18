#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

/**
 * Phase 417 regression test (#748, #749, #750):
 * - #748: Readonly banner inside fullscreen <dialog> (e.g. #p111RapidVocabDlg) must remain compact
 *   and never stretch to 100dvh via `> *` selector, keeping #p244FallStartScreen and #btnFallStart visible & clickable.
 * - #749: Grammar tense comparison examples (.tm-cmp-ex) and fluency-lessons <mark> examples must preserve
 *   word-boundary spaces around emphasized tags (no Ilostmy / Ihave lostmy / Ihad lostmy) and style clear visual separation.
 * - #750: Home .p85-more-toggle and .entry-hub-btn tabs must prevent mid-word Japanese breaks (keep-all / nowrap / flex: 0 0 auto).
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const uxCss = fs.readFileSync(path.join(ROOT, 'css', 'ux-polish.css'), 'utf8');
const stylesCss = fs.readFileSync(path.join(ROOT, 'css', 'styles.css'), 'utf8');
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const debugToolsSrc = fs.readFileSync(path.join(ROOT, 'js', 'core/debug-tools.js'), 'utf8');
const fluencySrc = fs.readFileSync(path.join(ROOT, 'js', 'data', 'fluency-lessons.js'), 'utf8');

// ---------------------------------------------------------------------------
// 1. #748: Fullscreen dialog readonly banner must stay compact (not 100dvh)
// ---------------------------------------------------------------------------
assert.ok(
  !/#p111RapidVocabDlg\[open\]\s*>\s*\*/.test(uxCss),
  'ux-polish.css must not apply `> *` 100dvh card sizing to .p743-modal-readonly-banner inside #p111RapidVocabDlg'
);
assert.ok(
  /#p111RapidVocabDlg\[open\]\s*>\s*:not\(\.p743-modal-readonly-banner\)/.test(uxCss),
  'ux-polish.css must exclude .p743-modal-readonly-banner from fullscreen dialog card rules'
);
assert.ok(
  /dialog\[open\]\s*>\s*\.p743-modal-readonly-banner[\s\S]*?min-height:\s*0\s*!important/.test(uxCss),
  'ux-polish.css must enforce min-height: 0 !important on dialog[open] > .p743-modal-readonly-banner'
);
assert.ok(
  /dialog\[open\]\s*>\s*\.p743-modal-readonly-banner[\s\S]*?flex:\s*0\s+0\s+auto\s*!important/.test(uxCss),
  'ux-polish.css must enforce flex: 0 0 auto !important on dialog[open] > .p743-modal-readonly-banner'
);

// Behavioral check: syncModalReadonlyBanners injects compact inline styles
{
  const existingChild = { id: 'p244FallStartScreen', tagName: 'DIV' };
  const dlg = {
    open: true,
    firstChild: existingChild,
    children: [existingChild],
    querySelector(sel) {
      return sel === '.p743-modal-readonly-banner'
        ? this.children.find((c) => c.className === 'p743-modal-readonly-banner') || null
        : null;
    },
    insertBefore(node, ref) {
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, node);
      else this.children.unshift(node);
      this.firstChild = this.children[0];
    },
    appendChild(node) { this.children.push(node); }
  };
  const docStub = {
    querySelectorAll(sel) { return sel === 'dialog[open]' ? [dlg] : []; },
    createElement(tag) {
      return { tagName: tag.toUpperCase(), className: '', style: { cssText: '' }, textContent: '' };
    }
  };
  const sandbox = {
    window: {},
    globalThis: {},
    location: { search: '?readonly=1', href: 'http://localhost/?readonly=1' },
    document: docStub,
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.__EIGO_FLOW_READONLY__ = true;
  vm.runInNewContext(debugToolsSrc, sandbox, { filename: 'js/core/debug-tools.js' });
  const api = sandbox.EigoFlowDebugTools;
  assert.ok(api && typeof api.syncModalReadonlyBanners === 'function', 'EigoFlowDebugTools.syncModalReadonlyBanners must exist');
  const added = api.syncModalReadonlyBanners(docStub);
  assert.equal(added, 1, 'syncModalReadonlyBanners should add 1 banner to open dialog');
  const banner = dlg.children[0];
  assert.equal(banner.className, 'p743-modal-readonly-banner');
  assert.ok(/min-height:\s*0/.test(banner.style.cssText), 'banner inline style must set min-height:0');
  assert.ok(/flex:\s*0\s+0\s+auto/.test(banner.style.cssText), 'banner inline style must set flex:0 0 auto');
  assert.equal(dlg.children[1].id, 'p244FallStartScreen', 'start screen must remain immediately after readonly banner');
}

// ---------------------------------------------------------------------------
// 2. #749: Grammar examples preserve word boundaries around emphasis tags
// ---------------------------------------------------------------------------
const tmCmpStart = indexHtml.indexOf('<div class="tm-cmp-grid">');
assert.ok(tmCmpStart !== -1, 'index.html must contain .tm-cmp-grid');
const tmCmpEnd = indexHtml.indexOf('<!-- TAB 2:', tmCmpStart);
const tmCmpHtml = indexHtml.slice(tmCmpStart, tmCmpEnd > tmCmpStart ? tmCmpEnd : tmCmpStart + 2000);
const exMatches = [...tmCmpHtml.matchAll(/<div class="tm-cmp-ex">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
assert.equal(exMatches.length, 3, 'tm-cmp-grid must have 3 .tm-cmp-ex example lines');

const expectedPlain = [
  '例: I lost my key yesterday.',
  '例: I have lost my key.（今も無い）',
  '例: I had lost my key before I got home.'
];
exMatches.forEach((rawHtml, idx) => {
  assert.ok(!/[A-Za-z]<b[^>]*>[A-Za-z]/.test(rawHtml), `no missing space before <b> in example #${idx + 1}: ${rawHtml}`);
  assert.ok(!/<\/b>[A-Za-z]/.test(rawHtml), `no missing space after </b> in example #${idx + 1}: ${rawHtml}`);
  const plain = rawHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.equal(plain, expectedPlain[idx], `grammar example #${idx + 1} plain text mismatch`);
  assert.ok(!/\b(Ilostmy|Ihave|Ihad|lostmy)\b/.test(plain), `concatenated word detected in: ${plain}`);
});

const fluencyLines = fluencySrc.split('\n');
fluencyLines.forEach((line, i) => {
  if (!line.includes('<mark>')) return;
  assert.ok(!/[A-Za-z]<mark>/.test(line), `fluency-lessons.js:${i + 1} missing space before <mark>: ${line.trim()}`);
  assert.ok(!/<\/mark>[A-Za-z]/.test(line), `fluency-lessons.js:${i + 1} missing space after </mark>: ${line.trim()}`);
});

assert.ok(/\.tm-cmp-ex\s*b[\s\S]*?margin:\s*0\s+2px/.test(stylesCss), 'styles.css must add horizontal margin around .tm-cmp-ex b');
assert.ok(/\.tm-en-line\s+mark[\s\S]*?margin:\s*0\s+2px/.test(stylesCss), 'styles.css must add horizontal margin around .tm-en-line mark');

// ---------------------------------------------------------------------------
// 3. #750: Prevent mid-word Japanese breaks in home toggle & entry-hub tabs
// ---------------------------------------------------------------------------
assert.ok(
  /\.p85-more-toggle\s*\{[\s\S]*?flex-wrap:\s*wrap[\s\S]*?word-break:\s*keep-all/.test(stylesCss),
  'styles.css .p85-more-toggle must set flex-wrap: wrap and word-break: keep-all'
);
assert.ok(
  /\.p85-more-toggle\s*>\s*span:first-child\s*\{[\s\S]*?white-space:\s*nowrap/.test(stylesCss),
  'styles.css .p85-more-toggle > span:first-child must keep primary label unbroken on desktop'
);
assert.ok(
  /\.entry-hub-btn\s*\{[\s\S]*?flex:\s*0\s+0\s+auto[\s\S]*?white-space:\s*nowrap[\s\S]*?word-break:\s*keep-all/.test(stylesCss),
  'styles.css .entry-hub-btn must set flex: 0 0 auto, white-space: nowrap, and word-break: keep-all'
);

console.log('PASS phase-417-rapid-modal-grammar-space-wrap-issue748-749-750');
