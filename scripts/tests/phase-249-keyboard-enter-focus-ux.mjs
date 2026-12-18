import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const eikenRunJs = fs.readFileSync('js/eiken/app-eiken-run.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const focusHomeJs = fs.readFileSync('js/home/app-focus-home.js', 'utf8') + '\n' + fs.readFileSync('js/home/app-focus-home-cards.js', 'utf8');
const feedbackJs = fs.readFileSync('js/core/answer-feedback.js', 'utf8');
const stylesCss = fs.readFileSync('css/styles.css', 'utf8');

// 1. Dynamic version parity (>= v199)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch, 'Version markers must exist');
assert.equal(swMatch[1], appMatch[1], 'sw.js and js/app.js versions must match');
assert.ok(Number(swMatch[1]) >= 199, 'Version must be >= v199');

// 2. #288: Enter spam guard (650ms transition lockout + e.repeat) and sub-1s non-instant feedback
assert.ok(eikenRunJs.includes('app.EK._p249QuestionShownAt = app.EK._p98QStartAt;'), '#288: question display timestamp recorded');
assert.ok(eikenRunJs.includes("if (e.repeat && e.key === 'Enter')"), '#288: key-repeat Enter ignored');
assert.ok(eikenRunJs.includes('if (sinceShown < 650 &&'), '#288: 650ms post-transition guard blocks accidental Enter/1-4 answer');

const fbSandbox = { window: {} };
vm.runInNewContext(feedbackJs, fbSandbox);
const buildFb = fbSandbox.window.EigoFlowAnswerFeedback.buildAnswerFeedbackText;
assert.equal(buildFb({ isOk: true, elapsedMs: 400 }), '⏱️ 0.4秒で正解！', '#288: sub-1s answer must not show misleading 即答 praise');
assert.equal(buildFb({ isOk: true, elapsedMs: 2500 }), '⚡ 2.5秒で即答！', '#288: normal fast answer (>=1s, <=5s) still shows 即答');

// 3. #289: Home & result screen primary CTA auto-focus, result Enter support, and distinct focus-visible ring
assert.ok(focusHomeJs.includes("const mainCta = heroCard.querySelector('.p85-main-cta');") && focusHomeJs.includes('mainCta.focus({ preventScroll: true })'), '#289: Home main CTA auto-focuses on desktop');
assert.ok(eikenRunJs.includes("const resWrap = $('ekResultWrap');") && eikenRunJs.includes('primaryResBtn.click()'), '#289: Result screen supports Enter on primary CTA');
assert.ok(eikenRunJs.includes('primaryResBtn.focus({ preventScroll: true })'), '#289: Result screen auto-focuses primary CTA');
assert.ok(stylesCss.includes('.p85-main-cta:focus-visible') && stylesCss.includes('#ekResActions button:focus-visible') && stylesCss.includes('#0284c7'), '#289: distinct cyan focus-visible ring defined');

console.log('PASS: phase-249-keyboard-enter-focus-ux (#288, #289, v199+)');
