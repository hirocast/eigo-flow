// Phase 361 regression tests for #555 & #558:
// 1-Cycle Reading Bridge (Vocab -> Grammar -> Passage) & Grammar Encounter Deficit Prioritization + Re-read Rotation
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const cycleSrc = fs.readFileSync('js/vocab/reading-grammar-cycle.js', 'utf8');
const storySrc = fs.readFileSync('js/kumon/app-story-roadmap.js', 'utf8');
const homeSrc = fs.readFileSync('js/home/app-focus-home.js', 'utf8');
const kfSrc = fs.readFileSync('js/vocab/app-kotoba-flow.js', 'utf8');
const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const indexSrc = fs.readFileSync('index.html', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Module registration & version parity >= v308
assert.ok(indexSrc.includes('<script src="./js/vocab/reading-grammar-cycle.js"></script>'), '#555/#558: index.html must load js/vocab/reading-grammar-cycle.js');
assert.ok(swSrc.includes("'./js/vocab/reading-grammar-cycle.js'"), '#555/#558: sw.js ASSETS must include ./js/vocab/reading-grammar-cycle.js');
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 308 && swVer === appVer, `Version parity >= v308 required: sw=${swVer} app=${appVer}`);

// 2. Wiring across Home, Kotoba Flow, Story Roadmap & Eiken Study
assert.ok(storySrc.includes('EigoFlowReadingGrammarCycle.pickNextBridgePair'), '#558: breakdown must delegate nextBridgePair to grammar-encounter picker');
assert.ok(homeSrc.includes("id: 'btnHomeReadingCycle'") && homeSrc.includes('setBridgeChain'), '#555: Home must expose 1-tap 1-cycle reading bridge button & chain');
assert.ok(kfSrc.includes("btnKfBridgeContinue") && kfSrc.includes('consumeBridgeChain'), '#555: Kotoba Flow clear screen must chain directly into Step 2 grammar -> Step 3 reading');
assert.ok(studySrc.includes('recordReadingGrammarEncounter'), '#558: answering reading passage must record grammar encounter count');

// 3. Runtime VM tests for grammar-deficit selection, re-read rotation, encounter dedupe, and bridge chaining
const sb = { console, Math, Array, Object, String, Number, Boolean };
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(cycleSrc, sb, { filename: 'reading-grammar-cycle.js' });
const api = sb.EigoFlowReadingGrammarCycle;
assert.ok(api && api.TARGET_ENCOUNTERS === 3);

const passages = [
  { id: 'p1', title: '【掲示】Library Notice', questions: [{ id: 'q1' }] },
  { id: 'p2', title: '【メール】Summer Camp', questions: [{ id: 'q2' }] },
  { id: 'p3', title: '【説明文】Green Park', questions: [{ id: 'q3' }] }
];
const bridgeApi = {
  getBridgeWords: () => ['a', 'b', 'c', 'd'],
  getBridgeGrammar: (id) => ({
    p1: { unitId: 'k3_passive', label: '受動態' },
    p2: { unitId: 'k3_perfect', label: '現在完了' },
    p3: { unitId: 'k3_passive', label: '受動態' }
  }[id])
};

// 3a. Unmastered passages: prioritizes grammar construction with fewest encounters (k3_perfect: 0 < k3_passive: 2)
const ks = { readingGrammarEncounters: { k3_passive: 2, k3_perfect: 0 }, readingPassageCount: { p1: 1 } };
const pick1 = api.pickNextBridgePair(passages, ks, () => false, bridgeApi);
assert.equal(pick1.passageId, 'p2', '#558: must prioritize unmastered passage whose grammar has fewest encounters');
assert.equal(pick1.grammarLabel, '現在完了');
assert.equal(pick1.isReread, false);

// 3b. Recording encounter deduplicates within same session unless force=true
const rec1 = api.recordReadingGrammarEncounter(ks, 'p2', bridgeApi);
assert.equal(rec1.recorded, true);
assert.equal(ks.readingGrammarEncounters.k3_perfect, 1);
const recDup = api.recordReadingGrammarEncounter(ks, 'p2', bridgeApi);
assert.equal(recDup.recorded, false, 'Same passage in same session must not double-count');
assert.equal(ks.readingGrammarEncounters.k3_perfect, 1);

// 3c. Once all passages are mastered, re-read rotation picks the passage with lowest grammar encounters
const pickReread = api.pickNextBridgePair(passages, ks, () => true, bridgeApi);
assert.equal(pickReread.passageId, 'p2', '#558: when all passages mastered, re-read picks lowest grammar encounter count (1 < 2)');
assert.equal(pickReread.isReread, true);

// 3d. Bridge chain set/peek/consume
api.setBridgeChain({ passageId: 'p2', grammarLabel: '現在完了', onAfterVocab: () => 'ok' });
assert.equal(api.peekBridgeChain('bridge_p1'), null);
assert.ok(api.peekBridgeChain('bridge_p2'));
const consumed = api.consumeBridgeChain('bridge_p2');
assert.equal(consumed.passageId, 'p2');
assert.equal(api.peekBridgeChain('bridge_p2'), null);

console.log(`PASS phase-361-reading-grammar-cycle-issue555-558 (v${swVer}, 1-cycle bridge + grammar encounter rotation verified)`);
