import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync('js/step/app-story-roadmap.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 590, `version must be >= 590, got v${swV}`);

// 1. Persisted wizard step & ref-fold open state survive render() (e.g. toggling 🇯🇵 訳を見る)
assert.ok(src.includes('const wizardStepMap657 = {};'), 'wizardStepMap657 must persist wizard step across render()');
assert.ok(src.includes('const refOpenMap657 = {};'), 'refOpenMap657 must persist 本文を見直す fold state across render()');
assert.ok(src.includes('let wizardStep61 = wizardStepMap657[st.id] || null;'), 'wizardStep61 must restore persisted step');
assert.ok(src.includes('if (rec.done || rec.overlapped || rec.audioFallback) return 3;'), 'audioFallback must default to step 3 instead of resetting to step 1');

// 2. Step 3 hides redundant primaryBtn while unanswered so choices are the sole focus
assert.ok(src.includes('if (primaryBtn) primaryBtn.hidden = Boolean(isQuizStep && !rec.done);'), 'primaryBtn must hide during unanswered quiz step');

// 3. Explicit ⬆️ 質問に戻る CTA inside 本文を見直す
assert.ok(src.includes("id: 'p657BackToQuizBtn'"), 'Must render explicit ⬆️ 質問に戻る button inside 本文を見直す');
assert.ok(src.includes('open: Boolean(refOpenMap657[st.id])'), '#p561StoryRefText must preserve open state across render()');

console.log('PASS phase-657-story-step3-focus-and-ja-persist');
