import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../js/kumon/app-story-roadmap.js', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 399, `version mismatch: sw=${swVer} app=${appVer}`);

const start = src.indexOf('function p455FindStoryEvidence(st, qObj)');
const end = src.indexOf('renderQuizSection596 = (curRec) => {', start);
assert.ok(start > 0 && end > start, 'must locate p455FindStoryEvidence');
const fnSrc = src.slice(start, end);

const sandbox = { window: {} };
vm.runInNewContext(fnSrc, sandbox);
const findEv = sandbox.window.p455FindStoryEvidence;
assert.equal(typeof findEv, 'function', 'p455FindStoryEvidence must be exposed on window');

const story = {
  title: "Mia's Morning",
  sentences: [
    { en: 'Mia wakes up at seven every morning.', ja: 'ミアは毎朝7時に起きます。' },
    { en: 'She eats toast and drinks orange juice.', ja: '彼女はトーストを食べてオレンジジュースを飲みます。' },
    { en: 'Then she walks to school with her dog.', ja: 'それから彼女は犬と学校へ歩いて行きます。' },
  ],
};
const q = {
  q: 'What does Mia drink in the morning?',
  opts: ['Milk', 'Orange juice', 'Green tea', 'Water'],
  ans: 1,
  exp: '本文に drinks orange juice（オレンジジュースを飲む）とあります。',
};

const ev = findEv(story, q);
assert.ok(ev, 'evidence must be returned');
assert.equal(ev.en, 'She eats toast and drinks orange juice.');
assert.equal(ev.ja, '彼女はトーストを食べてオレンジジュースを飲みます。');

assert.ok(src.includes('p455-story-wrong-hint'), 'wrong answer feedback must render hint box');
assert.ok(src.includes('📖 本文のヒント：'), 'wrong answer feedback must show English evidence sentence');
assert.ok(src.includes('（訳）'), 'wrong answer feedback must show Japanese translation');

console.log('phase-455-fix-56-story PASS (story quiz wrong-answer evidence & JA hint behavior verified)');
