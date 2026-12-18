// Phase 395 regression test (#691/#692/#693):
// - #691: KotobaFlow post-answer compact layout (#kfPlay.kf-answered) + hide btnKfIdk on answer so feedback & skip fit without scroll
// - #692: Two-phase learning policy banner (pass-fast -> full-score mastery) + current stage in Vocab lobby & Lv badge in Kumon run
// - #693: Spell dojo shows real examples only (no "を表す英単語を入力しよう" template) & no "和訳：意味：" double label across full pool
import assert from 'node:assert/strict';
import fs from 'node:fs';

const kfSrc = fs.readFileSync('js/vocab/app-kotoba-flow.js', 'utf8');
const cssSrc = fs.readFileSync('css/styles.css', 'utf8');
const kmSrc = fs.readFileSync('js/kumon/app-kumon-run.js', 'utf8');
const waSrc = fs.readFileSync('js/eiken/writing-spell-dojo.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/app-writing-accent.js', 'utf8');

// #691: KotobaFlow answered class toggling + compact CSS rules (desktop + mobile)
assert.ok(kfSrc.includes("classList.remove('kf-answered')"), '#691: loadKotobaFlowQuestion must clear kf-answered class');
assert.ok(kfSrc.includes("classList.add('kf-answered')"), '#691: handleKotobaAnswer must add kf-answered class');
assert.ok(cssSrc.includes('#kfPlay.kf-answered') && cssSrc.includes('#kfPlay.kf-answered #btnKfSkipFix'), '#691: compact post-answer CSS rules required');
assert.ok(cssSrc.includes('@media (max-width: 600px)') && cssSrc.includes('#kfPlay.kf-answered .kf-art-box'), '#691: mobile 390px compact rule required');

// #692: Full two-phase policy banner + current phase + Kumon level badge
assert.ok(kfSrc.includes('kfStudyPolicyBanner'), '#692: policy banner element id required');
assert.ok(kfSrc.includes('まず合格点を最速で。届いたら満点を目指して仕上げます'), '#692: both halves of policy (pass-fast -> full-score) must be displayed');
assert.ok(kfSrc.includes('満点仕上げ段階') && kfSrc.includes('合格点狙い段階'), '#692: current phase label must distinguish pass-fast vs mastery');
assert.ok(kmSrc.includes('const kmLv692 =') && kmSrc.includes('${kmLv692} ｜ ${app.KM.idx + 1}'), '#692: Kumon stage must display question level badge (Lv.3-5)');

// #693: Spell dojo no instruction-as-example template & no double "和訳：意味：" label
assert.ok(!waSrc.includes('を表す英単語を入力しよう（___）'), '#693: instruction template must not be placed in spell hint');
assert.ok(!waSrc.includes('hintJa: `意味：${ja}`'), '#693: hintJa must not prefix 意味： causing 和訳：意味： double label');
assert.ok(waSrc.includes('p693-spell-meaning') && waSrc.includes('`意味：${cur.ja}`'), '#693: non-example words must render single 意味： label');
assert.ok(waSrc.includes("hasRealExample693 ? '🔊 例文を発音' : '🔊 単語を発音'"), '#693: audio button label must match example availability');

// Verify all P66_WRITING_SPELLING_50 entries have real English example sentences & no 意味： prefix in hintJa
const hintMatches = [...waSrc.matchAll(/hint:\s*'([^']+)'/g)].map(m => m[1]);
assert.ok(hintMatches.length >= 50, '#693: expected >= 50 real example hints in P66_WRITING_SPELLING_50');
for (const h of hintMatches) {
  assert.ok(!/を表す英単語を入力しよう/.test(h), `#693: template leaked into hint: ${h}`);
  assert.ok(/[A-Za-z]/.test(h), `#693: real example hint must contain English text: ${h}`);
}
const hintJaMatches = [...waSrc.matchAll(/hintJa:\s*'([^']+)'/g)].map(m => m[1]);
for (const hj of hintJaMatches) {
  assert.ok(!/^意味[：:]/.test(hj), `#693: hintJa must not start with 意味：: ${hj}`);
}

console.log(`PASS phase-395-kotoba-layout-policy-spell-labels (#691/#692/#693 verified, ${hintMatches.length} spell examples clean)`);
