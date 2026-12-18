import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const api = require('../../js/core/answer-translation.js');
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 400, `version mismatch: sw=${swVer} app=${appVer}`);
assert.equal(typeof api.deriveReasoningPath, 'function');

// 1) Exact Issue #80 repro: who sentence whose exp lacks the kanji "人"
const rWho = api.deriveReasoningPath(
  '私は英語を上手に話す女の子を知っています。',
  '関係代名詞 who で先行詞 the girl を修飾します。',
  'I know the girl who speaks English well.'
);
assert.ok(rWho.includes('人') && rWho.includes('who'), `who sentence must explain 人/who: ${rWho}`);
assert.ok(!rWho.includes('モノ・動物') && !rWho.includes('which'), `who sentence must NOT mention モノ・動物/which: ${rWho}`);

// 2) which sentence
const rWhich = api.deriveReasoningPath(
  'これは私が昨日買った本です。',
  '関係代名詞 which で先行詞 the book を修飾します。',
  'This is the book which I bought yesterday.'
);
assert.ok(rWhich.includes('モノ・動物') && rWhich.includes('which'), `which sentence must explain モノ・動物/which: ${rWhich}`);
assert.ok(!rWhich.includes('「人」') && !rWhich.includes('who'), `which sentence must NOT mention 人/who: ${rWhich}`);

// 3) that / omitted relative pronoun sentence
const rThat = api.deriveReasoningPath(
  'これは私が昨日買った本です。',
  '関係代名詞 that で後ろから説明します。',
  'This is the book that I bought yesterday.'
);
assert.ok(rThat.includes('that'), `that sentence must explain that: ${rThat}`);
assert.ok(!rThat.includes('モノ・動物'), `that-only sentence must not force モノ・動物 template: ${rThat}`);

// 4) Mechanical audit across all js/data/*.js relative-pronoun items
const dataDir = path.resolve(new URL('../../js/data', import.meta.url).pathname);
const files = fs.readdirSync(dataDir).filter(f => f.endsWith('.js'));
let scanned = 0;
const itemRe = /\{[^{}]*exp:\s*'([^']*関係代名詞[^']*)'[^{}]*\}/g;
for (const f of files) {
  const txt = fs.readFileSync(path.join(dataDir, f), 'utf8');
  let m;
  while ((m = itemRe.exec(txt)) !== null) {
    const block = m[0];
    const exp = m[1];
    const qm = block.match(/(?:q|ja):\s*'([^']+)'/);
    const am = block.match(/(?:full|ans):\s*'([^']+)'/);
    const qText = qm ? qm[1] : '';
    const ansText = am ? am[1] : '';
    const out = api.deriveReasoningPath(qText, exp, ansText);
    if (!out) continue;
    scanned++;
    const hasWho = /\bwho\b/i.test(ansText + ' ' + exp);
    const hasWhich = /\bwhich\b/i.test(ansText + ' ' + exp);
    if (hasWho && !hasWhich) {
      assert.ok(!out.includes('モノ・動物') && !out.includes('which'), `Contradiction in ${f}: ${ansText} -> ${out}`);
    }
    if (hasWhich && !hasWho) {
      assert.ok(!out.includes('「人」') && !out.includes('who'), `Contradiction in ${f}: ${ansText} -> ${out}`);
    }
  }
}
assert.ok(scanned >= 5, `must scan relative-pronoun items across js/data/*.js (scanned=${scanned})`);
console.log(`phase-456-fix-80 PASS (who/which/that reasoning aligned, ${scanned} data items audited)`);
