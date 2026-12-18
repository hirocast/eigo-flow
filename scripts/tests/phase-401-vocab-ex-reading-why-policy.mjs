// Phase 401 (#705, #706, #707) behavior regression test:
// - #705: Object collocations ({ en, ja }) normalize cleanly with zero "[object Object]" across all G5/G4/G3 vocab & study-vocab review list
// - #706: Grade 3 reading er3_11a has authored distractor reasons, stem-aware matching never calls passage words "記述がない", and fallback templates vary
// - #707: Home study-order policy card mounts into #viewHome .p85-focus-shell

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadScript(ctx, relPath) {
  const code = fs.readFileSync(new URL('../../' + relPath, import.meta.url), 'utf8');
  vm.runInContext(code, ctx, { filename: relPath });
}

// =========================================================================
// 1. #705: Zero "[object Object]" across all vocab examples & collocations
// =========================================================================
{
  const ctx = vm.createContext({
    window: {},
    globalThis: {},
    console,
    document: { getElementById: () => null, querySelectorAll: () => [], createElement: () => ({}) }
  });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  loadScript(ctx, 'js/data/core-logic-data.js');
  loadScript(ctx, 'js/vocab/core-logic.js');
  loadScript(ctx, 'js/data/vocab-banks.js');
  loadScript(ctx, 'js/data/word-episodes-g5-a.js');
  loadScript(ctx, 'js/data/word-episodes-g5-b.js');
  loadScript(ctx, 'js/data/word-episodes-ext.js');
  loadScript(ctx, 'js/fluency/app-pinnacle-drill.js');

  ctx.EigoFlowPinnacleDrill.create({
    EIKEN_EXAM_DATA: {},
    EIKEN5_FULL_VOCAB: ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN5_FULL_VOCAB,
    EIKEN4_FULL_VOCAB: ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN4_FULL_VOCAB,
    EIKEN3_FULL_VOCAB: ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN3_FULL_VOCAB,
    wrapFn: () => {},
    $: () => null,
    el: () => ({}),
    saveData: () => {},
    sfx: { tap: () => {} },
    soundAllowed: () => false,
    toast: () => {},
    kmState: () => ({})
  });

  const exApi = ctx.EigoFlowVocabExample;
  assert.ok(exApi && typeof exApi.getExample === 'function', 'EigoFlowVocabExample.getExample must exist');

  const allCats = [
    ...(ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN5_FULL_VOCAB || []),
    ...(ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN4_FULL_VOCAB || []),
    ...(ctx.EIGO_FLOW_VOCAB_BANKS.EIKEN3_FULL_VOCAB || [])
  ];
  let checked = 0;
  for (const cat of allCats) {
    for (const pair of (cat && cat.items) || []) {
      const en = Array.isArray(pair) ? pair[0] : (pair && pair.en);
      const ja = Array.isArray(pair) ? pair[1] : (pair && pair.ja);
      if (!en) continue;
      const ex = exApi.getExample(en, ja || '');
      assert.ok(ex && typeof ex.en === 'string' && typeof ex.ja === 'string', `non-string example for ${en}`);
      assert.ok(!ex.en.includes('[object Object]'), `[object Object] leaked in en for "${en}": ${ex.en}`);
      assert.ok(!ex.ja.includes('[object Object]'), `[object Object] leaked in ja for "${en}": ${ex.ja}`);
      checked++;
    }
  }
  assert.ok(checked >= 900, `expected >=900 vocab items, got ${checked}`);

  // Spot check words whose core-logic collocations are {en, ja} objects
  const objectCollWords = ['important', 'experience', 'interesting', 'popular', 'different'];
  for (const word of objectCollWords) {
    const ex = exApi.getExample(word, '');
    assert.ok(!ex.en.includes('[object Object]') && ex.en.length >= 3, `clean example expected for ${word}, got ${ex.en}`);
    assert.ok(!ex.ja.includes('[object Object]'), `clean ja expected for ${word}, got ${ex.ja}`);
  }

  // Verify study-vocab.js normalizes object w.ex cleanly
  const studyVocabSrc = fs.readFileSync(new URL('../../js/vocab/study-vocab.js', import.meta.url), 'utf8');
  assert.ok(studyVocabSrc.includes('rawEx705') && studyVocabSrc.includes('[object Object]'), 'study-vocab.js must guard against object w.ex');
  console.log(`PASS #705: ${checked} vocab items verified with zero [object Object]`);
}

// =========================================================================
// 2. #706: Stem-aware reading distractor reasons + er3_11a authored reasons
// =========================================================================
{
  const ctx = vm.createContext({ window: {}, globalThis: {}, console });
  ctx.window = ctx;
  ctx.globalThis = ctx;
  loadScript(ctx, 'js/core/distractor-why.js');
  loadScript(ctx, 'js/data/eiken-extra.js');

  const api = ctx.EigoFlowDistractorWhy;
  const p30 = ctx.EIGO_FLOW_EIKEN_EXTRA.P30_EXTRA_READINGS['3'] || [];
  let er3_11a = null;
  let er3_11Passage = '';
  for (const p of p30) {
    for (const q of p.questions || []) {
      if (q.id === 'er3_11a') {
        er3_11a = q;
        er3_11Passage = p.passage;
      }
    }
  }
  assert.ok(er3_11a, 'er3_11a must exist in P30_EXTRA_READINGS');
  const res11a = api.buildReadingDistractorDetail({ ...er3_11a, passage: er3_11Passage, _part: 'reading' });
  assert.equal(res11a.lines.length, 3);
  for (const line of res11a.lines) {
    assert.ok(!line.includes('「used」に当たる記述は本文になく'), `er3_11a must not claim "used" is absent: ${line}`);
    assert.ok(!line.includes('に当たる記述は本文になく'), `er3_11a must use authored reasons: ${line}`);
  }

  // Synthetic non-custom question: distractor 0 uses inflected word "used" (passage has "use"/"using"),
  // distractors 1 and 2 have truly absent tokens -> must NOT repeat identical template
  const synth = api.buildReadingDistractorDetail({
    id: 'synth_p401_test',
    passage: 'When students study music, they use several parts of their brain together. Using music helps memory.',
    q: 'What happens when students study music?',
    opts: [
      'Only one small part of the brain is used.',
      'Students travel to a distant mountain.',
      'Teachers cancel every afternoon class.',
      'Several parts of their brain work together.'
    ],
    ans: 3,
    _part: 'reading'
  });
  assert.equal(synth.lines.length, 3);
  const line0 = synth.lines[0];
  assert.ok(!line0.includes('「used」'), `stem-matched word "used" must not be called absent: ${line0}`);
  const missingTemplateCount = synth.lines.filter((l) => l.includes('に当たる記述は本文になく')).length;
  assert.ok(missingTemplateCount <= 1, `fallback missing-word template must not repeat identically: ${JSON.stringify(synth.lines)}`);
  const bodies = synth.lines.map((l) => l.slice(l.indexOf('：') + 1).trim());
  assert.equal(new Set(bodies).size, bodies.length, `all distractor reasons must be distinct: ${JSON.stringify(bodies)}`);
  console.log('PASS #706: er3_11a authored reasons & stem-aware non-repetitive reading distractor logic verified');
}

// =========================================================================
// 3. #707: Home study-order policy card mounts into #viewHome .p85-focus-shell
// =========================================================================
{
  const cardsSrc = fs.readFileSync(new URL('../../js/home/app-focus-home-cards.js', import.meta.url), 'utf8');
  assert.ok(cardsSrc.includes("querySelector('#viewHome .p85-focus-shell')"), 'home cards must target #viewHome .p85-focus-shell');
  assert.ok(cardsSrc.includes('p700HomeStudyPolicy'), 'home cards must mount #p700HomeStudyPolicy');
  console.log('PASS #707: #p700HomeStudyPolicy mount target verified');
}
