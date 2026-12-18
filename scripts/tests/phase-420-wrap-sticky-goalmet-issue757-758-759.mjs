import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const stylesCss = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const unifyJs = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');

// 1. #757: Phrase-aware wrapping must cover vocab role guide (.p639-vocab-role-guide), vocab bank cards (.g5-vocab-card / .p30-vocab-ex / .p266-vocab-ex-ja), and Eiken explanations (#ekExplainBox)
assert.ok(
  /\.p639-vocab-role-guide[\s\S]*?\.g5-vocab-card[\s\S]*?\.p30-vocab-ex[\s\S]*?\.p266-vocab-ex-ja[\s\S]*?#ekExplainBox[\s\S]*?word-break:\s*auto-phrase;/m.test(stylesCss),
  'css/styles.css must apply word-break: auto-phrase to vocab role guide, vocab bank cards/explanations, and Eiken explanation boxes'
);

// 2. #758: Post-answer #ekNextStickyBar must stay compact single-row flex (Next + Skip side by side) with bottom stage clearance
assert.ok(
  /#ekStageWrap:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s*\{[\s\S]*?display:\s*flex;[\s\S]*?align-items:\s*center;/m.test(stylesCss),
  'Post-answer #ekNextStickyBar must use compact single-row flex layout'
);
assert.ok(
  /#ekStageWrap:has\(#ekExplainBox:not\(\[hidden\]\)\)\s*>\s*#ekNextStickyBar\s+#btnEkSkipFix\s*\{[\s\S]*?width:\s*auto\s*!important;[\s\S]*?margin-top:\s*0\s*!important;/m.test(stylesCss),
  '#btnEkSkipFix inside #ekNextStickyBar must sit inline next to Next button without stacking vertically'
);
assert.ok(
  /#ekStageWrap\[data-part="listening"\]:has\(#ekExplainBox:not\(\[hidden\]\)\),\s*#ekStageWrap\[data-part="order"\]:has\(#ekExplainBox:not\(\[hidden\]\)\),\s*#ekStageWrap:has\(#ekExplainBox\s+\.p141-explain-more\[open\]\)\s*\{[\s\S]*?padding-bottom:\s*76px;/m.test(stylesCss),
  'Sticky-bar exam stages must reserve bottom padding on #ekStageWrap so explanation & choices are not hidden'
);

// 3. #759: Goal-met home hero demotes optional CTA visually in CSS and unifies unit + badge in numeric-display-unify.js
assert.ok(
  /\.p85-hero-card:has\(\.p85-main-cta\[data-goal-met="1"\]\)[\s\S]*?#f0fdf4/m.test(stylesCss),
  'Goal-met hero card must highlight completion state calmly'
);
assert.ok(
  /\.p85-main-cta\[data-goal-met="1"\]\s*\{[\s\S]*?box-shadow:\s*none;/m.test(stylesCss),
  'Goal-met optional CTA must be visually demoted from loud primary purple button'
);

const sandbox = { window: {}, globalThis: {}, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(unifyJs, sandbox);
const api = sandbox.EigoFlowNumericDisplayUnify;
assert.ok(api && typeof api.unifyGoalMetCta === 'function', 'unifyGoalMetCta must be exported');

const attrs = { 'data-goal-met': '1', 'data-rec-badge': '★ おすすめ' };
const fakeBtn = {
  textContent: '▶ 追加でもう1枚（任意）：苦手リベンジ（3問）',
  getAttribute: (k) => attrs[k] || null,
  setAttribute: (k, v) => { attrs[k] = String(v); }
};
const changed = api.unifyGoalMetCta(fakeBtn);
assert.equal(changed, true);
assert.equal(attrs['data-rec-badge'], '任意・追加練習', 'Goal-met CTA badge must be demoted from おすすめ to 任意・追加練習');
assert.equal(fakeBtn.textContent, '▶ 追加練習（任意）：苦手リベンジ（3問）', 'Goal-met CTA must not mix 1枚 and 3問 units');
assert.equal(api.unifyGoalMetCta(fakeBtn), false, 'unifyGoalMetCta must be idempotent');

console.log('PASS phase-420-wrap-sticky-goalmet-issue757-758-759.mjs');
