// Phase 407 (#715) regression test:
// Ensures core-banks.js and vocab-banks.js use neutral internal/global identifiers
// (EIGO_FLOW_STUDY_UNITS / STUDY_UNITS, UNIT_GUIDES, WORD_SYLLABLES) and callers stay wired.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const coreSrc = fs.readFileSync(new URL('../../js/data/core-banks.js', import.meta.url), 'utf8');
const vocabSrc = fs.readFileSync(new URL('../../js/data/vocab-banks.js', import.meta.url), 'utf8');
const appSrc = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');
const kmCoreSrc = fs.readFileSync(new URL('../../js/kumon/app-kumon-core.js', import.meta.url), 'utf8');
const kmRunSrc = fs.readFileSync(new URL('../../js/kumon/app-kumon-run.js', import.meta.url), 'utf8');

// 1. Source hygiene: no legacy brand or KM_ identifiers in core-banks.js / vocab-banks.js
assert.ok(!/EIGO_FLOW_KUMON_UNITS|KUMON_UNITS/i.test(coreSrc), 'core-banks.js must not contain legacy unit array/global names');
assert.ok(!/\bKM_UNIT_GUIDES\b|\bKM_WORD_SYLLABLES\b|\bKM_[A-Z0-9_]+/.test(vocabSrc), 'vocab-banks.js must not contain KM_ identifiers');

// 2. Runtime behavior: neutral globals/exports load cleanly with full data
const ctx = vm.createContext({ window: {}, globalThis: {}, console });
ctx.window = ctx;
ctx.globalThis = ctx;
vm.runInContext(coreSrc, ctx, { filename: 'js/data/core-banks.js' });
vm.runInContext(vocabSrc, ctx, { filename: 'js/data/vocab-banks.js' });

assert.ok(Array.isArray(ctx.EIGO_FLOW_STUDY_UNITS) && ctx.EIGO_FLOW_STUDY_UNITS.length >= 24,
  'window.EIGO_FLOW_STUDY_UNITS must expose >=24 units');
assert.equal(ctx.EIGO_FLOW_KUMON_UNITS, undefined, 'legacy global EIGO_FLOW_KUMON_UNITS must be removed');

const vb = ctx.EIGO_FLOW_VOCAB_BANKS || {};
assert.ok(vb.UNIT_GUIDES && vb.UNIT_GUIDES.k5_1 && vb.UNIT_GUIDES.k3_8, 'UNIT_GUIDES must be exported with all unit guides');
assert.ok(vb.WORD_SYLLABLES && vb.WORD_SYLLABLES.student, 'WORD_SYLLABLES must be exported with syllable map');
assert.equal(vb.KM_UNIT_GUIDES, undefined, 'legacy KM_UNIT_GUIDES must be removed from EIGO_FLOW_VOCAB_BANKS');
assert.equal(vb.KM_WORD_SYLLABLES, undefined, 'legacy KM_WORD_SYLLABLES must be removed from EIGO_FLOW_VOCAB_BANKS');

// 3. Callers wired to neutral identifiers
assert.ok(appSrc.includes('window.EIGO_FLOW_STUDY_UNITS') && !appSrc.includes('EIGO_FLOW_KUMON_UNITS'));
assert.ok(appSrc.includes('UNIT_GUIDES') && !appSrc.includes('KM_UNIT_GUIDES'));
assert.ok(kmCoreSrc.includes('UNIT_GUIDES') && !kmCoreSrc.includes('KM_UNIT_GUIDES'));
assert.ok(kmCoreSrc.includes('WORD_SYLLABLES') && !kmCoreSrc.includes('KM_WORD_SYLLABLES'));
assert.ok(kmRunSrc.includes('app.UNIT_GUIDES') && !kmRunSrc.includes('KM_UNIT_GUIDES'));

console.log(`PASS Phase 407 (#715): neutral identifiers verified (${ctx.EIGO_FLOW_STUDY_UNITS.length} units, ${Object.keys(vb.UNIT_GUIDES).length} guides, ${Object.keys(vb.WORD_SYLLABLES).length} syllables)`);
