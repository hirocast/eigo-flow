// Phase 404 (Refs #667 + re-verify top 5 closed: #666, #664, #657, #653, #707):
// - Removes trademark comment from js/data/reading-vocab-bridge.js
// - Normalizes "be interested in" / "be looking forward to" while keeping passage matching intact

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const bridgeSrc = fs.readFileSync(new URL('../../js/data/reading-vocab-bridge.js', import.meta.url), 'utf8');
assert.ok(!/kumon/i.test(bridgeSrc), 'reading-vocab-bridge.js must not contain trademark names in comments or code');

const ctx = vm.createContext({ window: {}, globalThis: {}, console });
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInContext(bridgeSrc, ctx, { filename: 'js/data/reading-vocab-bridge.js' });
const slashSrc = fs.readFileSync(new URL('../../js/vocab/reading-slash-flow.js', import.meta.url), 'utf8');
vm.runInContext(slashSrc, ctx, { filename: 'js/vocab/reading-slash-flow.js' });

const bridge = ctx.EIGO_FLOW_READING_VOCAB_BRIDGE;
const slashApi = ctx.EigoFlowReadingSlashFlow;

const er3_1 = bridge.getBridgeWords('er3_1');
const er3_14 = bridge.getBridgeWords('er3_14');
assert.ok(er3_1.some((w) => w.en === 'be interested in'), 'er3_1 must use full form "be interested in"');
assert.ok(er3_14.some((w) => w.en === 'be looking forward to'), 'er3_14 must use full form "be looking forward to"');

// Verify be-idiom matching works against inflected passage forms
assert.equal(slashApi.hasPhraseInPassage('Many students are interested in recycling.', 'be interested in'), true);
assert.equal(slashApi.hasPhraseInPassage('I am looking forward to visiting your town.', 'be looking forward to'), true);
assert.equal(slashApi.hasPhraseInPassage('She likes playing tennis.', 'be interested in'), false);

console.log('PASS Phase 404: reading-vocab-bridge trademark cleanup & be-idiom passage matching verified');
