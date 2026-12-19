#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.equal(swVer, appVer, 'sw.js and js/app.js versions must match');
assert.ok(swVer >= 537, `expected version >= 537, got v${swVer}`);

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

function runRelay({ preG }) {
  const log = [];
  let savedChain = null;
  const words = Array.from({ length: 5 }, (_, i) => ({ en: 'w' + i, ja: '訳' + i }));
  const ks = {
    kfCleared: {},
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
    EigoFlowReadingGrammarCycle: {
      setBridgeChain: (chain) => {
        savedChain = chain;
        log.push('setBridgeChain:' + chain.passageId + ':' + chain.grade);
      },
    },
    EigoFlowEikenAux: {
      create: () => ({
        p94OpenGrammarBridge: (pid, cb) => {
          log.push('grammarBridge:' + pid);
          if (typeof cb === 'function') cb();
        },
      }),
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
    showView: (v) => log.push('showView:' + v),
    startEikenPart: (part, _a, opts) => log.push('startReading:' + part + ':' + (opts && opts.targetPassageId)),
    startKotobaFlowStage: (cat, lv) => log.push('startVocab:' + cat.id + ':' + lv),
  };
  const studyMod = ctx.EigoFlowEikenStudy.create(app);
  const panel = studyMod.p92BuildReadingBridgePanel('p1', { passageQuestions: [] });
  const btn = findAll(panel, (n) => n.attrs && String(n.attrs.class || '').includes('p597-bridge-vocab-btn'))[0];
  assert.ok(btn, 'word master button must exist');
  btn.attrs.onclick();
  assert.ok(savedChain && typeof savedChain.onAfterVocab === 'function', 'chain must register onAfterVocab');
  savedChain.onAfterVocab();
  return log;
}

// 1. When grammar pre-study is NOT done: vocab -> grammar bridge -> back to reading
const l1 = runRelay({ preG: false });
assert.deepEqual(l1, [
  'setBridgeChain:p1:5',
  'startVocab:bridge_p1:1',
  'grammarBridge:p1',
  'showView:viewEiken',
  'startReading:reading:p1',
]);

// 2. When grammar pre-study IS done: vocab -> straight back to reading
const l2 = runRelay({ preG: true });
assert.deepEqual(l2, [
  'setBridgeChain:p1:5',
  'startVocab:bridge_p1:1',
  'showView:viewEiken',
  'startReading:reading:p1',
]);

console.log('PASS phase-598-fix-124-bridge-relay.mjs');
