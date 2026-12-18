import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const fbSrc = fs.readFileSync(path.join(root, 'js/core/answer-feedback.js'), 'utf8');
const studySrc = (fs.readFileSync(path.join(root, 'js/eiken/app-eiken-study.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'js/eiken/eiken-answer-recorder.js'), 'utf8'));
const finishSrc = fs.readFileSync(path.join(root, 'js/eiken/app-eiken-finish.js'), 'utf8');
const dialogsSrc = fs.readFileSync(path.join(root, 'js/home/app-dialogs.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/styles.css'), 'utf8');
const unifySrc = fs.readFileSync(path.join(root, 'js/home/numeric-display-unify.js'), 'utf8');

// 1. Test #20: renumberWrongReasonsForDisplay & stripGenericWrongTemplates
const sandbox = { window: {}, globalThis: {}, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fbSrc, sandbox);
const fb = sandbox.EigoFlowAnswerFeedback;
assert.ok(typeof fb.renumberWrongReasonsForDisplay === 'function', 'renumberWrongReasonsForDisplay exported');
assert.ok(typeof fb.stripGenericWrongTemplates === 'function', 'stripGenericWrongTemplates exported');

const rawExp = '【正解の理由】Closed: Mondays とあるので On Mondays が正解。単語帳では「単語→意味」だけでなく「意味→単語」も練習しましょう。【バツの理由】0 On Sundays：開館日。2 On Tuesdays：開館日。3 Every day：逆の内容。';
const shuffledOpts = ['On Tuesdays', 'On Sundays', 'On Mondays', 'Every day'];
const remapped = fb.renumberWrongReasonsForDisplay(rawExp, shuffledOpts);
assert.ok(!remapped.includes('0 On Sundays'), 'no 0-based index allowed');
assert.ok(!remapped.includes('単語帳では「単語→意味」'), 'unrelated template stripped');
assert.ok(remapped.includes('1. On Tuesdays：'), 'On Tuesdays remapped to 1.');
assert.ok(remapped.includes('2. On Sundays：'), 'On Sundays remapped to 2.');
assert.ok(remapped.includes('4. Every day：'), 'Every day remapped to 4.');

const genericLis = '1. 設問の訳：どこへ行くか。3. 聞き取りポイント：店に行く。音は拾えても、意味が近い別の選択肢に引かれた可能性があります。';
const cleanedLis = fb.stripGenericWrongTemplates(genericLis);
assert.ok(!cleanedLis.includes('意味が近い別の選択肢に引かれた'), 'generic listening excuse stripped');

assert.ok(studySrc.includes('renumberWrongReasonsForDisplay'), 'app-eiken-study calls renumberWrongReasonsForDisplay');
assert.ok(studySrc.includes('seq439'), 'app-eiken-study sequentially renumbers listening sections');

// 2. Test #21: full-width breakdown CSS & readonly preview notice on result achievements
assert.ok(css.includes('#ekResultWrap .ek-breakdown'), 'CSS forces full-width .ek-breakdown');
assert.ok(finishSrc.includes('プレビュー・記録されません'), 'app-eiken-finish marks achievements as preview in readonly');

// 3. Test #22: 1-tap open gallery button in Settings & Home details
assert.ok(dialogsSrc.includes('🎨 図鑑を開く'), 'Settings table includes 1-tap gallery button');
assert.ok(unifySrc.includes('p439-open-gallery-btn'), 'Home details includes 1-tap gallery button');

console.log('phase-439-fix-20-21-22: PASS');
