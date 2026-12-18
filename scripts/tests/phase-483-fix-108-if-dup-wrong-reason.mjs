import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const sandbox = {
  globalThis: null,
  window: undefined,
  document: undefined,
  setTimeout,
  clearTimeout
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const api = sandbox.EigoFlowAnswerFeedback;
assert.ok(api && typeof api.dedupeWrongReasonAgainstExplain === 'function', 'dedupeWrongReasonAgainstExplain must be exported');

// Exact #108 repro: ev4_3 ("If it (   ) sunny tomorrow, we will go hiking." / wrong: "will be")
const explainBody = '条件のif（「もし〜なら」）の節の中では未来のことでも現在形（is）を使います（「〜かどうか」のifではwillを使う）。';
const dupWrongLine = {
  className: '',
  hidden: false,
  textContent: `❌「will be」が間違いの理由：${explainBody}`
};
const distinctWrongLine = {
  className: '',
  hidden: false,
  textContent: '❌「was」が間違いの理由：tomorrow（明日）の話なので過去形は使えません。'
};
const expNode = { className: 'p268-explain-body', hidden: false, textContent: explainBody };
const compareCard = { className: 'ek-compare-card', hidden: false, children: [dupWrongLine, distinctWrongLine] };

const makeBox = (expNodes, cmp, whyNodes) => ({
  querySelector: (sel) => (sel === '.ek-compare-card' ? cmp : null),
  querySelectorAll: (sel) => {
    if (sel === '.p268-explain-body') return expNodes;
    if (sel === '.distractor-why-line') return whyNodes;
    return [];
  }
});

const dupCount = api.dedupeWrongReasonAgainstExplain(makeBox([expNode], compareCard, []));
assert.equal(dupCount, 1, 'must hide exactly the 1 duplicate wrong-reason line');
assert.equal(dupWrongLine.hidden, true, 'exact duplicate wrong-reason line must be hidden');
assert.equal(distinctWrongLine.hidden, false, 'distinct wrong-reason line must remain visible');

// Control: non-duplicate .distractor-why-line must remain visible
const nonDupWhy = {
  className: 'distractor-why-line',
  hidden: false,
  textContent: '❌「will be」が間違いの理由：if節の中は現在形を使うルールのため、will beは入りません。'
};
const controlDup = api.dedupeWrongReasonAgainstExplain(makeBox([expNode], null, [nonDupWhy]));
assert.equal(controlDup, 0, 'non-duplicate distractor reason must not be hidden');
assert.equal(nonDupWhy.hidden, false, 'non-duplicate distractor reason stays visible');

// Exact duplicate .distractor-why-line with punctuation difference
const dupWhy = {
  className: 'distractor-why-line',
  hidden: false,
  textContent: `💡 条件のif（「もし〜なら」）の節の中では未来のことでも現在形（is）を使います（「〜かどうか」のifではwillを使う）`
};
const whyDupCount = api.dedupeWrongReasonAgainstExplain(makeBox([expNode], null, [dupWhy]));
assert.equal(whyDupCount, 1, 'duplicate distractor-why-line must be hidden even without trailing period');
assert.equal(dupWhy.hidden, true);

// Version parity
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 425 && swVer === appVer, `sw/app version parity failed: sw=${swVer} app=${appVer}`);

console.log(`PASS phase-483-fix-108-if-dup-wrong-reason (v${swVer})`);
