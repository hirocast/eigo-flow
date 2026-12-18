import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const studySrc = fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8');
const recSrc = fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 426, `version mismatch or too low: sw=${swVer} app=${appVer}`);
assert.ok(recSrc.includes('qNum: qNum107'), 'eiken-answer-recorder.js must record original 1-based qNum');
assert.ok(recSrc.includes('expFull: expRaw107'), 'eiken-answer-recorder.js must preserve expFull for expansion');

const fnStart = studySrc.indexOf('function p310BuildResultMissReviewSection(ekObj)');
const fnEnd = studySrc.indexOf('global._p310BuildMissReview = p310BuildResultMissReviewSection;');
assert.ok(fnStart > -1 && fnEnd > fnStart, 'p310BuildResultMissReviewSection must exist');
const fnBody = studySrc.slice(fnStart, fnEnd);

const elMock = (tag, attrs, ...children) => ({
  tag,
  attrs: attrs || {},
  children: children.flat().filter(c => c !== null && c !== undefined)
});
const flattenText = (node) => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (!node || !Array.isArray(node.children)) return '';
  return node.children.map(flattenText).join('');
};
const sandbox = {
  el: elMock,
  soundAllowed: () => true,
  speakNow: () => {},
  P217_PART_LABELS: { vocab: '短文・会話4択', reading: '長文読解' }
};
vm.createContext(sandbox);
const buildFn = vm.runInContext(`(${fnBody})`, sandbox);

// Exact #107 repro 1: 10-question set where Q1 and Q10 were missed
const queue10 = Array.from({ length: 10 }, (_, i) => ({ id: `ev3_${i + 1}`, q: `Q${i + 1} text` }));
const tree = buildFn({
  ok: 8,
  _p97BaseTotal: 10,
  queue: queue10,
  _p310MissDetails: [
    { id: 'ev3_1', qNum: 1, part: 'vocab', prompt: 'Do you know ( ) ...', chosen: 'is', isIdk: false, correct: 'where', exp: '間接疑問の語順です。' },
    { id: 'ev3_10', qNum: 10, part: 'vocab', prompt: 'The concert was ( ) ...', chosen: 'cancel', isIdk: false, correct: 'canceled', exp: '受け身なので過去分詞。' }
  ]
});
const fullTxt = flattenText(tree);
assert.ok(fullTxt.includes('ミスだけ表示（元の問題番号）'), 'must label miss-only list clearly');
assert.ok(fullTxt.includes('1. ❌ 誤答：Do you know ( )'), 'Q1 must display original number 1');
assert.ok(fullTxt.includes('10. ❌ 誤答：The concert was ( )'), 'Q10 must display original number 10 (not renumbered to 2)');
assert.ok(!fullTxt.includes('2. ❌ 誤答：The concert was'), 'must not renumber Q10 as 2');

// Exact #107 repro 2: fallback queue lookup when qNum missing + clean truncation with ellipsis & expandable full exp
const longExp = '【熟語・構文】 be closed （閉まっている・営業していない）という表現は英検の看板・案内文問題で頻出です。closed は形容詞的に使われており、曜日の前には on を使います。また open と対比して覚えましょう。';
const treeRead = buildFn({
  ok: 2,
  _p97BaseTotal: 3,
  queue: [{ id: 'r1' }, { id: 'r2' }, { id: 'r3' }],
  _p310MissDetails: [
    { id: 'r3', part: 'reading', prompt: 'When is the library closed?', chosen: 'Tuesday', isIdk: false, correct: 'Monday', exp: longExp, expFull: longExp }
  ]
});
const readTxt = flattenText(treeRead);
assert.ok(readTxt.includes('3. ❌ 誤答：When is the library closed?'), 'fallback must resolve original number 3 from queue');
const detailsNode = treeRead.children
  .filter(c => c && c.attrs && c.attrs.class === 'p310-miss-item')
  .flatMap(c => c.children)
  .find(c => c && c.tag === 'details' && c.attrs.class === 'p107-exp-details');
assert.ok(detailsNode, 'truncated explanation must be expandable via <details>');
const sumTxt = flattenText(detailsNode.children[0]);
assert.ok(sumTxt.includes('…'), `truncated summary must end with ellipsis (got: ${sumTxt})`);
assert.ok(!/（[^）]*…/.test(sumTxt), `truncated summary must not leave unclosed paren before ellipsis (got: ${sumTxt})`);
assert.ok(flattenText(detailsNode.children[1]).includes(longExp), 'expanded body must preserve full explanation');

console.log('PASS phase-482-fix-107-miss-review-num-clip (v' + swVer + ')');
