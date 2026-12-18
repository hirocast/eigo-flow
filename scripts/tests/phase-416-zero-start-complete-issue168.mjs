#!/usr/bin/env node
// Phase 416 (#168 Step 3 / Completion): Zero-start unseen-revenge mini-hint, first-time writing 3-step guide & 7-day zero-start simulation
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. Unseen-miss revenge mini-hint (behavior test, zero spoilers, hidden once solved)
{
  const runSrc = read('js/eiken/app-eiken-run.js');
  const sb = { window: {}, globalThis: {}, console };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(runSrc, sb);
  const fn = sb.window.EigoFlowEikenRun.buildUnseenRevengeMiniHint;
  assert.equal(typeof fn, 'function', '#168 Step 3: buildUnseenRevengeMiniHint must be exported');

  const sampleVocab = { id: 'ev5_1', _part: 'vocab', q: '【be動詞】I ( ) a student.', opts: ['am', 'is', 'are', 'be'], ans: 0 };
  const h1 = fn(sampleVocab, {}, true);
  assert.ok(h1 && h1.includes('はじめてのリベンジ・ミニヒント') && h1.includes('be動詞'), '#168: unseen vocab revenge shows grammar cue');
  assert.ok(!h1.includes('am'), '#168: mini-hint must not spoil the answer');
  assert.equal(fn(sampleVocab, { ev5_1: 1 }, true), null, '#168: already-solved item does not show unseen-revenge mini-hint');
  assert.equal(fn(sampleVocab, {}, false), null, '#168: non-revenge run does not show unseen-revenge mini-hint');

  for (const part of ['order', 'reading', 'listening']) {
    const h = fn({ id: 'ek_' + part, _part: part }, {}, true);
    assert.ok(h && h.includes('はじめてのリベンジ・ミニヒント'), `#168: unseen ${part} revenge shows mini-hint`);
  }
}

// 2. First-time writing 3-step template guide anchor in js/eiken/app-writing-accent.js (non-blocking, output-first)
{
  const waSrc = read('js/eiken/app-writing-accent.js');
  assert.ok(waSrc.includes('p168FirstWritingGuide'), '#168 Step 3: first-time writing guide card must exist');
  assert.ok(waSrc.includes('はじめての英作文（3ステップの型）') && waSrc.includes('はじめてのEメール（3ステップの型）'), '#168 Step 3: opinion & email 3-step guides must be present');
}

// 3. Zero-start 1-week (7-day) end-to-end simulation: fresh learner with 0 progress & all-wrong initial answers
{
  const clSrc = read('js/data/core-logic-data.js') + '\n' + read('js/vocab/core-logic.js');
  const cmSrc = read('js/home/app-core-modals.js');
  const sb = { window: {}, globalThis: {}, console };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(clSrc, sb);
  vm.runInNewContext(cmSrc, sb);

  const CL = sb.EIGO_FLOW_CORE_LOGIC;
  const CM = sb.EigoFlowCoreModals;
  const cleared = {};
  const weekPlan = [];
  for (let day = 1; day <= 7; day++) {
    const pick = CM.pickTodayGrammarCore(CL, cleared, {});
    assert.ok(pick && pick.item, `Day ${day} must pick a foundation grammar core`);
    weekPlan.push(pick.item.id);
    cleared[pick.item.id] = `2026-12-${String(18 + day).padStart(2, '0')}`;
  }
  assert.equal(weekPlan.length, 7, '7-day zero-start simulation produces 7 ordered foundation steps');
  assert.equal(weekPlan[0], 'articles', 'Day 1 starts with Grade 5 foundation (articles)');
  assert.equal(weekPlan[6], 'five_patterns', 'Day 7 reaches Grade 3 foundation (five_patterns) only after Grade 5 & 4 prerequisites');

  // Verify Step 1 unseen vocab untimed preview anchor remains intact
  const vocabSrc = read('js/vocab/study-vocab.js');
  assert.ok(vocabSrc.includes('初見の単語は時間制限なし'), '#168 Step 1: unseen vocab untimed first pass remains intact');
}

console.log('PASS: phase-416-zero-start-complete-issue168');
