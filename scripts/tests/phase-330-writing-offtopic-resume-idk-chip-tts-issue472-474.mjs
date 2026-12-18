import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8');

// 1. Version parity (v276+)
assert.ok(/eigo-flow-v(27[6-9]|2[89]\d|[3-9]\d\d)/.test(read('sw.js')), 'sw.js cache version should be >= v276');
assert.ok(/v(27[6-9]|2[89]\d|[3-9]\d\d)/.test(read('js/app.js')), 'js/app.js version should be >= v276');

// 2. #472: Off-topic writing shows single primary warning first, hides normal coach tips, removes third-party names & duplicate word-count guidelines
const coachJs = read('js/eiken/writing-coach.js');
assert.ok(coachJs.includes('p472-offtopic-primary') && coachJs.includes('isOffTopic472'), '#472: writing-coach must short-circuit off-topic essays with single primary warning');
assert.ok(coachJs.includes("aiSum.textContent = '🤖 手持ちのAIに詳しく添削してもらう'"), '#472: collapsible AI heading must not expose third-party brand names');

const outputJs = read('js/eiken/app-eiken-output.js');
assert.ok(outputJs.includes('hasCoach472'), '#472: app-eiken-output must suppress duplicate off-topic warning when coach box renders it');
assert.ok(!outputJs.includes('16点自動採点'), '#472: intro banner should not mention 16点自動採点');

const accentJs = read('js/eiken/app-writing-accent.js');
assert.ok(accentJs.includes("document.getElementById('p136CoachResultBox')"), '#472: app-writing-accent must hide duplicate off-topic box when coach box is present');

// 3. #473: Resuming a paused sheet preserves idkCount across pause/resume & reading IDK increments idkCount
const coreJs = read('js/eiken/app-eiken-core.js');
assert.ok(coreJs.includes('_p259Resumed: true, _p259Restored: true'), '#473: p261ResumePartFromSnapshot must set _p259Restored: true');

const studyJs = read('js/eiken/app-eiken-study.js');
assert.ok(studyJs.includes('!app.EK._p259Restored && !app.EK._p259Resumed'), '#473: openEikenStage must preserve idkCount on resumed sessions');

const runJs = read('js/eiken/app-eiken-run.js');
const idkMatches = runJs.match(/app\.EK\.idkCount = \(app\.EK\.idkCount \|\| 0\) \+ 1;/g) || [];
assert.ok(idkMatches.length >= 3, `#473: expected >= 3 idkCount increments (vocab/reading/listening), got ${idkMatches.length}`);

// 4. #474: Order chip visual speaking indicator + return TTS parity
assert.ok(runJs.includes('speakingIdx474') && runJs.includes("'data-speaking'"), '#474: app-eiken-run must display visual speaking state on placed chip');
const drillJs = read('js/kumon/kumon-drill-suite.js');
assert.ok(drillJs.includes("chipEl.dataset.speaking = '1'"), '#474: kumon-drill-suite must support visual speaking state on chip');

console.log('PASS phase-330-writing-offtopic-resume-idk-chip-tts-issue472-474 (v276+, #472/#473/#474 verified)');
