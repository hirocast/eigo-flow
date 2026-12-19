import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const swJs = fs.readFileSync(path.join(repoRoot, 'sw.js'), 'utf8');
const appJs = fs.readFileSync(path.join(repoRoot, 'js/app.js'), 'utf8');
const css = fs.readFileSync(path.join(repoRoot, 'css/styles.css'), 'utf8');

const swM = swJs.match(/eigo-flow-v(\d+)/);
const appM = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && swM[1] === appM[1] && Number(swM[1]) >= 507, 'sw/app versions must match and be >= v507');

// 1. Mobile reading split first child must NOT clamp height or create nested scroll (#157 / #158)
const mobileRule = css.match(/@media\s*\(max-width:\s*820px\)\s*\{\s*#ekStageWrap\[data-part="reading"\]\s+\.ek-reading-split\s*>\s*:first-child\s*\{([^}]*)\}/s);
assert.ok(mobileRule, 'mobile reading split rule must exist');
assert.ok(/max-height\s*:\s*none/.test(mobileRule[1]), 'must set max-height: none');
assert.ok(/overflow\s*:\s*visible/.test(mobileRule[1]), 'must set overflow: visible');
assert.ok(!/19vh|overflow-y\s*:\s*auto/.test(mobileRule[1]), 'must not reintroduce nested mobile scroll');

// 2. Sticky Next CTA bar stays intact at bottom
assert.match(
  css,
  /#ekStageWrap\[data-part="reading"\]:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;/s,
  'sticky post-answer Next bar must remain intact'
);

console.log('PASS: phase-566-fix-157-158-reading-single-scroll');
