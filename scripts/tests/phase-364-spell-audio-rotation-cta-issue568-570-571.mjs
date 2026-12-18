import assert from 'node:assert/strict';
import fs from 'node:fs';

function loadSrc(rel) {
  return fs.readFileSync(new URL('../../' + rel, import.meta.url), 'utf8');
}

// 1. #568: Low-latency chime + pre-warmed WAV chime + immediate sfx & full-sentence TTS in Spell Dojo
const audioSrc = loadSrc('js/core/app-audio-speech.js');
const okClearM = audioSrc.match(/const\s+SFX_OK_CLEAR_MS\s*=\s*(\d+)/);
assert.ok(okClearM && Number(okClearM[1]) <= 420, `#568: SFX_OK_CLEAR_MS must be <= 420ms for crisp handoff, got ${okClearM && okClearM[1]}`);
assert.ok(audioSrc.includes('buildOkChimeDataUri();'), '#568: pre-warm WAV chime data URI on startup');

const writingSrc = loadSrc('js/eiken/writing-spell-dojo.js') + '\n' + loadSrc('js/eiken/app-writing-accent.js');
assert.ok(
  writingSrc.includes("const fullSentence = String(cur.hint || '').replace(/___+/, cur.w).trim() || cur.w;"),
  '#568: Spell Dojo must construct full English sentence from hint + target word'
);
assert.ok(
  writingSrc.includes('speakNow(fullSentence)'),
  '#568: Spell Dojo must pronounce full English sentence rather than single word only'
);
const correctBranch = writingSrc.slice(writingSrc.indexOf('if (val === cur.w) {'), writingSrc.indexOf('if (val === cur.w) {') + 300);
assert.ok(
  correctBranch.indexOf('sfx.ok();') > 0 && correctBranch.indexOf('sfx.ok();') < correctBranch.indexOf('solved = true;'),
  '#568: sfx.ok() must fire immediately on correct answer before synchronous storage/DOM work'
);

// 2. #570: Spell Dojo completion marks last finished domain + Home rotation prevents consecutive same-domain repeats
assert.ok(
  writingSrc.includes("window._p570LastFinishedDomain = 'spell';") &&
  writingSrc.includes("window._p482LastFinishedKind = 'spell';"),
  '#570: Spell Dojo completion must record finished domain for Home rotation'
);
const homeSrc = loadSrc('js/home/focus-home-plan.js') + '\n' + loadSrc('js/home/app-focus-home.js');
assert.ok(
  homeSrc.includes('const lastDom570 = String(window._p570LastFinishedDomain || window._p482LastFinishedKind ||') &&
  homeSrc.includes('candidates91.push(candidates91.shift())'),
  '#570: Home recommendation rotation must skip repeating the just-finished domain when another domain exists'
);

// 3. #571/#585: Result screens put prominent primary recommended CTA first, secondary retry below
const spellResStart = writingSrc.indexOf('英作文スペル0ミス道場：${score}点');
assert.ok(spellResStart > 0, '#571: Spell Dojo result screen must exist');
const spellResSlice = writingSrc.slice(spellResStart, spellResStart + 1400);
const nextRecIdx = spellResSlice.indexOf('▶ 次のおすすめへ進む');
const retryIdx = spellResSlice.indexOf('🔁 もう${queue.length}語チャレンジ');
assert.ok(nextRecIdx > 0 && retryIdx > 0 && nextRecIdx < retryIdx, '#571/#585/#699: Spell Dojo result must place ▶ 次のおすすめへ進む as primary CTA before dynamic retry button');
assert.ok(spellResSlice.includes('min-height:48px'), '#571: Primary CTA button must be prominently sized (>=48px)');

console.log('phase-364-spell-audio-rotation-cta-issue568-570-571: OK');
