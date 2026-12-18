import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(p, 'utf8');

// 1. Version parity (v273+)
const sw = read('sw.js');
const app = read('js/app.js');
assert.ok(/eigo-flow-v(27[3-9]|2[89]\d|[3-9]\d\d)/.test(sw), 'sw.js cache version should be >= v273');
assert.ok(/v(27[3-9]|2[89]\d|[3-9]\d\d)/.test(app), 'js/app.js version should be >= v273');

// 2. All listening script entries across core/extra/g3/g54 packs must have scriptJa
const packs = [
  'js/data/core-banks.js',
  'js/data/eiken-extra.js',
  'js/data/g3-master-pack.js',
  'js/data/g54-foundation-pack.js',
];
let checked = 0;
for (const p of packs) {
  const lines = read(p).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.includes('script:') && l.includes('id:')) {
      checked++;
      assert.ok(l.includes('scriptJa:'), `#465: missing scriptJa in ${p}:${i + 1}`);
    }
  }
}
assert.ok(checked >= 102, `#465: expected >= 102 listening scripts, got ${checked}`);

// 3. UI renders speaker-by-speaker full JA & reasoning path
const runJs = read('js/eiken/app-eiken-run.js');
assert.ok(runJs.includes('p465-script-ja') && runJs.includes('和訳・内容ポイント'), '#465: app-eiken-run.js must format full scriptJa');

const studyJs = (read('js/eiken/app-eiken-study.js') + '\n' + read('js/eiken/eiken-answer-recorder.js'));
assert.ok(studyJs.includes('p465-listening-full-ja'), '#465: app-eiken-study.js must render p465-listening-full-ja box');
assert.ok(studyJs.includes('台本全文の日本語訳') && studyJs.includes('思考の道筋'), '#465: explain box must show full JA and reasoning path');

console.log(`PASS phase-327-listening-full-script-ja-issue465 (${checked}/${checked} listening scriptJa covered, v273+)`);
