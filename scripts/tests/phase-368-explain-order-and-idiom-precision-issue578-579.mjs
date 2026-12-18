// Phase 368 regression tests for #578 & #579:
// 1. #578: Zero false-positive idioms (flying in the sky != be interested in), get up / so...that / how to / How many get chunk cards, G5/so...that/verb-like filter unrelated grammar/preps
// 2. #579: Order heading -> 🇯🇵 translation -> explanation/reasoning/idiom -> wrong reasons -> compact metadata; no duplicate ⭕; empty p141-explain-more unwrapped; bottom padding & scroll reset
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const trSrc = fs.readFileSync('js/core/answer-translation.js', 'utf8');
const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const distSrc = fs.readFileSync('js/core/distractor-why.js', 'utf8');
const coreModalsSrc = (fs.readFileSync('js/home/app-core-modals.js', 'utf8') + '\n' + fs.readFileSync('js/home/core-logic-modal.js', 'utf8'));
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// Load answer-translation & distractor-why in VM
const sb = { console, Math, Array, Object, String, Number, Boolean, RegExp };
sb.window = sb;
sb.globalThis = sb;
vm.runInNewContext(trSrc, sb, { filename: 'answer-translation.js' });
vm.runInNewContext(distSrc, sb, { filename: 'distractor-why.js' });
const api = sb.EigoFlowAnswerTranslation;
const distApi = sb.EigoFlowDistractorWhy;

// 1. #578: No false-positive 'be interested in' for "The bird is ( ) in the sky." (flying)
assert.equal(
  api.lookupIdiomChunkCard('The bird is (   ) in the sky.', 'is + 動詞のing形で「〜しているところ」現在進行形 → flying。'),
  null,
  '#578: "The bird is ( ) in the sky." (flying) must NOT match be interested in'
);
const intCard = api.lookupIdiomChunkCard('We are very (   ) in Japanese history.', 'be interested in 〜「〜に興味がある」。');
assert.ok(intCard && intCard.chunk.includes('be interested in'), '#578: real interested question must still match be interested in');

// 2. #578: Real idioms/constructions get chunk + breakdown + >=2 examples
for (const [q, exp, expectChunk] of [
  ['I usually get (   ) at six thirty.', 'get up で「起きる」。英検5級の最重要熟語！', 'get up'],
  ['He was (   ) tired that he went to bed early.', 'so 〜 that ...「とても〜なので…」。', 'so ＋ 形容詞'],
  ['Do you know (   ) to use this camera?', 'how to 〜「〜のしかた」。', 'how to'],
  ['How (   ) books do you have?', 'How many で「いくつ・何冊」。', 'How many']
]) {
  const card = api.lookupIdiomChunkCard(q, exp);
  assert.ok(card && card.chunk.includes(expectChunk), `#578: expected chunk card "${expectChunk}" for "${q}"`);
  assert.ok(card.breakdown && card.breakdown.length >= 10, `#578: breakdown required for "${expectChunk}"`);
  assert.ok(Array.isArray(card.examples) && card.examples.length >= 2, `#578: >=2 examples required for "${expectChunk}"`);
}

// 3. #578: Unrelated grammar/preposition filters in app-core-modals.js
assert.ok(
  coreModalsSrc.includes('isG5Item578') &&
  coreModalsSrc.includes('isSoThat578') &&
  coreModalsSrc.includes('isVerbLike578'),
  '#578: p108BuildHiddenCoreBox must filter G5 advanced grammar, so...that indirect/relative, and verb like'
);

// 4. #579: Explanation order, no duplicate ⭕, bottom padding & next-question scroll reset
const headingIdx = studySrc.indexOf("class: 'p268-result-heading'");
const explainIdx = studySrc.indexOf("class: 'p268-explain-body'");
const savedIdx = studySrc.indexOf("class: 'p217-saved-notice'");
assert.ok(headingIdx > 0 && explainIdx > headingIdx && savedIdx > explainIdx, '#579: p217-saved-notice must render after p268-explain-body');
assert.ok(studySrc.includes("ex.style.paddingBottom = '92px';"), '#579: ekExplainBox must reserve bottom padding for sticky next button');
assert.ok(runSrc.includes('window.scrollTo(0, 0)'), '#579: loadEikenQuestionBase must reset scroll to top');
assert.ok(distSrc.includes('headingHasAns579'), '#579: distractor-why must skip duplicate ⭕ correct line when heading already shows answer');

// 5. #579: cleanupEmptyExplainMore unwraps audio-only details and removes empty accordion
const makeFakeNode = (tag, cls, txt) => {
  const n = {
    tagName: tag.toUpperCase(),
    className: cls || '',
    textContent: txt || '',
    children: [],
    parentNode: null,
    style: {},
    getAttribute: () => null,
    appendChild(c) { c.parentNode = n; n.children.push(c); return c; },
    insertBefore(c, ref) {
      c.parentNode = n;
      const i = n.children.indexOf(ref);
      if (i >= 0) n.children.splice(i, 0, c);
      else n.children.push(c);
      return c;
    },
    removeChild(c) {
      const i = n.children.indexOf(c);
      if (i >= 0) n.children.splice(i, 1);
      c.parentNode = null;
    },
    querySelector(sel) {
      const want = sel.replace(/^\./, '');
      for (const ch of n.children) {
        if (String(ch.className || '').split(/\s+/).includes(want)) return ch;
        const sub = ch.querySelector ? ch.querySelector(sel) : null;
        if (sub) return sub;
      }
      return null;
    }
  };
  return n;
};
const box = makeFakeNode('div', '', '');
const more = makeFakeNode('details', 'p141-explain-more', '');
const moreBody = makeFakeNode('div', 'p141-explain-more-body', '');
const audioBtn = makeFakeNode('button', 'btn sm ek-explain-audio-btn', '🔊 英語を聞く');
moreBody.appendChild(audioBtn);
more.appendChild(moreBody);
box.appendChild(more);
const fakeDoc = { getElementById: (id) => (id === 'ekExplainBox' ? box : null) };
assert.equal(distApi.cleanupEmptyExplainMore(fakeDoc), true, '#579: empty audio-only p141-explain-more must be unwrapped');
const remMore579 = box.querySelector('.p141-explain-more');
assert.ok(remMore579 === null || remMore579.hidden === true, '#579/#687: empty accordion must be hidden or removed');
assert.ok(box.querySelector('.ek-explain-audio-btn'), '#579: audio button must remain accessible after unwrap');

// 6. Version parity >= v315
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 315 && swVer === appVer, `Version parity >= v315 required: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-368-explain-order-and-idiom-precision-issue578-579 (v${swVer}, #578/#579 verified)`);
