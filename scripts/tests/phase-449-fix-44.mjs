import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const sw = fs.readFileSync('sw.js', 'utf8');
const app = fs.readFileSync('js/app.js', 'utf8');
const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1] || 0);
const appVer = Number((app.match(/EIGO_FLOW_VERSION\s*=\s*'v(\d+)'/) || [])[1] || 0);
assert.ok(swVer === appVer && swVer >= 393, `version mismatch or too old: sw=${swVer} app=${appVer}`);

const exh = fs.readFileSync('js/eiken/app-exam-rehearsal.js', 'utf8');
const mFn = exh.match(/function p37HighlightEvidence\(passageEl, item\) \{[\s\S]*?\n    \}/);
assert.ok(mFn, 'p37HighlightEvidence function must exist');

// Real behavior test with exact Issue #44 reproduction item (Midori Library er5_1a)
const sandbox = { Set, Array, String, RegExp };
vm.runInNewContext(mFn[0], sandbox);

const fakePassageEl = { innerHTML: '' };
const er5_1a = {
  passage: 'Welcome to Midori Library!\nOpen: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.\nClosed: Mondays\nNotice: We have a new English book corner on the second floor.',
  opts: ['On Sundays', 'On Mondays', 'On Tuesdays', 'Every day'],
  ans: 1,
  exp: '【正解の理由】Closed: Mondays とあるので On Mondays が正解。【日本語訳】休館日：月曜日。【考え方】掲示の Open（開館）と Closed（休館）の行を区別する。【バツの理由】0 On Sundays：開館日 Tuesday - Sunday の最後の曜日。2 On Tuesdays：開館日の最初の曜日。3 Every day：開館時間（9:00 a.m. to 6:00 p.m.）。'
};
sandbox.p37HighlightEvidence(fakePassageEl, er5_1a);
assert.ok(
  fakePassageEl.innerHTML.includes('<span class="p37-ev-mark">🔍 Closed: Mondays</span>'),
  `Expected Closed: Mondays to be highlighted, got:\n${fakePassageEl.innerHTML}`
);
assert.ok(
  !fakePassageEl.innerHTML.includes('<span class="p37-ev-mark">🔍 Open:'),
  'Open line must NOT be highlighted for closed question'
);

const studySrc = (fs.readFileSync('js/eiken/app-eiken-study.js', 'utf8') + '\n' + fs.readFileSync('js/eiken/eiken-answer-recorder.js', 'utf8'));
assert.ok(studySrc.includes('mExpCore449') && studySrc.includes('expCore449'), 'wrongReason627 should show concrete 【正解の理由】 directly');

console.log('phase-449-fix-44 PASS (Midori Library Closed: Mondays behavior verified)');
