import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

// 1. Version parity >= v179
const swVer = Number((read('sw.js').match(/eigo-flow-v(\d+)/) || [])[1]);
const appVer = Number((read('js/app.js').match(/EIGO_FLOW_VERSION\s*=\s*['"]v(\d+)['"]/) || [])[1]);
assert.ok(swVer >= 179, `Expected sw.js version >= 179, got ${swVer}`);
assert.equal(swVer, appVer, `sw.js (v${swVer}) and js/app.js (v${appVer}) must match`);

// 2. Source-level guard: no generic 「なぜ◯◯はNG？」 templates in rally/pinnacle/kumon-core
const rallySrc = read('js/fluency/app-fluency-rally.js');
const pinnacleSrc = read('js/fluency/app-pinnacle-drill.js');
const kumonCoreSrc = read('js/kumon/app-kumon-core.js');
assert.ok(!rallySrc.includes('語形変化のひっかけ'), 'app-fluency-rally.js must not contain 語形変化のひっかけ template');
assert.ok(!rallySrc.includes('なぜ「'), 'app-fluency-rally.js must not generate なぜ「...」はNG template');
assert.ok(!pinnacleSrc.includes('なぜ「'), 'app-pinnacle-drill.js must not generate なぜ「...」はNG template');
assert.ok(!pinnacleSrc.includes('という意味・働きなのでこの文に合いません'), 'app-pinnacle-drill.js must not contain generic vocab template');
assert.ok(!kumonCoreSrc.includes('の決定的な違いを10秒だけ声に出して確認しよう'), 'app-kumon-core.js must not contain generic 混同対比 template');

// 3. Runtime behavior of p20BuildWrongExplainBase & wrapper
const sb = {
  window: {},
  document: { getElementById: () => null, querySelectorAll: () => [] },
  console, Date, Math, Set, Array, Object, String, Number, JSON,
};
sb.window = sb;
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(read('js/fluency/app-fluency-rally.js'), sb);
vm.runInContext(read('js/core/wrong-reason-fix.js'), sb);

const mockApp = {
  DATA: { kumon: {}, settings: {} },
  $: () => null,
  el: () => ({}),
  kmState: () => ({ flSrs: {}, mistakeLogs: [] }),
  getLocalDateStr: () => '2026-12-16',
  saveData: () => {},
  sfx: { tap() {}, ok() {}, ng() {} },
  toast: () => {},
  FL_FLASH_ITEMS: [],
  P5_ROLEPLAY_SCENARIOS: [],
  EIKEN_G5_VOCAB: [],
  EIKEN_G4_VOCAB: [],
  EIKEN_G3_VOCAB: [],
  EIKEN_EXAM_DATA: { '3': { interviewCards: [] }, '4': {}, '5': {} },
  wrapFn(name, factory) {
    if (typeof this[name] === 'function') this[name] = factory(this[name]);
  },
};

const rallyMod = sb.window.EigoFlowFluencyRally.create(mockApp);
const fn = rallyMod.p20BuildWrongExplainBase;

// Exact Issue #243 case: build vs built without explicit wrongReasons -> must return ''
assert.equal(
  fn({ q: 'This house was ( ) in 1990.', opts: ['build', 'built', 'building', 'builds'], ans: 1, exp: '受動態 was + 過去分詞（build - built - built）' }, 'build'),
  '',
  'build vs built must NOT generate a template なぜNG message'
);

// Other previously templated categories must also return ''
assert.equal(fn({ opts: ['at', 'on', 'in', 'to'], ans: 1 }, 'at'), '');
assert.equal(fn({ opts: ['playing', 'play', 'played', 'plays'], ans: 1 }, 'playing'), '');
assert.equal(fn({ opts: ['who', 'which', 'where', 'when'], ans: 1 }, 'who'), '');
assert.equal(fn({ opts: ['is', 'are', 'was', 'were'], ans: 1 }, 'is'), '');
assert.equal(fn({ opts: ['apple', 'orange', 'banana', 'grape'], ans: 1 }, 'apple'), '');

// When item has an explicit question-specific wrongReasons entry, return it cleanly
assert.equal(
  fn({
    opts: ['build', 'built'],
    ans: 1,
    wrongReasons: { build: 'build は原形なので、be動詞の後ろ（受動態）には置けません。' }
  }, 'build'),
  'build は原形なので、be動詞の後ろ（受動態）には置けません。',
  'Must return explicit question-specific wrongReasons when provided'
);

// 4. Defense-in-depth in wrong-reason-fix.js
const wrf = sb.window.EigoFlowWrongReasonFix;
assert.ok(wrf && typeof wrf.isTemplateWrongReasonText === 'function', 'EigoFlowWrongReasonFix.isTemplateWrongReasonText must exist');
assert.equal(
  wrf.isTemplateWrongReasonText('❌ なぜ「build（建てる）」はNG？ → 語形変化のひっかけ！「build」は同じ単語の別活用です。'),
  true,
  'wrong-reason-fix.js must flag Issue #243 template text'
);
assert.equal(
  wrf.isTemplateWrongReasonText('受動態 was + 過去分詞（build - built - built）'),
  false,
  'wrong-reason-fix.js must NOT flag concrete factual explanations'
);

console.log('PASS: phase-225-no-template-why-issue243');
