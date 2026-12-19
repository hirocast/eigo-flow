#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// Version sync check
const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 535, `expected version >= 535, got v${swVer}`);

// Minimal DOM builder helper
function makeEl(tag, attrs, ...children) {
  const flat = children.flat(Infinity).filter((c) => c != null && c !== false);
  return {
    tag,
    attrs: attrs || {},
    children: flat,
    open: !!(attrs && attrs.open),
    addEventListener() {},
    textContent: flat.map((c) => (typeof c === 'object' ? (c.textContent || '') : String(c))).join(''),
  };
}
function findAll(node, pred, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (pred(node)) out.push(node);
  for (const c of node.children || []) findAll(c, pred, out);
  return out;
}

// 1. Behavioral test: reading-slash-flow.js buildReadingFlowPanels pre-study status
const rsfSrc = read('js/vocab/reading-slash-flow.js');
function runRsf(preW, preG) {
  const ks = {
    kfCleared: preW ? { bridge_p1_lv1: true } : {},
    bridgeGrammarDone: preG ? { p1: true } : {},
    readingSlashDone: {},
  };
  const ctx = {
    window: {},
    console,
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    RegExp,
    JSON,
    setTimeout,
    clearTimeout,
    document: { createElement: (t) => makeEl(t, {}) },
    EIGO_FLOW_READING_VOCAB_BRIDGE: {
      getShortSlashSentences: () => [{ en: 'I like apples.', chunks: [['I like', '私は好き'], ['apples.', 'りんごが。']] }],
      getBridgeWords: () => [{ en: 'apple', ja: 'りんご' }],
      getBridgeGrammar: () => ({ label: '現在形', example: 'I like apples.', tip: '習慣を表す' }),
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(rsfSrc, ctx, { filename: 'js/vocab/reading-slash-flow.js' });
  const rsf = ctx.EigoFlowReadingSlashFlow;
  assert.ok(rsf && typeof rsf.buildReadingFlowPanels === 'function', 'buildReadingFlowPanels must exist');
  const panels = rsf.buildReadingFlowPanels(
    { passageId: 'p1', passage: 'I like apples. Apples are red.' },
    makeEl('div', {}),
    {
      el: makeEl,
      grade: '5',
      kmState: () => ks,
      saveData: () => {},
      soundAllowed: () => false,
      speakNow: () => {},
      queueLen: 5,
    }
  );
  const statusSpans = findAll(panels.flowBar, (n) => n.attrs && n.attrs.class === 'p596-prestudy-step-status');
  assert.equal(statusSpans.length, 1, 'must render .p596-prestudy-step-status span');
  return statusSpans[0];
}

const sNeither = runRsf(false, false);
assert.equal(sNeither.textContent, '①〜③ 単語未・構文未');
assert.ok(sNeither.attrs.style.includes('#475569'));

const sWordOnly = runRsf(true, false);
assert.equal(sWordOnly.textContent, '①〜③ 単語✅・構文未');
assert.ok(sWordOnly.attrs.style.includes('#b45309'));

const sGramOnly = runRsf(false, true);
assert.equal(sGramOnly.textContent, '①〜③ 単語未・構文✅');
assert.ok(sGramOnly.attrs.style.includes('#b45309'));

const sBoth = runRsf(true, true);
assert.equal(sBoth.textContent, '✅ 単語・構文');
assert.ok(sBoth.attrs.style.includes('#15803d'));

// 2. Source & contract check: app-eiken-study.js p92BuildReadingBridgePanel
const studySrc = read('js/eiken/app-eiken-study.js');
assert.ok(studySrc.includes('const wStat596 = preW ? \'✅\' : \'未\';'), 'word status indicator missing');
assert.ok(studySrc.includes('const gStat596 = preG ? \'✅\' : \'未\';'), 'grammar status indicator missing');
assert.ok(studySrc.includes('単語${wStat596} ${words.length}語／構文${gStat596} 🔑${gLabel596}'), 'separate summary status missing');
assert.ok(studySrc.includes("preG ? '✅ 例文をもう一度確認' : '📘 例文を1分確認'"), 'grammar button completion state missing');

// 3. Static contract check: no leftover collapsed `(preW || preG ? '✅' : '①〜③') + ' 単語・構文'`
assert.ok(!rsfSrc.includes("(preW || preG ? '✅' : '①〜③') + ' 単語・構文'"), 'old misleading OR badge must be removed');

console.log('PASS phase-596-fix-43-prestudy-status.mjs');
