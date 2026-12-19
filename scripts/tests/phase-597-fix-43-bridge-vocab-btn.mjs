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
assert.ok(swVer >= 536, `expected version >= 536, got v${swVer}`);

function makeEl(tag, attrs, ...children) {
  const flat = children.flat(Infinity).filter((c) => c != null && c !== false);
  return {
    tag,
    attrs: attrs || {},
    children: flat,
    textContent: flat.map((c) => (typeof c === 'object' ? (c.textContent || '') : String(c))).join(''),
  };
}
function findAll(node, pred, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (pred(node)) out.push(node);
  for (const c of node.children || []) findAll(c, pred, out);
  return out;
}

const studySrc = read('js/eiken/app-eiken-study.js');

function runPanel({ preW, preG, wordCount, withStarter }) {
  const started = [];
  const words = Array.from({ length: wordCount }, (_, i) => ({ en: 'word' + i, ja: '意味' + i }));
  const ks = {
    kfCleared: preW ? { bridge_p1_lv1: true } : {},
    bridgeGrammarDone: preG ? { p1: true } : {},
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
    EIGO_FLOW_READING_VOCAB_BRIDGE: {
      getBridgeWords: () => words,
      getBridgeGrammar: () => ({ label: '過去形', example: 'I went there.', tip: '過去の出来事' }),
    },
    EigoFlowStageReadingGuide: {
      sanitizeBulletCircledNumbers: (s) => s,
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(studySrc, ctx, { filename: 'js/eiken/app-eiken-study.js' });
  const app = {
    el: makeEl,
    kmState: () => ks,
    soundAllowed: () => false,
    speakNow: () => {},
    EIKEN_EXAM_DATA: {
      '5': { reading: [{ id: 'p1', title: 'Test Passage' }] },
      '4': { reading: [] },
      '3': { reading: [] },
    },
    startKotobaFlowStage: withStarter ? (cat, lv) => started.push({ catId: cat.id, lv }) : undefined,
  };
  const studyMod = ctx.EigoFlowEikenStudy.create(app);
  const panel = studyMod.p92BuildReadingBridgePanel('p1', { passageQuestions: [] });
  return { panel, started };
}

// 1. Incomplete word pre-study with >=4 words shows primary 1-tap button and launches Lv.1
const r1 = runPanel({ preW: false, preG: false, wordCount: 5, withStarter: true });
const btns1 = findAll(r1.panel, (n) => n.attrs && String(n.attrs.class || '').includes('p597-bridge-vocab-btn'));
assert.equal(btns1.length, 1, 'must render word master button when words >= 4');
assert.equal(btns1[0].textContent, '📝 単語5語を先にマスター');
assert.ok(String(btns1[0].attrs.class).includes('primary'));
btns1[0].attrs.onclick();
assert.deepEqual(r1.started, [{ catId: 'bridge_p1', lv: 1 }]);

// 2. Completed word pre-study switches button to soft review state
const r2 = runPanel({ preW: true, preG: false, wordCount: 5, withStarter: true });
const btns2 = findAll(r2.panel, (n) => n.attrs && String(n.attrs.class || '').includes('p597-bridge-vocab-btn'));
assert.equal(btns2.length, 1);
assert.equal(btns2[0].textContent, '✅ 単語5語をもう一度確認');
assert.ok(String(btns2[0].attrs.class).includes('soft'));

// 3. Fewer than 4 words hides button cleanly
const r3 = runPanel({ preW: false, preG: false, wordCount: 3, withStarter: true });
const btns3 = findAll(r3.panel, (n) => n.attrs && String(n.attrs.class || '').includes('p597-bridge-vocab-btn'));
assert.equal(btns3.length, 0);

// 4. Missing startKotobaFlowStage hides button safely (no throw)
const r4 = runPanel({ preW: false, preG: false, wordCount: 5, withStarter: false });
const btns4 = findAll(r4.panel, (n) => n.attrs && String(n.attrs.class || '').includes('p597-bridge-vocab-btn'));
assert.equal(btns4.length, 0);

console.log('PASS phase-597-fix-43-bridge-vocab-btn.mjs');
