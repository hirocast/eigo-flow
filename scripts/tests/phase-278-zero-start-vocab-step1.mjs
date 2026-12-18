import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const swJs = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');
const suiteJs = fs.readFileSync('js/fluency/study-suite.js', 'utf8');

// 1. Dynamic version parity (>= v224)
const swMatch = swJs.match(/eigo-flow-v(\d+)/);
const appMatch = appJs.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/);
assert.ok(swMatch && appMatch && swMatch[1] === appMatch[1] && Number(swMatch[1]) >= 224, 'Version must match and be >= v224');

// 2. Load study-suite.js in VM and verify isUnseenVocabWord behavior for zero-start vs seen words
const sandbox = { window: {}, document: {}, localStorage: { getItem: () => null, setItem: () => {} }, console };
sandbox.globalThis = sandbox;
vm.runInNewContext(suiteJs, sandbox);
const api = sandbox.window.EigoFlowStudySuite;
assert.equal(typeof api.isUnseenVocabWord, 'function', '#168: isUnseenVocabWord must be exported');

// Zero-start learner (empty FSRS): word is unseen -> mini-preview triggered
assert.equal(api.isUnseenVocabWord({ en: 'apple', ja: 'りんご' }, {}), true, '#168: empty FSRS word must be unseen');
// Seen word via wf: key -> no preview, normal 3-sec speed attack
assert.equal(api.isUnseenVocabWord({ en: 'apple', ja: 'りんご' }, { 'wf:apple': { reps: 1 } }), false, '#168: reviewed wf: word must be seen');
// Seen word via word: key -> no preview, normal 3-sec speed attack
assert.equal(api.isUnseenVocabWord({ en: 'Apple', ja: 'りんご' }, { 'word:apple': { lastReview: '2026-12-17' } }), false, '#168: reviewed word: key must be seen (case-insensitive)');

// 3. Static UI contract checks
assert.ok(suiteJs.includes('p278-zero-start-preview'), '#168: zero-start mini-preview card must exist');
assert.ok(suiteJs.includes('🌱 初回・時間制限なし'), '#168: first-time attempt must clearly indicate untimed mode');
assert.ok(suiteJs.includes('if (!cur._p278UntimedFirst) timerId = setInterval'), '#168: 3-second countdown must not ambush unseen first-time words');

console.log('PASS: phase-278-zero-start-vocab-step1 (#168 Step 1: unseen vocab mini-preview + untimed first 4-choice, v224+)');
