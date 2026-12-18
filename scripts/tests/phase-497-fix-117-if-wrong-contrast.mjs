import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const coreDataSrc = fs.readFileSync(path.join(root, 'js/data/core-logic-data.js'), 'utf8');
const epG5ASrc = fs.readFileSync(path.join(root, 'js/data/word-episodes-g5-a.js'), 'utf8');
const coreLogicSrc = fs.readFileSync(path.join(root, 'js/vocab/core-logic.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

const sandbox = { window: null, console };
sandbox.window = sandbox;
vm.runInNewContext(coreDataSrc, sandbox);
vm.runInNewContext(coreLogicSrc, sandbox);
vm.runInNewContext(epG5ASrc, sandbox);

const CL = sandbox.EIGO_FLOW_CORE_LOGIC;
assert.ok(CL && typeof CL.compareWrongVsRight === 'function', 'EIGO_FLOW_CORE_LOGIC.compareWrongVsRight must exist');

// 1. Exact #117 repro: "If it ( ) sunny tomorrow, we will have a picnic in the park." choosing "will be" vs "is"
const c1 = CL.compareWrongVsRight('will be', 'is', 'If it is sunny tomorrow, we will have a picnic in the park.');
assert.ok(c1, '#117: compareWrongVsRight must return a contrast for will be vs is in if-clause');
assert.equal(c1.jumpId, 'if_when_present', '#117: contrast must link to if_when_present grammar core');
assert.ok(/if/i.test(c1.diff) && /現在形/.test(c1.diff) && /will/i.test(c1.diff), `#117: diff must explain if + present tense (got: ${c1.diff})`);
assert.ok(!/I（私は）|my（私の）|代名詞/.test(`${c1.wrongCore} ${c1.rightCore} ${c1.diff}`), '#117: must never leak unrelated pronoun explanation');

// 2. General if/when clauses (e.g. rains vs will rain, comes vs will come)
const c2 = CL.compareWrongVsRight('will rain', 'rains', 'If it rains tomorrow, I will stay home.');
assert.ok(c2 && c2.jumpId === 'if_when_present' && /現在形/.test(c2.diff), 'if + rains vs will rain must explain present tense rule');

const c3 = CL.compareWrongVsRight('will come', 'comes', 'When he comes back, we will start dinner.');
assert.ok(c3 && c3.jumpId === 'if_when_present' && /現在形/.test(c3.diff), 'when + comes vs will come must explain present tense rule');

// 3. Reverse direction: main clause requires will
const c4 = CL.compareWrongVsRight('go', 'will go', 'If it is fine tomorrow, we will go to the beach.');
assert.ok(c4 && c4.jumpId === 'if_when_present' && /主節/.test(c4.diff), 'main clause go vs will go must explain main clause future will');

// 4. Short 1-2 letter word episodes (e.g. "I", "a", "be") must never falsely match inflected forms like "is", "as", "bed"
const epsIs = CL.findWordEpisode('is');
assert.ok(!epsIs.some(e => String(e.w || '').toLowerCase() === 'i'), 'findWordEpisode("is") must never falsely match 1-letter word "I"');
const epsAs = CL.findWordEpisode('as');
assert.ok(!epsAs.some(e => String(e.w || '').toLowerCase() === 'a'), 'findWordEpisode("as") must never falsely match 1-letter word "a"');
const epsBed = CL.findWordEpisode('bed');
assert.ok(!epsBed.some(e => String(e.w || '').toLowerCase() === 'be'), 'findWordEpisode("bed") must never falsely match 2-letter word "be"');

// 5. Version parity >= 440
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*['"]v?(\d+)['"]/) || [])[1] || 0);
assert.ok(swVer >= 440 && swVer === appVer, `Version parity check failed (sw=v${swVer}, app=v${appVer})`);

console.log(`PASS #117: if/when wrong-option contrast explains present-tense rule & blocks 1-2 letter false episode matches (v${swVer})`);
