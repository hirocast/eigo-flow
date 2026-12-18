// Phase 500 (#121 / logs#111 recurrence) behavior regression test:
// 1) "I like traveling to foriegn countries because I can see new places." (no claim pattern) -> hasClaim=false and meter shows 主張⬜ (not 主張✅)
// 2) Real claim patterns ("I think ...", "Yes, I ...", "In my opinion ...") -> hasClaim=true and meter shows 主張✅
// 3) Spell & word-count warnings are consolidated: 5-item checklist folds into <details> when short/traps exist,
//    満点アドバイス suppresses duplicate spell tip when coach box is active, and #p161WeakReminder hides duplicate spell banner.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. Load writing-coach.js with grading.js in VM
const sb = {
  window: {},
  document: {
    getElementById: () => null,
    querySelector: () => null,
    addEventListener: () => {}
  },
  localStorage: {
    _m: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this._m, k) ? this._m[k] : null; },
    setItem(k, v) { this._m[k] = String(v); },
    removeItem(k) { delete this._m[k]; }
  },
  console,
  Date,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval
};
sb.window = sb;
vm.runInNewContext(loadSrc('js/core/grading.js'), sb);
vm.runInNewContext(loadSrc('js/eiken/writing-coach.js'), sb);

const coach = sb.EigoFlowWritingCoach;
assert.ok(coach && typeof coach.getOpinionStructureStats === 'function', '#121: writing coach loaded');

// 2. Repro input without claim pattern must NOT check off 主張✅
{
  const repro = 'I like traveling to foriegn countries because I can see new places.';
  const st = coach.getOpinionStructureStats(repro);
  assert.equal(st.hasClaim, false, '#121: "I like ..." without opinion claim pattern must have hasClaim=false');
  assert.equal(st.hasFirstReason, false, '#121: 1-sentence draft without First must have hasFirstReason=false');
  assert.equal(st.hasSecondReason, false, '#121: 1-sentence draft without Second must have hasSecondReason=false');

  const meter = coach.buildLiveWritingMeterState(repro, false);
  assert.equal(meter.hasClaim, false, '#121: meter.hasClaim must be false');
  assert.ok(meter.text.includes('主張⬜'), `#121: unmet claim must show 主張⬜, got: ${meter.text}`);
  assert.ok(!meter.text.includes('主張✅'), `#121: unmet claim must NOT show 主張✅, got: ${meter.text}`);
}

// 3. Real claim patterns DO check off 主張✅
for (const validSample of [
  'I think traveling to foreign countries is great.',
  'In my opinion, students should study English every day.',
  'Yes, I like to travel to foreign countries.',
  'I agree with this idea because it helps students.'
]) {
  const st = coach.getOpinionStructureStats(validSample);
  assert.equal(st.hasClaim, true, `#121: valid claim pattern must pass for: ${validSample}`);
  const meter = coach.buildLiveWritingMeterState(validSample, false);
  assert.ok(meter.text.includes('主張✅'), `#121: valid claim must show 主張✅, got: ${meter.text}`);
}

// 4. Verify deduplication guards in app-writing-accent.js & writing-coach.js
{
  const accentSrc = loadSrc('js/eiken/app-writing-accent.js');
  assert.ok(accentSrc.includes("!(isTooShort309 && c.id === 'word_count') && !(!c.ok && c.id === 'zero_traps' && $('p136CoachBox'))"), '#121: 5-item checklist omits duplicate word_count/zero_traps chips when primary warnings are shown');
  assert.ok(accentSrc.includes(".filter(a => !($('p136CoachBox') && /スペル|綴り|typo/i.test(String(a || ''))))"), '#121: 満点アドバイス suppresses duplicate spell tip when coach box is active');

  const coachSrc = loadSrc('js/eiken/writing-coach.js');
  assert.ok(coachSrc.includes("const weakRem121 = document.getElementById('p161WeakReminder');"), '#121: hides duplicate #p161WeakReminder spell banner when coach box displays spell issue');
}

// 5. Version parity >= v443
{
  const swVer = Number((loadSrc('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
  const appVer = Number((loadSrc('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1]);
  assert.ok(swVer === appVer && swVer >= 443, `#121: sw/app version parity >= 443 (sw=${swVer}, app=${appVer})`);
}

console.log('PASS #121: strict writing claim check (主張⬜) & spell/word-count warning consolidation verified');
