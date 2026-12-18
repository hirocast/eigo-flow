import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../js/fluency/app-shunkan.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 401, `version mismatch: sw=${swVer} app=${appVer}`);

const sandbox = { window: {}, console, setTimeout: () => 0, clearTimeout: () => {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(src, sandbox, { filename: 'app-shunkan.js' });

const matchFn = sandbox.p457MatchShunkanAnswer;
assert.equal(typeof matchFn, 'function', 'p457MatchShunkanAnswer must be exposed');

// Exact Issue #79 Unit 3-4 repro inputs
const cases = [
  [{ id: 'k3_4_g3', ans: 'The boy running over there is Ken.' }, 'The boy who is running over there is Ken.', true],
  [{ id: 'k3_4_g4', ans: 'This is a picture painted by her.' }, 'This is the picture which she drew.', true],
  [{ id: 'k3_4_g5', ans: 'I like the music that he plays.' }, 'I like the music which he plays.', true],
  [{ id: 'k3_4_g5', ans: 'I like the music that he plays.' }, 'I like the music he plays.', true],
  [{ id: 'k3_4_g2', ans: 'This is the book which I bought.' }, 'This is the book I bought.', true],
  [{ id: 'k3_4_g1', ans: 'I have a friend who lives there.' }, 'I have a friend that lives there.', true],
  [{ id: 'k3_4_g6', ans: 'Look at the dog sleeping now.' }, 'Look at the dog which is sleeping now.', true],
  // Exact match must return isAlt: false
  [{ id: 'k3_4_g3', ans: 'The boy running over there is Ken.' }, 'The boy running over there is Ken.', false],
];

for (const [q, input, expectAlt] of cases) {
  const res = matchFn(q, input);
  assert.equal(res.ok, true, `Expected ok=true for ${q.id} with "${input}"`);
  assert.equal(res.isAlt, expectAlt, `Expected isAlt=${expectAlt} for ${q.id} with "${input}"`);
}

// Wrong sentence must still be rejected
const bad = matchFn({ id: 'k3_4_g3', ans: 'The boy running over there is Ken.' }, 'The boy run over there Ken.');
assert.equal(bad.ok, false, 'ungrammatical sentence must stay rejected');

// Pre-answer pattern cue must be wired in loadShunkanQuestion
assert.ok(src.includes('🎯 使う型：${q.tip}'), 'must display target pattern cue before answering');
assert.ok(src.includes('⭕ 自然な英語で正解！'), 'must show positive feedback for natural alt answers');

console.log('phase-457-fix-79 PASS (Unit 3-4 all 6 items natural alts + pre-answer pattern cue verified)');
