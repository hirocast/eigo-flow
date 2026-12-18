// Phase 402 (#653, #657, #664) behavior regression test:
// - #653: 3-step reading flow (Vocab/Grammar -> 5 Short Slash Sentences -> Linked Passage) with guaranteed reappearance
// - #657: Slash reading chunk display & Speed reading (WPM) timer + best WPM persistence
// - #664: Single-passage ~5-question set (strictly 1 passage per sheet, never chains a second passage)

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadScript(ctx, relPath) {
  const code = fs.readFileSync(new URL('../../' + relPath, import.meta.url), 'utf8');
  vm.runInContext(code, ctx, { filename: relPath });
}

const ctx = vm.createContext({ window: {}, globalThis: {}, console });
ctx.window = ctx;
ctx.globalThis = ctx;

loadScript(ctx, 'js/data/core-banks.js');
loadScript(ctx, 'js/data/reading-vocab-bridge.js');
loadScript(ctx, 'js/vocab/reading-slash-flow.js');

const api = ctx.EigoFlowReadingSlashFlow;
const bridge = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE;
assert.ok(api && typeof api.buildSinglePassageFiveStepQueue === 'function', 'EigoFlowReadingSlashFlow must be exported');

// =========================================================================
// 1. #664: Strictly 1 passage & ~5 questions across all G5/G4/G3 passages
// =========================================================================
let totalPassages = 0;
for (const g of ['5', '4', '3']) {
  const list = (ctx.EIGO_FLOW_EIKEN_DATA[g] && ctx.EIGO_FLOW_EIKEN_DATA[g].reading) || [];
  for (const p of list) {
    totalPassages++;
    const qList = api.buildSinglePassageFiveStepQueue(p, bridge, list);
    const uniquePassageIds = new Set(qList.map((q) => q.passageId));
    assert.equal(uniquePassageIds.size, 1, `passage ${p.id} queue must contain strictly 1 passage`);
    assert.ok(uniquePassageIds.has(p.id), `passage ${p.id} mismatch`);
    assert.ok(qList.length >= 4 && qList.length <= 6, `passage ${p.id} should produce 4-6 questions, got ${qList.length}`);
    assert.ok(qList.some((q) => q._p664StepType === 'slash'), `passage ${p.id} must include slash/read-aloud question`);
    for (const q of qList) {
      assert.ok(Array.isArray(q.opts) && q.opts.length === 4, `4 opts required in ${q.id}`);
      assert.ok(q.ans >= 0 && q.ans < 4, `valid ans index required in ${q.id}`);
      assert.equal(new Set(q.opts).size, 4, `duplicate options in ${q.id}: ${JSON.stringify(q.opts)}`);
      assert.ok(q.exp && q.exp.length >= 10, `explanation required in ${q.id}`);
    }
  }
}
assert.ok(totalPassages >= 15, `expected >=15 core reading passages, got ${totalPassages}`);
console.log(`PASS #664: ${totalPassages} passages verified as strictly 1-passage 4-5 question sets`);

// =========================================================================
// 2. #657: Slash reading chunking & WPM calculation
// =========================================================================
{
  const s = 'After school I usually play the guitar with my friends in the park.';
  const slashed = api.slashSplitSentence(s);
  assert.ok(slashed.includes(' / '), `expected slash boundaries in: ${slashed}`);
  assert.equal(slashed.replace(/\s*\/\s*/g, ' '), s, 'slash split must preserve original words exactly');

  const wpmRes = api.computeWpm('One two three four five six seven eight nine ten.', 6000);
  assert.equal(wpmRes.words, 10);
  assert.equal(wpmRes.wpm, 100);
  assert.equal(api.getTargetWpm('5'), 60);
  assert.equal(api.getTargetWpm('4'), 80);
  assert.equal(api.getTargetWpm('3'), 100);
  console.log('PASS #657: slash chunking & WPM speed calculation verified');
}

// =========================================================================
// 3. #653: 5 short slash sentences grounded in passage + interactive UI wiring
// =========================================================================
{
  const p = ctx.EIGO_FLOW_EIKEN_DATA['5'].reading[0];
  const bWords = bridge.getBridgeWords(p.id);
  const bGram = bridge.getBridgeGrammar(p.id);
  const shorts = api.buildShortSlashSentences(p.passage, bWords, bGram);
  assert.ok(shorts.length >= 3 && shorts.length <= 5, `expected 3-5 short slash sentences, got ${shorts.length}`);
  for (const st of shorts) {
    assert.ok(st.slash && st.en, 'short sentence must have en and slash');
    if (st.kind === 'vocab') {
      assert.ok(api.hasPhraseInPassage(p.passage, st.focusEn), `practiced word "${st.focusEn}" must reappear in passage ${p.id}`);
    }
  }

  // Minimal DOM mock to verify slash toggle & speed timer state persistence
  const nodesById = {};
  const makeEl = (tag, attrs, ...children) => {
    const node = {
      tagName: tag,
      id: (attrs && attrs.id) || '',
      dataset: {},
      style: {},
      textContent: '',
      disabled: false,
      onclick: attrs && attrs.onclick,
      children: children.flat().filter((c) => c != null)
    };
    if (node.id) nodesById[node.id] = node;
    if (children.length === 1 && typeof children[0] === 'string') node.textContent = children[0];
    return node;
  };
  const passageBox = makeEl('div', null, p.passage);
  const ksMock = {};
  let saved = 0;
  const panels = api.buildReadingFlowPanels(
    { passageId: p.id, passage: p.passage },
    passageBox,
    { el: makeEl, bridgeApi: bridge, kmState: () => ksMock, saveData: () => { saved++; }, grade: '5' }
  );
  assert.ok(panels.flowBar && panels.slashBar, 'flowBar and slashBar must be created');
  assert.ok(nodesById.p653ShortSlashPanel, '#p653ShortSlashPanel must exist');
  assert.ok(nodesById.p657SlashToggleBtn, '#p657SlashToggleBtn must exist');
  assert.ok(nodesById.p657SpeedBtn, '#p657SpeedBtn must exist');

  // Toggle slash mode on and off
  nodesById.p657SlashToggleBtn.onclick();
  assert.equal(passageBox.dataset.slashMode, '1');
  assert.ok(passageBox.textContent.includes('/'), 'slash mode must insert / into passage');
  nodesById.p657SlashToggleBtn.onclick();
  assert.equal(passageBox.dataset.slashMode, '0');
  assert.equal(passageBox.textContent, p.passage);

  // Start & stop speed reading timer
  nodesById.p657SpeedBtn.onclick();
  nodesById.p657SpeedBtn.onclick();
  assert.ok(ksMock.readingSpeedBest && ksMock.readingSpeedBest[p.id] > 0, 'best WPM must be persisted');
  assert.ok(saved >= 1, 'saveData must be called on speed reading finish');

  // Verify app-eiken-core.js wires buildSinglePassageFiveStepQueue
  const coreSrc = fs.readFileSync(new URL('../../js/eiken/app-eiken-core.js', import.meta.url), 'utf8');
  assert.ok(coreSrc.includes('buildSinglePassageFiveStepQueue'), 'app-eiken-core.js must call buildSinglePassageFiveStepQueue');
  console.log('PASS #653: 3-step short slash sentences & interactive toggle/WPM persistence verified');
}
