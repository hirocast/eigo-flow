#!/usr/bin/env node
// Phase 321 (v267): Regression test for Issues #388, #389, #391
// - #388: Grammar errors, multiple-valid-answer distractors, insufficient explanations
// - #389: 11 order-question Japanese-English mismatches
// - #391: Context-aware p13SpecificWrongReason & accurate DISTRACTOR_NOTES
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

// 1. Version parity v267
const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
assert.ok(swVer >= 267, 'sw.js version >= v267');
assert.ok(read('js/app.js').includes('v' + swVer), 'js/app.js matches sw.js version');

// 2. Load data files into sandbox
const sandbox = { console, registerRelayTownGradeData: (g, d) => { sandbox._gradePacks = sandbox._gradePacks || {}; sandbox._gradePacks[g] = d; } };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
for (const f of [
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g3-ultimate-pack.js',
  'js/data/fluency-lessons.js',
  'js/data/grade-2p.js',
  'js/core/distractor-why.js',
]) {
  vm.runInContext(read(f), sandbox);
}

// Helper to find item by id across nested arrays/objects
function findById(obj, id, seen = new Set()) {
  if (!obj || typeof obj !== 'object' || seen.has(obj)) return null;
  seen.add(obj);
  if (!obj || typeof obj !== 'object') return null;
  if (obj.id === id) return obj;
  if (Array.isArray(obj)) {
    for (const el of obj) {
      const hit = findById(el, id, seen);
      if (hit) return hit;
    }
  } else {
    for (const k of Object.keys(obj)) {
      const hit = findById(obj[k], id, seen);
      if (hit) return hit;
    }
  }
  return null;
}

const allData = Object.values(sandbox.window);
const getItem = (id) => {
  for (const d of allData) {
    const hit = findById(d, id);
    if (hit) return hit;
  }
  return null;
};

// --- Issue #388 checks ---
{
  const el3_47 = getItem('el3_47');
  assert.ok(el3_47 && !el3_47.exp.includes('間接疑問文'), 'el3_47 no longer mislabels Where is ~? as 間接疑問文');
  assert.ok(el3_47.exp.includes('Walk two blocks'), 'el3_47 explains direction answer');

  const ev4_3 = getItem('ev4_3');
  assert.ok(ev4_3.exp.includes('条件のif') && ev4_3.exp.includes('〜かどうか'), 'ev4_3 distinguishes conditional if');

  const eo4_19 = getItem('eo4_19');
  assert.ok(eo4_19.exp.includes('条件の接続詞 If') && eo4_19.exp.includes('〜かどうか'), 'eo4_19 distinguishes conditional If');

  const ev3_18 = getItem('ev3_18');
  assert.ok(ev3_18.exp.includes('〜かどうか') && ev3_18.exp.includes('will rain'), 'ev3_18 explains why will rain is allowed');

  const ev4_68 = getItem('ev4_68');
  assert.ok(ev4_68.exp.includes('stop to watch'), 'ev4_68 contrasts stop to watch');

  const el5_49 = getItem('el5_49');
  assert.ok(el5_49.exp.includes('Yes, I am.') && el5_49.exp.includes('Are you'), 'el5_49 explains why Yes, I am. is wrong');

  for (const id of ['ev3_10', 'ev3_37', 'tq5']) {
    const it = getItem(id);
    assert.ok(it, `${id} exists`);
    assert.ok(!it.opts.includes('already'), `${id} no longer has ambiguous 'already'`);
    assert.ok(it.opts.includes('still'), `${id} uses 'still' distractor`);
    assert.equal(it.opts[it.ans], 'yet', `${id} correct answer remains 'yet'`);
  }

  const ev4_27 = getItem('ev4_27');
  assert.deepEqual(Array.from(ev4_27.opts), ['must', 'has', 'is', 'does']);
  assert.equal(ev4_27.opts[ev4_27.ans], 'must');

  const ev2p_8 = getItem('ev2p_8');
  assert.ok(!ev2p_8.opts.includes('trained') && ev2p_8.opts.includes('trains'), 'ev2p_8 replaces trained with trains');
  assert.equal(ev2p_8.opts[ev2p_8.ans], 'training');

  const ev5_22 = getItem('ev5_22');
  assert.ok(!ev5_22.opts.includes('What') && ev5_22.opts.includes('Where'), 'ev5_22 replaces What with Where');
  assert.equal(ev5_22.opts[ev5_22.ans], 'How');

  const ev4_6 = getItem('ev4_6');
  assert.ok(ev4_6.q.includes('last year') && ev4_6.full.includes('last year'), 'ev4_6 pins past tense with last year');
  assert.ok((read('js/data/answer-translation-data.js') + '\n' + read('js/core/answer-translation.js')).includes('My father () me a new watch for my birthday last year.'), 'answer-translation synced for ev4_6');

  const el3_45 = getItem('el3_45');
  assert.ok(el3_45.exp.includes('ふさがっていない'), 'el3_45 explains No = not taken');

  const tq22 = getItem('tq22');
  assert.ok(tq22.en.includes('learned then for the first time'), 'tq22 matches 初めて知った');
}

// --- Issue #389 checks (all 11 order items aligned) ---
{
  const expectedJa = {
    eo3_16: '私たちが昨日買ったケーキはおいしかった。',
    eo3_17: '私はパーティーに何を着ていくべきかわかりません。',
    eo3_35: '私は彼女に何を買うべきか分かりません。',
    eo4_12: '昨日、雨が降ったので家にいました。',
    eo4_14: '雨が降り始めたとき、私は家にいました。',
    eo4_15: '英語を話すことは私にとってとても楽しいです。',
    eo4_18: '私は彼がとても親切な人だと思います。',
    eo4_20: '私は友達と英語を勉強するのが好きです。',
    eo5_11: 'あなたのお兄さんは英語を上手に話せますか？',
    eo5_16: 'あなたの誕生日会はいつですか？',
    eo5_17: 'メアリーは今、本を読んでいます。',
  };
  for (const [id, ja] of Object.entries(expectedJa)) {
    const it = getItem(id);
    assert.ok(it, `${id} exists`);
    assert.equal(it.ja, ja, `${id} Japanese prompt matches English answer`);
  }
}

// --- Issue #391 checks ---
{
  const diagSrc = read('js/kumon/app-diag-clinic.js');
  assert.ok(!diagSrc.includes('この文の文法ルール・文脈には'), 'hollow fallback template removed from app-diag-clinic.js');
  assert.ok(diagSrc.includes('p13SpecificWrongReason(chosen, correct, item)'), 'recordEikenAnswer passes item to p13SpecificWrongReason');
  assert.ok(diagSrc.includes('on foot'), 'handles by vs on foot');
  assert.ok(diagSrc.includes('be made'), 'handles by vs made of/from');
  assert.ok(diagSrc.includes('場所の関係副詞 where'), 'handles which vs where');
  assert.ok(diagSrc.includes('短い語の比較級は -er'), 'handles more tall vs taller');
  assert.ok(diagSrc.includes('短い語の最上級は -est'), 'handles most high vs highest');

  const dw = sandbox.window.EigoFlowDistractorWhy;
  assert.ok(dw.distractorNote('yet').note.includes('疑問文：もう'), 'yet covers 疑問文：もう');
  assert.ok(dw.distractorNote('much').note.includes('How much'), 'much covers How much');
  assert.ok(dw.distractorNote('less').note.includes('形容詞'), 'less covers adjectives/adverbs');
  assert.ok(dw.distractorNote('least').note.includes('形容詞'), 'least covers adjectives/adverbs');
  assert.ok(dw.distractorNote('to').note.includes('不定詞') || dw.distractorNote('to').note.includes('原形'), 'to covers infinitive');
  assert.ok(dw.distractorNote('so').note.includes('that'), 'so covers so...that');
  assert.ok(dw.distractorNote('is').note.includes('3人称単数'), 'is specifies 3rd person singular');
  assert.ok(dw.distractorNote('are').note.includes('you'), 'are includes you');
  assert.ok(dw.distractorNote('was').note.includes('I'), 'was includes I');
  assert.ok(dw.distractorNote('were').note.includes('you'), 'were includes you');
  assert.ok(dw.distractorNote('where').note.includes('どこ'), 'where explains place without leaking 関係副詞 into Grade 5/4 (#563)');
  assert.ok(dw.distractorNote('when').note.includes('いつ'), 'when explains time without leaking 関係副詞 into Grade 5/4 (#563)');
  assert.ok(dw.distractorNote('any').note.includes('どれでも'), 'any includes affirmative どれでも');
}

console.log('PASS: phase-321-explanation-audit-fixes-issue388-389-391');
