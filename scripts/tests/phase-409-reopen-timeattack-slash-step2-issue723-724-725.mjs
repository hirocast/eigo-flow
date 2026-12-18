// Phase 409 (#723, #724, #725) behavior regression test:
// - #723: Vocab Time Attack shows pre-start intro & fullscreen layout; timeout adds all unanswered words to drillWords
// - #724: Short slash sentences have 0 duplicates, provide toggleable chunkJa translations, and unify speed-reading word count
// - #725: Step 2 grammar mini-quiz filters strictly to heading grammar (can / prohibition), shows 1-line pattern, and renders fullscreen

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. #723: Vocab Time Attack intro screen, fullscreen, and unanswered timeout -> drillWords
{
  const sandbox = { window: {}, console };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/vocab/vocab-time-attack.js'), sandbox);
  const ta = sandbox.EigoFlowVocabTimeAttack;
  const batch20 = Array.from({ length: 20 }, (_, i) => ({ en: 'word' + i, ja: '意味' + i, grade: '5' }));
  const records = [
    { en: 'word0', ja: '意味0', isCorrect: true, elapsedMs: 1200, bucket: 'fast' },
    { en: 'word1', ja: '意味1', isCorrect: true, elapsedMs: 3100, bucket: 'drill' }
  ];
  const summary = ta.createRoundSummary(records, batch20);
  assert.equal(summary.fastWords.length, 1, '#723: 1 fast word');
  assert.equal(summary.unansweredCount, 18, '#723: 18 unanswered words tracked');
  assert.equal(summary.drillWords.length, 19, '#723: 1 slow + 18 unanswered = 19 drill words');

  const src = loadSrc('js/vocab/vocab-time-attack.js');
  assert.ok(src.includes('renderStartIntro();') && !src.includes('\n    startTimedRound(1);\n    return modal;'), '#723: opens intro screen before starting 60s timer');
  assert.ok(src.includes("intro.id = 'p723TimeAttackIntro'") && src.includes("btnStart.id = 'p666StartBtn'"), '#723: intro card and start button present');
  assert.ok(src.includes('background:#f8fafc;') && src.includes('min-height:100vh;'), '#723: opaque fullscreen overlay');
  assert.ok(src.includes('時間切れの未回答') && src.includes('すべて特訓対象に入れました'), '#723: timeout summary explains unanswered words added to drill');
  console.log('PASS #723: Vocab Time Attack intro, fullscreen & timeout unanswered->drill verified');
}

// 2. #724: Short slash sentences 0 duplicates, chunkJa present, unified word count
{
  const sandbox = { window: {}, console };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/data/core-banks.js'), sandbox);
  vm.runInNewContext(loadSrc('js/data/reading-vocab-bridge.js'), sandbox);
  vm.runInNewContext(loadSrc('js/data/reading-passage-ja.js'), sandbox);
  vm.runInNewContext(loadSrc('js/vocab/reading-slash-flow.js'), sandbox);

  const rsf = sandbox.EigoFlowReadingSlashFlow;
  const bridge = sandbox.EIGO_FLOW_READING_VOCAB_BRIDGE;
  const g5Readings = sandbox.EIGO_FLOW_EIKEN_DATA['5'].reading;
  const er5_1 = g5Readings.find((p) => p.id === 'er5_1');
  assert.ok(er5_1, 'er5_1 must exist');

  for (const p of g5Readings) {
    const bw = bridge.getBridgeWords(p.id) || [];
    const bg = bridge.getBridgeGrammar(p.id) || null;
    const items = rsf.buildShortSlashSentences(p.passage, bw, bg, p.id);
    const normSet = new Set(items.map((it) => it.en.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()));
    assert.equal(normSet.size, items.length, `#724: duplicate short slash sentence in ${p.id}`);
    for (const it of items) {
      assert.ok(typeof it.chunkJa === 'string' && it.chunkJa.length > 0, `#724: chunkJa missing in ${p.id}`);
    }
  }

  const rsfSrc = loadSrc('js/vocab/reading-slash-flow.js');
  assert.ok(rsfSrc.includes('p724-chunk-ja-btn') && rsfSrc.includes('p724-chunk-ja-box'), '#724: toggleable chunk translation UI present');
  assert.ok(loadSrc('js/eiken/app-eiken-aux.js').includes('EigoFlowReadingSlashFlow.countEnglishWords(passageText)'), '#724: word count unified with ReadingSlashFlow.countEnglishWords');
  console.log('PASS #724: Short slash 0 duplicates, chunkJa toggle & unified word count verified');
}

// 3. #725: Step 2 grammar quiz strictly matches heading grammar + pattern line + fullscreen
{
  const sandbox = { window: {}, console };
  sandbox.window = sandbox;
  vm.runInNewContext(loadSrc('js/data/core-banks.js'), sandbox);
  vm.runInNewContext(loadSrc('js/data/reading-vocab-bridge.js'), sandbox);
  vm.runInNewContext(loadSrc('js/eiken/app-eiken-study.js'), sandbox);

  const studyMod = sandbox.EigoFlowEikenStudy.create({
    KUMON_UNITS: sandbox.EIGO_FLOW_STUDY_UNITS,
    EIKEN_EXAM_DATA: sandbox.EIGO_FLOW_EIKEN_DATA,
    $: () => null,
    el: () => ({}),
    kmState: () => ({}),
    saveData: () => {},
    sfx: { ok: () => {}, ng: () => {}, tap: () => {} },
    soundAllowed: () => false,
    speakNow: () => {}
  });
  const k5_5 = sandbox.EIGO_FLOW_STUDY_UNITS.find((u) => u.id === 'k5_5');
  const gEr5_1 = sandbox.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar('er5_1');
  assert.ok(k5_5 && gEr5_1, 'k5_5 and er5_1 bridge grammar must exist');

  for (let t = 0; t < 20; t++) {
    const qz = studyMod.p96BuildGrammarMiniQuiz(k5_5, 2, gEr5_1);
    assert.equal(qz.length, 2, '#725: returns 2 quiz items');
    for (const q of qz) {
      assert.ok(!/writing an email|Let's play soccer/i.test(q.en), `#725: unrelated grammar leaked into er5_1 Step 2: ${q.en}`);
      assert.ok(/\b(?:can|cannot)\b|Please|Don't/i.test(q.en), `#725: Step 2 item must match can/prohibition: ${q.en}`);
    }
  }

  const auxSrc = loadSrc('js/eiken/app-eiken-aux.js');
  assert.ok(auxSrc.includes('p96BuildGrammarMiniQuiz(unit, 2, g)'), '#725: p94OpenGrammarBridge passes heading grammar filter');
  assert.ok(auxSrc.includes("id: 'p725GrammarPatternLine'"), '#725: upfront 1-line pattern box always shown');
  assert.ok(auxSrc.includes('min-height:calc(100vh - 24px);'), '#725: Step 2 renders fullscreen');
  console.log('PASS #725: Step 2 grammar alignment, 1-line pattern & fullscreen verified');
}
