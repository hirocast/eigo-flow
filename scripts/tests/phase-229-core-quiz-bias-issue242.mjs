import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const coreLogicSrc = fs.readFileSync('js/data/core-logic-data.js', 'utf8') + '\n' + fs.readFileSync('js/vocab/core-logic.js', 'utf8');
const coreModalsSrc = fs.readFileSync('js/home/app-core-modals.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Load CORE_QUIZZES & PREP_VERB_QUIZZES
const sb1 = {}; sb1.window = sb1; sb1.globalThis = sb1;
vm.runInNewContext(coreLogicSrc, sb1);
const CL = sb1.EIGO_FLOW_CORE_LOGIC;
assert.ok(CL && CL.CORE_QUIZZES && CL.PREP_VERB_QUIZZES, 'CORE_QUIZZES and PREP_VERB_QUIZZES must exist');

// 2. CI Bias Audit across all 51 quiz items (position + length + refGuard)
const refGuard = /all of the above|none of the above|both \d|1と2|すべて|上記/i;
const ansDist = [0, 0, 0, 0];
let total = 0, strictLongest = 0, sumAnsLen = 0, sumWrongLen = 0, wrongCnt = 0;

for (const grp of [CL.CORE_QUIZZES, CL.PREP_VERB_QUIZZES]) {
  for (const [k, arr] of Object.entries(grp)) {
    for (const q of arr) {
      total++;
      assert.equal(q.opts.length, 4, `${k} must have 4 options`);
      assert.ok(q.ans >= 0 && q.ans < 4, `${k} ans out of bounds`);
      ansDist[q.ans]++;
      assert.ok(!q.opts.some(o => refGuard.test(o)), `${k} must not contain refGuard wording that blocks shuffle`);
      const lens = q.opts.map(o => o.length);
      const ansL = lens[q.ans];
      const maxWrong = Math.max(...lens.filter((_, i) => i !== q.ans));
      if (ansL > maxWrong) strictLongest++;
      sumAnsLen += ansL;
      lens.forEach((l, i) => { if (i !== q.ans) { sumWrongLen += l; wrongCnt++; } });
    }
  }
}

assert.equal(total, 51, 'All 51 core & prep/verb quiz items must be preserved');
ansDist.forEach((cnt, i) => {
  assert.ok(cnt >= 10 && cnt <= 16, `Answer index ${i} must be balanced (got ${cnt}/51)`);
});
const strictLongestRatio = strictLongest / total;
const lenRatio = (sumAnsLen / total) / (sumWrongLen / wrongCnt);
assert.ok(strictLongestRatio <= 0.40, `Strict-longest-is-answer ratio must be <= 40% (got ${(strictLongestRatio*100).toFixed(1)}%)`);
assert.ok(lenRatio <= 1.25, `Average answer/distractor length ratio must be <= 1.25x (got ${lenRatio.toFixed(2)}x)`);
assert.ok(fs.statSync('js/vocab/core-logic.js').size < 102400, 'js/data/core-logic.js must remain < 100 KiB');

// 3. Runtime shuffleCoreQuizSet: non-uniform positions & retry non-repetition
const sb2 = { window: {} }; sb2.globalThis = sb2;
vm.runInNewContext(coreModalsSrc, sb2);
const CM = sb2.window.EigoFlowCoreModals;
assert.ok(CM && typeof CM.shuffleCoreQuizSet === 'function', 'EigoFlowCoreModals.shuffleCoreQuizSet must be exported');

const sample3 = CL.CORE_QUIZZES.present_perfect;
let prevSeq = null;
for (let run = 0; run < 20; run++) {
  const res = CM.shuffleCoreQuizSet(sample3, prevSeq);
  assert.equal(res.length, 3);
  const seq = res.map(x => x.ans);
  assert.ok(!seq.every(v => v === seq[0]), `Run ${run}: 3-question quiz must never have all identical answer indices (${seq})`);
  if (prevSeq) {
    assert.notEqual(seq.join(','), prevSeq.join(','), `Run ${run}: retry answer sequence must differ from previous (${seq})`);
  }
  // Verify answer text integrity
  res.forEach((it, idx) => {
    const origAnsText = sample3[idx].opts[sample3[idx].ans];
    assert.equal(it.opts[it.ans], origAnsText, 'Shuffled ans index must still point to the exact correct option');
  });
  prevSeq = seq;
}

// Version parity (>= v182)
const swM = swSrc.match(/eigo-flow-v(\d+)/);
const appM = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swM && appM && Number(swM[1]) >= 182 && swM[1] === appM[1], 'sw.js and js/app.js version must match and be >= v182');

console.log(`PASS: phase-229-core-quiz-bias-issue242 (51 items, ansDist=${JSON.stringify(ansDist)}, strictLongest=${(strictLongestRatio*100).toFixed(1)}%, lenRatio=${lenRatio.toFixed(2)}x)`);
