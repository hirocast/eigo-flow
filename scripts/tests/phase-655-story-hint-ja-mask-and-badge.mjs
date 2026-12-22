import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('js/step/app-story-roadmap.js', 'utf8');
const storiesSrc = fs.readFileSync('js/data/story-readers.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 588, `version must be >= 588, got v${swV}`);

// Extract p455FindStoryEvidence + p650MaskHintSpoiler + p655MaskJaHintSpoiler
const fnStart = src.indexOf('function p455FindStoryEvidence(st, qObj)');
const fnEnd = src.indexOf('let qUsedHint650 =', fnStart);
assert.ok(fnStart > 0 && fnEnd > fnStart, 'must locate hint masking helpers');
const sandbox = { window: {} };
vm.runInNewContext(src.slice(fnStart, fnEnd), sandbox);
vm.runInNewContext(storiesSrc, sandbox);

const findEv = sandbox.window.p455FindStoryEvidence;
const maskEn = sandbox.window.p650MaskHintSpoiler;
const maskJa = sandbox.window.p655MaskJaHintSpoiler;
assert.equal(typeof findEv, 'function');
assert.equal(typeof maskEn, 'function');
assert.equal(typeof maskJa, 'function');

// 1. Verify all stories in EIGO_FLOW_STORY_READERS
const storyApi = sandbox.window.EIGO_FLOW_STORY_READERS || {};
const allStories = []
  .concat(storyApi.getStoriesByGrade ? storyApi.getStoriesByGrade('5') : [])
  .concat(storyApi.getStoriesByGrade ? storyApi.getStoriesByGrade('4') : [])
  .concat(storyApi.getStoriesByGrade ? storyApi.getStoriesByGrade('3') : []);
assert.ok(allStories.length >= 20, `Expected >=20 stories, got ${allStories.length}`);

let checkedBalcony = false;
for (const st of allStories) {
  if (!st || !st.quiz || !Array.isArray(st.quiz.opts)) continue;
  const ev = findEv(st, st.quiz);
  assert.ok(ev && ev.en, `Evidence must be found for ${st.id}`);
  const ansTxt = st.quiz.opts[st.quiz.ans] || '';
  const mEn = maskEn(ev.en, ansTxt);
  const mJa = maskJa(ev.ja, st.quiz, ansTxt);
  assert.notEqual(mJa, ev.ja, `Japanese hint must not remain unmasked raw sentence for ${st.id}`);
  if (st.id === 'sr5_9') {
    checkedBalcony = true;
    assert.ok(!/bright|craters/i.test(mEn), `sr5_9 English hint must mask bright/craters: ${mEn}`);
    assert.ok(!mJa.includes('明るいクレーター'), `sr5_9 Japanese hint must not reveal 明るいクレーター: ${mJa}`);
  }
}
assert.ok(checkedBalcony, 'Must verify sr5_9 (A Starry Night on the Balcony)');

// 2. Verify renderDoneBox preserves quizHintAssisted in qFeedback & doneBox, and #p561StoryRefText tracks hint usage
assert.ok(src.includes('const wasHint655 = Boolean(curRec.quizHintAssisted);'), 'renderDoneBox must preserve hint-assisted status in qFeedback');
assert.ok(src.includes('📖 ヒントあり・音声なしで本文確認完了！'), 'doneBox must distinguish combined audioFallback + hint-assisted completion');
assert.ok(src.includes('hintUsedMap655[st.id] = true;'), 'opening #p561StoryRefText or wrong answer must persist hint usage across re-renders');
assert.ok(src.includes('const maskRefNow655 = isQuizStep && !rec.done;'), 'syncWizardView61 must mask evidence sentence in 本文を見直す during unanswered quiz');

console.log(`PASS phase-655-story-hint-ja-mask-and-badge (${allStories.length} stories verified)`);
