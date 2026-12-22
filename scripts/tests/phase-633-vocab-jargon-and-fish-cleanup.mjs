import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), '..', '..');

const coreModalsSrc = fs.readFileSync(path.join(repoRoot, 'js/home/app-core-modals.js'), 'utf8');
const kfSrc = fs.readFileSync(path.join(repoRoot, 'js/vocab/app-kotoba-flow.js'), 'utf8');
const studyVocabSrc = fs.readFileSync(path.join(repoRoot, 'js/vocab/study-vocab.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
const stylesCss = fs.readFileSync(path.join(repoRoot, 'css/styles.css'), 'utf8');

function makeEl(tag, attrs, ...children) {
  const flat = [];
  const push = (c) => {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(push);
    else flat.push(c);
  };
  children.forEach(push);
  return {
    tag,
    attrs: attrs || {},
    dataset: {},
    classList: { add() {}, remove() {} },
    children: flat,
    get textContent() {
      return this.children.map((c) => (typeof c === 'string' ? c : c.textContent || '')).join('\n');
    }
  };
}

function buildCoreModals(episodes) {
  const ctx = {
    window: {
      EIGO_FLOW_CORE_LOGIC: {
        findWordEpisode: () => episodes
      }
    },
    document: { querySelectorAll: () => [] },
    setTimeout,
    clearTimeout,
    console
  };
  ctx.globalThis = ctx;
  ctx.self = ctx;
  vm.runInNewContext(coreModalsSrc, ctx);
  return ctx.window.EigoFlowCoreModals.create({
    $: () => null,
    el: makeEl,
    app: {},
    sfx: { tap() {} },
    soundAllowed: () => false,
    speakNow: () => {},
    toast: () => {}
  });
}

// 1. Real etymology word: uses learner-friendly labels and strips Stock jargon
{
  const mod = buildCoreModals([
    {
      w: 'adult',
      ja: '大人',
      root: 'ad- ＋ ult（育ちきった）→成長し終えた「大人」！',
      memoryHook: 'Stock単語として、children and adults（子どもも大人も）と覚えよう。',
      collocations: [{ en: 'for adults', ja: '大人向け' }]
    }
  ]);
  const box = mod.p109BuildWordEpisodeBox('adult', true);
  assert.ok(box, 'episode box must render');
  const text = box.textContent;
  assert.ok(text.includes('💡 覚え方：adult（大人）'), 'must show learner-friendly 覚え方 heading');
  assert.ok(text.includes('🧩 成り立ち：ad- ＋ ult'), 'must show genuine root under 成り立ち');
  assert.ok(!text.includes('Stock記憶フック'), 'must not leak Stock記憶フック');
  assert.ok(!text.includes('Stock単語'), 'must not leak Stock単語');
  assert.ok(!text.includes('語源の核'), 'must not leak 語源の核');
}

// 2. Tautological root ("adult = 大人") must be omitted
{
  const mod = buildCoreModals([
    {
      w: 'adult',
      ja: '大人',
      root: 'adult = 大人',
      memoryHook: '例文とセットで覚えよう。',
      collocations: []
    }
  ]);
  const box = mod.p109BuildWordEpisodeBox('adult', true);
  assert.ok(box, 'episode box must render');
  const text = box.textContent;
  assert.ok(!text.includes('成り立ち'), 'tautological root (word = ja) must be omitted');
  assert.ok(text.includes('例文とセットで覚えよう。'), 'useful hook must still show');
}

// 3. Vocab play screen hides unrelated pixel-art box and removes COMBO jargon
assert.ok(indexHtml.includes('id="kfPlayArtBox" hidden'), 'index.html must hide #kfPlayArtBox during active vocab play');
assert.ok(indexHtml.includes('class="kf-stage-layout p633-focus-single"'), 'index.html must use single-column focus layout for #kfPlay');
assert.ok(indexHtml.includes('id="kfComboBadge" hidden>🔥 0連続正解'), 'index.html must hide #kfComboBadge at 0 and use Japanese label');
assert.ok(!indexHtml.includes('COMBO</span>'), 'index.html must not display COMBO badge text');
assert.ok(stylesCss.includes('#kfPlay .kf-art-box[hidden] { display: none !important; }'), 'styles.css must keep hidden #kfPlayArtBox hidden on mobile/desktop');
assert.ok(!kfSrc.includes('COMBO`') && !kfSrc.includes("COMBO'"), 'app-kotoba-flow.js must not display COMBO text');
assert.ok(!studyVocabSrc.includes("COMBO'"), 'study-vocab.js must not display COMBO text');

console.log('[PASS] phase-633-vocab-jargon-and-fish-cleanup (vocab jargon cleanup, tautology root filter, hidden play pixel-art & Japanese streak verified)');
