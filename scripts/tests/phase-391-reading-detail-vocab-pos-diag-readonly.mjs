// Phase 391 regression tests for #679, #680, #681:
// - #679: Reading "もっとくわしい解説" always shows problem-specific detail (never empty button-only toggle) + listening sticky clearance
// - #680: Full vocab bank POS accuracy + zero rendered template non-sentences ("意味：")
// - #681: Precision diag result respects readonly mode & unambiguous grade switch/keep copy
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const dwSrc = fs.readFileSync('js/core/distractor-why.js', 'utf8');
const cssSrc = fs.readFileSync('css/styles.css', 'utf8');
const vbSrc = fs.readFileSync('js/data/vocab-banks.js', 'utf8');
const pdSrc = fs.readFileSync('js/fluency/app-pinnacle-drill.js', 'utf8');
const dcSrc = fs.readFileSync('js/kumon/diag-runner.js', 'utf8') + '\n' + fs.readFileSync('js/kumon/app-diag-clinic.js', 'utf8');

// --- #679: cleanupEmptyExplainMore behavior ---
const sbDw = { console, Array, Object, String, Number, Boolean, RegExp };
sbDw.window = sbDw;
sbDw.globalThis = sbDw;
vm.runInNewContext(dwSrc, sbDw, { filename: 'js/core/distractor-why.js' });
const dwApi = sbDw.EigoFlowDistractorWhy;

function makeNode(tag, cls, text) {
  const node = {
    tagName: tag.toUpperCase(),
    className: cls || '',
    textContent: text || '',
    children: [],
    parentNode: null,
    get firstChild() { return this.children[0] || null; },
    appendChild(ch) {
      if (ch.parentNode && ch.parentNode.children) {
        const idx = ch.parentNode.children.indexOf(ch);
        if (idx >= 0) ch.parentNode.children.splice(idx, 1);
      }
      ch.parentNode = this;
      this.children.push(ch);
      return ch;
    },
    insertBefore(ch, ref) {
      if (ch.parentNode && ch.parentNode.children) {
        const idx = ch.parentNode.children.indexOf(ch);
        if (idx >= 0) ch.parentNode.children.splice(idx, 1);
      }
      ch.parentNode = this;
      const rIdx = this.children.indexOf(ref);
      if (rIdx >= 0) this.children.splice(rIdx, 0, ch);
      else this.children.push(ch);
      return ch;
    },
    removeChild(ch) {
      const idx = this.children.indexOf(ch);
      if (idx >= 0) this.children.splice(idx, 1);
      ch.parentNode = null;
      return ch;
    },
    querySelector(sel) {
      const target = sel.replace(/^\./, '');
      for (const c of this.children) {
        if (String(c.className || '').split(/\s+/).includes(target)) return c;
        const deep = c.querySelector(sel);
        if (deep) return deep;
      }
      return null;
    }
  };
  return node;
}

// Case A: Button-only <details> (🔊 英語を聞く + 📄 本文・根拠を見直す) -> MUST be unwrapped & removed
const boxA = makeNode('div', '', '');
const moreA = makeNode('details', 'p141-explain-more', '');
const bodyA = makeNode('div', 'p141-explain-more-body', '');
bodyA.appendChild(makeNode('button', 'btn sm ek-explain-audio-btn', '🔊 英語を聞く'));
bodyA.appendChild(makeNode('button', 'btn xs soft p244-back-passage-btn', '📄 本文・根拠を見直す'));
moreA.appendChild(bodyA);
boxA.appendChild(moreA);
const removedA = dwApi.cleanupEmptyExplainMore({ getElementById: (id) => (id === 'ekExplainBox' ? boxA : null) });
assert.equal(removedA, true, '#679: button-only explain-more must be collapsed/hidden');
const remMoreA = boxA.querySelector('.p141-explain-more');
assert.ok(remMoreA === null || remMoreA.hidden === true, '#679/#687: empty details toggle must not remain visible');
assert.ok(boxA.children.filter(c => c !== remMoreA).length === 2, '#679: unwrapped action buttons remain accessible');

// Case B: Reading detail sibling (.p676-reading-detail) -> moved INTO .p141-explain-more-body & kept
const boxB = makeNode('div', '', '');
const detailB = makeNode('div', 'distractor-why-line p676-reading-detail', '📌 他の選択肢が違う理由・根拠の英文');
const moreB = makeNode('details', 'p141-explain-more', '');
const bodyB = makeNode('div', 'p141-explain-more-body', '');
bodyB.appendChild(makeNode('button', 'btn xs soft p244-back-passage-btn', '📄 本文・根拠を見直す'));
moreB.appendChild(bodyB);
boxB.appendChild(detailB);
boxB.appendChild(moreB);
const removedB = dwApi.cleanupEmptyExplainMore({ getElementById: (id) => (id === 'ekExplainBox' ? boxB : null) });
assert.equal(removedB, false, '#679: details with reading detail must stay openable');
assert.equal(bodyB.firstChild, detailB, '#679: .p676-reading-detail must move inside .p141-explain-more-body');
assert.ok(cssSrc.includes('#ekStageWrap[data-part="listening"]:has(#ekExplainBox:not([hidden])) #ekPlayBody') && /padding-bottom:\s*(?:76|108)px/.test(cssSrc), '#679: listening stage must clear sticky bar');

// --- #680: Full vocab bank POS accuracy & zero template non-sentence rendering ---
const sbVoc = { Set, Object, Array, String, Number, Math, RegExp, Date };
sbVoc.window = sbVoc;
vm.createContext(sbVoc);
vm.runInContext(vbSrc, sbVoc);
vm.runInContext(pdSrc, sbVoc);
sbVoc.EigoFlowPinnacleDrill.create({
  wrapFn: () => {}, EIKEN_EXAM_DATA: {}, EIKEN3_FULL_VOCAB: sbVoc.EIGO_FLOW_VOCAB_BANKS.EIKEN3_FULL_VOCAB,
  el: () => ({}), $: () => null, sfx: { tap: () => {} }, kmState: () => ({}), saveData: () => {}, renderFluencyDojo: () => {}
});
const exApi = sbVoc.EigoFlowVocabExample;

const posChecks = [
  ['study', '勉強する', 'verb'],
  ['sunny', '晴れの', 'adj'],
  ['cloudy', 'くもりの', 'adj'],
  ['rainy', '雨の', 'adj'],
  ['snowy', '雪の', 'adj'],
  ['go', '行く', 'verb'],
  ['brush', 'みがく', 'verb'],
  ['close', '閉める', 'verb'],
  ['like', '好きだ', 'verb'],
  ['sometimes', 'ときどき', 'adv']
];
for (const [en, ja, exp] of posChecks) {
  assert.equal(exApi.detectPos(en, ja), exp, `#680: POS mismatch for ${en} (${ja})`);
}

// Verify study in vocab-banks.js has verb translation (not bare noun 勉強)
assert.equal(vbSrc.includes("['study','勉強']"), false, '#680: study in school category must not have noun-only translation 勉強');

// Verify fallback returns hasExample: false and UI guards skip rendering template non-sentences
const parentEx = exApi.getExample('parent', '親');
assert.equal(parentEx.hasExample, false, '#680: words without real example must flag hasExample: false');
assert.ok(pdSrc.includes('exObj.hasExample !== false'), '#680: renderG5VocabBank must skip template non-sentences');
assert.ok(dcSrc.includes('exObj.hasExample !== false'), '#680: vocab detail modal must skip template non-sentences');

// --- #681: Precision diag readonly & unambiguous grade copy ---
assert.ok(dcSrc.includes('window.__EIGO_FLOW_READONLY__') && dcSrc.includes('確認モード（readonly）のため、診断結果や目標級の変更は保存されません'), '#681: diag result must reflect readonly state');
assert.ok(dcSrc.includes('のままにする（変更なし）') && dcSrc.includes('のまま続けます（変更なし）'), '#681: diag grade keep button & toast must be unambiguous');

console.log('PASS phase-391-reading-detail-vocab-pos-diag-readonly (#679/#680/#681 verified)');
