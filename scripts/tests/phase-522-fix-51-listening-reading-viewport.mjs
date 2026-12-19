import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd());
const css = fs.readFileSync(path.join(root, "css/styles.css"), "utf8");

// 1. Vocab and Reading post-answer Next bar must stay sticky at bottom: 0
assert.match(
  css,
  /#ekStageWrap\[data-part="vocab"\]:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar,\s*#ekStageWrap\[data-part="reading"\]:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s*\{[^}]*position:\s*sticky;[^}]*bottom:\s*0;/s,
  "Vocab and Reading post-answer #ekNextStickyBar must stay sticky at bottom: 0"
);

// 2. Listening SVG height must be constrained so all choices fit in viewport
assert.match(
  css,
  /#ekStageWrap\[data-part="listening"\]\s+\.ek-svg-box\s+svg\s*\{[^}]*max-height:\s*(?:9[0-9]|8[0-9]|7[0-9]|1[01][0-9])px;/s,
  "Listening SVG scene height must be bounded so choices stay inside viewport"
);

// 3. Reading split layout must compact choices and bound passage column on narrow screens
assert.match(
  css,
  /#ekStageWrap\[data-part="reading"\]\s+\.ek-reading-split\s+\.ek-choice\s*\{[^}]*min-height:\s*44px;/s,
  "Reading choices must use compact height so all 4 choices fit in desktop viewport"
);
assert.match(
  css,
  /@media\s*\(max-width:\s*820px\)\s*\{[\s\S]*?#ekStageWrap\[data-part="reading"\]\s+\.ek-reading-split\s*>\s*:first-child\s*\{[^}]*max-height:\s*none;[^}]*overflow:\s*visible;/s,
  "Mobile reading passage column must use single page scroll (no nested scroll box)"
);
assert.match(
  css,
  /@media\s*\(max-width:\s*640px\)\s*\{[\s\S]*?#ekStageWrap\[data-part="listening"\]\s+\.ek-choices\s*\{[^}]*grid-template-columns:\s*1fr\s+1fr;/s,
  "Mobile listening choices must use 2-column grid so all choices fit on 390px viewport"
);

console.log("PASS: phase-522 listening & reading viewport fit + sticky post-answer Next CTA");
