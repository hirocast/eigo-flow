import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');
const storyCode = fs.readFileSync(path.join(root, 'js/step/app-story-roadmap.js'), 'utf8');
const homeBindCode = fs.readFileSync(path.join(root, 'js/home/app-home-bind.js'), 'utf8');

// 1. Step ② and ③ checkmarks must require quizPassed (not merely curRec.done)
assert.ok(
  storyCode.includes("mkStepBtn('② 内容チェック', Boolean(curRec.quizPassed), activeStep === 2"),
  'Silent step ② 内容チェック must not show checkmark before quizPassed'
);
assert.ok(
  storyCode.includes("mkStepBtn('③ 内容チェック', Boolean(curRec.quizPassed), activeStep === 3"),
  'Audio step ③ 内容チェック must not show checkmark before quizPassed'
);

// 2. renderQuizSection596 must only hide quiz question/options when quizPassed is true
assert.ok(
  storyCode.includes('if (curRec && curRec.quizPassed) {'),
  'renderQuizSection596 must keep quiz question visible until quizPassed is true'
);
assert.ok(
  !storyCode.includes('if (curRec && curRec.done) {\n            if (!qFeedback.children'),
  'renderQuizSection596 must not skip quiz when only done=true'
);

// 3. Inline sound-on button must emit matching voice-on toast and keep audioConsent synced
assert.ok(
  storyCode.includes("app.toast('🔊「声あり」に切り替えました（英語音声ON）')"),
  'Inline sound-on toggle in story reader must announce voice-on toast'
);
assert.ok(
  storyCode.includes('if (doneMap[st.id] && doneMap[st.id].quizPassed) {'),
  'Inline sound-on toggle must only jump to step 3 when quizPassed is true'
);

// 4. toggleSilentMode must compute next state from (silentMode || !sound) to avoid inverted toast
assert.ok(
  homeBindCode.includes('const next = typeof forceVal === \'boolean\' ? forceVal : !(app.DATA.settings.silentMode || !app.DATA.settings.sound);'),
  'toggleSilentMode must handle muted sound=false without inverting to silent mode'
);

console.log('phase-759-story-silent-quiz-and-sound-toast: ALL PASS');
