import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const distSrc = fs.readFileSync(new URL('../../js/core/distractor-why.js', import.meta.url), 'utf8');
const studySrc = (fs.readFileSync(new URL('../../js/eiken/app-eiken-study.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('../../js/eiken/eiken-answer-recorder.js', import.meta.url), 'utf8'));
const sw = fs.readFileSync(new URL('../../sw.js', import.meta.url), 'utf8');
const app = fs.readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8');

const swVer = Number((sw.match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((app.match(/EIGO_FLOW_VERSION = 'v(\d+)'/) || [])[1]);
assert.ok(swVer === appVer && swVer >= 405, `version mismatch: sw=${swVer} app=${appVer}`);
assert.ok(
  studySrc.includes("typeof window.EigoFlowDistractorWhy.buildChosenReadingWrongReason === 'function'"),
  'app-eiken-study.js must guard buildChosenReadingWrongReason with typeof === function'
);

const sandbox = { window: {}, document: null, MutationObserver: undefined };
sandbox.globalThis = sandbox.window;
vm.runInNewContext(distSrc, sandbox);
const api = sandbox.window.EigoFlowDistractorWhy;
assert.equal(typeof api.buildChosenReadingWrongReason, 'function');

// 1) Format A (indexed 【バツの理由】): City Library er5_1a
const er5_1a = {
  id: 'er5_1a',
  q: 'When is Midori Library closed?',
  opts: ['On Sundays', 'On Mondays', 'On Tuesdays', 'Every day'],
  ans: 1,
  _passage: 'Welcome to Midori Library!\nOpen: Tuesday - Sunday, 9:00 a.m. to 6:00 p.m.\nClosed: Mondays',
  exp: '【正解の理由】Closed: Mondays とあるので On Mondays が正解。【日本語訳】休館日：月曜日。【バツの理由】0 On Sundays：開館日 Tuesday - Sunday の最後の曜日と取り違えさせる。2 On Tuesdays：開館日の最初の曜日と取り違えさせる。3 Every day：開館時間（9:00 a.m. to 6:00 p.m.）が書かれているので逆の内容。'
};
const r1 = api.buildChosenReadingWrongReason(er5_1a, 'On Sundays', 'On Mondays');
assert.ok(r1.includes('On Sundays') && r1.includes('開館日 Tuesday - Sunday'), `must explain chosen option On Sundays: ${r1}`);
assert.ok(r1.includes('Closed: Mondays') && r1.includes('休館日：月曜日'), `must include evidence + JA: ${r1}`);
assert.ok(!r1.includes('On Tuesdays'), `must not bleed next option into reason: ${r1}`);

// 2) Format B (unnumbered 【バツの理由】): g3_master style
const er3_12a = {
  id: 'er3_12a',
  q: 'How much do two novels cost?',
  opts: ['100 yen', '200 yen', '400 yen', '500 yen'],
  ans: 2,
  exp: '【正解の理由】Novels: 200 yen each とあるので2冊で 400 yen が正解。【日本語訳】小説は1冊200円です。【バツの理由】100 yen は Picture books & Comics 1冊の値段。200 yen は小説1冊分の値段。500 yen は本文にない金額。'
};
const r2 = api.buildChosenReadingWrongReason(er3_12a, '100 yen', '400 yen');
assert.ok(r2.includes('Picture books & Comics') && !r2.includes('200 yen は小説'), `must isolate 100 yen reason: ${r2}`);

// 3) Repro case without 【バツの理由】: choosing "At 9 a.m." on City Library
const noBatsuItem = {
  id: 'er5_custom',
  q: 'When is the library closed?',
  opts: ['At 9 a.m.', 'On Mondays and holidays', 'On Tuesdays', 'At 6 p.m.'],
  ans: 1,
  _passage: 'City Library Notice. Open: Tuesday to Sunday, 9 a.m. to 6 p.m. Closed: Mondays and holidays.',
  exp: ''
};
const r3 = api.buildChosenReadingWrongReason(noBatsuItem, 'At 9 a.m.', 'On Mondays and holidays');
assert.ok(r3.includes('At 9 a.m.') && r3.includes('Closed: Mondays and holidays'), `must cite passage evidence even without 【バツの理由】: ${r3}`);

console.log('phase-461-fix-56-reading PASS (indexed/unnumbered batsu extraction + passage-evidence fallback verified)');
