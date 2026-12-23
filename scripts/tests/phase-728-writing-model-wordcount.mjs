import assert from 'node:assert/strict';
import fs from 'node:fs';

const outSrc = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
const coreSrc = fs.readFileSync('js/data/core-banks.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

// 1. Model answer display includes computed word count
assert.ok(
  outSrc.includes('p728-writing-model') &&
    outSrc.includes('模範解答例（${String(w.model || \'\').trim().split(/\\s+/).filter(Boolean).length}語）：'),
  'app-eiken-output.js must display word count next to 模範解答例'
);

// 2. ew3_2 opinion model ("read more books") is complete, 25-35 words, and has 2 reasons
const ew32Match = coreSrc.match(/id:\s*'ew3_2'[\s\S]*?model:\s*'([^']+)'/);
assert.ok(ew32Match, 'ew3_2 model must exist in core-banks.js');
const ew32Model = ew32Match[1].trim();
const ew32Wc = ew32Model.split(/\s+/).filter(Boolean).length;
assert.ok(ew32Wc >= 25 && ew32Wc <= 35, `ew3_2 model must be 25-35 words, got ${ew32Wc}`);
assert.ok(/First,/i.test(ew32Model) && /Second,/i.test(ew32Model), 'ew3_2 model must contain both First, and Second, reasons');
assert.ok(/[.!?]$/.test(ew32Model), 'ew3_2 model must end with sentence punctuation');

// 3. Version parity
const swVer = (swSrc.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer, `sw.js (${swVer}) and js/app.js (${appVer}) must match`);

console.log(`phase-728-writing-model-wordcount: PASS (ew3_2=${ew32Wc} words)`);
