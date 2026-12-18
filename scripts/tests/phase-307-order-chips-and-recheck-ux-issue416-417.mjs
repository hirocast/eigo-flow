import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const suitePath = path.join(repoRoot, 'js/kumon/kumon-drill-suite.js');
const suiteSrc = fs.readFileSync(suitePath, 'utf8');
assert.ok(fs.statSync(suitePath).size < 81920, 'kumon-drill-suite.js must stay < 80KB');

// 1. Unit-test #416 chip normalization & assembly helpers
{
  const sb = { window: null, globalThis: null };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInNewContext(suiteSrc, sb);
  const api = sb.EigoFlowKumonSuite;

  // "Did she visit Kyoto yesterday?" -> chips: did / she / visit / Kyoto / yesterday; endPunct: ?
  const sentence = 'Did she visit Kyoto yesterday?';
  const raw = sentence.split(/\s+/);
  const chips = raw.map((t, i) => api.normalizeOrderChipToken(t, i, raw.length));
  assert.deepEqual(chips, ['did', 'she', 'visit', 'Kyoto', 'yesterday']);
  assert.equal(api.extractEndPunct(sentence), '?');

  // Proper nouns & I remain capitalized even at index 0
  assert.equal(api.normalizeOrderChipToken('I', 0), 'I');
  assert.equal(api.normalizeOrderChipToken("I'm", 0), "I'm");
  assert.equal(api.normalizeOrderChipToken('Ken', 0), 'Ken');
  assert.equal(api.normalizeOrderChipToken('Where', 0), 'where');

  // Placed first chip auto-capitalizes; full assembly re-attaches endPunct
  assert.equal(api.formatPlacedChipText('did', 0), 'Did');
  assert.equal(api.formatPlacedChipText('did', 1), 'did');
  assert.equal(api.formatAssembledOrderText(chips, '?'), 'Did she visit Kyoto yesterday?');

  // Every step in PATTERN_DRILLS round-trips cleanly back to step.en
  for (const d of api.PATTERN_DRILLS) {
    for (const st of d.steps) {
      const rawT = st.en.trim().split(/\s+/); const toks = rawT.map((t, i) => api.normalizeOrderChipToken(t, i, rawT.length));
      const punct = api.extractEndPunct(st.en);
      assert.equal(api.formatAssembledOrderText(toks, punct), st.en.trim(), `Round-trip failed for ${st.en}`);
    }
  }
}

// 2. Verify #417 post-wrong-answer UX (tap-to-remove guide, wrong chip highlight, checkBtn disabled until reordered)
{
  assert.ok(suiteSrc.includes('k15-wrong-chip'), 'must highlight wrong chips after incorrect answer');
  assert.ok(suiteSrc.includes('並べた単語をタップすると外して並べ直せるよ'), 'must instruct learner to tap placed chips to reorder');
  assert.ok(suiteSrc.includes('✏️ 単語をタップして並びを直そう'), 'must change checkBtn label and disable while unchanged wrong order');
  assert.ok(suiteSrc.includes('isUnchangedWrong'), 'must track unchanged wrong submission state');
}

console.log('PASS phase-307-order-chips-and-recheck-ux-issue416-417.mjs');
