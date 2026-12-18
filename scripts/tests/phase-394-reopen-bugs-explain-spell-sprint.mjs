// Phase 394 regression test (#687/#688/#689):
// - #687: Reading detail (.p676-reading-detail) preserved & empty .p141-explain-more hidden (no detach loop) + clean full quotes
// - #688: Spell dojo entry label generated dynamically from EigoFlowWritingAccentSpellHelper (no 1回10語・全50語) + typing start gate shows 5問目安
// - #689: p111Ctx exposed on EigoFlowApp & openVocabSprint registered in EntryHubs so home sprint & スピード4択 tab work
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const dwSrc = fs.readFileSync('js/core/distractor-why.js', 'utf8');
const exSrc = fs.readFileSync('js/data/eiken-extra.js', 'utf8');
const cardsSrc = fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const scoreSrc = fs.readFileSync('js/fluency/app-score-typing.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');
const hubsSrc = fs.readFileSync('js/home/entry-hubs.js', 'utf8');

// #687: VM behavior test for cleanupEmptyExplainMore (keeps reading detail visible, hides empty without removing from DOM)
const sbDw = { console, Array, Object, String, Number, Boolean, RegExp, Date, setTimeout };
sbDw.window = sbDw;
sbDw.globalThis = sbDw;
vm.runInNewContext(dwSrc, sbDw, { filename: 'js/core/distractor-why.js' });
const dw = sbDw.EigoFlowDistractorWhy;
assert.equal(typeof dw.cleanupEmptyExplainMore, 'function', '#687: cleanupEmptyExplainMore must be exported');

// Case A: Reading detail present -> moved into body, more stays visible (hidden=false)
const readingDetailNode = { tagName: 'DIV', className: 'distractor-why-line p676-reading-detail', textContent: '📌 他の選択肢が違う理由\n・(2) 誤答', parentNode: null };
const audioBtnNode = { tagName: 'BUTTON', className: 'btn sm ek-explain-audio-btn', textContent: '🔊 英語を聞く', getAttribute: (k) => (k === 'data-ek-audio-btn' ? '1' : null) };
const bodyWithDetail = {
  children: [audioBtnNode],
  firstChild: audioBtnNode,
  insertBefore(n) { this.children.unshift(n); this.firstChild = this.children[0]; n.parentNode = this; },
  appendChild(n) { this.children.push(n); n.parentNode = this; }
};
const moreWithDetail = {
  hidden: true,
  attrs: { 'data-p687-empty': '1' },
  parentNode: null,
  querySelector(sel) { return sel === '.p141-explain-more-body' ? bodyWithDetail : null; },
  removeAttribute(k) { delete this.attrs[k]; },
  setAttribute(k, v) { this.attrs[k] = v; }
};
const boxWithDetail = {
  hidden: false,
  children: [readingDetailNode, moreWithDetail],
  querySelector(sel) {
    if (sel === '.p141-explain-more') return moreWithDetail;
    if (sel === '.p676-reading-detail') return readingDetailNode;
    return null;
  }
};
readingDetailNode.parentNode = boxWithDetail;
moreWithDetail.parentNode = boxWithDetail;
const cleanedA = dw.cleanupEmptyExplainMore({ getElementById: (id) => (id === 'ekExplainBox' ? boxWithDetail : null) });
assert.equal(cleanedA, false, '#687: substantive reading detail must not be treated as empty');
assert.equal(moreWithDetail.hidden, false, '#687: details with reading detail must be visible');
assert.equal(bodyWithDetail.children[0], readingDetailNode, '#687: reading detail must be placed inside .p141-explain-more-body');

// Case B: Button-only details -> buttons moved out, details kept in DOM with hidden=true (prevents MutationObserver recreate loop)
const onlyBtn = { tagName: 'BUTTON', className: 'btn sm ek-explain-audio-btn', textContent: '🔊 英語を聞く', getAttribute: () => '1' };
const emptyBody = { children: [onlyBtn] };
let removedCount = 0;
const emptyMore = {
  hidden: false,
  attrs: {},
  parentNode: null,
  querySelector(sel) { return sel === '.p141-explain-more-body' ? emptyBody : null; },
  setAttribute(k, v) { this.attrs[k] = v; }
};
const emptyBox = {
  hidden: false,
  movedOut: [],
  querySelector(sel) { return sel === '.p141-explain-more' ? emptyMore : null; },
  insertBefore(n) { this.movedOut.push(n); },
  removeChild() { removedCount += 1; }
};
emptyMore.parentNode = emptyBox;
const cleanedB = dw.cleanupEmptyExplainMore({ getElementById: (id) => (id === 'ekExplainBox' ? emptyBox : null) });
assert.equal(cleanedB, true, '#687: button-only details must be collapsed/hidden');
assert.equal(emptyMore.hidden, true, '#687: button-only details must be hidden');
assert.equal(emptyMore.attrs['data-p687-empty'], '1', '#687: empty marker attribute must be set');
assert.equal(removedCount, 0, '#687: must not removeChild .p141-explain-more to avoid MutationObserver detach loop');
assert.equal(emptyBox.movedOut.length, 1, '#687: audio button must be rescued to explain box');
assert.ok(dwSrc.includes("indexOf('p676-reading-detail') === -1"), '#687: refineDistractorWhy must not delete .p676-reading-detail');
assert.ok(exSrc.includes("When people learn a new language, they need to hear small differences"), '#687: er3_11b quote must start from sentence beginning');

// #688: Spell dojo dynamic label & typing start gate question count
assert.ok(!cardsSrc.includes('1回10語・全50語'), '#688: stale hardcoded 1回10語・全50語 must be removed');
assert.ok(cardsSrc.includes('EigoFlowWritingAccentSpellHelper'), '#688: spell dojo label must read from EigoFlowWritingAccentSpellHelper');
assert.ok(scoreSrc.includes('1回 ${goalQuestions}問目安') && scoreSrc.includes('0 / ${goalQuestions}問目安'), '#688: typing start gate must show 1回5問目安');

// #689: p111Ctx exposed & openVocabSprint wired in EntryHubs
assert.ok(appSrc.includes('p111Ctx: () => p111Ctx()'), '#689: p111Ctx must be exposed on APP bridge');
assert.ok(appSrc.includes('openVocabSprint: (g) =>'), '#689: openVocabSprint must be registered in EntryHubs');

const sbHubs = { console, Array, Object, String, Number, Boolean, RegExp };
sbHubs.window = sbHubs;
sbHubs.globalThis = sbHubs;
vm.runInNewContext(hubsSrc, sbHubs, { filename: 'js/home/entry-hubs.js' });
let sprintCalledWith = null;
sbHubs.EigoFlowEntryHubs.registerActions({
  getTargetGrade: () => '3',
  openVocabSprint: (g) => { sprintCalledWith = g; }
});
sbHubs.EigoFlowEntryHubs.openVocabHub('sprint', '3');
assert.equal(sprintCalledWith, '3', '#689: openVocabHub("sprint") must invoke openVocabSprint action');

console.log('PASS phase-394-reopen-bugs-explain-spell-sprint (#687/#688/#689 verified)');
