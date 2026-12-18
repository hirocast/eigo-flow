import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const appSrc = read('js/app.js');
const homeSrc = read('js/home/app-focus-home.js');
const roadmapSrc = read('js/kumon/app-story-roadmap.js');
const studySrc = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
const writingSrc = read('js/eiken/writing-spell-dojo.js') + '\n' + read('js/eiken/app-writing-accent.js');
const swSrc = read('sw.js');

// Size guards
const homeBytes = Buffer.byteLength(homeSrc, 'utf8');
const roadmapBytes = Buffer.byteLength(roadmapSrc, 'utf8');
assert.ok(homeBytes < 80 * 1024, `js/home/app-focus-home.js must be < 80KiB, got ${homeBytes}`);
assert.ok(roadmapBytes < 80 * 1024, `js/kumon/app-story-roadmap.js must be < 80KiB, got ${roadmapBytes}`);

// 1. #587: Visual learning path synced with overallPct, zero third-party trademarks
assert.ok(
  appSrc.includes('function p100BuildExamRoadmapBox(...args) { return storyRoadmapMod ? storyRoadmapMod.p100BuildExamRoadmapBox(...args) : null; }'),
  '#587: js/app.js must forward all args to p100BuildExamRoadmapBox'
);
assert.ok(
  homeSrc.includes("reversePlan && typeof reversePlan.overallPct === 'number' ? reversePlan.overallPct : null"),
  '#587: Home must pass reversePlan.overallPct into p100BuildExamRoadmapBox'
);
assert.ok(roadmapSrc.includes("class: 'p587-learning-path'"), '#587: learning path container must exist');
assert.ok(roadmapSrc.includes("'data-path-pct': String(pathPct)"), '#587: learning path must bind data-path-pct to overallPct');
assert.ok(roadmapSrc.includes('width:${pathPct}%'), '#587: visual progress bar fill must match pathPct');
assert.ok(roadmapSrc.includes("'いまここ'") && roadmapSrc.includes("'済'") && roadmapSrc.includes("'これから'"), '#587: path must show current, completed, and upcoming nodes');
const pathStart = roadmapSrc.indexOf('const learningPath587');
const pathSlice = roadmapSrc.slice(pathStart, pathStart + 2600);
assert.doesNotMatch(pathSlice, /Duolingo|デュオリンゴ|公文|Kumon|Anki|mikan/i, '#587: learning path must not contain third-party trademarks');

// 2. #588: Compact post-answer time & weakness conquered display
assert.ok(studySrc.includes('`⏱ ${sec588}秒・初見クリア！`'), '#588: first-seen time banner must be compact');
assert.ok(studySrc.includes('`✨ 苦手克服 計${conqueredNowTotal}問`'), '#588: weakness conquered banner must be compact');
assert.ok(!studySrc.includes('次は少しずつリズムよく解こう'), '#588: old verbose time copy must be removed');
assert.ok(!studySrc.includes('これまでの苦手克服：計'), '#588: old verbose conquer copy must be removed');
assert.ok(writingSrc.includes('`✨ 苦手克服 計${spellConquered}問（${cur.w}）`'), '#588: spell dojo conquer banner must also be compact');

// 3. Version parity >= v318
const swVer = Number((swSrc.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer >= 318, `sw.js version should be >= 318, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) versions must match`);

console.log(`PASS phase-371-learning-path-and-compact-banner-issue587-588 (v${swVer}, home=${homeBytes}B, roadmap=${roadmapBytes}B)`);
