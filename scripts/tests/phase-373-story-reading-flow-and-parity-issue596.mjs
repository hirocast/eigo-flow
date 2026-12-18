import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const roadmapSrc = read('js/kumon/app-story-roadmap.js');
const autoNavSrc = read('js/home/auto-nav-plugins.js');
const swSrc = read('sw.js');
const appSrc = read('js/app.js');

// 1. #596-1: Step ③ quiz is locked until ①② complete
assert.ok(roadmapSrc.includes('const isQuizUnlocked596 ='), '#596: isQuizUnlocked596 gate must exist');
assert.ok(roadmapSrc.includes("class: 'p596-quiz-locked'"), '#596: locked quiz notice must exist');
assert.ok(roadmapSrc.includes("window.eigoFlowToast('まず① 聞く → ② 重ねて言うの順で進めよう！')"), '#596: tapping locked ③ tab must guide user to ①->②');

// 2. #596-2: renderDoneBox uses ksS (no ReferenceError on undefined ks) and doneBox sits near top under k11-top-action-bar
assert.ok(roadmapSrc.includes('rgc559.recordStoryEncounters(ksS, st, wordEps559, saveData)'), '#596: renderDoneBox must pass ksS (not undefined ks)');
const topBarIdx = roadmapSrc.indexOf("class: 'k11-top-action-bar'");
const doneBoxIdx = roadmapSrc.indexOf('doneBox,\n          barWrap,');
const quizIdx = roadmapSrc.indexOf('quizSection,\n          el(\'details\'');
assert.ok(topBarIdx > 0 && doneBoxIdx > topBarIdx && quizIdx > doneBoxIdx, '#596: doneBox (with ▶ 次の話へ) must be placed right under top action bar before sentences/quiz');

// 3. #596-3: No duplicate overlap button in quiz feedback; single 読了 message in doneBox
assert.ok(!roadmapSrc.includes('p282QuizNextOverlapBtn'), '#596: duplicate overlap CTA in quiz feedback must be removed');

// 4. #596-4: Unified header button (no duplicate top-left ← 一覧へ alongside ✕ とじる)
assert.ok(!roadmapSrc.includes("'← 一覧へ'"), '#596: duplicate top-left ← 一覧へ must be removed to unify with ✕ とじる');

// 5. #596-5: Story completion count parity (only count entries where done === true)
assert.ok(
  roadmapSrc.includes('const storyDone = Object.keys(ks100.storyReadDone || {}).filter(id => ks100.storyReadDone[id] && ks100.storyReadDone[id].done).length;'),
  '#596: Home roadmap storyDone must filter done===true'
);
assert.ok(
  autoNavSrc.includes('const readIds = Object.keys(storyMap).filter(k => storyMap[k] && storyMap[k].done);'),
  '#596: auto-nav readIds must filter done===true'
);

// 6. Version parity >= v320
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 320, `sw.js version should be >= 320, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) versions must match`);

console.log(`PASS phase-373-story-reading-flow-and-parity-issue596 (v${swVer})`);
