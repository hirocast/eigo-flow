import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const auxSrc = fs.readFileSync('js/eiken/app-eiken-aux.js', 'utf8');
const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 696, `version must be >= 696, got v${swV}`);

// Execute app-eiken-aux.js in a sandbox to test getOfficialListeningSpec behaviorally
const sandbox = { window: {} };
sandbox.global = sandbox;
vm.runInNewContext(auxSrc, sandbox);
const aux = sandbox.window.EigoFlowEikenAux;
assert.ok(aux && typeof aux.getOfficialListeningSpec === 'function', 'getOfficialListeningSpec must be exported');

// Grade 5: all 3 parts = 2 plays
assert.equal(aux.getOfficialListeningSpec('5', '第1部：応答', false, 'el5_1').maxPlays, 2);
assert.equal(aux.getOfficialListeningSpec('5', '第2部：会話', true, 'el5_11').maxPlays, 2);
assert.equal(aux.getOfficialListeningSpec('5', '第3部：イラスト', true, 'el5_21').maxPlays, 2);
assert.match(aux.getOfficialListeningSpec('5', '第1部：応答', false, 'el5_1').summary, /5級.*2回/);

// Grade 4: all 3 parts = 2 plays
assert.equal(aux.getOfficialListeningSpec('4', '第1部：応答', false, 'el4_1').maxPlays, 2);
assert.equal(aux.getOfficialListeningSpec('4', '第2部：会話', true, 'el4_11').maxPlays, 2);
assert.equal(aux.getOfficialListeningSpec('4', '第3部：文の内容一致', true, 'el4_21').maxPlays, 2);
assert.match(aux.getOfficialListeningSpec('4', '第1部：応答', false, 'el4_1').summary, /4級.*2回/);

// Grade 3: Part 1 = 1 play, Part 2 & 3 = 2 plays
assert.equal(aux.getOfficialListeningSpec('3', '第1部：応答', false, 'el3_1').maxPlays, 1);
assert.equal(aux.getOfficialListeningSpec('3', '第2部：会話', true, 'el3_11').maxPlays, 2);
assert.equal(aux.getOfficialListeningSpec('3', '第3部：文の内容一致', true, 'el3_21').maxPlays, 2);
assert.match(aux.getOfficialListeningSpec('3', '第1部：応答', false, 'el3_1').summary, /3級.*第1部:1回.*第2・3部:2回/);

// Grade 2p: all 3 parts = 1 play
assert.equal(aux.getOfficialListeningSpec('2p', '第1部：応答', false, 'el2p_1').maxPlays, 1);
assert.equal(aux.getOfficialListeningSpec('2p', '第2部：会話', true, 'el2p_5').maxPlays, 1);

// Mixed/fallback grade infers grade from itemId prefix (e.g. el4_1 -> Grade 4 -> 2 plays)
assert.equal(aux.getOfficialListeningSpec('mixed', '第1部：応答', false, 'el4_1').maxPlays, 2);
assert.equal(aux.getOfficialListeningSpec('', '第1部：応答', false, 'el5_2').maxPlays, 2);
assert.equal(aux.getOfficialListeningSpec('', '第1部：応答', false, 'el3_2').maxPlays, 1);

// Verify app-eiken-run.js wires button, toast, and part pill to lisSpec770 / maxPlays
assert.ok(runSrc.includes('getOfficialListeningSpec('), 'app-eiken-run.js must call getOfficialListeningSpec');
assert.ok(runSrc.includes('`🎯 本番制限 ON (${maxPlays}回)`'), 'btnLimitToggle must use maxPlays');
assert.ok(runSrc.includes('`🎧 本番回数制限 ON（${lisSpec770.summary}）`'), 'toast must use grade-specific summary');
assert.ok(runSrc.includes('partPill770.textContent = `🎧 ${displayPart770}${officialLimit ? `（本番${maxPlays}回）` : \'\'}`'), 'part pill must sync on limit toggle');

console.log('PASS phase-770-listening-official-plays-by-grade');
