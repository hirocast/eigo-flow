#!/usr/bin/env node
// Phase 379 regression test for Issues #611, #615, #619, #620
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const focusHomeSrc = readFileSync('js/home/focus-home-plan.js', 'utf8') + '\n' + readFileSync('js/home/app-focus-home.js', 'utf8');
const homeCardsSrc = readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const instantSpkSrc = readFileSync('js/fluency/instant-speaking.js', 'utf8');
const eikenFinishSrc = readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const rehearsalSrc = readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const eikenRunSrc = readFileSync('js/eiken/app-eiken-run.js', 'utf8');
const eikenStudySrc = (readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
const answerFbSrc = readFileSync('js/core/answer-feedback.js', 'utf8');

// 1. #611: Home recommendation question count aligns with actual adaptive batch size
assert.ok(focusHomeSrc.includes('p611EffPartSize'), '#611: effective part size helper missing in app-focus-home.js');
assert.ok(focusHomeSrc.includes('const swap10 ='), '#611: plan title/cta count alignment missing');
const coreUiDataSrc = readFileSync('js/data/core-ui-data.js', 'utf8');
assert.ok(focusHomeSrc.includes("_mkG('vocab', nVocabG") && focusHomeSrc.includes("_mkD('vocab', nVocab3") && coreUiDataSrc.includes('次の{n}問'), '#611: metaG & domainMeta must use computed batch size');

// 2. #615: Instant speaking explains Step 1/2 reason, time, mic-free & silent alternative up front
assert.ok(instantSpkSrc.includes('p615-step-guide'), '#615: step guide banner missing in instant-speaking.js');
assert.ok(instantSpkSrc.includes('クリア済みのため Step 2 瞬間発話から開始') && instantSpkSrc.includes('マイク不要'), '#615: Step 2 reason & silent alternative copy required');

// 3. #619: Full mock pause/resume works on ekStageWrap and persists across reload in localStorage
assert.ok(eikenFinishSrc.includes("const stg = $('ekStageWrap') || $('ekStage')"), '#619: btnEkBackMenu must check #ekStageWrap');
assert.ok(eikenFinishSrc.includes('eigo_flow_paused_mock_v1') && eikenFinishSrc.includes('p619SavePausedMock') && eikenFinishSrc.includes('p619LoadPausedMock'), '#619: paused mock must persist in localStorage');
assert.ok(eikenRunSrc.includes('_p619SavePausedMock(app.EK)'), '#619: active mock must auto-save on question render');
assert.ok(rehearsalSrc.includes('_p619LoadPausedMock') && rehearsalSrc.includes('p619-mock-start-actions'), '#619: mock pre-start screen must load persisted pause state and keep buttons visible');
assert.ok(focusHomeSrc.includes('_p619LoadPausedMock'), '#619: Home resume banner must restore persisted paused mock after reload');

// 4. #620: Grade 3 listening shortcut shows 60問・約24分 & script usage suppresses speed praise
assert.ok(homeCardsSrc.includes('3級リスニング（60問・約24分）'), '#620: Grade 3 listening shortcut must disclose 60問・約24分');
assert.ok(eikenRunSrc.includes('app.EK._p620UsedScript = true'), '#620: showing script must mark _p620UsedScript');
assert.ok(eikenStudySrc.includes('app.EK._p620UsedScript'), '#620: eiken-study speed message must respect _p620UsedScript');

{
  const sandbox = { window: {}, Date, String, Number, Math, Array, RegExp, console };
  sandbox.window = sandbox;
  vm.runInNewContext(answerFbSrc, sandbox);
  const fb = sandbox.EigoFlowAnswerFeedback;
  const normal = fb.buildAnswerFeedbackText({ isOk: true, elapsedMs: 3200, hasSpeedLine: false, usedScript: false });
  assert.match(normal, /秒で即答/, '#620: normal fast answer should keep speed feedback');
  const scripted = fb.buildAnswerFeedbackText({ isOk: true, elapsedMs: 3200, hasSpeedLine: false, usedScript: true });
  assert.ok(!/秒で/.test(scripted), `#620: script-assisted answer must NOT show speed praise, got "${scripted}"`);
  assert.ok(scripted.includes('文字で確認して正解'), `#620: script-assisted answer should show calm text-check message, got "${scripted}"`);
}

console.log('PASS: Phase 379 (#611/#615/#619/#620) counts/shunkan/mock-resume/listening batch verified');
