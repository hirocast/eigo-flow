import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 1. #445: html/body uses overflow-x: clip (not hidden) so sticky header works; #ekNextStickyBar is fixed bottom with safe stage padding
const css = fs.readFileSync('css/styles.css', 'utf8');
assert.ok(css.includes('html, body {\n      max-width: 100%;\n      overflow-x: clip;'), '#445: html, body must use overflow-x: clip so position: sticky works');
assert.ok(/#ekNextStickyBar\s*\{[^}]*position:\s*fixed;[^}]*bottom:\s*0;/s.test(css), '#445: #ekNextStickyBar must be position: fixed at bottom: 0');
assert.ok(/#ekStageWrap\s*\{[^}]*padding-bottom:\s*92px;/s.test(css), '#445: #ekStageWrap must reserve bottom padding for fixed next bar');
assert.ok(/\.ek-stage-sticky-hdr\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0;/s.test(css), '#445: .ek-stage-sticky-hdr must remain sticky at top: 0');

const fg = fs.readFileSync('js/fluency/app-fluency-growth.js', 'utf8');
assert.ok(!fg.includes('nextBtn.scrollIntoView'), '#445/#446: must not auto-scroll header/script off screen after answering');

// 2. #446: Listening question banner shows full Japanese translations, NEVER bare interrogative fragments
const atSrc = fs.readFileSync('js/data/answer-translation-data.js', 'utf8') + '\n' + fs.readFileSync('js/core/answer-translation.js', 'utf8');
const atSb = { window: {}, globalThis: {} };
atSb.window = atSb;
atSb.globalThis = atSb;
vm.runInNewContext(atSrc, atSb, { filename: 'answer-translation.js' });
const atApi = atSb.EigoFlowAnswerTranslation;
assert.ok(atApi && typeof atApi.lookupListeningQuestionJa === 'function', '#446: lookupListeningQuestionJa must be exported');

const q1 = atApi.lookupListeningQuestionJa('What helped Maria learn Japanese?');
assert.ok(q1.includes('マリア') && q1.includes('日本語') && q1.length >= 12, `#446: Maria full JA translation expected, got: ${q1}`);
const q3 = atApi.lookupListeningQuestionJa('How does Yuki feel about her new school?');
assert.ok(q3.includes('ユキ') && q3.includes('学校') && q3.length >= 12, `#446: Yuki full JA translation expected, got: ${q3}`);
const q5 = atApi.lookupListeningQuestionJa('When will Ken visit his grandparents?');
assert.ok(q5.includes('ケン') && q5.includes('祖父母') && q5.length >= 12, `#446: Ken full JA translation expected, got: ${q5}`);

// Verify ALL unique listening Question: lines in all data banks have full Japanese translations (>= 8 chars, no bare fragments)
const dataSb = { window: {}, globalThis: {} };
dataSb.window = dataSb;
dataSb.globalThis = dataSb;
for (const f of ['core-banks.js', 'eiken-extra.js', 'g3-master-pack.js', 'g54-foundation-pack.js', 'grade-2p.js']) {
  vm.runInNewContext(fs.readFileSync('js/data/' + f, 'utf8'), dataSb, { filename: f });
}
const allQs = new Set();
function scan(obj) {
  if (!obj) return;
  if (Array.isArray(obj)) { obj.forEach(scan); return; }
  if (typeof obj === 'object') {
    if (Array.isArray(obj.audio)) {
      for (let i = obj.audio.length - 1; i >= 0; i--) {
        const raw = String((obj.audio[i] && (obj.audio[i].text || obj.audio[i].t)) || obj.audio[i] || '').trim();
        const m = raw.match(/^(?:Question|Q)\s*:\s*(.+)$/i);
        if (m && m[1]) { allQs.add(m[1].trim()); break; }
      }
    }
    if (typeof obj.script === 'string') {
      const sm = obj.script.match(/(?:^|\n)\s*(?:Question|Q)\s*:\s*([^\n]+)/i);
      if (sm && sm[1]) allQs.add(sm[1].trim());
    }
    for (const k of Object.keys(obj)) {
      if (k !== 'window' && k !== 'globalThis') scan(obj[k]);
    }
  }
}
scan(dataSb);
assert.ok(allQs.size >= 170, `Expected >= 170 listening questions, got ${allQs.size}`);
for (const q of allQs) {
  const ja = atApi.lookupListeningQuestionJa(q);
  assert.ok(ja && ja.length >= 8, `#446: missing or too-short JA translation for "${q}": "${ja}"`);
  assert.ok(!/^(何ですか|いつですか|どこですか|だれですか|なぜですか|どれですか|どのように・どうですか)$/.test(ja),
    `#446: bare fragment must never be returned for "${q}": "${ja}"`);
}
// Unknown question returns empty string (never a fragment)
assert.equal(atApi.lookupListeningQuestionJa('What is an unknown test question?'), '', '#446: unknown question must return empty string');

// 3. #447: Interview cards render real <img> illustration (data:image/svg+xml) directly above questions
const eoSrc = fs.readFileSync('js/eiken/app-eiken-output.js', 'utf8');
assert.ok(eoSrc.includes('ek-iv-illust-img') && eoSrc.includes('data:image/svg+xml;charset=utf-8,'),
  '#447: interview cards must render illustration as real <img> with SVG data URI');
const illustPos = eoSrc.indexOf('const ivIllustBox = p318BuildInterviewIllustBox(iv);');
const qLoopPos = eoSrc.indexOf('iv.questions.forEach(q => {');
assert.ok(illustPos > 0 && qLoopPos > illustPos, '#447: interview illustration must be appended right before iv.questions');

console.log(`PASS phase-318-sticky-lis-ja-interview-illust-issue445-447 (#445/#446/#447, ${allQs.size} listening Qs 100% full JA)`);
