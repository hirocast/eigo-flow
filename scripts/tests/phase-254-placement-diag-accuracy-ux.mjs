// Phase 254 (#267, #268): Placement diagnostic data-grounded evaluation, grade-switch opt-out, accurate remaining count, flagged review & intro scope (v203+)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const swVer = (sw.match(/eigo-flow-v(\d+)/) || [])[1];
const appVer = (appJs.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer && Number(swVer) >= 203, `Version parity >= v203 failed: sw=${swVer} app=${appVer}`);

// Live VM test of EigoFlowPlacement.evaluateResult on exact #267 scenario
const pdSrc = fs.readFileSync('js/kumon/placement-diag.js', 'utf8');
const ctx = { window: {}, globalThis: {} };
vm.runInNewContext(pdSrc, ctx);
const P = ctx.window.EigoFlowPlacement;
assert.ok(P && typeof P.evaluateResult === 'function', 'EigoFlowPlacement.evaluateResult missing');

// Scenario from #267: 10/12 correct; missed only 3級・文法 (passive) and 4級・会話 (dontKnow); conjunctions 100% correct; 4級・文法 never asked
const history267 = [
  { grade: '5', skill: 'vocab', unitSlot: 'g5_vocab', ok: true, dontKnow: false },
  { grade: '3', skill: 'grammar', unitSlot: 'g3_passive', ok: false, dontKnow: false },
  { grade: '4', skill: 'conversation', unitSlot: 'g4_conv', ok: false, dontKnow: true },
  { grade: '4', skill: 'vocab', unitSlot: 'g4_vocab', ok: true, dontKnow: false },
  { grade: '4', skill: 'reading', unitSlot: 'g4_read', ok: true, dontKnow: false },
  { grade: '3', skill: 'grammar', unitSlot: 'g4_conj', ok: true, dontKnow: false },
  { grade: '3', skill: 'grammar', unitSlot: 'g4_conj', ok: true, dontKnow: false },
  { grade: '2p', skill: 'vocab', unitSlot: 'g2p_v1', ok: true, dontKnow: false },
  { grade: '2p', skill: 'reading', unitSlot: 'g2p_r1', ok: true, dontKnow: false },
  { grade: '2p', skill: 'conversation', unitSlot: 'g2p_c1', ok: true, dontKnow: false },
  { grade: '2p', skill: 'conversation', unitSlot: 'g2p_c2', ok: true, dontKnow: false },
  { grade: '2p', skill: 'vocab', unitSlot: 'g2p_v2', ok: true, dontKnow: false }
];
const res267 = P.evaluateResult(history267);
assert.ok(!res267.advice.includes('4級文法'), `#267: advice must not cite unasked 4級文法, got: ${res267.advice}`);
assert.ok(!res267.advice.includes('4級の文法'), `#267: advice must not cite unasked 4級の文法, got: ${res267.advice}`);
assert.ok(res267.advice.includes('3級の文法') && res267.advice.includes('4級の会話'), `#267: advice must cite actual missed pairs, got: ${res267.advice}`);
assert.ok(res267.reasonLine && res267.reasonLine.includes('準2級'), `#267: reasonLine should explain why recGrade=4 despite 準2級, got: ${res267.reasonLine}`);
assert.ok(res267.weakestSkills.length === 2, `#267: tied weakest skills (grammar & conversation) should both be captured, got ${res267.weakestSkills.length}`);
assert.ok(res267.weakestSkillText.includes('文法') && res267.weakestSkillText.includes('会話'), `#267: weakestSkillText should list both tied skills, got: ${res267.weakestSkillText}`);
assert.equal(res267.wrongCount, 1, '#267: wrongCount should be 1');
assert.equal(res267.dontKnowCount, 1, '#267: dontKnowCount should be 1');
const conjIdx = P.KUMON_START_UNIT_MAP.g4_conj;
assert.notEqual(res267.easyStart.startUnitIndex, conjIdx, '#267: must not recommend 100%-correct conjunction unit');

// Static checks for #267 & #268 UI wiring
const dcJs = fs.readFileSync('js/kumon/diag-runner.js', 'utf8') + '\n' + fs.readFileSync('js/kumon/app-diag-clinic.js', 'utf8');
const coreJs = fs.readFileSync('js/kumon/app-kumon-core.js', 'utf8');
const homeJs = fs.readFileSync('js/home/app-focus-home.js', 'utf8') + '\n' + fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');

assert.ok(dcJs.includes("qNum >= totalQ ? '最後の問題' : `あと${totalQ - qNum}問`"), '#268: accurate remaining count (totalQ - qNum) missing');
assert.ok(dcJs.includes("remEl.textContent = qNum >= totalQ ? 'あと0問（完了）'"), '#268: post-answer remaining count update missing');
assert.ok(dcJs.includes('この問題を後で見返す') && dcJs.includes('見返しリストに追加済'), '#268: post-answer flag button copy missing');
assert.ok(dcJs.includes('const focusList = history.filter(h => !h.ok || h.flagged);'), '#268: flagged correct items must appear in default review list');
assert.ok(dcJs.includes('いろいろな級（5級〜準2級）の問題を混ぜて出題'), '#268: intro scope & 準2級 notice missing');
assert.ok(dcJs.includes('問目から・'), '#268: resume button next-question number wording missing');
assert.ok(dcJs.includes('いまの級（英検${prevGrade}級）のままにする'), '#267: keep-current-grade opt-out button missing');
const resBlock = dcJs.slice(dcJs.indexOf("class: 'p86-diag-res'"));
assert.ok(resBlock.indexOf('p214-diag-cta-primary') < resBlock.indexOf('reviewPanel'), '#267: primary CTA must appear above reviewPanel (above the fold)');
assert.ok(coreJs.includes('delete ks.p120EasyStart;'), '#267: selectTargetGrade must clear mismatched p120EasyStart');
assert.ok(homeJs.includes('問回答済み・続きから'), '#268: home resume label wording missing');

console.log(`PASS: phase-254-placement-diag-accuracy-ux (#267, #268, v${swVer})`);
