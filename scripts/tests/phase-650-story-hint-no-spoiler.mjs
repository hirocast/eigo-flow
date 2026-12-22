import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('js/step/app-story-roadmap.js', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const appJs = fs.readFileSync('js/app.js', 'utf8');

const swV = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appV = Number((appJs.match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1] || 0);
assert.equal(swV, appV, 'sw.js and js/app.js versions must match');
assert.ok(swV >= 583, `version must be >= 583, got v${swV}`);

const sIdx = src.indexOf('function p650MaskHintSpoiler(');
const eIdx = src.indexOf('let qUsedHint650', sIdx);
assert.ok(sIdx > 0 && eIdx > sIdx, 'p650MaskHintSpoiler must exist');
const ctx = { window: {} };
vm.runInNewContext(src.slice(sIdx, eIdx), ctx);
const mask = ctx.window.p650MaskHintSpoiler;

// 1. Water Show Time: "At eleven." must mask "eleven" and "11" in hint
const enMasked = mask('The first show starts at eleven.', 'At eleven.');
assert.ok(!/eleven/i.test(enMasked), `Must mask answer keyword "eleven", got: ${enMasked}`);
assert.ok(enMasked.includes('＿＿＿'), `Must include mask placeholder, got: ${enMasked}`);

const jaMasked = mask('最初のショーは11時に始まります。', 'At eleven.');
assert.ok(!jaMasked.includes('11'), `Must mask mapped numeral "11", got: ${jaMasked}`);

// 2. Hint-assisted correct answer is distinguished from normal praise/completion
assert.ok(src.includes('quizHintAssisted: qUsedHint650 ? true : false'), 'Must record quizHintAssisted flag');
assert.ok(src.includes('📖 ヒントを見て正解！（次はヒントなしで挑戦しよう）'), 'Must distinguish hint-assisted praise');
assert.ok(src.includes('📖 ヒントありで完了！'), 'Must distinguish hint-assisted done box');

console.log('PASS phase-650-story-hint-no-spoiler');
