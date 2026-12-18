import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const sandbox = {
  window: {},
  globalThis: {},
  console,
  document: { documentElement: { dataset: {} }, getElementById: () => null }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;

for (const file of [
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g54-foundation-pack.js',
  'js/data/g3-master-pack.js',
  'js/data/g3-ultimate-pack.js',
  'js/core/answer-translation.js'
]) {
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
}

const eb = sandbox.window.EIGO_FLOW_EIKEN_DATA || {};
const ex = sandbox.window.EIGO_FLOW_EIKEN_EXTRA || {};
const g54 = sandbox.window.EIGO_FLOW_G54_FOUNDATION || {};
const g3m = sandbox.window.EIGO_FLOW_G3_MASTER || {};

// 1. 100% of listening items across all banks & extra packs must have full scriptJa
const allListening = [];
for (const g of ['5', '4', '3']) {
  for (const it of (eb[g]?.listening || [])) allListening.push({ src: `core.${g}`, ...it });
  for (const it of (ex.p11Listen?.[g] || [])) allListening.push({ src: `p11.${g}`, ...it });
  for (const it of (ex.P17_EXTRA_LS?.[g] || [])) allListening.push({ src: `p17.${g}`, ...it });
  for (const it of (ex.P45_EXTRA_LS?.[g] || [])) allListening.push({ src: `p45.${g}`, ...it });
  for (const it of (g54[g]?.listening || [])) allListening.push({ src: `g54.${g}`, ...it });
}
for (const it of (g3m.listening || [])) allListening.push({ src: 'g3m', ...it });

assert.ok(allListening.length >= 200, `expected >=200 listening items, got ${allListening.length}`);
const missingJa = allListening.filter(it => !String(it.scriptJa || '').trim());
assert.equal(missingJa.length, 0, `listening items missing scriptJa: ${missingJa.map(x => x.id).join(', ')}`);

const thinJa = allListening.filter(it => {
  const audioLen = Array.isArray(it.audio) ? it.audio.join(' ').length : 0;
  return audioLen > 160 && String(it.scriptJa || '').trim().length < 55;
});
assert.equal(thinJa.length, 0, `listening items with thin summary-only scriptJa: ${thinJa.map(x => x.id).join(', ')}`);

// 2. Explanation-to-question consistency validation (Issue #481)
const AT = sandbox.window.EigoFlowAnswerTranslation;
assert.equal(typeof AT.validateExplanationAgainstQuestion, 'function', 'validateExplanationAgainstQuestion exported');

// Reject mismatched comparative/future template hints when cue words are absent
assert.equal(
  AT.validateExplanationAgainstQuestion('💡 than があるので比較級（more / -er）を使います。', "I don't know ___ to do next.", 'what'),
  '',
  'must reject comparative than hint when than is absent'
);
assert.equal(
  AT.validateExplanationAgainstQuestion('🧭 考え方：未来の目印（tomorrow / next / soon）→ will を選ぶ。', 'A: Do you know ___ Mr. Brown lives?', 'where'),
  '',
  'must reject future marker hint when tomorrow/next/soon/will are absent'
);

// Derive accurate reasoning for the two cited questions
const hint1 = AT.deriveReasoningPath("I don't know ___ to do next.", 'what to do で「何をすべきか」。', 'what');
assert.ok(hint1.includes('疑問詞') && !hint1.includes('than'), `unexpected hint1: ${hint1}`);

const hint2 = AT.deriveReasoningPath('A: Do you know ___ Mr. Brown lives?', '間接疑問文。', 'where');
assert.ok(hint2.includes('間接疑問文') && !hint2.includes('未来') && !hint2.includes('will'), `unexpected hint2: ${hint2}`);

// 3. Audit ALL multiple-choice items across all packs: zero cue-word mismatches
const seen = new Set();
const allMc = [];
const walk = (o) => {
  if (!o || typeof o !== 'object' || seen.has(o)) return;
  seen.add(o);
  if (Array.isArray(o)) {
    for (const it of o) {
      if (it && typeof it === 'object' && typeof it.q === 'string' && Array.isArray(it.opts)) allMc.push(it);
      else walk(it);
    }
    return;
  }
  for (const k of Object.keys(o)) {
    if (k === 'window' || k === 'globalThis' || k === 'console' || k === 'document') continue;
    walk(o[k]);
  }
};
walk(sandbox.window);
assert.ok(allMc.length >= 350, `expected >=350 MC items, got ${allMc.length}`);

for (const it of allMc) {
  const ansStr = Array.isArray(it.opts) && typeof it.ans === 'number' ? String(it.opts[it.ans] || '') : '';
  const hint = AT.deriveReasoningPath(it.q, it.exp, ansStr);
  if (!hint) continue;
  const validated = AT.validateExplanationAgainstQuestion(hint, it.q, ansStr);
  assert.equal(validated, hint, `cue mismatch on ${it.id}: q="${it.q}" hint="${hint}"`);
}

// 4. Static guards in app-eiken-study.js and app-diag-clinic.js
const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
assert.ok(studySrc.includes('p465-listening-full-ja'), 'p465-listening-full-ja full translation box must exist');

const clinicSrc = fs.readFileSync('js/kumon/app-diag-clinic.js', 'utf8');
assert.ok(clinicSrc.includes('isCompSupPair') && clinicSrc.includes('/\\bthan\\b/i.test(qText)'), 'app-diag-clinic.js must verify stem pair and than presence');

console.log(`PASS phase-333-listening-ja-and-explain-validation-issue481 (${allListening.length} listening items, ${allMc.length} MC items audited)`);
