import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const css = fs.readFileSync('css/styles.css', 'utf8');
const studyJs = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const runJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const feedbackJs = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const unifyJs = fs.readFileSync('js/home/numeric-display-unify.js', 'utf8');

// 1. Sticky bar clearance (#9)
assert.match(css, /#ekStageWrap\s*\{[^}]*padding-bottom:\s*calc\(116px/, 'ekStageWrap must reserve bottom clearance for sticky bar');
assert.match(css, /\.ek-explain\s*\{[^}]*margin-bottom:\s*16px/, 'ek-explain must include bottom margin');

// 2. Listening feedback deduplication (#10)
const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(feedbackJs, sandbox);
assert.equal(typeof sandbox.EigoFlowAnswerFeedback.dedupeListeningFeedback, 'function');

const heading = { className: 'p268-result-heading', textContent: '❌ おしい！正解は 2番「Ten dollars」だよ' };
const lpNode = { className: 'p650-listening-point', textContent: '🎧 聞き取りポイント（思考の道筋・数字・日時）：店員が最後に ten dollars と言っています。' };
const pickNode = { textContent: '❌ 選んだ答え：「Five dollars」', hidden: false };
const ansNode = { textContent: '⭕ 正解：「Ten dollars」', hidden: false };
const dupReasonNode = { textContent: '店員が最後に ten dollars と言っています。', hidden: false };
const compareCard = { className: 'ek-compare-card', children: [pickNode, ansNode, dupReasonNode] };
const explainBox = {
  querySelector(sel) {
    if (sel === '.p268-result-heading') return heading;
    if (sel === '.p650-listening-point') return lpNode;
    if (sel === '.ek-compare-card') return compareCard;
    return null;
  }
};
const changed = sandbox.EigoFlowAnswerFeedback.dedupeListeningFeedback(explainBox);
assert.equal(changed, 2, 'must hide duplicate answer line and rewrite duplicate evidence line');
assert.equal(ansNode.hidden, true, 'duplicate answer line in compare card must be hidden');
assert.match(dupReasonNode.textContent, /Five dollars/, 'duplicate evidence line must become choice-specific cue');
assert.ok(!dupReasonNode.textContent.includes('Ten dollars'), 'choice-specific cue must not repeat correct answer again (#12)');

// Listening point line omits duplicate answer when heading already shows it & strips redundant 2. 和訳：
assert.match(studyJs, /!headingText\.includes\('正解は'\)/, 'listening point line must not repeat answer when heading already has it');
assert.match(studyJs, /\.replace\(\/\\s\*2\\\./, 'listening point line must strip redundant 2. 和訳 segment when scriptJa is shown');

// Pre-reading hint split by question type (#10)
assert.match(runJs, /how much.*値段・金額/s, 'how much must use price/amount pre-reading hint');
assert.match(runJs, /how many.*数・個数/s, 'how many must use count pre-reading hint');
assert.match(runJs, /what day.*曜日・日程/s, 'what day must use weekday pre-reading hint');

// 3. Home numeric scale notes (#11)
const unifyBox = { window: {}, globalThis: {} };
unifyBox.window = unifyBox;
unifyBox.globalThis = unifyBox;
vm.runInNewContext(unifyJs, unifyBox);

function makeEl(tag) {
  const node = {
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    style: { cssText: '' },
    children: [],
    parentNode: null,
    nextSibling: null,
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
    insertBefore(c, ref) {
      c.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, c); else this.children.push(c);
      return c;
    },
    querySelector(sel) {
      const cls = sel.replace(/^\./, '');
      return this.children.find(ch => String(ch.className || '').split(/\s+/).includes(cls)) || null;
    }
  };
  return node;
}

const msCard = makeEl('div');
msCard.textContent = '合格ロード：Step 2/5';
const vtWrap = makeEl('div');
const vtPill = makeEl('span');
vtPill.textContent = '単語接触 12/100語';
vtWrap.appendChild(vtPill);

const fakeDoc = {
  getElementById(id) {
    if (id === 'p166MilestoneCard') return msCard;
    if (id === 'p360VocabTouchPill') return vtPill;
    return null;
  },
  querySelector() { return null; },
  querySelectorAll() { return []; },
  createElement: makeEl
};

unifyBox.EigoFlowNumericDisplayUnify.applyNumericDisplayUnify(fakeDoc, () => null, () => null);
unifyBox.EigoFlowNumericDisplayUnify.applyNumericDisplayUnify(fakeDoc, () => null, () => null);
assert.equal(msCard.children.filter(c => c.className === 'p11-step-scale-note').length, 1, 'step scale note must be injected once');
assert.equal(vtWrap.children.filter(c => c.className === 'p11-vocab-touch-note').length, 1, 'vocab touch scale note must be injected once');

console.log('PASS: phase-434-fix-9-10-11');
