import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ispSrc = fs.readFileSync('js/fluency/instant-speaking.js', 'utf8');
const finSrc = fs.readFileSync('js/eiken/app-eiken-finish.js', 'utf8');
const swSrc = fs.readFileSync('sw.js', 'utf8');
const appSrc = fs.readFileSync('js/app.js', 'utf8');

function runGrowthLine(readonly) {
  const store = {};
  const sandbox = {
    console,
    Date, Math, Object, Array, String, Number, Boolean, RegExp, JSON,
    __EIGO_FLOW_READONLY__: readonly,
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    },
    p116GetDailyPrintStats: () => ({ done: 0, goal: 5 })
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(ispSrc, sandbox, { filename: 'instant-speaking.js' });
  return sandbox.EigoFlowPhase148.buildFactBasedGrowthLine({ sheetTarget: 'ekResultWrap' });
}

// 1. Readonly mode must NEVER claim 定着UP or record addition
const roLine = runGrowthLine(true);
assert.ok(roLine.includes('確認モードのため記録されません'), `readonly line must explain non-recording, got: ${roLine}`);
assert.ok(!roLine.includes('定着UP'), `readonly line must not say 定着UP, got: ${roLine}`);
assert.ok(!roLine.includes('完了'), `readonly line must not claim completion counts, got: ${roLine}`);

// 2. Normal mode keeps existing behavior
const normalLine = runGrowthLine(false);
assert.ok(normalLine.includes('1プリント完了で定着UP！'), `normal mode line must stay unchanged, got: ${normalLine}`);

// 3. app-eiken-finish.js switches growth highlight header under isRo743
assert.ok(
  finSrc.includes("isRo743 ? '👀 今回のプレビュー結果（確認モードのため記録されません）' : '🌱 今日の「できた！」成長ハイライト'"),
  'app-eiken-finish.js must replace growth highlight header when readonly'
);

// 4. Version parity
const swVer = (swSrc.match(/eigo-flow-(v\d+)/) || [])[1];
const appVer = (appSrc.match(/EIGO_FLOW_VERSION\s*=\s*'(v\d+)'/) || [])[1];
assert.ok(swVer && swVer === appVer, `sw.js (${swVer}) and js/app.js (${appVer}) must match`);

console.log('phase-727-readonly-result-copy: PASS');
