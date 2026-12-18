// Regression test: inflected quiz forms must still find their word episode.
// Before this fix, findWordEpisode only allowed s/es/ed/d/ing/al glued to the
// registered base form, so "commuting" never matched the "commute" episode
// and the post-answer memory-hook box silently vanished. Exact matches must
// always rank before inflection matches, and unrelated words must not match.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const repoRoot = process.cwd();
const src = fs.readFileSync(path.join(repoRoot, 'js/data/core-logic-data.js'), 'utf8') + '\n' + fs.readFileSync(path.join(repoRoot, 'js/vocab/core-logic.js'), 'utf8');
const guardSrc = fs.readFileSync(path.join(repoRoot, 'scripts/audit-guard.mjs'), 'utf8');
const checkSrc = fs.readFileSync(path.join(repoRoot, 'scripts/check.mjs'), 'utf8');

// --- source wiring + safety invariants ---
for (const sym of ['wordEpisodeForms', 'findWordEpisode', 'exact.concat(inflected)']) {
  assert.ok(src.includes(sym), `core-logic.js contains ${sym}`);
}
assert.ok(guardSrc.includes('[WORD-EPISODE-INFLECTION]'), 'audit-guard has inflection guard');
assert.ok(
  checkSrc.includes('badge-print-num-guard|word-episode-inflection-guard|wrong-reason-template-guard|fsrs-display-guard|phase-(1[6-9]'),
  'check.mjs runner executes this guard test'
);
assert.ok(!/\bconfirm\s*\(|\balert\s*\(/.test(src), 'no confirm()/alert()');
assert.ok(Buffer.byteLength(fs.readFileSync(path.join(repoRoot, 'js/vocab/core-logic.js'), 'utf8'), 'utf8') < 100 * 1024, 'core-logic.js under 100KB');

// --- load module in a fake window ---
const sandbox = { console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const api = sandbox.EIGO_FLOW_CORE_LOGIC;
assert.ok(api, 'exports EIGO_FLOW_CORE_LOGIC');
assert.equal(typeof api.findWordEpisode, 'function', 'findWordEpisode exported');

// Synthetic episodes for patterns not in the 40 core words (packs merge at
// runtime in the app; here we push into the same exported array).
for (const w of ['commute', 'make', 'study', 'stop', 'lie']) {
  api.WORD_EPISODES.push({ w, ja: w, root: '', memoryHook: '', collocations: [] });
}

function firstWord(text) {
  const hits = api.findWordEpisode(text);
  return hits.length ? hits[0].w : null;
}

// e-drop ing/ed
assert.equal(firstWord('commuting'), 'commute', 'commuting -> commute');
assert.equal(firstWord('commuted'), 'commute', 'commuted -> commute');
assert.equal(firstWord('making'), 'make', 'making -> make');
assert.equal(firstWord('I am commuting to school.'), 'commute', 'sentence form matches');
// y -> ied/ies (and plain y + ing)
assert.equal(firstWord('studied'), 'study', 'studied -> study');
assert.equal(firstWord('studies'), 'study', 'studies -> study');
assert.equal(firstWord('studying'), 'study', 'studying -> study');
assert.equal(firstWord('hobbies'), 'hobby', 'hobbies -> hobby (core episode)');
// doubled consonant
assert.equal(firstWord('stopped'), 'stop', 'stopped -> stop');
assert.equal(firstWord('stopping'), 'stop', 'stopping -> stop');
// ie -> ying
assert.equal(firstWord('lying'), 'lie', 'lying -> lie');
// existing suffix behaviour kept
assert.equal(firstWord('deciding'), 'decide', 'deciding -> decide (core episode)');
assert.equal(firstWord('cultures'), 'culture', 'cultures -> culture (core episode)');
// exact match ranks before inflection match
api.WORD_EPISODES.push({ w: 'commuting', ja: 'commuting', root: '', memoryHook: '', collocations: [] });
assert.equal(firstWord('commuting'), 'commuting', 'exact match wins over inflection match');
// unrelated / derived-but-different words must not match
assert.equal(firstWord('banana'), null, 'unrelated word has no episode');
assert.equal(firstWord('commuter'), null, 'commuter does not match commute/commuting');
assert.equal(firstWord('maker'), null, 'maker does not match make');
assert.equal(api.findWordEpisode('').length, 0, 'empty input returns no episodes');

console.log('PASS: word-episode inflection matching (commuting/making/studied/stopped/lying, exact-first, no false matches)');
