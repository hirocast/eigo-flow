#!/usr/bin/env node
/**
 * Phase 767 regression test:
 * - Reading Q1-Q3 translation/summary/explanation MUST mask upcoming Q4 tested-vocab answers
 *   (e.g. er3_11 「発見した」/「発見しました」/「発見」) until Q4 is reached.
 * - Q4 vocab-check distractor reasons MUST include concrete word-meaning glosses (語義差)
 *   rather than repeating the same generic sentence across distractors.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const jaSrc = fs.readFileSync('js/data/reading-passage-ja.js', 'utf8');
const slashSrc = fs.readFileSync('js/vocab/reading-slash-flow.js', 'utf8');
const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = (swSrc.match(/CACHE_NAME\s*=\s*['"]eigo-flow-v(\d+)['"]/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1];
assert.ok(swVer && appVer && swVer === appVer && Number(swVer) >= 694, `sw/app must match >= v694 (sw=${swVer}, app=${appVer})`);

// 1. Test maskUpcomingTerms and buildBox in VM
const ctx = { window: {}, globalThis: {}, document: { createElement(tag) { return { tagName: tag, className: '', style: {}, textContent: '', children: [], appendChild(c) { this.children.push(c); return c; } }; } } };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInNewContext(jaSrc, ctx);

const api = ctx.EigoFlowReadingJa;
assert.equal(typeof api.maskUpcomingTerms, 'function', 'maskUpcomingTerms must be exported');

const er3_11Item = { id: 'er3_11a', passageId: 'er3_11', _part: 'reading' };
const boxMasked = api.buildBox(er3_11Item, ['発見した']);
const bodyMasked = boxMasked.children[boxMasked.children.length - 1].textContent;
assert.ok(!bodyMasked.includes('発見'), `er3_11 Q1 translation must mask 発見 before Q4: ${bodyMasked}`);
assert.ok(bodyMasked.includes('（あとで出題）'), 'masked translation must show （あとで出題）');

const boxUnmasked = api.buildBox(er3_11Item, []);
const bodyUnmasked = boxUnmasked.children[boxUnmasked.children.length - 1].textContent;
assert.ok(bodyUnmasked.includes('発見しました'), 'after Q4, full translation must show 発見しました');

const sumMasked = api.maskUpcomingTerms('発見：音楽を聞くと単語を長く覚えられる', ['発見した']);
assert.ok(!sumMasked.includes('発見'), `summary must mask stem 発見: ${sumMasked}`);

// 2. Test Q4 vocab-check distractor reasons include concrete word-meaning glosses
const ctx2 = { window: {}, globalThis: {} };
ctx2.window = ctx2;
ctx2.globalThis = ctx2;
vm.runInNewContext(slashSrc, ctx2);
const rsf = ctx2.EigoFlowReadingSlashFlow;
const passage = {
  id: 'er3_11',
  title: 'How Music Helps Our Brains Learn',
  passage: 'Scientists have studied musicians for many years and discovered something fascinating.',
  questions: [{ id: 'er3_11a', q: 'Q1', opts: ['A', 'B', 'C', 'D'], ans: 0, exp: '' }]
};
const expanded = rsf.buildSinglePassageFiveStepQueue(passage, {
  getBridgeWords: () => [{ en: 'discovered', ja: '発見した' }]
});
const q4 = expanded.find(q => q && q._p664StepType === 'vocab');
assert.ok(q4 && q4.whyOthers, 'Q4 vocab question must be generated with whyOthers');
const reasons = Object.values(q4.whyOthers);
assert.equal(reasons.length, 3, 'Q4 must have 3 distractor reasons');
assert.ok(reasons.every(r => /意味で|ことで|様子で/.test(r)), `All distractor reasons must include concrete word-meaning glosses: ${JSON.stringify(reasons)}`);
assert.equal(new Set(reasons).size, 3, 'All 3 distractor reasons must be distinct');

// 3. Verify recorder wires upcomingVocabJa767
assert.ok(recSrc.includes('upcomingVocabJa767') && recSrc.includes('_p767MaskTerms'), 'eiken-answer-recorder must pass upcomingVocabJa767 via _p767MaskTerms');

console.log('PASS phase-767-reading-mask-upcoming-vocab');
