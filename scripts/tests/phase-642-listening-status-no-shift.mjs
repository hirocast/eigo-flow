import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync('css/ux-polish.css', 'utf8');
const audio = fs.readFileSync('js/core/app-audio-speech.js', 'utf8');

// 1. CSS guarantees single-row non-wrapping status bar on listening screens
assert.match(
  css,
  /#ekStageWrap\[data-part="listening"\]\s+\.p530-lis-meta-row\s*\{[^}]*flex-wrap:\s*nowrap;[^}]*min-height:\s*28px;[^}]*max-height:\s*28px;/s,
  'p530-lis-meta-row must stay single-row with fixed height'
);
assert.match(
  css,
  /#ekStageWrap\[data-part="listening"\]\s+#ekSpkLive\s*\{[^}]*white-space:\s*nowrap;[^}]*overflow:\s*hidden;[^}]*text-overflow:\s*ellipsis;[^}]*height:\s*24px;/s,
  '#ekSpkLive must stay single-row with ellipsis and fixed height'
);
assert.match(
  css,
  /#ekStageWrap\[data-part="listening"\]\s+#ekLisModeBadge[\s\S]*?#ekSpkLive/,
  '#ekLisModeBadge and #ekSpkLive share single-row constraints'
);

// 2. Completion status stays concise (no long wrapping parenthetical)
assert.ok(
  !audio.includes('もう一度聞くこともできます'),
  'Long wrapping completion message must not remain in app-audio-speech.js'
);

console.log('PASS phase-642-listening-status-no-shift');
