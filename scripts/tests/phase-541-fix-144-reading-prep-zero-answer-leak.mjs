import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const load = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

function makeEl(tag, attrs, ...kids) {
  const node = {
    tagName: String(tag || 'DIV').toUpperCase(),
    textContent: '',
    children: [],
    style: {},
    dataset: {},
    appendChild(c) {
      if (c && typeof c === 'object') this.children.push(c);
      else if (c != null) this.textContent += String(c);
      return c;
    }
  };
  kids.flat(Infinity).forEach((k) => { if (k != null && k !== false) node.appendChild(k); });
  return node;
}

function collectText(node) {
  if (!node) return '';
  return (node.textContent || '') + ' ' + (node.children || []).map(collectText).join(' ');
}

const ctx = vm.createContext({
  window: {},
  globalThis: {},
  console,
  __EIGO_FLOW_READONLY__: true
});
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInContext(load('js/data/core-banks.js'), ctx);
vm.runInContext(load('js/data/reading-vocab-bridge.js'), ctx);
vm.runInContext(load('js/vocab/reading-slash-flow.js'), ctx);
vm.runInContext(load('js/eiken/app-eiken-study.js'), ctx);

const g5Readings = ctx.EIGO_FLOW_EIKEN_DATA['5'].reading;
const p5 = g5Readings[0]; // er5_1 Midori Library
const queue = ctx.EigoFlowReadingSlashFlow.buildSinglePassageFiveStepQueue(
  p5,
  ctx.EIGO_FLOW_READING_VOCAB_BRIDGE,
  g5Readings
);

// 1. Short slash prep sentences for er5_1 must NOT expose:
// - Mondays (Q1 answer)
// - Tuesday - Sunday (complementary open-day range leaking Monday closed!)
// - five (Q2 answer)
const bWords = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeWords(p5.id);
const bGram = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE.getBridgeGrammar(p5.id);
const shorts = ctx.EigoFlowReadingSlashFlow.buildShortSlashSentences(
  p5.passage, bWords, bGram, p5.id, queue[0], queue
);
assert.ok(shorts.length >= 3, `er5_1 must produce >=3 safe prep sentences, got ${shorts.length}`);
assert.ok(!shorts.some(s => /\bMondays?\b/i.test(s.en)), 'Prep must not leak Mondays');
assert.ok(!shorts.some(s => /Tuesday\s*[-–—~]\s*Sunday/i.test(s.en)), 'Prep must not leak Tuesday - Sunday (eliminates to Monday closed)');
assert.ok(!shorts.some(s => /\bfive\b/i.test(s.en)), 'Prep must not leak five (Q2 answer)');

// 2. Reading bridge panel (p92BuildReadingBridgePanel) must mask answer tokens in grammar example AND hide tested vocab JP meaning
const studyMod = ctx.EigoFlowEikenStudy.create({
  el: makeEl,
  kmState: () => ({}),
  soundAllowed: () => false,
  speakNow: () => {},
  EK: { queue }
});
const bridgePanel = studyMod.p92BuildReadingBridgePanel(p5.id, { passageQuestions: queue });
assert.ok(bridgePanel, 'Bridge panel must render for er5_1');
const panelText = collectText(bridgePanel);
assert.ok(!/\bfive\b/i.test(panelText), `Bridge panel grammar example must mask 'five', got: ${panelText}`);
assert.ok(panelText.includes('(___)'), 'Masked grammar example must show (___)');

const qVocab = queue.find(q => q._p664StepType === 'vocab');
const mVoc = String(qVocab.q || '').match(/「([^」]+)」/);
const testedWord = mVoc && mVoc[1];
const testedJa = qVocab.opts[qVocab.ans];
assert.ok(testedWord && testedJa, 'Vocab question must have word and JP answer');
assert.ok(!panelText.includes(`${testedWord}：${testedJa}`), `Bridge panel must not leak tested vocab '${testedWord}：${testedJa}'`);
assert.ok(panelText.includes(`${testedWord}（意味は設問で確認）`), 'Bridge panel must hide tested vocab meaning with confirmation note');

// 3. Also catches English-phrased vocab questions ("What does 'library' mean in Japanese?")
const enVocQs = [{ q: 'What does "library" mean in Japanese?', opts: ['学校', '図書館', '公園', '駅'], ans: 1 }];
const enTested = ctx.EigoFlowReadingSlashFlow.collectTestedVocab(enVocQs);
assert.equal(enTested.library, true, 'collectTestedVocab must detect English-phrased vocab questions');

console.log('PASS phase-541-fix-144-reading-prep-zero-answer-leak');
