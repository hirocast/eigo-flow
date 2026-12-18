import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. #561: Explanation order puts 正解 (answer reason) BEFORE バツの理由 across all formats
const fluencySrc = loadSrc('js/fluency/app-fluency-growth.js');
const cmpInsertIdx = fluencySrc.indexOf('.p222-review-link-notice, .p141-explain-more, .ek-explain-audio-row');
assert.ok(cmpInsertIdx > 0, '#561: app-fluency-growth.js must insert .ek-compare-card after explanation/translation/reasoning and before review-link/audio');
assert.ok(!fluencySrc.includes('ex.children[1]'), '#561: app-fluency-growth.js must no longer prepend .ek-compare-card at ex.children[1]');
const cmpOkIdx = fluencySrc.indexOf('⭕ 正解：');
const cmpNgIdx = fluencySrc.indexOf('❌ 選んだ答え：');
assert.ok(cmpOkIdx > 0 && cmpNgIdx > 0 && cmpOkIdx < cmpNgIdx, '#561: .ek-compare-card must render ⭕ 正解 before ❌ 選んだ答え');

const diagSrc = loadSrc('js/kumon/app-diag-clinic.js');
const diagBlockStart = diagSrc.indexOf('cmp.replaceChildren(');
const diagSlice = diagSrc.slice(diagBlockStart, diagBlockStart + 400);
assert.ok(diagBlockStart > 0 && diagSlice.indexOf('⭕ 正解：') >= 0 && diagSlice.indexOf('⭕ 正解：') < diagSlice.indexOf('が間違いの理由'), '#561: app-diag-clinic.js must show ⭕ 正解 before ❌ wrong reason');

const tenseSrc = loadSrc('js/vocab/app-tense-master.js');
const tenseStart = tenseSrc.indexOf('が間違いの理由');
const tenseSlice = tenseSrc.slice(Math.max(0, tenseStart - 600), tenseStart + 200);
assert.ok(tenseSlice.indexOf('⭕ 正解は') >= 0 && tenseSlice.indexOf('⭕ 正解は') < tenseSlice.indexOf('が間違いの理由'), '#561: app-tense-master.js must show ⭕ 正解 before ❌ wrong reason');

// 2. #563: Grade 5 interrogatives never leak 関係代名詞 / 関係副詞
const distractorCtx = {};
vm.createContext(distractorCtx);
vm.runInContext(loadSrc('js/core/distractor-why.js'), distractorCtx);
const dw = distractorCtx.EigoFlowDistractorWhy;
for (const opt of ['Who', 'Where', 'When', 'Which']) {
  const entry = dw.distractorNote(opt);
  const noteText = String(entry && entry.note || '');
  assert.ok(noteText.length > 0, `#563: "${opt}" must have a note`);
  assert.ok(!/関係代名詞|関係副詞/.test(noteText), `#563: "${opt}" default note must not mention 関係代名詞/関係副詞, got: ${noteText}`);
}

// 3. #563: How many ( ) do you have? related grammar strips unrelated 三単現
const studySrc = (loadSrc('js/eiken/app-eiken-study.js') + '\n' + loadSrc('js/eiken/eiken-answer-recorder.js'));
assert.ok(
  studySrc.includes('how\\s+many') || studySrc.includes('三単現・'),
  '#563: app-eiken-study.js must strip unrelated 三単現 from How many / plural linkedUnitTitle'
);

// 4. #566 & #563: Fixed idioms & set constructions use lookupIdiomChunkCard (形ごと覚える + 成り立ち + 複数例文) and skip forced reasoning
const atCtx = {};
vm.createContext(atCtx);
vm.runInContext(loadSrc('js/data/answer-translation-data.js'), atCtx);
vm.runInContext(loadSrc('js/core/answer-translation.js'), atCtx);
const AT = atCtx.EigoFlowAnswerTranslation;
assert.equal(typeof AT.lookupIdiomChunkCard, 'function', '#566: lookupIdiomChunkCard must be exported');

const lfCard = AT.lookupIdiomChunkCard('【頻出熟語】I am looking forward to (   ) to Kyoto.', 'look forward to 〜ing');
assert.ok(lfCard && lfCard.chunk.includes('look forward to'), '#566: looking forward to must return idiom chunk card');
assert.ok(Array.isArray(lfCard.examples) && lfCard.examples.length >= 2, '#566: idiom chunk card must provide >= 2 examples');
assert.equal(AT.deriveReasoningPath('【頻出熟語】I am looking forward to (   ) to Kyoto.', 'look forward to 〜ing'), '', '#566: fixed idiom must not emit forced reasoning path');

const waitCard = AT.lookupIdiomChunkCard('Please wait (   ) me at the station.', 'wait for で〜を待つ');
assert.ok(waitCard && waitCard.breakdown.includes('wait'), '#563: wait for must provide word-part breakdown');

const leaveCard = AT.lookupIdiomChunkCard('What time does Yuta leave home?', '何時に家を出ますか');
assert.ok(leaveCard && leaveCard.breakdown.includes('leave'), '#563: What time ... leave home must provide construction breakdown');

// 5. DOM test: applyAnswerReasoning renders .answer-idiom-card BEFORE .ek-compare-card
function makeEl(tag, cls, text) {
  const node = {
    tagName: tag.toUpperCase(),
    className: cls || '',
    textContent: text || '',
    style: { cssText: '' },
    children: [],
    parentNode: null,
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return idx >= 0 && idx + 1 < this.parentNode.children.length ? this.parentNode.children[idx + 1] : null;
    },
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    insertBefore(c, ref) {
      c.parentNode = this;
      const i = ref ? this.children.indexOf(ref) : -1;
      if (i >= 0) this.children.splice(i, 0, c); else this.children.push(c);
      return c;
    },
    querySelector(sel) {
      const want = sel.split(',').map((s) => s.trim().replace(/^\./, ''));
      for (const ch of this.children) {
        if (want.some((w) => String(ch.className || '').split(/\s+/).includes(w))) return ch;
      }
      return null;
    },
    getAttribute() { return null; }
  };
  return node;
}

const explainBox = makeEl('div', '', '');
explainBox.hidden = false;
explainBox.appendChild(makeEl('div', 'p268-result-heading', '❌ 惜しい！正解は「going」'));
explainBox.appendChild(makeEl('div', 'p268-explain-body', 'look forward to 〜ing で「〜するのを楽しみにする」。'));
explainBox.appendChild(makeEl('div', 'ek-compare-card', '⭕ 正解：going / ❌ 選んだ答え：go'));
const qBox = makeEl('div', 'ek-q-box', '【頻出熟語】I am looking forward to (   ) to Kyoto.');
const fakeDoc = {
  getElementById(id) { return id === 'ekExplainBox' ? explainBox : null; },
  querySelector(sel) { return sel.includes('.ek-q-box') ? qBox : null; },
  createElement(tag) { return makeEl(tag, '', ''); }
};

assert.equal(AT.applyAnswerTranslation(fakeDoc), true, '#566 DOM: translation inserted');
assert.equal(AT.applyAnswerReasoning(fakeDoc), true, '#566 DOM: idiom card inserted');
const classes = explainBox.children.map((c) => c.className);
const trIdx = classes.indexOf('answer-translation-line');
const expIdx = classes.indexOf('p268-explain-body');
const idiomIdx = classes.indexOf('answer-idiom-card');
const cmpIdx = classes.indexOf('ek-compare-card');
assert.ok(trIdx === 1 && expIdx === 2 && idiomIdx === 3 && idiomIdx < cmpIdx, `#561/#566/#579 DOM order must be heading -> translation -> explain -> idiom-card -> compare-card, got: ${classes.join(' -> ')}`);
assert.equal(classes.includes('answer-reasoning-line'), false, '#566 DOM: no forced reasoning-line alongside idiom card');

console.log('phase-362-explain-order-idiom-g5-issue561-563-566: OK');
