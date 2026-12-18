// Phase 488 (#115) behavior regression test:
// Step 2 grammar bridge for er5_1 ("can（〜できる）と禁止の命令文"):
// - Always includes 1 can/cannot item AND 1 prohibition (Don't) item across 50 runs
// - Never leaks non-prohibition imperative ("Please open the window.") into prohibition-only filter
// - Explanation tip explicitly covers both can (question/negative) and Don't / Please do not

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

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
assert.ok(k5_5 && gEr5_1, '#115: k5_5 and er5_1 bridge grammar exist');

// Explanation covers can (including question/negative) and Don't + Please do not
assert.ok(/can＋動詞の原形/.test(gEr5_1.tip) && /Can＋主語|cannot/.test(gEr5_1.tip), '#115: tip explains can forms');
assert.ok(/Don't＋動詞の原形/.test(gEr5_1.tip) && /Please do not/.test(gEr5_1.tip), '#115: tip explains Don\'t and Please do not');

// Across 50 runs, er5_1 quiz ALWAYS has 1 can/cannot item and 1 Don't prohibition item, never plain Please open
for (let t = 0; t < 50; t++) {
  const qz = studyMod.p96BuildGrammarMiniQuiz(k5_5, 2, gEr5_1);
  assert.equal(qz.length, 2, '#115: returns 2 items');
  const hasCan = qz.some((q) => /\b(?:can|cannot)\b/i.test(q.en));
  const hasProhib = qz.some((q) => /\b(?:don't|do not)\b/i.test(q.en));
  const hasPlainPlease = qz.some((q) => /^Please\s+open/i.test(q.en));
  assert.ok(hasCan, `#115: run ${t} missing can/cannot item: ${qz.map(q => q.en).join(' | ')}`);
  assert.ok(hasProhib, `#115: run ${t} missing Don't prohibition item: ${qz.map(q => q.en).join(' | ')}`);
  assert.ok(!hasPlainPlease, `#115: run ${t} leaked non-prohibition Please open: ${qz.map(q => q.en).join(' | ')}`);
}

console.log('PASS #115: can & prohibition grammar title, tip, and 2-question quiz aligned');
