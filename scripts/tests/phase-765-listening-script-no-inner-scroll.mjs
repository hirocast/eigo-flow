#!/usr/bin/env node
/**
 * Phase 765: Grade 3 listening script box must display full dialogue without inner scroll
 * and keep choices visible alongside the script on desktop (1365x647) without horizontal overflow on mobile (390px).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';

const swVer = Number((fs.readFileSync('sw.js', 'utf8').match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((fs.readFileSync('js/app.js', 'utf8').match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw/app version mismatch');
assert.ok(swVer >= 691, `expected >= v691, got v${swVer}`);

const css = fs.readFileSync('css/ux-polish.css', 'utf8');
const scriptBlockMatch = css.match(/#ekStageWrap\[data-part="listening"\]:has\(\.p728-script-box:not\(\[hidden\]\)\)\s+\.p728-script-box\s*\{([^}]+)\}/);
assert.ok(scriptBlockMatch, 'visible listening script box CSS rule must exist');
const body = scriptBlockMatch[1];
assert.ok(body.includes('max-height: none !important;'), 'visible listening script box must have max-height: none !important');
assert.ok(body.includes('overflow-y: visible !important;'), 'visible listening script box must have overflow-y: visible !important');
assert.ok(!body.includes('max-height: 82px'), 'visible listening script box must not clamp height to 82px');
assert.ok(
  /@media\s*\(min-width:\s*900px\)\s*\{[^}]*#ekStageWrap\[data-part="listening"\]:has\(\.p728-script-box:not\(\[hidden\]\)\)\s+\.ek-choices[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s.test(css),
  'desktop listening choices with open script must use 2-column grid so choices stay visible alongside script'
);

console.log('PASS phase-765-listening-script-no-inner-scroll');
