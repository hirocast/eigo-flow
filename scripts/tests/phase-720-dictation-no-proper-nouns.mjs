import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const dictSrc = fs.readFileSync('js/fluency/study-suite-rlu-dictation.js', 'utf8');
const storySrc = fs.readFileSync('js/data/story-readers.js', 'utf8');
const rallySrc = fs.readFileSync('js/fluency/app-fluency-rally.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Version parity >= v646
const swV = swSrc.match(/eigo-flow-v(\d+)/);
const appV = appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swV && appV, 'version tags present');
assert.equal(swV[1], appV[1], 'sw and app version must match');
assert.ok(Number(swV[1]) >= 646, 'version >= 646');

// 2. Load study-suite-rlu-dictation.js and story-readers.js in VM
const sandbox = { window: {}, globalThis: null, document: {}, console };
sandbox.globalThis = sandbox.window;
vm.runInNewContext(dictSrc, sandbox);
vm.runInNewContext(storySrc, sandbox);

const suite = sandbox.window.EigoFlowStudySuite;
assert.equal(typeof suite.buildDictationCloze, 'function', 'buildDictationCloze exported');
assert.equal(typeof suite.isProperNounDictationToken, 'function', 'isProperNounDictationToken exported');

// 3. Reported repro: "Momo is a small white cat." must NEVER blank "Momo"
const clMomo = suite.buildDictationCloze('Momo is a small white cat.');
const momoBlanks = clMomo.tokens.filter((_, i) => clMomo.blankMap[i]);
assert.ok(momoBlanks.length >= 1, 'should pick at least 1 blank');
assert.ok(!momoBlanks.some((w) => /^momo/i.test(w)), 'Momo must not be blanked: ' + JSON.stringify(momoBlanks));
assert.ok(momoBlanks.some((w) => /^(small|white|cat)/i.test(w)), 'should blank a real content word: ' + JSON.stringify(momoBlanks));

// 4. Exhaustive scan across ALL story-readers sentences: zero proper-noun or mid-sentence-cap blanks
const stories = sandbox.window.EIGO_FLOW_STORY_READERS.STORIES || [];
assert.ok(stories.length >= 10, 'story bank loaded');
let checkedSentences = 0;
for (const st of stories) {
  for (const s of (st.sentences || [])) {
    checkedSentences++;
    const cl = suite.buildDictationCloze(s.en);
    const pickedIdxs = Object.keys(cl.blankMap).map(Number);
    assert.ok(pickedIdxs.length >= 1, `at least 1 blank for: ${s.en}`);
    for (const idx of pickedIdxs) {
      assert.equal(
        suite.isProperNounDictationToken(cl.tokens, idx),
        false,
        `Proper noun blanked [${cl.tokens[idx]}] in: ${s.en}`
      );
      const raw = cl.tokens[idx];
      const clean = raw.replace(/[^A-Za-z]/g, '');
      const prev = idx > 0 ? cl.tokens[idx - 1] : '';
      const isStart = idx === 0 || /[.!?]["'”’)]*$/.test(prev) || /^["'“‘「]/.test(raw);
      if (!isStart) {
        assert.ok(!/^[A-Z]/.test(clean), `Mid-sentence capitalized word blanked [${raw}] in: ${s.en}`);
      }
    }
  }
}
assert.ok(checkedSentences >= 100, 'checked all story sentences');

// 5. Fluency rally blind dictation also guards against proper nouns
assert.ok(rallySrc.includes('isProperNounDictationToken'), 'app-fluency-rally.js uses proper-noun guard');

console.log(`phase-720-dictation-no-proper-nouns: PASS (${checkedSentences} story sentences verified, 0 proper-noun blanks)`);
