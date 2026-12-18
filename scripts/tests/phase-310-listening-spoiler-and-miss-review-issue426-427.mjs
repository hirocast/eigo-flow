import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const coreSrc = (fs.readFileSync('js/eiken/app-eiken-core.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-svg-scenes.js', 'utf8'));
const runSrc = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Issue #426: Q1 listening pre-answer spoiler guards
assert.match(studySrc, /app\.EK\.answered\s*=\s*false;/, 'openEikenStage must reset app.EK.answered');
assert.match(studySrc, /app\.EK\._p310MissDetails\s*=\s*\[\];/, 'openEikenStage must reset _p310MissDetails');
assert.match(studySrc, /\$\('ekExplainBox'\)\.hidden\s*=\s*true;[\s\S]*?replaceChildren/, 'openEikenStage must hide and clear ekExplainBox');
assert.match(runSrc, /\$\('ekExplainBox'\)\.replaceChildren\?\.\(\);/, 'loadEikenQuestionBase must clear ekExplainBox');
assert.match(runSrc, /if\s*\(!app\.EK\.answered\s*&&\s*Date\.now\(\)\s*-\s*\(app\.EK\._p249QuestionShownAt\s*\|\|\s*0\)\s*<\s*650\)\s*return;/, 'btnLisHelp must guard against accidental pre-answer click during Q1 transition');
assert.match(runSrc, /if\s*\(!app\.EK\s*\|\|\s*app\.EK\.queue\?\.\[app\.EK\.idx\]\s*!==\s*it\)\s*return;/, 'revealListeningAfterAnswer must guard against stale question');

// 2. Issue #427: Miss breakdown & per-question review wiring
assert.match(studySrc, /app\.EK\._p310MissDetails\.push\(/, 'recordEikenAnswerBase must push miss details');
assert.match(studySrc, /const isIdk310 = chosenText === '（分からない）';/, 'recordEikenAnswerBase must classify idk vs wrong');
assert.match(studySrc, /global\._p310BuildMissReview = p310BuildResultMissReviewSection;/, 'study module must expose _p310BuildMissReview');
assert.match(coreSrc, /global\._p310BuildMissReview\(app\.EK\)/, 'p259RenderResultActions must render _p310BuildMissReview into ekResBreakdown');

// 3. Behavioral test of p310BuildResultMissReviewSection in isolated VM
const fnStart = studySrc.indexOf('function p310BuildResultMissReviewSection(ekObj)');
const fnEnd = studySrc.indexOf('global._p310BuildMissReview = p310BuildResultMissReviewSection;');
assert.ok(fnStart > -1 && fnEnd > fnStart, 'p310BuildResultMissReviewSection source block must exist');
const fnBody = studySrc.slice(fnStart, fnEnd);

let spoken = '';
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
  speakNow: (t) => { spoken = t; }
};
vm.createContext(sandbox);
const buildFn = vm.runInContext(`(${fnBody})`, sandbox);

// 0 misses -> null
assert.equal(buildFn({ ok: 5, _p310MissDetails: [] }), null, '0 misses should return null');

// Mixed wrong + idk (including listening item)
const tree = buildFn({
  ok: 7,
  _p310MissDetails: [
    { id: 'v1', part: 'vocab', prompt: 'I ___ to school.', chosen: 'goes', isIdk: false, correct: 'go', exp: '主語がIなので原形' },
    { id: 'l1', part: 'listening', prompt: 'A: What time? B: At seven.', chosen: '（分からない）', isIdk: true, correct: 'At seven', exp: '7時と言っています', script: 'A: What time? B: At seven.', audio: ['What time?'] }
  ]
});
assert.ok(tree && tree.attrs.class === 'p310-miss-review-box', 'must render p310-miss-review-box');
const fullText = flattenText(tree);
assert.match(fullText, /正解 7・誤答 1・分からない 1/, 'summary must show exact ok/wrong/idk breakdown');
assert.match(fullText, /❌ 誤答/, 'wrong item must show wrong badge');
assert.match(fullText, /🤔 分からない/, 'idk item must show idk badge');
assert.match(fullText, /自分の答え：goes/, 'must show user answer');
assert.match(fullText, /正解：go/, 'must show correct answer');
assert.match(fullText, /🔊 音声を聞き直す/, 'listening miss must include replay button');

const listeningItem = tree.children[2];
const replayBtn = listeningItem.children.find(c => c && c.tag === 'button');
assert.ok(replayBtn, 'listening miss item must have replay button');
assert.match(String(replayBtn.attrs.style || ''), /min-height:44px/, 'replay button must meet 44px touch target');
replayBtn.attrs.onclick();
assert.equal(spoken, 'A: What time? B: At seven.', 'replay button must speak script');

// 4. Version parity & module size guardrails
const swVer310 = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer310 = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer310 >= 256 && swVer310 === appVer310, `sw/app version must be >= v256 and synced: sw=${swVer310} app=${appVer310}`);
for (const f of ['js/eiken/app-eiken-study.js', 'js/eiken/app-eiken-core.js', 'js/eiken/app-eiken-run.js']) {
  assert.ok(fs.statSync(f).size < 81920, `${f} must stay under 80KB (81920B)`);
}

console.log('PASS: phase-310-listening-spoiler-and-miss-review-issue426-427');
