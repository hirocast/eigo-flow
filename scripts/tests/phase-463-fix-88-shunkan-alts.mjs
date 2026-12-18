import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const shunkanSrc = fs.readFileSync(new URL('../../js/fluency/app-shunkan.js', import.meta.url), 'utf8');
const drillSrc = fs.readFileSync(new URL('../../js/data/kumon-drill-data.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('../../js/kumon/kumon-drill-suite.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 407, `version mismatch: sw=${swVer} app=${appVer}`);
assert.ok(shunkanSrc.includes('意味は合っています') && shunkanSrc.includes('今回の型だと'), 'alt status must explicitly state 意味は合っています + target pattern');
assert.ok(drillSrc.includes('This is a watch made in Japan.'), 'pat_g3_rel must keep natural alt made in Japan');

const sandbox = { window: {}, globalThis: {} };
sandbox.globalThis = sandbox.window;
vm.runInNewContext(shunkanSrc, sandbox);
const match = sandbox.window.p457MatchShunkanAnswer;
assert.equal(typeof match, 'function');

// All 6 Unit 3-4 questions: exact target / natural alternative / wrong answer
const cases = [
  { id: 'k3_4_g1', ans: 'I have a friend who lives there.', alt: 'I have a friend living there.', bad: 'I have a friend live there.' },
  { id: 'k3_4_g2', ans: 'This is the book which I bought.', alt: 'This is the book I bought.', bad: 'This is the book who I bought.' },
  { id: 'k3_4_g3', ans: 'The boy running over there is Ken.', alt: 'The boy who is running over there is Ken.', bad: 'The boy run over there is Ken.' },
  { id: 'k3_4_g4', ans: 'This is a picture painted by her.', alt: 'This is a picture which she painted.', bad: 'This is a picture painting by her.' },
  { id: 'k3_4_g5', ans: 'I like the music that he plays.', alt: 'I like the music he plays.', bad: 'I like the music who he plays.' },
  { id: 'k3_4_g6', ans: 'Look at the dog sleeping now.', alt: 'Look at the dog which is sleeping now.', bad: 'Look at the dog sleep now.' },
];

for (const c of cases) {
  const q = { id: c.id, ans: c.ans };
  const rExact = match(q, c.ans);
  assert.equal(rExact.ok, true, `${c.id} exact must pass`);
  assert.equal(rExact.isAlt, false, `${c.id} exact must have isAlt=false`);

  const rAlt = match(q, c.alt);
  assert.equal(rAlt.ok, true, `${c.id} natural alt (${c.alt}) must pass`);
  assert.equal(rAlt.isAlt, true, `${c.id} natural alt (${c.alt}) must set isAlt=true`);

  const rBad = match(q, c.bad);
  assert.equal(rBad.ok, false, `${c.id} wrong answer (${c.bad}) must fail`);
}

console.log('phase-463-fix-88-shunkan-alts PASS (all 6 Unit 3-4 questions verified: exact / natural alt / wrong)');
